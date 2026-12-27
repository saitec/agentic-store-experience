/* The prompts for Muse Image 2 and Muse Video 2, filled from the day's data.
   The method behind every line: skills/render-prompts/SKILL.md. Change it there first. */

import { fill, SAI } from "./owner.mjs";

const END = "Real skin with pores, real cotton creases.";

/* a store without their face: the clothes, on their own */
function flatPrompt(box) {
  const s = box.shot ?? {};
  return {
    model: "muse-image-2", settings: "9:16, 2K, 2 takes, prompt enhancer off", refs: box.pieces.map((p) => p.img),
    text: [
      "A photo someone took on a phone of one outfit laid out on a made bed, seen from above, arranged the way it is worn. No person, no hands, no mannequin.",
      `Exactly these ${box.pieces.length} pieces, each once. ${box.pieces.map((p, i) => `From image ${i + 1} take only the ${p.look}, ignore the model and everything else in it.`).join(" ")}`,
      `Soft window light, 5500 K, whites look white. ${s.colours ?? "White cotton, pale wood"}. The whole outfit is in frame with space around it. Real cotton creases. ${s.text ? `The only text is "${s.text}" on the clothes.` : "No text anywhere."}`,
    ].join("\n"),
  };
}

export function photoPrompt(box, o = SAI) {
  if (!o.refs) return flatPrompt(box);
  const s = box.shot ?? {};
  const worn = box.pieces.map((p, i) => `From image ${i + 3} take only the ${p.look}, ignore the model and everything else in it.`).join(" ");
  return {
    model: "muse-image-2", settings: "9:16, 2K, 2 takes, prompt enhancer off",
    refs: [o.refs.face, o.refs.body, ...box.pieces.map((p) => p.img)],
    text: [
      `A photo a friend took on a phone of ${o.look.person}, full length, ${s.view ?? "from the front"}, ${s.place}, ${s.time}, unposed.`,
      `Image 1 is {his} face, skin and hair: keep {his} ${o.look.face}. Image 2 is {his} body: ${o.look.build}, natural head size.`,
      `{He} [wears|wear] exactly these ${box.pieces.length} pieces. ${worn}`,
      `{He} [is|are] ${s.action}, because ${s.because}. Mouth closed, relaxed face, not looking at the camera.`,
      `Soft open shade, 5500 K, whites look white. ${s.colours}. Camera at chest height, 4 metres away, whole body in frame with space above {his} head and below {his} shoes. ${END} ${s.text ? `The only text is "${s.text}" on the clothes.` : "No text anywhere."}`,
    ].map((l) => fill(l, o)).join("\n"),
  };
}
export const SHOT = {
  place: "walking down a quiet side street with whitewashed walls", time: "at eight in the morning",
  action: "mid-step, head turned to the right", because: "a scooter has just passed", colours: "White plaster, navy, pale blue sky",
};

/* One small story a day, always the same three boxes. The day picks one, so no two mornings
   in a row look alike. Each has a cause, an action and a reaction, and ends mid-movement. */
export const STORIES = [
  { id: "doorstep", place: "the front step of a bright whitewashed house on a quiet lane, eight in the morning, a pale wooden door. One potted plant, a folded newspaper, a bicycle leaning on the wall",
    where: "side by side on the step", one: "The door is already open. {name} steps out, looks down and stops short, because {he} almost [trips|trip] on the boxes.",
    end: "[carries|carry] the pile inside", music: "warm, upbeat instrumental, electric piano chords, finger snaps, round bass, light drums, about 105 bpm" },
  { id: "kitchen", place: "a small bright kitchen, nine in the morning, window light from the left. A steel kettle, two oranges, a tea towel over a chair",
    where: "side by side on the table", one: "{name} walks in reaching for the kettle and stops, because the boxes are already on the table.",
    end: "[walks|walk] out with the pile, kettle forgotten", music: "easy, sunny instrumental, nylon guitar, soft shaker, upright bass, about 96 bpm" },
  { id: "lift", place: "a clean apartment landing with pale stone floor, morning light from a tall window. A doormat, an umbrella stand, a potted palm",
    where: "side by side on the floor by the lift", one: "The lift doors slide open. {name} starts to walk out and steps back, because the boxes are in the way.",
    end: "[backs|back] into the lift with the pile as the doors start to close", music: "light funk instrumental, muted guitar, clavinet, dry drums, about 110 bpm" },
  { id: "bench", place: "a park path under tall trees, early morning open shade. A green bench, fallen leaves, a parked bicycle",
    where: "side by side on the bench", one: "{name} walks along the path, passes the bench and turns back, because the boxes are waiting on it.",
    end: "[walks|walk] away down the path with the pile", music: "bright indie instrumental, clean electric guitar, hand claps, bouncing bass, about 116 bpm" },
  { id: "stairs", place: "the wide stone steps of a sunny courtyard, ten in the morning. A terracotta planter, a cat asleep on the wall, washing on a line",
    where: "side by side on the third step", one: "{name} comes down the steps two at a time and pulls up, because the boxes are on the next one.",
    end: "[goes|go] on down with the pile", music: "laid-back soul instrumental, warm organ, tambourine, walking bass, about 100 bpm" },
];
export const storyFor = (date, id) => STORIES.find((s) => s.id === id) ?? STORIES[Math.floor(Date.parse(date) / 864e5) % STORIES.length];

export function filmPrompt(box, story, o = SAI) {
  const clothes = box.pieces.map((p, i) => `the ${p.look} from @Image${i + 3}`).join(", ");
  return {
    model: "muse-video-2", settings: "9:16, 720p, 10 seconds, sound on, prompt enhancer off",
    refs: [o.refs.face, o.refs.body, ...box.pieces.map((p) => p.img)],
    text: [
      "A clip a friend filmed on a phone, vertical, chest height, standing 5 metres back, one continuous shot, no cuts, already under way when it starts.",
      `{name} from @Image1 ({his} exact face, ${o.look.short ?? o.look.face}) with the build of @Image2: ${o.look.build}. {He} [wears|wear] ${clothes}.`,
      `Place: ${story.place}. Soft open shade, whites look white.`,
      `Boxes: exactly three in the whole clip, ${story.where} from the first frame, left to right: one blue, one lilac, one yellow. Never two of the same colour. Each is a shoebox-sized cube with one strip of pale tape, no text.`,
      "Framing: {his} whole body from hair to shoes is inside the frame for the whole clip, with space above {his} head.",
      `[0-3s] ${story.one}`,
      "[3-7s] {He} [leans|lean] down, [taps|tap] the lid of the yellow one with two fingers, [stacks|stack] the three into one pile, yellow at the bottom, lilac, then blue on top, and [stands|stand] up holding it against {his} chest.",
      `[7-10s] {He} [looks|look] back at the friend filming, [raises|raise] {his} eyebrows, mouth closed, and ${story.end}. The phone shakes a little as the friend follows. It ends mid-step.`,
      "Mouth closed the whole time, no smile, no teeth, no speech, no voiceover. Real skin with pores, real cotton creases, normal speed.",
      `Sound: footsteps and a light tap on cardboard, quiet. Music is the main sound, clear and full from the first second to the last: a ${story.music}. No vocals.`,
      "No captions, no text, no logos, no phone interface.",
    ].map((l) => fill(l, o)).join("\n"),
  };
}

/* one section per file in prompts/log/<date>.md, replaced when the prompt is made again */
export function intoLog(old, date, file, p) {
  const block = `## ${file}\n\n- Model: ${p.model}, ${p.settings}\n- References, in this order: ${p.refs.join(", ")}\n\n\`\`\`text\n${p.text}\n\`\`\`\n`;
  const parts = (old || `# Prompts for ${date}\n\n`).split(/^(?=## )/m), i = parts.findIndex((x) => x.startsWith(`## ${file}\n`));
  if (i >= 0) parts[i] = `${block}\n`; else parts.push(`${block}\n`);
  return `${parts.map((x) => x.trimEnd()).join("\n\n")}\n`;
}
