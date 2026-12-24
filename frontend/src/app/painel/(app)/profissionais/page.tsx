"use client";

import Image from "next/image";
import { useState } from "react";
import { Trash2, UserPlus } from "lucide-react";
import { PageHeader, Panel } from "@/components/admin/kit";
import { useMe } from "@/components/admin/session";
import { Button } from "@/components/ui/button";
import { Alert, Check, EmptyState, Field, Modal, Skeleton, StatusBadge, Switch, TextArea } from "@/components/ui/primitives";
import { useToast } from "@/components/ui/toast";
import { api, errorMessage } from "@/lib/api";
import { cn } from "@/lib/cn";
import { formatDateBR } from "@/lib/format";
import { useApi } from "@/lib/use-api";
import type { Professional, Service } from "@/lib/types";

type Rule = { weekday: number; start: string; end: string };
type Exception = { id: number; date: string; closed: boolean; start: string | null; end: string | null; reason: string };
type Pro = Professional & { active: boolean; acceptsOnline: boolean; userEmail: string | null; rules: Rule[]; exceptions: Exception[] };

const DAYS = ["Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado", "Domingo"];

export default function ProfessionalsPage() {
  const me = useMe();
  const toast = useToast();
  const { data, error, reload } = useApi<Pro[]>("/admin/professionals");
  const { data: services } = useApi<Service[]>("/admin/services");
  const [editRules, setEditRules] = useState<Pro | null>(null);
  const [rules, setRules] = useState<{ open: boolean; start: string; end: string }[]>([]);
  const [excFor, setExcFor] = useState<Pro | null>(null);
  const [exc, setExc] = useState({ date: "", closed: true, start: "08:00", end: "17:00", reason: "" });
  const [profile, setProfile] = useState<Pro | null>(null);
  const [draft, setDraft] = useState({ name: "", role: "", bio: "", serviceIds: [] as number[] });
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const patch = async (p: Pro, body: Record<string, unknown>, msg: string) => {
    try {
      await api(`/admin/professionals/${p.id}`, { method: "PATCH", body });
      toast({ title: msg, text: p.name });
      reload();
    } catch (e) {
      toast({ title: "Não foi possível salvar", text: errorMessage(e) });
    }
  };
  const openRules = (p: Pro) => {
    setEditRules(p);
    setFormError(null);
    setRules(DAYS.map((_, wd) => {
      const r = p.rules.find((x) => x.weekday === wd);
      return r ? { open: true, start: r.start, end: r.end } : { open: false, start: "08:00", end: "20:00" };
    }));
  };
  const run = async (fn: () => Promise<unknown>, msg: string, close: () => void) => {
    setSaving(true);
    setFormError(null);
    try {
      await fn();
      toast({ title: msg, text: "Disponibilidade atualizada." });
      close();
      reload();
    } catch (e) {
      setFormError(errorMessage(e));
    } finally {
      setSaving(false);
    }
  };

  if (error) return <Alert tone="danger">{error}</Alert>;

  return (
    <>
      <PageHeader title="Profissionais" description="Quem atende, quais serviços faz e em que horários" />
      {!data ? <Skeleton className="h-72 w-full" /> : data.map((p) => (
        <div key={p.id} className="mb-4 grid gap-4 xl:grid-cols-3">
          <Panel className="xl:col-span-2">
            <div className="flex flex-col gap-6 sm:flex-row">
              <div className="almond relative grid h-36 w-28 shrink-0 place-items-center overflow-hidden bg-sand">
                {p.photo ? <Image src={p.photo} alt={p.name} fill sizes="112px" unoptimized className="object-cover object-[50%_25%]" /> : <span className="font-serif text-4xl text-plum">{p.name[0]}</span>}
              </div>
              <div className="flex-1">
                <div className="flex flex-wrap items-center gap-3"><h2 className="font-serif text-3xl">{p.name}</h2><StatusBadge status={p.active ? "ativo" : "inativo"} /></div>
                <p className="text-ink-muted">{p.role}{p.userEmail && ` · acesso: ${p.userEmail}`} · cor na agenda <span className="ml-1 inline-block size-3 rounded-full align-middle" style={{ background: p.color }} /></p>
                {p.bio && <p className="mt-3 text-sm text-ink-muted">{p.bio}</p>}
                <p className="mt-5 text-sm font-semibold">Serviços que realiza</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {(services ?? []).filter((s) => !p.serviceIds.length || p.serviceIds.includes(s.id)).map((s) => <span key={s.id} className="rounded-full bg-mist px-3 py-1 text-sm">{s.name}</span>)}
                </div>
                {me.canEditContent && (
                  <>
                    {me.isOwner && <div className="mt-5 rounded-lg border border-line px-4"><Switch label="Aceita agendamento online" checked={p.acceptsOnline} onChange={(v) => patch(p, { acceptsOnline: v }, v ? "Agenda online ativada" : "Agenda online pausada")} /></div>}
                    <Button size="sm" variant="ghost" className="mt-3 block" onClick={() => { setProfile(p); setFormError(null); setDraft({ name: p.name, role: p.role, bio: p.bio, serviceIds: p.serviceIds }); }}>Editar perfil e serviços</Button>
                  </>
                )}
              </div>
            </div>
          </Panel>
          <div className="space-y-4">
            <Panel title="Jornada semanal" action={me.isOwner && <Button size="sm" variant="ghost" onClick={() => openRules(p)}>Editar</Button>}>
              <ul className="space-y-2.5 text-sm">
                {DAYS.map((d, wd) => {
                  const r = p.rules.filter((x) => x.weekday === wd);
                  return <li key={d} className="flex justify-between"><span className="text-ink-muted">{d}</span><span className="num font-semibold">{r.length ? r.map((x) => `${x.start} – ${x.end}`).join(", ") : "Folga"}</span></li>;
                })}
              </ul>
            </Panel>
            <Panel title="Datas especiais" action={me.isOwner && <Button size="sm" variant="ghost" onClick={() => { setExcFor(p); setFormError(null); }}>Adicionar</Button>}>
              {p.exceptions.length === 0 ? <p className="text-sm text-ink-muted">Nenhum feriado ou horário especial à frente.</p> : (
                <ul className="max-h-64 space-y-2 overflow-y-auto text-sm">
                  {p.exceptions.map((e) => (
                    <li key={e.id} className="flex items-center justify-between gap-2">
                      <span><span className="num font-semibold">{formatDateBR(e.date)}</span> <span className="text-ink-muted">· {e.closed ? "fechado" : `${e.start}–${e.end}`}{e.reason && ` · ${e.reason}`}</span></span>
                      {me.isOwner && <button aria-label={`Remover data ${formatDateBR(e.date)}`} onClick={() => run(() => api(`/admin/professionals/${p.id}/exceptions/${e.id}`, { method: "DELETE" }), "Data removida", () => undefined)} className="grid size-8 place-items-center rounded-full text-ink-soft hover:bg-ink/5"><Trash2 className="size-3.5" /></button>}
                    </li>
                  ))}
                </ul>
              )}
            </Panel>
          </div>
        </div>
      ))}
      {data && data.length <= 1 && (
        <Panel className="mt-4">
          <EmptyState icon={UserPlus} title="Atendimento individual" text="Quando outra profissional entrar no estúdio, o cadastro com acesso ao painel é feito pelo suporte técnico. Ela passa a aparecer aqui com agenda, serviços e cor próprios, e a cliente escolhe quem a atende." />
        </Panel>
      )}

      <Modal open={!!editRules} onClose={() => setEditRules(null)} title="Jornada semanal" description="Horários em que a agenda online oferece vagas. Datas especiais sempre têm prioridade."
        footer={<><Button variant="ghost" onClick={() => setEditRules(null)} disabled={saving}>Cancelar</Button><Button loading={saving} onClick={() => run(() => api(`/admin/professionals/${editRules!.id}/rules`, { method: "PUT", body: rules.flatMap((r, wd) => (r.open ? [{ weekday: wd, start: r.start, end: r.end }] : [])) }), "Jornada salva", () => setEditRules(null))}>Salvar jornada</Button></>}>
        <ul className="space-y-2">
          {rules.map((r, wd) => (
            <li key={wd} className="grid grid-cols-[110px_1fr] items-center gap-3 sm:grid-cols-[130px_1fr_1fr]">
              <Check label={DAYS[wd]} checked={r.open} onChange={(e) => setRules(rules.map((x, i) => (i === wd ? { ...x, open: e.target.checked } : x)))} />
              <div className={cn("col-span-1 grid grid-cols-2 gap-2 sm:col-span-2", !r.open && "pointer-events-none opacity-40")}>
                <Field label="Início" type="time" value={r.start} onChange={(e) => setRules(rules.map((x, i) => (i === wd ? { ...x, start: e.target.value } : x)))} />
                <Field label="Fim" type="time" value={r.end} onChange={(e) => setRules(rules.map((x, i) => (i === wd ? { ...x, end: e.target.value } : x)))} />
              </div>
            </li>
          ))}
        </ul>
        {formError && <Alert tone="danger" className="mt-4">{formError}</Alert>}
      </Modal>

      <Modal open={!!excFor} onClose={() => setExcFor(null)} title="Data especial" description="Feriado, folga ou horário diferente num dia específico."
        footer={<><Button variant="ghost" onClick={() => setExcFor(null)} disabled={saving}>Cancelar</Button><Button loading={saving} disabled={!exc.date} onClick={() => run(() => api(`/admin/professionals/${excFor!.id}/exceptions`, { method: "POST", body: { date: exc.date, closed: exc.closed, start: exc.closed ? null : exc.start, end: exc.closed ? null : exc.end, reason: exc.reason } }), "Data salva", () => setExcFor(null))}>Salvar</Button></>}>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Data" type="date" value={exc.date} onChange={(e) => setExc({ ...exc, date: e.target.value })} />
          <Field label="Motivo" optional value={exc.reason} maxLength={120} placeholder="Feriado, curso…" onChange={(e) => setExc({ ...exc, reason: e.target.value })} />
          <div className="rounded-lg border border-line px-4 sm:col-span-2"><Switch label="Fechado o dia todo" checked={exc.closed} onChange={(v) => setExc({ ...exc, closed: v })} /></div>
          {!exc.closed && (
            <>
              <Field label="Abre" type="time" value={exc.start} onChange={(e) => setExc({ ...exc, start: e.target.value })} />
              <Field label="Fecha" type="time" value={exc.end} onChange={(e) => setExc({ ...exc, end: e.target.value })} />
            </>
          )}
        </div>
        {formError && <Alert tone="danger" className="mt-4">{formError}</Alert>}
      </Modal>

      <Modal open={!!profile} onClose={() => setProfile(null)} title="Perfil da profissional" wide
        footer={<><Button variant="ghost" onClick={() => setProfile(null)} disabled={saving}>Cancelar</Button><Button loading={saving} onClick={() => run(() => api(`/admin/professionals/${profile!.id}`, { method: "PATCH", body: draft }), "Perfil salvo", () => setProfile(null))}>Salvar</Button></>}>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Nome de exibição" value={draft.name} maxLength={80} onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
          <Field label="Função" value={draft.role} maxLength={80} onChange={(e) => setDraft({ ...draft, role: e.target.value })} />
          <TextArea label="Apresentação" optional className="sm:col-span-2" value={draft.bio} maxLength={2000} onChange={(e) => setDraft({ ...draft, bio: e.target.value })} />
          <fieldset className="sm:col-span-2">
            <legend className="mb-2 text-sm font-semibold">Serviços que realiza</legend>
            <div className="grid gap-1 sm:grid-cols-2">
              {(services ?? []).filter((s) => s.active !== false).map((s) => (
                <Check key={s.id} label={s.name} checked={draft.serviceIds.includes(s.id)} onChange={(e) => setDraft({ ...draft, serviceIds: e.target.checked ? [...draft.serviceIds, s.id] : draft.serviceIds.filter((x) => x !== s.id) })} />
              ))}
            </div>
          </fieldset>
        </div>
        {formError && <Alert tone="danger" className="mt-4">{formError}</Alert>}
      </Modal>
    </>
  );
}
