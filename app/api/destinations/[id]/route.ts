import { eq } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { upsertDestinationGuide } from "@/lib/db/upsert-guide";
import { resolveDestinationCover } from "@/lib/destinations/cover-image";
import { destinations, rowToDestination } from "@/lib/db/schema";
import { destinationSchema } from "@/lib/recommend/types";
import { destinationPlayGuideSchema } from "@/lib/xhs/types";

const updateDestinationSchema = destinationSchema.extend({
  playGuide: destinationPlayGuideSchema.optional(),
});

type Params = { params: Promise<{ id: string }> };

export async function GET(_request: NextRequest, { params }: Params) {
  const { id } = await params;
  const destId = Number(id);
  if (Number.isNaN(destId)) {
    return NextResponse.json({ error: "Invalid id" }, { status: 400 });
  }

  const db = getDb();
  const row = db.select().from(destinations).where(eq(destinations.id, destId)).get();

  if (!row) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  return NextResponse.json(rowToDestination(row));
}

export async function PUT(request: NextRequest, { params }: Params) {
  const { id } = await params;
  const destId = Number(id);
  if (Number.isNaN(destId)) {
    return NextResponse.json({ error: "Invalid id" }, { status: 400 });
  }

  const body = await request.json();
  const parsed = updateDestinationSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const db = getDb();
  const existing = db.select().from(destinations).where(eq(destinations.id, destId)).get();
  if (!existing) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const { playGuide, ...data } = parsed.data;
  const coverImage = await resolveDestinationCover(data.name, data.region, data.coverImage ?? null);
  const now = new Date().toISOString();
  const updated = db
    .update(destinations)
    .set({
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
      updatedAt: now,
    })
    .where(eq(destinations.id, destId))
    .returning()
    .get();

  if (playGuide) {
    upsertDestinationGuide(db, destId, playGuide);
  }

  return NextResponse.json(rowToDestination(updated));
}

export async function DELETE(_request: NextRequest, { params }: Params) {
  const { id } = await params;
  const destId = Number(id);
  if (Number.isNaN(destId)) {
    return NextResponse.json({ error: "Invalid id" }, { status: 400 });
  }

  const db = getDb();
  const existing = db.select().from(destinations).where(eq(destinations.id, destId)).get();
  if (!existing) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  db.delete(destinations).where(eq(destinations.id, destId)).run();
  return NextResponse.json({ ok: true });
}
