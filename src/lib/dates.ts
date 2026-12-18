import type { DateRange } from "@/content";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function fmt(d: string): string {
  if (d === "present") return "Present";
  const [y, m] = d.split("-");
  return m ? `${MONTHS[Number(m) - 1]} ${y}` : y;
}

export function formatRange(r: DateRange): string {
  return r.end ? `${fmt(r.start)} – ${fmt(r.end)}` : fmt(r.start);
}
