export const TYPES = {
  summer_program: "Summer program",
  internship: "Internship",
  competition: "Competition",
  fellowship: "Fellowship",
} as const;
export const FORMATS = { in_person: "In person", online: "Online", hybrid: "In person and online" } as const;
export const COSTS = { free: "Free", paid: "Has a cost", stipend: "Pays students" } as const;
export const STATUSES = { pending: "Pending", approved: "Approved", rejected: "Rejected", archived: "Archived" } as const;
export const GRADES = [9, 10, 11, 12] as const;
export const SUBJECTS = [
  "Arts", "Business", "Computer science", "Engineering", "Environment", "Government", "Health",
  "History", "Humanities", "Leadership", "Mathematics", "Music", "Science", "Writing",
] as const;
export const DEADLINES = {
  "7": "In the next 7 days", "30": "In the next 30 days", "60": "In the next 60 days",
  "90": "In the next 90 days", unlisted: "No date listed yet",
} as const;
export const STATES: Record<string, string> = {
  AL: "Alabama", AK: "Alaska", AZ: "Arizona", AR: "Arkansas", CA: "California", CO: "Colorado", CT: "Connecticut",
  DE: "Delaware", DC: "Washington, DC", FL: "Florida", GA: "Georgia", HI: "Hawaii", ID: "Idaho", IL: "Illinois",
  IN: "Indiana", IA: "Iowa", KS: "Kansas", KY: "Kentucky", LA: "Louisiana", ME: "Maine", MD: "Maryland",
  MA: "Massachusetts", MI: "Michigan", MN: "Minnesota", MS: "Mississippi", MO: "Missouri", MT: "Montana",
  NE: "Nebraska", NV: "Nevada", NH: "New Hampshire", NJ: "New Jersey", NM: "New Mexico", NY: "New York",
  NC: "North Carolina", ND: "North Dakota", OH: "Ohio", OK: "Oklahoma", OR: "Oregon", PA: "Pennsylvania",
  PR: "Puerto Rico", RI: "Rhode Island", SC: "South Carolina", SD: "South Dakota", TN: "Tennessee", TX: "Texas",
  UT: "Utah", VT: "Vermont", VA: "Virginia", WA: "Washington", WV: "West Virginia", WI: "Wisconsin", WY: "Wyoming",
};
export const UNKNOWN = "Check official site";

export type Opportunity = {
  id: string;
  slug: string;
  name: string;
  organization: string;
  type: keyof typeof TYPES;
  description: string;
  subjects: string[];
  grades: number[] | null;
  eligibility_note: string | null;
  format: keyof typeof FORMATS | null;
  location: string | null;
  states: string[];
  program_dates: string | null;
  cost_type: keyof typeof COSTS | null;
  cost_note: string | null;
  financial_aid: boolean | null;
  aid_note: string | null;
  deadline: string | null;
  deadline_note: string | null;
  official_url: string;
  source_urls: string[];
  status: keyof typeof STATUSES;
  last_verified_at: string | null;
  submitter_email: string | null;
  expired: boolean;
  stale: boolean;
  days_left: number | null;
  sponsored_until: Date | null;
};
