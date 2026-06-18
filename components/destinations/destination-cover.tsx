"use client";

import Image from "next/image";
import { MapPin } from "lucide-react";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

type Props = {
  name: string;
  region?: string;
  coverImage?: string | null;
  className?: string;
  /** 列表页关闭按需拉取，避免大量并发请求导致闪烁 */
  fetchCover?: boolean;
};

function isPlaceholderCover(url: string | null | undefined): boolean {
  if (!url) return true;
  return url.includes("picsum.photos");
}

const sessionCache = new Map<string, string | null>();
const inflight = new Map<string, Promise<string | null>>();

function cacheKey(name: string, region?: string) {
  return `${name}|${region ?? ""}`;
}

function fetchCoverUrl(name: string, region?: string): Promise<string | null> {
  const key = cacheKey(name, region);
  if (sessionCache.has(key)) {
    return Promise.resolve(sessionCache.get(key) ?? null);
  }
  const pending = inflight.get(key);
  if (pending) return pending;

  const params = new URLSearchParams({ name });
  if (region) params.set("region", region);

  const promise = fetch(`/api/destination-cover?${params.toString()}`)
    .then(async (res) => {
      if (!res.ok) return null;
      const data = (await res.json()) as { url?: string };
      return data.url ?? null;
    })
    .then((url) => {
      sessionCache.set(key, url);
      inflight.delete(key);
      return url;
    })
    .catch(() => {
      sessionCache.set(key, null);
      inflight.delete(key);
      return null;
    });

  inflight.set(key, promise);
  return promise;
}

export function DestinationCover({
  name,
  coverImage,
  region,
  className,
  fetchCover = true,
}: Props) {
  const storedUrl =
    coverImage && !isPlaceholderCover(coverImage) ? coverImage : null;
  const [resolvedUrl, setResolvedUrl] = useState<string | null>(storedUrl);

  useEffect(() => {
    setResolvedUrl(storedUrl);
    if (storedUrl || !fetchCover) return;

    const key = cacheKey(name, region);
    if (sessionCache.has(key)) {
      setResolvedUrl(sessionCache.get(key) ?? null);
      return;
    }

    let cancelled = false;
    fetchCoverUrl(name, region).then((url) => {
      if (!cancelled) setResolvedUrl(url);
    });

    return () => {
      cancelled = true;
    };
  }, [name, region, storedUrl, fetchCover]);

  if (resolvedUrl) {
    return (
      <div className={cn("relative h-40 w-full overflow-hidden rounded-t-xl bg-muted", className)}>
        <Image
          src={resolvedUrl}
          alt={name}
          fill
          className="object-cover"
          sizes="(max-width: 768px) 100vw, 400px"
          unoptimized
        />
      </div>
    );
  }

  return (
    <div
      className={cn(
        "flex h-40 w-full items-center justify-center rounded-t-xl bg-gradient-to-br from-teal-500/80 to-cyan-600/80 text-white",
        className,
      )}
    >
      <div className="text-center">
        <MapPin className="mx-auto mb-1 h-6 w-6 opacity-80" />
        <p className="text-sm font-medium">{name}</p>
      </div>
    </div>
  );
}
