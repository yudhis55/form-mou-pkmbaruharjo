import type { ReactNode } from "react";
import Link from "next/link";
import { logoutAction } from "../actions";
import { requireAdmin } from "@/lib/admin-auth";

export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const user = await requireAdmin();

  return (
    <div className="flex min-h-full flex-1 flex-col">
      <header className="no-print border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <div className="min-w-0">
            <Link
              href="/admin"
              className="text-sm font-bold text-teal-800 hover:underline"
            >
              Admin · Puskesmas Baruharjo
            </Link>
            <p className="truncate text-xs text-slate-500">{user.email}</p>
          </div>
          <div className="flex shrink-0 items-center gap-3">
            <Link
              href="/"
              className="text-sm font-medium text-slate-600 transition hover:text-teal-700"
            >
              Lihat formulir
            </Link>
            <form action={logoutAction}>
              <button
                type="submit"
                className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
              >
                Keluar
              </button>
            </form>
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6">
        {children}
      </main>
    </div>
  );
}
