import { Filters } from "@/components/filters";
import { ListingRow } from "@/components/listing-row";
import { SignupForm } from "@/components/signup-form";
import { readFilters, searchListings, visibleStates } from "@/lib/listings";

export default async function Home({ searchParams }: PageProps<"/">) {
  const filters = readFilters(await searchParams);
  const [listings, states] = await Promise.all([searchListings(filters), visibleStates()]);
  const active = Object.entries(filters).filter(([k, v]) => k !== "q" && v).length;

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6">
      <div className="py-8 sm:py-12">
        <h1 className="max-w-3xl text-3xl font-bold leading-tight tracking-tight sm:text-5xl">
          Find your next summer program, internship, competition or fellowship
        </h1>
        <p className="mt-4 max-w-prose text-lg text-muted">
          For high school students. Every listing links to its official page and shows when we last checked it.
        </p>
      </div>
      <div className="grid gap-x-12 gap-y-8 lg:grid-cols-[17rem_1fr]">
        <aside aria-label="Search and filters"><Filters value={filters} states={states} active={active} /></aside>
        <section aria-label="Results">
          <p role="status" className="pb-3 font-semibold">
            {listings.length} {listings.length === 1 ? "opportunity" : "opportunities"}, {listings.some((o) => o.sponsored_until) && "sponsored first, then "}soonest deadline first
          </p>
          {listings.length ? (
            <ul className="border-b border-line">{listings.map((o) => <ListingRow key={o.id} o={o} />)}</ul>
          ) : (
            <p className="border-t border-line py-10 text-lg">Nothing matches all of those choices. Try removing a filter.</p>
          )}
        </section>
      </div>
      <section id="weekly-email" className="mt-16 grid gap-6 rounded-lg bg-wash p-6 sm:p-10 md:grid-cols-2">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Get upcoming deadlines by email</h2>
          <p className="mt-2 text-muted">One free email a week. We only ask for your email address, and unsubscribing deletes it.</p>
        </div>
        <SignupForm />
      </section>
    </div>
  );
}
