"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { PanelSession, useMe } from "./session";
import {
  BarChart3, Bell, CalendarDays, ClipboardList, FolderTree, Home, Images, LogOut, Menu, Plus, Search, Settings, Sparkles, UserRound, Users, Wallet, X,
} from "lucide-react";
import { Dropdown } from "@/components/ui/primitives";
import { api } from "@/lib/api";
import { cn } from "@/lib/cn";
import { toISODate } from "@/lib/format";
import { useApi } from "@/lib/use-api";
import type { Me, Paginated, PanelAppointment } from "@/lib/types";

export const adminNav = [
  { group: "Operação", items: [
    { href: "/painel", label: "Dashboard", icon: Home, access: "team" },
    { href: "/painel/agendamentos", label: "Agendamentos", icon: ClipboardList, access: "team" },
    { href: "/painel/calendario", label: "Calendário", icon: CalendarDays, access: "team" },
    { href: "/painel/clientes", label: "Clientes", icon: Users, access: "team" },
  ] },
  { group: "Catálogo", items: [
    { href: "/painel/servicos", label: "Serviços", icon: Sparkles, access: "catalog" },
    { href: "/painel/categorias", label: "Categorias", icon: FolderTree, access: "catalog" },
    { href: "/painel/profissionais", label: "Profissionais", icon: UserRound, access: "catalog" },
    { href: "/painel/galeria", label: "Galeria", icon: Images, access: "catalog" },
  ] },
  { group: "Gestão", items: [
    { href: "/painel/financeiro", label: "Financeiro", icon: Wallet, access: "owner" },
    { href: "/painel/relatorios", label: "Relatórios", icon: BarChart3, access: "owner" },
    { href: "/painel/configuracoes", label: "Configurações", icon: Settings, access: "content" },
  ] },
];

type Access = "team" | "catalog" | "content" | "owner";
// Espelha as permissões da API: team = equipe do estúdio; catalog = equipe lê, conteúdo edita;
// content = proprietária ou desenvolvedor; owner = só a proprietária.
const allowed = (me: Me, access: Access) =>
  access === "owner" ? me.isOwner : access === "content" ? me.canEditContent : access === "team" ? me.isTeam : me.isTeam || me.canEditContent;

function accessFor(path: string): Access | null {
  const item = adminNav.flatMap((g) => g.items).filter((it) => isActive(path, it.href)).sort((a, b) => b.href.length - a.href.length)[0];
  return item ? (item.access as Access) : null;
}

const isActive = (path: string, href: string) => (href === "/painel" ? path === "/painel" : path.startsWith(href));

function NavList({ path, onNavigate, me, pending }: { path: string; onNavigate?: () => void; me: Me; pending: number }) {
  const groups = adminNav.map((g) => ({ ...g, items: g.items.filter((it) => allowed(me, it.access as Access)) })).filter((g) => g.items.length);
  return (
    <nav aria-label="Painel" className="space-y-7">
      {groups.map((g) => (
        <div key={g.group}>
          <p className="eyebrow mb-2 px-3 !text-[10.5px] text-ink-soft">{g.group}</p>
          <ul className="space-y-0.5">
            {g.items.map((it) => {
              const on = isActive(path, it.href);
              return (
                <li key={it.href}>
                  <Link href={it.href} onClick={onNavigate} aria-current={on ? "page" : undefined}
                    className={cn("flex h-10 items-center gap-3 rounded-lg px-3 text-[14.5px] font-medium transition-colors", on ? "bg-plum/[.08] text-plum" : "text-ink-muted hover:bg-ink/[.04] hover:text-ink")}>
                    <it.icon className="size-[18px]" strokeWidth={on ? 2 : 1.75} />
                    <span className="flex-1">{it.label}</span>
                    {it.href === "/painel/agendamentos" && pending > 0 ? <span className="num rounded-full bg-warning-bg px-2 text-xs font-semibold text-warning" aria-label={`${pending} aguardando sinal`}>{pending}</span> : null}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

export function AdminShell({ children }: { children: React.ReactNode }) {
  return (
    <PanelSession>
      <Shell>{children}</Shell>
    </PanelSession>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  const me = useMe();
  const [drawer, setDrawer] = useState(false);
  const [search, setSearch] = useState("");
  // Pendências de sinal (só a equipe vê a agenda): atualiza ao trocar de tela.
  const { data: pendingData } = useApi<Paginated<PanelAppointment>>(me.isTeam ? `/admin/appointments?status=aguardando&from=${toISODate(new Date())}&_=${encodeURIComponent(path)}` : null);
  const access = accessFor(path);
  const canSee = !access || allowed(me, access);
  // O desenvolvedor não tem dashboard: entra direto no catálogo.
  const redirectHome = path === "/painel" && !me.isTeam;
  useEffect(() => {
    if (redirectHome) router.replace("/painel/servicos");
  }, [redirectHome, router]);
  const pending = pendingData?.count ?? 0;
  const logout = async () => {
    await api("/auth/logout", { method: "POST" }).catch(() => undefined);
    router.replace("/painel/login");
  };
  const initials = me.name.split(" ").map((p) => p[0]).slice(0, 2).join("").toUpperCase();

  return (
    <div className="min-h-dvh bg-mist">
      {/* Sidebar desktop */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[248px] flex-col border-r border-line bg-porcelain px-4 py-5 lg:flex">
        <Link href="/painel" className="mb-8 flex items-baseline gap-2 px-3">
          <span className="font-serif text-[26px] italic text-plum">Olívia</span>
          <span className="text-[9px] font-semibold tracking-[0.28em] text-gold">PAINEL</span>
        </Link>
        <div className="flex-1 overflow-y-auto"><NavList path={path} me={me} pending={pending} /></div>
      </aside>

      {/* Drawer tablet/mobile */}
      {drawer && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button aria-label="Fechar menu" className="absolute inset-0 bg-ink/40" onClick={() => setDrawer(false)} />
          <aside className="rise absolute inset-y-0 left-0 flex w-[280px] flex-col bg-porcelain px-4 py-5">
            <div className="mb-6 flex items-center justify-between px-3">
              <span className="font-serif text-[26px] italic text-plum">Olívia</span>
              <button onClick={() => setDrawer(false)} aria-label="Fechar menu" className="grid size-10 place-items-center rounded-full hover:bg-ink/5"><X className="size-5" /></button>
            </div>
            <div className="overflow-y-auto"><NavList path={path} onNavigate={() => setDrawer(false)} me={me} pending={pending} /></div>
          </aside>
        </div>
      )}

      <div className="lg:pl-[248px]">
        {/* Cabeçalho */}
        <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-line bg-porcelain/90 px-4 backdrop-blur-md md:px-8">
          <button onClick={() => setDrawer(true)} aria-label="Abrir menu" className="grid size-10 place-items-center rounded-full hover:bg-ink/5 lg:hidden"><Menu className="size-5" /></button>
          {me.isTeam ? <form role="search" className="relative hidden max-w-md flex-1 md:block" onSubmit={(e) => { e.preventDefault(); if (search.trim()) router.push(`/painel/agendamentos?q=${encodeURIComponent(search.trim())}`); }}>
            <label>
              <span className="sr-only">Buscar agendamentos por cliente, código ou telefone</span>
              <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-ink-soft" />
              <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Buscar cliente, código ou telefone" className="h-10 w-full rounded-full border border-line bg-mist pr-4 pl-10 text-sm placeholder:text-ink-soft" />
            </label>
          </form> : <span className="hidden flex-1 md:block" />}
          <span className="flex-1 md:hidden font-serif text-xl italic text-plum">Olívia</span>
          <div className="ml-auto flex items-center gap-1.5">
            {me.isTeam && <Dropdown label={pending ? `Notificações: ${pending} sinais pendentes` : "Notificações"} trigger={<span className="relative grid size-10 place-items-center rounded-full hover:bg-ink/5"><Bell className="size-[18px]" />{pending > 0 && <span className="absolute top-2 right-2.5 size-2 rounded-full bg-rose ring-2 ring-porcelain" />}</span>}
              items={pendingData?.results.length
                ? pendingData.results.slice(0, 6).map((a) => ({ label: `Sinal pendente · ${a.client.name} · ${a.date.slice(8, 10)}/${a.date.slice(5, 7)} ${a.start}`, onSelect: () => router.push(`/painel/agendamentos?status=aguardando`) }))
                : [{ label: "Nenhuma pendência" }]} />}
            <Dropdown label="Menu do perfil" trigger={
              <span className="flex items-center gap-2.5 rounded-full py-1 pr-1 pl-1 hover:bg-ink/5 md:pr-3">
                <span className="grid size-8 place-items-center rounded-full bg-lavender text-xs font-bold text-plum" aria-hidden>{initials}</span>
                <span className="hidden text-left text-sm leading-tight md:block"><span className="block font-semibold">{me.name}</span><span className="text-xs text-ink-muted">{me.roleLabel}</span></span>
              </span>}
              items={[
                ...(me.canEditContent ? [{ label: "Configurações", icon: Settings, onSelect: () => router.push("/painel/configuracoes") }] : []),
                { label: "Sair", icon: LogOut, danger: true, onSelect: logout },
              ]} />
          </div>
        </header>

        <main className="mx-auto max-w-[1360px] px-4 pt-6 pb-28 md:px-8 md:pt-8 lg:pb-12">
          {redirectHome ? null : canSee ? children : (
            <div className="py-24 text-center">
              <p className="font-serif text-2xl">Sem acesso a esta área</p>
              <p className="mt-2 text-sm text-ink-muted">Seu perfil ({me.roleLabel}) não inclui esta seção. Fale com a proprietária se precisar.</p>
            </div>
          )}
        </main>
      </div>

      {/* Barra inferior mobile */}
      <nav aria-label="Atalhos" className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-line bg-porcelain pb-[env(safe-area-inset-bottom)] md:hidden">
        {(me.isTeam ? [
          { href: "/painel", label: "Hoje", icon: Home },
          { href: "/painel/calendario", label: "Agenda", icon: CalendarDays },
          { href: "/painel/agendamentos#novo", label: "Novo", icon: Plus, main: true },
          { href: "/painel/clientes", label: "Clientes", icon: Users },
        ] : [
          { href: "/painel/servicos", label: "Serviços", icon: Sparkles },
          { href: "/painel/galeria", label: "Galeria", icon: Images },
          { href: "/painel/profissionais", label: "Equipe", icon: UserRound },
          { href: "/painel/configuracoes", label: "Estúdio", icon: Settings },
        ]).map((t) => (
          <Link key={t.href} href={t.href} className={cn("flex h-16 flex-col items-center justify-center gap-1 text-[11px] font-medium", isActive(path, t.href.split("?")[0]) && !("main" in t && t.main) ? "text-plum" : "text-ink-muted")}>
            {"main" in t && t.main ? <span className="almond -mt-1 grid h-10 w-9 place-items-center bg-plum text-pearl shadow-[0_6px_16px_-6px_rgb(91_58_99/.8)]"><t.icon className="size-5" /></span> : <t.icon className="size-5" />}
            {t.label}
          </Link>
        ))}
        <button onClick={() => setDrawer(true)} className="flex h-16 flex-col items-center justify-center gap-1 text-[11px] font-medium text-ink-muted"><Menu className="size-5" />Mais</button>
      </nav>
    </div>
  );
}
