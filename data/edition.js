/* ================= EDITION — Muse rewrites this file every day =================
   The only file that changes daily. Same shape as kit v2, plus optional fields
   (marked optional). Prices in whole currency units. Run `node tools/check.mjs`
   after writing it. Image paths are local: remote images do not load in the artifact. */
window.EDITION = {
  date: "2026-12-19",
  market: "UAE (Dubai)",
  currency: "AED",
  handle: "sai.dailywardrobe",
  note: "Prices verified 2026-12-19 on product pages. Renders are previews; product photos are truth.",
  portrait: "images/portrait-zara-editorial.webp",
  calibration: { prompt: "How far should tomorrow push?", low: "Safe", high: "Experimental" },

  outfits: [
    {
      slot: "discounts",
      name: "Deep Discounts",
      tagline: "All black, white sneakers. 50-61% off.",
      total: 145,
      studio: "images/deep-discounts-studio.webp",
      realLife: "images/deep-discounts-real-life-macro.webp",
      editorial: "images/deep-discounts-zara-editorial.webp",
      /* optional: scene + light per shot, shown as the caption chip */
      scenes: { editorial: "Concrete colonnade, soft daylight", studio: "White cyclorama, softbox", realLife: "Office corridor, phone camera" },
      items: [
        { brand: "Take Two", name: "Black Solid Knitted Crew Neck T-shirt", price: 27, was: 54, size: "Size M", img: "images/products/discounts-0.webp", url: "https://en-ae.aivi.com/buy-styli-clothing-black-solid-knitted-crew-neck-t-shirt-with-short-sleeves-7039397601-black.html" },
        { brand: "High Star", name: "Men's Black Jeans Slim Fit", price: 59, was: 149, size: "Waist 30", img: "images/products/discounts-1.webp", url: "https://www.namshi.com/uae-en/Z3FF16AF9FB1B53224B0BZ/p/" },
        { brand: "Oaklan by Shoexpress", name: "Men Lace-Up Ankle Sneakers White", price: 59, was: 119, size: "UK 9", img: "images/products/discounts-2.webp", url: "https://www.centrepointstores.com/ae/en/buy-oaklan-by-shoexpress-men-lace-up-ankle-sneakers/p/BIC33543-1-WHITE" }
      ]
    },
    {
      slot: "drops",
      name: "Cool New Drops",
      tagline: "New embroidered oversized tee, straight denim, new-in white sneakers.",
      total: 117,
      studio: "images/cool-new-drops-studio.webp",
      realLife: "images/cool-new-drops-real-life-macro.webp",
      editorial: "images/cool-new-drops-zara-editorial.webp",
      scenes: { editorial: "Stone courtyard, overcast", studio: "White cyclorama, softbox", realLife: "Cafe table, window light" },
      items: [
        { brand: "Max Fashion", name: "Embroidered Oversized T-shirt Dark Blue", price: 29, was: null, size: "Size M", isNew: true, img: "images/products/drops-0.webp", url: "https://www.maxfashion.com/ae/en/buy-embroidered-oversized-t-shirt/p/B27MCSFEOZPREGT100BLUEDARK" },
        { brand: "Splash", name: "Denim Straight Fit Jeans Blue", price: 35, was: 59, size: "Waist 30", img: "images/products/drops-1.webp", url: "https://www.splashfashions.com/ae/en/buy-splash-denim-straight-fit-jeans/p/3904598" },
        { brand: "Plaeto X Styli", name: "Mens Ace White Casual Sneakers", price: 53, was: 138, size: "UK 9", isNew: true, img: "images/products/drops-2.webp", url: "https://www.centrepointstores.com/ae/en/buy-plaeto-x-styli-mens-ace-white-casual-sneakers/p/7044149336White" }
      ]
    },
    {
      /* From tomorrow this slot is "gaps": pieces Sai does not own that suit him.
         Today's edition was researched before that change, so it stays "personal". */
      slot: "personal",
      name: "Personalized Wardrobe",
      tagline: "Your uniform in Dubai: black crew tee, dark slim jeans, white sneakers.",
      total: 130,
      studio: "images/personalized-studio.webp",
      realLife: "images/personalized-real-life-macro.webp",
      editorial: "images/personalized-zara-editorial.webp",
      scenes: { editorial: "Concrete steps, hard sun", studio: "White cyclorama, softbox", realLife: "Side street, phone camera" },
      items: [
        { brand: "Max Fashion", name: "Plain T-shirt Crew Neck Black", price: 22, was: null, size: "Size M", img: "images/products/personal-0.webp", url: "https://www.maxfashion.com/ae/en/buy-plain-t-shirt-with-crew-neck-and-short-sleeves/p/600106ABLACKDARK" },
        { brand: "Max Fashion", name: "Slim Fit Stretch Jeans Dark Blue", price: 49, was: null, size: "Waist 30", img: "images/products/personal-1.webp", url: "https://www.maxfashion.com/ae/en/buy-slim-fit-stretch-jeans/p/B27MDNMFESLIM101BLUEDARK" },
        { brand: "Max Fashion", name: "Sneakers Lace-Up Closure White", price: 59, was: null, size: "UK 9", img: "images/products/personal-2.webp", url: "https://www.maxfashion.com/ae/en/buy-sneakers-with-lace-up-closure/p/LEA-ZL1220CWHITELIGHT" }
      ]
    }
  ],

  /* optional: 0-4 items. Real, dated, linked. Leave empty rather than invent. */
  news: [
    { title: "Todd Snyder and New Balance bring back the T500 in Milk and Espresso", source: "InsideHook", date: "2026-10-26", tag: "Sneakers", url: "https://www.insidehook.com/style-news/new-menswear-releases-10-26-26" },
    { title: "Sperry and Colbo launch the Sirah, a split-top leather slip-on", source: "InsideHook", date: "2026-11-02", tag: "Shoes", url: "https://www.insidehook.com/style-news/new-menswear-releases-11-02-26" }
  ],

  /* optional: extra single pieces for the Store that are not part of a look.
     Same fields as an outfit item, plus slot ("discounts" | "drops" | "gaps"). */
  store: []
};
