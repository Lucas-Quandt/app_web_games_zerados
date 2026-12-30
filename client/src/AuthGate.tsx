// Camada de autenticação e rotas protegidas (Supabase Auth).
// Enquanto não há sessão autenticada, o app exibe apenas as rotas de
// autenticação (entrar, criar conta, recuperar senha, redefinir senha)
// e bloqueia o acesso à coleção. Ao sair, limpa todo o cache local.

import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import type { Session, User } from "@supabase/supabase-js";
import { useQueryClient } from "@tanstack/react-query";
import { Gamepad2, KeyRound, Lock, LogIn, Mail, UserPlus } from "lucide-react";
import { isSupabaseConfigured, supabase } from "./supabase";
import { GameRoomBackdrop } from "./GameRoomBackdrop";

type AuthRoute = "login" | "signup" | "forgot" | "reset";

function routeFromHash(): AuthRoute {
  if (typeof window === "undefined") return "login";
  const hash = window.location.hash.replace(/^#\/?/, "").toLowerCase();
  if (hash === "cadastro" || hash === "signup") return "signup";
  if (hash === "recuperar" || hash === "forgot") return "forgot";
  if (hash === "redefinir" || hash === "reset") return "reset";
  return "login";
}

function setHashRoute(route: AuthRoute) {
  if (typeof window === "undefined") return;
  const map: Record<AuthRoute, string> = {
    login: "#/entrar",
    signup: "#/cadastro",
    forgot: "#/recuperar",
    reset: "#/redefinir",
  };
  if (window.location.hash !== map[route]) {
    window.history.replaceState(null, "", map[route]);
  }
}

function friendlyAuthError(message: string): string {
  const m = message.toLowerCase();
  if (m.includes("invalid login credentials")) {
    return "E-mail ou senha incorretos. Confere os dados e tenta de novo.";
  }
  if (m.includes("email not confirmed")) {
    return "Confirma teu e-mail pelo link que o Supabase enviou antes de entrar.";
  }
  if (m.includes("user already registered")) {
    return "Já existe uma conta com esse e-mail. Usa a aba Entrar.";
  }
  if (m.includes("password should be at least")) {
    return "A senha precisa ter pelo menos 6 caracteres.";
  }
  if (m.includes("rate limit") || m.includes("too many requests")) {
    return "Muitas tentativas seguidas. Espera um minutinho e tenta de novo.";
  }
  if (m.includes("unable to validate email")) {
    return "Esse e-mail não parece válido.";
  }
  return message || "Não consegui completar agora. Tenta de novo.";
}

export interface AuthContextValue {
  user: User;
  signOut: () => Promise<void>;
}

export function AuthGate({
  children,
}: {
  children: (auth: AuthContextValue) => ReactNode;
}) {
  const queryClient = useQueryClient();
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [route, setRoute] = useState<AuthRoute>(routeFromHash);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setLoading(false);
      return;
    }
    let mounted = true;
    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (!mounted) return;
        setSession(data.session ?? null);
        setLoading(false);
      })
      .catch(() => {
        if (!mounted) return;
        setSession(null);
        setLoading(false);
      });

    const { data: sub } = supabase.auth.onAuthStateChange((event, next) => {
      if (!mounted) return;
      setSession(next ?? null);
      if (event === "PASSWORD_RECOVERY") {
        setRoute("reset");
        setHashRoute("reset");
      } else if (event === "SIGNED_IN") {
        if (window.location.hash && !window.location.hash.includes("redefinir")) {
          window.history.replaceState(null, "", window.location.pathname);
        }
        void queryClient.invalidateQueries({ queryKey: ["games"] });
      } else if (event === "SIGNED_OUT") {
        queryClient.clear();
        try {
          window.localStorage.removeItem("mjz.room3d.boxroom.v3");
        } catch {
          // ignora modo privado
        }
        setRoute("login");
        setHashRoute("login");
      }
    });

    const onHashChange = () => setRoute(routeFromHash());
    window.addEventListener("hashchange", onHashChange);
    return () => {
      mounted = false;
      sub.subscription.unsubscribe();
      window.removeEventListener("hashchange", onHashChange);
    };
  }, [queryClient]);

  function switchRoute(next: AuthRoute) {
    setRoute(next);
    setHashRoute(next);
    setError("");
    setInfo("");
  }

  async function handleSignOut() {
    await supabase.auth.signOut();
    queryClient.clear();
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    setError("");
    setInfo("");

    if (route === "reset") {
      if (password.length < 6) {
        setError("A nova senha precisa ter pelo menos 6 caracteres.");
        return;
      }
      if (password !== confirmPassword) {
        setError("As senhas não conferem.");
        return;
      }
      setBusy(true);
      const { error: err } = await supabase.auth.updateUser({ password });
      setBusy(false);
      if (err) {
        setError(friendlyAuthError(err.message));
        return;
      }
      setPassword("");
      setConfirmPassword("");
      setInfo("Senha atualizada! Entrando na tua coleção…");
      setRoute("login");
      window.history.replaceState(null, "", window.location.pathname);
      return;
    }

    const cleanEmail = email.trim();
    if (!cleanEmail) {
      setError("Digita teu e-mail.");
      return;
    }

    if (route === "forgot") {
      setBusy(true);
      const { error: err } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
        redirectTo: `${window.location.origin}${window.location.pathname}#/redefinir`,
      });
      setBusy(false);
      if (err) {
        setError(friendlyAuthError(err.message));
        return;
      }
      setInfo(
        "Se esse e-mail tiver conta, mandei um link pra redefinir a senha. Confere tua caixa de entrada (e o spam).",
      );
      return;
    }

    if (password.length < 6) {
      setError("A senha precisa ter pelo menos 6 caracteres.");
      return;
    }

    if (route === "signup") {
      if (password !== confirmPassword) {
        setError("As senhas não conferem.");
        return;
      }
      setBusy(true);
      const { data, error: err } = await supabase.auth.signUp({
        email: cleanEmail,
        password,
        options: {
          emailRedirectTo: `${window.location.origin}${window.location.pathname}`,
        },
      });
      setBusy(false);
      if (err) {
        setError(friendlyAuthError(err.message));
        return;
      }
      if (!data.session) {
        setInfo(
          "Conta criada! Confere teu e-mail e toca no link de confirmação para entrar na coleção.",
        );
        setPassword("");
        setConfirmPassword("");
        return;
      }
      return;
    }

    setBusy(true);
    const { error: err } = await supabase.auth.signInWithPassword({
      email: cleanEmail,
      password,
    });
    setBusy(false);
    if (err) {
      setError(friendlyAuthError(err.message));
    }
  }

  if (!isSupabaseConfigured) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--bg)] p-5 text-[var(--text)]">
        <div className="w-full max-w-md rounded-3xl bg-[var(--surface)] p-6 shadow-xl ring-1 ring-[var(--border)]">
          <h1 className="font-[family-name:var(--font-display)] text-2xl font-extrabold">
            Configuração do Supabase pendente
          </h1>
          <p className="mt-2 text-sm text-[var(--dim)]">
            Defina <code>VITE_SUPABASE_URL</code> e{" "}
            <code>VITE_SUPABASE_PUBLISHABLE_KEY</code> em <code>.env.local</code>{" "}
            (ou nas variáveis da hospedagem) e gere o build novamente.
          </p>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-[var(--bg)] text-[var(--text)]">
        <div className="flex h-14 w-14 animate-pulse items-center justify-center rounded-2xl bg-[var(--accent)] text-[var(--on-accent)] shadow-lg">
          <Gamepad2 size={28} />
        </div>
        <p className="text-sm font-medium text-[var(--dim)]">
          Verificando tua sessão…
        </p>
      </div>
    );
  }

  if (session?.user && route !== "reset") {
    return <>{children({ user: session.user, signOut: handleSignOut })}</>;
  }

  const inputCls =
    "w-full rounded-2xl border border-[var(--border)] bg-[var(--bg)] py-2.5 pr-3.5 pl-10 text-base outline-none placeholder:text-[var(--dim)] focus:border-[var(--accent)]";

  return (
    <div className="relative flex min-h-screen items-center justify-center bg-[var(--bg)] px-4 py-8 text-[var(--text)]">
      <GameRoomBackdrop />
      <div className="relative z-10 w-full max-w-md overflow-hidden rounded-3xl bg-[var(--surface)] shadow-2xl ring-1 ring-[var(--border)]/70">
        <div className="relative overflow-hidden bg-gradient-to-br from-[#1b2450] via-[#232c63] to-[#3b2a6e] px-6 py-7 text-white">
          <div aria-hidden className="absolute -top-8 -right-6 opacity-15">
            <Gamepad2 size={140} />
          </div>
          <p className="text-xs font-semibold tracking-wider text-[#ffb627] uppercase">
            Coleção na nuvem · Supabase
          </p>
          <h1 className="font-[family-name:var(--font-display)] mt-1 text-3xl font-extrabold tracking-tight">
            Meus Jogos Zerados
          </h1>
          <p className="mt-1.5 text-sm text-white/80">
            Entra na tua conta pra ver e editar teus jogos em qualquer aparelho.
          </p>
        </div>

        <div className="p-6">
          {route !== "reset" && (
            <div
              className="mb-5 grid grid-cols-2 gap-1.5 rounded-2xl bg-[var(--surface-2)] p-1"
              role="tablist"
              aria-label="Modo de acesso"
            >
              <button
                type="button"
                role="tab"
                aria-selected={route === "login"}
                onClick={() => switchRoute("login")}
                className={`inline-flex items-center justify-center gap-1.5 rounded-xl py-2 text-sm font-bold transition ${
                  route === "login"
                    ? "bg-[var(--surface)] text-[var(--text)] shadow"
                    : "text-[var(--dim)]"
                }`}
              >
                <LogIn size={16} /> Entrar
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={route === "signup"}
                onClick={() => switchRoute("signup")}
                className={`inline-flex items-center justify-center gap-1.5 rounded-xl py-2 text-sm font-bold transition ${
                  route === "signup"
                    ? "bg-[var(--surface)] text-[var(--text)] shadow"
                    : "text-[var(--dim)]"
                }`}
              >
                <UserPlus size={16} /> Criar conta
              </button>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            {route === "reset" && (
              <div className="rounded-2xl bg-[var(--surface-2)] p-3.5 text-sm">
                <p className="font-bold">Definir nova senha</p>
                <p className="mt-0.5 text-[var(--dim)]">
                  Escolhe uma senha nova com pelo menos 6 caracteres.
                </p>
              </div>
            )}

            {route === "forgot" && (
              <div className="rounded-2xl bg-[var(--surface-2)] p-3.5 text-sm">
                <p className="font-bold">Recuperar acesso</p>
                <p className="mt-0.5 text-[var(--dim)]">
                  Digita o e-mail da tua conta pra receber o link de troca de senha.
                </p>
              </div>
            )}

            {route !== "reset" && (
              <div>
                <label
                  htmlFor="auth-email"
                  className="mb-1.5 block text-sm font-semibold text-[var(--dim)]"
                >
                  E-mail
                </label>
                <div className="relative">
                  <Mail
                    size={17}
                    className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-[var(--dim)]"
                  />
                  <input
                    id="auth-email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="teu-email@exemplo.com"
                    className={inputCls}
                    required
                  />
                </div>
              </div>
            )}

            {route !== "forgot" && (
              <div>
                <label
                  htmlFor="auth-password"
                  className="mb-1.5 block text-sm font-semibold text-[var(--dim)]"
                >
                  {route === "reset" ? "Nova senha" : "Senha"}
                </label>
                <div className="relative">
                  <Lock
                    size={17}
                    className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-[var(--dim)]"
                  />
                  <input
                    id="auth-password"
                    type="password"
                    autoComplete={
                      route === "login" ? "current-password" : "new-password"
                    }
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Mínimo de 6 caracteres"
                    className={inputCls}
                    required
                  />
                </div>
              </div>
            )}

            {(route === "signup" || route === "reset") && (
              <div>
                <label
                  htmlFor="auth-password-confirm"
                  className="mb-1.5 block text-sm font-semibold text-[var(--dim)]"
                >
                  Confirmar senha
                </label>
                <div className="relative">
                  <KeyRound
                    size={17}
                    className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-[var(--dim)]"
                  />
                  <input
                    id="auth-password-confirm"
                    type="password"
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Repete a senha"
                    className={inputCls}
                    required
                  />
                </div>
              </div>
            )}

            {error && (
              <p
                role="alert"
                className="rounded-2xl bg-red-500/12 px-3.5 py-2.5 text-sm font-medium text-red-600 dark:text-red-400"
              >
                {error}
              </p>
            )}

            {info && (
              <p
                role="status"
                className="rounded-2xl bg-emerald-500/12 px-3.5 py-2.5 text-sm font-medium text-emerald-700 dark:text-emerald-300"
              >
                {info}
              </p>
            )}

            <button
              type="submit"
              disabled={busy}
              className="w-full rounded-2xl bg-[var(--accent)] px-5 py-3 text-base font-extrabold text-[var(--on-accent)] shadow-md transition active:scale-[0.99] disabled:opacity-60"
            >
              {busy
                ? "Aguarde…"
                : route === "login"
                  ? "Entrar na coleção"
                  : route === "signup"
                    ? "Criar minha conta"
                    : route === "forgot"
                      ? "Enviar link de recuperação"
                      : "Salvar nova senha"}
            </button>
          </form>

          <div className="mt-4 text-center text-sm">
            {route === "login" ? (
              <button
                type="button"
                onClick={() => switchRoute("forgot")}
                className="font-semibold text-[var(--dim)] underline-offset-4 hover:underline"
              >
                Esqueci minha senha
              </button>
            ) : route === "forgot" ? (
              <button
                type="button"
                onClick={() => switchRoute("login")}
                className="font-semibold text-[var(--dim)] underline-offset-4 hover:underline"
              >
                Voltar para entrar
              </button>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}
