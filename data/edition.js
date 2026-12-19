/* ================= EDITION — Muse rewrites this file every day ================= */
window.EDITION = {
  date: "2026-12-19",
  market: "UAE (Dubai)",
  currency: "AED",
  handle: "sai.dailywardrobe",
  note: "Prices verified 2026-12-19 on product pages. Renders are previews; product photos are truth.",
  portrait: "images/portrait-desert.webp",
  hero: "images/hero.mp4",
  heroPoster: "images/hero-poster.jpg",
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
      scenes: { editorial: "Concrete colonnade, soft daylight", studio: "White cyclorama, softbox", realLife: "Office corridor, phone camera" },
      why: "Your uniform at half price or less, every piece.",
      items: [
        { brand: "Take Two", name: "Black Solid Knitted Crew Neck T-shirt", price: 27, was: 54, size: "Size M", cat: "Tops", colour: "Black", img: "images/products/discounts-0.webp", onYou: "images/onyou/discounts-0.webp", url: "https://en-ae.aivi.com/buy-styli-clothing-black-solid-knitted-crew-neck-t-shirt-with-short-sleeves-7039397601-black.html",
          reasons: ["💸 AED 27, half the AED 54 list price", "👕 Knitted crew neck, your exact baseline cut", "📏 Size M verified selectable today"] },
        { brand: "High Star", name: "Men's Black Jeans Slim Fit", price: 59, was: 149, size: "Waist 30", cat: "Bottoms", colour: "Black", img: "images/products/discounts-1.webp", onYou: "images/onyou/discounts-1.webp", url: "https://www.namshi.com/uae-en/Z3FF16AF9FB1B53224B0BZ/p/",
          reasons: ["💸 AED 59 against AED 149, 61% off", "👖 Slim black denim, pairs with every tee you own", "📏 Waist 30 verified today"] },
        { brand: "Oaklan by Shoexpress", name: "Men Lace-Up Ankle Sneakers White", price: 59, was: 119, size: "UK 9", cat: "Shoes", colour: "White", img: "images/products/discounts-2.webp", onYou: "images/onyou/discounts-2.webp", url: "https://www.centrepointstores.com/ae/en/buy-oaklan-by-shoexpress-men-lace-up-ankle-sneakers/p/BIC33543-1-WHITE",
          reasons: ["💸 AED 59 against AED 119, 50% off", "👟 Clean white low-top, high contrast with black", "📏 UK 9 verified today"] }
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
      why: "Dark blue is your colour. Straight leg is the new shape.",
      items: [
        { brand: "Max Fashion", name: "Embroidered Oversized T-shirt Dark Blue", price: 29, was: null, size: "Size M", isNew: true, cat: "Tops", colour: "Navy", img: "images/products/drops-0.webp", onYou: "images/onyou/drops-0.webp", url: "https://www.maxfashion.com/ae/en/buy-embroidered-oversized-t-shirt/p/B27MCSFEOZPREGT100BLUEDARK",
          reasons: ["🔥 Marked new at Max, AED 29", "🎨 Dark blue sits in your wear palette", "👕 Oversized cut, a step from your slim baseline"] },
        { brand: "Splash", name: "Denim Straight Fit Jeans Blue", price: 35, was: 59, size: "Waist 30", cat: "Bottoms", colour: "Blue", img: "images/products/drops-1.webp", onYou: "images/onyou/drops-1.webp", url: "https://www.splashfashions.com/ae/en/buy-splash-denim-straight-fit-jeans/p/3904598",
          reasons: ["💸 AED 35 against AED 59", "👖 Straight fit, not the slim you already own", "📏 Waist 30 verified today"] },
        { brand: "Plaeto X Styli", name: "Mens Ace White Casual Sneakers", price: 53, was: 138, size: "UK 9", isNew: true, cat: "Shoes", colour: "White", img: "images/products/drops-2.webp", onYou: "images/onyou/drops-2.webp", url: "https://www.centrepointstores.com/ae/en/buy-plaeto-x-styli-mens-ace-white-casual-sneakers/p/7044149336White",
          reasons: ["🔥 New in, and AED 53 against AED 138", "👟 White sneaker, works with both other drops", "📏 UK 9 verified today"] }
      ]
    },
    {
      slot: "gaps",
      name: "New For You",
      tagline: "White shirt, relaxed black chinos. Neither is in your wardrobe.",
      total: 202,
      studio: "images/gaps-studio.webp",
      realLife: "images/gaps-real-life.webp",
      editorial: "images/gaps-editorial.webp",
      scenes: { editorial: "Rooftop, golden hour", studio: "White cyclorama, softbox", realLife: "Metro platform, cool fluorescent" },
      why: "The sharp version of you, without a blazer.",
      items: [
        { brand: "Kiabi", name: "Straight White Shirt", price: 49, was: null, size: "Size M", cat: "Tops", colour: "White", why: "You own no white shirt. High contrast with dark hair.", img: "images/products/gaps-0.jpg", onYou: "images/onyou/gaps-0.webp", url: "https://www.kiabi.ae/products/straight-white-shirt-white?variant=49753201705306",
          reasons: ["🧩 Fills the white-shirt gap on your hunt list", "🎨 White is a wear colour for Deep Winter", "🧵 65% polyester, 35% cotton, straight cut, French collar", "📏 Size M in stock on the product page today"] },
        { brand: "Next", name: "Black Relaxed Fit Cotton Chino Trousers", price: 94, was: null, size: "Waist 30", cat: "Bottoms", colour: "Black", why: "Everything below your waist is slim denim. This is relaxed.", img: "images/products/gaps-1.jpg", onYou: "images/onyou/gaps-1.webp", url: "https://www.next.ae/en/style/SV088658/V83448",
          reasons: ["🧩 Fills the relaxed-trousers gap", "🧵 100% cotton, breathable for Dubai", "⭐ 3.7/5 from 9 reviews on Next UAE", "📏 30W x 31L listed today"] },
        { brand: "Max Fashion", name: "Sneakers Lace-Up Closure White", price: 59, was: null, size: "UK 9", cat: "Shoes", colour: "White", why: "Keeps the shirt casual, not office.", img: "images/products/personal-2.webp", onYou: "images/onyou/gaps-2.webp", url: "https://www.maxfashion.com/ae/en/buy-sneakers-with-lace-up-closure/p/LEA-ZL1220CWHITELIGHT",
          reasons: ["👟 White low-top keeps the look off-duty", "💸 AED 59, whole look stays inside budget", "📏 UK 9 verified today"] }
      ]
    }
  ],

  news: [
    { title: "Sneaker releases this week: Nike Air Zoom Flight '98 The Glove Royal and Air Jordan 4 Pink Thunder land 19 Dec", source: "House of Heat", date: "2026-12-19", tag: "Sneakers", url: "https://houseofheat.co/sneaker-releases-this-week-december-14-20-2026" },
    { title: "Studio Nicholson x ASICS Hypersync and Action Bronson New Balance 2811 lead this week's drops", source: "Highsnobiety", date: "2026-12-16", tag: "Sneakers", url: "https://www.highsnobiety.com/p/sneaker-releases-2026-december-week-3/" }
  ],

  store: []
};
