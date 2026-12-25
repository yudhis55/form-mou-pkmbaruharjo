"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { deleteSubmissionAction } from "@/app/admin/actions";

export function DeleteSubmissionButton({
  id,
  redirectTo,
}: {
  id: string;
  redirectTo: string;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function handleClick() {
    const confirmed = window.confirm(
      "Hapus laporan ini? Seluruh data pasien di dalamnya ikut terhapus dan tidak dapat dikembalikan.",
    );
    if (!confirmed) return;

    startTransition(async () => {
      const result = await deleteSubmissionAction(id);
      if (!result.ok) {
        window.alert(result.error ?? "Gagal menghapus laporan.");
        return;
      }
      router.push(redirectTo);
      router.refresh();
    });
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={pending}
      className="rounded-lg border border-rose-400 bg-white px-3 py-2 text-sm font-medium text-rose-700 transition hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-60"
    >
      {pending ? "Menghapus…" : "Hapus laporan"}
    </button>
  );
}
