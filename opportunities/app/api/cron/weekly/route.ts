import { hasCronSecret } from "@/lib/auth";
import { sendWeeklyDigest } from "@/lib/digest";

export const maxDuration = 60;

export async function GET(request: Request) {
  if (!hasCronSecret(request)) return new Response("Unauthorized", { status: 401 });
  try {
    return Response.json(await sendWeeklyDigest());
  } catch (e) {
    console.error("Weekly email failed:", e);
    return new Response("Weekly email failed. See the server log.", { status: 500 });
  }
}
