import "server-only";
import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { appMode } from "../config";

/** Acts as the signed-in person. Database rules limit it to their own rows. */
export async function userClient() {
  const store = await cookies();
  return createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list) => {
        try {
          for (const { name, value, options } of list) store.set(name, value, options);
        } catch {
          // Pages can't set cookies. proxy.ts refreshes the session for them.
        }
      },
    },
  });
}

/** Bypasses database rules. Use only for billing and limits, with a user ID the server has verified. */
export const adminClient = () =>
  createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

/** The signed-in person, confirmed with Supabase and not just read from a cookie. */
export async function getUser() {
  if (appMode() !== "accounts") return null;
  const { data } = await (await userClient()).auth.getUser();
  return data.user;
}

export async function requireUser(next: string) {
  const user = await getUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(next)}`);
  return user;
}
