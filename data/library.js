/* What stays true from day to day. Muse edits this when Sai says something that lasts.
   profile   who the boxes are for. Sizes start here; the store's own answers win (node muse.mjs brief)
   wardrobe  what Sai already owns: never send a copy, except in a "uniform" box
   gaps      what Sai does not own yet, most wanted first: the "missing" box starts here
   scenes    places for photos. brief suggests the ones not used lately */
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
      { label: "Build", value: "172 cm, 60 kg, medium" }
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
    { id: "colonnade", name: "Concrete colonnade", light: "Soft daylight", condition: "Clear" },
    { id: "courtyard", name: "Stone courtyard", light: "Overcast", condition: "Dry" },
    { id: "steps", name: "Concrete steps", light: "Hard sun", condition: "Clear" },
    { id: "cyclorama", name: "White cyclorama", light: "Softbox", condition: "Studio" },
    { id: "cafe", name: "Cafe table", light: "Window light", condition: "Indoor" },
    { id: "corridor", name: "Office corridor", light: "Overhead strip", condition: "Indoor" },
    { id: "street", name: "Side street", light: "Open shade", condition: "Clear" },
    { id: "portrait", name: "Grey seamless", light: "Single key, hard shadow", condition: "Studio" },
    { id: "golden", name: "Rooftop", light: "Golden hour", condition: "Clear" },
    { id: "rain", name: "Wet street", light: "Neon and street lamps", condition: "After rain, night" },
    { id: "metro", name: "Metro platform", light: "Cool fluorescent", condition: "Indoor" },
    { id: "desert", name: "Desert road", light: "Low sun, long shadow", condition: "Dusty" }
  ]
};
