import pytest

from app import config, export, media, store, transcribe, transcript, write
from app.transcript import UNCLEAR, Quotes


def words(sentence, start=0.0, step=0.5):
    return [{"t": t, "s": start + i * step, "e": start + i * step + 0.4} for i, t in enumerate(sentence.split())]


LINES = transcript.to_lines(words("I quit on a Tuesday. Nobody noticed until Friday, which told me everything. "
                                  "So I started again, and it’s better."))


def test_quote_must_match_word_for_word():
    q = Quotes(LINES)
    assert q.check("She said “Nobody noticed until Friday,” flatly.")[0]["start"] == 2.5
    assert q.check('"it\'s better."')[0]["ok"]                  # straight and curly marks are the same
    assert q.check("“Tuesday. Nobody noticed”")[0]["ok"]        # may run across lines
    for wrong in ("Nobody noticed till Friday", "nobody noticed until Friday", "Nobody noticed Friday",
                  "Nobody noticed … told me everything", "I quit on a Tuesday, Nobody noticed", "..."):
        assert not q.check(f"“{wrong}”")[0]["ok"], wrong


def test_timestamps_are_filled_in_corrected_and_removed():
    q = Quotes(LINES)
    assert q.stamp("“told me everything.” Then") == "“told me everything.” (0:05) Then"
    assert q.stamp("“told me everything.” (9:59) Then") == "“told me everything.” (0:05) Then"
    assert q.stamp("“never said this” (0:04)") == "“never said this”"
    once = q.stamp("a “I quit” b")
    assert q.stamp(once) == once


def test_repeated_quote_keeps_the_time_it_cites():
    q = Quotes(transcript.to_lines(words("keep going now. " * 10)))
    assert "(0:06)" in q.stamp("“keep going now” (0:06)")
    assert "(0:00)" in q.stamp("“keep going now”")


def test_unclear_words_are_masked_not_guessed():
    out = transcript.flag([("We", 0, .2, .9), ("met", .2, .4, .5), ("Kowalski", .4, .8, .1), ("there.", .8, 1, .2)])
    assert [w["t"] for w in out] == ["We", "met", UNCLEAR]
    assert out[1]["check"] and out[2]["guess"] == "Kowalski there." and out[2]["e"] == 1
    r = Quotes([{"id": 1, "words": out}]).check("“met [unclear]”")[0]
    assert not r["ok"]


def test_editing_keeps_timing_of_untouched_words():
    line = {"id": 1, "words": transcript.flag([("We", 0, 1, .9), ("met", 1, 2, .1), ("there.", 2, 3, .9)])}
    out = transcript.edit_line(line, "We met Ann there.")
    assert [(w["t"], w["s"], w["e"]) for w in out] == [
        ("We", 0, 1), ("met", 1, 1.5), ("Ann", 1.5, 2), ("there.", 2, 3)]
    assert not any("check" in w or "guess" in w for w in out)
    assert transcript.edit_line(line, "  ") == []


def episode(**extra):
    return {"id": "e", "title": "T", "client": "c", "guests": "", "created": "2026-01-01T00:00:00",
            "media": {"duration": 200.0, "has_video": False}, "lines": LINES, "clips": [], **extra}


CLIENT = {**store.CLIENT_DEFAULTS, "name": "C", "clip_min_seconds": 5}


def draft(**extra):
    return {"titles": ["t"] * 5, "show_notes": "“I quit”", "chapters": [{"line": 2, "title": "Go"}],
            "newsletter": {"subject": "s", "preview": "p", "body": "b"}, "linkedin": "l",
            "captions": ["c"] * 5, "clips": [{"start_line": 2, "end_line": 3, "title": "A/B", "why": "w"}] * 8, **extra}


def test_times_come_from_the_transcript():
    pack, clips, problems = write.resolve(draft(), episode(), CLIENT)
    assert pack["show_notes"] == "“I quit” (0:00)"
    assert pack["chapters"][0]["start"] == 0
    first = LINES[1]["words"][0]["s"]
    assert LINES[0]["words"][-1]["e"] <= clips[0]["start"] <= first
    assert any("overlap" in p for p in problems)


def test_problems_are_reported():
    _, clips, problems = write.resolve(draft(
        titles=["one"], linkedin="“made up”", clips=[{"start_line": 9, "end_line": 9, "title": "x", "why": ""}]),
        episode(), CLIENT)
    joined = " ".join(problems)
    assert not clips and "titles: expected 5" in joined and "made up" in joined and "don't exist" in joined


def test_export_refuses_bad_quotes_and_unmade_clips(tmp_path, monkeypatch):
    monkeypatch.setattr(config, "PACKS", tmp_path)
    pack, clips, _ = write.resolve(draft(), episode(), CLIENT)
    ep = episode(pack=pack, clips=clips[:1])
    out, files = export.run(ep, CLIENT)
    assert (out / "1 Transcript.md").read_text().count("**0:") == 3 and len(files) == 8
    ep["exported"] = {"folder": str(out.relative_to(tmp_path)), "files": files}
    assert export.run(ep, CLIENT)[0] == out                     # same episode, same folder
    assert export.run(episode(pack=pack), CLIENT)[0] != out     # another episode never overwrites it
    ep["clips"][0]["approved"] = True
    with pytest.raises(store.UserError, match="hasn't been made"):
        export.run(ep, CLIENT)
    ep["clips"][0]["approved"] = False
    pack["linkedin"] = "“not said”"
    with pytest.raises(store.UserError, match="word for word"):
        export.run(ep, CLIENT)


def test_estimate_has_a_range():
    e = write.estimate(episode(), CLIENT)
    assert 0 < e["low"] < e["high"] < 2


def test_captions_escape_and_stay_in_order():
    w = words("Say {this} now, please okay")
    body = media.ass(w, 0, 3, CLIENT)
    assert "{this}" not in body and "(this)" in body
    times = [l.split(",")[1:3] for l in body.splitlines() if l.startswith("Dialogue: 1")]
    assert all(a[1] <= b[0] for a, b in zip(times, times[1:]))


def test_page_refuses_other_sites():
    from app.server import app
    c = app.test_client()
    assert c.get("/", headers={"Host": "evil.example"}).status_code == 403
    assert c.post("/api/clients", headers={"Origin": "http://evil.example"}, json={}).status_code == 403
    assert c.get("/api/episodes/..%2Fx").status_code in (400, 404)


def test_speech_without_words_is_flagged():
    raw = [("Hello.", 0, 1, .9), ("Bye.", 6, 7, .9)]
    gaps = transcribe.missed_speech([(0, 1.1), (2, 5.5), (6, 7)], raw)
    assert gaps == [(2, 5.5)]
    assert [w["t"] for w in transcript.flag(raw, None, gaps)] == ["Hello.", UNCLEAR, "Bye."]


def test_second_listener_flags_confident_mistakes():
    first = [(t, i, i + 1, .95) for i, t in enumerate("Go and waste something now.".split())]
    second = [(t, i, i + 1, .95) for i, t in enumerate("go and weigh something right now".split())]
    out = transcript.flag(first, transcribe.compare(first, second)[0])
    assert {w["t"]: w["alt"] for w in out if w.get("check")} == {"waste": "weigh", "something": "something right"}
    low = [("Let", 0, 1, .1), ("me", 1, 2, .9)]
    assert transcript.flag(low, {})[0]["t"] == "Let"                 # both heard it: keep it
    assert transcript.flag(low, {0: "Get"})[0]["t"] == UNCLEAR       # low score and they disagree


def test_names_are_checked_and_fixed_everywhere():
    lines = transcript.to_lines(words("I am Marisol Vider. Ask Vider's team, or Marisol said so."))
    transcript.check_names([w for l in lines for w in l["words"]], ["Marisol Vega"])
    flagged = [w for l in lines for w in l["words"] if w.get("check")]
    assert [(w["t"], w["alt"]) for w in flagged] == [("Vider.", "Vega")]
    assert transcript.replace_everywhere(lines, "Vider", "Vega") == 2
    assert transcript.text(lines[0]["words"]) == "I am Marisol Vega."
    assert transcript.text(lines[1]["words"]).startswith("Ask Vega's team")
    assert not any(w.get("check") for l in lines for w in l["words"])


def test_word_stretched_over_noise_is_shortened():
    raw = [("left.", 0, .5, 1), ("Let", 1, 1.3, 1), ("me", 1.3, 6, 1), ("push", 6, 6.3, 1)]
    out = transcribe.unstretch(raw)
    assert out[2][1:3] == (5.6, 6) and out[1][1] == 5.3
    assert transcribe.missed_speech([(1, 5.2), (5.3, 7)], out)[0] == (1, 5.2)


def test_punctuation_is_borrowed_for_long_unpunctuated_stretches():
    second = [(t, i, i + 1, 1) for i, t in enumerate(("One, more Line here. " * 15).split())]
    first = [(t.lower().strip(",."), s, e, p) for t, s, e, p in second]
    assert transcribe.compare(first, second)[1] == second


def test_stray_quotation_marks_are_dropped():
    assert [transcribe.clean(t) for t in (" \"'One", "waste.'", "'cause", "bakers'", "it's", ' "')] == \
        ["One", "waste.", "'cause", "bakers'", "it's", ""]
