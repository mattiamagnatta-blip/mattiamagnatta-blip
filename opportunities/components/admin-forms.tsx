"use client";

import { useActionState } from "react";
import type { ListingFormState } from "@/app/actions";
import { saveListingAction, signInAction } from "@/app/admin/actions";
import type { FormValues } from "@/lib/parse-listing";
import { ListingFields, TextField } from "./listing-fields";

export function LoginForm() {
  const [state, action, pending] = useActionState(signInAction, {} as { error?: string });
  return (
    <form action={action} className="max-w-sm space-y-4">
      <div>
        <label htmlFor="password" className="mb-1 block font-semibold">Password</label>
        <input id="password" name="password" type="password" autoComplete="current-password" required className="field"
          aria-invalid={Boolean(state.error)} aria-describedby={state.error ? "password-error" : undefined} />
        {state.error && <p id="password-error" role="alert" className="mt-1 font-semibold text-bad">{state.error}</p>}
      </div>
      <button className="btn" disabled={pending}>Sign in</button>
    </form>
  );
}

export function EditForm({ id, status, initial }: { id?: string; status: string; initial: FormValues }) {
  const [state, action, pending] = useActionState<ListingFormState, FormData>(saveListingAction, { errors: {}, values: initial, n: 0 });
  const { errors, values } = state;
  const button = (intent: string, label: string, cls = "btn-quiet") => <button name="intent" value={intent} disabled={pending} className={cls}>{label}</button>;
  return (
    <form action={action} key={state.n} noValidate className="space-y-6">
      {Object.keys(errors).length > 0 && <p role="alert" className="rounded-md border border-bad p-4 font-semibold text-bad">Nothing was saved. Fix the answers marked below.</p>}
      {id && <input type="hidden" name="id" value={id} />}
      <ListingFields values={values} errors={errors} />
      <TextField values={values} errors={errors} name="source_urls" label="Source links" rows={4} hint="The official pages these facts came from, one per line. Shown on the listing." />
      <div className="sticky bottom-0 -mx-4 space-y-3 border-t border-line bg-white p-4">
        <label className="flex items-start gap-3 font-semibold">
          <input type="checkbox" name="verified" className="mt-0.5 size-5 shrink-0 accent-ink" aria-describedby={errors.verified ? "verified-error" : undefined} />
          I checked every detail against the official page today
        </label>
        {errors.verified && <p id="verified-error" className="font-semibold text-bad">{errors.verified}</p>}
        <div className="flex flex-wrap gap-3">
          {button("save", "Save", status === "approved" ? "btn" : "btn-quiet")}
          {status !== "approved" && button("approve", "Approve and publish", "btn")}
          {status === "pending" && id && button("reject", "Reject")}
          {status === "approved" && button("archive", "Take down")}
        </div>
      </div>
    </form>
  );
}
