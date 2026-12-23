import { db } from "./db";

const BOTS = /bot\b|crawl|spider|slurp|preview|facebookexternalhit|whatsapp|proofpoint|barracuda|mimecast|headless|curl|wget|python|go-http|okhttp|java\//i;

/** Leaves out obvious bots and prefetches. Email security scanners that pose as browsers still count. */
export function isLikelyPerson(headers: Headers) {
  const agent = headers.get("user-agent") ?? "";
  const purpose = `${headers.get("purpose") ?? ""} ${headers.get("sec-purpose") ?? ""}`;
  return agent !== "" && !BOTS.test(agent) && !/prefetch|preview/i.test(purpose);
}

/** Straight to Google with no page in between. Stores no IP address or other visitor details. */
export async function visit(request: Request, source: "email" | "link" | "qr", key: string) {
  const { rows } =
    source === "email"
      ? await db().query<{ id: string; google_review_url: string }>(
          "select b.id, b.google_review_url from messages m join businesses b on b.id = m.business_id where m.token = $1", [key])
      : await db().query<{ id: string; google_review_url: string }>(
          "select id, google_review_url from businesses where slug = $1", [key.toLowerCase()]);
  const business = rows[0];
  if (!business) return new Response("This review link isn't valid.", { status: 404 });

  if (request.method === "GET" && isLikelyPerson(request.headers)) {
    try {
      await db().query("insert into link_events (business_id, source) values ($1, $2)", [business.id, source]);
    } catch (error) {
      console.error("Could not record visit", error); // counting must never block the review
    }
  }
  return new Response(null, {
    status: 302,
    headers: { Location: business.google_review_url, "Cache-Control": "no-store", "X-Robots-Tag": "noindex" },
  });
}
