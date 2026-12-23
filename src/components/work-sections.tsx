import { leadership, policy, ventures } from "@/content";
import { ItemCard } from "./item-card";
import { Reveal } from "./reveal";
import { Section } from "./section";

// Cards with photos take a full row. A card left alone in its row stretches to fill it.
function ventureSpan(i: number): string {
  if (ventures[i].photos?.length) return "lg:col-span-2";
  const plainBefore = ventures.slice(0, i).filter((v) => !v.photos?.length).length;
  const plainTotal = ventures.filter((v) => !v.photos?.length).length;
  const isLastPlain = plainBefore === plainTotal - 1;
  return isLastPlain && plainTotal % 2 === 1 ? "lg:col-span-2" : "";
}

export function Ventures() {
  return (
    <Section id="ventures" index="02" eyebrow="Ventures" title="Things I've started.">
      <div className="grid gap-5 lg:grid-cols-2">
        {ventures.map((v, i) => (
          <Reveal key={v.org} delay={i * 0.1} className={ventureSpan(i)}>
            <ItemCard item={v} size="lg" />
          </Reveal>
        ))}
      </div>
    </Section>
  );
}

export function Policy() {
  return (
    <Section id="policy" index="03" eyebrow="Policy & Research" title="Research on how AI should be governed and understood.">
      <div className="grid gap-5 md:grid-cols-2">
        {policy.map((p, i) => (
          <Reveal key={p.org + p.role} delay={(i % 2) * 0.1}>
            <ItemCard item={p} />
          </Reveal>
        ))}
      </div>
    </Section>
  );
}

export function Leadership() {
  return (
    <Section id="leadership" index="04" eyebrow="Leadership & Community" title="Showing up for my community.">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {leadership.map((l, i) => (
          <Reveal key={l.org} delay={(i % 3) * 0.08} className={i === 0 ? "sm:col-span-2" : ""}>
            <ItemCard item={l} size={i === 0 ? "md" : "sm"} />
          </Reveal>
        ))}
      </div>
    </Section>
  );
}
