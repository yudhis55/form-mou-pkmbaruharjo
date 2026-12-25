import type { INDICATORS } from "@/lib/form-definition";
import type { IndicatorDraft, PatientDraft } from "@/lib/form-draft";
import { cardClass, cn } from "@/lib/ui";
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

  return (
    <article className={cn(cardClass, "p-5 sm:p-6")}>
      <div className="space-y-4">
        <div>
          <h2 className="text-base font-bold leading-snug text-slate-900">
            {index + 1}. {indicator.short}
          </h2>
          <p className="mt-0.5 text-sm leading-relaxed text-slate-600">
            {indicator.label}
          </p>
        </div>
        <RadioGroup
          name={`answer-${indicator.key}`}
          legend={`${indicator.short}: ada pasien yang dilayani pada ${period}?`}
          hideLegend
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
        <div className="mt-5 space-y-3">
          {value.patients.map((patient, rowIndex) => {
            const rowError = rowErrors[rowIndex];
            const nameId = `patient-${patient.id}-name`;
            const ageId = `patient-${patient.id}-age`;
            const unitId = `patient-${patient.id}-unit`;
            const addressId = `patient-${patient.id}-address`;
            return (
              <div key={patient.id} className="rounded-lg bg-slate-50 p-4">
                <div className="grid grid-cols-2 items-start gap-x-3 gap-y-4 sm:grid-cols-[minmax(0,1fr)_5.5rem_7.5rem]">
                  <p className="text-sm font-bold text-slate-900">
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
                    className="-my-1 -mr-2 justify-self-end rounded-lg px-2 py-1.5 text-sm font-semibold text-rose-700 transition hover:bg-rose-50 sm:col-span-2"
                  >
                    Hapus
                  </button>
                  <Field
                    label="Nama pasien"
                    htmlFor={nameId}
                    required
                    error={rowError.name}
                    className="col-span-2 sm:col-span-1"
                  >
                    <TextInput
                      id={nameId}
                      value={patient.name}
                      onChange={(event) =>
                        onChangePatient(patient.id, {
                          name: event.target.value,
                        })
                      }
                      error={rowError.name}
                      placeholder="Nama lengkap"
                    />
                  </Field>
                  <Field label="Umur" htmlFor={ageId} required error={rowError.age}>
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
                    />
                  </Field>
                  <Field label="Satuan" htmlFor={unitId}>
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
                    className="col-span-2 sm:col-span-3"
                  >
                    <TextInput
                      id={addressId}
                      value={patient.address}
                      onChange={(event) =>
                        onChangePatient(patient.id, {
                          address: event.target.value,
                        })
                      }
                      error={rowError.address}
                      placeholder="Desa, RT/RW, kecamatan"
                    />
                  </Field>
                </div>
                {indicator.key === "imunisasi" && isOlderThanInfant(patient) && (
                  <p className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">
                    Indikator ini untuk bayi 0–11 bulan. Periksa kembali umur dan
                    satuannya.
                  </p>
                )}
              </div>
            );
          })}

          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={onAddPatient}
              className="rounded-lg border border-brand-700 bg-white px-4 py-2.5 text-sm font-semibold text-brand-800 transition hover:bg-brand-50"
            >
              + Tambah pasien
            </button>
            <p className="text-sm font-semibold tabular-nums text-slate-700">
              Jumlah: {value.patients.length} pasien
            </p>
          </div>
        </div>
      )}
    </article>
  );
}
