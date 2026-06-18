"use client";

import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { WeatherConditionIcon } from "@/components/weather/weather-condition-icon";
import type { WeatherDayDetail } from "@/lib/weather/types";

type Props = {
  expanded: boolean;
  lat: number;
  lng: number;
  date: string;
  locationLabel: string;
};

export function WeatherDetailPanel({ expanded, lat, lng, date, locationLabel }: Props) {
  const [loading, setLoading] = useState(false);
  const [detail, setDetail] = useState<WeatherDayDetail | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!expanded) return;

    setLoading(true);
    setError(null);
    const params = new URLSearchParams({
      lat: String(lat),
      lng: String(lng),
      date,
      label: locationLabel,
    });

    fetch(`/api/weather/detail?${params.toString()}`)
      .then((res) => {
        if (!res.ok) throw new Error("failed");
        return res.json() as Promise<WeatherDayDetail>;
      })
      .then(setDetail)
      .catch(() => {
        setDetail(null);
        setError("无法加载目的地天气详情");
      })
      .finally(() => setLoading(false));
  }, [expanded, lat, lng, date, locationLabel]);

  if (!expanded) return null;

  return (
    <div className="rounded-lg border border-sky-200 bg-sky-50/50 p-3">
      <p className="text-sm font-medium text-sky-900">{locationLabel} · 当地分时段</p>
      <p className="mt-0.5 text-xs text-muted-foreground">{date} · 可能与上海参考预报略有差异</p>

      {loading && (
        <div className="flex items-center gap-2 py-4 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" />
          加载中…
        </div>
      )}

      {!loading && error && <p className="mt-2 text-sm text-destructive">{error}</p>}

      {!loading && detail && (
        <div className="mt-3 space-y-3">
          <div className="rounded-md border border-sky-100 bg-background/80 px-3 py-2 text-sm">
            <p className="text-xs font-medium text-muted-foreground">全天概况</p>
            <p className="mt-1 flex items-center gap-2">
              <WeatherConditionIcon condition={detail.summary.condition} className="text-base" />
              {detail.summary.description}
            </p>
          </div>

          <div className="grid gap-1.5">
            {detail.segments.map((segment) => (
              <div
                key={segment.key}
                className="flex items-center justify-between rounded-md border border-sky-100 bg-background/80 px-2.5 py-1.5 text-sm"
              >
                <div>
                  <p className="font-medium">{segment.label}</p>
                  <p className="text-xs text-muted-foreground">{segment.timeRange}</p>
                </div>
                <div className="flex items-center gap-1.5 text-right">
                  <WeatherConditionIcon condition={segment.condition} className="text-sm" />
                  <span className="text-xs text-muted-foreground">{segment.description}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
