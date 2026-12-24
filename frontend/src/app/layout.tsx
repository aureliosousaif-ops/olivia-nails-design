import type { Metadata } from "next";
import { Bodoni_Moda, Manrope } from "next/font/google";
import { ToastProvider } from "@/components/ui/toast";
import "./globals.css";

const bodoni = Bodoni_Moda({
  subsets: ["latin"],
  style: ["normal", "italic"],
  variable: "--font-bodoni",
  display: "swap",
});

const manrope = Manrope({
  subsets: ["latin"],
  variable: "--font-manrope",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Olívia Nails Design — alongamento e nail art",
    template: "%s · Olívia Nails Design",
  },
  description: "Alongamento em gel, manutenção, esmaltação e nail art com a Olívia. Agende seu horário online.",
  // Fora dos buscadores até o lançamento oficial; liberar no deploy de produção.
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className={`${bodoni.variable} ${manrope.variable}`}>
      <body className="min-h-dvh">
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
