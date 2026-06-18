import { eq } from "drizzle-orm";
import { getDb } from "./index";
import { destinations } from "./schema";
import { DESTINATION_CONTENT } from "./destinations-content";
import { resolveCoverImageUrl } from "@/lib/destinations/cover-image";

/**
 * 为所有目的地解析 Wikimedia 相关封面并写入数据库
 */
export async function runCoverImageUpdate() {
  const db = getDb();
  let updated = 0;
  let skipped = 0;
  let failed = 0;

  const rows = db.select().from(destinations).all();
  const namesInDb = new Set(rows.map((r) => r.name));

  for (const row of rows) {
    const url = await resolveCoverImageUrl(row.name, row.region);
    if (url) {
      db.update(destinations)
        .set({ coverImage: url, updatedAt: new Date().toISOString() })
        .where(eq(destinations.id, row.id))
        .run();
      console.log(`✓ ${row.name}`);
      updated++;
    } else {
      console.warn(`✗ ${row.name} — 未找到合适图片`);
      failed++;
    }
  }

  for (const item of DESTINATION_CONTENT) {
    if (namesInDb.has(item.name)) continue;
    skipped++;
  }

  console.log(`Cover sync done: ${updated} updated, ${failed} not found, ${skipped} skipped.`);
}

const entry = process.argv[1]?.replace(/\\/g, "/") ?? "";
if (entry.endsWith("lib/db/cover-content.ts") || entry.endsWith("/cover-content.ts")) {
  runCoverImageUpdate().catch(console.error);
}
