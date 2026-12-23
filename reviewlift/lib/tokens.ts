import { createHash, randomBytes, randomInt } from "node:crypto";

export const newToken = () => randomBytes(32).toString("base64url");
export const sha256 = (value: string) => createHash("sha256").update(value).digest("hex");
export const normalizeEmail = (email: string) => email.trim().toLowerCase();
export const emailHash = (businessId: string, email: string) => sha256(`${businessId}:${normalizeEmail(email)}`);

/** Short enough to type from a printed sign; no look-alike characters. */
export function newSlug() {
  const alphabet = "abcdefghjkmnpqrstuvwxyz23456789";
  return Array.from({ length: 7 }, () => alphabet[randomInt(alphabet.length)]).join("");
}
