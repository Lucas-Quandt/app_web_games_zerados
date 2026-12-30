/**
 * Background temático autoral para o app ("Collector's Console Blueprint"):
 * iluminação ambiente suave de estante gamer + estampa vetorial discreta
 * inspirada em hardware clássico (Memory Card, cartucho retrô, disco óptico,
 * D-pad, símbolos geométricos estilo DualSense, cristal de save e trilhas de
 * placa de console). Leve (SVG puro, zero imagem externa), funciona em modo
 * claro e escuro sem competir com as capinhas dos jogos.
 */
export function GameRoomBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none"
    >
      {/* Luz ambiente suave de estante / sala gamer */}
      <div className="game-bg-glow absolute inset-0" />

      {/* Estampa vetorial contínua (blueprint de hardware colecionável) */}
      <svg
        className="game-bg-pattern absolute inset-0 h-full w-full"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <pattern
            id="collector-console-blueprint"
            width="340"
            height="340"
            patternUnits="userSpaceOnUse"
          >
            {/* Trilhas sutis de circuito (placa de console) + pads */}
            <g stroke="currentColor" strokeWidth="0.9" fill="none" opacity="0.5">
              <path d="M0 112 H44 L58 126 H92" />
              <circle cx="95" cy="126" r="2.2" />
              <path d="M248 134 H284 L298 120 H340" />
              <circle cx="245" cy="134" r="2.2" />
              <path d="M168 0 V30 L182 44 V62" />
              <circle cx="182" cy="65" r="2.2" />
              <path d="M174 282 V308 L160 322 V340" />
              <circle cx="174" cy="279" r="2.2" />
            </g>

            {/* 1. Memory Card clássico (PS1/PS2) */}
            <g
              transform="translate(26 24) rotate(-8)"
              stroke="currentColor"
              strokeWidth="1.25"
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            >
              <path d="M4 2 H34 L40 8 V48 A3 3 0 0 1 37 51 H4 A3 3 0 0 1 1 48 V5 A3 3 0 0 1 4 2 Z" />
              <rect x="7" y="13" width="27" height="19" rx="2" />
              <line x1="11" y1="19" x2="29" y2="19" strokeWidth="1" />
              <line x1="11" y1="24" x2="23" y2="24" strokeWidth="1" />
              <line x1="9" y1="41" x2="9" y2="46" />
              <line x1="14" y1="41" x2="14" y2="46" />
              <line x1="19" y1="41" x2="19" y2="46" />
              <line x1="24" y1="41" x2="24" y2="46" />
              <line x1="29" y1="41" x2="29" y2="46" />
            </g>

            {/* 2. Disco óptico (CD/DVD de console clássico) */}
            <g
              transform="translate(250 56) rotate(12)"
              stroke="currentColor"
              strokeWidth="1.25"
              strokeLinecap="round"
              fill="none"
            >
              <circle cx="0" cy="0" r="26" />
              <circle cx="0" cy="0" r="9" />
              <circle cx="0" cy="0" r="4" />
              <path d="M-16 -12 A20 20 0 0 1 6 -19" strokeWidth="1" />
              <path d="M16 12 A20 20 0 0 1 -6 19" strokeWidth="1" />
            </g>

            {/* 3. Cartucho retrô (SNES / GBA / N64) */}
            <g
              transform="translate(132 142) rotate(5)"
              stroke="currentColor"
              strokeWidth="1.25"
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            >
              <path d="M6 2 H52 A4 4 0 0 1 56 6 V44 A3 3 0 0 1 53 47 H5 A3 3 0 0 1 2 44 V6 A4 4 0 0 1 6 2 Z" />
              <line x1="2" y1="11" x2="10" y2="11" />
              <line x1="48" y1="11" x2="56" y2="11" />
              <line x1="2" y1="16" x2="10" y2="16" />
              <line x1="48" y1="16" x2="56" y2="16" />
              <rect x="12" y="13" width="34" height="22" rx="2" />
              <path d="M18 47 V41 H40 V47" strokeWidth="1" />
              <polygon points="29,37 32,40 26,40" strokeWidth="1" />
            </g>

            {/* 4. D-Pad + botões de ação */}
            <g
              transform="translate(36 226) rotate(-6)"
              stroke="currentColor"
              strokeWidth="1.25"
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            >
              <path d="M14 2 H24 V14 H36 V24 H24 V36 H14 V24 H2 V14 H14 Z" />
              <circle cx="19" cy="19" r="3" strokeWidth="1" />
              <circle cx="58" cy="10" r="4" />
              <circle cx="68" cy="19" r="4" />
              <circle cx="58" cy="28" r="4" />
              <circle cx="48" cy="19" r="4" />
            </g>

            {/* 5. Cristal de Save (JRPG) + faísca */}
            <g
              transform="translate(268 232) rotate(-10)"
              stroke="currentColor"
              strokeWidth="1.25"
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            >
              <polygon points="18,2 32,18 18,42 4,18" />
              <path d="M18 2 L23 18 L18 42 L13 18 Z" strokeWidth="0.95" />
              <line x1="4" y1="18" x2="32" y2="18" strokeWidth="0.95" />
              <path d="M38 6 V12 M35 9 H41" strokeWidth="1.1" />
            </g>

            {/* 6. Coração de vida (HUD retrô) */}
            <g
              transform="translate(122 50) rotate(-8)"
              stroke="currentColor"
              strokeWidth="1.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            >
              <path d="M14 24 C5 17 2 11.5 5.5 7 C8 4 12 5.2 14 8 C16 5.2 20 4 22.5 7 C26 11.5 23 17 14 24 Z" />
            </g>

            {/* 7. Troféu de platina minimalista */}
            <g
              transform="translate(166 266) rotate(7)"
              stroke="currentColor"
              strokeWidth="1.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            >
              <path d="M8 4 H26 V13 C26 18 22 22 17 22 C12 22 8 18 8 13 Z" />
              <path d="M8 7 H4 C4 12 6 14 8 14" />
              <path d="M26 7 H30 C30 12 28 14 26 14" />
              <line x1="17" y1="22" x2="17" y2="28" />
              <path d="M11 28 H23" />
            </g>

            {/* Micro-símbolos geométricos estilo DualSense (△ ○ × □) */}
            <g
              stroke="currentColor"
              strokeWidth="1.15"
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
              opacity="0.85"
            >
              {/* Triângulo */}
              <polygon points="88,168 94,178 82,178" />
              {/* Círculo */}
              <circle cx="218" cy="156" r="5" />
              {/* Cruz */}
              <path d="M306 164 L314 172 M314 164 L306 172" />
              {/* Quadrado */}
              <rect x="208" y="302" width="9" height="9" rx="1.2" />
              {/* Micro-estrela 4 pontas */}
              <path d="M44 306 L46 311 L51 313 L46 315 L44 320 L42 315 L37 313 L42 311 Z" />
              <path d="M308 26 L310 30 L314 32 L310 34 L308 38 L306 34 L302 32 L306 30 Z" />
            </g>
          </pattern>
        </defs>

        <rect width="100%" height="100%" fill="url(#collector-console-blueprint)" />
      </svg>

      {/* Vinheta suave nas bordas para dar profundidade sem pesar */}
      <div className="game-bg-vignette absolute inset-0" />
    </div>
  );
}
