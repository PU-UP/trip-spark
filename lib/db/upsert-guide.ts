import { eq } from "drizzle-orm";
import type { getDb } from "@/lib/db";
import { destinationGuides } from "@/lib/db/schema";
import type { DestinationPlayGuide } from "@/lib/xhs/types";

type Db = ReturnType<typeof getDb>;

export function upsertDestinationGuide(
  db: Db,
  destinationId: number,
  playGuide: DestinationPlayGuide,
) {
  const now = new Date().toISOString();
  const existing = db
    .select()
    .from(destinationGuides)
    .where(eq(destinationGuides.destinationId, destinationId))
    .get();

  if (existing) {
    db.update(destinationGuides)
      .set({
        destinationName: playGuide.destinationName,
        guideJson: JSON.stringify(playGuide),
        version: playGuide.version,
        updatedAt: now,
      })
      .where(eq(destinationGuides.destinationId, destinationId))
      .run();
    return;
  }

  db.insert(destinationGuides)
    .values({
      destinationId,
      destinationName: playGuide.destinationName,
      guideJson: JSON.stringify(playGuide),
      version: playGuide.version,
      updatedAt: now,
    })
    .run();
}
