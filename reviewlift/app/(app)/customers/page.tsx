import type { Metadata } from "next";
import Link from "next/link";
import { removeCustomer } from "@/app/actions";
import { SubmitButton } from "@/components/form-bits";
import { CustomerForm } from "@/components/forms";
import { requireBusiness } from "@/lib/auth";
import { CONSENT_METHODS, listCustomers, type CustomerRow } from "@/lib/customers";

export const metadata: Metadata = { title: "Customers" };

const day = (d: Date) => d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

function status(c: CustomerRow) {
  if (c.unsubscribed) return "Unsubscribed";
  if (c.request_status === "failed" || c.reminder_status === "failed") return "Couldn't be emailed. Check the address.";
  if (c.reminder_at) return `Reminded ${day(c.reminder_at)}`;
  if (c.request_at) return `Asked ${day(c.request_at)}`;
  if (c.request_status === "sending") return "Email not confirmed";
  return "Not asked yet";
}

export default async function Customers() {
  const { business } = await requireBusiness();
  const customers = await listCustomers(business.id);
  return (
    <div className="space-y-10">
      <h1>Customers</h1>
      <section className="grid gap-6 md:grid-cols-[1fr_1.6fr]">
        <div>
          <h2>Add customers</h2>
          <p className="mt-2 text-soft">Add everyone who agreed to be contacted, not only the people you expect to leave a good review.</p>
        </div>
        <div className="panel"><CustomerForm methods={CONSENT_METHODS} /></div>
      </section>
      <section>
        <h2>Your list</h2>
        {customers.length === 0 ? <p className="mt-2 text-soft">No customers yet.</p> : (
          <>
            <p className="mt-1 text-soft">Send requests from the <Link className="link" href="/dashboard">dashboard</Link>.</p>
            <ul className="mt-4 divide-y divide-rule rounded-lg border border-rule bg-white">
              {customers.map((c) => (
                <li key={c.id} className="grid gap-x-4 gap-y-1 px-5 py-3 sm:grid-cols-[1.4fr_1fr_auto] sm:items-center">
                  <div className="min-w-0">
                    <p className="font-semibold wrap-anywhere">{c.name || c.email}</p>
                    {c.name && <p className="text-sm text-soft wrap-anywhere">{c.email}</p>}
                  </div>
                  <div className="text-sm">
                    <p>{status(c)}</p>
                    <p className="text-soft">Agreed {c.consent_method.toLowerCase()}, added {day(c.consent_at)}</p>
                  </div>
                  <form action={removeCustomer}>
                    <input type="hidden" name="id" value={c.id} />
                    <SubmitButton className="link py-2 text-sm" aria-label={`Remove ${c.name || c.email}`} confirm={`Remove ${c.name || c.email} from your list?`}>Remove</SubmitButton>
                  </form>
                </li>
              ))}
            </ul>
            {customers.length === 1000 && <p className="mt-2 text-sm text-soft">Showing your newest 1,000 customers.</p>}
          </>
        )}
      </section>
    </div>
  );
}
