import "server-only";
import { randomBytes } from "node:crypto";
import { SITE, siteUrl } from "./config";
import { query } from "./db";
import { escapeHtml, mailingAddress, sendEmails } from "./email";

export const unsubscribeUrl = (token: string) => `${siteUrl()}/unsubscribe?token=${token}`;

/** Starts a signup. Behaves the same whether or not the address is known, so it reveals nothing. */
export async function startSignup(email: string) {
  // Stops the form being used to flood inboxes.
  const [{ n }] = await query<{ n: number }>(
    "SELECT count(*)::int AS n FROM subscribers WHERE confirmed_at IS NULL AND confirm_sent_at > now() - interval '1 hour'");
  if (n >= 200) throw new Error("Too many signups in the last hour.");

  const [row] = await query<{ token: string }>(
    `INSERT INTO subscribers (email, token) VALUES ($1, $2)
     ON CONFLICT (email) DO UPDATE SET confirm_sent_at = now()
       WHERE subscribers.confirmed_at IS NULL AND subscribers.confirm_sent_at < now() - interval '10 minutes'
     RETURNING token`,
    [email, randomBytes(32).toString("base64url")]);
  if (!row) return; // already confirmed, or emailed a moment ago

  const link = `${siteUrl()}/confirm?token=${row.token}`;
  const address = mailingAddress();
  try {
    await sendEmails([{
      to: email,
      subject: `Confirm your ${SITE.name} emails`,
      text: `Confirm that you want one email a week with upcoming deadlines:\n${link}\n\nIf you didn't ask for this, ignore it. We delete unconfirmed addresses within about two weeks.\n\n${SITE.name}, ${address}`,
      html: `<p>Confirm that you want one email a week with upcoming deadlines:</p><p><a href="${link}">Confirm my email</a></p><p>If you didn't ask for this, ignore it. We delete unconfirmed addresses within about two weeks.</p><p style="color:#555;font-size:13px">${SITE.name}, ${escapeHtml(address)}</p>`,
    }]);
  } catch (e) {
    // Let the person try again straight away instead of waiting ten minutes.
    await query("UPDATE subscribers SET confirm_sent_at = now() - interval '11 minutes' WHERE token = $1 AND confirmed_at IS NULL", [row.token]);
    throw e;
  }
}

export async function confirmSignup(token: string) {
  const rows = await query("UPDATE subscribers SET confirmed_at = COALESCE(confirmed_at, now()) WHERE token = $1 RETURNING id", [token]);
  return rows.length > 0;
}

/** Deletes the address outright. */
export async function unsubscribe(token: string) {
  await query("DELETE FROM subscribers WHERE token = $1", [token]);
}
