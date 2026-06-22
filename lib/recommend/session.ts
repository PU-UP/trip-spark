import { DEFAULT_ORIGIN } from "@/lib/geolocation/types";
import type { RecommendResponse } from "./types";
import type { WeatherForecast } from "@/lib/providers/types";
import { SHANGHAI_WEATHER } from "@/lib/weather/constants";

export const SESSION_KEY = "trip-spark-recommend-result-v5";

function fallbackTravelWeather(travelDate: string): WeatherForecast {
  return {
    date: travelDate,
    condition: "cloudy",
    tempMin: 0,
    tempMax: 0,
    description: "暂无预报",
    isMock: true,
    referenceCity: SHANGHAI_WEATHER.label,
  };
}

export function normalizeRecommendResponse(raw: unknown): RecommendResponse | null {
  if (!raw || typeof raw !== "object") return null;
  const data = raw as Partial<RecommendResponse> & {
    results?: Array<{ weather?: WeatherForecast }>;
  };
  if (!data.preferences || !Array.isArray(data.results)) return null;

  const resultsWithLegacyWeather = data.results as Array<
    (typeof data.results)[number] & { weather?: WeatherForecast }
  >;

  const travelWeather =
    data.travelWeather ??
    resultsWithLegacyWeather.find((r) => r.weather)?.weather ??
    fallbackTravelWeather(data.preferences.travelDate);

  return {
    preferences: data.preferences,
    results: resultsWithLegacyWeather.map(({ weather: legacyWeather, ...rest }) => {
      void legacyWeather;
      return {
        ...rest,
        playGuide: rest.playGuide ?? null,
      };
    }),
    origin: data.origin ?? DEFAULT_ORIGIN,
    travelWeather,
  };
}
