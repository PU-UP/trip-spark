import { NextResponse } from "next/server";
import { resolveOriginFromRequest } from "@/lib/geolocation/resolve-origin";

export async function GET(request: Request) {
  const origin = await resolveOriginFromRequest(request as import("next/server").NextRequest);
  return NextResponse.json(origin);
}
