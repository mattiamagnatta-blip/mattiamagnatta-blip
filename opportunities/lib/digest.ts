import "server-only";
import { createHash } from "node:crypto";
import { SITE, siteUrl } from "./config";
import { query } from "./db";
import { escapeHtml, mailingAddress, sendEmails, type Email } from "./email";
import { formatCost, formatDate, formatGrades } from "./format";
import type { Opportunity } from "./options";
import { unsubscribeUrl } from "./subscribers";

const DAYS_AHEAD = 30;
const BATCH = 100;

export function buildDigest(items: Opportunity[], email: string, token: string): Email {
  const base = siteUrl();
  const unsub = unsubscribeUrl(token);
  const address = mailingAddress();
  const flag = "Not checked in the last 60 days. Confirm the date on the official site.";
  const n = items.length;
  return {
    to: email,
    subject: `${n} deadline${n === 1 ? "" : "s"} in the next ${DAYS_AHEAD} days`,
    headers: {
      "List-Unsubscribe": `<${base}/api/unsubscribe?token=${token}>`,
      "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
    },
    text: [
      `Deadlines in the next ${DAYS_AHEAD} days`,
      ...items.map((o) => `${formatDate(o.deadline!)}: ${o.name} (${o.organization})\n${o.deadline_note ? `${o.deadline_note}\n` : ""}${formatGrades(o.grades)}. Cost: ${formatCost(o)}.${o.stale ? `\n${flag}` : ""}\n${base}/opportunities/${o.slug}`),
      `Always confirm dates on the official site.`,
      `Unsubscribe: ${unsub}\n${SITE.name}, ${address}`,
    ].join("\n\n"),
    html: `<div style="font-family:Arial,sans-serif;max-width:560px;color:#16202e;line-height:1.5">
<h1 style="font-size:22px">Deadlines in the next ${DAYS_AHEAD} days</h1>
${items.map((o) => `<div style="border-top:1px solid #d5dae1;padding:14px 0">
<strong>${formatDate(o.deadline!)}</strong><br>
<a href="${base}/opportunities/${o.slug}" style="color:#1d4ed8;font-size:17px">${escapeHtml(o.name)}</a><br>
${escapeHtml(o.organization)}<br>${o.deadline_note ? `${escapeHtml(o.deadline_note)}<br>` : ""}${formatGrades(o.grades)}. Cost: ${formatCost(o)}.${o.stale ? `<br><em>${flag}</em>` : ""}</div>`).join("\n")}
<p>Always confirm dates on the official site.</p>
<p style="color:#555;font-size:13px">You signed up for this weekly email. <a href="${unsub}">Unsubscribe</a><br>${SITE.name}, ${escapeHtml(address)}</p></div>`,
  };
}

export async function sendWeeklyDigest() {
  const started = Date.now();
  mailingAddress(); // fail before claiming anyone
  await query("DELETE FROM subscribers WHERE confirmed_at IS NULL AND confirm_sent_at < now() - interval '7 days'");

  const items = await query<Opportunity>(
    "SELECT * FROM visible_opportunities WHERE deadline <= site_today() + $1::int ORDER BY deadline, name", [DAYS_AHEAD]);
  if (!items.length) return { sent: 0, items: 0 };

  let sent = 0;
  while (Date.now() - started < 40_000) {
    // Claim before sending, so overlapping or repeated runs never email someone twice in a week.
    const claimed = await query<{ id: string; email: string; token: string; week: string }>(
      `WITH c AS (
         INSERT INTO digest_sends (subscriber_id, week)
         SELECT s.id, date_trunc('week', site_today())::date FROM subscribers s
         WHERE s.confirmed_at IS NOT NULL AND NOT EXISTS (
           SELECT 1 FROM digest_sends d WHERE d.subscriber_id = s.id AND d.week = date_trunc('week', site_today())::date)
         ORDER BY s.id LIMIT ${BATCH}
         ON CONFLICT DO NOTHING RETURNING subscriber_id, week)
       SELECT s.id, s.email, s.token, c.week FROM c JOIN subscribers s ON s.id = c.subscriber_id ORDER BY s.id`);
    if (!claimed.length) break;
    const ids = claimed.map((c) => c.id);
    try {
      const key = createHash("sha256").update(`${claimed[0].week}:${ids.join(",")}`).digest("hex");
      await sendEmails(claimed.map((c) => buildDigest(items, c.email, c.token)), key);
    } catch (e) {
      // Release the claim so the next run retries these people.
      await query("DELETE FROM digest_sends WHERE week = $1 AND subscriber_id = ANY($2::bigint[])", [claimed[0].week, ids]);
      throw e;
    }
    sent += claimed.length;
  }
  return { sent, items: items.length };
}
