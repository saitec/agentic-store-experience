/* ================= LIBRARY — lives across days, Muse appends and re-ranks =================
   profile:  who the looks are for. Source of truth for sizes and colours.
   wardrobe: what Sai already owns. Drop 3 ("gaps") must not repeat these.
   gaps:     the hunt list for drop 3, most wanted first.
   scenes:   backdrop + light + condition recipes for renders. Rotate; set lastUsed.
   pins:     Pinterest references. Save new ones each run, re-score, keep the best 60. */
window.LIBRARY = {
  profile: {
    name: "Sai",
    sizes: [
      { label: "Tops", value: "M" },
      { label: "Waist", value: "30" },
      { label: "Shoes", value: "UK 9" }
    ],
    budget: "AED 45-225 a look",
    traits: [
      { label: "Season", value: "Deep Winter" },
      { label: "Undertone", value: "Neutral, leaning cool" },
      { label: "Contrast", value: "High" },
      { label: "Face", value: "Oval" },
      { label: "Hair", value: "Thick, dark, wavy" },
      { label: "Build", value: "170 cm, balanced" }
    ],
    source: "From your Drip style profile, recorded 19 Dec 2026",
    palette: {
      wear: [
        { name: "Navy", hex: "#1f2a4d", why: "Brings clean contrast up top." },
        { name: "White", hex: "#f4f4f2", why: "Sharp against your skin and hair." },
        { name: "Charcoal", hex: "#3a3f45", why: "Frames your dark hair cleanly." },
        { name: "Cobalt", hex: "#3556c8", why: "Cool and saturated, like your undertone." },
        { name: "Green", hex: "#1f9a3c", why: "A clear, cool green holds its own." }
      ],
      avoid: [
        { name: "Peach", hex: "#f0b48a", why: "Too loud, it takes over your look." },
        { name: "Coral", hex: "#e0585a", why: "Warm reds fight a cool undertone." },
        { name: "Tan", hex: "#b89466", why: "Sits too close to your skin tone." }
      ]
    },
    frames: { wear: ["Round", "Aviator"], avoid: ["Oversized"] }
  },

  wardrobe: [
    { name: "Black crew-neck tees", cat: "Tops" },
    { name: "Dark slim jeans", cat: "Bottoms" },
    { name: "White sneakers", cat: "Shoes" },
    { name: "Round black glasses", cat: "Extras" }
  ],

  gaps: [
    { name: "Navy overshirt", why: "Your best colour, and you own no layer." },
    { name: "Charcoal knit", why: "A step up from the tee for cooler evenings." },
    { name: "White oxford shirt", why: "High contrast with dark hair. Works with the jeans you own." },
    { name: "Relaxed trousers", why: "Everything below the waist is slim denim." },
    { name: "Dark green tee", why: "One cool colour that is not black." }
  ],

  scenes: [
    { id: "colonnade", name: "Concrete colonnade", light: "Soft daylight", condition: "Clear", lastUsed: "2026-12-19", sample: "images/deep-discounts-zara-editorial.webp" },
    { id: "courtyard", name: "Stone courtyard", light: "Overcast", condition: "Dry", lastUsed: "2026-12-19", sample: "images/cool-new-drops-zara-editorial.webp" },
    { id: "steps", name: "Concrete steps", light: "Hard sun", condition: "Clear", lastUsed: "2026-12-19", sample: "images/personalized-zara-editorial.webp" },
    { id: "cyclorama", name: "White cyclorama", light: "Softbox", condition: "Studio", lastUsed: "2026-12-19", sample: "images/deep-discounts-studio.webp" },
    { id: "cafe", name: "Cafe table", light: "Window light", condition: "Indoor", lastUsed: "2026-12-19", sample: "images/cool-new-drops-real-life-macro.webp" },
    { id: "corridor", name: "Office corridor", light: "Overhead strip", condition: "Indoor", lastUsed: "2026-12-19", sample: "images/deep-discounts-real-life-macro.webp" },
    { id: "street", name: "Side street", light: "Open shade", condition: "Clear", lastUsed: "2026-12-19", sample: "images/personalized-real-life-macro.webp" },
    { id: "portrait", name: "Grey seamless", light: "Single key, hard shadow", condition: "Studio", lastUsed: "2026-12-19", sample: "images/portrait-zara-editorial.webp" },
    { id: "golden", name: "Rooftop", light: "Golden hour", condition: "Clear", lastUsed: "2026-12-19", sample: "images/gaps-editorial.webp" },
    { id: "rain", name: "Wet street", light: "Neon and street lamps", condition: "After rain, night", lastUsed: null, sample: null },
    { id: "metro", name: "Metro platform", light: "Cool fluorescent", condition: "Indoor", lastUsed: "2026-12-19", sample: "images/gaps-real-life.webp" },
    { id: "desert", name: "Desert road", light: "Low sun, long shadow", condition: "Dusty", lastUsed: "2026-12-19", sample: "images/portrait-desert.webp" }
  ],

  /* { id, title, img (local path), url (pin link), tags: [], score: 0-100, savedOn, note } */
  pins: []
};
