"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { deleteSubmissionAction } from "@/app/admin/actions";
import { cn } from "@/lib/ui";

export function DeleteSubmissionButton({
  id,
  redirectTo,
  variant = "list",
}: {
  id: string;
  redirectTo?: string;
  variant?: "list" | "detail";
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
      if (redirectTo) {
        router.push(redirectTo);
        router.refresh();
      } else {
        router.refresh();
      }
    });
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={pending}
      className={cn(
        "font-semibold text-rose-700 transition hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-60",
        variant === "detail"
          ? "rounded-lg border border-rose-300 bg-white px-4 py-2 text-sm"
          : "rounded-lg border border-rose-200 bg-white px-3 py-1.5 text-xs",
      )}
    >
      {pending ? "Menghapus…" : "Hapus"}
    </button>
  );
}
