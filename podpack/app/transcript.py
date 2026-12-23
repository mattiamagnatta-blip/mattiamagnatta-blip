"""Transcript data: lines of timed words, unclear audio, edits, and exact quote checks.

A word is {"t": text, "s": start, "e": end} plus, when relevant:
  "check": true            kept, but the transcriber was unsure
  "alt": "other wording"   what a second pass heard, or the name you gave
  "guess": "what it heard" on a word whose text is [unclear]
"""
import difflib
import re

from . import config

UNCLEAR = "[unclear]"


def clock(seconds, millis=False, sep="."):
    ms = round(seconds * 1000)
    if not millis:
        ms = ms // 1000 * 1000
    h, rest = divmod(ms, 3_600_000)
    m, rest = divmod(rest, 60_000)
    s, ms = divmod(rest, 1000)
    if millis:
        return f"{h:02}:{m:02}:{s:02}{sep}{ms:03}"
    return f"{h}:{m:02}:{s:02}" if h else f"{m}:{s:02}"


def text(words):
    return " ".join(w["t"] for w in words)


# --- building lines from the transcriber's output ---

def flag(raw, other=None, gaps=()):
    """Turn (text, start, end, score) tuples into words, masking what wasn't clear.

    other: from a second pass, {index: what it heard} for each word the two disagree on.
    gaps: (start, end) where someone was speaking but no words came out.
    """
    events = [(s, e, t, p, None if other is None else other.get(i, True))
              for i, (t, s, e, p) in enumerate(raw) if t.strip()]
    events += [(s, e, "", 0.0, None) for s, e in gaps]
    words = []
    for s, e, t, p, second in sorted(events, key=lambda x: x[0]):
        agreed = second is True
        if p < config.UNCLEAR and not agreed:
            prev = words[-1] if words else None
            if prev and prev["t"] == UNCLEAR and s - prev["e"] < 1.0:
                prev["e"], prev["guess"] = e, f'{prev["guess"]} {t}'.strip()
            else:
                words.append({"t": UNCLEAR, "s": s, "e": e, "guess": t})
            continue
        word = {"t": t, "s": s, "e": e}
        if isinstance(second, str):
            word |= {"check": True, "alt": second}
        elif p < (config.UNCLEAR if agreed else config.CHECK):
            word["check"] = True
        words.append(word)
    return words


def check_names(words, names):
    """Flag “Marisol Vider” when the episode details say “Marisol Vega”."""
    for name in names:
        parts = name.split()
        for first, last in zip(parts, parts[1:]):
            for a, b in zip(words, words[1:]):
                said = re.sub(r"['’]s$", "", b["t"].strip(".,;:!?…\"'”’"))
                if (a["t"].lower() == first.lower() and said[:1].isupper() and said.lower() != last.lower()):
                    b |= {"check": True, "alt": last}


def to_lines(words, max_words=45, gap=1.2):
    """Break the word stream into sentence-sized lines."""
    lines, current = [], []
    for i, w in enumerate(words):
        current.append(w)
        following = words[i + 1] if i + 1 < len(words) else None
        ended = re.search(r"[.?!][\"”’')]*$", w["t"]) or (w.get("guess") or "").endswith((".", "?", "!"))
        if following is None or ended or following["s"] - w["e"] > gap or len(current) >= max_words:
            lines.append({"id": len(lines) + 1, "words": current})
            current = []
    return lines


# --- editing ---

def edit_line(line, new_text):
    """Replace a line's text, keeping the timing of every word that didn't change."""
    old = line["words"]
    new = new_text.split()
    if not new:
        return []
    out = []
    matcher = difflib.SequenceMatcher(a=[w["t"] for w in old], b=new, autojunk=False)
    for op, a1, a2, b1, b2 in matcher.get_opcodes():
        if op == "equal":
            for w in old[a1:a2]:
                kept = {k: w[k] for k in ("t", "s", "e")}
                if w["t"] == UNCLEAR:
                    kept["guess"] = w.get("guess", "")
                out.append(kept)
        elif b2 > b1:
            if a2 > a1:
                start, end = old[a1]["s"], old[a2 - 1]["e"]
            else:  # words added where none were heard: share the gap between neighbours
                start = old[a1 - 1]["e"] if a1 else old[0]["s"]
                end = old[a1]["s"] if a1 < len(old) else old[-1]["e"]
            step = max(end - start, 0) / (b2 - b1)
            for i, t in enumerate(new[b1:b2]):
                w = {"t": t, "s": round(start + i * step, 3), "e": round(start + (i + 1) * step, 3)}
                if t == UNCLEAR:
                    w["guess"] = ""
                out.append(w)
    return out


def replace_everywhere(lines, old, new):
    """Swap a word or phrase throughout. Punctuation around it stays. Returns how many changed."""
    pattern = re.compile(rf"(?<!\w){re.escape(' '.join(old.split()))}(?!\w)")
    count = 0
    for line in lines:
        changed, n = pattern.subn(lambda m: new, text(line["words"]))
        if n:
            before = {(w["t"], w["s"]): w for w in line["words"]}
            line["words"] = edit_line(line, changed)
            for w in line["words"]:  # only the replaced words count as reviewed
                w |= before.get((w["t"], w["s"]), {})
            count += n
    return count


# --- quotes ---

_QUOTE = re.compile(r"“([^“”]+)”|\"([^\"\n]+)\"")
_STAMP = re.compile(r"\s*\((?:\d+:)?\d{1,2}:\d{2}\)")


def _norm(t):
    return t.replace("’", "'").replace("‘", "'").replace("“", '"').replace("”", '"')


def _tail(t):
    return t.rstrip(".,;:!?…\"'")


class Quotes:
    """Checks quoted text against the transcript, word for word."""

    def __init__(self, lines):
        self.words = [w for line in lines for w in line["words"]]
        self.tokens = [_norm(w["t"]) for w in self.words]

    def find(self, quote):
        """Every place this exact wording was said. Only the punctuation that closes
        the quote may differ, because sentences around it need their own."""
        want = _norm(quote).split()
        if not want or not _tail(want[-1]):
            return []
        n, hits = len(want), []
        for i in range(len(self.tokens) - n + 1):
            have = self.tokens[i:i + n]
            if have[:-1] == want[:-1] and _tail(have[-1]) == _tail(want[-1]):
                hits.append((i, i + n))
        return hits

    def check(self, body):
        """One result per quotation in the text."""
        results = []
        for m in _QUOTE.finditer(body or ""):
            quote = m.group(1) or m.group(2)
            result = {"quote": quote, "ok": False, "start": None, "note": ""}
            hits = self.find(quote)
            if "[unclear" in quote:
                result["note"] = "Includes unclear audio."
            elif not hits:
                result["note"] = "Not in the transcript word for word."
            else:
                a, b = hits[0]
                stamp = _STAMP.match(body, m.end())
                if stamp:  # said more than once: keep the occurrence already cited
                    cited = stamp.group().strip(" ()")
                    a, b = next((h for h in hits if clock(self.words[h[0]]["s"]) == cited), (a, b))
                result |= {"ok": True, "start": self.words[a]["s"], "end": self.words[b - 1]["e"]}
                if any(w.get("check") for w in self.words[a:b]):
                    result["note"] = "Has a word the transcriber wasn't sure of. Listen before you publish."
            results.append(result)
        for m in re.finditer(r"^>\s*(.+)$", body or "", re.M):
            if not _QUOTE.search(m.group(1)):
                results.append({"quote": m.group(1), "ok": False, "start": None,
                                "note": "Block quote without quotation marks, so it can't be checked."})
        return results

    def stamp(self, body):
        """Put the right timestamp after every exact quote, and remove it from the rest."""
        results = iter(self.check(body))
        out, pos = [], 0
        for m in _QUOTE.finditer(body or ""):
            r = next(results)
            old = _STAMP.match(body, m.end())
            out.append(body[pos:m.end()])
            if r["ok"]:
                out.append(f" ({clock(r['start'])})")
            pos = old.end() if old else m.end()
        return "".join(out) + (body or "")[pos:]
