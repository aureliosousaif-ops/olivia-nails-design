"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight, ImageOff } from "lucide-react";
import { Container } from "@/components/site/section";
import { ButtonLink } from "@/components/ui/button";
import { Chip, EmptyState, Modal, PhotoSlot } from "@/components/ui/primitives";
import { cn } from "@/lib/cn";
import type { GalleryItem } from "@/lib/types";

const tones = ["#EADCD3", "#E7DDF0", "#EFD3D2", "#F1E8E1", "#E9E2EC", "#EDE6E1"];

type Photo = GalleryItem & { tag: string; tone: string; tall: boolean; service?: { name: string; slug: string } };

export function GalleryGrid({ photos, services, instagram }: { photos: GalleryItem[]; services: { id: number; name: string; slug: string }[]; instagram: string }) {
  const [tag, setTag] = useState("Todos");
  const [open, setOpen] = useState<number | null>(null);
  const items: Photo[] = photos.map((p, i) => ({
    ...p,
    tag: p.tags[0] ?? "Trabalhos",
    tone: tones[i % tones.length],
    tall: i % 5 === 0 || i % 7 === 3,
    service: services.find((s) => s.id === p.serviceId),
  }));
  const tags = ["Todos", ...Array.from(new Set(photos.flatMap((p) => p.tags)))];
  const list = items.filter((i) => tag === "Todos" || i.tags.includes(tag));
  const current = open === null ? null : list[open];

  return (
    <>
      <div className="sticky top-20 z-20 border-y border-line bg-pearl/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1240px] gap-2 overflow-x-auto px-6 py-3 [scrollbar-width:none] md:px-10" role="toolbar" aria-label="Filtrar por estilo">
          {tags.map((t) => (
            <Chip key={t} active={tag === t} onClick={() => setTag(t)}>{t}</Chip>
          ))}
        </div>
      </div>
      <Container className="pt-8 pb-24">
        {list.length === 0 ? (
          photos.length === 0 ? (
            <EmptyState icon={ImageOff} title="Portfólio em atualização" text="As fotos dos trabalhos estão sendo selecionadas. Enquanto isso, veja as novidades no Instagram." action={<ButtonLink href={instagram} variant="secondary">Abrir o Instagram</ButtonLink>} />
          ) : (
            <EmptyState icon={ImageOff} title="Nenhum trabalho aqui ainda" text="Ainda não há fotos publicadas neste estilo. Veja outros estilos ou fale com a Olívia sobre o que você imagina." action={<Chip onClick={() => setTag("Todos")}>Ver todos os estilos</Chip>} />
          )
        ) : (
          <div className="columns-2 gap-3 md:columns-3 md:gap-5 lg:columns-4">
            {list.map((it, idx) => (
              <button key={it.id} onClick={() => setOpen(idx)} className="group mb-3 block w-full break-inside-avoid overflow-hidden rounded-[var(--radius-card)] text-left md:mb-5" aria-label={`Ampliar: ${it.alt}`}>
                <PhotoSlot tone={it.tone} src={it.url} label={it.alt} sizes="(min-width: 1024px) 25vw, (min-width: 768px) 33vw, 50vw" className={cn("transition-transform duration-500 group-hover:scale-[1.02]", it.tall ? "aspect-[3/4]" : "aspect-[4/5]")} />
              </button>
            ))}
          </div>
        )}
      </Container>

      <Modal open={!!current} onClose={() => setOpen(null)} title={current ? current.caption || current.tag : ""} description={current?.service ? `Serviço: ${current.service.name}` : undefined} wide
        footer={current && (
          <>
            <div className="mr-auto flex gap-1">
              <button aria-label="Anterior" disabled={open === 0} onClick={() => setOpen((o) => (o ?? 0) - 1)} className="grid size-11 place-items-center rounded-full hover:bg-ink/5 disabled:opacity-30"><ChevronLeft className="size-5" /></button>
              <button aria-label="Próxima" disabled={open === list.length - 1} onClick={() => setOpen((o) => (o ?? 0) + 1)} className="grid size-11 place-items-center rounded-full hover:bg-ink/5 disabled:opacity-30"><ChevronRight className="size-5" /></button>
            </div>
            <ButtonLink href={current.service ? `/agendar?servico=${current.service.slug}` : "/agendar"}>Quero este estilo</ButtonLink>
          </>
        )}>
        {current && <PhotoSlot tone={current.tone} src={current.url} sizes="(min-width: 768px) 720px, 100vw" className="aspect-[4/5] w-full" label={current.alt} />}
      </Modal>
    </>
  );
}
