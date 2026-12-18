"use client";

import { motion, useReducedMotion, useScroll, useSpring } from "motion/react";
import { useRef } from "react";
import { leadership, policy, ventures, type Item } from "@/content";
import { formatRange } from "@/lib/dates";
import { Section } from "./section";

const groups: [string, Item[]][] = [
  ["Venture", ventures],
  ["Policy & Research", policy],
  ["Leadership", leadership],
];

// Built automatically from content.ts, newest first.
const entries = groups
  .flatMap(([category, items]) =>
    items.filter((i) => i.date).map((item) => ({ category, item, date: item.date! })),
  )
  .sort((a, b) => b.date.start.localeCompare(a.date.start));

export function Timeline() {
  const ref = useRef<HTMLOListElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 75%", "end 60%"] });
  const progress = useSpring(scrollYProgress, { stiffness: 120, damping: 30 });

  return (
    <Section id="timeline" index="05" eyebrow="Timeline" title="The path so far.">
      <ol ref={ref} className="relative">
        {/* Track + scroll-linked fill */}
        <div aria-hidden className="absolute top-2 bottom-2 left-[7px] w-px bg-line md:left-[calc(10rem+7px)]" />
        <motion.div
          aria-hidden
          style={{ scaleY: reduce ? 1 : progress }}
          className="absolute top-2 bottom-2 left-[7px] w-px origin-top bg-accent md:left-[calc(10rem+7px)]"
        />

        {entries.map(({ category, item, date }, i) => (
          <motion.li
            key={item.org + item.role}
            initial={reduce ? false : { opacity: 0, x: -16 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, margin: "-60px" }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1], delay: 0.05 }}
            className={`relative grid grid-cols-[15px_1fr] gap-x-6 md:grid-cols-[10rem_15px_1fr] ${
              i < entries.length - 1 ? "pb-10" : ""
            }`}
          >
            <p className="col-start-2 font-mono text-xs text-muted md:col-start-1 md:row-start-1 md:pt-0.5 md:pr-6 md:text-right">
              {formatRange(date)}
            </p>
            <span
              aria-hidden
              className="col-start-1 row-span-3 row-start-1 mt-1 size-[15px] rounded-full border-2 border-accent bg-bg md:col-start-2"
            />
            <div className="col-start-2 mt-2 md:col-start-3 md:row-start-1 md:mt-0">
              <p className="text-[11px] font-medium uppercase tracking-[0.15em] text-accent">{category}</p>
              <h3 className="mt-1 text-lg font-semibold tracking-tight sm:text-xl">
                {item.role} · <span className="text-muted">{item.org}</span>
              </h3>
              <p className="mt-1 max-w-2xl text-sm leading-relaxed text-pretty text-muted">
                {item.title ? `“${item.title}.” ` : ""}
                {item.description}
              </p>
            </div>
          </motion.li>
        ))}
      </ol>
    </Section>
  );
}
