import { DEFAULT_ORIGIN, type TripOrigin } from "./types";

type PresetOrigin = {
  label: string;
  lat: number;
  lng: number;
  keywords: string[];
};

const ORIGIN_PRESETS: PresetOrigin[] = [
  { label: "上海", lat: 31.2304, lng: 121.4737, keywords: ["上海", "上海市"] },
  { label: "浦东新区", lat: 31.2215, lng: 121.5444, keywords: ["浦东", "浦东新区"] },
  { label: "黄浦区", lat: 31.2317, lng: 121.4844, keywords: ["黄浦", "黄浦区", "人民广场"] },
  { label: "徐汇区", lat: 31.188, lng: 121.436, keywords: ["徐汇", "徐汇区"] },
  { label: "静安区", lat: 31.228, lng: 121.448, keywords: ["静安", "静安区"] },
  { label: "长宁区", lat: 31.22, lng: 121.424, keywords: ["长宁", "长宁区"] },
  { label: "闵行区", lat: 31.112, lng: 121.381, keywords: ["闵行", "闵行区"] },
  { label: "杨浦区", lat: 31.259, lng: 121.526, keywords: ["杨浦", "杨浦区"] },
  { label: "虹口区", lat: 31.264, lng: 121.505, keywords: ["虹口", "虹口区"] },
  { label: "宝山区", lat: 31.405, lng: 121.489, keywords: ["宝山", "宝山区"] },
  { label: "嘉定区", lat: 31.375, lng: 121.265, keywords: ["嘉定", "嘉定区"] },
  { label: "松江区", lat: 31.032, lng: 121.227, keywords: ["松江", "松江区"] },
  { label: "青浦区", lat: 31.151, lng: 121.113, keywords: ["青浦", "青浦区"] },
  { label: "奉贤区", lat: 30.918, lng: 121.474, keywords: ["奉贤", "奉贤区"] },
  { label: "金山区", lat: 30.741, lng: 121.341, keywords: ["金山", "金山区"] },
  { label: "崇明区", lat: 31.623, lng: 121.397, keywords: ["崇明", "崇明区", "崇明岛"] },
];

function matchPreset(query: string): PresetOrigin | null {
  const normalized = query.trim().replace(/市|区|县/g, "");
  if (!normalized) return null;

  for (const preset of ORIGIN_PRESETS) {
    if (preset.keywords.some((keyword) => keyword.includes(normalized) || normalized.includes(keyword.replace(/市|区|县/g, "")))) {
      return preset;
    }
  }
  return null;
}

function parseLocation(location: string): { lat: number; lng: number } | null {
  const [lng, lat] = location.split(",").map(Number);
  if (Number.isNaN(lat) || Number.isNaN(lng)) return null;
  return { lat, lng };
}

async function geocodeWithAmap(query: string, city?: string): Promise<TripOrigin | null> {
  const key = process.env.AMAP_WEB_KEY;
  if (!key) return null;

  const params = new URLSearchParams({
    key,
    address: query,
  });
  if (city) params.set("city", city);

  const res = await fetch(`https://restapi.amap.com/v3/geocode/geo?${params.toString()}`, {
    next: { revalidate: 86400 },
  });
  if (!res.ok) return null;

  const data = (await res.json()) as {
    status: string;
    geocodes?: Array<{ location?: string; formatted_address?: string }>;
  };
  if (data.status !== "1" || !data.geocodes?.[0]?.location) return null;

  const coords = parseLocation(data.geocodes[0].location);
  if (!coords) return null;

  return {
    lat: coords.lat,
    lng: coords.lng,
    label: data.geocodes[0].formatted_address ?? query,
    source: "manual",
  };
}

/** 地理编码目的地（优先 region + name，全国范围） */
export async function geocodePlace(
  name: string,
  regionHint?: string,
): Promise<{ lat: number; lng: number; label: string } | null> {
  const queries = [
    regionHint ? `${regionHint.replace(/·/g, "")}${name}` : null,
    regionHint ? `${regionHint.replace(/·/g, " ")} ${name}` : null,
    name,
  ].filter(Boolean) as string[];

  for (const query of queries) {
    const result = await geocodeWithAmap(query);
    if (result) {
      return { lat: result.lat, lng: result.lng, label: result.label ?? query };
    }
  }
  return null;
}

async function reverseGeocodeWithAmap(lat: number, lng: number): Promise<TripOrigin | null> {
  const key = process.env.AMAP_WEB_KEY;
  if (!key) return null;

  const params = new URLSearchParams({
    key,
    location: `${lng},${lat}`,
    extensions: "base",
  });
  const res = await fetch(`https://restapi.amap.com/v3/geocode/regeo?${params.toString()}`, {
    next: { revalidate: 3600 },
  });
  if (!res.ok) return null;

  const data = (await res.json()) as {
    status: string;
    regeocode?: {
      formatted_address?: string;
      addressComponent?: { district?: string; township?: string; city?: string };
    };
  };
  if (data.status !== "1") return null;

  const component = data.regeocode?.addressComponent;
  const label =
    component?.township ||
    component?.district ||
    component?.city ||
    data.regeocode?.formatted_address ||
    "当前位置";

  return { lat, lng, label, source: "browser" };
}

export async function geocodeQuery(query: string): Promise<TripOrigin> {
  const trimmed = query.trim();
  if (!trimmed) return DEFAULT_ORIGIN;

  const fromAmap = await geocodeWithAmap(trimmed, "上海");
  if (fromAmap) return fromAmap;

  const preset = matchPreset(trimmed);
  if (preset) {
    return { lat: preset.lat, lng: preset.lng, label: preset.label, source: "manual" };
  }

  return { ...DEFAULT_ORIGIN, label: trimmed, source: "manual" };
}

export async function reverseGeocodeCoords(lat: number, lng: number): Promise<TripOrigin> {
  const fromAmap = await reverseGeocodeWithAmap(lat, lng);
  if (fromAmap) return fromAmap;

  return { lat, lng, label: "当前位置", source: "browser" };
}
