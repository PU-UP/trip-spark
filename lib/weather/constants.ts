import { DEFAULT_ORIGIN } from "@/lib/geolocation/types";

export const SHANGHAI_WEATHER = {
  lat: DEFAULT_ORIGIN.lat,
  lng: DEFAULT_ORIGIN.lng,
  label: "上海",
} as const;

export const WEATHER_SEGMENT_DEFS = [
  { key: "dawn", label: "凌晨", startHour: 0, endHour: 5 },
  { key: "morning", label: "上午", startHour: 6, endHour: 11 },
  { key: "afternoon", label: "下午", startHour: 12, endHour: 17 },
  { key: "evening", label: "晚上", startHour: 18, endHour: 23 },
] as const;

export const WEATHER_ICONS: Record<string, string> = {
  sunny: "☀️",
  cloudy: "⛅",
  light_rain: "🌧️",
  heavy_rain: "🌧️",
  storm: "⛈️",
};

export const WEEKDAY_ZH = ["日", "一", "二", "三", "四", "五", "六"] as const;
