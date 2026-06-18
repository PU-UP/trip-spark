import { amapRouteProvider } from "./amap/route";
import { CachedRouteProvider, CachedWeatherProvider } from "./cache";
import { dbXhsProvider } from "./db/xhs";
import { mockRouteProvider } from "./mock/route";
import { openMeteoWeatherProvider } from "./open-meteo/weather";
import type { Providers } from "./types";

function createWeatherProvider() {
  return new CachedWeatherProvider(openMeteoWeatherProvider);
}

function createRouteProvider() {
  const inner = process.env.AMAP_WEB_KEY ? amapRouteProvider : mockRouteProvider;
  return new CachedRouteProvider(inner);
}

export function getProviders(): Providers {
  return {
    weather: createWeatherProvider(),
    route: createRouteProvider(),
    xhs: dbXhsProvider,
  };
}

export * from "./types";
