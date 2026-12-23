"use client";

import { useActionState } from "react";
import {
  approveReply, confirmUnsubscribe, createReply, requestLogin, saveBusiness, saveCustomers, sendEmailsToAll, verifyLogin,
  type FormState,
} from "@/app/actions";
import type { MessageKind } from "@/lib/email-template";
import { Result, SubmitButton } from "./form-bits";

const empty: FormState = {};

export function LoginForm() {
  const [state, action] = useActionState(requestLogin, empty);
  return (
    <form action={action}>
      <label className="font-semibold">Your email
        <input className="field font-normal" name="email" type="email" autoComplete="email" required defaultValue={state.values?.email} />
      </label>
      <SubmitButton className="btn mt-3 w-full" pending="Sending link…">Email me a sign-in link</SubmitButton>
      <Result state={state} />
    </form>
  );
}

export function VerifyForm({ token }: { token: string }) {
  const [state, action] = useActionState(verifyLogin, empty);
  return (
    <form action={action}>
      <input type="hidden" name="token" value={token} />
      <SubmitButton pending="Signing in…">Sign in</SubmitButton>
      <Result state={state} />
    </form>
  );
}

export function BusinessForm({ initial, submit }: { initial: Record<string, string>; submit: string }) {
  const [state, action] = useActionState(saveBusiness, empty);
  const values = state.values ?? initial;
  return (
    <form action={action} className="space-y-5">
      <label className="block font-semibold">Business name
        <input className="field font-normal" name="name" required maxLength={80} defaultValue={values.name} autoComplete="organization" />
      </label>
      <label className="block font-semibold">Mailing address
        <textarea className="field font-normal" name="address" required rows={3} maxLength={300} defaultValue={values.address} />
        <span className="mt-1 block text-sm font-normal text-soft">Shown at the bottom of every email, as anti-spam law requires. A registered P.O. box is fine.</span>
      </label>
      <label className="block font-semibold">Google review link
        <input className="field font-normal" name="reviewUrl" required maxLength={500} defaultValue={values.reviewUrl} placeholder="https://g.page/r/…/review" />
        <span className="mt-1 block text-sm font-normal text-soft">On a computer, open your Google Business Profile, choose Read reviews, then Get more reviews, and copy the link.</span>
      </label>
      <div><SubmitButton pending="Saving…">{submit}</SubmitButton><Result state={state} /></div>
    </form>
  );
}

export function CustomerForm({ methods }: { methods: readonly string[] }) {
  const [state, action] = useActionState(saveCustomers, empty);
  return (
    <form action={action} className="space-y-4">
      <label className="block font-semibold">Customers, one per line
        <textarea className="field font-normal" name="people" rows={5} required defaultValue={state.values?.people} placeholder={"Dana Lee, dana@example.com\nSam Ortiz, sam@example.com"} />
      </label>
      <label className="block font-semibold">How did they agree?
        <select key={state.values?.method} className="field font-normal" name="method" required defaultValue={state.values?.method ?? ""}>
          <option value="" disabled>Choose one</option>
          {methods.map((m) => <option key={m}>{m}</option>)}
        </select>
      </label>
      <label className="flex gap-3">
        <input className="mt-1 size-5 shrink-0 accent-brand" type="checkbox" name="consent" required />
        <span>Everyone listed agreed to be emailed by my business.</span>
      </label>
      <div><SubmitButton pending="Adding…">Add customers</SubmitButton><Result state={state} /></div>
    </form>
  );
}

export function SendForm({ kind, count, label }: { kind: MessageKind; count: number; label: string }) {
  const [state, action] = useActionState(sendEmailsToAll.bind(null, kind), empty);
  return (
    <form action={action}>
      <SubmitButton disabled={count === 0} pending="Sending…" confirm={`${label}? This can't be undone.`}>{label}</SubmitButton>
      <Result state={state} />
    </form>
  );
}

export function UnsubscribeForm({ token, business }: { token: string; business: string }) {
  const [state, action] = useActionState(confirmUnsubscribe.bind(null, token), empty);
  if (state.ok) return <p aria-live="polite" className="mt-4">You&apos;re unsubscribed. {business} won&apos;t email you through us again.</p>;
  return (
    <form action={action} className="mt-4">
      <p className="mb-5">Stop all review emails from {business}?</p>
      <SubmitButton pending="Unsubscribing…">Unsubscribe</SubmitButton>
      <Result state={state} />
    </form>
  );
}

export function ReviewForm() {
  const [state, action] = useActionState(createReply, empty);
  return (
    <form action={action} className="space-y-4">
      <label className="block font-semibold">Review
        <textarea className="field font-normal" name="review" rows={5} maxLength={5000} defaultValue={state.values?.review} placeholder="Paste the review from Google" />
      </label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block font-semibold">Reviewer&apos;s name <span className="font-normal text-soft">(optional)</span>
          <input className="field font-normal" name="reviewer" maxLength={80} defaultValue={state.values?.reviewer} />
        </label>
        <label className="block font-semibold">Stars <span className="font-normal text-soft">(optional)</span>
          <select key={state.values?.stars} className="field font-normal" name="stars" defaultValue={state.values?.stars ?? ""}>
            <option value="">Not set</option>
            {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n}</option>)}
          </select>
        </label>
      </div>
      <div><SubmitButton pending="Drafting…">Draft a reply</SubmitButton><Result state={state} /></div>
    </form>
  );
}

export function ApproveForm({ id, draft }: { id: string; draft: string }) {
  const [state, action] = useActionState(approveReply.bind(null, id), empty);
  return (
    <form action={action}>
      <label className="block font-semibold">{draft ? "AI draft. Edit it so it's true and sounds like you." : "Your reply"}
        <textarea className="field font-normal" name="reply" rows={6} maxLength={4000} required defaultValue={state.values?.reply ?? draft} />
      </label>
      <SubmitButton className="btn mt-3" pending="Approving…">Approve reply</SubmitButton>
      <Result state={state} />
    </form>
  );
}
