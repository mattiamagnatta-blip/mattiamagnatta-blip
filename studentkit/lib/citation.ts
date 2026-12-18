export type SourceType = 'website' | 'book' | 'journal';
export type Author = { first: string; last: string };
export type Source = {
  type: SourceType;
  authors: Author[];
  title: string;
  container: string; // website name, journal name
  publisher: string;
  year: string;
  month: string; // 1-12 or ''
  day: string;
  url: string;
  accessed: string; // yyyy-mm-dd
  volume: string;
  issue: string;
  pages: string;
  edition: string;
  doi: string;
};

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const MLA_MON = ['Jan.', 'Feb.', 'Mar.', 'Apr.', 'May', 'June', 'July', 'Aug.', 'Sept.', 'Oct.', 'Nov.', 'Dec.'];

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const i = (s: string) => (s ? `<i>${esc(s)}</i>` : '');
const t = (s: string) => esc(s.trim());
const end = (s: string) => (/[.?!]$/.test(s) ? s : s + '.');
const initials = (first: string) =>
  first.trim().split(/[\s-]+/).filter(Boolean).map((p) => p[0].toUpperCase() + '.').join(' ');
const titleCase = (s: string) => {
  const small = /^(a|an|and|as|at|but|by|for|in|nor|of|on|or|so|the|to|up|yet)$/i;
  return s.trim().split(/\s+/).map((w, idx, arr) =>
    idx !== 0 && idx !== arr.length - 1 && small.test(w) && !arr[idx - 1].endsWith(':')
      ? w.toLowerCase()
      : w.charAt(0).toUpperCase() + w.slice(1)
  ).join(' ');
};
const sentenceCase = (s: string) => {
  const x = s.trim();
  // Lowercase words after the first, except acronyms/proper-looking ALLCAPS words and words after a colon.
  return x.split(/(\s+)/).map((w, idx, arr) => {
    if (idx === 0) return w.charAt(0).toUpperCase() + w.slice(1);
    const prev = arr.slice(0, idx).join('').trim();
    if (prev.endsWith(':')) return w.charAt(0).toUpperCase() + w.slice(1);
    if (w.length > 1 && w === w.toUpperCase()) return w;
    return w.toLowerCase();
  }).join('');
};
const authorsOf = (s: Source) => s.authors.filter((a) => a.last.trim() || a.first.trim());
const fmtAccess = (d: string, style: 'mla' | 'chicago' | 'apa') => {
  if (!d) return '';
  const [y, m, dd] = d.split('-').map(Number);
  if (!y || !m || !dd) return '';
  return style === 'mla' ? `${dd} ${MLA_MON[m - 1]} ${y}` : `${MONTHS[m - 1]} ${dd}, ${y}`;
};
const cleanUrl = (u: string) => u.trim().replace(/^https?:\/\//, '');
const doiUrl = (d: string) => (d ? (d.startsWith('http') ? d.trim() : `https://doi.org/${d.trim().replace(/^doi:\s*/i, '')}`) : '');

// ---------- MLA 9 ----------
export function mla(s: Source): string {
  const A = authorsOf(s);
  let au = '';
  if (A.length === 1) au = `${A[0].last}, ${A[0].first}`;
  else if (A.length === 2) au = `${A[0].last}, ${A[0].first}, and ${A[1].first} ${A[1].last}`;
  else if (A.length > 2) au = `${A[0].last}, ${A[0].first}, et al`;
  const parts: string[] = [];
  if (au) parts.push(end(t(au.trim())));
  const m = parseInt(s.month, 10);
  const date = [s.day, m ? MLA_MON[m - 1] : '', s.year].filter(Boolean).join(' ');

  if (s.type === 'book') {
    parts.push(end(i(titleCase(s.title))));
    const ctn = [s.edition ? `${t(s.edition)} ed.` : '', t(s.publisher), t(s.year)].filter(Boolean).join(', ');
    if (ctn) parts.push(end(ctn));
  } else if (s.type === 'journal') {
    parts.push(`“${end(t(titleCase(s.title)))}”`);
    const ctn = [i(titleCase(s.container)), s.volume && `vol. ${t(s.volume)}`, s.issue && `no. ${t(s.issue)}`, t(date), s.pages && `pp. ${t(s.pages)}`]
      .filter(Boolean).join(', ');
    const loc = s.doi ? doiUrl(s.doi) : cleanUrl(s.url);
    parts.push(end([ctn, t(loc)].filter(Boolean).join(', ')));
  } else {
    parts.push(`“${end(t(titleCase(s.title)))}”`);
    const pub = s.publisher && s.publisher.trim() !== s.container.trim() ? t(s.publisher) : '';
    const ctn = [i(s.container), pub, t(date), t(cleanUrl(s.url))].filter(Boolean).join(', ');
    if (ctn) parts.push(end(ctn));
    if (s.accessed && !date) parts.push(`Accessed ${fmtAccess(s.accessed, 'mla')}.`);
  }
  return parts.join(' ');
}

// ---------- APA 7 ----------
export function apa(s: Source): string {
  const A = authorsOf(s).map((a) => `${a.last.trim()}, ${initials(a.first)}`.replace(/, $/, ''));
  let au = '';
  if (A.length === 1) au = A[0];
  else if (A.length === 2) au = `${A[0]}, &amp; ${A[1]}`;
  else if (A.length > 2 && A.length <= 20) au = `${A.slice(0, -1).join(', ')}, &amp; ${A[A.length - 1]}`;
  else if (A.length > 20) au = `${A.slice(0, 19).join(', ')}, . . . ${A[A.length - 1]}`;
  const m = parseInt(s.month, 10);
  let date = s.year || 'n.d.';
  if (s.type === 'website' && s.year && m) date += `, ${MONTHS[m - 1]}${s.day ? ' ' + s.day : ''}`;
  const parts: string[] = [];
  const auEsc = au.split('&amp;').map(esc).join('&amp;');

  if (s.type === 'book') {
    const head = `${i(sentenceCase(s.title))}${s.edition ? ` (${t(s.edition)} ed.)` : ''}`;
    if (auEsc) parts.push(end(auEsc), `(${t(date)}).`, end(head));
    else parts.push(end(head), `(${t(date)}).`);
    if (s.publisher) parts.push(end(t(s.publisher)));
    if (s.doi) parts.push(doiUrl(s.doi));
  } else if (s.type === 'journal') {
    const title = end(t(sentenceCase(s.title)));
    if (auEsc) parts.push(end(auEsc), `(${t(date)}).`, title);
    else parts.push(title, `(${t(date)}).`);
    let src = i(titleCase(s.container));
    if (s.volume) src += `, ${i(s.volume)}`;
    if (s.issue) src += `(${t(s.issue)})`;
    if (s.pages) src += `, ${t(s.pages.replace(/-/g, '–'))}`;
    if (src) parts.push(end(src));
    const loc = s.doi ? doiUrl(s.doi) : s.url.trim();
    if (loc) parts.push(esc(loc));
  } else {
    const title = end(i(sentenceCase(s.title)));
    if (auEsc) parts.push(end(auEsc), `(${t(date)}).`, title);
    else parts.push(title, `(${t(date)}).`);
    if (s.container && (!auEsc || s.container.trim() !== authorsOf(s)[0]?.last.trim())) parts.push(end(t(s.container)));
    if (s.url) {
      if (!s.year && s.accessed) parts.push(`Retrieved ${fmtAccess(s.accessed, 'apa')}, from ${esc(s.url.trim())}`);
      else parts.push(esc(s.url.trim()));
    }
  }
  return parts.join(' ');
}

// ---------- Chicago 17 (notes-bibliography, bibliography entry) ----------
export function chicago(s: Source): string {
  const A = authorsOf(s);
  let au = '';
  if (A.length === 1) au = `${A[0].last}, ${A[0].first}`;
  else if (A.length === 2) au = `${A[0].last}, ${A[0].first}, and ${A[1].first} ${A[1].last}`;
  else if (A.length >= 3) {
    const rest = (A.length > 10 ? A.slice(1, 7) : A.slice(1)).map((a) => `${a.first} ${a.last}`);
    au = A.length > 10
      ? `${A[0].last}, ${A[0].first}, ${rest.join(', ')}, et al`
      : `${A[0].last}, ${A[0].first}, ${rest.slice(0, -1).join(', ')}${rest.length > 1 ? ',' : ''} and ${rest[rest.length - 1]}`;
  }
  const parts: string[] = [];
  if (au) parts.push(end(t(au.replace(/\s+/g, ' '))));
  const m = parseInt(s.month, 10);
  const date = s.year ? (m ? `${MONTHS[m - 1]} ${s.day ? s.day + ', ' : ''}${s.year}` : s.year) : '';

  if (s.type === 'book') {
    parts.push(end(i(titleCase(s.title))));
    if (s.edition) parts.push(`${t(s.edition)} ed.`);
    const pub = [t(s.publisher), t(s.year)].filter(Boolean).join(', ');
    if (pub) parts.push(end(pub));
    if (s.doi) parts.push(end(doiUrl(s.doi)));
  } else if (s.type === 'journal') {
    parts.push(`“${end(t(titleCase(s.title)))}”`);
    let src = i(titleCase(s.container));
    if (s.volume) src += ` ${t(s.volume)}`;
    if (s.issue) src += `, no. ${t(s.issue)}`;
    if (date) src += ` (${t(date)})`;
    if (s.pages) src += `: ${t(s.pages.replace(/-/g, '–'))}`;
    if (src) parts.push(end(src));
    const loc = s.doi ? doiUrl(s.doi) : s.url.trim();
    if (loc) parts.push(end(esc(loc)));
  } else {
    parts.push(`“${end(t(titleCase(s.title)))}”`);
    if (s.container) parts.push(end(t(s.container)));
    if (date) parts.push(end(t(date)));
    else if (s.accessed) parts.push(`Accessed ${fmtAccess(s.accessed, 'chicago')}.`);
    if (s.url) parts.push(end(esc(s.url.trim())));
  }
  return parts.join(' ');
}
