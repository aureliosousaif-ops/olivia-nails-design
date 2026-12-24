"use client";

import { useEffect, useState } from "react";
import { Clock, Moon, Sun, Sunrise } from "lucide-react";
import { Calendar, formatLongDate } from "@/components/ui/calendar";
import { Alert, EmptyState, Skeleton } from "@/components/ui/primitives";
import { api, errorMessage } from "@/lib/api";
import { cn } from "@/lib/cn";
import { formatDuration, toISODate } from "@/lib/format";
import type { Slot } from "@/lib/types";

type Query = { serviceIds: number[]; professionalId: number | null; removal: boolean };

function qs(q: Query, extra: Record<string, string>) {
  const p = new URLSearchParams({ services: q.serviceIds.join(","), ...extra });
  if (q.professionalId) p.set("professional", String(q.professionalId));
  if (q.removal) p.set("removal", "1");
  return p.toString();
}

/**
 * Dias e horários livres vindos da API. O resultado fica guardado com a "chave" da
 * consulta: enquanto a chave atual não tem resposta, o estado é "carregando".
 */
export function useAvailability(q: Query, date: Date | null, refresh = 0) {
  const [month, setMonth] = useState(() => new Date());
  const enabled = q.serviceIds.length > 0;
  const monthKey = `${month.getFullYear()}-${String(month.getMonth() + 1).padStart(2, "0")}`;
  const daysKey = enabled ? `${qs(q, { month: monthKey })}#${refresh}` : "";
  const slotsKey = enabled && date ? `${qs(q, { date: toISODate(date) })}#${refresh}` : "";

  const [days, setDays] = useState<{ key: string; list: Set<string>; error?: string }>({ key: "", list: new Set() });
  const [slots, setSlots] = useState<{ key: string; list: Slot[]; error?: string }>({ key: "", list: [] });

  useEffect(() => {
    if (!daysKey) return;
    const ctrl = new AbortController();
    api<{ days: string[] }>(`/public/availability/days?${daysKey.split("#")[0]}`, { signal: ctrl.signal })
      .then((r) => setDays({ key: daysKey, list: new Set(r.days) }))
      .catch((e) => ctrl.signal.aborted || setDays({ key: daysKey, list: new Set(), error: errorMessage(e) }));
    return () => ctrl.abort();
  }, [daysKey]);

  useEffect(() => {
    if (!slotsKey) return;
    const ctrl = new AbortController();
    api<{ slots: Slot[] }>(`/public/availability/slots?${slotsKey.split("#")[0]}`, { signal: ctrl.signal })
      .then((r) => setSlots({ key: slotsKey, list: r.slots }))
      .catch((e) => ctrl.signal.aborted || setSlots({ key: slotsKey, list: [], error: errorMessage(e) }));
    return () => ctrl.abort();
  }, [slotsKey]);

  return {
    setMonth,
    days: days.key === daysKey ? days.list : null,
    daysError: days.key === daysKey ? days.error : undefined,
    slots: slots.key === slotsKey ? slots.list : null,
    slotsError: slots.key === slotsKey ? slots.error : undefined,
  };
}

/** Calendário + horários agrupados por período. */
export function DateTimePicker({
  query,
  date,
  time,
  onDate,
  onTime,
  duration,
  refresh,
  showTimeError,
}: {
  query: Query;
  date: Date | null;
  time: string | null;
  onDate: (d: Date) => void;
  onTime: (t: string) => void;
  duration: number;
  refresh?: number;
  showTimeError?: boolean;
}) {
  const { setMonth, days, daysError, slots, slotsError } = useAvailability(query, date, refresh);
  const list = slots ?? [];
  const groups = [
    { label: "Manhã", icon: Sunrise, list: list.filter((s) => s.time < "12:00") },
    { label: "Tarde", icon: Sun, list: list.filter((s) => s.time >= "12:00" && s.time < "18:00") },
    { label: "Noite", icon: Moon, list: list.filter((s) => s.time >= "18:00") },
  ];

  return (
    <div className="grid gap-8 md:grid-cols-2 md:gap-10">
      <div className="rounded-[var(--radius-card)] border border-line bg-porcelain p-5 md:p-6">
        <Calendar initialMonth={new Date()} selected={date} onSelect={onDate} onMonthChange={setMonth} busy={days === null} isDisabled={(d) => !days?.has(toISODate(d))} />
        {daysError && <Alert tone="danger" className="mt-4">{daysError}</Alert>}
        {days !== null && days.size === 0 && !daysError && <p className="mt-4 text-sm text-ink-soft">Sem horários livres neste mês. Veja o próximo mês.</p>}
      </div>
      <div aria-live="polite">
        {!date ? (
          <EmptyState icon={Clock} title="Escolha um dia" text={`Os horários livres aparecem aqui, já considerando a duração de ${formatDuration(duration)}.`} />
        ) : (
          <>
            <p className="text-[15px] font-semibold first-letter:uppercase">{formatLongDate(date)}</p>
            <p className="text-sm text-ink-muted">Horários que comportam {formatDuration(duration)}</p>
            {showTimeError && !time && <Alert tone="danger" className="mt-4">Escolha um horário.</Alert>}
            {slotsError && <Alert tone="danger" className="mt-4">{slotsError}</Alert>}
            {slots === null ? (
              <div className="mt-5 grid grid-cols-3 gap-2" aria-label="Carregando horários">
                {Array.from({ length: 9 }, (_, i) => <Skeleton key={i} className="h-11 rounded-full" />)}
              </div>
            ) : (
              <div className="mt-5 space-y-6">
                {groups.map((g) => (
                  <div key={g.label}>
                    <p className="mb-2.5 flex items-center gap-2 text-sm font-semibold text-ink-muted"><g.icon className="size-4" />{g.label}</p>
                    {g.list.some((s) => s.available) ? (
                      <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-3 xl:grid-cols-4">
                        {g.list.map((s) => (
                          <button key={s.time} disabled={!s.available} aria-pressed={time === s.time} onClick={() => onTime(s.time)}
                            className={cn("num h-11 rounded-full border text-[15px] font-semibold transition-colors", time === s.time ? "border-plum bg-plum text-pearl" : "border-line bg-porcelain hover:border-plum disabled:border-transparent disabled:bg-transparent disabled:font-normal disabled:text-ink-soft/60 disabled:line-through")}>
                            {s.time}
                          </button>
                        ))}
                      </div>
                    ) : (
                      <p className="text-sm text-ink-soft">Sem horários neste período.</p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
