"use client";

import { useState } from "react";
import { PageHeader, Panel } from "@/components/admin/kit";
import { Button } from "@/components/ui/button";
import { Alert, Field, Select, Skeleton, Switch, TextArea } from "@/components/ui/primitives";
import { useMe } from "@/components/admin/session";
import { useToast } from "@/components/ui/toast";
import { api, errorMessage } from "@/lib/api";
import { cn } from "@/lib/cn";
import { useApi } from "@/lib/use-api";

type Settings = Record<string, string | number | boolean>;

const sections = ["Estúdio", "Agenda e regras", "Pagamentos"];

export default function SettingsPage() {
  const toast = useToast();
  const me = useMe();
  // Regras de agenda, sinal e PIX são só da proprietária (a API também bloqueia).
  const visible = me.isOwner ? sections : sections.slice(0, 1);
  const [tab, setTab] = useState(sections[0]);
  const { data, error, reload } = useApi<Settings>("/admin/settings");
  const [changes, setChanges] = useState<Settings>({});
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const v = (k: string) => (k in changes ? changes[k] : data?.[k]) ?? "";
  const set = (k: string, value: string | number | boolean) => setChanges((c) => ({ ...c, [k]: value }));
  const dirty = Object.keys(changes).length > 0;
  const text = (k: string) => ({ value: String(v(k)), onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => set(k, e.target.value) });

  const save = async () => {
    setSaving(true);
    setSaveError(null);
    try {
      await api("/admin/settings", { method: "PATCH", body: changes });
      toast({ title: "Configurações salvas", text: "O site reflete as mudanças em alguns minutos." });
      setChanges({});
      reload();
    } catch (e) {
      setSaveError(errorMessage(e));
    } finally {
      setSaving(false);
    }
  };

  if (error) return <Alert tone="danger">{error}</Alert>;
  if (!data) return <Skeleton className="h-96 w-full" />;

  return (
    <>
      <PageHeader title="Configurações" description={me.isOwner ? "Regras do negócio usadas no site e no agendamento" : "Dados do estúdio exibidos no site"} />
      <div className="grid gap-6 lg:grid-cols-[220px_1fr]">
        <nav aria-label="Seções" className="flex gap-1 overflow-x-auto [scrollbar-width:none] lg:flex-col">
          {visible.map((s) => (
            <button key={s} onClick={() => setTab(s)} aria-current={tab === s ? "page" : undefined} className={cn("h-10 shrink-0 rounded-lg px-3 text-left text-sm font-medium whitespace-nowrap", tab === s ? "bg-porcelain font-semibold text-plum shadow-[var(--shadow-soft)]" : "text-ink-muted hover:bg-ink/[.04]")}>{s}</button>
          ))}
        </nav>
        <div className="max-w-3xl space-y-4">
          {tab === "Estúdio" && (
            <Panel title="Dados do estúdio">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Nome comercial" className="sm:col-span-2" maxLength={80} {...text("studio_name")} />
                <Field label="WhatsApp" placeholder="(00) 00000-0000" maxLength={30} hint="Usado nos botões do site e para receber comprovantes" {...text("whatsapp")} />
                <Field label="Instagram" maxLength={60} {...text("instagram")} />
                <Field label="E-mail" type="email" optional maxLength={120} {...text("email")} />
                <Field label="Cidade / UF" maxLength={80} {...text("address_city")} />
                <Field label="Endereço" className="sm:col-span-2" maxLength={160} {...text("address_line")} />
                <Field label="Bairro" maxLength={120} {...text("address_district")} />
                <TextArea label="Ponto de referência" className="sm:col-span-2" maxLength={200} {...text("address_reference")} />
              </div>
            </Panel>
          )}
          {me.isOwner && tab === "Agenda e regras" && (
            <>
              <Panel title="Regras de agendamento">
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Tolerância de atraso (min)" type="number" min={0} max={120} hint="Protocolo: 15 min" {...text("late_tolerance_minutes")} />
                  <Field label="Remarcação com antecedência (h)" type="number" min={0} max={168} hint="Protocolo: 24 h" {...text("reschedule_min_hours")} />
                  <Field label="Antecedência mínima para agendar (h)" type="number" min={0} max={72} {...text("min_notice_hours")} />
                  <Field label="Agendar até (dias à frente)" type="number" min={7} max={365} {...text("max_days_ahead")} />
                  <Field label="Remarcações pelo site por agendamento" type="number" min={0} max={10} {...text("max_reschedules")} />
                  <Select label="Grade de horários" value={String(v("slot_step_minutes"))} onChange={(e) => set("slot_step_minutes", Number(e.target.value))}>
                    <option value="15">A cada 15 min</option><option value="30">A cada 30 min</option><option value="60">A cada 60 min</option>
                  </Select>
                </div>
              </Panel>
              <Panel title="Agenda online">
                <Switch label="Agenda online aberta" hint="Desligada, o site mostra que os horários são combinados pelo WhatsApp" checked={Boolean(v("online_booking_open"))} onChange={(x) => set("online_booking_open", x)} />
              </Panel>
            </>
          )}
          {me.isOwner && tab === "Pagamentos" && (
            <Panel title="Sinal e pagamentos">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Valor do sinal (R$)" inputMode="decimal" hint="Protocolo: R$ 30,00" {...text("deposit_default")} />
                <Field label="Prazo para pagar o sinal (min)" type="number" min={15} max={1440} hint="Depois disso o horário é liberado" {...text("deposit_window_minutes")} />
                <Field label="Chave PIX" placeholder="Chave aleatória ou CNPJ" className="sm:col-span-2" maxLength={120} hint="Aparece para a cliente na confirmação do agendamento" {...text("pix_key")} />
              </div>
              <Alert tone="info" className="mt-5">Por privacidade, evite usar o CPF como chave exibida no site.</Alert>
            </Panel>
          )}
          {saveError && <Alert tone="danger">{saveError}</Alert>}
          <div className="flex justify-end gap-2">
            <Button variant="ghost" disabled={!dirty || saving} onClick={() => { setChanges({}); setSaveError(null); }}>Descartar</Button>
            <Button onClick={save} loading={saving} disabled={!dirty}>Salvar alterações</Button>
          </div>
        </div>
      </div>
    </>
  );
}
