#!/usr/bin/env node
/* Render prompts for the day: one source for the skill, the log and the check.
 *
 *   node tools/renders.mjs          writes prompts/log/<edition date>.md if it is
 *                                   missing (one filled-in template per file the
 *                                   edition uses), then says what is left to fill
 *   node tools/renders.mjs --skill  (Sai only) rewrites the templates block in
 *                                   skills/render-prompts/SKILL.md from this file
 *
 * The method is gokayfem's "Meta Muse Video 2 Prompt Guide for Realism"
 * (x.com/gokayfem, 17 Dec 2026), adapted to Saitec. skills/render-prompts/SKILL.md
 * explains it. tools/check.mjs fails the edition while any prompt breaks it.
 */
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

/* Editions from this date on need a prompt log that follows the method. */
export const RULE_FROM = "2026-12-20";
export const SKILL = "skills/render-prompts/SKILL.md";
export const logPath = (date) => `prompts/log/${date}.md`;

/* Lines copied word for word into every prompt of that kind. check.mjs looks for each. */
export const LINES = {
  opener: {
    editorial: "A frame from a beautifully photographed live-action feature film, caught between two actions. Hyperreal, tactile production design, natural skin and expressive eyes.",
    studio: "A plain fit photograph taken in a small daylight studio, the kind a tailor takes to check how a garment sits.",
    reallife: "An unguarded moment of real life, photographed on a phone by a friend who was there. Candid observational photo with the specificity and immediacy of a superb fly-on-the-wall documentary.",
    video: "Found footage of a wonderfully specific, unscripted moment, already unfolding as the clip starts.",
  },
  face: "His face, skin tone, light stubble and round black glasses with clear lenses are exactly image 1.",
  body: "Do not enlarge the head. Do not lengthen the neck.",
  skin: "No orange, yellow or red cast on the skin.",
  texture: "Honest unretouched face, flyaway curls, fabric with wear and real creases. No pose, no model stance, no theatrical expression.",
  close: "Ordinary exposure, daylight white balance, white things read as white. No text, captions, logos or watermark that are not on the product. No beauty filter, no skin smoothing, no rim glow.",
  vStart: "The clip opens exactly on the start image: same man, same clothes, same place, same light.",
  vFace: "His face stays the face in the start image the whole time, turned no more than 45 degrees from the camera.",
  vTexture: "Real skin, clothing lived in. Ordinary available light. He keeps doing his task the whole time and does not speak. Capture involuntary micro expressions and tiny shifts of attention, without a staged reaction or any posing. One unbroken real-time shot at normal speed. Camera lags a little behind the action.",
  vSound: "No voiceover, no music.",
  vClose: "He carries on with what he is doing as recording stops. Natural motion, ordinary exposure, no slow motion, titles, subtitles, logos or camera interface.",
};

/* Words that pull every model toward the AI look. Whole words only:
   "beautifully" and "Hyperreal" in the fixed lines are fine. */
export const BANNED = ["stunning", "beautiful", "perfect", "flawless", "hyperrealistic", "ultra-realistic", "photorealistic", "8k", "masterpiece", "cinematic", "epic", "dramatic", "vibrant", "stylish", "refined", "luxurious", "award-winning", "glowing"];

const WHO = `The man in image 1, full body. ${LINES.face} His hair is the dark curls of image 1, kept close to the head: no more than 4 cm of height on top and no wider than his ears.

His body is exactly image 2: same height, slim build, shoulder width and neck. The head is the same size relative to the shoulders as in image 2, about one seventh of his total height. The neck is short and as thick as in image 2. Shoulders are clearly wider than the head. ${LINES.body}

Skin colour is one even medium-brown tone, taken from the shaded areas of image 1. Face, neck, arms and hands are the same colour. ${LINES.skin}`;

const WEARING = `He wears [each garment in order, one sentence each: "the black crew-neck tee from image 3: take only the tee, ignore the model and everything else in that photo"]. Each matches its photo exactly: colour, neckline, print, stitching, sole. [Fit in his size, e.g. Medium tee on a slim build, shoulder seam on the shoulder, hem at the hip.] No logo that is not in the product photos.`;

const FRAME = "Full body, head and both feet inside the frame with headroom, he fills about 70% of the frame height, his face in the top third.";

/* One template per kind of file. [square brackets] are slots: check.mjs fails while one is left. */
export const TEMPLATES = {
  editorial: `${LINES.opener.editorial} Colour palette: [three colours from the place and the clothes, e.g. sand plaster, black cotton, faded teal].

${WHO}

${WEARING}

[One action with weight, already under way, e.g. He is mid-stride down the lane, left hand in his pocket], because [a cause in the scene, e.g. a scooter has just passed and he glances after it]. He looks off camera.

[A specific place, city, clock time and month, e.g. A narrow lane in Al Fahidi, Dubai, 11 am in December], in open shade. [Two true details of that place that are alive, e.g. a shopkeeper rolling up a shutter, a cat asleep on a step]. People far behind him, out of focus, never looking at the camera.

Soft, even daylight from the open sky. No direct sun on him, no golden light, no warm glow. Soft contact shadow under both shoes.

Photographed from 5 metres at chest height with a 50 mm lens, camera level, no wide-angle distortion. ${FRAME} Framing a fraction late, as if the shutter came just after he moved.

${LINES.texture}

${LINES.close}`,

  studio: `${LINES.opener.studio}

${WHO}

${WEARING}

He stands relaxed, weight on one leg, arms loose, [one small real action, e.g. checking the cuff of his left sleeve], because [a reason, e.g. the tailor just asked how the sleeve sits].

Light grey seamless paper. One large soft window light from camera left, a soft shadow on the floor beside him. No coloured light, no warm glow.

Photographed from 4 metres, straight on, at chest height with a 50 mm lens, camera level, no wide-angle distortion. ${FRAME}

${LINES.texture}

${LINES.close}`,

  reallife: `${LINES.opener.reallife}

${WHO}

${WEARING}

[He is in the middle of an ordinary task, e.g. paying for a karak tea at a counter window], because [the reason he is there, e.g. it is the only place open on his walk home]. He has not noticed the camera yet.

[A specific place, city, clock time and month, e.g. A cafeteria on 2nd of December Street, Dubai, 4 pm in December]. [Three concrete colours or materials there, e.g. steel counter, red plastic stool, sun-faded menu board]. [One thing the place is doing, e.g. a waiter carrying a tray past behind him].

Whatever light the place has, [e.g. open shade from the street and the counter's tube light], with no warm cast on his skin.

Photographed on a phone by a friend [2 to 3] metres away at chest height, slightly off level, [a little foreground, e.g. the edge of a café table] in the frame. ${FRAME} Framing a fraction late, as if the shutter came just after he moved.

${LINES.texture}

${LINES.close}`,

  video: `${LINES.opener.video} A friend is filming the man in the start image on a phone, vertical, at chest height, [2 to 3] metres away, in [the place, city, clock time and month of the start image]. Handheld phone video, one lazy sideways reframe.

${LINES.vStart} ${LINES.vFace}

[Three concrete colours or materials in the scene, e.g. Pale plaster, a black cotton tee and a faded teal shutter]. ${LINES.vTexture}

Live synchronous location sound: [three sounds of that place, e.g. a shutter rolling up, sandals on stone, a distant scooter]. ${LINES.vSound}

0-3s: [He is already doing one task, e.g. walking toward the camera, reading something on his phone].
3-7s: [The place does something and he reacts in a small way, e.g. a scooter passes close, he steps aside and glances after it]. The camera follows a fraction late.
7-10s: [A small private reaction, then he settles close to how he stood at the start, e.g. he half smiles, pockets the phone and looks down the lane]. No words.

${LINES.vClose}`,
};

/* Which lines a prompt must carry, by kind. */
const REQUIRED = {
  photo: ["face", "body", "skin", "texture", "close"],
  video: ["vStart", "vFace", "vTexture", "vSound", "vClose"],
};
const MIN_WORDS = { photo: 200, video: 110 };

export const kindOf = (file) =>
  /\.(mp4|webm)$/i.test(file) ? "video" : /-editorial\./i.test(file) ? "editorial" : /-studio\./i.test(file) ? "studio" : /-real-?life\./i.test(file) ? "reallife" : "photo";

const SETTINGS = {
  photo: "- Model: muse-image-2, 9:16, 2K, enhancePrompt false, 2 takes",
  video: "- Model: muse-video-2, 9:16, 720p, 10 s, start image: [the editorial photo of the look that has the video, e.g. images/look-1-editorial.webp]",
};
const REFS = "- References, in order: sai-real-face-crop, sai-ref-11-fullbody, [one product photo per garment, top to bottom, e.g. images/products/discounts-0.webp]";

/* The files of the day that need a logged prompt: each look's own photos and the video. */
export function mediaOf(E) {
  const out = [];
  (Array.isArray(E?.outfits) ? E.outfits : []).forEach((o) => {
    if (!o || typeof o !== "object") return;
    [o.editorial, o.studio, o.realLife, ...(Array.isArray(o.shots) ? o.shots.map((s) => s?.src) : []), o.video]
      .filter((p) => typeof p === "string" && /^images\//.test(p))
      .forEach((p) => out.includes(p) || out.push(p));
  });
  return out;
}

const section = (f) => {
    const k = kindOf(f), t = TEMPLATES[k] ?? TEMPLATES.editorial, v = k === "video";
    return `## ${f}

${v ? SETTINGS.video : SETTINGS.photo}
${v ? "" : `${REFS}\n`}- Took: [which take you shipped, and one line on why]

\`\`\`text
${t}
\`\`\``;
};

export function scaffold(date, files) {
  return `# ${date} · render prompts

Method: \`${SKILL}\`. Fill every [slot] below, then render from exactly the text in each block. Fill "Took" after you pick the take. Skipped a photo? Delete its line in \`data/edition.js\`; its section here can stay.

${files.map(section).join("\n\n")}
`;
}

/* Split a log into { file: sectionText }. */
export function sections(md) {
  const out = {};
  const parts = md.split(/^## +/m).slice(1);
  for (const p of parts) { const head = p.split("\n")[0].trim(); out[head] = p.slice(head.length); }
  return out;
}

const norm = (s) => s.replace(/[“”]/g, '"').replace(/[‘’]/g, "'").replace(/\s+/g, " ").trim().toLowerCase();

/* Problems with one file's section. Each is { what, fix }. */
export function judge(file, text) {
  const k = kindOf(file), group = k === "video" ? "video" : "photo", bad = [];
  const add = (what, fix, after = false) => bad.push({ what, fix, after });
  if (text == null) return add("has no section in the prompt log", `run node tools/renders.mjs: it adds the template for ${file} to the log. Then fill it`), bad;
  if (/TODO/.test(text)) add("still says TODO", "replace it with the real value");
  const slot = text.replace(/^- Took:.*$/m, "").match(/\[[^\]\n]{3,}\]/);
  if (slot) add(`has an unfilled slot ${slot[0].slice(0, 60)}${slot[0].length > 60 ? "…]" : ""}`, "replace the whole [slot], brackets included, with the real detail");
  if (!/^- Model:\s*\S/m.test(text)) add('no "- Model:" line', `add: ${SETTINGS[group].replace(/\[.*\]/, "images/look-N-editorial.webp")}`);
  if (group === "photo" && !/^- References[^:]*:\s*\S/m.test(text)) add('no "- References:" line', "list the reference images in the order you sent them");
  if (!/^- Took:\s*\S/m.test(text) || /^- Took:.*\[/m.test(text)) add('"- Took:" is not filled in', "after rendering, say which take shipped and why", true);
  const m = text.match(/```text\n([\s\S]*?)```/);
  if (!m) return add("has no ```text block with the prompt", `paste the prompt you rendered from inside a \`\`\`text block (template in ${SKILL})`), bad;
  const p = m[1], n = norm(p);
  const words = p.split(/\s+/).filter(Boolean).length;
  if (words < MIN_WORDS[group]) add(`prompt is only ${words} words`, `start from the ${k === "photo" ? "editorial" : k} template in ${SKILL}; it is about ${group === "video" ? 230 : 380} words`);
  const opener = k === "photo" ? null : LINES.opener[k];
  const openers = Object.entries(LINES.opener).filter(([key]) => key !== "video");
  if (opener && !n.startsWith(norm(opener))) add(`does not open with the ${k} line`, `make the first sentence exactly: ${opener}`);
  if (!opener && !openers.some(([, l]) => n.startsWith(norm(l)))) add("does not open with one of the photo lines", `start with the editorial, studio or real-life line in ${SKILL}`);
  for (const key of REQUIRED[group]) if (!n.includes(norm(LINES[key]))) add(`is missing a fixed line`, `add, word for word: ${LINES[key]}`);
  if (group === "video") {
    const beats = p.match(/^\s*\d+\s*-\s*\d+\s*s:/gm) ?? [];
    if (beats.length < 3) add(`has ${beats.length} timed beats`, 'write three beats on their own lines: "0-3s: …", "3-7s: …", "7-10s: …"');
    if (/"[^"\n]{4,}"/.test(p.replace(/[“”]/g, '"'))) add("has a quoted line of dialogue", "remove it: he does not speak, the store plays the video muted");
  }
  const hit = BANNED.filter((w) => new RegExp(`(^|[^a-z-])${w}([^a-z-]|$)`, "i").test(p));
  if (hit.length) add(`uses banned word${hit.length > 1 ? "s" : ""}: ${hit.join(", ")}`, "delete them; describe the place, light and camera instead");
  return bad;
}

/* The whole log for an edition. Returns { path, exists, problems: [{ file, what, fix }] } or null when the rule does not apply yet. */
export function audit(rootDir, E) {
  if (!E || !/^\d{4}-\d{2}-\d{2}$/.test(E.date || "") || E.date < RULE_FROM) return null;
  const p = logPath(E.date), full = path.join(rootDir, p), files = mediaOf(E);
  if (!fs.existsSync(full)) return { path: p, exists: false, files, problems: [] };
  const secs = sections(fs.readFileSync(full, "utf8"));
  const problems = files.flatMap((f) => judge(f, secs[f]).map((b) => ({ file: f, ...b })));
  return { path: p, exists: true, files, problems };
}

/* Every fixed line must appear in the skill, so what Muse reads and what the check wants agree. */
export function skillDrift(rootDir) {
  const s = path.join(rootDir, SKILL);
  if (!fs.existsSync(s)) return ["skill file missing"];
  const n = norm(fs.readFileSync(s, "utf8"));
  const all = [...Object.values(LINES.opener), ...Object.entries(LINES).filter(([k]) => k !== "opener").map(([, v]) => v)];
  return all.filter((l) => !n.includes(norm(l)));
}

/* ── CLI ── */
const loadEdition = () => { const w = {}; vm.runInNewContext(fs.readFileSync(path.join(root, "data/edition.js"), "utf8"), { window: w }); return w.EDITION; };

/* Writes the log if it is missing; adds a template for any file the log has no section for. Returns what it did. */
export function ensureLog(rootDir, E) {
  const p = logPath(E.date), full = path.join(rootDir, p), files = mediaOf(E);
  if (!fs.existsSync(full)) {
    fs.mkdirSync(path.dirname(full), { recursive: true });
    fs.writeFileSync(full, scaffold(E.date, files));
    return { wrote: true, added: [] };
  }
  const md = fs.readFileSync(full, "utf8"), have = sections(md);
  const added = files.filter((f) => !(f in have));
  if (added.length) fs.writeFileSync(full, `${md.replace(/\s*$/, "")}\n\n${added.map(section).join("\n\n")}\n`);
  return { wrote: false, added };
}

function writeSkillBlock() {
  const s = path.join(root, SKILL), md = fs.readFileSync(s, "utf8");
  const a = "<!-- templates:start (generated by node tools/renders.mjs --skill; edit tools/renders.mjs, not this block) -->", b = "<!-- templates:end -->";
  const i = md.indexOf(a), j = md.indexOf(b);
  if (i < 0 || j < 0) { console.log(`no templates block in ${SKILL}`); process.exit(1); }
  const names = { editorial: "Editorial (`look-N-editorial.webp`)", studio: "Studio (`look-N-studio.webp`)", reallife: "Real life (`look-N-reallife.webp`)", video: "The video (`today.mp4`)" };
  const body = Object.entries(TEMPLATES).map(([k, t]) => `### ${names[k]}\n\n\`\`\`text\n${t}\n\`\`\``).join("\n\n");
  fs.writeFileSync(s, `${md.slice(0, i + a.length)}\n\n${body}\n\n${md.slice(j)}`);
  console.log(`rewrote the templates in ${SKILL}`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (process.argv.includes("--skill")) { writeSkillBlock(); process.exit(0); }
  let E;
  try { E = loadEdition(); } catch (e) { console.log(`data/edition.js does not run (${e.message.split("\n")[0]}). Fix it first.`); process.exit(1); }
  if (!E?.date) { console.log("data/edition.js has no date. Run node tools/new-day.mjs first."); process.exit(1); }
  if (E.date < RULE_FROM) { console.log(`The edition is dated ${E.date}, before the method started (${RULE_FROM}). Run node tools/new-day.mjs for today first.`); process.exit(0); }
  const did = ensureLog(root, E);
  if (did.wrote) console.log(`Wrote ${logPath(E.date)}: one template per file. Fill every [slot], then render from exactly that text.\n`);
  if (did.added.length) console.log(`Added a template to ${logPath(E.date)} for: ${did.added.join(", ")}\n`);
  const r = audit(root, E) ?? { path: logPath(E.date), files: mediaOf(E), problems: [] };
  for (const f of r.files) {
    const mine = r.problems.filter((p) => p.file === f), before = mine.filter((p) => !p.after);
    console.log(`${before.length ? "FILL  " : mine.length ? "RENDER" : "done  "} ${f}`);
    mine.forEach((p) => console.log(`       - ${p.what}\n         FIX: ${p.fix}`));
  }
  console.log(`\nFILL: fix the prompt in ${r.path} first. RENDER: the prompt is ready, render from exactly that text, then fill Took. done: nothing left.`);
  process.exit(r.problems.length ? 1 : 0);
}
