/* Turns what a person says into the profile. One function, used by the store (hold to talk)
   and by Muse (a WhatsApp voice note: node muse.mjs onboard "<transcript>").
   It only fills in what was said. The full words are kept too, for Muse to read. */
import { DISLIKES, LIKES, SIZES } from "./themes.js";

const WORDS = {
  "Plain tees": /\b(plain|basic|black|white|navy) (\w+ )?(t-?shirts?|tees?|tops?)\b/, "Graphic tees": /graphic|printed (t-?shirts?|tees?)/, "Shirts": /(?<!t-?\s?|sweat)\bshirts?\b/,
  "Knitwear": /knit\w*|sweaters?|jumpers?|cardigans?/, "Jackets": /jackets?|overshirts?|coats?|blazers?/, "Dresses": /\bdress(es)?\b/, "Skirts": /skirts?/,
  "Straight jeans": /straight[- ](leg |fit |cut )?(jeans|denim)|straight[- ](leg|fit)/, "Slim jeans": /slim[- ](fit )?(jeans|denim)/, "Wide trousers": /wide[- ](leg )?(trousers|pants)|relaxed (trousers|pants)|baggy (trousers|pants)/,
  "Sneakers": /sneakers?|trainers?/, "Boots": /\bboots?\b/, "Heels": /\bheels?\b/, "Black": /\bblack\b/, "White": /\bwhite\b/, "Navy": /navy|dark blue/, "Bright colour": /bright|colou?rful/,
  "Big logos": /logos?|branding/, "Loud prints": /\b(loud |big |busy )?(prints?|patterns?)\b|floral/, "Skinny fits": /skinny|tight|too slim/, "Baggy fits": /baggy|oversized|loose fit/, "Ripped denim": /ripped|distressed|torn/,
  "Beige": /beige|\btan\b|khaki/, "Pastels": /pastels?|\bpink\b|peach/, "Neon": /neon|fluorescent/, "Leather": /leather/, "Polyester": /polyester|synthetics?/,
};
const NO = /\b(?:never|no|not|don'?t|hate|dislike|avoid|without|nothing|can'?t stand|except|anything but)\b/, YES = /\b(i|i'd|we) (really |also |mostly |usually |just |do )*(like|love|wear|want|prefer|live in|enjoy)\b|\b(into|big fan|favou?rite|love|give me|send me)\b/;
const NUM = { four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, "twenty six": 26, "twenty eight": 28, thirty: 30, forty: 40, "forty two": 42, "forty four": 44, "thirty two": 32, "thirty four": 34, "thirty six": 36, "thirty eight": 38 };

export function hear(said) {
  let t = ` ${said.toLowerCase().replace(/[’`]/g, "'").replace(/\s+/g, " ")} `;
  for (const w of Object.keys(NUM).sort((a, b) => b.length - a.length)) t = t.replace(new RegExp(`\\b${w.replace(" ", "[ -]")}\\b`, "g"), String(NUM[w]));
  const likes = new Set(), dislikes = new Set();

  const w = /\b(women'?s|womens|i'?m a (woman|girl|lady)|female|womenswear)\b/.test(t), m = /\b(men'?s|mens|i'?m a (man|guy|boy|dude)|male|menswear)\b/.test(t);
  const who = /\bboth\b|unisex/.test(t) || (w && m) ? "both" : w ? "woman" : m ? "man" : null;

  /* a "no" holds through a list ("no logos, neon or beige") until they say what they like */
  let no = false;
  /* phones write speech down without punctuation, so a new clause also starts at a "no" or an "I like" */
  const clause = new RegExp(`[.;!?,]|\\bbut\\b|(?=${NO.source})|(?=\\bi (?:really |also |mostly |usually |just )*(?:like|love|wear|want|prefer)\\b)`);
  for (const part of t.split(clause).filter(Boolean)) {
    if (NO.test(part)) no = true; else if (YES.test(part)) no = false;
    const list = no ? DISLIKES : LIKES;
    for (const [label] of list) if (WORDS[label]?.test(part)) (no ? dislikes : likes).add(label);
    if (no) for (const [label] of LIKES) if (WORDS[label]?.test(part) && ![...dislikes].some((d) => WORDS[d].test(part))) dislikes.add(label);
  }
  for (const d of dislikes) likes.delete(d);

  const top = t.match(/\b([34]xl|xxl|xl|xs|small|medium|large|extra large|double xl|extra small)\b/) ?? t.match(/\b(?:size|tops?|t-?shirts?|wear an?|i'm an?)(?: is| are| in| size| an?)* (s|m|l)\b/);
  const TOP = { small: "S", medium: "M", large: "L", "extra large": "XL", "double xl": "XXL", "extra small": "XS" };
  const waist = t.match(/\b(?:waist|jeans|trousers|pants)(?: size)?(?: is| are| of|'s)?(?: a)?(?: size)? (\d\d)\b/) ?? t.match(/\b(\d\d)(?: inch(?:es)?)? waist\b/);
  /* the profile keeps UK sizes. A US number is one more for men and two more for women: no guess without knowing which */
  const uk = t.match(/\buk (?:size )?(\d{1,2})\b/), us = t.match(/\bus (women'?s |men'?s )?(?:size )?(\d{1,2})\b(?! waist)/), less = us && (us[1] ? (us[1][0] === "w" ? 2 : 1) : { man: 1, woman: 2 }[who]);
  const shoes = uk ?? (less ? [0, Number(us[2]) - less] : null);
  const ok = (k, v) => (SIZES[k].includes(v) ? v : "");
  return {
    who, likes: [...likes], dislikes: [...dislikes],
    sizes: { top: top ? ok("top", TOP[top[1]] ?? top[1].toUpperCase()) : "", waist: waist ? ok("waist", waist[1]) : "", shoes: shoes ? ok("shoes", `UK ${shoes[1]}`) : "" },
  };
}

/* what was heard, laid over what is known. Silence never erases an answer. */
export function learn(profile, said) {
  const h = hear(said), p = profile ?? {}, both = (a = [], b = [], not = []) => [...new Set([...a, ...b])].filter((x) => !not.includes(x));
  return {
    ...p, who: h.who ?? p.who ?? null, likes: both(p.likes, h.likes, h.dislikes), dislikes: both(p.dislikes, h.dislikes, h.likes),
    sizes: { top: h.sizes.top || p.sizes?.top || "", waist: h.sizes.waist || p.sizes?.waist || "", shoes: h.sizes.shoes || p.sizes?.shoes || "" },
    said: [p.said, said.trim()].filter(Boolean).join("\n").slice(-4000),
  };
}
