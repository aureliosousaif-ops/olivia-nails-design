"use client";

import { useRef, useState } from "react";
import { Eye, EyeOff, ImageOff, Pencil, Star, Trash2, Upload } from "lucide-react";
import { PageHeader, Panel } from "@/components/admin/kit";
import { useMe } from "@/components/admin/session";
import { Button } from "@/components/ui/button";
import { Alert, Chip, EmptyState, Field, Modal, PhotoSlot, Select, Skeleton } from "@/components/ui/primitives";
import { useToast } from "@/components/ui/toast";
import { api, errorMessage } from "@/lib/api";
import { cn } from "@/lib/cn";
import { useApi } from "@/lib/use-api";
import type { GalleryItem, Service } from "@/lib/types";

const MAX = 5 * 1024 * 1024;

export default function GalleryAdmin() {
  const me = useMe();
  const toast = useToast();
  const input = useRef<HTMLInputElement>(null);
  const { data, error, reload } = useApi<GalleryItem[]>("/admin/gallery");
  const { data: services } = useApi<Service[]>("/admin/services");
  const [filter, setFilter] = useState("Todas");
  const [uploading, setUploading] = useState(0);
  const [edit, setEdit] = useState<GalleryItem | null>(null);
  const [draft, setDraft] = useState({ alt: "", caption: "", serviceId: "", tags: "" });
  const [removing, setRemoving] = useState<GalleryItem | null>(null);
  const [busy, setBusy] = useState(false);

  const items = data ?? [];
  const tags = Array.from(new Set(items.flatMap((i) => i.tags)));
  const list = items.filter((i) => filter === "Todas" || (filter === "Destaques da home" ? i.featured : filter === "Ocultas" ? !i.published : i.tags.includes(filter)));

  const upload = async (files: FileList | null) => {
    if (!files?.length) return;
    const ok = Array.from(files).filter((f) => f.size <= MAX && /image\/(jpeg|png|webp)/.test(f.type));
    if (ok.length < files.length) toast({ title: "Algumas fotos foram ignoradas", text: "Use JPG, PNG ou WEBP de até 5 MB." });
    setUploading(ok.length);
    let done = 0;
    for (const file of ok) {
      const fd = new FormData();
      fd.append("image", file);
      fd.append("alt", "Trabalho de unhas da Olívia Nails Design");
      try {
        await api("/admin/gallery", { method: "POST", body: fd });
        done++;
      } catch (e) {
        toast({ title: `Falha ao enviar ${file.name}`, text: errorMessage(e) });
      }
      setUploading((n) => n - 1);
    }
    if (input.current) input.current.value = "";
    if (done) toast({ title: `${done} foto(s) enviada(s)`, text: "Edite a descrição de cada uma para acessibilidade e busca." });
    reload();
  };
  const patch = async (it: GalleryItem, body: Record<string, unknown>) => {
    try {
      await api(`/admin/gallery/${it.id}`, { method: "PATCH", body });
      reload();
    } catch (e) {
      toast({ title: "Não foi possível salvar", text: errorMessage(e) });
    }
  };
  const saveEdit = async () => {
    if (!edit) return;
    setBusy(true);
    await patch(edit, { alt: draft.alt.trim(), caption: draft.caption.trim(), serviceId: draft.serviceId ? Number(draft.serviceId) : null, tags: draft.tags.split(",").map((t) => t.trim()).filter(Boolean) });
    setBusy(false);
    setEdit(null);
  };
  const remove = async () => {
    if (!removing) return;
    setBusy(true);
    try {
      await api(`/admin/gallery/${removing.id}`, { method: "DELETE" });
      toast({ title: "Foto excluída", text: "Ela saiu do site." });
      setRemoving(null);
      reload();
    } catch (e) {
      toast({ title: "Não foi possível excluir", text: errorMessage(e) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHeader title="Galeria" description="Fotos do portfólio exibidas no site" actions={me.canEditContent && <Button onClick={() => input.current?.click()} loading={uploading > 0}><Upload className="size-4" />Enviar fotos</Button>} />
      <div className="mb-4 flex gap-2 overflow-x-auto [scrollbar-width:none]">
        {["Todas", "Destaques da home", "Ocultas", ...tags].map((t) => <Chip key={t} active={filter === t} onClick={() => setFilter(t)} className="!h-9 !text-[13px]">{t}</Chip>)}
      </div>
      <Panel>
        {me.canEditContent && (
          <label className="mb-5 flex min-h-32 cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-ink/25 bg-mist text-center text-sm text-ink-muted hover:border-plum"
            onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); upload(e.dataTransfer.files); }}>
            <Upload className="size-6 text-plum" strokeWidth={1.5} />
            <span><strong className="text-ink">{uploading ? `Enviando ${uploading} foto(s)…` : "Arraste as fotos aqui"}</strong>{!uploading && " ou clique para escolher"}</span>
            <span className="text-xs">JPG, PNG ou WEBP até 5 MB · a localização (EXIF) é removida no envio</span>
            <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" multiple className="sr-only" onChange={(e) => upload(e.target.files)} />
          </label>
        )}
        {error ? <Alert tone="danger">{error}</Alert> : !data ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">{Array.from({ length: 5 }, (_, i) => <Skeleton key={i} className="aspect-[4/5]" />)}</div>
        ) : list.length === 0 ? (
          <EmptyState icon={ImageOff} title={items.length ? "Nada neste filtro" : "Nenhuma foto ainda"} text={items.length ? "Escolha outro filtro." : "Envie as primeiras fotos do portfólio. Marque com estrela as que aparecem na página inicial."} />
        ) : (
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {list.map((it) => (
              <li key={it.id} className="group relative">
                <PhotoSlot src={it.url} label={it.alt} sizes="20vw" className={cn("aspect-[4/5]", !it.published && "opacity-50")} />
                {it.tags.length > 0 && <span className="absolute bottom-2 left-2 rounded-full bg-pearl/85 px-2 py-0.5 text-[11px] font-medium">{it.tags[0]}</span>}
                {me.canEditContent && (
                  <div className="absolute top-2 right-2 flex gap-1 opacity-100 transition-opacity md:opacity-0 md:group-focus-within:opacity-100 md:group-hover:opacity-100">
                    <button onClick={() => patch(it, { featured: !it.featured })} aria-label={it.featured ? "Tirar dos destaques" : "Destacar na home"} aria-pressed={it.featured} className={cn("grid size-9 place-items-center rounded-full bg-porcelain/90 shadow", it.featured ? "text-gold" : "text-ink-muted")}><Star className="size-4" fill={it.featured ? "currentColor" : "none"} /></button>
                    <button onClick={() => patch(it, { published: !it.published })} aria-label={it.published ? "Ocultar do site" : "Publicar no site"} className="grid size-9 place-items-center rounded-full bg-porcelain/90 text-ink-muted shadow">{it.published ? <Eye className="size-4" /> : <EyeOff className="size-4" />}</button>
                    <button onClick={() => { setEdit(it); setDraft({ alt: it.alt, caption: it.caption, serviceId: it.serviceId ? String(it.serviceId) : "", tags: it.tags.join(", ") }); }} aria-label="Editar descrição" className="grid size-9 place-items-center rounded-full bg-porcelain/90 text-ink-muted shadow"><Pencil className="size-4" /></button>
                    <button onClick={() => setRemoving(it)} aria-label="Excluir foto" className="grid size-9 place-items-center rounded-full bg-porcelain/90 text-danger shadow"><Trash2 className="size-4" /></button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <Modal open={!!edit} onClose={() => setEdit(null)} title="Editar foto"
        footer={<><Button variant="ghost" onClick={() => setEdit(null)} disabled={busy}>Cancelar</Button><Button onClick={saveEdit} loading={busy} disabled={!draft.alt.trim()}>Salvar</Button></>}>
        <div className="space-y-4">
          <Field label="Descrição da imagem" value={draft.alt} maxLength={200} onChange={(e) => setDraft({ ...draft, alt: e.target.value })} hint="Lida por leitores de tela. Ex.: “Alongamento amendoado nude com francesinha branca”." />
          <Field label="Legenda" optional value={draft.caption} maxLength={200} onChange={(e) => setDraft({ ...draft, caption: e.target.value })} />
          <Select label="Serviço relacionado" value={draft.serviceId} onChange={(e) => setDraft({ ...draft, serviceId: e.target.value })}>
            <option value="">Nenhum</option>
            {(services ?? []).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </Select>
          <Field label="Estilos" optional value={draft.tags} onChange={(e) => setDraft({ ...draft, tags: e.target.value })} hint="Separados por vírgula: Francesinha, Nail art…" />
        </div>
      </Modal>

      <Modal open={!!removing} onClose={() => setRemoving(null)} title="Excluir esta foto?" description="Ela sai do site e do painel. Para só esconder, use o botão de ocultar."
        footer={<><Button variant="ghost" onClick={() => setRemoving(null)} disabled={busy}>Manter</Button><Button variant="danger" onClick={remove} loading={busy}>Excluir</Button></>}>
        {removing && <PhotoSlot src={removing.url} label={removing.alt} className="mx-auto aspect-[4/5] w-40" />}
      </Modal>
    </>
  );
}
