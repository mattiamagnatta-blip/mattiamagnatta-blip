"use client";

import Form from "next/form";
import Link from "next/link";
import { COSTS, DEADLINES, GRADES, STATES, SUBJECTS, TYPES } from "@/lib/options";
import type { Filters as F } from "@/lib/listings";

export function Filters({ value, states, active }: { value: F; states: string[]; active: number }) {
  const select = (name: keyof F, label: string, any: string, options: [string, string][]) => (
    <label className="block">
      <span className="mb-1 block text-sm font-semibold">{label}</span>
      <select name={name} defaultValue={value[name]} className="field">
        <option value="">{any}</option>
        {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
    </label>
  );
  return (
    <Form
      // Remount when the filters change elsewhere (Clear, back button) so the controls match the results.
      key={JSON.stringify(value)}
      action="/"
      scroll={false}
      onChange={(e) => { if (e.target instanceof HTMLSelectElement) e.currentTarget.requestSubmit(); }}
      className="space-y-4"
    >
      <div>
        <label htmlFor="q" className="mb-1 block text-sm font-semibold">Search</label>
        <div className="flex gap-2">
          <input id="q" name="q" type="search" defaultValue={value.q} maxLength={100} className="field" />
          <button className="btn px-4">Search</button>
        </div>
      </div>
      <details className="group lg:hidden" open={active > 0 || undefined}>
        <summary className="btn-quiet w-full">Filters{active > 0 ? ` (${active} on)` : ""}</summary>
      </details>
      <div className="hidden space-y-4 [details[open]+&]:block lg:block">
        {select("subject", "Subject", "Any subject", SUBJECTS.map((s) => [s, s]))}
        {select("grade", "Your grade when you apply", "Any grade", GRADES.map((g) => [String(g), `Grade ${g}`]))}
        {select("location", "Location", "Anywhere", [["online", "Online"], ...states.map((s): [string, string] => [s, STATES[s]])])}
        {select("cost", "Cost", "Any cost", Object.entries(COSTS))}
        {select("deadline", "Deadline", "Any deadline", Object.entries(DEADLINES).sort(([a], [b]) => (Number(a) || 999) - (Number(b) || 999)))}
        {select("aid", "Financial aid", "Any", [["yes", "Aid or fee waivers offered"]])}
        {select("type", "Type", "Any type", Object.entries(TYPES))}
        {active > 0 && <p><Link href="/" scroll={false} className="link inline-block py-2">Clear filters</Link></p>}
        <p className="text-sm text-muted">When an official site doesn’t state a detail, the listing won’t match that filter.</p>
      </div>
    </Form>
  );
}
