"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowUpRight, Menu, X } from "lucide-react";
import { ButtonLink } from "@/components/ui/button";
import { cn } from "@/lib/cn";

const nav = [
  { href: "/servicos", label: "Serviços" },
  { href: "/galeria", label: "Galeria" },
  { href: "/sobre", label: "O estúdio" },
  { href: "/contato", label: "Contato" },
];

export function Logo({ light }: { light?: boolean }) {
  return (
    <Link href="/" className="group flex flex-col leading-none" aria-label="Olívia Nails Design — início">
      <span className={cn("font-serif text-[30px] italic tracking-tight", light ? "text-pearl" : "text-plum")}>Olívia</span>
      <span className="mt-0.5 text-[9.5px] font-semibold tracking-[0.32em] text-gold">NAILS DESIGNER</span>
    </Link>
  );
}

type HeaderContact = { address: { line: string; district: string }; instagram: string; instagramHandle: string };

export function Header({ contact: policies }: { contact: HeaderContact }) {
  const path = usePathname();
  // O menu fica aberto só na rota em que foi aberto: navegar fecha sem efeito extra.
  const [openAt, setOpenAt] = useState<string | null>(null);
  const open = openAt === path;
  const setOpen = (v: boolean) => setOpenAt(v ? path : null);
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const f = () => setScrolled(window.scrollY > 24);
    f();
    window.addEventListener("scroll", f, { passive: true });
    return () => window.removeEventListener("scroll", f);
  }, []);

  return (
    <header className={cn("sticky top-0 z-40 transition-[background,box-shadow] duration-300", scrolled ? "bg-pearl/92 shadow-[0_1px_0_var(--color-line)] backdrop-blur-md" : "bg-pearl")}>
      <div className="mx-auto flex h-20 max-w-[1240px] items-center justify-between px-6 md:px-10">
        <Logo />
        <nav aria-label="Principal" className="hidden items-center gap-9 lg:flex">
          {nav.map((n) => (
            <Link key={n.href} href={n.href} className={cn("relative py-2 text-[15px] font-medium transition-colors hover:text-plum", path.startsWith(n.href) ? "text-plum after:absolute after:inset-x-0 after:-bottom-0.5 after:h-px after:bg-gold" : "text-ink")}>
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <ButtonLink href="/agendar" className="max-md:hidden">
            Agendar horário
          </ButtonLink>
          <button className="grid size-11 place-items-center rounded-full hover:bg-ink/5 lg:hidden" aria-label={open ? "Fechar menu" : "Abrir menu"} aria-expanded={open} onClick={() => setOpen(!open)}>
            {open ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
      </div>
      {open && (
        <div className="rise fixed inset-x-0 top-20 bottom-0 z-40 flex flex-col bg-pearl px-6 pt-6 pb-10 lg:hidden">
          <nav aria-label="Menu" className="flex flex-col">
            {nav.map((n, i) => (
              <Link key={n.href} href={n.href} className="flex items-baseline justify-between border-b border-line py-5 font-serif text-[32px]">
                {n.label}
                <span className="num font-sans text-xs text-ink-soft">0{i + 1}</span>
              </Link>
            ))}
          </nav>
          <div className="mt-auto space-y-3 text-sm text-ink-muted">
            <p>{policies.address.line} · {policies.address.district}</p>
            <a href={policies.instagram} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-semibold text-plum">
              {policies.instagramHandle} <ArrowUpRight className="size-4" />
            </a>
          </div>
        </div>
      )}
    </header>
  );
}

export function StickyCTA() {
  const path = usePathname();
  // Detalhe de serviço tem barra própria (preço + agendar); fluxo de agendamento não precisa.
  if (path.startsWith("/agendar") || path.startsWith("/agendamento") || path.startsWith("/servicos/")) return null;
  return (
    <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-pearl/95 px-4 pt-3 pb-[max(12px,env(safe-area-inset-bottom))] backdrop-blur-md md:hidden">
      <ButtonLink href="/agendar" size="lg" className="w-full">
        Agendar horário
      </ButtonLink>
    </div>
  );
}
