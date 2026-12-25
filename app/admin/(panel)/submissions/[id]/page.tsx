import type { ReactNode } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DeleteSubmissionButton } from "@/components/admin/DeleteSubmissionButton";
import { PrintButton } from "@/components/admin/PrintButton";
import {
  INDICATORS,
  facilityTypeLabel,
  periodLabel,
  programLabels,
  type IndicatorKey,
} from "@/lib/form-definition";
import { formatDateTime } from "@/lib/format";
import {
  UUID_REGEX,
  fetchSubmissionDetail,
  type PatientRow,
  type SubmissionDetail,
} from "@/lib/submissions";
import { periodToParam } from "@/lib/period";
import { cardClass, cn } from "@/lib/ui";

function DetailSection({
  title,
  items,
}: {
  title: string;
  items: ReadonlyArray<readonly [string, ReactNode]>;
}) {
  return (
    <section className={cn(cardClass, "p-5 sm:p-6 print:p-0")}>
      <h2 className="text-base font-bold text-slate-900">{title}</h2>
      <dl className="mt-2 divide-y divide-slate-200 text-sm">
        {items.map(([label, value]) => (
          <div
            key={label}
            className="grid gap-0.5 py-2 sm:grid-cols-[13rem_1fr] sm:gap-4 print:grid-cols-[13rem_1fr]"
          >
            <dt className="text-slate-600">{label}</dt>
            <dd className="break-words font-medium text-slate-900">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

export default async function SubmissionDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!UUID_REGEX.test(id)) notFound();

  let detail: SubmissionDetail | null = null;
  let loadError: string | null = null;
  try {
    detail = await fetchSubmissionDetail(id);
  } catch (error) {
    console.error(error);
    loadError = error instanceof Error ? error.message : "Gagal memuat detail laporan.";
  }

  if (loadError) {
    return (
      <div className="rounded-xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-800">
        <p className="font-semibold">Gagal memuat detail laporan</p>
        <p className="mt-1">{loadError}</p>
        <p className="mt-3">
          <Link href="/admin" className="font-semibold underline">
            ← Kembali ke rekap
          </Link>
        </p>
      </div>
    );
  }
  if (!detail) notFound();

  const { submission, patients } = detail;
  const patientsByIndicator = new Map<IndicatorKey, PatientRow[]>();
  for (const patient of patients) {
    const list = patientsByIndicator.get(patient.indicator) ?? [];
    list.push(patient);
    patientsByIndicator.set(patient.indicator, list);
  }

  const backHref = `/admin?periode=${periodToParam({
    year: submission.period_year,
    month: submission.period_month,
  })}`;
  const programAnswer = (answer: boolean, programs: string[]) =>
    answer ? `Ya: ${programLabels(programs)}` : "Tidak";

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <Link
          href={backHref}
          className="text-sm font-semibold text-brand-800 hover:underline"
        >
          ← Kembali ke rekap
        </Link>
        <div className="flex gap-2">
          <PrintButton />
          <DeleteSubmissionButton id={submission.id} redirectTo={backHref} />
        </div>
      </div>

      <header>
        <p className="text-sm font-semibold text-brand-800">
          Laporan {periodLabel(submission.period_month, submission.period_year)}
          <span className="hidden print:inline">, Puskesmas Baruharjo</span>
        </p>
        <h1 className="mt-0.5 break-words text-2xl font-bold tracking-tight text-slate-900">
          {submission.facility_name}
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Dikirim {formatDateTime(submission.created_at)}
        </p>
      </header>

      <DetailSection
        title="Identitas pengisi"
        items={[
          ["Nama", submission.respondent_name],
          ["Jabatan", submission.job_title],
          ["Nomor HP", submission.phone],
          ["Lokasi praktik", `${submission.city}, ${submission.province}`],
        ]}
      />
      <DetailSection
        title="Profil praktik"
        items={[
          ["Nama praktik", submission.facility_name],
          [
            "Jenis FPKTP",
            facilityTypeLabel(submission.facility_type, submission.facility_type_other),
          ],
          [
            "Teregistrasi DFO V2",
            submission.dfo_registered
              ? `Ya, kode faskes ${submission.dfo_code ?? "-"}`
              : "Belum",
          ],
          [
            "PKS dengan Puskesmas",
            programAnswer(submission.has_pks, submission.pks_programs),
          ],
          [
            "Laporan skrining",
            programAnswer(submission.reports_screening, submission.screening_programs),
          ],
          [
            "Laporan tatalaksana",
            programAnswer(
              submission.reports_management,
              submission.management_programs,
            ),
          ],
        ]}
      />

      <section className={cn(cardClass, "p-5 sm:p-6 print:p-0")}>
        <div className="flex items-center justify-between gap-3 text-base font-bold text-slate-900">
          <h2>Data pasien</h2>
          <p className="tabular-nums">Jumlah: {patients.length} pasien</p>
        </div>
        <div className="divide-y divide-slate-200">
          {INDICATORS.map((indicator, indicatorIndex) => {
            const list = patientsByIndicator.get(indicator.key) ?? [];
            return (
              <div key={indicator.key} className="py-4">
                <div className="flex items-start justify-between gap-4 break-after-avoid">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">
                      {indicatorIndex + 1}. {indicator.short}
                    </h3>
                    <p className="mt-0.5 text-sm text-slate-600">{indicator.label}</p>
                  </div>
                  <p className="shrink-0 text-sm font-semibold tabular-nums text-slate-900">
                    {list.length === 0 ? "Tidak ada (0)" : `${list.length} pasien`}
                  </p>
                </div>
                {list.length > 0 && (
                  <div className="mt-3 overflow-x-auto">
                    <table className="w-full border border-slate-300 text-sm">
                      <thead className="bg-slate-100 text-left text-slate-800">
                        <tr>
                          <th scope="col" className="w-12 px-3 py-2 font-semibold">
                            No.
                          </th>
                          <th scope="col" className="px-3 py-2 font-semibold">
                            Nama pasien
                          </th>
                          <th scope="col" className="px-3 py-2 font-semibold">
                            Umur
                          </th>
                          <th scope="col" className="px-3 py-2 font-semibold">
                            Alamat
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200">
                        {list.map((patient, index) => (
                          <tr key={patient.id} className="align-top">
                            <td className="px-3 py-2 tabular-nums text-slate-600">
                              {index + 1}
                            </td>
                            <td className="px-3 py-2 font-medium text-slate-900">
                              {patient.patient_name}
                            </td>
                            <td className="whitespace-nowrap px-3 py-2 text-slate-800">
                              {patient.age} {patient.age_unit}
                            </td>
                            <td className="px-3 py-2 text-slate-800">
                              {patient.address}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
