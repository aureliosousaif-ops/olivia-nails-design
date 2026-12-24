"use client";

import { useState } from "react";
import { Ban, CalendarClock, Check, CheckCheck, MessageCircle, UserX } from "lucide-react";
import { Button, ButtonLink } from "@/components/ui/button";
import { Alert, Check as CheckBox, Field, Modal, Select, Skeleton, StatusBadge, TextArea } from "@/components/ui/primitives";
import { useToast } from "@/components/ui/toast";
import { api, errorMessage } from "@/lib/api";
import { cn } from "@/lib/cn";
import { formatDateBR, formatDateTimeBR, formatDuration, formatPrice, paymentMethods, toISODate, whatsappUrl } from "@/lib/format";
import { useApi } from "@/lib/use-api";
import type { PanelAppointment, Professional, Service, Slot } from "@/lib/types";

const KIND: Record<string, string> = { sinal: "Sinal", restante: "Atendimento", avulso: "Avulso", estorno: "Estorno" };
const PAY_STATUS: Record<string, "pendente" | "pago" | "retido" | "estornado"> = { pendente: "pendente", confirmado: "pago", retido: "retido", estornado: "estornado" };

/** Grade de horários do painel (sem antecedência mínima). */
function PanelSlots({ serviceIds, professionalId, date, exclude, removal, value, onChange }: { serviceIds: number[]; professionalId?: number | null; date: string; exclude?: number; removal?: boolean; value: string; onChange: (t: string) => void }) {
  const q = new URLSearchParams({ services: serviceIds.join(","), date });
  if (removal) q.set("removal", "1");
  if (professionalId) q.set("professional", String(professionalId));
  if (exclude) q.set("exclude", String(exclude));
  const { data, error, loading } = useApi<{ slots: Slot[] }>(serviceIds.length && date ? `/admin/slots?${q}` : null);
  if (!serviceIds.length || !date) return <p className="text-sm text-ink-soft">Escolha serviço e data para ver os horários livres.</p>;
  if (loading) return <Skeleton className="h-24 w-full" />;
  if (error) return <Alert tone="danger">{error}</Alert>;
  const free = (data?.slots ?? []).filter((s) => s.available);
  if (!free.length) return <p className="text-sm text-ink-soft">Sem horários livres neste dia.</p>;
  return (
    <div role="radiogroup" aria-label="Horários livres" className="grid grid-cols-4 gap-2 sm:grid-cols-6">
      {free.map((s) => (
        <button key={s.time} type="button" role="radio" aria-checked={value === s.time} onClick={() => onChange(s.time)}
          className={cn("num h-10 rounded-full border text-sm font-semibold", value === s.time ? "border-plum bg-plum text-pearl" : "border-line bg-porcelain hover:border-plum")}>{s.time}</button>
      ))}
    </div>
  );
}

export function NewAppointmentModal({ open, onClose, onCreated, defaultDate }: { open: boolean; onClose: () => void; onCreated: (a: PanelAppointment) => void; defaultDate?: string }) {
  const toast = useToast();
  const { data: services } = useApi<Service[]>(open ? "/admin/services" : null);
  const { data: pros } = useApi<Professional[]>(open ? "/admin/professionals" : null);
  const blank = { name: "", phone: "", email: "", serviceIds: [] as number[], professionalId: "" as string, date: defaultDate ?? toISODate(new Date()), time: "", notes: "", needsRemoval: false, depositPaid: false };
  const [f, setF] = useState(blank);
  const [error, setError] = useState<string | null>(null);
  const [fields, setFields] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const active = (services ?? []).filter((s) => s.active !== false && !s.isRemoval);
  const set = (patch: Partial<typeof f>) => setF((x) => ({ ...x, ...patch }));

  const close = () => {
    setF(blank);
    setError(null);
    setFields({});
    onClose();
  };
  const save = async () => {
    setSaving(true);
    setError(null);
    try {
      const a = await api<PanelAppointment>("/admin/appointments", {
        method: "POST",
        body: { ...f, professionalId: f.professionalId ? Number(f.professionalId) : null },
      });
      toast({ title: "Agendamento criado", text: `${a.client.name} · ${formatDateBR(a.date)} às ${a.start}` });
      onCreated(a);
      close();
    } catch (e) {
      setError(errorMessage(e));
      setFields((e as { fields?: Record<string, string> }).fields ?? {});
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open={open} onClose={close} title="Novo agendamento" description="Para clientes que marcaram pelo WhatsApp ou pessoalmente." wide
      footer={<><Button variant="ghost" onClick={close} disabled={saving}>Cancelar</Button><Button onClick={save} loading={saving} disabled={!f.name || !f.phone || !f.serviceIds.length || !f.time}>Criar agendamento</Button></>}>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Nome da cliente" value={f.name} maxLength={120} onChange={(e) => set({ name: e.target.value })} error={fields.name} />
        <Field label="WhatsApp" inputMode="tel" placeholder="(00) 00000-0000" value={f.phone} onChange={(e) => set({ phone: e.target.value })} error={fields.phone} hint="Se já for cliente, o cadastro é reaproveitado." />
        <fieldset className="sm:col-span-2">
          <legend className="mb-2 text-sm font-semibold">Serviços</legend>
          {!services ? <Skeleton className="h-10 w-full" /> : (
            <div className="flex flex-wrap gap-2">
              {active.map((s) => {
                const on = f.serviceIds.includes(s.id);
                return (
                  <button key={s.id} type="button" aria-pressed={on} onClick={() => set({ serviceIds: on ? f.serviceIds.filter((x) => x !== s.id) : [...f.serviceIds, s.id], time: "" })}
                    className={cn("min-h-10 rounded-full border px-3.5 text-sm", on ? "border-plum bg-plum text-pearl" : "border-line bg-porcelain hover:border-ink/40")}>
                    {s.name} <span className="num opacity-70">· {formatDuration(s.duration)}</span>
                  </button>
                );
              })}
            </div>
          )}
        </fieldset>
        {(pros?.length ?? 0) > 1 && (
          <Select label="Profissional" value={f.professionalId} onChange={(e) => set({ professionalId: e.target.value, time: "" })}>
            <option value="">Quem realiza os serviços</option>
            {pros!.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </Select>
        )}
        <Field label="Data" type="date" value={f.date} onChange={(e) => set({ date: e.target.value, time: "" })} />
        <div className="sm:col-span-2">
          <p className="mb-2 text-sm font-semibold">Horário</p>
          <PanelSlots serviceIds={f.serviceIds} professionalId={f.professionalId ? Number(f.professionalId) : null} date={f.date} removal={f.needsRemoval} value={f.time} onChange={(t) => set({ time: t })} />
        </div>
        <Field label="E-mail" type="email" optional value={f.email} onChange={(e) => set({ email: e.target.value })} />
        <div className="space-y-1 self-end">
          <CheckBox label="Remover aplicação anterior" checked={f.needsRemoval} onChange={(e) => set({ needsRemoval: e.target.checked, time: "" })} />
          <CheckBox label="Sinal já pago (confirmar agora)" checked={f.depositPaid} onChange={(e) => set({ depositPaid: e.target.checked })} />
        </div>
        <TextArea label="Observações da cliente" optional className="sm:col-span-2" value={f.notes} maxLength={1000} onChange={(e) => set({ notes: e.target.value })} />
      </div>
      {error && <Alert tone="danger" className="mt-5">{error}</Alert>}
    </Modal>
  );
}

type Mode = "view" | "deposit" | "complete" | "reschedule" | "cancel";

export function AppointmentDetail({ appointment, onClose, onChanged }: { appointment: PanelAppointment | null; onClose: () => void; onChanged: (a: PanelAppointment) => void }) {
  const toast = useToast();
  const [mode, setMode] = useState<Mode>("view");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [method, setMethod] = useState("pix");
  const [fee, setFee] = useState("");
  const [amount, setAmount] = useState("");
  const [reason, setReason] = useState("");
  const [refund, setRefund] = useState(false);
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [notes, setNotes] = useState<string | null>(null);
  const a = appointment;

  const reset = () => {
    setMode("view");
    setError(null);
    setFee("");
    setAmount("");
    setReason("");
    setRefund(false);
    setDate("");
    setTime("");
    setNotes(null);
  };
  const close = () => {
    reset();
    onClose();
  };
  const act = async (path: string, body: Record<string, unknown>, done: string) => {
    if (!a) return;
    setBusy(true);
    setError(null);
    try {
      const updated = await api<PanelAppointment>(`/admin/appointments/${a.id}/${path}`, { method: "POST", body });
      toast({ title: done, text: `${updated.client.name} · ${updated.code}` });
      onChanged(updated);
      reset();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  if (!a) return <Modal open={false} onClose={close} title=""><span /></Modal>;
  const isActive = a.status === "aguardando" || a.status === "confirmado";
  const paidDeposit = a.payments.filter((p) => p.kind === "sinal" && p.status === "confirmado").reduce((s, p) => s + p.amount, 0);

  const footer = {
    view: (
      <div className="flex w-full flex-wrap justify-end gap-2">
        {a.status === "aguardando" && <Button onClick={() => setMode("deposit")}><Check className="size-4" />Confirmar sinal</Button>}
        {a.status === "expirado" && <Button variant="secondary" onClick={() => setMode("deposit")}><Check className="size-4" />Sinal chegou depois</Button>}
        {a.status === "confirmado" && <Button onClick={() => setMode("complete")}><CheckCheck className="size-4" />Concluir</Button>}
        {a.status === "confirmado" && <Button variant="secondary" onClick={() => act("no-show", {}, "Falta registrada")} loading={busy}><UserX className="size-4" />Falta</Button>}
        {isActive && <Button variant="secondary" onClick={() => { setMode("reschedule"); setDate(a.date); }}><CalendarClock className="size-4" />Remarcar</Button>}
        {isActive && <Button variant="danger" onClick={() => setMode("cancel")}><Ban className="size-4" />Cancelar</Button>}
      </div>
    ),
    deposit: <><Button variant="ghost" onClick={reset}>Voltar</Button><Button onClick={() => act("confirm-deposit", { method }, "Sinal confirmado")} loading={busy}>Confirmar recebimento</Button></>,
    complete: <><Button variant="ghost" onClick={reset}>Voltar</Button><Button onClick={() => act("complete", { method, ...(fee ? { fee } : {}), ...(amount ? { amount } : {}) }, "Atendimento concluído")} loading={busy}>Concluir atendimento</Button></>,
    reschedule: <><Button variant="ghost" onClick={reset}>Voltar</Button><Button onClick={() => act("reschedule", { date, time }, "Agendamento remarcado")} loading={busy} disabled={!date || !time}>Salvar novo horário</Button></>,
    cancel: <><Button variant="ghost" onClick={reset}>Voltar</Button><Button variant="danger" onClick={() => act("cancel", { reason, refundDeposit: refund }, "Agendamento cancelado")} loading={busy}>Cancelar agendamento</Button></>,
  }[mode];

  return (
    <Modal open onClose={close} title={`${a.client.name}`} description={`${a.code} · ${formatDateBR(a.date)} · ${a.start}–${a.end} · ${a.professional.name}`} wide footer={footer}>
      <div className="flex flex-wrap items-center gap-3">
        <StatusBadge status={a.status} />
        <span className="text-sm text-ink-muted">{a.source === "site" ? "Pedido pelo site" : "Criado no painel"}{a.rescheduleCount ? ` · remarcado ${a.rescheduleCount}x` : ""}</span>
        {a.depositDueAt && a.status === "aguardando" && <span className="text-sm text-warning">Sinal até {formatDateTimeBR(a.depositDueAt)}</span>}
      </div>

      {mode === "view" && (
        <div className="mt-5 grid gap-5 md:grid-cols-2">
          <div>
            <p className="eyebrow text-ink-muted">Serviços</p>
            <ul className="mt-2 space-y-1.5 text-sm">
              {a.services.map((s, i) => <li key={i} className="flex justify-between gap-3"><span>{s.name} <span className="text-ink-soft">· {formatDuration(s.duration)}</span></span><span className="num">{formatPrice(s.price)}</span></li>)}
              <li className="flex justify-between gap-3 border-t border-line pt-1.5 font-semibold"><span>Total{a.priceFrom && " (a partir de)"}</span><span className="num">{formatPrice(a.total)}</span></li>
            </ul>
            {a.needsRemoval && <p className="mt-2 text-sm text-warning">Inclui remoção de aplicação anterior.</p>}
            {a.clientNotes && <p className="mt-3 rounded-lg bg-mist p-3 text-sm text-ink-muted">“{a.clientNotes}”</p>}
          </div>
          <div>
            <p className="eyebrow text-ink-muted">Cliente</p>
            <p className="num mt-2 text-sm">{a.client.phone}{a.client.email && <span className="text-ink-muted"> · {a.client.email}</span>}</p>
            <ButtonLink href={whatsappUrl(a.client.phone)} variant="link" size="sm" className="mt-1"><MessageCircle className="size-4" />Abrir WhatsApp</ButtonLink>
            <p className="eyebrow mt-4 text-ink-muted">Pagamentos</p>
            {a.payments.length === 0 ? <p className="mt-2 text-sm text-ink-soft">Nenhum registro.</p> : (
              <ul className="mt-2 space-y-1.5 text-sm">
                {a.payments.map((p) => <li key={p.id} className="flex items-center justify-between gap-3"><span>{KIND[p.kind] ?? p.kind} · {paymentMethods.find((m) => m.value === p.method)?.label}</span><span className="flex items-center gap-2"><span className="num">{formatPrice(p.amount)}</span><StatusBadge status={PAY_STATUS[p.status] ?? "pendente"} /></span></li>)}
              </ul>
            )}
          </div>
          <div className="md:col-span-2">
            <TextArea label="Anotações internas" optional value={notes ?? a.internalNotes} maxLength={2000} onChange={(e) => setNotes(e.target.value)} hint="Visível só para a equipe." />
            {notes !== null && notes !== a.internalNotes && <Button size="sm" variant="secondary" className="mt-2" loading={busy} onClick={() => act("notes", { internalNotes: notes }, "Anotação salva")}>Salvar anotação</Button>}
          </div>
        </div>
      )}

      {mode === "deposit" && (
        <div className="mt-5 grid max-w-sm gap-4">
          <Select label="Forma de pagamento do sinal" value={method} onChange={(e) => setMethod(e.target.value)}>{paymentMethods.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}</Select>
          <p className="text-sm text-ink-muted">Sinal de {formatPrice(a.deposit)}. Confirme só depois de ver o comprovante.</p>
        </div>
      )}
      {mode === "complete" && (
        <div className="mt-5 grid gap-4 sm:grid-cols-3">
          <Select label="Forma de pagamento" value={method} onChange={(e) => setMethod(e.target.value)}>{paymentMethods.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}</Select>
          <Field label="Valor recebido" inputMode="decimal" optional placeholder={String(Math.max(a.total - paidDeposit, 0))} value={amount} onChange={(e) => setAmount(e.target.value.replace(",", "."))} hint={`Padrão: total − sinal (${formatPrice(Math.max(a.total - paidDeposit, 0))})`} />
          <Field label="Taxa da maquininha" inputMode="decimal" optional placeholder="0,00" value={fee} onChange={(e) => setFee(e.target.value.replace(",", "."))} />
        </div>
      )}
      {mode === "reschedule" && (
        <div className="mt-5 grid gap-4">
          <Field label="Nova data" type="date" value={date} onChange={(e) => { setDate(e.target.value); setTime(""); }} className="max-w-xs" />
          <PanelSlots serviceIds={a.serviceIds} professionalId={a.professional.id} date={date} exclude={a.id} value={time} onChange={setTime} />
        </div>
      )}
      {mode === "cancel" && (
        <div className="mt-5 grid gap-4">
          <TextArea label="Motivo" optional value={reason} maxLength={300} onChange={(e) => setReason(e.target.value)} />
          {paidDeposit > 0 && <CheckBox label="Devolver o sinal (cancelamento pelo estúdio)" hint="Pela política, desistência da cliente não tem reembolso." checked={refund} onChange={(e) => setRefund(e.target.checked)} />}
        </div>
      )}
      {error && <Alert tone="danger" className="mt-5">{error}</Alert>}
    </Modal>
  );
}
