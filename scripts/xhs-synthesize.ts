/**
 * 从 content/xhs-sources/{目的地}.md 生成玩法攻略 JSON 草稿。
 *
 * 用法：
 *   npm run xhs:synthesize -- 淀山湖
 *
 * LLM 优先级：MiniMax M3（国内）> OpenAI > 规则草稿
 *
 * 环境变量（写入 .env，勿提交）：
 *   MINIMAX_API_KEY=sk-cp-...
 *   MINIMAX_BASE_URL=https://api.minimaxi.com/v1   # 国内默认
 *   MINIMAX_MODEL=MiniMax-M3
 */
import { readFileSync, existsSync } from "fs";
import { resolve } from "path";
import { destinationPlayGuideSchema } from "../lib/xhs/types";
import {
  synthesizePlayGuideWithMinimax,
  synthesizePlayGuideWithOpenAI,
} from "../lib/llm/synthesize-guide";
import { isMinimaxConfigured } from "../lib/llm/minimax";

function loadEnv() {
  const envPath = resolve(process.cwd(), ".env");
  if (!existsSync(envPath)) return;
  for (const line of readFileSync(envPath, "utf8").split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const idx = trimmed.indexOf("=");
    if (idx === -1) continue;
    const key = trimmed.slice(0, idx).trim();
    const value = trimmed.slice(idx + 1).trim();
    if (!process.env[key]) process.env[key] = value;
  }
}

function extractBullets(markdown: string): string[] {
  return markdown
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.startsWith("- "))
    .map((line) => line.slice(2).trim())
    .filter((line) => Boolean(line) && !line.includes("https://") && !line.includes("→"))
}

function extractSources(markdown: string): Array<{ title: string; url: string }> {
  const sources: Array<{ title: string; url: string }> = [];
  for (const line of markdown.split("\n")) {
    const match = line.match(/^-\s*(.+?)\s*→\s*(https:\S+)/);
    if (match) {
      sources.push({ title: match[1].trim(), url: match[2].trim() });
    }
  }
  return sources;
}

function buildDraftFromMarkdown(destinationName: string, markdown: string) {
  const bullets = extractBullets(markdown);
  const sources = extractSources(markdown);
  const now = new Date().toISOString();

  return {
    destinationName,
    version: 1,
    updatedAt: now,
    tldr: bullets[0] ?? `${destinationName} 周末玩法攻略（待完善）`,
    highlights: bullets.slice(0, 6),
    itineraries: {
      halfDay: bullets[1]
        ? [
            {
              period: "上午" as const,
              title: "核心体验",
              detail: bullets[1],
            },
            {
              period: "下午" as const,
              title: "延伸活动",
              detail: bullets[2] ?? bullets[1],
            },
          ]
        : undefined,
    },
    practicalTips: {
      parking: bullets.find((b) => b.includes("停车")),
      budget: bullets.find((b) => b.includes("预算")),
      bestSeason: bullets.find((b) => b.includes("季")),
      rainyAlternative: bullets.find((b) => b.includes("雨")),
    },
    foodAndSpots: bullets.filter((b) => b.includes("美食") || b.includes("打卡")).slice(0, 4),
    activityTags: ["自然风光"],
    sources: sources.length > 0 ? sources : [{ title: `${destinationName} 搜索`, url: "https://www.xiaohongshu.com/" }],
  };
}

async function main() {
  loadEnv();
  const destinationName = process.argv[2];
  if (!destinationName) {
    console.error("Usage: npm run xhs:synthesize -- <目的地名称>");
    process.exit(1);
  }

  const mdPath = resolve(process.cwd(), "content/xhs-sources", `${destinationName}.md`);
  if (!existsSync(mdPath)) {
    console.error(`Markdown not found: ${mdPath}`);
    process.exit(1);
  }

  const markdown = readFileSync(mdPath, "utf8");
  let draft: unknown = null;
  let provider = "rule-based";

  try {
    if (isMinimaxConfigured()) {
      console.error("Using MiniMax M3...");
      draft = await synthesizePlayGuideWithMinimax(destinationName, markdown);
      if (draft) provider = "minimax";
    }

    if (!draft && process.env.OPENAI_API_KEY) {
      console.error("Using OpenAI...");
      draft = await synthesizePlayGuideWithOpenAI(destinationName, markdown);
      if (draft) provider = "openai";
    }
  } catch (err) {
    console.error("LLM synthesis failed:", err instanceof Error ? err.message : err);
  }

  if (!draft) {
    console.error("Fallback to rule-based draft.\n");
    draft = buildDraftFromMarkdown(destinationName, markdown);
  }

  const parsed = destinationPlayGuideSchema.safeParse(draft);
  if (!parsed.success) {
    console.error("Generated guide failed validation:", parsed.error.flatten());
    console.log(JSON.stringify(draft, null, 2));
    process.exit(1);
  }

  console.error(`Provider: ${provider}`);
  console.log(JSON.stringify(parsed.data, null, 2));
  console.error("\nCopy into lib/db/destination-guides-content.ts then run: npm run db:guide");
}

main().catch(console.error);
