"""Speech to text with Whisper, on this computer. The recording is never uploaded.

Three things guard against a transcript that reads well but is wrong:
1. Words the model gave a low score are flagged.
2. Speech that was detected but produced no words is marked [unclear], not skipped.
3. In careful mode a second model listens too, and every disagreement is flagged.
"""
import difflib
import re
import subprocess
import time

from . import config, transcript
from .store import UserError

RATE = 16000
_loaded = {}


def _model(name):
    if name not in _loaded:
        try:
            from faster_whisper import WhisperModel
            _loaded[name] = WhisperModel(name, device="auto", compute_type="int8")
        except Exception as e:
            raise UserError(f"The “{name}” speech model couldn't be loaded. The first run downloads it "
                            f"from huggingface.co, so check your connection. ({type(e).__name__})")
    return _loaded[name]


def _audio(path):
    """16 kHz mono samples. Using ffmpeg here means one decoder for the whole tool."""
    import numpy as np
    r = subprocess.run(["ffmpeg", "-v", "error", "-i", str(path), "-map", "0:a:0", "-ac", "1",
                        "-ar", str(RATE), "-f", "s16le", "-"], capture_output=True)
    if r.returncode:
        raise UserError("The sound in this file couldn't be read. It may be damaged.")
    return np.frombuffer(r.stdout, np.int16).astype(np.float32) / 32768


def clean(t):
    """Drop quotation marks the model adds around speech. They aren't spoken, and they come
    and go between runs, which would make exact quotes fail for no reason."""
    t = re.sub(r'["“”]', "", t.strip())
    return re.sub(r"^['‘](?=[A-Z])|(?<=[.,?!])['’]$", "", t)


def _listen(name, audio, language, progress):
    """One pass. Returns ([(text, start, end, score)], language)."""
    from faster_whisper import BatchedInferencePipeline
    # Working in chunks of detected speech matters: decoding the file in one run
    # was faster to set up but silently dropped whole sentences in testing.
    segments, info = BatchedInferencePipeline(_model(name)).transcribe(
        audio, word_timestamps=True, beam_size=5, batch_size=4, language=language or None)
    raw = []
    for seg in segments:
        doubtful = seg.compression_ratio > 2.4  # Whisper stuck repeating itself
        for w in seg.words or []:
            score = 0.0 if doubtful else float(w.probability)
            t = clean(w.word)
            if not t:
                continue
            if raw and not w.word.startswith(" ") and w.start - raw[-1][2] < 0.3:
                begun, s, _, p = raw[-1]        # the rest of a word, like "%" after "18"
                raw[-1] = (begun + t, s, round(float(w.end), 3), min(p, score))
            else:
                raw.append((t, round(float(w.start), 3), round(float(w.end), 3), score))
        progress(min(seg.end / max(info.duration, 0.1), 1.0))
    return unstretch(raw), info.language


def unstretch(raw, longest=1.2, normal=0.4):
    """Whisper sometimes stretches one word across seconds of noise it couldn't read, which
    hides the noise and throws captions off. Shorten those words to a believable length."""
    out = list(raw)
    for i, (t, s, e, p) in enumerate(out):
        if e - s <= longest:
            continue
        joins_next = i + 1 < len(out) and out[i + 1][1] - e < 0.2
        if not joins_next:
            out[i] = (t, s, round(s + normal, 3), p)
            continue
        out[i] = (t, round(e - normal, 3), e, p)
        # Bring along the start of the sentence, so “Let” isn't left behind before the noise.
        first = i
        while first and i - first < 4 and out[first - 1][0][-1] not in ".?!":
            first -= 1
        if first == 0 or out[first - 1][0][-1] in ".?!":
            shift = out[i][1] - s
            for j in range(first, i):
                jt, js, je, jp = out[j]
                out[j] = (jt, round(js + shift, 3), round(je + shift, 3), jp)
    return out


_NUMBERS = {w: str(n) for n, w in enumerate("zero one two three four five six seven eight nine ten eleven "
                                            "twelve".split())}


def _plain(t):
    t = re.sub(r"[^\w%]", "", t.lower())
    return _NUMBERS.get(t, t)


def compare(first, second):
    """Match two passes. Returns (disagreements, first) where disagreements maps an index in
    `first` to what the second pass heard ("" for nothing)."""
    a, b = [_plain(w[0]) for w in first], [_plain(w[0]) for w in second]
    out, same = {}, {}
    for op, a1, a2, b1, b2 in difflib.SequenceMatcher(a=a, b=b, autojunk=False).get_opcodes():
        if op == "equal":
            same |= dict(zip(range(a1, a2), range(b1, b2)))
            continue
        if "".join(a[a1:a2]) == "".join(b[b1:b2]):
            continue
        heard = " ".join(w[0] for w in second[b1:b2])
        for i in range(a1, a2):
            out[i] = heard
        if a1 == a2 and a:  # words only the second model heard: flag the word they follow
            at = max(a1 - 1, 0)
            out[at] = f"{first[at][0]} {heard}"
    # Now and then a long stretch comes back with no punctuation. Where both passes heard the
    # same words, borrow the punctuation and capitals from the second.
    first, begin = list(first), 0
    for i in range(len(first) + 1):
        if i == len(first) or first[i][0][-1] in ".?!":
            if i - begin > 40:
                for j in range(begin, min(i + 1, len(first))):
                    if j in same:
                        first[j] = (second[same[j]][0], *first[j][1:])
            begin = i + 1
    return out, first


def missed_speech(spans, words, shortest=0.8):
    """Parts of the detected speech that no word covers."""
    gaps = []
    for start, end in spans:
        at = start
        for s, e in [(w[1], w[2]) for w in words if w[2] > start and w[1] < end] + [(end, end)]:
            if s - at >= shortest:
                gaps.append((round(at, 3), round(s, 3)))
            at = max(at, e)
    return gaps


def _speech(audio):
    from faster_whisper.vad import VadOptions, get_speech_timestamps
    found = get_speech_timestamps(audio, VadOptions(min_silence_duration_ms=300, speech_pad_ms=0))
    return [(x["start"] / RATE, x["end"] / RATE) for x in found]


def run(path, mode, names=(), language=None, progress=lambda fraction: None):
    """Returns (lines, info)."""
    if mode not in config.TRANSCRIBE_MODES:
        raise UserError("Pick one of the listed transcription settings.")
    models = config.TRANSCRIBE_MODES[mode]["models"]
    for name in models:
        _model(name)  # downloads happen before the clock starts
    began = time.monotonic()
    audio = _audio(path)
    share = 1.0 if len(models) == 1 else 0.75
    raw, spoken = _listen(models[0], audio, language, lambda f: progress(f * share))
    other = {}
    if len(models) > 1:
        second, _ = _listen(models[1], audio, spoken, lambda f: progress(share + f * (1 - share)))
        other, raw = compare(raw, second)
    gaps = missed_speech(_speech(audio), raw)
    words = transcript.flag(raw, other if len(models) > 1 else None, gaps)
    transcript.check_names(words, names)
    seconds = len(audio) / RATE
    return transcript.to_lines(words), {"mode": mode, "language": spoken, "audio_seconds": round(seconds, 1),
                                        "seconds": round(time.monotonic() - began, 1)}
