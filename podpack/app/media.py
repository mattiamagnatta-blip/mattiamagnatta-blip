"""Everything that calls ffmpeg: reading files and cutting vertical clips."""
import hashlib
import json
import re
import shutil
import subprocess
import tempfile
from pathlib import Path

from . import config
from .store import UserError
from .transcript import UNCLEAR

W, H = 1080, 1920


def checks():
    """What's missing on this computer, in words."""
    problems = []
    for tool in ("ffmpeg", "ffprobe"):
        if not shutil.which(tool):
            problems.append(f"{tool} isn't installed. See “Install” in the README.")
    if not problems:
        filters = subprocess.run(["ffmpeg", "-hide_banner", "-filters"],
                                 capture_output=True, text=True).stdout
        if not re.search(r"\sass\s", filters):
            problems.append("This ffmpeg can't burn in captions (it was built without libass). "
                            "See “Install” in the README for a build that can.")
    return problems


def probe(path):
    r = subprocess.run(["ffprobe", "-v", "error", "-show_format", "-show_streams", "-of", "json",
                        str(path)], capture_output=True, text=True)
    if r.returncode:
        raise UserError("That file couldn't be read as audio or video.")
    info = json.loads(r.stdout)
    audio = [s for s in info["streams"] if s["codec_type"] == "audio"]
    video = [s for s in info["streams"] if s["codec_type"] == "video"
             and not s.get("disposition", {}).get("attached_pic")]  # cover art isn't video
    if not audio:
        raise UserError("That file has no sound in it.")
    try:
        duration = float(info["format"]["duration"])
    except (KeyError, ValueError):
        raise UserError("That file doesn't say how long it is. Convert it to MP3 or MP4 and try again.")
    return {"duration": duration, "has_video": bool(video)}


# --- captions ---

def _color(hex_, alpha="00"):
    r, g, b = hex_[1:3], hex_[3:5], hex_[5:7]
    return f"&H{alpha}{b}{g}{r}".upper()


def _t(seconds):
    cs = max(0, round(seconds * 100))
    return f"{cs // 360000}:{cs // 6000 % 60:02}:{cs // 100 % 60:02}.{cs % 100:02}"


def _esc(t):
    return t.replace("\\", "/").replace("{", "(").replace("}", ")").replace("\n", " ")


def caption_groups(words, max_words=4, max_chars=20):
    groups, current = [], []
    for w in words:
        if current:
            length = sum(len(x["t"]) + 1 for x in current) + len(w["t"])
            if (len(current) >= max_words or length > max_chars or w["s"] - current[-1]["e"] > 0.6
                    or current[-1]["t"][-1] in ".?!,;:"):
                groups.append(current)
                current = []
        current.append(w)
    if current:
        groups.append(current)
    for a, b in zip(groups, groups[1:]):  # don't leave the last word of a sentence on its own
        if len(b) == 1 and len(a) > 2 and a[-1]["t"][-1] not in ".?!,;:" and b[0]["s"] - a[-1]["e"] <= 0.6:
            b.insert(0, a.pop())
    return groups


def ass(words, start, end, client, heading=None):
    """Captions with the spoken word highlighted. Sits above the apps' own buttons."""
    base, hot = _color(client["caption_color"]), _color(client["highlight_color"])
    style = ("Style: {name},Inter,{size},{color},{color},&H00000000,&H80000000,-1,0,0,0,100,100,0,0,1,"
             "{outline},0,{align},90,90,{margin},1")
    out = ["[Script Info]", "ScriptType: v4.00+", f"PlayResX: {W}", f"PlayResY: {H}",
           "WrapStyle: 0", "ScaledBorderAndShadow: yes", "", "[V4+ Styles]",
           "Format: Name,Fontname,Fontsize,PrimaryColour,SecondaryColour,OutlineColour,BackColour,Bold,"
           "Italic,Underline,StrikeOut,ScaleX,ScaleY,Spacing,Angle,BorderStyle,Outline,Shadow,Alignment,"
           "MarginL,MarginR,MarginV,Encoding",
           style.format(name="Cap", size=92, color=base, outline=7, align=2, margin=520),
           style.format(name="Show", size=44, color=hot, outline=0, align=8, margin=300),
           style.format(name="Head", size=76, color=base, outline=0, align=8, margin=380),
           "", "[Events]",
           "Format: Layer,Start,End,Style,Name,MarginL,MarginR,MarginV,Effect,Text"]
    length = end - start
    if heading:
        for name, value in zip(("Show", "Head"), heading):
            if value:
                out.append(f"Dialogue: 0,{_t(0)},{_t(length)},{name},,0,0,0,,{_esc(value)}")
    groups = caption_groups(words)
    for gi, group in enumerate(groups):
        # Hold the phrase until the next one, but not through a long silence.
        nxt = groups[gi + 1][0]["s"] if gi + 1 < len(groups) else end
        group_end = min(nxt, group[-1]["e"] + 0.5)
        for i, w in enumerate(group):
            s = w["s"] - start
            e = (group[i + 1]["s"] if i + 1 < len(group) else group_end) - start
            if e <= s:
                continue
            line = " ".join(f"{{\\c{hot}&}}{_esc(x['t'])}{{\\c{base}&}}" if x is w else _esc(x["t"])
                            for x in group)
            out.append(f"Dialogue: 1,{_t(s)},{_t(min(e, length))},Cap,,0,0,0,,{line}")
    return "\n".join(out) + "\n"


# --- clips ---

def clip_words(ep, clip):
    return [w for line in ep["lines"] for w in line["words"]
            if (w["s"] + w["e"]) / 2 >= clip["start"] and (w["s"] + w["e"]) / 2 <= clip["end"]]


def clip_unclear(ep, clip):
    return any(w["t"] == UNCLEAR and w["e"] > clip["start"] and w["s"] < clip["end"]
               for line in ep["lines"] for w in line["words"])


def fingerprint(ep, clip, client):
    """Changes whenever anything that shows up in the finished clip changes."""
    parts = [clip["start"], clip["end"], clip["framing"], clip["position"],
             [(w["t"], w["s"], w["e"]) for w in clip_words(ep, clip)],
             client["caption_color"], client["highlight_color"]]
    if not ep["media"]["has_video"]:
        parts += [client["background_color"], client["podcast"], clip["title"]]
    return hashlib.sha256(json.dumps(parts).encode()).hexdigest()[:16]


def render(source, out, ep, clip, client):
    start, end = clip["start"], clip["end"]
    video = ep["media"]["has_video"]
    subs = ass(clip_words(ep, clip), start, end, client,
               heading=None if video else (client["podcast"], clip["title"]))
    if not video:
        bg, wave = client["background_color"][1:], client["highlight_color"][1:]
        graph = (f"color=c=0x{bg}:s={W}x{H}:r=30[bg];"
                 f"[0:a]showwaves=s=900x260:mode=cline:rate=30:colors=0x{wave}:scale=sqrt:draw=full[wave];"
                 f"[bg][wave]overlay=90:830:shortest=1[v]")
    elif clip["framing"] == "fit":
        graph = (f"[0:v]fps=30,split[a][b];"
                 f"[a]scale={W}:{H}:force_original_aspect_ratio=increase,crop={W}:{H},"
                 f"boxblur=30:2,eq=brightness=-0.12[bg];"
                 f"[b]scale={W}:{H}:force_original_aspect_ratio=decrease[fg];"
                 f"[bg][fg]overlay=(W-w)/2:(H-h)/2[v]")
    else:
        graph = (f"[0:v]fps=30,scale={W}:{H}:force_original_aspect_ratio=increase,"
                 f"crop={W}:{H}:(iw-{W})*{clip['position'] / 100}:(ih-{H})/2[v]")
    graph += ";[v]setsar=1,ass=subs.ass:fontsdir=fonts[out]"
    out.parent.mkdir(parents=True, exist_ok=True)
    partial = out.with_name(out.stem + ".part.mp4")
    # Working inside a folder with plain names avoids ffmpeg's path escaping rules on Windows.
    with tempfile.TemporaryDirectory() as tmp:
        (Path(tmp) / "subs.ass").write_text(subs, encoding="utf-8")
        shutil.copytree(config.FONTS, Path(tmp) / "fonts")
        r = subprocess.run(
            ["ffmpeg", "-y", "-v", "error", "-ss", f"{start:.3f}", "-t", f"{end - start:.3f}",
             "-i", str(source.resolve()), "-filter_complex", graph, "-map", "[out]", "-map", "0:a:0",
             "-af", "loudnorm=I=-14:TP=-1.5:LRA=11", "-ar", "48000", "-ac", "2",
             "-c:v", "libx264", "-preset", "medium", "-crf", "20", "-pix_fmt", "yuv420p",
             "-c:a", "aac", "-b:a", "192k", "-t", f"{end - start:.3f}", "-movflags", "+faststart",
             str(partial.resolve())], cwd=tmp, capture_output=True, text=True)
    if r.returncode:
        partial.unlink(missing_ok=True)
        raise UserError(f"ffmpeg couldn't make “{clip['title']}”: {r.stderr.strip()[-400:]}")
    partial.replace(out)
