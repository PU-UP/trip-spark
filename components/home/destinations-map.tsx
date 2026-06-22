"use client";

import { useEffect, useRef, useState } from "react";
import AMapLoader from "@amap/amap-jsapi-loader";
import { DEFAULT_ORIGIN } from "@/lib/geolocation/types";

export type MapDestination = {
  id: number;
  name: string;
  region: string;
  lat: number;
  lng: number;
};

type Props = {
  destinations: MapDestination[];
  selectedId: number | null;
  onSelect: (id: number) => void;
};

function markerHtml(label: string, color: string, active: boolean): string {
  const scale = active ? 1.08 : 1;
  return `<div style="display:flex;flex-direction:column;align-items:center;transform:translate(-50%,-100%) scale(${scale});transition:transform .15s;">
    <div style="background:${color};color:#fff;font-size:11px;font-weight:600;padding:3px 9px;border-radius:999px;box-shadow:0 2px 8px rgba(0,0,0,.22);white-space:nowrap;max-width:96px;overflow:hidden;text-overflow:ellipsis;">${label}</div>
    <div style="width:0;height:0;border-left:5px solid transparent;border-right:5px solid transparent;border-top:7px solid ${color};margin-top:-1px;"></div>
  </div>`;
}

export function DestinationsMap({ destinations, selectedId, onSelect }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<unknown>(null);
  const markerByIdRef = useRef<Map<number, { setContent: (html: string) => void }>>(new Map());
  const onSelectRef = useRef(onSelect);
  const selectedIdRef = useRef(selectedId);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const mapKey = process.env.NEXT_PUBLIC_AMAP_WEB_KEY;

  useEffect(() => {
    onSelectRef.current = onSelect;
  }, [onSelect]);

  useEffect(() => {
    selectedIdRef.current = selectedId;
  }, [selectedId]);

  useEffect(() => {
    if (!mapKey || !containerRef.current) {
      setError("未配置地图 Key（NEXT_PUBLIC_AMAP_WEB_KEY）");
      setLoading(false);
      return;
    }

    let cancelled = false;
    const markers = new Map<number, { setContent: (html: string) => void }>();
    markerByIdRef.current = markers;

    AMapLoader.load({
      key: mapKey,
      version: "2.0",
      plugins: ["AMap.Scale", "AMap.ToolBar"],
    })
      .then((AMap) => {
        if (cancelled || !containerRef.current) return;

        const map = new AMap.Map(containerRef.current, {
          viewMode: "2D",
          zoom: 8,
          center: [DEFAULT_ORIGIN.lng, DEFAULT_ORIGIN.lat],
          mapStyle: "amap://styles/fresh",
        });
        mapRef.current = map;

        const originMarker = new AMap.Marker({
          position: [DEFAULT_ORIGIN.lng, DEFAULT_ORIGIN.lat],
          content: markerHtml("上海", "#059669", false),
          zIndex: 300,
        });

        const destMarkers = destinations.map((dest) => {
          const marker = new AMap.Marker({
            position: [dest.lng, dest.lat],
            content: markerHtml(dest.name, "#0d9488", false),
            zIndex: selectedIdRef.current === dest.id ? 200 : 100,
          });
          marker.on("click", () => onSelectRef.current(dest.id));
          markers.set(dest.id, marker);
          return marker;
        });

        map.add([originMarker, ...destMarkers]);
        map.addControl(new AMap.Scale());
        map.addControl(new AMap.ToolBar({ position: { right: "12px", top: "12px" } }));
        map.setFitView([originMarker, ...destMarkers], false, [48, 48, 48, 48]);
        setLoading(false);
      })
      .catch(() => {
        if (!cancelled) {
          setError("地图加载失败，请检查 Key 是否已开通 JS API");
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
      markers.clear();
      if (mapRef.current && typeof (mapRef.current as { destroy?: () => void }).destroy === "function") {
        (mapRef.current as { destroy: () => void }).destroy();
      }
      mapRef.current = null;
    };
  }, [mapKey, destinations]);

  useEffect(() => {
    for (const dest of destinations) {
      const marker = markerByIdRef.current.get(dest.id);
      if (!marker) continue;
      const active = selectedId === dest.id;
      marker.setContent(markerHtml(dest.name, active ? "#0f766e" : "#0d9488", active));
    }
  }, [selectedId, destinations]);

  return (
    <div className="relative h-[min(520px,62vh)] min-h-[420px] w-full bg-slate-100">
      <div ref={containerRef} className="h-full w-full" />
      {loading && !error && (
        <div className="absolute inset-0 flex items-center justify-center bg-slate-100/80 text-sm text-muted-foreground">
          地图加载中…
        </div>
      )}
      {error && (
        <FallbackMap destinations={destinations} selectedId={selectedId} onSelect={onSelect} message={error} />
      )}
    </div>
  );
}

function FallbackMap({
  destinations,
  selectedId,
  onSelect,
  message,
}: Props & { message: string }) {
  const lngs = destinations.map((d) => d.lng);
  const lats = destinations.map((d) => d.lat);
  const minLng = Math.min(DEFAULT_ORIGIN.lng, ...lngs) - 0.3;
  const maxLng = Math.max(DEFAULT_ORIGIN.lng, ...lngs) + 0.3;
  const minLat = Math.min(DEFAULT_ORIGIN.lat, ...lats) - 0.2;
  const maxLat = Math.max(DEFAULT_ORIGIN.lat, ...lats) + 0.2;

  function toPercent(lat: number, lng: number) {
    const left = ((lng - minLng) / (maxLng - minLng)) * 100;
    const top = (1 - (lat - minLat) / (maxLat - minLat)) * 100;
    return { left: `${left}%`, top: `${top}%` };
  }

  const originPos = toPercent(DEFAULT_ORIGIN.lat, DEFAULT_ORIGIN.lng);

  return (
    <div className="absolute inset-0 flex flex-col bg-gradient-to-br from-sky-50 to-emerald-50">
      <div className="relative flex-1">
        <div
          className="absolute z-10 -translate-x-1/2 -translate-y-full"
          style={{ left: originPos.left, top: originPos.top }}
        >
          <span className="rounded-full bg-emerald-600 px-2 py-0.5 text-xs font-medium text-white shadow">上海</span>
        </div>
        {destinations.map((dest) => {
          const pos = toPercent(dest.lat, dest.lng);
          const active = selectedId === dest.id;
          return (
            <button
              key={dest.id}
              type="button"
              className="absolute z-10 -translate-x-1/2 -translate-y-full"
              style={{ left: pos.left, top: pos.top }}
              onClick={() => onSelect(dest.id)}
            >
              <span
                className={`rounded-full px-2 py-0.5 text-xs font-medium text-white shadow transition-transform ${
                  active ? "scale-110 bg-teal-700" : "bg-teal-600 hover:scale-105"
                }`}
              >
                {dest.name}
              </span>
            </button>
          );
        })}
      </div>
      <p className="border-t bg-white/70 px-4 py-2 text-center text-xs text-muted-foreground">{message}</p>
    </div>
  );
}
