import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const jakartaSans = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Formulir Jejaring Praktik Mandiri — Puskesmas Baruharjo",
  description:
    "Formulir monitoring capaian program prioritas praktik mandiri dokter/bidan/perawat yang berjejaring dengan Puskesmas Baruharjo.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="id" className={`${jakartaSans.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col font-sans text-slate-900">
        {children}
      </body>
    </html>
  );
}
