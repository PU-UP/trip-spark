import type { WeatherCondition } from "@/lib/providers/types";

const WMO_LABELS: Record<number, string> = {
  0: "晴",
  1: "大部晴朗",
  2: "局部多云",
  3: "阴",
  45: "雾",
  48: "雾凇",
  51: "小毛毛雨",
  53: "毛毛雨",
  55: "大毛毛雨",
  56: "冻毛毛雨",
  57: "冻毛毛雨",
  61: "小雨",
  63: "中雨",
  65: "大雨",
  66: "冻雨",
  67: "冻雨",
  71: "小雪",
  73: "中雪",
  75: "大雪",
  77: "雪粒",
  80: "小阵雨",
  81: "阵雨",
  82: "大阵雨",
  85: "小阵雪",
  86: "阵雪",
  95: "雷暴",
  96: "雷暴伴小冰雹",
  99: "雷暴伴大冰雹",
};

export function mapWmoToCondition(code: number): WeatherCondition {
  if (code === 0 || code === 1) return "sunny";
  if (code >= 95) return "storm";
  if (code === 65 || code === 82 || code === 99) return "heavy_rain";
  if (code >= 51 && code <= 67) return code >= 63 ? "heavy_rain" : "light_rain";
  if (code >= 80 && code <= 82) return code >= 81 ? "heavy_rain" : "light_rain";
  return "cloudy";
}

export function getWmoLabel(code: number): string {
  return WMO_LABELS[code] ?? "多云";
}

export function dominantWmoCode(codes: number[]): number {
  if (codes.length === 0) return 3;
  const counts = new Map<number, number>();
  for (const code of codes) {
    counts.set(code, (counts.get(code) ?? 0) + 1);
  }
  let best = codes[0];
  let bestCount = 0;
  for (const [code, count] of counts) {
    if (count > bestCount) {
      best = code;
      bestCount = count;
    }
  }
  return best;
}
