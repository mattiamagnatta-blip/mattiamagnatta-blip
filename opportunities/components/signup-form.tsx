"use client";

import { useActionState } from "react";
import { signupAction, type SignupState } from "@/app/actions";

export function SignupForm() {
  const [state, action, pending] = useActionState<SignupState, FormData>(signupAction, {});
  if (state.ok)
    return <p role="status" className="self-center text-lg"><strong>Check your inbox.</strong> If {state.email} isn’t already signed up, we’ve sent a link to confirm it.</p>;
  return (
    <form action={action} className="self-center" noValidate>
      <label htmlFor="email" className="mb-1 block font-semibold">Email address</label>
      <div className="flex flex-col gap-2 sm:flex-row">
        <input key={state.email} id="email" name="email" type="email" autoComplete="email" required defaultValue={state.email}
          aria-invalid={Boolean(state.error)} aria-describedby={state.error ? "email-error" : undefined} className="field" />
        <button className="btn shrink-0" disabled={pending}>{pending ? "Signing up…" : "Sign up"}</button>
      </div>
      <input name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />
      {state.error && <p id="email-error" role="alert" className="mt-2 font-semibold text-bad">{state.error}</p>}
    </form>
  );
}
