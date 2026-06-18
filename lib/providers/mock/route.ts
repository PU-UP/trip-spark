import type { DrivingRoute, LatLng, RouteProvider } from "../types";

export class MockRouteProvider implements RouteProvider {
  async getDrivingRoute(
    _origin: LatLng,
    _dest: LatLng,
    fallback?: { distanceKm: number; durationMinutes: number },
  ): Promise<DrivingRoute> {
    const distanceKm = fallback?.distanceKm ?? 100;
    const durationMinutes = fallback?.durationMinutes ?? 90;
    const tollEstimateYuan = Math.max(0, Math.round(distanceKm * 0.35 - 20));

    const trafficOptions = ["路况良好", "部分路段缓行", "周末出城略堵，建议早出发"];
    const trafficSummary = trafficOptions[distanceKm % trafficOptions.length];

    return {
      distanceKm,
      durationMinutes,
      tollEstimateYuan,
      trafficSummary,
      isMock: true,
    };
  }
}

export const mockRouteProvider = new MockRouteProvider();
