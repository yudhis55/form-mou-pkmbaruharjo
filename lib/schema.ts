import { z } from "zod";
import {
  AGE_UNITS,
  FACILITY_TYPE_KEYS,
  PROGRAM_KEYS,
} from "./form-definition";
import { citiesOf } from "./regions";

const requiredText = (max: number, requiredMessage: string) =>
  z
    .string({ error: requiredMessage })
    .trim()
    .min(1, requiredMessage)
    .max(max, `Terlalu panjang (maksimal ${max} karakter).`);

const patientSchema = z.object({
  name: requiredText(150, "Nama pasien wajib diisi."),
  age: z
    .number({ error: "Umur wajib diisi." })
    .int("Umur harus bilangan bulat.")
    .min(0, "Umur tidak boleh negatif.")
    .max(150, "Umur maksimal 150."),
  ageUnit: z.enum(AGE_UNITS, { error: "Pilih satuan umur." }),
  address: requiredText(300, "Alamat pasien wajib diisi."),
});

const indicatorSchema = z
  .object({
    zero: z.boolean(),
    patients: z
      .array(patientSchema)
      .max(1000, "Maksimal 1000 pasien per indikator."),
  })
  .superRefine((value, ctx) => {
    if (value.zero && value.patients.length > 0) {
      ctx.addIssue({
        code: "custom",
        path: ["patients"],
        message: "Kosongkan daftar pasien jika memilih tidak ada penderita.",
      });
    }
    if (!value.zero && value.patients.length === 0) {
      ctx.addIssue({
        code: "custom",
        path: ["patients"],
        message:
          'Pilih "Ada pasien" lalu isi datanya, atau pilih "Tidak ada (0)".',
      });
    }
  });

const phoneSchema = z
  .string({ error: "Nomor HP wajib diisi." })
  .trim()
  .min(1, "Nomor HP wajib diisi.")
  .refine((value) => {
    const digits = value.replace(/\D/g, "");
    return /^[0-9+\-\s()]+$/.test(value) && digits.length >= 9 && digits.length <= 15;
  }, "Nomor HP tidak valid (gunakan 9–15 digit angka).");

const programArraySchema = z
  .array(z.enum(PROGRAM_KEYS, { error: "Program tidak dikenal." }))
  .refine((items) => new Set(items).size === items.length, "Program tidak boleh duplikat.");

type ConditionalFields = {
  province: string;
  city: string;
  facilityType?: string;
  facilityTypeOther: string;
  dfoRegistered?: boolean;
  dfoCode: string;
  hasPks?: boolean;
  pksPrograms: readonly string[];
  reportsScreening?: boolean;
  screeningPrograms: readonly string[];
  reportsManagement?: boolean;
  managementPrograms: readonly string[];
};

function conditionalIssues(data: ConditionalFields) {
  const issues: Array<{ path: keyof ConditionalFields; message: string }> = [];
  const check = (invalid: boolean, path: keyof ConditionalFields, message: string) => {
    if (invalid) issues.push({ path, message });
  };

  const cities = citiesOf(data.province.trim());
  check(cities.length === 0, "province", "Pilih provinsi dari daftar.");
  check(!cities.includes(data.city.trim()), "city", "Pilih kab/kota dari daftar.");
  check(
    data.facilityType === "lainnya" && data.facilityTypeOther.trim() === "",
    "facilityTypeOther",
    "Tuliskan jenis FPKTP lainnya.",
  );
  check(
    data.dfoRegistered === true && !/^\d{11}$/.test(data.dfoCode.trim()),
    "dfoCode",
    "Kode faskes harus terdiri dari 11 digit angka.",
  );
  check(
    data.dfoRegistered === false && data.dfoCode.trim() !== "",
    "dfoCode",
    "Kosongkan kode faskes jika belum teregistrasi di DFO V2.",
  );
  check(
    data.hasPks === true && data.pksPrograms.length === 0,
    "pksPrograms",
    "Pilih minimal satu program ruang lingkup kerja sama.",
  );
  check(
    data.hasPks === false && data.pksPrograms.length > 0,
    "pksPrograms",
    "Hapus pilihan program jika tidak memiliki PKS.",
  );
  check(
    data.reportsScreening === true && data.screeningPrograms.length === 0,
    "screeningPrograms",
    "Pilih minimal satu program yang dilaporkan.",
  );
  check(
    data.reportsScreening === false && data.screeningPrograms.length > 0,
    "screeningPrograms",
    "Hapus pilihan program jika tidak menyampaikan laporan skrining.",
  );
  check(
    data.reportsManagement === true && data.managementPrograms.length === 0,
    "managementPrograms",
    "Pilih minimal satu program yang dilaporkan.",
  );
  check(
    data.reportsManagement === false && data.managementPrograms.length > 0,
    "managementPrograms",
    "Hapus pilihan program jika tidak menyampaikan laporan tatalaksana.",
  );
  return issues;
}

export const submissionSchema = z
  .object({
    periodMonth: z
      .number({ error: "Pilih bulan laporan." })
      .int()
      .min(1, "Pilih bulan laporan.")
      .max(12, "Pilih bulan laporan."),
    periodYear: z
      .number({ error: "Pilih tahun laporan." })
      .int()
      .min(2020, "Tahun laporan tidak valid.")
      .max(2100, "Tahun laporan tidak valid."),
    respondentName: requiredText(150, "Nama wajib diisi."),
    phone: phoneSchema,
    position: requiredText(100, "Jabatan wajib diisi."),
    province: requiredText(100, "Pilih provinsi."),
    city: requiredText(100, "Pilih kab/kota."),
    facilityType: z.enum(FACILITY_TYPE_KEYS, { error: "Pilih jenis FPKTP." }),
    facilityTypeOther: z.string().trim().max(150, "Terlalu panjang (maksimal 150 karakter).").optional().default(""),
    facilityName: requiredText(200, "Nama klinik/praktik wajib diisi."),
    dfoRegistered: z.boolean({ error: "Pilih status registrasi DFO V2." }),
    dfoCode: z.string().trim().optional().default(""),
    hasPks: z.boolean({ error: "Pilih status dokumen PKS." }),
    pksPrograms: programArraySchema,
    reportsScreening: z.boolean({ error: "Pilih status pelaporan skrining." }),
    screeningPrograms: programArraySchema,
    reportsManagement: z.boolean({ error: "Pilih status pelaporan tatalaksana." }),
    managementPrograms: programArraySchema,
    indicators: z.object({
      ht: indicatorSchema,
      dm: indicatorSchema,
      tb: indicatorSchema,
      odhiv: indicatorSchema,
      anc: indicatorSchema,
      imunisasi: indicatorSchema,
      malaria: indicatorSchema,
      ckg: indicatorSchema,
    }),
  })
  .superRefine((data, ctx) => {
    for (const { path, message } of conditionalIssues(data)) {
      ctx.addIssue({ code: "custom", path: [path], message });
    }
  });

export type SubmissionPayload = z.infer<typeof submissionSchema>;

export function zodFieldErrors(error: z.ZodError): Record<string, string> {
  const result: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.map(String).join(".");
    if (!(key in result)) result[key] = issue.message;
  }
  return result;
}

// Zod melewati superRefine selama ada isian yang tipenya belum valid. Aturan bersyarat
// digabungkan di sini agar kesalahan langsung terlihat pada langkah yang sedang diisi.
export function draftFieldErrors(
  payload: ConditionalFields,
  error: z.ZodError,
): Record<string, string> {
  const result = zodFieldErrors(error);
  for (const { path, message } of conditionalIssues(payload)) {
    result[path] ??= message;
  }
  return result;
}
