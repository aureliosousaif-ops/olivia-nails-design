"use client";

/**
 * Cliente da API no navegador. Chama /api/v1 no mesmo domínio (o Next repassa ao Django),
 * envia o cookie de sessão e o token CSRF em toda escrita.
 */

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public code: string = "error",
    public fields: Record<string, string> = {},
  ) {
    super(message);
  }
}

function readCookie(name: string) {
  return document.cookie
    .split("; ")
    .find((c) => c.startsWith(`${name}=`))
    ?.split("=")[1];
}

async function csrfToken() {
  let token = readCookie("csrftoken");
  if (!token) {
    await fetch("/api/v1/auth/csrf", { credentials: "same-origin" });
    token = readCookie("csrftoken");
  }
  return token ?? "";
}

type Options = { method?: string; body?: unknown; signal?: AbortSignal };

export async function api<T = unknown>(path: string, { method = "GET", body, signal }: Options = {}): Promise<T> {
  const headers: Record<string, string> = { Accept: "application/json" };
  const isForm = typeof FormData !== "undefined" && body instanceof FormData;
  if (body !== undefined && !isForm) headers["Content-Type"] = "application/json";
  if (method !== "GET") headers["X-CSRFToken"] = await csrfToken();

  let res: Response;
  try {
    res = await fetch(`/api/v1${path}`, {
      method,
      headers,
      credentials: "same-origin",
      signal,
      body: body === undefined ? undefined : isForm ? (body as FormData) : JSON.stringify(body),
    });
  } catch (e) {
    if ((e as Error).name === "AbortError") throw e;
    throw new ApiError("Sem conexão com o servidor. Tente novamente.", 0, "network");
  }
  if (res.status === 204) return undefined as T;
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const fallback = res.status >= 500 ? "Erro no servidor. Tente novamente em instantes." : "Não foi possível concluir.";
    throw new ApiError(data?.message ?? fallback, res.status, data?.code, data?.fields ?? {});
  }
  return data as T;
}

export function errorMessage(e: unknown) {
  return e instanceof ApiError ? e.message : "Algo deu errado. Tente novamente.";
}
