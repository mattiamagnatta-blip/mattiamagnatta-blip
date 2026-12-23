/** Only allow redirects to a path on this site, never to another one. */
export function safePath(path: string | null | undefined, fallback = "/create") {
  if (!path || !path.startsWith("/")) return fallback;
  const base = "http://localhost";
  const url = URL.canParse(path, base) ? new URL(path, base) : null;
  return url?.origin === base ? url.pathname + url.search : fallback;
}
