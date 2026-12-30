/**
 * Elementos visuais do Dashboard:
 * - GenreBadgeIcon: ícone temático colorido para cada gênero da coleção
 *   (RPG, J-RPG, Terror, Esportes, Corrida, Luta, Aventura, Puzzle,
 *   Gerenciamento, Ação/Aventura, FPS e extras).
 * - PlatformConsoleArt: mini-ilustração SVG fiel de cada console/dispositivo
 *   (PS1, PS2, PS3, PS4, PS5, PSP, Xbox, PC, Celular, Switch, GBA, SNES,
 *   N64, GameCube, Wii, Mega Drive, Dreamcast, Atari, etc.).
 */

function norm(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

export function GenreBadgeIcon({
  genre,
  size = 22,
}: {
  genre: string;
  size?: number;
}) {
  const g = norm(genre);

  const badge = (bg: string, border: string, svg: React.ReactNode) => (
    <span
      aria-hidden
      className="inline-flex shrink-0 items-center justify-center rounded-lg"
      style={{
        width: size + 6,
        height: size + 6,
        backgroundColor: bg,
        boxShadow: `inset 0 0 0 1px ${border}`,
      }}
    >
      <svg
        viewBox="0 0 24 24"
        width={size - 3}
        height={size - 3}
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {svg}
      </svg>
    </span>
  );

  // Terror / Horror -> Caveirinha
  if (/(terror|horror|survival)/.test(g)) {
    return badge(
      "rgb(248 113 113 / 0.16)",
      "rgb(248 113 113 / 0.38)",
      <>
        <path
          d="M12 3C7.6 3 4.5 6 4.5 10.2c0 2.3 1.1 4.1 2.7 5.2V18a1.5 1.5 0 0 0 1.5 1.5h6.6a1.5 1.5 0 0 0 1.5-1.5v-2.6c1.6-1.1 2.7-2.9 2.7-5.2C19.5 6 16.4 3 12 3Z"
          fill="#fecaca"
          stroke="#ef4444"
          strokeWidth="1.7"
        />
        <circle cx="9.2" cy="10.5" r="1.7" fill="#7f1d1d" />
        <circle cx="14.8" cy="10.5" r="1.7" fill="#7f1d1d" />
        <path d="M12 13l-1 1.7h2L12 13Z" fill="#7f1d1d" />
        <path d="M9.5 19.5v-2M12 19.5v-2M14.5 19.5v-2" stroke="#ef4444" strokeWidth="1.5" />
      </>,
    );
  }

  // Puzzle / Quebra-cabeça -> Peça de quebra-cabeça
  if (/(puzzle|quebra|logica)/.test(g)) {
    return badge(
      "rgb(163 230 53 / 0.16)",
      "rgb(163 230 53 / 0.4)",
      <path
        d="M9.5 4.5a2 2 0 1 1 4 0v1h3a1.5 1.5 0 0 1 1.5 1.5v3h1a2 2 0 1 1 0 4h-1v3a1.5 1.5 0 0 1-1.5 1.5h-3v-1a2 2 0 1 0-4 0v1h-3A1.5 1.5 0 0 1 5 17v-3h1a2 2 0 1 0 0-4H5V7a1.5 1.5 0 0 1 1.5-1.5h3v-1Z"
        fill="#bef264"
        stroke="#65a30d"
        strokeWidth="1.6"
      />,
    );
  }

  // J-RPG -> Cristal mágico brilhante
  if (/(j rpg|jrpg)/.test(g)) {
    return badge(
      "rgb(52 211 153 / 0.16)",
      "rgb(52 211 153 / 0.4)",
      <>
        <polygon
          points="12,2.5 18.5,10 12,21.5 5.5,10"
          fill="#6ee7b7"
          stroke="#059669"
          strokeWidth="1.6"
        />
        <path d="M12 2.5L14.5 10 12 21.5 9.5 10Z" fill="#d1fae5" opacity="0.7" />
        <path d="M5.5 10h13" stroke="#059669" strokeWidth="1.3" />
        <circle cx="19.5" cy="4.5" r="1.2" fill="#fde047" />
      </>,
    );
  }

  // FPS / Tiro -> Mira tática
  if (/(fps|tiro|shooter)/.test(g)) {
    return badge(
      "rgb(192 132 252 / 0.16)",
      "rgb(192 132 252 / 0.4)",
      <>
        <circle cx="12" cy="12" r="7.5" stroke="#c084fc" strokeWidth="1.8" />
        <circle cx="12" cy="12" r="2.2" fill="#e879f9" />
        <path d="M12 2v4M12 18v4M2 12h4M18 12h4" stroke="#d8b4fe" strokeWidth="1.8" />
      </>,
    );
  }

  // Ação/Aventura ou Ação -> Espadas cruzadas
  if (/(acao|action|hack|slash|beat)/.test(g)) {
    return badge(
      "rgb(249 115 22 / 0.16)",
      "rgb(249 115 22 / 0.4)",
      <>
        <path d="M5 19l4-4M19 5l-9.5 9.5" stroke="#fdba74" strokeWidth="2" />
        <path d="M19 5l-3.5.5-6 6" stroke="#f97316" strokeWidth="1.7" />
        <path d="M19 19l-4-4M5 5l9.5 9.5" stroke="#fdba74" strokeWidth="2" />
        <path d="M5 5l3.5.5 6 6" stroke="#f97316" strokeWidth="1.7" />
        <path d="M6.5 14.5l3 3M17.5 14.5l-3 3" stroke="#facc15" strokeWidth="2" />
      </>,
    );
  }

  // Esportes -> Bola de futebol estilizada
  if (/(esporte|sport|futebol|basquete|tenis)/.test(g)) {
    return badge(
      "rgb(232 121 249 / 0.16)",
      "rgb(232 121 249 / 0.4)",
      <>
        <circle cx="12" cy="12" r="8.5" fill="#fdf4ff" stroke="#c026d3" strokeWidth="1.7" />
        <polygon points="12,8 15.2,10.4 14,14.2 10,14.2 8.8,10.4" fill="#a21caf" />
        <path d="M12 8V3.5M15.2 10.4l4.5-1.5M14 14.2l2.8 4M10 14.2l-2.8 4M8.8 10.4L4.3 8.9" stroke="#c026d3" strokeWidth="1.3" />
      </>,
    );
  }

  // Corrida -> Bandeira quadriculada
  if (/(corrida|racing|kart|rally|velocidade)/.test(g)) {
    return badge(
      "rgb(167 139 250 / 0.16)",
      "rgb(167 139 250 / 0.4)",
      <>
        <path d="M5.5 20.5V4.5" stroke="#c4b5fd" strokeWidth="2" />
        <rect x="6" y="4.5" width="12.5" height="9" rx="1.5" fill="#f5f3ff" stroke="#7c3aed" strokeWidth="1.5" />
        <rect x="6.5" y="5" width="4" height="4" fill="#7c3aed" />
        <rect x="14.5" y="5" width="4" height="4" fill="#7c3aed" />
        <rect x="10.5" y="9" width="4" height="4" fill="#7c3aed" />
      </>,
    );
  }

  // Luta -> Luva de boxe
  if (/(luta|fighting|luta|boxe|artes marciais)/.test(g)) {
    return badge(
      "rgb(251 191 36 / 0.18)",
      "rgb(251 191 36 / 0.42)",
      <>
        <path
          d="M7 11V8.5a4.5 4.5 0 0 1 9 0V11h1.2a2.3 2.3 0 0 1 0 4.6H16v2.2a1.7 1.7 0 0 1-1.7 1.7H8.7A1.7 1.7 0 0 1 7 17.8V11Z"
          fill="#fbbf24"
          stroke="#d97706"
          strokeWidth="1.6"
        />
        <rect x="7.5" y="16" width="8" height="3" rx="1" fill="#fef3c7" stroke="#d97706" strokeWidth="1.3" />
        <path d="M9.5 8.5h4.5" stroke="#fef3c7" strokeWidth="1.5" />
      </>,
    );
  }

  // Gerenciamento / Simulação / Estratégia -> Engrenagem
  if (/(gerencia|simula|estrategia|constru|tycoon|cidade)/.test(g)) {
    return badge(
      "rgb(56 189 248 / 0.16)",
      "rgb(56 189 248 / 0.4)",
      <>
        <circle cx="12" cy="12" r="3.2" fill="#bae6fd" stroke="#0284c7" strokeWidth="1.6" />
        <path
          d="M12 3.5v2.2M12 18.3v2.2M3.5 12h2.2M18.3 12h2.2M6 6l1.6 1.6M16.4 16.4L18 18M18 6l-1.6 1.6M7.6 16.4L6 18"
          stroke="#38bdf8"
          strokeWidth="2.1"
        />
        <circle cx="12" cy="12" r="6.2" stroke="#38bdf8" strokeWidth="1.6" />
      </>,
    );
  }

  // Aventura / Metroidvania -> Bússola
  if (/(aventura|adventure|metroidvania|exploracao)/.test(g)) {
    return badge(
      "rgb(251 113 133 / 0.16)",
      "rgb(251 113 133 / 0.4)",
      <>
        <circle cx="12" cy="12" r="8.5" fill="#ffe4e6" stroke="#e11d48" strokeWidth="1.6" />
        <polygon points="15.8,8.2 13.4,13.4 8.2,15.8 10.6,10.6" fill="#e11d48" />
        <circle cx="12" cy="12" r="1.2" fill="#ffffff" />
      </>,
    );
  }

  // RPG -> Escudo medieval
  if (/(rpg|fantasia|souls)/.test(g)) {
    return badge(
      "rgb(96 165 250 / 0.16)",
      "rgb(96 165 250 / 0.4)",
      <>
        <path
          d="M12 3.2L5 6.2v5.4c0 4.6 3 8.1 7 9.4 4-1.3 7-4.8 7-9.4V6.2L12 3.2Z"
          fill="#93c5fd"
          stroke="#2563eb"
          strokeWidth="1.7"
        />
        <path d="M12 6.5v10.5M8.2 10.5h7.6" stroke="#eff6ff" strokeWidth="1.7" />
      </>,
    );
  }

  // Plataforma -> Estrela retrô
  if (/(plataforma|platform)/.test(g)) {
    return badge(
      "rgb(250 204 21 / 0.16)",
      "rgb(250 204 21 / 0.4)",
      <polygon
        points="12,3.5 14.6,8.8 20.5,9.6 16.2,13.7 17.2,19.5 12,16.7 6.8,19.5 7.8,13.7 3.5,9.6 9.4,8.8"
        fill="#fde047"
        stroke="#ca8a04"
        strokeWidth="1.5"
      />,
    );
  }

  // Furtivo / Stealth -> Máscara/olho oculto
  if (/(furtiv|stealth|espionagem)/.test(g)) {
    return badge(
      "rgb(148 163 184 / 0.18)",
      "rgb(148 163 184 / 0.4)",
      <>
        <path d="M3.5 12s3.5-5 8.5-5 8.5 5 8.5 5-3.5 5-8.5 5-8.5-5-8.5-5Z" stroke="#94a3b8" strokeWidth="1.7" />
        <circle cx="12" cy="12" r="2.2" fill="#e2e8f0" />
        <path d="M4.5 19.5l15-15" stroke="#cbd5e1" strokeWidth="1.7" />
      </>,
    );
  }

  // Sandbox -> Cubo
  if (/(sandbox|mundo aberto|craft)/.test(g)) {
    return badge(
      "rgb(74 222 128 / 0.16)",
      "rgb(74 222 128 / 0.4)",
      <>
        <polygon points="12,3.5 20,7.8 20,16.2 12,20.5 4,16.2 4,7.8" fill="#86efac" stroke="#16a34a" strokeWidth="1.6" />
        <path d="M12 12V20.5M12 12L4 7.8M12 12L20 7.8" stroke="#15803d" strokeWidth="1.4" />
      </>,
    );
  }

  // Genérico -> Controle de videogame
  return badge(
    "rgb(255 182 39 / 0.16)",
    "rgb(255 182 39 / 0.4)",
    <>
      <rect x="3.5" y="7.5" width="17" height="9.5" rx="4.5" fill="#fde68a" stroke="#d97706" strokeWidth="1.6" />
      <path d="M7.5 12.2h3M9 10.7v3" stroke="#92400e" strokeWidth="1.6" />
      <circle cx="15.2" cy="11.2" r="1" fill="#d97706" />
      <circle cx="17" cy="13.2" r="1" fill="#d97706" />
    </>,
  );
}

type ConsoleKey =
  | "ps1"
  | "ps2"
  | "ps3"
  | "ps4"
  | "ps5"
  | "psp"
  | "ps-vita"
  | "xbox-classico"
  | "xbox-360"
  | "xbox-one"
  | "xbox-series"
  | "nes"
  | "snes"
  | "n64"
  | "gamecube"
  | "wii"
  | "wii-u"
  | "switch"
  | "switch-2"
  | "game-boy"
  | "gbc"
  | "gba"
  | "ds"
  | "3ds"
  | "master-system"
  | "mega-drive"
  | "saturn"
  | "dreamcast"
  | "atari-2600"
  | "pc"
  | "celular"
  | "padrao";

function detectConsoleKey(platform: string): ConsoleKey {
  const text = ` ${norm(platform)} `;
  const rules: Array<[RegExp, ConsoleKey]> = [
    [/ ps ?5 | playstation ?5 /, "ps5"],
    [/ ps ?4 | playstation ?4 /, "ps4"],
    [/ ps ?3 | playstation ?3 /, "ps3"],
    [/ ps ?2 | playstation ?2 /, "ps2"],
    [/ ps ?vita | vita /, "ps-vita"],
    [/ psp | playstation portable /, "psp"],
    [/ ps ?1 | psx | playstation ?1 | playstation /, "ps1"],
    [/ xbox series /, "xbox-series"],
    [/ xbox one /, "xbox-one"],
    [/ xbox ?360 /, "xbox-360"],
    [/ xbox classico | xbox original /, "xbox-classico"],
    [/ xbox /, "xbox-one"],
    [/ switch ?2 | nintendo switch ?2 /, "switch-2"],
    [/ switch /, "switch"],
    [/ wii ?u /, "wii-u"],
    [/ wii /, "wii"],
    [/ gamecube | game cube | gc /, "gamecube"],
    [/ nintendo ?64 | n64 /, "n64"],
    [/ super nintendo | snes /, "snes"],
    [/ game boy advance | gba /, "gba"],
    [/ game boy color | gbc /, "gbc"],
    [/ game boy | gb /, "game-boy"],
    [/ 3ds /, "3ds"],
    [/ nintendo ds | ds | nds /, "ds"],
    [/ nes | nintendinho | famicom /, "nes"],
    [/ master system /, "master-system"],
    [/ mega drive | megadrive | genesis /, "mega-drive"],
    [/ saturn /, "saturn"],
    [/ dreamcast /, "dreamcast"],
    [/ atari /, "atari-2600"],
    [/ pc | windows | computador | steam | epic /, "pc"],
    [/ celular | android | ios | mobile | smartphone /, "celular"],
  ];
  for (const [pattern, key] of rules) {
    if (pattern.test(text)) return key;
  }
  return "padrao";
}

export function PlatformConsoleArt({
  platform,
  size = 34,
}: {
  platform: string;
  size?: number;
}) {
  const key = detectConsoleKey(platform);

  const renderArt = (): { bg: string; border: string; svg: React.ReactNode } => {
    switch (key) {
      case "ps1":
        // PS1 cinza clássico visto de cima com tampa do CD
        return {
          bg: "rgb(148 163 184 / 0.16)",
          border: "rgb(148 163 184 / 0.35)",
          svg: (
            <>
              <rect x="4" y="8" width="28" height="20" rx="3" fill="#cbd5e1" stroke="#475569" strokeWidth="1.5" />
              <circle cx="18" cy="18" r="7.5" fill="#94a3b8" stroke="#475569" strokeWidth="1.3" />
              <circle cx="18" cy="18" r="2.2" fill="#334155" />
              <circle cx="8.5" cy="23.5" r="1.8" fill="#64748b" />
              <circle cx="27.5" cy="23.5" r="1.8" fill="#64748b" />
              <circle cx="8.5" cy="12" r="1.1" fill="#22c55e" />
              <rect x="10" y="25.5" width="5.5" height="2.2" rx="0.6" fill="#475569" />
              <rect x="20.5" y="25.5" width="5.5" height="2.2" rx="0.6" fill="#475569" />
            </>
          ),
        };

      case "ps2":
        // PS2 preto vertical clássico com a listrinha azul
        return {
          bg: "rgb(59 130 246 / 0.16)",
          border: "rgb(59 130 246 / 0.4)",
          svg: (
            <>
              <rect x="9" y="4" width="14" height="28" rx="2" fill="#1e293b" stroke="#0f172a" strokeWidth="1.5" />
              <rect x="22" y="6" width="5" height="26" rx="1.5" fill="#334155" stroke="#0f172a" strokeWidth="1.3" />
              <rect x="13" y="5" width="2.2" height="26" fill="#3b82f6" />
              <line x1="17" y1="8" x2="21" y2="8" stroke="#475569" strokeWidth="1.2" />
              <line x1="17" y1="11" x2="21" y2="11" stroke="#475569" strokeWidth="1.2" />
              <line x1="17" y1="14" x2="21" y2="14" stroke="#475569" strokeWidth="1.2" />
              <circle cx="24.5" cy="9" r="1.1" fill="#22c55e" />
              <circle cx="24.5" cy="12.5" r="1.1" fill="#38bdf8" />
            </>
          ),
        };

      case "ps3":
        // PS3 preto curvo com friso prateado
        return {
          bg: "rgb(100 116 139 / 0.2)",
          border: "rgb(148 163 184 / 0.38)",
          svg: (
            <>
              <path d="M5 13C11 9.5 25 9.5 31 13V24.5C25 26 11 26 5 24.5Z" fill="#0f172a" stroke="#475569" strokeWidth="1.5" />
              <path d="M7 15.5C12 13.5 24 13.5 29 15.5" stroke="#cbd5e1" strokeWidth="1.6" />
              <rect x="10" y="21" width="16" height="1.8" rx="0.9" fill="#334155" />
              <circle cx="27" cy="22" r="1.1" fill="#22c55e" />
            </>
          ),
        };

      case "ps4":
        // PS4 chanfrado preto com barra luminosa azul
        return {
          bg: "rgb(37 99 235 / 0.18)",
          border: "rgb(59 130 246 / 0.45)",
          svg: (
            <>
              <polygon points="7,10 31,10 29,26 5,26" fill="#0f172a" stroke="#334155" strokeWidth="1.5" />
              <line x1="6" y1="18" x2="30" y2="18" stroke="#38bdf8" strokeWidth="2.2" />
              <line x1="18" y1="10.5" x2="16.8" y2="25.5" stroke="#1e293b" strokeWidth="1.5" />
            </>
          ),
        };

      case "ps5":
        // PS5 torre branca em V com brilho azul
        return {
          bg: "rgb(56 189 248 / 0.16)",
          border: "rgb(148 163 184 / 0.45)",
          svg: (
            <>
              <rect x="13" y="6" width="10" height="25" rx="2" fill="#0f172a" />
              <path d="M9 5.5C11 5.5 13 9 13 13V30.5H9.5C8.5 22 8 12 9 5.5Z" fill="#f8fafc" stroke="#94a3b8" strokeWidth="1.2" />
              <path d="M27 5.5C25 5.5 23 9 23 13V30.5H26.5C27.5 22 28 12 27 5.5Z" fill="#f8fafc" stroke="#94a3b8" strokeWidth="1.2" />
              <line x1="13.5" y1="8" x2="13.5" y2="22" stroke="#38bdf8" strokeWidth="1.5" />
              <line x1="22.5" y1="8" x2="22.5" y2="22" stroke="#38bdf8" strokeWidth="1.5" />
              <rect x="10" y="30" width="16" height="2.2" rx="1" fill="#334155" />
            </>
          ),
        };

      case "psp":
      case "ps-vita":
        return {
          bg: key === "ps-vita" ? "rgb(37 99 235 / 0.18)" : "rgb(99 102 241 / 0.16)",
          border: key === "ps-vita" ? "rgb(59 130 246 / 0.45)" : "rgb(129 140 248 / 0.4)",
          svg: (
            <>
              <rect x="3" y="10" width="30" height="16" rx="7.5" fill={key === "ps-vita" ? "#0f172a" : "#1e293b"} stroke={key === "ps-vita" ? "#3b82f6" : "#64748b"} strokeWidth="1.5" />
              <rect x="10" y="12.5" width="16" height="11" rx="1.5" fill="#38bdf8" />
              <path d="M6.2 18h2.6M7.5 16.7v2.6" stroke="#cbd5e1" strokeWidth="1.3" />
              <circle cx="28.5" cy="17" r="1" fill="#f472b6" />
              <circle cx="29.8" cy="19" r="1" fill="#60a5fa" />
            </>
          ),
        };

      case "xbox-classico":
        return {
          bg: "rgb(22 163 74 / 0.18)",
          border: "rgb(34 197 94 / 0.42)",
          svg: (
            <>
              <rect x="5" y="10" width="26" height="17" rx="3" fill="#111827" stroke="#374151" strokeWidth="1.5" />
              <path d="M6.5 11.5L29.5 25.5M29.5 11.5L6.5 25.5" stroke="#1f2937" strokeWidth="2.4" />
              <circle cx="18" cy="18.5" r="4.8" fill="#16a34a" stroke="#4ade80" strokeWidth="1.2" />
              <path d="M16 16.5l4 4M20 16.5l-4 4" stroke="#052e16" strokeWidth="1.6" />
            </>
          ),
        };

      case "xbox-360":
        return {
          bg: "rgb(132 204 22 / 0.18)",
          border: "rgb(132 204 22 / 0.45)",
          svg: (
            <>
              <path d="M11 4.5C13 12 13 24 11 31.5H25C23 24 23 12 25 4.5Z" fill="#f1f5f9" stroke="#94a3b8" strokeWidth="1.4" />
              <circle cx="18" cy="21" r="4.2" fill="#e2e8f0" stroke="#22c55e" strokeWidth="2" />
              <rect x="15.5" y="8" width="5" height="8" rx="1" fill="#cbd5e1" />
            </>
          ),
        };

      case "xbox-one":
      case "xbox-series":
        return {
          bg: "rgb(34 197 94 / 0.16)",
          border: "rgb(34 197 94 / 0.42)",
          svg: (
            <>
              <rect x="10" y="5" width="16" height="26" rx="2.5" fill="#111827" stroke="#374151" strokeWidth="1.5" />
              <rect x="11.5" y="6.5" width="13" height="3" rx="1" fill="#22c55e" />
              <circle cx="14.5" cy="14" r="2.2" fill="#f8fafc" />
              <path d="M13.5 13l2 2M15.5 13l-2 2" stroke="#16a34a" strokeWidth="1.1" />
              <rect x="12.5" y="21" width="1.6" height="6.5" rx="0.8" fill="#4b5563" />
            </>
          ),
        };

      case "pc":
        // Monitor + gabinete gamer
        return {
          bg: "rgb(56 189 248 / 0.16)",
          border: "rgb(56 189 248 / 0.4)",
          svg: (
            <>
              <rect x="4" y="7" width="18" height="13" rx="2" fill="#0f172a" stroke="#64748b" strokeWidth="1.5" />
              <rect x="6" y="9" width="14" height="9" rx="1" fill="#38bdf8" />
              <path d="M13 20v4M9.5 24h7" stroke="#94a3b8" strokeWidth="1.7" />
              <rect x="24" y="7" width="8.5" height="19" rx="1.8" fill="#1e293b" stroke="#64748b" strokeWidth="1.4" />
              <line x1="26.5" y1="10" x2="30" y2="10" stroke="#a855f7" strokeWidth="1.6" />
              <circle cx="28.2" cy="15.5" r="2" fill="#0f172a" stroke="#38bdf8" strokeWidth="1.2" />
              <circle cx="28.2" cy="21.5" r="2" fill="#0f172a" stroke="#f472b6" strokeWidth="1.2" />
            </>
          ),
        };

      case "celular":
        return {
          bg: "rgb(20 184 166 / 0.16)",
          border: "rgb(45 212 191 / 0.42)",
          svg: (
            <>
              <rect x="10.5" y="4" width="15" height="28" rx="3.2" fill="#1e293b" stroke="#64748b" strokeWidth="1.5" />
              <rect x="12.5" y="7" width="11" height="21" rx="1.4" fill="#2dd4bf" />
              <line x1="16" y1="5.5" x2="20" y2="5.5" stroke="#94a3b8" strokeWidth="1.2" />
              <line x1="16" y1="29.8" x2="20" y2="29.8" stroke="#94a3b8" strokeWidth="1.4" />
            </>
          ),
        };

      case "switch":
      case "switch-2":
        return {
          bg: "rgb(239 68 68 / 0.18)",
          border: key === "switch-2" ? "rgb(239 68 68 / 0.55)" : "rgb(248 113 113 / 0.42)",
          svg: (
            <>
              <path d="M4 13a4 4 0 0 1 4-4h2v18H8a4 4 0 0 1-4-4V13Z" fill={key === "switch-2" ? "#1e293b" : "#0ea5e9"} stroke={key === "switch-2" ? "#38bdf8" : "#0369a1"} strokeWidth="1.3" />
              <path d="M32 13a4 4 0 0 0-4-4h-2v18h2a4 4 0 0 0 4-4V13Z" fill={key === "switch-2" ? "#1e293b" : "#ef4444"} stroke={key === "switch-2" ? "#ef4444" : "#b91c1c"} strokeWidth="1.3" />
              <rect x="10" y="9" width="16" height="18" fill="#0f172a" stroke="#334155" strokeWidth="1.3" />
              <rect x="12" y="11" width="12" height="14" rx="1" fill="#1e293b" />
              <circle cx="7" cy="14" r="1.4" fill={key === "switch-2" ? "#38bdf8" : "#0f172a"} />
              <circle cx="29" cy="19" r="1.4" fill={key === "switch-2" ? "#ef4444" : "#0f172a"} />
            </>
          ),
        };

      case "gba":
        return {
          bg: "rgb(99 102 241 / 0.18)",
          border: "rgb(129 140 248 / 0.45)",
          svg: (
            <>
              <rect x="3.5" y="9" width="29" height="18" rx="6.5" fill="#4f46e5" stroke="#312e81" strokeWidth="1.5" />
              <rect x="10.5" y="12" width="15" height="11.5" rx="1.5" fill="#93c5fd" stroke="#1e1b4b" strokeWidth="1.3" />
              <path d="M6.2 17h3M7.7 15.5v3" stroke="#e2e8f0" strokeWidth="1.5" />
              <circle cx="27.8" cy="18.2" r="1.2" fill="#e2e8f0" />
              <circle cx="29.8" cy="16.2" r="1.2" fill="#e2e8f0" />
            </>
          ),
        };

      case "game-boy":
      case "gbc":
        return {
          bg: key === "gbc" ? "rgb(139 92 246 / 0.18)" : "rgb(163 230 53 / 0.16)",
          border: key === "gbc" ? "rgb(167 139 250 / 0.45)" : "rgb(148 163 184 / 0.42)",
          svg: (
            <>
              <rect x="9" y="4" width="18" height="28" rx="2.5" fill={key === "gbc" ? "#7c3aed" : "#cbd5e1"} stroke={key === "gbc" ? "#4c1d95" : "#64748b"} strokeWidth="1.5" />
              <rect x="11.5" y="6.8" width="13" height="10" rx="1.2" fill={key === "gbc" ? "#38bdf8" : "#84cc16"} stroke="#475569" strokeWidth="1.3" />
              <path d="M12 22.5h4M14 20.5v4" stroke="#1e293b" strokeWidth="1.7" />
              <circle cx="21.5" cy="23.5" r="1.4" fill="#be185d" />
              <circle cx="24" cy="21.5" r="1.4" fill="#be185d" />
            </>
          ),
        };

      case "ds":
      case "3ds":
        return {
          bg: "rgb(239 68 68 / 0.15)",
          border: "rgb(148 163 184 / 0.42)",
          svg: (
            <>
              <rect x="8" y="4.5" width="20" height="12" rx="2" fill={key === "3ds" ? "#f1f5f9" : "#1e293b"} stroke="#64748b" strokeWidth="1.4" />
              <rect x="11" y="6.5" width="14" height="8" rx="1" fill="#38bdf8" />
              <rect x="8" y="18.5" width="20" height="12.5" rx="2" fill={key === "3ds" ? "#f1f5f9" : "#1e293b"} stroke="#64748b" strokeWidth="1.4" />
              <rect x="12" y="20.5" width="12" height="8.5" rx="1" fill="#7dd3fc" />
            </>
          ),
        };

      case "snes":
        return {
          bg: "rgb(139 92 246 / 0.16)",
          border: "rgb(167 139 250 / 0.42)",
          svg: (
            <>
              <rect x="5" y="8" width="26" height="20" rx="3" fill="#cbd5e1" stroke="#64748b" strokeWidth="1.5" />
              <rect x="10" y="10.5" width="16" height="7" rx="1.5" fill="#94a3b8" />
              <rect x="8" y="20.5" width="5.5" height="3.5" rx="1" fill="#7c3aed" />
              <rect x="22.5" y="20.5" width="5.5" height="3.5" rx="1" fill="#7c3aed" />
              <rect x="15" y="21" width="6" height="2.8" rx="0.8" fill="#a78bfa" />
            </>
          ),
        };

      case "nes":
        return {
          bg: "rgb(239 68 68 / 0.15)",
          border: "rgb(148 163 184 / 0.4)",
          svg: (
            <>
              <rect x="4.5" y="10" width="27" height="16" rx="2" fill="#e2e8f0" stroke="#64748b" strokeWidth="1.5" />
              <rect x="22" y="10" width="6" height="16" fill="#1e293b" />
              <rect x="7" y="19.5" width="3.5" height="3" rx="0.5" fill="#ef4444" />
              <rect x="12" y="19.5" width="3.5" height="3" rx="0.5" fill="#ef4444" />
            </>
          ),
        };

      case "n64":
        return {
          bg: "rgb(234 179 8 / 0.16)",
          border: "rgb(250 204 21 / 0.4)",
          svg: (
            <>
              <rect x="11" y="6" width="14" height="8" rx="1.5" fill="#94a3b8" stroke="#475569" strokeWidth="1.3" />
              <path d="M5 17C5 13 9 12 18 12C27 12 31 13 31 17V25C31 27 29 28 26 28H10C7 28 5 27 5 25Z" fill="#1e293b" stroke="#475569" strokeWidth="1.5" />
              <circle cx="11" cy="24" r="1.5" fill="#ef4444" />
              <circle cx="15.5" cy="24" r="1.5" fill="#22c55e" />
              <circle cx="20.5" cy="24" r="1.5" fill="#3b82f6" />
              <circle cx="25" cy="24" r="1.5" fill="#facc15" />
            </>
          ),
        };

      case "gamecube":
        return {
          bg: "rgb(124 58 237 / 0.18)",
          border: "rgb(167 139 250 / 0.45)",
          svg: (
            <>
              <rect x="7" y="7" width="22" height="22" rx="3" fill="#6d28d9" stroke="#4c1d95" strokeWidth="1.5" />
              <circle cx="18" cy="15.5" r="5.5" fill="#4c1d95" stroke="#c4b5fd" strokeWidth="1.2" />
              <rect x="10" y="23.5" width="16" height="3.5" rx="1" fill="#cbd5e1" />
            </>
          ),
        };

      case "wii":
      case "wii-u":
        return {
          bg: "rgb(56 189 248 / 0.16)",
          border: "rgb(148 163 184 / 0.42)",
          svg:
            key === "wii-u" ? (
              <>
                <rect x="4" y="10" width="28" height="16" rx="5" fill="#f8fafc" stroke="#009ac7" strokeWidth="1.5" />
                <rect x="10.5" y="12.5" width="15" height="11" rx="1.2" fill="#009ac7" />
              </>
            ) : (
              <>
                <polygon points="13,5 25,5 23,31 11,31" fill="#f8fafc" stroke="#94a3b8" strokeWidth="1.4" />
                <line x1="21.5" y1="9" x2="20.5" y2="23" stroke="#38bdf8" strokeWidth="2.2" />
                <circle cx="15.5" cy="9.5" r="1.1" fill="#22c55e" />
              </>
            ),
        };

      case "mega-drive":
      case "master-system":
      case "saturn":
        return {
          bg: "rgb(239 68 68 / 0.15)",
          border: "rgb(148 163 184 / 0.38)",
          svg: (
            <>
              <rect x="4.5" y="9" width="27" height="18" rx="3.5" fill="#111827" stroke="#475569" strokeWidth="1.5" />
              <circle cx="18" cy="18" r="6.5" fill="#1e293b" stroke={key === "saturn" ? "#3b82f6" : "#ef4444"} strokeWidth="1.5" />
              <rect x="12" y="16.8" width="12" height="2.4" rx="1" fill="#e2e8f0" />
            </>
          ),
        };

      case "dreamcast":
        return {
          bg: "rgb(249 115 22 / 0.16)",
          border: "rgb(251 146 60 / 0.42)",
          svg: (
            <>
              <rect x="5" y="8" width="26" height="20" rx="4" fill="#f8fafc" stroke="#94a3b8" strokeWidth="1.5" />
              <circle cx="18" cy="18" r="6.5" fill="#e2e8f0" stroke="#94a3b8" strokeWidth="1.2" />
              <path d="M18 15a3 3 0 1 1-2.5 4.5" stroke="#f97316" strokeWidth="2" fill="none" />
            </>
          ),
        };

      case "atari-2600":
        return {
          bg: "rgb(217 119 6 / 0.18)",
          border: "rgb(245 158 11 / 0.42)",
          svg: (
            <>
              <rect x="4" y="10" width="28" height="16" rx="2.5" fill="#111827" stroke="#475569" strokeWidth="1.4" />
              <rect x="5.5" y="20" width="25" height="4.8" rx="1" fill="#b45309" />
              <line x1="8" y1="14" x2="28" y2="14" stroke="#334155" strokeWidth="1.5" />
              <line x1="8" y1="17" x2="28" y2="17" stroke="#334155" strokeWidth="1.5" />
            </>
          ),
        };

      default:
        return {
          bg: "rgb(255 182 39 / 0.16)",
          border: "rgb(255 182 39 / 0.38)",
          svg: (
            <>
              <rect x="5" y="11" width="26" height="14" rx="7" fill="#334155" stroke="#94a3b8" strokeWidth="1.5" />
              <path d="M10.5 18h4M12.5 16v4" stroke="#f8fafc" strokeWidth="1.7" />
              <circle cx="22.5" cy="16.8" r="1.4" fill="#ffb627" />
              <circle cx="25.5" cy="19.2" r="1.4" fill="#38bdf8" />
            </>
          ),
        };
    }
  };

  const art = renderArt();
  return (
    <span
      aria-hidden
      className="inline-flex shrink-0 items-center justify-center rounded-xl"
      style={{
        width: size,
        height: size,
        backgroundColor: art.bg,
        boxShadow: `inset 0 0 0 1px ${art.border}`,
      }}
    >
      <svg
        viewBox="0 0 36 36"
        width={size - 4}
        height={size - 4}
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {art.svg}
      </svg>
    </span>
  );
}
