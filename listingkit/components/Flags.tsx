import type { Flag } from "@/lib/checks";

export function Flags({ flags, id }: { flags: Flag[]; id?: string }) {
  if (flags.length === 0) return null;
  return (
    <ul id={id} className="mt-2 space-y-1.5 text-sm">
      {flags.map((f) => (
        <li
          key={`${f.kind}-${f.phrase}`}
          className={`rounded-md px-3 py-2 ${f.level === "high" ? "bg-stop-soft text-stop" : "bg-care-soft text-care"}`}
        >
          <strong>
            {f.kind === "housing" ? "Fair Housing" : "Fact check"}: &ldquo;{f.phrase}&rdquo;
          </strong>{" "}
          {f.why}
        </li>
      ))}
    </ul>
  );
}
