import { eq } from "drizzle-orm";
import { getDb } from "./index";
import { destinations, destinationGuides } from "./schema";
import { DESTINATION_GUIDE_CONTENT } from "./destination-guides-content";
import { destinationPlayGuideSchema } from "@/lib/xhs/types";

/**
 * 按 destination name 增量同步玩法攻略到 destination_guides 表
 */
export async function runGuideContentUpdate() {
  const db = getDb();
  let inserted = 0;
  let updated = 0;
  let skipped = 0;

  for (const guide of DESTINATION_GUIDE_CONTENT) {
    const parsed = destinationPlayGuideSchema.safeParse(guide);
    if (!parsed.success) {
      console.warn(`Skip invalid guide for ${guide.destinationName}:`, parsed.error.flatten());
      skipped++;
      continue;
    }

    const dest = db
      .select()
      .from(destinations)
      .where(eq(destinations.name, guide.destinationName))
      .get();

    if (!dest) {
      console.warn(`Destination not found: ${guide.destinationName}`);
      skipped++;
      continue;
    }

    const payload = parsed.data;
    const now = new Date().toISOString();
    const existing = db
      .select()
      .from(destinationGuides)
      .where(eq(destinationGuides.destinationId, dest.id))
      .get();

    if (existing) {
      db.update(destinationGuides)
        .set({
          destinationName: payload.destinationName,
          guideJson: JSON.stringify(payload),
          version: payload.version,
          updatedAt: now,
        })
        .where(eq(destinationGuides.destinationId, dest.id))
        .run();
      updated++;
    } else {
      db.insert(destinationGuides)
        .values({
          destinationId: dest.id,
          destinationName: payload.destinationName,
          guideJson: JSON.stringify(payload),
          version: payload.version,
          updatedAt: now,
        })
        .run();
      inserted++;
    }
  }

  console.log(`Guide sync done: ${inserted} inserted, ${updated} updated, ${skipped} skipped.`);
}

const entry = process.argv[1]?.replace(/\\/g, "/") ?? "";
if (entry.endsWith("lib/db/guide-content.ts") || entry.endsWith("/guide-content.ts")) {
  runGuideContentUpdate().catch(console.error);
}
