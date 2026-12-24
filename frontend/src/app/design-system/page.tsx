"use client";

import Link from "next/link";
import { useState } from "react";
import { Bell, Inbox, Settings, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Alert, Check, Chip, Dropdown, EmptyState, Field, Modal, PhotoSlot, Select, Skeleton, StatusBadge, Switch, TextArea } from "@/components/ui/primitives";
import { useToast } from "@/components/ui/toast";
import { DataTable, StatCard } from "@/components/admin/kit";

const colors = [
  ["pearl", "#FBF7F4", "Fundo"], ["porcelain", "#FFFFFF", "Superfície"], ["sand", "#F1E8E1", "Superfície 2"], ["mist", "#F7F3F0", "Fundo do painel"],
  ["ink", "#2E1F31", "Texto"], ["ink-muted", "#6B5A6E", "Texto 2"], ["plum", "#5B3A63", "Ação principal"], ["rose", "#A8566B", "Links e destaque"],
  ["blush", "#EFD3D2", "Delicado (uso raro)"], ["lavender", "#E7DDF0", "Disponível / info"], ["gold", "#B8966A", "Filetes e detalhes"], ["line", "#E4D9D2", "Bordas"],
];

function Block({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="border-t border-line py-12">
      <h2 className="eyebrow mb-6 text-ink-muted">{title}</h2>
      {children}
    </section>
  );
}

export default function DesignSystem() {
  const toast = useToast();
  const [modal, setModal] = useState(false);
  const [date, setDate] = useState<Date | null>(null);
  const [today] = useState(() => new Date(2027, 0, 1)); // mês fixo: página de demonstração estática
  return (
    <div className="mx-auto max-w-[1160px] px-6 py-12 md:px-10">
      <Link href="/" className="text-sm text-ink-muted hover:text-ink">← Site</Link>
      <h1 className="mt-6 font-serif text-[clamp(44px,6vw,76px)] leading-none">Pérola & <em className="text-rose">Ameixa</em></h1>
      <p className="mt-4 max-w-xl text-ink-muted">Design system da Olívia Nails Design. Componentes reais usados no protótipo. Documentação em docs/05-design-system.md.</p>

      <Block title="Cores">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {colors.map(([n, h, u]) => (
            <div key={n} className="overflow-hidden rounded-xl border border-line bg-porcelain">
              <div className="h-16" style={{ background: h }} />
              <div className="p-3 text-xs"><p className="font-semibold">{n}</p><p className="num text-ink-muted">{h}</p><p className="text-ink-soft">{u}</p></div>
            </div>
          ))}
        </div>
      </Block>

      <Block title="Tipografia">
        <div className="space-y-5">
          <p className="font-serif text-[72px] leading-none">Display <em className="text-rose">72</em></p>
          <p className="font-serif text-5xl">Título 1 · Bodoni Moda 48</p>
          <p className="font-serif text-4xl">Título 2 · 36</p>
          <p className="text-xl font-semibold">Título 3 · Manrope 600 · 20</p>
          <p className="text-base">Corpo · Manrope 400 · 16/26 — Unhas que abraçam a sua melhor versão.</p>
          <p className="text-sm text-ink-muted">Pequeno · 14 — metadados e legendas</p>
          <p className="eyebrow text-ink-muted">Overline · 12 · caixa-alta</p>
          <p className="num text-2xl font-semibold">08:00 · R$ 160,00 · números tabulares</p>
        </div>
      </Block>

      <Block title="Forma amêndoa e espaçamento">
        <div className="flex flex-wrap items-end gap-6">
          <div className="almond h-32 w-24 bg-plum" /><div className="almond h-20 w-16 border border-gold" /><div className="almond grid h-12 w-11 place-items-center bg-lavender text-sm font-semibold">12</div>
          <div className="flex items-end gap-2">{[4, 8, 12, 16, 24, 32, 48, 64].map((s) => <div key={s} className="bg-rose/70" style={{ width: s, height: s }} title={`${s}px`} />)}</div>
        </div>
      </Block>

      <Block title="Botões">
        <div className="flex flex-wrap items-center gap-3">
          <Button>Primário</Button><Button variant="secondary">Secundário</Button><Button variant="ghost">Fantasma</Button><Button variant="danger"><Trash2 className="size-4" />Perigo</Button><Button variant="link">Link</Button>
          <Button size="lg">Grande</Button><Button size="sm">Pequeno</Button><Button loading>Salvando…</Button><Button disabled>Desabilitado</Button>
        </div>
      </Block>

      <Block title="Campos">
        <div className="grid max-w-3xl gap-5 sm:grid-cols-2">
          <Field label="Nome" placeholder="Seu nome" />
          <Field label="WhatsApp" defaultValue="(00) 9" error="Informe um WhatsApp com DDD" />
          <Select label="Categoria"><option>Alongamento</option><option>Esmaltação</option></Select>
          <Field label="Desabilitado" disabled defaultValue="Não editável" />
          <TextArea label="Observações" optional className="sm:col-span-2" />
          <div className="rounded-lg border border-line px-4"><Check label="Aceito as políticas" /><Switch label="Visível no site" defaultChecked /></div>
          <div className="flex flex-wrap content-start gap-2"><Chip active>Ativo</Chip><Chip>Chip</Chip><Chip>Filtro</Chip></div>
        </div>
      </Block>

      <Block title="Status, alertas e notificações">
        <div className="flex flex-wrap gap-2">{(["aguardando", "confirmado", "concluido", "faltou", "cancelado", "retido"] as const).map((s) => <StatusBadge key={s} status={s} />)}</div>
        <div className="mt-6 grid gap-3 md:grid-cols-2">
          <Alert tone="info" title="Informação">O horário fica reservado até o pagamento do sinal.</Alert>
          <Alert tone="success" title="Sucesso">Sinal confirmado.</Alert>
          <Alert tone="warning" title="Atenção">Faltam 2 horas para o prazo do sinal.</Alert>
          <Alert tone="danger" title="Erro">Este horário acabou de ser reservado.</Alert>
        </div>
        <div className="mt-6 flex flex-wrap gap-3">
          <Button variant="secondary" onClick={() => toast({ title: "Sinal confirmado", text: "Cliente Exemplo 4 · 28/12 às 14:00", tone: "success" })}><Bell className="size-4" />Mostrar notificação</Button>
          <Button variant="secondary" onClick={() => setModal(true)}>Abrir modal</Button>
          <Dropdown label="Menu" align="left" trigger={<span className="inline-flex h-11 items-center gap-2 rounded-full border-[1.5px] border-plum px-5 text-[15px] font-semibold text-plum"><Settings className="size-4" />Dropdown</span>} items={[{ label: "Editar" }, { label: "Duplicar" }, { label: "Excluir", danger: true, icon: Trash2 }]} />
        </div>
      </Block>

      <Block title="Cards, tabela e calendário">
        <div className="grid gap-4 md:grid-cols-3">
          <StatCard label="Receita do mês" value="R$ 6.840" trend="+12%" hint="vs. anterior" />
          <div className="rounded-[var(--radius-card)] border border-line bg-porcelain p-5"><PhotoSlot className="aspect-[4/3]" /><p className="mt-4 font-serif text-2xl">Card de serviço</p><p className="num text-sm text-ink-muted">2h30 · R$ 160,00</p></div>
          <div className="rounded-[var(--radius-card)] border border-line bg-porcelain p-5"><Calendar initialMonth={today} selected={date} onSelect={setDate} isDisabled={(d) => d.getDay() === 0} /></div>
        </div>
        <div className="mt-4 rounded-[var(--radius-card)] border border-line bg-porcelain">
          <DataTable rows={[{ id: "1", a: "Cliente Exemplo 1", b: "Alongamento", s: "confirmado" as const }, { id: "2", a: "Cliente Exemplo 2", b: "Esmaltação", s: "aguardando" as const }]} rowKey={(r) => r.id}
            columns={[{ key: "a", label: "Cliente", render: (r) => <b>{r.a}</b> }, { key: "b", label: "Serviço", render: (r) => r.b }, { key: "s", label: "Status", render: (r) => <StatusBadge status={r.s} /> }]}
            mobile={(r) => <div className="flex justify-between"><b>{r.a}</b><StatusBadge status={r.s} /></div>} />
        </div>
      </Block>

      <Block title="Carregando e vazio">
        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-3 rounded-[var(--radius-card)] border border-line bg-porcelain p-5"><Skeleton className="h-5 w-40" /><Skeleton className="h-4 w-full" /><Skeleton className="h-4 w-2/3" /><Skeleton className="h-24 w-full" /></div>
          <div className="rounded-[var(--radius-card)] border border-line bg-porcelain"><EmptyState icon={Inbox} title="Nada por aqui" text="Estados vazios explicam o motivo e oferecem o próximo passo." action={<Button variant="secondary">Ação sugerida</Button>} /></div>
        </div>
      </Block>

      <Modal open={modal} onClose={() => setModal(false)} title="Modal de exemplo" description="Dialog nativo: foco preso, Esc fecha, clique fora fecha."
        footer={<><Button variant="ghost" onClick={() => setModal(false)}>Cancelar</Button><Button onClick={() => setModal(false)}>Confirmar</Button></>}>
        <Field label="Campo" />
      </Modal>
    </div>
  );
}
