// Camada de autenticação e rotas protegidas (Supabase Auth) — visual "BACKLOG DA VIDA"
// com mural animado de capas misturadas (Jogos, Filmes, Séries, Animes e Livros/Mangás)!

import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import type { Session, User } from "@supabase/supabase-js";
import { useQueryClient } from "@tanstack/react-query";
import { Gamepad2, KeyRound, Lock, LogIn, Mail, Sparkles, UserPlus } from "lucide-react";
import { isSupabaseConfigured, supabase } from "./supabase";

type AuthRoute = "login" | "signup" | "forgot" | "reset";

interface MosaicCover {
  title: string;
  kind: "GAME" | "FILME" | "SÉRIE" | "ANIME" | "LIVRO" | "MANGÁ";
  bg: string;
  img: string;
}

// Capas misturadas de Jogos, Filmes, Séries, Animes, Livros e Mangás pro mural animado de fundo!
const MOSAIC_COVERS: MosaicCover[] = [
  {
    title: "Elden Ring",
    kind: "GAME",
    bg: "linear-gradient(145deg,#3b2f16,#120e07)",
    img: "https://cdn.cloudflare.steamstatic.com/steam/apps/1245620/library_600x900.jpg",
  },
  {
    title: "Interestelar",
    kind: "FILME",
    bg: "linear-gradient(145deg,#132a46,#060b16)",
    img: "https://image.tmdb.org/t/p/w342/nCbkOyOMTEwlEV0LtCOvCnwEONA.jpg",
  },
  {
    title: "Attack on Titan",
    kind: "ANIME",
    bg: "linear-gradient(145deg,#4c1d18,#140908)",
    img: "https://s4.anilist.co/file/anilistcdn/media/anime/cover/medium/bx16498-73IhOXpJZiMF.jpg",
  },
  {
    title: "Breaking Bad",
    kind: "SÉRIE",
    bg: "linear-gradient(145deg,#163820,#08140b)",
    img: "https://image.tmdb.org/t/p/w342/ztkUQFLlC19CCMYHW9o1zWhJRNq.jpg",
  },
  {
    title: "Hollow Knight",
    kind: "GAME",
    bg: "linear-gradient(145deg,#1e2948,#090d1a)",
    img: "https://cdn.cloudflare.steamstatic.com/steam/apps/367520/library_600x900.jpg",
  },
  {
    title: "O Senhor dos Anéis",
    kind: "LIVRO",
    bg: "linear-gradient(145deg,#3d2c12,#120d06)",
    img: "https://covers.openlibrary.org/b/isbn/9780544003415-L.jpg",
  },
  {
    title: "Cyberpunk 2077",
    kind: "GAME",
    bg: "linear-gradient(145deg,#5a460b,#181024)",
    img: "https://cdn.cloudflare.steamstatic.com/steam/apps/1091500/library_600x900.jpg",
  },
  {
    title: "One Piece",
    kind: "MANGÁ",
    bg: "linear-gradient(145deg,#1d4ed8,#0b132b)",
    img: "https://s4.anilist.co/file/anilistcdn/media/manga/cover/medium/bx30013-oT7YguhEK1TE.jpg",
  },
  {
    title: "Duna: Parte 2",
    kind: "FILME",
    bg: "linear-gradient(145deg,#6b3a17,#1a0f08)",
    img: "https://image.tmdb.org/t/p/w342/e8pI4XkYgUMuSJ8cEFbJE18wc4e.jpg",
  },
  {
    title: "Stranger Things",
    kind: "SÉRIE",
    bg: "linear-gradient(145deg,#4c0e1d,#0c0714)",
    img: "https://image.tmdb.org/t/p/w342/49WJfeN0moxb9IPfGn8AIqMGskD.jpg",
  },
  {
    title: "Red Dead 2",
    kind: "GAME",
    bg: "linear-gradient(145deg,#691616,#190606)",
    img: "https://cdn.cloudflare.steamstatic.com/steam/apps/1174180/library_600x900.jpg",
  },
  {
    title: "Fullmetal Alchemist",
    kind: "ANIME",
    bg: "linear-gradient(145deg,#4a1c2e,#140914)",
    img: "https://s4.anilist.co/file/anilistcdn/media/anime/cover/medium/bx5114-KJTQz9AIm6Wk.jpg",
  },
  {
    title: "The Witcher 3",
    kind: "GAME",
    bg: "linear-gradient(145deg,#2a1f2d,#0c0a12)",
    img: "https://cdn.cloudflare.steamstatic.com/steam/apps/292030/library_600x900.jpg",
  },
  {
    title: "Duna",
    kind: "LIVRO",
    bg: "linear-gradient(145deg,#78350f,#1c0f06)",
    img: "https://covers.openlibrary.org/b/isbn/9780441172719-L.jpg",
  },
  {
    title: "A Viagem de Chihiro",
    kind: "ANIME",
    bg: "linear-gradient(145deg,#134e4a,#061c1d)",
    img: "https://image.tmdb.org/t/p/w342/39wmItIWsg5sZMyRUHLkWBcuVCM.jpg",
  },
  {
    title: "God of War",
    kind: "GAME",
    bg: "linear-gradient(145deg,#1e3a5f,#0a1220)",
    img: "https://cdn.cloudflare.steamstatic.com/steam/apps/1593500/library_600x900.jpg",
  },
  {
    title: "The Last of Us",
    kind: "SÉRIE",
    bg: "linear-gradient(145deg,#334124,#0d1209)",
    img: "https://image.tmdb.org/t/p/w342/uKvVjHNqB5VmOrdxqAt2F7J78ED.jpg",
  },
  {
    title: "Berserk",
    kind: "MANGÁ",
    bg: "linear-gradient(145deg,#3b0d11,#0e0506)",
    img: "https://s4.anilist.co/file/anilistcdn/media/manga/cover/medium/bx30002-7EzO7o21jzeF.jpg",
  },
  {
    title: "Baldur's Gate 3",
    kind: "GAME",
    bg: "linear-gradient(145deg,#3c1d4a,#110818)",
    img: "https://cdn.cloudflare.steamstatic.com/steam/apps/1086940/library_600x900.jpg",
  },
  {
    title: "Batman: O Cavaleiro",
    kind: "FILME",
    bg: "linear-gradient(145deg,#1e293b,#060911)",
    img: "https://image.tmdb.org/t/p/w342/qJ2tW6WMUDux911r6m7haRef0WH.jpg",
  },
  {
    title: "1984",
    kind: "LIVRO",
    bg: "linear-gradient(145deg,#471414,#120707)",
    img: "https://covers.openlibrary.org/b/isbn/9780451524935-L.jpg",
  },
  {
    title: "Hades",
    kind: "GAME",
    bg: "linear-gradient(145deg,#5b1628,#14070d)",
    img: "https://cdn.cloudflare.steamstatic.com/steam/apps/1145360/library_600x900.jpg",
  },
  {
    title: "Death Note",
    kind: "ANIME",
    bg: "linear-gradient(145deg,#1f2937,#05070b)",
    img: "https://s4.anilist.co/file/anilistcdn/media/anime/cover/medium/bx1535-lawCwhzhi96X.jpg",
  },
  {
    title: "Round 6",
    kind: "SÉRIE",
    bg: "linear-gradient(145deg,#701a4b,#140714)",
    img: "https://image.tmdb.org/t/p/w342/dDlEmu3EZ0Pgg93K2SVNLCjCSvE.jpg",
  },
];

const MOSAIC_ROWS: MosaicCover[][] = [
  MOSAIC_COVERS.slice(0, 8),
  MOSAIC_COVERS.slice(8, 16),
  MOSAIC_COVERS.slice(16, 24),
  [...MOSAIC_COVERS.slice(4, 8), ...MOSAIC_COVERS.slice(12, 16)],
];

function AnimatedCoversBackdrop() {
  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-0 overflow-hidden bg-[#090814]"
    >
      <style>{`
        @keyframes bdvMarqueeLeft {
          0% { transform: translate3d(0, 0, 0); }
          100% { transform: translate3d(-50%, 0, 0); }
        }
        @keyframes bdvMarqueeRight {
          0% { transform: translate3d(-50%, 0, 0); }
          100% { transform: translate3d(0, 0, 0); }
        }
      `}</style>

      {/* Mural inclinado de capas misturadas (Jogos, Filmes, Séries, Animes, Livros e Mangás) deslizando suavemente! */}
      <div
        className="absolute -inset-24 flex flex-col justify-center gap-3.5 opacity-75"
        style={{ transform: "rotate(-5deg) scale(1.08)" }}
      >
        {MOSAIC_ROWS.map((row, rowIdx) => {
          const doubled = [...row, ...row, ...row, ...row];
          const dur = 46 + rowIdx * 9;
          const anim = rowIdx % 2 === 0 ? "bdvMarqueeLeft" : "bdvMarqueeRight";
          return (
            <div key={rowIdx} className="overflow-hidden">
              <div
                className="flex w-max gap-3.5"
                style={{ animation: `${anim} ${dur}s linear infinite` }}
              >
                {doubled.map((item, i) => (
                  <div
                    key={`${rowIdx}-${i}-${item.title}`}
                    className="relative h-44 w-30 shrink-0 overflow-hidden rounded-xl border border-white/12 shadow-xl sm:h-52 sm:w-36"
                    style={{ background: item.bg }}
                  >
                    <img
                      src={item.img}
                      alt=""
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      onError={(e) => {
                        (e.currentTarget as HTMLImageElement).style.display = "none";
                      }}
                      className="h-full w-full object-cover"
                    />
                    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/35 to-transparent p-2">
                      <span className="inline-block rounded bg-white/15 px-1.5 py-0.5 text-[8px] font-black tracking-wider text-amber-300 backdrop-blur-xs">
                        {item.kind}
                      </span>
                      <p className="mt-0.5 truncate text-[10px] font-extrabold text-white/95">
                        {item.title}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      {/* Vinheta escura cinematográfica pra destacar o título BACKLOG DA VIDA e o card de login */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(circle at 50% 42%, rgba(12,10,24,0.68) 0%, rgba(9,8,20,0.88) 58%, rgba(6,5,14,0.96) 100%)",
        }}
      />
    </div>
  );
}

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
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-[#090814] text-white">
        <div className="flex h-14 w-14 animate-pulse items-center justify-center rounded-2xl bg-[#ffb627] text-[#141a38] shadow-lg">
          <Gamepad2 size={28} />
        </div>
        <p className="text-sm font-medium text-white/70">
          Verificando tua sessão…
        </p>
      </div>
    );
  }

  if (session?.user && route !== "reset") {
    return <>{children({ user: session.user, signOut: handleSignOut })}</>;
  }

  const inputCls =
    "w-full rounded-2xl border border-white/15 bg-[#0e1022]/90 py-2.5 pr-3.5 pl-10 text-sm text-white outline-none placeholder:text-white/40 focus:border-[#ffb627] focus:ring-2 focus:ring-[#ffb627]/25";

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden px-4 py-10 text-white">
      <AnimatedCoversBackdrop />

      {/* Hero estilizado no topo (estilo Save One Game com capas se movendo atrás!) */}
      <div className="relative z-10 mb-6 flex max-w-2xl flex-col items-center text-center">
        <div className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/55 px-3.5 py-1 text-[11px] font-extrabold tracking-widest text-amber-300 uppercase backdrop-blur-md">
          <Sparkles size={13} /> Seu universo colecionável em 3D
        </div>

        <h1
          className="font-[family-name:var(--font-display)] text-4xl font-black tracking-tight uppercase sm:text-6xl"
          style={{
            background: "linear-gradient(180deg, #fef08a 0%, #fbbf24 55%, #f59e0b 100%)",
            WebkitBackgroundClip: "text",
            WebkitTextFillColor: "transparent",
            filter: "drop-shadow(0 5px 0 rgba(20, 12, 42, 0.95)) drop-shadow(0 14px 28px rgba(0,0,0,0.8))",
          }}
        >
          BACKLOG DA VIDA
        </h1>

        <div className="-mt-1 inline-block -rotate-1 rounded-lg bg-gradient-to-r from-[#f43f5e] via-[#ec4899] to-[#a855f7] px-4 py-1.5 shadow-[0_6px_22px_rgba(236,72,153,0.45)]">
          <p className="text-[11px] font-black tracking-widest text-white uppercase sm:text-xs">
            TUDO QUE VOCÊ ZEROU, ASSISTIU E LEU — NO SEU QUARTO 3D
          </p>
        </div>

        <p className="mt-3 max-w-lg text-xs font-medium text-white/80 drop-shadow sm:text-sm">
          Jogos, filmes, séries, animes, doramas, livros e mangás guardados na sua estante 3D — personalize seu quarto, assista no Quarto do Cinema e visite seus amigos ao vivo!
        </p>
      </div>

      {/* Card de Entrar / Criar Conta centralizado sobre o mural animado */}
      <div className="relative z-10 w-full max-w-md overflow-hidden rounded-3xl border border-white/15 bg-[#121327]/88 p-6 shadow-[0_24px_70px_rgba(0,0,0,0.85)] backdrop-blur-xl">
        {route !== "reset" && (
          <div
            className="mb-5 grid grid-cols-2 gap-1.5 rounded-2xl bg-black/40 p-1 ring-1 ring-white/10"
            role="tablist"
            aria-label="Modo de acesso"
          >
            <button
              type="button"
              role="tab"
              aria-selected={route === "login"}
              onClick={() => switchRoute("login")}
              className={`inline-flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-sm font-extrabold transition ${
                route === "login"
                  ? "bg-gradient-to-r from-[#ffb627] to-[#f59e0b] text-[#141a38] shadow-lg"
                  : "text-white/70 hover:text-white"
              }`}
            >
              <LogIn size={16} /> Entrar
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={route === "signup"}
              onClick={() => switchRoute("signup")}
              className={`inline-flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-sm font-extrabold transition ${
                route === "signup"
                  ? "bg-gradient-to-r from-[#ffb627] to-[#f59e0b] text-[#141a38] shadow-lg"
                  : "text-white/70 hover:text-white"
              }`}
            >
              <UserPlus size={16} /> Criar conta
            </button>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          {route === "reset" && (
            <div className="rounded-2xl bg-white/8 p-3.5 text-sm">
              <p className="font-bold text-amber-300">Definir nova senha</p>
              <p className="mt-0.5 text-white/70">
                Escolhe uma senha nova com pelo menos 6 caracteres.
              </p>
            </div>
          )}

          {route === "forgot" && (
            <div className="rounded-2xl bg-white/8 p-3.5 text-sm">
              <p className="font-bold text-amber-300">Recuperar acesso</p>
              <p className="mt-0.5 text-white/70">
                Digita o e-mail da tua conta pra receber o link de troca de senha.
              </p>
            </div>
          )}

          {route !== "reset" && (
            <div>
              <label
                htmlFor="auth-email"
                className="mb-1.5 block text-xs font-bold tracking-wide text-white/75 uppercase"
              >
                E-mail
              </label>
              <div className="relative">
                <Mail
                  size={17}
                  className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-white/45"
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
                className="mb-1.5 block text-xs font-bold tracking-wide text-white/75 uppercase"
              >
                {route === "reset" ? "Nova senha" : "Senha"}
              </label>
              <div className="relative">
                <Lock
                  size={17}
                  className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-white/45"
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
                className="mb-1.5 block text-xs font-bold tracking-wide text-white/75 uppercase"
              >
                Confirmar senha
              </label>
              <div className="relative">
                <KeyRound
                  size={17}
                  className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-white/45"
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
              className="rounded-2xl bg-rose-500/20 px-3.5 py-2.5 text-sm font-semibold text-rose-200 ring-1 ring-rose-400/40"
            >
              {error}
            </p>
          )}

          {info && (
            <p
              role="status"
              className="rounded-2xl bg-emerald-500/20 px-3.5 py-2.5 text-sm font-semibold text-emerald-200 ring-1 ring-emerald-400/40"
            >
              {info}
            </p>
          )}

          <button
            type="submit"
            disabled={busy}
            className="w-full rounded-2xl bg-gradient-to-r from-[#ffb627] via-[#fbbf24] to-[#f59e0b] py-3.5 text-sm font-black tracking-wide text-[#141a38] uppercase shadow-[0_10px_28px_rgba(251,191,36,0.35)] transition hover:brightness-105 active:scale-[0.98] disabled:opacity-60"
          >
            {busy
              ? "Aguarde…"
              : route === "login"
                ? "Entrar no meu Backlog"
                : route === "signup"
                  ? "Criar minha conta grátis"
                  : route === "forgot"
                    ? "Enviar link de recuperação"
                    : "Salvar nova senha"}
          </button>

          <div className="flex items-center justify-between pt-1 text-xs font-semibold text-white/65">
            {route === "login" ? (
              <button
                type="button"
                onClick={() => switchRoute("forgot")}
                className="hover:text-amber-300"
              >
                Esqueci minha senha
              </button>
            ) : (
              <button
                type="button"
                onClick={() => switchRoute("login")}
                className="hover:text-amber-300"
              >
                ← Voltar pro login
              </button>
            )}
            <span className="text-white/45">Salvo na nuvem</span>
          </div>
        </form>
      </div>
    </div>
  );
}
