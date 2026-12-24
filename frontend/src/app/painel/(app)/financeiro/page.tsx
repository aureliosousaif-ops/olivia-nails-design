"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight, Minus, Plus, Receipt, Trash2 } from "lucide-react";
import { BarChart, DataTable, HBar, PageHeader, Panel, StatCard } from "@/components/admin/kit";
import { Button } from "@/components/ui/button";
import { Alert, EmptyState, Field, Modal, Select, Skeleton, StatusBadge } from "@/components/ui/primitives";
import { useToast } from "@/components/ui/toast";
import { api, errorMessage } from "@/lib/api";
import { cn } from "@/lib/cn";
import { formatDateBR, formatPrice, paymentMethods, toISODate } from "@/lib/format";
import { useApi } from "@/lib/use-api";

type Summary = { month: string; revenue: number; fees: number; expenses: number; deposits: number; net: number; pendingDeposits: { amount: number; count: number }; byMethod: { method: string; label: string; value: number }[]; weekly: { label: string; value: number }[] };
type Payment = { id: number; kind: string; method: string; amount: number; fee: number; status: string; description: string; paidAt: string | null; appointmentCode: string | null; client: string | null };
type Expense = { id: number; category: string; description: string; amount: number; method: string; paidAt: string };
type Row = { key: string; date: string; desc: string; type: string; method: string; value: number; status: "pago" | "pendente" | "retido" | "estornado"; expenseId?: number };

const brl = (n: number) => formatPrice(n).replace(",00", "");
const KIND: Record<string, string> = { sinal: "Sinal", restante: "Atendimento", avulso: "Receita avulsa", estorno: "Estorno" };
const STATUS: Record<string, Row["status"]> = { confirmado: "pago", pendente: "pendente", retido: "retido", estornado: "estornado" };
const methodLabel = (m: string) => paymentMethods.find((x) => x.value === m)?.label ?? m;

export default function FinancePage() {
  const toast = useToast();
  const [month, setMonth] = useState(() => toISODate(new Date()).slice(0, 7));
  const { data: summary, error, reload: reloadSummary } = useApi<Summary>(`/admin/finance/summary?month=${month}`);
  const { data: payments, reload: reloadPayments } = useApi<Payment[]>(`/admin/finance/payments?month=${month}`);
  const { data: expenses, reload: reloadExpenses } = useApi<Expense[]>(`/admin/finance/expenses?month=${month}`);
  const { data: categories } = useApi<{ id: number; name: string }[]>("/admin/finance/expense-categories");
  const [modal, setModal] = useState<"receita" | "despesa" | null>(null);
  const [f, setF] = useState({ description: "", amount: "", date: toISODate(new Date()), method: "pix", category: "" });
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const shift = (n: number) => {
    const [y, m] = month.split("-").map(Number);
    const d = new Date(y, m - 1 + n, 1);
    setMonth(toISODate(d).slice(0, 7));
  };
  const reloadAll = () => { reloadSummary(); reloadPayments(); reloadExpenses(); };

  const rows: Row[] = [
    ...(payments ?? []).map((p) => ({
      key: `p${p.id}`, date: p.paidAt ?? "", desc: p.client ? `${p.client}${p.appointmentCode ? ` · ${p.appointmentCode}` : ""}` : p.description || "Receita",
      type: KIND[p.kind] ?? p.kind, method: methodLabel(p.method), value: p.kind === "estorno" ? -p.amount : p.amount, status: STATUS[p.status] ?? "pendente",
    })),
    ...(expenses ?? []).map((e) => ({ key: `e${e.id}`, date: e.paidAt, desc: e.description, type: `Despesa · ${e.category}`, method: methodLabel(e.method), value: -e.amount, status: "pago" as const, expenseId: e.id })),
  ].sort((a, b) => b.date.localeCompare(a.date));

  const save = async () => {
    setSaving(true);
    setFormError(null);
    try {
      if (modal === "despesa") {
        const cat = categories?.find((c) => c.name.toLowerCase() === f.category.trim().toLowerCase());
        await api("/admin/finance/expenses", { method: "POST", body: { description: f.description.trim(), amount: f.amount.replace(",", "."), method: f.method, paidAt: f.date, ...(cat ? { categoryId: cat.id } : { categoryName: f.category.trim() || "Outros" }) } });
      } else {
        await api("/admin/finance/payments", { method: "POST", body: { description: f.description.trim(), amount: f.amount.replace(",", "."), method: f.method, paidAt: new Date(`${f.date}T12:00:00`).toISOString() } });
      }
      toast({ title: modal === "despesa" ? "Despesa registrada" : "Receita registrada", text: f.description });
      setModal(null);
      setF({ description: "", amount: "", date: toISODate(new Date()), method: "pix", category: "" });
      reloadAll();
    } catch (e) {
      setFormError(errorMessage(e));
    } finally {
      setSaving(false);
    }
  };
  const removeExpense = async (id: number) => {
    try {
      await api(`/admin/finance/expenses/${id}`, { method: "DELETE" });
      toast({ title: "Despesa removida", text: "Lançamento excluído." });
      reloadAll();
    } catch (e) {
      toast({ title: "Não foi possível remover", text: errorMessage(e) });
    }
  };

  if (error) return <Alert tone="danger">{error}</Alert>;

  return (
    <>
      <PageHeader title="Financeiro" description="Receitas, sinais e despesas do mês"
        actions={<><Button variant="secondary" onClick={() => { setModal("despesa"); setFormError(null); }}><Minus className="size-4" />Despesa</Button><Button onClick={() => { setModal("receita"); setFormError(null); }}><Plus className="size-4" />Receita</Button></>} />
      <div className="mb-4 flex items-center gap-2">
        <button onClick={() => shift(-1)} aria-label="Mês anterior" className="grid size-10 place-items-center rounded-full hover:bg-ink/5"><ChevronLeft className="size-5" /></button>
        <p className="min-w-36 text-center font-semibold" aria-live="polite">{summary?.month ?? "…"}</p>
        <button onClick={() => shift(1)} aria-label="Próximo mês" className="grid size-10 place-items-center rounded-full hover:bg-ink/5"><ChevronRight className="size-5" /></button>
      </div>
      <div className="grid grid-cols-2 gap-3 md:gap-4 xl:grid-cols-4">
        {!summary ? Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-28" />) : (
          <>
            <StatCard label="Receitas" value={brl(summary.revenue)} hint={summary.fees ? `taxas de cartão: ${brl(summary.fees)}` : "sinais e atendimentos"} />
            <StatCard label="Despesas" value={brl(summary.expenses)} hint="lançadas no mês" />
            <StatCard label="Saldo" value={brl(summary.net)} hint="receitas − taxas − despesas" />
            <StatCard label="Sinais pendentes" value={brl(summary.pendingDeposits.amount)} hint={`${summary.pendingDeposits.count} aguardando`} tone={summary.pendingDeposits.count ? "warning" : undefined} />
          </>
        )}
      </div>
      <div className="mt-4 grid gap-4 md:mt-6 xl:grid-cols-3">
        <Panel title="Receita por semana" className="xl:col-span-2">{summary ? <BarChart data={summary.weekly} format={brl} /> : <Skeleton className="h-44 w-full" />}</Panel>
        <Panel title="Por forma de pagamento">
          {summary ? <HBar data={summary.byMethod.map((m) => ({ name: m.label, value: m.value }))} format={brl} /> : <Skeleton className="h-44 w-full" />}
          <p className="mt-5 text-xs text-ink-soft">A taxa da maquininha é registrada ao concluir cada atendimento pago com cartão.</p>
        </Panel>
      </div>
      <Panel title="Lançamentos" padded={false} className="mt-4 md:mt-6">
        {!payments || !expenses ? <div className="p-4"><Skeleton className="h-40 w-full" /></div> : rows.length === 0 ? (
          <EmptyState icon={Receipt} title="Nenhum lançamento no mês" text="Sinais e pagamentos entram aqui automaticamente pela agenda. Despesas e receitas avulsas você lança pelos botões acima." />
        ) : (
          <DataTable rows={rows} rowKey={(r) => r.key}
            columns={[
              { key: "d", label: "Data", render: (r) => <span className="num">{r.date ? formatDateBR(r.date) : "—"}</span> },
              { key: "s", label: "Descrição", render: (r) => <span className="font-semibold">{r.desc}</span> },
              { key: "t", label: "Tipo", render: (r) => <span className="text-ink-muted">{r.type}</span> },
              { key: "m", label: "Forma", render: (r) => <span className="text-ink-muted">{r.method}</span> },
              { key: "v", label: "Valor", className: "text-right", render: (r) => <span className={cn("num font-semibold", r.value < 0 && "text-danger")}>{formatPrice(r.value)}</span> },
              { key: "st", label: "Status", render: (r) => <StatusBadge status={r.status} /> },
              { key: "x", label: "", className: "w-12", render: (r) => r.expenseId ? <button onClick={() => removeExpense(r.expenseId!)} aria-label={`Remover despesa ${r.desc}`} className="grid size-9 place-items-center rounded-full text-ink-soft hover:bg-ink/5"><Trash2 className="size-4" /></button> : null },
            ]}
            mobile={(r) => (
              <div className="flex items-start justify-between gap-3">
                <div><p className="font-semibold">{r.desc}</p><p className="num text-sm text-ink-muted">{r.date ? formatDateBR(r.date) : "—"} · {r.type} · {r.method}</p></div>
                <div className="text-right"><p className={cn("num font-semibold", r.value < 0 && "text-danger")}>{formatPrice(r.value)}</p><div className="mt-1"><StatusBadge status={r.status} /></div></div>
              </div>
            )} />
        )}
      </Panel>
      <Modal open={!!modal} onClose={() => setModal(null)} title={modal === "despesa" ? "Nova despesa" : "Nova receita avulsa"}
        description={modal === "receita" ? "Para receitas fora da agenda (ex.: venda de produto). Pagamentos de atendimentos entram pela agenda." : undefined}
        footer={<><Button variant="ghost" onClick={() => setModal(null)} disabled={saving}>Cancelar</Button><Button onClick={save} loading={saving} disabled={!f.description.trim() || !f.amount}>Salvar</Button></>}>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Descrição" className="sm:col-span-2" value={f.description} maxLength={160} onChange={(e) => setF({ ...f, description: e.target.value })} />
          <Field label="Valor (R$)" inputMode="decimal" value={f.amount} onChange={(e) => setF({ ...f, amount: e.target.value })} />
          <Field label="Data" type="date" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} />
          <Select label="Forma" value={f.method} onChange={(e) => setF({ ...f, method: e.target.value })}>{paymentMethods.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}</Select>
          {modal === "despesa" && (
            <div>
              <Field label="Categoria" list="expense-categories" placeholder="Material, aluguel…" value={f.category} maxLength={60} onChange={(e) => setF({ ...f, category: e.target.value })} />
              <datalist id="expense-categories">{(categories ?? []).map((c) => <option key={c.id} value={c.name} />)}{["Material", "Aluguel", "Energia", "Água", "Internet", "Outros"].map((c) => <option key={c} value={c} />)}</datalist>
            </div>
          )}
        </div>
        {formError && <Alert tone="danger" className="mt-4">{formError}</Alert>}
      </Modal>
    </>
  );
}
