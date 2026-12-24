"use client";

import { useCallback, useEffect, useState } from "react";
import { api, errorMessage } from "./api";

/**
 * GET com estado de carregamento/erro. `path = null` não busca nada.
 * O resultado fica associado ao path + versão: trocar o path volta a "carregando".
 */
export function useApi<T>(path: string | null) {
  const [version, setVersion] = useState(0);
  const key = path ? `${path}#${version}` : "";
  const [state, setState] = useState<{ key: string; data?: T; error?: string }>({ key: "" });

  useEffect(() => {
    if (!path) return;
    const ctrl = new AbortController();
    api<T>(path, { signal: ctrl.signal })
      .then((data) => setState({ key, data }))
      .catch((e) => ctrl.signal.aborted || setState({ key, error: errorMessage(e) }));
    return () => ctrl.abort();
  }, [path, key]);

  const reload = useCallback(() => setVersion((v) => v + 1), []);
  const current = state.key === key;
  // Ao recarregar, mantém o dado anterior na tela (sem piscar) até chegar o novo.
  const data = current ? state.data : state.key.split("#")[0] === path ? state.data : undefined;
  return { data, error: current ? state.error : undefined, loading: !current && !!path, reload };
}
