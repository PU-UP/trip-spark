import { mockWeatherProvider } from "@/lib/providers/mock/weather";
import type { WeatherForecast } from "@/lib/providers/types";
import { WEATHER_SEGMENT_DEFS } from "./constants";
import type { DailyWeatherDay, WeatherDayDetail, WeatherSegment } from "./types";
import { dominantWmoCode, getWmoLabel, mapWmoToCondition } from "./wmo";

type OpenMeteoDailyResponse = {
  daily?: {
    time: string[];
    weather_code: number[];
    temperature_2m_max: number[];
    temperature_2m_min: number[];
  };
};

type OpenMeteoHourlyResponse = {
  hourly?: {
    time: string[];
    weather_code: number[];
    temperature_2m: number[];
  };
};

const API_BASE = "https://api.open-meteo.com/v1/forecast";

function buildDailyDay(
  date: string,
  weatherCode: number,
  tempMin: number,
  tempMax: number,
): DailyWeatherDay {
  const label = getWmoLabel(weatherCode);
  return {
    date,
    condition: mapWmoToCondition(weatherCode),
    tempMin: Math.round(tempMin),
    tempMax: Math.round(tempMax),
    description: `${label}，${Math.round(tempMin)}°C ~ ${Math.round(tempMax)}°C`,
    weatherCode,
  };
}

function toForecast(day: DailyWeatherDay, referenceCity?: string): WeatherForecast {
  return {
    date: day.date,
    condition: day.condition,
    tempMin: day.tempMin,
    tempMax: day.tempMax,
    description: day.description,
    isMock: false,
    referenceCity,
  };
}

export async function fetchDailyForecast(
  lat: number,
  lng: number,
  days = 7,
  referenceCity?: string,
): Promise<DailyWeatherDay[]> {
  try {
    const params = new URLSearchParams({
      latitude: String(lat),
      longitude: String(lng),
      daily: "weather_code,temperature_2m_max,temperature_2m_min",
      timezone: "Asia/Shanghai",
      forecast_days: String(Math.min(Math.max(days, 1), 16)),
    });
    const res = await fetch(`${API_BASE}?${params.toString()}`, { next: { revalidate: 0 } });
    if (!res.ok) return [];

    const data = (await res.json()) as OpenMeteoDailyResponse;
    const daily = data.daily;
    if (!daily?.time?.length) return [];

    return daily.time.map((date, idx) =>
      buildDailyDay(
        date,
        daily.weather_code[idx] ?? 3,
        daily.temperature_2m_min[idx] ?? 0,
        daily.temperature_2m_max[idx] ?? 0,
      ),
    );
  } catch {
    return [];
  }
}

export async function fetchTravelWeather(
  lat: number,
  lng: number,
  date: string,
  referenceCity?: string,
): Promise<WeatherForecast> {
  const forecast = await fetchDailyForecast(lat, lng, 16, referenceCity);
  const match = forecast.find((d) => d.date === date);
  if (match) return toForecast(match, referenceCity);

  return mockWeatherProvider.getForecast(lat, lng, date);
}

function buildSegments(hourly: OpenMeteoHourlyResponse["hourly"], date: string): WeatherSegment[] {
  if (!hourly?.time?.length) return [];

  return WEATHER_SEGMENT_DEFS.map(({ key, label, startHour, endHour }) => {
    const codes: number[] = [];
    const temps: number[] = [];

    for (let i = 0; i < hourly.time.length; i++) {
      const time = hourly.time[i];
      if (!time.startsWith(date)) continue;
      const hour = Number(time.slice(11, 13));
      if (hour < startHour || hour > endHour) continue;
      codes.push(hourly.weather_code[i] ?? 3);
      temps.push(hourly.temperature_2m[i] ?? 0);
    }

    const code = dominantWmoCode(codes);
    const tempAvg = temps.length > 0 ? Math.round(temps.reduce((a, b) => a + b, 0) / temps.length) : 0;
    const wmoLabel = getWmoLabel(code);
    const pad = (n: number) => String(n).padStart(2, "0");

    return {
      key,
      label,
      timeRange: `${pad(startHour)}:00-${pad(endHour)}:59`,
      condition: mapWmoToCondition(code),
      tempAvg,
      description: temps.length > 0 ? `${wmoLabel}，约 ${tempAvg}°C` : "暂无数据",
    };
  });
}

export async function fetchWeatherDayDetail(
  lat: number,
  lng: number,
  date: string,
  locationLabel: string,
): Promise<WeatherDayDetail | null> {
  try {
    const params = new URLSearchParams({
      latitude: String(lat),
      longitude: String(lng),
      hourly: "weather_code,temperature_2m",
      timezone: "Asia/Shanghai",
      start_date: date,
      end_date: date,
    });
    const res = await fetch(`${API_BASE}?${params.toString()}`, { next: { revalidate: 0 } });
    if (!res.ok) return null;

    const data = (await res.json()) as OpenMeteoHourlyResponse;
    const segments = buildSegments(data.hourly, date);
    const hourly = data.hourly;
    let summary: WeatherForecast;

    if (hourly?.time?.length) {
      const dayTemps = hourly.temperature_2m.filter((_, i) => hourly.time[i]?.startsWith(date));
      const dayCodes = hourly.weather_code.filter((_, i) => hourly.time[i]?.startsWith(date));
      const code = dominantWmoCode(dayCodes);
      const tempMin = dayTemps.length ? Math.round(Math.min(...dayTemps)) : 0;
      const tempMax = dayTemps.length ? Math.round(Math.max(...dayTemps)) : 0;
      const label = getWmoLabel(code);
      summary = {
        date,
        condition: mapWmoToCondition(code),
        tempMin,
        tempMax,
        description: `${label}，${tempMin}°C ~ ${tempMax}°C`,
        isMock: false,
        referenceCity: locationLabel,
      };
    } else {
      summary = await fetchTravelWeather(lat, lng, date, locationLabel);
    }

    return {
      date,
      locationLabel,
      lat,
      lng,
      summary,
      segments,
    };
  } catch {
    return null;
  }
}

export function dailyToTravelWeather(day: DailyWeatherDay, referenceCity: string): WeatherForecast {
  return toForecast(day, referenceCity);
}
