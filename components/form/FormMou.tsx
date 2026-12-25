"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import {
  FACILITY_TYPE_OPTIONS,
  INDICATORS,
  MONTH_NAMES,
  POSITION_SUGGESTIONS,
  PROGRAM_OPTIONS,
  periodLabel,
  type IndicatorKey,
  type ProgramKey,
} from "@/lib/form-definition";
import {
  cleanPhone,
  clearDraft,
  clearIdentity,
  createEmptyDraft,
  draftToPayload,
  identityFromDraft,
  loadDraft,
  loadIdentity,
  makeId,
  saveDraft,
  saveIdentity,
  totalPatients,
  type FormDraft,
  type IndicatorDraft,
  type PatientDraft,
  type YesNo,
} from "@/lib/form-draft";
import { PROVINCES, citiesOf } from "@/lib/regions";
import { draftFieldErrors, submissionSchema } from "@/lib/schema";
import { cn, primaryButtonClass, secondaryButtonClass, cardClass } from "@/lib/ui";
import { CheckboxGroup, Field, RadioGroup, SelectInput, TextInput } from "./fields";
import { FormIntro, StepBanner } from "./FormIntro";
import { IndicatorCard } from "./IndicatorCard";
import { ReviewStep } from "./ReviewStep";

const STEPS = [
  "Periode & identitas",
  "Profil praktik",
  "Data pasien",
  "Periksa & kirim",
] as const;

const LAST_STEP = STEPS.length - 1;

const IDENTITY_FIELDS = [
  "periodMonth",
  "periodYear",
  "respondentName",
  "phone",
  "position",
  "province",
  "city",
];

function stepOfField(path: string): number {
  if (path.startsWith("indicators")) return 2;
  return IDENTITY_FIELDS.includes(path) ? 0 : 1;
}

function validateDraft(draft: FormDraft) {
  const payload = draftToPayload(draft);
  const result = submissionSchema.safeParse(payload);
  return {
    data: result.success ? result.data : null,
    errors: result.success ? {} : draftFieldErrors(payload, result.error),
  };
}

function firstInvalidStep(errors: Record<string, string>): number {
  return Math.min(LAST_STEP, ...Object.keys(errors).map(stepOfField));
}

// Langkah disimpan di hash URL agar tombol kembali di HP pindah langkah, bukan keluar form.
function stepFromHash(): number {
  const step = Number(/^#langkah-(\d)$/.exec(window.location.hash)?.[1] ?? 1) - 1;
  return Math.min(Math.max(step, 0), LAST_STEP);
}

type SubmittedInfo = {
  facilityName: string;
  period: string;
  total: number;
};

type InitialState = {
  draft: FormDraft;
  restored: boolean;
  prefilled: boolean;
  step: number;
};

function loadInitialState(): InitialState {
  const saved = loadDraft();
  const identity = saved ? null : loadIdentity();
  const draft = saved ?? { ...createEmptyDraft(), ...identity };
  return {
    draft,
    restored: saved !== null,
    prefilled: identity !== null,
    step: Math.min(stepFromHash(), firstInvalidStep(validateDraft(draft).errors)),
  };
}

type Notice = "restored" | "prefilled";

const NOTICE_TEXT: Record<Notice, string> = {
  restored: "Isian Anda sebelumnya dipulihkan. Silakan lanjutkan.",
  prefilled:
    "Data praktik diisi otomatis dari laporan sebelumnya. Pastikan masih sesuai.",
};

function Toast({ notice, onClose }: { notice: Notice; onClose: () => void }) {
  const closeRef = useRef(onClose);
  useEffect(() => {
    closeRef.current = onClose;
  });
  useEffect(() => {
    const timer = window.setTimeout(() => closeRef.current(), 6000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  return (
    <div className="no-print pointer-events-none fixed inset-x-0 top-4 z-20 flex justify-center px-4">
      <div className="toast-in pointer-events-auto flex max-w-md items-center gap-2 rounded-lg bg-slate-900 py-1.5 pl-4 pr-1.5 text-sm text-white shadow-lg">
        <p role="status">{NOTICE_TEXT[notice]}</p>
        <button
          type="button"
          aria-label="Tutup pemberitahuan"
          onClick={onClose}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-lg text-slate-300 hover:bg-slate-700 hover:text-white focus-visible:outline-white"
        >
          ×
        </button>
      </div>
    </div>
  );
}

function FormSection({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <section className={cn(cardClass, "p-5 sm:p-6")}>
      <h2 className="text-base font-bold text-slate-900">{title}</h2>
      {description && <p className="mt-1 text-sm text-slate-600">{description}</p>}
      <div className="mt-5 space-y-5">{children}</div>
    </section>
  );
}

function Question({ children }: { children: ReactNode }) {
  return <div className={cn(cardClass, "space-y-4 p-5 sm:p-6")}>{children}</div>;
}

function FormFooter() {
  return (
    <footer className="no-print px-4 pb-6 text-center text-xs text-slate-600">
      © {new Date().getFullYear()} Formulir Jejaring Puskesmas Baruharjo
    </footer>
  );
}

function SuccessView({
  submission,
  onReset,
}: {
  submission: SubmittedInfo;
  onReset: () => void;
}) {
  return (
    <>
      <main className="mx-auto w-full max-w-xl flex-1 px-4 py-10">
        <div className={cn(cardClass, "p-6 sm:p-8")}>
          <span
            aria-hidden="true"
            className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-100 text-2xl font-bold text-brand-800"
          >
            ✓
          </span>
          <h1 role="status" className="mt-4 text-2xl font-bold text-slate-900">
            Laporan terkirim
          </h1>
          <p className="mt-1 text-slate-600">
            Terima kasih. Puskesmas Baruharjo sudah menerima laporan Anda.
          </p>
          <dl className="mt-6 divide-y divide-slate-200 border-y border-slate-200 text-sm">
            {[
              ["Nama praktik", submission.facilityName],
              ["Periode laporan", submission.period],
              ["Jumlah pasien", `${submission.total} pasien`],
            ].map(([label, value]) => (
              <div key={label} className="flex justify-between gap-6 py-3">
                <dt className="shrink-0 text-slate-600">{label}</dt>
                <dd className="min-w-0 break-words text-right font-semibold text-slate-900">
                  {value}
                </dd>
              </div>
            ))}
          </dl>
          <p className="mt-4 text-sm text-slate-600">
            Ada data yang perlu diperbaiki? Hubungi admin Puskesmas Baruharjo.
          </p>
          <div className="no-print mt-6 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={onReset}
              className={cn(primaryButtonClass, "px-5 py-3")}
            >
              Isi laporan periode lain
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className={cn(secondaryButtonClass, "px-5 py-3")}
            >
              Cetak bukti
            </button>
          </div>
        </div>
      </main>
      <FormFooter />
    </>
  );
}

export function FormMou() {
  const [initial] = useState<InitialState>(loadInitialState);
  const [draft, setDraft] = useState<FormDraft>(initial.draft);
  const [pristine, setPristine] = useState(initial.draft);
  const [step, setStep] = useState(initial.step);
  const [notice, setNotice] = useState<Notice | null>(
    initial.restored ? "restored" : initial.prefilled ? "prefilled" : null,
  );
  const [checkedSteps, setCheckedSteps] = useState<readonly number[]>([]);
  const [touchedFields, setTouchedFields] = useState<ReadonlySet<string>>(new Set());
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState<SubmittedInfo | null>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (submitted || draft === pristine) return;
    const timer = window.setTimeout(() => saveDraft(draft), 250);
    return () => window.clearTimeout(timer);
  }, [draft, pristine, submitted]);

  useEffect(() => {
    const handlePopState = () => {
      setStep(stepFromHash());
      showStepTop();
    };
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  const validation = useMemo(() => validateDraft(draft), [draft]);
  const errorFor = (path: string) =>
    checkedSteps.includes(stepOfField(path)) || touchedFields.has(path)
      ? validation.errors[path]
      : undefined;
  const stepErrorCount = checkedSteps.includes(step)
    ? Object.keys(validation.errors).filter((path) => stepOfField(path) === step).length
    : 0;
  const answeredCount = INDICATORS.filter(({ key }) => {
    const item = draft.indicators[key];
    return item.zero || item.patients.length > 0;
  }).length;
  const period = periodLabel(draft.periodMonth, draft.periodYear);
  const now = new Date();
  const isFuturePeriod =
    draft.periodYear * 12 + draft.periodMonth >
    now.getFullYear() * 12 + now.getMonth() + 1;
  const currentYear = new Date().getFullYear();
  const yearOptions = useMemo(() => {
    const years = new Set<number>();
    for (let year = Math.min(2025, currentYear); year <= currentYear; year += 1) {
      years.add(year);
    }
    years.add(draft.periodYear);
    return Array.from(years).sort((a, b) => a - b);
  }, [currentYear, draft.periodYear]);

  function update<K extends keyof FormDraft>(key: K, value: FormDraft[K]) {
    setDraft((previous) => ({ ...previous, [key]: value }));
  }

  function setFacilityType(value: FormDraft["facilityType"]) {
    setDraft((previous) => ({
      ...previous,
      facilityType: value,
      facilityTypeOther: value === "lainnya" ? previous.facilityTypeOther : "",
    }));
  }

  function setDfoRegistered(value: FormDraft["dfoRegistered"]) {
    setDraft((previous) => ({
      ...previous,
      dfoRegistered: value,
      dfoCode: value === "ya" ? previous.dfoCode : "",
    }));
  }

  function setYesNo(
    field: "hasPks" | "reportsScreening" | "reportsManagement",
    value: YesNo,
  ) {
    setDraft((previous) => {
      if (field === "hasPks") {
        return {
          ...previous,
          hasPks: value,
          pksPrograms: value === "ya" ? previous.pksPrograms : [],
        };
      }
      if (field === "reportsScreening") {
        return {
          ...previous,
          reportsScreening: value,
          screeningPrograms: value === "ya" ? previous.screeningPrograms : [],
        };
      }
      return {
        ...previous,
        reportsManagement: value,
        managementPrograms: value === "ya" ? previous.managementPrograms : [],
      };
    });
  }

  function toggleProgram(
    field: "pksPrograms" | "screeningPrograms" | "managementPrograms",
    key: ProgramKey,
  ) {
    setDraft((previous) => {
      const current = previous[field];
      return {
        ...previous,
        [field]: current.includes(key)
          ? current.filter((item) => item !== key)
          : [...current, key],
      };
    });
  }

  function updateIndicator(
    key: IndicatorKey,
    updater: (indicator: IndicatorDraft) => IndicatorDraft,
  ) {
    setDraft((previous) => ({
      ...previous,
      indicators: {
        ...previous.indicators,
        [key]: updater(previous.indicators[key]),
      },
    }));
  }

  function answerIndicator(key: IndicatorKey, hasPatients: boolean) {
    if (hasPatients && draft.indicators[key].patients.length === 0) {
      addPatient(key);
      return;
    }
    updateIndicator(key, (indicator) => ({ ...indicator, zero: !hasPatients }));
  }

  function addPatient(key: IndicatorKey) {
    const definition = INDICATORS.find((item) => item.key === key)!;
    updateIndicator(key, (indicator) => ({
      zero: false,
      patients: [
        ...indicator.patients,
        {
          id: makeId(),
          name: "",
          age: "",
          ageUnit: definition.defaultAgeUnit,
          address: "",
        },
      ],
    }));
  }

  function changePatient(
    key: IndicatorKey,
    patientId: string,
    patch: Partial<PatientDraft>,
  ) {
    updateIndicator(key, (indicator) => ({
      ...indicator,
      patients: indicator.patients.map((patient) =>
        patient.id === patientId ? { ...patient, ...patch } : patient,
      ),
    }));
  }

  function removePatient(key: IndicatorKey, patientId: string) {
    updateIndicator(key, (indicator) => ({
      ...indicator,
      patients: indicator.patients.filter((patient) => patient.id !== patientId),
    }));
  }

  function focusFirstInvalid() {
    window.requestAnimationFrame(() => {
      const container = document.querySelector<HTMLElement>('[data-invalid="true"]');
      if (!container) return;
      container.scrollIntoView({ behavior: "smooth", block: "center" });
      container.querySelector<HTMLElement>("input, select, textarea")?.focus({
        preventScroll: true,
      });
    });
  }

  function showStepTop() {
    window.requestAnimationFrame(() => {
      window.scrollTo({ top: 0 });
      headingRef.current?.focus({ preventScroll: true });
    });
  }

  function goToStep(next: number) {
    window.history.pushState(null, "", `#langkah-${next + 1}`);
    setStep(next);
    setServerError(null);
    showStepTop();
  }

  function startOver(next: FormDraft) {
    window.history.replaceState(null, "", window.location.pathname);
    setDraft(next);
    setPristine(next);
    setStep(0);
    setCheckedSteps([]);
    setTouchedFields(new Set());
    setServerError(null);
    showStepTop();
  }

  function handleClearForm() {
    const confirmed = window.confirm(
      "Kosongkan formulir? Semua isian dan data praktik yang tersimpan di perangkat ini akan dihapus.",
    );
    if (!confirmed) return;
    clearDraft();
    clearIdentity();
    setNotice(null);
    startOver(createEmptyDraft());
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;
    setServerError(null);

    const invalidStep = firstInvalidStep(validation.errors);
    if (step < LAST_STEP) {
      setCheckedSteps((previous) => [...previous, step]);
      const stepInvalid = Object.keys(validation.errors).some(
        (path) => stepOfField(path) === step,
      );
      if (stepInvalid) focusFirstInvalid();
      else goToStep(step + 1);
      return;
    }
    if (!validation.data) {
      setCheckedSteps([0, 1, 2]);
      goToStep(invalidStep);
      focusFirstInvalid();
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch("/api/submissions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(validation.data),
      });
      const result: unknown = await response.json().catch(() => null);
      if (!response.ok) {
        let message = "Gagal mengirim laporan. Silakan coba lagi.";
        if (
          typeof result === "object" &&
          result !== null &&
          "error" in result &&
          typeof result.error === "string"
        ) {
          message = result.error;
        }
        setServerError(message);
        return;
      }

      clearDraft();
      saveIdentity(identityFromDraft(draft));
      setSubmitted({
        facilityName: draft.facilityName.trim(),
        period,
        total: totalPatients(draft),
      });
      window.scrollTo({ top: 0 });
    } catch {
      setServerError(
        "Tidak dapat terhubung ke server. Periksa koneksi internet lalu coba lagi.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (submitted) {
    return (
      <SuccessView
        submission={submitted}
        onReset={() => {
          setSubmitted(null);
          setNotice("prefilled");
          startOver({ ...createEmptyDraft(), ...identityFromDraft(draft) });
        }}
      />
    );
  }

  return (
    <>
      {notice && <Toast notice={notice} onClose={() => setNotice(null)} />}
      <main className="mx-auto w-full max-w-2xl flex-1 space-y-5 px-4 py-6 sm:py-8">
        {step === 0 ? (
          <FormIntro headingRef={headingRef} />
        ) : (
          <StepBanner headingRef={headingRef} title={STEPS[step]} />
        )}

        <form
          noValidate
          onSubmit={handleSubmit}
          onBlur={(event) => {
            // Format yang salah langsung diberi tahu; kolom kosong menunggu tombol Lanjut.
            const field = event.target;
            if (field instanceof HTMLInputElement && field.id && field.value) {
              setTouchedFields((previous) => new Set(previous).add(field.id));
            }
          }}
          onKeyDown={(event) => {
            // Enter di kolom isian tidak boleh memindahkan langkah atau mengirim laporan.
            if (event.key === "Enter" && event.target instanceof HTMLInputElement) {
              event.preventDefault();
            }
          }}
          className="space-y-5"
        >
          {step === 0 && (
            <>
              <FormSection
                title="Periode laporan"
                description="Pilih bulan pelayanan yang dilaporkan, bukan bulan saat Anda mengisi."
              >
                <div className="grid grid-cols-[3fr_2fr] gap-3 sm:grid-cols-2 sm:gap-4">
                  <Field
                    label="Bulan"
                    htmlFor="periodMonth"
                    required
                    error={errorFor("periodMonth")}
                  >
                    <SelectInput
                      id="periodMonth"
                      value={draft.periodMonth}
                      onChange={(event) =>
                        update("periodMonth", Number(event.target.value))
                      }
                      error={errorFor("periodMonth")}
                    >
                      {MONTH_NAMES.map((name, index) => (
                        <option key={name} value={index + 1}>
                          {name}
                        </option>
                      ))}
                    </SelectInput>
                  </Field>
                  <Field
                    label="Tahun"
                    htmlFor="periodYear"
                    required
                    error={errorFor("periodYear")}
                  >
                    <SelectInput
                      id="periodYear"
                      value={draft.periodYear}
                      onChange={(event) =>
                        update("periodYear", Number(event.target.value))
                      }
                      error={errorFor("periodYear")}
                    >
                      {yearOptions.map((year) => (
                        <option key={year} value={year}>
                          {year}
                        </option>
                      ))}
                    </SelectInput>
                  </Field>
                </div>
                {isFuturePeriod && (
                  <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">
                    {period} belum berjalan. Pastikan bulan laporan sudah benar.
                  </p>
                )}
              </FormSection>

              <FormSection title="Identitas pengisi">
                <div className="space-y-4">
                  <Field
                    label="Nama lengkap pengisi"
                    htmlFor="respondentName"
                    required
                    error={errorFor("respondentName")}
                  >
                    <TextInput
                      id="respondentName"
                      value={draft.respondentName}
                      onChange={(event) => update("respondentName", event.target.value)}
                      error={errorFor("respondentName")}
                      autoComplete="name"
                    />
                  </Field>
                  <Field
                    label="Nomor HP"
                    htmlFor="phone"
                    required
                    error={errorFor("phone")}
                  >
                    <TextInput
                      id="phone"
                      type="tel"
                      inputMode="tel"
                      value={draft.phone}
                      onChange={(event) =>
                        update("phone", cleanPhone(event.target.value))
                      }
                      error={errorFor("phone")}
                      autoComplete="tel"
                      placeholder="Contoh: 081234567890"
                      className="sm:max-w-xs"
                    />
                  </Field>
                  <Field
                    label="Jabatan di praktik"
                    htmlFor="position"
                    required
                    error={errorFor("position")}
                  >
                    <TextInput
                      id="position"
                      list="position-suggestions"
                      value={draft.position}
                      onChange={(event) => update("position", event.target.value)}
                      error={errorFor("position")}
                      placeholder="Contoh: Dokter"
                    />
                  </Field>
                  <Field
                    label="Provinsi praktik"
                    htmlFor="province"
                    required
                    error={errorFor("province")}
                  >
                    <SelectInput
                      id="province"
                      value={draft.province}
                      onChange={(event) =>
                        setDraft((previous) => ({
                          ...previous,
                          province: event.target.value,
                          city: "",
                        }))
                      }
                      error={errorFor("province")}
                    >
                      <option value="" disabled>
                        Pilih provinsi
                      </option>
                      {PROVINCES.map((province) => (
                        <option key={province}>{province}</option>
                      ))}
                    </SelectInput>
                  </Field>
                  <Field
                    label="Kab/Kota praktik"
                    htmlFor="city"
                    required
                    error={errorFor("city")}
                  >
                    <SelectInput
                      id="city"
                      value={draft.city}
                      disabled={!draft.province}
                      onChange={(event) => update("city", event.target.value)}
                      error={errorFor("city")}
                    >
                      <option value="" disabled>
                        {draft.province ? "Pilih kab/kota" : "Pilih provinsi dulu"}
                      </option>
                      {citiesOf(draft.province).map((city) => (
                        <option key={city}>{city}</option>
                      ))}
                    </SelectInput>
                  </Field>
                </div>
              </FormSection>
            </>
          )}

          {step === 1 && (
            <>
              <Question>
                <RadioGroup
                  name="facilityType"
                  legend="Jenis FPKTP"
                  required
                  value={draft.facilityType}
                  options={FACILITY_TYPE_OPTIONS.map((option) => ({
                    value: option.key,
                    label: option.label,
                  }))}
                  onChange={setFacilityType}
                  error={errorFor("facilityType")}
                />
                {draft.facilityType === "lainnya" && (
                  <Field
                    label="Tuliskan jenis FPKTP lainnya"
                    htmlFor="facilityTypeOther"
                    required
                    error={errorFor("facilityTypeOther")}
                    className="mt-3"
                  >
                    <TextInput
                      id="facilityTypeOther"
                      value={draft.facilityTypeOther}
                      onChange={(event) =>
                        update("facilityTypeOther", event.target.value)
                      }
                      error={errorFor("facilityTypeOther")}
                    />
                  </Field>
                )}
              </Question>

              <Question>
                <Field
                  label="Nama klinik/praktik mandiri"
                  htmlFor="facilityName"
                  required
                  error={errorFor("facilityName")}
                  labelClassName="text-base!"
                  hint="Gunakan nama yang sama setiap bulan agar laporan mudah direkap."
                >
                  <TextInput
                    id="facilityName"
                    value={draft.facilityName}
                    onChange={(event) => update("facilityName", event.target.value)}
                    error={errorFor("facilityName")}
                    placeholder="Contoh: Praktik Mandiri Bidan Siti"
                  />
                </Field>
              </Question>

              <Question>
                <RadioGroup
                  name="dfoRegistered"
                  legend="Apakah praktik Anda sudah teregistrasi di DFO V2?"
                  required
                  value={draft.dfoRegistered}
                  options={[
                    { value: "ya", label: "Ya" },
                    { value: "belum", label: "Belum" },
                  ]}
                  onChange={setDfoRegistered}
                  error={errorFor("dfoRegistered")}
                />
                <p className="text-sm text-slate-600">
                  Cek registrasi di{" "}
                  <a
                    href="https://dfo.kemkes.go.id/v2"
                    target="_blank"
                    rel="noreferrer"
                    className="font-medium text-brand-700 underline underline-offset-2"
                  >
                    dfo.kemkes.go.id/v2
                  </a>
                  .
                </p>
                {draft.dfoRegistered === "ya" && (
                  <Field
                    label="Kode faskes baru"
                    htmlFor="dfoCode"
                    required
                    error={errorFor("dfoCode")}
                    hint="Kode Faskes yang tertera di DFO V2 (terdiri dari 11 digit angka)."
                  >
                    <TextInput
                      id="dfoCode"
                      inputMode="numeric"
                      value={draft.dfoCode}
                      onChange={(event) =>
                        update(
                          "dfoCode",
                          event.target.value.replace(/\D/g, "").slice(0, 11),
                        )
                      }
                      error={errorFor("dfoCode")}
                      placeholder="11 digit angka"
                      maxLength={11}
                    />
                  </Field>
                )}
              </Question>

              <Question>
                <RadioGroup
                  name="hasPks"
                  legend="Apakah praktik Anda memiliki dokumen perjanjian kerja sama (PKS) dengan Puskesmas di wilayah kerja terkait program prioritas?"
                  required
                  value={draft.hasPks}
                  options={[
                    { value: "ya", label: "Ya" },
                    { value: "tidak", label: "Tidak" },
                  ]}
                  onChange={(value) => setYesNo("hasPks", value)}
                  error={errorFor("hasPks")}
                />
                {draft.hasPks === "ya" && (
                  <CheckboxGroup
                    name="pksPrograms"
                    legend="Pilih program ruang lingkup kerja sama (boleh lebih dari satu)"
                    options={PROGRAM_OPTIONS.map((option) => ({
                      value: option.key,
                      label: option.label,
                    }))}
                    values={draft.pksPrograms}
                    onToggle={(key) => toggleProgram("pksPrograms", key)}
                    error={errorFor("pksPrograms")}
                  />
                )}
              </Question>

              <Question>
                <RadioGroup
                  name="reportsScreening"
                  legend="Apakah praktik Anda menyampaikan laporan skrining program prioritas ke Puskesmas, baik manual maupun elektronik?"
                  required
                  value={draft.reportsScreening}
                  options={[
                    { value: "ya", label: "Ya" },
                    { value: "tidak", label: "Tidak" },
                  ]}
                  onChange={(value) => setYesNo("reportsScreening", value)}
                  error={errorFor("reportsScreening")}
                />
                {draft.reportsScreening === "ya" && (
                  <CheckboxGroup
                    name="screeningPrograms"
                    legend="Pilih program ruang lingkup yang dilaporkan (boleh lebih dari satu)"
                    options={PROGRAM_OPTIONS.map((option) => ({
                      value: option.key,
                      label: option.label,
                    }))}
                    values={draft.screeningPrograms}
                    onToggle={(key) => toggleProgram("screeningPrograms", key)}
                    error={errorFor("screeningPrograms")}
                  />
                )}
              </Question>

              <Question>
                <RadioGroup
                  name="reportsManagement"
                  legend="Apakah praktik Anda menyampaikan laporan tatalaksana (edukasi, pengobatan, dan/atau rujukan) program prioritas ke Puskesmas, baik manual maupun elektronik?"
                  required
                  value={draft.reportsManagement}
                  options={[
                    { value: "ya", label: "Ya" },
                    { value: "tidak", label: "Tidak" },
                  ]}
                  onChange={(value) => setYesNo("reportsManagement", value)}
                  error={errorFor("reportsManagement")}
                />
                {draft.reportsManagement === "ya" && (
                  <CheckboxGroup
                    name="managementPrograms"
                    legend="Pilih program ruang lingkup yang dilaporkan (boleh lebih dari satu)"
                    options={PROGRAM_OPTIONS.map((option) => ({
                      value: option.key,
                      label: option.label,
                    }))}
                    values={draft.managementPrograms}
                    onToggle={(key) => toggleProgram("managementPrograms", key)}
                    error={errorFor("managementPrograms")}
                  />
                )}
              </Question>
            </>
          )}

          {step === 2 && (
            <>
              <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm text-slate-700">
                <p className="max-w-xl leading-relaxed">
                  Untuk tiap indikator, pilih apakah ada pasien yang dilayani pada{" "}
                  <strong>{period}</strong>. Isi pasien bulan itu saja, bukan daftar
                  kumulatif.
                </p>
                <p className="font-semibold tabular-nums" aria-live="polite">
                  {answeredCount} dari {INDICATORS.length} indikator terisi
                </p>
              </div>
              <div className="space-y-4">
                {INDICATORS.map((indicator, index) => (
                  <IndicatorCard
                    key={indicator.key}
                    index={index}
                    indicator={indicator}
                    value={draft.indicators[indicator.key]}
                    err={errorFor}
                    period={period}
                    onAnswer={(hasPatients) =>
                      answerIndicator(indicator.key, hasPatients)
                    }
                    onAddPatient={() => addPatient(indicator.key)}
                    onChangePatient={(patientId, patch) =>
                      changePatient(indicator.key, patientId, patch)
                    }
                    onRemovePatient={(patientId) =>
                      removePatient(indicator.key, patientId)
                    }
                  />
                ))}
              </div>
            </>
          )}

          {step === LAST_STEP && <ReviewStep draft={draft} onEdit={goToStep} />}

          {serverError && (
            <div
              role="alert"
              className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
            >
              {serverError}
            </div>
          )}

          {stepErrorCount > 0 && (
            <p
              role="alert"
              className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
            >
              Masih ada {stepErrorCount} isian yang perlu dilengkapi pada langkah ini.
              Lihat tulisan merah di atas.
            </p>
          )}

          <div className="flex items-center justify-between gap-3 pt-1">
            {step > 0 ? (
              <button
                type="button"
                onClick={() => goToStep(step - 1)}
                disabled={submitting}
                className={cn(secondaryButtonClass, "px-5 py-3 text-base")}
              >
                Kembali
              </button>
            ) : (
              <button
                type="button"
                onClick={handleClearForm}
                className="rounded-lg px-1 py-3 text-sm font-medium text-slate-600 underline underline-offset-4 hover:text-slate-900"
              >
                Kosongkan formulir
              </button>
            )}
            <button
              type="submit"
              disabled={submitting}
              className={cn(primaryButtonClass, "px-8 py-3 text-base")}
            >
              {step < LAST_STEP ? "Lanjut" : submitting ? "Mengirim…" : "Kirim laporan"}
            </button>
          </div>

          <datalist id="position-suggestions">
            {POSITION_SUGGESTIONS.map((position) => (
              <option key={position} value={position} />
            ))}
          </datalist>
        </form>
      </main>
      <FormFooter />
    </>
  );
}
