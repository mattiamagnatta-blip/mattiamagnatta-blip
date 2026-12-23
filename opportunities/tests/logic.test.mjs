import assert from "node:assert/strict";
import { test } from "node:test";
import { formatGrades, slugify } from "../lib/format.ts";
import { isDate, isEmail, isWebUrl, parseListing } from "../lib/parse-listing.ts";

const form = (o) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(o)) for (const x of [v].flat()) f.append(k, x);
  return f;
};
const valid = { name: "N", organization: "O", type: "internship", description: "D", subjects: "Science", official_url: "https://example.org/a" };

test("blank optional fields stay unknown instead of being filled in", () => {
  const { data } = parseListing(form(valid));
  for (const k of ["deadline", "cost_type", "financial_aid", "grades", "location", "format"]) assert.equal(data[k], null, k);
  assert.deepEqual(data.source_urls, ["https://example.org/a"]);
});
test("rejects unsafe links, bad dates and unknown options", () => {
  assert.ok(parseListing(form({ ...valid, official_url: "javascript:alert(1)" })).errors.official_url);
  assert.ok(parseListing(form({ ...valid, source_urls: "https://a.org javascript:x" })).errors.source_urls);
  assert.ok(parseListing(form({ ...valid, deadline: "2027-02-30" })).errors.deadline);
  assert.ok(parseListing(form({ ...valid, type: "toString" })).errors.type);
  assert.ok(parseListing(form({ ...valid, subjects: "Nope" })).errors.subjects);
});
test("helpers", () => {
  assert.ok(isEmail("a@b.co") && !isEmail("a@b") && !isEmail("a b@c.com") && !isEmail("a@b.com,c@d.com"));
  assert.ok(isWebUrl("https://x.org") && !isWebUrl("ftp://x.org") && !isWebUrl("https://u:p@x.org"));
  assert.ok(isDate("2028-02-29") && !isDate("2027-02-29"));
  assert.equal(formatGrades([12, 10, 11]), "Grades 10–12");
  assert.equal(formatGrades([9, 11]), "Grades 9, 11");
  assert.equal(formatGrades(null), "Check official site");
  assert.equal(slugify("Café & Math!"), "cafe-math");
});
