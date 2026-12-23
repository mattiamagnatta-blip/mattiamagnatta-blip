"use client";

import { useState } from "react";
import { checkHousing } from "@/lib/checks";
import { type Agent, type Facts, MAX_PHOTOS, agentSchema, factsSchema } from "@/lib/listing";
import { type Photo, readPhoto } from "@/lib/photos";
import { SAMPLE_AGENT, SAMPLE_FACTS } from "@/lib/sample";
import { Flags } from "./Flags";

const EMPTY = {
  address: "", price: "", beds: "", baths: "", sqft: "", features: "",
  date: "", start: "", end: "", name: "", brokerage: "", phone: "", email: "",
};
type Values = typeof EMPTY;
type Key = keyof Values;

const SAMPLE: Values = {
  address: SAMPLE_FACTS.address, price: String(SAMPLE_FACTS.price), beds: String(SAMPLE_FACTS.beds),
  baths: String(SAMPLE_FACTS.baths), sqft: String(SAMPLE_FACTS.sqft), features: SAMPLE_FACTS.features,
  ...SAMPLE_FACTS.openHouse!, ...SAMPLE_AGENT,
};

const toNumber = (s: string) => (s.trim() === "" ? NaN : Number(s.replace(/[$,\s]/g, "")));

type Props = {
  photos: Photo[];
  onPhotos: (update: (p: Photo[]) => Photo[]) => void;
  busy: boolean;
  onSubmit: (facts: Facts, agent: Agent) => void;
};

export function ListingForm({ photos, onPhotos, busy, onSubmit }: Props) {
  const [v, setV] = useState(EMPTY);
  const [errors, setErrors] = useState<Partial<Record<Key, string>>>({});
  const [photoError, setPhotoError] = useState("");

  const field = (key: Key) => ({
    id: key,
    className: "field",
    value: v[key],
    onChange: (e: { target: { value: string } }) => setV((old) => ({ ...old, [key]: e.target.value })),
    "aria-invalid": Boolean(errors[key]),
    "aria-describedby": errors[key] ? `${key}-error` : undefined,
  });
  const label = (key: Key, text: string) => <label htmlFor={key} className="mb-1 block text-sm font-semibold">{text}</label>;
  const error = (key: Key) => errors[key] && <p id={`${key}-error`} className="mt-1 text-sm text-stop">{errors[key]}</p>;

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const hasOpenHouse = Boolean(v.date || v.start || v.end);
    const facts = factsSchema.safeParse({
      address: v.address, price: toNumber(v.price), beds: toNumber(v.beds), baths: toNumber(v.baths), sqft: toNumber(v.sqft),
      features: v.features,
      photoLabels: photos.map((p) => p.label.trim()).filter(Boolean),
      openHouse: hasOpenHouse ? { date: v.date, start: v.start, end: v.end } : null,
    });
    const agent = agentSchema.safeParse(v);
    const next: typeof errors = {};
    for (const issue of [...(facts.error?.issues ?? []), ...(agent.error?.issues ?? [])]) {
      const key = issue.path.at(-1) as Key;
      const missingTime = (key === "start" || key === "end") && !v[key];
      next[key] ??= missingTime ? "Enter a time" : issue.message;
    }
    setErrors(next);
    if (facts.success && agent.success) return onSubmit(facts.data, agent.data);
    const first = (Object.keys(EMPTY) as Key[]).find((k) => next[k]);
    if (first) document.getElementById(first)?.focus();
  }

  async function addPhotos(files: File[]) {
    setPhotoError("");
    const problems: string[] = [];
    const added: Photo[] = [];
    for (const file of files) {
      try {
        added.push(await readPhoto(file));
      } catch {
        problems.push(`${file.name} couldn't be read. Use JPG or PNG.`);
      }
    }
    const ids = new Set(photos.map((p) => p.id));
    const fresh = added.filter((p) => !ids.has(p.id));
    if (photos.length + fresh.length > MAX_PHOTOS) problems.push(`Only the first ${MAX_PHOTOS} photos were kept.`);
    onPhotos((old) => [...old, ...fresh].slice(0, MAX_PHOTOS));
    setPhotoError(problems.join(" "));
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-5 rounded-lg border border-line bg-panel p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-display text-lg font-bold">Property facts</h2>
        <button type="button" className="btn btn-quiet" onClick={() => { setV(SAMPLE); setErrors({}); }}>Fill with a sample home</button>
      </div>

      <div>{label("address", "Address")}<input {...field("address")} autoComplete="off" />{error("address")}</div>
      <div className="grid grid-cols-2 gap-3">
        <div>{label("price", "Price")}<input {...field("price")} inputMode="numeric" placeholder="$" />{error("price")}</div>
        <div>{label("sqft", "Square feet")}<input {...field("sqft")} inputMode="numeric" />{error("sqft")}</div>
        <div>{label("beds", "Bedrooms")}<input {...field("beds")} inputMode="numeric" />{error("beds")}</div>
        <div>{label("baths", "Bathrooms")}<input {...field("baths")} inputMode="decimal" />{error("baths")}</div>
      </div>

      <div>
        {label("features", "Features")}
        <textarea {...field("features")} rows={7} placeholder={"One per line, with details you can back up:\nKitchen renovated in 2022\nFenced backyard"} />
        {error("features")}
        <Flags flags={checkHousing(v.features)} />
      </div>

      <fieldset>
        <legend className="text-sm font-semibold">Photos <span className="font-normal text-muted">Up to {MAX_PHOTOS}</span></legend>
        <p className="mb-2 text-sm text-muted">Used on the flyer. They stay in your browser, and only the labels you type go to the AI.</p>
        <input
          type="file" accept="image/*" multiple aria-label="Add photos"
          className="block w-full text-sm file:mr-3 file:min-h-11 file:cursor-pointer file:rounded-md file:border file:border-solid file:border-line file:bg-white file:px-4 file:font-semibold file:text-brand"
          onChange={(e) => { void addPhotos([...(e.target.files ?? [])]); e.target.value = ""; }}
        />
        {photoError && <p role="alert" className="mt-2 text-sm text-stop">{photoError}</p>}
        <ul className="mt-3 space-y-3">
          {photos.map((p, i) => (
            <li key={p.id} className="flex gap-3">
              {/* eslint-disable-next-line @next/next/no-img-element -- local data URL */}
              <img src={p.src} alt={p.label || `Photo ${i + 1}`} className="size-20 rounded-md object-cover" />
              <div className="min-w-0 flex-1">
                <input
                  className="field" placeholder="Label, such as Kitchen" maxLength={60} value={p.label} aria-label={`Label for photo ${i + 1}`}
                  onChange={(e) => onPhotos((old) => old.map((x) => (x.id === p.id ? { ...x, label: e.target.value } : x)))}
                />
                <div className="flex gap-4 text-sm font-semibold text-brand">
                  {i === 0 ? <span className="py-2 text-muted">Main photo</span> : (
                    <button type="button" className="cursor-pointer py-2 underline" onClick={() => onPhotos((old) => [p, ...old.filter((x) => x.id !== p.id)])}>Make main</button>
                  )}
                  <button type="button" className="cursor-pointer py-2 underline" aria-label={`Remove photo ${i + 1}`} onClick={() => onPhotos((old) => old.filter((x) => x.id !== p.id))}>Remove</button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      </fieldset>

      <fieldset>
        <legend className="mb-2 text-sm font-semibold">Open house <span className="font-normal text-muted">Optional</span></legend>
        <div className="grid grid-cols-2 gap-3">
          <div className="col-span-2">{label("date", "Date")}<input type="date" {...field("date")} />{error("date")}</div>
          <div>{label("start", "Starts")}<input type="time" {...field("start")} />{error("start")}</div>
          <div>{label("end", "Ends")}<input type="time" {...field("end")} />{error("end")}</div>
        </div>
      </fieldset>

      <fieldset>
        <legend className="text-sm font-semibold">Your details <span className="font-normal text-muted">Optional</span></legend>
        <p className="mb-2 text-sm text-muted">Added to the email and flyer. Not sent to the AI.</p>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
          <div>{label("name", "Name")}<input {...field("name")} autoComplete="name" />{error("name")}</div>
          <div>{label("brokerage", "Brokerage")}<input {...field("brokerage")} autoComplete="organization" />{error("brokerage")}</div>
          <div>{label("phone", "Phone")}<input type="tel" {...field("phone")} autoComplete="tel" />{error("phone")}</div>
          <div>{label("email", "Email")}<input type="email" {...field("email")} autoComplete="email" />{error("email")}</div>
        </div>
      </fieldset>

      <button type="submit" className="btn btn-primary w-full text-base" disabled={busy}>{busy ? "Writing…" : "Create listing kit"}</button>
    </form>
  );
}
