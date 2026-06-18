import { NextResponse } from "next/server";
import { getPlayGuideByDestinationId } from "@/lib/providers/db/xhs-play-guide";

type Params = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: Params) {
  const { id } = await params;
  const destinationId = Number(id);
  if (!Number.isInteger(destinationId) || destinationId <= 0) {
    return NextResponse.json({ error: "Invalid destination id" }, { status: 400 });
  }

  const guide = await getPlayGuideByDestinationId(destinationId);
  if (!guide) {
    return NextResponse.json({ error: "Guide not found" }, { status: 404 });
  }

  return NextResponse.json(guide, {
    headers: {
      "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=3600",
    },
  });
}
