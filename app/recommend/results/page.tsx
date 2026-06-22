"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ResultCard } from "@/components/recommend/result-card";
import type { RecommendResponse } from "@/lib/recommend/types";
import { normalizeRecommendResponse, SESSION_KEY } from "@/lib/recommend/session";

export default function RecommendResultsPage() {
  const [data, setData] = useState<RecommendResponse | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let cancelled = false;

    queueMicrotask(() => {
      if (cancelled) return;
      const raw = sessionStorage.getItem(SESSION_KEY);
      if (raw) {
        try {
          setData(normalizeRecommendResponse(JSON.parse(raw)));
        } catch {
          setData(null);
        }
      }
      setLoaded(true);
    });

    return () => {
      cancelled = true;
    };
  }, []);

  if (!loaded) {
    return <p className="text-muted-foreground">加载中...</p>;
  }

  if (!data) {
    return (
      <div className="mx-auto max-w-lg space-y-4 text-center">
        <p className="text-muted-foreground">暂无推荐结果，请先填写偏好。</p>
        <Button asChild>
          <Link href="/recommend">去填写偏好</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">推荐结果</h1>
          <p className="text-muted-foreground">
            出行日期 {data.preferences.travelDate} · 从 {data.origin.label} 出发 · Top {data.results.length} 推荐
          </p>
        </div>
        <Button variant="outline" asChild>
          <Link href="/recommend">
            <ArrowLeft className="h-4 w-4" />
            重新推荐
          </Link>
        </Button>
      </div>

      {data.results.length === 0 ? (
        <div className="rounded-xl border border-dashed p-8 text-center">
          <p className="mb-2 font-medium">没有找到合适的目的地</p>
          <p className="mb-4 text-sm text-muted-foreground">
            试试放宽驾车时长、减少兴趣标签，或关闭「避开雨天目的地」选项。
          </p>
          <Button asChild>
            <Link href="/recommend">调整偏好</Link>
          </Button>
        </div>
      ) : (
        <div className="grid gap-6">
          {data.results.map((result, index) => (
            <ResultCard
              key={result.destinationId}
              result={result}
              rank={index + 1}
              origin={data.origin}
              travelDate={data.preferences.travelDate}
              travelWeather={data.travelWeather}
              preferences={data.preferences}
            />
          ))}
        </div>
      )}
    </div>
  );
}
