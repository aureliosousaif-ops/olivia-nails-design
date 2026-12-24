"use client";

import { useState } from "react";
import { ArrowDown, ArrowUp, FolderTree, Pencil, Plus, Trash2 } from "lucide-react";
import { PageHeader, Panel } from "@/components/admin/kit";
import { useMe } from "@/components/admin/session";
import { Button } from "@/components/ui/button";
import { Alert, EmptyState, Field, Modal, Skeleton, StatusBadge, Switch } from "@/components/ui/primitives";
import { useToast } from "@/components/ui/toast";
import { api, errorMessage } from "@/lib/api";
import { useApi } from "@/lib/use-api";
import type { Category } from "@/lib/types";

export default function CategoriesPage() {
  const me = useMe();
  const toast = useToast();
  const { data, error, reload } = useApi<Category[]>("/admin/categories");
  const [open, setOpen] = useState<Category | "new" | null>(null);
  const [f, setF] = useState({ name: "", slug: "", isActive: true });
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const current = open && open !== "new" ? open : null;
  const list = data ?? [];

  const edit = (c: Category | "new") => {
    setOpen(c);
    setF(c === "new" ? { name: "", slug: "", isActive: true } : { name: c.name, slug: c.slug, isActive: c.isActive !== false });
    setFormError(null);
  };
  const save = async () => {
    setSaving(true);
    setFormError(null);
    try {
      const body = { name: f.name.trim(), slug: f.slug.trim(), isActive: f.isActive, ...(current ? {} : { sortOrder: list.length }) };
      await api(current ? `/admin/categories/${current.id}` : "/admin/categories", { method: current ? "PATCH" : "POST", body });
      toast({ title: "Categoria salva", text: body.name });
      setOpen(null);
      reload();
    } catch (e) {
      setFormError(errorMessage(e));
    } finally {
      setSaving(false);
    }
  };
  const remove = async () => {
    if (!current) return;
    setSaving(true);
    try {
      await api(`/admin/categories/${current.id}`, { method: "DELETE" });
      toast({ title: "Categoria excluída", text: current.name });
      setOpen(null);
      reload();
    } catch (e) {
      setFormError(errorMessage(e));
    } finally {
      setSaving(false);
    }
  };
  // Reordena trocando a posição com a vizinha e regravando a ordem de todas.
  const move = async (i: number, dir: -1 | 1) => {
    const next = [...list];
    [next[i], next[i + dir]] = [next[i + dir], next[i]];
    try {
      await Promise.all(next.map((c, idx) => api(`/admin/categories/${c.id}`, { method: "PATCH", body: { sortOrder: idx } })));
      reload();
    } catch (e) {
      toast({ title: "Não foi possível reordenar", text: errorMessage(e) });
    }
  };

  return (
    <>
      <PageHeader title="Categorias" description="Organizam o catálogo e os filtros do site." actions={me.canEditContent && <Button onClick={() => edit("new")}><Plus className="size-4" />Nova categoria</Button>} />
      <Panel padded={false} className="max-w-3xl">
        {error ? <div className="p-4"><Alert tone="danger">{error}</Alert></div> : !data ? (
          <div className="space-y-2 p-4">{Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-14 w-full" />)}</div>
        ) : list.length === 0 ? (
          <EmptyState icon={FolderTree} title="Nenhuma categoria" text="Crie categorias como Alongamento, Esmaltação e Nail art para organizar os serviços." />
        ) : (
          <ol className="divide-y divide-line">
            {list.map((c, i) => (
              <li key={c.id} className="flex items-center gap-3 px-4 py-3.5">
                {me.canEditContent && (
                  <span className="flex flex-col">
                    <button disabled={i === 0} onClick={() => move(i, -1)} aria-label={`Subir ${c.name}`} className="grid size-6 place-items-center rounded text-ink-soft hover:bg-ink/5 disabled:opacity-30"><ArrowUp className="size-3.5" /></button>
                    <button disabled={i === list.length - 1} onClick={() => move(i, 1)} aria-label={`Descer ${c.name}`} className="grid size-6 place-items-center rounded text-ink-soft hover:bg-ink/5 disabled:opacity-30"><ArrowDown className="size-3.5" /></button>
                  </span>
                )}
                <div className="flex-1"><p className="font-semibold">{c.name}</p><p className="text-sm text-ink-muted">{c.count ?? 0} serviço(s) ativo(s) · /{c.slug}</p></div>
                <StatusBadge status={c.isActive !== false ? "ativo" : "inativo"} />
                {me.canEditContent && <button onClick={() => edit(c)} aria-label={`Editar ${c.name}`} className="grid size-10 place-items-center rounded-full text-ink-muted hover:bg-ink/5"><Pencil className="size-4" /></button>}
              </li>
            ))}
          </ol>
        )}
      </Panel>
      <Modal open={!!open} onClose={() => setOpen(null)} title={current ? "Editar categoria" : "Nova categoria"}
        footer={<>
          {current && <Button variant="ghost" className="mr-auto text-danger" onClick={remove} disabled={saving}><Trash2 className="size-4" />Excluir</Button>}
          <Button variant="ghost" onClick={() => setOpen(null)} disabled={saving}>Cancelar</Button>
          <Button onClick={save} loading={saving} disabled={!f.name.trim()}>Salvar</Button>
        </>}>
        <div className="space-y-4">
          <Field label="Nome" value={f.name} maxLength={80} onChange={(e) => setF({ ...f, name: e.target.value })} />
          <Field label="Endereço no site" optional value={f.slug} maxLength={80} placeholder="gerado a partir do nome" onChange={(e) => setF({ ...f, slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-") })} hint="Usado na URL e nos filtros" />
          <div className="rounded-lg border border-line px-4"><Switch label="Ativa" checked={f.isActive} onChange={(v) => setF({ ...f, isActive: v })} /></div>
          {formError && <Alert tone="danger">{formError}</Alert>}
        </div>
      </Modal>
    </>
  );
}
