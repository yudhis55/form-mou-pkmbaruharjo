import Image from "next/image";
import logo from "@/public/logo/logo-pkm.png";

// Selalu didampingi teks nama Puskesmas, jadi gambar ini hanya hiasan bagi pembaca layar.
export function Logo({ className }: { className?: string }) {
  return <Image src={logo} alt="" sizes="80px" loading="eager" className={className} />;
}
