"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useFieldArray, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  AVAILABLE_TAGS,
  destinationSchema,
  type DestinationFormValues,
} from "@/lib/recommend/types";

const MONTHS = [
  { value: 1, label: "1月" },
  { value: 2, label: "2月" },
  { value: 3, label: "3月" },
  { value: 4, label: "4月" },
  { value: 5, label: "5月" },
  { value: 6, label: "6月" },
  { value: 7, label: "7月" },
  { value: 8, label: "8月" },
  { value: 9, label: "9月" },
  { value: 10, label: "10月" },
  { value: 11, label: "11月" },
  { value: 12, label: "12月" },
];

type Props = {
  initialData?: DestinationFormValues & { id?: number };
};

const defaultValues: DestinationFormValues = {
  name: "",
  region: "",
  description: "",
  lat: 31.23,
  lng: 121.47,
  driveMinutes: 90,
  distanceKm: 100,
  tags: [],
  budgetLevel: 2,
  rainFriendly: false,
  bestMonths: [4, 5, 10, 11],
  xhsLinks: [],
  coverImage: null,
};

export function DestinationForm({ initialData }: Props) {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const form = useForm<DestinationFormValues>({
    resolver: zodResolver(destinationSchema),
    defaultValues: initialData ?? defaultValues,
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "xhsLinks",
  });

  const selectedTags = useWatch({ control: form.control, name: "tags" });
  const selectedMonths = useWatch({ control: form.control, name: "bestMonths" });
  const budgetLevel = useWatch({ control: form.control, name: "budgetLevel" });
  const rainFriendly = useWatch({ control: form.control, name: "rainFriendly" });

  async function onSubmit(values: DestinationFormValues) {
    setSubmitting(true);
    setError(null);
    const payload = {
      ...values,
      xhsLinks: values.xhsLinks.filter((link) => link.title.trim() && link.url.trim()),
    };
    try {
      const url = initialData?.id ? `/api/destinations/${initialData.id}` : "/api/destinations";
      const method = initialData?.id ? "PUT" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error?.formErrors?.join(", ") || "保存失败");
      }
      router.push("/destinations");
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "保存失败");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} className="mx-auto max-w-2xl space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>基本信息</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="name">名称</Label>
            <Input id="name" {...form.register("name")} />
            {form.formState.errors.name && (
              <p className="text-sm text-destructive">{form.formState.errors.name.message}</p>
            )}
          </div>
          <div className="space-y-2">
            <Label htmlFor="region">区域</Label>
            <Input id="region" placeholder="浙江·湖州" {...form.register("region")} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="budgetLevel">预算等级</Label>
            <Select
              value={String(budgetLevel)}
              onValueChange={(v) => form.setValue("budgetLevel", Number(v))}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="1">低（¥）</SelectItem>
                <SelectItem value="2">中（¥¥）</SelectItem>
                <SelectItem value="3">高（¥¥¥）</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="description">简介</Label>
            <Textarea id="description" rows={3} {...form.register("description")} />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>位置与路线</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="lat">纬度</Label>
            <Input id="lat" type="number" step="any" {...form.register("lat", { valueAsNumber: true })} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="lng">经度</Label>
            <Input id="lng" type="number" step="any" {...form.register("lng", { valueAsNumber: true })} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="driveMinutes">驾车时长（分钟）</Label>
            <Input id="driveMinutes" type="number" {...form.register("driveMinutes", { valueAsNumber: true })} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="distanceKm">距离（km）</Label>
            <Input id="distanceKm" type="number" {...form.register("distanceKm", { valueAsNumber: true })} />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>标签与季节</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label className="mb-2 block">体验偏好</Label>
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
          <div>
            <Label className="mb-2 block">最佳月份</Label>
            <div className="flex flex-wrap gap-3">
              {MONTHS.map(({ value, label }) => (
                <label key={value} className="flex items-center gap-2 text-sm">
                  <Checkbox
                    checked={selectedMonths.includes(value)}
                    onCheckedChange={(checked) => {
                      const next = checked
                        ? [...selectedMonths, value].sort((a, b) => a - b)
                        : selectedMonths.filter((m) => m !== value);
                      form.setValue("bestMonths", next, { shouldValidate: true });
                    }}
                  />
                  {label}
                </label>
              ))}
            </div>
          </div>
          <label className="flex items-center gap-2 text-sm">
            <Checkbox
              checked={rainFriendly}
              onCheckedChange={(checked) => form.setValue("rainFriendly", Boolean(checked))}
            />
            适合雨天游览
          </label>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>小红书攻略链接</CardTitle>
          <Button type="button" variant="outline" size="sm" onClick={() => append({ title: "", url: "", summary: "" })}>
            <Plus className="h-4 w-4" />
            添加
          </Button>
        </CardHeader>
        <CardContent className="space-y-4">
          {fields.map((field, index) => (
            <div key={field.id} className="grid gap-3 rounded-lg border p-4 sm:grid-cols-2">
              <div className="space-y-2 sm:col-span-2">
                <Label>标题</Label>
                <Input {...form.register(`xhsLinks.${index}.title`)} />
              </div>
              <div className="space-y-2 sm:col-span-2">
                <Label>链接</Label>
                <Input {...form.register(`xhsLinks.${index}.url`)} placeholder="https://www.xiaohongshu.com/..." />
              </div>
              <div className="space-y-2 sm:col-span-2">
                <Label>摘要（可选）</Label>
                <Input {...form.register(`xhsLinks.${index}.summary`)} />
              </div>
              {fields.length > 1 && (
                <Button type="button" variant="ghost" size="sm" className="sm:col-span-2" onClick={() => remove(index)}>
                  <Trash2 className="h-4 w-4" />
                  移除
                </Button>
              )}
            </div>
          ))}
        </CardContent>
      </Card>

      {error && <p className="text-sm text-destructive">{error}</p>}

      <div className="flex gap-3">
        <Button type="submit" disabled={submitting}>
          {submitting ? "保存中..." : "保存"}
        </Button>
        <Button type="button" variant="outline" onClick={() => router.back()}>
          取消
        </Button>
      </div>
    </form>
  );
}
