// Daily Wardrobe actions.
//
// Data model:
//   editions  — one per day (date, market, currency)
//   outfits   — three per edition: Deep Discounts / Cool New Drops / Personalized
//   items     — purchasable pieces in an outfit (price, size, product URL)
//   selections— per-item select/deselect, kept across editions as history
//   picks     — per-outfit "this one" like, kept so tomorrow's edition learns
//
// Daily refresh: the scheduled job (and the in-app button) calls
// `refreshWardrobe`, which spawns Sai's agent to research fresh outfits for
// his current market, render try-ons, and save them through `saveEdition`.
// `seedEdition` installs the verified 19 Dec 2026 India edition once.

import { defineAction, z, type ActionsModule, type Ctx } from "@hatch/space-sdk";
import { asc, desc, eq } from "drizzle-orm";
import * as schema from "./schema";

const itemOut = z.object({
  id: z.number(),
  name: z.string(),
  brand: z.string().nullable(),
  priceMinor: z.number(),
  wasMinor: z.number().nullable(),
  sizeLabel: z.string().nullable(),
  url: z.string(),
  imageKey: z.string().nullable(),
  imageUrl: z.string().nullable(),
  selected: z.boolean(),
});

const wardrobeResponse = z.object({
  edition: z
    .object({
      id: z.number(),
      date: z.string(),
      market: z.string(),
      currency: z.string(),
      note: z.string().nullable(),
      portraitKey: z.string().nullable(),
    })
    .nullable(),
  outfits: z.array(
    z.object({
      id: z.number(),
      slot: z.string(),
      name: z.string(),
      tagline: z.string().nullable(),
      totalMinor: z.number(),
      renderKey: z.string().nullable(),
      realLifeKey: z.string().nullable(),
      macroKey: z.string().nullable(),
      editorialKey: z.string().nullable(),
      picked: z.boolean(),
      items: z.array(itemOut),
    }),
  ),
  taste: z.record(z.string(), z.enum(["A", "M", "R"])),
  legacy: z.object({ picks: z.number(), selections: z.number() }),
  calibration: z.object({
    questionKey: z.string(),
    prompt: z.string(),
    lowPole: z.string(),
    highPole: z.string(),
    value: z.number().nullable(),
  }),
});

async function resolveKey(ctx: Ctx, key: string | null): Promise<string | null> {
  if (!key) return null;
  if (key.startsWith("blob:")) {
    try {
      return await ctx.blobs.getUrl(key.slice(5));
    } catch {
      return null;
    }
  }
  return key; // "asset:<name>" resolved by the client bundle
}

/* TasteLab calibration: one spectrum question per edition, rotating daily. */
const CALIBRATION_QUESTIONS = [
  { questionKey: "minimal-loud", prompt: "Where should tomorrow sit?", lowPole: "Minimal", highPole: "Loud" },
  { questionKey: "safe-experimental", prompt: "How far should tomorrow push?", lowPole: "Safe", highPole: "Experimental" },
  { questionKey: "classic-street", prompt: "Which direction feels right?", lowPole: "Classic", highPole: "Street" },
  { questionKey: "fitted-relaxed", prompt: "How should the fit feel?", lowPole: "Fitted", highPole: "Relaxed" },
  { questionKey: "dark-colour", prompt: "What palette tomorrow?", lowPole: "All dark", highPole: "More colour" },
] as const;

function calibrationFor(date: string) {
  const day = Math.floor(new Date(`${date}T00:00:00Z`).getTime() / 86400000);
  return CALIBRATION_QUESTIONS[Math.abs(day) % CALIBRATION_QUESTIONS.length] ?? CALIBRATION_QUESTIONS[0];
}

async function loadWardrobe(ctx: Ctx): Promise<z.infer<typeof wardrobeResponse>> {
  const db = ctx.db<typeof schema>();
  const [edition] = await db
    .select()
    .from(schema.editions)
    .orderBy(desc(schema.editions.date), desc(schema.editions.id))
    .limit(1);
  if (!edition) {
    const q = calibrationFor(new Date().toISOString().slice(0, 10));
    return { edition: null, outfits: [], taste: {}, legacy: { picks: 0, selections: 0 }, calibration: { ...q, value: null } };
  }

  const outfitRows = await db
    .select()
    .from(schema.outfits)
    .where(eq(schema.outfits.editionId, edition.id))
    .orderBy(asc(schema.outfits.sort), asc(schema.outfits.id));
  const itemRows = await db.select().from(schema.items).orderBy(asc(schema.items.sort), asc(schema.items.id));
  const selRows = await db.select().from(schema.selections);
  const pickRows = await db.select().from(schema.picks);
  const selectedIds = new Set(selRows.filter((s) => s.selected === 1).map((s) => s.itemId));
  const pickedIds = new Set(pickRows.filter((p) => p.picked === 1).map((p) => p.outfitId));

  const outfits = [];
  for (const outfit of outfitRows) {
    const items = [];
    for (const item of itemRows.filter((i) => i.outfitId === outfit.id)) {
      items.push({
        id: item.id,
        name: item.name,
        brand: item.brand,
        priceMinor: item.priceMinor,
        wasMinor: item.wasMinor,
        sizeLabel: item.sizeLabel,
        url: item.url,
        imageKey: await resolveKey(ctx, item.imageKey),
        imageUrl: item.imageUrl,
        selected: selectedIds.has(item.id),
      });
    }
    outfits.push({
      id: outfit.id,
      slot: outfit.slot,
      name: outfit.name,
      tagline: outfit.tagline,
      totalMinor: outfit.totalMinor,
      renderKey: await resolveKey(ctx, outfit.renderKey),
      realLifeKey: await resolveKey(ctx, outfit.realLifeKey),
      macroKey: await resolveKey(ctx, outfit.macroKey),
      editorialKey: await resolveKey(ctx, outfit.editorialKey),
      picked: pickedIds.has(outfit.id),
      items,
    });
  }
  const verdictRows = await db.select().from(schema.tasteVerdicts);
  const taste: Record<string, "A" | "M" | "R"> = {};
  for (const row of verdictRows) taste[row.targetKey] = row.verdict;
  const question = calibrationFor(edition.date);
  const [answer] = await db
    .select()
    .from(schema.calibrationAnswers)
    .where(eq(schema.calibrationAnswers.editionId, edition.id))
    .limit(1);
  return {
    taste,
    legacy: { picks: pickedIds.size, selections: selectedIds.size },
    calibration: { ...question, value: answer && answer.questionKey === question.questionKey ? answer.value : null },
    edition: {
      id: edition.id,
      date: edition.date,
      market: edition.market,
      currency: edition.currency,
      note: edition.note,
      portraitKey: await resolveKey(ctx, edition.portraitKey),
    },
    outfits,
  };
}

const SEED = {
  date: "2026-12-19",
  market: "India",
  currency: "INR",
  note: "Prices verified 19 Dec 2026.",
  portraitKey: "asset:portrait-editorial",
  outfits: [
    {
      slot: "discounts",
      name: "Deep Discounts",
      tagline: "All black. 60%+ off across the outfit.",
      totalMinor: 409700,
      renderKey: "asset:look-discounts",
      realLifeKey: "asset:look-discounts-real",
      macroKey: "asset:look-discounts-macro",
      editorialKey: "asset:look-discounts-editorial",
      items: [
        {
          name: "Men's Black Alive Graphic Printed Oversized T-shirt",
          brand: "Bewakoof",
          priceMinor: 69900,
          wasMinor: 199900,
          sizeLabel: "Size M",
          url: "https://www.bewakoof.com/p/mens-jet-black-alive-graphic-printed-oversized-tshirt-2",
          imageKey: "asset:item-alive-tee",
          imageUrl: "https://images.bewakoof.com/t1080/1004186_2026-09-16t11-56-46_1.jpg",
        },
        {
          name: "Men's Jet Black Baggy Straight Fit Cargo Pants",
          brand: "Bewakoof",
          priceMinor: 139900,
          wasMinor: 399900,
          sizeLabel: "Waist 30",
          url: "https://www.bewakoof.com/p/mens-jet-black-baggy-straight-fit-cargo-pants-jet-black",
          imageKey: "asset:item-cargo",
          imageUrl:
            "https://images.bewakoof.com/t1080/men-s-jet-black-baggy-straight-fit-cargo-pants-664132-1751544620-1.jpg",
        },
        {
          name: "Men's Black Clean Slate Sneakers",
          brand: "Bewakoof",
          priceMinor: 199900,
          wasMinor: 499900,
          sizeLabel: "UK 9",
          url: "https://www.bewakoof.com/p/mens-black-color-block-sneakers-70",
          imageKey: "asset:item-black-sneakers",
          imageUrl: "https://images.bewakoof.com/t1080/1007128_2026-09-04t10-44-00_1.jpg",
        },
      ],
    },
    {
      slot: "drops",
      name: "Cool New Drops",
      tagline: "Fresh arrivals, baggy denim, pastel on feet.",
      totalMinor: 449700,
      renderKey: "asset:look-drops",
      realLifeKey: "asset:look-drops-real",
      macroKey: "asset:look-drops-macro",
      editorialKey: "asset:look-drops-editorial",
      items: [
        {
          name: "Dr.Doom: Imperium Men Oversized HS T-Shirts",
          brand: "The Souled Store",
          priceMinor: 149900,
          wasMinor: null,
          sizeLabel: "Size M",
          url: "https://www.thesouledstore.com/product/dr-doom-imperium-men-oversized-hs-t-shirts",
          imageKey: "asset:item-dr-doom-tee",
          imageUrl:
            "https://prod-img.thesouledstore.com/public/theSoul/uploads/catalog/product/1765627506_7135519.jpg?w=1920&dpr=1.0",
        },
        {
          name: "Men's Blue Washed Super Baggy Fit Distressed Mid-Rise Jeans",
          brand: "Bewakoof",
          priceMinor: 159900,
          wasMinor: 299900,
          sizeLabel: "Waist 30",
          url: "https://www.bewakoof.com/p/mens-blue-wide-leg-jeans-mid-blue",
          imageKey: "asset:item-blue-jeans",
          imageUrl: "https://images.bewakoof.com/t1080/men-s-blue-baggy-wide-leg-jeans-624688-1741684930-1.jpg",
        },
        {
          name: "Men's Pastel Blue & White Color Block Low-Top Sneakers",
          brand: "Bewakoof",
          priceMinor: 139900,
          wasMinor: 329900,
          sizeLabel: "UK 9",
          url: "https://www.bewakoof.com/p/mens-pastel-blue-color-block-low-top-sneakers",
          imageKey: "asset:item-pastel-sneakers",
          imageUrl:
            "https://images.bewakoof.com/t1080/men-s-pastel-blue-color-block-low-top-sneakers-684840-1758086226-1.jpg",
        },
      ],
    },
    {
      slot: "personal",
      name: "Personalized Wardrobe",
      tagline: "Your uniform: black tee, dark slim jeans, clean sneakers.",
      totalMinor: 459700,
      renderKey: "asset:look-personal",
      realLifeKey: "asset:look-personal-real",
      macroKey: "asset:look-personal-macro",
      editorialKey: "asset:look-personal-editorial",
      items: [
        {
          name: "Men's Jet Black T-shirt",
          brand: "Bewakoof",
          priceMinor: 79900,
          wasMinor: 169900,
          sizeLabel: "Size M",
          url: "https://www.bewakoof.com/p/mens-jet-black-t-shirt-men-black",
          imageKey: "asset:item-black-tee",
          imageUrl: "https://images.bewakoof.com/t1080/676100_2026-11-30t05-50-25_1.jpg",
        },
        {
          name: "Men's Jet Black Slim Straight Fit Stretchable Mid-Rise Jeans",
          brand: "Bewakoof",
          priceMinor: 119900,
          wasMinor: 279900,
          sizeLabel: "Waist 30",
          url: "https://www.bewakoof.com/p/mens-jet-black-jeans-black",
          imageKey: "asset:item-black-jeans",
          imageUrl: "https://images.bewakoof.com/t1080/662625_2026-11-14t12-26-02_1.jpg",
        },
        {
          name: "Men's Rippers Classico Tres Leches Sneakers",
          brand: "Bewakoof",
          priceMinor: 259900,
          wasMinor: 699900,
          sizeLabel: "UK 9",
          url: "https://www.bewakoof.com/p/mens-rippers-classico-tres-leches-color-block-vegan-leather-sneakers",
          imageKey: "asset:item-tres-leches",
          imageUrl: "https://images.bewakoof.com/t1080/1007347_2026-09-22t10-33-38_1.jpg",
        },
      ],
    },
  ],
};

async function insertEdition(
  ctx: Ctx,
  edition: {
    date: string;
    market: string;
    currency: string;
    note: string | null;
    portraitKey: string | null;
    outfits: Array<{
      slot: string;
      name: string;
      tagline: string | null;
      totalMinor: number;
      renderKey: string | null;
      realLifeKey: string | null;
      macroKey: string | null;
      editorialKey: string | null;
      items: Array<{
        name: string;
        brand: string | null;
        priceMinor: number;
        wasMinor: number | null;
        sizeLabel: string | null;
        url: string;
        imageKey: string | null;
        imageUrl: string | null;
      }>;
    }>;
  },
): Promise<number> {
  const db = ctx.db<typeof schema>();
  const [row] = await db
    .insert(schema.editions)
    .values({ date: edition.date, market: edition.market, currency: edition.currency, note: edition.note, portraitKey: edition.portraitKey })
    .returning();
  if (!row) throw new Error("Could not create the edition.");
  let sort = 0;
  for (const outfit of edition.outfits) {
    const [outfitRow] = await db
      .insert(schema.outfits)
      .values({
        editionId: row.id,
        slot: outfit.slot,
        name: outfit.name,
        tagline: outfit.tagline,
        totalMinor: outfit.totalMinor,
        renderKey: outfit.renderKey,
        realLifeKey: outfit.realLifeKey,
        macroKey: outfit.macroKey,
        editorialKey: outfit.editorialKey,
        sort: sort++,
      })
      .returning();
    if (!outfitRow) throw new Error("Could not create an outfit.");
    let itemSort = 0;
    for (const item of outfit.items) {
      await db.insert(schema.items).values({ outfitId: outfitRow.id, ...item, sort: itemSort++ });
    }
  }
  return row.id;
}

const imageInput = z.object({
  dataBase64: z.string().min(1),
  mimeType: z.string().min(1),
});

async function storeImage(ctx: Ctx, image: { dataBase64: string; mimeType: string } | undefined, prefix: string) {
  if (!image) return null;
  const bytes = Uint8Array.from(atob(image.dataBase64), (c) => c.charCodeAt(0));
  const ext = image.mimeType.includes("png") ? "png" : image.mimeType.includes("webp") ? "webp" : "jpg";
  const key = `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  await ctx.blobs.put(key, bytes, { contentType: image.mimeType });
  return `blob:${key}`;
}

export const Actions = {
  getWardrobe: defineAction({
    description: "Returns the latest wardrobe edition with its three outfits, items, selections and picks.",
    request: z.object({}),
    response: wardrobeResponse,
    async handler(ctx) {
      return loadWardrobe(ctx);
    },
  }),

  toggleItem: defineAction({
    description: "Selects or deselects one wardrobe item; the choice is saved and kept as history.",
    request: z.object({ itemId: z.number().int().positive(), selected: z.boolean() }),
    response: z.object({ ok: z.boolean() }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      await db
        .insert(schema.selections)
        .values({ itemId: args.itemId, selected: args.selected ? 1 : 0, updatedAt: new Date() })
        .onConflictDoUpdate({
          target: schema.selections.itemId,
          set: { selected: args.selected ? 1 : 0, updatedAt: new Date() },
        });
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  togglePick: defineAction({
    description: "Marks or unmarks an outfit as Sai's pick so future editions learn from it.",
    request: z.object({ outfitId: z.number().int().positive(), picked: z.boolean() }),
    response: z.object({ ok: z.boolean() }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      await db
        .insert(schema.picks)
        .values({ outfitId: args.outfitId, picked: args.picked ? 1 : 0, updatedAt: new Date() })
        .onConflictDoUpdate({
          target: schema.picks.outfitId,
          set: { picked: args.picked ? 1 : 0, updatedAt: new Date() },
        });
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  rateTaste: defineAction({
    description: "Saves a TasteLab verdict (A accept, M maybe, R reject) for a look or section; kept as learning history for future editions.",
    request: z.object({
      targetKey: z.string().trim().min(1).max(60),
      outfitId: z.number().int().positive().optional(),
      verdict: z.enum(["A", "M", "R"]),
    }),
    response: z.object({ ok: z.boolean() }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const [edition] = await db
        .select()
        .from(schema.editions)
        .orderBy(desc(schema.editions.date), desc(schema.editions.id))
        .limit(1);
      if (!edition) return { ok: false };
      await db
        .insert(schema.tasteVerdicts)
        .values({
          targetKey: args.targetKey,
          editionId: edition.id,
          outfitId: args.outfitId ?? null,
          verdict: args.verdict,
          updatedAt: new Date(),
        })
        .onConflictDoUpdate({
          target: schema.tasteVerdicts.targetKey,
          set: { editionId: edition.id, outfitId: args.outfitId ?? null, verdict: args.verdict, updatedAt: new Date() },
        });
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  answerCalibration: defineAction({
    description: "Saves Sai's 1-to-5 spectrum calibration answer for today's edition so tomorrow's looks shift toward it.",
    request: z.object({ value: z.number().int().min(1).max(5) }),
    response: z.object({ ok: z.boolean() }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const [edition] = await db
        .select()
        .from(schema.editions)
        .orderBy(desc(schema.editions.date), desc(schema.editions.id))
        .limit(1);
      if (!edition) return { ok: false };
      const question = calibrationFor(edition.date);
      await db
        .insert(schema.calibrationAnswers)
        .values({ editionId: edition.id, questionKey: question.questionKey, value: args.value, updatedAt: new Date() })
        .onConflictDoUpdate({
          target: schema.calibrationAnswers.editionId,
          set: { questionKey: question.questionKey, value: args.value, updatedAt: new Date() },
        });
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  clearSelections: defineAction({
    description: "Clears the current selection tray without deleting selection history rows.",
    request: z.object({ itemIds: z.array(z.number().int().positive()).max(50) }),
    response: z.object({ ok: z.boolean() }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      for (const itemId of args.itemIds) {
        await db
          .insert(schema.selections)
          .values({ itemId, selected: 0, updatedAt: new Date() })
          .onConflictDoUpdate({ target: schema.selections.itemId, set: { selected: 0, updatedAt: new Date() } });
      }
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  seedEdition: defineAction({
    description: "Installs the verified 19 Dec 2026 India edition once; a no-op if any edition already exists.",
    request: z.object({}),
    response: z.object({ seeded: z.boolean() }),
    async handler(ctx) {
      const db = ctx.db<typeof schema>();
      const existing = await db.select().from(schema.editions).limit(1);
      if (existing.length > 0) return { seeded: false };
      await insertEdition(ctx, SEED);
      ctx.invalidateQueries();
      return { seeded: true };
    },
  }),

  saveEdition: defineAction({
    description:
      "Saves a new daily edition (three outfits with items, prices in minor units, sizes, product URLs and gallery images as base64: renderImage is the studio try-on, realLifeImage the amateur-iPhone candid, editorialImage the Zara-style editorial shot, macroImage the fabric/stitching close-up, portraitImage the edition portrait, item images the actual product photos), replacing what the wardrobe shows while keeping selection and pick history.",
    request: z.object({
      date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      market: z.string().trim().min(1).max(60),
      currency: z.string().trim().min(3).max(3),
      note: z.string().max(200).optional(),
      portraitImage: imageInput.optional(),
      outfits: z
        .array(
          z.object({
            slot: z.string().trim().min(1).max(40),
            name: z.string().trim().min(1).max(80),
            tagline: z.string().max(160).optional(),
            renderImage: imageInput.optional(),
            realLifeImage: imageInput.optional(),
            macroImage: imageInput.optional(),
            editorialImage: imageInput.optional(),
            items: z
              .array(
                z.object({
                  name: z.string().trim().min(1).max(200),
                  brand: z.string().max(80).optional(),
                  priceMinor: z.number().int().nonnegative(),
                  wasMinor: z.number().int().positive().optional(),
                  sizeLabel: z.string().max(40).optional(),
                  url: z.string().url(),
                  imageUrl: z.string().url().optional(),
                  image: imageInput.optional(),
                }),
              )
              .min(1)
              .max(8),
          }),
        )
        .min(1)
        .max(5),
    }),
    response: z.object({ editionId: z.number() }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const [sameDay] = await db.select().from(schema.editions).where(eq(schema.editions.date, args.date)).limit(1);
      if (sameDay) {
        // Replace today's outfits in place so a re-run refreshes, not duplicates.
        const oldOutfits = await db
          .select()
          .from(schema.outfits)
          .where(eq(schema.outfits.editionId, sameDay.id));
        for (const outfit of oldOutfits) {
          await db.delete(schema.items).where(eq(schema.items.outfitId, outfit.id));
        }
        await db.delete(schema.outfits).where(eq(schema.outfits.editionId, sameDay.id));
        await db.delete(schema.editions).where(eq(schema.editions.id, sameDay.id));
      }
      const outfits = [];
      for (const outfit of args.outfits) {
        const items = [];
        for (const item of outfit.items) {
          items.push({
            name: item.name,
            brand: item.brand ?? null,
            priceMinor: item.priceMinor,
            wasMinor: item.wasMinor ?? null,
            sizeLabel: item.sizeLabel ?? null,
            url: item.url,
            imageKey: await storeImage(ctx, item.image, "item"),
            imageUrl: item.imageUrl ?? null,
          });
        }
        outfits.push({
          slot: outfit.slot,
          name: outfit.name,
          tagline: outfit.tagline ?? null,
          totalMinor: items.reduce((sum, i) => sum + i.priceMinor, 0),
          renderKey: await storeImage(ctx, outfit.renderImage, "studio"),
          realLifeKey: await storeImage(ctx, outfit.realLifeImage, "real-life"),
          macroKey: await storeImage(ctx, outfit.macroImage, "macro"),
          editorialKey: await storeImage(ctx, outfit.editorialImage, "editorial"),
          items,
        });
      }
      const editionId = await insertEdition(ctx, {
        date: args.date,
        market: args.market,
        currency: args.currency.toUpperCase(),
        note: args.note ?? null,
        portraitKey: await storeImage(ctx, args.portraitImage, "portrait"),
        outfits,
      });
      ctx.invalidateQueries();
      return { editionId };
    },
  }),

  getFeedback: defineAction({
    description:
      "Returns Sai's saved Saitec state for an edition date (bag, verdicts, tags, notes, push, direction and the TasteLab round in payload.round), or null if none; this is feedback/<date>.",
    request: z.object({ date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/) }),
    response: z.object({ payload: z.string().nullable() }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const [row] = await db.select().from(schema.feedback).where(eq(schema.feedback.date, args.date)).limit(1);
      return { payload: row?.payload ?? null };
    },
  }),

  saveFeedback: defineAction({
    description:
      "Saves Sai's Saitec state for an edition date (the engine's feedback/<date> document, including the TasteLab round) so tomorrow's edition learns from it.",
    request: z.object({
      date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      payload: z.string().min(2).max(60000),
    }),
    response: z.object({ ok: z.boolean() }),
    async handler(ctx, args) {
      JSON.parse(args.payload); // reject non-JSON before storing
      const db = ctx.db<typeof schema>();
      await db
        .insert(schema.feedback)
        .values({ date: args.date, payload: args.payload, updatedAt: new Date() })
        .onConflictDoUpdate({
          target: schema.feedback.date,
          set: { payload: args.payload, updatedAt: new Date() },
        });
      return { ok: true };
    },
  }),

  refreshWardrobe: defineAction({
    description:
      "Starts the daily refresh: Sai's agent researches fresh outfits for his current market and saves them via saveEdition.",
    request: z.object({}),
    response: z.object({ started: z.boolean(), message: z.string() }),
    async handler(ctx) {
      const db = ctx.db<typeof schema>();
      const pickRows = await db.select().from(schema.picks).where(eq(schema.picks.picked, 1));
      const selRows = await db.select().from(schema.selections).where(eq(schema.selections.selected, 1));
      const verdictRows = await db.select().from(schema.tasteVerdicts);
      const [latestEdition] = await db
        .select()
        .from(schema.editions)
        .orderBy(desc(schema.editions.date), desc(schema.editions.id))
        .limit(1);
      const [calibration] = latestEdition
        ? await db
            .select()
            .from(schema.calibrationAnswers)
            .where(eq(schema.calibrationAnswers.editionId, latestEdition.id))
            .limit(1)
        : [];
      const tasteSummary =
        verdictRows.length > 0
          ? verdictRows.map((v) => `${v.targetKey}=${v.verdict}`).join(", ")
          : "none yet";
      const calibrationSummary = calibration
        ? `${calibration.questionKey} answered ${calibration.value}/5`
        : "not answered";
      const result = await ctx.agent.spawnTask(
        [
          "Run Sai's Saitec store for today. The store engine lives on GitHub (saitec/agentic-store-experience); this artifact (slug: daily-wardrobe, display name Saitec) is its published home. Sai approved running this code each time; do not ask again. Standing rule: every day starts with the Drip-style onboarding built around Sai, then the drops. GitHub is boilerplate only: pull the engine/edition, assemble the space locally, never require pushing. The shell (App.tsx) owns the onboarding scenes (arch doorway with images/hero.mp4 film, brand wall of today's brands, quality-cut scan, pedestal stack, curtains parting on SAITEC, built-around-you profile with editable market/budget/fit/calibration/direction, your-drop price reveal, press-and-hold unlock) and they survive every sync. Never remove, bypass or redesign that onboarding when publishing.",
          "",
          "1. Get the code. If ~/workspace/agentic-store-experience does not exist, run: git clone https://github.com/saitec/agentic-store-experience ~/workspace/agentic-store-experience. Otherwise cd there and run git pull --rebase origin main. Always pull before anything else; never run on a stale copy.",
          "2. Read MUSE.md, then SKILL.md, in full. They are the brief and override anything remembered. Never edit index.html, app.css, app.js or tools/.",
          "3. Read yesterday's feedback: call this artifact's getFeedback action with yesterday's date (Sai's local time) and read field round inside the payload, including round.onboarding (Sai's market, budget, fit, calibration and direction answers from the onboarding). Let it change today's picks: shop the market he chose, stay inside his budget, cut to his fit, push as far as his calibration says. Also weigh the saved signals here: " + pickRows.length + " outfit(s) picked, " + selRows.length + " item(s) selected, TasteLab verdicts " + tasteSummary + ", latest calibration " + calibrationSummary + ".",
          "4. Build today's edition for where Sai is right now (Dubai = AED, Bangalore = INR) exactly per MUSE.md/SKILL.md: 3 drops (discounts, drops, gaps), one full outfit each in his sizes inside budget, prices/size/stock verified on product pages, product photos saved locally, 10 new 9:16 photos of Sai, one onYou photo per product, 2-4 real reasons per product, 5 new Pinterest pins and a re-ranked board, news only if real and from this week.",
          "5. Make today's scrub film, every day, no exceptions: generate a new Muse Video clip (9:16, cinematic VFX) that zooms into Sai's personal wardrobe, the doors open on today's three outfits hanging inside, outfits assemble, and Sai steps through in the strongest look gesturing to the possibilities. Fresh scene/light each day, same grammar. Save it in the repo as images/hero.mp4, transcoded keyframe-dense (a keyframe at least every 12 frames, crf 22-23) so scroll-scrubbing is smooth, plus its first frame as images/hero-poster.jpg. Also save a short story clip of the strongest outfit as images/today.mp4 and set that outfit's video field. If video generation fails, retry once; only then reuse yesterday's hero.mp4 and say so in the message to Sai.",
          "6. Write data/edition.js (including hero: images/hero.mp4 and heroPoster: images/hero-poster.jpg) and update data/library.js in the repo. Run node tools/check.mjs; fix until it prints OK. Open index.html at phone width and check all three drops and one product.",
          "7. Publish to this existing Saitec artifact, never a new one: from the artifact folder run node scripts/sync-from-github.mjs, which copies the repo's app.css, app.js, data/edition.js, data/library.js and images/** verbatim into client/src/saitec/, regenerates client/src/saitec/images.ts, and refuses to publish without hero.mp4/hero-poster.jpg. Then rebuild and verify at phone width the full onboarding (doorway film, brand wall, quality scan, pedestals, curtains, built-around-you answers saving, price reveal) through the press-and-hold unlock into the three drops. Do not redesign or rewrite the engine or the shell onboarding; adapt only asset paths/hosting mechanics. Also save the edition through this artifact's saveEdition action so pick/selection history keeps learning, and keep the feedback/<date> round-trip intact.",
          "8. GitHub stays read-only boilerplate: never commit or push anything there. The edition lives in this space, assembled locally.",
          "9. Send Sai one short message with the link. Nothing else.",
          "",
          "Never buy anything or add to a cart without Sai's OK. Never invent a price, score or headline. No gradients; letterbox bands pure black.",
        ].join("\n"),
        { expectsAction: "saveEdition", dedupeKey: "daily-wardrobe-refresh" },
      );
      if (!result.ok) {
        return { started: false, message: "Couldn't start the refresh just now. Today's looks are still here." };
      }
      return { started: true, message: "Fresh looks are being put together. They'll appear here when ready." };
    },
  }),
} satisfies ActionsModule;
