"use client";

import { useState } from "react";
import { ChevronDown, ChevronUp, ExternalLink, MapPinned } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { DestinationPlayGuide } from "@/lib/xhs/types";
import type { XhsGuide } from "@/lib/providers/types";
import type { UserPreferences } from "@/lib/recommend/types";
import { COMPANION_TAG_BOOST } from "@/lib/recommend/types";

type Props = {
  playGuide: DestinationPlayGuide | null;
  xhsGuides: XhsGuide[];
  preferences?: UserPreferences;
};

function preferredTags(preferences?: UserPreferences): string[] {
  if (!preferences) return [];
  return [...new Set([...preferences.tags, ...COMPANION_TAG_BOOST[preferences.companion]])];
}

function ItineraryList({
  title,
  blocks,
  highlightTags,
}: {
  title: string;
  blocks: DestinationPlayGuide["itineraries"]["halfDay"];
  highlightTags: string[];
}) {
  if (!blocks?.length) return null;

  return (
    <div>
      <p className="mb-2 text-sm font-medium">{title}</p>
      <div className="space-y-2">
        {blocks.map((block) => (
          <div key={`${block.period}-${block.title}`} className="rounded-md border bg-background/80 px-3 py-2 text-sm">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="outline">{block.period}</Badge>
              <span className="font-medium">{block.title}</span>
            </div>
            <p className="mt-1 text-muted-foreground">{block.detail}</p>
          </div>
        ))}
      </div>
      {highlightTags.length > 0 && (
        <p className="mt-2 text-xs text-sky-700">与您偏好相关：{highlightTags.join("、")}</p>
      )}
    </div>
  );
}

export function PlayGuideSection({ playGuide, xhsGuides, preferences }: Props) {
  const [itineraryOpen, setItineraryOpen] = useState(true);
  const preferred = preferredTags(preferences);

  if (!playGuide) {
    if (xhsGuides.length === 0) return null;
    return (
      <div>
        <p className="mb-2 text-sm font-medium">小红书攻略</p>
        <ul className="space-y-2">
          {xhsGuides.map((guide) => (
            <li key={guide.url}>
              <a
                href={guide.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1 text-sm text-primary hover:underline"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                {guide.title}
                {guide.summary && <span className="text-muted-foreground"> — {guide.summary}</span>}
              </a>
            </li>
          ))}
        </ul>
      </div>
    );
  }

  const matchedActivityTags = playGuide.activityTags.filter((tag) => preferred.includes(tag));
  const sources = playGuide.sources.length > 0 ? playGuide.sources : xhsGuides;
  const hasItinerary =
    (playGuide.itineraries.halfDay?.length ?? 0) > 0 ||
    (playGuide.itineraries.fullDay?.length ?? 0) > 0;

  return (
    <div className="rounded-lg border bg-muted/30 p-3 space-y-3">
      <div className="flex items-center gap-1.5 text-sm font-medium">
        <MapPinned className="h-4 w-4 text-emerald-600" />
        玩法攻略
        <Badge variant="outline" className="ml-1 text-xs">
          综合小红书笔记整理
        </Badge>
      </div>

      <p className="text-sm text-muted-foreground">{playGuide.tldr}</p>

      <ul className="list-inside list-disc space-y-0.5 text-sm">
        {playGuide.highlights.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>

      {playGuide.foodAndSpots && playGuide.foodAndSpots.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {playGuide.foodAndSpots.map((spot) => (
            <Badge key={spot} variant="secondary">
              {spot}
            </Badge>
          ))}
        </div>
      )}

      {hasItinerary && (
        <div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-auto px-0 text-sm"
            onClick={() => setItineraryOpen((open) => !open)}
          >
            {itineraryOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            推荐动线
          </Button>
          {itineraryOpen && (
            <div className="mt-2 space-y-3">
              <ItineraryList
                title="半日路线"
                blocks={playGuide.itineraries.halfDay}
                highlightTags={matchedActivityTags}
              />
              <ItineraryList
                title="一日路线"
                blocks={playGuide.itineraries.fullDay}
                highlightTags={matchedActivityTags}
              />
            </div>
          )}
        </div>
      )}

      {(playGuide.practicalTips.parking ||
        playGuide.practicalTips.budget ||
        playGuide.practicalTips.bestSeason ||
        playGuide.practicalTips.rainyAlternative) && (
        <div className="rounded-md border bg-background/80 px-3 py-2 text-sm">
          <p className="mb-1 font-medium">实用信息</p>
          <ul className="space-y-0.5 text-muted-foreground">
            {playGuide.practicalTips.parking && <li>停车：{playGuide.practicalTips.parking}</li>}
            {playGuide.practicalTips.budget && <li>预算：{playGuide.practicalTips.budget}</li>}
            {playGuide.practicalTips.bestSeason && <li>最佳季节：{playGuide.practicalTips.bestSeason}</li>}
            {playGuide.practicalTips.rainyAlternative && (
              <li>雨天备选：{playGuide.practicalTips.rainyAlternative}</li>
            )}
          </ul>
        </div>
      )}

      {sources.length > 0 && (
        <div>
          <p className="mb-1 text-xs text-muted-foreground">参考笔记（点击跳转原文）</p>
          <ul className="space-y-1">
            {sources.map((source) => (
              <li key={source.url}>
                <a
                  href={source.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1 text-sm text-primary hover:underline"
                >
                  <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                  {source.title}
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
