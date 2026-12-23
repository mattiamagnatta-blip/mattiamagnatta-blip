import { unsubscribe } from "@/lib/review-requests";
import { appUrl } from "@/lib/site";

type Context = { params: Promise<{ token: string }> };

/** One-click unsubscribe, called by the mail app itself (RFC 8058). */
export async function POST(_: Request, { params }: Context) {
  const found = await unsubscribe((await params).token);
  return new Response(found ? "Unsubscribed" : "Not found", { status: found ? 200 : 404 });
}

/** Mail scanners open links, so a GET must never unsubscribe anyone. */
export async function GET(_: Request, { params }: Context) {
  return Response.redirect(`${appUrl()}/u/${encodeURIComponent((await params).token)}`, 302);
}
