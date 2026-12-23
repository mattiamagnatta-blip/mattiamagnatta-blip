import { signOut } from "@/app/actions";
import { Nav } from "@/components/nav";
import { requireBusiness } from "@/lib/auth";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { business } = await requireBusiness();
  return (
    <>
      <header className="bg-white print:hidden">
        <div className="mx-auto max-w-4xl px-5 pt-4">
          <div className="flex items-baseline justify-between gap-4">
            <p className="min-w-0 truncate font-display text-lg font-bold">{business.name}</p>
            <form action={signOut}><button className="link shrink-0 text-sm">Sign out</button></form>
          </div>
          <Nav />
        </div>
        <div className="awning" aria-hidden />
      </header>
      <main className="mx-auto max-w-4xl px-5 py-10 print:max-w-none print:p-0">{children}</main>
    </>
  );
}
