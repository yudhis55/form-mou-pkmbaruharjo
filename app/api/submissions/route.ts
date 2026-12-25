import { INDICATOR_KEYS, periodLabel } from "@/lib/form-definition";
import { submissionSchema, zodFieldErrors } from "@/lib/schema";
import { createAdminClient } from "@/lib/supabase/admin";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Format data tidak valid." }, { status: 400 });
  }

  const parsed = submissionSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      {
        error: "Data belum lengkap atau tidak valid. Periksa kembali isian Anda.",
        fieldErrors: zodFieldErrors(parsed.error),
      },
      { status: 400 },
    );
  }

  const data = parsed.data;

  try {
    const supabase = createAdminClient();

    const patients = INDICATOR_KEYS.flatMap((key) => {
      const indicator = data.indicators[key];
      if (indicator.zero) return [];
      return indicator.patients.map((patient) => ({
        indicator: key,
        patient_name: patient.name,
        age: patient.age,
        age_unit: patient.ageUnit,
        address: patient.address,
      }));
    });

    // Laporan dan pasien disimpan dalam satu transaksi: berhasil semua atau batal semua.
    const { data: submissionId, error: submissionError } = await supabase.rpc(
      "submit_report",
      {
        p_submission: {
          period_month: data.periodMonth,
          period_year: data.periodYear,
          respondent_name: data.respondentName,
          phone: data.phone,
          job_title: data.position,
          province: data.province,
          city: data.city,
          facility_type: data.facilityType,
          facility_type_other:
            data.facilityType === "lainnya" ? data.facilityTypeOther : null,
          facility_name: data.facilityName,
          dfo_registered: data.dfoRegistered,
          dfo_code: data.dfoRegistered ? data.dfoCode : null,
          has_pks: data.hasPks,
          pks_programs: data.hasPks ? data.pksPrograms : [],
          reports_screening: data.reportsScreening,
          screening_programs: data.reportsScreening ? data.screeningPrograms : [],
          reports_management: data.reportsManagement,
          management_programs: data.reportsManagement ? data.managementPrograms : [],
        },
        p_patients: patients,
      },
    );

    if (submissionError) {
      if (submissionError.code === "23505") {
        return Response.json(
          {
            error: `Laporan untuk "${data.facilityName}" pada periode ${periodLabel(
              data.periodMonth,
              data.periodYear,
            )} sudah pernah dikirim. Hubungi admin Puskesmas jika perlu revisi.`,
          },
          { status: 409 },
        );
      }
      // Jangan catat `details`: isinya bisa memuat data pasien.
      console.error(
        "Gagal menyimpan laporan:",
        submissionError.code,
        submissionError.message,
      );
      return Response.json(
        { error: "Gagal menyimpan laporan. Silakan coba lagi beberapa saat lagi." },
        { status: 500 },
      );
    }

    return Response.json({ id: submissionId }, { status: 201 });
  } catch (error) {
    console.error("Gagal memproses laporan:", error);
    return Response.json(
      {
        error:
          "Server belum dikonfigurasi dengan benar atau sedang bermasalah. Silakan coba lagi atau hubungi admin Puskesmas.",
      },
      { status: 500 },
    );
  }
}
