import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { db } from "./db";
import type { Business } from "./review-requests";
import { newToken, sha256 } from "./tokens";

const COOKIE = "reviewlift_session";
const SESSION_DAYS = 30;

export type User = { id: string; email: string };

export async function createLoginToken(email: string) {
  const { rows } = await db().query<{ n: number }>(
    "select count(*)::int as n from login_tokens where email = $1 and created_at > now() - interval '1 hour'", [email]);
  if (rows[0].n >= 5) return null;
  const token = newToken();
  await db().query("insert into login_tokens (token_hash, email, expires_at) values ($1, $2, now() + interval '20 minutes')", [sha256(token), email]);
  return token;
}

/** Uses up the token and signs the person in. Returns false if it is unknown, used or expired. */
export async function logInWithToken(token: string) {
  const used = await db().query<{ email: string }>(
    "update login_tokens set used_at = now() where token_hash = $1 and used_at is null and expires_at > now() returning email", [sha256(token)]);
  if (!used.rows[0]) return false;
  const user = await db().query<{ id: string }>(
    "insert into users (email) values ($1) on conflict (email) do update set email = excluded.email returning id", [used.rows[0].email]);
  const session = newToken();
  await db().query(`insert into sessions (token_hash, user_id, expires_at) values ($1, $2, now() + interval '${SESSION_DAYS} days')`, [sha256(session), user.rows[0].id]);
  await db().query("delete from sessions where expires_at < now()");
  await db().query("delete from login_tokens where created_at < now() - interval '1 day'");
  (await cookies()).set(COOKIE, session, {
    httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: SESSION_DAYS * 86400,
  });
  return true;
}

export async function logOut() {
  const jar = await cookies();
  const session = jar.get(COOKIE)?.value;
  if (session) await db().query("delete from sessions where token_hash = $1", [sha256(session)]);
  jar.delete(COOKIE);
}

export const getUser = cache(async (): Promise<User | null> => {
  const session = (await cookies()).get(COOKIE)?.value;
  if (!session) return null;
  const { rows } = await db().query<User>(
    "select u.id, u.email from sessions s join users u on u.id = s.user_id where s.token_hash = $1 and s.expires_at > now()", [sha256(session)]);
  return rows[0] ?? null;
});

export async function requireUser() {
  return (await getUser()) ?? redirect("/login");
}

export const getBusiness = cache(async (userId: string) => {
  const { rows } = await db().query<Business>(
    "select id, slug, name, mailing_address, google_review_url from businesses where owner_id = $1", [userId]);
  return rows[0] ?? null;
});

/** Every signed-in page and action starts here; queries then filter by this business id. */
export async function requireBusiness() {
  const user = await requireUser();
  const business = (await getBusiness(user.id)) ?? redirect("/setup");
  return { user, business };
}
