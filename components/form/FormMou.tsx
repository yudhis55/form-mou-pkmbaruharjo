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
  PROVINCES,
  periodLabel,
  type IndicatorKey,
  type ProgramKey,
} from "@/lib/form-definition";
import {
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
import { draftFieldErrors, submissionSchema } from "@/lib/schema";
import { cn, primaryButtonClass, secondaryButtonClass } from "@/lib/ui";
import { CheckboxGroup, Field, RadioGroup, SelectInput, TextInput } from "./fields";
import { IndicatorCard } from "./IndicatorCard";
import { ReviewStep } from "./ReviewStep";

const STEPS = [
  { title: "Periode & identitas", short: "Identitas" },
  { title: "Profil praktik", short: "Profil" },
  { title: "Data pasien", short: "Pasien" },
  { title: "Periksa & kirim", short: "Kirim" },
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

function StepProgress({
  step,
  onSelect,
}: {
  step: number;
  onSelect: (step: number) => void;
}) {
  return (
    <nav aria-label="Langkah pengisian">
      <p className="text-sm font-medium text-slate-600">
        Langkah {step + 1} dari {STEPS.length}
      </p>
      <ol className="mt-2 grid grid-cols-4 gap-2">
        {STEPS.map((item, index) => (
          <li key={item.title}>
            <button
              type="button"
              disabled={index >= step}
              aria-current={index === step ? "step" : undefined}
              onClick={() => onSelect(index)}
              className={cn(
                "w-full border-t-4 pt-2 text-left text-xs font-semibold sm:text-sm",
                index <= step ? "border-teal-700" : "border-slate-200",
                index < step && "text-teal-800 hover:underline",
                index === step && "text-slate-900",
                index > step && "text-slate-500",
              )}
            >
              {index < step && <span aria-hidden="true">✓ </span>}
              {item.short}
            </button>
          </li>
        ))}
      </ol>
    </nav>
  );
}

function FormHeader() {
  return (
    <header className="bg-gradient-to-b from-teal-800 to-teal-700 text-white">
      <div className="mx-auto max-w-3xl px-4 py-6 sm:py-8">
        <p className="text-xs font-semibold uppercase tracking-wider text-teal-100">
          Puskesmas Baruharjo
        </p>
        <h1 className="mt-1 text-xl font-bold leading-snug sm:text-2xl">
          Formulir Jejaring Praktik Mandiri
        </h1>
        <p className="mt-1 text-sm text-teal-50">
          Monitoring capaian program prioritas · Diisi setiap bulan
        </p>
      </div>
    </header>
  );
}

function SectionCard({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="mb-4 border-b border-slate-100 pb-3">
        <h2 className="text-lg font-bold text-slate-900">{title}</h2>
        {description && (
          <p className="mt-1 text-sm leading-relaxed text-slate-600">{description}</p>
        )}
      </div>
      {children}
    </section>
  );
}

function QuestionCard({ children }: { children: ReactNode }) {
  return (
    <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      {children}
    </section>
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
    <div className="flex flex-1 flex-col">
      <FormHeader />
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-10">
        <div className="rounded-xl border border-teal-200 bg-white p-6 text-center shadow-sm sm:p-10">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-teal-100 text-teal-700">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              className="h-8 w-8"
              aria-hidden="true"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <h2 className="mt-4 text-xl font-bold text-slate-900">
            Laporan berhasil dikirim
          </h2>
          <p className="mt-2 text-sm text-slate-600">
            Terima kasih. Data capaian praktik Anda sudah tersimpan.
          </p>
          <dl className="mx-auto mt-5 grid max-w-md gap-2 rounded-lg bg-slate-50 p-4 text-left text-sm">
            <div className="flex justify-between gap-4">
              <dt className="text-slate-500">Praktik</dt>
              <dd className="text-right font-medium text-slate-900">
                {submission.facilityName}
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-slate-500">Periode</dt>
              <dd className="text-right font-medium text-slate-900">
                {submission.period}
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-slate-500">Total pasien</dt>
              <dd className="text-right font-medium text-slate-900">
                {submission.total} pasien
              </dd>
            </div>
          </dl>
          <p className="mt-4 text-xs text-slate-500">
            Jika perlu revisi laporan, hubungi admin Puskesmas Baruharjo.
          </p>
          <button
            type="button"
            onClick={onReset}
            className={cn(primaryButtonClass, "mt-6 px-5 py-2.5")}
          >
            Isi laporan untuk periode lain
          </button>
        </div>
      </main>
    </div>
  );
}

export function FormMou() {
  const [initial] = useState<InitialState>(loadInitialState);
  const [draft, setDraft] = useState<FormDraft>(initial.draft);
  const [pristine, setPristine] = useState(initial.draft);
  const [step, setStep] = useState(initial.step);
  const [notice, setNotice] = useState<"restored" | "prefilled" | null>(
    initial.restored ? "restored" : initial.prefilled ? "prefilled" : null,
  );
  const [checkedSteps, setCheckedSteps] = useState<readonly number[]>([]);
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
    checkedSteps.includes(stepOfField(path)) ? validation.errors[path] : undefined;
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
    <div className="flex flex-1 flex-col">
      <FormHeader />

      <main className="mx-auto w-full max-w-3xl flex-1 space-y-5 px-4 py-6 sm:py-8">
        <StepProgress step={step} onSelect={goToStep} />

        {notice && step === 0 && (
          <p className="rounded-lg border border-teal-200 bg-teal-50 px-4 py-3 text-sm text-teal-950">
            {notice === "restored"
              ? "Isian Anda sebelumnya dipulihkan. Silakan lanjutkan."
              : "Data praktik diisi otomatis dari laporan sebelumnya. Pastikan masih sesuai."}
          </p>
        )}

        {step === 0 && (
          <section className="text-sm leading-relaxed text-slate-700">
            <p>
              Yth. Bapak/Ibu, mohon mengisi capaian pelayanan program prioritas di praktik
              Anda. Siapkan <strong>daftar pasien bulan laporan</strong> dan{" "}
              <strong>kode faskes DFO V2</strong> jika sudah terdaftar. Isian tersimpan
              otomatis di perangkat ini.
            </p>
            <details className="mt-2">
              <summary className="cursor-pointer py-1 font-medium text-teal-800">
                Baca pengantar lengkap
              </summary>
              <div className="mt-2 space-y-2">
                <p>
                  Yth. Bapak/Ibu dari Praktik Mandiri Dokter/Bidan/Perawat yang
                  berjejaring dengan Puskesmas Baruharjo.
                </p>
                <p>
                  Sehubungan dengan monitoring data capaian indikator klinik pratama dan
                  praktik mandiri dokter yang berjejaring dengan Puskesmas Baruharjo untuk
                  penguatan pelayanan program prioritas (Pelayanan Kesehatan Ibu dan Bayi,
                  Imunisasi, AIDS, TB, Malaria, Hipertensi, DM, Skrining Kesehatan) sesuai
                  rancangan Renstra Kementerian Kesehatan 2025–2029, mohon perkenan
                  Bapak/Ibu untuk mengisi data di bawah ini dengan sebenar-benarnya.
                </p>
                <p>
                  Pengisian data dari klinik pratama dan praktik mandiri dokter Bapak/Ibu
                  akan sangat berkontribusi dalam mendukung capaian renstra baik di
                  tingkat kab/kota, provinsi dan nasional. Tentunya capaian ini juga akan
                  menjadi masukan bagi penguatan jejaring ke depan dalam mendukung capaian
                  program prioritas nasional.
                </p>
                <p>Terima kasih. Salam sehat.</p>
              </div>
            </details>
          </section>
        )}

        <h2
          ref={headingRef}
          tabIndex={-1}
          className="text-xl font-bold text-slate-900 outline-none"
        >
          {STEPS[step].title}
        </h2>

        <form
          noValidate
          onSubmit={handleSubmit}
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
              <SectionCard
                title="Periode laporan"
                description="Pilih bulan pelayanan yang dilaporkan, bukan bulan saat Anda mengisi."
              >
                <div className="grid gap-4 sm:grid-cols-2">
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
              </SectionCard>

              <SectionCard title="Identitas pengisi">
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field
                    label="Nama"
                    htmlFor="respondentName"
                    required
                    error={errorFor("respondentName")}
                    className="sm:col-span-2"
                  >
                    <TextInput
                      id="respondentName"
                      value={draft.respondentName}
                      onChange={(event) => update("respondentName", event.target.value)}
                      error={errorFor("respondentName")}
                      autoComplete="name"
                      placeholder="Nama lengkap pengisi laporan"
                    />
                  </Field>
                  <Field
                    label="Nomor HP yang bisa dihubungi"
                    htmlFor="phone"
                    required
                    error={errorFor("phone")}
                  >
                    <TextInput
                      id="phone"
                      type="tel"
                      inputMode="tel"
                      value={draft.phone}
                      onChange={(event) => update("phone", event.target.value)}
                      error={errorFor("phone")}
                      autoComplete="tel"
                      placeholder="08xxxxxxxxxx"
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
                      placeholder="Contoh: Dokter / Bidan / Perawat"
                    />
                  </Field>
                  <Field
                    label="Provinsi praktik"
                    htmlFor="province"
                    required
                    error={errorFor("province")}
                  >
                    <TextInput
                      id="province"
                      list="province-list"
                      value={draft.province}
                      onChange={(event) => update("province", event.target.value)}
                      error={errorFor("province")}
                      placeholder="Contoh: Jawa Timur"
                    />
                  </Field>
                  <Field
                    label="Kab/Kota praktik"
                    htmlFor="city"
                    required
                    error={errorFor("city")}
                  >
                    <TextInput
                      id="city"
                      value={draft.city}
                      onChange={(event) => update("city", event.target.value)}
                      error={errorFor("city")}
                      placeholder="Contoh: Kabupaten Ponorogo"
                    />
                  </Field>
                </div>
              </SectionCard>
            </>
          )}

          {step === 1 && (
            <>
              <QuestionCard>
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
              </QuestionCard>

              <QuestionCard>
                <Field
                  label="Nama klinik/praktik mandiri"
                  htmlFor="facilityName"
                  required
                  error={errorFor("facilityName")}
                  hint="Gunakan nama yang sama setiap bulan agar laporan mudah direkap."
                >
                  <TextInput
                    id="facilityName"
                    value={draft.facilityName}
                    onChange={(event) => update("facilityName", event.target.value)}
                    error={errorFor("facilityName")}
                    placeholder="Nama klinik/praktik mandiri"
                  />
                </Field>
              </QuestionCard>

              <QuestionCard>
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
                <p className="text-xs text-slate-500">
                  Cek registrasi di{" "}
                  <a
                    href="https://dfo.kemkes.go.id/v2"
                    target="_blank"
                    rel="noreferrer"
                    className="font-medium text-teal-700 underline underline-offset-2"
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
              </QuestionCard>

              <QuestionCard>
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
              </QuestionCard>

              <QuestionCard>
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
              </QuestionCard>

              <QuestionCard>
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
              </QuestionCard>
            </>
          )}

          {step === 2 && (
            <>
              <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm text-slate-700">
                <p>
                  Isi pasien yang dilayani pada <strong>{period}</strong> saja, bukan
                  daftar kumulatif.
                </p>
                <p className="font-semibold tabular-nums" aria-live="polite">
                  {answeredCount} dari {INDICATORS.length} indikator terisi
                </p>
              </div>
              {INDICATORS.map((indicator, index) => (
                <IndicatorCard
                  key={indicator.key}
                  index={index}
                  indicator={indicator}
                  value={draft.indicators[indicator.key]}
                  err={errorFor}
                  period={period}
                  onAnswer={(hasPatients) => answerIndicator(indicator.key, hasPatients)}
                  onAddPatient={() => addPatient(indicator.key)}
                  onChangePatient={(patientId, patch) =>
                    changePatient(indicator.key, patientId, patch)
                  }
                  onRemovePatient={(patientId) => removePatient(indicator.key, patientId)}
                />
              ))}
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

          <div className="flex items-center justify-between gap-3">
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
              <span />
            )}
            <button
              type="submit"
              disabled={submitting}
              className={cn(primaryButtonClass, "px-8 py-3 text-base")}
            >
              {step < LAST_STEP ? "Lanjut" : submitting ? "Mengirim…" : "Kirim laporan"}
            </button>
          </div>

          <p className="text-center">
            <button
              type="button"
              onClick={handleClearForm}
              disabled={submitting}
              className="rounded-md px-3 py-2 text-sm font-medium text-slate-600 underline underline-offset-2 hover:text-slate-900"
            >
              Kosongkan formulir
            </button>
          </p>

          <datalist id="position-suggestions">
            {POSITION_SUGGESTIONS.map((position) => (
              <option key={position} value={position} />
            ))}
          </datalist>
          <datalist id="province-list">
            {PROVINCES.map((province) => (
              <option key={province} value={province} />
            ))}
          </datalist>
        </form>
      </main>

      <footer className="border-t border-slate-200 bg-white py-4 text-center text-xs text-slate-500">
        Puskesmas Baruharjo · Formulir jejaring program prioritas
      </footer>
    </div>
  );
}
