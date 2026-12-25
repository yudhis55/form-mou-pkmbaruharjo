"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { cn } from "@/lib/ui";

export type PeriodOptionGroup = {
  label: string;
  options: ReadonlyArray<{ value: string; label: string }>;
};

const arrowClass =
  "flex h-11 w-11 shrink-0 items-center justify-center text-xl text-slate-700 transition hover:bg-brand-50 disabled:cursor-not-allowed disabled:text-slate-300 disabled:hover:bg-transparent";

export function PeriodPicker({
  value,
  previous,
  next,
  groups,
}: {
  value: string;
  previous: string | null;
  next: string | null;
  groups: readonly PeriodOptionGroup[];
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function go(period: string | null) {
    if (!period) return;
    startTransition(() => router.push(`/admin?periode=${period}`, { scroll: false }));
  }

  return (
    <div
      aria-busy={pending}
      className={cn(
        "inline-flex items-center overflow-hidden rounded-lg border border-slate-400 bg-white transition",
        pending && "opacity-60",
      )}
    >
      <button
        type="button"
        aria-label="Periode sebelumnya"
        disabled={!previous}
        onClick={() => go(previous)}
        className={arrowClass}
      >
        ‹
      </button>
      <select
        aria-label="Pilih periode"
        value={value}
        onChange={(event) => go(event.target.value)}
        className="h-11 min-w-0 cursor-pointer border-x border-slate-200 bg-white px-3 text-base font-semibold text-slate-900 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-600"
      >
        <option value="semua">Semua periode</option>
        {groups.map((group) => (
          <optgroup key={group.label} label={group.label}>
            {group.options.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </optgroup>
        ))}
      </select>
      <button
        type="button"
        aria-label="Periode berikutnya"
        disabled={!next}
        onClick={() => go(next)}
        className={arrowClass}
      >
        ›
      </button>
    </div>
  );
}
