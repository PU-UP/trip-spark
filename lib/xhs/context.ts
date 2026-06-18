import { readFileSync, existsSync } from "fs";
import { resolve } from "path";
import type { XhsLink } from "@/lib/db/schema";
import { buildXhsLinksForKeyword } from "./search";

export function loadXhsSourceMarkdown(name: string): string | null {
  const mdPath = resolve(process.cwd(), "content/xhs-sources", `${name}.md`);
  if (!existsSync(mdPath)) return null;
  return readFileSync(mdPath, "utf8");
}

/** 无本地摘录时，用搜索链接构造 LLM 可用的虚拟摘录 */
export function buildVirtualXhsMarkdown(keyword: string, xhsLinks: XhsLink[]): string {
  const lines = [
    `# ${keyword} · 小红书来源（关键词搜索）`,
    "",
    "维护方式：系统根据用户关键词自动生成搜索入口，供 LLM 综合典型笔记要点。",
    "",
    "## 来源笔记（搜索关键词）",
    "",
    ...xhsLinks.map((link) => `- ${link.title} → ${link.url}`),
    "",
    "## 综合任务",
    "",
    `- 请结合「${keyword}」在小红书上常见的周末自驾/短途游笔记，归纳适合上海出发用户的玩法要点`,
    "- 关注：自驾时长、核心体验、最佳季节、预算、停车、雨天备选、亲子/情侣/朋友适用性",
  ];
  return lines.join("\n");
}

export function resolveXhsContext(keyword: string): {
  markdown: string;
  xhsLinks: XhsLink[];
  fromLocalFile: boolean;
} {
  const trimmed = keyword.trim();
  const local = loadXhsSourceMarkdown(trimmed);
  const xhsLinks = buildXhsLinksForKeyword(trimmed);

  if (local) {
    return { markdown: local, xhsLinks, fromLocalFile: true };
  }

  return {
    markdown: buildVirtualXhsMarkdown(trimmed, xhsLinks),
    xhsLinks,
    fromLocalFile: false,
  };
}
