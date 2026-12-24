import Link from "next/link";
import { X } from "lucide-react";
import { Logo } from "@/components/site/chrome";

export default function BookingLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh bg-pearl">
      <header className="border-b border-line">
        <div className="mx-auto flex h-18 max-w-[1240px] items-center justify-between px-6 md:px-10">
          <Logo />
          <Link href="/" className="flex min-h-11 items-center gap-2 text-sm font-medium text-ink-muted hover:text-ink">
            <X className="size-4" /> <span className="max-sm:sr-only">Sair do agendamento</span>
          </Link>
        </div>
      </header>
      {children}
    </div>
  );
}
