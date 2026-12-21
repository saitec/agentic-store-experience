// The two actions the Saitec store needs: read and write feedback/<date>.
// If the live space has other actions, keep them; these two must exist as written.
import { defineAction, z, type ActionsModule } from "@hatch/space-sdk";
import { eq } from "drizzle-orm";
import * as schema from "./schema";

const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

export const Actions = {
  getFeedback: defineAction({
    description: "Returns the Saitec feedback/<date> document as a JSON string (context, reshop, notes, skipped, order, muse), or null if none.",
    request: z.object({ date }),
    response: z.object({ payload: z.string().nullable() }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const [row] = await db.select().from(schema.feedback).where(eq(schema.feedback.date, args.date)).limit(1);
      return { payload: row?.payload ?? null };
    },
  }),

  saveFeedback: defineAction({
    description: "Saves the whole Saitec feedback/<date> document. Read it first and keep every field you are not changing.",
    request: z.object({ date, payload: z.string().min(2).max(60000) }),
    response: z.object({ ok: z.boolean() }),
    async handler(ctx, args) {
      JSON.parse(args.payload); // reject non-JSON before storing
      const db = ctx.db<typeof schema>();
      await db
        .insert(schema.feedback)
        .values({ date: args.date, payload: args.payload, updatedAt: new Date() })
        .onConflictDoUpdate({ target: schema.feedback.date, set: { payload: args.payload, updatedAt: new Date() } });
      return { ok: true };
    },
  }),
} satisfies ActionsModule;
