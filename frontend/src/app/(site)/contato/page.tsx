import type { Metadata } from "next";
import { ArrowUpRight, Clock, MapPin, MessageCircle } from "lucide-react";
import { Button, ButtonLink } from "@/components/ui/button";
import { Accent, Container } from "@/components/site/section";
import { whatsappUrl } from "@/lib/format";
import { getPolicies, type Policies } from "@/lib/server-api";

export const metadata: Metadata = { title: "Contato e políticas" };

const rulesFor = (policies: Policies) => [
  { t: "Sinal de agendamento", d: `Para confirmar o horário é necessário um sinal de R$ ${policies.deposit}, abatido do valor total no dia do atendimento. O sinal não é reembolsável em caso de desistência, cancelamento ou ausência.` },
  { t: "Tolerância de atraso", d: `A tolerância máxima é de ${policies.lateTolerance} minutos. Após esse período, o horário é cancelado para não comprometer os atendimentos seguintes.` },
  { t: "Remarcação", d: `Pedidos de remarcação com pelo menos ${policies.rescheduleHours} horas de antecedência, sujeitos à disponibilidade da agenda.` },
  { t: "Remoção de aplicação anterior", d: "Se for necessário remover uma aplicação anterior e reaplicar, informe com antecedência para que o tempo necessário seja reservado." },
  { t: "Seu modelo", d: "Ao agendar, informe o procedimento e o modelo de decoração ou formato desejado." },
  { t: "Formas de pagamento", d: `${policies.payments.join(" · ")}. Não são realizados atendimentos fiados.` },
  { t: "Privacidade", d: "Seus dados são usados apenas para o agendamento e o contato sobre o atendimento. Texto completo da política de privacidade (LGPD) a redigir." },
];

export default async function ContactPage() {
  const policies = await getPolicies();
  const rules = rulesFor(policies);
  return (
    <Container className="pt-10 pb-24 md:pt-16">
      <p className="eyebrow text-ink-muted">Contato</p>
      <h1 className="mt-4 max-w-3xl font-serif text-[clamp(44px,6.4vw,84px)] leading-[1] tracking-tight">
        Vamos <Accent>conversar</Accent>?
      </h1>

      <div className="mt-14 grid gap-5 md:grid-cols-3">
        <div className="rounded-[var(--radius-card)] bg-plum p-8 text-pearl">
          <MessageCircle className="size-6 text-gold" strokeWidth={1.5} />
          <h2 className="mt-6 font-serif text-2xl">WhatsApp</h2>
          {policies.whatsapp ? (
            <>
              <p className="mt-2 text-sm text-pearl/70">Dúvidas, remarcações e envio do comprovante do sinal.</p>
              <ButtonLink href={whatsappUrl(policies.whatsapp, "Olá, Olívia! Vim pelo site.")} variant="inverse" className="mt-8">Chamar no WhatsApp</ButtonLink>
            </>
          ) : (
            <>
              <p className="mt-2 text-sm text-pearl/70">Número comercial ainda não cadastrado. Enquanto isso, fale pelo Instagram.</p>
              <Button variant="inverse" className="mt-8" disabled>Chamar no WhatsApp</Button>
            </>
          )}
        </div>
        <div className="rounded-[var(--radius-card)] border border-line bg-porcelain p-8">
          <MapPin className="size-6 text-gold" strokeWidth={1.5} />
          <h2 className="mt-6 font-serif text-2xl">Endereço</h2>
          <p className="mt-2 text-[15px] text-ink-muted">{policies.address.line}<br />{policies.address.district}<br />{policies.address.reference}</p>
          <p className="mt-2 text-sm text-ink-soft">{policies.address.city}</p>
        </div>
        <div className="rounded-[var(--radius-card)] border border-line bg-porcelain p-8">
          <Clock className="size-6 text-gold" strokeWidth={1.5} />
          <h2 className="mt-6 font-serif text-2xl">Horários</h2>
          <p className="mt-2 text-[15px] text-ink-muted">Somente com hora marcada. Horário regular a confirmar.</p>
          <a href={policies.instagram} target="_blank" rel="noreferrer" className="mt-8 inline-flex min-h-11 items-center gap-1.5 font-semibold text-rose hover:underline">
            {policies.instagramHandle} <ArrowUpRight className="size-4" />
          </a>
        </div>
      </div>

      <section id="politicas" className="mt-24 grid gap-10 md:grid-cols-12">
        <div className="md:col-span-4">
          <p className="eyebrow text-ink-muted">Políticas</p>
          <h2 className="mt-4 font-serif text-[clamp(32px,4vw,48px)] leading-[1.05]">Informações de <Accent>atendimento</Accent></h2>
          <p className="mt-4 text-[15px] text-ink-muted">Conforme o protocolo publicado pela Olívia.</p>
        </div>
        <div className="divide-y divide-line border-y border-line md:col-span-8">
          {rules.map((r) => (
            <details key={r.t} className="group py-1" open={r.t === "Sinal de agendamento"}>
              <summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-4 font-serif text-[22px] [&::-webkit-details-marker]:hidden">
                {r.t}
                <span className="grid size-8 shrink-0 place-items-center rounded-full border border-line text-ink-muted transition-transform group-open:rotate-45" aria-hidden>+</span>
              </summary>
              <p className="pb-6 text-[15px] leading-relaxed text-ink-muted">{r.d}</p>
            </details>
          ))}
        </div>
      </section>

      <div className="mt-20 flex flex-col items-start gap-6 rounded-[var(--radius-card)] bg-sand/70 p-8 md:flex-row md:items-center md:justify-between md:p-12">
        <p className="font-serif text-3xl">Pronta para o seu horário?</p>
        <ButtonLink href="/agendar" size="lg">Agendar online</ButtonLink>
      </div>
    </Container>
  );
}
