import type { INDICATORS } from "@/lib/form-definition";
import type { IndicatorDraft, PatientDraft } from "@/lib/form-draft";
import { cn } from "@/lib/ui";
import { Field, RadioGroup, SelectInput, TextInput } from "./fields";

type IndicatorDefinition = (typeof INDICATORS)[number];

function isOlderThanInfant(patient: PatientDraft): boolean {
  if (patient.age.trim() === "") return false;
  const age = Number(patient.age);
  return patient.ageUnit === "bulan" ? age > 11 : age >= 1;
}

export function IndicatorCard({
  index,
  indicator,
  value,
  err,
  period,
  onAnswer,
  onAddPatient,
  onChangePatient,
  onRemovePatient,
}: {
  index: number;
  indicator: IndicatorDefinition;
  value: IndicatorDraft;
  err: (path: string) => string | undefined;
  period: string;
  onAnswer: (hasPatients: boolean) => void;
  onAddPatient: () => void;
  onChangePatient: (patientId: string, patch: Partial<PatientDraft>) => void;
  onRemovePatient: (patientId: string) => void;
}) {
  const basePath = `indicators.${indicator.key}`;
  const indicatorError = err(`${basePath}.patients`);
  const rowErrors = value.patients.map((_, rowIndex) => ({
    name: err(`${basePath}.patients.${rowIndex}.name`),
    age: err(`${basePath}.patients.${rowIndex}.age`),
    address: err(`${basePath}.patients.${rowIndex}.address`),
  }));
  const answer = value.zero ? "tidak" : value.patients.length > 0 ? "ada" : "";
  const hasError =
    Boolean(indicatorError) ||
    rowErrors.some((row) => row.name || row.age || row.address);

  return (
    <article
      className={cn(
        "rounded-xl border bg-white p-4 shadow-sm sm:p-5",
        hasError ? "border-rose-400" : "border-slate-200",
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold leading-snug text-slate-900">
            {index + 1}. {indicator.short}
          </h3>
          <p className="mt-0.5 text-sm leading-relaxed text-slate-600">
            {indicator.label}
          </p>
        </div>
        <span
          className={cn(
            "shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold tabular-nums",
            answer ? "bg-teal-100 text-teal-900" : "bg-amber-100 text-amber-900",
          )}
        >
          {answer ? `${value.zero ? 0 : value.patients.length} pasien` : "Belum diisi"}
        </span>
      </div>

      <div className="mt-4">
        <RadioGroup
          name={`answer-${indicator.key}`}
          legend={`Ada pasien yang dilayani pada ${period}?`}
          required
          value={answer}
          options={[
            { value: "ada", label: "Ada pasien" },
            { value: "tidak", label: "Tidak ada (0)" },
          ]}
          onChange={(next) => onAnswer(next === "ada")}
          error={indicatorError}
        />
      </div>

      {answer === "ada" && (
        <div className="mt-4 space-y-3">
          {value.patients.map((patient, rowIndex) => {
            const rowError = rowErrors[rowIndex];
            const nameId = `patient-${patient.id}-name`;
            const ageId = `patient-${patient.id}-age`;
            const unitId = `patient-${patient.id}-unit`;
            const addressId = `patient-${patient.id}-address`;
            return (
              <div
                key={patient.id}
                className="rounded-lg border border-slate-200 bg-slate-50/60 p-3"
              >
                <div className="mb-2 flex items-center justify-between">
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Pasien {rowIndex + 1}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      const filled = patient.name || patient.age || patient.address;
                      if (filled && !window.confirm("Hapus data pasien ini?")) return;
                      onRemovePatient(patient.id);
                    }}
                    aria-label={`Hapus pasien ${rowIndex + 1}`}
                    className="-my-1 rounded-md px-2 py-1.5 text-sm font-semibold text-rose-700 transition hover:bg-rose-50"
                  >
                    Hapus
                  </button>
                </div>
                <div className="grid gap-3 sm:grid-cols-12">
                  <Field
                    label="Nama pasien"
                    htmlFor={nameId}
                    required
                    error={rowError.name}
                    className="sm:col-span-6"
                  >
                    <TextInput
                      id={nameId}
                      value={patient.name}
                      onChange={(event) =>
                        onChangePatient(patient.id, { name: event.target.value })
                      }
                      error={rowError.name}
                      placeholder="Nama lengkap pasien"
                    />
                  </Field>
                  <Field
                    label="Umur"
                    htmlFor={ageId}
                    required
                    error={rowError.age}
                    className="sm:col-span-3"
                  >
                    <TextInput
                      id={ageId}
                      type="number"
                      inputMode="numeric"
                      min={0}
                      max={150}
                      step={1}
                      value={patient.age}
                      onChange={(event) =>
                        onChangePatient(patient.id, { age: event.target.value })
                      }
                      error={rowError.age}
                      placeholder="Angka"
                    />
                  </Field>
                  <Field label="Satuan" htmlFor={unitId} className="sm:col-span-3">
                    <SelectInput
                      id={unitId}
                      value={patient.ageUnit}
                      onChange={(event) =>
                        onChangePatient(patient.id, {
                          ageUnit: event.target.value === "bulan" ? "bulan" : "tahun",
                        })
                      }
                    >
                      <option value="tahun">Tahun</option>
                      <option value="bulan">Bulan</option>
                    </SelectInput>
                  </Field>
                  <Field
                    label="Alamat"
                    htmlFor={addressId}
                    required
                    error={rowError.address}
                    className="sm:col-span-12"
                  >
                    <TextInput
                      id={addressId}
                      value={patient.address}
                      onChange={(event) =>
                        onChangePatient(patient.id, { address: event.target.value })
                      }
                      error={rowError.address}
                      placeholder="Desa/Kelurahan, RT/RW, kecamatan"
                    />
                  </Field>
                </div>
                {indicator.key === "imunisasi" && isOlderThanInfant(patient) && (
                  <p className="mt-2 rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-900">
                    Indikator ini untuk bayi 0–11 bulan. Periksa kembali umur dan
                    satuannya.
                  </p>
                )}
              </div>
            );
          })}

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onAddPatient}
              className="inline-flex items-center gap-1.5 rounded-lg border border-teal-600 bg-white px-4 py-2.5 text-sm font-semibold text-teal-700 transition hover:bg-teal-50"
            >
              + Tambah pasien lain
            </button>
          </div>
        </div>
      )}
    </article>
  );
}
