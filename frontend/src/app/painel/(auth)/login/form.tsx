"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Alert, Field } from "@/components/ui/primitives";
import { api, errorMessage } from "@/lib/api";

export function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const [show, setShow] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  // Só aceita destinos internos do painel (evita redirecionamento aberto).
  const raw = params.get("next") ?? "";
  const next = raw.startsWith("/painel") && !raw.startsWith("//") ? raw : "/painel";

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) return setError("Informe e-mail e senha.");
    setSending(true);
    setError(null);
    try {
      await api("/auth/login", { method: "POST", body: { email, password } });
      router.replace(next);
    } catch (err) {
      setError(errorMessage(err));
      setSending(false);
    }
  };

  return (
    <form className="mt-10 space-y-5" onSubmit={submit} noValidate>
      {error && <Alert tone="danger">{error}</Alert>}
      <Field label="E-mail" type="email" autoComplete="username" placeholder="voce@exemplo.com" value={email} onChange={(e) => setEmail(e.target.value)} />
      <div className="relative">
        <Field label="Senha" type={show ? "text" : "password"} autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
        <button type="button" onClick={() => setShow(!show)} aria-label={show ? "Ocultar senha" : "Mostrar senha"} className="absolute top-[30px] right-1 grid size-11 place-items-center text-ink-muted">
          {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
        </button>
      </div>
      <p className="text-sm text-ink-muted">Esqueceu a senha? Peça à proprietária para redefinir.</p>
      <Button type="submit" size="lg" className="w-full" loading={sending}>Entrar</Button>
    </form>
  );
}
