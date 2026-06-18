import { geocodePlace } from "@/lib/geolocation/geocode";
import {
  buildFallbackProfile,
  synthesizeDestinationProfileWithMinimax,
} from "@/lib/llm/synthesize-destination";
import {
  synthesizePlayGuideWithMinimax,
  synthesizePlayGuideWithOpenAI,
} from "@/lib/llm/synthesize-guide";
import { mergeSynthesizedWithExisting } from "@/lib/llm/merge-synthesized";
import { isMinimaxConfigured } from "@/lib/llm/minimax";
import { getProviders, SHANGHAI_ORIGIN } from "@/lib/providers";
import { getPlayGuideByDestinationId } from "@/lib/providers/db/xhs-play-guide";
import type { DestinationFormValues } from "@/lib/recommend/types";
import { findExistingDestination } from "@/lib/destinations/find-existing";
import { resolveDestinationCover } from "@/lib/destinations/cover-image";
import { resolveXhsContext } from "@/lib/xhs/context";
import type { DestinationPlayGuide } from "@/lib/xhs/types";

export type SynthesizedDestinationResult = {
  keyword: string;
  provider: string;
  fromLocalFile: boolean;
  mode: "create" | "update";
  existingId?: number;
  destination: DestinationFormValues;
  playGuide: DestinationPlayGuide | null;
};

function haversineKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const lat1 = (a.lat * Math.PI) / 180;
  const lat2 = (b.lat * Math.PI) / 180;
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return Math.round(R * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h)));
}

async function resolveRoute(
  lat: number,
  lng: number,
  fallbackDistanceKm: number,
  fallbackMinutes: number,
) {
  const providers = getProviders();
  return providers.route.getDrivingRoute(
    SHANGHAI_ORIGIN,
    { lat, lng },
    { distanceKm: fallbackDistanceKm, durationMinutes: fallbackMinutes },
  );
}

export async function synthesizeDestinationFromKeyword(
  keyword: string,
): Promise<SynthesizedDestinationResult> {
  const trimmed = keyword.trim();
  if (!trimmed) {
    throw new Error("请输入关键词");
  }

  const { markdown, xhsLinks, fromLocalFile } = resolveXhsContext(trimmed);

  let profileProvider = "fallback";
  const llmProfile = await synthesizeDestinationProfileWithMinimax(trimmed, markdown);
  const profile = llmProfile ?? buildFallbackProfile(trimmed, markdown);
  if (llmProfile) profileProvider = "minimax";

  const coords = await geocodePlace(profile.name, profile.region);
  const lat = coords?.lat ?? 31.23;
  const lng = coords?.lng ?? 121.47;
  const straightKm = haversineKm(SHANGHAI_ORIGIN, { lat, lng });
  const fallbackMinutes = Math.max(30, Math.round(straightKm / 80 * 60));
  const route = await resolveRoute(lat, lng, straightKm, fallbackMinutes);

  let playGuide: DestinationPlayGuide | null = null;
  let guideProvider = profileProvider;

  try {
    if (isMinimaxConfigured()) {
      playGuide = await synthesizePlayGuideWithMinimax(profile.name, markdown);
      if (playGuide) guideProvider = "minimax";
    }
    if (!playGuide && process.env.OPENAI_API_KEY) {
      playGuide = await synthesizePlayGuideWithOpenAI(profile.name, markdown);
      if (playGuide) guideProvider = "openai";
    }
  } catch {
    playGuide = null;
  }

  const coverImage =
    (await resolveDestinationCover(profile.name, profile.region, null)) ?? null;

  const destination: DestinationFormValues = {
    name: profile.name,
    region: profile.region,
    description: profile.description,
    lat,
    lng,
    driveMinutes: route.durationMinutes || fallbackMinutes,
    distanceKm: route.distanceKm || straightKm,
    tags: profile.tags,
    budgetLevel: profile.budgetLevel,
    rainFriendly: profile.rainFriendly,
    bestMonths: profile.bestMonths,
    xhsLinks: playGuide?.sources?.length
      ? playGuide.sources.map((s) => ({
          title: s.title,
          url: s.url,
          summary: s.summary,
        }))
      : xhsLinks,
    coverImage,
  };

  const existing = findExistingDestination(trimmed, profile.name);
  if (existing) {
    const existingForm: DestinationFormValues = {
      name: existing.name,
      region: existing.region,
      description: existing.description,
      lat: existing.lat,
      lng: existing.lng,
      driveMinutes: existing.driveMinutes,
      distanceKm: existing.distanceKm,
      tags: existing.tags,
      budgetLevel: existing.budgetLevel as 1 | 2 | 3,
      rainFriendly: existing.rainFriendly,
      bestMonths: existing.bestMonths,
      xhsLinks: existing.xhsLinks,
      coverImage: existing.coverImage ?? null,
    };
    const existingGuide = await getPlayGuideByDestinationId(existing.id);
    const merged = await mergeSynthesizedWithExisting(
      existingForm,
      destination,
      existingGuide,
      playGuide,
    );

    const mergedCover = await resolveDestinationCover(
      merged.destination.name,
      merged.destination.region,
      merged.destination.coverImage,
    );

    return {
      keyword: trimmed,
      provider: guideProvider === "minimax" ? "minimax" : profileProvider,
      fromLocalFile,
      mode: "update",
      existingId: existing.id,
      destination: { ...merged.destination, coverImage: mergedCover },
      playGuide: merged.playGuide,
    };
  }

  return {
    keyword: trimmed,
    provider: guideProvider === "minimax" ? "minimax" : profileProvider,
    fromLocalFile,
    mode: "create",
    destination,
    playGuide,
  };
}
