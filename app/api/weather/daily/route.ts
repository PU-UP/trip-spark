import { NextRequest, NextResponse } from "next/server";
import { getCached, setCached, WEATHER_CACHE_TTL_MS } from "@/lib/providers/cache";
import { SHANGHAI_WEATHER } from "@/lib/weather/constants";
import { buildDailyForecastCacheKey } from "@/lib/weather/cache-keys";
import { fetchDailyForecast } from "@/lib/weather/open-meteo";
import type { DailyWeatherDay } from "@/lib/weather/types";
import { z } from "zod";

const querySchema = z.object({
  days: z.coerce.number().int().min(1).max(16).default(7),
  lat: z.coerce.number().min(-90).max(90).default(SHANGHAI_WEATHER.lat),
  lng: z.coerce.number().min(-180).max(180).default(SHANGHAI_WEATHER.lng),
  label: z.string().default(SHANGHAI_WEATHER.label),
});

type DailyApiResponse = {
  location: { lat: number; lng: number; label: string };
  days: DailyWeatherDay[];
};

export async function GET(request: NextRequest) {
  const parsed = querySchema.safeParse(Object.fromEntries(request.nextUrl.searchParams));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const { days, lat, lng, label } = parsed.data;
  const cacheKey = buildDailyForecastCacheKey(lat, lng, days);
  const cached = getCached<DailyApiResponse>(cacheKey);
  if (cached?.days?.length) {
    return NextResponse.json(cached);
  }

  const daysForecast = await fetchDailyForecast(lat, lng, days, label);
  const payload: DailyApiResponse = {
    location: { lat, lng, label },
    days: daysForecast,
  };

  if (daysForecast.length > 0) {
    setCached(cacheKey, payload, WEATHER_CACHE_TTL_MS);
  }

  return NextResponse.json(payload);
}
