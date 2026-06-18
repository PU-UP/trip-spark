import type { DailyWeatherDay } from "./types";

const SHANGHAI_DAILY_KEY = "trip-spark-shanghai-daily-v1";
export const WEATHER_CLIENT_CACHE_TTL_MS = 60 * 60 * 1000;

type CachedDailyPayload = {
  cachedAt: number;
  location: { lat: number; lng: number; label: string };
  days: DailyWeatherDay[];
};

function readEntry<T>(key: string, ttlMs: number): T | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = sessionStorage.getItem(key);
    if (!raw) return null;
    const entry = JSON.parse(raw) as { cachedAt: number; data: T };
    if (Date.now() - entry.cachedAt > ttlMs) {
      sessionStorage.removeItem(key);
      return null;
    }
    return entry.data;
  } catch {
    return null;
  }
}

function writeEntry<T>(key: string, data: T): void {
  if (typeof window === "undefined") return;
  try {
    sessionStorage.setItem(key, JSON.stringify({ cachedAt: Date.now(), data }));
  } catch {
    // sessionStorage 满或不可用时忽略
  }
}

export function getCachedShanghaiDaily(): CachedDailyPayload | null {
  return readEntry<CachedDailyPayload>(SHANGHAI_DAILY_KEY, WEATHER_CLIENT_CACHE_TTL_MS);
}

export function setCachedShanghaiDaily(payload: CachedDailyPayload): void {
  writeEntry(SHANGHAI_DAILY_KEY, payload);
}
