import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { Email, SendResult } from "@/lib/mailer";

const outbox: Email[] = [];
let nextResult: SendResult | null = null;
vi.mock("@/lib/mailer", () => ({
  sendEmails: async (emails: Email[]) => {
    const result = nextResult ?? { outcome: "accepted", failedIndexes: [] };
    if (result.outcome === "accepted") outbox.push(...emails.filter((_, i) => !result.failedIndexes.includes(i)));
    return result;
  },
}));

const url = process.env.TEST_DATABASE_URL;
if (!url) throw new Error("Set TEST_DATABASE_URL to an empty throwaway Postgres database. The tests wipe it.");
process.env.DATABASE_URL = url;
process.env.APP_URL = "https://app.test";

const { db } = await import("@/lib/db");
const { addCustomers, parseCustomerLines } = await import("@/lib/customers");
const { dashboardStats, sendCounts, sendNextBatch, unsubscribe } = await import("@/lib/review-requests");
const { reviewEmail } = await import("@/lib/email-template");
const { normalizeReviewUrl } = await import("@/lib/google-url");
const { visit } = await import("@/lib/visits");
type Business = import("@/lib/review-requests").Business;

let business: Business;
const GOOGLE = "https://g.page/r/abc123/review";
const send = (kind: "request" | "reminder") => sendNextBatch(business, "owner@shop.test", kind);
const add = (...emails: string[]) => addCustomers(business.id, emails.map((email) => ({ name: "", email })), "In person");
const age = (days: number) => db().query("update messages set sent_at = sent_at - make_interval(days => $1), created_at = created_at - make_interval(days => $1)", [days]);
const tokenIn = (email: Email) => email.text.match(/\/u\/(\w+)/)![1];

beforeAll(async () => {
  const { migrate } = await import("../scripts/migrate.mjs" as string);
  await migrate(url);
});
beforeEach(async () => {
  outbox.length = 0;
  nextResult = null;
  await db().query("truncate users cascade");
  const user = await db().query("insert into users (email) values ('owner@shop.test') returning id");
  const { rows } = await db().query(
    `insert into businesses (owner_id, slug, name, mailing_address, google_review_url)
     values ($1, 'shop234', 'Corner Shop', '1 Main St, Springfield, IL 62701', $2) returning *`, [user.rows[0].id, GOOGLE]);
  business = rows[0];
});
afterAll(() => db().end());

describe("asking", () => {
  it("sends one request and one reminder per person, ever", async () => {
    await add("a@x.test", "b@x.test");
    expect((await send("request")).sent).toBe(2);
    expect((await send("request")).sent).toBe(0);
    expect((await send("reminder")).sent).toBe(0); // too soon
    await age(4);
    expect((await send("reminder")).sent).toBe(2);
    await age(30);
    expect((await send("reminder")).sent).toBe(0);
    expect((await send("request")).sent).toBe(0);
    expect(outbox).toHaveLength(4);
  });

  it("doesn't double-send when the button is pressed twice at once", async () => {
    await add("a@x.test", "b@x.test", "c@x.test");
    await Promise.all([send("request"), send("request"), send("request")]);
    expect(outbox.map((e) => e.to).sort()).toEqual(["a@x.test", "b@x.test", "c@x.test"]);
  });

  it("doesn't ask someone again after they are removed and re-added", async () => {
    await add("a@x.test");
    await send("request");
    await db().query("delete from customers");
    await add("A@x.test");
    expect((await send("request")).sent).toBe(0);
  });

  it("reminds people whether or not they clicked", async () => {
    await add("clicked@x.test", "ignored@x.test");
    await send("request");
    await visit(new Request("https://app.test/e/x", { headers: { "user-agent": "Mozilla/5.0" } }), "email", tokenIn(outbox[0]));
    await age(4);
    expect((await send("reminder")).sent).toBe(2);
  });

  it("gives everyone identical wording", async () => {
    const make = (customerName: string) => reviewEmail({ kind: "request", businessName: "Shop", mailingAddress: "1 Main St", customerName, token: "t" });
    expect(make("Ann").text.replace("Ann", "")).toBe(make("Bob").text.replace("Bob", ""));
  });

  it("stops at the daily limit", async () => {
    await add(...Array.from({ length: 320 }, (_, i) => `p${i}@x.test`));
    for (let i = 0; i < 3; i++) expect((await send("request")).sent).toBe(100);
    expect((await send("request")).error).toMatch(/limit/);
  });
});

describe("delivery problems", () => {
  it("can try again when the provider definitely refused", async () => {
    await add("a@x.test");
    nextResult = { outcome: "rejected", reason: "No." };
    expect((await send("request")).error).toMatch(/Nothing was sent/);
    nextResult = null;
    expect((await send("request")).sent).toBe(1);
  });

  it("never resends or counts when the outcome is unknown", async () => {
    await add("a@x.test");
    nextResult = { outcome: "unknown" };
    await send("request");
    nextResult = null;
    expect((await send("request")).sent).toBe(0);
    expect((await dashboardStats(business.id)).requests).toBe(0);
  });

  it("marks single bad addresses without blocking the rest", async () => {
    await add("bad@x.test", "good@x.test");
    nextResult = { outcome: "accepted", failedIndexes: [0] };
    expect(await send("request")).toEqual({ sent: 1, failed: 1 });
    nextResult = null;
    await age(4);
    expect((await sendCounts(business.id)).reminder).toBe(1);
  });
});

describe("unsubscribing", () => {
  it("blocks reminders, survives removal and re-adding, and is per business", async () => {
    await add("a@x.test");
    await send("request");
    await age(4);
    expect(await unsubscribe(tokenIn(outbox[0]))).toBe(true);
    expect(await unsubscribe(tokenIn(outbox[0]))).toBe(true); // twice is fine
    expect((await send("reminder")).sent).toBe(0);
    await db().query("delete from customers");
    expect(await add("a@x.test")).toEqual({ added: 0, skipped: 1 });
    expect(await unsubscribe("nope")).toBe(false);
  });

  it("is in every email, with the address and one-click headers", async () => {
    for (const kind of ["request", "reminder"] as const) {
      const e = reviewEmail({ kind, businessName: "A <b>&", mailingAddress: "1 Main St\nTown", customerName: "", token: "tok" });
      for (const body of [e.text, e.html]) {
        expect(body).toContain("https://app.test/u/tok");
        expect(body).toContain("1 Main St");
      }
      expect(e.html).not.toContain("<b>");
      expect(e.headers["List-Unsubscribe"]).toBe("<https://app.test/api/unsubscribe/tok>");
    }
  });
});

describe("links", () => {
  it("go straight to Google and count people, not bots", async () => {
    const hit = (agent: string, method = "GET") =>
      visit(new Request("https://app.test/q/shop234", { method, headers: { "user-agent": agent } }), "qr", "SHOP234");
    const res = await hit("Mozilla/5.0 (iPhone)");
    expect([res.status, res.headers.get("location")]).toEqual([302, GOOGLE]);
    await hit("Googlebot/2.1");
    await hit("Mozilla/5.0", "HEAD");
    expect((await dashboardStats(business.id)).qr).toBe(1);
  });

  it("accept only Google review addresses", () => {
    expect(normalizeReviewUrl("g.page/r/CabC-1_x")).toBe("https://g.page/r/CabC-1_x/review");
    expect(normalizeReviewUrl("https://search.google.com/local/writereview?placeid=ChIJN1t_tDeuEmsRUsoyG83frY4&x=1"))
      .toBe("https://search.google.com/local/writereview?placeid=ChIJN1t_tDeuEmsRUsoyG83frY4");
    expect(normalizeReviewUrl("ChIJN1t_tDeuEmsRUsoyG83frY4")).toContain("writereview?placeid=ChIJ");
    for (const bad of ["", "https://evil.test/r/abc/review", "https://g.page.evil.test/r/abc/review", "https://g.page@evil.test/r/a/review", "javascript:alert(1)", "https://survey.test/happy?"]) {
      expect(normalizeReviewUrl(bad)).toBeNull();
    }
  });
});

it("reads pasted customer lists", () => {
  expect(parseCustomerLines('Dana Lee, Dana@X.test\nsam@x.test\n"Ortiz, Sam",sam2@x.test\nnot an email')).toEqual({
    customers: [
      { name: "Dana Lee", email: "dana@x.test" },
      { name: "", email: "sam@x.test" },
      { name: "Ortiz Sam", email: "sam2@x.test" },
    ],
    invalid: ["not an email"],
  });
});
