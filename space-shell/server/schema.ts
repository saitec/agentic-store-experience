import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

/* One row per edition date: the store's feedback/<date> document, as JSON.
   The page writes Sai's fields; Muse writes `muse` (MUSE.md, section 4). */
export const feedback = sqliteTable("feedback", {
  date: text("date").primaryKey(),
  payload: text("payload").notNull(),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
});
