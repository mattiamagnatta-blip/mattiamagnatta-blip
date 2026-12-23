import { COSTS, FORMATS, GRADES, STATES, SUBJECTS, TYPES, UNKNOWN } from "@/lib/options";
import type { FormErrors, FormValues } from "@/lib/parse-listing";

type Props = { values: FormValues; errors: FormErrors };

const Err = ({ id, msg }: { id: string; msg?: string }) =>
  msg ? <p id={`${id}-error`} className="mt-1 font-semibold text-bad">{msg}</p> : null;

export function TextField({ name, label, hint, type = "text", rows, values, errors, optional }: Props & {
  name: string; label: string; hint?: string; type?: string; rows?: number; optional?: boolean;
}) {
  const props = {
    id: name, name, defaultValue: String(values[name] ?? ""), className: "field",
    "aria-invalid": Boolean(errors[name]),
    "aria-describedby": [hint && `${name}-hint`, errors[name] && `${name}-error`].filter(Boolean).join(" ") || undefined,
  };
  return (
    <div>
      <label htmlFor={name} className="block font-semibold">{label}{optional && <span className="font-normal text-muted"> (optional)</span>}</label>
      {hint && <p id={`${name}-hint`} className="text-sm text-muted">{hint}</p>}
      <div className="mt-1">{rows ? <textarea rows={rows} {...props} /> : <input type={type} {...props} />}</div>
      <Err id={name} msg={errors[name]} />
    </div>
  );
}

function Select({ name, label, options, empty, values, errors }: Props & { name: string; label: string; options: Record<string, string>; empty: string }) {
  return (
    <div>
      <label htmlFor={name} className="mb-1 block font-semibold">{label}</label>
      <select id={name} name={name} defaultValue={String(values[name] ?? "")} className="field"
        aria-invalid={Boolean(errors[name])} aria-describedby={errors[name] ? `${name}-error` : undefined}>
        <option value="">{empty}</option>
        {Object.entries(options).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
      <Err id={name} msg={errors[name]} />
    </div>
  );
}

function Checks({ name, label, options, values, errors, hint }: Props & { name: string; label: string; options: [string, string][]; hint?: string }) {
  const chosen = (values[name] ?? []) as string[];
  return (
    <fieldset>
      <legend className="font-semibold">{label}</legend>
      {hint && <p className="text-sm text-muted">{hint}</p>}
      <div className="mt-1 grid grid-cols-2 gap-x-4 sm:grid-cols-3">
        {options.map(([v, l]) => (
          <label key={v} className="flex min-h-10 items-center gap-2">
            <input type="checkbox" name={name} value={v} defaultChecked={chosen.includes(v)} className="size-5 accent-ink" />{l}
          </label>
        ))}
      </div>
      <Err id={name} msg={errors[name]} />
    </fieldset>
  );
}

export function ListingFields(p: Props) {
  const unknown = `Not stated (${UNKNOWN.toLowerCase()})`;
  return (
    <div className="space-y-6">
      <TextField {...p} name="name" label="Program name" />
      <TextField {...p} name="organization" label="Run by" />
      <Select {...p} name="type" label="Type" options={TYPES} empty="Choose a type" />
      <TextField {...p} name="official_url" label="Official page" hint="The program’s own page, starting with https://" type="url" />
      <TextField {...p} name="description" label="Description" hint="Two or three sentences in your own words. Don’t paste text from a website." rows={5} />
      <Checks {...p} name="subjects" label="Subjects" options={SUBJECTS.map((s) => [s, s])} />
      <p className="border-t border-line pt-6 text-muted">Leave anything below blank if the official page doesn’t state it. Please don’t estimate.</p>
      <TextField {...p} name="deadline" label="Application deadline" type="date" optional />
      <TextField {...p} name="deadline_note" label="Deadline details" hint="For example, the time of day, or that dates vary by region." optional />
      <Checks {...p} name="grades" label="Grade when applying" options={GRADES.map((g) => [String(g), `Grade ${g}`])} />
      <TextField {...p} name="eligibility_note" label="Other eligibility rules" optional />
      <Select {...p} name="format" label="Format" options={FORMATS} empty={unknown} />
      <TextField {...p} name="location" label="Place" hint="City, state or campus." optional />
      <details>
        <summary className="min-h-10 cursor-pointer py-2 font-semibold">Choose states for the location filter</summary>
        <Checks {...p} name="states" label="States" options={Object.entries(STATES)} />
      </details>
      <TextField {...p} name="program_dates" label="Program dates" optional />
      <Select {...p} name="cost_type" label="Cost to students" options={COSTS} empty={unknown} />
      <TextField {...p} name="cost_note" label="Cost details" hint="Tuition, application fee, travel." optional />
      <Select {...p} name="financial_aid" label="Financial aid or fee waivers" options={{ yes: "Offered", no: "Not offered" }} empty={unknown} />
      <TextField {...p} name="aid_note" label="Aid details" optional />
    </div>
  );
}
