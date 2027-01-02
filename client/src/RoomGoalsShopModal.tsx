import { useMemo, useState } from "react";
import {
  Check,
  Crown,
  Film,
  FlaskConical,
  Lock,
  Search,
  Send,
  ShoppingBag,
  Sofa,
  Sparkles,
  Trophy,
  Users,
  X,
} from "lucide-react";
import { api } from "./api";
import { CoinIcon } from "./CoinIcon";
import {
  daysUntilNextMonth,
  ECONOMY_PRICES,
  type EconomySummary,
  type RoomEconomyState,
  type ShopItemKey,
} from "./roomEconomy";
import type { ShopFurnitureKind } from "./roomShelfStore";
import { renderShopFurniturePhotoUrls } from "./shopFurniture3d";
import type { UserProfile } from "./supabaseApi";

interface RoomGoalsShopModalProps {
  economy: RoomEconomyState;
  summary: EconomySummary;
  validCollectionCount: number;
  totalCollectionCount: number;
  isCreatorAccount: boolean;
  simulateRegularUser: boolean;
  onToggleSimulateRegular: () => void;
  onBuyItem: (item: ShopItemKey) => void;
  onClose: () => void;
  onToast?: (msg: string) => void;
}

const SHOP_ITEMS: Array<{
  key: ShopItemKey;
  icon: string;
  title: string;
  desc: string;
  price: number;
  badge: (s: EconomySummary) => string;
  alreadyMaxed?: (s: EconomySummary) => boolean;
}> = [
  {
    key: "poster",
    icon: "🖼️",
    title: "+1 Pôster / Quadro",
    desc: "Coloque mais quadros na parede! Editar a imagem dos que você já tem é livre!",
    price: ECONOMY_PRICES.poster,
    badge: (s) => `Livres: ${s.postersRemaining}`,
  },
  {
    key: "shirt",
    icon: "👕",
    title: "+1 Nova Camisa",
    desc: "Vaga permanente pra criar nova camisa no guarda-roupas.",
    price: ECONOMY_PRICES.shirt,
    badge: (s) => `Livres: ${s.shirtsRemaining}`,
  },
  {
    key: "shorts",
    icon: "🩳",
    title: "+1 Nova Bermuda",
    desc: "Vaga permanente pra criar nova bermuda no guarda-roupas.",
    price: ECONOMY_PRICES.shorts,
    badge: (s) => `Livres: ${s.shortsRemaining}`,
  },
  {
    key: "pants",
    icon: "👖",
    title: "+1 Nova Calça",
    desc: "Vaga permanente pra criar nova calça no guarda-roupas.",
    price: ECONOMY_PRICES.pants,
    badge: (s) => `Livres: ${s.pantsRemaining}`,
  },
  {
    key: "stickersPack3",
    icon: "✨",
    title: "+3 Adesivos",
    desc: "Cole do Google ou presets em qualquer superfície do quarto.",
    price: ECONOMY_PRICES.stickersPack3,
    badge: (s) => `Livres: ${s.stickersRemaining}`,
  },
  {
    key: "wallArt",
    icon: "🧱",
    title: "+1 Papel de Parede HD",
    desc: "Troque o papel de parede por preset ou busca Google HD.",
    price: ECONOMY_PRICES.wallArt,
    badge: (s) => `Trocas: ${s.wallArtRemaining}`,
  },
  {
    key: "wallShelf",
    icon: "📐",
    title: "+1 Prateleira Avulsa",
    desc: "Prateleira flutuante com LED pra pôr em qualquer parede.",
    price: ECONOMY_PRICES.wallShelf,
    badge: (s) => `Livres: ${s.wallShelvesRemaining}`,
  },
  {
    key: "figure",
    icon: "🗿",
    title: "+1 Action Figure 3D",
    desc: "Crie um Action Figure pessoal extra sem esperar o próximo mês!",
    price: ECONOMY_PRICES.figure,
    badge: (s) => `Extras: ${s.extraFiguresRemaining}`,
  },
  {
    key: "pcYoutube",
    icon: "📺",
    title: "YouTube no Monitor",
    desc: "Libera pra sempre assistir vídeos do YouTube no PC do quarto!",
    price: ECONOMY_PRICES.pcYoutube,
    badge: (s) => (s.pcYoutubeUnlocked ? "✅ Liberado" : "Bloqueado"),
    alreadyMaxed: (s) => s.pcYoutubeUnlocked,
  },
  {
    key: "bedsideMusic",
    icon: "📱",
    title: "Celular Spotify & Deezer",
    desc: "Libera pra sempre tocar suas playlists no criado-mudo com amigos!",
    price: ECONOMY_PRICES.bedsideMusic,
    badge: (s) => (s.bedsideMusicUnlocked ? "✅ Liberado" : "Bloqueado"),
    alreadyMaxed: (s) => s.bedsideMusicUnlocked,
  },
  {
    key: "extraBookcase",
    icon: "📚",
    title: "+1 Estante Extra",
    desc: "Coloque até 4 estantes livres no quarto (inclusive no meio!).",
    price: ECONOMY_PRICES.extraBookcase,
    badge: (s) => `Limite: ${s.maxBookcasesAllowed}/4`,
    alreadyMaxed: (s) => s.maxBookcasesAllowed >= 4,
  },
];

const FURNITURE_SHOP_ITEMS: Array<{
  key: ShopItemKey;
  kind: ShopFurnitureKind;
  title: string;
  desc: string;
  price: number;
}> = [
  {
    key: "furnitureSofa",
    kind: "sofa-gamer",
    title: "Sofá Plataforma Fofinho",
    desc: "Base de madeira + assento acolchoado e almofadas estampadas pro quarto!",
    price: ECONOMY_PRICES.furnitureSofa,
  },
  {
    key: "furnitureFridge",
    kind: "minifridge",
    title: "Frigobar Grafite Inox",
    desc: "Frigobar compacto moderno arredondado em aço escovado grafite!",
    price: ECONOMY_PRICES.furnitureFridge,
  },
  {
    key: "furniturePlant",
    kind: "plant-monstera",
    title: "Planta Tropical no Vaso",
    desc: "Vaso verde-esmeralda brilhante com folhagem tropical realista!",
    price: ECONOMY_PRICES.furniturePlant,
  },
  {
    key: "furnitureArcade",
    kind: "arcade-mini",
    title: "Fliperama Arcade Clássico",
    desc: "Cabine laranja retrô com tela CRT, 2 controles, botões e ficheiro!",
    price: ECONOMY_PRICES.furnitureArcade,
  },
];

export function RoomGoalsShopModal({
  economy,
  summary,
  validCollectionCount,
  totalCollectionCount,
  isCreatorAccount,
  simulateRegularUser,
  onToggleSimulateRegular,
  onBuyItem,
  onClose,
  onToast,
}: RoomGoalsShopModalProps) {
  const isUnlimited = isCreatorAccount && !simulateRegularUser;
  const daysLeft = daysUntilNextMonth();
  const furniturePhotos = useMemo(() => renderShopFurniturePhotoUrls(), []);

  // Painel do Criador -> enviar moedinhas pra qualquer usuário
  const [searchQ, setSearchQ] = useState("");
  const [searching, setSearching] = useState(false);
  const [foundUsers, setFoundUsers] = useState<UserProfile[]>([]);
  const [targetUser, setTargetUser] = useState<UserProfile | null>(null);
  const [grantAmount, setGrantAmount] = useState(5);
  const [grantNote, setGrantNote] = useState("");
  const [grantBusy, setGrantBusy] = useState(false);
  const [grantFeedback, setGrantFeedback] = useState<string | null>(null);

  async function handleSearchUsers() {
    const q = searchQ.trim();
    if (q.length < 2) return;
    setSearching(true);
    setGrantFeedback(null);
    try {
      const list = await api.searchProfiles(q);
      setFoundUsers(list);
      if (list.length === 0) setGrantFeedback("Nenhum usuário encontrado com esse nome/@.");
    } catch (e) {
      setGrantFeedback(e instanceof Error ? e.message : "Erro ao buscar usuários.");
    } finally {
      setSearching(false);
    }
  }

  async function handleGrantCoins() {
    if (!targetUser) {
      setGrantFeedback("Selecione um usuário da busca primeiro!");
      return;
    }
    const amt = Math.max(1, Math.min(500, Math.floor(grantAmount || 1)));
    setGrantBusy(true);
    setGrantFeedback(null);
    try {
      const res = await api.creatorGrantCoins({
        targetUserId: targetUser.userId,
        amount: amt,
        note: grantNote.trim() || "Presente do Criador!",
      });
      const msg = `👑 +${res.amount} moedinha(s) enviadas para @${targetUser.username} (total recebido do criador: ${res.totalGranted})!`;
      setGrantFeedback(msg);
      onToast?.(msg);
      setGrantNote("");
    } catch (e) {
      setGrantFeedback(e instanceof Error ? e.message : "Erro ao enviar moedinhas.");
    } finally {
      setGrantBusy(false);
    }
  }

  const missingCoverCount = Math.max(0, totalCollectionCount - validCollectionCount);

  return (
    <div
      className="absolute inset-0 z-50 flex items-center justify-center bg-black/72 p-3 backdrop-blur-xs sm:p-4"
      onClick={onClose}
    >
      <div
        className="max-h-[92%] w-full max-w-2xl space-y-3.5 overflow-y-auto rounded-3xl bg-[#141322]/98 p-4 text-white shadow-2xl ring-1 ring-amber-400/45 sm:p-5"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Cabeçalho */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 text-[#141a38] shadow-lg">
              {isUnlimited ? <Crown size={22} /> : <Trophy size={20} />}
            </div>
            <div>
              <h3 className="font-[family-name:var(--font-display)] flex items-center gap-2 text-base font-extrabold text-[#fde68a] sm:text-lg">
                Metas, Moedinhas & Loja do Quarto
              </h3>
              <p className="text-[11px] text-white/65">
                {isUnlimited
                  ? "Modo Criador ativo — tudo 100% liberado e sem limites!"
                  : "Complete metas, ganhe moedinhas e desbloqueie novos itens pro seu Quarto 3D!"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-400/20 px-3.5 py-1.5 text-sm font-black text-[#fde68a] ring-1 ring-amber-400/55">
              <CoinIcon size={17} />
              {isUnlimited ? "∞ Livre" : `${summary.coinsBalance}`}
            </span>
            <button
              type="button"
              onClick={onClose}
              className="rounded-full bg-white/10 p-1.5 text-white/75 hover:bg-white/20 hover:text-white"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        {/* PAINEL EXCLUSIVO DO CRIADOR (lucasquandt10@gmail.com) */}
        {isCreatorAccount && (
          <div className="space-y-3 rounded-2xl bg-gradient-to-br from-amber-500/18 via-purple-500/12 to-black/40 p-3.5 ring-1 ring-amber-400/55">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Crown size={16} className="text-amber-300" />
                <span className="text-xs font-extrabold text-amber-200">
                  Painel Exclusivo do Criador (lucasquandt10@gmail.com)
                </span>
              </div>
              <button
                type="button"
                onClick={onToggleSimulateRegular}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-extrabold transition ${
                  simulateRegularUser
                    ? "bg-rose-500 text-white shadow"
                    : "bg-white/12 text-amber-200 hover:bg-white/20"
                }`}
              >
                <FlaskConical size={12} />
                {simulateRegularUser
                  ? "Simulando usuário comum (clica p/ voltar Criador)"
                  : "Testar como usuário comum"}
              </button>
            </div>

            <div className="space-y-2 rounded-xl bg-black/35 p-3 ring-1 ring-white/10">
              <p className="flex items-center gap-1.5 text-[11px] font-extrabold text-amber-300">
                <CoinIcon size={14} /> Enviar Moedinhas para qualquer usuário:
              </p>
              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={searchQ}
                  onChange={(e) => setSearchQ(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") void handleSearchUsers();
                  }}
                  placeholder="Digite o @username ou nome do usuário..."
                  className="min-w-0 flex-1 rounded-xl border border-white/15 bg-black/45 px-3 py-1.5 text-xs text-white outline-none focus:border-amber-400"
                />
                <button
                  type="button"
                  disabled={searching}
                  onClick={() => void handleSearchUsers()}
                  className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-amber-400 px-3 py-1.5 text-xs font-extrabold text-[#141a38] disabled:opacity-55"
                >
                  <Search size={13} />
                  {searching ? "..." : "Buscar"}
                </button>
              </div>

              {foundUsers.length > 0 && (
                <div className="flex max-h-28 flex-wrap gap-1.5 overflow-y-auto pt-1">
                  {foundUsers.map((u) => {
                    const sel = targetUser?.userId === u.userId;
                    return (
                      <button
                        key={u.userId}
                        type="button"
                        onClick={() => setTargetUser(u)}
                        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold transition ${
                          sel
                            ? "bg-amber-400 text-[#141a38] ring-2 ring-white"
                            : "bg-white/10 text-white/85 hover:bg-white/18"
                        }`}
                      >
                        <span
                          className="h-2.5 w-2.5 rounded-full"
                          style={{ backgroundColor: u.avatarColor }}
                        />
                        <span>{u.displayName}</span>
                        <span className="opacity-75">@{u.username}</span>
                      </button>
                    );
                  })}
                </div>
              )}

              {targetUser && (
                <div className="space-y-2 rounded-xl bg-white/6 p-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] font-bold text-emerald-300">
                      Destinatário: {targetUser.displayName} (@{targetUser.username})
                    </span>
                    <div className="flex items-center gap-1">
                      {[1, 5, 10, 25, 50].map((v) => (
                        <button
                          key={v}
                          type="button"
                          onClick={() => setGrantAmount(v)}
                          className={`rounded-lg px-2 py-0.5 text-[10.5px] font-extrabold ${
                            grantAmount === v
                              ? "bg-amber-400 text-[#141a38]"
                              : "bg-white/10 text-white/80 hover:bg-white/18"
                          }`}
                        >
                          +{v}
                        </button>
                      ))}
                      <input
                        type="number"
                        min={1}
                        max={500}
                        value={grantAmount}
                        onChange={(e) => setGrantAmount(Math.max(1, Number(e.target.value) || 1))}
                        className="w-14 rounded-lg border border-white/15 bg-black/50 px-1.5 py-0.5 text-center text-xs font-extrabold text-amber-300 outline-none"
                      />
                    </div>
                  </div>
                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      maxLength={80}
                      value={grantNote}
                      onChange={(e) => setGrantNote(e.target.value)}
                      placeholder="Recadinho opcional (ex.: Bônus especial!)"
                      className="min-w-0 flex-1 rounded-xl border border-white/15 bg-black/45 px-2.5 py-1.5 text-xs text-white outline-none focus:border-amber-400"
                    />
                    <button
                      type="button"
                      disabled={grantBusy}
                      onClick={() => void handleGrantCoins()}
                      className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-emerald-400 px-3.5 py-1.5 text-xs font-extrabold text-[#0b1f14] disabled:opacity-55"
                    >
                      <Send size={12} />
                      {grantBusy ? "Enviando..." : <>Enviar +{grantAmount} <CoinIcon size={13} /></>}
                    </button>
                  </div>
                </div>
              )}

              {grantFeedback && (
                <p className="text-[11px] font-bold text-amber-200">{grantFeedback}</p>
              )}
            </div>
          </div>
        )}

        {/* COMO GANHAR MOEDINHAS (METAS) */}
        <div className="grid gap-2 sm:grid-cols-3">
          <div className="rounded-2xl bg-white/6 p-3 ring-1 ring-white/10">
            <p className="flex items-center gap-1.5 text-[11px] font-extrabold text-amber-300">
              <CoinIcon size={14} /> Caixinhas Válidas (+1 cada)
            </p>
            <p className="mt-1 flex items-center gap-1.5 text-lg font-black text-white">
              {validCollectionCount}{" "}
              <span className="inline-flex items-center gap-1 text-xs font-bold text-white/60">
                válidas · +{economy.earnedFromCollection} <CoinIcon size={13} />
              </span>
            </p>
            <p className="mt-1 text-[10.5px] leading-snug text-white/65">
              Cadastre Games, Filmes, Animes, Séries, Doramas ou Livros com{" "}
              <b className="text-white">Título + Capa + Contracapa</b>!
              {missingCoverCount > 0 && (
                <span className="mt-0.5 block text-amber-300">
                  ({missingCoverCount} sem capa ou contracapa ainda não contam)
                </span>
              )}
            </p>
          </div>

          <div className="rounded-2xl bg-white/6 p-3 ring-1 ring-white/10">
            <p className="flex items-center gap-1.5 text-[11px] font-extrabold text-sky-300">
              <Users size={13} /> Amizades (+1 pros dois!)
            </p>
            <p className="mt-1 flex items-center gap-1.5 text-lg font-black text-white">
              {economy.awardedFriendIds.length}{" "}
              <span className="inline-flex items-center gap-1 text-xs font-bold text-white/60">
                {economy.awardedFriendIds.length === 1 ? "amigo" : "amigos"} · +
                {economy.awardedFriendIds.length} <CoinIcon size={13} />
              </span>
            </p>
            <p className="mt-1 text-[10.5px] leading-snug text-white/65">
              Toda vez que você adiciona alguém e viram amigos, os dois ganham{" "}
              <b className="text-sky-200">+1 moedinha automaticamente</b>!
            </p>
          </div>

          <div className="rounded-2xl bg-white/6 p-3 ring-1 ring-white/10">
            <p className="flex items-center gap-1.5 text-[11px] font-extrabold text-rose-300">
              <Film size={13} /> 1ª Sessão de Cinema (+1)
            </p>
            <p className="mt-1 flex items-center gap-1.5 text-lg font-black text-white">
              {economy.awardedCinemaHostIds.length}{" "}
              <span className="inline-flex items-center gap-1 text-xs font-bold text-white/60">
                {economy.awardedCinemaHostIds.length === 1 ? "sessão" : "sessões"} · +
                {economy.awardedCinemaHostIds.length} <CoinIcon size={13} />
              </span>
            </p>
            <p className="mt-1 text-[10.5px] leading-snug text-white/65">
              Ao iniciar a primeira sessão no Cinema 3D, você e os amigos presentes na hora ganham{" "}
              <b className="text-rose-200">+1 moedinha cada</b>!
            </p>
          </div>
        </div>

        {/* PRESENTES DE MOEDINHAS DO CRIADOR (SE HOUVER) */}
        {economy.creatorGrantedCoins > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 rounded-2xl bg-amber-500/12 px-3.5 py-2.5 text-xs ring-1 ring-amber-400/35">
            <span className="inline-flex items-center gap-1 font-extrabold text-amber-200">
              <Crown size={13} /> Bônus do Criador recebido: +{economy.creatorGrantedCoins} <CoinIcon size={14} />
            </span>
            {economy.creatorGrantHistory.length > 0 && (
              <span className="text-[11px] text-white/70">
                (último: +{economy.creatorGrantHistory[economy.creatorGrantHistory.length - 1]!.amount} moedas
                {economy.creatorGrantHistory[economy.creatorGrantHistory.length - 1]!.note
                  ? ` — “${economy.creatorGrantHistory[economy.creatorGrantHistory.length - 1]!.note}”`
                  : ""}
                )
              </span>
            )}
          </div>
        )}

        {/* PASSES MENSAIS GRÁTIS DE ACTION FIGURE 3D */}
        <div className="rounded-2xl bg-purple-500/12 p-3 ring-1 ring-purple-400/35">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-1">
            <p className="flex items-center gap-1.5 text-xs font-extrabold text-purple-200">
              <Sparkles size={14} /> Passes Mensais Grátis de Action Figure 3D
            </p>
            <span className="rounded-full bg-black/35 px-2.5 py-0.5 text-[10.5px] font-bold text-purple-200">
              Renova em {daysLeft} {daysLeft === 1 ? "dia" : "dias"}
            </span>
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            <div className="flex items-center justify-between gap-2 rounded-xl bg-black/30 px-3 py-2">
              <div>
                <p className="text-xs font-extrabold text-white">🗿 1 Action Figure Pessoal / mês</p>
                <p className="text-[10px] text-white/60">
                  Pra deixar no seu quarto (criou, não pode mais editar!).
                </p>
              </div>
              <span
                className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                  isUnlimited || summary.monthlyPersonalFigureAvailable
                    ? "bg-emerald-500/25 text-emerald-300"
                    : "bg-white/10 text-white/55"
                }`}
              >
                {isUnlimited
                  ? "∞ Livre"
                  : summary.monthlyPersonalFigureAvailable
                    ? "Disponível!"
                    : "Usado no mês"}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2 rounded-xl bg-black/30 px-3 py-2">
              <div>
                <p className="text-xs font-extrabold text-pink-200">
                  🎁 1 Action Figure de Presente / mês
                </p>
                <p className="text-[10px] text-white/60">
                  Nasce embrulhado — só pode enviar pra um amigo!
                </p>
              </div>
              <span
                className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                  isUnlimited || summary.monthlyGiftFigureAvailable
                    ? "bg-pink-500/25 text-pink-200"
                    : "bg-white/10 text-white/55"
                }`}
              >
                {isUnlimited
                  ? "∞ Livre"
                  : summary.monthlyGiftFigureAvailable
                    ? "Disponível!"
                    : "Usado no mês"}
              </span>
            </div>
          </div>
        </div>

        {/* SEMPRE GRÁTIS + REGRAS */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-emerald-500/10 px-3.5 py-2 text-[11px] ring-1 ring-emerald-400/30">
          <span className="font-bold text-emerald-200">
            ✅ Sempre grátis: Cinema 3D · Tapete Fofinho · Chão do Quarto · Editar quadros existentes · Cor lisa da parede · Estilo/LED das estantes · Plaquinhas & Divisórias · Papel de parede do PC · Armário
          </span>
          <span className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-amber-200">
            <Lock size={11} /> Novas vagas (quadros extras, roupas, adesivos, estantes e figures) são desbloqueadas com moedinhas!
          </span>
        </div>

        {/* ESPAÇO DEDICADO DE MÓVEIS 3D COM FOTO REAL DE CADA MÓVEL */}
        <div className="space-y-2.5 rounded-2xl bg-gradient-to-br from-sky-500/10 via-indigo-500/8 to-black/35 p-3.5 ring-1 ring-sky-400/35">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="flex items-center gap-1.5 text-xs font-extrabold text-sky-200">
              <Sofa size={15} className="text-sky-300" /> Vitrine de Móveis 3D para o Quarto
            </p>
            <span className="text-[10.5px] text-white/60">
              Veja exatamente como cada móvel 3D fica no seu quarto!
            </span>
          </div>

          <div className="grid gap-2.5 sm:grid-cols-2">
            {FURNITURE_SHOP_ITEMS.map((mf) => {
              const unlocked = summary.unlockedShopFurniture.includes(mf.kind);
              const canAfford = summary.coinsBalance >= mf.price;
              const photo = furniturePhotos[mf.kind];
              return (
                <div
                  key={mf.key}
                  className="flex flex-col overflow-hidden rounded-2xl bg-black/40 ring-1 ring-white/12 transition hover:ring-sky-400/45"
                >
                  <div className="relative flex h-36 w-full items-center justify-center bg-gradient-to-b from-[#1d2438] via-[#141928] to-[#0c0f18] p-2">
                    {photo ? (
                      <img
                        src={photo}
                        alt={mf.title}
                        className="h-full w-full object-contain drop-shadow-[0_12px_18px_rgba(0,0,0,0.65)]"
                      />
                    ) : (
                      <span className="text-xs text-white/50">Prévia 3D</span>
                    )}
                    <span className="absolute top-2 right-2 rounded-full bg-black/70 px-2 py-0.5 text-[9.5px] font-extrabold text-sky-200 ring-1 ring-white/15">
                      {isUnlimited ? "∞ Livre" : unlocked ? "✅ Liberado" : "Móvel 3D"}
                    </span>
                  </div>
                  <div className="flex flex-1 items-center justify-between gap-2 p-2.5">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-extrabold text-white">{mf.title}</p>
                      <p className="mt-0.5 line-clamp-2 text-[10px] leading-snug text-white/60">
                        {mf.desc}
                      </p>
                    </div>
                    {isUnlimited ? (
                      <button
                        type="button"
                        onClick={() => onBuyItem(mf.key)}
                        className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-amber-400 px-2.5 py-1.5 text-[10.5px] font-extrabold text-[#141a38] shadow hover:brightness-105"
                      >
                        Colocar
                      </button>
                    ) : unlocked ? (
                      <button
                        type="button"
                        onClick={() => onBuyItem(mf.key)}
                        className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-emerald-500/25 px-2.5 py-1.5 text-[10.5px] font-extrabold text-emerald-200 ring-1 ring-emerald-400/40 hover:bg-emerald-500/35"
                      >
                        <Check size={12} /> Colocar
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={!canAfford}
                        onClick={() => onBuyItem(mf.key)}
                        className={`inline-flex shrink-0 items-center gap-1 rounded-xl px-3 py-2 text-[11px] font-black transition ${
                          canAfford
                            ? "bg-[#ffb627] text-[#141a38] shadow hover:bg-[#ffd166]"
                            : "cursor-not-allowed bg-white/8 text-white/40"
                        }`}
                      >
                        <CoinIcon size={13} /> {mf.price}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* LOJA DE DESBLOQUEIOS COM MOEDINHAS */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <p className="flex items-center gap-1.5 text-xs font-extrabold text-[#fde68a]">
              <ShoppingBag size={14} /> Loja de Desbloqueios (troque suas <CoinIcon size={14} />)
            </p>
            <span className="text-[10.5px] text-white/55">
              Dica: arraste a placa dourada 3D pra qualquer parede ou móvel do quarto!
            </span>
          </div>

          <div className="grid gap-2 sm:grid-cols-2">
            {SHOP_ITEMS.map((item) => {
              const maxed = Boolean(item.alreadyMaxed?.(summary));
              const canAfford = summary.coinsBalance >= item.price;
              return (
                <div
                  key={item.key}
                  className="flex items-center justify-between gap-2 rounded-2xl bg-white/6 p-2.5 ring-1 ring-white/10"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className="text-base">{item.icon}</span>
                      <p className="truncate text-xs font-extrabold text-white">{item.title}</p>
                    </div>
                    <p className="mt-0.5 text-[10px] leading-snug text-white/60">{item.desc}</p>
                    <span className="mt-1 inline-block rounded-full bg-white/10 px-2 py-0.5 text-[9.5px] font-bold text-white/80">
                      {isUnlimited ? "∞ Ilimitado" : item.badge(summary)}
                    </span>
                  </div>

                  {isUnlimited ? (
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-amber-400/20 px-2.5 py-1.5 text-[10.5px] font-extrabold text-amber-200">
                      <Crown size={11} /> Livre
                    </span>
                  ) : maxed ? (
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-emerald-500/20 px-2.5 py-1.5 text-[10.5px] font-extrabold text-emerald-300">
                      <Check size={12} /> Liberado
                    </span>
                  ) : (
                    <button
                      type="button"
                      disabled={!canAfford}
                      onClick={() => onBuyItem(item.key)}
                      className={`inline-flex shrink-0 items-center gap-1 rounded-xl px-3 py-2 text-[11px] font-black transition ${
                        canAfford
                          ? "bg-[#ffb627] text-[#141a38] shadow hover:bg-[#ffd166]"
                          : "cursor-not-allowed bg-white/8 text-white/40"
                      }`}
                    >
                      <CoinIcon size={13} /> {item.price}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
