import { z } from "zod";

export const ORIGIN_SOURCES = ["ip", "default", "manual", "browser"] as const;
export type OriginSource = (typeof ORIGIN_SOURCES)[number];

export type TripOrigin = {
  lat: number;
  lng: number;
  label: string;
  source: OriginSource;
};

export const tripOriginSchema = z.object({
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  label: z.string().min(1).max(100),
  source: z.enum(ORIGIN_SOURCES),
});

export const DEFAULT_ORIGIN: TripOrigin = {
  lat: 31.2304,
  lng: 121.4737,
  label: "上海",
  source: "default",
};

export function originSourceHint(source: OriginSource): string {
  switch (source) {
    case "ip":
      return "已根据网络位置估算，可修改为具体地址";
    case "browser":
      return "已使用设备定位，可修改为具体地址";
    case "manual":
      return "手动输入的出发地";
    default:
      return "默认从上海出发，可修改为具体区域";
  }
}
