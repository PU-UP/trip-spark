import type { DrivingRoute, LatLng, RouteProvider } from "../types";
import { mergeStepPolylines } from "./polyline";

type AmapStep = { polyline: string };

type AmapPath = {
  distance: string;
  duration: string;
  tolls: string;
  traffic_lights: string;
  restriction?: string;
  steps?: AmapStep[];
};

type AmapDrivingResponse = {
  status: string;
  info: string;
  route?: {
    paths?: AmapPath[];
  };
};

function formatCoord({ lng, lat }: LatLng): string {
  return `${lng},${lat}`;
}

function buildTrafficSummary(path: AmapPath): string {
  const lights = Number(path.traffic_lights);
  if (path.restriction === "1") return "途经限行区域，请留意政策";
  if (lights > 25) return "红绿灯较多，建议预留缓冲时间";
  if (lights > 12) return "部分路段缓行";
  return "路况良好";
}

export class AmapRouteProvider implements RouteProvider {
  async getDrivingRoute(
    origin: LatLng,
    dest: LatLng,
    fallback?: { distanceKm: number; durationMinutes: number },
  ): Promise<DrivingRoute> {
    const key = process.env.AMAP_WEB_KEY;
    if (!key) {
      return this.fallbackRoute(fallback, "高德 API 未配置");
    }

    try {
      const params = new URLSearchParams({
        key,
        origin: formatCoord(origin),
        destination: formatCoord(dest),
        extensions: "all",
        strategy: "10",
      });

      const res = await fetch(`https://restapi.amap.com/v3/direction/driving?${params.toString()}`, {
        next: { revalidate: 0 },
      });

      if (!res.ok) {
        return this.fallbackRoute(fallback, "高德路线请求失败");
      }

      const data = (await res.json()) as AmapDrivingResponse;
      const path = data.route?.paths?.[0];

      if (data.status !== "1" || !path) {
        return this.fallbackRoute(fallback, data.info || "高德未返回路线");
      }

      const distanceKm = Math.round(Number(path.distance) / 1000);
      const polyline = path.steps?.length ? mergeStepPolylines(path.steps) : undefined;

      return {
        distanceKm,
        durationMinutes: Math.ceil(Number(path.duration) / 60),
        tollEstimateYuan: Math.round(Number(path.tolls) || 0),
        trafficSummary: buildTrafficSummary(path),
        isMock: false,
        polyline,
      };
    } catch {
      return this.fallbackRoute(fallback, "路线数据来自本地估算");
    }
  }

  private fallbackRoute(
    fallback: { distanceKm: number; durationMinutes: number } | undefined,
    summary: string,
  ): DrivingRoute {
    const distanceKm = fallback?.distanceKm ?? 0;
    const durationMinutes = fallback?.durationMinutes ?? 0;
    return {
      distanceKm,
      durationMinutes,
      tollEstimateYuan: Math.max(0, Math.round(distanceKm * 0.35 - 20)),
      trafficSummary: summary,
      isMock: true,
    };
  }
}

export const amapRouteProvider = new AmapRouteProvider();
