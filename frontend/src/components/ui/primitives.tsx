"use client";

import { useEffect, useId, useRef, useState } from "react";
import Image from "next/image";
import { AlertCircle, AlertTriangle, CheckCircle2, ChevronDown, Info, X } from "lucide-react";
import { cn } from "@/lib/cn";
import type { Status } from "@/lib/types";

/* ---------- Badge de status ---------- */
const statusMap: Record<Status | "pendente" | "pago" | "retido" | "estornado" | "ativo" | "inativo", { label: string; cls: string }> = {
  aguardando: { label: "Aguardando sinal", cls: "bg-warning-bg text-warning" },
  pendente: { label: "Pendente", cls: "bg-warning-bg text-warning" },
  confirmado: { label: "Confirmado", cls: "bg-success-bg text-success" },
  pago: { label: "Pago", cls: "bg-success-bg text-success" },
  concluido: { label: "Concluído", cls: "bg-lavender text-plum" },
  faltou: { label: "Faltou", cls: "bg-danger-bg text-danger" },
  cancelado: { label: "Cancelado", cls: "bg-danger-bg text-danger" },
  retido: { label: "Sinal retido", cls: "bg-sand text-ink-muted" },
  estornado: { label: "Estornado", cls: "bg-sand text-ink-muted" },
  expirado: { label: "Expirado", cls: "bg-sand text-ink-muted" },
  ativo: { label: "Ativo", cls: "bg-success-bg text-success" },
  inativo: { label: "Inativo", cls: "bg-sand text-ink-muted" },
};

export function StatusBadge({ status }: { status: keyof typeof statusMap }) {
  const s = statusMap[status];
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap", s.cls)}>
      <span className="size-1.5 rounded-full bg-current" aria-hidden />
      {s.label}
    </span>
  );
}

export function Chip({ active, children, className, ...rest }: { active?: boolean; children: React.ReactNode } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      aria-pressed={active}
      className={cn(
        "h-10 shrink-0 rounded-full border px-4 text-sm font-medium whitespace-nowrap transition-colors",
        active ? "border-ink bg-ink text-pearl" : "border-line bg-porcelain text-ink hover:border-ink/40",
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  );
}

/* ---------- Campos ---------- */
type FieldProps = { label: string; hint?: string; error?: string; className?: string; optional?: boolean };

const inputCls =
  "h-12 w-full rounded-lg border bg-porcelain px-4 text-[15px] text-ink placeholder:text-ink-soft transition-colors hover:border-ink/30 disabled:bg-mist disabled:text-ink-soft";

export function Field({ label, hint, error, className, optional, ...rest }: FieldProps & React.InputHTMLAttributes<HTMLInputElement>) {
  const id = useId();
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 flex justify-between text-sm font-semibold text-ink">
        {label}
        {optional && <span className="font-normal text-ink-soft">opcional</span>}
      </label>
      <input
        id={id}
        aria-invalid={!!error || undefined}
        aria-describedby={hint || error ? `${id}-d` : undefined}
        className={cn(inputCls, error ? "border-danger" : "border-line")}
        {...rest}
      />
      {(error || hint) && (
        <p id={`${id}-d`} className={cn("mt-1.5 flex items-center gap-1.5 text-[13px]", error ? "text-danger" : "text-ink-muted")}>
          {error && <AlertCircle className="size-3.5" aria-hidden />}
          {error ?? hint}
        </p>
      )}
    </div>
  );
}

export function TextArea({ label, hint, className, optional, ...rest }: FieldProps & React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const id = useId();
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 flex justify-between text-sm font-semibold">
        {label}
        {optional && <span className="font-normal text-ink-soft">opcional</span>}
      </label>
      <textarea id={id} rows={3} className={cn(inputCls, "h-auto border-line py-3")} {...rest} />
      {hint && <p className="mt-1.5 text-[13px] text-ink-muted">{hint}</p>}
    </div>
  );
}

export function Select({ label, className, children, ...rest }: FieldProps & React.SelectHTMLAttributes<HTMLSelectElement>) {
  const id = useId();
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold">
        {label}
      </label>
      <div className="relative">
        <select id={id} className={cn(inputCls, "appearance-none border-line pr-10")} {...rest}>
          {children}
        </select>
        <ChevronDown className="pointer-events-none absolute top-1/2 right-4 size-4 -translate-y-1/2 text-ink-muted" aria-hidden />
      </div>
    </div>
  );
}

export function Check({ label, hint, ...rest }: { label: React.ReactNode; hint?: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="flex min-h-11 cursor-pointer items-start gap-3 py-2">
      <input type="checkbox" className="mt-0.5 size-5 shrink-0 accent-plum" {...rest} />
      <span className="text-[15px]">
        {label}
        {hint && <span className="mt-0.5 block text-[13px] text-ink-muted">{hint}</span>}
      </span>
    </label>
  );
}

export function Switch({ label, hint, defaultChecked, checked, onChange }: { label: string; hint?: string; defaultChecked?: boolean; checked?: boolean; onChange?: (v: boolean) => void }) {
  const [inner, setInner] = useState(!!defaultChecked);
  const on = checked ?? inner;
  return (
    <button type="button" role="switch" aria-checked={on} onClick={() => { setInner(!on); onChange?.(!on); }} className="flex min-h-11 w-full items-center justify-between gap-4 py-1 text-left text-[15px]">
      <span>{label}{hint && <span className="block text-[13px] text-ink-soft">{hint}</span>}</span>
      <span className={cn("relative h-6 w-11 shrink-0 rounded-full transition-colors", on ? "bg-plum" : "bg-line")}>
        <span className={cn("absolute top-0.5 size-5 rounded-full bg-white shadow transition-[left]", on ? "left-[22px]" : "left-0.5")} />
      </span>
    </button>
  );
}

/* ---------- Alertas ---------- */
const alertTones = {
  info: { icon: Info, cls: "bg-lavender/60 text-plum" },
  success: { icon: CheckCircle2, cls: "bg-success-bg text-success" },
  warning: { icon: AlertTriangle, cls: "bg-warning-bg text-warning" },
  danger: { icon: AlertCircle, cls: "bg-danger-bg text-danger" },
};
export function Alert({ tone = "info", title, children, className }: { tone?: keyof typeof alertTones; title?: string; children: React.ReactNode; className?: string }) {
  const T = alertTones[tone];
  return (
    <div role={tone === "danger" ? "alert" : "status"} className={cn("flex gap-3 rounded-xl p-4 text-sm", T.cls, className)}>
      <T.icon className="mt-0.5 size-[18px] shrink-0" aria-hidden />
      <div className="text-ink">
        {title && <p className="font-semibold">{title}</p>}
        <div className="text-ink-muted">{children}</div>
      </div>
    </div>
  );
}

/* ---------- Estados ---------- */
export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("animate-pulse rounded-lg bg-sand", className)} aria-hidden />;
}

export function EmptyState({ icon: Icon, title, text, action }: { icon: React.ElementType; title: string; text: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center px-6 py-14 text-center">
      <div className="almond mb-5 grid h-20 w-16 place-items-center border border-gold/60 bg-pearl">
        <Icon className="size-6 text-plum" strokeWidth={1.5} aria-hidden />
      </div>
      <p className="font-serif text-2xl">{title}</p>
      <p className="mt-2 max-w-sm text-sm text-ink-muted">{text}</p>
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}

/* ---------- Modal (dialog nativo: foco, Esc e backdrop) ---------- */
export function Modal({ open, onClose, title, description, children, footer, wide }: { open: boolean; onClose: () => void; title: string; description?: string; children: React.ReactNode; footer?: React.ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && onClose()}
      className={cn(
        "m-auto max-h-[90dvh] w-[calc(100%-2rem)] flex-col overflow-hidden rounded-2xl open:flex bg-porcelain p-0 text-ink shadow-[var(--shadow-lift)] max-md:mb-0 max-md:w-full max-md:rounded-b-none",
        wide ? "max-w-2xl" : "max-w-lg",
      )}
    >
      <div className="flex shrink-0 items-start justify-between gap-4 border-b border-line px-6 py-5">
        <div>
          <h2 className="font-serif text-2xl">{title}</h2>
          {description && <p className="mt-1 text-sm text-ink-muted">{description}</p>}
        </div>
        <button onClick={onClose} aria-label="Fechar" className="-mr-2 rounded-full p-2 text-ink-muted hover:bg-ink/5">
          <X className="size-5" />
        </button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-6 py-5">{children}</div>
      {footer && <div className="flex shrink-0 flex-wrap justify-end gap-3 border-t border-line bg-mist px-6 py-4">{footer}</div>}
    </dialog>
  );
}

/* ---------- Dropdown ---------- */
export function Dropdown({ trigger, items, align = "right", label }: { trigger: React.ReactNode; label: string; align?: "left" | "right"; items: { label: string; icon?: React.ElementType; danger?: boolean; onSelect?: () => void }[] }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const h = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const k = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", h);
    document.addEventListener("keydown", k);
    return () => {
      document.removeEventListener("mousedown", h);
      document.removeEventListener("keydown", k);
    };
  }, [open]);
  return (
    <div ref={ref} className="relative">
      <button aria-label={label} aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen(!open)} className="rounded-full">
        {trigger}
      </button>
      {open && (
        <div role="menu" className={cn("rise absolute z-40 mt-2 min-w-52 rounded-xl border border-line bg-porcelain p-1.5 shadow-[var(--shadow-lift)]", align === "right" ? "right-0" : "left-0")}>
          {items.map((it) => (
            <button
              key={it.label}
              role="menuitem"
              onClick={() => {
                setOpen(false);
                it.onSelect?.();
              }}
              className={cn("flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-sm hover:bg-mist", it.danger && "text-danger")}
            >
              {it.icon && <it.icon className="size-4" aria-hidden />}
              {it.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/* ---------- Espaço de foto ainda não fornecida ---------- */
export function PhotoSlot({ tone, label = "Foto a definir", className, almond, src, sizes = "(min-width: 768px) 33vw, 50vw" }: { tone?: string; label?: string; className?: string; almond?: boolean; src?: string | null; sizes?: string }) {
  if (src) {
    // Fotos enviadas pelo painel (servidas pelo backend em /media).
    return (
      <div style={{ backgroundColor: tone }} className={cn("relative overflow-hidden", almond ? "almond" : "rounded-[var(--radius-card)]", className)}>
        <Image src={src} alt={label} fill sizes={sizes} unoptimized className="object-cover" />
      </div>
    );
  }
  return (
    <div
      role="img"
      aria-label={label}
      style={{ ["--slot" as string]: tone }}
      className={cn("photo-slot relative flex items-end overflow-hidden", almond ? "almond" : "rounded-[var(--radius-card)]", className)}
    >
      <span className="m-3 rounded-full bg-pearl/70 px-2.5 py-1 text-[11px] font-medium text-ink-muted backdrop-blur-sm">{label}</span>
    </div>
  );
}
