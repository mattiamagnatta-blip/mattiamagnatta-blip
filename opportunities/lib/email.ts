import "server-only";

export type Email = { to: string; subject: string; html: string; text: string; headers?: Record<string, string> };

export const escapeHtml = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export function mailingAddress() {
  const a = process.env.MAILING_ADDRESS?.trim();
  if (!a && process.env.NODE_ENV === "production") throw new Error("MAILING_ADDRESS must be set before sending email.");
  return a || "[MAILING_ADDRESS not set]";
}

/** Sends up to 100 emails in one Resend request. The key makes a retried request safe. */
export async function sendEmails(emails: Email[], idempotencyKey?: string) {
  if (!emails.length) return;
  const key = process.env.RESEND_API_KEY;
  if (!key) {
    if (process.env.NODE_ENV === "production") throw new Error("RESEND_API_KEY is not set.");
    for (const e of emails) console.log(`\n[email not sent: no RESEND_API_KEY]\nTo: ${e.to}\nSubject: ${e.subject}\n\n${e.text}\n`);
    return;
  }
  const from = process.env.EMAIL_FROM;
  if (!from) throw new Error("EMAIL_FROM is not set.");
  const res = await fetch(`${process.env.RESEND_BASE_URL || "https://api.resend.com"}/emails/batch`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
      ...(idempotencyKey ? { "Idempotency-Key": idempotencyKey } : {}),
    },
    body: JSON.stringify(emails.map((e) => ({ from, to: [e.to], subject: e.subject, html: e.html, text: e.text, headers: e.headers }))),
    signal: AbortSignal.timeout(15_000),
  });
  if (!res.ok) throw new Error(`Resend returned ${res.status}: ${(await res.text()).slice(0, 300)}`);
}
