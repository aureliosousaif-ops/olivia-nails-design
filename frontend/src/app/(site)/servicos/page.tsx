import type { Metadata } from "next";
import { Info } from "lucide-react";
import { Accent, Container, ServiceRow } from "@/components/site/section";
import { CategoryFilter } from "./filter";
import { Alert } from "@/components/ui/primitives";
import { getCatalog } from "@/lib/server-api";

export const metadata: Metadata = { title: "Serviços" };

export default async function ServicesPage() {
  const { categories, services, offline } = await getCatalog();
  return (
    <>
      <Container className="pt-10 pb-12 md:pt-16 md:pb-16">
        <p className="eyebrow text-ink-muted">Serviços e valores</p>
        <h1 className="mt-4 max-w-3xl font-serif text-[clamp(44px,6.4vw,84px)] leading-[1] tracking-tight">
          Escolha o seu <Accent>cuidado</Accent>.
        </h1>
        <p className="mt-6 max-w-xl text-[17px] text-ink-muted">Duração e valor de cada serviço, para você planejar o seu horário sem surpresas.</p>
      </Container>
      {categories.length > 0 && <CategoryFilter categories={categories} />}
      <Container className="pb-24">
        {offline && (
          <Alert tone="warning" title="Catálogo indisponível no momento">
            Não conseguimos carregar os serviços agora. Atualize a página em instantes.
          </Alert>
        )}
        {categories.map((c) => {
          const list = services.filter((s) => s.categoryId === c.id);
          if (!list.length) return null;
          return (
            <section key={c.id} id={c.slug} className="scroll-mt-40 pt-14">
              <h2 className="eyebrow flex items-center gap-3 text-ink-muted">
                <span className="h-px w-8 bg-gold" aria-hidden />
                {c.name}
              </h2>
              <ul className="mt-4 border-t border-line">
                {list.map((s) => (
                  <ServiceRow key={s.id} s={s} index={services.indexOf(s)} />
                ))}
              </ul>
            </section>
          );
        })}
        <div className="mt-14 flex gap-3 rounded-[var(--radius-card)] bg-sand/70 p-6 text-[15px] text-ink-muted">
          <Info className="mt-0.5 size-5 shrink-0 text-plum" aria-hidden />
          <p>
            Valores podem variar conforme o modelo escolhido. Se você tem aplicação feita em outro lugar, informe no
            agendamento para que o tempo de remoção seja reservado.
          </p>
        </div>
      </Container>
    </>
  );
}
