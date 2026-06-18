import { eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { providerCache } from "@/lib/db/schema";
import type { DrivingRoute, LatLng, RouteProvider, WeatherForecast, WeatherProvider } from "./types";

export const ROUTE_CACHE_TTL_MS = 30 * 60 * 1000;
export const WEATHER_CACHE_TTL_MS = 60 * 60 * 1000;

export function buildRouteCacheKey(origin: LatLng, dest: LatLng): string {
  return `route:${origin.lng.toFixed(4)},${origin.lat.toFixed(4)}->${dest.lng.toFixed(4)},${dest.lat.toFixed(4)}`;
}

export function buildWeatherCacheKey(lat: number, lng: number, date: string): string {
  return `weather:${lng.toFixed(4)},${lat.toFixed(4)}:${date}`;
}

export function getCached<T>(cacheKey: string): T | null {
  const db = getDb();
  const row = db.select().from(providerCache).where(eq(providerCache.cacheKey, cacheKey)).get();
  if (!row) return null;
  if (new Date(row.expiresAt).getTime() <= Date.now()) {
    db.delete(providerCache).where(eq(providerCache.cacheKey, cacheKey)).run();
    return null;
  }
  try {
    return JSON.parse(row.payload) as T;
  } catch {
    return null;
  }
}

export function setCached<T>(cacheKey: string, payload: T, ttlMs: number): void {
  const db = getDb();
  const expiresAt = new Date(Date.now() + ttlMs).toISOString();
  db.insert(providerCache)
    .values({ cacheKey, payload: JSON.stringify(payload), expiresAt })
    .onConflictDoUpdate({
      target: providerCache.cacheKey,
      set: { payload: JSON.stringify(payload), expiresAt },
    })
    .run();
}

export class CachedWeatherProvider implements WeatherProvider {
  constructor(
    private inner: WeatherProvider,
    private ttlMs = WEATHER_CACHE_TTL_MS,
  ) {}

  async getForecast(lat: number, lng: number, date: string, seedKey?: number): Promise<WeatherForecast> {
    const cacheKey = buildWeatherCacheKey(lat, lng, date);
    const cached = getCached<WeatherForecast>(cacheKey);
    if (cached && !cached.isMock) return cached;

    const result = await this.inner.getForecast(lat, lng, date, seedKey);
    if (!result.isMock) {
      setCached(cacheKey, result, this.ttlMs);
    }
    return result;
  }
}

export class CachedRouteProvider implements RouteProvider {
  constructor(
    private inner: RouteProvider,
    private ttlMs = ROUTE_CACHE_TTL_MS,
  ) {}

  async getDrivingRoute(
    origin: LatLng,
    dest: LatLng,
    fallback?: { distanceKm: number; durationMinutes: number },
  ): Promise<DrivingRoute> {
    const cacheKey = buildRouteCacheKey(origin, dest);
    const cached = getCached<DrivingRoute>(cacheKey);
    if (cached) return cached;

    const result = await this.inner.getDrivingRoute(origin, dest, fallback);
    if (!result.isMock) {
      setCached(cacheKey, result, this.ttlMs);
    }
    return result;
  }
}
