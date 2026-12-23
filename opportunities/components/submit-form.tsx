"use client";

import { useActionState } from "react";
import { submitListingAction, type ListingFormState } from "@/app/actions";
import { ListingFields, TextField } from "./listing-fields";

export function SubmitForm() {
  const [state, action, pending] = useActionState<ListingFormState, FormData>(submitListingAction, { errors: {}, values: {}, n: 0 });
  const failed = Object.keys(state.errors).length > 0;
  return (
    <form action={action} key={state.n} noValidate className="space-y-6">
      {failed && <p role="alert" className="rounded-md border border-bad p-4 font-semibold text-bad">{state.errors.form ?? "Some answers need fixing. They’re marked below."}</p>}
      <ListingFields values={state.values} errors={state.errors} />
      <TextField values={state.values} errors={state.errors} name="submitter_email" type="email" label="Your email" hint="Only used to ask about this submission. Never published." />
      <input name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />
      <button className="btn" disabled={pending}>{pending ? "Sending…" : "Send for review"}</button>
    </form>
  );
}
