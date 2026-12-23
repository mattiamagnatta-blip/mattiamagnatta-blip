import type { EmailOtpType } from "@supabase/supabase-js";
import { appMode, siteUrl } from "@/lib/config";
import { safePath } from "@/lib/safe-path";
import { userClient } from "@/lib/supabase/server";

/** Where the emailed sign-in link lands. */
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const site = siteUrl(request);
  const next = safePath(params.get("next"));
  const code = params.get("code");
  const tokenHash = params.get("token_hash");

  if (appMode() === "accounts" && (code || tokenHash)) {
    const { auth } = await userClient();
    const { error } = code
      ? await auth.exchangeCodeForSession(code)
      : await auth.verifyOtp({ token_hash: tokenHash!, type: (params.get("type") as EmailOtpType) ?? "email" });
    if (!error) return Response.redirect(`${site}${next}`, 303);
  }
  return Response.redirect(`${site}/login?error=link&next=${encodeURIComponent(next)}`, 303);
}
