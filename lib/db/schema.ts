import { sqliteTable, text, integer, real } from "drizzle-orm/sqlite-core";

export const destinations = sqliteTable("destinations", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  region: text("region").notNull(),
  description: text("description").notNull(),
  lat: real("lat").notNull(),
  lng: real("lng").notNull(),
  driveMinutes: integer("drive_minutes").notNull(),
  distanceKm: integer("distance_km").notNull(),
  tags: text("tags").notNull().default("[]"),
  budgetLevel: integer("budget_level").notNull().default(2),
  rainFriendly: integer("rain_friendly").notNull().default(0),
  bestMonths: text("best_months").notNull().default("[]"),
  xhsLinks: text("xhs_links").notNull().default("[]"),
  coverImage: text("cover_image"),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});

export const providerCache = sqliteTable("provider_cache", {
  cacheKey: text("cache_key").primaryKey(),
  payload: text("payload").notNull(),
  expiresAt: text("expires_at").notNull(),
});

export const destinationGuides = sqliteTable("destination_guides", {
  destinationId: integer("destination_id").primaryKey(),
  destinationName: text("destination_name").notNull(),
  guideJson: text("guide_json").notNull(),
  version: integer("version").notNull().default(1),
  updatedAt: text("updated_at").notNull(),
});

export const recommendationLogs = sqliteTable("recommendation_logs", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  preferencesJson: text("preferences_json").notNull(),
  resultsJson: text("results_json").notNull(),
  createdAt: text("created_at").notNull(),
});

export type Destination = typeof destinations.$inferSelect;
export type NewDestination = typeof destinations.$inferInsert;

export type XhsLink = {
  title: string;
  url: string;
  summary?: string;
};

export type DestinationInput = {
  name: string;
  region: string;
  description: string;
  lat: number;
  lng: number;
  driveMinutes: number;
  distanceKm: number;
  tags: string[];
  budgetLevel: number;
  rainFriendly: boolean;
  bestMonths: number[];
  xhsLinks: XhsLink[];
  coverImage?: string | null;
};

export function rowToDestination(row: Destination): DestinationInput & { id: number; createdAt: string; updatedAt: string } {
  return {
    id: row.id,
    name: row.name,
    region: row.region,
    description: row.description,
    lat: row.lat,
    lng: row.lng,
    driveMinutes: row.driveMinutes,
    distanceKm: row.distanceKm,
    tags: JSON.parse(row.tags) as string[],
    budgetLevel: row.budgetLevel,
    rainFriendly: row.rainFriendly === 1,
    bestMonths: JSON.parse(row.bestMonths) as number[],
    xhsLinks: JSON.parse(row.xhsLinks) as XhsLink[],
    coverImage: row.coverImage,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}
