import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { upsertDestinationGuide } from "@/lib/db/upsert-guide";
import { destinations, rowToDestination } from "@/lib/db/schema";
import { resolveDestinationCover } from "@/lib/destinations/cover-image";
import { destinationSchema } from "@/lib/recommend/types";
import { destinationPlayGuideSchema } from "@/lib/xhs/types";

const createDestinationSchema = destinationSchema.extend({
  playGuide: destinationPlayGuideSchema.optional(),
});

export async function GET(request: NextRequest) {
  const tag = request.nextUrl.searchParams.get("tag");
  const db = getDb();
  let rows = db.select().from(destinations).all();

  if (tag) {
    rows = rows.filter((row) => {
      try {
        const tags = JSON.parse(row.tags) as string[];
        return tags.includes(tag);
      } catch {
        return false;
      }
    });
  }

  return NextResponse.json(rows.map(rowToDestination));
}

export async function POST(request: NextRequest) {
  const body = await request.json();
  const parsed = createDestinationSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const { playGuide, ...data } = parsed.data;
  const coverImage = await resolveDestinationCover(data.name, data.region, data.coverImage ?? null);
  const now = new Date().toISOString();
  const db = getDb();

  const existing = db.select().from(destinations).all().find((row) => row.name === data.name);
  if (existing) {
    return NextResponse.json({ error: `目的地「${data.name}」已存在` }, { status: 409 });
  }

  const inserted = db
    .insert(destinations)
    .values({
      name: data.name,
      region: data.region,
      description: data.description,
      lat: data.lat,
      lng: data.lng,
      driveMinutes: data.driveMinutes,
      distanceKm: data.distanceKm,
      tags: JSON.stringify(data.tags),
      budgetLevel: data.budgetLevel,
      rainFriendly: data.rainFriendly ? 1 : 0,
      bestMonths: JSON.stringify(data.bestMonths),
      xhsLinks: JSON.stringify(data.xhsLinks),
      coverImage,
      createdAt: now,
      updatedAt: now,
    })
    .returning()
    .get();

  if (playGuide) {
    upsertDestinationGuide(db, inserted.id, playGuide);
  }

  return NextResponse.json(rowToDestination(inserted), { status: 201 });
}
