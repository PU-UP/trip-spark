import { z } from "zod";
import { AVAILABLE_TAGS } from "@/lib/recommend/types";
import {
  isMinimaxConfigured,
  minimaxChatCompletion,
  parseJsonFromLlm,
} from "@/lib/llm/minimax";

const VALID_TAGS = new Set<string>(AVAILABLE_TAGS);

const destinationProfileDraftSchema = z.object({
  name: z.string().min(1),
  region: z.string().min(1),
  description: z.string().min(1),
  tags: z.array(z.string()).min(1),
  budgetLevel: z.number().int().min(1).max(3),
  rainFriendly: z.boolean(),
  bestMonths: z.array(z.number().int().min(1).max(12)).min(1),
});

export type DestinationProfileDraft = z.infer<typeof destinationProfileDraftSchema>;

function normalizeProfileDraft(draft: Record<string, unknown>): Record<string, unknown> {
  const normalized = { ...draft };

  if (typeof normalized.budget_level === "number" && normalized.budgetLevel === undefined) {
    normalized.budgetLevel = normalized.budget_level;
  }
  if (typeof normalized.rain_friendly === "boolean" && normalized.rainFriendly === undefined) {
    normalized.rainFriendly = normalized.rain_friendly;
  }
  if (!Array.isArray(normalized.bestMonths) && Array.isArray(normalized.best_months)) {
    normalized.bestMonths = normalized.best_months;
  }

  if (Array.isArray(normalized.tags)) {
    normalized.tags = normalized.tags.filter(
      (tag): tag is string => typeof tag === "string" && VALID_TAGS.has(tag),
    );
  }

  if (Array.isArray(normalized.bestMonths)) {
    normalized.bestMonths = normalized.bestMonths.filter(
      (m): m is number => typeof m === "number" && m >= 1 && m <= 12,
    );
  }

  return normalized;
}

function buildProfilePrompt(keyword: string, markdown: string): string {
  return `你是上海周边周末自驾目的地编辑。用户提供了关键词「${keyword}」及小红书相关摘录/搜索入口。

请生成该目的地的结构化档案 JSON（只输出 JSON，不要 markdown）：

{
  "name": "标准目的地名称（如：千岛湖、朱家角古镇）",
  "region": "省·市或省·区格式，如 浙江·杭州、上海·青浦",
  "description": "1-2 句简介，突出周末自驾卖点",
  "tags": ["从下方列表选 1-3 个"],
  "budgetLevel": 1,
  "rainFriendly": false,
  "bestMonths": [4, 5, 10, 11]
}

约束：
- tags 只能从 [${AVAILABLE_TAGS.join(",")}] 中选择
- budgetLevel：1=低 2=中 3=高
- rainFriendly：古镇/室内多的设为 true
- bestMonths：适合周末去的月份数组
- name 尽量规范，去掉「攻略」「自驾」等后缀

摘录/搜索上下文：
${markdown}`;
}

export async function synthesizeDestinationProfileWithMinimax(
  keyword: string,
  markdown: string,
): Promise<DestinationProfileDraft | null> {
  if (!isMinimaxConfigured()) return null;

  const content = await minimaxChatCompletion(
    [
      {
        role: "system",
        content: "你是旅行数据编辑。只输出一个 JSON 对象，字段名使用 camelCase。",
      },
      { role: "user", content: buildProfilePrompt(keyword, markdown) },
    ],
    { thinkingDisabled: true, temperature: 0.2, maxCompletionTokens: 2048 },
  );

  if (!content) return null;

  const draft = parseJsonFromLlm(content) as Record<string, unknown>;
  const normalized = normalizeProfileDraft(draft);
  const parsed = destinationProfileDraftSchema.safeParse(normalized);
  return parsed.success ? parsed.data : null;
}

export function buildFallbackProfile(keyword: string, markdown: string): DestinationProfileDraft {
  const firstBullet = markdown
    .split("\n")
    .map((line) => line.trim())
    .find((line) => line.startsWith("- ") && !line.includes("https://"))
    ?.slice(2)
    .trim();

  return {
    name: keyword.trim(),
    region: "待确认",
    description: firstBullet ?? `${keyword} 是上海周边周末自驾候选目的地（待完善）`,
    tags: ["自然风光"],
    budgetLevel: 2,
    rainFriendly: false,
    bestMonths: [4, 5, 10, 11],
  };
}
