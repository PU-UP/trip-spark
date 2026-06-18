"use client";

import { useState } from "react";
import { Cloud, MapPin, Navigation } from "lucide-react";
import { DestinationCover } from "@/components/destinations/destination-cover";
import { RoutePlanSection } from "@/components/recommend/route-plan-section";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { WeatherConditionIcon } from "@/components/weather/weather-condition-icon";
import { WeatherDetailPanel } from "@/components/weather/weather-detail-panel";
import type { TripOrigin } from "@/lib/geolocation/types";
import { DEFAULT_ORIGIN } from "@/lib/geolocation/types";
import type { WeatherForecast } from "@/lib/providers/types";
import { PlayGuideSection } from "@/components/recommend/play-guide-section";
import type { ScoredDestination, UserPreferences } from "@/lib/recommend/types";
import { buildAmapNavigationUrl, buildBaiduMapUrl } from "@/lib/utils";

type Props = {
  result: ScoredDestination;
  rank: number;
  origin: TripOrigin;
  travelDate: string;
  travelWeather: WeatherForecast;
  preferences: UserPreferences;
};

export function ResultCard({ result, rank, origin: originProp, travelDate, travelWeather, preferences }: Props) {
  const origin = originProp ?? DEFAULT_ORIGIN;
  const amapUrl = buildAmapNavigationUrl(result.name, result.lat, result.lng, origin);
  const baiduUrl = buildBaiduMapUrl(result.name, result.lat, result.lng);
  const [detailOpen, setDetailOpen] = useState(false);
  const referenceCity = travelWeather.referenceCity ?? "上海";

  return (
    <>
      <Card className="overflow-hidden pt-0">
        <DestinationCover
          name={result.name}
          region={result.region}
          coverImage={result.coverImage}
          className="rounded-none"
        />
        <CardHeader>
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="mb-1 flex flex-wrap items-center gap-2">
                <Badge>#{rank}</Badge>
                <Badge variant="secondary">匹配 {result.score} 分</Badge>
              </div>
              <CardTitle className="text-xl">{result.name}</CardTitle>
              <CardDescription className="mt-1 flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5" />
                {result.region}
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-muted-foreground">{result.description}</p>

          <div className="flex flex-wrap gap-1">
            {result.tags.map((tag) => (
              <Badge key={tag} variant="outline">
                {tag}
              </Badge>
            ))}
          </div>

          {result.reasons.length > 0 && (
            <div>
              <p className="mb-1 text-sm font-medium">推荐理由</p>
              <ul className="list-inside list-disc space-y-0.5 text-sm text-muted-foreground">
                {result.reasons.map((reason) => (
                  <li key={reason}>{reason}</li>
                ))}
              </ul>
            </div>
          )}

          <div className="rounded-lg border bg-muted/30 p-3">
            <div
              className={
                detailOpen
                  ? "grid gap-3 md:grid-cols-2 md:items-start"
                  : undefined
              }
            >
              <div>
                <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-sm font-medium">
                    <Cloud className="h-4 w-4 text-sky-600" />
                    出行日天气（{referenceCity}参考）
                  </div>
                  {travelWeather.isMock ? (
                    <Badge variant="outline">模拟</Badge>
                  ) : (
                    <Badge variant="outline" className="border-sky-300 text-sky-700">
                      预报
                    </Badge>
                  )}
                </div>
                <p className="text-sm">
                  <WeatherConditionIcon condition={travelWeather.condition} className="mr-1 text-base" />
                  {travelWeather.description}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  列表与打分均使用{referenceCity}出行日预报；目的地当地天气可能略有差异。
                </p>
                <Button
                  type="button"
                  variant="link"
                  className="mt-1 h-auto p-0 text-sm"
                  onClick={() => setDetailOpen((open) => !open)}
                >
                  {detailOpen
                    ? "收起当地天气 ↑"
                    : `查看 ${result.name} 当地分时段天气 →`}
                </Button>
              </div>

              <WeatherDetailPanel
                expanded={detailOpen}
                lat={result.lat}
                lng={result.lng}
                date={travelDate}
                locationLabel={result.name}
              />
            </div>
          </div>

          <RoutePlanSection
            destinationId={result.destinationId}
            destName={result.name}
            destLat={result.lat}
            destLng={result.lng}
            distanceKm={result.distanceKm}
            driveMinutes={result.driveMinutes}
            origin={origin}
          />

          <PlayGuideSection
            playGuide={result.playGuide}
            xhsGuides={result.xhsGuides}
            preferences={preferences}
          />
        </CardContent>
        <CardFooter className="flex flex-wrap gap-2">
          <Button variant="default" size="sm" asChild>
            <a href={amapUrl} target="_blank" rel="noopener noreferrer">
              <Navigation className="h-3.5 w-3.5" />
              高德导航
            </a>
          </Button>
          <Button variant="outline" size="sm" asChild>
            <a href={baiduUrl} target="_blank" rel="noopener noreferrer">
              <MapPin className="h-3.5 w-3.5" />
              百度地图
            </a>
          </Button>
        </CardFooter>
      </Card>
    </>
  );
}
