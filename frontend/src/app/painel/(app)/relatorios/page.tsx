"use client";

import { useState } from "react";
import { Download } from "lucide-react";
import { BarChart, HBar, PageHeader, Panel, StatCard } from "@/components/admin/kit";
import { Button } from "@/components/ui/button";
import { Alert, Select, Skeleton } from "@/components/ui/primitives";
import { formatPrice, toISODate } from "@/lib/format";
import { useApi } from "@/lib/use-api";

type Report = {
  from: string; to: string; appointments: number; completed: number; noShows: number; noShowRate: number; cancelled: number; averageTicket: number; revenue: number; newClients: number;
  topServices: { name: string; count: number; revenue: number }[]; monthly: { label: string; key: string; value: number }[]; peakHours: { label: string; value: number }[];
  retainedDeposits: number; recurringRate: number;
};

const brl = (n: number) => formatPrice(n).replace(",00", "");

function range(period: string) {
  const now = new Date();
  if (period === "ano") return { from: `${now.getFullYear()}-01-01`, to: toISODate(now) };
  if (period === "mes") return { from: toISODate(new Date(now.getFullYear(), now.getMonth(), 1)), to: toISODate(now) };
  return { from: toISODate(new Date(now.getFullYear(), now.getMonth() - 5, 1)), to: toISODate(now) };
}

export default function ReportsPage() {
  const [period, setPeriod] = useState("6m");
  const r = range(period);
  const { data, error } = useApi<Report>(`/admin/reports?from=${r.from}&to=${r.to}`);

  const exportCsv = () => {
    if (!data) return;
    const lines = [
      ["Indicador", "Valor"], ["Período", `${data.from} a ${data.to}`], ["Faturamento", data.revenue.toFixed(2)], ["Atendimentos concluídos", data.completed],
      ["Ticket médio", data.averageTicket.toFixed(2)], ["Faltas", data.noShows], ["Taxa de faltas (%)", data.noShowRate], ["Cancelamentos", data.cancelled],
      ["Novas clientes", data.newClients], ["Clientes recorrentes (%)", data.recurringRate], [], ["Mês", "Faturamento"], ...data.monthly.map((m) => [m.key, m.value.toFixed(2)]),
      [], ["Serviço", "Atendimentos", "Receita"], ...data.topServices.map((s) => [s.name, s.count, s.revenue.toFixed(2)]),
    ];
    const csv = "\ufeff" + lines.map((l) => l.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(";")).join("\r\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    Object.assign(document.createElement("a"), { href: url, download: `relatorio-${data.from}-a-${data.to}.csv` }).click();
    URL.revokeObjectURL(url);
  };

  return (
    <>
      <PageHeader title="Relatórios" description="Visão do negócio no período"
        actions={<><Select label="Período" className="w-44 [&_label]:sr-only" value={period} onChange={(e) => setPeriod(e.target.value)}><option value="6m">Últimos 6 meses</option><option value="ano">Este ano</option><option value="mes">Este mês</option></Select><Button variant="secondary" onClick={exportCsv} disabled={!data} className="self-end"><Download className="size-4" />Exportar</Button></>} />
      {error && <Alert tone="danger">{error}</Alert>}
      <div className="grid grid-cols-2 gap-3 md:gap-4 xl:grid-cols-4">
        {!data ? Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-28" />) : (
          <>
            <StatCard label="Faturamento" value={brl(data.revenue)} hint="no período" />
            <StatCard label="Atendimentos" value={String(data.completed)} hint={`${data.appointments} agendamentos no total`} />
            <StatCard label="Ticket médio" value={brl(data.averageTicket)} hint="por atendimento concluído" />
            <StatCard label="Clientes recorrentes" value={`${data.recurringRate}%`} hint={`2+ visitas · ${data.newClients} novas`} />
          </>
        )}
      </div>
      {data && (
        <div className="mt-4 grid gap-4 md:mt-6 xl:grid-cols-2">
          <Panel title="Faturamento mensal"><BarChart data={data.monthly} format={brl} /></Panel>
          <Panel title="Serviços mais realizados">
            {data.topServices.length ? <HBar data={data.topServices.map((s) => ({ name: s.name, value: s.count }))} format={(n) => `${n}`} /> : <p className="text-sm text-ink-muted">Ainda sem atendimentos concluídos no período.</p>}
          </Panel>
          <Panel title="Horários de pico (atendimentos)">
            {data.peakHours.length ? <BarChart data={data.peakHours} format={(n) => `${n}`} height={150} /> : <p className="text-sm text-ink-muted">Sem dados no período.</p>}
          </Panel>
          <Panel title="Faltas e cancelamentos">
            <dl className="grid grid-cols-3 gap-3 text-center">
              {[["Faltas", `${data.noShowRate}%`], ["Cancelamentos", String(data.cancelled)], ["Sinais retidos", brl(data.retainedDeposits)]].map(([l, v]) => <div key={l} className="rounded-xl bg-mist p-4"><dd className="num font-serif text-2xl">{v}</dd><dt className="mt-1 text-xs text-ink-muted">{l}</dt></div>)}
            </dl>
            <p className="mt-4 text-sm text-ink-muted">A política de sinal ajuda a reduzir faltas. Acompanhe mês a mês.</p>
          </Panel>
        </div>
      )}
    </>
  );
}
