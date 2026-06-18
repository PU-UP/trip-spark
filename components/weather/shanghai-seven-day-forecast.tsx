"use client";

import { cn } from "@/lib/utils";
import { WEEKDAY_ZH } from "@/lib/weather/constants";
import type { DailyWeatherDay } from "@/lib/weather/types";
import { WeatherConditionIcon } from "./weather-condition-icon";

type Props = {
  days: DailyWeatherDay[];
  selectedDate: string;
  onSelectDate: (date: string) => void;
};

function formatDayLabel(date: string): { weekday: string; md: string } {
  const d = new Date(`${date}T12:00:00`);
  return {
    weekday: `周${WEEKDAY_ZH[d.getDay()]}`,
    md: `${d.getMonth() + 1}/${d.getDate()}`,
  };
}

export function ShanghaiSevenDayForecast({ days, selectedDate, onSelectDate }: Props) {
  if (days.length === 0) {
    return <p className="text-sm text-muted-foreground">暂无预报数据</p>;
  }

  return (
    <div className="space-y-2">
      <p className="text-xs text-muted-foreground">上海未来 7 天 · 点击日期可设为出行日</p>
      <div className="grid grid-cols-7 gap-1 sm:gap-2">
        {days.map((day) => {
          const { weekday, md } = formatDayLabel(day.date);
          const selected = day.date === selectedDate;
          return (
            <button
              key={day.date}
              type="button"
              onClick={() => onSelectDate(day.date)}
              className={cn(
                "flex flex-col items-center rounded-lg border px-1 py-2 text-center transition-colors sm:px-2",
                selected
                  ? "border-sky-400 bg-sky-50 ring-1 ring-sky-300"
                  : "border-border bg-background hover:bg-muted/50",
              )}
            >
              <span className="text-[10px] text-muted-foreground sm:text-xs">{weekday}</span>
              <span className="text-[10px] font-medium sm:text-xs">{md}</span>
              <WeatherConditionIcon condition={day.condition} className="my-0.5 text-base sm:text-lg" />
              <span className="text-[10px] leading-tight text-muted-foreground sm:text-xs">
                {day.tempMin}~{day.tempMax}°
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function findDayForecast(days: DailyWeatherDay[], date: string): DailyWeatherDay | undefined {
  return days.find((d) => d.date === date);
}
