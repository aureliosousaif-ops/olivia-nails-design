"use client";

import { createContext, useCallback, useContext, useState } from "react";
import { CheckCircle2, Info, X } from "lucide-react";

type Toast = { id: number; title: string; text?: string; tone?: "info" | "success" };
const Ctx = createContext<(t: Omit<Toast, "id">) => void>(() => {});

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<Toast[]>([]);
  const push = useCallback((t: Omit<Toast, "id">) => {
    const id = Date.now() + Math.random();
    setItems((s) => [...s, { ...t, id }]);
    setTimeout(() => setItems((s) => s.filter((x) => x.id !== id)), 4200);
  }, []);
  return (
    <Ctx.Provider value={push}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-20 z-[60] flex flex-col items-center gap-2 px-4 md:bottom-6 md:items-end md:pr-6">
        {items.map((t) => (
          <div key={t.id} className="rise pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-2xl bg-ink p-4 text-pearl shadow-[var(--shadow-lift)]">
            {t.tone === "success" ? <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-[#9fd3b4]" /> : <Info className="mt-0.5 size-5 shrink-0 text-lavender" />}
            <div className="flex-1 text-sm">
              <p className="font-semibold">{t.title}</p>
              {t.text && <p className="mt-0.5 text-pearl/75">{t.text}</p>}
            </div>
            <button aria-label="Fechar aviso" onClick={() => setItems((s) => s.filter((x) => x.id !== t.id))} className="rounded-full p-1 text-pearl/70 hover:text-pearl">
              <X className="size-4" />
            </button>
          </div>
        ))}
      </div>
    </Ctx.Provider>
  );
}

export const useToast = () => useContext(Ctx);

/** Aviso padrão para ações que ainda não existem (sem backend). */
