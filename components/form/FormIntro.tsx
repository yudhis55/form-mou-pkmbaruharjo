import type { RefObject } from "react";
import { Logo } from "@/components/Logo";
import { cardClass, cn } from "@/lib/ui";

// Pola segi enam mengikuti bentuk logo Puskesmas.
function HexagonPattern() {
  return (
    <svg aria-hidden="true" className="absolute inset-0 h-full w-full text-white/15">
      <defs>
        <pattern
          id="pola-segi-enam"
          width="48"
          height="84"
          patternUnits="userSpaceOnUse"
          patternTransform="translate(-8 -20)"
        >
          <path
            d="M24 0 48 14V42L24 56 0 42V14ZM24 56V84"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
          />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#pola-segi-enam)" />
    </svg>
  );
}

export function StepBanner({
  headingRef,
  title,
}: {
  headingRef: RefObject<HTMLHeadingElement | null>;
  title: string;
}) {
  return (
    <div className="relative overflow-hidden rounded-xl bg-gradient-to-r from-brand-900 to-brand-700">
      <HexagonPattern />
      <div className="relative flex items-center gap-4 px-5 py-4 sm:px-6">
        <Logo className="h-12 w-auto shrink-0" />
        <h1
          ref={headingRef}
          tabIndex={-1}
          className="text-xl font-bold text-white outline-none sm:text-2xl"
        >
          {title}
        </h1>
      </div>
    </div>
  );
}

export function FormIntro({
  headingRef,
}: {
  headingRef: RefObject<HTMLHeadingElement | null>;
}) {
  return (
    <section className={cn(cardClass, "overflow-hidden")}>
      <div className="relative h-24 bg-gradient-to-r from-brand-900 to-brand-700 sm:h-28">
        <HexagonPattern />
      </div>
      <div className="px-5 pb-6 sm:px-8 sm:pb-8">
        <Logo className="relative -mt-11 h-22 w-auto" />
        <h1
          ref={headingRef}
          tabIndex={-1}
          className="mt-4 text-xl font-bold leading-snug text-slate-900 outline-none sm:text-2xl sm:leading-snug"
        >
          Praktik Mandiri Dokter/Bidan/Perawat yang Berjejaring dengan Puskesmas
          Baruharjo untuk Penguatan Pelayanan Program Prioritas
          <span className="mt-2 block text-sm font-medium leading-relaxed text-brand-800 sm:text-base">
            (Pelayanan Kesehatan Ibu dan Bayi, Imunisasi, AIDS, TB, Malaria, Hipertensi,
            DM, Skrining Kesehatan)
          </span>
        </h1>
        <div className="mt-5 space-y-3 border-t border-slate-200 pt-5 text-sm leading-relaxed text-slate-700">
          <p>
            Yth. Bapak/Ibu dari Praktik Mandiri Dokter/Bidan/Perawat yang berjejaring
            dengan Puskesmas Baruharjo.
          </p>
          <p>
            Sehubungan dengan monitoring data capaian indikator klinik pratama dan
            praktik mandiri dokter yang berjejaring dengan Puskesmas Baruharjo untuk
            penguatan pelayanan program prioritas (Pelayanan Kesehatan Ibu dan Bayi,
            Imunisasi, AIDS, TB, Malaria, Hipertensi, DM, Skrining Kesehatan) sesuai
            rancangan Renstra Kementerian Kesehatan 2025–2029, mohon perkenan Bapak/Ibu
            untuk mengisi data di bawah ini dengan sebenar-benarnya.
          </p>
          <p>
            Pengisian data dari klinik pratama dan praktik mandiri dokter Bapak/Ibu akan
            sangat berkontribusi dalam mendukung capaian renstra baik di tingkat
            kab/kota, provinsi dan nasional. Tentunya capaian ini juga akan menjadi
            masukan bagi penguatan jejaring ke depan dalam mendukung capaian program
            prioritas nasional.
          </p>
          <p>Terima kasih. Salam sehat.</p>
        </div>
      </div>
    </section>
  );
}
