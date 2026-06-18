import { COMPANION_TAG_BOOST, type UserPreferences } from "@/lib/recommend/types";

export function buildActivityMatchReason(
  activityTags: string[],
  preferences: UserPreferences,
): string | undefined {
  const companionBoost = COMPANION_TAG_BOOST[preferences.companion];
  const preferred = [...new Set([...preferences.tags, ...companionBoost])];
  const matched = activityTags.filter((tag) => preferred.includes(tag));
  if (matched.length === 0) return undefined;
  return `玩法匹配：${matched.join("、")}`;
}
