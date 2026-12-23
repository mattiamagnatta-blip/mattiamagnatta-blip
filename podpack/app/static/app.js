"use strict";
const $ = id => document.getElementById(id);
let S = null, ep = null, view = "new", tab = "cost", flaggedOnly = false, timer = null;

// ---------- helpers ----------
function h(tag, props = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
    else if (k in el && !["list", "form"].includes(k)) el[k] = v;
    else el.setAttribute(k, v === true ? "" : v);
  }
  el.append(...kids.flat(9).filter(x => x != null && x !== false));
  return el;
}
const clock = s => {
  s = Math.floor(s); const m = Math.floor(s / 60) % 60, hr = Math.floor(s / 3600), z = n => String(n).padStart(2, "0");
  return hr ? `${hr}:${z(m)}:${z(s % 60)}` : `${m}:${z(s % 60)}`;
};
const fine = s => { const w = Math.floor(s), f = Math.round((s - w) * 100); return f >= 100 ? clock(w + 1) : clock(w) + (f ? "." + String(f).padStart(2, "0") : ""); };
const usd = n => "$" + n.toFixed(2);
const span = e => e.low === e.high ? usd(e.low) : `${usd(e.low)} to ${usd(e.high)}`;
const plural = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`;
let toastTimer;
function toast(text) { $("toast").textContent = text; $("toast").hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(() => $("toast").hidden = true, 8000); }

async function api(method, path, data) {
  let r;
  try { r = await fetch("/api" + path, { method, headers: { "Content-Type": "application/json" }, body: data === undefined ? undefined : JSON.stringify(data) }); }
  catch { toast("The app isn't running. Start it again in the terminal window."); throw new Error("offline"); }
  const j = await r.json().catch(() => ({ error: "Something went wrong. Check the terminal window." }));
  if (!r.ok) { toast(j.error); throw new Error(j.error); }
  if (method !== "GET") $("toast").hidden = true;
  return j;
}
const guard = fn => async (...a) => { try { await fn(...a); } catch (e) { console.warn(e.message); } };

// ---------- playback ----------
const audio = $("audio");
let stopAt = null;
function play(start, end) {
  const src = `/media/${ep.id}`;
  if (!audio.src.endsWith(src)) audio.src = src;
  audio.currentTime = start; stopAt = end ?? null; audio.play();
  $("player").hidden = false; $("playerLabel").textContent = "From " + clock(start);
}
audio.addEventListener("timeupdate", () => { if (stopAt != null && audio.currentTime >= stopAt) { audio.pause(); stopAt = null; } });
$("playerStop").onclick = () => { audio.pause(); $("player").hidden = true; };

// ---------- navigation ----------
async function refresh() { S = await api("GET", "/state"); drawSide(); }
async function open(id, to) {
  if (ep?.id !== id) { audio.pause(); $("player").hidden = true; flaggedOnly = false; }
  ep = await api("GET", `/episodes/${id}`); view = "episode";
  tab = to || (ep.pack ? "writing" : ep.lines.length ? "transcript" : "cost");
  await refresh(); draw(); poll();
}
function poll() {
  clearTimeout(timer);
  if (!ep?.job) return;
  timer = setTimeout(guard(async () => {
    const was = ep.job.name, id = ep.id, now = await api("GET", `/episodes/${id}`);
    if (view !== "episode" || ep.id !== id) return;
    ep = now;
    if (ep.job) { const p = $("bar"); if (p && ep.job.progress) p.value = ep.job.progress; $("pct") && ($("pct").textContent = pct()); }
    else { if (!ep.error) tab = { Transcribing: "transcript", Writing: "writing", "Making clips": "clips" }[was] || tab; await refresh(); draw(); }
    poll();
  }), 1500);
}
const pct = () => ep.job.progress ? `${Math.round(ep.job.progress * 100)}%` : "";

function drawSide() {
  const item = (label, sub, on, go) => h("button", { className: "item", "aria-current": String(on), onclick: guard(go) }, label, sub && h("small", {}, sub));
  $("side").replaceChildren(h("h1", {}, "Podpack"),
    item("New episode", null, view === "new", () => { view = "new"; drawSide(); draw(); }),
    h("h2", {}, "Episodes"),
    ...(S.episodes.length ? S.episodes.map(e => item(e.title, `${S.clients[e.client]?.name || e.client} · ${e.job ? e.job.name : e.stage}`, view === "episode" && ep?.id === e.id, () => open(e.id))) : [h("small", {}, "Your episodes will show up here.")]),
    h("h2", {}, "Clients"),
    ...Object.entries(S.clients).map(([id, c]) => item(c.name, null, view === "client:" + id, () => { view = "client:" + id; drawSide(); draw(); })),
    item("Add a client", null, view === "client:", () => { view = "client:"; drawSide(); draw(); }));
}
function draw() {
  const m = $("main");
  m.replaceChildren(...(S.problems.length ? [h("div", { className: "msg bad" }, S.problems.map(p => h("div", {}, p)))] : []),
    ...(view === "new" ? newEpisode() : view.startsWith("client:") ? clientPage(view.slice(7)) : episodePage()));
}

// ---------- new episode ----------
function newEpisode() {
  let file = null;
  const picked = h("p", { className: "small soft" }, "MP3, WAV, M4A, MP4, MOV and most other formats work.");
  const input = h("input", { type: "file", id: "file", accept: "audio/*,video/*", hidden: true, onchange: () => take(input.files[0]) });
  const title = h("input", { id: "title", required: true });
  const take = f => { if (!f) return; file = f; picked.textContent = `${f.name}, ${(f.size / 1e6).toFixed(1)} MB`; if (!title.value) title.value = f.name.replace(/\.[^.]+$/, ""); };
  const drop = h("div", { className: "drop", ondragover: e => { e.preventDefault(); drop.classList.add("over"); }, ondragleave: () => drop.classList.remove("over"), ondrop: e => { e.preventDefault(); drop.classList.remove("over"); take(e.dataTransfer.files[0]); } },
    h("p", {}, h("button", { type: "button", onclick: () => input.click() }, "Choose a recording"), " or drop it here"), picked, input);
  const client = h("select", { id: "client" }, Object.entries(S.clients).map(([id, c]) => h("option", { value: id }, c.name)));
  const guests = h("input", { id: "guests" });
  const rights = h("input", { type: "checkbox", id: "rights" });
  const go = h("button", { className: "go" }, "Add episode and see the cost");
  const bar = h("progress", { max: 1, value: 0, hidden: true });
  const form = h("form", { onsubmit: guard(async e => {
    e.preventDefault();
    if (!file) return toast("Choose a recording first.");
    if (!rights.checked) return toast("Confirm you have permission to use this recording first.");
    go.disabled = true;
    try {
      const { id } = await api("POST", "/episodes", { title: title.value, client: client.value, guests: guests.value, rights: true });
      bar.hidden = false;
      await new Promise((ok, no) => {
        const x = new XMLHttpRequest();
        x.open("PUT", `/api/episodes/${id}/source?name=${encodeURIComponent(file.name)}`);
        x.upload.onprogress = e => bar.value = e.loaded / e.total;
        x.onload = () => { if (x.status === 200) return ok(); let m = "The recording couldn't be added."; try { m = JSON.parse(x.responseText).error; } catch {} toast(m); no(new Error(m)); };
        x.onerror = () => { toast("The recording couldn't be copied. Check your disk space and try again."); no(new Error("upload")); };
        x.send(file);
      });
      await open(id, "cost");
    } finally { go.disabled = false; bar.hidden = true; }
  }) }, drop,
    h("div", { className: "cols" }, h("label", {}, "Episode title", title), h("label", {}, "Client", client)),
    h("label", {}, "Guests", h("small", {}, "Full names, separated by commas. The transcript flags any that come out differently."), guests),
    h("label", { className: "check" }, rights, h("span", {}, "I have permission to use this recording")), h("div", { className: "row" }, go), bar);
  return [h("h2", {}, "New episode"), h("p", { className: "soft" }, "The recording is copied into this tool's folder on your computer. Nothing is uploaded, and nothing costs money until you say so."), form];
}

// ---------- client settings ----------
function clientPage(id) {
  const c = { ...S.defaults, ...(id ? S.clients[id] : {}) }, get = {};
  const f = (key, label, hint, kind = "input") => {
    const el = h(kind, { id: "c-" + key, value: c[key] }); get[key] = () => el.value;
    return h("label", {}, label, hint && h("small", {}, hint), el);
  };
  const typed = (key, label, type) => { const el = h("input", { type, id: "c-" + key, value: c[key] }); get[key] = () => el.value; return h("label", {}, label, el); };
  const tick = (key, label) => { const el = h("input", { type: "checkbox", id: "c-" + key, checked: c[key] }); get[key] = () => el.checked; return h("label", { className: "check" }, el, h("span", {}, label)); };
  return [h("h2", {}, id ? c.name : "Add a client"),
    h("p", { className: "soft" }, id ? `Saved in clients/${id}.json. Changes apply the next time you write a pack or make clips.` : "Each client gets their own settings file, used for every episode."),
    h("form", { onsubmit: guard(async e => {
      e.preventDefault();
      const data = Object.fromEntries(Object.entries(get).map(([k, g]) => [k, g()]));
      const r = await api(id ? "PUT" : "POST", "/clients" + (id ? "/" + id : ""), data);
      view = "client:" + r.id; await refresh(); draw(); $("saved").textContent = "Saved.";
    }) },
      h("div", { className: "cols" }, f("name", "Client name"), f("podcast", "Podcast name")),
      h("div", { className: "cols" }, f("hosts", "Hosts"), f("language", "Spoken language code", "Like en or es. Leave empty to detect it.")),
      f("audience", "Audience"),
      f("tone", "Tone", "How they sound.", "textarea"), f("style_rules", "Style rules", null, "textarea"),
      h("div", { className: "cols" }, f("words_to_use", "Words to use"), f("words_to_avoid", "Words to avoid")),
      f("call_to_action", "Call to action", "Ends the newsletter."),
      f("writing_sample", "Writing sample", "Paste a post or newsletter in their voice. This does more than any description.", "textarea"),
      tick("emoji", "Use emoji"), tick("hashtags", "Use hashtags"),
      h("h3", {}, "Clips"),
      h("div", { className: "cols" }, typed("clip_min_seconds", "Shortest, in seconds", "number"), typed("clip_max_seconds", "Longest, in seconds", "number")),
      h("div", { className: "cols" }, typed("caption_color", "Caption color", "color"), typed("highlight_color", "Spoken word color", "color"), typed("background_color", "Background for audio-only clips", "color")),
      h("div", { className: "row" }, h("button", { className: "go" }, "Save settings"), h("span", { id: "saved", role: "status" })))];
}

// ---------- episode ----------
function episodePage() {
  const tabs = [["cost", "Cost"], ["transcript", "Transcript"], ["writing", "Write-up"], ["clips", "Clips"], ["export", "Export"]];
  const pages = { cost: costTab, transcript: transcriptTab, writing: writingTab, clips: clipsTab, export: exportTab };
  return [h("h2", {}, ep.title), h("p", { className: "soft" }, [ep.client_name, ep.media && clock(ep.media.duration), ep.media && (ep.media.has_video ? "video" : "audio only")].filter(Boolean).join(" · ")),
    h("nav", {}, tabs.map(([k, label]) => h("button", { "aria-current": String(tab === k), onclick: () => { tab = k; draw(); } }, label))),
    ep.error && h("div", { className: "msg bad", role: "alert" }, ep.error),
    ep.job && h("div", { className: "msg" }, `${ep.job.name}… `, h("span", { id: "pct" }, pct()), h("progress", { id: "bar", max: 1, ...(ep.job.progress ? { value: ep.job.progress } : {}) }),
      h("small", {}, ep.job.name === "Writing" ? "This usually takes a few minutes. You can leave this page open." : "You can keep reviewing while this runs, but leave the terminal window open.")),
    ...pages[tab]()].filter(Boolean);
}
const start = (path, data) => guard(async () => { await api("POST", `/episodes/${ep.id}/${path}`, data?.()); ep = await api("GET", `/episodes/${ep.id}`); await refresh(); draw(); poll(); });
const need = (text, to, label) => [h("p", {}, text), h("button", { onclick: () => { tab = to; draw(); } }, label)];

function costTab() {
  if (!ep.media) return [h("p", {}, "This episode has no recording. Start a new episode to add one.")];
  const e = ep.estimate, spent = ep.spend.reduce((a, s) => a + s.usd, 0);
  const mode = h("select", { id: "mode", onchange: () => eta() }, Object.entries(S.modes).map(([k, v]) => h("option", { value: k, selected: k === (ep.transcription?.mode || S.default_mode) }, v)));
  const when = h("small", { className: "soft" });
  const eta = () => { const s = ep.speed[mode.value]; when.textContent = s ? `About ${Math.max(1, Math.round(s * ep.media.duration / 60))} min, going by past runs on this computer.` : "No time estimate until this setting has run once on this computer."; };
  eta();
  return [
    h("table", { className: "cost" }, h("tbody", {},
      h("tr", {}, h("td", {}, "Transcription", h("br"), h("small", { className: "soft" }, "Runs on this computer")), h("td", {}, "$0.00")),
      h("tr", {}, h("td", {}, "Writing the pack", h("br"), h("small", { className: "soft" }, `${e.model}, based on the ${e.basis}. The high end covers one round of corrections.`)), h("td", {}, span(e))),
      h("tr", {}, h("td", {}, "Vertical clips", h("br"), h("small", { className: "soft" }, "Made on this computer")), h("td", {}, "$0.00")),
      h("tr", {}, h("td", {}, "Estimated total"), h("td", {}, span(e))))),
    h("p", { className: "small soft" }, `Prices checked ${e.prices_checked}. You'll see a tighter estimate, and be asked again, before the writing step.`),
    spent > 0 && h("p", {}, `Spent on this episode so far: ${usd(spent)}.`),
    h("h3", {}, "Transcription"), h("label", {}, "How carefully to listen", mode, when),
    h("button", { className: ep.lines.length ? "" : "go", disabled: !!ep.job, onclick: () => { if (!ep.lines.length || confirm("Transcribe again? This replaces the transcript and pack for this episode, including your edits.")) start("transcribe", () => ({ mode: mode.value }))(); } }, ep.lines.length ? "Transcribe again" : "Start transcription")].filter(Boolean);
}

// ---------- transcript ----------
const isUnclear = w => w.t === "[unclear]";
const flagged = l => l.words.some(w => isUnclear(w) || w.check);
function transcriptTab() {
  if (!ep.lines.length) return need("There's no transcript yet.", "cost", "Go to cost and transcription");
  const from = h("input", { id: "from", "aria-label": "Word to replace", placeholder: "Wrong spelling", style: "width:170px;margin:0" }), into = h("input", { id: "into", "aria-label": "Replace with", placeholder: "Right spelling", style: "width:170px;margin:0" });
  const swap = h("form", { className: "row", style: "margin-bottom:20px", onsubmit: guard(async e => { e.preventDefault(); ep = await api("POST", `/episodes/${ep.id}/replace`, { old: from.value, new: into.value }); draw(); $("swapped").textContent = `${plural(ep.replaced, "change")} made.`; }) }, h("span", {}, "Fix a name everywhere"), from, into, h("button", {}, "Replace"), h("span", { id: "swapped", role: "status" }));
  return [h("div", { id: "flags" }, flagSummary()), swap, h("div", { id: "lines" }, ep.lines.filter(l => !flaggedOnly || flagged(l)).map(lineRow))];
}
function flagSummary() {
  const all = ep.lines.flatMap(l => l.words), u = all.filter(isUnclear).length, c = all.filter(w => w.check).length;
  if (!u && !c) return h("p", {}, "Nothing is flagged. Click a time to listen.");
  return h("div", { className: "msg" }, h("p", {}, `${plural(u, "spot")} marked `, h("mark", { className: "unclear" }, "[unclear]"), ` and ${plural(c, "word")} worth a `, h("mark", {}, "second listen"), ". Click a time to hear the line, then fix it or confirm it."),
    h("label", { className: "check", style: "margin:0" }, h("input", { type: "checkbox", id: "only", checked: flaggedOnly, onchange: e => { flaggedOnly = e.target.checked; draw(); } }), h("span", {}, "Show only flagged lines")));
}
function lineRow(l) {
  const s = l.words[0].s, e = l.words.at(-1).e;
  const words = l.words.flatMap(w => [isUnclear(w) ? h("mark", { className: "unclear", title: w.guess ? `Might be: ${w.guess}` : "Unclear" }, w.t) : w.check ? h("mark", { title: w.alt ? `Could be: ${w.alt}` : "The transcriber wasn't sure of this word" }, w.t) : w.t, " "]);
  const only = l.words.some(w => w.check) && !l.words.some(isUnclear);
  const row = h("div", { className: "line" + (flagged(l) ? " flagged" : "") },
    h("button", { className: "time", title: "Listen", onclick: () => play(Math.max(0, s - .3), e + .4) }, clock(s)), h("p", {}, words),
    h("div", { className: "tools" }, only && h("button", { className: "quiet", onclick: () => save(l.words.map(w => w.t).join(" ")) }, "Looks right"), h("button", { className: "quiet", onclick: edit }, "Edit")));
  const save = guard(async text => {
    ep = await api("PUT", `/episodes/${ep.id}/lines/${l.id}`, { text });
    const now = ep.lines.find(x => x.id === l.id);
    now ? row.replaceWith(lineRow(now)) : row.remove();
    $("flags").replaceChildren(flagSummary());
  });
  function edit() {
    const box = h("textarea", { value: l.words.map(w => w.t).join(" "), "aria-label": "Edit line at " + clock(s) });
    const guesses = l.words.filter(w => isUnclear(w) && w.guess);
    row.replaceChildren(h("button", { className: "time", onclick: () => play(Math.max(0, s - .3), e + .4) }, clock(s)),
      h("div", {}, box, guesses.length > 0 && h("p", { className: "small soft", style: "margin:8px 0 0" }, "Low-confidence guess for the unclear part, so listen first: ", guesses.map(w => w.guess).join("; ")),
        l.words.some(w => w.alt) && h("p", { className: "small soft", style: "margin:8px 0 0" }, "Could also be: ", l.words.filter(w => w.alt).map(w => `“${w.alt}” instead of “${w.t}”`).join("; ")),
        h("div", { className: "row", style: "margin-top:8px" }, h("button", { className: "go", onclick: () => save(box.value) }, "Save"), h("button", { onclick: () => row.replaceWith(lineRow(l)) }, "Cancel"))));
    box.focus();
  }
  return row;
}

// ---------- write-up ----------
function writeButton() {
  const cost = h("span", {}, span(ep.estimate));
  const b = h("button", { className: ep.pack ? "" : "go", disabled: !!ep.job, onclick: () => { if (!ep.pack || confirm("Write the pack again? This replaces the write-up and clip moments, including your edits.")) start("write")(); } }, ep.pack ? "Write it again, " : "Write the pack, ", "about ", cost);
  if (!ep.job) api("GET", `/episodes/${ep.id}/estimate`).then(e => { ep.estimate = e; cost.textContent = span(e); }).catch(() => {});
  return b;
}
function writingTab() {
  if (!ep.lines.length) return need("Transcribe the recording first.", "cost", "Go to cost and transcription");
  if (!ep.pack) {
    const u = ep.lines.filter(flagged).length;
    return [h("p", {}, `Claude reads the transcript and ${ep.client_name}'s settings, then drafts titles, show notes, chapters, a newsletter, a LinkedIn post, captions and clip moments. The transcript text is sent to Anthropic. The recording isn't.`),
      u > 0 && h("div", { className: "msg" }, `${plural(u, "line")} in the transcript ${u === 1 ? "is" : "are"} still flagged. Fixing them first gives you a better draft.`), writeButton()].filter(Boolean);
  }
  const p = ep.pack, news = p.newsletter;
  const save = guard(async (data, apply) => { ep = await api("PUT", `/episodes/${ep.id}/pack`, data); apply?.(); $("quotes").replaceChildren(...quoteList()); });
  const box = (id, label, value, onsave, big) => {
    const count = h("span", { className: "count" }), say = () => count.textContent = `${el.value.length} characters`;
    const el = h(big ? "textarea" : "input", { id, value, oninput: say, onchange: () => onsave(el) }); say();
    return h("div", { className: "field" }, h("label", {}, label, el), count);
  };
  const listOf = (key, name) => p[key].map((v, i) => box(`${key}${i}`, `${name} ${i + 1}`, v, el => save({ [key]: p[key].map((_, j) => $(`${key}${j}`).value) }, () => el.value = ep.pack[key][i]), key === "captions"));
  const saveNews = el => save({ newsletter: { subject: $("n-subject").value, preview: $("n-preview").value, body: $("n-body").value } }, () => $("n-body").value = ep.pack.newsletter.body);
  const chapters = h("div", { id: "chapters" });
  const readCh = () => [...chapters.querySelectorAll(".row")].map(r => ({ start: r.children[0].value, title: r.children[1].value }));
  const drawCh = () => chapters.replaceChildren(...ep.pack.chapters.map((c, i) => h("div", { className: "row", style: "flex-wrap:nowrap;margin-bottom:8px" },
    h("input", { value: fine(c.start), "aria-label": `Chapter ${i + 1} start`, style: "width:100px;margin:0;flex:none", onchange: saveCh }), h("input", { value: c.title, "aria-label": `Chapter ${i + 1} title`, style: "margin:0", onchange: saveCh }),
    h("button", { className: "quiet", onclick: e => { e.target.closest(".row").remove(); saveCh(); } }, "Remove"))));
  const saveCh = () => save({ chapters: readCh() }, drawCh);
  drawCh();
  return [h("p", { className: "soft" }, "Changes save when you click out of a box. Every quotation is checked against the transcript, and its timestamp is filled in for you."),
    h("h3", {}, "Quote check"), h("ul", { id: "quotes", className: "quotes" }, quoteList()),
    h("h3", {}, "Titles"), ...listOf("titles", "Option"),
    h("h3", {}, "Show notes"), box("show_notes", "Show notes, in Markdown", p.show_notes, el => save({ show_notes: el.value }, () => el.value = ep.pack.show_notes), true),
    h("h3", {}, "Chapters"), chapters, h("button", { onclick: () => save({ chapters: [...readCh(), { start: fine(ep.media.duration), title: "New chapter" }] }, drawCh) }, "Add a chapter"),
    h("h3", {}, "Newsletter"), box("n-subject", "Subject", news.subject, saveNews), box("n-preview", "Preview line", news.preview, saveNews), box("n-body", "Body, in Markdown", news.body, saveNews, true),
    h("h3", {}, "LinkedIn post"), box("linkedin", "Post", p.linkedin, el => save({ linkedin: el.value }, () => el.value = ep.pack.linkedin), true),
    h("h3", {}, "Short captions"), ...listOf("captions", "Caption"),
    h("h3", {}, "Start over"), writeButton()];
}
function quoteList() {
  if (!ep.quotes.length) return [h("li", {}, "No quotes used.")];
  return [...ep.quotes].sort((a, b) => a.ok - b.ok).map(q => h("li", { className: q.ok ? "" : "no" },
    q.ok ? h("button", { className: "time", onclick: () => play(Math.max(0, q.start - .2), q.end + .3) }, clock(q.start)) : h("strong", {}, "Fix this:"), ` “${q.quote}” `,
    h("small", { className: "soft" }, q.where + (q.note ? ". " + q.note : ""), !q.ok && " Copy the exact words, or take out the quotation marks.")));
}

// ---------- clips ----------
function clipsTab() {
  if (!ep.pack) return need("Clip moments are suggested when the pack is written.", "writing", "Go to write-up");
  return [ep.clips.length < 8 && h("div", { className: "msg" }, ep.clip_target < 8 ? `This episode is short, so there's only room for ${plural(ep.clip_target, "separate moment")}.` : `Only ${ep.clips.length} moments were suggested.`),
    h("div", { id: "clipbar", className: "row", style: "margin-bottom:22px" }, clipBar()), h("div", {}, ep.clips.map(clipCard))].filter(Boolean);
}
function clipBar() {
  const ok = ep.clips.filter(c => c.approved), todo = ok.filter(c => !c.current).length;
  return [h("button", { className: "go", disabled: !todo || !!ep.job, onclick: start("render") }, todo ? `Make ${plural(todo, "approved clip")}` : "Make approved clips"),
    h("span", { className: "soft" }, ok.length ? `${ok.length} approved, ${ok.length - todo} made` : "Listen to each moment, then approve the ones you want made.")];
}
function clipCard(c) {
  const n = c.id, stage = h("div", { className: "stage" + (c.framing === "fit" ? " fit" : "") });
  const save = guard(async data => {
    try { ep = await api("PUT", `/episodes/${ep.id}/clips/${n}`, data); }
    finally { card.replaceWith(clipCard(ep.clips.find(x => x.id === n))); $("clipbar")?.replaceChildren(...clipBar()); }
  });
  const preview = () => {
    if (!ep.media.has_video) return play(c.start, c.end);
    const v = h("video", { src: `/media/${ep.id}#t=${c.start}`, controls: false, playsInline: true, style: `object-position:${c.position}% 50%` });
    v.onloadedmetadata = () => { v.currentTime = c.start; v.play(); };
    v.ontimeupdate = () => { if (v.currentTime >= c.end) v.pause(); };
    v.onclick = () => v.paused ? (v.currentTime >= c.end && (v.currentTime = c.start), v.play()) : v.pause();
    document.querySelectorAll(".stage video[src^='/media']").forEach(x => x.remove());
    stage.replaceChildren(v);
  };
  if (c.current) stage.append(h("video", { src: `/clips/${ep.id}/${c.file}`, controls: true, playsInline: true, preload: "metadata" }));
  else stage.append(h("span", { style: "padding:12px" }, c.approved ? "Approved, not made yet" : c.file ? "Changed since it was made" : "Not made yet"));
  const time = (key, label) => h("div", { className: "nudge" }, h("span", {}, label), h("button", { "aria-label": `${label} half a second earlier`, onclick: () => save({ [key]: Math.max(0, c[key] - .5) }) }, "−"),
    h("input", { id: `clip${n}${key}`, value: fine(c[key]), "aria-label": label, onchange: e => save({ [key]: e.target.value }) }), h("button", { "aria-label": `${label} half a second later`, onclick: () => save({ [key]: c[key] + .5 }) }, "+"));
  const card = h("section", { className: "clip" }, stage, h("div", {},
    h("label", {}, `Moment ${n}`, h("input", { id: `clip${n}title`, value: c.title, onchange: e => save({ title: e.target.value }) })),
    h("div", { className: "row", style: "margin-bottom:12px" }, time("start", "Start"), time("end", "End"), h("span", { className: "soft" }, `${Math.round(c.end - c.start)} seconds`)),
    h("p", { className: "said" }, c.text), c.unclear && h("p", { className: "small", style: "color:var(--bad)" }, "There's unclear audio here. Fix that line or move the clip before approving it."),
    h("label", {}, "Why it works", h("textarea", { id: `clip${n}why`, value: c.why, onchange: e => save({ why: e.target.value }) })),
    ep.media.has_video && h("div", { className: "row", style: "margin-bottom:12px" },
      h("select", { id: `clip${n}framing`, "aria-label": "Framing", style: "width:auto;margin:0", onchange: e => save({ framing: e.target.value }) }, h("option", { value: "crop", selected: c.framing === "crop" }, "Fill the screen"), h("option", { value: "fit", selected: c.framing === "fit" }, "Show the whole picture")),
      c.framing === "crop" && h("label", { className: "row", style: "margin:0;font-weight:400" }, "Left", h("input", { type: "range", id: `clip${n}position`, min: 0, max: 100, value: c.position, "aria-label": "Which part of the picture to show", oninput: e => { const v = stage.querySelector("video[src^='/media']"); if (v) v.style.objectPosition = `${e.target.value}% 50%`; }, onchange: e => save({ position: +e.target.value }) }), "Right")),
    h("div", { className: "row" }, h("button", { onclick: preview }, "Play this moment"), h("button", { className: "approve", "aria-pressed": String(c.approved), onclick: () => save({ approved: !c.approved }) }, c.approved ? "Approved" : "Approve"))));
  return card;
}

// ---------- export ----------
function exportTab() {
  if (!ep.pack) return need("Write the pack before exporting.", "writing", "Go to write-up");
  const done = h("div");
  if (ep.exported) done.append(h("p", { className: "small soft" }, `Last exported ${ep.exported.at.replace("T", " at ").slice(0, 19)} to packs/${ep.exported.folder}. Exporting again updates that folder.`));
  const go = guard(async () => {
    const r = await api("POST", `/episodes/${ep.id}/export`); ep = await api("GET", `/episodes/${ep.id}`); await refresh();
    done.replaceChildren(h("h3", {}, "Your pack is ready"), h("p", { className: "path" }, r.path), h("ul", {}, r.files.map(f => h("li", {}, f))));
  });
  return [ep.blockers.length > 0 && h("div", { className: "msg bad" }, "Fix these before exporting:", h("ul", {}, ep.blockers.map(b => h("li", {}, b)))),
    ep.notes.length > 0 && h("div", { className: "msg" }, "Worth knowing:", h("ul", {}, ep.notes.map(b => h("li", {}, b)))),
    h("p", {}, "This puts everything in one folder: transcript, titles, show notes, chapters, newsletter, LinkedIn post, captions, clip moments, quote check and your approved clips."),
    h("button", { className: "go", disabled: ep.blockers.length > 0 || !!ep.job, onclick: go }, "Export the pack"), done].filter(Boolean);
}

guard(async () => { await refresh(); draw(); })();
