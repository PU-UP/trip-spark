import { getProviders } from "@/lib/providers";
import type { WeatherForecast } from "@/lib/providers/types";
import type { TripOrigin } from "@/lib/geolocation/types";
import type { Destination } from "@/lib/db/schema";
import { rowToDestination } from "@/lib/db/schema";
import { SHANGHAI_WEATHER } from "@/lib/weather/constants";
import { fetchTravelWeather } from "@/lib/weather/open-meteo";
import { buildActivityMatchReason } from "@/lib/xhs/match-tags";
import {
  COMPANION_TAG_BOOST,
  type ScoredDestination,
  type UserPreferences,
} from "./types";

const HEAVY_RAIN: Array<import("@/lib/providers/types").WeatherForecast["condition"]> = [
  "heavy_rain",
  "storm",
];

const COARSE_TOP_N = 15;

type CoarseCandidate = {
  dest: ReturnType<typeof rowToDestination>;
  coarseScore: number;
  tagReasons: string[];
  budgetReason?: string;
  seasonReason?: string;
};

function scoreDriveTime(driveMinutes: number, maxDriveMinutes: number): { score: number; reason?: string } {
  if (driveMinutes <= maxDriveMinutes) {
    const ratio = driveMinutes / maxDriveMinutes;
    return { score: 25 * (1 - ratio * 0.3), reason: `驾车约 ${driveMinutes} 分钟，在您的时长范围内` };
  }
  const over = driveMinutes - maxDriveMinutes;
  const penalty = Math.min(25, 10 + over * 0.15);
  return { score: Math.max(0, 25 - penalty), reason: `驾车约 ${driveMinutes} 分钟，略超出设定（-${Math.round(penalty)}分）` };
}

function scoreTags(
  destTags: string[],
  userTags: string[],
  companion: UserPreferences["companion"],
): { score: number; reasons: string[] } {
  const companionBoost = COMPANION_TAG_BOOST[companion];
  const allPreferred = [...new Set([...userTags, ...companionBoost])];
  const matched = destTags.filter((t) => allPreferred.includes(t));
  const userMatched = destTags.filter((t) => userTags.includes(t));

  if (matched.length === 0) return { score: 5, reasons: [] };

  const score = Math.min(30, 10 + userMatched.length * 8 + matched.length * 3);
  const reasons = [`匹配兴趣：${userMatched.length > 0 ? userMatched.join("、") : matched.join("、")}`];
  return { score, reasons };
}

function scoreBudget(destLevel: number, userBudget: number): { score: number; reason?: string } {
  const diff = Math.abs(destLevel - userBudget);
  if (diff === 0) return { score: 15, reason: "预算等级完全匹配" };
  if (diff === 1) return { score: 10, reason: "预算等级接近" };
  return { score: 3, reason: "预算等级偏差较大" };
}

function scoreSeason(bestMonths: number[], travelDate: string): { score: number; reason?: string } {
  const month = new Date(travelDate).getMonth() + 1;
  if (bestMonths.includes(month)) {
    return { score: 15, reason: `${month} 月是该目的地最佳季节之一` };
  }
  return { score: 5 };
}

function scoreWeather(
  rainFriendly: boolean,
  avoidRainy: boolean,
  condition: import("@/lib/providers/types").WeatherForecast["condition"],
): { score: number; reason?: string } {
  const isHeavyRain = HEAVY_RAIN.includes(condition);
  const isRainy = condition === "light_rain" || isHeavyRain;

  if (isHeavyRain && !rainFriendly) {
    return { score: avoidRainy ? 0 : 3, reason: "预报有大雨，户外体验可能受影响" };
  }
  if (isRainy && avoidRainy && !rainFriendly) {
    return { score: 5, reason: "预报有雨，且该目的地不太适合雨天" };
  }
  if (isRainy && rainFriendly) {
    return { score: 12, reason: "雨天也适合游览的目的地" };
  }
  return { score: 15, reason: "天气条件良好" };
}

function coarseRank(
  allDestinations: Destination[],
  preferences: UserPreferences,
): CoarseCandidate[] {
  const candidates: CoarseCandidate[] = [];

  for (const row of allDestinations) {
    const dest = rowToDestination(row);
    if (dest.driveMinutes > preferences.maxDriveMinutes * 1.3) continue;

    const tags = scoreTags(dest.tags, preferences.tags, preferences.companion);
    const budget = scoreBudget(dest.budgetLevel, preferences.budget);
    const season = scoreSeason(dest.bestMonths, preferences.travelDate);
    const drive = scoreDriveTime(dest.driveMinutes, preferences.maxDriveMinutes);

    const coarseScore = tags.score + budget.score + season.score + drive.score * 0.5;
    if (coarseScore < 15) continue;

    candidates.push({
      dest,
      coarseScore,
      tagReasons: tags.reasons,
      budgetReason: budget.reason,
      seasonReason: season.reason,
    });
  }

  return candidates.sort((a, b) => b.coarseScore - a.coarseScore).slice(0, COARSE_TOP_N);
}

export async function recommend(
  allDestinations: Destination[],
  preferences: UserPreferences,
  origin: TripOrigin,
  travelWeatherInput?: WeatherForecast,
  topN = 5,
): Promise<{ results: ScoredDestination[]; travelWeather: WeatherForecast }> {
  const travelWeather =
    travelWeatherInput ??
    (await fetchTravelWeather(
      SHANGHAI_WEATHER.lat,
      SHANGHAI_WEATHER.lng,
      preferences.travelDate,
      SHANGHAI_WEATHER.label,
    ));

  const coarseCandidates = coarseRank(allDestinations, preferences);
  const scored: ScoredDestination[] = [];
  const providers = getProviders();

  for (const { dest, tagReasons, budgetReason, seasonReason } of coarseCandidates) {
    const xhsGuides = await providers.xhs.getGuides(dest.id);
    const playGuide = await providers.xhs.getPlayGuide(dest.id);

    const drive = scoreDriveTime(dest.driveMinutes, preferences.maxDriveMinutes);
    const tagScore = scoreTags(dest.tags, preferences.tags, preferences.companion);
    const budget = scoreBudget(dest.budgetLevel, preferences.budget);
    const season = scoreSeason(dest.bestMonths, preferences.travelDate);
    const weatherScore = scoreWeather(
      dest.rainFriendly,
      preferences.avoidRainyDestinations,
      travelWeather.condition,
    );

    const refinedScore = Math.round(
      Math.min(
        100,
        drive.score + tagScore.score + budget.score + season.score + weatherScore.score,
      ),
    );

    const activityReason = playGuide
      ? buildActivityMatchReason(playGuide.activityTags, preferences)
      : undefined;

    const reasons = [
      drive.reason,
      ...(tagReasons.length > 0 ? tagReasons : tagScore.reasons),
      budgetReason ?? budget.reason,
      seasonReason ?? season.reason,
      weatherScore.reason,
      activityReason,
    ].filter((r): r is string => Boolean(r));

    if (refinedScore < 15) continue;

    scored.push({
      destinationId: dest.id,
      name: dest.name,
      region: dest.region,
      description: dest.description,
      lat: dest.lat,
      lng: dest.lng,
      tags: dest.tags,
      coverImage: dest.coverImage,
      distanceKm: dest.distanceKm,
      driveMinutes: dest.driveMinutes,
      score: refinedScore,
      reasons,
      xhsGuides,
      playGuide,
    });
  }

  const results = scored.sort((a, b) => b.score - a.score).slice(0, topN);
  return { results, travelWeather };
}
