"""Reads and writes episode and client files. Everything is plain JSON on disk."""
import json
import os
import re
import threading
import unicodedata
from datetime import datetime

from . import config

_lock = threading.RLock()

CLIENT_DEFAULTS = {
    "name": "", "podcast": "", "hosts": "", "audience": "", "tone": "", "style_rules": "",
    "words_to_use": "", "words_to_avoid": "", "call_to_action": "", "writing_sample": "",
    "emoji": False, "hashtags": False, "language": "",
    "clip_min_seconds": 15, "clip_max_seconds": 60,
    "caption_color": "#FFFFFF", "highlight_color": "#FFDF3A", "background_color": "#17181C",
}


class UserError(Exception):
    """A problem the person using the page can fix. The message is shown as is."""


def slug(text, fallback="untitled"):
    text = unicodedata.normalize("NFKD", text).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")[:60] or fallback


def _write(path, data):
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_suffix(".tmp")
    tmp.write_text(json.dumps(data, indent=2, ensure_ascii=False), encoding="utf-8")
    os.replace(tmp, path)


# --- clients ---

def clients():
    config.CLIENTS.mkdir(parents=True, exist_ok=True)
    return {p.stem: client(p.stem) for p in sorted(config.CLIENTS.glob("*.json"))}


def client(cid):
    path = config.CLIENTS / f"{slug(cid)}.json"
    if not path.exists():
        raise UserError(f"There is no settings file for client “{cid}”.")
    try:
        return {**CLIENT_DEFAULTS, **json.loads(path.read_text(encoding="utf-8"))}
    except json.JSONDecodeError as e:
        raise UserError(f"{path.name} isn't valid JSON (line {e.lineno}). Fix it and reload.")


def save_client(cid, data):
    out = dict(CLIENT_DEFAULTS)
    for key, default in CLIENT_DEFAULTS.items():
        if key not in data:
            continue
        value = data[key]
        if isinstance(default, bool):
            value = bool(value)
        elif isinstance(default, int):
            try:
                value = int(value)
            except (TypeError, ValueError):
                raise UserError("Clip lengths must be whole seconds.")
        else:
            value = str(value).strip()
        if key.endswith("_color") and not re.fullmatch(r"#[0-9a-fA-F]{6}", value):
            raise UserError("Colors need to look like #FFDF3A.")
        out[key] = value
    if not out["name"]:
        raise UserError("Give the client a name.")
    if not 5 <= out["clip_min_seconds"] < out["clip_max_seconds"] <= 180:
        raise UserError("Clip lengths must run from 5 to 180 seconds, shortest first.")
    if cid is None:
        cid = slug(out["name"], "client")
        if (config.CLIENTS / f"{cid}.json").exists():
            raise UserError("There is already a client with that name.")
    _write(config.CLIENTS / f"{slug(cid)}.json", out)
    return cid


# --- episodes ---

def folder(eid):
    if not re.fullmatch(r"[a-z0-9-]+", eid):
        raise UserError("That episode doesn't exist.")
    return config.WORKSPACE / eid


def load(eid):
    path = folder(eid) / "project.json"
    if not path.exists():
        raise UserError("That episode doesn't exist.")
    with _lock:
        return json.loads(path.read_text(encoding="utf-8"))


def update(eid, fn):
    """Load, change and save in one step, so the page and a running job can't clobber each other."""
    with _lock:
        ep = load(eid)
        result = fn(ep)
        _write(folder(eid) / "project.json", ep)
        return result


def create(title, client_id, guests, rights):
    if not title.strip():
        raise UserError("Give the episode a title.")
    if not rights:
        raise UserError("Confirm you have permission to use this recording first.")
    client(client_id)
    base = f"{datetime.now():%Y-%m-%d}-{slug(title)}"
    with _lock:
        eid, n = base, 2
        while folder(eid).exists():
            eid, n = f"{base}-{n}", n + 1
        now = datetime.now().isoformat(timespec="seconds")
        _write(folder(eid) / "project.json", {
            "id": eid, "title": title.strip(), "client": client_id, "guests": guests.strip(),
            "created": now, "permission_confirmed_at": now,
            "source": None, "media": None, "job": None, "error": None,
            "transcription": None, "lines": [], "pack": None, "clips": [], "spend": [],
        })
    return eid


def episodes():
    out = []
    for path in config.WORKSPACE.glob("*/project.json"):
        ep = load(path.parent.name)
        out.append({k: ep[k] for k in ("id", "title", "client", "created", "job")}
                   | {"stage": stage(ep)})
    return sorted(out, key=lambda e: e["created"], reverse=True)


def stage(ep):
    if ep.get("exported"):
        return "Exported"
    if ep["pack"]:
        return "In review"
    if ep["lines"]:
        return "Transcribed"
    return "Not started"


def reset_interrupted():
    for item in episodes():
        if item["job"]:
            def fix(ep):
                ep["job"] = None
                ep["error"] = "The app closed while this was running. Start that step again."
            update(item["id"], fix)
