import type { ReactNode } from "react";
import {
  INDICATORS,
  facilityTypeLabel,
  periodLabel,
  programLabels,
} from "@/lib/form-definition";
import { totalPatients, type FormDraft } from "@/lib/form-draft";
import { cardClass, cn } from "@/lib/ui";

function ReviewCard({
  title,
  onEdit,
  children,
}: {
  title: string;
  onEdit: () => void;
  children: ReactNode;
}) {
  return (
    <section className={cn(cardClass, "p-5 sm:p-6")}>
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="text-base font-bold text-slate-900">{title}</h2>
        <button
          type="button"
          onClick={onEdit}
          aria-label={`Ubah ${title.toLowerCase()}`}
          className="rounded-lg px-3 py-2 text-sm font-semibold text-brand-800 transition hover:bg-brand-50"
        >
          Ubah
        </button>
      </div>
      {children}
    </section>
  );
}

function Rows({ items }: { items: ReadonlyArray<readonly [string, string]> }) {
  return (
    <dl className="divide-y divide-slate-200 text-sm">
      {items.map(([label, value]) => (
        <div
          key={label}
          className="grid gap-0.5 py-2 sm:grid-cols-[11rem_1fr] sm:gap-4"
        >
          <dt className="text-slate-600">{label}</dt>
          <dd className="break-words font-medium text-slate-900">
            {value || "Belum diisi"}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function withPrograms(answer: string, programs: readonly string[]): string {
  if (answer === "ya") return `Ya: ${programLabels(programs)}`;
  return answer === "tidak" ? "Tidak" : "";
}

export function ReviewStep({
  draft,
  onEdit,
}: {
  draft: FormDraft;
  onEdit: (step: number) => void;
}) {
  const dfo =
    draft.dfoRegistered === "ya"
      ? `Ya, kode faskes ${draft.dfoCode}`
      : draft.dfoRegistered === "belum"
        ? "Belum"
        : "";

  return (
    <>
      <p className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950">
        Laporan <strong>{periodLabel(draft.periodMonth, draft.periodYear)}</strong>{" "}
        belum terkirim. Periksa dulu, karena setelah dikirim perubahan hanya bisa
        dilakukan lewat admin Puskesmas.
      </p>

      <ReviewCard title="Periode & identitas" onEdit={() => onEdit(0)}>
        <Rows
          items={[
            ["Periode laporan", periodLabel(draft.periodMonth, draft.periodYear)],
            ["Nama pengisi", draft.respondentName],
            ["Nomor HP", draft.phone],
            ["Jabatan", draft.position],
            ["Lokasi", [draft.city, draft.province].filter(Boolean).join(", ")],
          ]}
        />
      </ReviewCard>

      <ReviewCard title="Profil praktik" onEdit={() => onEdit(1)}>
        <Rows
          items={[
            ["Nama praktik", draft.facilityName],
            [
              "Jenis FPKTP",
              facilityTypeLabel(draft.facilityType, draft.facilityTypeOther),
            ],
            ["Terdaftar DFO V2", dfo],
            ["PKS dengan Puskesmas", withPrograms(draft.hasPks, draft.pksPrograms)],
            [
              "Lapor skrining",
              withPrograms(draft.reportsScreening, draft.screeningPrograms),
            ],
            [
              "Lapor tatalaksana",
              withPrograms(draft.reportsManagement, draft.managementPrograms),
            ],
          ]}
        />
      </ReviewCard>

      <ReviewCard title="Data pasien" onEdit={() => onEdit(2)}>
        <ul className="divide-y divide-slate-100 text-sm">
          {INDICATORS.map((indicator) => {
            const item = draft.indicators[indicator.key];
            const patients = item.zero ? [] : item.patients;
            const count = `${patients.length} pasien`;
            if (patients.length === 0) {
              return (
                <li key={indicator.key} className="flex justify-between gap-4 py-2.5">
                  <span className="text-slate-700">{indicator.short}</span>
                  <span className="shrink-0 tabular-nums text-slate-600">
                    {item.zero ? count : "Belum diisi"}
                  </span>
                </li>
              );
            }
            return (
              <li key={indicator.key} className="py-2.5">
                <div className="flex justify-between gap-4 font-semibold text-slate-900">
                  <span>{indicator.short}</span>
                  <span className="shrink-0 tabular-nums">{count}</span>
                </div>
                <ol className="mt-1.5 list-decimal space-y-1 pl-5 text-slate-700">
                  {patients.map((patient) => (
                    <li key={patient.id} className="break-words">
                      {patient.name}, {patient.age} {patient.ageUnit}, {patient.address}
                    </li>
                  ))}
                </ol>
              </li>
            );
          })}
        </ul>
        <p className="mt-2 flex justify-between gap-4 border-t border-slate-200 pt-3 text-sm font-bold text-slate-900">
          <span>Total</span>
          <span className="tabular-nums">{totalPatients(draft)} pasien</span>
        </p>
      </ReviewCard>
    </>
  );
}
