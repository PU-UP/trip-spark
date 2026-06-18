import Database from "better-sqlite3";
import fs from "fs";
import path from "path";

const DATA_DIR = path.join(process.cwd(), "data");
const RUNTIME_DB = path.join(DATA_DIR, "trip-spark.db");
const EXAMPLE_DIR = path.join(DATA_DIR, "example");
const EXAMPLE_DB = path.join(EXAMPLE_DIR, "trip-spark.db");

async function backupDatabase(sourcePath: string, destPath: string) {
  const source = new Database(sourcePath, { readonly: true });
  try {
    await source.backup(destPath);
  } finally {
    source.close();
  }
}

function stripEphemeralTables(dbPath: string) {
  const db = new Database(dbPath);
  db.exec(`
    DELETE FROM provider_cache;
    DELETE FROM recommendation_logs;
    VACUUM;
  `);
  db.close();
}

function removeRuntimeArtifacts() {
  for (const suffix of ["", "-wal", "-shm", "-journal"]) {
    const target = suffix === "" ? RUNTIME_DB : `${RUNTIME_DB}${suffix}`;
    if (fs.existsSync(target)) fs.unlinkSync(target);
  }
}

export async function exportExampleDatabase() {
  if (!fs.existsSync(RUNTIME_DB)) {
    console.error(`Runtime database not found: ${RUNTIME_DB}`);
    console.error("Run npm run dev or npm run db:seed first.");
    process.exit(1);
  }

  fs.mkdirSync(EXAMPLE_DIR, { recursive: true });
  if (fs.existsSync(EXAMPLE_DB)) fs.unlinkSync(EXAMPLE_DB);

  await backupDatabase(RUNTIME_DB, EXAMPLE_DB);
  stripEphemeralTables(EXAMPLE_DB);

  const stats = fs.statSync(EXAMPLE_DB);
  console.log(`Exported example database to data/example/trip-spark.db (${Math.round(stats.size / 1024)} KB)`);
}

export function importExampleDatabase() {
  if (!fs.existsSync(EXAMPLE_DB)) {
    console.error(`Example database not found: ${EXAMPLE_DB}`);
    process.exit(1);
  }

  fs.mkdirSync(DATA_DIR, { recursive: true });
  removeRuntimeArtifacts();
  fs.copyFileSync(EXAMPLE_DB, RUNTIME_DB);

  console.log("Imported data/example/trip-spark.db -> data/trip-spark.db");
}

const command = process.argv[2];
if (command === "export") {
  exportExampleDatabase().catch((err) => {
    console.error(err);
    process.exit(1);
  });
} else if (command === "import") {
  importExampleDatabase();
} else if (process.argv[1]?.includes("db-example")) {
  console.error("Usage: tsx scripts/db-example.ts <export|import>");
  process.exit(1);
}
