import type Database from "better-sqlite3";

export function runMigrations(sqlite: Database.Database) {
  sqlite.exec(`
    CREATE TABLE IF NOT EXISTS destinations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      region TEXT NOT NULL,
      description TEXT NOT NULL,
      lat REAL NOT NULL,
      lng REAL NOT NULL,
      drive_minutes INTEGER NOT NULL,
      distance_km INTEGER NOT NULL,
      tags TEXT NOT NULL DEFAULT '[]',
      budget_level INTEGER NOT NULL DEFAULT 2,
      rain_friendly INTEGER NOT NULL DEFAULT 0,
      best_months TEXT NOT NULL DEFAULT '[]',
      xhs_links TEXT NOT NULL DEFAULT '[]',
      cover_image TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS recommendation_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      preferences_json TEXT NOT NULL,
      results_json TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS provider_cache (
      cache_key TEXT PRIMARY KEY,
      payload TEXT NOT NULL,
      expires_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS destination_guides (
      destination_id INTEGER PRIMARY KEY,
      destination_name TEXT NOT NULL,
      guide_json TEXT NOT NULL,
      version INTEGER NOT NULL DEFAULT 1,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (destination_id) REFERENCES destinations(id) ON DELETE CASCADE
    );
  `);
}
