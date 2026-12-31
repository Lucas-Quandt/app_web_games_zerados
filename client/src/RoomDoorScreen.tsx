// Tela de Porta Fechada antes de entrar no Quarto 3D:
// - No próprio perfil: mostra sua porta fechada (com aviso se tiver presente atrás da porta!) e botão "Abrir porta e entrar".
// - No perfil de um amigo: se o dono NÃO estiver lá dentro, entra direto; se o dono ESTIVER lá dentro, obriga tocar a campainha e esperar ele abrir a porta!

import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Bell, DoorOpen, Gift, Loader2, Lock, UserPlus, Users } from "lucide-react";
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
  onEnterRoom: (viaDoorway: boolean) => void;
  onExitVisit?: () => void;
}) {
  const lobbyRef = useRef<RoomDoorLobbyClient | null>(null);
  const [isHostInside, setIsHostInside] = useState(false);
  const [occupantCount, setOccupantCount] = useState(0);
  const [doorbellState, setDoorbellState] = useState<"idle" | "ringing" | "denied">("idle");
  const [ringCount, setRingCount] = useState(0);
  const [ringCooldown, setRingCooldown] = useState(false);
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
            window.setTimeout(() => onEnterRoom(true), 420);
          } else {
            setDoorbellState("denied");
          }
        },
      },
    );
    lobbyRef.current = lobby;
    return () => {
      lobbyRef.current = null;
      lobby.dispose();
    };
  }, [readOnly, roomOwnerUserId, myProfile?.userId]);

  function handleOpenDirect() {
    setOpeningAnim(true);
    window.setTimeout(() => onEnterRoom(readOnly), 360);
  }

  function handleRingDoorbell() {
    if (ringCooldown || openingAnim) return;
    setDoorbellState("ringing");
    setRingCount((c) => c + 1);
    setRingCooldown(true);
    lobbyRef.current?.ringDoorbell();
    window.setTimeout(() => setRingCooldown(false), 900);
  }

  const ownerName = roomOwnerProfile?.displayName || "Meu Quarto 3D";
  const ownerUser = roomOwnerProfile?.username ? `@${roomOwnerProfile.username}` : null;

  return (
    <div className="pt-4">
      <div className="relative mx-auto flex min-h-[540px] max-w-4xl flex-col items-center justify-center overflow-hidden rounded-3xl bg-gradient-to-b from-[#110e1a] via-[#1a1426] to-[#0d0a12] px-5 py-10 text-white shadow-2xl ring-1 ring-white/12">
        {/* Luz ambiente suave de corredor gamer */}
        <div
          aria-hidden
          className="pointer-events-none absolute top-0 left-1/2 h-64 w-96 -translate-x-1/2 rounded-full bg-[#ffb627]/12 blur-3xl"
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

        {/* Aviso se houver amigos dentro no momento */}
        {readOnly && occupantCount > 0 && (
          <div className="absolute top-4 right-4 inline-flex items-center gap-1.5 rounded-full bg-purple-500/25 px-3 py-1.5 text-xs font-extrabold text-purple-200 ring-1 ring-purple-400/40">
            <Users size={13} />
            {isHostInside
              ? `Dono lá dentro (${occupantCount} no quarto)`
              : `${occupantCount} no quarto agora`}
          </div>
        )}

        {/* Moldura + Porta 3D estilizada de madeira escura com maçaneta dourada! */}
        <div className="relative mt-2 flex flex-col items-center" style={{ perspective: "900px" }}>
          <div className="rounded-t-2xl border-x-[12px] border-t-[12px] border-[#3d2314] bg-[#09070d] p-1 shadow-[0_24px_60px_rgba(0,0,0,0.75)]">
            <div
              className="relative flex h-[320px] w-[205px] flex-col items-center justify-between rounded-t-lg bg-gradient-to-b from-[#4c2c19] via-[#3b2112] to-[#2e180d] p-4 shadow-inner ring-1 ring-[#78492a]/40 transition-transform duration-500 sm:h-[345px] sm:w-[225px]"
              style={{
                transformOrigin: "left center",
                transform: openingAnim ? "rotateY(-68deg)" : "rotateY(0deg)",
              }}
            >
              {/* Painel superior da porta + Plaquinha do dono */}
              <div className="flex w-full flex-col items-center rounded-lg border-2 border-[#241309] bg-[#331b0e]/70 px-2.5 py-3 shadow-inner">
                <ProfileAvatar profile={roomOwnerProfile} size="md" />
                <p className="mt-2 truncate text-center text-xs font-extrabold text-[#fde68a]">
                  Quarto 3D
                </p>
                <p className="max-w-full truncate text-center text-[11px] font-bold text-white/90">
                  {ownerName}
                </p>
                {ownerUser && (
                  <p className="truncate text-[10px] font-semibold text-white/55">{ownerUser}</p>
                )}
              </div>

              {/* Aviso de porta trancada para não-amigos */}
              {readOnly && !isFriend && (
                <div className="w-full rounded-xl bg-rose-950/90 px-2 py-2 text-center text-[10.5px] font-extrabold text-rose-200 shadow-lg ring-1 ring-rose-400/50">
                  <Lock size={14} className="mx-auto mb-0.5 text-rose-300" />
                  Acesso restrito a amigos
                </div>
              )}

              {/* Aviso de PRESENTE atrás da porta (somente pro dono!) */}
              {!readOnly && unopenedGiftsCount > 0 && (
                <div className="w-full animate-pulse rounded-xl bg-red-600/90 px-2 py-1.5 text-center text-[10.5px] font-extrabold text-[#fef08a] shadow-lg ring-2 ring-[#fbbf24]">
                  <Gift size={12} className="mr-1 inline" />
                  {unopenedGiftsCount === 1
                    ? "1 presente atrás da porta!"
                    : `${unopenedGiftsCount} presentes atrás da porta!`}
                </div>
              )}

              {/* Painel inferior + Maçaneta dourada */}
              <div className="relative h-24 w-full rounded-lg border-2 border-[#241309] bg-[#331b0e]/55 shadow-inner" />

              {/* Maçaneta metálica dourada */}
              <div className="absolute top-[54%] right-3 flex flex-col items-center">
                <div className="h-9 w-2.5 rounded-full bg-gradient-to-b from-[#f6d57a] to-[#a67c2e] shadow" />
                <div className="absolute top-3 right-0.5 h-2.5 w-7 rounded-full bg-gradient-to-r from-[#d4a54a] to-[#ffe699] shadow-md" />
              </div>
            </div>
          </div>

          {/* Soleira / tapete de entrada */}
          <div className="h-3 w-[250px] rounded-b-lg bg-[#2a170c] shadow-lg sm:w-[270px]" />
        </div>

        {/* Botão principal: Trancado (não-amigo) OU Abrir porta OU Tocar Campainha */}
        <div className="mt-6 flex flex-col items-center gap-2.5 text-center">
          {readOnly && !isFriend ? (
            <>
              <div className="inline-flex items-center gap-2 rounded-full bg-rose-500/20 px-5 py-2.5 text-xs font-extrabold text-rose-200 ring-1 ring-rose-400/45">
                <Lock size={15} /> Somente amigos podem entrar no Quarto 3D de {ownerName}
              </div>
              <p className="max-w-sm text-xs text-white/65">
                Você pode ver o perfil e a coleção de {ownerUser || ownerName}, mas para entrar no Quarto 3D dele vocês precisam ser amigos.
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
                onClick={handleOpenDirect}
                className="inline-flex items-center gap-2 rounded-full bg-[#ffb627] px-7 py-3 text-sm font-extrabold text-[#141a38] shadow-xl transition hover:scale-[1.03] active:scale-95 disabled:opacity-60"
              >
                <DoorOpen size={18} />
                {openingAnim ? "Abrindo porta..." : "Abrir porta e entrar"}
              </button>
              <p className="max-w-sm text-xs text-white/60">
                {unopenedGiftsCount > 0
                  ? "Você recebeu presente de amigo! Entre e clique na porta por dentro pra pegar!"
                  : "Sua porta fica fechada até você abrir — quando estiver lá dentro, amigos precisam tocar a campainha!"}
              </p>
            </>
          ) : isHostInside ? (
            <>
              <button
                type="button"
                disabled={ringCooldown || openingAnim}
                onClick={handleRingDoorbell}
                className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-amber-400 to-yellow-300 px-7 py-3 text-sm font-extrabold text-[#141a38] shadow-xl transition hover:scale-[1.03] active:scale-95 disabled:opacity-75"
              >
                {openingAnim ? (
                  <>
                    <Loader2 size={17} className="animate-spin" />
                    Porta aberta! Entrando...
                  </>
                ) : (
                  <>
                    <Bell size={18} className="animate-bounce" />
                    {ringCount === 0
                      ? "Tocar a campainha"
                      : `Tocar campainha novamente (${ringCount}x)`}
                  </>
                )}
              </button>
              {doorbellState === "denied" ? (
                <p className="text-xs font-bold text-amber-300">
                  {ownerName} não pôde abrir agora — você pode tocar a campainha novamente quando quiser!
                </p>
              ) : doorbellState === "ringing" ? (
                <p className="max-w-sm text-xs font-semibold text-emerald-300">
                  🔔 Campainha tocada! Aguardando {ownerName} abrir a porta (pode tocar quantas vezes quiser!).
                </p>
              ) : (
                <p className="max-w-sm text-xs text-white/65">
                  {ownerName} está dentro do quarto agora! Toque a campainha pra pedir pra abrir a porta.
                </p>
              )}
            </>
          ) : (
            <>
              <button
                type="button"
                disabled={openingAnim}
                onClick={handleOpenDirect}
                className="inline-flex items-center gap-2 rounded-full bg-[#ffb627] px-7 py-3 text-sm font-extrabold text-[#141a38] shadow-xl transition hover:scale-[1.03] active:scale-95 disabled:opacity-60"
              >
                <DoorOpen size={18} />
                {openingAnim ? "Entrando no quarto..." : `Entrar no quarto de ${ownerName}`}
              </button>
              <p className="max-w-sm text-xs text-white/60">
                Como vocês são amigos e {ownerName} não está lá dentro agora, você pode entrar direto (modo visitante)!
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
