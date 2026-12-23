import { redirect } from "next/navigation";
import { LoginForm } from "@/components/forms";
import { getUser } from "@/lib/auth";
import { APP_NAME } from "@/lib/site";

export default async function Home() {
  if (await getUser()) redirect("/dashboard");
  return (
    <>
      <div className="awning" aria-hidden />
      <main className="mx-auto grid max-w-5xl gap-12 px-5 py-14 md:grid-cols-[1.25fr_1fr] md:py-24">
        <div>
          <p className="font-display text-lg font-bold text-brand">{APP_NAME}</p>
          <h1 className="mt-6 text-4xl leading-[1.05] sm:text-6xl">Ask every customer for a Google review.</h1>
          <p className="mt-6 max-w-[52ch] text-lg text-soft">
            {APP_NAME} gives your business a simple way to ask for honest reviews, and asks every customer the same way.
          </p>
          <dl className="mt-10 max-w-[56ch] space-y-5">
            {[
              ["A link and a sign", "A short link and a printable QR code that open your Google review page."],
              ["One email, one reminder", "Sent only to customers who agreed to hear from you. Anyone can unsubscribe in one click."],
              ["Help with replies", "Paste in a review, get a draft, make it yours. Nothing is final until you approve it."],
            ].map(([title, body]) => (
              <div key={title} className="border-t border-rule pt-4">
                <dt className="font-display font-bold">{title}</dt>
                <dd className="text-soft">{body}</dd>
              </div>
            ))}
          </dl>
        </div>
        <section className="panel self-start">
          <h2 className="mb-4">Sign in or get started</h2>
          <LoginForm />
        </section>
      </main>
    </>
  );
}
