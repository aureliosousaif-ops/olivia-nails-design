"use client";

import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";
import { CalendarClock, Link2, MessageCircle, XCircle } from "lucide-react";
import { DateTimePicker } from "@/components/booking/availability";
import { Button, ButtonLink } from "@/components/ui/button";
import { formatLongDate } from "@/components/ui/calendar";
import { Alert, EmptyState, Modal, Skeleton, StatusBadge } from "@/components/ui/primitives";
import { useToast } from "@/components/ui/toast";
import { api, errorMessage } from "@/lib/api";
import { formatDuration, formatPrice, parseISODate, toISODate, whatsappUrl } from "@/lib/format";
import type { Policies } from "@/lib/server-api";
import type { PublicAppointment } from "@/lib/types";

function subscribeHash(cb: () => void) {
  window.addEventListener("hashchange", cb);
  return () => window.removeEventListener("hashchange", cb);
}

/** O link traz "#CODIGO.TOKEN": o fragmento não vai para servidores nem para logs. */
function useCredentials() {
  const hash = useSyncExternalStore(subscribeHash, () => window.location.hash, () => "");
  const [code, token] = hash.replace(/^#/, "").split(".");
  return code && token ? { code, token } : null;
}

export function ManageView({ policies }: { policies: Policies }) {
  const cred = useCredentials();
  const toast = useToast();
  const [state, setState] = useState<{ key: string; data?: PublicAppointment; error?: string }>({ key: "" });
  const [mode, setMode] = useState<"view" | "reschedule">("view");
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [busy, setBusy] = useState(false);
  const [date, setDate] = useState<Date | null>(null);
  const [time, setTime] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const key = cred ? `${cred.code}.${cred.token}` : "";

  useEffect(() => {
    if (!cred) return;
    let alive = true;
    api<PublicAppointment>("/public/appointments/lookup", { method: "POST", body: cred })
      .then((data) => alive && setState({ key, data }))
      .catch((e) => alive && setState({ key, error: errorMessage(e) }));
    return () => {
      alive = false;
    };
    // cred é derivado de key
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  if (!cred) {
    return (
      <EmptyState icon={Link2} title="Abra pelo link do agendamento"
        text="Para consultar, remarcar ou cancelar, use o link mostrado na confirmação do agendamento. Se não tiver o link, fale com a Olívia."
        action={<ButtonLink href="/contato" variant="secondary">Ver contatos</ButtonLink>} />
    );
  }
  if (state.key !== key) return <Skeleton className="h-96 w-full" />;
  if (state.error || !state.data) {
    return <EmptyState icon={XCircle} title="Agendamento não encontrado" text={state.error ?? "Confira se o link está completo."} action={<ButtonLink href="/" variant="secondary">Voltar ao início</ButtonLink>} />;
  }

  const b = state.data;
  const duration = b.services.reduce((a, s) => a + s.duration, 0);
  const active = b.status === "aguardando" || b.status === "confirmado";
  const contact = policies.whatsapp ? whatsappUrl(policies.whatsapp, `Olá, Olívia! Sobre o agendamento ${b.code}.`) : policies.instagram;

  const run = async (op: "cancel" | "reschedule") => {
    setBusy(true);
    setActionError(null);
    try {
      const body = op === "reschedule" ? { ...cred, date: toISODate(date!), time } : cred;
      const data = await api<PublicAppointment>(`/public/appointments/${op}`, { method: "POST", body });
      setState({ key, data });
      setMode("view");
      setConfirmCancel(false);
      toast({ title: op === "cancel" ? "Agendamento cancelado" : "Horário remarcado", text: op === "cancel" ? "O horário foi liberado." : `Novo horário: ${data.start} de ${parseISODate(data.date).toLocaleDateString("pt-BR")}.` });
    } catch (e) {
      setActionError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <p className="eyebrow text-ink-muted">Seu agendamento</p>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <h1 className="font-serif text-[clamp(32px,4.4vw,46px)] leading-tight">{b.code}</h1>
        <StatusBadge status={b.status} />
      </div>

      <section className="mt-6 rounded-[var(--radius-card)] border border-line bg-porcelain p-6">
        <p className="text-lg font-semibold">{b.services.map((s) => s.name).join(" + ")}</p>
        <p className="num mt-1 text-ink-muted"><span className="inline-block first-letter:uppercase">{formatLongDate(parseISODate(b.date))}</span> · {b.start}–{b.end} · {formatDuration(duration)} · com {b.professional.name}</p>
        <p className="num mt-3 text-sm text-ink-muted">Total {b.priceFrom && "a partir de "}{formatPrice(b.total)} · sinal {formatPrice(b.deposit)}</p>
      </section>

      {actionError && <Alert tone="danger" className="mt-6">{actionError}</Alert>}

      {active && mode === "view" && (
        <>
          {!b.canChange && (
            <Alert tone="info" title="Remarcação pelo site indisponível" className="mt-6">
              Remarcações pelo site são possíveis até {b.rescheduleMinHours ?? policies.rescheduleHours} horas antes, uma vez por agendamento. Para outros casos, fale com a Olívia.
            </Alert>
          )}
          {(b.canChange || b.canCancel) && (
            <div className="mt-6 flex flex-wrap gap-3">
              {b.canChange && <Button onClick={() => { setMode("reschedule"); setActionError(null); }}><CalendarClock className="size-4" />Remarcar</Button>}
              {b.canCancel && <Button variant="danger" onClick={() => setConfirmCancel(true)}><XCircle className="size-4" />Cancelar agendamento</Button>}
            </div>
          )}
        </>
      )}

      {mode === "reschedule" && (
        <section className="mt-8">
          <h2 className="font-serif text-2xl">Escolha o novo horário</h2>
          <p className="mt-1 text-sm text-ink-muted">O horário atual continua reservado até você confirmar a troca.</p>
          <div className="mt-6">
            <DateTimePicker query={{ serviceIds: b.serviceIds ?? [], professionalId: b.professional.id, removal: false }} date={date} time={time} duration={duration}
              onDate={(d) => { setDate(d); setTime(null); }} onTime={setTime} />
          </div>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button onClick={() => run("reschedule")} loading={busy} disabled={!date || !time}>Confirmar novo horário</Button>
            <Button variant="ghost" onClick={() => setMode("view")} disabled={busy}>Voltar</Button>
          </div>
        </section>
      )}

      <div className="mt-10 flex flex-col items-start gap-2 text-sm">
        <ButtonLink href={contact} variant="link"><MessageCircle className="size-4" />Falar com a Olívia</ButtonLink>
        <Link href="/" className="min-h-11 text-ink-muted hover:text-ink">Voltar ao início</Link>
      </div>

      <Modal open={confirmCancel} onClose={() => setConfirmCancel(false)} title="Cancelar este agendamento?"
        description={b.depositStatus === "confirmado" ? "Pelas políticas do estúdio, o sinal pago não é reembolsado em caso de desistência." : "O horário será liberado para outras clientes."}
        footer={<>
          <Button variant="ghost" onClick={() => setConfirmCancel(false)} disabled={busy}>Manter</Button>
          <Button variant="danger" onClick={() => run("cancel")} loading={busy}>Sim, cancelar</Button>
        </>}>
        <p className="text-sm text-ink-muted">Essa ação não pode ser desfeita pelo site.</p>
      </Modal>
    </div>
  );
}
