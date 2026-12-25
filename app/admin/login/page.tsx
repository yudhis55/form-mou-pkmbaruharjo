import Link from "next/link";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/admin/LoginForm";
import { getAdminUser, hasAdminEmails } from "@/lib/admin-auth";
import { hasSupabaseEnv } from "@/lib/supabase/server";

export const metadata = {
  title: "Masuk Admin — Formulir Jejaring Puskesmas Baruharjo",
};

export const dynamic = "force-dynamic";

export default async function AdminLoginPage() {
  const user = await getAdminUser();
  if (user) redirect("/admin");

  const envReady = hasSupabaseEnv() && hasAdminEmails();

  return (
    <main className="flex flex-1 items-center justify-center px-4 py-10">
      <div className="w-full max-w-sm">
        <div className="mb-6 text-center">
          <p className="text-xs font-semibold uppercase tracking-wider text-teal-700">
            Puskesmas Baruharjo
          </p>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">Masuk Admin</h1>
          <p className="mt-1 text-sm text-slate-600">
            Kelola laporan jejaring praktik mandiri.
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          {!envReady && (
            <p className="mb-4 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">
              Login belum bisa dipakai karena konfigurasi server belum lengkap. Isi
              variabel Supabase dan ADMIN_EMAILS, lalu jalankan ulang aplikasi.
            </p>
          )}
          <LoginForm disabled={!envReady} />
        </div>
        <p className="mt-4 text-center text-sm text-slate-500">
          <Link href="/" className="font-medium text-teal-700 hover:underline">
            ← Kembali ke formulir
          </Link>
        </p>
      </div>
    </main>
  );
}
