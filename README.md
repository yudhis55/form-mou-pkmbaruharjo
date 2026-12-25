# Formulir Jejaring Praktik Mandiri — Puskesmas Baruharjo

Formulir web bulanan untuk praktik mandiri dokter/bidan/perawat yang berjejaring dengan Puskesmas Baruharjo (penguatan pelayanan program prioritas), lengkap dengan halaman admin untuk rekap, detail pasien, dan export Excel.

## Fitur

- Form terbuka satu link: pilih **Bulan** dan **Tahun** laporan.
- Pengisian dalam 4 langkah (Identitas → Profil → Pasien → Kirim), divalidasi per langkah, dengan halaman periksa sebelum kirim.
- Isi mengikuti formulir asli: identitas responden, profil praktik, DFO V2 (kode faskes 11 digit), PKS, laporan skrining, laporan tatalaksana.
- Data pasien: 8 indikator, masing-masing dijawab **"Ada pasien"** (isi `Nama | Umur | Satuan (Tahun/Bulan) | Alamat`) atau **"Tidak ada (0)"**. Jumlah dihitung otomatis dari banyak baris.
- Definisi data: daftar pasien = pasien yang **mendapat pelayanan pada bulan laporan** (bukan daftar kumulatif).
- Validasi server & klien memakai skema Zod yang sama (`lib/schema.ts`).
- Laporan dan pasien disimpan dalam satu transaksi database (`submit_report`): berhasil semua atau batal semua.
- Draf tersimpan otomatis di perangkat (localStorage); identitas praktik di-prefill dari kiriman sebelumnya di perangkat yang sama.
- Anti-duplikat: kombinasi nama praktik (case-insensitive) + periode unik. Revisi dilakukan admin (hapus laporan lama, praktik kirim ulang).
- Admin `/admin`: login Supabase Auth, rekap per bulan (default bulan berjalan) dengan pemilih periode, tren 12 bulan, jumlah per indikator, pencarian, detail pasien, hapus laporan, export Excel 2 sheet (`Rekap` dan `Detail Pasien`).
- Keamanan: semua akses database lewat server memakai `service_role`. RLS aktif tanpa policy, sehingga anon/authenticated key tidak bisa membaca/menulis tabel langsung. Tidak ada env `NEXT_PUBLIC_` yang diekspos ke browser.

## Setup lokal

1. `npm install`
2. Buat project Supabase → **SQL Editor** → jalankan isi `supabase/schema.sql`.
3. **Authentication → Users → Add user** untuk membuat akun admin (email + kata sandi). Matikan *Allow new users to sign up* di pengaturan Auth.
4. Salin `.env.example` menjadi `.env.local`, lalu isi:
   - `SUPABASE_URL`
   - `SUPABASE_ANON_KEY` (publishable key, atau anon key versi lama)
   - `SUPABASE_SERVICE_ROLE_KEY` (secret key, atau service_role key versi lama)
   - `ADMIN_EMAILS` (**wajib**; email akun admin, pisahkan dengan koma. Jika kosong, login admin ditolak)
5. `npm run dev` → form: `http://localhost:3000`, admin: `http://localhost:3000/admin`.

## Deploy ke Vercel

1. Import repo ke Vercel.
2. Tambahkan keempat variabel lingkungan di atas (Production & Preview).
3. Deploy. Jika variabel diubah setelah deploy, lakukan *Redeploy*. `SUPABASE_SERVICE_ROLE_KEY` hanya dipakai di server (route handler, server component, server action).

## Scripts

- `npm run dev` — server development
- `npm run build` — build produksi
- `npm run start` — jalankan hasil build
- `npm run lint` — ESLint
- `npm run typecheck` — `tsc --noEmit`

## Struktur singkat

| Path | Isi |
| --- | --- |
| `app/page.tsx` | Form publik |
| `app/api/submissions/route.ts` | `POST` kiriman form (validasi Zod + insert) |
| `app/admin/login/page.tsx` | Login admin |
| `app/admin/(panel)/page.tsx` | Rekap per periode, tren bulanan, unduh Excel |
| `app/admin/(panel)/submissions/[id]/page.tsx` | Detail laporan (bisa dicetak) + hapus laporan |
| `app/api/admin/export/route.ts` | Export Excel |
| `components/form/FormMou.tsx` | Form 4 langkah (client component) |
| `components/form/IndicatorCard.tsx` | Isian pasien per indikator |
| `components/form/ReviewStep.tsx` | Halaman periksa sebelum kirim |
| `lib/form-definition.ts` | Daftar indikator, program, jenis FPKTP, provinsi |
| `lib/schema.ts` | Validasi Zod |
| `lib/form-draft.ts` | Draft localStorage, prefill identitas, konversi payload |
| `lib/submissions.ts` | Query admin ke Supabase |
| `proxy.ts` | Refresh cookie sesi admin |
| `supabase/schema.sql` | Tabel, index, RLS, view rekap, fungsi `submit_report` |

## Catatan operasional

- Data pasien adalah data kesehatan sensitif. Batasi akses admin (`ADMIN_EMAILS` + akun Supabase Auth), jangan bagikan file Excel export secara bebas.
- Jika praktik perlu mengubah laporan yang sudah dikirim, admin membuka detail laporan lalu **Hapus**, kemudian praktik mengirim ulang dengan nama praktik dan periode yang sama.
- Tabel `submissions` menyimpan profil praktik per kiriman (snapshot), sehingga perubahan data master tidak mengubah laporan bulan sebelumnya.
