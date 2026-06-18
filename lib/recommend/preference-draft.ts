import { z } from "zod";
import { tripOriginSchema, type TripOrigin } from "@/lib/geolocation/types";
import { getDefaultPreferences } from "./default-preferences";
import { preferencesSchema, type UserPreferences } from "./types";
import { normalizeRecommendResponse, SESSION_KEY } from "./session";

export const PREFERENCE_DRAFT_KEY = "trip-spark-preference-draft-v1";

const preferenceDraftSchema = z.object({
  preferences: preferencesSchema,
  origin: tripOriginSchema,
});

export type PreferenceDraft = z.infer<typeof preferenceDraftSchema>;

function mergePreferences(partial: Partial<UserPreferences>): UserPreferences {
  const defaults = getDefaultPreferences();
  const merged = { ...defaults, ...partial };
  const parsed = preferencesSchema.safeParse(merged);
  return parsed.success ? parsed.data : defaults;
}

function loadFromRecommendSession(): PreferenceDraft | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const response = normalizeRecommendResponse(JSON.parse(raw));
    if (!response) return null;
    return {
      preferences: mergePreferences(response.preferences),
      origin: response.origin,
    };
  } catch {
    return null;
  }
}

export function loadPreferenceDraft(): PreferenceDraft | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = sessionStorage.getItem(PREFERENCE_DRAFT_KEY);
    if (raw) {
      const parsed = preferenceDraftSchema.safeParse(JSON.parse(raw));
      if (parsed.success) {
        return {
          preferences: mergePreferences(parsed.data.preferences),
          origin: parsed.data.origin,
        };
      }
    }
    return loadFromRecommendSession();
  } catch {
    return loadFromRecommendSession();
  }
}

export function savePreferenceDraft(draft: PreferenceDraft): void {
  if (typeof window === "undefined") return;
  try {
    sessionStorage.setItem(PREFERENCE_DRAFT_KEY, JSON.stringify(draft));
  } catch {
    // ignore
  }
}

export function clearPreferenceDraft(): void {
  if (typeof window === "undefined") return;
  sessionStorage.removeItem(PREFERENCE_DRAFT_KEY);
}
