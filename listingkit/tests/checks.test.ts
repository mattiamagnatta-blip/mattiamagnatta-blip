import assert from "node:assert/strict";
import { test } from "node:test";
import { checkFacts, checkHousing, checkOutput } from "../lib/checks";
import { buildKit, modelOutputSchema } from "../lib/kit";
import { factsSchema, formatOpenHouse, formatStats } from "../lib/listing";
import { SAMPLE_AGENT, SAMPLE_FACTS, SAMPLE_OUTPUT } from "../lib/sample";

test("flags common Fair Housing problems", () => {
  for (const phrase of [
    "Perfect for a growing family", "family-friendly street", "no children", "adults only", "Great for young professionals",
    "ideal for empty nesters", "able-bodied tenants", "safe neighborhood", "top-rated schools", "near the church",
    "master bedroom", "No Section 8", "Jewish community", "bachelor pad", "a 55+ community", "low crime",
  ]) assert.ok(checkHousing(phrase).length > 0, `missed: ${phrase}`);
});

test("reports overlapping matches once", () => {
  assert.deepEqual(checkHousing("Perfect for a growing family").map((f) => f.phrase), ["Perfect for a growing family"]);
});

test("leaves ordinary property wording alone", () => {
  for (const phrase of [
    "family room", "single-family home", "walk-in closet", "black granite", "white cabinets", "Spanish-style roof",
    "French doors", "two-story home", "primary bedroom", "quiet dishwasher", "near Elm School",
  ]) assert.deepEqual(checkHousing(phrase), [], `false alarm: ${phrase}`);
});

test("flags numbers and features the agent did not enter", () => {
  const phrases = checkFacts("5 bedrooms, a three-car garage, pool and lake views near 1,940 trees", SAMPLE_FACTS).map((f) => f.phrase);
  assert.deepEqual(phrases, ["5", "pool", "views"]);
  assert.deepEqual(checkFacts("built in 1987 for $725,000", SAMPLE_FACTS).map((f) => f.phrase), ["1987"]);
});

test("does not flag entered facts written another way", () => {
  assert.deepEqual(checkFacts("A 2-car garage, 1940 sq ft, three bedrooms, Fenced yard", SAMPLE_FACTS).filter((f) => f.phrase !== "yard"), []);
});

test("the sample passes every check", () => {
  factsSchema.parse(SAMPLE_FACTS);
  modelOutputSchema.parse(SAMPLE_OUTPUT);
  const kit = buildKit(SAMPLE_OUTPUT, SAMPLE_FACTS, SAMPLE_AGENT);
  const { leftOut, ...outputs } = kit;
  assert.deepEqual(leftOut, []);
  const text = JSON.stringify(outputs).replace(/\\n/g, "\n");
  assert.deepEqual(checkOutput(text, SAMPLE_FACTS, Object.values(SAMPLE_AGENT).join("\n")), []);
  assert.ok(kit.mls.long.length <= 1000);
  assert.match(kit.video, /\[0:25-0:30\]/);
});

test("validates and formats facts", () => {
  assert.equal(factsSchema.safeParse({ ...SAMPLE_FACTS, price: 0 }).success, false);
  assert.equal(factsSchema.safeParse({ ...SAMPLE_FACTS, baths: 2.3 }).success, false);
  assert.equal(factsSchema.safeParse({ ...SAMPLE_FACTS, openHouse: { date: "2027-03-13", start: "16:00", end: "13:00" } }).success, false);
  assert.equal(formatOpenHouse(SAMPLE_FACTS.openHouse), "Saturday, March 13, 1 PM to 4 PM");
  assert.equal(formatStats({ beds: 0, baths: 1, sqft: 500 }), "Studio | 1 bath | 500 sq ft");
});
