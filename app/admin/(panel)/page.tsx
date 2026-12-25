import Link from "next/link";
import { PeriodPicker } from "@/components/admin/PeriodPicker";
import { TrendChart } from "@/components/admin/TrendChart";
import {
  INDICATORS,
  MONTH_NAMES,
  facilityTypeLabel,
  periodLabel,
} from "@/lib/form-definition";
import {
  FIRST_YEAR,
  currentMonth,
  describePeriod,
  parsePeriodParam,
  periodToParam,
  shiftMonth,
  type MonthPeriod,
  type Period,
} from "@/lib/period";
import {
  EMPTY_COUNTS,
  fetchMonthlyTrend,
  fetchSubmissionsWithCounts,
  sumCounts,
  type SubmissionWithCounts,
  type TrendPoint,
} from "@/lib/submissions";
import {
  cardClass,
  cn,
  inputClass,
  primaryButtonClass,
  secondaryButtonClass,
} from "@/lib/ui";

export const metadata = {
  title: "Rekap Laporan — Admin Puskesmas Baruharjo",
};

const numberFormat = new Intl.NumberFormat("id-ID");

type SearchParams = Record<string, string | string[] | undefined>;

function trendEnd({ year, month }: Period, now: MonthPeriod): MonthPeriod {
  if (!year) return now;
  if (month) return { year, month };
  return year >= now.year ? now : { year, month: 12 };
}

// Panah berpindah per bulan, atau per tahun bila yang dilihat satu tahun penuh.
function neighbours({ year, month }: Period, now: MonthPeriod) {
  if (!year) return { previous: null, next: null };
  if (!month) {
    return {
      previous: year > FIRST_YEAR ? String(year - 1) : null,
      next: year < now.year ? String(year + 1) : null,
    };
  }
  const isPast = year * 12 + month < now.year * 12 + now.month;
  return {
    previous:
      year > FIRST_YEAR || month > 1
        ? periodToParam(shiftMonth({ year, month }, -1))
        : null,
    next: isPast ? periodToParam(shiftMonth({ year, month }, 1)) : null,
  };
}

function periodGroups(period: Period, now: MonthPeriod) {
  const lastYear = Math.max(now.year, period.year ?? 0);
  return Array.from({ length: lastYear - FIRST_YEAR + 1 }, (_, index) => {
    const year = lastYear - index;
    const months = MONTH_NAMES.map((_, monthIndex) => monthIndex + 1).filter(
      (month) =>
        year * 12 + month <= now.year * 12 + now.month ||
        (year === period.year && month === period.month),
    );
    return {
      label: String(year),
      options: [
        ...months.reverse().map((month) => ({
          value: periodToParam({ year, month }),
          label: describePeriod({ year, month }),
        })),
        { value: String(year), label: describePeriod({ year }) },
      ],
    };
  });
}

function StatCard({
  label,
  value,
  note,
}: {
  label: string;
  value: number;
  note?: string;
}) {
  return (
    <div className={cn(cardClass, "flex flex-col p-5 lg:justify-center")}>
      <dt className="text-sm font-medium text-slate-700">{label}</dt>
      <dd>
        <span className="mt-1 block text-4xl font-bold tracking-tight text-slate-900">
          {numberFormat.format(value)}
        </span>
        {note && <span className="mt-1.5 block text-sm text-slate-600">{note}</span>}
      </dd>
    </div>
  );
}

export default async function AdminDashboardPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const params = await searchParams;
  const period = parsePeriodParam(params.periode);
  const periodParam = periodToParam(period);
  const search = (Array.isArray(params.q) ? params.q[0] : (params.q ?? ""))
    .trim()
    .slice(0, 100);
  const now = currentMonth();

  let data: SubmissionWithCounts | null = null;
  let trend: TrendPoint[] = [];
  let loadError: string | null = null;
  try {
    [data, trend] = await Promise.all([
      fetchSubmissionsWithCounts(period),
      fetchMonthlyTrend(trendEnd(period, now)),
    ]);
  } catch (error) {
    console.error(error);
    loadError = error instanceof Error ? error.message : "Gagal memuat laporan.";
  }

  if (!data) {
    return (
      <div className="rounded-xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-800">
        <p className="font-semibold">Gagal memuat laporan</p>
        <p className="mt-1">{loadError}</p>
        <p className="mt-2">
          Pastikan skema database sudah dijalankan (supabase/schema.sql) dan variabel
          lingkungan Supabase sudah benar.
        </p>
      </div>
    );
  }

  const { submissions, counts } = data;
  const countsOf = (items: typeof submissions) =>
    sumCounts(items.map((item) => counts.get(item.id) ?? EMPTY_COUNTS));
  const totals = countsOf(submissions);
  const maxCount = Math.max(1, ...INDICATORS.map((indicator) => totals[indicator.key]));

  const needle = search.toLowerCase();
  const listed = needle
    ? submissions.filter((item) =>
        [item.facility_name, item.respondent_name, item.city].some((text) =>
          text.toLowerCase().includes(needle),
        ),
      )
    : submissions;
  const listedTotals = countsOf(listed);

  const previousMonth = period.month ? trend[trend.length - 2] : undefined;
  const { previous, next } = neighbours(period, now);

  const exportParams = new URLSearchParams();
  if (period.year) exportParams.set("year", String(period.year));
  if (period.month) exportParams.set("month", String(period.month));
  const exportHref = `/api/admin/export?${exportParams}`;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Rekap laporan
        </h1>
        <div className="flex flex-wrap items-center gap-3">
          <PeriodPicker
            value={periodParam}
            previous={previous}
            next={next}
            groups={periodGroups(period, now)}
          />
          {submissions.length > 0 && (
            <a href={exportHref} className={cn(primaryButtonClass, "h-11")}>
              Unduh Excel
            </a>
          )}
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-[15rem_minmax(0,1fr)]">
        <dl className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-1">
          <StatCard
            label="Laporan masuk"
            value={submissions.length}
            note={
              previousMonth &&
              `Bulan sebelumnya: ${numberFormat.format(previousMonth.reports)}`
            }
          />
          <StatCard
            label="Jumlah pasien"
            value={totals.total}
            note={
              previousMonth &&
              `Bulan sebelumnya: ${numberFormat.format(previousMonth.total)}`
            }
          />
        </dl>
        <section className={cn(cardClass, "min-w-0 p-5")}>
          <TrendChart data={trend} />
        </section>
      </div>

      {submissions.length === 0 ? (
        <div className={cn(cardClass, "px-6 py-12 text-center")}>
          <p className="text-base font-semibold text-slate-900">
            Belum ada laporan untuk {describePeriod(period)}
          </p>
          <p className="mt-1 text-sm text-slate-600">
            Laporan akan muncul di sini setelah praktik mengirim formulir.
          </p>
          {previous && (
            <Link
              href={`/admin?periode=${previous}`}
              className={cn(secondaryButtonClass, "mt-5 px-4 py-2.5")}
            >
              Lihat {describePeriod(parsePeriodParam(previous))}
            </Link>
          )}
        </div>
      ) : (
        <>
          <section className={cn(cardClass, "p-5")}>
            <h2 className="text-base font-bold text-slate-900">Pasien per indikator</h2>
            <ul className="mt-3 grid gap-x-12 gap-y-1 lg:grid-flow-col lg:grid-cols-2 lg:grid-rows-4">
              {INDICATORS.map((indicator) => {
                const count = totals[indicator.key];
                return (
                  <li
                    key={indicator.key}
                    title={`${indicator.label}: ${numberFormat.format(count)} pasien`}
                    className="grid grid-cols-[8.5rem_1fr_2.5rem] items-center gap-3 py-1.5 text-sm sm:grid-cols-[13rem_1fr_3rem]"
                  >
                    <span className="text-slate-800">{indicator.short}</span>
                    <span aria-hidden="true" className="border-l border-slate-400">
                      <span
                        className="block h-3 rounded-r bg-brand-700"
                        style={{ width: `${(count / maxCount) * 100}%` }}
                      />
                    </span>
                    <span className="text-right font-semibold tabular-nums text-slate-900">
                      {numberFormat.format(count)}
                    </span>
                  </li>
                );
              })}
            </ul>
          </section>

          <section className={cn(cardClass, "overflow-hidden")}>
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 p-4">
              <h2 className="text-base font-bold text-slate-900">
                Daftar laporan{" "}
                <span className="font-medium text-slate-600">
                  {search
                    ? `(${listed.length} dari ${submissions.length})`
                    : `(${submissions.length})`}
                </span>
              </h2>
              <form
                key={`${periodParam}-${search}`}
                role="search"
                className="flex w-full items-center gap-2 sm:w-auto"
              >
                <input type="hidden" name="periode" value={periodParam} />
                <input
                  type="search"
                  name="q"
                  aria-label="Cari laporan"
                  defaultValue={search}
                  placeholder="Cari praktik, pengisi, kota"
                  className={cn(inputClass, "h-11 min-w-0 sm:w-72")}
                />
                <button
                  type="submit"
                  className={cn(secondaryButtonClass, "h-11 shrink-0 px-4")}
                >
                  Cari
                </button>
                {search && (
                  <Link
                    href={`/admin?periode=${periodParam}`}
                    className="shrink-0 text-sm font-medium text-brand-800 hover:underline"
                  >
                    Reset
                  </Link>
                )}
              </form>
            </div>

            {listed.length === 0 ? (
              <p className="px-6 py-10 text-center text-sm text-slate-600">
                Tidak ada laporan yang cocok dengan &ldquo;{search}&rdquo; pada{" "}
                {describePeriod(period)}.
              </p>
            ) : (
              <>
                <ul className="divide-y divide-slate-200 lg:hidden">
                  {listed.map((submission) => (
                    <li key={submission.id}>
                      <Link
                        href={`/admin/submissions/${submission.id}`}
                        className="flex items-center justify-between gap-4 px-4 py-3.5 hover:bg-brand-50"
                      >
                        <span className="min-w-0">
                          <span className="block break-words font-semibold text-brand-800">
                            {submission.facility_name}
                          </span>
                          <span className="mt-0.5 block text-sm text-slate-700">
                            {periodLabel(
                              submission.period_month,
                              submission.period_year,
                            )}
                          </span>
                          <span className="block text-sm text-slate-600">
                            {submission.respondent_name}, {submission.job_title}
                          </span>
                        </span>
                        <span className="shrink-0 text-right">
                          <span className="block text-xl font-bold tabular-nums text-slate-900">
                            {numberFormat.format(
                              (counts.get(submission.id) ?? EMPTY_COUNTS).total,
                            )}
                          </span>
                          <span className="block text-sm text-slate-600">pasien</span>
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>

                <div className="hidden overflow-x-auto lg:block">
                  <table className="w-full table-fixed text-sm">
                    <colgroup>
                      <col />
                      <col className="w-36" />
                      {INDICATORS.map((indicator) => (
                        <col key={indicator.key} className="w-[4.25rem] xl:w-20" />
                      ))}
                      <col className="w-[4.25rem] xl:w-20" />
                    </colgroup>
                    <thead className="border-b border-slate-300 bg-slate-50 text-left text-slate-700">
                      <tr className="divide-x divide-slate-200">
                        <th scope="col" className="px-4 py-2.5 font-semibold">
                          Praktik
                        </th>
                        <th scope="col" className="px-3 py-2.5 font-semibold">
                          Periode
                        </th>
                        {INDICATORS.map((indicator) => (
                          <th
                            key={indicator.key}
                            scope="col"
                            title={indicator.label}
                            className="px-1 py-2.5 text-center text-xs font-semibold"
                          >
                            {indicator.abbr}
                          </th>
                        ))}
                        <th
                          scope="col"
                          className="px-1 py-2.5 text-center text-xs font-semibold"
                        >
                          Jumlah
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {listed.map((submission) => {
                        const submissionCounts =
                          counts.get(submission.id) ?? EMPTY_COUNTS;
                        return (
                          <tr
                            key={submission.id}
                            className="group relative divide-x divide-slate-200 hover:bg-brand-50"
                          >
                            <th scope="row" className="px-4 py-3 text-left font-normal">
                              {/* Area klik tautan (after:inset-0) mencakup seluruh baris. */}
                              <Link
                                href={`/admin/submissions/${submission.id}`}
                                className="break-words font-semibold text-brand-800 after:absolute after:inset-0 group-hover:underline"
                              >
                                {submission.facility_name}
                              </Link>
                              <span className="mt-1 block text-slate-600">
                                {facilityTypeLabel(
                                  submission.facility_type,
                                  submission.facility_type_other,
                                )}
                              </span>
                            </th>
                            <td className="whitespace-nowrap px-3 py-3 text-slate-800">
                              {periodLabel(
                                submission.period_month,
                                submission.period_year,
                              )}
                            </td>
                            {INDICATORS.map((indicator) => {
                              const count = submissionCounts[indicator.key];
                              return (
                                <td
                                  key={indicator.key}
                                  className={cn(
                                    "px-1 py-3 text-center tabular-nums",
                                    count === 0 ? "text-slate-500" : "text-slate-900",
                                  )}
                                >
                                  {numberFormat.format(count)}
                                </td>
                              );
                            })}
                            <td className="px-1 py-3 text-center font-bold tabular-nums text-slate-900">
                              {numberFormat.format(submissionCounts.total)}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                    <tfoot className="border-t-2 border-slate-300 bg-slate-50 font-bold text-slate-900">
                      <tr className="divide-x divide-slate-200">
                        <th scope="row" colSpan={2} className="px-4 py-3 text-left">
                          Jumlah
                        </th>
                        {INDICATORS.map((indicator) => (
                          <td
                            key={indicator.key}
                            className="px-1 py-3 text-center tabular-nums"
                          >
                            {numberFormat.format(listedTotals[indicator.key])}
                          </td>
                        ))}
                        <td className="px-1 py-3 text-center tabular-nums">
                          {numberFormat.format(listedTotals.total)}
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </>
            )}
          </section>
        </>
      )}
    </div>
  );
}
