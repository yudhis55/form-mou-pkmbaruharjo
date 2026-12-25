import type { ReactNode } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DeleteSubmissionButton } from "@/components/admin/DeleteSubmissionButton";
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

function DetailItem({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
        {label}
      </dt>
      <dd className="mt-0.5 text-sm text-slate-900">{children}</dd>
    </div>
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

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link
            href="/admin"
            className="text-sm font-medium text-teal-700 hover:underline"
          >
            ← Kembali ke rekap
          </Link>
          <h1 className="mt-2 text-xl font-bold text-slate-900 sm:text-2xl">
            {submission.facility_name}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Periode {periodLabel(submission.period_month, submission.period_year)} ·
            Dikirim {formatDateTime(submission.created_at)}
          </p>
        </div>
        <DeleteSubmissionButton
          id={submission.id}
          redirectTo="/admin"
          variant="detail"
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-sm font-bold uppercase tracking-wide text-teal-700">
            Identitas Responden
          </h2>
          <dl className="mt-3 grid gap-3">
            <DetailItem label="Nama">{submission.respondent_name}</DetailItem>
            <DetailItem label="Nomor HP">{submission.phone}</DetailItem>
            <DetailItem label="Jabatan">{submission.job_title}</DetailItem>
          </dl>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-sm font-bold uppercase tracking-wide text-teal-700">
            Profil Praktik
          </h2>
          <dl className="mt-3 grid gap-3">
            <DetailItem label="Jenis FPKTP">
              {facilityTypeLabel(submission.facility_type, submission.facility_type_other)}
            </DetailItem>
            <DetailItem label="Nama Klinik/Praktik">
              {submission.facility_name}
            </DetailItem>
            <DetailItem label="Provinsi">{submission.province}</DetailItem>
            <DetailItem label="Kab/Kota">{submission.city}</DetailItem>
          </dl>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-2">
          <h2 className="text-sm font-bold uppercase tracking-wide text-teal-700">
            Kepatuhan & Pelaporan
          </h2>
          <dl className="mt-3 grid gap-3 sm:grid-cols-2">
            <DetailItem label="Teregistrasi DFO V2">
              {submission.dfo_registered
                ? `Ya — Kode Faskes: ${submission.dfo_code ?? "-"}`
                : "Belum"}
            </DetailItem>
            <DetailItem label="Dokumen PKS dengan Puskesmas">
              {submission.has_pks
                ? `Ya — ${programLabels(submission.pks_programs)}`
                : "Tidak"}
            </DetailItem>
            <DetailItem label="Laporan pelaksanaan skrining">
              {submission.reports_screening
                ? `Ya — ${programLabels(submission.screening_programs)}`
                : "Tidak"}
            </DetailItem>
            <DetailItem label="Laporan tatalaksana (edukasi/pengobatan/rujukan)">
              {submission.reports_management
                ? `Ya — ${programLabels(submission.management_programs)}`
                : "Tidak"}
            </DetailItem>
          </dl>
        </section>
      </div>

      <section className="space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <h2 className="text-lg font-bold text-slate-900">Capaian PPN</h2>
          <p className="text-sm text-slate-600">Total {patients.length} pasien</p>
        </div>

        {INDICATORS.map((indicator) => {
          const list = patientsByIndicator.get(indicator.key) ?? [];
          return (
            <article
              key={indicator.key}
              className="rounded-xl border border-slate-200 bg-white shadow-sm"
            >
              <div className="flex items-start justify-between gap-3 border-b border-slate-100 px-4 py-3 sm:px-5">
                <h3 className="text-sm font-semibold text-slate-900 sm:text-base">
                  {indicator.label}
                </h3>
                <span className="shrink-0 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold tabular-nums text-slate-700">
                  {list.length} pasien
                </span>
              </div>
              {list.length === 0 ? (
                <p className="px-4 py-4 text-sm text-slate-500 sm:px-5">
                  Tidak ada penderita pada bulan laporan (0).
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                      <tr>
                        <th className="w-12 px-4 py-2 sm:px-5">No</th>
                        <th className="px-4 py-2">Nama pasien</th>
                        <th className="px-4 py-2">Umur</th>
                        <th className="px-4 py-2">Alamat</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {list.map((patient, index) => (
                        <tr key={patient.id}>
                          <td className="px-4 py-2.5 tabular-nums text-slate-500 sm:px-5">
                            {index + 1}
                          </td>
                          <td className="px-4 py-2.5 font-medium text-slate-900">
                            {patient.patient_name}
                          </td>
                          <td className="whitespace-nowrap px-4 py-2.5 text-slate-700">
                            {patient.age} {patient.age_unit}
                          </td>
                          <td className="px-4 py-2.5 text-slate-700">
                            {patient.address}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </article>
          );
        })}
      </section>
    </div>
  );
}
