import type { XhsLink } from "@/lib/db/schema";
import { isPlaceholderCoverUrl } from "@/lib/destinations/cover-image";
import {
  isMinimaxConfigured,
  minimaxChatCompletion,
  parseJsonFromLlm,
} from "@/lib/llm/minimax";
import { finalizePlayGuideDraft } from "@/lib/llm/synthesize-guide";
import type { DestinationFormValues } from "@/lib/recommend/types";
import type { DestinationPlayGuide } from "@/lib/xhs/types";

function dedupeXhsLinks(links: XhsLink[]): XhsLink[] {
  const seen = new Set<string>();
  const result: XhsLink[] = [];
  for (const link of links) {
    if (!link.url || seen.has(link.url)) continue;
    seen.add(link.url);
    result.push(link);
  }
  return result;
}

function mergeProfilesRule(
  existing: DestinationFormValues,
  synthesized: DestinationFormValues,
): DestinationFormValues {
  return {
    name: existing.name,
    region: synthesized.region !== "待确认" ? synthesized.region : existing.region,
    description:
      synthesized.description.length >= existing.description.length
        ? synthesized.description
        : existing.description,
    lat: synthesized.lat,
    lng: synthesized.lng,
    driveMinutes: synthesized.driveMinutes,
    distanceKm: synthesized.distanceKm,
    tags: [...new Set([...existing.tags, ...synthesized.tags])],
    budgetLevel: Math.max(existing.budgetLevel, synthesized.budgetLevel) as 1 | 2 | 3,
    rainFriendly: existing.rainFriendly || synthesized.rainFriendly,
    bestMonths: [...new Set([...existing.bestMonths, ...synthesized.bestMonths])].sort(
      (a, b) => a - b,
    ),
    xhsLinks: dedupeXhsLinks([...existing.xhsLinks, ...synthesized.xhsLinks]),
    coverImage: isPlaceholderCoverUrl(existing.coverImage)
      ? synthesized.coverImage
      : existing.coverImage ?? synthesized.coverImage ?? null,
  };
}

function mergePlayGuidesRule(
  existing: DestinationPlayGuide | null,
  synthesized: DestinationPlayGuide | null,
  destinationName: string,
): DestinationPlayGuide | null {
  if (!existing && !synthesized) return null;
  if (!existing) return synthesized;
  if (!synthesized) return existing;

  const nextVersion = Math.max(existing.version, synthesized.version) + 1;
  return {
    destinationName,
    version: nextVersion,
    updatedAt: new Date().toISOString(),
    tldr: synthesized.tldr.length >= existing.tldr.length ? synthesized.tldr : existing.tldr,
    highlights: [...new Set([...existing.highlights, ...synthesized.highlights])].slice(0, 8),
    itineraries: {
      halfDay: synthesized.itineraries.halfDay?.length
        ? synthesized.itineraries.halfDay
        : existing.itineraries.halfDay,
      fullDay: synthesized.itineraries.fullDay?.length
        ? synthesized.itineraries.fullDay
        : existing.itineraries.fullDay,
    },
    practicalTips: {
      parking: synthesized.practicalTips.parking ?? existing.practicalTips.parking,
      budget: synthesized.practicalTips.budget ?? existing.practicalTips.budget,
      bestSeason: synthesized.practicalTips.bestSeason ?? existing.practicalTips.bestSeason,
      rainyAlternative:
        synthesized.practicalTips.rainyAlternative ?? existing.practicalTips.rainyAlternative,
    },
    foodAndSpots: [
      ...new Set([...(existing.foodAndSpots ?? []), ...(synthesized.foodAndSpots ?? [])]),
    ],
    activityTags: [...new Set([...existing.activityTags, ...synthesized.activityTags])],
    sources: dedupeXhsLinks([...existing.sources, ...synthesized.sources]),
  };
}

async function mergeWithMinimax(
  existing: DestinationFormValues,
  synthesized: DestinationFormValues,
  existingGuide: DestinationPlayGuide | null,
  synthesizedGuide: DestinationPlayGuide | null,
): Promise<{ destination: DestinationFormValues; playGuide: DestinationPlayGuide | null } | null> {
  if (!isMinimaxConfigured()) return null;

  const content = await minimaxChatCompletion(
    [
      {
        role: "system",
        content:
          "你是旅行数据编辑。将「已有档案」与「新综合内容」整合为一份更完整的档案。只输出 JSON，不要 markdown。",
      },
      {
        role: "user",
        content: `目的地名称固定为「${existing.name}」，不可改名。

请输出：
{
  "destination": {
    "region": "省·市",
    "description": "整合后 1-2 句简介（吸收两者优点，不重复啰嗦）",
    "tags": ["标签数组，合并去重"],
    "budgetLevel": 1,
    "rainFriendly": false,
    "bestMonths": [4,5,10,11]
  },
  "playGuide": {
    "tldr": "整合后玩法总结",
    "highlights": ["3-8条要点，合并去重"],
    "itineraries": { "halfDay": [...], "fullDay": [...] },
    "practicalTips": { "parking": "", "budget": "", "bestSeason": "", "rainyAlternative": "" },
    "foodAndSpots": [],
    "activityTags": [],
    "sources": [{ "title": "", "url": "https://..." }]
  }
}

若无玩法攻略可整合，playGuide 设为 null。
itineraries 每项只用 period/title/detail；period 为 上午/下午/傍晚/全天。

已有档案：
${JSON.stringify({ destination: existing, playGuide: existingGuide }, null, 2)}

新综合内容：
${JSON.stringify({ destination: synthesized, playGuide: synthesizedGuide }, null, 2)}`,
      },
    ],
    { thinkingDisabled: true, temperature: 0.2, maxCompletionTokens: 4096 },
  );

  if (!content) return null;

  const draft = parseJsonFromLlm(content) as Record<string, unknown>;
  const destDraft = draft.destination as Record<string, unknown> | undefined;
  if (!destDraft || typeof destDraft !== "object") return null;

  const mergedDestination = mergeProfilesRule(existing, {
    ...synthesized,
    name: existing.name,
    region: typeof destDraft.region === "string" ? destDraft.region : synthesized.region,
    description:
      typeof destDraft.description === "string" ? destDraft.description : synthesized.description,
    tags: Array.isArray(destDraft.tags)
      ? (destDraft.tags as string[])
      : mergeProfilesRule(existing, synthesized).tags,
    budgetLevel:
      typeof destDraft.budgetLevel === "number"
        ? (destDraft.budgetLevel as 1 | 2 | 3)
        : synthesized.budgetLevel,
    rainFriendly:
      typeof destDraft.rainFriendly === "boolean"
        ? destDraft.rainFriendly
        : existing.rainFriendly || synthesized.rainFriendly,
    bestMonths: Array.isArray(destDraft.bestMonths)
      ? (destDraft.bestMonths as number[])
      : mergeProfilesRule(existing, synthesized).bestMonths,
    xhsLinks: mergeProfilesRule(existing, synthesized).xhsLinks,
    lat: synthesized.lat,
    lng: synthesized.lng,
    driveMinutes: synthesized.driveMinutes,
    distanceKm: synthesized.distanceKm,
    coverImage: isPlaceholderCoverUrl(existing.coverImage)
      ? synthesized.coverImage
      : existing.coverImage ?? synthesized.coverImage ?? null,
  });

  let mergedGuide: DestinationPlayGuide | null = null;
  if (draft.playGuide && typeof draft.playGuide === "object") {
    const guideDraft = {
      ...(draft.playGuide as Record<string, unknown>),
      destinationName: existing.name,
      version: Math.max(existingGuide?.version ?? 0, synthesizedGuide?.version ?? 0) + 1,
      updatedAt: new Date().toISOString(),
    };
    mergedGuide =
      finalizePlayGuideDraft(guideDraft, existing.name) ??
      mergePlayGuidesRule(existingGuide, synthesizedGuide, existing.name);
  } else {
    mergedGuide = mergePlayGuidesRule(existingGuide, synthesizedGuide, existing.name);
  }

  return { destination: mergedDestination, playGuide: mergedGuide };
}

export async function mergeSynthesizedWithExisting(
  existing: DestinationFormValues,
  synthesized: DestinationFormValues,
  existingGuide: DestinationPlayGuide | null,
  synthesizedGuide: DestinationPlayGuide | null,
): Promise<{ destination: DestinationFormValues; playGuide: DestinationPlayGuide | null }> {
  const fromLlm = await mergeWithMinimax(existing, synthesized, existingGuide, synthesizedGuide);
  if (fromLlm) return fromLlm;

  return {
    destination: mergeProfilesRule(existing, synthesized),
    playGuide: mergePlayGuidesRule(existingGuide, synthesizedGuide, existing.name),
  };
}
