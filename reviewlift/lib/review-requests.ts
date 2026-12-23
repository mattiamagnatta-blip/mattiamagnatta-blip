import { randomUUID } from "node:crypto";
import { db, transaction } from "./db";
import { reviewEmail, type MessageKind } from "./email-template";
import { sendEmails } from "./mailer";
import { BATCH_SIZE, DAILY_EMAIL_LIMIT, REMINDER_AFTER_DAYS } from "./site";

export type Business = {
  id: string;
  slug: string;
  name: string;
  mailing_address: string;
  google_review_url: string;
};

const NOT_UNSUBSCRIBED = `not exists (
  select 1 from unsubscribes u where u.business_id = c.business_id and u.email_hash = c.email_hash)`;
const hasMessage = (kind: MessageKind, extra = "") => `exists (
  select 1 from messages m where m.business_id = c.business_id and m.email_hash = c.email_hash and m.kind = '${kind}' ${extra})`;

/**
 * Who can be emailed. Consent, opt-outs and timing are the only inputs. Do not add
 * conditions about satisfaction, ratings or link clicks: everyone is asked the same way.
 */
const ELIGIBLE: Record<MessageKind, string> = {
  request: `${NOT_UNSUBSCRIBED} and not ${hasMessage("request")}`,
  reminder: `${NOT_UNSUBSCRIBED} and not ${hasMessage("reminder")}
    and ${hasMessage("request", `and m.status = 'sent' and m.sent_at <= now() - interval '${REMINDER_AFTER_DAYS} days'`)}`,
};

export async function sendCounts(businessId: string) {
  const { rows } = await db().query<{ request: number; reminder: number; later: number }>(
    `select count(*) filter (where ${ELIGIBLE.request})::int as request,
            count(*) filter (where ${ELIGIBLE.reminder})::int as reminder,
            count(*) filter (where ${NOT_UNSUBSCRIBED} and not ${hasMessage("reminder")}
              and ${hasMessage("request", `and m.status = 'sent' and m.sent_at > now() - interval '${REMINDER_AFTER_DAYS} days'`)})::int as later
     from customers c where c.business_id = $1`,
    [businessId],
  );
  return rows[0];
}

export type SendSummary = { sent: number; failed: number; error?: string };

/** Emails the next batch, oldest customer first. There is deliberately no way to pick people. */
export async function sendNextBatch(business: Business, ownerEmail: string, kind: MessageKind): Promise<SendSummary> {
  // Claim first, send second: a double click or a crash can never email someone twice.
  const claimed = await transaction(async (tx) => {
    await tx.query("select 1 from businesses where id = $1 for update", [business.id]);
    const used = await tx.query<{ n: number }>(
      "select count(*)::int as n from messages where business_id = $1 and created_at > now() - interval '1 day'",
      [business.id],
    );
    const room = Math.min(BATCH_SIZE, DAILY_EMAIL_LIMIT - used.rows[0].n);
    if (room <= 0) return null;
    const { rows } = await tx.query<{ id: string; token: string; name: string; email: string }>(
      `with picked as (
         select c.business_id, c.email_hash, c.name, c.email from customers c
         where c.business_id = $1 and ${ELIGIBLE[kind]}
         order by c.created_at, c.id limit $2
       ), claimed as (
         insert into messages (business_id, email_hash, kind, token)
         select business_id, email_hash, $3, replace(gen_random_uuid()::text, '-', '') from picked
         on conflict do nothing returning id, email_hash, token
       )
       select claimed.id, claimed.token, picked.name, picked.email from claimed join picked using (email_hash)`,
      [business.id, room, kind],
    );
    return rows;
  });

  if (!claimed) return { sent: 0, failed: 0, error: `You've reached today's limit of ${DAILY_EMAIL_LIMIT} emails. Try again tomorrow.` };
  if (claimed.length === 0) return { sent: 0, failed: 0, error: "There's nobody to email right now." };

  const result = await sendEmails(
    claimed.map((m) => ({
      to: m.email,
      fromName: business.name,
      replyTo: ownerEmail,
      ...reviewEmail({
        kind,
        businessName: business.name,
        mailingAddress: business.mailing_address,
        customerName: m.name,
        token: m.token,
      }),
    })),
    randomUUID(),
  );

  const ids = claimed.map((m) => m.id);
  if (result.outcome === "rejected") {
    await db().query("delete from messages where id = any($1)", [ids]);
    return { sent: 0, failed: 0, error: `Nothing was sent. ${result.reason}` };
  }
  if (result.outcome === "unknown") {
    return {
      sent: 0,
      failed: 0,
      error: `The email service didn't confirm ${ids.length} ${ids.length === 1 ? "email" : "emails"}. They may have gone out, so they won't be sent again.`,
    };
  }
  const failed = ids.filter((_, i) => result.failedIndexes.includes(i));
  const sent = ids.filter((_, i) => !result.failedIndexes.includes(i));
  await db().query("update messages set status = 'failed' where id = any($1)", [failed]);
  await db().query("update messages set status = 'sent', sent_at = now() where id = any($1)", [sent]);
  return { sent: sent.length, failed: failed.length };
}

export async function dashboardStats(businessId: string) {
  const { rows } = await db().query<{
    requests: number; reminders: number; unconfirmed: number; email: number; link: number; qr: number;
  }>(
    `select
       (select count(*)::int from messages where business_id = $1 and status = 'sent' and kind = 'request') as requests,
       (select count(*)::int from messages where business_id = $1 and status = 'sent' and kind = 'reminder') as reminders,
       (select count(*)::int from messages where business_id = $1 and status = 'sending' and created_at < now() - interval '2 minutes') as unconfirmed,
       (select count(*)::int from link_events where business_id = $1 and source = 'email') as email,
       (select count(*)::int from link_events where business_id = $1 and source = 'link') as link,
       (select count(*)::int from link_events where business_id = $1 and source = 'qr') as qr`,
    [businessId],
  );
  return rows[0];
}

export async function businessNameForToken(token: string) {
  const { rows } = await db().query<{ name: string; done: boolean }>(
    `select b.name, exists (select 1 from unsubscribes u where u.business_id = m.business_id and u.email_hash = m.email_hash) as done
     from messages m join businesses b on b.id = m.business_id where m.token = $1`,
    [token],
  );
  return rows[0] ?? null;
}

/** Takes effect immediately and permanently for this business. */
export async function unsubscribe(token: string) {
  const { rowCount } = await db().query("select 1 from messages where token = $1", [token]);
  if (!rowCount) return false;
  await db().query(
    `insert into unsubscribes (business_id, email_hash)
     select business_id, email_hash from messages where token = $1 on conflict do nothing`,
    [token],
  );
  return true;
}
