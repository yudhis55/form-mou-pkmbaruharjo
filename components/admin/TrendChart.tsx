"use client";

import { useState } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { INDICATORS, type IndicatorKey } from "@/lib/form-definition";
import type { TrendPoint } from "@/lib/submissions";

const numberFormat = new Intl.NumberFormat("id-ID");

function shortLabel(label: string): string {
  const [month, year] = label.split(" ");
  return `${month.slice(0, 3)} ${year.slice(2)}`;
}

export function TrendChart({ data }: { data: TrendPoint[] }) {
  const [metric, setMetric] = useState<IndicatorKey | "total">("total");
  const metricLabel =
    INDICATORS.find((indicator) => indicator.key === metric)?.short ??
    "Semua indikator";

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-slate-900">Tren pasien per bulan</h2>
          <p className="text-sm text-slate-600">
            {data[0].label} sampai {data[data.length - 1].label}
          </p>
        </div>
        <select
          aria-label="Indikator pada grafik tren"
          value={metric}
          onChange={(event) => setMetric(event.target.value as IndicatorKey | "total")}
          className="h-10 rounded-lg border border-slate-400 bg-white px-2.5 text-sm font-medium text-slate-900"
        >
          <option value="total">Semua indikator</option>
          {INDICATORS.map((indicator) => (
            <option key={indicator.key} value={indicator.key}>
              {indicator.short}
            </option>
          ))}
        </select>
      </div>

      <div className="mt-4 h-60" aria-hidden="true">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart
            data={data}
            accessibilityLayer={false}
            margin={{ top: 8, right: 12, bottom: 0, left: 0 }}
          >
            <CartesianGrid vertical={false} stroke="#e2e8f0" />
            <XAxis
              dataKey="label"
              tickFormatter={shortLabel}
              tick={{ fill: "#475569", fontSize: 12 }}
              tickLine={false}
              axisLine={{ stroke: "#94a3b8" }}
              interval="preserveStartEnd"
              minTickGap={16}
              tickMargin={8}
            />
            <YAxis
              allowDecimals={false}
              tickFormatter={(value: number) => numberFormat.format(value)}
              tick={{ fill: "#475569", fontSize: 12 }}
              tickLine={false}
              axisLine={false}
              width={40}
            />
            <Tooltip
              cursor={{ stroke: "#94a3b8" }}
              content={({ active, payload }) => {
                const point = payload?.[0]?.payload as TrendPoint | undefined;
                if (!active || !point) return null;
                return (
                  <div className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm shadow-md">
                    <p className="font-semibold text-slate-900">{point.label}</p>
                    <p className="text-slate-800">
                      {numberFormat.format(point[metric])} pasien
                    </p>
                    <p className="text-slate-600">
                      dari {numberFormat.format(point.reports)} laporan
                    </p>
                  </div>
                );
              }}
            />
            <Area
              type="linear"
              dataKey={metric}
              stroke="#0f766e"
              strokeWidth={2}
              fill="#0f766e"
              fillOpacity={0.1}
              dot={{ r: 3, fill: "#0f766e", strokeWidth: 0 }}
              activeDot={{ r: 5, stroke: "#ffffff", strokeWidth: 2 }}
              isAnimationActive={false}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      <table className="sr-only">
        <caption>Tren pasien per bulan, {metricLabel}</caption>
        <thead>
          <tr>
            <th scope="col">Bulan</th>
            <th scope="col">Pasien</th>
            <th scope="col">Laporan</th>
          </tr>
        </thead>
        <tbody>
          {data.map((point) => (
            <tr key={point.key}>
              <th scope="row">{point.label}</th>
              <td>{point[metric]}</td>
              <td>{point.reports}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
