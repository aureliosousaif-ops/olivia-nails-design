"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, CalendarCheck2, Check, MessageCircle, Plus } from "lucide-react";
import { AppointmentDetail, NewAppointmentModal } from "@/components/admin/appointments";
import { BarChart, PageHeader, Panel, StatCard } from "@/components/admin/kit";
import { useMe } from "@/components/admin/session";
import { Button, ButtonLink } from "@/components/ui/button";
import { Alert, EmptyState, Skeleton, StatusBadge } from "@/components/ui/primitives";
import { cn } from "@/lib/cn";
import { formatDateBR, formatPrice, parseISODate, whatsappUrl } from "@/lib/format";
import { useApi } from "@/lib/use-api";
import type { PanelAppointment } from "@/lib/types";

type Dashboard = {
  today: string;
  todayAppointments: PanelAppointment[];
  pendingDeposits: PanelAppointment[];
  pendingCount: number;
  weekCount: number;
  weekByDay: number[];
  upcoming: PanelAppointment[];
  monthRevenue: number | null;
};
type Summary = { weekly: { label: string; value: number }[]; month: string };

const WEEK = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"];

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? "Bom dia" : h < 18 ? "Boa tarde" : "Boa noite";
}

export default function DashboardPage() {
  const me = useMe();
  const { data, error, reload } = useApi<Dashboard>("/admin/dashboard");
  const { data: summary } = useApi<Summary>(me.isOwner ? "/admin/finance/summary" : null);
  const [open, setOpen] = useState<PanelAppointment | null>(null);
  const [creating, setCreating] = useState(false);
  const refresh = () => reload();

  if (error) return <Alert tone="danger" title="Não foi possível carregar o dashboard">{error}</Alert>;
  const todayLabel = data ? parseISODate(data.today).toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" }) : "";
  const next = data?.todayAppointments.find((a) => a.status === "confirmado" || a.status === "aguardando");
  const maxDay = Math.max(1, ...(data?.weekByDay ?? [0]));

  return (
    <>
      <PageHeader title={`${greeting()}, ${me.name.split(" ")[0]}`} description={todayLabel && todayLabel[0].toUpperCase() + todayLabel.slice(1)}
        actions={<><ButtonLink href="/painel/calendario" variant="secondary">Abrir calendário</ButtonLink><Button onClick={() => setCreating(true)}><Plus className="size-4" />Novo agendamento</Button></>} />

      <div className="grid grid-cols-2 gap-3 md:gap-4 xl:grid-cols-4">
        {!data ? Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-28" />) : (
          <>
            <StatCard label="Atendimentos hoje" value={String(data.todayAppointments.length)} hint={next ? `próximo às ${next.start}` : "nenhum pela frente"} />
            <StatCard label="Sinais pendentes" value={String(data.pendingCount)} hint="aguardando confirmação" tone={data.pendingCount ? "warning" : undefined} />
            <StatCard label="Agendamentos na semana" value={String(data.weekCount)} hint="seg a dom" />
            {data.monthRevenue !== null
              ? <StatCard label="Receita do mês" value={formatPrice(data.monthRevenue).replace(",00", "")} hint="sinais e atendimentos recebidos" />
              : <StatCard label="Próximos" value={String(data.upcoming.length)} hint="agendamentos ativos" />}
          </>
        )}
      </div>

      <div className="mt-4 grid gap-4 md:mt-6 xl:grid-cols-3">
        <Panel title="Agenda de hoje" className="xl:col-span-2" padded={false} action={<Link href="/painel/agendamentos" className="flex items-center gap-1 text-sm font-semibold text-rose hover:underline">Ver todos <ArrowRight className="size-4" /></Link>}>
          {!data ? <div className="p-5"><Skeleton className="h-40 w-full" /></div> : data.todayAppointments.length === 0 ? (
            <EmptyState icon={CalendarCheck2} title="Dia livre" text="Nenhum atendimento marcado para hoje." />
          ) : (
            <ol className="divide-y divide-line">
              {data.todayAppointments.map((a) => (
                <li key={a.id} className="flex items-center gap-4 px-5 py-4">
                  <button onClick={() => setOpen(a)} className="flex min-w-0 flex-1 items-center gap-4 text-left">
                    <div className="num w-14 shrink-0 text-sm"><p className="font-semibold">{a.start}</p><p className="text-ink-soft">{a.end}</p></div>
                    <span className={cn("h-10 w-1 shrink-0 rounded-full", a.status === "confirmado" ? "bg-success" : a.status === "concluido" ? "bg-plum" : "bg-warning")} aria-hidden />
                    <div className="min-w-0 flex-1"><p className="truncate font-semibold">{a.client.name}</p><p className="truncate text-sm text-ink-muted">{a.services.map((s) => s.name).join(" + ")}</p></div>
                  </button>
                  <div className="hidden sm:block"><StatusBadge status={a.status} /></div>
                  <a href={whatsappUrl(a.client.phone)} target="_blank" rel="noreferrer" aria-label={`WhatsApp de ${a.client.name}`} className="grid size-10 place-items-center rounded-full text-ink-muted hover:bg-ink/5"><MessageCircle className="size-[18px]" /></a>
                </li>
              ))}
            </ol>
          )}
        </Panel>

        <Panel title="Sinais pendentes" padded={false}>
          {!data ? <div className="p-5"><Skeleton className="h-40 w-full" /></div> : data.pendingDeposits.length === 0 ? (
            <p className="px-5 py-6 text-sm text-ink-muted">Nenhum sinal aguardando confirmação.</p>
          ) : (
            <ul className="divide-y divide-line">
              {data.pendingDeposits.map((a) => (
                <li key={a.id} className="px-5 py-4">
                  <div className="flex items-start justify-between gap-3">
                    <div><p className="font-semibold">{a.client.name}</p><p className="num text-sm text-ink-muted">{formatDateBR(a.date)} às {a.start} · {formatPrice(a.deposit)}</p></div>
                    <StatusBadge status="pendente" />
                  </div>
                  <div className="mt-3 flex gap-2">
                    <Button size="sm" onClick={() => setOpen(a)}><Check className="size-4" />Confirmar sinal</Button>
                    <ButtonLink size="sm" variant="ghost" href={whatsappUrl(a.client.phone, `Olá, ${a.client.name.split(" ")[0]}! Passando para lembrar do sinal do seu horário de ${formatDateBR(a.date)} às ${a.start}.`)}>Lembrar</ButtonLink>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      <div className="mt-4 grid gap-4 md:mt-6 xl:grid-cols-3">
        {me.isOwner && (
          <Panel title={`Receita por semana${summary ? ` · ${summary.month.toLowerCase()}` : ""}`} className="xl:col-span-2">
            {summary ? <BarChart data={summary.weekly} format={(n) => formatPrice(n)} /> : <Skeleton className="h-44 w-full" />}
          </Panel>
        )}
        <Panel title="Agendamentos da semana" className={me.isOwner ? "" : "xl:col-span-3"}>
          {!data ? <Skeleton className="h-44 w-full" /> : (
            <ul className="space-y-3">
              {WEEK.map((d, i) => (
                <li key={d} className="flex items-center gap-3 text-sm">
                  <span className="w-10 text-ink-muted">{d}</span>
                  <div className="h-2 flex-1 rounded-full bg-mist"><div className="h-2 rounded-full bg-plum/70" style={{ width: `${(data.weekByDay[i] / maxDay) * 100}%` }} /></div>
                  <span className="num w-6 text-right font-semibold">{data.weekByDay[i]}</span>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      <AppointmentDetail appointment={open} onClose={() => setOpen(null)} onChanged={(a) => { setOpen(a); refresh(); }} />
      <NewAppointmentModal open={creating} onClose={() => setCreating(false)} onCreated={refresh} />
    </>
  );
}
