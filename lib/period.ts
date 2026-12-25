import { periodLabel } from "./form-definition";

// Tanpa bulan = satu tahun penuh; tanpa tahun = semua periode.
export type Period = { year?: number; month?: number };
export type MonthPeriod = { year: number; month: number };

export const FIRST_YEAR = 2025;

export function currentMonth(): MonthPeriod {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "numeric",
  }).formatToParts(new Date());
  const read = (type: string) => Number(parts.find((part) => part.type === type)?.value);
  return { year: read("year"), month: read("month") };
}

export function shiftMonth({ year, month }: MonthPeriod, offset: number): MonthPeriod {
  const index = year * 12 + (month - 1) + offset;
  return { year: Math.floor(index / 12), month: (index % 12) + 1 };
}

export function periodToParam({ year, month }: Period): string {
  if (!year) return "semua";
  return month ? `${year}-${String(month).padStart(2, "0")}` : String(year);
}

export function parsePeriodParam(value: string | string[] | undefined): Period {
  const raw = Array.isArray(value) ? value[0] : value;
  if (raw === "semua") return {};
  const match = /^(20[2-9]\d)(?:-(0[1-9]|1[0-2]))?$/.exec(raw ?? "");
  if (!match) return currentMonth();
  return { year: Number(match[1]), month: match[2] ? Number(match[2]) : undefined };
}

export function describePeriod({ year, month }: Period): string {
  if (!year) return "Semua periode";
  return month ? periodLabel(month, year) : `Semua bulan ${year}`;
}
