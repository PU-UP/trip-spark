import { z } from "zod";
import type { WeatherCondition, WeatherForecast } from "@/lib/providers/types";

export type DailyWeatherDay = {
  date: string;
  condition: WeatherCondition;
  tempMin: number;
  tempMax: number;
  description: string;
  weatherCode: number;
};

export type WeatherSegment = {
  key: string;
  label: string;
  timeRange: string;
  condition: WeatherCondition;
  tempAvg: number;
  description: string;
};

export type WeatherDayDetail = {
  date: string;
  locationLabel: string;
  lat: number;
  lng: number;
  summary: WeatherForecast;
  segments: WeatherSegment[];
};

export const weatherForecastSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  condition: z.enum(["sunny", "cloudy", "light_rain", "heavy_rain", "storm"]),
  tempMin: z.number(),
  tempMax: z.number(),
  description: z.string(),
  isMock: z.boolean(),
  referenceCity: z.string().optional(),
});

export type TravelWeatherForecast = WeatherForecast & {
  referenceCity?: string;
};
