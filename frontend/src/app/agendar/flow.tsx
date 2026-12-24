"use client";

import { useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Image from "next/image";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowLeft, CalendarX, Check, ChevronUp, Clock, Users } from "lucide-react";
import { DateTimePicker } from "@/components/booking/availability";
import { Button } from "@/components/ui/button";
import { formatLongDate } from "@/components/ui/calendar";
import { Alert, Check as CheckBox, EmptyState, Field, TextArea } from "@/components/ui/primitives";
import { ApiError, api, errorMessage } from "@/lib/api";
import { cn } from "@/lib/cn";
import { formatDuration, formatPrice, toISODate } from "@/lib/format";
import type { Category, Professional, PublicAppointment, Service } from "@/lib/types";

const TITLES = ["Qual serviço você deseja?", "Quem vai atender você", "Escolha o dia e o horário", "Seus dados", "Confira e confirme"];
const STEPS = ["Serviço", "Profissional", "Data e horário", "Seus dados", "Revisão"];

export const BOOKING_STORAGE = "olivia:agendamento:";

type Props = { services: Service[]; categories: Category[]; professionals: Professional[]; deposit: number; bookingOpen: boolean };

export function BookingFlow({ services, categories, professionals, deposit, bookingOpen }: Props) {
  const router = useRouter();
  const params = useSearchParams();
  const reduce = useReducedMotion();
  const bookable = services.filter((s) => s.bookableOnline && !s.isRemoval);
  const removal = services.find((s) => s.isRemoval);
  const initial = bookable.find((s) => s.slug === params.get("servico"));
  // Com uma só profissional, a etapa de escolha é pulada.
  const visible = professionals.length > 1 ? [0, 1, 2, 3, 4] : [0, 2, 3, 4];

  const [step, setStep] = useState(0);
  const [dir, setDir] = useState(1);
  const [picked, setPicked] = useState<number[]>(initial ? [initial.id] : []);
  const [profId, setProfId] = useState<number | null>(null);
  const [date, setDate] = useState<Date | null>(null);
  const [time, setTime] = useState<string | null>(null);
  const [form, setForm] = useState({ name: "", phone: "", email: "", notes: "", removal: false, accept: false, website: "" });
  const [tried, setTried] = useState(false);
  const [sheet, setSheet] = useState(false);
  const [sending, setSending] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [slotNotice, setSlotNotice] = useState<string | null>(null);
  const [refresh, setRefresh] = useState(0);

  const chosen = useMemo(() => {
    const list = services.filter((s) => picked.includes(s.id));
    if (form.removal && removal && !list.includes(removal)) list.push(removal);
    return list;
  }, [services, picked, form.removal, removal]);
  const duration = chosen.reduce((a, s) => a + s.duration, 0);
  const total = chosen.reduce((a, s) => a + s.price, 0);
  const anyFrom = chosen.some((s) => s.priceFrom);
  const onlyAddons = chosen.length > 0 && chosen.every((s) => s.isAddon);
  const capable = professionals.filter((p) => !p.serviceIds.length || picked.every((id) => p.serviceIds.includes(id)));
  const profName = profId ? professionals.find((p) => p.id === profId)?.name : professionals.length === 1 ? professionals[0].name : "Sem preferência";
  const query = { serviceIds: picked, professionalId: profId, removal: form.removal };

  const errors = {
    name: form.name.trim().length < 3 ? "Informe seu nome completo" : "",
    phone: form.phone.replace(/\D/g, "").length < 10 ? "Informe um WhatsApp com DDD" : "",
    accept: !form.accept ? "É preciso aceitar as políticas para continuar" : "",
  };
  const canNext = [picked.length > 0 && !onlyAddons, true, !!date && !!time, !errors.name && !errors.phone && !errors.accept, !sending && !!date && !!time][step];

  const go = (to: number) => {
    setDir(to > step ? 1 : -1);
    setStep(to);
    setTried(false);
    setSheet(false);
    setSubmitError(null);
    window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
  };
  const nextStep = (from: number) => visible[visible.indexOf(from) + 1];
  const prevStep = (from: number) => visible[visible.indexOf(from) - 1];

  const submit = async () => {
    setSending(true);
    setSubmitError(null);
    try {
      const res = await api<PublicAppointment>("/public/appointments", {
        method: "POST",
        body: {
          serviceIds: picked,
          professionalId: profId,
          date: toISODate(date!),
          time,
          name: form.name.trim(),
          phone: form.phone,
          email: form.email.trim(),
          notes: form.notes.trim(),
          needsRemoval: form.removal,
          acceptedPolicies: form.accept,
          website: form.website,
        },
      });
      sessionStorage.setItem(BOOKING_STORAGE + res.code, JSON.stringify(res));
      router.push(`/agendamento/confirmacao?c=${encodeURIComponent(res.code)}`);
    } catch (e) {
      setSending(false);
      if (e instanceof ApiError && (e.code === "slot_taken" || e.code === "outside_window")) {
        setTime(null);
        setRefresh((r) => r + 1);
        setSlotNotice(e.message);
        go(2);
        return;
      }
      setSubmitError(errorMessage(e));
    }
  };

  const next = () => {
    if (!canNext) return setTried(true);
    if (step === 4) return submit();
    go(nextStep(step));
  };
  const toggle = (id: number) => {
    setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));
    setDate(null);
    setTime(null);
  };
  const phoneMask = (v: string) => {
    const d = v.replace(/\D/g, "").slice(0, 11);
    if (d.length <= 2) return d;
    if (d.length <= 7) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
    return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
  };

  if (!bookingOpen || bookable.length === 0) {
    return (
      <div className="mx-auto max-w-xl px-6 py-20">
        <EmptyState
          icon={CalendarX}
          title={bookingOpen ? "Agenda indisponível no momento" : "Agenda online fechada"}
          text={bookingOpen ? "Não conseguimos carregar os serviços agora. Tente novamente em instantes." : "No momento os horários estão sendo combinados diretamente com a Olívia. Fale pelo WhatsApp ou Instagram."}
          action={<Button variant="secondary" onClick={() => router.push("/contato")}>Ver contatos</Button>}
        />
      </div>
    );
  }

  const summary = (
    <div>
      <p className="eyebrow text-ink-muted">Seu agendamento</p>
      {chosen.length === 0 ? (
        <p className="mt-4 text-[15px] text-ink-soft">Escolha um serviço para ver valor e duração.</p>
      ) : (
        <ul className="mt-4 space-y-3">
          {chosen.map((s) => (
            <li key={s.id} className="flex justify-between gap-4 text-[15px]">
              <span>{s.name}<span className="num block text-[13px] text-ink-muted">{formatDuration(s.duration)}</span></span>
              <span className="num shrink-0 font-semibold">{formatPrice(s.price)}</span>
            </li>
          ))}
        </ul>
      )}
      <dl className="mt-5 space-y-2.5 border-t border-line pt-5 text-[15px]">
        <div className="flex justify-between"><dt className="text-ink-muted">Profissional</dt><dd className="font-semibold">{profName}</dd></div>
        <div className="flex justify-between"><dt className="text-ink-muted">Data</dt><dd className="font-semibold">{date ? formatLongDate(date) : "—"}</dd></div>
        <div className="flex justify-between"><dt className="text-ink-muted">Horário</dt><dd className="num font-semibold">{time ?? "—"}</dd></div>
        <div className="flex justify-between"><dt className="text-ink-muted">Duração</dt><dd className="num font-semibold">{duration ? formatDuration(duration) : "—"}</dd></div>
      </dl>
      <div className="mt-5 flex items-end justify-between border-t border-line pt-5">
        <span className="text-ink-muted">Total{anyFrom && <span className="block text-xs">a partir de</span>}</span>
        <span className="num font-serif text-3xl">{formatPrice(total)}</span>
      </div>
      {deposit > 0 && (
        <p className="mt-3 rounded-lg bg-lavender/60 px-3 py-2.5 text-[13px] text-ink-muted">
          Sinal de <strong className="text-ink">{formatPrice(deposit)}</strong> via PIX para reservar, abatido do total no dia.
        </p>
      )}
    </div>
  );

  const position = visible.indexOf(step);

  return (
    <div className="mx-auto max-w-[1240px] px-6 pt-8 pb-40 md:px-10 md:pt-12 md:pb-24">
      {/* Progresso */}
      <nav aria-label="Etapas do agendamento">
        <p className="text-sm text-ink-muted md:hidden">Etapa {position + 1} de {visible.length}</p>
        <ol className="mt-3 flex items-center gap-2 md:mt-0 md:gap-3">
          {visible.map((i, n) => (
            <li key={i} className="flex flex-1 items-center gap-2 md:gap-3">
              <button
                onClick={() => n < position && go(i)}
                disabled={n > position || sending}
                aria-current={i === step ? "step" : undefined}
                className={cn("flex items-center gap-2.5 text-left disabled:cursor-default", n < position && "cursor-pointer")}
              >
                <span className={cn("almond grid h-7 w-6 shrink-0 place-items-center text-[11px] font-bold transition-colors", n < position ? "bg-plum text-pearl" : i === step ? "border-[1.5px] border-plum bg-porcelain text-plum" : "border border-line text-ink-soft")}>
                  {n < position ? <Check className="size-3.5" /> : n + 1}
                </span>
                <span className={cn("hidden text-sm font-semibold whitespace-nowrap lg:block", i === step ? "text-ink" : "text-ink-soft")}>{STEPS[i]}</span>
              </button>
              {n < visible.length - 1 && <span className={cn("h-px flex-1", n < position ? "bg-plum" : "bg-line")} aria-hidden />}
            </li>
          ))}
        </ol>
      </nav>

      <div className="mt-10 grid gap-10 lg:grid-cols-12">
        <div className="min-w-0 lg:col-span-8">
          <AnimatePresence mode="wait" initial={false} custom={dir}>
            <motion.div
              key={step}
              initial={reduce ? { opacity: 0 } : { opacity: 0, x: 24 * dir }}
              animate={{ opacity: 1, x: 0 }}
              exit={reduce ? { opacity: 0 } : { opacity: 0, x: -24 * dir }}
              transition={{ duration: 0.25, ease: [0.2, 0.8, 0.2, 1] }}
            >
              <h1 className="font-serif text-[clamp(34px,4.4vw,52px)] leading-[1.05] tracking-tight">{TITLES[step]}</h1>

              {step === 0 && (
                <div className="mt-8 space-y-10">
                  {tried && <Alert tone="danger">{onlyAddons ? "Adicionais precisam de um serviço principal. Escolha também um serviço." : "Escolha pelo menos um serviço para continuar."}</Alert>}
                  {categories.map((cat) => {
                    const list = bookable.filter((s) => s.categoryId === cat.id);
                    if (!list.length) return null;
                    return (
                      <fieldset key={cat.id}>
                        <legend className="eyebrow mb-3 text-ink-muted">{cat.name}{list.every((s) => s.isAddon) && " · adicionais"}</legend>
                        <div className="grid gap-3">
                          {list.map((s) => {
                            const on = picked.includes(s.id);
                            return (
                              <label key={s.id} className={cn("flex cursor-pointer items-center gap-4 rounded-[var(--radius-card)] border bg-porcelain p-5 transition-[border-color,box-shadow]", on ? "border-plum shadow-[0_0_0_1px_var(--color-plum)]" : "border-line hover:border-ink/30")}>
                                <input type="checkbox" className="sr-only" checked={on} onChange={() => toggle(s.id)} />
                                <span className={cn("almond grid h-7 w-6 shrink-0 place-items-center border-[1.5px]", on ? "border-plum bg-plum text-pearl" : "border-line")} aria-hidden>{on && <Check className="size-3.5" />}</span>
                                <span className="min-w-0 flex-1">
                                  <span className="block text-[17px] font-semibold">{s.name}</span>
                                  <span className="mt-0.5 block text-sm text-ink-muted">{s.short}</span>
                                  <span className="num mt-2 flex items-center gap-3 text-sm sm:hidden"><span className="font-semibold">{s.priceFrom && <span className="font-normal text-ink-soft">a partir de </span>}{formatPrice(s.price)}</span><span className="flex items-center gap-1 text-ink-muted"><Clock className="size-3.5" />{formatDuration(s.duration)}</span></span>
                                </span>
                                <span className="num hidden shrink-0 text-right sm:block">
                                  <span className="block font-semibold">{s.priceFrom && <span className="text-xs font-normal text-ink-soft">a partir de </span>}{formatPrice(s.price)}</span>
                                  <span className="mt-0.5 flex items-center justify-end gap-1 text-[13px] text-ink-muted"><Clock className="size-3.5" />{formatDuration(s.duration)}</span>
                                </span>
                              </label>
                            );
                          })}
                        </div>
                      </fieldset>
                    );
                  })}
                </div>
              )}

              {step === 1 && (
                <div className="mt-8 grid gap-3">
                  {[{ id: null as number | null, name: "Sem preferência", role: "Primeiro horário livre entre as profissionais", photo: null as string | null }, ...capable.map((p) => ({ id: p.id as number | null, name: p.name, role: p.role, photo: p.photo }))].map((p) => {
                    const on = profId === p.id;
                    return (
                      <button key={p.id ?? "any"} onClick={() => { setProfId(p.id); setDate(null); setTime(null); }} aria-pressed={on}
                        className={cn("flex items-center gap-5 rounded-[var(--radius-card)] border bg-porcelain p-5 text-left", on ? "border-plum shadow-[0_0_0_1px_var(--color-plum)]" : "border-line hover:border-ink/30")}>
                        <span className="almond relative grid h-20 w-16 shrink-0 place-items-center overflow-hidden bg-sand">
                          {p.photo ? <Image src={p.photo} alt="" fill sizes="64px" unoptimized className="object-cover object-[50%_25%]" /> : <Users className="size-6 text-ink-soft" />}
                        </span>
                        <span className="flex-1"><span className="block text-[17px] font-semibold">{p.name}</span><span className="text-sm text-ink-muted">{p.role}</span></span>
                        {on && <span className="almond grid h-7 w-6 place-items-center bg-plum text-pearl"><Check className="size-3.5" /></span>}
                      </button>
                    );
                  })}
                </div>
              )}

              {step === 2 && (
                <div className="mt-8">
                  {slotNotice && <Alert tone="warning" className="mb-6">{slotNotice}</Alert>}
                  <DateTimePicker query={query} date={date} time={time} duration={duration} refresh={refresh} showTimeError={tried}
                    onDate={(d) => { setDate(d); setTime(null); setSlotNotice(null); }} onTime={setTime} />
                </div>
              )}

              {step === 3 && (
                <form className="mt-8 grid max-w-xl gap-5" onSubmit={(e) => { e.preventDefault(); next(); }}>
                  <Field label="Nome completo" autoComplete="name" value={form.name} maxLength={120} onChange={(e) => setForm({ ...form, name: e.target.value })} error={tried ? errors.name : undefined} />
                  <Field label="WhatsApp" inputMode="tel" autoComplete="tel" placeholder="(00) 00000-0000" value={form.phone} onChange={(e) => setForm({ ...form, phone: phoneMask(e.target.value) })} error={tried ? errors.phone : undefined} hint="Usado para confirmar o sinal e lembrar do horário." />
                  <Field label="E-mail" type="email" autoComplete="email" optional value={form.email} maxLength={120} onChange={(e) => setForm({ ...form, email: e.target.value })} hint="Para receber o resumo do agendamento." />
                  <TextArea label="Modelo desejado" optional maxLength={1000} placeholder="Formato, comprimento, cor, decoração…" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} hint="O protocolo pede que você informe o modelo ao agendar. Foto de referência: envie pelo WhatsApp junto com o comprovante do sinal." />
                  {/* Campo invisível para robôs (honeypot) */}
                  <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden className="absolute -left-[9999px] h-0 w-0 opacity-0" value={form.website} onChange={(e) => setForm({ ...form, website: e.target.value })} />
                  <div className="divide-y divide-line rounded-lg border border-line bg-porcelain px-4">
                    {removal && (
                      <CheckBox label="Preciso remover uma aplicação anterior" hint={`Acrescenta ${formatDuration(removal.duration)} e ${formatPrice(removal.price)} ao atendimento.`} checked={form.removal} onChange={(e) => { setForm({ ...form, removal: e.target.checked }); setTime(null); setDate(null); }} />
                    )}
                    <CheckBox label={<>Li e aceito as <a href="/contato#politicas" target="_blank" className="font-semibold text-rose underline">políticas de atendimento</a> e o uso dos meus dados para este agendamento</>} checked={form.accept} onChange={(e) => setForm({ ...form, accept: e.target.checked })} />
                  </div>
                  {form.removal && !date && <p className="-mt-2 text-[13px] text-warning">Com a remoção o atendimento fica mais longo: escolha o dia e o horário de novo.</p>}
                  {tried && errors.accept && <p className="-mt-2 text-[13px] text-danger">{errors.accept}</p>}
                  <button type="submit" className="hidden" />
                </form>
              )}

              {step === 4 && (
                <div className="mt-8 max-w-xl space-y-6">
                  {!date || !time ? (
                    <Alert tone="warning">Escolha o dia e o horário antes de confirmar. <button className="font-semibold text-rose underline" onClick={() => go(2)}>Escolher horário</button></Alert>
                  ) : null}
                  <div className="rounded-[var(--radius-card)] border border-line bg-porcelain p-6">
                    <p className="font-semibold">{form.name}</p>
                    <p className="num text-sm text-ink-muted">{form.phone}{form.email && ` · ${form.email}`}</p>
                    {form.notes && <p className="mt-3 text-sm text-ink-muted">“{form.notes}”</p>}
                    <button onClick={() => go(3)} className="mt-3 min-h-11 text-sm font-semibold text-rose hover:underline">Editar dados</button>
                  </div>
                  <div className="lg:hidden">{summary}</div>
                  {deposit > 0 && (
                    <Alert tone="info" title="Como funciona a reserva">
                      Ao confirmar, o horário fica reservado por um prazo para o pagamento do sinal de {formatPrice(deposit)} via PIX. A Olívia confirma o recebimento e o horário fica garantido.
                    </Alert>
                  )}
                  {submitError && <Alert tone="danger" title="Não foi possível concluir">{submitError}</Alert>}
                </div>
              )}
            </motion.div>
          </AnimatePresence>

          {/* Navegação desktop */}
          <div className="mt-12 hidden items-center justify-between border-t border-line pt-6 lg:flex">
            {step > 0 ? <Button variant="ghost" disabled={sending} onClick={() => go(prevStep(step))}><ArrowLeft className="size-4" />Voltar</Button> : <span />}
            <Button size="lg" onClick={next} loading={sending} aria-disabled={!canNext} className={cn(!canNext && "opacity-60")}>{step === 4 ? "Confirmar solicitação" : "Continuar"}</Button>
          </div>
        </div>

        <aside className="hidden lg:col-span-4 lg:block">
          <div className="sticky top-8 rounded-[var(--radius-card)] border border-line border-t-gold bg-porcelain p-6 [border-top-width:3px]">{summary}</div>
        </aside>
      </div>

      {/* Barra mobile/tablet: resumo expansível + ação */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-pearl/97 backdrop-blur-md lg:hidden">
        {sheet && <div className="max-h-[55dvh] overflow-y-auto border-b border-line px-6 py-5">{summary}</div>}
        <div className="flex items-center gap-3 px-4 pt-3 pb-[max(12px,env(safe-area-inset-bottom))]">
          {step > 0 && (
            <button onClick={() => go(prevStep(step))} disabled={sending} aria-label="Voltar" className="grid size-12 shrink-0 place-items-center rounded-full border border-line"><ArrowLeft className="size-5" /></button>
          )}
          <button onClick={() => setSheet(!sheet)} aria-expanded={sheet} className="min-w-0 flex-1 text-left">
            <span className="num block font-semibold">{formatPrice(total)}{duration > 0 && <span className="font-normal text-ink-muted"> · {formatDuration(duration)}</span>}</span>
            <span className="flex items-center gap-1 text-xs text-ink-muted">{sheet ? "Ocultar resumo" : "Ver resumo"} <ChevronUp className={cn("size-3.5 transition-transform", !sheet && "rotate-180")} /></span>
          </button>
          <Button size="lg" onClick={next} loading={sending} className={cn("shrink-0", !canNext && "opacity-60")}>{step === 4 ? "Confirmar" : "Continuar"}</Button>
        </div>
      </div>
    </div>
  );
}
