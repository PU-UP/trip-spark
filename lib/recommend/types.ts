import { z } from "zod";
import type { WeatherForecast } from "@/lib/providers/types";
import type { DestinationPlayGuide } from "@/lib/xhs/types";
import type { TripOrigin } from "@/lib/geolocation/types";

export const COMPANION_TYPES = ["solo", "couple", "family", "friends"] as const;
export type CompanionType = (typeof COMPANION_TYPES)[number];

export const BUDGET_LEVELS = [1, 2, 3] as const;
export type BudgetLevel = (typeof BUDGET_LEVELS)[number];

/** 统一为「周末想体验什么」维度，避免与同行类型、住宿方式等混用 */
export const AVAILABLE_TAGS = [
  "自然风光",
  "古镇漫步",
  "徒步",
  "露营",
  "美食",
  "人文历史",
  "亲子游乐",
] as const;

export const COMPANION_TAG_BOOST: Record<CompanionType, string[]> = {
  solo: ["人文历史", "自然风光", "美食"],
  couple: ["自然风光", "古镇漫步", "露营"],
  family: ["亲子游乐", "露营", "自然风光"],
  friends: ["美食", "古镇漫步", "徒步"],
};

export const preferencesSchema = z.object({
  travelDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  maxDriveMinutes: z.number().int().min(30).max(360),
  tags: z.array(z.string()).min(1),
  companion: z.enum(COMPANION_TYPES),
  budget: z.number().int().min(1).max(3),
  avoidRainyDestinations: z.boolean(),
});

export type UserPreferences = z.infer<typeof preferencesSchema>;

export type ScoredDestination = {
  destinationId: number;
  name: string;
  region: string;
  description: string;
  lat: number;
  lng: number;
  tags: string[];
  coverImage?: string | null;
  distanceKm: number;
  driveMinutes: number;
  score: number;
  reasons: string[];
  xhsGuides: import("@/lib/providers/types").XhsGuide[];
  playGuide: DestinationPlayGuide | null;
};

export type RecommendResponse = {
  preferences: UserPreferences;
  origin: TripOrigin;
  travelWeather: WeatherForecast;
  results: ScoredDestination[];
};

export const destinationSchema = z.object({
  name: z.string().min(1, "请输入名称"),
  region: z.string().min(1, "请输入区域"),
  description: z.string().min(1, "请输入简介"),
  lat: z.number(),
  lng: z.number(),
  driveMinutes: z.number().int().positive(),
  distanceKm: z.number().int().positive(),
  tags: z.array(z.string()).min(1, "至少选择一个标签"),
  budgetLevel: z.number().int().min(1).max(3),
  rainFriendly: z.boolean(),
  bestMonths: z.array(z.number().int().min(1).max(12)).min(1),
  xhsLinks: z.array(
    z.object({
      title: z.string().min(1),
      url: z.string().url(),
      summary: z.string().optional(),
    }),
  ),
  coverImage: z.string().url().optional().nullable(),
});

export type DestinationFormValues = z.infer<typeof destinationSchema>;
