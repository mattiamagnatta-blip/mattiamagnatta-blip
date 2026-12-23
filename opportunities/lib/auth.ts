import "server-only";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

const COOKIE = "admin_session";
const MAX_AGE = 60 * 60 * 12;

const same = (a: string, b: string) =>
  timingSafeEqual(createHash("sha256").update(a).digest(), createHash("sha256").update(b).digest());

function longSecret(name: string) {
  const v = process.env[name] ?? "";
  if (v.length < 20) throw new Error(`${name} must be set to at least 20 random characters.`);
  return v;
}

// The password is part of the signing key, so changing it signs everyone out.
const sign = (expires: string) =>
  createHmac("sha256", longSecret("SESSION_SECRET") + longSecret("ADMIN_PASSWORD")).update(expires).digest("base64url");

export async function signIn(password: string) {
  if (!same(password, longSecret("ADMIN_PASSWORD"))) return false;
  const expires = String(Date.now() + MAX_AGE * 1000);
  (await cookies()).set(COOKIE, `${expires}.${sign(expires)}`, {
    httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: MAX_AGE,
  });
  return true;
}

export async function signOut() {
  (await cookies()).delete(COOKIE);
}

export async function isAdmin() {
  const [expires, sig] = ((await cookies()).get(COOKIE)?.value ?? "").split(".");
  return Boolean(expires && sig && same(sig, sign(expires)) && Number(expires) > Date.now());
}

/** Call first in every admin page and every admin action. */
export async function requireAdmin() {
  if (!(await isAdmin())) redirect("/admin/login");
}

export function hasCronSecret(request: Request) {
  const secret = process.env.CRON_SECRET;
  return Boolean(secret && secret.length >= 20 && same(request.headers.get("authorization") ?? "", `Bearer ${secret}`));
}
