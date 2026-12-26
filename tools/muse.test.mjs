/* Muse's whole day on a throwaway copy, plus what the store understands when Sai talks.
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

test("a day, from voice note to the space", () => {
  fs.mkdirSync(at(".muse"), { recursive: true });
  fs.writeFileSync(at(".muse/feedback.json"), "{}"); fs.writeFileSync(at(".muse/profile.json"), "{}");
  fs.writeFileSync(at(".muse/voice.json"), JSON.stringify({ audio: "data:audio/webm;base64,AAAA", type: "audio/webm", heard: false }));
  assert.match(muse().out, /Listen to \.muse\/voice\.webm/);

  assert.match(muse("onboard", "I'm a guy, plain tees and navy, never big logos, medium").out, /ASK SAI, in one message: waist, shoe size/);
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
