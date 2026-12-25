"use client";

import dynamic from "next/dynamic";

const FormMou = dynamic(
  () => import("./FormMou").then((module) => module.FormMou),
  {
    ssr: false,
    loading: () => (
      <div className="flex flex-1 items-center justify-center px-4 py-24 text-sm text-slate-500">
        Memuat formulir…
      </div>
    ),
  },
);

export function FormLoader() {
  return <FormMou />;
}
