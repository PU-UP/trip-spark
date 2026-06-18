import { eq } from "drizzle-orm";
import { getDb } from "./index";
import { destinations } from "./schema";
import { DESTINATION_CONTENT } from "./destinations-content";

/**
 * 按 name 增量更新内容字段：coverImage、xhsLinks、description
 * 不存在则插入完整记录；不覆盖用户可能修改的坐标/时长等（除非 --force）
 */
export async function runContentUpdate(force = false) {
  const db = getDb();
  const now = new Date().toISOString();
  let inserted = 0;
  let updated = 0;

  for (const item of DESTINATION_CONTENT) {
    const existing = db.select().from(destinations).where(eq(destinations.name, item.name)).get();

    if (!existing) {
      db.insert(destinations)
        .values({
          name: item.name,
          region: item.region,
          description: item.description,
          lat: item.lat,
          lng: item.lng,
          driveMinutes: item.driveMinutes,
          distanceKm: item.distanceKm,
          tags: JSON.stringify(item.tags),
          budgetLevel: item.budgetLevel,
          rainFriendly: item.rainFriendly ? 1 : 0,
          bestMonths: JSON.stringify(item.bestMonths),
          xhsLinks: JSON.stringify(item.xhsLinks),
          coverImage: item.coverImage,
          createdAt: now,
          updatedAt: now,
        })
        .run();
      inserted++;
      continue;
    }

    if (force) {
      db.update(destinations)
        .set({
          region: item.region,
          description: item.description,
          lat: item.lat,
          lng: item.lng,
          driveMinutes: item.driveMinutes,
          distanceKm: item.distanceKm,
          tags: JSON.stringify(item.tags),
          budgetLevel: item.budgetLevel,
          rainFriendly: item.rainFriendly ? 1 : 0,
          bestMonths: JSON.stringify(item.bestMonths),
          xhsLinks: JSON.stringify(item.xhsLinks),
          coverImage: item.coverImage,
          updatedAt: now,
        })
        .where(eq(destinations.id, existing.id))
        .run();
    } else {
      const patch: Record<string, unknown> = {
        description: item.description,
        tags: JSON.stringify(item.tags),
        xhsLinks: JSON.stringify(item.xhsLinks),
        updatedAt: now,
      };
      if (item.coverImage) patch.coverImage = item.coverImage;
      db.update(destinations)
        .set(patch)
        .where(eq(destinations.id, existing.id))
        .run();
    }
    updated++;
  }

  console.log(`Content sync done: ${inserted} inserted, ${updated} updated (force=${force}).`);
}

const force = process.argv.includes("--force");
const entry = process.argv[1]?.replace(/\\/g, "/") ?? "";
if (entry.endsWith("lib/db/content.ts") || entry.endsWith("/content.ts")) {
  runContentUpdate(force).catch(console.error);
}
