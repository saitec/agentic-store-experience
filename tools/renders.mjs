#!/usr/bin/env node
/* Render prompts: the one source of the templates, the day's log and its check.
 * new-day.mjs writes prompts/log/<date>.md from these templates; check.mjs
 * audits it and prints FILL / RENDER / done per file. Not run on its own.
 *
 * The method is gokayfem's "Meta Muse Video 2 Prompt Guide for Realism"
 * (x.com/gokayfem, 17 Dec 2026), adapted to Saitec. skills/render-prompts/SKILL.md
 * explains it. The film also follows @billelxyz's "AI Realism using Muse 2"
 * (X, 19 Dec 2026). tools/check.mjs fails the edition while any prompt breaks it.
 */
import fs from "node:fs";
import path from "node:path";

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
    video: "Ten unplanned seconds of a real day, already under way as the clip starts. A vertical phone clip a friend took for his own camera roll, with the close, exact feel of a good observational documentary.",
  },
  face: "His face, skin tone, light stubble and round black glasses with clear lenses are exactly image 1.",
  body: "Do not enlarge the head. Do not lengthen the neck.",
  build: "He is a medium-sized man, 172 cm tall and 60 kg: soft and ordinary, a little fuller than slim, with a slightly rounded stomach and a thick waist. Not thin, not muscular. Chest, arms and thighs fill his clothes.",
  mouth: "His mouth is closed and his lips are together. No smile, no teeth.",
  skin: "No orange, yellow or red cast on the skin.",
  texture: "Honest unretouched face, flyaway curls, fabric with wear and real creases. No pose, no model stance, no theatrical expression.",
  close: "Ordinary exposure, daylight white balance, white things read as white. No text, captions, logos or watermark that are not on the product. No beauty filter, no skin smoothing, no rim glow.",
  vStart: "The clip opens exactly on the start image: same man, same clothes, same place, same light.",
  vFace: "His face stays the face in the start image the whole time, turned no more than 45 degrees from the camera.",
  vMouth: "His mouth stays closed the whole time, lips together. He never smiles, laughs or shows teeth.",
  vTexture: "Bare, unretouched skin, loose curls, clothes that have been worn. Ordinary available light. He keeps doing his task the whole time and does not speak. Capture involuntary micro expressions and tiny shifts of attention. Nobody poses, models or acts for the camera. One unbroken real-time shot at normal speed.",
  vCamera: "One zoom goes in a little too far and comes back. The framing catches up with him a moment late.",
  vAlive: "Leave the background alive.",
  vSound: "No voiceover, no music.",
  vClose: "He is still in the middle of it when the recording stops. Natural motion, ordinary exposure, no slow motion, titles, subtitles, logos or camera interface.",
};

/* Words that pull every model toward the AI look. Whole words only:
   "beautifully" and "Hyperreal" in the fixed lines are fine. */
export const BANNED = ["stunning", "beautiful", "perfect", "flawless", "hyperrealistic", "ultra-realistic", "photorealistic", "8k", "masterpiece", "cinematic", "epic", "dramatic", "vibrant", "stylish", "refined", "luxurious", "award-winning", "glowing"];

const WHO = `The man in image 1, full body. ${LINES.face} His hair is the dark curls of image 1, kept close to the head: no more than 4 cm of height on top and no wider than his ears.

His body is exactly image 2: same height, build, shoulder width and neck. ${LINES.build} The head is the same size relative to the shoulders as in image 2, about one seventh of his total height. The neck is short and as thick as in image 2. Shoulders are clearly wider than the head. ${LINES.body} ${LINES.mouth}

Skin colour is one even medium-brown tone, taken from the shaded areas of image 1. Face, neck, arms and hands are the same colour. ${LINES.skin}`;

const WEARING = `He wears [each garment in order, one sentence each, no quote marks, e.g. the black crew-neck tee from image 3: take only the tee, ignore the model and everything else in that photo. A piece he already owns has no photo: describe it in words]. Each matches its photo exactly: colour, neckline, print, stitching, sole. [Fit in his size, e.g. Medium tee on a medium build, shoulder seam on the shoulder, hem at the hip.] No logo that is not in the product photos.`;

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

He stands still a step in front of the wall, weight on one leg, [what his hands are doing, e.g. left hand in his pocket, a folded grey knit over his right forearm], because [a reason, e.g. the tailor just asked him to stand as he normally would]. He looks at the camera with a neutral face, or just past it.

A warm off-white plaster wall, a pale grey concrete floor. One large soft light from camera left, a little high, so his shadow falls soft-edged on the wall beside him. Nothing else in the room. No coloured light, no warm glow.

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

  video: `${LINES.opener.video} A friend is filming the man in the start image on a phone, vertical, at chest height, [2 to 3] metres away, in [the place, city, day of the week, clock time and month of the start image]. The friend stays out of frame. Handheld. ${LINES.vCamera} Focus hunts once, after the first three seconds, when [something comes between them or close to the lens, e.g. a passer-by crosses].

${LINES.vStart} ${LINES.vFace} ${LINES.build} ${LINES.vMouth}

[Three concrete colours or materials in the scene, e.g. Pale plaster, a black cotton tee and a faded teal shutter]. [Two worn details the start image already shows, e.g. a curl fallen over his glasses, one sleeve pushed up]. ${LINES.vTexture}

Around him: [three ordinary, untidy things the start image already shows, e.g. a stacked crate, a hose on the ground, a taped-up sign]. [One thing there that moves by itself, e.g. a shop curtain lifting in the wind]. ${LINES.vAlive}

Live synchronous location sound: [three sounds of that place, e.g. a shutter rolling up, sandals on stone, a distant scooter]. ${LINES.vSound}

0-3s: [He is already doing one task, e.g. He is counting change at the counter window, half turned to the friend].
3-7s: [The place does something and he reacts in a small way, e.g. a scooter passes close, he steps aside and glances after it]. The camera follows a fraction late.
7-10s: [An involuntary reaction and an unfinished gesture that reaches the friend filming, so the phone shakes, e.g. he raises his eyebrows, shakes his head and reaches to push the phone down]. No words. It stops there, before he settles.

${LINES.vClose}`,
};

/* Which lines a prompt must carry, by kind. */
const REQUIRED = {
  photo: ["face", "build", "body", "mouth", "skin", "texture", "close"],
  video: ["vCamera", "vStart", "vFace", "build", "vMouth", "vTexture", "vAlive", "vSound", "vClose"],
};
const MIN_WORDS = { photo: 200, video: 110 };

export const kindOf = (file) =>
  /\.(mp4|webm)$/i.test(file) ? "video" : /-editorial\./i.test(file) ? "editorial" : /-studio\./i.test(file) ? "studio" : /-real-?life\./i.test(file) ? "reallife" : "photo";

const SETTINGS = {
  photo: "- Model: muse-image-2, 9:16, 2K, enhancePrompt false, 2 takes",
  video: "- Model: muse-video-2, 9:16, 720p, 10 s, enhancePrompt false, start image: [the real-life photo of the strongest look, e.g. images/look-1-reallife.webp]",
};
const REFS = "- References, in order: sai-real-face-crop, sai-ref-13-fullbody-fuller, [one product photo per garment, top to bottom, e.g. images/products/discounts-0.webp]";

/* The files of the day that need a logged prompt: each look's own photos and the video. */
export function mediaOf(E) {
  const out = [];
  const add = (p) => typeof p === "string" && /^images\//.test(p) && !out.includes(p) && out.push(p);
  (Array.isArray(E?.looks) ? E.looks : []).forEach((o) => { if (o && Array.isArray(o.photos)) o.photos.forEach(add); });
  add(E?.video);
  return out;
}

const section = (f) => {
    const k = kindOf(f), t = TEMPLATES[k] ?? TEMPLATES.editorial, v = k === "video";
    return `## ${f}

${v ? SETTINGS.video : SETTINGS.photo}
${v ? "" : `${REFS}\n`}- Took: [which take you shipped, and one line on why: what really happened, never a made-up note]

\`\`\`text
${t}
\`\`\``;
};

export function scaffold(date, files) {
  return `# ${date} · render prompts

Method: \`${SKILL}\`. Fill every slot in square brackets below, then render from exactly the text in each block. Fill "Took" after you pick the take. Skipped a photo? Take it out of that look's \`photos\` in \`data/edition.js\`; its section here can stay.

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
  if (text == null) return add("has no section in the prompt log", `run node tools/new-day.mjs --log: it adds the template for ${file} to the log. Then fill it`), bad;
  if (/TODO/.test(text)) add("still says TODO", "replace it with the real value");
  const slot = text.replace(/^- Took:.*$/m, "").match(/\[[^\]\n]{3,}\]/);
  if (slot) add(`has an unfilled slot ${slot[0].slice(0, 60)}${slot[0].length > 60 ? "…]" : ""}`, "replace the whole [slot], brackets included, with the real detail");
  if (!/^- Model:\s*\S/m.test(text)) add('no "- Model:" line', `add: ${SETTINGS[group].replace(/\[.*\]/, "images/look-N-reallife.webp")}`);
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
  const mouth = norm(p).replace(norm(LINES.mouth), "").replace(norm(LINES.vMouth), "").match(/\b(smil|smirk|grin|laugh|teeth)\w*/);
  if (mouth) add(`asks for a smile or teeth ("${mouth[0]}")`, "take it out: his mouth stays closed. Show the reaction with his eyebrows, head or hands");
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
