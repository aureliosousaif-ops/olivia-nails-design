import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Check, Clock, User } from "lucide-react";
import { ButtonLink } from "@/components/ui/button";
import { PhotoSlot } from "@/components/ui/primitives";
import { Container, ServiceRow } from "@/components/site/section";
import { formatDuration, formatPrice } from "@/lib/format";
import { getCatalog, getGallery, getSettings } from "@/lib/server-api";

export async function generateStaticParams() {
  const { services } = await getCatalog();
  // Com Cache Components é preciso ao menos um parâmetro; sem API no build, o placeholder vira 404.
  return services.length ? services.map((s) => ({ slug: s.slug })) : [{ slug: "__indisponivel__" }];
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const { services } = await getCatalog();
  return { title: services.find((s) => s.slug === slug)?.name ?? "Serviço" };
}

export default async function ServicePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [{ services, categories }, settings, photos] = await Promise.all([getCatalog(), getSettings(), getGallery()]);
  const s = services.find((x) => x.slug === slug);
  if (!s) notFound();
  const categoryName = categories.find((c) => c.id === s.categoryId)?.name ?? "";
  const own = photos.filter((p) => p.serviceId === s.id);
  const deposit = settings.deposit_default.toLocaleString("pt-BR", { minimumFractionDigits: 2 });
  const related = services.filter((x) => x.id !== s.id && x.categoryId === s.categoryId).concat(services.filter((x) => x.id !== s.id && x.categoryId !== s.categoryId)).slice(0, 3);

  return (
    <>
      <Container className="pt-8 pb-24 md:pt-12">
        <Link href="/servicos" className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-ink-muted hover:text-ink">
          <ArrowLeft className="size-4" /> Todos os serviços
        </Link>
        <div className="mt-6 grid gap-10 md:grid-cols-12 md:gap-14">
          <div className="grid grid-cols-6 gap-3 md:col-span-7">
            <PhotoSlot tone={s.tone} src={own[0]?.url} sizes="(min-width: 768px) 55vw, 100vw" className="col-span-6 aspect-[4/5] md:aspect-[5/5]" label={own[0]?.alt ?? "Foto do serviço a definir"} />
            <PhotoSlot tone="#F1E8E1" src={own[1]?.url} label={own[1]?.alt} className="col-span-3 aspect-square" />
            <PhotoSlot tone="#E7DDF0" src={own[2]?.url} label={own[2]?.alt} className="col-span-3 aspect-square" />
          </div>
          <div className="md:col-span-5">
            <div className="md:sticky md:top-28">
              <p className="eyebrow text-gold">{categoryName}</p>
              <h1 className="mt-3 font-serif text-[clamp(40px,5vw,60px)] leading-[1.02] tracking-tight">{s.name}</h1>
              <p className="mt-5 text-[17px] leading-relaxed text-ink-muted">{s.description}</p>

              <dl className="mt-8 grid grid-cols-2 border-y border-line">
                <div className="border-r border-line py-5 pr-4">
                  <dt className="flex items-center gap-1.5 text-sm text-ink-soft"><Clock className="size-4" /> Duração</dt>
                  <dd className="num mt-1 text-xl font-semibold">{formatDuration(s.duration)}</dd>
                </div>
                <div className="py-5 pl-5">
                  <dt className="text-sm text-ink-soft">{s.priceFrom ? "A partir de" : "Valor"}</dt>
                  <dd className="num mt-1 text-xl font-semibold">{formatPrice(s.price)}</dd>
                </div>
              </dl>
              <p className="mt-4 flex items-center gap-2 text-sm text-ink-muted"><User className="size-4" /> Com Olívia · sinal de R$ {deposit} para reservar</p>

              <div className="mt-8 hidden md:block">
                <ButtonLink href={`/agendar?servico=${s.slug}`} size="lg" className="w-full">Agendar este serviço</ButtonLink>
              </div>

              <h2 className="mt-10 font-serif text-2xl">O que inclui</h2>
              <ul className="mt-4 space-y-3 text-[15px]">
                {s.includes.map((i) => (
                  <li key={i} className="flex gap-3"><Check className="mt-0.5 size-4 shrink-0 text-gold" />{i}</li>
                ))}
              </ul>
              {s.care.length > 0 && (
                <>
                  <h2 className="mt-10 font-serif text-2xl">Cuidados</h2>
                  <ul className="mt-4 space-y-2 text-[15px] text-ink-muted">
                    {s.care.map((c) => <li key={c}>— {c}</li>)}
                  </ul>
                </>
              )}
              <p className="mt-10 rounded-xl bg-sand/70 p-4 text-sm text-ink-muted">Conteúdo de exemplo: descrição, valor e duração serão definidos pela proprietária.</p>
            </div>
          </div>
        </div>

        <section className="mt-24">
          <h2 className="font-serif text-3xl">Combina com</h2>
          <ul className="mt-6 border-t border-line">
            {related.map((r) => <ServiceRow key={r.id} s={r} index={services.indexOf(r)} />)}
          </ul>
        </section>
      </Container>

      {/* Barra de ação mobile: preço + agendar */}
      <div className="fixed inset-x-0 bottom-0 z-40 flex items-center gap-4 border-t border-line bg-pearl/95 px-4 pt-3 pb-[max(12px,env(safe-area-inset-bottom))] backdrop-blur-md md:hidden">
        <div className="min-w-0">
          <p className="num font-semibold">{formatPrice(s.price)}</p>
          <p className="num text-xs text-ink-muted">{formatDuration(s.duration)}</p>
        </div>
        <ButtonLink href={`/agendar?servico=${s.slug}`} size="lg" className="flex-1">Agendar</ButtonLink>
      </div>
    </>
  );
}
