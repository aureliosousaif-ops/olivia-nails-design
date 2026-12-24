import { cn } from "@/lib/cn";

export function PageHeader({ title, description, actions }: { title: string; description?: string; actions?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-col gap-4 md:mb-8 md:flex-row md:items-end md:justify-between">
      <div>
        <h1 className="font-serif text-[32px] leading-tight md:text-[38px]">{title}</h1>
        {description && <p className="mt-1 text-[15px] text-ink-muted">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function Panel({ title, action, children, className, padded = true }: { title?: string; action?: React.ReactNode; children: React.ReactNode; className?: string; padded?: boolean }) {
  return (
    <section className={cn("min-w-0 rounded-[var(--radius-card)] border border-line bg-porcelain shadow-[var(--shadow-soft)]", className)}>
      {title && (
        <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
          <h2 className="text-[15px] font-semibold">{title}</h2>
          {action}
        </div>
      )}
      <div className={padded ? "p-5" : ""}>{children}</div>
    </section>
  );
}

export function StatCard({ label, value, hint, trend, tone }: { label: string; value: string; hint?: string; trend?: string; tone?: "warning" }) {
  return (
    <div className="min-w-0 rounded-[var(--radius-card)] border border-line bg-porcelain p-4 shadow-[var(--shadow-soft)] md:p-5">
      <p className="text-sm text-ink-muted">{label}</p>
      <p className={cn("num mt-2 font-serif text-[26px] leading-none whitespace-nowrap md:text-[34px]", tone === "warning" && "text-warning")}>{value}</p>
      <p className="mt-2 text-[13px] text-ink-soft">
        {trend && <span className="mr-1 font-semibold text-success">{trend}</span>}
        {hint}
      </p>
    </div>
  );
}

/** Barras verticais simples (SVG-free) com rótulos acessíveis. */
export function BarChart({ data, format, height = 180 }: { data: { label: string; value: number }[]; format: (n: number) => string; height?: number }) {
  const max = Math.max(...data.map((d) => d.value)) || 1;
  return (
    <figure>
      <div className="flex items-end gap-3" style={{ height }}>
        {data.map((d, i) => (
          <div key={d.label} className="group flex h-full min-w-0 flex-1 flex-col justify-end">
            <span className="num mb-1.5 hidden text-center text-xs font-semibold whitespace-nowrap text-ink-muted opacity-0 md:block transition-opacity group-hover:opacity-100">{format(d.value)}</span>
            <div className={cn("w-full rounded-t-md transition-colors", i === data.length - 1 ? "bg-plum" : "bg-lavender group-hover:bg-plum/40")} style={{ height: `${(d.value / max) * 82}%` }} title={`${d.label}: ${format(d.value)}`} />
          </div>
        ))}
      </div>
      <div className="mt-2 flex gap-3 border-t border-line pt-2">
        {data.map((d) => <span key={d.label} className="flex-1 text-center text-xs text-ink-soft">{d.label}</span>)}
      </div>
      <figcaption className="sr-only">{data.map((d) => `${d.label}: ${format(d.value)}`).join("; ")}</figcaption>
    </figure>
  );
}

export function HBar({ data, format }: { data: { name: string; value: number }[]; format: (n: number) => string }) {
  const max = Math.max(...data.map((d) => d.value)) || 1;
  return (
    <ul className="space-y-4">
      {data.map((d, i) => (
        <li key={d.name}>
          <div className="mb-1.5 flex justify-between text-sm"><span>{d.name}</span><span className="num font-semibold">{format(d.value)}</span></div>
          <div className="h-2 rounded-full bg-mist"><div className={cn("h-2 rounded-full", i === 0 ? "bg-plum" : "bg-plum/45")} style={{ width: `${(d.value / max) * 100}%` }} /></div>
        </li>
      ))}
    </ul>
  );
}

/** Tabela no desktop, lista de cartões no mobile. */
export function DataTable<T>({ columns, rows, rowKey, mobile }: { columns: { key: string; label: string; className?: string; render: (r: T) => React.ReactNode }[]; rows: T[]; rowKey: (r: T) => string; mobile: (r: T) => React.ReactNode }) {
  return (
    <>
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-line text-[12.5px] text-ink-soft">
              {columns.map((c) => <th key={c.key} scope="col" className={cn("px-5 py-3 font-semibold", c.className)}>{c.label}</th>)}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={rowKey(r)} className="border-b border-line/70 last:border-0 hover:bg-mist/70">
                {columns.map((c) => <td key={c.key} className={cn("px-5 py-3.5", c.className)}>{c.render(r)}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ul className="divide-y divide-line md:hidden">
        {rows.map((r) => <li key={rowKey(r)} className="p-4">{mobile(r)}</li>)}
      </ul>
    </>
  );
}
