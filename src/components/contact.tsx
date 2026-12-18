import { contact, site } from "@/content";
import { Reveal } from "./reveal";

export function Contact() {
  return (
    <section id="contact" className="border-t border-line py-24 sm:py-32">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <Reveal>
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-muted">
            <span className="text-accent">06</span> / Contact
          </p>
          <h2 className="mt-4 text-[clamp(3rem,10vw,7.5rem)] leading-[0.95] font-extrabold tracking-[-0.04em]">
            {contact.heading}
          </h2>
          <p className="mt-6 max-w-xl text-lg text-pretty text-muted sm:text-xl">{contact.blurb}</p>
        </Reveal>

        <Reveal delay={0.1} className="mt-12">
          <a
            href={`mailto:${site.email}`}
            className="group inline-flex max-w-full items-center gap-3 border-b-2 border-accent pb-2 text-xl font-semibold break-all transition-colors hover:text-accent sm:text-3xl"
          >
            {site.email}
            <span aria-hidden className="transition-transform group-hover:translate-x-1">→</span>
          </a>

          <div className="mt-10 flex flex-wrap gap-3">
            <a
              href={site.linkedin}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-full border border-line px-5 py-2.5 font-medium transition-colors hover:border-fg/40"
            >
              <svg viewBox="0 0 24 24" className="size-4" fill="currentColor" aria-hidden>
                <path d="M20.45 20.45h-3.56v-5.57c0-1.33-.02-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.34V9h3.42v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28zM5.34 7.43a2.06 2.06 0 1 1 0-4.13 2.06 2.06 0 0 1 0 4.13zM7.12 20.45H3.56V9h3.56v11.45zM22.22 0H1.77C.79 0 0 .77 0 1.72v20.56C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.72V1.72C24 .77 23.2 0 22.22 0z" />
              </svg>
              LinkedIn
            </a>
            <a
              href={site.resume}
              download
              className="inline-flex items-center gap-2 rounded-full bg-fg px-5 py-2.5 font-medium text-bg transition-opacity hover:opacity-85"
            >
              Download Resume
              <span aria-hidden>↓</span>
            </a>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

async function Year() {
  "use cache";
  return new Date().getFullYear();
}

export function Footer() {
  return (
    <footer className="border-t border-line">
      <div className="mx-auto flex max-w-6xl flex-col gap-2 px-5 py-8 text-sm text-muted sm:flex-row sm:justify-between sm:px-8">
        <p>
          © <Year /> {site.name}
        </p>
        <p>{site.location}</p>
      </div>
    </footer>
  );
}
