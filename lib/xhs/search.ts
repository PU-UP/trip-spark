import type { XhsLink } from "@/lib/db/schema";

export function buildXhsSearchUrl(keyword: string): string {
  return `https://www.xiaohongshu.com/search_result?keyword=${encodeURIComponent(keyword)}`;
}

export function buildXhsLink(keyword: string, title?: string, summary?: string): XhsLink {
  return {
    title: title ?? keyword,
    url: buildXhsSearchUrl(keyword),
    summary,
  };
}

/** 根据目的地关键词生成小红书搜索链接（模拟 xhs 搜索入口） */
export function buildXhsLinksForKeyword(keyword: string): XhsLink[] {
  const base = keyword.trim();
  const candidates: Array<{ kw: string; title: string; summary: string }> = [
    { kw: `${base}自驾`, title: `${base}自驾`, summary: "自驾路线与停车参考" },
    { kw: `${base}攻略`, title: `${base}攻略`, summary: "综合玩法与避坑" },
    { kw: `${base}一日游`, title: `${base}一日游`, summary: "周末一日动线" },
    { kw: `${base}周末`, title: `${base}周末`, summary: "周末短途参考" },
  ];

  const seen = new Set<string>();
  const links: XhsLink[] = [];
  for (const item of candidates) {
    if (seen.has(item.kw)) continue;
    seen.add(item.kw);
    links.push(buildXhsLink(item.kw, item.title, item.summary));
  }
  return links;
}
