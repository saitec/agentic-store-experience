#!/usr/bin/env node
/* Muse's one tool. Run it with nothing and it says where the day stands and the one
   thing to do next. Do that, run it again, until it says the day is done.
   Every step is saved as it happens, so a run that stops halfway carries on. */
import fs from "node:fs";
import path from "node:path";
import { check, report } from "./tools/check.mjs";
import { abs, boxProblems, budgetOf, COUNTRIES, countryOfCurrency, daysBetween, edition, FEEDBACK, feedback, has, hasBin, json, library, logPath, MOODS, probe, PROFILE, profile, read, recentPieces, run, saveEdition, THEMES, todayIn, total, VOICE, write } from "./tools/lib.mjs";
import { learn } from "./web/src/hear.js";
import { WHO } from "./web/src/themes.js";
import { filmPrompt, intoLog, photoPrompt, SHOT, STORIES, storyFor } from "./tools/prompts.mjs";

const [cmd = "status", ...args] = process.argv.slice(2);
const flag = (n) => { const i = args.indexOf(`--${n}`); return i < 0 ? "" : args[i + 1] ?? ""; };
const words = args.filter((a, i) => !a.startsWith("--") && !(i && args[i - 1].startsWith("--") && args[i - 1] !== "--dry" && args[i - 1] !== "--add"));
const say = (...l) => console.log(l.join("\n"));
const stop = (what, fix) => { say(`STOP: ${what}`, `FIX: ${fix}`); process.exit(1); };
const today = () => flag("date") || todayIn(flag("tz") || feedback()?.context?.tz || "Asia/Dubai");
const need = () => { const e = edition(); if (!e || e.looks) stop("no edition in the current shape", "node muse.mjs start"); return e; };
const boxAt = (e, n) => { if (![1, 2, 3].includes(n)) stop("which box?", "1, 2 or 3"); if (!e.boxes[n - 1]) stop(`box ${n} is empty`, `node muse.mjs box ${n}`); return e.boxes[n - 1]; };
const waiting = () => { const f = feedback(); return f?.order?.status === "sent" && !["bought", "stopped"].includes(f.muse?.status) ? f.order : null; };

const commands = {
  status() {
    const e = edition(), d = today(), order = waiting();
    const next = (what, how) => say("", `NEXT: ${what}`, `  ${how}`);
    say(`Saitec, ${d}`);
    if (order) return next(`Sai said yes to a box (${order.currency} ${order.total}). Buy it before anything else.`, "node muse.mjs order   and read skills/checkout/SKILL.md");
    const v = json(VOICE);
    if (v?.audio && !v.heard) {
      const file = `.muse/voice.${/mp4|aac/.test(v.type) ? "m4a" : "webm"}`;
      fs.writeFileSync(abs(file), Buffer.from(v.audio.split(",")[1] ?? "", "base64"));
      return next(`Sai left a voice note in the store. Listen to ${file}.`, 'who they are, likes, sizes: node muse.mjs onboard "<every word>"   a wish: node muse.mjs ask "<every word>"');
    }
    if (!e || e.looks || e.date !== d) {
      say(`  edition   ${e?.date ?? "none"}, not today's`);
      if (!has(FEEDBACK) || !has(PROFILE)) return next("Read what the store saved.", HOW_FEEDBACK(e?.date ?? d));
      return next("Start today.", "node muse.mjs start");
    }
    const photo = (b) => (b.photos ?? []).some(has), row = (ok, a, b) => say(`  ${ok ? "done" : "    "}  ${a.padEnd(8)}${b}`);
    [1, 2, 3].forEach((n) => { const b = e.boxes[n - 1]; row(b, `box ${n}`, b ? `${THEMES[b.theme]?.title}, ${e.currency} ${total(b)}` : ""); row(b && photo(b), `photo ${n}`, ""); });
    row(e.film, "film", "");
    const n = [0, 1, 2].find((i) => !e.boxes[i]);
    if (n !== undefined) return next(`Pack box ${n + 1}.`, n === 0 ? "node muse.mjs brief   then read skills/pack-boxes/SKILL.md" : `node muse.mjs box ${n + 1}`);
    const p = e.boxes.findIndex((b) => !photo(b));
    if (p >= 0) return next(`Shoot box ${p + 1}.`, `node muse.mjs prompt photo ${p + 1}   then: node muse.mjs photo ${p + 1} <file>`);
    if (!e.film) return next("Shoot the film.", "node muse.mjs prompt film   then: node muse.mjs film <file>");
    if (check().some((o) => o.lvl === "ERROR")) return next("Fix what the check found.", "node muse.mjs check");
    let dirty = ""; try { dirty = run("git", ["status", "--porcelain", "data", "images", "prompts"]).trim(); } catch { /* no git */ }
    if (dirty) return next("Ship it.", "node muse.mjs ship");
    next("Nothing. Today is shipped.", "In the space: node scripts/sync-from-github.mjs --pull, rebuild, then send Sai the link.");
  },

  /* once, ever: from a voice note on WhatsApp or in the store, or from plain messages */
  onboard() {
    const said = words.join(" ").trim(), old = profile() ?? {};
    if (!said) stop("what did Sai say?", 'node muse.mjs onboard "<the voice note, every word>"');
    const me = learn(old, said), miss = [!me.who && "men's, women's or both", !me.sizes.top && "top size", !me.sizes.waist && "waist", !me.sizes.shoes && "shoe size (UK)"].filter(Boolean);
    me.done = !!old.done || !miss.length; me.updatedAt = Date.now();
    write(PROFILE, JSON.stringify(me, null, 2)); heard();
    say(...aboutSai(me), "", "Read it against what was said. A word it missed goes in likes or dislikes in .muse/profile.json, in Sai's own words.",
      miss.length ? `ASK SAI, in one message: ${miss.join(", ")}. Then run this again with the answer.` : "That is everything. Onboarding is done and is never asked again.",
      SAVE("2000-01-01", PROFILE));
  },

  /* a wish, any time, any channel. The profile does the rest, so never ask for sizes or taste again */
  ask() {
    const text = words.join(" ").trim(), me = profile(), f = feedback() ?? {};
    if (!text) stop("what does Sai want?", 'node muse.mjs ask "a shirt for Friday"');
    if (!me?.done) say("No onboarding saved yet. If this message says who they are, run onboard with it too.", "");
    const e = edition();
    f.edition ??= e?.date ?? today(); f.notes = [...(f.notes ?? []), { at: new Date().toISOString(), screen: "message", text, city: f.context?.city ?? "" }]; f.updatedAt = Date.now();
    write(FEEDBACK, JSON.stringify(f, null, 2)); heard();
    say(...aboutSai(me), "", `WANTS  "${text}"`, "Shop it with everything above. It is the first box: theme asked. Never ask Sai for something this list already answers.", SAVE(f.edition, FEEDBACK));
  },

  start() {
    const old = edition(), f = feedback(), d = today();
    if (old?.date === d && old.boxes?.length && !args.includes("--force")) stop(`${d} is already started`, "node muse.mjs   (or start --force to throw today away)");
    const code = [words[0], f?.reshop, f?.context?.country, countryOfCurrency(old?.currency), "AE"].find((c) => c && c in COUNTRIES);
    if (words[0] && words[0] !== code) stop(`"${words[0]}" is not a country Muse shops`, Object.keys(COUNTRIES).join(", "));
    if (old?.boxes?.length && old.date !== d) {
      const h = json("data/history.json", []).filter((x) => x.date !== old.date && daysBetween(x.date, d) <= 30);
      h.push({ date: old.date, story: old.film?.story, boxes: old.boxes.map((b) => ({ theme: b.theme, place: b.shot?.place, pieces: b.pieces.map(({ name, price, url }) => ({ name, price, url })) })) });
      write("data/history.json", `${JSON.stringify(h, null, 1)}\n`);
    }
    fs.rmSync(abs("images/today"), { recursive: true, force: true });
    const who = profile()?.who ?? old?.who ?? "man";
    saveEdition({ date: d, city: f?.context?.country === code ? f.context.city : "", currency: COUNTRIES[code].currency, who, film: null, boxes: [] });
    say(`Started ${d}: shops in ${COUNTRIES[code].name}, ${COUNTRIES[code].currency}, up to ${COUNTRIES[code].budget} a box.`);
    commands.status();
  },

  brief() {
    const e = need(), me = profile(), f = feedback(), L = library();
    const list = (a, none = "nothing said yet") => (a?.length ? a.join(", ") : none);
    const sizes = me?.sizes?.top ? `tops ${me.sizes.top}, waist ${me.sizes.waist}, shoes ${me.sizes.shoes}` : list(L.profile?.sizes?.map((s) => `${s.label} ${s.value}`));
    const recent = recentPieces(e.date), places = (json("data/history.json", []) ?? []).flatMap((h) => h.boxes.map((b) => b.place)).filter(Boolean).slice(-9);
    if (me?.said) say(`IN THEIR OWN WORDS  "${me.said.replace(/\n/g, " / ")}"`, "");
    say(`WHO      ${{ man: "a man", woman: "a woman", both: "men's and women's" }[e.who]}. ${sizes}`,
      `LIKES    ${list(me?.likes)}`, `NEVER    ${list(me?.dislikes)}`,
      `COLOURS  wear ${list(L.profile?.palette?.wear?.map((c) => c.name))}. Avoid ${list(L.profile?.palette?.avoid?.map((c) => c.name))}`,
      `OWNS     ${list(L.wardrobe?.map((w) => w.name))}`, `WANTS    ${list(L.gaps?.map((g) => g.name))}`,
      `PLACE    ${f?.context?.city || e.city || "unknown"}. Shops in ${COUNTRIES[countryOfCurrency(e.currency)].name}, ${e.currency}, up to ${budgetOf(e.currency)} a box`,
      `MOOD     ${f?.mood ? `${MOODS[f.mood].label}, last time` : "not said"}`,
      `SAID     ${f?.notes?.length ? f.notes.map((n) => `"${n.text}"`).join("  ") : "nothing"}${f?.notes?.length ? "\n         That is box 1: theme asked." : ""}`,
      `LEFT OUT ${list(f?.skipped, "nothing")}`, `BOUGHT   ${f?.muse?.status === "bought" ? list(f.order?.pieces?.map((p) => p.name)) : "nothing last time"}`,
      `RECENT   ${list(recent.map((p) => p.name), "no boxes in the last 7 days")}`,
      `SHOT AT  ${list(places, "nowhere yet")}. Go somewhere else today`, "", "THEMES, pick three:");
    const fit = (t) => (f?.mood && THEMES[t].moods.includes(f.mood) ? 0 : 1);
    for (const t of Object.keys(THEMES).sort((a, b) => fit(a) - fit(b))) say(`  ${t.padEnd(9)}${THEMES[t].title}. ${THEMES[t].hint}${fit(t) ? "" : "  <- fits the mood"}`);
    if (!me?.done || !f) say("", `This brief is thin: ${!me?.done ? "no onboarding" : "no feedback"} copied yet. ${HOW_FEEDBACK(e.date)}`);
    say("", "NEXT: node muse.mjs box 1");
  },

  async box() {
    const e = need(), n = Number(words[0]);
    if (![1, 2, 3].includes(n)) stop("which box?", "node muse.mjs box 1");
    if (!words[1]) {
      say(`Fill this, save it as .muse/box-${n}.json, then: node muse.mjs box ${n} .muse/box-${n}.json`, "",
        JSON.stringify({ theme: Object.keys(THEMES).join(" | "), name: "a few words", why: "One line, said to Sai.", reasons: [{ from: "price", text: "A real fact, under 60 characters" }, { from: "place", text: "price, place, mood, memory, weather or you" }],
          pieces: [{ brand: "Max Fashion", name: "Plain Crew Neck T-shirt Black", size: "M", price: 22, was: null, url: "https://the-product-page", img: "https://the-shop-photo or a file", look: "plain black short-sleeve crew-neck tee" }], shot: SHOT }, null, 2));
      return;
    }
    if (n > e.boxes.length + 1) stop(`box ${e.boxes.length + 1} is still empty`, `node muse.mjs box ${e.boxes.length + 1}`);
    let b; try { b = JSON.parse(fs.readFileSync(path.resolve(words[1]), "utf8")); } catch (x) { stop(`${words[1]}: ${x.message}`, "valid JSON, in the shape of: node muse.mjs box 1"); }
    const bad = boxProblems(b, { currency: e.currency, dislikes: profile()?.dislikes, recent: recentPieces(e.date) });
    if (e.boxes.some((x, i) => i !== n - 1 && x.theme === b.theme)) bad.push(["ERROR", `box theme ${b.theme} is taken`, "another theme"]);
    for (const k of ["place", "time", "action", "because", "colours"]) if (!b.shot?.[k]) bad.push(["ERROR", `shot has no ${k}`, `like: "${SHOT[k]}"`]);
    bad.forEach(([l, w, x]) => say(`${l}: ${w}`, `  FIX: ${x}`));
    if (bad.some(([l]) => l === "ERROR")) process.exit(1);
    for (const [j, p] of b.pieces.entries()) p.img = await picture(p.img, `images/today/piece-${n}-${j + 1}.webp`);
    e.boxes[n - 1] = { theme: b.theme, name: b.name, why: b.why, reasons: b.reasons, ...(b.moods?.length ? { moods: b.moods } : {}), photos: [], pieces: b.pieces.map(({ brand, name, size, price, was = null, url, img, look, why }) => ({ brand, name, size, price, was, url, img, look, ...(why ? { why } : {}) })), shot: b.shot };
    saveEdition(e);
    say(`Box ${n} is packed: ${THEMES[b.theme].title}, ${e.currency} ${total(b)}.`);
    commands.status();
  },

  prompt() {
    const e = need(), film = words[0] === "film", n = Number(words[1] || (film ? 1 : 0)), b = boxAt(e, n);
    const past = json("data/history.json", []).at(-1)?.story;
    let story = film ? storyFor(e.date, flag("story")) : null;
    if (story && !flag("story") && story.id === past) story = STORIES[(STORIES.indexOf(story) + 1) % STORIES.length];
    const p = film ? filmPrompt(b, story) : photoPrompt(b), file = film ? "images/today/film.mp4" : `images/today/box-${n}.webp`;
    write(logPath(e.date), intoLog(has(logPath(e.date)) ? read(logPath(e.date)) : "", e.date, file, p));
    say(`MODEL  ${p.model}: ${p.settings}`, "REFS   attach in this order:", ...p.refs.map((r, i) => `  ${i + 1}. ${r}`), "", p.text, "",
      `Send the text exactly. Look at the result at full size (skills/render-prompts/SKILL.md, "Reject it if").`, film ? `THEN: node muse.mjs film <file> --story ${story.id}` : `THEN: node muse.mjs photo ${n} <file>`);
  },

  photo() {
    const e = need(), n = Number(words[0]), b = boxAt(e, n), src = words[1];
    if (!src || !fs.existsSync(path.resolve(src))) stop("which file?", `node muse.mjs photo ${n} <file>`);
    const add = args.includes("--add") && b.photos.length, out = `images/today/box-${n}${add ? `-${b.photos.length + 1}` : ""}.webp`;
    encode(["-i", path.resolve(src), "-vf", "scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920", "-quality", "82"], out);
    b.photos = add ? [...b.photos, out] : [out];
    saveEdition(e); say(`Photo ${n} is in.`); commands.status();
  },

  film() {
    const e = need(), src = words[0] && path.resolve(words[0]);
    if (!src || !fs.existsSync(src)) stop("which file?", "node muse.mjs film <file>");
    const v = probe(src); if (v && !v.audio) stop("this film has no music", "render it again with sound on");
    encode(["-i", src, "-c:v", "libx264", "-preset", "slow", "-crf", "25", "-pix_fmt", "yuv420p", "-movflags", "+faststart", "-af", "loudnorm=I=-16:TP=-1.5:LRA=11", "-ar", "44100", "-c:a", "aac", "-b:a", "128k"], "images/today/film.mp4");
    encode(["-ss", flag("poster") || "4", "-i", src, "-frames:v", "1", "-quality", "82"], "images/today/film.webp");
    const story = storyFor(e.date, flag("story"));
    e.film = { src: "images/today/film.mp4", poster: "images/today/film.webp", song: story.music.split(",")[0], story: story.id };
    saveEdition(e); say("The film is in."); commands.status();
  },

  check() { process.exit(report(check())); },

  order() {
    const f = feedback(), o = f?.order;
    if (!o) return say("No order. Nothing to buy.");
    const [status, ...note] = words;
    if (status) {
      if (!["checking", "bought", "stopped"].includes(status)) stop(`"${status}"`, 'checking, bought "Arrives Thursday" or stopped "The jeans are AED 69 now"');
      if (o.status !== "sent") stop(`this order is ${o.status}`, "do nothing");
      if (status === "bought" && !note.length) stop("no note", 'say when it arrives: bought "Arrives Thursday"');
      f.muse = { status, note: note.join(" ") }; f.updatedAt = Date.now(); write(FEEDBACK, JSON.stringify(f, null, 2));
      return say(SAVE(f.edition, FEEDBACK));
    }
    if (o.status !== "sent") return say(`This order is ${o.status}. Do nothing.`);
    say(`ORDER  yes at ${o.approvedAt}, deliver to Sai's saved address${o.city ? ` in ${o.city}` : ""}`, ...o.pieces.map((p) => `  [ ] ${p.brand} ${p.name}, ${p.size}, ${o.currency} ${p.price}\n      ${p.url}`), `  Total ${o.currency} ${o.total}`, "",
      "Exactly these, this size, this price or less. Anything else: stop.", 'node muse.mjs order checking | bought "Arrives Thursday" | stopped "The jeans are AED 69 now, was 59."');
  },

  ship() {
    const e = need(), out = check();
    if (report(out)) process.exit(1);
    const plan = [["add", "data", "images", "prompts", "SKILL.md"], ["commit", "-m", `Edition ${e.date}`], ["pull", "--rebase", "origin", "main"], ["push", "origin", "HEAD:main"]];
    if (args.includes("--dry")) return say(...plan.map((p) => `git ${p.join(" ")}`));
    for (const p of plan) {
      try { run("git", p); } catch (x) {
        const m = `${x.stdout ?? ""}${x.stderr ?? ""}`;
        if (p[0] === "commit" && /nothing (added )?to commit/.test(m)) continue;
        stop(`git ${p[0]}: ${m.trim().split("\n").at(-1)}`, p[0] === "pull" ? "keep main's version of everything outside data, images and prompts. Never force" : "read the message, fix it, run ship again. Never force");
      }
    }
    say("Shipped to GitHub. Now in the space: node scripts/sync-from-github.mjs --pull, rebuild, open it on a phone, send Sai the link.");
  },

  help() { say(fs.readFileSync(abs("MUSE.md"), "utf8").match(/## The commands[\s\S]*?(?=\n## )/)?.[0] ?? "see MUSE.md"); },
};

function HOW_FEEDBACK(date) {
  return `In the space, save three getFeedback payloads: { date: "2000-01-01" } as ${PROFILE}, { date: "2000-01-02" } as ${VOICE}, and { date: "${date}" } as ${FEEDBACK}. No payload: write {} instead.`;
}
function SAVE(date, file) { return `SAVE IT BACK, whole: saveFeedback({ date: "${date}", payload: <${file} as one string> })`; }
function aboutSai(me) {
  const l = (a) => (a?.length ? a.join(", ") : "not said"), s = me?.sizes ?? {};
  return [`WEARS  ${me?.who ? WHO[me.who] : "not said"}`, `LIKES  ${l(me?.likes)}`, `NEVER  ${l(me?.dislikes)}`, `SIZES  tops ${s.top || "?"}, waist ${s.waist || "?"}, shoes ${s.shoes || "?"}`];
}
/* a voice note from the store is used once, then its sound is thrown away */
function heard() {
  if (!json(VOICE)?.audio) return;
  write(VOICE, JSON.stringify({ audio: "", type: "", heard: true, updatedAt: Date.now() })); fs.rmSync(abs(".muse/voice.webm"), { force: true }); fs.rmSync(abs(".muse/voice.m4a"), { force: true });
  say(SAVE("2000-01-02", VOICE), "");
}
function encode(a, out) {
  if (!hasBin("ffmpeg")) stop("ffmpeg is not installed", "install it: every picture and film goes through it");
  fs.mkdirSync(path.dirname(abs(out)), { recursive: true });
  try { run("ffmpeg", ["-v", "error", "-y", ...a, abs(out)]); } catch (x) { stop(`ffmpeg could not make ${out}: ${String(x.stderr).trim().split("\n").at(-1)}`, "check the file opens, then try again"); }
}
async function picture(src, out) {
  if (src === out && has(out)) return out;
  let file = path.resolve(src);
  if (/^https:/.test(src)) {
    const r = await fetch(src, { signal: AbortSignal.timeout(20_000) }).catch((x) => ({ ok: false, status: x.message }));
    if (!r.ok) stop(`the shop's photo did not download (${r.status})`, "save it from your browser and put the file's path in img");
    file = abs(`.muse/${path.basename(out)}.src`); fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, Buffer.from(await r.arrayBuffer()));
  } else if (!fs.existsSync(file)) stop(`${src} is not there`, "the path of the shop's photo, or its https link");
  encode(["-i", file, "-frames:v", "1", "-vf", "scale='min(900,iw)':-2", "-quality", "82"], out);
  return out;
}

if (!(cmd in commands)) stop(`"${cmd}" is not a command`, Object.keys(commands).join(", "));
await commands[cmd]();
