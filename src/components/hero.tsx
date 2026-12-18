"use client";

import { motion, useReducedMotion } from "motion/react";
import { hero, site } from "@/content";

const ease = [0.22, 1, 0.36, 1] as const;

export function Hero() {
  const reduce = useReducedMotion();
  const [first, ...rest] = site.name.split(" ");
  const rise = (delay: number) =>
    reduce
      ? {}
      : {
          initial: { opacity: 0, y: 28 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.8, delay, ease },
        };

  return (
    <section id="top" className="relative isolate flex min-h-dvh items-center overflow-hidden pt-16">
      <div className="bg-grid absolute inset-0 -z-10" aria-hidden />
      <div
        aria-hidden
        className="absolute -top-40 right-[-10%] -z-10 size-[36rem] rounded-full bg-accent/20 blur-[120px]"
      />

      <div className="mx-auto w-full max-w-6xl px-5 sm:px-8">
        <motion.p
          {...rise(0)}
          className="inline-flex items-center gap-2 rounded-full border border-line bg-card/60 px-3 py-1 font-mono text-[11px] uppercase tracking-[0.18em] text-muted backdrop-blur sm:text-xs"
        >
          <span className="size-1.5 rounded-full bg-accent" />
          {site.school} · {site.classOf}
        </motion.p>

        <motion.h1
          {...rise(0.1)}
          className="mt-8 text-[clamp(3.25rem,17vw,9.5rem)] leading-[0.9] font-extrabold tracking-[-0.045em]"
        >
          {first}
          <br />
          <span className="text-accent">{rest.join(" ")}</span>
        </motion.h1>

        <motion.p
          {...rise(0.2)}
          className="mt-8 max-w-xl text-lg text-pretty text-muted sm:text-2xl sm:leading-snug"
        >
          {site.tagline}.
        </motion.p>

        <motion.div {...rise(0.3)} className="mt-10 flex flex-wrap gap-3">
          <a
            href={hero.primaryCta.href}
            className="group inline-flex items-center gap-2 rounded-full bg-accent px-6 py-3 font-semibold text-accent-fg transition-transform hover:-translate-y-0.5"
          >
            {hero.primaryCta.label}
            <span aria-hidden className="transition-transform group-hover:translate-x-0.5">→</span>
          </a>
          <a
            href={hero.secondaryCta.href}
            className="inline-flex items-center rounded-full border border-line px-6 py-3 font-semibold transition-colors hover:border-fg/40"
          >
            {hero.secondaryCta.label}
          </a>
        </motion.div>
      </div>
    </section>
  );
}
