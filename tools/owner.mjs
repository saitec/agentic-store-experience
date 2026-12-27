/* Whose store this copy is. Kept in .muse/owner.json, never in git. Written once by
   `node muse.mjs new <file>`. Nothing is packed, filmed or bought before it exists, so a
   fresh copy can never shop for the person who made the original. */
import fs from "node:fs";
import path from "node:path";

export const OWNER = ".muse/owner.json", OWNER_KEY = "2000-01-03", HOME = "saitec/agentic-store-experience";
export const isHome = (url) => new RegExp(`[:/]${HOME}(\\.git)?/?$`, "i").test(String(url).trim());

/* the store this repository runs every morning */
export const SAI = {
  name: "Sai", store: "Saitec", pronoun: "he", adult: true, country: "AE", city: "Dubai", tz: "Asia/Dubai", home: true,
  look: {
    person: "a man in his twenties", build: "medium build, a little fuller than slim",
    face: "jaw, nose, brows, loose messy black waves, light patchy stubble and round black glasses with white temples and clear lenses",
    short: "loose messy black waves, light patchy stubble, round black glasses with white temples and clear lenses",
  },
  refs: { face: "sai-real-iphone", body: "sai-iphone-body-front" },
};

/* the form: node muse.mjs new */
export const FORM = {
  name: "Maya", store: "Maya's store", pronoun: "he | she | they", adult: true,
  country: "US", city: "Austin", tz: "America/Chicago", currency: "USD", budget: 120,
  photos: { face: "path to a sharp phone photo of their face", body: "path to a full-length phone photo" },
  look: { person: "a woman in her thirties", build: "medium build", face: "shoulder-length dark curls, thin gold glasses" },
};

/* [what, fix] for every line of the form that cannot be used */
export function ownerProblems(o, countries, exists = (f) => fs.existsSync(path.resolve(f))) {
  const out = [], bad = (w, f) => out.push([w, f]), text = (v) => typeof v === "string" && v.trim() && !v.includes(" | ");
  if (!o || typeof o !== "object") return [["the file is not a form", "start from: node muse.mjs new"]];
  for (const k of ["name", "store", "city"]) if (!text(o[k])) bad(`no ${k}`, `ask them${k === "store" ? ', or use "<name>\'s store"' : ""}`);
  if (!["he", "she", "they"].includes(o.pronoun)) bad(`pronoun ${JSON.stringify(o.pronoun)}`, "he, she or they. Not said: they");
  if (!/^[A-Z]{2}$/.test(o.country ?? "")) bad(`country ${JSON.stringify(o.country)}`, "two capital letters: US, IN, GB, BR");
  else if (!(o.country in countries) && !(/^[A-Z]{3}$/.test(o.currency ?? "") && o.budget > 0)) bad(`${o.country} is new here`, "add its currency (three letters) and a budget for one outfit");
  if (o.country in countries && o.currency && o.currency !== countries[o.country].currency) bad(`currency ${o.currency}`, `${o.country} shops in ${countries[o.country].currency}`);
  if (o.budget != null && !(typeof o.budget === "number" && o.budget > 0)) bad(`budget ${JSON.stringify(o.budget)}`, "a number: the most one outfit may cost. Not said: leave it out");
  try { new Intl.DateTimeFormat("en", { timeZone: text(o.tz) ? o.tz : "none" }); } catch { bad(`tz ${JSON.stringify(o.tz)}`, "a zone name: America/Chicago, Asia/Kolkata"); }
  if (o.photos) {
    if (o.adult !== true) bad("photos of someone who is not confirmed 18 or over", 'set "photos": null. The clothes are shown without a person');
    for (const k of ["face", "body"]) if (!text(o.photos[k]) || !exists(o.photos[k])) bad(`the ${k} photo is not there`, 'the path of their own photo, or "photos": null for a store without their face');
    for (const k of ["person", "build", "face"]) if (!text(o.look?.[k])) bad(`look has no ${k}`, `what a camera sees, like: "${FORM.look[k]}"`);
  }
  return out;
}

/* words that change with the person: {He} {his} {name}, and [walks|walk] for they */
const PRONOUNS = { he: ["he", "him", "his"], she: ["she", "her", "her"], they: ["they", "them", "their"] };
export function fill(t, o) {
  const [he, him, his] = PRONOUNS[o.pronoun] ?? PRONOUNS.they, up = (s) => s[0].toUpperCase() + s.slice(1);
  const w = { he, him, his, He: up(he), His: up(his), name: o.name };
  return t.replace(/\{(\w+)\}/g, (m, k) => w[k] ?? m).replace(/\[([a-z]+)\|([a-z]+)\]/g, (_, one, many) => (he === "they" ? many : one));
}

/* their taste file, empty: only what they say goes in */
export const blankSkill = (o, date) => `# ${o.store}: who ${o.name} is

Taste, sizes and rules for one person's daily store. Read it every run; the procedure is \`MUSE.md\`. When ${o.name} states a preference that lasts, add a dated line at the top of the log. A newer line wins.

## ${o.name}

- What was said in onboarding is in \`.muse/profile.json\` and wins over this file. What is asked for today wins over both.
- Shops in: ${o.city}. The city follows the phone after that.
${o.budget ? `- One complete outfit costs ${o.currency ?? ""} ${o.budget} at most. Cheaper is welcome.\n` : ""}- Photos: ${o.photos ? "their own two reference photos, in `.muse/me/`. Mouth closed in every render: models get teeth wrong." : "no pictures of them. The clothes are shown on their own."}

## Rules

- Nothing is bought without "Yes, buy it" on that exact order. If anything moved, stop and ask.
- One short message a day.

## Log

- ${date}: The store was set up.
`;
