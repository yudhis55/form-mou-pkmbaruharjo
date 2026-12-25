import type { ReactNode } from "react";
import Link from "next/link";
import { Logo } from "@/components/Logo";
import { logoutAction } from "../actions";
import { requireAdmin } from "@/lib/admin-auth";

export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const user = await requireAdmin();

  return (
    <div className="flex min-h-full flex-1 flex-col">
      <header className="no-print bg-brand-800 text-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <Link
            href="/admin"
            className="flex items-center gap-3 leading-tight focus-visible:outline-white"
          >
            <Logo className="h-11 w-auto shrink-0" />
            <span>
              <span className="block text-sm font-bold sm:text-base">
                Dashboard Form Jejaring
              </span>
              <span className="block text-xs text-brand-100 sm:text-sm">
                Capaian PPN Puskesmas Baruharjo
              </span>
            </span>
          </Link>
          <div className="flex items-center gap-3 whitespace-nowrap text-sm sm:gap-4">
            <span className="hidden max-w-56 truncate text-brand-100 md:block">
              {user.email}
            </span>
            <Link
              href="/"
              className="hidden font-medium hover:underline focus-visible:outline-white sm:block"
            >
              Buka formulir
            </Link>
            <form action={logoutAction}>
              <button
                type="submit"
                className="rounded-lg border border-brand-200 px-3 py-1.5 font-medium transition hover:bg-brand-700 focus-visible:outline-white"
              >
                Keluar
              </button>
            </form>
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 sm:py-8 print:max-w-none print:p-0">
        {children}
        <p className="no-print mt-8 text-center text-sm sm:hidden">
          <Link href="/" className="font-medium text-brand-800 underline">
            Buka formulir
          </Link>
        </p>
      </main>
    </div>
  );
}
