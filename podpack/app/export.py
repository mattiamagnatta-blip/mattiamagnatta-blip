"""Writes the finished folder for one episode."""
import re
import shutil

from . import config, media, store, write
from .transcript import Quotes, UNCLEAR, clock, text


def _safe(name):
    return re.sub(r"\s+", " ", re.sub(r'[<>:"/\\|?*\x00-\x1f]', " ", name)).strip(" .")[:80] or "Untitled"


def status(ep, client):
    """What stops the export, and what's worth knowing before it."""
    blockers, notes = [], []
    if not ep["pack"]:
        return ["Write the pack first."], notes
    quotes = write.check(ep["pack"], ep["clips"], Quotes(ep["lines"]))
    blockers += [f"{r['where']}: “{r['quote']}” — {r['note']}" for r in quotes if not r["ok"]]
    notes += [f"{r['where']}: “{r['quote']}” — {r['note']}" for r in quotes if r["ok"] and r["note"]]
    approved = [c for c in ep["clips"] if c["approved"]]
    for c in approved:
        if not c["file"] or c["made_from"] != media.fingerprint(ep, c, client):
            blockers.append(f"Clip {c['id']} is approved but hasn't been made since your last change.")
    if not approved:
        notes.append("No clips are approved, so the folder won't have any video.")
    unclear = sum(w["t"] == UNCLEAR for l in ep["lines"] for w in l["words"])
    if unclear:
        notes.append(f"The transcript has {unclear} spot{'s' * (unclear != 1)} marked [unclear].")
    for key, want in (("titles", config.TITLES), ("captions", config.CAPTIONS)):
        have = sum(bool(x.strip()) for x in ep["pack"][key])
        if have < want:
            notes.append(f"Only {have} of {want} {key} are filled in.")
    if len(ep["clips"]) < config.CLIPS:
        notes.append(f"{len(ep['clips'])} clip moments instead of {config.CLIPS}.")
    return blockers, notes


def _srt(lines):
    out = []
    for i, l in enumerate(lines, 1):
        w = l["words"]
        out.append(f"{i}\n{clock(w[0]['s'], True, ',')} --> {clock(w[-1]['e'], True, ',')}\n{text(w)}\n")
    return "\n".join(out)


def run(ep, client):
    blockers, _ = status(ep, client)
    if blockers:
        raise store.UserError("Fix these first: " + " ".join(blockers))
    p, title = ep["pack"], ep["title"]
    q = Quotes(ep["lines"])
    files = {}

    unclear, check = [], []
    for l in ep["lines"]:
        for w in l["words"]:
            if w["t"] == UNCLEAR:
                unclear.append(clock(w["s"]))
            elif w.get("check"):
                check.append(f"{clock(w['s'])} {w['t']}")
    head = f"# {title}: transcript\n\n"
    if unclear:
        head += f"Unclear audio at: {', '.join(unclear)}\n\n"
    if check:
        head += f"Worth a second listen: {'; '.join(check)}\n\n"
    files["1 Transcript.md"] = head + "\n\n".join(
        f"**{clock(l['words'][0]['s'])}** {text(l['words'])}" for l in ep["lines"]) + "\n"
    files["1 Transcript.srt"] = _srt(ep["lines"])

    files["2 Titles, show notes and chapters.md"] = (
        f"# {title}\n\n## Title options\n\n"
        + "\n".join(f"{i}. {t}" for i, t in enumerate(p["titles"], 1))
        + f"\n\n# Show notes\n\n{p['show_notes'].strip()}\n\n## Chapters\n\n"
        + "\n".join(f"{clock(c['start'])} {c['title']}  " for c in p["chapters"]) + "\n")
    n = p["newsletter"]
    files["3 Newsletter.md"] = f"Subject: {n['subject']}  \nPreview: {n['preview']}\n\n{n['body'].strip()}\n"
    files["4 LinkedIn post.txt"] = p["linkedin"].strip() + "\n"
    files["5 Captions.txt"] = "\n\n".join(f"{i}. {c}" for i, c in enumerate(p["captions"], 1)) + "\n"

    clip_text = [f"# {title}: clip moments\n"]
    copies = {}
    for c in ep["clips"]:
        name = f"{c['id']:02} {_safe(c['title'])}.mp4"
        state = f"File: Clips/{name}" if c["approved"] else "Not made"
        clip_text.append(f"## {c['id']}. {c['title']}\n\n{clock(c['start'])} to {clock(c['end'])} "
                         f"({c['end'] - c['start']:.0f} seconds). {state}\n\n{c['why']}\n")
        if c["approved"]:
            copies[f"Clips/{name}"] = store.folder(ep["id"]) / "clips" / c["file"]
    files["6 Clip moments.md"] = "\n".join(clip_text)

    quotes = write.check(p, ep["clips"], q)
    files["7 Quote check.md"] = (
        f"# {title}: quote check\n\nEvery quote below matches the transcript word for word.\n\n"
        + ("\n".join(f"- {clock(r['start'])} “{r['quote']}” ({r['where']})"
                     + (f" {r['note']}" if r["note"] else "") for r in quotes) or "No quotes used.") + "\n")

    # Reuse this episode's folder on later exports, but never take over one that belongs to another.
    before = ep.get("exported") or {}
    base = config.PACKS / _safe(client["name"])
    out = config.PACKS / before["folder"] if before.get("folder") else base / f"{ep['created'][:10]} {_safe(title)}"
    n = 2
    while not before and out.exists():
        out, n = base / f"{ep['created'][:10]} {_safe(title)} {n}", n + 1
    for name in set(before.get("files", [])) - set(files) - set(copies):
        (out / name).unlink(missing_ok=True)
    (out / "Clips").mkdir(parents=True, exist_ok=True)
    for name, body in files.items():
        (out / name).write_text(body, encoding="utf-8")
    for name, src in copies.items():
        shutil.copyfile(src, out / name)
    if not copies and not any((out / "Clips").iterdir()):
        (out / "Clips").rmdir()
    return out, sorted([*files, *copies])
