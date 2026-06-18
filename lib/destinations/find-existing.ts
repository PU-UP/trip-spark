import { getDb } from "@/lib/db";
import { destinations, rowToDestination } from "@/lib/db/schema";

function normalizeName(name: string): string {
  return name.trim().toLowerCase().replace(/\s+/g, "");
}

/** 按关键词或综合后的标准名称匹配已有目的地 */
export function findExistingDestination(
  keyword: string,
  resolvedName?: string,
): (ReturnType<typeof rowToDestination>) | null {
  const db = getDb();
  const rows = db.select().from(destinations).all().map(rowToDestination);
  const keyNorm = normalizeName(keyword);
  const nameNorm = resolvedName ? normalizeName(resolvedName) : keyNorm;

  const exact = rows.find(
    (row) => normalizeName(row.name) === nameNorm || normalizeName(row.name) === keyNorm,
  );
  if (exact) return exact;

  if (keyNorm.length >= 2) {
    const fuzzy = rows.find((row) => {
      const rowNorm = normalizeName(row.name);
      return rowNorm.includes(keyNorm) || keyNorm.includes(rowNorm);
    });
    if (fuzzy) return fuzzy;
  }

  return null;
}
