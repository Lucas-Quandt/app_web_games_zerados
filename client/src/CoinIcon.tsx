// Ícone vetorial dourado de Moedinha do Quarto 3D (funciona perfeitamente em qualquer sistema/navegador, sem depender de emoji!).

export function CoinIcon({
  size = 14,
  className = "",
}: {
  size?: number;
  className?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={`inline-block shrink-0 align-[-0.18em] ${className}`}
    >
      <defs>
        <linearGradient id="mjz-coin-rim" x1="3" y1="2" x2="21" y2="22" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fef08a" />
          <stop offset="45%" stopColor="#f59e0b" />
          <stop offset="100%" stopColor="#b45309" />
        </linearGradient>
        <radialGradient id="mjz-coin-face" cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#fef9c3" />
          <stop offset="55%" stopColor="#fbbf24" />
          <stop offset="100%" stopColor="#d97706" />
        </radialGradient>
      </defs>
      {/* Borda metálica externa */}
      <circle cx="12" cy="12" r="10.5" fill="url(#mjz-coin-rim)" stroke="#78350f" strokeWidth="1.2" />
      {/* Face interna reluzente */}
      <circle cx="12" cy="12" r="7.8" fill="url(#mjz-coin-face)" stroke="#fef08a" strokeOpacity="0.65" strokeWidth="0.8" />
      {/* Reflexo diagonal sutil */}
      <path
        d="M7.4 7.8C8.8 6.1 10.9 5.4 13 5.7"
        stroke="#ffffff"
        strokeOpacity="0.7"
        strokeWidth="1.3"
        strokeLinecap="round"
      />
      {/* Estrela central gravada em alto relevo */}
      <path
        d="M12 7.4L13.3 10.1L16.3 10.5L14.1 12.6L14.6 15.6L12 14.2L9.4 15.6L9.9 12.6L7.7 10.5L10.7 10.1L12 7.4Z"
        fill="#fffbeb"
        stroke="#b45309"
        strokeWidth="0.7"
        strokeLinejoin="round"
      />
    </svg>
  );
}
