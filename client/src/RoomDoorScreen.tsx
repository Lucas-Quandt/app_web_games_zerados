// Tela de Porta de Elevador antes de entrar no Quarto 3D (tanto no próprio perfil quanto no perfil de amigos):
// - No próprio perfil: mostra a porta metálica do elevador do seu andar (com aviso se tiver presente atrás da porta!) e abre as portas deslizantes ao entrar.
// - No perfil de um amigo: mostra a porta do elevador para o andar do amigo (com luz verde se ele estiver no quarto ou vermelha se não estiver).
//   Ao entrar, você chega de elevador no corredor do amigo — se o amigo NÃO estiver no quarto, a porta fica trancada e você só pode espiar pelo Olho Mágico!

import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ChevronDown, ChevronUp, Eye, Gift, Lock, UserPlus, Users } from "lucide-react";
import { RoomDoorLobbyClient } from "./roomMultiplayer";
import { ProfileAvatar } from "./SocialModals";
import type { UserProfile } from "./supabaseApi";

export function RoomDoorScreen({
  roomOwnerUserId,
  roomOwnerProfile,
  myProfile,
  readOnly,
  isFriend = true,
  friendRequestPending = false,
  onSendFriendRequest,
  unopenedGiftsCount = 0,
  onEnterRoom,
  onExitVisit,
}: {
  roomOwnerUserId: string | null;
  roomOwnerProfile: UserProfile | null;
  myProfile: UserProfile | null;
  readOnly: boolean;
  isFriend?: boolean;
  friendRequestPending?: boolean;
  onSendFriendRequest?: () => Promise<void> | void;
  unopenedGiftsCount?: number;
  onEnterRoom: (viaDoorway: boolean, viaElevator?: boolean) => void;
  onExitVisit?: () => void;
}) {
  const lobbyRef = useRef<RoomDoorLobbyClient | null>(null);
  const [isHostInside, setIsHostInside] = useState(false);
  const [occupantCount, setOccupantCount] = useState(0);
  const [openingAnim, setOpeningAnim] = useState(false);
  const [sendingFriendReq, setSendingFriendReq] = useState(false);

  // No perfil de um amigo, escuta em tempo real se o dono está dentro do quarto agora!
  useEffect(() => {
    if (!readOnly || !isFriend || !roomOwnerUserId || !myProfile) return;
    const lobby = new RoomDoorLobbyClient(
      roomOwnerUserId,
      {
        userId: myProfile.userId,
        username: myProfile.username,
        displayName: myProfile.displayName,
        avatarUrl: myProfile.avatarUrl,
        avatarColor: myProfile.avatarColor,
      },
      {
        onLobbyPresence: ({ isHostInside: inside, occupantCount: count }) => {
          setIsHostInside(inside);
          setOccupantCount(count);
        },
        onDoorbellReply: (allowed) => {
          if (allowed) {
            setOpeningAnim(true);
            window.setTimeout(() => onEnterRoom(true, false), 420);
          }
        },
      },
    );
    lobbyRef.current = lobby;
    return () => {
      lobbyRef.current = null;
      lobby.dispose();
    };
  }, [readOnly, isFriend, roomOwnerUserId, myProfile?.userId]);

  function handleOpenElevator() {
    if (openingAnim) return;
    setOpeningAnim(true);
    // Próprio perfil entra normalmente no quarto; perfil de amigo chega pelo elevador no corredor (com porta trancada se dono ausente!)
    window.setTimeout(() => onEnterRoom(readOnly, readOnly), 480);
  }

  const ownerName = roomOwnerProfile?.displayName || "Meu Quarto 3D";
  const ownerUser = roomOwnerProfile?.username ? `@${roomOwnerProfile.username}` : null;
  const floorCode = (roomOwnerProfile?.username || "MEU").slice(0, 10).toUpperCase();

  return (
    <div className="pt-4">
      <div className="relative mx-auto flex min-h-[550px] max-w-4xl flex-col items-center justify-center overflow-hidden rounded-3xl bg-gradient-to-b from-[#0d111a] via-[#151b28] to-[#0a0d14] px-5 py-10 text-white shadow-2xl ring-1 ring-slate-400/20">
        {/* Luz suave metálica do hall do elevador */}
        <div
          aria-hidden
          className="pointer-events-none absolute top-0 left-1/2 h-64 w-96 -translate-x-1/2 rounded-full bg-amber-300/12 blur-3xl"
        />

        {readOnly && onExitVisit && (
          <button
            type="button"
            onClick={onExitVisit}
            className="absolute top-4 left-4 inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 text-xs font-bold text-white/90 ring-1 ring-white/15 hover:bg-white/20"
          >
            <ArrowLeft size={14} /> Voltar pro meu perfil
          </button>
        )}

        {/* Indicador de ocupantes no quarto do amigo */}
        {readOnly && isFriend && (
          <div className="absolute top-4 right-4 inline-flex items-center gap-1.5 rounded-full bg-black/50 px-3 py-1.5 text-xs font-extrabold ring-1 ring-white/15">
            <span
              className={`h-2.5 w-2.5 rounded-full ${
                isHostInside
                  ? "bg-emerald-400 shadow-[0_0_8px_#34d399]"
                  : "bg-rose-500 shadow-[0_0_8px_#f43f5e]"
              }`}
            />
            {isHostInside ? (
              <span className="text-emerald-200">
                <Users size={12} className="mr-1 inline" />
                No quarto ({occupantCount})
              </span>
            ) : (
              <span className="text-rose-200">Fora do quarto</span>
            )}
          </div>
        )}

        {/* PORTA DE ELEVADOR METÁLICA 3D (com visor digital de andar + portas duplas deslizantes + botoeira!) */}
        <div className="relative mt-2 flex items-center gap-4">
          <div className="flex flex-col items-center">
            {/* Visor LED digital de andar acima do elevador */}
            <div className="mb-2.5 flex items-center gap-2 rounded-xl border-2 border-slate-500/70 bg-black px-4 py-1.5 shadow-[0_0_24px_rgba(251,191,36,0.18)]">
              <span className="font-mono text-xs font-black tracking-widest text-amber-400">
                {openingAnim ? "◀ ▶" : "▲"} {floorCode}
              </span>
              {readOnly && isFriend && (
                <span
                  className={`h-2 w-2 rounded-full ${
                    isHostInside
                      ? "bg-emerald-400 shadow-[0_0_8px_#34d399]"
                      : "bg-rose-500 shadow-[0_0_8px_#f43f5e]"
                  }`}
                />
              )}
            </div>

            {/* Batente metálico escovado + Portas deslizantes */}
            <div className="relative rounded-t-xl border-x-[12px] border-t-[12px] border-slate-600 bg-[#0b0e14] p-0.5 shadow-[0_26px_65px_rgba(0,0,0,0.85)] ring-1 ring-slate-300/25">
              {/* Interior iluminado da cabine (aparece quando as portas deslizam!) */}
              <div className="relative h-[320px] w-[224px] overflow-hidden bg-gradient-to-b from-amber-200/35 via-slate-800/80 to-slate-950 sm:h-[345px] sm:w-[248px]">
                <div
                  aria-hidden
                  className="pointer-events-none absolute inset-x-6 top-2 h-3 rounded-full bg-amber-100/80 blur-[3px]"
                />
                <div className="pointer-events-none absolute inset-x-4 bottom-28 h-1.5 rounded-full bg-slate-300/50 shadow" />

                {/* Folha ESQUERDA do elevador */}
                <div
                  className="absolute inset-y-0 left-0 w-1/2 border-r border-slate-950/90 bg-gradient-to-br from-slate-400 via-slate-500 to-slate-600 shadow-inner transition-transform duration-500 ease-out"
                  style={{
                    transform: openingAnim ? "translateX(-92%)" : "translateX(0%)",
                  }}
                >
                  <div className="absolute inset-0 bg-gradient-to-r from-white/15 via-transparent to-black/20" />
                  <div className="absolute inset-y-4 right-1.5 w-0.5 rounded-full bg-slate-900/40" />
                </div>

                {/* Folha DIREITA do elevador */}
                <div
                  className="absolute inset-y-0 right-0 w-1/2 border-l border-slate-950/90 bg-gradient-to-bl from-slate-400 via-slate-500 to-slate-600 shadow-inner transition-transform duration-500 ease-out"
                  style={{
                    transform: openingAnim ? "translateX(92%)" : "translateX(0%)",
                  }}
                >
                  <div className="absolute inset-0 bg-gradient-to-l from-white/15 via-transparent to-black/20" />
                  <div className="absolute inset-y-4 left-1.5 w-0.5 rounded-full bg-slate-900/40" />
                </div>

                {/* Placa metálica central sobre as portas fechadas */}
                <div
                  className={`pointer-events-none absolute inset-0 flex flex-col items-center justify-between px-4 py-6 transition-opacity duration-300 ${
                    openingAnim ? "opacity-0" : "opacity-100"
                  }`}
                >
                  <div className="flex w-full flex-col items-center rounded-2xl border border-slate-300/35 bg-slate-950/82 px-3 py-3 shadow-xl backdrop-blur-sm">
                    <ProfileAvatar profile={roomOwnerProfile} size="md" />
                    <p className="mt-2 truncate text-center text-[11px] font-black tracking-wider text-amber-300 uppercase">
                      Elevador · Quarto 3D
                    </p>
                    <p className="max-w-full truncate text-center text-xs font-extrabold text-white">
                      {ownerName}
                    </p>
                    {ownerUser && (
                      <p className="truncate text-[10px] font-semibold text-slate-300/75">
                        {ownerUser}
                      </p>
                    )}
                  </div>

                  {/* Aviso de porta trancada para não-amigos */}
                  {readOnly && !isFriend && (
                    <div className="w-full rounded-xl bg-rose-950/92 px-2.5 py-2 text-center text-[10.5px] font-extrabold text-rose-200 shadow-lg ring-1 ring-rose-400/50">
                      <Lock size={14} className="mx-auto mb-0.5 text-rose-300" />
                      Andar restrito a amigos
                    </div>
                  )}

                  {/* Aviso de PRESENTE atrás da porta (somente pro dono!) */}
                  {!readOnly && unopenedGiftsCount > 0 && (
                    <div className="w-full animate-pulse rounded-xl bg-red-600/95 px-2.5 py-1.5 text-center text-[10.5px] font-extrabold text-[#fef08a] shadow-lg ring-2 ring-[#fbbf24]">
                      <Gift size={12} className="mr-1 inline" />
                      {unopenedGiftsCount === 1
                        ? "1 presente atrás da porta!"
                        : `${unopenedGiftsCount} presentes atrás da porta!`}
                    </div>
                  )}

                  {/* Friso metálico inferior */}
                  <div className="h-1.5 w-24 rounded-full bg-slate-900/45" />
                </div>
              </div>
            </div>

            {/* Soleira metálica antiderrapante do elevador */}
            <div className="h-3.5 w-[272px] rounded-b-lg border-t border-slate-300/30 bg-gradient-to-b from-slate-500 to-slate-700 shadow-lg sm:w-[296px]" />
          </div>

          {/* Botoeira externa inox (subir / descer) ao lado direito da porta do elevador */}
          <div className="hidden flex-col items-center gap-2 rounded-xl border border-slate-400/40 bg-gradient-to-b from-slate-700 to-slate-800 px-2 py-3 shadow-xl sm:flex">
            <button
              type="button"
              disabled={(readOnly && !isFriend) || openingAnim}
              onClick={handleOpenElevator}
              title="Chamar elevador"
              className="flex h-7 w-7 items-center justify-center rounded-full border border-amber-300/70 bg-amber-400/20 text-amber-300 shadow-[0_0_10px_rgba(251,191,36,0.45)] transition hover:bg-amber-400 hover:text-slate-950 disabled:opacity-40"
            >
              <ChevronUp size={15} />
            </button>
            <button
              type="button"
              disabled={(readOnly && !isFriend) || openingAnim}
              onClick={handleOpenElevator}
              title="Chamar elevador"
              className="flex h-7 w-7 items-center justify-center rounded-full border border-slate-400/50 bg-slate-900/70 text-slate-300 transition hover:border-amber-300 hover:text-amber-300 disabled:opacity-40"
            >
              <ChevronDown size={15} />
            </button>
          </div>
        </div>

        {/* Botão principal */}
        <div className="mt-6 flex flex-col items-center gap-2.5 text-center">
          {readOnly && !isFriend ? (
            <>
              <div className="inline-flex items-center gap-2 rounded-full bg-rose-500/20 px-5 py-2.5 text-xs font-extrabold text-rose-200 ring-1 ring-rose-400/45">
                <Lock size={15} /> Somente amigos podem pegar o elevador pro andar de {ownerName}
              </div>
              <p className="max-w-sm text-xs text-white/65">
                Você pode ver o perfil e a coleção de {ownerUser || ownerName}, mas para ir ao andar do Quarto 3D dele vocês precisam ser amigos.
              </p>
              {onSendFriendRequest && (
                <button
                  type="button"
                  disabled={friendRequestPending || sendingFriendReq}
                  onClick={async () => {
                    setSendingFriendReq(true);
                    try {
                      await onSendFriendRequest();
                    } finally {
                      setSendingFriendReq(false);
                    }
                  }}
                  className="mt-1 inline-flex items-center gap-2 rounded-full bg-[#ffb627] px-6 py-2.5 text-xs font-extrabold text-[#141a38] shadow-xl transition hover:scale-[1.03] disabled:opacity-60"
                >
                  <UserPlus size={15} />
                  {friendRequestPending
                    ? "Pedido de amizade enviado · Aguardando aceitar"
                    : sendingFriendReq
                      ? "Enviando pedido..."
                      : "Adicionar como amigo"}
                </button>
              )}
            </>
          ) : !readOnly ? (
            <>
              <button
                type="button"
                disabled={openingAnim}
                onClick={handleOpenElevator}
                className="inline-flex items-center gap-2 rounded-full bg-[#ffb627] px-7 py-3 text-sm font-extrabold text-[#141a38] shadow-xl transition hover:scale-[1.03] active:scale-95 disabled:opacity-60"
              >
                🛗 {openingAnim ? "Abrindo elevador..." : "Abrir elevador e entrar"}
              </button>
              <p className="max-w-sm text-xs text-white/60">
                {unopenedGiftsCount > 0
                  ? "Você recebeu presente de amigo! Entre no seu Quarto 3D e olhe atrás da porta pra pegar!"
                  : "Pegue o elevador pro seu andar — de lá você acessa seu Quarto 3D, Corredor, Quarto do Cinema e visita amigos!"}
              </p>
            </>
          ) : (
            <>
              <button
                type="button"
                disabled={openingAnim}
                onClick={handleOpenElevator}
                className="inline-flex items-center gap-2 rounded-full bg-[#ffb627] px-7 py-3 text-sm font-extrabold text-[#141a38] shadow-xl transition hover:scale-[1.03] active:scale-95 disabled:opacity-60"
              >
                {isHostInside ? (
                  <>🛗 {openingAnim ? "Subindo elevador..." : `Ir de elevador ao andar de ${ownerName}`}</>
                ) : (
                  <>
                    <Eye size={17} />
                    {openingAnim
                      ? "Subindo elevador..."
                      : `Ir ao corredor de ${ownerName} (Olho Mágico)`}
                  </>
                )}
              </button>
              <p className="max-w-sm text-xs text-white/65">
                {isHostInside
                  ? `🟢 ${ownerName} está dentro do quarto agora! Vá ao corredor dele e toque a campainha ao lado da porta (ou espie pelo Olho Mágico!).`
                  : `🔴 ${ownerName} não está no quarto agora — a porta fica trancada, mas você pode ir ao corredor e espiar lá dentro pelo Olho Mágico!`}
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
