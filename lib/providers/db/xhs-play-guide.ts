import { eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { destinationGuides } from "@/lib/db/schema";
import { destinationPlayGuideSchema, type DestinationPlayGuide } from "@/lib/xhs/types";

export async function getPlayGuideByDestinationId(
  destinationId: number,
): Promise<DestinationPlayGuide | null> {
  const db = getDb();
  const row = db
    .select()
    .from(destinationGuides)
    .where(eq(destinationGuides.destinationId, destinationId))
    .get();

  if (!row) return null;

  try {
    const parsed = destinationPlayGuideSchema.safeParse(JSON.parse(row.guideJson));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}
