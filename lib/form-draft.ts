import {
  FACILITY_TYPE_KEYS,
  INDICATOR_KEYS,
  PROGRAM_KEYS,
  AGE_UNITS,
  getIndicator,
  type AgeUnit,
  type FacilityType,
  type IndicatorKey,
  type ProgramKey,
} from "./form-definition";
import { PROVINCES, citiesOf } from "./regions";

export type DfoStatus = "ya" | "belum";
export type YesNo = "ya" | "tidak";

export type PatientDraft = {
  id: string;
  name: string;
  age: string;
  ageUnit: AgeUnit;
  address: string;
};

export type IndicatorDraft = {
  zero: boolean;
  patients: PatientDraft[];
};

export type IdentityDraft = {
  respondentName: string;
  phone: string;
  position: string;
  province: string;
  city: string;
  facilityType: FacilityType | "";
  facilityTypeOther: string;
  facilityName: string;
  dfoRegistered: DfoStatus | "";
  dfoCode: string;
  hasPks: YesNo | "";
  pksPrograms: ProgramKey[];
  reportsScreening: YesNo | "";
  screeningPrograms: ProgramKey[];
  reportsManagement: YesNo | "";
  managementPrograms: ProgramKey[];
};

export type FormDraft = IdentityDraft & {
  periodMonth: number;
  periodYear: number;
  indicators: Record<IndicatorKey, IndicatorDraft>;
};

export const DRAFT_STORAGE_KEY = "form-mou:draft:v1";
export const IDENTITY_STORAGE_KEY = "form-mou:identity:v1";

export function makeId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export function emptyIndicators(): Record<IndicatorKey, IndicatorDraft> {
  return {
    ht: { zero: false, patients: [] },
    dm: { zero: false, patients: [] },
    tb: { zero: false, patients: [] },
    odhiv: { zero: false, patients: [] },
    anc: { zero: false, patients: [] },
    imunisasi: { zero: false, patients: [] },
    malaria: { zero: false, patients: [] },
    ckg: { zero: false, patients: [] },
  };
}

export function createEmptyDraft(): FormDraft {
  const now = new Date();
  return {
    periodMonth: now.getMonth() + 1,
    periodYear: now.getFullYear(),
    respondentName: "",
    phone: "",
    position: "",
    province: "",
    city: "",
    facilityType: "",
    facilityTypeOther: "",
    facilityName: "",
    dfoRegistered: "",
    dfoCode: "",
    hasPks: "",
    pksPrograms: [],
    reportsScreening: "",
    screeningPrograms: [],
    reportsManagement: "",
    managementPrograms: [],
    indicators: emptyIndicators(),
  };
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return typeof value === "object" && value !== null ? (value as Record<string, unknown>) : null;
}

function oneOf<T extends string>(value: unknown, allowed: readonly T[]): T | "" {
  return typeof value === "string" && (allowed as readonly string[]).includes(value)
    ? (value as T)
    : "";
}

function sanitizePrograms(value: unknown): ProgramKey[] {
  if (!Array.isArray(value)) return [];
  const valid = new Set<string>(PROGRAM_KEYS);
  return value.filter((item): item is ProgramKey => typeof item === "string" && valid.has(item));
}

// Hanya angka, dengan tanda + di depan untuk kode negara.
export function cleanPhone(value: string): string {
  const digits = value.replace(/\D/g, "").slice(0, 15);
  return value.trimStart().startsWith("+") ? `+${digits}` : digits;
}

function sanitizeIdentity(raw: unknown): IdentityDraft {
  const source = asRecord(raw) ?? {};
  const text = (value: unknown) => (typeof value === "string" ? value : "");
  const province = oneOf(source.province, PROVINCES);
  return {
    respondentName: text(source.respondentName),
    phone: cleanPhone(text(source.phone)),
    position: text(source.position),
    province,
    city: oneOf(source.city, citiesOf(province)),
    facilityType: oneOf(source.facilityType, FACILITY_TYPE_KEYS),
    facilityTypeOther: text(source.facilityTypeOther),
    facilityName: text(source.facilityName),
    dfoRegistered: oneOf(source.dfoRegistered, ["ya", "belum"] as const),
    dfoCode: text(source.dfoCode),
    hasPks: oneOf(source.hasPks, ["ya", "tidak"] as const),
    pksPrograms: sanitizePrograms(source.pksPrograms),
    reportsScreening: oneOf(source.reportsScreening, ["ya", "tidak"] as const),
    screeningPrograms: sanitizePrograms(source.screeningPrograms),
    reportsManagement: oneOf(source.reportsManagement, ["ya", "tidak"] as const),
    managementPrograms: sanitizePrograms(source.managementPrograms),
  };
}

function sanitizeIndicators(raw: unknown): Record<IndicatorKey, IndicatorDraft> {
  const result = emptyIndicators();
  const source = asRecord(raw);
  if (!source) return result;

  for (const key of INDICATOR_KEYS) {
    const indicator = asRecord(source[key]);
    if (!indicator) continue;
    const patients: PatientDraft[] = [];

    if (Array.isArray(indicator.patients)) {
      for (const item of indicator.patients) {
        const patient = asRecord(item);
        if (!patient) continue;
        patients.push({
          id: typeof patient.id === "string" && patient.id ? patient.id : makeId(),
          name: typeof patient.name === "string" ? patient.name : "",
          age:
            typeof patient.age === "string" || typeof patient.age === "number"
              ? String(patient.age)
              : "",
          ageUnit: oneOf(patient.ageUnit, AGE_UNITS) || getIndicator(key).defaultAgeUnit,
          address: typeof patient.address === "string" ? patient.address : "",
        });
      }
    }

    result[key] = { zero: Boolean(indicator.zero), patients };
  }

  return result;
}

export function loadDraft(): FormDraft | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(DRAFT_STORAGE_KEY);
    if (!raw) return null;
    const source = asRecord(JSON.parse(raw));
    if (!source) return null;

    const base = createEmptyDraft();
    const month = source.periodMonth;
    const year = source.periodYear;
    const periodMonth =
      typeof month === "number" && Number.isInteger(month) && month >= 1 && month <= 12
        ? month
        : base.periodMonth;
    const periodYear =
      typeof year === "number" && Number.isInteger(year) && year >= 2020 && year <= 2100
        ? year
        : base.periodYear;

    return {
      ...base,
      ...sanitizeIdentity(source),
      periodMonth,
      periodYear,
      indicators: sanitizeIndicators(source.indicators),
    };
  } catch {
    return null;
  }
}

export function saveDraft(draft: FormDraft): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(draft));
  } catch {
    // Penyimpanan perangkat penuh atau diblokir; form tetap bisa diisi dan dikirim.
  }
}

export function clearDraft(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(DRAFT_STORAGE_KEY);
  } catch {
    // Abaikan.
  }
}

export function loadIdentity(): IdentityDraft | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(IDENTITY_STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return null;
    return sanitizeIdentity(parsed);
  } catch {
    return null;
  }
}

export function saveIdentity(identity: IdentityDraft): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(IDENTITY_STORAGE_KEY, JSON.stringify(identity));
  } catch {
    // Abaikan.
  }
}

export function clearIdentity(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(IDENTITY_STORAGE_KEY);
  } catch {
    // Abaikan.
  }
}

export function identityFromDraft(draft: FormDraft): IdentityDraft {
  return sanitizeIdentity(draft);
}

export function draftToPayload(draft: FormDraft) {
  const indicators = Object.fromEntries(
    INDICATOR_KEYS.map((key) => {
      const indicator = draft.indicators[key];
      const patients = indicator.zero
        ? []
        : indicator.patients.map((patient) => ({
            name: patient.name,
            age: patient.age.trim() === "" ? undefined : Number(patient.age),
            ageUnit: patient.ageUnit,
            address: patient.address,
          }));
      return [key, { zero: indicator.zero, patients }];
    }),
  );

  return {
    periodMonth: draft.periodMonth,
    periodYear: draft.periodYear,
    respondentName: draft.respondentName,
    phone: draft.phone,
    position: draft.position,
    province: draft.province,
    city: draft.city,
    facilityType: draft.facilityType === "" ? undefined : draft.facilityType,
    facilityTypeOther: draft.facilityTypeOther,
    facilityName: draft.facilityName,
    dfoRegistered: draft.dfoRegistered === "" ? undefined : draft.dfoRegistered === "ya",
    dfoCode: draft.dfoCode,
    hasPks: draft.hasPks === "" ? undefined : draft.hasPks === "ya",
    pksPrograms: draft.pksPrograms,
    reportsScreening: draft.reportsScreening === "" ? undefined : draft.reportsScreening === "ya",
    screeningPrograms: draft.screeningPrograms,
    reportsManagement: draft.reportsManagement === "" ? undefined : draft.reportsManagement === "ya",
    managementPrograms: draft.managementPrograms,
    indicators,
  };
}

export function totalPatients(draft: FormDraft): number {
  return INDICATOR_KEYS.reduce((sum, key) => {
    const indicator = draft.indicators[key];
    return sum + (indicator.zero ? 0 : indicator.patients.length);
  }, 0);
}
