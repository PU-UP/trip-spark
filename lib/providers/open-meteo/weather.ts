import type { WeatherProvider } from "../types";
import { fetchTravelWeather } from "@/lib/weather/open-meteo";

export class OpenMeteoWeatherProvider implements WeatherProvider {
  async getForecast(lat: number, lng: number, date: string, seedKey = 0): Promise<import("../types").WeatherForecast> {
    void seedKey;
    return fetchTravelWeather(lat, lng, date);
  }
}

export const openMeteoWeatherProvider = new OpenMeteoWeatherProvider();
