"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { isAdminEmail, requireAdmin } from "@/lib/admin-auth";
import { UUID_REGEX } from "@/lib/submissions";
import { createAdminClient } from "@/lib/supabase/admin";
import { createAuthClient } from "@/lib/supabase/server";

export type LoginState = { error: string | null };

export async function loginAction(
  _previous: LoginState,
  formData: FormData,
): Promise<LoginState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  if (!email || !password) return { error: "Email dan kata sandi wajib diisi." };

  let supabase;
  try {
    supabase = await createAuthClient();
  } catch {
    return { error: "Konfigurasi Supabase belum lengkap di server." };
  }

  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error || !data.user) return { error: "Email atau kata sandi salah." };

  if (!isAdminEmail(data.user.email)) {
    await supabase.auth.signOut();
    return { error: "Akun ini tidak diizinkan mengakses halaman admin." };
  }

  redirect("/admin");
}

export async function logoutAction(): Promise<void> {
  try {
    const supabase = await createAuthClient();
    await supabase.auth.signOut();
  } catch {
    // Env belum lengkap; tetap arahkan ke halaman login.
  }
  redirect("/admin/login");
}

export async function deleteSubmissionAction(
  id: string,
): Promise<{ ok: boolean; error?: string }> {
  await requireAdmin();
  if (!UUID_REGEX.test(id)) return { ok: false, error: "ID laporan tidak valid." };

  const supabase = createAdminClient();
  const { error } = await supabase.from("submissions").delete().eq("id", id);
  if (error) {
    console.error("Gagal menghapus submission:", error);
    return { ok: false, error: "Gagal menghapus laporan. Silakan coba lagi." };
  }

  revalidatePath("/admin");
  return { ok: true };
}
