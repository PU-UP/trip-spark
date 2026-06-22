"use client";

import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import type { DailyWeatherDay } from "@/lib/weather/types";
import { getCachedShanghaiDaily, setCachedShanghaiDaily } from "@/lib/weather/client-cache";

type DailyResponse = {
  location: { lat: number; lng: number; label: string };
  days: DailyWeatherDay[];
};

export function useShanghaiSevenDayForecast() {
  const [loading, setLoading] = useState(true);
  const [days, setDays] = useState<DailyWeatherDay[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    queueMicrotask(() => {
      if (cancelled) return;
      const cached = getCachedShanghaiDaily();
      if (cached?.days?.length) {
        setDays(cached.days);
        setLoading(false);
        return;
      }

      fetch("/api/weather/daily?days=7")
        .then((res) => {
          if (!res.ok) throw new Error("failed");
          return res.json() as Promise<DailyResponse>;
        })
        .then((data) => {
          if (cancelled) return;
          setDays(data.days);
          setCachedShanghaiDaily({ cachedAt: Date.now(), location: data.location, days: data.days });
        })
        .catch(() => {
          if (!cancelled) setError("上海 7 日预报加载失败");
        })
        .finally(() => {
          if (!cancelled) setLoading(false);
        });
    });

    return () => {
      cancelled = true;
    };
  }, []);

  return { loading, days, error };
}

export function ShanghaiWeatherLoading() {
  return (
    <div className="flex items-center gap-2 text-sm text-muted-foreground">
      <Loader2 className="h-4 w-4 animate-spin" />
      加载上海未来 7 天预报…
    </div>
  );
}
