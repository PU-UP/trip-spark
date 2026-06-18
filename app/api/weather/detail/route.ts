import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCached, setCached, WEATHER_CACHE_TTL_MS } from "@/lib/providers/cache";
import { buildWeatherDetailCacheKey } from "@/lib/weather/cache-keys";
import { fetchWeatherDayDetail } from "@/lib/weather/open-meteo";
import type { WeatherDayDetail } from "@/lib/weather/types";

const querySchema = z.object({
  lat: z.coerce.number().min(-90).max(90),
  lng: z.coerce.number().min(-180).max(180),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  label: z.string().min(1).default("目的地"),
});

export async function GET(request: NextRequest) {
  const parsed = querySchema.safeParse(Object.fromEntries(request.nextUrl.searchParams));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const { lat, lng, date, label } = parsed.data;
  const cacheKey = buildWeatherDetailCacheKey(lat, lng, date);
  const cached = getCached<WeatherDayDetail>(cacheKey);
  if (cached?.segments?.length) {
    return NextResponse.json(cached);
  }

  const detail = await fetchWeatherDayDetail(lat, lng, date, label);
  if (!detail) {
    return NextResponse.json({ error: "无法获取天气详情" }, { status: 502 });
  }

  setCached(cacheKey, detail, WEATHER_CACHE_TTL_MS);
  return NextResponse.json(detail);
}
