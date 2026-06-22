"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  AVAILABLE_TAGS,
  COMPANION_TYPES,
  preferencesSchema,
  type UserPreferences,
} from "@/lib/recommend/types";
import { DEFAULT_ORIGIN, originSourceHint, type TripOrigin } from "@/lib/geolocation/types";
import { getDefaultPreferences } from "@/lib/recommend/default-preferences";
import { loadPreferenceDraft, savePreferenceDraft } from "@/lib/recommend/preference-draft";
import { normalizeRecommendResponse, SESSION_KEY } from "@/lib/recommend/session";
import {
  findDayForecast,
  ShanghaiSevenDayForecast,
} from "@/components/weather/shanghai-seven-day-forecast";
import { ShanghaiWeatherLoading, useShanghaiSevenDayForecast } from "@/components/weather/use-shanghai-forecast";
import { WeatherConditionIcon } from "@/components/weather/weather-condition-icon";
import { SHANGHAI_WEATHER } from "@/lib/weather/constants";
import { dailyToTravelWeather } from "@/lib/weather/open-meteo";

const COMPANION_LABELS: Record<(typeof COMPANION_TYPES)[number], string> = {
  solo: "独自出行",
  couple: "情侣",
  family: "亲子家庭",
  friends: "朋友结伴",
};

function readInitialDraft() {
  return loadPreferenceDraft();
}

export function PreferenceForm() {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [origin, setOrigin] = useState<TripOrigin>(DEFAULT_ORIGIN);
  const [originLoading, setOriginLoading] = useState(true);
  const [originGeocoding, setOriginGeocoding] = useState(false);
  const [draftHydrated, setDraftHydrated] = useState(false);
  const [locateMessage, setLocateMessage] = useState<string | null>(null);

  const form = useForm<UserPreferences>({
    resolver: zodResolver(preferencesSchema),
    defaultValues: getDefaultPreferences(),
  });

  async function geocodeOrigin(query: string): Promise<TripOrigin> {
    const res = await fetch("/api/geocode", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ query }),
    });
    if (!res.ok) throw new Error("geocode failed");
    return (await res.json()) as TripOrigin;
  }

  useEffect(() => {
    let cancelled = false;
    let timer: number | undefined;

    queueMicrotask(() => {
      if (cancelled) return;
      const draft = readInitialDraft();
      if (draft) {
        form.reset(draft.preferences);
        setOrigin(draft.origin);
        setOriginLoading(false);
      } else {
        fetch("/api/geolocation")
          .then((res) => res.json())
          .then((data: TripOrigin) => {
            if (!cancelled) setOrigin(data);
          })
          .catch(() => {
            if (!cancelled) setOrigin(DEFAULT_ORIGIN);
          })
          .finally(() => {
            if (!cancelled) setOriginLoading(false);
          });
      }

      // 等 reset 完成后再挂载 Select，避免 Radix Select 无法同步 form.reset 的值
      timer = window.setTimeout(() => setDraftHydrated(true), 0);
    });

    return () => {
      cancelled = true;
      if (timer !== undefined) window.clearTimeout(timer);
    };
  }, [form]);

  async function handleOriginBlur() {
    const label = origin.label.trim();
    if (!label) {
      setOrigin(DEFAULT_ORIGIN);
      return;
    }
    setOriginGeocoding(true);
    try {
      setOrigin(await geocodeOrigin(label));
    } catch {
      setOrigin((prev) => ({ ...prev, source: "manual" }));
    } finally {
      setOriginGeocoding(false);
    }
  }

  async function handleIpLocate() {
    setOriginLoading(true);
    setLocateMessage(null);
    try {
      const res = await fetch("/api/geolocation");
      if (!res.ok) {
        setLocateMessage("网络定位请求失败，请手动输入或尝试「当前位置」");
        return;
      }
      const data = (await res.json()) as TripOrigin;
      setOrigin(data);
      if (data.source === "ip") {
        setLocateMessage(`已根据网络 IP 估算为：${data.label}`);
      } else {
        setLocateMessage(
          "未能通过 IP 精确定位（常见于本地 localhost，或未配置高德 Key），已保持默认上海",
        );
      }
    } finally {
      setOriginLoading(false);
    }
  }

  async function handleBrowserLocate() {
    if (!navigator.geolocation) {
      setLocateMessage("当前浏览器不支持定位");
      return;
    }
    setOriginLoading(true);
    setLocateMessage(null);
    try {
      const position = await new Promise<GeolocationPosition>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: true,
          timeout: 10000,
        });
      });
      const res = await fetch("/api/geocode", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
          reverse: true,
        }),
      });
      if (!res.ok) {
        setLocateMessage("定位成功，但地址解析失败，请手动输入");
        return;
      }
      const data = (await res.json()) as TripOrigin;
      setOrigin(data);
      setLocateMessage(`已使用设备定位：${data.label}`);
    } catch {
      setLocateMessage("无法获取当前位置，请检查浏览器是否允许定位权限");
    } finally {
      setOriginLoading(false);
    }
  }

  const watchedPreferences = useWatch({ control: form.control });
  const selectedTags = useWatch({ control: form.control, name: "tags" });
  const travelDate = useWatch({ control: form.control, name: "travelDate" });
  const avoidRainyDestinations = useWatch({
    control: form.control,
    name: "avoidRainyDestinations",
  });
  const { days: shanghaiDays, loading: shanghaiWeatherLoading, error: shanghaiWeatherError } =
    useShanghaiSevenDayForecast();
  const selectedDayForecast = findDayForecast(shanghaiDays, travelDate);

  useEffect(() => {
    if (!draftHydrated) return;

    const parsed = preferencesSchema.safeParse(watchedPreferences);
    if (parsed.success) {
      savePreferenceDraft({ preferences: parsed.data, origin });
    }
  }, [watchedPreferences, origin, draftHydrated]);

  async function onSubmit(values: UserPreferences) {
    setSubmitting(true);
    setError(null);
    try {
      let resolvedOrigin = origin;
      if (origin.label.trim()) {
        resolvedOrigin = await geocodeOrigin(origin.label.trim());
        setOrigin(resolvedOrigin);
      }

      savePreferenceDraft({ preferences: values, origin: resolvedOrigin });

      const dayForecast = findDayForecast(shanghaiDays, values.travelDate);
      const travelWeather = dayForecast
        ? dailyToTravelWeather(dayForecast, SHANGHAI_WEATHER.label)
        : undefined;

      const res = await fetch("/api/recommend", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...values, origin: resolvedOrigin, travelWeather }),
      });
      if (!res.ok) throw new Error("推荐请求失败");
      const data = await res.json();
      const normalized = normalizeRecommendResponse(data);
      if (!normalized) throw new Error("invalid response");
      sessionStorage.setItem(SESSION_KEY, JSON.stringify(normalized));
      router.push("/recommend/results");
    } catch {
      setError("生成推荐失败，请稍后重试");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} className="mx-auto max-w-2xl space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>出行信息</CardTitle>
          <CardDescription>设置出发地，规划周末自驾路线</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="origin">出发地</Label>
            <div className="flex flex-col gap-2 sm:flex-row">
              <div className="relative flex-1">
                <MapPin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-emerald-600" />
                <Input
                  id="origin"
                  className="pl-9"
                  value={origin.label}
                  disabled={originLoading}
                  placeholder="如 浦东新区、人民广场"
                  onChange={(e) =>
                    setOrigin((prev) => ({
                      ...prev,
                      label: e.target.value,
                      source: "manual",
                    }))
                  }
                  onBlur={() => void handleOriginBlur()}
                />
              </div>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  className="flex-1 sm:flex-none"
                  disabled={originLoading}
                  onClick={() => void handleIpLocate()}
                >
                  {originLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : "网络定位"}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="flex-1 sm:flex-none"
                  disabled={originLoading}
                  onClick={() => void handleBrowserLocate()}
                >
                  当前位置
                </Button>
              </div>
            </div>
            <p className="text-xs text-muted-foreground">
              {originGeocoding ? "正在解析地址…" : locateMessage ?? originSourceHint(origin.source)}
            </p>
          </div>
          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="travelDate">出行日期</Label>
            <div className="flex items-center gap-2">
              <Input id="travelDate" type="date" className="max-w-xs" {...form.register("travelDate")} />
              {selectedDayForecast && (
                <div
                  className="flex items-center gap-1 rounded-md border border-sky-200 bg-sky-50 px-2 py-1 text-sm text-sky-800"
                  title={selectedDayForecast.description}
                >
                  <WeatherConditionIcon condition={selectedDayForecast.condition} />
                  <span className="hidden sm:inline">{selectedDayForecast.description}</span>
                </div>
              )}
            </div>
          </div>
          <div className="sm:col-span-2">
            {shanghaiWeatherLoading ? (
              <ShanghaiWeatherLoading />
            ) : shanghaiWeatherError ? (
              <p className="text-sm text-muted-foreground">{shanghaiWeatherError}</p>
            ) : (
              <ShanghaiSevenDayForecast
                days={shanghaiDays}
                selectedDate={travelDate}
                onSelectDate={(date) => form.setValue("travelDate", date, { shouldValidate: true })}
              />
            )}
          </div>
          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="maxDriveMinutes">最大驾车时长</Label>
            {draftHydrated ? (
              <Controller
                name="maxDriveMinutes"
                control={form.control}
                render={({ field }) => (
                  <Select value={String(field.value)} onValueChange={(v) => field.onChange(Number(v))}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="60">1 小时以内</SelectItem>
                      <SelectItem value="90">1.5 小时以内</SelectItem>
                      <SelectItem value="120">2 小时以内</SelectItem>
                      <SelectItem value="180">3 小时以内</SelectItem>
                      <SelectItem value="240">4 小时以内</SelectItem>
                    </SelectContent>
                  </Select>
                )}
              />
            ) : (
              <Select disabled>
                <SelectTrigger>
                  <SelectValue placeholder="加载中…" />
                </SelectTrigger>
              </Select>
            )}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>偏好设置</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label className="mb-2 block">体验偏好（至少选 1 个）</Label>
            <div className="flex flex-wrap gap-3">
              {AVAILABLE_TAGS.map((tag) => (
                <label key={tag} className="flex items-center gap-2 text-sm">
                  <Checkbox
                    checked={selectedTags.includes(tag)}
                    onCheckedChange={(checked) => {
                      const next = checked
                        ? [...selectedTags, tag]
                        : selectedTags.filter((t) => t !== tag);
                      form.setValue("tags", next, { shouldValidate: true });
                    }}
                  />
                  {tag}
                </label>
              ))}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>同行类型</Label>
              {draftHydrated ? (
                <Controller
                  name="companion"
                  control={form.control}
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {COMPANION_TYPES.map((c) => (
                          <SelectItem key={c} value={c}>
                            {COMPANION_LABELS[c]}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
              ) : (
                <Select disabled>
                  <SelectTrigger>
                    <SelectValue placeholder="加载中…" />
                  </SelectTrigger>
                </Select>
              )}
            </div>
            <div className="space-y-2">
              <Label>预算</Label>
              {draftHydrated ? (
                <Controller
                  name="budget"
                  control={form.control}
                  render={({ field }) => (
                    <Select
                      value={String(field.value)}
                      onValueChange={(v) => field.onChange(Number(v) as UserPreferences["budget"])}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="1">经济实惠（¥）</SelectItem>
                        <SelectItem value="2">适中（¥¥）</SelectItem>
                        <SelectItem value="3">品质优先（¥¥¥）</SelectItem>
                      </SelectContent>
                    </Select>
                  )}
                />
              ) : (
                <Select disabled>
                  <SelectTrigger>
                    <SelectValue placeholder="加载中…" />
                  </SelectTrigger>
                </Select>
              )}
            </div>
          </div>

          <label className="flex items-center gap-2 text-sm">
            <Checkbox
              checked={avoidRainyDestinations}
              onCheckedChange={(checked) => form.setValue("avoidRainyDestinations", Boolean(checked))}
            />
            避开不太适合雨天的户外目的地
          </label>
        </CardContent>
      </Card>

      {error && <p className="text-sm text-destructive">{error}</p>}

      <Button type="submit" size="lg" className="w-full sm:w-auto" disabled={submitting}>
        {submitting ? "正在推荐..." : "获取周末推荐"}
      </Button>
    </form>
  );
}
