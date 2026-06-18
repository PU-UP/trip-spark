"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Clock, ExternalLink, Loader2, MapPin, Search, Sparkles } from "lucide-react";
import { DestinationCover } from "@/components/destinations/destination-cover";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { DestinationFormValues } from "@/lib/recommend/types";
import type { DestinationPlayGuide } from "@/lib/xhs/types";

type SynthesizeResponse = {
  keyword: string;
  provider: string;
  fromLocalFile: boolean;
  mode: "create" | "update";
  existingId?: number;
  destination: DestinationFormValues;
  playGuide: DestinationPlayGuide | null;
};

const MONTH_LABELS = ["", "1月", "2月", "3月", "4月", "5月", "6月", "7月", "8月", "9月", "10月", "11月", "12月"];

export function DestinationKeywordForm() {
  const router = useRouter();
  const [keyword, setKeyword] = useState("");
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [draft, setDraft] = useState<SynthesizeResponse | null>(null);

  async function handleSynthesize(event: React.FormEvent) {
    event.preventDefault();
    const trimmed = keyword.trim();
    if (!trimmed) {
      setError("请输入目的地关键词");
      return;
    }

    setLoading(true);
    setError(null);
    setDraft(null);

    try {
      const res = await fetch("/api/destinations/synthesize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ keyword: trimmed }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(typeof data.error === "string" ? data.error : "综合失败，请稍后重试");
      }
      setDraft(data as SynthesizeResponse);
    } catch (e) {
      setError(e instanceof Error ? e.message : "综合失败");
    } finally {
      setLoading(false);
    }
  }

  async function handleSave() {
    if (!draft) return;
    setSaving(true);
    setError(null);

    const payload = {
      ...draft.destination,
      playGuide: draft.playGuide ?? undefined,
    };

    try {
      const isUpdate = draft.mode === "update" && draft.existingId;
      const res = await fetch(
        isUpdate ? `/api/destinations/${draft.existingId}` : "/api/destinations",
        {
          method: isUpdate ? "PUT" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        },
      );
      const data = await res.json();
      if (!res.ok) {
        throw new Error(typeof data.error === "string" ? data.error : "保存失败");
      }
      router.push("/destinations");
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "保存失败");
    } finally {
      setSaving(false);
    }
  }

  function handleCancel() {
    if (draft) {
      setDraft(null);
      return;
    }
    router.back();
  }

  const dest = draft?.destination;
  const guide = draft?.playGuide;

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      {!draft && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Search className="h-5 w-5" />
              输入关键词
            </CardTitle>
            <CardDescription>
              输入目的地名称或小红书常见搜法（如「千岛湖」「安吉竹海」），系统将搜索小红书相关内容并自动汇总成目的地档案。若目的地已存在，会自动整合新旧内容。
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSynthesize} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="keyword">目的地关键词</Label>
                <Input
                  id="keyword"
                  placeholder="例如：千岛湖、莫干山、朱家角古镇"
                  value={keyword}
                  onChange={(e) => setKeyword(e.target.value)}
                  disabled={loading}
                  autoFocus
                />
              </div>
              <Button type="submit" disabled={loading || !keyword.trim()} className="w-full sm:w-auto">
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    正在搜索并综合…
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    搜索并生成
                  </>
                )}
              </Button>
            </form>
          </CardContent>
        </Card>
      )}

      {loading && (
        <p className="text-center text-sm text-muted-foreground">
          正在调用大模型综合小红书攻略要点，通常需要 15–40 秒…
        </p>
      )}

      {draft && dest && (
        <Card className="overflow-hidden pt-0">
          <DestinationCover name={dest.name} region={dest.region} coverImage={dest.coverImage} />
          <CardHeader>
            <div className="flex items-start justify-between gap-2">
              <div>
                <CardTitle>{dest.name}</CardTitle>
                <CardDescription className="mt-1 flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5" />
                  {dest.region}
                </CardDescription>
              </div>
              <Badge variant="secondary">{"¥".repeat(dest.budgetLevel)}</Badge>
            </div>
            <p className="text-xs text-muted-foreground">
              来源：{draft.fromLocalFile ? "本地摘录 + " : ""}
              小红书搜索 · {draft.provider}
              {draft.mode === "update" && " · 已与已有档案整合"}
            </p>
            {draft.mode === "update" && (
              <div className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
                检测到「{dest.name}」已在库中，预览内容为整合后的更新版本，保存将覆盖并升级玩法攻略。
              </div>
            )}
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm">{dest.description}</p>
            <div className="flex items-center gap-1 text-sm text-muted-foreground">
              <Clock className="h-3.5 w-3.5" />
              从上海出发约 {dest.driveMinutes} 分钟 · {dest.distanceKm} km
            </div>
            <div className="flex flex-wrap gap-1">
              {dest.tags.map((tag) => (
                <Badge key={tag} variant="outline">
                  {tag}
                </Badge>
              ))}
              {dest.rainFriendly && <Badge variant="outline">适合雨天</Badge>}
            </div>
            <p className="text-xs text-muted-foreground">
              最佳月份：{dest.bestMonths.map((m) => MONTH_LABELS[m]).join("、")}
            </p>

            {guide && (
              <div className="rounded-lg border bg-muted/30 p-4 space-y-3">
                <p className="text-sm font-medium">玩法攻略预览</p>
                <p className="text-sm text-muted-foreground">{guide.tldr}</p>
                <ul className="list-inside list-disc space-y-1 text-sm">
                  {guide.highlights.slice(0, 4).map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            )}

            {dest.xhsLinks.length > 0 && (
              <div>
                <p className="mb-2 text-sm font-medium">小红书参考</p>
                <ul className="space-y-1">
                  {dest.xhsLinks.slice(0, 4).map((link) => (
                    <li key={link.url}>
                      <a
                        href={link.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-sm text-primary hover:underline"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                        {link.title}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </CardContent>
          <CardFooter className="flex gap-3">
            <Button onClick={handleSave} disabled={saving}>
              {saving ? "保存中..." : draft.mode === "update" ? "更新目的地" : "保存目的地"}
            </Button>
            <Button variant="outline" onClick={handleCancel} disabled={saving}>
              取消
            </Button>
          </CardFooter>
        </Card>
      )}

      {error && <p className="text-sm text-destructive">{error}</p>}
    </div>
  );
}
