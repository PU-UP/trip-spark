import { getCached, setCached } from "@/lib/providers/cache";

const COVER_CACHE_TTL_MS = 30 * 24 * 60 * 60 * 1000;
const USER_AGENT = "TripSpark/1.0 (weekend travel; contact: local-dev)";

export function isPlaceholderCoverUrl(url: string | null | undefined): boolean {
  if (!url) return true;
  return url.includes("picsum.photos");
}

function buildSearchTitles(name: string, region?: string): string[] {
  const regionPart = region?.split("·").pop()?.trim();
  const titles = new Set<string>();
  titles.add(name);
  if (!name.endsWith("古镇") && !name.endsWith("湖") && !name.endsWith("山")) {
    titles.add(`${name}风景区`);
  }
  if (regionPart && !name.includes(regionPart)) {
    titles.add(`${regionPart}${name}`);
  }
  return [...titles];
}

function buildCommonsQueries(name: string, region?: string): string[] {
  const regionPart = region?.split("·").pop()?.trim();
  const queries = new Set<string>([`${name} 中国`, `${name} 风景`]);
  if (regionPart) queries.add(`${regionPart} ${name}`);
  if (name.includes("湖")) queries.add(`${name} 湖泊`);
  if (name.includes("古镇") || name.includes("角") || name.includes("庄")) {
    queries.add(`${name} 水乡`);
  }
  if (name.includes("山")) queries.add(`${name} 山脉`);
  return [...queries];
}

async function fetchWikipediaCover(title: string): Promise<string | null> {
  const encoded = encodeURIComponent(title.replace(/ /g, "_"));
  try {
    const res = await fetch(`https://zh.wikipedia.org/api/rest_v1/page/summary/${encoded}`, {
      headers: { "User-Agent": USER_AGENT },
      next: { revalidate: 86400 * 7 },
    });
    if (!res.ok) return null;

    const data = (await res.json()) as {
      thumbnail?: { source?: string; width?: number };
      originalimage?: { source?: string };
    };

    const url = data.originalimage?.source ?? data.thumbnail?.source;
    if (!url || url.endsWith(".svg")) return null;
    return url;
  } catch {
    return null;
  }
}

async function fetchCommonsCover(query: string): Promise<string | null> {
  const params = new URLSearchParams({
    action: "query",
    generator: "search",
    gsrsearch: query,
    gsrnamespace: "6",
    gsrlimit: "8",
    prop: "imageinfo",
    iiprop: "url",
    iiurlwidth: "800",
    format: "json",
    origin: "*",
  });

  try {
    const res = await fetch(`https://commons.wikimedia.org/w/api.php?${params.toString()}`, {
      headers: { "User-Agent": USER_AGENT },
      next: { revalidate: 86400 * 7 },
    });
    if (!res.ok) return null;

    const data = (await res.json()) as {
      query?: {
        pages?: Record<
          string,
          { title?: string; imageinfo?: Array<{ thumburl?: string; url?: string }> }
        >;
      };
    };

    const pages = data.query?.pages;
    if (!pages) return null;

    for (const page of Object.values(pages)) {
      const title = page.title ?? "";
      if (/logo|icon|map|flag|emblem|stamp|seal|coat/i.test(title)) continue;
      const info = page.imageinfo?.[0];
      const url = info?.thumburl ?? info?.url;
      if (!url || url.endsWith(".svg")) continue;
      return url;
    }
    return null;
  } catch {
    return null;
  }
}

/** 从 Wikipedia / Wikimedia Commons 解析与目的地相关的封面图 */
export async function resolveCoverImageUrl(
  name: string,
  region?: string,
): Promise<string | null> {
  const trimmed = name.trim();
  if (!trimmed) return null;

  const cacheKey = `cover:${trimmed}:${region ?? ""}`;
  const cached = getCached<string | null>(cacheKey);
  if (cached !== null) return cached || null;

  for (const title of buildSearchTitles(trimmed, region)) {
    const wiki = await fetchWikipediaCover(title);
    if (wiki) {
      setCached(cacheKey, wiki, COVER_CACHE_TTL_MS);
      return wiki;
    }
  }

  for (const query of buildCommonsQueries(trimmed, region)) {
    const commons = await fetchCommonsCover(query);
    if (commons) {
      setCached(cacheKey, commons, COVER_CACHE_TTL_MS);
      return commons;
    }
  }

  setCached(cacheKey, "", COVER_CACHE_TTL_MS);
  return null;
}

export async function resolveDestinationCover(
  name: string,
  region?: string,
  existing?: string | null,
): Promise<string | null> {
  if (existing && !isPlaceholderCoverUrl(existing)) return existing;
  return resolveCoverImageUrl(name, region);
}
