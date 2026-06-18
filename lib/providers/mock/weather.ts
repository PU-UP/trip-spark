import type { WeatherForecast, WeatherProvider } from "../types";

const CONDITIONS: WeatherForecast["condition"][] = ["sunny", "cloudy", "light_rain", "heavy_rain"];

const CONDITION_LABELS: Record<WeatherForecast["condition"], string> = {
  sunny: "晴",
  cloudy: "多云",
  light_rain: "小雨",
  heavy_rain: "大雨",
  storm: "暴雨",
};

function hashSeed(lat: number, lng: number, date: string, seedKey = 0): number {
  const raw = `${lat.toFixed(2)}-${lng.toFixed(2)}-${date}-${seedKey}`;
  let hash = 0;
  for (let i = 0; i < raw.length; i++) {
    hash = (hash << 5) - hash + raw.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash);
}

export class MockWeatherProvider implements WeatherProvider {
  async getForecast(lat: number, lng: number, date: string, seedKey = 0): Promise<WeatherForecast> {
    const seed = hashSeed(lat, lng, date, seedKey);
    const condition = CONDITIONS[seed % CONDITIONS.length];
    const month = new Date(date).getMonth() + 1;
    const baseTemp = month >= 6 && month <= 8 ? 28 : month >= 12 || month <= 2 ? 8 : 18;
    const tempMin = baseTemp - 3 + (seed % 4);
    const tempMax = baseTemp + 2 + (seed % 5);

    return {
      date,
      condition,
      tempMin,
      tempMax,
      description: `${CONDITION_LABELS[condition]}，${tempMin}°C ~ ${tempMax}°C`,
      isMock: true,
    };
  }
}

export const mockWeatherProvider = new MockWeatherProvider();
