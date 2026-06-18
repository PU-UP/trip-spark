export function buildDailyForecastCacheKey(lat: number, lng: number, days: number): string {
  return `weather-daily:${lng.toFixed(4)},${lat.toFixed(4)}:${days}`;
}

export function buildWeatherDetailCacheKey(lat: number, lng: number, date: string): string {
  return `weather-detail:${lng.toFixed(4)},${lat.toFixed(4)}:${date}`;
}
