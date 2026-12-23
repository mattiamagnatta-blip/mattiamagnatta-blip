import { appMode, siteUrl } from "@/lib/config";
import { userClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  if (appMode() === "accounts") await (await userClient()).auth.signOut({ scope: "local" });
  return Response.redirect(`${siteUrl(request)}/`, 303);
}
