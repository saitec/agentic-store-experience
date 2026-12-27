/* Muse's whole day on a throwaway copy, plus what the store understands when someone talks.
     node --test tools/*.test.mjs   (needs ffmpeg) */
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { after, test } from "node:test";
import { fileURLToPath } from "node:url";
import { hear, learn } from "../web/src/hear.js";
import { DISLIKES, LIKES } from "../web/src/themes.js";
import { fill } from "./owner.mjs";
import { photoPrompt } from "./prompts.mjs";

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), "saitec-")), COPY = path.join(TMP, "repo"), at = (p) => path.join(COPY, p);
fs.cpSync(REPO, COPY, { recursive: true, filter: (f) => !/node_modules|[\\/]\.git($|[\\/])|[\\/]\.muse/.test(f) });
after(() => fs.rmSync(TMP, { recursive: true, force: true }));
const muse = (...a) => { const r = spawnSync("node", [at("muse.mjs"), ...(a.length ? a : ["status"]), "--date", "2027-01-05"], { cwd: COPY, encoding: "utf8", env: { ...process.env, SAITEC_ROOT: COPY } }); return { ok: r.status === 0, out: r.stdout + r.stderr }; };
const read = (p) => JSON.parse(fs.readFileSync(at(p), "utf8"));
const ff = (...a) => execFileSync("ffmpeg", ["-v", "error", "-y", ...a]);

test("speech with no punctuation still separates likes from the never-list", () => {
  assert.deepEqual(hear("men's stuff plain black tees jackets knitwear no ripped jeans nothing skinny and i hate leather size large jeans size thirty two uk nine"), {
    who: "man", likes: ["Plain tees", "Knitwear", "Jackets", "Black"], dislikes: ["Ripped denim", "Skinny fits", "Leather"], sizes: { top: "L", waist: "32", shoes: "UK 9" } });
  assert.deepEqual(hear("I don't like shirts I love dresses and heels women's small").dislikes, ["Shirts"]);
  assert.deepEqual(hear("my t-shirt size is M").likes, []);
});
test("nothing is guessed", () => assert.deepEqual(hear("good morning Muse"), { who: null, likes: [], dislikes: [], sizes: { top: "", waist: "", shoes: "" } }));
test("a later correction changes that answer and keeps the rest", () => {
  const me = learn(learn({}, "I'm a guy, I love navy, medium, waist 32, UK 9"), "I'm a large now, and no navy");
  assert.equal(me.sizes.top, "L"); assert.equal(me.sizes.waist, "32"); assert.deepEqual(me.dislikes, ["Navy"]); assert.deepEqual(me.likes, []);
});
test("every like and dislike on the page can also be said", () => {
  for (const [l] of LIKES) assert.ok(hear(`I like ${l}`).likes.includes(l), l);
  for (const [l] of DISLIKES) assert.ok(hear(`never ${l}`).dislikes.includes(l), l);
});

test("a US shoe size becomes a UK one, and is never guessed", () => {
  assert.equal(hear("I'm a guy, US 10").sizes.shoes, "UK 9"); assert.equal(hear("women's, size us 8").sizes.shoes, "UK 6");
  assert.equal(hear("US women's 9").sizes.shoes, "UK 7"); assert.equal(hear("US 10").sizes.shoes, "");
  assert.deepEqual(hear("I'm a guy, 3xl, waist forty two, UK 13").sizes, { top: "3XL", waist: "42", shoes: "UK 13" });
});

test("a day, from voice note to the space", () => {
  assert.match(muse().out, /no owner yet[\s\S]*SETUP\.md/);
  for (const c of [["start"], ["onboard", "medium"], ["prompt", "film"]]) assert.ok(!muse(...c).ok, `${c[0]} ran without an owner`);
  assert.ok(muse("sai").ok);
  fs.mkdirSync(at(".muse"), { recursive: true });
  fs.writeFileSync(at(".muse/feedback.json"), "{}"); fs.writeFileSync(at(".muse/profile.json"), "{}");
  fs.writeFileSync(at(".muse/voice.json"), JSON.stringify({ audio: "data:audio/webm;base64,AAAA", type: "audio/webm", heard: false }));
  assert.match(muse().out, /Listen to \.muse\/voice\.webm/);

  assert.match(muse("onboard", "I'm a guy, plain tees and navy, never big logos, medium").out, /ASK THEM, in one message: waist, shoe size/);
  assert.equal(read(".muse/profile.json").done, false);
  assert.match(muse("onboard", "waist 32, UK 9").out, /never asked again/);
  assert.equal(read(".muse/profile.json").done, true);
  assert.equal(read(".muse/voice.json").audio, "");

  assert.match(muse("start", "AE").out, /Pack box 1/);
  const ask = muse("ask", "a shirt for Friday").out;
  assert.match(ask, /waist 32/); assert.match(ask, /NEVER {2}Big logos/); assert.match(ask, /theme asked/);
  assert.match(muse("brief").out, /"a shirt for Friday"\n\s+That is box 1/);

  const pic = path.join(TMP, "p.png"), film = path.join(TMP, "f.mp4"), mute = path.join(TMP, "m.mp4");
  const box = (theme, k) => ({ theme, name: "Navy day", why: "Your shirt for Friday.", reasons: [{ from: "you", text: "You asked for it" }, { from: "price", text: "Under your budget" }],
    pieces: [{ brand: "Shop", name: `Shirt ${k}`, size: "M", price: 60 + k, was: 100, url: `https://shop.ae/p/${k}`, img: pic, look: "plain navy shirt" }], shot: { place: "a lane", time: "at nine", action: "walking", because: "a door closed", colours: "Stone, navy, sky" } });
  ["asked", "deals", "uniform"].forEach((t, i) => {
    ff("-f", "lavfi", "-i", `color=c=${["navy", "teal", "maroon"][i]}:s=1440x2560`, "-frames:v", "1", pic);
    const f = path.join(TMP, `${t}.json`); fs.writeFileSync(f, JSON.stringify(box(t, i)));
    const r = muse("box", String(i + 1), f); assert.ok(r.ok, r.out);
    assert.match(muse("prompt", "photo", String(i + 1)).out, /muse-image-2/);
    assert.ok(muse("photo", String(i + 1), pic).ok);
  });
  const bad = path.join(TMP, "bad.json"); fs.writeFileSync(bad, JSON.stringify({ ...box("deals", 9), theme: "new", pieces: [{ ...box("deals", 9).pieces[0], price: "AED 60" }] }));
  const refused = muse("box", "2", bad); assert.ok(!refused.ok); assert.match(refused.out, /FIX: a number/);

  ff("-f", "lavfi", "-i", "color=c=blue:s=720x1280:d=6", "-f", "lavfi", "-i", "sine=d=6", "-shortest", "-pix_fmt", "yuv420p", film);
  ff("-i", film, "-an", "-c:v", "copy", mute);
  assert.match(muse("prompt", "film").out, /exactly three/);
  assert.match(muse("film", mute).out, /no music/);
  assert.ok(muse("film", film).ok);
  const check = muse("check"); assert.ok(check.ok, check.out);
  assert.match(muse("ship", "--dry").out, /git push origin HEAD:main/);

  const f = read(".muse/feedback.json");
  f.order = { box: "asked", city: "Dubai", currency: "AED", total: 60, approvedAt: "2027-01-05T08:00:00Z", status: "sent", pieces: [{ brand: "Shop", name: "Shirt 0", size: "M", price: 60, url: "https://shop.ae/p/0" }] };
  fs.writeFileSync(at(".muse/feedback.json"), JSON.stringify(f));
  assert.match(muse().out, /Buy it before anything else/);
  assert.ok(!muse("order", "bought").ok);
  assert.ok(muse("order", "stopped", "The shirt is AED 80 now").ok);
  const saved = read(".muse/feedback.json"); assert.deepEqual(saved.muse, { status: "stopped", note: "The shirt is AED 80 now" }); assert.equal(saved.notes.length, 1);

  const space = path.join(TMP, "space"); fs.mkdirSync(path.join(space, "scripts"), { recursive: true });
  fs.cpSync(at("scripts/sync-from-github.mjs"), path.join(space, "scripts/sync-from-github.mjs"));
  execFileSync("node", [path.join(space, "scripts/sync-from-github.mjs"), "--repo", COPY], { env: { ...process.env, SAITEC_ROOT: COPY } });
  assert.match(fs.readFileSync(path.join(space, "client/src/saitec/images.ts"), "utf8"), /images\/today\/film\.mp4/);
});

/* someone else's Muse, in a fresh clone that came from GitHub */
const clone = (dir) => {
  const at = path.join(TMP, dir), git = (...a) => execFileSync("git", ["-C", at, "-c", "user.name=t", "-c", "user.email=t@t", ...a], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
  fs.cpSync(REPO, at, { recursive: true, filter: (f) => !/node_modules|[\\/]\.git($|[\\/])|[\\/]\.muse/.test(f) });
  git("init", "-q", "-b", "main"); git("add", "-A"); git("commit", "-qm", "clone"); git("remote", "add", "origin", "https://github.com/saitec/agentic-store-experience");
  const go = (...a) => { const r = spawnSync("node", [path.join(at, "muse.mjs"), ...(a.length ? a : ["status"]), "--date", "2027-01-05"], { cwd: at, encoding: "utf8", env: { ...process.env, SAITEC_ROOT: at } }); return { ok: r.status === 0, out: r.stdout + r.stderr }; };
  return { at, git, go };
};
const files = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(path.join(d, e.name)) : [path.join(d, e.name)]));

test("a new person's store: nothing of Sai, nothing pushed, live in a new space", () => {
  const { at, git, go } = clone("maya"), save = (f, o) => { const p = path.join(TMP, f); fs.writeFileSync(p, JSON.stringify(o)); return p; };
  const pic = path.join(TMP, "me.png"); ff("-f", "lavfi", "-i", "color=c=green:s=1440x2560", "-frames:v", "1", pic);
  const form = { name: "Maya", store: "Maya's store", pronoun: "she", adult: true, country: "BR", city: "Recife", tz: "America/Recife", currency: "BRL", budget: 400, photos: { face: pic, body: pic }, look: { person: "a woman in her thirties", build: "tall", face: "long dark curls, thin gold glasses" } };
  assert.match(go("new").out, /"pronoun"/);
  assert.match(go("new", save("minor.json", { ...form, adult: false })).out, /18 or over/);
  assert.match(go("new", save("nowhere.json", { ...form, currency: undefined })).out, /BR is new here/);
  const made = go("new", save("form.json", form)); assert.ok(made.ok, made.out); assert.match(made.out, /NEXT: Learn what they wear/);
  assert.ok(!go("new", save("again.json", form)).ok); assert.ok(!go("sai").ok);

  assert.equal(git("remote").trim(), "upstream"); assert.match(git("remote", "-v"), /no-push \(push\)/);
  for (const f of [...files(path.join(at, "data")), ...files(path.join(at, "prompts")), path.join(at, "SKILL.md")]) assert.doesNotMatch(fs.readFileSync(f, "utf8"), /\bSai\b|saitec/i, f);
  assert.ok(!fs.existsSync(path.join(at, "images/today"))); assert.equal(git("ls-files", ".muse").trim(), "");

  assert.ok(go("onboard", "I'm a woman, dresses and navy, never neon, medium, waist 30, US 8").ok);
  assert.match(go("start").out, /shops in BR, BRL, up to 400 a box/);
  const box = { theme: "prices", name: "Navy day", why: "Navy, like you said.", reasons: [{ from: "you", text: "You love navy" }, { from: "price", text: "Under your budget" }],
    pieces: [{ brand: "Loja", name: "Navy dress", size: "M", price: 200, was: null, url: "https://loja.com.br/p/1", img: pic, look: "plain navy dress" }], shot: { place: "a lane", time: "at nine", action: "walking", because: "a door closed", colours: "Stone, navy, sky" } };
  const packed = go("box", "1", save("box.json", box)); assert.ok(packed.ok, packed.out); assert.doesNotMatch(packed.out, /over the/);
  const photo = go("prompt", "photo", "1").out, film = go("prompt", "film").out;
  for (const p of [photo, film]) { assert.match(p, /long dark curls/); assert.match(p, /\.muse\/me\/face\.jpg/); assert.doesNotMatch(p.replace(/THEN[\s\S]*/, ""), /\bSai\b|\b[Hh]e\b|\bhis\b|\bhim\b|stubble|[{}[\]]\w+[|}]/); }
  assert.ok(go("photo", "1", pic).ok); assert.ok(go("skip", "film").ok);
  const shipped = go("ship"); assert.ok(shipped.ok, shipped.out); assert.match(shipped.out, /Saved on this computer/);
  assert.equal(git("status", "--porcelain").trim(), "");

  const space = path.join(TMP, "mayas-space"); fs.mkdirSync(path.join(space, "client/src"), { recursive: true }); fs.mkdirSync(path.join(space, "server/src"), { recursive: true });
  const live = go("space", space); assert.ok(live.ok, live.out); assert.match(live.out, /2000-01-03/);
  for (const f of ["client/src/App.tsx", "client/src/api.ts", "server/src/actions.ts", "server/src/schema.ts", "client/src/saitec/images/today/box-1.webp"]) assert.ok(fs.existsSync(path.join(space, f)), f);
  assert.ok(!files(space).some((f) => /\.muse|face\.jpg/.test(f)), "their photos went into the space");
  assert.doesNotMatch(go("space", space).out, /saveFeedback/);
});

test("no photos: the clothes on their own, no film, and they/them reads right", () => {
  const { go } = clone("sam"), f = path.join(TMP, "sam.json");
  fs.writeFileSync(f, JSON.stringify({ name: "Sam", store: "Sam's store", pronoun: "they", adult: false, country: "DE", city: "Berlin", tz: "Europe/Berlin", photos: null }));
  assert.ok(go("new", f).ok); assert.match(go("start").out, /Germany, EUR/); assert.match(go("brief").out, /Shops in Germany/);
  assert.equal(fill("{name} stops, because {he} almost [trips|trip] on {his} boxes. {He} [is|are] fine.", { name: "Sam", pronoun: "they" }), "Sam stops, because they almost trip on their boxes. They are fine.");
  assert.match(photoPrompt({ pieces: [{ look: "tee", img: "a.webp" }] }, { refs: null }).text, /No person/);
});

test("an unowned copy never reaches a space", () => {
  const { at } = clone("nobody"), space = path.join(TMP, "s2"); fs.mkdirSync(path.join(space, "scripts"), { recursive: true });
  fs.cpSync(path.join(at, "scripts/sync-from-github.mjs"), path.join(space, "scripts/sync-from-github.mjs"));
  const r = spawnSync("node", [path.join(space, "scripts/sync-from-github.mjs"), "--repo", at], { encoding: "utf8" });
  assert.notEqual(r.status, 0); assert.match(r.stderr, /no owner yet/);
});
