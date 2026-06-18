"use client";

import Link from "next/link";
import dynamic from "next/dynamic";
import { useMemo, useState } from "react";
import { Car, Clock, MapPin, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { MapDestination } from "@/components/home/destinations-map";

const DestinationsMap = dynamic(
  () => import("@/components/home/destinations-map").then((m) => m.DestinationsMap),
  {
    ssr: false,
    loading: () => (
      <div className="flex min-h-[420px] items-center justify-center rounded-xl border bg-slate-50 text-sm text-muted-foreground">
        地图加载中…
      </div>
    ),
  },
);

export type HomeDestination = MapDestination & {
  description: string;
  tags: string[];
  driveMinutes: number;
  distanceKm: number;
  budgetLevel: number;
};

type Props = {
  destinations: HomeDestination[];
};

export function HomePageContent({ destinations }: Props) {
  const [selectedId, setSelectedId] = useState<number | null>(null);

  const selected = useMemo(
    () => destinations.find((d) => d.id === selectedId) ?? null,
    [destinations, selectedId],
  );

  const driveRange = useMemo(() => {
    if (destinations.length === 0) return null;
    const minutes = destinations.map((d) => d.driveMinutes);
    return { min: Math.min(...minutes), max: Math.max(...minutes) };
  }, [destinations]);

  return (
    <div className="space-y-6">
      <section className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="mb-2 flex items-center gap-2 text-teal-700">
            <Sparkles className="h-4 w-4" />
            <span className="text-sm font-medium">上海周末 · 自驾出发</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">探索上海周边自驾目的地</h1>
          <p className="mt-2 max-w-xl text-muted-foreground">
            地图上标记了 {destinations.length} 个精选去处，点击标记查看详情，或直接开始智能推荐。
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap gap-2">
          <Button asChild>
            <Link href="/recommend">
              <Car className="h-4 w-4" />
              开始推荐
            </Link>
          </Button>
          <Button variant="outline" asChild>
            <Link href="/destinations">
              <MapPin className="h-4 w-4" />
              管理目的地
            </Link>
          </Button>
        </div>
      </section>

      <section className="grid gap-4 lg:grid-cols-[1fr_300px]">
        <div className="overflow-hidden rounded-xl border shadow-sm">
          <div className="flex items-center justify-between border-b bg-gradient-to-r from-emerald-50 to-sky-50 px-4 py-2.5">
            <p className="text-sm font-medium text-slate-800">上海周边目的地分布</p>
            <div className="flex items-center gap-3 text-xs text-slate-600">
              <span className="inline-flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-600" />
                上海
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-full bg-teal-600" />
                目的地
              </span>
            </div>
          </div>
          <DestinationsMap
            destinations={destinations}
            selectedId={selectedId}
            onSelect={setSelectedId}
          />
        </div>

        <aside className="space-y-4">
          {selected ? (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">{selected.name}</CardTitle>
                <CardDescription className="flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5" />
                  {selected.region}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <p className="text-sm text-muted-foreground">{selected.description}</p>
                <div className="flex items-center gap-1 text-sm text-muted-foreground">
                  <Clock className="h-3.5 w-3.5" />
                  约 {selected.driveMinutes} 分钟 · {selected.distanceKm} km
                </div>
                <div className="flex flex-wrap gap-1">
                  {selected.tags.map((tag) => (
                    <Badge key={tag} variant="outline">
                      {tag}
                    </Badge>
                  ))}
                </div>
                <Button className="w-full" asChild>
                  <Link href="/recommend">按偏好推荐类似目的地</Link>
                </Button>
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">地图概览</CardTitle>
                <CardDescription>点击地图上的标记查看目的地详情</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3 text-sm text-muted-foreground">
                <p>
                  已收录 <span className="font-medium text-foreground">{destinations.length}</span> 个上海周边自驾目的地
                </p>
                {driveRange && (
                  <p>
                    车程范围约{" "}
                    <span className="font-medium text-foreground">
                      {driveRange.min}–{driveRange.max}
                    </span>{" "}
                    分钟
                  </p>
                )}
                <p>覆盖江浙沪多个方向，从水乡古镇到山林湖海。</p>
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">快速浏览</CardTitle>
            </CardHeader>
            <CardContent className="max-h-[240px] space-y-1 overflow-y-auto p-0 pt-0">
              {destinations.map((dest) => (
                <button
                  key={dest.id}
                  type="button"
                  onClick={() => setSelectedId(dest.id)}
                  className={`flex w-full items-center justify-between px-4 py-2 text-left text-sm transition-colors hover:bg-muted/60 ${
                    selectedId === dest.id ? "bg-teal-50 text-teal-900" : ""
                  }`}
                >
                  <span className="truncate font-medium">{dest.name}</span>
                  <span className="ml-2 shrink-0 text-xs text-muted-foreground">{dest.driveMinutes} 分钟</span>
                </button>
              ))}
            </CardContent>
          </Card>
        </aside>
      </section>
    </div>
  );
}
