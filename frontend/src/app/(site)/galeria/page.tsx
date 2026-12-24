import type { Metadata } from "next";
import { Accent, Container } from "@/components/site/section";
import { getCatalog, getGallery, getPolicies } from "@/lib/server-api";
import { GalleryGrid } from "./grid";

export const metadata: Metadata = { title: "Galeria" };

export default async function GalleryPage() {
  const [photos, { services }, policies] = await Promise.all([getGallery(), getCatalog(), getPolicies()]);
  return (
    <>
      <Container className="pt-10 pb-10 md:pt-16 md:pb-14">
        <p className="eyebrow text-ink-muted">Galeria de trabalhos</p>
        <h1 className="mt-4 max-w-3xl font-serif text-[clamp(44px,6.4vw,84px)] leading-[1] tracking-tight">
          Cada mão, uma <Accent>história</Accent>.
        </h1>
        <p className="mt-6 max-w-xl text-[17px] text-ink-muted">Encontre a inspiração para o seu próximo horário e agende com a referência escolhida.</p>
      </Container>
      <GalleryGrid photos={photos} services={services.map(({ id, name, slug }) => ({ id, name, slug }))} instagram={policies.instagram} />
    </>
  );
}
