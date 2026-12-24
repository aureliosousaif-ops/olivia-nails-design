"use client";

import { Suspense, useState, useSyncExternalStore } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { CalendarX2, ChevronLeft, ChevronRight, Download, Plus, Search } from "lucide-react";
import { AppointmentDetail, NewAppointmentModal } from "@/components/admin/appointments";
import { DataTable, PageHeader, Panel } from "@/components/admin/kit";
import { Button } from "@/components/ui/button";
import { Alert, Chip, EmptyState, Skeleton, StatusBadge } from "@/components/ui/primitives";
import { formatDateBR, formatPrice } from "@/lib/format";
import { useApi } from "@/lib/use-api";
import type { Paginated, PanelAppointment, Status } from "@/lib/types";

const filters: { key: Status | "todos"; label: string }[] = [
  { key: "todos", label: "Todos" },
  { key: "aguardando", label: "Aguardando sinal" },
  { key: "confirmado", label: "Confirmados" },
  { key: "concluido", label: "Concluídos" },
  { key: "faltou", label: "Faltas" },
  { key: "cancelado", label: "Cancelados" },
  { key: "expirado", label: "Expirados" },
];

function subscribeHash(cb: () => void) {
  window.addEventListener("hashchange", cb);
  return () => window.removeEventListener("hashchange", cb);
}

function exportCsv(rows: PanelAppointment[]) {
  const head = ["Código", "Data", "Início", "Fim", "Cliente", "WhatsApp", "Serviços", "Total", "Status"];
  const esc = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
  const lines = rows.map((a) => [a.code, formatDateBR(a.date), a.start, a.end, a.client.name, a.client.phone, a.services.map((s) => s.name).join(" + "), a.total.toFixed(2).replace(".", ","), a.statusLabel].map(esc).join(";"));
  const blob = new Blob(["\ufeff" + [head.join(";"), ...lines].join("\r\n")], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  Object.assign(document.createElement("a"), { href: url, download: "agendamentos.csv" }).click();
  URL.revokeObjectURL(url);
}

function Appointments() {
  const router = useRouter();
  const params = useSearchParams();
  const f = (params.get("status") as Status | null) ?? "todos";
  const q = params.get("q") ?? "";
  const page = Number(params.get("page") ?? "1");
  const [search, setSearch] = useState(q);
  const [open, setOpen] = useState<PanelAppointment | null>(null);
  const hash = useSyncExternalStore(subscribeHash, () => window.location.hash, () => "");
  const [creatingManual, setCreatingManual] = useState(false);
  const creating = creatingManual || hash === "#novo";

  const setParam = (patch: Record<string, string | null>) => {
    const next = new URLSearchParams(params);
    Object.entries(patch).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)));
    if (!("page" in patch)) next.delete("page");
    router.replace(`/painel/agendamentos${next.size ? `?${next}` : ""}`);
  };
  const api = new URLSearchParams({ order: "desc", page: String(page) });
  if (f !== "todos") api.set("status", f);
  if (q) api.set("q", q);
  const { data, error, loading, reload } = useApi<Paginated<PanelAppointment>>(`/admin/appointments?${api}`);
  const rows = data?.results ?? [];
  const pages = data ? Math.max(1, Math.ceil(data.count / 50)) : 1;
  const closeNew = () => {
    setCreatingManual(false);
    if (window.location.hash) history.replaceState(null, "", window.location.pathname + window.location.search);
    window.dispatchEvent(new HashChangeEvent("hashchange"));
  };

  return (
    <>
      <PageHeader title="Agendamentos" description={data ? `${data.count} agendamento${data.count === 1 ? "" : "s"}` : "Carregando…"}
        actions={<><Button variant="secondary" disabled={!rows.length} onClick={() => exportCsv(rows)}><Download className="size-4" />Exportar</Button><Button onClick={() => setCreatingManual(true)}><Plus className="size-4" />Novo agendamento</Button></>} />

      <Panel padded={false}>
        <div className="flex flex-col gap-3 border-b border-line p-4 lg:flex-row lg:items-center">
          <form role="search" className="relative lg:w-72" onSubmit={(e) => { e.preventDefault(); setParam({ q: search.trim() || null }); }}>
            <label>
              <span className="sr-only">Buscar</span>
              <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-ink-soft" />
              <input value={search} onChange={(e) => setSearch(e.target.value)} onBlur={() => search !== q && setParam({ q: search.trim() || null })} placeholder="Cliente, código ou telefone" className="h-10 w-full rounded-full border border-line bg-mist pr-4 pl-10 text-sm" />
            </label>
          </form>
          <div className="flex gap-2 overflow-x-auto [scrollbar-width:none]">
            {filters.map((x) => <Chip key={x.key} active={f === x.key} onClick={() => setParam({ status: x.key === "todos" ? null : x.key })} className="!h-9 !text-[13px]">{x.label}</Chip>)}
          </div>
        </div>
        {error ? <div className="p-4"><Alert tone="danger">{error}</Alert></div> : !data && loading ? (
          <div className="space-y-2 p-4">{Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-12 w-full" />)}</div>
        ) : rows.length === 0 ? (
          <EmptyState icon={CalendarX2} title="Nenhum agendamento encontrado" text="Ajuste os filtros ou a busca. Novos pedidos do site aparecem aqui automaticamente." action={(f !== "todos" || q) ? <Button variant="secondary" onClick={() => { setSearch(""); router.replace("/painel/agendamentos"); }}>Limpar filtros</Button> : undefined} />
        ) : (
          <DataTable rows={rows} rowKey={(r) => String(r.id)}
            columns={[
              { key: "d", label: "Data", render: (a) => <button onClick={() => setOpen(a)} className="num text-left hover:underline"><span className="font-semibold">{formatDateBR(a.date)}</span> <span className="text-ink-muted">{a.start}–{a.end}</span></button> },
              { key: "c", label: "Cliente", render: (a) => <button onClick={() => setOpen(a)} className="text-left font-semibold hover:underline">{a.client.name}</button> },
              { key: "s", label: "Serviço", render: (a) => <span className="text-ink-muted">{a.services.map((s) => s.name).join(" + ")}</span> },
              { key: "v", label: "Valor", className: "text-right", render: (a) => <span className="num font-semibold">{formatPrice(a.total)}</span> },
              { key: "st", label: "Status", render: (a) => <StatusBadge status={a.status} /> },
              { key: "code", label: "Código", render: (a) => <span className="num text-xs text-ink-soft">{a.code}</span> },
              { key: "x", label: "", className: "w-24", render: (a) => <Button size="sm" variant="ghost" onClick={() => setOpen(a)}>Abrir</Button> },
            ]}
            mobile={(a) => (
              <button onClick={() => setOpen(a)} className="block w-full text-left">
                <p className="num text-sm text-ink-muted">{formatDateBR(a.date)} · {a.start}–{a.end}</p>
                <p className="mt-0.5 font-semibold">{a.client.name}</p>
                <p className="truncate text-sm text-ink-muted">{a.services.map((s) => s.name).join(" + ")}</p>
                <span className="mt-2 flex items-center gap-3"><StatusBadge status={a.status} /><span className="num text-sm font-semibold">{formatPrice(a.total)}</span></span>
              </button>
            )} />
        )}
        {pages > 1 && (
          <div className="flex items-center justify-between border-t border-line p-3 text-sm">
            <Button size="sm" variant="ghost" disabled={page <= 1} onClick={() => setParam({ page: String(page - 1) })}><ChevronLeft className="size-4" />Anterior</Button>
            <span className="num text-ink-muted">Página {page} de {pages}</span>
            <Button size="sm" variant="ghost" disabled={page >= pages} onClick={() => setParam({ page: String(page + 1) })}>Próxima<ChevronRight className="size-4" /></Button>
          </div>
        )}
      </Panel>

      <AppointmentDetail appointment={open} onClose={() => setOpen(null)} onChanged={(a) => { setOpen(a); reload(); }} />
      <NewAppointmentModal open={creating} onClose={closeNew} onCreated={() => reload()} />
    </>
  );
}

export default function AppointmentsPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full" />}>
      <Appointments />
    </Suspense>
  );
}
