"use client";

import Link from "next/link";
import { useMemo, useState, useSyncExternalStore } from "react";
import { useSearchParams } from "next/navigation";
import { motion, useReducedMotion } from "motion/react";
import { CalendarPlus, Check, Copy, Link2, MapPin, MessageCircle, RefreshCw } from "lucide-react";
import { BOOKING_STORAGE } from "@/app/agendar/flow";
import { Button, ButtonLink } from "@/components/ui/button";
import { formatLongDate } from "@/components/ui/calendar";
import { Alert, EmptyState } from "@/components/ui/primitives";
import { useToast } from "@/components/ui/toast";
import { formatDateTimeBR, formatDuration, formatPrice, parseISODate, whatsappUrl } from "@/lib/format";
import type { Policies } from "@/lib/server-api";
import type { PublicAppointment } from "@/lib/types";

const noop = () => () => {};

/** Lê o pedido salvo nesta aba logo após o agendamento (a API não expõe o pedido sem o token). */
function useStoredBooking(code: string) {
  const raw = useSyncExternalStore(noop, () => sessionStorage.getItem(BOOKING_STORAGE + code), () => null);
  return useMemo(() => (raw ? (JSON.parse(raw) as PublicAppointment) : null), [raw]);
}

export function downloadIcs(b: PublicAppointment, address: string) {
  const stamp = (iso: string, min = 0) => new Date(new Date(iso).getTime() + min * 60000).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const dur = b.services.reduce((a, s) => a + s.duration, 0);
  const ics = [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Olivia Nails Design//Agendamento//PT", "BEGIN:VEVENT",
    `UID:${b.code}@olivianailsdesign`, `DTSTAMP:${stamp(new Date().toISOString())}`, `DTSTART:${stamp(b.startsAt)}`, `DTEND:${stamp(b.startsAt, dur)}`,
    `SUMMARY:${b.services.map((s) => s.name).join(" + ")} · Olívia Nails Design`, `LOCATION:${address.replace(/,/g, "\\,")}`,
    `DESCRIPTION:Código ${b.code}`, "END:VEVENT", "END:VCALENDAR",
  ].join("\r\n");
  const url = URL.createObjectURL(new Blob([ics], { type: "text/calendar" }));
  const a = Object.assign(document.createElement("a"), { href: url, download: `${b.code}.ics` });
  a.click();
  URL.revokeObjectURL(url);
}

export function Confirmation({ policies }: { policies: Policies }) {
  const params = useSearchParams();
  const reduce = useReducedMotion();
  const toast = useToast();
  const code = params.get("c") ?? "";
  const b = useStoredBooking(code);
  const [copied, setCopied] = useState<string | null>(null);

  if (!b) {
    return (
      <div className="mx-auto max-w-xl px-6 py-20">
        <EmptyState icon={Link2} title="Detalhes indisponíveis neste aparelho"
          text="O resumo aparece logo após o agendamento, no mesmo navegador. Para consultar, remarcar ou cancelar, use o link do agendamento que você guardou ou fale com a Olívia."
          action={<ButtonLink href="/" variant="secondary">Voltar ao início</ButtonLink>} />
      </div>
    );
  }

  const copy = async (text: string, what: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(what);
      toast({ title: "Copiado", text: what });
    } catch {
      toast({ title: "Não foi possível copiar", text: "Selecione e copie manualmente." });
    }
  };
  const duration = b.services.reduce((a, s) => a + s.duration, 0);
  const address = [policies.address.line, policies.address.district, policies.address.city].filter(Boolean).join(", ");
  const managePath = `/agendamento/gerenciar#${b.code}.${b.manageToken}`;
  const waText = `Olá, Olívia! Segue o comprovante do sinal do agendamento ${b.code} (${parseISODate(b.date).toLocaleDateString("pt-BR")} às ${b.start}).`;
  const awaiting = b.status === "aguardando";

  return (
    <div className="mx-auto max-w-2xl px-6 pt-12 pb-24">
      <div className="text-center">
        <svg viewBox="0 0 64 80" className="mx-auto h-20 w-16" aria-hidden>
          <motion.path d="M32 2C50 2 62 18 62 40C62 64 48 78 32 78C16 78 2 64 2 40C2 18 14 2 32 2Z" fill="none" stroke="var(--color-gold)" strokeWidth="1.5"
            initial={reduce ? false : { pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.9, ease: "easeInOut" }} />
          <motion.path d="M21 41l8 8 15-17" fill="none" stroke="var(--color-plum)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"
            initial={reduce ? false : { pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: 0.7, duration: 0.4 }} />
        </svg>
        <h1 className="mt-6 font-serif text-[clamp(36px,5vw,52px)] leading-[1.05]">Solicitação recebida{b.clientName ? `, ${b.clientName}` : ""}!</h1>
        <p className="mt-3 text-ink-muted">Código <span className="num font-semibold text-ink">{b.code}</span> · {b.statusLabel.toLowerCase()}</p>
      </div>

      {awaiting && b.depositDueAt && (
        <Alert tone="warning" title="Horário reservado temporariamente" className="mt-8">
          Pague o sinal até <strong>{formatDateTimeBR(b.depositDueAt)}</strong>. Depois desse prazo o horário é liberado para outras clientes.
        </Alert>
      )}

      <section className="mt-6 rounded-[var(--radius-card)] border border-line bg-porcelain">
        <div className="border-b border-line p-6">
          <p className="eyebrow text-ink-muted">Resumo</p>
          <p className="mt-3 text-lg font-semibold">{b.services.map((s) => s.name).join(" + ")}</p>
          <p className="num mt-1 text-ink-muted"><span className="inline-block first-letter:uppercase">{formatLongDate(parseISODate(b.date))}</span> · {b.start}–{b.end} · {formatDuration(duration)} · com {b.professional.name}</p>
        </div>
        <dl className="grid grid-cols-2 border-b border-line">
          <div className="border-r border-line p-6"><dt className="text-sm text-ink-muted">Total{b.priceFrom && " (a partir de)"}</dt><dd className="num mt-1 font-serif text-2xl">{formatPrice(b.total)}</dd></div>
          <div className="p-6"><dt className="text-sm text-ink-muted">Sinal agora</dt><dd className="num mt-1 font-serif text-2xl text-plum">{formatPrice(b.deposit)}</dd></div>
        </dl>
        <div className="p-6">
          <p className="font-semibold">Pague o sinal via PIX</p>
          <p className="mt-1 text-sm text-ink-muted">O valor é abatido do total no dia. Envie o comprovante para a Olívia confirmar o horário.</p>
          <div className="mt-4 flex items-center justify-between gap-3 rounded-lg bg-mist px-4 py-3">
            <span className="num truncate text-sm text-ink-muted">{b.pixKey ?? "Chave PIX: peça à Olívia pelo WhatsApp ou Instagram"}</span>
            {b.pixKey && <Button size="sm" variant="secondary" onClick={() => copy(b.pixKey!, "Chave PIX")}>{copied === "Chave PIX" ? <Check className="size-4" /> : <Copy className="size-4" />}Copiar</Button>}
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {b.whatsapp ? (
              <ButtonLink href={whatsappUrl(b.whatsapp, waText)} className="w-full"><MessageCircle className="size-4" />Enviar comprovante</ButtonLink>
            ) : (
              <ButtonLink href={policies.instagram} className="w-full"><MessageCircle className="size-4" />Falar pelo Instagram</ButtonLink>
            )}
            <Button variant="secondary" onClick={() => downloadIcs(b, address)} className="w-full"><CalendarPlus className="size-4" />Adicionar à agenda</Button>
          </div>
        </div>
      </section>

      <section className="mt-6 rounded-[var(--radius-card)] border border-dashed border-ink/25 p-5">
        <p className="flex items-center gap-2 font-semibold"><Link2 className="size-4 text-plum" />Guarde o link do seu agendamento</p>
        <p className="mt-1 text-sm text-ink-muted">É por ele que você consulta, remarca (com {policies.rescheduleHours} h de antecedência) ou cancela. Não compartilhe.</p>
        <Button size="sm" variant="secondary" className="mt-3" onClick={() => copy(window.location.origin + managePath, "Link do agendamento")}>{copied === "Link do agendamento" ? <Check className="size-4" /> : <Copy className="size-4" />}Copiar link</Button>
      </section>

      <section className="mt-6 grid gap-4 sm:grid-cols-2">
        <div className="rounded-[var(--radius-card)] bg-sand/70 p-5 text-sm">
          <p className="flex items-center gap-2 font-semibold"><MapPin className="size-4 text-gold" />Endereço</p>
          <p className="mt-2 text-ink-muted">{policies.address.line} · {policies.address.district}<br />{policies.address.reference}</p>
        </div>
        <div className="rounded-[var(--radius-card)] bg-sand/70 p-5 text-sm">
          <p className="font-semibold">Lembretes</p>
          <ul className="mt-2 space-y-1 text-ink-muted">
            <li>Tolerância de {policies.lateTolerance} minutos</li>
            <li>Remarcação com {policies.rescheduleHours} h de antecedência</li>
            <li>Sinal não reembolsável em desistência ou ausência</li>
          </ul>
        </div>
      </section>

      <div className="mt-10 flex flex-col items-center gap-3 text-sm">
        <Link href={managePath} className="inline-flex min-h-11 items-center gap-2 font-semibold text-rose hover:underline"><RefreshCw className="size-4" />Remarcar ou cancelar</Link>
        <Link href="/" className="min-h-11 text-ink-muted hover:text-ink">Voltar ao início</Link>
      </div>
    </div>
  );
}
