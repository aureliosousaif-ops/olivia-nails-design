import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { getPolicies } from "@/lib/server-api";

export async function Footer() {
  const policies = await getPolicies();
  return (
    <footer className="bg-ink pb-28 text-pearl md:pb-10">
      <div className="mx-auto max-w-[1240px] px-6 pt-20 md:px-10">
        <div className="grid gap-12 border-b border-pearl/15 pb-16 md:grid-cols-12">
          <div className="md:col-span-6">
            <p className="font-serif text-[clamp(44px,7vw,88px)] leading-[0.95] italic">Olívia</p>
            <p className="mt-2 text-[10px] font-semibold tracking-[0.32em] text-gold">NAILS DESIGNER</p>
            <p className="mt-8 max-w-sm font-serif text-xl leading-snug text-pearl/80">“Sua beleza, meu cuidado e um toque de magia em cada detalhe.”</p>
          </div>
          <div className="md:col-span-3">
            <p className="eyebrow text-pearl/50">Visite</p>
            <address className="mt-4 space-y-1 text-[15px] leading-relaxed text-pearl/85 not-italic">
              <span className="block">{policies.address.line}</span>
              <span className="block">{policies.address.district}</span>
              <span className="block text-pearl/55">{policies.address.reference}</span>
              <span className="block text-pearl/55">{policies.address.city}</span>
            </address>
          </div>
          <div className="md:col-span-3">
            <p className="eyebrow text-pearl/50">Navegue</p>
            <ul className="mt-4 space-y-2.5 text-[15px]">
              {[
                ["/servicos", "Serviços"],
                ["/galeria", "Galeria"],
                ["/sobre", "O estúdio"],
                ["/contato", "Contato e políticas"],
                ["/agendar", "Agendar horário"],
              ].map(([h, l]) => (
                <li key={h}>
                  <Link href={h} className="text-pearl/85 hover:text-pearl">{l}</Link>
                </li>
              ))}
              <li>
                <a href={policies.instagram} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-pearl/85 hover:text-pearl">
                  Instagram <ArrowUpRight className="size-3.5" />
                </a>
              </li>
            </ul>
          </div>
        </div>
        <div className="flex flex-col gap-3 pt-8 text-[13px] text-pearl/50 md:flex-row md:justify-between">
          <p>© 2026 Olívia Nails Design · CNPJ a confirmar</p>
          <Link href="/painel/login" className="hover:text-pearl">Área da profissional</Link>
        </div>
      </div>
    </footer>
  );
}
