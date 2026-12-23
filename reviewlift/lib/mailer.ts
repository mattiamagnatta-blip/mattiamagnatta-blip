import { Resend } from "resend";
import { APP_NAME } from "./site";

export type Email = {
  to: string;
  fromName: string;
  replyTo?: string;
  subject: string;
  text: string;
  html: string;
  headers?: Record<string, string>;
};

/**
 * rejected: the provider definitely sent nothing, so it is safe to try again later.
 * unknown: it may have sent some or all of them, so they must not be sent again.
 */
export type SendResult =
  | { outcome: "accepted"; failedIndexes: number[] }
  | { outcome: "rejected"; reason: string }
  | { outcome: "unknown" };

export async function sendEmails(emails: Email[], idempotencyKey: string): Promise<SendResult> {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  if (!key || !from) {
    if (process.env.NODE_ENV === "production") {
      return { outcome: "rejected", reason: "Email is not set up yet (RESEND_API_KEY and EMAIL_FROM)." };
    }
    for (const e of emails) console.log(`\n--- email to ${e.to} ---\n${e.subject}\n\n${e.text}\n---\n`);
    return { outcome: "accepted", failedIndexes: [] };
  }

  const resend = new Resend(key);
  const payload = emails.map((e) => ({
    from: `"${e.fromName.replace(/["\\\r\n<>]/g, "")}" <${from}>`,
    to: e.to,
    replyTo: e.replyTo,
    subject: e.subject.replace(/[\r\n]+/g, " "),
    text: e.text,
    html: e.html,
    headers: e.headers,
  }));

  // The idempotency key makes the second attempt safe if the first got through.
  for (let attempt = 0; attempt < 2; attempt++) {
    const { data, error } = await resend.batch.send(payload, { idempotencyKey, batchValidation: "permissive" });
    if (!error) return { outcome: "accepted", failedIndexes: (data.errors ?? []).map((e) => e.index) };
    const status = error.statusCode ?? 0;
    console.error(`${APP_NAME} email provider error`, status, error.name, error.message);
    if (status >= 400 && status < 500 && status !== 408 && status !== 409) {
      return {
        outcome: "rejected",
        reason: status === 429 ? "The email service is at its sending limit. Try again later." : "The email service refused the request. Check the email setup.",
      };
    }
  }
  return { outcome: "unknown" };
}
