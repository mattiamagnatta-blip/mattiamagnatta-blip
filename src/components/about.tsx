import Image from "next/image";
import { about, site } from "@/content";
import { Reveal } from "./reveal";
import { Section } from "./section";

export function About() {
  return (
    <Section id="about" index="01" eyebrow="About" title={about.heading}>
      <div className="grid gap-12 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] md:gap-16">
        <Reveal>
          {/* Headshot: set `site.headshot` in content.ts to show a photo. */}
          <div className="relative aspect-[4/5] w-full max-w-sm overflow-hidden rounded-3xl border border-line bg-card">
            {site.headshot ? (
              <Image
                src={site.headshot}
                alt={`Portrait of ${site.name}`}
                fill
                sizes="(min-width: 768px) 24rem, 100vw"
                className="object-cover"
                priority
              />
            ) : (
              <div className="absolute inset-0 grid place-items-center">
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,var(--accent),transparent_60%)] opacity-15" />
                <span className="text-7xl font-extrabold tracking-tighter text-fg/15">{site.initials}</span>
                <span className="absolute bottom-4 font-mono text-[11px] uppercase tracking-widest text-muted">
                  Headshot coming soon
                </span>
              </div>
            )}
          </div>
        </Reveal>

        <div>
          {about.paragraphs.map((p, i) => (
            <Reveal key={i} delay={i * 0.08}>
              <p className="mb-6 text-lg leading-relaxed text-pretty text-muted sm:text-xl">{p}</p>
            </Reveal>
          ))}

          <div className="mt-10 grid gap-px overflow-hidden rounded-2xl border border-line bg-line sm:grid-cols-2">
            {about.focus.map((f, i) => (
              <Reveal key={f.label} delay={0.1 + i * 0.06} className="bg-bg p-6">
                <p className="font-semibold">
                  <span className="mr-2 font-mono text-xs text-accent">0{i + 1}</span>
                  {f.label}
                </p>
                <p className="mt-2 text-sm leading-relaxed text-muted">{f.blurb}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </div>
    </Section>
  );
}
