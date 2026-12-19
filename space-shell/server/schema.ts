import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const editions = sqliteTable("editions", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  date: text("date").notNull().unique(),
  market: text("market").notNull(),
  currency: text("currency").notNull(),
  note: text("note"),
  portraitKey: text("portrait_key"),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
});

export const outfits = sqliteTable("outfits", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  editionId: integer("edition_id").notNull(),
  slot: text("slot").notNull(),
  name: text("name").notNull(),
  tagline: text("tagline"),
  totalMinor: integer("total_minor").notNull(),
  // Gallery slots. "asset:<name>" for a bundled client asset, "blob:<key>"
  // for ctx.blobs. renderKey is the studio try-on; product images live on items.
  renderKey: text("render_key"),
  realLifeKey: text("real_life_key"),
  macroKey: text("macro_key"),
  editorialKey: text("editorial_key"),
  sort: integer("sort").notNull().default(0),
});

export const items = sqliteTable("items", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  outfitId: integer("outfit_id").notNull(),
  name: text("name").notNull(),
  brand: text("brand"),
  priceMinor: integer("price_minor").notNull(),
  wasMinor: integer("was_minor"),
  sizeLabel: text("size_label"),
  url: text("url").notNull(),
  imageKey: text("image_key"),
  imageUrl: text("image_url"),
  sort: integer("sort").notNull().default(0),
});

export const selections = sqliteTable("selections", {
  itemId: integer("item_id").primaryKey(),
  selected: integer("selected").notNull().default(0),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
});

export const picks = sqliteTable("picks", {
  outfitId: integer("outfit_id").primaryKey(),
  picked: integer("picked").notNull().default(0),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
});

/* TasteLab loop: A/M/R verdicts per look and section, keyed by target
   (e.g. "look:12", "section:pairs") so history survives across editions. */
export const tasteVerdicts = sqliteTable("taste_verdicts", {
  targetKey: text("target_key").primaryKey(),
  editionId: integer("edition_id").notNull(),
  outfitId: integer("outfit_id"),
  verdict: text("verdict", { enum: ["A", "M", "R"] }).notNull(),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
});

/* Saitec engine state per edition date: bag, verdicts, tags, notes, the
   1-5 push, direction, and the TasteLab round (payload.round). This is the
   artifact-database document the engine addresses as feedback/<date>. */
export const feedback = sqliteTable("feedback", {
  date: text("date").primaryKey(),
  payload: text("payload").notNull(),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
});

/* One spectrum calibration answer (1-5 between two poles) per edition. */
export const calibrationAnswers = sqliteTable("calibration_answers", {
  editionId: integer("edition_id").primaryKey(),
  questionKey: text("question_key").notNull(),
  value: integer("value").notNull(),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
});
