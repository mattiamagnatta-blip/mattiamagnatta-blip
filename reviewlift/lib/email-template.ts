import { APP_NAME, appUrl } from "./site";

export type MessageKind = "request" | "reminder";

/**
 * The only review email this app can send. Owners cannot edit it: everyone gets the
 * same words, and nothing in it offers a reward, hints at a rating or suggests what
 * to write. Keep it that way (docs/google-review-policy.md).
 */
export function reviewEmail(input: {
  kind: MessageKind;
  businessName: string;
  mailingAddress: string;
  customerName: string;
  token: string;
}) {
  const { kind, businessName, mailingAddress, customerName, token } = input;
  const reviewUrl = `${appUrl()}/e/${token}`;
  const unsubscribeUrl = `${appUrl()}/u/${token}`;

  const subject =
    kind === "request" ? `Would you review ${businessName} on Google?` : `Reminder: would you review ${businessName}?`;
  const greeting = customerName ? `Hi ${customerName},` : "Hi,";
  const paragraphs =
    kind === "request"
      ? [
          `Thank you for being a customer of ${businessName}. If you have a few minutes, we'd appreciate an honest review on Google.`,
          "Good, bad or mixed, please say it in your own words. It helps other people decide, and it helps us improve.",
        ]
      : [
          `A while ago we asked if you'd leave ${businessName} an honest review on Google. If you already have, thank you, and please ignore this.`,
          "If not, we'd still like to hear from you, good, bad or mixed. This is the last time we'll ask.",
        ];
  const note = "You'll need to be signed in to a Google account.";
  const why = `You're receiving this because you agreed to be contacted by ${businessName}.`;

  const text = [
    greeting,
    ...paragraphs,
    `Write a review: ${reviewUrl}`,
    note,
    businessName,
    "--",
    `${why}\nUnsubscribe: ${unsubscribeUrl}`,
    `${businessName}\n${mailingAddress}`,
    `Sent with ${APP_NAME}`,
  ].join("\n\n");

  const p = (s: string) => `<p style="margin:0 0 16px">${escapeHtml(s)}</p>`;
  const html = `<!doctype html>
<html lang="en"><body style="margin:0;padding:24px;background:#ffffff;color:#14231d;font:16px/1.55 Arial,Helvetica,sans-serif">
<div style="max-width:520px;margin:0 auto">
${p(greeting)}${paragraphs.map(p).join("")}
<p style="margin:24px 0"><a href="${reviewUrl}" style="display:inline-block;background:#0b5d4b;color:#ffffff;text-decoration:none;font-weight:bold;padding:13px 22px;border-radius:6px">Write a review on Google</a></p>
${p(note)}${p(businessName)}
<hr style="border:0;border-top:1px solid #d5ddd9;margin:28px 0 16px">
<div style="font-size:13px;color:#52615a">
<p style="margin:0 0 10px">${escapeHtml(why)} <a href="${unsubscribeUrl}" style="color:#0b5d4b">Unsubscribe</a></p>
<p style="margin:0 0 10px">${escapeHtml(businessName)}<br>${escapeHtml(mailingAddress).replace(/\n/g, "<br>")}</p>
<p style="margin:0">Sent with ${APP_NAME}</p>
</div></div></body></html>`;

  return {
    subject,
    text,
    html,
    headers: {
      // RFC 8058 one-click unsubscribe, which Gmail expects.
      "List-Unsubscribe": `<${appUrl()}/api/unsubscribe/${token}>`,
      "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
    },
  };
}

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}
