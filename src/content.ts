/**
 * ─────────────────────────────────────────────────────────────
 *  ALL SITE CONTENT LIVES HERE.
 *  Edit this file to change text, links, and dates.
 *  You should never need to touch the components.
 * ─────────────────────────────────────────────────────────────
 *
 * Dates use "YYYY" or "YYYY-MM". The Timeline section is built
 * automatically from every item below that has a `date`, sorted
 * newest first. Set `end: "present"` for ongoing roles.
 *
 * Lines marked `TODO: confirm` are best guesses. Fix them.
 */

export type DateRange = {
  start: string; // "2025" or "2025-04"
  end?: string | "present";
};

export type Item = {
  role: string;
  org: string;
  /** Optional standout title, e.g. a paper or capstone name. */
  title?: string;
  description: string;
  highlights?: string[];
  /** A big number/label shown on the card, e.g. "$10K". */
  stat?: { value: string; label: string };
  tags?: string[];
  date?: DateRange;
  link?: string;
  /** Small logo shown on the card. Files live in public/logos/. */
  logo?: Image;
  /** Photos shown on the card (first one is shown largest). Files live in public/images/. */
  photos?: Image[];
};

export type Image = { src: string; alt: string };

// ─── Site-wide ────────────────────────────────────────────────
export const site = {
  name: "Mattia Magnatta",
  initials: "MM",
  tagline:
    "Student founder building at the intersection of AI, policy, and education",
  // Used for search results and link previews.
  description:
    "Mattia Magnatta is a high school junior at Chadwick School (Class of 2027) and co-founder of the AI Explorer Foundation, working on AI, entrepreneurship, policy, and education.",
  school: "Chadwick School",
  classOf: "Class of 2027",
  location: "Rancho Palos Verdes, CA",
  // Your live URL. On Vercel this falls back to the deployment URL automatically.
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "",
  email: "magnattamattia@gmail.com",
  linkedin: "https://www.linkedin.com/", // TODO: replace with your profile URL
  resume: "/resume.pdf", // put the file at public/resume.pdf
  // Your photo, from public/headshot.jpg. Set to null to show the "MM" placeholder.
  headshot: "/headshot.jpg" as string | null,
  keywords: [
    "Mattia Magnatta",
    "AI Explorer Foundation",
    "AI policy",
    "AI education",
    "student founder",
    "Chadwick School",
    "Youth in Policy Institute",
  ],
};

// ─── Navigation ───────────────────────────────────────────────
export const nav = [
  { label: "About", href: "#about" },
  { label: "Ventures", href: "#ventures" },
  { label: "Policy", href: "#policy" },
  { label: "Leadership", href: "#leadership" },
  { label: "Timeline", href: "#timeline" },
  { label: "Contact", href: "#contact" },
];

// ─── Hero ─────────────────────────────────────────────────────
export const hero = {
  primaryCta: { label: "Projects", href: "#ventures" },
  secondaryCta: { label: "Contact", href: "#contact" },
};

// ─── About ────────────────────────────────────────────────────
export const about = {
  heading: "I build things that make AI understandable and useful.",
  paragraphs: [
    "I'm a junior at Chadwick School in Rancho Palos Verdes, California. Most of my time goes into one question: how do we make sure everyone, not just people already in tech, gets to understand and shape AI?",
    "I come at it from a few directions. I co-founded an AI education nonprofit, I research and write AI policy, and I interview leaders to learn how they build. Closer to home, I've spent four years on my city's Youth Advisory Council.",
  ],
  focus: [
    {
      label: "AI",
      blurb: "Policy research, LLM evaluation, and teaching how the technology works.",
    },
    {
      label: "Entrepreneurship",
      blurb: "Starting and running a nonprofit, and pitching ideas to real executives.",
    },
    {
      label: "Journalism & Media",
      blurb: "Interviewing leaders and studying how AI judges what's true in the news.",
    },
    {
      label: "Education Outreach",
      blurb: "Building curriculum that makes AI approachable for students.",
    },
  ],
};

// ─── Ventures ─────────────────────────────────────────────────
export const ventures: Item[] = [
  {
    role: "Co-founder",
    org: "AI Explorer Foundation",
    description:
      "An AI education nonprofit that teaches how artificial intelligence works and how to use it well.",
    highlights: [
      "Built the AI Academy curriculum: slide decks and a starter video",
      "Won a ~$10,000 grant from the Dragon Kim Foundation",
    ],
    stat: { value: "~$10K", label: "Dragon Kim Foundation grant" },
    logo: { src: "/logos/dragonkim.png", alt: "The Dragon Kim Foundation logo" },
    photos: [
      {
        src: "/images/ai-explorer-workshop-3.jpg",
        alt: "Mattia and a co-founder teaching a lesson on AI methods at an AI Explorer workshop",
      },
      {
        src: "/images/ai-explorer-workshop-4.jpg",
        alt: "Group photo of students in AI Explorer Foundation shirts at a workshop",
      },
      {
        src: "/images/ai-explorer-workshop-2.jpg",
        alt: "Mattia, a co-founder and a student giving a thumbs up at an AI Explorer workshop",
      },
      {
        src: "/images/ai-explorer-workshop-1.jpg",
        alt: "Students working together on laptops during an AI Explorer workshop",
      },
    ],
    tags: ["Nonprofit", "Education", "AI"],
    date: { start: "2024", end: "present" }, // TODO: confirm start year
  },
  {
    role: "Host",
    org: "Podcast / Interview Show",
    description:
      "Long-form conversations with leaders about how they build, decide, and lead, including an executive from Virgin Galactic.",
    highlights: ["Guests include a Virgin Galactic executive"],
    tags: ["Media", "Interviews"],
    date: { start: "2025", end: "present" }, // TODO: confirm start year
  },
];

// ─── Policy & Research ────────────────────────────────────────
export const policy: Item[] = [
  {
    role: "Research Fellow",
    org: "Youth in Policy Institute",
    title:
      "Bridging the AI Divide: A Policy Roadmap for Closing the Technological Literacy Gap in the U.S. and Beyond",
    description:
      "Global research fellowship with a 3% acceptance rate. My capstone lays out a policy roadmap for closing the AI literacy gap.",
    stat: { value: "3%", label: "acceptance rate" },
    logo: { src: "/logos/yip.png", alt: "Institute for Youth in Policy logo" },
    tags: ["Fellowship", "Capstone"],
    date: { start: "2025-04", end: "2026-08" },
  },
  {
    role: "AI Policy Analyst Intern",
    org: "YIP AI Policy Center",
    logo: { src: "/logos/yip.png", alt: "Institute for Youth in Policy logo" },
    description:
      "Co-writing AI policy briefs on three-week cycles, from research to finished brief.",
    tags: ["Policy briefs"],
    date: { start: "2026-05", end: "present" },
  },
  {
    role: "Researcher",
    org: "Frontlines × YIP",
    title: "How frontier LLMs judge the news",
    description:
      "Evaluating how frontier large language models classify news claims as true, false, or unverifiable. I also built a synthetic headline-generation pipeline to create the test dataset.",
    tags: ["LLM evaluation", "Misinformation", "Data pipeline"],
    date: { start: "2026" }, // TODO: confirm
  },
  {
    role: "Co-author",
    org: "Journal of Academic Inquiry",
    title: "Power supply for AI advancement",
    description:
      "Co-authored an article on the energy and power-supply challenges of scaling AI.",
    tags: ["Publication", "Energy"],
    date: { start: "2025" }, // TODO: confirm
  },
];

// ─── Leadership & Community ───────────────────────────────────
export const leadership: Item[] = [
  {
    role: "Member, 4 years",
    org: "City of Rancho Palos Verdes Youth Advisory Council",
    logo: { src: "/logos/yac.png", alt: "City of Rancho Palos Verdes Youth Advisory Committee logo" },
    description:
      "Advising the city on issues affecting young residents. Led an e-bike safety initiative in partnership with a local TV station.",
    highlights: ["Led an e-bike safety initiative with a local TV station"],
    tags: ["Civic"],
    date: { start: "2023", end: "present" }, // TODO: confirm start year
  },
  {
    role: "Team Lead",
    org: "Marketing Leaders Fellowship Program",
    description: "Led my team in the program's CEO pitch competition.",
    tags: ["Pitch competition"],
    date: { start: "2025" }, // TODO: confirm
  },
  {
    role: "Campaign Project",
    org: "Archer × LA28 Olympics",
    description: "Developed a marketing campaign project for Archer and the LA28 Olympics.",
    tags: ["Marketing"],
    date: { start: "2026" }, // TODO: confirm
  },
  {
    role: "Volunteer",
    org: "Lions Heart",
    description: "Member of the Lions Heart volunteer service club.",
    tags: ["Service"],
    date: { start: "2024", end: "present" }, // TODO: confirm
  },
  {
    role: "Stage Crew",
    org: "Chadwick School Theater",
    description: "Crewed both school plays in 2026.",
    tags: ["Theater"],
    date: { start: "2026" },
  },
];

// ─── Contact ──────────────────────────────────────────────────
export const contact = {
  heading: "Let's talk.",
  blurb:
    "Working on AI, education, or policy? Want to be a guest on the show? I'd love to hear from you.",
};
