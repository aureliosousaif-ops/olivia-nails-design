import type { Metadata } from "next";
import Image from "next/image";
import { ButtonLink } from "@/components/ui/button";
import { PhotoSlot } from "@/components/ui/primitives";
import { Accent, Container, SectionHead } from "@/components/site/section";

export const metadata: Metadata = { title: "O estúdio" };

const valores = [
  { t: "Acolhimento", d: "Cada cliente é recebida com tempo e atenção. O horário é seu." },
  { t: "Organização", d: "Agenda com hora marcada, protocolo claro e planejamento do modelo antes do atendimento." },
  { t: "Detalhe", d: "Do formato da unha ao último ponto de brilho, nada é feito no automático." },
];

export default function AboutPage() {
  return (
    <>
      <Container className="grid gap-12 pt-10 pb-20 md:grid-cols-12 md:pt-16 md:pb-28">
        <div className="md:col-span-6 md:pt-10">
          <p className="eyebrow text-ink-muted">O estúdio</p>
          <h1 className="mt-4 font-serif text-[clamp(44px,6.4vw,84px)] leading-[1] tracking-tight">
            Prazer, eu sou a <Accent>Olívia</Accent>.
          </h1>
          <div className="mt-8 max-w-[52ch] space-y-5 text-[17px] leading-relaxed text-ink-muted">
            <p>Espaço reservado para a história da Olívia, escrita por ela: como começou, o que a inspira e o que cada cliente pode esperar do atendimento.</p>
            <p>O estúdio nasceu de uma bancada simples e hoje tem um espaço próprio, pensado para que cada atendimento seja um momento de autocuidado.</p>
          </div>
          <p className="mt-10 font-serif text-2xl italic text-plum">“Unhas que abraçam a sua melhor versão.”</p>
        </div>
        <div className="relative md:col-span-5 md:col-start-8">
          <div className="almond relative aspect-[3/4] overflow-hidden bg-sand">
            <Image src="/img/olivia.jpg" alt="Olívia no estúdio" fill sizes="(min-width: 768px) 36vw, 90vw" className="object-cover object-[50%_30%]" />
          </div>
        </div>
      </Container>

      <section className="bg-porcelain py-20 md:py-28">
        <Container>
          <SectionHead kicker="O espaço" title={<>Um lugar feito para <Accent>desacelerar</Accent>.</>} />
          <div className="grid grid-cols-2 gap-3 md:grid-cols-12 md:gap-5">
            <PhotoSlot tone="#EADCD3" className="col-span-2 aspect-[16/10] md:col-span-8" label="Foto do estúdio a definir" />
            <PhotoSlot tone="#F1E8E1" className="aspect-[4/5] md:col-span-4 md:aspect-auto" />
            <PhotoSlot tone="#E7DDF0" className="aspect-[4/5] md:col-span-4" />
            <PhotoSlot tone="#EFD3D2" className="col-span-2 aspect-[16/10] md:col-span-8 md:aspect-auto" />
          </div>
        </Container>
      </section>

      <section className="py-20 md:py-28">
        <Container>
          <SectionHead kicker="O que guia o trabalho" title={<>Três <Accent>compromissos</Accent>.</>} />
          <ol className="grid gap-10 md:grid-cols-3">
            {valores.map((v, i) => (
              <li key={v.t} className="border-t border-ink/15 pt-6">
                <span className="num text-sm text-gold">0{i + 1}</span>
                <h3 className="mt-3 font-serif text-3xl">{v.t}</h3>
                <p className="mt-3 text-[15px] leading-relaxed text-ink-muted">{v.d}</p>
              </li>
            ))}
          </ol>
          <p className="mt-10 text-[13px] text-ink-soft">Textos de exemplo, a validar com a proprietária. Itens de biossegurança só serão incluídos se confirmados.</p>
          <div className="mt-12"><ButtonLink href="/agendar" size="lg">Agendar meu horário</ButtonLink></div>
        </Container>
      </section>
    </>
  );
}
