"use client";

import { useState } from "react";
import { MessageCircle, Plus, Search, UserX } from "lucide-react";
import { NewAppointmentModal } from "@/components/admin/appointments";
import { DataTable, PageHeader, Panel } from "@/components/admin/kit";
import { Button, ButtonLink } from "@/components/ui/button";
import { Alert, EmptyState, Field, Modal, Skeleton, StatusBadge, TextArea } from "@/components/ui/primitives";
import { useToast } from "@/components/ui/toast";
import { api, errorMessage } from "@/lib/api";
import { cn } from "@/lib/cn";
import { formatDateBR, formatPrice, whatsappUrl } from "@/lib/format";
import { useApi } from "@/lib/use-api";
import type { Paginated, Status } from "@/lib/types";

type Client = { id: number; name: string; phone: string; email: string; birthday: string | null; notes: string; visits: number; noShows: number; lastVisit: string | null; since: string };
type ClientDetail = Client & { spent: number; history: { id: number; code: string; startsAt: string; status: Status; total: number; services: string[] }[] };

export default function ClientsPage() {
  const toast = useToast();
  const [q, setQ] = useState("");
  const [query, setQuery] = useState("");
  const [selId, setSelId] = useState<number | null>(null);
  const [creating, setCreating] = useState(false);
  const [booking, setBooking] = useState(false);
  const [tab, setTab] = useState("Histórico");
  const { data, error, loading, reload } = useApi<Paginated<Client>>(`/admin/clients${query ? `?q=${encodeURIComponent(query)}` : ""}`);
  const { data: sel, reload: reloadSel } = useApi<ClientDetail>(selId ? `/admin/clients/${selId}` : null);
  const [notes, setNotes] = useState<string | null>(null);
  const [form, setForm] = useState({ name: "", phone: "", email: "", birthday: "" });
  const [formError, setFormError] = useState<{ message: string; fields: Record<string, string> } | null>(null);
  const [saving, setSaving] = useState(false);
  const rows = data?.results ?? [];

  const saveNotes = async () => {
    if (!sel || notes === null) return;
    setSaving(true);
    try {
      await api(`/admin/clients/${sel.id}`, { method: "PATCH", body: { notes } });
      toast({ title: "Observações salvas", text: sel.name });
      setNotes(null);
      reloadSel();
    } catch (e) {
      toast({ title: "Não foi possível salvar", text: errorMessage(e) });
    } finally {
      setSaving(false);
    }
  };
  const create = async () => {
    setSaving(true);
    setFormError(null);
    try {
      await api("/admin/clients", { method: "POST", body: { ...form, birthday: form.birthday || null } });
      toast({ title: "Cliente cadastrada", text: form.name });
      setCreating(false);
      setForm({ name: "", phone: "", email: "", birthday: "" });
      reload();
    } catch (e) {
      setFormError({ message: errorMessage(e), fields: (e as { fields?: Record<string, string> }).fields ?? {} });
    } finally {
      setSaving(false);
    }
  };
  const closeSel = () => {
    setSelId(null);
    setNotes(null);
    setTab("Histórico");
  };

  return (
    <>
      <PageHeader title="Clientes" description={data ? `${data.count} cliente${data.count === 1 ? "" : "s"}` : "Carregando…"} actions={<Button onClick={() => setCreating(true)}><Plus className="size-4" />Nova cliente</Button>} />
      <Panel padded={false}>
        <div className="border-b border-line p-4">
          <form role="search" className="relative block md:w-80" onSubmit={(e) => { e.preventDefault(); setQuery(q.trim()); }}>
            <label>
              <span className="sr-only">Buscar cliente</span>
              <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-ink-soft" />
              <input value={q} onChange={(e) => setQ(e.target.value)} onBlur={() => setQuery(q.trim())} placeholder="Nome, WhatsApp ou e-mail" className="h-10 w-full rounded-full border border-line bg-mist pr-4 pl-10 text-sm" />
            </label>
          </form>
        </div>
        {error ? <div className="p-4"><Alert tone="danger">{error}</Alert></div> : !data && loading ? (
          <div className="space-y-2 p-4">{Array.from({ length: 5 }, (_, i) => <Skeleton key={i} className="h-12 w-full" />)}</div>
        ) : rows.length === 0 ? (
          <EmptyState icon={UserX} title={query ? "Nenhuma cliente encontrada" : "Nenhuma cliente ainda"} text={query ? "Confira a grafia ou busque pelo número de WhatsApp." : "As clientes são cadastradas automaticamente no primeiro agendamento."} />
        ) : (
          <DataTable rows={rows} rowKey={(r) => String(r.id)}
            columns={[
              { key: "n", label: "Cliente", render: (c) => <button onClick={() => setSelId(c.id)} className="font-semibold hover:text-plum hover:underline">{c.name}</button> },
              { key: "p", label: "WhatsApp", render: (c) => <span className="num text-ink-muted">{c.phone}</span> },
              { key: "l", label: "Última visita", render: (c) => <span className="num">{c.lastVisit ? formatDateBR(c.lastVisit) : "—"}</span> },
              { key: "v", label: "Visitas", className: "text-right", render: (c) => <span className="num font-semibold">{c.visits}</span> },
              { key: "f", label: "Faltas", className: "text-right", render: (c) => <span className={cn("num", c.noShows > 1 ? "font-semibold text-danger" : "text-ink-muted")}>{c.noShows}</span> },
              { key: "x", label: "", className: "w-12", render: (c) => <a href={whatsappUrl(c.phone)} target="_blank" rel="noreferrer" aria-label={`WhatsApp de ${c.name}`} className="grid size-9 place-items-center rounded-full text-ink-muted hover:bg-ink/5"><MessageCircle className="size-4" /></a> },
            ]}
            mobile={(c) => (
              <button onClick={() => setSelId(c.id)} className="flex w-full items-center gap-3 text-left">
                <span className="almond grid h-11 w-9 shrink-0 place-items-center bg-lavender text-sm font-semibold text-plum">{c.name[0]}</span>
                <span className="flex-1"><span className="block font-semibold">{c.name}</span><span className="num text-sm text-ink-muted">{c.visits} visitas{c.lastVisit && ` · última ${formatDateBR(c.lastVisit)}`}</span></span>
              </button>
            )} />
        )}
      </Panel>

      <Modal open={!!selId} onClose={closeSel} title={sel?.name ?? "Carregando…"} description={sel ? `${sel.phone} · cliente desde ${formatDateBR(sel.since)}` : ""} wide
        footer={sel && <><ButtonLink href={whatsappUrl(sel.phone)} variant="secondary"><MessageCircle className="size-4" />WhatsApp</ButtonLink><Button onClick={() => setBooking(true)}>Agendar para ela</Button></>}>
        {!sel ? <Skeleton className="h-48 w-full" /> : (
          <>
            <div className="grid grid-cols-3 gap-3 text-center">
              {[["Visitas", String(sel.visits)], ["Faltas", String(sel.noShows)], ["Total pago", formatPrice(sel.spent)]].map(([l, v]) => (
                <div key={l} className="rounded-xl bg-mist p-3"><p className="num font-serif text-2xl">{v}</p><p className="text-xs text-ink-muted">{l}</p></div>
              ))}
            </div>
            <div role="tablist" className="mt-6 flex gap-5 border-b border-line">
              {["Histórico", "Observações", "Dados e LGPD"].map((t) => (
                <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={cn("-mb-px border-b-2 pb-3 text-sm font-semibold", tab === t ? "border-plum text-plum" : "border-transparent text-ink-muted")}>{t}</button>
              ))}
            </div>
            <div className="pt-4">
              {tab === "Histórico" && (sel.history.length === 0 ? <p className="text-sm text-ink-muted">Sem atendimentos registrados.</p> : (
                <ul className="divide-y divide-line">
                  {sel.history.map((a) => (
                    <li key={a.id} className="flex items-center justify-between gap-3 py-3 text-sm"><span><span className="num font-semibold">{formatDateBR(a.startsAt)}</span> · {a.services.join(" + ")} <span className="num text-ink-soft">· {formatPrice(a.total)}</span></span><StatusBadge status={a.status} /></li>
                  ))}
                </ul>
              ))}
              {tab === "Observações" && (
                <>
                  <TextArea label="Observações internas" placeholder="Alergias, preferências de formato e cor…" value={notes ?? sel.notes} maxLength={4000} onChange={(e) => setNotes(e.target.value)} />
                  {notes !== null && notes !== sel.notes && <Button size="sm" className="mt-3" loading={saving} onClick={saveNotes}>Salvar observações</Button>}
                </>
              )}
              {tab === "Dados e LGPD" && (
                <div className="space-y-2 text-sm text-ink-muted">
                  <p>E-mail: {sel.email || "não informado"} · Aniversário: {sel.birthday ? formatDateBR(sel.birthday) : "não informado"}</p>
                  <p>Pedidos de acesso, correção ou exclusão de dados (LGPD) são atendidos pela proprietária. A exclusão é feita manualmente para preservar o histórico financeiro exigido por lei.</p>
                </div>
              )}
            </div>
          </>
        )}
      </Modal>

      <Modal open={creating} onClose={() => setCreating(false)} title="Nova cliente" footer={<><Button variant="ghost" onClick={() => setCreating(false)} disabled={saving}>Cancelar</Button><Button onClick={create} loading={saving} disabled={!form.name || !form.phone}>Cadastrar</Button></>}>
        <div className="space-y-4">
          <Field label="Nome completo" value={form.name} maxLength={120} onChange={(e) => setForm({ ...form, name: e.target.value })} error={formError?.fields.name} />
          <Field label="WhatsApp" inputMode="tel" placeholder="(00) 00000-0000" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} error={formError?.fields.phone} />
          <Field label="E-mail" type="email" optional value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} error={formError?.fields.email} />
          <Field label="Aniversário" type="date" optional value={form.birthday} onChange={(e) => setForm({ ...form, birthday: e.target.value })} />
          {formError && !Object.keys(formError.fields).length && <Alert tone="danger">{formError.message}</Alert>}
        </div>
      </Modal>

      <NewAppointmentModal open={booking} onClose={() => setBooking(false)} onCreated={() => { setBooking(false); reloadSel(); reload(); }} />
    </>
  );
}
