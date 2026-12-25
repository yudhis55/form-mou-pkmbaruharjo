import Link from "next/link";
import { DeleteSubmissionButton } from "@/components/admin/DeleteSubmissionButton";
import {
  INDICATORS,
  MONTH_NAMES,
  facilityTypeLabel,
  periodLabel,
} from "@/lib/form-definition";
import { formatDateTime } from "@/lib/format";
import {
  EMPTY_COUNTS,
  fetchSubmissionsWithCounts,
  parseSubmissionFilters,
  sumCounts,
  type SubmissionWithCounts,
} from "@/lib/submissions";
import { cn, inputClass, primaryButtonClass, secondaryButtonClass } from "@/lib/ui";

export const metadata = {
  title: "Rekap Laporan — Admin Puskesmas Baruharjo",
};

type SearchParams = Record<string, string | string[] | undefined>;

export default async function AdminDashboardPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const params = await searchParams;
  const filters = parseSubmissionFilters(params);

  let data: SubmissionWithCounts | null = null;
  let loadError: string | null = null;
  try {
    data = await fetchSubmissionsWithCounts(filters);
  } catch (error) {
    console.error(error);
    loadError = error instanceof Error ? error.message : "Gagal memuat laporan.";
  }

  if (!data) {
    return (
      <div className="rounded-xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-800">
        <p className="font-semibold">Gagal memuat laporan</p>
        <p className="mt-1">{loadError}</p>
        <p className="mt-2 text-xs">
          Pastikan skema database sudah dijalankan (supabase/schema.sql) dan variabel
          lingkungan Supabase sudah benar.
        </p>
      </div>
    );
  }

  const { submissions, counts } = data;
  const totals = sumCounts(
    submissions.map((submission) => counts.get(submission.id) ?? EMPTY_COUNTS),
  );

  const currentYear = new Date().getFullYear();
  const years = new Set<number>();
  for (let year = Math.min(2025, currentYear); year <= currentYear + 1; year += 1) {
    years.add(year);
  }
  if (filters.year) years.add(filters.year);
  const yearList = Array.from(years).sort((a, b) => a - b);

  const exportParams = new URLSearchParams();
  if (filters.year) exportParams.set("year", String(filters.year));
  if (filters.month) exportParams.set("month", String(filters.month));
  if (filters.q) exportParams.set("q", filters.q);
  const exportHref = `/api/admin/export${
    exportParams.size > 0 ? `?${exportParams.toString()}` : ""
  }`;
  const hasFilter = Boolean(filters.year || filters.month || filters.q);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 sm:text-2xl">
            Rekap Laporan Jejaring
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Data capaian program prioritas praktik mandiri dokter/bidan/perawat.
          </p>
        </div>
        <a href={exportHref} className={primaryButtonClass}>
          Export Excel
        </a>
      </div>

      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        <div className="rounded-xl border border-teal-200 bg-teal-50 p-4">
          <dt className="text-xs font-medium text-teal-800">Laporan masuk</dt>
          <dd className="mt-1 text-2xl font-bold tabular-nums text-teal-950">
            {submissions.length}
          </dd>
        </div>
        <div className="rounded-xl border border-teal-200 bg-teal-50 p-4">
          <dt className="text-xs font-medium text-teal-800">Total pasien</dt>
          <dd className="mt-1 text-2xl font-bold tabular-nums text-teal-950">
            {totals.total}
          </dd>
        </div>
        {INDICATORS.map((indicator) => (
          <div
            key={indicator.key}
            className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
          >
            <dt className="text-xs font-medium text-slate-500">{indicator.short}</dt>
            <dd className="mt-1 text-2xl font-bold tabular-nums text-slate-900">
              {totals[indicator.key]}
            </dd>
          </div>
        ))}
      </dl>

      <form
        key={`${filters.year ?? ""}-${filters.month ?? ""}-${filters.q ?? ""}`}
        method="get"
        className="grid gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1.6fr_auto] lg:items-end"
      >
        <div>
          <label
            htmlFor="filter-month"
            className="mb-1.5 block text-sm font-medium text-slate-800"
          >
            Bulan
          </label>
          <select
            id="filter-month"
            name="month"
            defaultValue={filters.month ? String(filters.month) : ""}
            className={inputClass}
          >
            <option value="">Semua bulan</option>
            {MONTH_NAMES.map((name, index) => (
              <option key={name} value={index + 1}>
                {name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label
            htmlFor="filter-year"
            className="mb-1.5 block text-sm font-medium text-slate-800"
          >
            Tahun
          </label>
          <select
            id="filter-year"
            name="year"
            defaultValue={filters.year ? String(filters.year) : ""}
            className={inputClass}
          >
            <option value="">Semua tahun</option>
            {yearList.map((year) => (
              <option key={year} value={year}>
                {year}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label
            htmlFor="filter-q"
            className="mb-1.5 block text-sm font-medium text-slate-800"
          >
            Cari
          </label>
          <input
            id="filter-q"
            name="q"
            defaultValue={filters.q ?? ""}
            placeholder="Nama praktik, responden, atau kab/kota"
            className={inputClass}
          />
        </div>
        <div className="flex items-center gap-2">
          <button type="submit" className={secondaryButtonClass}>
            Terapkan
          </button>
          {hasFilter && (
            <Link
              href="/admin"
              className={cn(secondaryButtonClass, "border-transparent bg-slate-100")}
            >
              Reset
            </Link>
          )}
        </div>
      </form>

      {submissions.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
          Belum ada laporan yang cocok dengan filter.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-3">Periode</th>
                <th className="px-4 py-3">Praktik</th>
                <th className="px-4 py-3">Responden</th>
                <th className="px-4 py-3 text-right">Pasien</th>
                <th className="px-4 py-3">Dikirim</th>
                <th className="px-4 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {submissions.map((submission) => {
                const submissionCounts = counts.get(submission.id) ?? EMPTY_COUNTS;
                return (
                  <tr key={submission.id} className="align-top hover:bg-slate-50/60">
                    <td className="whitespace-nowrap px-4 py-3 font-medium text-slate-900">
                      {periodLabel(submission.period_month, submission.period_year)}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-slate-900">
                        {submission.facility_name}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {facilityTypeLabel(
                          submission.facility_type,
                          submission.facility_type_other,
                        )}{" "}
                        · {submission.city}, {submission.province}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="text-slate-800">{submission.respondent_name}</p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {submission.job_title} · {submission.phone}
                      </p>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right font-semibold tabular-nums text-slate-900">
                      {submissionCounts.total}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-xs text-slate-500">
                      {formatDateTime(submission.created_at)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-2">
                        <Link
                          href={`/admin/submissions/${submission.id}`}
                          className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                        >
                          Detail
                        </Link>
                        <DeleteSubmissionButton id={submission.id} />
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
