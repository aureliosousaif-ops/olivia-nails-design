"use client";

import { useState } from "react";
import { MoreHorizontal, Plus, Sparkles } from "lucide-react";
import { DataTable, PageHeader, Panel } from "@/components/admin/kit";
import { useMe } from "@/components/admin/session";
import { Button } from "@/components/ui/button";
import { Alert, Dropdown, EmptyState, Field, Modal, PhotoSlot, Select, Skeleton, StatusBadge, Switch, TextArea } from "@/components/ui/primitives";
import { useToast } from "@/components/ui/toast";
import { api, errorMessage } from "@/lib/api";
import { formatDuration, formatPrice } from "@/lib/format";
import { useApi } from "@/lib/use-api";
import type { Category, Service } from "@/lib/types";

type Draft = {
  name: string; categoryId: string; price: string; duration: string; buffer: string; short: string; description: string;
  includes: string; care: string; priceFrom: boolean; isPublic: boolean; bookableOnline: boolean; featured: boolean; isAddon: boolean; isRemoval: boolean; deposit: string; tone: string;
};

const toDraft = (s?: Service): Draft => ({
  name: s?.name ?? "", categoryId: s ? String(s.categoryId) : "", price: s ? String(s.price) : "", duration: s ? String(s.duration) : "60", buffer: s ? String(s.buffer) : "10",
  short: s?.short ?? "", description: s?.description ?? "", includes: (s?.includes ?? []).join("\n"), care: (s?.care ?? []).join("\n"),
  priceFrom: s?.priceFrom ?? false, isPublic: s?.isPublic ?? true, bookableOnline: s?.bookableOnline ?? true, featured: s?.featured ?? false, isAddon: s?.isAddon ?? false, isRemoval: s?.isRemoval ?? false,
  deposit: s?.deposit != null ? String(s.deposit) : "", tone: s?.tone ?? "#F1E8E1",
});

export default function ServicesAdmin() {
  const me = useMe();
  const toast = useToast();
  const { data: services, error, reload } = useApi<Service[]>("/admin/services");
  const { data: categories } = useApi<Category[]>("/admin/categories");
  const [edit, setEdit] = useState<Service | "new" | null>(null);
  const [d, setD] = useState<Draft>(toDraft());
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<{ message: string; fields: Record<string, string> } | null>(null);
  const catName = (id: number) => categories?.find((c) => c.id === id)?.name ?? "";
  const set = (patch: Partial<Draft>) => setD((x) => ({ ...x, ...patch }));
  const s = edit && edit !== "new" ? edit : null;

  const openEdit = (target: Service | "new") => {
    setEdit(target);
    setD(toDraft(target === "new" ? undefined : target));
    setFormError(null);
  };
  const save = async () => {
    setSaving(true);
    setFormError(null);
    const lines = (v: string) => v.split("\n").map((x) => x.trim()).filter(Boolean);
    const body = {
      name: d.name.trim(), categoryId: Number(d.categoryId), price: d.price.replace(",", "."), duration: Number(d.duration), buffer: Number(d.buffer || 0),
      short: d.short.trim(), description: d.description.trim(), includes: lines(d.includes), care: lines(d.care), priceFrom: d.priceFrom, isPublic: d.isPublic,
      bookableOnline: d.bookableOnline, featured: d.featured, isAddon: d.isAddon, isRemoval: d.isRemoval, tone: d.tone,
      ...(me.isOwner ? { deposit: d.deposit ? d.deposit.replace(",", ".") : null } : {}),
    };
    try {
      await api(s ? `/admin/services/${s.id}` : "/admin/services", { method: s ? "PATCH" : "POST", body });
      toast({ title: s ? "Serviço atualizado" : "Serviço criado", text: body.name });
      setEdit(null);
      reload();
    } catch (e) {
      setFormError({ message: errorMessage(e), fields: (e as { fields?: Record<string, string> }).fields ?? {} });
    } finally {
      setSaving(false);
    }
  };
  const toggleActive = async (r: Service) => {
    try {
      if (r.active === false) await api(`/admin/services/${r.id}`, { method: "PATCH", body: { active: true } });
      else await api(`/admin/services/${r.id}`, { method: "DELETE" });
      toast({ title: r.active === false ? "Serviço reativado" : "Serviço arquivado", text: r.name });
      reload();
    } catch (e) {
      toast({ title: "Não foi possível alterar", text: errorMessage(e) });
    }
  };

  const status = (r: Service) => <StatusBadge status={r.active !== false && r.isPublic ? "ativo" : "inativo"} />;
  const fe = formError?.fields ?? {};

  return (
    <>
      <PageHeader title="Serviços" description="O que aparece no site e no agendamento online" actions={me.canEditContent && <Button onClick={() => openEdit("new")}><Plus className="size-4" />Novo serviço</Button>} />
      <Panel padded={false}>
        {error ? <div className="p-4"><Alert tone="danger">{error}</Alert></div> : !services ? (
          <div className="space-y-2 p-4">{Array.from({ length: 5 }, (_, i) => <Skeleton key={i} className="h-14 w-full" />)}</div>
        ) : services.length === 0 ? (
          <EmptyState icon={Sparkles} title="Nenhum serviço cadastrado" text="Cadastre os serviços com preço e duração para liberar o agendamento online." action={me.canEditContent ? <Button onClick={() => openEdit("new")}>Cadastrar serviço</Button> : undefined} />
        ) : (
          <DataTable rows={services} rowKey={(r) => String(r.id)}
            columns={[
              { key: "n", label: "Serviço", render: (r) => <span className="flex items-center gap-3"><PhotoSlot tone={r.tone} label="" className="size-10 shrink-0 !rounded-lg" /><span><span className="block font-semibold">{r.name}</span><span className="text-xs text-ink-muted">{catName(r.categoryId)}{r.isAddon && " · adicional"}{r.isRemoval && " · remoção"}</span></span></span> },
              { key: "d", label: "Duração", render: (r) => <span className="num">{formatDuration(r.duration)} <span className="text-ink-soft">+{r.buffer} min</span></span> },
              { key: "p", label: "Preço", render: (r) => <span className="num font-semibold">{r.priceFrom && <span className="font-normal text-ink-soft">a partir de </span>}{formatPrice(r.price)}</span> },
              { key: "o", label: "Site", render: status },
              { key: "x", label: "", className: "w-12", render: (r) => me.canEditContent ? <Dropdown label={`Ações para ${r.name}`} trigger={<span className="grid size-9 place-items-center rounded-full hover:bg-ink/5"><MoreHorizontal className="size-4" /></span>} items={[{ label: "Editar", onSelect: () => openEdit(r) }, { label: r.active === false ? "Reativar" : "Arquivar", danger: r.active !== false, onSelect: () => toggleActive(r) }]} /> : null },
            ]}
            mobile={(r) => (
              <button onClick={() => me.canEditContent && openEdit(r)} className="flex w-full items-center gap-3 text-left">
                <PhotoSlot tone={r.tone} label="" className="size-12 shrink-0 !rounded-lg" />
                <span className="min-w-0 flex-1"><span className="block truncate font-semibold">{r.name}</span><span className="num text-sm text-ink-muted">{formatDuration(r.duration)} · {formatPrice(r.price)}</span></span>
                {status(r)}
              </button>
            )} />
        )}
      </Panel>

      <Modal open={!!edit} onClose={() => setEdit(null)} title={s ? "Editar serviço" : "Novo serviço"} wide
        footer={<><Button variant="ghost" onClick={() => setEdit(null)} disabled={saving}>Cancelar</Button><Button onClick={save} loading={saving} disabled={!d.name || !d.categoryId || !d.price}>Salvar serviço</Button></>}>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Nome" value={d.name} maxLength={120} onChange={(e) => set({ name: e.target.value })} className="sm:col-span-2" error={fe.name} />
          <Select label="Categoria" value={d.categoryId} onChange={(e) => set({ categoryId: e.target.value })}>
            <option value="">Escolha…</option>
            {(categories ?? []).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </Select>
          <Field label="Preço (R$)" inputMode="decimal" value={d.price} onChange={(e) => set({ price: e.target.value })} error={fe.price} />
          <Field label="Duração (min)" type="number" min={5} max={600} value={d.duration} onChange={(e) => set({ duration: e.target.value })} error={fe.duration} />
          <Field label="Intervalo após (min)" type="number" min={0} max={120} value={d.buffer} onChange={(e) => set({ buffer: e.target.value })} hint="Higienização e preparo" />
          <Field label="Descrição curta" value={d.short} maxLength={200} onChange={(e) => set({ short: e.target.value })} className="sm:col-span-2" />
          <TextArea label="Descrição completa" optional value={d.description} onChange={(e) => set({ description: e.target.value })} className="sm:col-span-2" />
          <TextArea label="O que inclui" optional hint="Um item por linha" value={d.includes} onChange={(e) => set({ includes: e.target.value })} />
          <TextArea label="Cuidados" optional hint="Um item por linha" value={d.care} onChange={(e) => set({ care: e.target.value })} />
          {me.isOwner && <Field label="Sinal específico (R$)" optional inputMode="decimal" placeholder="Vazio = sinal padrão" value={d.deposit} onChange={(e) => set({ deposit: e.target.value })} />}
          <label className="block">
            <span className="mb-1.5 block text-sm font-semibold">Cor do espaço de foto</span>
            <input type="color" value={d.tone} onChange={(e) => set({ tone: e.target.value.toUpperCase() })} className="h-11 w-full cursor-pointer rounded-lg border border-line bg-porcelain p-1" />
          </label>
          <div className="divide-y divide-line rounded-lg border border-line px-4 sm:col-span-2">
            <Switch label="Preço “a partir de”" checked={d.priceFrom} onChange={(v) => set({ priceFrom: v })} />
            <Switch label="Visível no site" checked={d.isPublic} onChange={(v) => set({ isPublic: v })} />
            <Switch label="Agendável online" checked={d.bookableOnline} onChange={(v) => set({ bookableOnline: v })} />
            <Switch label="Destaque na página inicial" checked={d.featured} onChange={(v) => set({ featured: v })} />
            <Switch label="Adicional" hint="Só pode ser agendado junto com um serviço principal" checked={d.isAddon} onChange={(v) => set({ isAddon: v })} />
            <Switch label="É o serviço de remoção" hint="Usado quando a cliente marca “preciso remover aplicação anterior”" checked={d.isRemoval} onChange={(v) => set({ isRemoval: v })} />
          </div>
          <p className="text-sm text-ink-muted sm:col-span-2">Fotos do serviço: envie pela Galeria e vincule a este serviço.</p>
        </div>
        {formError && <Alert tone="danger" className="mt-5">{formError.message}</Alert>}
      </Modal>
    </>
  );
}
