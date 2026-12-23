'use client';

import { useState } from 'react';

type Props = { accessKey: string; demo: boolean; recipient: string; phone?: string; buttonClass: string; extra?: { name: string; label: string } };
type Status = { kind: 'idle' | 'sending' | 'sent' | 'sample' | 'error'; text?: string };

/** Sends messages to the owner's inbox through Web3Forms, so the site needs no server. */
export function ContactForm({ accessKey, demo, recipient, phone, buttonClass, extra }: Props) {
  const [status, setStatus] = useState<Status>({ kind: 'idle' });

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    if (demo) return setStatus({ kind: 'sample', text: 'This is a sample form, so nothing was sent. On a real site, this message goes to the owner’s email.' });
    setStatus({ kind: 'sending' });
    const instead = phone ? ` Please call ${phone} instead.` : ' Please try again in a minute.';
    try {
      const res = await fetch('https://api.web3forms.com/submit', { method: 'POST', headers: { Accept: 'application/json' }, body: new FormData(form) });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.success) throw new Error();
      form.reset();
      setStatus({ kind: 'sent', text: `Thanks, your message was sent to ${recipient}.` });
    } catch {
      setStatus({ kind: 'error', text: `Your message was not sent.${instead}` });
    }
  }

  return (
    <form onSubmit={submit} action={demo ? undefined : 'https://api.web3forms.com/submit'} method="post" className="grid gap-4 text-left">
      {!demo && <input type="hidden" name="access_key" value={accessKey} />}
      <input type="hidden" name="subject" value={`New website message for ${recipient}`} />
      <input type="hidden" name="from_name" value={`${recipient} website`} />
      {/* Hidden from people. Spam bots tick it, and Web3Forms drops the message. */}
      <input type="checkbox" name="botcheck" className="hidden" tabIndex={-1} autoComplete="off" aria-hidden="true" />
      <Field label="Name"><input className="field" name="name" autoComplete="name" required maxLength={100} /></Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Email"><input className="field" type="email" name="email" autoComplete="email" required maxLength={200} /></Field>
        <Field label="Phone (optional)"><input className="field" type="tel" name="phone" autoComplete="tel" maxLength={40} /></Field>
      </div>
      {extra && <Field label={extra.label}><input className="field" name={extra.name} maxLength={150} /></Field>}
      <Field label="Message"><textarea className="field" name="message" rows={4} required maxLength={4000} /></Field>
      <button type="submit" disabled={status.kind === 'sending'} className={`min-h-12 cursor-pointer disabled:opacity-60 ${buttonClass}`}>
        {status.kind === 'sending' ? 'Sending…' : 'Send message'}
      </button>
      <p role="status" className={status.text ? 'border-l-4 border-current py-1 pl-3 font-semibold' : 'sr-only'}>{status.text}</p>
    </form>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="grid gap-1.5 text-base font-semibold">
      {label}
      <span className="font-normal">{children}</span>
    </label>
  );
}
