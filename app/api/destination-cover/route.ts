import { NextRequest, NextResponse } from "next/server";
import { resolveCoverImageUrl } from "@/lib/destinations/cover-image";

export async function GET(request: NextRequest) {
  const name = request.nextUrl.searchParams.get("name")?.trim();
  if (!name) {
    return NextResponse.json({ error: "缺少 name 参数" }, { status: 400 });
  }

  const region = request.nextUrl.searchParams.get("region")?.trim() ?? undefined;
  const url = await resolveCoverImageUrl(name, region);

  if (!url) {
    return NextResponse.json({ url: null }, { status: 404 });
  }

  return NextResponse.json(
    { url },
    {
      headers: {
        "Cache-Control": "public, s-maxage=604800, stale-while-revalidate=86400",
      },
    },
  );
}
