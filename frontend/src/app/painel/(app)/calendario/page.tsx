"use client";

import { useState, useSyncExternalStore } from "react";
import { ChevronLeft, ChevronRight, Lock, Plus } from "lucide-react";
import { AppointmentDetail, NewAppointmentModal } from "@/components/admin/appointments";
import { PageHeader, Panel } from "@/components/admin/kit";
import { useMe } from "@/components/admin/session";
import { Button } from "@/components/ui/button";
import { Alert, Field, Modal, Select, Skeleton, StatusBadge } from "@/components/ui/primitives";
import { useToast } from "@/components/ui/toast";
import { api, errorMessage } from "@/lib/api";
import { cn } from "@/lib/cn";
import { parseISODate, toISODate } from "@/lib/format";
import { useApi } from "@/lib/use-api";
import type { PanelAppointment, Professional } from "@/lib/types";

type Block = { id: number; professionalId: number; date: string; start: string; end: string; reason: string; recurrence: "none" | "daily" | "weekly" };
type CalendarData = { days: { date: string; professionalId: number; hours: [string, string][] }[]; blocks: Block[]; appointments: PanelAppointment[] };

const HOUR = 56; // px por hora
const WEEKDAYS = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"];
const toMin = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3));
const tone: Record<string, string> = {
  confirmado: "border-l-success bg-success-bg/70",
  aguardando: "border-l-warning bg-warning-bg/80",
  concluido: "border-l-plum bg-lavender",
  faltou: "border-l-danger bg-danger-bg/50",
};
const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const mondayOf = (d: Date) => addDays(d, -((d.getDay() + 6) % 7));
const RECURRENCE: Record<string, string> = { daily: "todos os dias", weekly: "toda semana" };

export default function CalendarPage() {
  const me = useMe();
  const toast = useToast();
  const isMobile = useSyncExternalStore(
    (cb) => { const m = matchMedia("(max-width: 767px)"); m.addEventListener("change", cb); return () => m.removeEventListener("change", cb); },
    () => matchMedia("(max-width: 767px)").matches,
    () => false,
  );
  const [chosen, setView] = useState<"dia" | "semana" | "mes" | null>(null);
  const view = chosen ?? (isMobile ? "dia" : "semana");
  const [anchor, setAnchor] = useState(() => new Date());
  const [open, setOpen] = useState<PanelAppointment | null>(null);
  const [creating, setCreating] = useState(false);
  const [blockOpen, setBlockOpen] = useState(false);
  const [removing, setRemoving] = useState<Block | null>(null);
  const [busy, setBusy] = useState(false);

  const week0 = mondayOf(anchor);
  const monthStart = new Date(anchor.getFullYear(), anchor.getMonth(), 1);
  const monthEnd = new Date(anchor.getFullYear(), anchor.getMonth() + 1, 0);
  const [from, to] = view === "mes" ? [monthStart, monthEnd] : [week0, addDays(week0, 6)];
  const { data, error, reload } = useApi<CalendarData>(`/admin/calendar?from=${toISODate(from)}&to=${toISODate(to)}`);
  const { data: pros } = useApi<Professional[]>("/admin/professionals");
  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(week0, i));
  const visibleDays = view === "semana" ? weekDays : [anchor];
  const today = toISODate(new Date());

  // Faixa de horas: da abertura mais cedo ao fechamento mais tarde do período.
  const hours = (data?.days ?? []).flatMap((d) => d.hours);
  const START = hours.length ? Math.min(...hours.map((h) => Math.floor(toMin(h[0]) / 60))) : 8;
  const END = hours.length ? Math.max(...hours.map((h) => Math.ceil(toMin(h[1]) / 60))) : 20;

  const move = (dir: number) => setAnchor((a) => (view === "mes" ? new Date(a.getFullYear(), a.getMonth() + dir, 1) : addDays(a, dir * (view === "semana" ? 7 : 1))));
  const label = view === "mes"
    ? anchor.toLocaleDateString("pt-BR", { month: "long", year: "numeric" })
    : view === "semana"
      ? `${week0.toLocaleDateString("pt-BR", { day: "2-digit", month: "short" })} – ${addDays(week0, 6).toLocaleDateString("pt-BR", { day: "2-digit", month: "short", year: "numeric" })}`
      : anchor.toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" });

  const removeBlock = async () => {
    if (!removing) return;
    setBusy(true);
    try {
      await api(`/admin/blocks/${removing.id}`, { method: "DELETE" });
      toast({ title: "Bloqueio removido", text: removing.reason || "Horário liberado." });
      setRemoving(null);
      reload();
    } catch (e) {
      toast({ title: "Não foi possível remover", text: errorMessage(e) });
    } finally {
      setBusy(false);
    }
  };

  const Event = ({ a }: { a: PanelAppointment }) => {
    const top = ((toMin(a.start) - START * 60) / 60) * HOUR;
    const h = Math.max(((toMin(a.end) - toMin(a.start)) / 60) * HOUR, 28);
    return (
      <button onClick={() => setOpen(a)} style={{ top, height: h - 3 }} className={cn("absolute inset-x-1 overflow-hidden rounded-md border-l-[3px] px-2 py-1.5 text-left text-xs hover:shadow-[var(--shadow-lift)]", tone[a.status])}>
        <p className="num font-semibold">{a.start}</p>
        <p className="truncate font-semibold">{a.client.name}</p>
        <p className="truncate text-ink-muted">{a.services.map((s) => s.name).join(" + ")}</p>
      </button>
    );
  };

  return (
    <>
      <PageHeader title="Calendário" description={label[0]?.toUpperCase() + label.slice(1)}
        actions={<><Button variant="secondary" onClick={() => setBlockOpen(true)}><Lock className="size-4" />Bloquear horário</Button><Button onClick={() => setCreating(true)}><Plus className="size-4" />Agendamento</Button></>} />

      <Panel padded={false}>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3">
          <div className="flex items-center gap-1">
            <button onClick={() => move(-1)} aria-label="Período anterior" className="grid size-10 place-items-center rounded-full hover:bg-ink/5"><ChevronLeft className="size-5" /></button>
            <button onClick={() => move(1)} aria-label="Próximo período" className="grid size-10 place-items-center rounded-full hover:bg-ink/5"><ChevronRight className="size-5" /></button>
            <Button size="sm" variant="ghost" onClick={() => setAnchor(new Date())}>Hoje</Button>
          </div>
          <div role="tablist" aria-label="Visualização" className="flex rounded-full bg-mist p-1">
            {(["dia", "semana", "mes"] as const).map((v) => (
              <button key={v} role="tab" aria-selected={view === v} onClick={() => setView(v)} className={cn("h-8 rounded-full px-4 text-sm font-semibold capitalize", view === v ? "bg-porcelain shadow-[var(--shadow-soft)]" : "text-ink-muted")}>
                {v === "mes" ? "Mês" : v}
              </button>
            ))}
          </div>
        </div>

        {error && <div className="p-4"><Alert tone="danger">{error}</Alert></div>}
        {!data && !error ? <div className="p-4"><Skeleton className="h-[480px] w-full" /></div> : data && (view === "mes" ? (
          <div className="grid grid-cols-7 text-sm">
            {WEEKDAYS.map((d) => <div key={d} className="border-b border-line px-3 py-2 text-xs font-semibold text-ink-soft">{d}</div>)}
            {Array.from({ length: (monthStart.getDay() + 6) % 7 }, (_, i) => <div key={`e${i}`} className="min-h-20 border-r border-b border-line bg-mist/60 md:min-h-24" />)}
            {Array.from({ length: monthEnd.getDate() }, (_, i) => {
              const d = new Date(anchor.getFullYear(), anchor.getMonth(), i + 1);
              const iso = toISODate(d);
              const count = data.appointments.filter((a) => a.date === iso).length;
              const closed = data.days.filter((x) => x.date === iso).every((x) => !x.hours.length);
              return (
                <button key={iso} onClick={() => { setAnchor(d); setView("dia"); }} className={cn("min-h-20 border-r border-b border-line p-2 text-left hover:bg-lavender/40 md:min-h-24", closed && "bg-mist/60")}>
                  <span className={cn("num text-xs font-semibold", iso === today && "rounded-full bg-plum px-1.5 py-0.5 text-pearl")}>{i + 1}</span>
                  {count > 0 && <p className="mt-2 hidden rounded bg-lavender px-1.5 py-0.5 text-[11px] text-plum md:block">{count} atend.</p>}
                  {count > 0 && <span className="mt-2 block size-1.5 rounded-full bg-plum md:hidden" />}
                  {closed && <p className="mt-2 hidden text-[11px] text-ink-soft md:block">Fechado</p>}
                </button>
              );
            })}
          </div>
        ) : (
          <>
            {view === "dia" && (
              <div className="flex gap-2 overflow-x-auto border-b border-line px-4 py-3 [scrollbar-width:none]">
                {weekDays.map((d, i) => (
                  <button key={i} onClick={() => setAnchor(d)} aria-pressed={toISODate(d) === toISODate(anchor)} className={cn("almond grid h-14 w-12 shrink-0 place-items-center text-xs font-semibold leading-tight", toISODate(d) === toISODate(anchor) ? "bg-plum text-pearl" : "bg-mist text-ink")}>
                    <span className="text-center">{WEEKDAYS[i]}<br /><span className="num text-base">{String(d.getDate()).padStart(2, "0")}</span></span>
                  </button>
                ))}
              </div>
            )}
            <div className="overflow-x-auto">
              <div className={cn("grid", view === "semana" ? "min-w-[860px] grid-cols-[56px_repeat(7,1fr)]" : "grid-cols-[56px_1fr]")}>
                <div />
                {visibleDays.map((d) => (
                  <div key={toISODate(d)} className={cn("border-b border-l border-line px-2 py-2.5 text-center text-sm font-semibold", toISODate(d) === today && "text-plum")}>
                    {WEEKDAYS[(d.getDay() + 6) % 7]} {String(d.getDate()).padStart(2, "0")}
                  </div>
                ))}
                <div className="relative" style={{ height: (END - START) * HOUR }}>
                  {Array.from({ length: END - START }, (_, i) => <span key={i} className="num absolute right-2 -translate-y-2 text-[11px] text-ink-soft" style={{ top: i * HOUR }}>{String(START + i).padStart(2, "0")}h</span>)}
                </div>
                {visibleDays.map((d) => {
                  const iso = toISODate(d);
                  const dayHours = data.days.filter((x) => x.date === iso).flatMap((x) => x.hours);
                  return (
                    <div key={iso} className="relative border-l border-line" style={{ height: (END - START) * HOUR, backgroundImage: `repeating-linear-gradient(to bottom, var(--color-line) 0 1px, transparent 1px ${HOUR}px)` }}>
                      {!dayHours.length && <div className="absolute inset-0 grid place-items-center bg-[repeating-linear-gradient(135deg,transparent,transparent_6px,rgb(46_31_49/.05)_6px,rgb(46_31_49/.05)_12px)] text-xs font-semibold text-ink-soft">Sem atendimento</div>}
                      {data.blocks.filter((b) => b.date === iso).map((b) => {
                        const s = Math.max(toMin(b.start), START * 60);
                        const e = Math.min(toMin(b.end), END * 60);
                        if (e <= s) return null;
                        return (
                          <button key={`${b.id}-${iso}`} onClick={() => setRemoving(b)} className="absolute inset-x-1 overflow-hidden rounded-md bg-[repeating-linear-gradient(135deg,var(--color-mist),var(--color-mist)_6px,var(--color-sand)_6px,var(--color-sand)_12px)] px-2 py-1 text-left text-[11px] font-semibold text-ink-muted hover:ring-1 hover:ring-ink/20" style={{ top: ((s - START * 60) / 60) * HOUR, height: ((e - s) / 60) * HOUR - 3 }}>
                            <Lock className="mr-1 inline size-3" />{b.reason || "Bloqueio"}
                          </button>
                        );
                      })}
                      {data.appointments.filter((a) => a.date === iso).map((a) => <Event key={a.id} a={a} />)}
                    </div>
                  );
                })}
              </div>
            </div>
          </>
        ))}
        <div className="flex flex-wrap gap-3 border-t border-line px-4 py-3">
          <StatusBadge status="confirmado" /><StatusBadge status="aguardando" /><StatusBadge status="concluido" />
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink-muted"><Lock className="size-3" />Bloqueio (toque para remover)</span>
        </div>
      </Panel>

      <BlockModal open={blockOpen} onClose={() => setBlockOpen(false)} professionals={pros ?? []} defaultProfessional={me.professionalId ?? pros?.[0]?.id ?? null} defaultDate={toISODate(anchor)} onSaved={() => { setBlockOpen(false); reload(); }} />

      <Modal open={!!removing} onClose={() => setRemoving(null)} title="Remover bloqueio?"
        description={removing ? `${removing.reason || "Bloqueio"} · ${parseISODate(removing.date).toLocaleDateString("pt-BR")} ${removing.start}–${removing.end}${removing.recurrence !== "none" ? ` · repete ${RECURRENCE[removing.recurrence]}` : ""}` : ""}
        footer={<><Button variant="ghost" onClick={() => setRemoving(null)} disabled={busy}>Manter</Button><Button variant="danger" onClick={removeBlock} loading={busy}>Remover</Button></>}>
        <p className="text-sm text-ink-muted">{removing?.recurrence !== "none" ? "Todas as repetições deste bloqueio serão removidas." : "O horário volta a ficar disponível para agendamento."}</p>
      </Modal>

      <AppointmentDetail appointment={open} onClose={() => setOpen(null)} onChanged={(a) => { setOpen(a); reload(); }} />
      <NewAppointmentModal open={creating} onClose={() => setCreating(false)} onCreated={() => reload()} defaultDate={toISODate(anchor)} />
    </>
  );
}

function BlockModal({ open, onClose, onSaved, professionals, defaultProfessional, defaultDate }: { open: boolean; onClose: () => void; onSaved: () => void; professionals: Professional[]; defaultProfessional: number | null; defaultDate: string }) {
  const toast = useToast();
  const [kind, setKind] = useState<"pontual" | "dia" | "periodo" | "recorrente">("pontual");
  const [f, setF] = useState({ date: "", until: "", start: "12:00", end: "13:00", reason: "", recurrence: "daily", professional: "" });
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const date = f.date || defaultDate;
  const professional = Number(f.professional || defaultProfessional || 0);
  const set = (patch: Partial<typeof f>) => setF((x) => ({ ...x, ...patch }));
  const iso = (d: string, t: string) => new Date(`${d}T${t}:00`).toISOString();

  const save = async () => {
    setSaving(true);
    setError(null);
    let body: Record<string, unknown>;
    if (kind === "dia") body = { startsAt: iso(date, "00:00"), endsAt: iso(date, "23:59") };
    else if (kind === "periodo") body = { startsAt: iso(date, "00:00"), endsAt: iso(f.until || date, "23:59") };
    else if (kind === "recorrente") body = { startsAt: iso(date, f.start), endsAt: iso(date, f.end), recurrence: f.recurrence, until: f.until || null };
    else body = { startsAt: iso(date, f.start), endsAt: iso(date, f.end) };
    try {
      await api("/admin/blocks", { method: "POST", body: { ...body, professionalId: professional, reason: f.reason.trim() } });
      toast({ title: "Bloqueio salvo", text: "O período não aparece mais para agendamento online." });
      setF({ date: "", until: "", start: "12:00", end: "13:00", reason: "", recurrence: "daily", professional: "" });
      onSaved();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Bloquear horário" description="O período deixa de aparecer para agendamento online. Agendamentos já marcados não são alterados."
      footer={<><Button variant="ghost" onClick={onClose} disabled={saving}>Cancelar</Button><Button onClick={save} loading={saving} disabled={!professional}>Salvar bloqueio</Button></>}>
      <div className="grid gap-4 sm:grid-cols-2">
        <Select label="Tipo" className="sm:col-span-2" value={kind} onChange={(e) => setKind(e.target.value as typeof kind)}>
          <option value="pontual">Horário pontual</option><option value="dia">Dia inteiro</option><option value="periodo">Período (férias)</option><option value="recorrente">Recorrente (ex.: almoço)</option>
        </Select>
        {professionals.length > 1 && (
          <Select label="Profissional" className="sm:col-span-2" value={String(professional)} onChange={(e) => set({ professional: e.target.value })}>
            {professionals.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </Select>
        )}
        <Field label={kind === "periodo" ? "De" : kind === "recorrente" ? "A partir de" : "Data"} type="date" value={date} onChange={(e) => set({ date: e.target.value })} />
        {(kind === "periodo" || kind === "recorrente") && <Field label={kind === "periodo" ? "Até" : "Repetir até"} optional={kind === "recorrente"} type="date" value={f.until} onChange={(e) => set({ until: e.target.value })} />}
        {kind === "recorrente" && (
          <Select label="Repetição" value={f.recurrence} onChange={(e) => set({ recurrence: e.target.value })}><option value="daily">Todos os dias</option><option value="weekly">Toda semana</option></Select>
        )}
        {(kind === "pontual" || kind === "recorrente") && (
          <>
            <Field label="Início" type="time" value={f.start} onChange={(e) => set({ start: e.target.value })} />
            <Field label="Fim" type="time" value={f.end} onChange={(e) => set({ end: e.target.value })} />
          </>
        )}
        <Field label="Motivo" optional placeholder="Almoço, curso, compromisso…" className="sm:col-span-2" value={f.reason} maxLength={120} onChange={(e) => set({ reason: e.target.value })} />
      </div>
      {error && <Alert tone="danger" className="mt-5">{error}</Alert>}
    </Modal>
  );
}
