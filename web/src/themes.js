/* What a box can be about, how a day can feel, and what onboarding asks.
   One table, read by the page (web/src) and by Muse's tools (muse.mjs, tools/).
   Plain JS so both can import it.

   THEMES: `title` is the big line on the box. `moods` are the moods it suits when the
   box names none. `hint` tells Muse what belongs in it. Muse picks any three a day. */
export const THEMES = {
  deals: { title: "Best deals", moods: ["easy"], hint: "The deepest real markdowns today, on things the profile likes. Every piece has a crossed-out price." },
  prices: { title: "Best prices", moods: ["easy", "tired"], hint: "The lowest total for a full outfit worth owning. No markdown needed." },
  new: { title: "Just landed", moods: ["loud", "sharp"], hint: "New in this week at the shops, close to what they like." },
  asked: { title: "You asked", moods: [], hint: "Exactly what they asked for (SAID in the brief). When there is an ask, this box comes first." },
  uniform: { title: "Your uniform", moods: ["tired", "easy"], hint: "What they already wear most, fresh copies, nothing to think about." },
  missing: { title: "Your missing piece", moods: ["sharp"], hint: "One thing they do not own yet (LIBRARY.gaps) plus what makes it an outfit." },
  weather: { title: "For the weather", moods: ["easy", "tired"], hint: "Picked for today's real weather where they are." },
  tonight: { title: "For tonight", moods: ["loud", "sharp"], hint: "Dinner, a party, a Friday. One step dressier than usual." },
  work: { title: "For work", moods: ["sharp"], hint: "Clean and quiet, meeting-ready." },
  trip: { title: "For the trip", moods: ["easy"], hint: "Only when the notes or the place say they are travelling." },
  brave: { title: "Try something", moods: ["loud"], hint: "One step outside what they like, never something on the dislike list." },
};

export const MOODS = {
  easy: { label: "Easy", line: "Easy day. Start here." },
  sharp: { label: "Sharp", line: "Look sharp. Start here." },
  loud: { label: "Loud", line: "Be seen. Start here." },
  tired: { label: "Tired", line: "Nothing to think about. Start here." },
};

/* where a reason for a pick comes from */
export const REASONS = { price: "Price", place: "Place", mood: "Mood", memory: "Memory", weather: "Weather", you: "You" };

/* Onboarding. `who` decides which chips show: man, woman, both. */
export const WHO = { man: "Men's", woman: "Women's", both: "Both" };
const all = ["man", "woman", "both"], hers = ["woman", "both"];
export const LIKES = [
  ["Plain tees", all], ["Graphic tees", all], ["Shirts", all], ["Knitwear", all], ["Jackets", all],
  ["Dresses", hers], ["Skirts", hers], ["Straight jeans", all], ["Slim jeans", all], ["Wide trousers", all],
  ["Sneakers", all], ["Boots", all], ["Heels", hers], ["Black", all], ["White", all], ["Navy", all], ["Bright colour", all],
];
export const DISLIKES = [
  ["Big logos", all], ["Loud prints", all], ["Skinny fits", all], ["Baggy fits", all], ["Ripped denim", all],
  ["Beige", all], ["Pastels", all], ["Neon", all], ["Leather", all], ["Polyester", all], ["Heels", hers],
];
export const SIZES = {
  top: ["XS", "S", "M", "L", "XL", "XXL", "3XL", "4XL"],
  waist: ["26", "28", "30", "32", "34", "36", "38", "40", "42", "44"],
  shoes: ["UK 3", "UK 4", "UK 5", "UK 6", "UK 7", "UK 8", "UK 9", "UK 10", "UK 11", "UK 12", "UK 13", "UK 14"],
};

/* The feedback store only takes keys shaped like a date, so the profile lives at one
   that can never be an edition: feedback/2000-01-01. A voice note the phone could not
   write down waits at 2000-01-02 for Muse to listen to. */
export const PROFILE_KEY = "2000-01-01";
export const VOICE_KEY = "2000-01-02";
