import type { DestinationPlayGuide } from "@/lib/xhs/types";

export type LatLng = {
  lat: number;
  lng: number;
};

export const SHANGHAI_ORIGIN: LatLng = {
  lat: 31.2304,
  lng: 121.4737,
};

export type WeatherCondition = "sunny" | "cloudy" | "light_rain" | "heavy_rain" | "storm";

export type WeatherForecast = {
  date: string;
  condition: WeatherCondition;
  tempMin: number;
  tempMax: number;
  description: string;
  isMock: boolean;
  /** 参考城市（如列表页统一用上海预报时） */
  referenceCity?: string;
};

export type DrivingRoute = {
  distanceKm: number;
  durationMinutes: number;
  tollEstimateYuan: number;
  trafficSummary: string;
  isMock: boolean;
  /** 高德驾车路径折线，格式 lng,lat;lng,lat */
  polyline?: string;
};

export type XhsGuide = {
  title: string;
  url: string;
  summary?: string;
};

export interface WeatherProvider {
  getForecast(lat: number, lng: number, date: string, seedKey?: number): Promise<WeatherForecast>;
}

export interface RouteProvider {
  getDrivingRoute(
    origin: LatLng,
    dest: LatLng,
    fallback?: { distanceKm: number; durationMinutes: number },
  ): Promise<DrivingRoute>;
}

export interface XhsProvider {
  getGuides(destinationId: number): Promise<XhsGuide[]>;
  getPlayGuide(destinationId: number): Promise<DestinationPlayGuide | null>;
}

export type Providers = {
  weather: WeatherProvider;
  route: RouteProvider;
  xhs: XhsProvider;
};
