"""The local review page. Listens on this computer only."""
import threading
from datetime import datetime
from pathlib import Path

from flask import Flask, abort, jsonify, request, send_file, send_from_directory

from . import config, export, media, store, transcribe, transcript, write
from .store import UserError

app = Flask(__name__, static_folder="static", static_url_path="/static")
app.json.sort_keys = False
_busy = threading.Lock()


@app.before_request
def only_this_page():
    """Refuse other websites that try to reach the tool through the browser."""
    host = request.host.rsplit(":", 1)[0]
    if host not in ("127.0.0.1", "localhost"):
        abort(403)
    origin = request.headers.get("Origin")
    if request.method != "GET" and origin and origin != f"http://{request.host}":
        abort(403)


@app.errorhandler(UserError)
def user_error(e):
    return jsonify(error=str(e)), 400


def body():
    return request.get_json(force=True, silent=True) or {}


def job(eid, name, work):
    """Run one long step in the background. One at a time: they all want the whole computer."""
    if not _busy.acquire(blocking=False):
        raise UserError("Another step is still running. Wait for it to finish.")
    try:
        def begin(ep):
            ep["job"], ep["error"] = {"name": name, "progress": 0}, None
        store.update(eid, begin)
    except BaseException:
        _busy.release()
        raise

    def runner():
        error = None
        try:
            work()
        except UserError as e:
            error = str(e)
        except Exception as e:
            app.logger.exception("%s failed", name)
            error = f"Something went wrong ({type(e).__name__}: {e}). Details are in the terminal window."
        finally:
            def end(ep):
                ep["job"], ep["error"] = None, error
            try:
                store.update(eid, end)
            finally:
                _busy.release()

    threading.Thread(target=runner, daemon=True).start()


def progress(eid):
    last = [0.0]

    def report(fraction):
        if fraction - last[0] >= 0.01:
            last[0] = fraction

            def fn(ep):
                ep["job"]["progress"] = round(fraction, 2)
            store.update(eid, fn)
    return report


def view(eid):
    """The episode plus everything worked out from it."""
    ep = store.load(eid)
    client = store.client(ep["client"])
    ep["stage"] = store.stage(ep)
    ep["client_name"] = client["name"]
    if ep["media"]:
        ep["estimate"] = write.estimate(ep, client)
        ep["clip_target"] = write.clip_target(ep, client)
        ep["speed"] = speeds()
    if ep["pack"]:
        ep["quotes"] = write.check(ep["pack"], ep["clips"], transcript.Quotes(ep["lines"]))
    ep["blockers"], ep["notes"] = export.status(ep, client)
    for c in ep["clips"]:
        c["text"] = transcript.text(media.clip_words(ep, c))
        c["unclear"] = media.clip_unclear(ep, c)
        c["current"] = bool(c["file"]) and c["made_from"] == media.fingerprint(ep, c, client)
    return ep


def speeds():
    """Seconds of work per second of audio, measured from past runs on this computer."""
    out = {}
    for path in config.WORKSPACE.glob("*/project.json"):
        t = store.load(path.parent.name)["transcription"]
        if t and t["audio_seconds"]:
            out.setdefault(t["mode"], []).append(t["seconds"] / t["audio_seconds"])
    return {k: sum(v) / len(v) for k, v in out.items()}


# --- pages and files ---

@app.get("/")
def index():
    return send_from_directory(app.static_folder, "index.html")


@app.get("/media/<eid>")
def source(eid):
    ep = store.load(eid)
    if not ep["source"]:
        abort(404)
    return send_file(store.folder(eid) / ep["source"], conditional=True)


@app.get("/clips/<eid>/<name>")
def clip_file(eid, name):
    return send_from_directory(store.folder(eid) / "clips", name, conditional=True)


# --- clients and episodes ---

@app.get("/api/state")
def state():
    return jsonify(clients=store.clients(), defaults=store.CLIENT_DEFAULTS, episodes=store.episodes(),
                   problems=media.checks(), default_mode=config.DEFAULT_MODE,
                   modes={k: v["label"] for k, v in config.TRANSCRIBE_MODES.items()})


@app.post("/api/clients")
def new_client():
    return jsonify(id=store.save_client(None, body()))


@app.put("/api/clients/<cid>")
def edit_client(cid):
    store.client(cid)
    return jsonify(id=store.save_client(cid, body()))


@app.post("/api/episodes")
def new_episode():
    b = body()
    return jsonify(id=store.create(str(b.get("title", "")), str(b.get("client", "")),
                                   str(b.get("guests", "")), b.get("rights") is True))


@app.put("/api/episodes/<eid>/source")
def upload(eid):
    if store.load(eid)["source"]:
        raise UserError("This episode already has a recording. Start a new episode instead.")
    suffix = Path(request.args.get("name", "")).suffix.lower()
    if not suffix[1:].isalnum() or len(suffix) > 6:
        raise UserError("Pick an audio or video file.")
    name = f"source{suffix}"
    path = store.folder(eid) / name
    with path.open("wb") as f:
        while chunk := request.stream.read(1 << 20):
            f.write(chunk)
    try:
        info = media.probe(path)
    except UserError:
        path.unlink()
        raise

    def fn(ep):
        ep["source"], ep["media"] = name, info
    store.update(eid, fn)
    return jsonify(view(eid))


@app.get("/api/episodes/<eid>")
def episode(eid):
    return jsonify(view(eid))


@app.get("/api/episodes/<eid>/estimate")
def exact_estimate(eid):
    ep = store.load(eid)
    return jsonify(write.estimate(ep, store.client(ep["client"]), count=True))


# --- the steps ---

@app.post("/api/episodes/<eid>/transcribe")
def start_transcribe(eid):
    ep = store.load(eid)
    if not ep["source"]:
        raise UserError("Add a recording first.")
    client = store.client(ep["client"])
    mode = body().get("mode", config.DEFAULT_MODE)
    names = [n.strip() for n in f"{client['hosts']},{ep['guests']}".split(",") if n.strip()]

    def work():
        lines, info = transcribe.run(store.folder(eid) / ep["source"], mode, names,
                                     client["language"], progress(eid))
        if not lines:
            raise UserError("No speech was found in this recording.")

        def fn(e):
            e["lines"], e["transcription"], e["pack"], e["clips"] = lines, info, None, []
        store.update(eid, fn)
    job(eid, "Transcribing", work)
    return jsonify(ok=True)


@app.put("/api/episodes/<eid>/lines/<int:lid>")
def edit_line(eid, lid):
    new = str(body().get("text", ""))

    def fn(ep):
        for l in ep["lines"]:
            if l["id"] == lid:
                l["words"] = transcript.edit_line(l, new)
                break
        else:
            raise UserError("That line doesn't exist.")
        ep["lines"] = [l for l in ep["lines"] if l["words"]]
    store.update(eid, fn)
    return jsonify(view(eid))


@app.post("/api/episodes/<eid>/replace")
def replace_words(eid):
    old, new = str(body().get("old", "")).strip(), " ".join(str(body().get("new", "")).split())
    if not old or not new:
        raise UserError("Fill in both boxes.")
    count = store.update(eid, lambda ep: transcript.replace_everywhere(ep["lines"], old, new))
    return jsonify(view(eid) | {"replaced": count})


@app.post("/api/episodes/<eid>/write")
def start_write(eid):
    ep = store.load(eid)
    if not ep["lines"]:
        raise UserError("Transcribe the recording first.")
    client = store.client(ep["client"])

    def spent(dollars):
        store.update(eid, lambda e: e["spend"].append(
            {"at": datetime.now().isoformat(timespec="seconds"), "usd": round(dollars, 4)}))

    def work():
        pack, clips = write.run(ep, client, spent)

        def fn(e):
            e["pack"], e["clips"] = pack, clips
        store.update(eid, fn)
    job(eid, "Writing", work)
    return jsonify(ok=True)


@app.put("/api/episodes/<eid>/pack")
def edit_pack(eid):
    b = body()

    def fn(ep):
        if not ep["pack"]:
            raise UserError("Write the pack first.")
        p = ep["pack"]
        for key in ("show_notes", "linkedin"):
            if key in b:
                p[key] = str(b[key])
        for key in ("titles", "captions"):
            if key in b:
                p[key] = [str(x) for x in b[key]]
        if "newsletter" in b:
            p["newsletter"] = {k: str(b["newsletter"].get(k, "")) for k in ("subject", "preview", "body")}
        if "chapters" in b:
            p["chapters"] = sorted(({"start": seconds(c["start"], ep), "title": str(c["title"])}
                                    for c in b["chapters"]), key=lambda c: c["start"])
        ep["pack"] = write.stamp(p, transcript.Quotes(ep["lines"]))
    store.update(eid, fn)
    return jsonify(view(eid))


def seconds(value, ep):
    """Accepts 75, 75.5, "1:15" or "1:02:03.5"."""
    try:
        total = 0.0
        for part in str(value).split(":"):
            total = total * 60 + float(part)
    except ValueError:
        raise UserError(f"“{value}” isn't a time. Write it like 1:15.")
    if not 0 <= total <= ep["media"]["duration"] + 0.5:
        raise UserError(f"{value} is past the end of the episode.")
    return round(min(total, ep["media"]["duration"]), 2)


@app.put("/api/episodes/<eid>/clips/<int:cid>")
def edit_clip(eid, cid):
    b = body()

    def fn(ep):
        clip = next((c for c in ep["clips"] if c["id"] == cid), None)
        if not clip:
            raise UserError("That clip doesn't exist.")
        old = (clip["start"], clip["end"])
        for key in ("start", "end"):
            if key in b:
                clip[key] = seconds(b[key], ep)
        if clip["end"] - clip["start"] < 3:
            raise UserError("A clip needs to be at least 3 seconds long, and end after it starts.")
        for key in ("title", "why"):
            if key in b:
                clip[key] = str(b[key]).strip()
        if b.get("framing") in ("crop", "fit"):
            clip["framing"] = b["framing"]
        if "position" in b:
            clip["position"] = max(0, min(100, int(b["position"])))
        if "approved" in b:
            clip["approved"] = b["approved"] is True
        elif (clip["start"], clip["end"]) != old:
            clip["approved"] = False  # approval is for the exact moment you heard
        if clip["approved"] and media.clip_unclear(ep, clip):
            raise UserError("This clip has unclear audio in it. Fix that line in the transcript, or move the "
                            "clip, so the captions don't show a gap.")
    store.update(eid, fn)
    return jsonify(view(eid))


@app.post("/api/episodes/<eid>/render")
def start_render(eid):
    ep = store.load(eid)
    client = store.client(ep["client"])
    todo = [c for c in ep["clips"] if c["approved"] and c["made_from"] != media.fingerprint(ep, c, client)]
    if not todo:
        raise UserError("Every approved clip is already made." if any(c["approved"] for c in ep["clips"])
                        else "Approve at least one clip first.")
    for c in todo:
        if media.clip_unclear(ep, c):
            raise UserError(f"Clip {c['id']} has unclear audio in it. Fix the transcript or move the clip.")
    if problems := media.checks():
        raise UserError(" ".join(problems))

    def work():
        report = progress(eid)
        for i, c in enumerate(todo, 1):
            mark = media.fingerprint(ep, c, client)
            name = f"clip-{c['id']:02}-{mark}.mp4"
            media.render(store.folder(eid) / ep["source"], store.folder(eid) / "clips" / name, ep, c, client)

            def fn(e, c=c, name=name, mark=mark):
                live = next((x for x in e["clips"] if x["id"] == c["id"]), None)
                if live:
                    if live["file"] and live["file"] != name:
                        (store.folder(eid) / "clips" / live["file"]).unlink(missing_ok=True)
                    live["file"], live["made_from"] = name, mark
            store.update(eid, fn)
            report(i / len(todo))
    job(eid, "Making clips", work)
    return jsonify(ok=True)


@app.post("/api/episodes/<eid>/export")
def do_export(eid):
    ep = store.load(eid)
    if ep["job"]:
        raise UserError("Wait for the current step to finish.")
    out, files = export.run(ep, store.client(ep["client"]))

    def fn(e):
        e["exported"] = {"folder": str(out.relative_to(config.PACKS)), "files": files,
                         "at": datetime.now().isoformat(timespec="seconds")}
    store.update(eid, fn)
    return jsonify(path=str(out), files=files)
