import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function parseJsonArray<T>(value: string | null | undefined, fallback: T[] = []): T[] {
  if (!value) return fallback;
  try {
    const parsed = JSON.parse(value) as T[];
    return Array.isArray(parsed) ? parsed : fallback;
  } catch {
    return fallback;
  }
}

export function serializeJson(value: unknown): string {
  return JSON.stringify(value);
}

export function getNextSaturday(): string {
  const today = new Date();
  const day = today.getDay();
  const daysUntil = day === 6 ? 0 : ((6 - day + 7) % 7) || 7;
  const saturday = new Date(today);
  saturday.setDate(today.getDate() + daysUntil);
  return saturday.toISOString().split("T")[0];
}

export function buildAmapNavigationUrl(
  destName: string,
  destLat: number,
  destLng: number,
  origin?: { lat: number; lng: number; label?: string },
): string {
  const from =
    origin != null
      ? encodeURIComponent(`${origin.lng},${origin.lat},${origin.label ?? "起点"}`)
      : "";
  const destination = encodeURIComponent(`${destLng},${destLat},${destName}`);
  return `https://uri.amap.com/navigation?from=${from}&to=${destination}&mode=car&policy=1&src=trip-spark&callnative=1`;
}

export function buildBaiduMapUrl(destName: string, lat: number, lng: number): string {
  return `https://api.map.baidu.com/marker?location=${lat},${lng}&title=${encodeURIComponent(destName)}&content=${encodeURIComponent(destName)}&output=html&src=trip-spark`;
}
