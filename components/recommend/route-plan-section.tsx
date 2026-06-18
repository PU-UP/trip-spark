"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { Loader2, Map, Route } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { TripOrigin } from "@/lib/geolocation/types";
import type { DrivingRoute } from "@/lib/providers/types";

const RouteMapInteractive = dynamic(
  () => import("@/components/recommend/route-map-interactive").then((m) => m.RouteMapInteractive),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[280px] items-center justify-center rounded-xl border bg-slate-50 text-sm text-muted-foreground">
        地图加载中…
      </div>
    ),
  },
);

function estimateToll(distanceKm: number): number {
  return Math.max(0, Math.round(distanceKm * 0.35 - 20));
}

type RoutePlanResponse = {
  origin: TripOrigin;
  route: DrivingRoute;
};

type Props = {
  destinationId: number;
  destName: string;
  destLat: number;
  destLng: number;
  distanceKm: number;
  driveMinutes: number;
  origin: TripOrigin;
};

export function RoutePlanSection({
  destinationId,
  destName,
  destLat,
  destLng,
  distanceKm,
  driveMinutes,
  origin,
}: Props) {
  const [route, setRoute] = useState<DrivingRoute | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handlePlan = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/route", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ destinationId, origin }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(typeof data.error === "string" ? data.error : "路线规划失败");
      }
      const data = (await res.json()) as RoutePlanResponse;
      setRoute(data.route);
    } catch (err) {
      setError(err instanceof Error ? err.message : "路线规划失败");
    } finally {
      setLoading(false);
    }
  };

  const planned = route !== null;
  const display = route ?? {
    distanceKm,
    durationMinutes: driveMinutes,
    tollEstimateYuan: estimateToll(distanceKm),
    trafficSummary: "参考估算，点击按钮获取高德实时路线",
    isMock: true,
  };

  return (
    <div className="space-y-3">
      <div className="rounded-lg border bg-muted/30 p-3">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-sm font-medium">
            <Route className="h-4 w-4 text-emerald-600" />
            自驾路线
            {planned && !display.isMock && (
              <Badge variant="outline" className="border-emerald-300 text-emerald-700">
                高德实时
              </Badge>
            )}
            {planned && display.isMock && (
              <Badge variant="outline">估算路线</Badge>
            )}
          </div>
          {!planned && (
            <Button type="button" size="sm" variant="secondary" onClick={handlePlan} disabled={loading}>
              {loading ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  规划中…
                </>
              ) : (
                <>
                  <Map className="h-3.5 w-3.5" />
                  规划驾车路线
                </>
              )}
            </Button>
          )}
        </div>
        <p className="text-sm">
          {display.distanceKm} km · 约 {display.durationMinutes} 分钟
        </p>
        <p className="text-xs text-muted-foreground">
          从 {origin.label} 出发 · 过路费约 ¥{display.tollEstimateYuan} · {display.trafficSummary}
        </p>
        {error && <p className="mt-2 text-xs text-destructive">{error}</p>}
        {planned && (
          <Button
            type="button"
            size="sm"
            variant="ghost"
            className="mt-2 h-8 px-2 text-xs"
            onClick={handlePlan}
            disabled={loading}
          >
            {loading ? "刷新中…" : "重新规划"}
          </Button>
        )}
      </div>

      {planned && (
        <RouteMapInteractive
          origin={origin}
          destName={destName}
          destLat={destLat}
          destLng={destLng}
          polyline={display.polyline}
          isMock={display.isMock}
        />
      )}
    </div>
  );
}
