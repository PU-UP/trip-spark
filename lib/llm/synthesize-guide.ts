import { destinationPlayGuideSchema, type DestinationPlayGuide } from "@/lib/xhs/types";
import {
  isMinimaxConfigured,
  minimaxChatCompletion,
  parseJsonFromLlm,
} from "@/lib/llm/minimax";

const VALID_PERIODS = new Set(["上午", "下午", "傍晚", "全天"]);
const VALID_ACTIVITY_TAGS = new Set([
  "自然风光",
  "古镇漫步",
  "徒步",
  "露营",
  "美食",
  "人文历史",
  "亲子游乐",
]);

function formatSchedule(schedule: unknown): string | null {
  if (!Array.isArray(schedule) || schedule.length === 0) return null;
  const lines = schedule
    .map((entry) => {
      if (!entry || typeof entry !== "object") return null;
      const row = entry as Record<string, unknown>;
      const time = typeof row.time === "string" ? row.time : "";
      const activity =
        typeof row.activity === "string"
          ? row.activity
          : typeof row.title === "string"
            ? row.title
            : "";
      if (!activity) return null;
      return time ? `${time} ${activity}` : activity;
    })
    .filter(Boolean);
  return lines.length > 0 ? lines.join("；") : null;
}

function normalizeItineraryBlock(block: unknown): Record<string, unknown> | null {
  if (!block || typeof block !== "object") return null;
  const item = { ...(block as Record<string, unknown>) };

  const title =
    (typeof item.title === "string" && item.title) ||
    (typeof item.name === "string" && item.name) ||
    "";
  let detail =
    (typeof item.detail === "string" && item.detail) ||
    (typeof item.description === "string" && item.description) ||
    (typeof item.content === "string" && item.content) ||
    "";
  const scheduleText = formatSchedule(item.schedule);
  if (scheduleText) {
    detail = detail ? `${detail}（${scheduleText}）` : scheduleText;
  }

  let period = typeof item.period === "string" ? item.period : "全天";
  if (!VALID_PERIODS.has(period)) {
    if (period.includes("午") && period.includes("上")) period = "上午";
    else if (period.includes("午") && period.includes("下")) period = "下午";
    else if (period.includes("晚") || period.includes("夕")) period = "傍晚";
    else period = "全天";
  }

  if (!title || !detail) return null;
  return { period, title, detail };
}

function normalizeItineraryBlocks(blocks: unknown): Array<Record<string, unknown>> {
  if (!Array.isArray(blocks)) return [];
  return blocks
    .map((block) => normalizeItineraryBlock(block))
    .filter((block): block is Record<string, unknown> => block !== null);
}

function buildPrompt(destinationName: string, markdown: string): string {
  return `你是旅行攻略编辑。根据以下小红书笔记摘录，为「${destinationName}」生成周末自驾玩法攻略 JSON。

严格 JSON 结构示例（字段名不可改）：
{
  "destinationName": "${destinationName}",
  "version": 1,
  "updatedAt": "2026-06-19T12:00:00.000Z",
  "tldr": "2-3句总结",
  "highlights": ["要点1", "要点2", "要点3"],
  "itineraries": {
    "halfDay": [
      { "period": "上午", "title": "标题", "detail": "具体玩法描述" },
      { "period": "下午", "title": "标题", "detail": "具体玩法描述" }
    ],
    "fullDay": [
      { "period": "上午", "title": "标题", "detail": "具体玩法描述" }
    ]
  },
  "practicalTips": {
    "parking": "停车建议",
    "budget": "预算参考",
    "bestSeason": "最佳季节",
    "rainyAlternative": "雨天备选"
  },
  "foodAndSpots": ["美食或打卡点"],
  "activityTags": ["自然风光"],
  "sources": [{ "title": "笔记标题", "url": "https://...", "summary": "可选" }]
}

要求：
- itineraries 必须是对象 { halfDay?, fullDay? }，每项动线块只用 period/title/detail 三个字段
- period 只能是：上午、下午、傍晚、全天
- activityTags 从 [自然风光,古镇漫步,徒步,露营,美食,人文历史,亲子游乐] 选 1-3 个
- sources 保留摘录中的原文链接
- destinationName 固定为「${destinationName}」，version 固定为 1

摘录：
${markdown}`;
}

function normalizePlayGuideDraft(draft: Record<string, unknown>): Record<string, unknown> {
  const normalized = { ...draft };

  if (Array.isArray(normalized.itineraries)) {
    normalized.itineraries = { halfDay: normalized.itineraries };
  }

  if (normalized.itineraries && typeof normalized.itineraries === "object") {
    const itineraries = { ...(normalized.itineraries as Record<string, unknown>) };
    if (Array.isArray(itineraries.half_day) && !itineraries.halfDay) {
      itineraries.halfDay = itineraries.half_day;
    }
    if (Array.isArray(itineraries.full_day) && !itineraries.fullDay) {
      itineraries.fullDay = itineraries.full_day;
    }
    if (Array.isArray(itineraries.halfDay)) {
      itineraries.halfDay = normalizeItineraryBlocks(itineraries.halfDay);
    }
    if (Array.isArray(itineraries.fullDay)) {
      itineraries.fullDay = normalizeItineraryBlocks(itineraries.fullDay);
    }
    if (!Array.isArray(itineraries.halfDay) || itineraries.halfDay.length === 0) {
      delete itineraries.halfDay;
    }
    if (!Array.isArray(itineraries.fullDay) || itineraries.fullDay.length === 0) {
      delete itineraries.fullDay;
    }
    normalized.itineraries = itineraries;
  }

  if (!normalized.practicalTips || typeof normalized.practicalTips !== "object") {
    normalized.practicalTips = {};
  } else {
    const tips = { ...(normalized.practicalTips as Record<string, unknown>) };
    if (typeof tips.best_season === "string" && !tips.bestSeason) {
      tips.bestSeason = tips.best_season;
    }
    if (typeof tips.rainy_alternative === "string" && !tips.rainyAlternative) {
      tips.rainyAlternative = tips.rainy_alternative;
    }
    normalized.practicalTips = tips;
  }

  if (!Array.isArray(normalized.activityTags) && Array.isArray(normalized.activity_tags)) {
    normalized.activityTags = normalized.activity_tags;
  }

  if (Array.isArray(normalized.activityTags)) {
    normalized.activityTags = normalized.activityTags.filter(
      (tag): tag is string => typeof tag === "string" && VALID_ACTIVITY_TAGS.has(tag),
    );
  }

  if (Array.isArray(normalized.sources)) {
    normalized.sources = normalized.sources.filter((source) => {
      if (!source || typeof source !== "object") return false;
      const row = source as Record<string, unknown>;
      return typeof row.title === "string" && typeof row.url === "string" && row.url.startsWith("http");
    });
  }

  return normalized;
}

export function finalizePlayGuideDraft(
  draft: Record<string, unknown>,
  destinationName: string,
): DestinationPlayGuide | null {
  const normalized = normalizePlayGuideDraft(draft);
  normalized.destinationName = destinationName;
  normalized.version = 1;
  normalized.updatedAt = new Date().toISOString();

  const parsed = destinationPlayGuideSchema.safeParse(normalized);
  if (!parsed.success && process.env.DEBUG_LLM === "1") {
    console.error("PlayGuide validation:", parsed.error.flatten());
    console.error("Draft:", JSON.stringify(normalized, null, 2).slice(0, 2000));
  }
  return parsed.success ? parsed.data : null;
}

export async function synthesizePlayGuideWithMinimax(
  destinationName: string,
  markdown: string,
): Promise<DestinationPlayGuide | null> {
  if (!isMinimaxConfigured()) return null;

  const content = await minimaxChatCompletion(
    [
      {
        role: "system",
        content:
          "你是旅行攻略编辑。只输出一个 JSON 对象，不要 markdown。itineraries 必须是对象：{ halfDay?: [...], fullDay?: [...] }。period 只能是 上午/下午/傍晚/全天。",
      },
      { role: "user", content: buildPrompt(destinationName, markdown) },
    ],
    {
      thinkingDisabled: true,
      temperature: 0.2,
      maxCompletionTokens: 4096,
    },
  );

  if (!content) return null;

  const draft = parseJsonFromLlm(content) as Record<string, unknown>;
  const finalized = finalizePlayGuideDraft(draft, destinationName);
  if (!finalized) {
    throw new Error("MiniMax output failed validation after normalize");
  }
  return finalized;
}

export async function synthesizePlayGuideWithOpenAI(
  destinationName: string,
  markdown: string,
): Promise<DestinationPlayGuide | null> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) return null;

  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: process.env.OPENAI_MODEL ?? "gpt-4o-mini",
      messages: [{ role: "user", content: buildPrompt(destinationName, markdown) }],
      temperature: 0.3,
      response_format: { type: "json_object" },
    }),
  });

  if (!res.ok) {
    throw new Error(`OpenAI API ${res.status}: ${(await res.text()).slice(0, 500)}`);
  }

  const data = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const content = data.choices?.[0]?.message?.content?.trim();
  if (!content) return null;

  const draft = parseJsonFromLlm(content) as Record<string, unknown>;
  return finalizePlayGuideDraft(draft, destinationName);
}
