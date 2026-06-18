import { eq } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { destinations, rowToDestination } from "@/lib/db/schema";
import { resolveOriginFromRequest } from "@/lib/geolocation/resolve-origin";
import { tripOriginSchema } from "@/lib/geolocation/types";
import { getProviders } from "@/lib/providers";

const bodySchema = z.object({
  destinationId: z.number().int().positive(),
  origin: tripOriginSchema.optional(),
});

export async function POST(request: NextRequest) {
  const parsed = bodySchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const db = getDb();
  const row = db
    .select()
    .from(destinations)
    .where(eq(destinations.id, parsed.data.destinationId))
    .get();

  if (!row) {
    return NextResponse.json({ error: "目的地不存在" }, { status: 404 });
  }

  const dest = rowToDestination(row);
  const origin = parsed.data.origin ?? (await resolveOriginFromRequest(request));
  const providers = getProviders();

  const route = await providers.route.getDrivingRoute(
    { lat: origin.lat, lng: origin.lng },
    { lat: dest.lat, lng: dest.lng },
    { distanceKm: dest.distanceKm, durationMinutes: dest.driveMinutes },
  );

  return NextResponse.json({
    origin,
    destination: {
      id: dest.id,
      name: dest.name,
      lat: dest.lat,
      lng: dest.lng,
    },
    route,
  });
}
