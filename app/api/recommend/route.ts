import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { destinations, recommendationLogs } from "@/lib/db/schema";
import { resolveOriginFromRequest } from "@/lib/geolocation/resolve-origin";
import { tripOriginSchema } from "@/lib/geolocation/types";
import { recommend } from "@/lib/recommend/engine";
import { preferencesSchema } from "@/lib/recommend/types";
import { weatherForecastSchema } from "@/lib/weather/types";

const bodySchema = preferencesSchema.extend({
  origin: tripOriginSchema.optional(),
  travelWeather: weatherForecastSchema.optional(),
});

export async function POST(request: NextRequest) {
  const body = await request.json();
  const parsed = bodySchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const { origin: clientOrigin, travelWeather, ...preferences } = parsed.data;
  const origin = clientOrigin ?? (await resolveOriginFromRequest(request));
  const db = getDb();
  const allDestinations = db.select().from(destinations).all();
  const { results, travelWeather: resolvedWeather } = await recommend(
    allDestinations,
    preferences,
    origin,
    travelWeather,
  );

  db.insert(recommendationLogs)
    .values({
      preferencesJson: JSON.stringify({ preferences, origin, travelWeather: resolvedWeather }),
      resultsJson: JSON.stringify(results),
      createdAt: new Date().toISOString(),
    })
    .run();

  return NextResponse.json({ preferences, origin, travelWeather: resolvedWeather, results });
}
