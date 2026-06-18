import type { UserPreferences } from "./types";
import { getNextSaturday } from "@/lib/utils";

export function getDefaultPreferences(): UserPreferences {
  return {
    travelDate: getNextSaturday(),
    maxDriveMinutes: 120,
    tags: ["自然风光", "美食"],
    companion: "couple",
    budget: 2,
    avoidRainyDestinations: true,
  };
}
