import type { Metadata } from "next";
import { Header } from "@/components/Header";
import { PLAN, SINGLE, dollars } from "@/lib/plans";
import { requireUser, userClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Account" };

type Allowance = {
  free_left: boolean;
  credits: number;
  plan: { status: string; active: boolean; left: number; period_end: string; cancels_at: string | null } | null;
};

const NOTICES: Record<string, [good: boolean, text: string]> = {
  paid: [true, "Payment received. Thank you!"],
  "payment-pending": [true, "Your payment is being confirmed. Refresh this page in a minute."],
  "payments-off": [false, "Payments aren't set up on this site yet."],
  "has-plan": [false, "You already have a plan. Use Manage billing to change it."],
  "checkout-failed": [false, "Checkout couldn't be opened. Please try again."],
  "billing-failed": [false, "The billing page couldn't be opened. Please try again."],
};

const day = (d: string) => new Date(d).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });

export default async function AccountPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const user = await requireUser("/account");
  const { data, error } = await (await userClient()).rpc("my_allowance", { p_per_period: PLAN.listings });
  if (error) throw error;
  const { free_left, credits, plan } = data as Allowance;
  const noticeKey = (await searchParams).notice;
  const notice = typeof noticeKey === "string" ? NOTICES[noticeKey] : undefined;
  const hasPlan = plan !== null && !["canceled", "incomplete_expired"].includes(plan.status);

  return (
    <>
      <Header />
      <main className="mx-auto max-w-3xl space-y-6 px-4 py-6 sm:px-6 sm:py-8">
        <h1 className="font-display text-2xl font-bold sm:text-3xl">Account</h1>
        {notice && <p role="status" className={`rounded-md px-3 py-2 ${notice[0] ? "bg-brand-soft" : "bg-care-soft text-care"}`}>{notice[1]}</p>}

        <section className="rounded-lg border border-line bg-panel p-5">
          <h2 className="font-display text-lg font-bold">Listings you can create</h2>
          <dl className="mt-3 divide-y divide-line">
            <div className="flex justify-between gap-4 py-2"><dt>Free listing</dt><dd className="font-semibold">{free_left ? "1 available" : "Used"}</dd></div>
            <div className="flex justify-between gap-4 py-2"><dt>Single listings bought</dt><dd className="font-semibold">{credits} available</dd></div>
            {plan?.active && (
              <div className="flex justify-between gap-4 py-2">
                <dt>{PLAN.name}<span className="block text-sm text-muted">{plan.cancels_at ? `Ends ${day(plan.cancels_at)}` : `Renews ${day(plan.period_end)}`}</span></dt>
                <dd className="font-semibold">{plan.left} of {PLAN.listings} left</dd>
              </div>
            )}
          </dl>
          {hasPlan && !plan.active && (
            <p className="mt-3 rounded-md bg-care-soft px-3 py-2 text-sm text-care">Your plan is paused because of a payment problem. Open Manage billing to fix it.</p>
          )}
          {hasPlan && <form action="/api/billing" method="post" className="mt-4"><button className="btn btn-quiet">Manage billing</button></form>}
        </section>

        <section className="grid gap-4 sm:grid-cols-2">
          <form action="/api/checkout" method="post" className="flex flex-col rounded-lg border border-line bg-panel p-5">
            <h2 className="font-display text-lg font-bold">{SINGLE.name}</h2>
            <p className="mt-1 mb-4 flex-1 text-muted">{dollars(SINGLE.cents)} once, for one home. It doesn&apos;t expire.</p>
            <button name="kind" value="single" className="btn btn-quiet">Buy one listing</button>
          </form>
          {!hasPlan && (
            <form action="/api/checkout" method="post" className="flex flex-col rounded-lg border border-line bg-panel p-5">
              <h2 className="font-display text-lg font-bold">{PLAN.name}</h2>
              <p className="mt-1 mb-4 flex-1 text-muted">{dollars(PLAN.cents)} a month for up to {PLAN.listings} listings. Cancel anytime.</p>
              <button name="kind" value="plan" className="btn btn-primary">Start the plan</button>
            </form>
          )}
        </section>

        <section className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-muted">Signed in as {user.email}</p>
          <form action="/auth/signout" method="post"><button className="btn btn-quiet">Sign out</button></form>
        </section>
      </main>
    </>
  );
}
