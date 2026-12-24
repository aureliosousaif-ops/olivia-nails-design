import Image from "next/image";
import { ArrowUpRight, Clock, MapPin } from "lucide-react";
import { ButtonLink } from "@/components/ui/button";
import { PhotoSlot } from "@/components/ui/primitives";
import { Accent, ArrowLink, Container, SectionHead, ServiceRow } from "@/components/site/section";
import { instagramUrl } from "@/lib/format";
import { getCatalog, getGallery, getSettings } from "@/lib/server-api";

const gallery = ["#EADCD3", "#E7DDF0", "#EFD3D2", "#F1E8E1", "#E9E2EC", "#EDE6E1"];

export default async function Home() {
  const [{ services }, settings, photos] = await Promise.all([getCatalog(), getSettings(), getGallery(true)]);
  const featured = services.filter((s) => s.featured);
  const policies = {
    deposit: settings.deposit_default.toLocaleString("pt-BR", { minimumFractionDigits: 2 }),
    lateTolerance: settings.late_tolerance_minutes,
    rescheduleHours: settings.reschedule_min_hours,
    address: { line: settings.address_line, district: settings.address_district, reference: settings.address_reference },
    instagram: instagramUrl(settings.instagram),
    instagramHandle: settings.instagram,
  };
  const photo = (i: number) => photos[i] ?? null;
  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([settings.address_line, settings.address_district, settings.address_city].filter(Boolean).join(", "))}`;
  const diferenciais = [
    { t: "Hora marcada, só para você", d: "Atendimento individual e com horário reservado. Seu momento não é dividido." },
    { t: "Seu modelo, planejado antes", d: "Você conta o procedimento e a referência no agendamento, e o tempo certo fica reservado." },
    { t: "Regras claras desde o início", d: `Sinal de R$ ${policies.deposit} abatido no dia, tolerância de ${policies.lateTolerance} minutos e remarcação com ${policies.rescheduleHours} h.` },
    { t: "Pague como preferir", d: "PIX, cartão de débito ou crédito e dinheiro." },
  ];
  return (
    <>
      {/* HERO */}
      <section className="relative overflow-hidden">
        <Container className="grid items-center gap-12 pt-8 pb-20 md:grid-cols-12 md:gap-8 md:pt-14 md:pb-28">
          <div className="rise md:col-span-7 md:pr-6">
            <p className="eyebrow flex items-center gap-3 text-ink-muted">
              <span className="h-px w-8 bg-gold" aria-hidden /> Nail designer · {policies.address.district}
            </p>
            <h1 className="mt-6 font-serif text-[clamp(46px,7vw,96px)] leading-[0.98] tracking-[-0.02em]">
              Unhas que <Accent>abraçam</Accent> a sua melhor versão.
            </h1>
            <p className="mt-8 max-w-[44ch] text-[17px] leading-relaxed text-ink-muted">
              Um estúdio pensado para o seu momento de autocuidado: atendimento individual, com hora marcada, e cada detalhe
              planejado com você.
            </p>
            <div className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-5">
              <ButtonLink href="/agendar" size="lg">Agendar meu horário</ButtonLink>
              <ArrowLink href="/servicos">Ver serviços e valores</ArrowLink>
            </div>
            <dl className="mt-14 grid max-w-lg grid-cols-3 gap-6 border-t border-line pt-6 text-sm">
              <div>
                <dt className="text-ink-soft">Sinal</dt>
                <dd className="num mt-1 font-semibold">R$ {policies.deposit}</dd>
              </div>
              <div>
                <dt className="text-ink-soft">Tolerância</dt>
                <dd className="num mt-1 font-semibold">{policies.lateTolerance} min</dd>
              </div>
              <div>
                <dt className="text-ink-soft">Remarcação</dt>
                <dd className="num mt-1 font-semibold">{policies.rescheduleHours} h antes</dd>
              </div>
            </dl>
          </div>
          <div className="relative mx-auto w-full max-w-[420px] md:col-span-5 md:max-w-none">
            <div className="almond pointer-events-none absolute -inset-4 border border-gold/70 md:-inset-6" aria-hidden />
            <div className="almond relative aspect-[3/4] overflow-hidden bg-sand">
              <Image src="/img/olivia.jpg" alt="Olívia em seu estúdio, com o logotipo dourado ao fundo" fill priority sizes="(min-width: 768px) 40vw, 90vw" className="object-cover object-[50%_30%]" />
            </div>
            <p className="absolute -bottom-2 left-1/2 -translate-x-1/2 rounded-full bg-pearl px-4 py-1.5 text-xs whitespace-nowrap text-ink-muted shadow-[var(--shadow-soft)]">
              Olívia, no estúdio
            </p>
          </div>
        </Container>
      </section>

      {/* SERVIÇOS */}
      <section className="border-t border-line bg-porcelain py-20 md:py-28">
        <Container>
          <SectionHead index="01" kicker="Serviços" title={<>Do clássico ao <Accent>detalhe</Accent> que é só seu.</>} action={{ href: "/servicos", label: "Todos os serviços" }} />
          <ul className="border-t border-line">
            {featured.map((s, i) => (
              <ServiceRow key={s.id} s={s} index={i} />
            ))}
          </ul>
        </Container>
      </section>

      {/* GALERIA */}
      <section className="py-20 md:py-28">
        <Container>
          <SectionHead index="02" kicker="Portfólio" title={<>Trabalhos <Accent>recentes</Accent></>} action={{ href: "/galeria", label: "Ver galeria completa" }} />
          <div className="grid grid-cols-2 gap-3 md:grid-cols-12 md:grid-rows-[clamp(220px,24vw,340px)_clamp(220px,24vw,340px)] md:gap-5">
            <PhotoSlot tone={gallery[0]} src={photo(0)?.url} className="col-span-2 aspect-[4/3] md:col-span-5 md:row-span-2 md:aspect-auto" label={photo(0)?.alt ?? "Foto do portfólio a definir"} />
            <PhotoSlot tone={gallery[1]} src={photo(1)?.url} label={photo(1)?.alt} className="aspect-[4/5] md:col-span-4 md:aspect-auto" />
            <PhotoSlot tone={gallery[2]} src={photo(2)?.url} label={photo(2)?.alt} className="aspect-[4/5] md:col-span-3 md:aspect-auto" />
            <PhotoSlot tone={gallery[3]} src={photo(3)?.url} label={photo(3)?.alt} className="aspect-[4/5] md:col-span-3 md:aspect-auto" />
            <PhotoSlot tone={gallery[4]} src={photo(4)?.url} label={photo(4)?.alt} className="aspect-[4/5] md:col-span-4 md:aspect-auto" />
          </div>
        </Container>
      </section>

      {/* DIFERENCIAIS */}
      <section className="bg-sand/60 py-20 md:py-28">
        <Container className="grid gap-14 md:grid-cols-12">
          <div className="md:col-span-4">
            <SectionHead index="03" kicker="Por que a Olívia" title={<>Cuidado que se <Accent>sente</Accent>.</>} className="mb-0 md:mb-0" />
          </div>
          <ol className="grid gap-x-10 gap-y-12 sm:grid-cols-2 md:col-span-8">
            {diferenciais.map((d, i) => (
              <li key={d.t} className="border-t border-ink/15 pt-6">
                <span className="num text-sm text-gold">0{i + 1}</span>
                <h3 className="mt-3 font-serif text-[26px] leading-tight">{d.t}</h3>
                <p className="mt-3 text-[15px] leading-relaxed text-ink-muted">{d.d}</p>
              </li>
            ))}
          </ol>
        </Container>
      </section>

      {/* INSTAGRAM */}
      <section className="border-t border-line bg-porcelain py-20 md:py-24">
        <Container>
          <div className="flex flex-col gap-10 md:flex-row md:items-center md:justify-between">
            <div className="max-w-md">
              <p className="eyebrow flex items-center gap-3 text-ink-muted"><span className="num text-gold">04</span><span className="h-px w-8 bg-gold/60" />Instagram</p>
              <a href={policies.instagram} target="_blank" rel="noreferrer" className="group mt-4 inline-flex items-center gap-2 font-serif text-[clamp(30px,4vw,46px)] leading-tight hover:text-plum">
                {policies.instagramHandle}
                <ArrowUpRight className="size-7 transition-transform group-hover:-translate-y-1 group-hover:translate-x-1" />
              </a>
              <p className="mt-4 text-[15px] text-ink-muted">Novidades, agenda aberta e bastidores do estúdio.</p>
            </div>
            <div className="grid grid-cols-4 gap-2 md:w-[52%]">
              {gallery.slice(0, 4).map((t, i) => (
                <PhotoSlot key={i} tone={t} src={photo(i)?.url} sizes="13vw" className="aspect-square" label={photo(i)?.alt ?? "Post"} />
              ))}
            </div>
          </div>
        </Container>
      </section>

      {/* CONTATO */}
      <section className="py-20 md:py-28">
        <Container className="grid gap-12 md:grid-cols-12">
          <div className="md:col-span-5">
            <SectionHead index="05" kicker="Visite o estúdio" title={<>Será um prazer <Accent>recebê-la</Accent>.</>} className="mb-8 md:mb-8" />
            <div className="space-y-6 text-[15px]">
              <p className="flex gap-3"><MapPin className="mt-0.5 size-5 shrink-0 text-gold" aria-hidden /><span>{policies.address.line}<br />{policies.address.district}<br /><span className="text-ink-muted">{policies.address.reference}</span></span></p>
              <p className="flex gap-3"><Clock className="mt-0.5 size-5 shrink-0 text-gold" aria-hidden /><span>Atendimento com hora marcada<br /><span className="text-ink-muted">Horário regular a confirmar com a proprietária</span></span></p>
            </div>
            <div className="mt-10 flex flex-wrap gap-3">
              <ButtonLink href="/agendar">Agendar horário</ButtonLink>
              <ButtonLink href="/contato" variant="secondary">Contato e políticas</ButtonLink>
            </div>
          </div>
          <a href={mapsUrl} target="_blank" rel="noreferrer" className="photo-slot group relative block min-h-72 overflow-hidden rounded-[var(--radius-card)] md:col-span-7" style={{ ["--slot" as string]: "#E9E2EC" }} aria-label="Abrir o endereço do estúdio no Google Maps (nova aba)">
            <svg className="absolute inset-0 size-full text-ink/[.07]" aria-hidden>
              <defs><pattern id="g" width="48" height="48" patternUnits="userSpaceOnUse"><path d="M48 0H0V48" fill="none" stroke="currentColor" /></pattern></defs>
              <rect width="100%" height="100%" fill="url(#g)" />
            </svg>
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-center">
              <span className="almond mx-auto grid h-14 w-11 place-items-center bg-plum text-pearl shadow-[var(--shadow-lift)]"><MapPin className="size-5" /></span>
              <p className="mt-3 inline-flex items-center gap-1 rounded-full bg-pearl px-3 py-1.5 text-xs font-semibold text-plum group-hover:underline">Como chegar <ArrowUpRight className="size-3.5" aria-hidden /></p>
            </div>
          </a>
        </Container>
      </section>
    </>
  );
}
