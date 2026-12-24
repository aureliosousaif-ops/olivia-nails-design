import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { LoginForm } from "./form";

export const metadata: Metadata = { title: "Entrar no painel" };

export default function LoginPage() {
  return (
    <div className="grid min-h-dvh lg:grid-cols-2">
      <div className="relative hidden overflow-hidden bg-ink lg:block">
        <Image src="/img/olivia.jpg" alt="" fill priority sizes="50vw" className="object-cover object-[50%_30%] opacity-70" />
        <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/30 to-transparent" />
        <div className="absolute inset-x-12 bottom-12 text-pearl">
          <p className="font-serif text-5xl italic">Olívia</p>
          <p className="mt-1 text-[10px] font-semibold tracking-[0.32em] text-gold">NAILS DESIGNER</p>
          <p className="mt-6 max-w-sm font-serif text-2xl leading-snug text-pearl/85">Sua agenda, suas clientes e o seu caixa em um só lugar.</p>
        </div>
      </div>
      <div className="flex flex-col px-6 py-10 md:px-16">
        <Link href="/" className="text-sm text-ink-muted hover:text-ink">← Voltar ao site</Link>
        <div className="m-auto w-full max-w-sm py-12">
          <p className="font-serif text-3xl italic text-plum lg:hidden">Olívia</p>
          <h1 className="mt-6 font-serif text-[40px] leading-tight lg:mt-0">Entrar no painel</h1>
          <p className="mt-2 text-[15px] text-ink-muted">Área exclusiva da profissional.</p>
          <Suspense>
            <LoginForm />
          </Suspense>
        </div>
        <p className="text-center text-xs text-ink-soft">Acesso restrito à equipe do estúdio</p>
      </div>
    </div>
  );
}
