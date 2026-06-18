import { z } from "zod";

export const itineraryPeriods = ["上午", "下午", "傍晚", "全天"] as const;
export type ItineraryPeriod = (typeof itineraryPeriods)[number];

export const xhsSourceSchema = z.object({
  title: z.string().min(1),
  url: z.string().url(),
  summary: z.string().optional(),
});

export const itineraryBlockSchema = z.object({
  period: z.enum(itineraryPeriods),
  title: z.string().min(1),
  detail: z.string().min(1),
});

export const practicalTipsSchema = z.object({
  parking: z.string().optional(),
  budget: z.string().optional(),
  bestSeason: z.string().optional(),
  rainyAlternative: z.string().optional(),
});

export const destinationPlayGuideSchema = z.object({
  destinationName: z.string().min(1),
  version: z.number().int().positive().default(1),
  updatedAt: z.string(),
  tldr: z.string().min(1),
  highlights: z.array(z.string()).min(1),
  itineraries: z.object({
    halfDay: z.array(itineraryBlockSchema).optional(),
    fullDay: z.array(itineraryBlockSchema).optional(),
  }),
  practicalTips: practicalTipsSchema,
  foodAndSpots: z.array(z.string()).optional(),
  activityTags: z.array(z.string()).min(1),
  sources: z.array(xhsSourceSchema).min(1),
});

export type XhsSource = z.infer<typeof xhsSourceSchema>;
export type ItineraryBlock = z.infer<typeof itineraryBlockSchema>;
export type PracticalTips = z.infer<typeof practicalTipsSchema>;
export type DestinationPlayGuide = z.infer<typeof destinationPlayGuideSchema>;
