import { type Facts, factsForPrompt, formatStats } from "./listing";

export type Flag = {
  kind: "housing" | "fact";
  level: "high" | "caution";
  phrase: string;
  why: string;
};

/* ---------- Fair Housing ----------
 * A word list, not legal advice. It catches common problem wording and will miss
 * some, so the UI always tells the agent to review everything as well.
 * "high" states or implies a preference about a protected group.
 * "caution" depends on context, or on state, local or MLS rules.
 */
type Rule = { level: Flag["level"]; why: string; patterns: RegExp[] };

const GROUPS =
  "(?:white|black|asian|hispanic|latin[oax]|african[- ]american|caucasian|jewish|christian|catholic|muslim|hindu|mormon|ethnic|immigrant|indian|chinese|korean|irish|italian)";

const HOUSING_RULES: Rule[] = [
  {
    level: "high",
    why: "Suggests a preference about families with children (familial status). Describe the home, not who should live there.",
    patterns: [
      /\bfamily[- ](?:friendly|oriented)\b/gi,
      /\b(?:perfect|ideal|great|good|suited|suitable|designed|made|room)\s+for\s+(?:(?:a|an|the|your|any|growing|young|large|big|small|active|busy)\s+)*famil(?:y|ies)\b/gi,
      /\b(?:growing|young|large|traditional)\s+famil(?:y|ies)\b/gi,
      /\b(?:no|without)\s+(?:kids|children|minors|teens?|teenagers)\b/gi,
      /\b(?:adults?|singles?|couples?)[- ]only\b/gi,
      /\badult\s+(?:community|living|building)\b/gi,
      /\b(?:child(?:ren)?|kid)[- ](?:free|friendly)\b/gi,
      /\bempty[- ]nesters?\b/gi,
      /\b(?:perfect|ideal|great|good)\s+for\s+(?:(?:a|the|young|single|busy)\s+)*(?:couples?|singles?|newlyweds?|retirees?|seniors?|kids|children|students?|professionals?|bachelors?)\b/gi,
      /\byoung\s+(?:professionals?|couples?|buyers?)\b/gi,
    ],
  },
  {
    level: "high",
    why: "Refers to race, color, national origin or religion. Leave out who lives in or suits the area.",
    patterns: [
      new RegExp(`\\b${GROUPS}\\s+(?:neighbou?rhood|community|area|famil(?:y|ies)|residents?|buyers?|household|home\\s?owners?)\\b`, "gi"),
      /\b(?:integrated|segregated|restricted)\s+(?:neighbou?rhood|community|area)\b/gi,
      /\b(?:english|native)[- ]speak(?:ing|ers?)\b/gi,
      /\bno\s+(?:immigrants?|foreigners?)\b/gi,
    ],
  },
  {
    level: "high",
    why: "Suggests a limit or preference about disability. Describe physical features only, such as \"step-free entry\".",
    patterns: [
      /\bable[- ]bodied\b/gi,
      /\b(?:no|not\s+(?:suitable|suited|appropriate)\s+for)\s+(?:the\s+)?(?:wheelchairs?|disabled|handicapped|elderly)\b/gi,
      /\b(?:mentally|physically)\s+(?:ill|fit|disabled|handicapped)\b/gi,
      /\bhandicap(?:ped)?\b/gi,
      /\bno\s+(?:service|support|assistance)\s+animals?\b/gi,
    ],
  },
  {
    level: "high",
    why: "Suggests a preference about sex, gender or marital status.",
    patterns: [
      /\bbachelor(?:ette)?(?:'s)?\s+pad\b/gi,
      /\b(?:man|woman|men|women|male|female|ladies|gentlem[ae]n)[- ]only\b/gi,
      /\b(?:married|single|straight)\s+(?:couples?|people|persons?|m[ae]n|wom[ae]n)\b/gi,
      /\b(?:his[- ]and[- ]hers|mother[- ]in[- ]law\s+(?:suite|apartment|unit))\b/gi,
    ],
  },
  {
    level: "high",
    why: "Source of income is protected in many states and cities.",
    patterns: [/\bno\s+(?:section\s*8|vouchers?|housing\s+assistance)\b/gi, /\bsection\s*8\b/gi],
  },
  {
    level: "caution",
    why: "Age limits are allowed only for housing that legally qualifies for the older-persons exemption. Confirm it does.",
    patterns: [/\b(?:55|62)\s*(?:\+|plus\b|and\s+(?:over|older|up)\b)/gi, /\b(?:senior|retirement|mature|active\s+adult)\s+(?:community|living|housing|residents?|persons?|buyers?)\b/gi],
  },
  {
    level: "caution",
    why: "Judgments about safety or the kind of neighborhood can be read as steering. Use a neutral, checkable fact or remove it.",
    patterns: [
      /\b(?:safe|low[- ]crime|crime[- ]free|desirable|exclusive|prestigious|respectable|good|nice|right|bad)\s+(?:and\s+\w+\s+)?(?:neighbou?rhood|community|area|street|part\s+of\s+town)\b/gi,
      /\b(?:exclusive|private)\s+(?:club|enclave)\b/gi,
      /\blow\s+crime\b/gi,
    ],
  },
  {
    level: "caution",
    why: "Rating schools can be read as steering. Name the assigned school or district and let buyers research it.",
    patterns: [
      /\b(?:great|good|top|top[- ]rated|best|excellent|award[- ]winning|desirable|sought[- ]after|highly[- ]rated|blue[- ]ribbon|a[- ]rated)\s+schools?(?:\s+district)?\b/gi,
      /\bschools?\s+(?:are|is)\s+(?:great|excellent|top[- ]rated)\b/gi,
    ],
  },
  {
    level: "caution",
    why: "A religious landmark can suggest a religious preference. Use a neutral landmark instead.",
    patterns: [/\b(?:church(?:es)?|synagogues?|temples?|mosques?|parish|cathedrals?)\b/gi],
  },
  {
    level: "caution",
    why: "Many MLSs and brokerages prefer \"primary\".",
    patterns: [/\bmaster\s+(?:bed(?:room)?|bath(?:room)?|suite|closet|retreat)\b/gi],
  },
];

function dedupe(flags: Flag[]) {
  const seen = new Set<string>();
  const unique = flags.filter((f) => {
    const key = `${f.kind}:${f.phrase.toLowerCase()}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  // "growing family" adds nothing next to "perfect for a growing family".
  return unique.filter((f) => f.kind === "fact" || !unique.some(
    (o) => o !== f && o.why === f.why && o.phrase.toLowerCase().includes(f.phrase.toLowerCase()),
  ));
}

export function checkHousing(text: string): Flag[] {
  return dedupe(
    HOUSING_RULES.flatMap((r) =>
      r.patterns.flatMap((p) =>
        [...text.matchAll(p)].map((m): Flag => ({ kind: "housing", level: r.level, phrase: m[0], why: r.why })),
      ),
    ),
  );
}

/* ---------- Facts ----------
 * Two checks that need no API call: numbers the agent never entered, and common
 * listing claims with no match in what the agent entered.
 */
const CLAIMS: RegExp[] = [
  /\bpools?\b/gi, /\b(?:hot tub|jacuzzi|spa|sauna)\b/gi, /\bgarages?\b/gi, /\bcarports?\b/gi, /\bdriveways?\b/gi,
  /\bfireplaces?\b/gi, /\bbasements?\b/gi, /\battics?\b/gi, /\blofts?\b/gi,
  /\b(?:yards?|backyards?|lawns?)\b/gi, /\bgardens?\b/gi, /\blandscap(?:ed|ing)\b/gi,
  /\bdecks?\b/gi, /\bpatios?\b/gi, /\bporch(?:es)?\b/gi, /\bbalcon(?:y|ies)\b/gi, /\bfenced?\b/gi,
  /\b(?:hardwoods?|wood floors?)\b/gi, /\bgranite\b/gi, /\bquartz\b/gi, /\bmarble\b/gi, /\bstainless\b/gi,
  /\bislands?\b/gi, /\bpantry\b/gi, /\bwalk-in\b/gi, /\bvaulted\b/gi, /\bhigh ceilings?\b/gi, /\bskylights?\b/gi,
  /\bopen[- ](?:floor|concept|plan|layout)\w*/gi, /\bsmart home\b/gi, /\bsolar\b/gi, /\bcentral air\b/gi,
  /\b(?:laundry|mudroom)\b/gi, /\bhome office\b/gi, /\bguest (?:room|suite|house)\b/gi, /\ben[- ]?suite\b/gi,
  /\bviews?\b/gi, /\b(?:waterfront|lakefront|oceanfront|beachfront)\b/gi, /\bcul-de-sac\b/gi, /\bcorner lot\b/gi, /\bgated\b/gi,
  /\b(?:renovat|remodel|updat|upgrad|refresh)(?:ed|es?|ions?|ing)\b/gi, /\b(?:brand[- ]new|newly|new construction)\b/gi,
  /\b(?:move-in|turn-?key)(?: ready)?\b/gi, /\b(?:natural light|sun-?(?:lit|drenched|filled|ny)|light-filled|bright)\b/gi,
  /\b(?:spacious|oversized|expansive|sprawling)\b/gi, /\b(?:quiet|peaceful|secluded|serene|private)\b/gi,
  /\b(?:luxur\w+|high-end|custom|designer|chef'?s)\b/gi, /\benergy[- ]efficient\b/gi,
  /\bschools?\b/gi, /\b(?:parks?|trails?)\b/gi, /\b(?:shops?|shopping|restaurants?|dining|cafes?)\b/gi, /\bdowntown\b/gi,
  /\b(?:minutes|steps|walking distance|blocks?) (?:from|to|away)\b/gi, /\b(?:nearby|close to|convenient(?:ly)?)\b/gi,
  /\b(?:priced to sell|won't last|motivated seller|best value|below market)\b/gi,
];

const NUMBER_WORDS: Record<string, string> = {
  two: "2", three: "3", four: "4", five: "5", six: "6", seven: "7", eight: "8", nine: "9", ten: "10",
};
const NUMBER = /\d[\d,]*(?:\.\d+)?|\b(?:two|three|four|five|six|seven|eight|nine|ten)\b/gi;
const normalizeNumber = (n: string) => NUMBER_WORDS[n.toLowerCase()] ?? String(Number(n.replace(/,/g, "")));

export function checkFacts(text: string, facts: Facts, extraKnown = ""): Flag[] {
  const known = `${Object.values(factsForPrompt(facts)).flat().join("\n")}\n${formatStats(facts)}\n${extraKnown}`;
  const knownNumbers = new Set([...known.matchAll(NUMBER)].map((m) => normalizeNumber(m[0])));

  // The [0:00-0:05] scene times in the video script are ours, not claims about the home.
  const body = text.replace(/\[\d:\d\d-\d:\d\d\]/g, "");

  const numbers = [...body.matchAll(NUMBER)]
    .filter((m) => !knownNumbers.has(normalizeNumber(m[0])))
    .map((m): Flag => ({
      kind: "fact", level: "high", phrase: m[0].replace(/,$/, ""),
      why: "This number isn't in the facts you entered.",
    }));

  const claims = CLAIMS.flatMap((claim) => {
    if (known.search(claim) >= 0) return [];
    return [...body.matchAll(claim)].map((m): Flag => ({
      kind: "fact", level: "caution", phrase: m[0],
      why: "Not in the facts you entered. Remove it, or confirm it's true.",
    }));
  });

  return dedupe([...numbers, ...claims]);
}

export const checkOutput = (text: string, facts: Facts, extraKnown = ""): Flag[] => [
  ...checkHousing(text),
  ...checkFacts(text, facts, extraKnown),
];
