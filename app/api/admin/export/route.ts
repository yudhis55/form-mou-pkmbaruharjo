import { Workbook, type Worksheet } from "exceljs";
import { getAdminUser } from "@/lib/admin-auth";
import {
  INDICATORS,
  facilityTypeLabel,
  periodLabel,
  programLabels,
} from "@/lib/form-definition";
import { formatDateTime } from "@/lib/format";
import {
  fetchExportData,
  parseSubmissionFilters,
  type ExportData,
  type PatientRow,
  type SubmissionWithPatients,
} from "@/lib/submissions";

function styleHeader(sheet: Worksheet) {
  const header = sheet.getRow(1);
  header.font = { bold: true, color: { argb: "FF0F3D3A" } };
  header.alignment = { vertical: "middle", horizontal: "left", wrapText: true };
  header.fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FFCCFBF1" },
  };
  header.height = 30;
  sheet.autoFilter = {
    from: { row: 1, column: 1 },
    to: { row: 1, column: sheet.columnCount },
  };
}

function countPatientsByIndicator(patients: PatientRow[]) {
  const counts = Object.fromEntries(INDICATORS.map((item) => [item.key, 0])) as Record<
    string,
    number
  >;
  for (const patient of patients) {
    counts[patient.indicator] = (counts[patient.indicator] ?? 0) + 1;
  }
  return counts;
}

function buildRekapSheet(workbook: Workbook, submissions: SubmissionWithPatients[]) {
  const sheet = workbook.addWorksheet("Rekap", {
    views: [{ state: "frozen", ySplit: 1 }],
  });
  sheet.columns = [
    { header: "Periode", key: "period", width: 16 },
    { header: "Nama Praktik", key: "facilityName", width: 30 },
    { header: "Jenis FPKTP", key: "facilityType", width: 24 },
    { header: "Provinsi", key: "province", width: 20 },
    { header: "Kab/Kota", key: "city", width: 18 },
    { header: "Nama Responden", key: "respondentName", width: 24 },
    { header: "Jabatan", key: "jobTitle", width: 18 },
    { header: "No HP", key: "phone", width: 16 },
    { header: "Teregistrasi DFO V2", key: "dfoRegistered", width: 14 },
    { header: "Kode Faskes", key: "dfoCode", width: 15 },
    { header: "Memiliki PKS", key: "hasPks", width: 12 },
    { header: "Program PKS", key: "pksPrograms", width: 40 },
    { header: "Lapor Skrining", key: "reportsScreening", width: 12 },
    { header: "Program Skrining", key: "screeningPrograms", width: 40 },
    { header: "Lapor Tatalaksana", key: "reportsManagement", width: 14 },
    { header: "Program Tatalaksana", key: "managementPrograms", width: 40 },
    ...INDICATORS.map((indicator) => ({
      header: indicator.short,
      key: indicator.key,
      width: 15,
    })),
    { header: "Total Pasien", key: "total", width: 12 },
    { header: "Waktu Kirim", key: "createdAt", width: 20 },
  ];
  styleHeader(sheet);

  for (const submission of submissions) {
    const patients = submission.patients;
    const counts = countPatientsByIndicator(patients);
    sheet.addRow({
      period: periodLabel(submission.period_month, submission.period_year),
      facilityName: submission.facility_name,
      facilityType: facilityTypeLabel(
        submission.facility_type,
        submission.facility_type_other,
      ),
      province: submission.province,
      city: submission.city,
      respondentName: submission.respondent_name,
      jobTitle: submission.job_title,
      phone: submission.phone,
      dfoRegistered: submission.dfo_registered ? "Ya" : "Belum",
      dfoCode: submission.dfo_code ?? "",
      hasPks: submission.has_pks ? "Ya" : "Tidak",
      pksPrograms: programLabels(submission.pks_programs),
      reportsScreening: submission.reports_screening ? "Ya" : "Tidak",
      screeningPrograms: programLabels(submission.screening_programs),
      reportsManagement: submission.reports_management ? "Ya" : "Tidak",
      managementPrograms: programLabels(submission.management_programs),
      ...counts,
      total: patients.length,
      createdAt: formatDateTime(submission.created_at),
    });
  }
}

function buildDetailSheet(workbook: Workbook, submissions: SubmissionWithPatients[]) {
  const sheet = workbook.addWorksheet("Detail Pasien", {
    views: [{ state: "frozen", ySplit: 1 }],
  });
  sheet.columns = [
    { header: "Periode", key: "period", width: 16 },
    { header: "Nama Praktik", key: "facilityName", width: 30 },
    { header: "Nama Responden", key: "respondentName", width: 24 },
    { header: "No HP", key: "phone", width: 16 },
    { header: "Indikator", key: "indicator", width: 50 },
    { header: "Nama Pasien", key: "patientName", width: 28 },
    { header: "Umur", key: "age", width: 8 },
    { header: "Satuan", key: "ageUnit", width: 9 },
    { header: "Alamat", key: "address", width: 45 },
  ];
  styleHeader(sheet);

  for (const submission of submissions) {
    for (const indicator of INDICATORS) {
      for (const patient of submission.patients) {
        if (patient.indicator !== indicator.key) continue;
        sheet.addRow({
          period: periodLabel(submission.period_month, submission.period_year),
          facilityName: submission.facility_name,
          respondentName: submission.respondent_name,
          phone: submission.phone,
          indicator: indicator.label,
          patientName: patient.patient_name,
          age: patient.age,
          ageUnit: patient.age_unit,
          address: patient.address,
        });
      }
    }
  }
}

export async function GET(request: Request) {
  const user = await getAdminUser();
  if (!user) {
    return Response.json({ error: "Tidak diizinkan." }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const filters = parseSubmissionFilters({
    year: searchParams.get("year") ?? undefined,
    month: searchParams.get("month") ?? undefined,
    q: searchParams.get("q") ?? undefined,
  });

  let data: ExportData;
  try {
    data = await fetchExportData(filters);
  } catch (error) {
    console.error("Gagal memuat data export:", error);
    return Response.json(
      { error: "Gagal memuat data untuk export." },
      { status: 500 },
    );
  }

  const patientsBySubmission = new Map<string, PatientRow[]>();
  for (const patient of data.patients) {
    const list = patientsBySubmission.get(patient.submission_id) ?? [];
    list.push(patient);
    patientsBySubmission.set(patient.submission_id, list);
  }
  const submissions = data.submissions.map((submission) => ({
    ...submission,
    patients: patientsBySubmission.get(submission.id) ?? [],
  }));

  const workbook = new Workbook();
  workbook.creator = "Puskesmas Baruharjo";
  workbook.created = new Date();
  buildRekapSheet(workbook, submissions);
  buildDetailSheet(workbook, submissions);

  const buffer = await workbook.xlsx.writeBuffer();
  const periodPart = filters.year
    ? `${filters.year}-${filters.month ? String(filters.month).padStart(2, "0") : "semua"}`
    : "semua-periode";
  const filename = `rekap-mou-puskesmas-baruharjo-${periodPart}.xlsx`;

  return new Response(new Uint8Array(buffer), {
    status: 200,
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}
