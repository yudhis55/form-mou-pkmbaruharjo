import Link from "next/link";
import { redirect } from "next/navigation";
import { Logo } from "@/components/Logo";
import { LoginForm } from "@/components/admin/LoginForm";
import { getAdminUser, hasAdminEmails } from "@/lib/admin-auth";
import { hasSupabaseEnv } from "@/lib/supabase/server";
import { cardClass, cn } from "@/lib/ui";

export const metadata = {
  title: "Masuk Admin — Formulir Jejaring Puskesmas Baruharjo",
};

export const dynamic = "force-dynamic";

export default async function AdminLoginPage() {
  const user = await getAdminUser();
  if (user) redirect("/admin");

  const envReady = hasSupabaseEnv() && hasAdminEmails();

  return (
    <main className="mx-auto w-full max-w-md flex-1 px-4 py-10 sm:py-20">
      <div className={cn(cardClass, "p-6 sm:p-8")}>
        <Logo className="mb-4 h-14 w-auto" />
        <p className="text-sm font-semibold text-brand-800">Puskesmas Baruharjo</p>
        <h1 className="mt-0.5 text-2xl font-bold tracking-tight text-slate-900">
          Masuk admin
        </h1>
        <div className="mt-6">
          {!envReady && (
            <p className="mb-5 border-l-4 border-amber-500 bg-amber-50 px-4 py-3 text-sm text-amber-950">
              Login belum bisa dipakai karena konfigurasi server belum lengkap. Isi
              variabel Supabase dan ADMIN_EMAILS, lalu jalankan ulang aplikasi.
            </p>
          )}
          <LoginForm disabled={!envReady} />
        </div>
      </div>
      <p className="py-5 text-center text-sm">
        <Link href="/" className="font-medium text-brand-800 hover:underline">
          ← Kembali ke formulir
        </Link>
      </p>
    </main>
  );
}
