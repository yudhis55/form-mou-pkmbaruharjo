import "server-only";
import { redirect } from "next/navigation";
import { createAuthClient } from "./supabase/server";

export type AdminUser = {
  id: string;
  email: string;
};

function adminEmails(): string[] {
  return (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);
}

export function hasAdminEmails(): boolean {
  return adminEmails().length > 0;
}

// Tanpa ADMIN_EMAILS tidak ada yang dianggap admin, agar data pasien tidak
// terbuka untuk semua akun Supabase Auth karena env lupa diisi.
export function isAdminEmail(email: string | null | undefined): boolean {
  return Boolean(email && adminEmails().includes(email.toLowerCase()));
}

export async function getAdminUser(): Promise<AdminUser | null> {
  try {
    const supabase = await createAuthClient();
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();
    if (error || !user || !isAdminEmail(user.email)) return null;
    return { id: user.id, email: user.email ?? "" };
  } catch {
    return null;
  }
}

export async function requireAdmin(): Promise<AdminUser> {
  const user = await getAdminUser();
  if (!user) redirect("/admin/login");
  return user;
}
