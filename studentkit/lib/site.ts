// ===== Site-wide settings: edit these before launch =====
export const SITE_NAME = 'StudentKit';
// Set NEXT_PUBLIC_SITE_URL in Vercel (e.g. https://www.yourdomain.com) — no trailing slash.
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://studentkit.vercel.app').replace(/\/$/, '');
export const CONTACT_EMAIL = 'hello@example.com'; // TODO: replace with your contact email
// Paste your AdSense publisher ID (ca-pub-XXXXXXXXXXXXXXXX) to load the AdSense script. Leave empty until approved.
export const ADSENSE_CLIENT = process.env.NEXT_PUBLIC_ADSENSE_CLIENT || '';

export type Tool = {
  slug: string;
  name: string;
  short: string;
  icon: string;
  color: string; // accent color for this tool (tiles, header, buttons)
  title: string; // <title>, ~50-60 chars
  description: string; // meta description, ~140-160 chars
};

export const TOOLS: Tool[] = [
  {
    slug: 'gpa-calculator',
    color: '#4f46e5',
    name: 'GPA Calculator',
    short: 'Weighted and unweighted GPA for high school and college.',
    icon: '🎓',
    title: 'GPA Calculator – Weighted & Unweighted GPA (Free)',
    description:
      'Free GPA calculator for high school and college. Calculate weighted and unweighted GPA with Honors, AP and IB classes in seconds. No sign-up needed.',
  },
  {
    slug: 'act-sat-converter',
    color: '#0284c7',
    name: 'ACT ↔ SAT Converter',
    short: 'Convert ACT and SAT scores and see estimated percentiles.',
    icon: '📊',
    title: 'ACT to SAT Score Converter & Percentile Lookup',
    description:
      'Convert ACT to SAT (and SAT to ACT) using the official concordance tables, and look up estimated national percentiles for your score. Free and instant.',
  },
  {
    slug: 'pomodoro-timer',
    color: '#dc2626',
    name: 'Pomodoro Study Timer',
    short: 'Focus in 25-minute sprints with automatic breaks.',
    icon: '🍅',
    title: 'Pomodoro Study Timer – Free Online Focus Timer',
    description:
      'A free online Pomodoro timer for studying. 25-minute focus sessions, short and long breaks, custom lengths, and a sound alert. Works on phone and laptop.',
  },
  {
    slug: 'citation-generator',
    color: '#d97706',
    name: 'Citation Generator',
    short: 'Create MLA, APA and Chicago citations for websites, books and articles.',
    icon: '📚',
    title: 'Free Citation Generator – MLA, APA & Chicago',
    description:
      'Generate MLA 9, APA 7 and Chicago citations for websites, books and journal articles. Free citation maker for students, with one-click copy. No ads in output.',
  },
  {
    slug: 'final-grade-calculator',
    color: '#059669',
    name: 'Final Grade Calculator',
    short: 'Find out what you need on the final to get the grade you want.',
    icon: '🎯',
    title: 'Final Grade Calculator – What Do I Need on My Final?',
    description:
      'Find out exactly what score you need on your final exam to get the class grade you want. Enter your current grade and the final’s weight. Free and instant.',
  },
  {
    slug: 'word-counter',
    color: '#7c3aed',
    name: 'Word & Character Counter',
    short: 'Count words, characters, sentences and reading time for essays.',
    icon: '📝',
    title: 'Word Counter – Words, Characters & Reading Time',
    description:
      'Free word and character counter for essays and college applications. Counts words, characters with and without spaces, sentences, paragraphs and reading time.',
  },
  {
    slug: 'college-deadline-countdown',
    color: '#db2777',
    name: 'College Deadline Countdown',
    short: 'Count down to Early Decision, Regular Decision, FAFSA and more.',
    icon: '⏳',
    title: 'College Application Deadline Countdown',
    description:
      'Count down the days to college application deadlines: Early Decision, Early Action, Regular Decision, FAFSA and May 1. Add your own schools. Free, no login.',
  },
];

export const getTool = (slug: string) => TOOLS.find((t) => t.slug === slug)!;
