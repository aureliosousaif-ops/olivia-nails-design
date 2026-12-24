"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Skeleton } from "@/components/ui/primitives";
import { ApiError, api } from "@/lib/api";
import type { Me } from "@/lib/types";

const Ctx = createContext<Me | null>(null);

/** Garante sessão válida no painel; sem login, manda para /painel/login?next=… */
export function PanelSession({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const path = usePathname();
  const [me, setMe] = useState<Me | null>(null);
  const [failed, setFailed] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    api<Me>("/auth/me")
      .then((u) => alive && setMe(u))
      .catch((e) => {
        if (!alive) return;
        if (e instanceof ApiError && (e.status === 401 || e.status === 403)) router.replace(`/painel/login?next=${encodeURIComponent(path)}`);
        else setFailed(e instanceof ApiError ? e.message : "Não foi possível carregar o painel.");
      });
    return () => {
      alive = false;
    };
    // Checa a sessão uma vez ao entrar no painel.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (failed) {
    return (
      <div className="grid min-h-dvh place-items-center bg-mist p-6 text-center">
        <div>
          <p className="font-serif text-2xl">Painel indisponível</p>
          <p className="mt-2 text-sm text-ink-muted">{failed}</p>
          <button onClick={() => window.location.reload()} className="mt-6 min-h-11 font-semibold text-rose hover:underline">Tentar novamente</button>
        </div>
      </div>
    );
  }
  if (!me) {
    return (
      <div className="min-h-dvh bg-mist p-8 lg:pl-[280px]" aria-busy>
        <Skeleton className="h-10 w-64" />
        <Skeleton className="mt-6 h-64 w-full" />
      </div>
    );
  }
  return <Ctx.Provider value={me}>{children}</Ctx.Provider>;
}

export function useMe() {
  const me = useContext(Ctx);
  if (!me) throw new Error("useMe fora do PanelSession");
  return me;
}
