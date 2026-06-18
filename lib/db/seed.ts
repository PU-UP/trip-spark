import { count } from "drizzle-orm";
import { createRequire } from "module";
import type { drizzle } from "drizzle-orm/better-sqlite3";
import * as schema from "./schema";

type Db = ReturnType<typeof drizzle<typeof schema>>;

const require = createRequire(import.meta.url);

function loadSeedRows() {
  const { DESTINATION_CONTENT, contentToRow } = require("./destinations-content") as typeof import("./destinations-content");
  return DESTINATION_CONTENT.map((item) => contentToRow(item));
}

export function seedIfEmpty(db: Db) {
  const [result] = db.select({ value: count() }).from(schema.destinations).all();
  if (result && result.value > 0) return;

  for (const dest of loadSeedRows()) {
    db.insert(schema.destinations).values(dest).run();
  }
}

export async function runSeed() {
  const { getDb } = await import("./index");
  const db = getDb();
  const [result] = db.select({ value: count() }).from(schema.destinations).all();
  if (result && result.value > 0) {
    console.log("Database already seeded, skipping.");
    return;
  }
  const rows = loadSeedRows();
  for (const dest of rows) {
    db.insert(schema.destinations).values(dest).run();
  }
  console.log(`Seeded ${rows.length} destinations.`);
}

const entry = process.argv[1]?.replace(/\\/g, "/") ?? "";
if (entry.endsWith("lib/db/seed.ts") || entry.endsWith("/seed.ts")) {
  runSeed().catch(console.error);
}
