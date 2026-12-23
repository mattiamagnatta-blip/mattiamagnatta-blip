/**
 * Turns what an owner pastes into the direct "write a review" address, or null.
 * Only Google's own review addresses are accepted, so short links and QR codes
 * can never be pointed at a pre-screening page or any other site.
 */
export function normalizeReviewUrl(input: string): string | null {
  const value = input.trim();
  if (/^ChIJ[\w-]{10,}$/.test(value)) {
    return `https://search.google.com/local/writereview?placeid=${value}`;
  }
  let url: URL;
  try {
    url = new URL(/^https?:\/\//i.test(value) ? value : `https://${value}`);
  } catch {
    return null;
  }
  if (url.hostname === "g.page") {
    const id = url.pathname.match(/^\/r\/([\w-]+)(\/review)?\/?$/)?.[1];
    return id ? `https://g.page/r/${id}/review` : null;
  }
  if (url.hostname === "search.google.com" && url.pathname === "/local/writereview") {
    const placeId = url.searchParams.get("placeid");
    return placeId && /^[\w-]{10,}$/.test(placeId)
      ? `https://search.google.com/local/writereview?placeid=${placeId}`
      : null;
  }
  return null;
}
