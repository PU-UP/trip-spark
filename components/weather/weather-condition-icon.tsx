import { cn } from "@/lib/utils";
import { WEATHER_ICONS } from "@/lib/weather/constants";
import type { WeatherCondition } from "@/lib/providers/types";

type Props = {
  condition: WeatherCondition;
  className?: string;
};

export function WeatherConditionIcon({ condition, className }: Props) {
  return (
    <span className={cn("inline-block leading-none", className)} aria-hidden>
      {WEATHER_ICONS[condition] ?? "🌤️"}
    </span>
  );
}
