import { z } from "zod";

const optionalText = (max: number) => z.string().trim().max(max).default("");
const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);

export const MAX_PHOTOS = 8;

/** Everything here is sent to Claude. Photos and agent contact details are not. */
export const factsSchema = z.object({
  address: z.string().trim().min(5, "Enter the full address").max(200),
  price: z.number("Enter a price").int("Use a whole dollar amount").positive("Enter a price").max(1_000_000_000),
  beds: z.number("Enter bedrooms (0 for a studio)").int("Use a whole number").min(0).max(50),
  baths: z.number("Enter bathrooms").min(0).max(50).multipleOf(0.25, "Use quarters, such as 2.5"),
  sqft: z.number("Enter square feet").int("Use a whole number").positive("Enter square feet").max(1_000_000),
  features: z.string().trim().min(10, "List at least one feature").max(3000, "Keep features under 3,000 characters"),
  photoLabels: z.array(z.string().trim().min(1).max(60)).max(MAX_PHOTOS).default([]),
  openHouse: z
    .object({ date: z.iso.date("Pick a date"), start: time, end: time })
    .refine((o) => o.end > o.start, { message: "End time must be after the start time", path: ["end"] })
    .nullable()
    .default(null),
});
export type Facts = z.infer<typeof factsSchema>;

export const agentSchema = z.object({
  name: optionalText(80),
  brokerage: optionalText(100),
  phone: optionalText(40),
  email: optionalText(120),
});
export type Agent = z.infer<typeof agentSchema>;

export const formatPrice = (price: number) => `$${price.toLocaleString("en-US")}`;

export function formatStats(f: Pick<Facts, "beds" | "baths" | "sqft">) {
  const beds = f.beds === 0 ? "Studio" : `${f.beds} bed${f.beds === 1 ? "" : "s"}`;
  return `${beds} | ${f.baths} bath${f.baths === 1 ? "" : "s"} | ${f.sqft.toLocaleString("en-US")} sq ft`;
}

function formatTime(t: string) {
  const [h, m] = t.split(":").map(Number);
  return `${h % 12 || 12}${m ? `:${String(m).padStart(2, "0")}` : ""} ${h < 12 ? "AM" : "PM"}`;
}

export function formatOpenHouse(o: Facts["openHouse"]) {
  if (!o) return "";
  // The date has no time zone, so format it in UTC to keep the day from shifting.
  const day = new Date(`${o.date}T00:00:00Z`).toLocaleDateString("en-US", {
    weekday: "long", month: "long", day: "numeric", timeZone: "UTC",
  });
  return `${day}, ${formatTime(o.start)} to ${formatTime(o.end)}`;
}

/** The exact facts given to Claude, and the text that outputs are checked against. */
export function factsForPrompt(f: Facts) {
  return {
    address: f.address,
    price: formatPrice(f.price),
    bedrooms: f.beds === 0 ? "Studio (no separate bedroom)" : f.beds,
    bathrooms: f.baths,
    square_feet: f.sqft.toLocaleString("en-US"),
    features: f.features,
    photo_labels: f.photoLabels,
    open_house: formatOpenHouse(f.openHouse) || null,
  };
}
