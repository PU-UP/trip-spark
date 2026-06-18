"use client";

import { useEffect, useRef, useState } from "react";
import AMapLoader from "@amap/amap-jsapi-loader";
import { DEFAULT_ORIGIN, originSourceHint, type TripOrigin } from "@/lib/geolocation/types";
import { parsePolyline } from "@/lib/providers/amap/polyline";

type Props = {
  origin: TripOrigin;
  destName: string;
  destLat: number;
  destLng: number;
  polyline?: string;
  isMock: boolean;
};

function markerHtml(label: string, sub: string, color: string): string {
  return `<div style="display:flex;flex-direction:column;align-items:center;transform:translate(-50%,-100%);">
    <div style="background:${color};color:#fff;font-size:12px;font-weight:600;padding:4px 10px;border-radius:999px;box-shadow:0 2px 8px rgba(0,0,0,.25);white-space:nowrap;">${label}</div>
    <div style="width:0;height:0;border-left:6px solid transparent;border-right:6px solid transparent;border-top:8px solid ${color};margin-top:-1px;"></div>
    <div style="font-size:10px;color:#334155;margin-top:4px;background:rgba(255,255,255,.9);padding:2px 6px;border-radius:4px;max-width:120px;text-align:center;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${sub}</div>
  </div>`;
}

export function RouteMapInteractive({ origin, destName, destLat, destLng, polyline, isMock }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<unknown>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const mapKey = process.env.NEXT_PUBLIC_AMAP_WEB_KEY;

  useEffect(() => {
    if (!mapKey || !containerRef.current) {
      setError("未配置地图 Key（NEXT_PUBLIC_AMAP_WEB_KEY）");
      setLoading(false);
      return;
    }

    let cancelled = false;

    AMapLoader.load({
      key: mapKey,
      version: "2.0",
      plugins: ["AMap.Scale", "AMap.ToolBar"],
    })
      .then((AMap) => {
        if (cancelled || !containerRef.current) return;

        const pathPoints = parsePolyline(polyline);
        const path =
          pathPoints.length > 1
            ? pathPoints
            : [
                [origin.lng, origin.lat],
                [destLng, destLat],
              ];

        const map = new AMap.Map(containerRef.current, {
          viewMode: "2D",
          zoom: 9,
          mapStyle: "amap://styles/fresh",
          pitch: 0,
        });
        mapRef.current = map;

        const routeLine = new AMap.Polyline({
          path,
          strokeColor: isMock ? "#94a3b8" : "#0d9488",
          strokeWeight: 7,
          strokeOpacity: 0.92,
          lineJoin: "round",
          lineCap: "round",
          showDir: true,
          isOutline: true,
          outlineColor: "#ffffff",
          borderWeight: 2,
          strokeStyle: isMock ? "dashed" : "solid",
        });
        map.add(routeLine);

        const startMarker = new AMap.Marker({
          position: [origin.lng, origin.lat],
          content: markerHtml("起点", origin.label, "#059669"),
          offset: new AMap.Pixel(0, 0),
          zIndex: 200,
        });
        const endMarker = new AMap.Marker({
          position: [destLng, destLat],
          content: markerHtml("终点", destName, "#dc2626"),
          offset: new AMap.Pixel(0, 0),
          zIndex: 200,
        });
        map.add([startMarker, endMarker]);

        map.addControl(new AMap.Scale());
        map.addControl(
          new AMap.ToolBar({
            position: { right: "12px", top: "12px" },
          }),
        );

        map.setFitView([routeLine, startMarker, endMarker], false, [56, 56, 56, 56]);
        setLoading(false);
      })
      .catch(() => {
        if (!cancelled) {
          setError("地图加载失败，请检查 Key 是否已开通 JS API 并允许 localhost");
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
      if (mapRef.current && typeof (mapRef.current as { destroy?: () => void }).destroy === "function") {
        (mapRef.current as { destroy: () => void }).destroy();
      }
      mapRef.current = null;
    };
  }, [mapKey, origin.lat, origin.lng, origin.label, destLat, destLng, destName, polyline, isMock]);

  return (
    <div className="overflow-hidden rounded-xl border shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b bg-gradient-to-r from-emerald-50 to-sky-50 px-4 py-2.5">
        <p className="text-sm font-medium text-slate-800">
          路线预览
          <span className="ml-2 font-normal text-muted-foreground">
            {origin.label} → {destName}
          </span>
        </p>
        <div className="flex items-center gap-3 text-xs text-slate-600">
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-600" />
            起点
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-full bg-red-600" />
            终点
          </span>
        </div>
      </div>
      <div className="relative h-[280px] w-full bg-slate-100">
        <div ref={containerRef} className="h-full w-full" />
        {loading && (
          <div className="absolute inset-0 flex items-center justify-center bg-slate-100/80 text-sm text-muted-foreground">
            地图加载中…
          </div>
        )}
        {error && (
          <div className="absolute inset-0 flex items-center justify-center bg-slate-50 p-4 text-center text-sm text-muted-foreground">
            {error}
          </div>
        )}
      </div>
      <p className="border-t bg-muted/30 px-4 py-2 text-xs text-muted-foreground">
        {originSourceHint(origin.source)}
        {isMock ? " · 路线为本地估算（虚线）" : " · 路线来自高德驾车规划"}
      </p>
    </div>
  );
}
