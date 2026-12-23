import { unsubscribe } from "@/lib/subscribers";

// One-click unsubscribe used by mail apps (RFC 8058).
export async function POST(request: Request) {
  await unsubscribe(new URL(request.url).searchParams.get("token") ?? "");
  return new Response("Unsubscribed");
}

export function GET(request: Request) {
  const token = new URL(request.url).searchParams.get("token") ?? "";
  return new Response(null, { status: 303, headers: { Location: `/unsubscribe?token=${encodeURIComponent(token)}` } });
}
