import "server-only";
import { INDICATOR_KEYS, periodLabel, type IndicatorKey } from "./form-definition";
import { shiftMonth, type MonthPeriod } from "./period";
import { createAdminClient } from "./supabase/admin";

export type SubmissionRow = {
  id: string;
  period_month: number;
  period_year: number;
  respondent_name: string;
  phone: string;
  job_title: string;
  province: string;
  city: string;
  facility_type: string;
  facility_type_other: string | null;
  facility_name: string;
  dfo_registered: boolean;
  dfo_code: string | null;
  has_pks: boolean;
  pks_programs: string[];
  reports_screening: boolean;
  screening_programs: string[];
  reports_management: boolean;
  management_programs: string[];
  created_at: string;
};

export type PatientRow = {
  id: number;
  submission_id: string;
  indicator: IndicatorKey;
  patient_name: string;
  age: number;
  age_unit: "tahun" | "bulan";
  address: string;
};

export type IndicatorCounts = Record<IndicatorKey, number> & { total: number };

export type SubmissionFilters = {
  year?: number;
  month?: number;
  q?: string;
  fromYear?: number;
};

export type SubmissionWithCounts = {
  submissions: SubmissionRow[];
  counts: Map<string, IndicatorCounts>;
};

export type SubmissionDetail = {
  submission: SubmissionRow;
  patients: PatientRow[];
};

export type ExportData = {
  submissions: SubmissionRow[];
  patients: PatientRow[];
};

export type SubmissionWithPatients = SubmissionRow & {
  patients: PatientRow[];
};

export const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const EMPTY_COUNTS: IndicatorCounts = {
  ht: 0,
  dm: 0,
  tb: 0,
  odhiv: 0,
  anc: 0,
  imunisasi: 0,
  malaria: 0,
  ckg: 0,
  total: 0,
};

const PAGE_SIZE = 1000;

const SUBMISSION_COLUMNS =
  "id, period_month, period_year, respondent_name, phone, job_title, province, city, facility_type, facility_type_other, facility_name, dfo_registered, dfo_code, has_pks, pks_programs, reports_screening, screening_programs, reports_management, management_programs, created_at";

const PATIENT_COLUMNS =
  "id, submission_id, indicator, patient_name, age, age_unit, address";

export function parseSubmissionFilters(params: {
  year?: string | string[];
  month?: string | string[];
  q?: string | string[];
}): SubmissionFilters {
  const yearRaw = Array.isArray(params.year) ? params.year[0] : params.year;
  const monthRaw = Array.isArray(params.month) ? params.month[0] : params.month;
  const qRaw = Array.isArray(params.q) ? params.q[0] : params.q;

  const year = Number(yearRaw);
  const month = Number(monthRaw);
  const q = (qRaw ?? "")
    .replace(/[%_,()*\\]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 100);

  return {
    year: Number.isInteger(year) && year >= 2020 && year <= 2100 ? year : undefined,
    month: Number.isInteger(month) && month >= 1 && month <= 12 ? month : undefined,
    q: q.length > 0 ? q : undefined,
  };
}

export function sumCounts(counts: Iterable<IndicatorCounts>): IndicatorCounts {
  const total: IndicatorCounts = { ...EMPTY_COUNTS };
  for (const item of counts) {
    for (const key of INDICATOR_KEYS) total[key] += item[key];
    total.total += item.total;
  }
  return total;
}

async function fetchSubmissionRows(filters: SubmissionFilters): Promise<SubmissionRow[]> {
  const supabase = createAdminClient();
  const rows: SubmissionRow[] = [];

  for (let from = 0; ; from += PAGE_SIZE) {
    let query = supabase.from("submissions").select(SUBMISSION_COLUMNS);
    if (filters.year !== undefined) query = query.eq("period_year", filters.year);
    if (filters.fromYear !== undefined)
      query = query.gte("period_year", filters.fromYear);
    if (filters.month !== undefined) query = query.eq("period_month", filters.month);
    if (filters.q !== undefined) {
      const term = filters.q;
      query = query.or(
        `facility_name.ilike.%${term}%,respondent_name.ilike.%${term}%,city.ilike.%${term}%`,
      );
    }

    const { data, error } = await query
      .order("period_year", { ascending: false })
      .order("period_month", { ascending: false })
      .order("created_at", { ascending: false })
      .range(from, from + PAGE_SIZE - 1);

    if (error) throw new Error(`Gagal memuat laporan: ${error.message}`);
    const page = (data ?? []) as SubmissionRow[];
    rows.push(...page);
    if (page.length < PAGE_SIZE) break;
  }

  return rows;
}

export async function fetchIndicatorCounts(
  ids: string[],
): Promise<Map<string, IndicatorCounts>> {
  const result = new Map<string, IndicatorCounts>();
  if (ids.length === 0) return result;

  const supabase = createAdminClient();
  for (let index = 0; index < ids.length; index += 200) {
    const chunk = ids.slice(index, index + 200);
    const { data, error } = await supabase
      .from("submission_indicator_counts")
      .select("submission_id, ht, dm, tb, odhiv, anc, imunisasi, malaria, ckg, total")
      .in("submission_id", chunk);
    if (error) throw new Error(`Gagal memuat rekap jumlah pasien: ${error.message}`);

    const rows = (data ?? []) as Array<IndicatorCounts & { submission_id: string }>;
    for (const row of rows) {
      result.set(row.submission_id, {
        ht: row.ht,
        dm: row.dm,
        tb: row.tb,
        odhiv: row.odhiv,
        anc: row.anc,
        imunisasi: row.imunisasi,
        malaria: row.malaria,
        ckg: row.ckg,
        total: row.total,
      });
    }
  }
  return result;
}

export async function fetchSubmissionsWithCounts(
  filters: SubmissionFilters,
): Promise<SubmissionWithCounts> {
  const submissions = await fetchSubmissionRows(filters);
  const counts = await fetchIndicatorCounts(submissions.map((item) => item.id));
  return { submissions, counts };
}

export type TrendPoint = IndicatorCounts & {
  key: string;
  label: string;
  reports: number;
};

export async function fetchMonthlyTrend(
  end: MonthPeriod,
  monthCount = 12,
): Promise<TrendPoint[]> {
  const months = Array.from({ length: monthCount }, (_, index) =>
    shiftMonth(end, index - monthCount + 1),
  );
  const rows = await fetchSubmissionRows({ fromYear: months[0].year });
  const inRange = rows.filter((row) =>
    months.some(
      ({ year, month }) => row.period_year === year && row.period_month === month,
    ),
  );
  const counts = await fetchIndicatorCounts(inRange.map((row) => row.id));

  return months.map(({ year, month }) => {
    const reports = inRange.filter(
      (row) => row.period_year === year && row.period_month === month,
    );
    return {
      ...sumCounts(reports.map((row) => counts.get(row.id) ?? EMPTY_COUNTS)),
      key: `${year}-${month}`,
      label: periodLabel(month, year),
      reports: reports.length,
    };
  });
}

async function fetchPatientsForSubmissions(ids: string[]): Promise<PatientRow[]> {
  if (ids.length === 0) return [];

  const supabase = createAdminClient();
  const rows: PatientRow[] = [];

  for (let index = 0; index < ids.length; index += 50) {
    const chunk = ids.slice(index, index + 50);
    for (let from = 0; ; from += PAGE_SIZE) {
      const { data, error } = await supabase
        .from("patients")
        .select(PATIENT_COLUMNS)
        .in("submission_id", chunk)
        .order("id", { ascending: true })
        .range(from, from + PAGE_SIZE - 1);
      if (error) throw new Error(`Gagal memuat data pasien: ${error.message}`);
      const page = (data ?? []) as PatientRow[];
      rows.push(...page);
      if (page.length < PAGE_SIZE) break;
    }
  }

  return rows;
}

export async function fetchSubmissionDetail(
  id: string,
): Promise<SubmissionDetail | null> {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("submissions")
    .select(SUBMISSION_COLUMNS)
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error(`Gagal memuat laporan: ${error.message}`);
  if (!data) return null;

  const submission = data as SubmissionRow;
  const patients = await fetchPatientsForSubmissions([id]);
  return { submission, patients };
}

export async function fetchExportData(filters: SubmissionFilters): Promise<ExportData> {
  const submissions = await fetchSubmissionRows(filters);
  const patients = await fetchPatientsForSubmissions(submissions.map((item) => item.id));
  return { submissions, patients };
}
