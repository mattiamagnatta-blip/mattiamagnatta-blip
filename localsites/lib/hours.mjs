/** @typedef {{ kind: 'open', ranges: [string, string][] } | { kind: 'closed' } | { kind: 'appointment' }} DayHours */

const TIME = /^([01]?\d|2[0-3]):([0-5]\d)$/;

/** "9:00-17:00" and friends into data. Returns null when it cannot be read. @param {string} v @returns {DayHours | null} */
export function parseDay(v) {
  const s = v.trim().toLowerCase();
  if (s === 'closed') return { kind: 'closed' };
  if (s === 'appointment') return { kind: 'appointment' };
  /** @type {[string, string][]} */
  const ranges = [];
  for (const part of s.split(',')) {
    const [a, b, extra] = part.split('-').map((t) => t.trim());
    if (extra !== undefined || !a || !b || !TIME.test(a) || !TIME.test(b) || a === b) return null;
    ranges.push([a.padStart(5, '0'), b.padStart(5, '0')]);
  }
  return { kind: 'open', ranges };
}

/** What a person types ("9am-5:30pm", "9 to 5pm") into the stored form. Returns null if unclear. @param {string} input */
export function normalizeDay(input) {
  const s = input.trim().toLowerCase();
  if (/^(closed|none|no)$/.test(s)) return 'closed';
  if (/appointment|appt/.test(s)) return 'appointment';
  const out = [];
  for (const part of s.split(',')) {
    const m = part.trim().replace(/\./g, '').match(/^(\d{1,2})(?::(\d{2}))?\s*(am|pm)?\s*(?:-|–|—|to)\s*(\d{1,2})(?::(\d{2}))?\s*(am|pm)?$/);
    if (!m) return null;
    const [, h1, m1, p1, h2, m2, p2] = m;
    const plain = !p1 && !p2;
    // "9-5" is ambiguous, "9:00-17:00" is not.
    if (plain && (!m1 || !m2)) return null;
    if (!plain && !p2) return null;
    // "8-11am" means 8am, "9-5pm" means 9am: the start is the latest reading that is still before the end.
    const to24 = (/** @type {string} */ h, /** @type {string | undefined} */ p) => {
      const n = Number(h);
      if (!p) return n;
      return n < 1 || n > 12 ? 99 : (n % 12) + (p === 'pm' ? 12 : 0);
    };
    const end = to24(h2, p2);
    let start = to24(h1, p1);
    if (!plain && !p1) {
      const pm = to24(h1, 'pm');
      start = pm * 60 + Number(m1 ?? 0) < end * 60 + Number(m2 ?? 0) ? pm : to24(h1, 'am');
    }
    if (start > 23 || end > 23) return null;
    out.push(`${start}:${m1 ?? '00'}-${end}:${m2 ?? '00'}`);
  }
  const joined = out.join(', ');
  return parseDay(joined) ? joined : null;
}

/** "17:30" to "5:30 pm" @param {string} t */
function nice(t) {
  const [h, m] = t.split(':').map(Number);
  return `${h % 12 || 12}${m ? `:${String(m).padStart(2, '0')}` : ''} ${h < 12 ? 'am' : 'pm'}`;
}

/** @param {DayHours} d */
export function dayLabel(d) {
  if (d.kind === 'closed') return 'Closed';
  if (d.kind === 'appointment') return 'By appointment';
  return d.ranges.map(([a, b]) => `${nice(a)} – ${nice(b)}`).join(', ');
}

/** Merge neighbouring days with the same hours: Monday to Friday, and so on. @param {Record<string, string>} hours */
export function groupedHours(hours) {
  /** @type {{ days: string[], label: string }[]} */
  const out = [];
  for (const [day, v] of Object.entries(hours)) {
    const label = dayLabel(/** @type {DayHours} */ (parseDay(v)));
    const last = out.at(-1);
    if (last && last.label === label) last.days.push(day);
    else out.push({ days: [day], label });
  }
  const cap = (/** @type {string} */ s) => s[0].toUpperCase() + s.slice(1);
  return out.map(({ days, label }) => ({
    label,
    days: days.length === 1 ? cap(days[0]) : `${cap(days[0])} ${days.length === 2 ? 'and' : 'to'} ${cap(/** @type {string} */ (days.at(-1)))}`,
  }));
}
