import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/cn";
import { formatDuration, formatPrice } from "@/lib/format";
import type { Service } from "@/lib/types";

export function Container({ className, children }: { className?: string; children: React.ReactNode }) {
  return <div className={cn("mx-auto max-w-[1240px] px-6 md:px-10", className)}>{children}</div>;
}

/** Cabeçalho editorial: número, rótulo e título com uma palavra em itálico. */
export function SectionHead({ index, kicker, title, action, className }: { index?: string; kicker: string; title: React.ReactNode; action?: { href: string; label: string }; className?: string }) {
  return (
    <div className={cn("mb-10 flex flex-col gap-6 md:mb-14 md:flex-row md:items-end md:justify-between", className)}>
      <div>
        <p className="eyebrow flex items-center gap-3 text-ink-muted">
          {index && <span className="num text-gold">{index}</span>}
          {index && <span className="h-px w-8 bg-gold/60" aria-hidden />}
          {kicker}
        </p>
        <h2 className="mt-4 max-w-2xl font-serif text-[clamp(32px,4.4vw,52px)] leading-[1.05] tracking-tight">{title}</h2>
      </div>
      {action && <ArrowLink href={action.href}>{action.label}</ArrowLink>}
    </div>
  );
}

export function ArrowLink({ href, children, className }: { href: string; children: React.ReactNode; className?: string }) {
  return (
    <Link href={href} className={cn("group inline-flex items-center gap-2 text-[15px] font-semibold text-rose", className)}>
      <span className="underline-offset-4 group-hover:underline">{children}</span>
      <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
    </Link>
  );
}

export function Accent({ children }: { children: React.ReactNode }) {
  return <em className="text-rose italic">{children}</em>;
}

/** Linha de serviço editorial (catálogo e home). */
export function ServiceRow({ s, index }: { s: Service; index: number }) {
  return (
    <li className="group border-b border-line">
      <Link href={`/servicos/${s.slug}`} className="grid grid-cols-[auto_1fr_auto] items-center gap-x-5 gap-y-1 py-7 md:grid-cols-[64px_1fr_140px_150px_32px] md:gap-x-8">
        <span className="num row-span-2 self-start pt-1 text-sm text-gold md:row-span-1 md:self-center md:pt-0">{String(index + 1).padStart(2, "0")}</span>
        <span>
          <span className="block font-serif text-[26px] leading-tight transition-colors group-hover:text-plum md:text-[30px]">{s.name}</span>
          <span className="mt-1 block text-[15px] text-ink-muted">{s.short}</span>
        </span>
        <span className="num col-start-2 text-sm text-ink-muted md:col-start-auto md:text-[15px]">{formatDuration(s.duration)}</span>
        <span className="num col-start-3 row-start-1 self-start text-right font-semibold md:col-start-auto md:row-start-auto md:self-center md:text-[17px]">
          {s.priceFrom && <span className="block text-[11px] font-medium text-ink-soft">a partir de</span>}
          {formatPrice(s.price)}
        </span>
        <ArrowRight className="hidden size-5 text-ink-soft transition-[transform,color] group-hover:translate-x-1 group-hover:text-plum md:block" aria-hidden />
      </Link>
    </li>
  );
}
