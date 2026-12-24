"use client";

import { useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/cn";

const WEEK = ["D", "S", "T", "Q", "Q", "S", "S"];
const WEEK_FULL = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];
export const MONTHS = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];

export const sameDay = (a?: Date | null, b?: Date | null) =>
  !!a && !!b && a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

export function formatLongDate(d: Date) {
  return `${WEEK_FULL[d.getDay()]}, ${d.getDate()} de ${MONTHS[d.getMonth()]}`;
}

/** Calendário mensal acessível: setas movem o foco entre os dias. */
export function Calendar({ initialMonth, selected, onSelect, isDisabled, onMonthChange, busy }: { initialMonth: Date; selected?: Date | null; onSelect: (d: Date) => void; isDisabled: (d: Date) => boolean; onMonthChange?: (month: Date) => void; busy?: boolean }) {
  const [month, setMonth] = useState(new Date(initialMonth.getFullYear(), initialMonth.getMonth(), 1));
  const grid = useRef<HTMLDivElement>(null);
  const first = month.getDay();
  const days = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const cells: (Date | null)[] = [...Array(first).fill(null), ...Array.from({ length: days }, (_, i) => new Date(month.getFullYear(), month.getMonth(), i + 1))];

  const move = (delta: number) => {
    const m = new Date(month.getFullYear(), month.getMonth() + delta, 1);
    setMonth(m);
    onMonthChange?.(m);
  };
  const onKey = (e: React.KeyboardEvent, day: number) => {
    const map: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
    if (!(e.key in map)) return;
    e.preventDefault();
    const target = grid.current?.querySelector<HTMLButtonElement>(`[data-day="${day + map[e.key]}"]`);
    target?.focus();
  };

  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <p className="font-serif text-xl capitalize" aria-live="polite">
          {MONTHS[month.getMonth()]} <span className="text-ink-muted">{month.getFullYear()}</span>
        </p>
        <div className="flex gap-1">
          <button onClick={() => move(-1)} aria-label="Mês anterior" className="grid size-11 place-items-center rounded-full hover:bg-ink/5">
            <ChevronLeft className="size-5" />
          </button>
          <button onClick={() => move(1)} aria-label="Próximo mês" className="grid size-11 place-items-center rounded-full hover:bg-ink/5">
            <ChevronRight className="size-5" />
          </button>
        </div>
      </div>
      <div className="grid grid-cols-7 text-center text-xs font-semibold text-ink-soft" aria-hidden>
        {WEEK.map((w, i) => (
          <span key={i} className="pb-2">
            {w}
          </span>
        ))}
      </div>
      <div ref={grid} role="grid" aria-busy={busy || undefined} className={cn("grid grid-cols-7 gap-y-1 transition-opacity", busy && "pointer-events-none opacity-50")}>
        {cells.map((d, i) =>
          d ? (
            <div key={i} className="flex justify-center">
              <button
                data-day={d.getDate()}
                disabled={isDisabled(d)}
                onClick={() => onSelect(d)}
                onKeyDown={(e) => onKey(e, d.getDate())}
                aria-pressed={sameDay(d, selected)}
                aria-label={`${formatLongDate(d)}${isDisabled(d) ? ", sem horários" : ""}`}
                className={cn(
                  "num relative grid h-12 w-11 place-items-center text-[15px] font-semibold transition-colors",
                  "almond",
                  sameDay(d, selected)
                    ? "bg-plum text-pearl"
                    : "text-ink hover:bg-lavender disabled:font-normal disabled:text-ink-soft/60 disabled:line-through disabled:hover:bg-transparent",
                )}
              >
                {d.getDate()}
                {!isDisabled(d) && !sameDay(d, selected) && <span className="absolute bottom-1.5 size-1 rounded-full bg-gold" aria-hidden />}
              </button>
            </div>
          ) : (
            <span key={i} />
          ),
        )}
      </div>
      <div className="mt-4 flex flex-wrap gap-4 text-xs text-ink-muted">
        <span className="flex items-center gap-1.5"><span className="size-1.5 rounded-full bg-gold" /> com horários</span>
        <span className="flex items-center gap-1.5"><span className="line-through">12</span> sem horários</span>
      </div>
    </div>
  );
}
