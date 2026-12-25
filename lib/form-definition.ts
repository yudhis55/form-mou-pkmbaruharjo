export const PROGRAM_KEYS = [
  "ibu_bayi",
  "imunisasi",
  "aids",
  "tb",
  "malaria",
  "hipertensi",
  "dm",
  "skrining_kesehatan",
] as const;

export type ProgramKey = (typeof PROGRAM_KEYS)[number];

export const PROGRAM_OPTIONS: ReadonlyArray<{ key: ProgramKey; label: string }> = [
  { key: "ibu_bayi", label: "Pelayanan Kesehatan Ibu dan Bayi" },
  { key: "imunisasi", label: "Imunisasi" },
  { key: "aids", label: "AIDS" },
  { key: "tb", label: "TB" },
  { key: "malaria", label: "Malaria" },
  { key: "hipertensi", label: "Hipertensi" },
  { key: "dm", label: "DM" },
  { key: "skrining_kesehatan", label: "Skrining Kesehatan" },
];

export const FACILITY_TYPE_KEYS = [
  "klinik_pratama",
  "praktik_mandiri_dokter",
  "praktik_mandiri_bidan",
  "praktik_mandiri_perawat",
  "lainnya",
] as const;

export type FacilityType = (typeof FACILITY_TYPE_KEYS)[number];

export const FACILITY_TYPE_OPTIONS: ReadonlyArray<{ key: FacilityType; label: string }> = [
  { key: "klinik_pratama", label: "Klinik Pratama" },
  { key: "praktik_mandiri_dokter", label: "Praktik Mandiri Dokter" },
  { key: "praktik_mandiri_bidan", label: "Praktik Mandiri Bidan" },
  { key: "praktik_mandiri_perawat", label: "Praktik Mandiri Perawat" },
  { key: "lainnya", label: "Lainnya" },
];

export const AGE_UNITS = ["tahun", "bulan"] as const;

export type AgeUnit = (typeof AGE_UNITS)[number];

export const INDICATOR_KEYS = [
  "ht",
  "dm",
  "tb",
  "odhiv",
  "anc",
  "imunisasi",
  "malaria",
  "ckg",
] as const;

export type IndicatorKey = (typeof INDICATOR_KEYS)[number];

export const INDICATORS: ReadonlyArray<{
  key: IndicatorKey;
  abbr: string;
  short: string;
  label: string;
  defaultAgeUnit: AgeUnit;
}> = [
  {
    key: "ht",
    abbr: "HT",
    short: "Hipertensi (HT)",
    label: "Capaian penderita HT mendapatkan pelayanan sesuai standar",
    defaultAgeUnit: "tahun",
  },
  {
    key: "dm",
    abbr: "DM",
    short: "Diabetes Melitus (DM)",
    label: "Capaian penderita DM mendapatkan pelayanan sesuai standar",
    defaultAgeUnit: "tahun",
  },
  {
    key: "tb",
    abbr: "TB",
    short: "TB Paru",
    label: "Capaian penderita TB Paru yang ditemukan dan diobati sesuai standar",
    defaultAgeUnit: "tahun",
  },
  {
    key: "odhiv",
    abbr: "ODHIV",
    short: "ODHIV (ARV)",
    label: "Capaian penderita ODHIV mendapatkan ARV sesuai standar",
    defaultAgeUnit: "tahun",
  },
  {
    key: "anc",
    abbr: "ANC",
    short: "Ibu Hamil (ANC)",
    label: "Capaian bumil mendapatkan pelayanan ANC sesuai standar",
    defaultAgeUnit: "tahun",
  },
  {
    key: "imunisasi",
    abbr: "Imunisasi",
    short: "Imunisasi Bayi 0–11 Bulan",
    label: "Capaian bayi 0-11 bulan mendapatkan imunisasi dasar lengkap",
    defaultAgeUnit: "bulan",
  },
  {
    key: "malaria",
    abbr: "Malaria",
    short: "Suspek Malaria",
    label: "Capaian penderita suspek malaria mendapatkan pemeriksaan lab",
    defaultAgeUnit: "tahun",
  },
  {
    key: "ckg",
    abbr: "CKG",
    short: "Skrining Kesehatan (CKG)",
    label: "Capaian screening kesehatan (CKG)",
    defaultAgeUnit: "tahun",
  },
];

export function getIndicator(key: IndicatorKey) {
  return INDICATORS.find((indicator) => indicator.key === key)!;
}

export const MONTH_NAMES = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
] as const;

export function periodLabel(month: number, year: number): string {
  return `${MONTH_NAMES[month - 1] ?? month} ${year}`;
}

export function facilityTypeLabel(type: string, other?: string | null): string {
  if (type === "lainnya") {
    const detail = other?.trim();
    return detail ? `Lainnya: ${detail}` : "Lainnya";
  }
  return FACILITY_TYPE_OPTIONS.find((option) => option.key === type)?.label ?? type;
}

export function programLabels(keys: readonly string[]): string {
  return keys
    .map((key) => PROGRAM_OPTIONS.find((option) => option.key === key)?.label ?? key)
    .join(", ");
}

export const PROVINCES = [
  "Aceh",
  "Sumatera Utara",
  "Sumatera Barat",
  "Riau",
  "Kepulauan Riau",
  "Jambi",
  "Bengkulu",
  "Sumatera Selatan",
  "Kepulauan Bangka Belitung",
  "Lampung",
  "Banten",
  "DKI Jakarta",
  "Jawa Barat",
  "Jawa Tengah",
  "DI Yogyakarta",
  "Jawa Timur",
  "Bali",
  "Nusa Tenggara Barat",
  "Nusa Tenggara Timur",
  "Kalimantan Barat",
  "Kalimantan Tengah",
  "Kalimantan Selatan",
  "Kalimantan Timur",
  "Kalimantan Utara",
  "Sulawesi Utara",
  "Gorontalo",
  "Sulawesi Tengah",
  "Sulawesi Barat",
  "Sulawesi Selatan",
  "Sulawesi Tenggara",
  "Maluku",
  "Maluku Utara",
  "Papua Barat Daya",
  "Papua Barat",
  "Papua",
  "Papua Tengah",
  "Papua Pegunungan",
  "Papua Selatan",
] as const;

export const POSITION_SUGGESTIONS = [
  "Dokter",
  "Dokter Gigi",
  "Bidan",
  "Perawat",
  "Penanggung Jawab",
  "Pengelola",
] as const;
