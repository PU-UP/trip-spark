import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { geocodeQuery, reverseGeocodeCoords } from "@/lib/geolocation/geocode";

const bodySchema = z.union([
  z.object({ query: z.string().min(1).max(100) }),
  z.object({
    lat: z.number().min(-90).max(90),
    lng: z.number().min(-180).max(180),
    reverse: z.literal(true),
  }),
]);

export async function POST(request: NextRequest) {
  const parsed = bodySchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const origin =
    "reverse" in parsed.data
      ? await reverseGeocodeCoords(parsed.data.lat, parsed.data.lng)
      : await geocodeQuery(parsed.data.query);

  return NextResponse.json(origin);
}
