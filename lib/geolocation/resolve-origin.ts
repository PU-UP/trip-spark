import type { NextRequest } from "next/server";
import { DEFAULT_ORIGIN, type TripOrigin } from "./types";

type AmapIpResponse = {
  status: string;
  province?: string;
  city?: string;
  rectangle?: string;
};

function isPrivateOrLocalIp(ip: string): boolean {
  if (!ip || ip === "unknown") return true;
  if (ip === "::1" || ip.startsWith("127.")) return true;
  if (ip.startsWith("10.")) return true;
  if (ip.startsWith("192.168.")) return true;
  if (/^172\.(1[6-9]|2\d|3[01])\./.test(ip)) return true;
  return false;
}

export function getClientIp(request: NextRequest): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  return "127.0.0.1";
}

function rectangleToCenter(rectangle: string): { lat: number; lng: number } | null {
  const parts = rectangle.split(";");
  if (parts.length !== 2) return null;
  const [swLng, swLat] = parts[0].split(",").map(Number);
  const [neLng, neLat] = parts[1].split(",").map(Number);
  if ([swLng, swLat, neLng, neLat].some((n) => Number.isNaN(n))) return null;
  return { lat: (swLat + neLat) / 2, lng: (swLng + neLng) / 2 };
}

export async function resolveOriginFromIp(ip: string): Promise<TripOrigin> {
  const key = process.env.AMAP_WEB_KEY;
  if (!key || isPrivateOrLocalIp(ip)) {
    return DEFAULT_ORIGIN;
  }

  try {
    const params = new URLSearchParams({ key, ip });
    const res = await fetch(`https://restapi.amap.com/v3/ip?${params.toString()}`, {
      next: { revalidate: 3600 },
    });
    if (!res.ok) return DEFAULT_ORIGIN;

    const data = (await res.json()) as AmapIpResponse;
    if (data.status !== "1" || !data.rectangle) return DEFAULT_ORIGIN;

    const center = rectangleToCenter(data.rectangle);
    if (!center) return DEFAULT_ORIGIN;

    const label = [data.city, data.province].filter(Boolean).join(" · ") || "当前位置";

    return {
      lat: center.lat,
      lng: center.lng,
      label,
      source: "ip",
    };
  } catch {
    return DEFAULT_ORIGIN;
  }
}

export async function resolveOriginFromRequest(request: NextRequest): Promise<TripOrigin> {
  const ip = getClientIp(request);
  return resolveOriginFromIp(ip);
}
