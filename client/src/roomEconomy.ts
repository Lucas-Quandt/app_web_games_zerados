// Sistema de Progressão, Metas, Moedinhas (🪙) e "Criou, Travou!" do Quarto 3D!
// - Cada caixinha válida na coleção (Título + Capa + Contracapa, de qualquer nicho) dá +1 🪙 Moedinha.
// - Conta do criador (lucasquandt10@gmail.com) tem tudo 100% liberado e pode enviar moedinhas a qualquer usuário!
// - 2 passes grátis mensais de Action Figure: 1 pessoal + 1 EXCLUSIVO para presente (embrulhado, impossível desembrulhar!).

export const CREATOR_EMAIL = "lucasquandt10@gmail.com";

export function isCreatorEmail(email: string | null | undefined): boolean {
  return Boolean(email && email.trim().toLowerCase() === CREATOR_EMAIL);
}

export function currentMonthKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  return `${y}-${m}`;
}

export function daysUntilNextMonth(date = new Date()): number {
  const next = new Date(date.getFullYear(), date.getMonth() + 1, 1);
  return Math.max(1, Math.ceil((next.getTime() - date.getTime()) / (1000 * 60 * 60 * 24)));
}

export const ECONOMY_PRICES = {
  poster: 2,
  shirt: 3,
  shorts: 3,
  pants: 3,
  stickersPack3: 2,
  wallArt: 3,
  rugArt: 3,
  wallShelf: 4,
  figure: 5,
  pcYoutube: 6,
  bedsideMusic: 8,
  extraBookcase: 8,
  furnitureSofa: 7,
  furnitureFridge: 6,
  furniturePlant: 4,
  furnitureArcade: 9,
} as const;

export const ECONOMY_FREE_BASE = {
  poster: 1,
  shirt: 2,
  shorts: 2,
  pants: 2,
  stickers: 3,
  wallArt: 1,
  rugArt: 1,
  wallShelf: 1,
  bookcases: 1,
} as const;

export interface CoinGrantLogEntry {
  id: string;
  amount: number;
  note?: string;
  at: string;
}

export interface GoalsPlaqueTransform {
  freePos: { x: number; y: number; z: number };
  freeNormal: { x: number; y: number; z: number };
}

export interface RoomEconomyState {
  /** IDs de caixinhas válidas (título + capa + contracapa) que já premiaram +1 moedinha. */
  awardedGameIds: number[];
  /** Maior quantidade simultânea de caixinhas válidas atingida (anti-trapaça de apagar e recadastrar!). */
  highWaterValidCount: number;
  /** Total de moedinhas ganhas por caixinhas válidas. */
  earnedFromCollection: number;
  /** IDs de amigos aceitos que já deram +1 🪙 pela amizade (cada lado ganha +1 🪙!). */
  awardedFriendIds: string[];
  /** IDs de quartos onde você já ganhou +1 🪙 pela primeira sessão de cinema com amigos! */
  awardedCinemaHostIds: string[];
  /** Total de moedinhas ganhas por amizades + primeira sessão de cinema! */
  earnedFromSocial: number;
  /** Total de moedinhas enviadas pelo Criador (lucasquandt10@gmail.com). */
  creatorGrantedCoins: number;
  creatorGrantHistory: CoinGrantLogEntry[];
  /** Total de moedinhas gastas na loja. */
  coinsSpent: number;

  // Contadores de uso ("criou, travou" — jogar fora NÃO devolve a vaga!)
  postersUsed: number;
  postersPurchased: number;

  shirtsUsed: number;
  shirtsPurchased: number;

  shortsUsed: number;
  shortsPurchased: number;

  pantsUsed: number;
  pantsPurchased: number;

  stickersUsed: number;
  stickersPurchased: number; // em unidades individuais (+3 por compra)

  wallShelvesUsed: number;
  wallShelvesPurchased: number;

  wallArtUsed: number;
  wallArtPurchased: number;

  rugArtUsed: number;
  rugArtPurchased: number;

  extraBookcasesPurchased: number;

  // Action Figures: 1 pessoal grátis/mês + 1 EXCLUSIVO PARA PRESENTE grátis/mês + extras comprados!
  personalFigureMonthUsed: string | null;
  giftFigureMonthUsed: string | null;
  figuresPurchased: number;
  figuresPurchasedUsed: number;

  // Desbloqueios permanentes no quarto (Cinema 3D já vem liberado desde o início!)
  pcYoutubeUnlocked: boolean;
  bedsideMusicUnlocked: boolean;

  // Móveis extras comprados na Lojinha ("sofa-gamer" | "minifridge" | "plant-monstera" | "arcade-mini")
  unlockedShopFurniture?: string[];

  // Posição livre da Placa/Totem 3D arrastável de Metas & Moedinhas (qualquer superfície!)
  goalsPlaque: GoalsPlaqueTransform;
}

export function createDefaultGoalsPlaque(): GoalsPlaqueTransform {
  return {
    freePos: { x: -2.45, y: 1.52, z: -0.255 },
    freeNormal: { x: 0, y: 0, z: 1 },
  };
}

export function createDefaultRoomEconomy(): RoomEconomyState {
  return {
    awardedGameIds: [],
    highWaterValidCount: 0,
    earnedFromCollection: 0,
    awardedFriendIds: [],
    awardedCinemaHostIds: [],
    earnedFromSocial: 0,
    creatorGrantedCoins: 0,
    creatorGrantHistory: [],
    coinsSpent: 0,
    postersUsed: 0,
    postersPurchased: 0,
    shirtsUsed: 0,
    shirtsPurchased: 0,
    shortsUsed: 0,
    shortsPurchased: 0,
    pantsUsed: 0,
    pantsPurchased: 0,
    stickersUsed: 0,
    stickersPurchased: 0,
    wallShelvesUsed: 0,
    wallShelvesPurchased: 0,
    wallArtUsed: 0,
    wallArtPurchased: 0,
    rugArtUsed: 0,
    rugArtPurchased: 0,
    extraBookcasesPurchased: 0,
    personalFigureMonthUsed: null,
    giftFigureMonthUsed: null,
    figuresPurchased: 0,
    figuresPurchasedUsed: 0,
    pcYoutubeUnlocked: false,
    bedsideMusicUnlocked: false,
    unlockedShopFurniture: [],
    goalsPlaque: createDefaultGoalsPlaque(),
  };
}

export function normalizeRoomEconomy(raw: Partial<RoomEconomyState> | null | undefined): RoomEconomyState {
  const def = createDefaultRoomEconomy();
  if (!raw || typeof raw !== "object") return def;
  const num = (v: unknown, fallback = 0) =>
    typeof v === "number" && Number.isFinite(v) && v >= 0 ? Math.floor(v) : fallback;
  const gp = raw.goalsPlaque;
  const goalsPlaque: GoalsPlaqueTransform =
    gp?.freePos &&
    gp?.freeNormal &&
    Number.isFinite(gp.freePos.x) &&
    Number.isFinite(gp.freePos.y) &&
    Number.isFinite(gp.freePos.z)
      ? {
          freePos: { x: gp.freePos.x, y: gp.freePos.y, z: gp.freePos.z },
          freeNormal: { x: gp.freeNormal.x, y: gp.freeNormal.y, z: gp.freeNormal.z },
        }
      : def.goalsPlaque;

  return {
    awardedGameIds: Array.isArray(raw.awardedGameIds)
      ? raw.awardedGameIds.filter((n): n is number => typeof n === "number" && Number.isFinite(n))
      : [],
    highWaterValidCount: num(raw.highWaterValidCount),
    earnedFromCollection: num(raw.earnedFromCollection),
    awardedFriendIds: Array.isArray(raw.awardedFriendIds)
      ? raw.awardedFriendIds.filter((s): s is string => typeof s === "string" && s.length > 0)
      : [],
    awardedCinemaHostIds: Array.isArray(raw.awardedCinemaHostIds)
      ? raw.awardedCinemaHostIds.filter((s): s is string => typeof s === "string" && s.length > 0)
      : [],
    earnedFromSocial: num(raw.earnedFromSocial),
    creatorGrantedCoins: num(raw.creatorGrantedCoins),
    creatorGrantHistory: Array.isArray(raw.creatorGrantHistory) ? raw.creatorGrantHistory.slice(-20) : [],
    coinsSpent: num(raw.coinsSpent),
    postersUsed: num(raw.postersUsed),
    postersPurchased: num(raw.postersPurchased),
    shirtsUsed: num(raw.shirtsUsed),
    shirtsPurchased: num(raw.shirtsPurchased),
    shortsUsed: num(raw.shortsUsed),
    shortsPurchased: num(raw.shortsPurchased),
    pantsUsed: num(raw.pantsUsed),
    pantsPurchased: num(raw.pantsPurchased),
    stickersUsed: num(raw.stickersUsed),
    stickersPurchased: num(raw.stickersPurchased),
    wallShelvesUsed: num(raw.wallShelvesUsed),
    wallShelvesPurchased: num(raw.wallShelvesPurchased),
    wallArtUsed: num(raw.wallArtUsed),
    wallArtPurchased: num(raw.wallArtPurchased),
    rugArtUsed: num(raw.rugArtUsed),
    rugArtPurchased: num(raw.rugArtPurchased),
    extraBookcasesPurchased: num(raw.extraBookcasesPurchased),
    personalFigureMonthUsed:
      typeof raw.personalFigureMonthUsed === "string" ? raw.personalFigureMonthUsed : null,
    giftFigureMonthUsed:
      typeof raw.giftFigureMonthUsed === "string" ? raw.giftFigureMonthUsed : null,
    figuresPurchased: num(raw.figuresPurchased),
    figuresPurchasedUsed: num(raw.figuresPurchasedUsed),
    pcYoutubeUnlocked: Boolean(raw.pcYoutubeUnlocked),
    bedsideMusicUnlocked: Boolean(raw.bedsideMusicUnlocked),
    unlockedShopFurniture: Array.isArray(raw.unlockedShopFurniture)
      ? raw.unlockedShopFurniture.filter((x): x is string => typeof x === "string")
      : [],
    goalsPlaque,
  };
}

/**
 * Sincroniza as caixinhas válidas (Título + Capa + Contracapa) com o saldo de moedinhas:
 * - Cada nova caixinha válida que eleva o recorde da coleção dá +1 🪙!
 * - Apagar uma caixinha e cadastrar outra falsa no lugar NÃO dá moeda extra (anti-trapaça!).
 */
export function syncCollectionCoins(
  econ: RoomEconomyState,
  validGameIds: number[],
): { next: RoomEconomyState; newlyAwarded: number } {
  const uniqueValid = [...new Set(validGameIds)];
  const awardedSet = new Set(econ.awardedGameIds);
  const brandNewIds = uniqueValid.filter((id) => !awardedSet.has(id));
  const currentValidCount = uniqueValid.length;

  // Só concede novas moedinhas pelo excedente acima do highWaterValidCount!
  const growthAboveHighWater = Math.max(0, currentValidCount - econ.highWaterValidCount);
  const newlyAwarded = Math.min(brandNewIds.length, growthAboveHighWater);

  if (newlyAwarded === 0 && brandNewIds.length === 0) {
    return { next: econ, newlyAwarded: 0 };
  }

  const nextAwarded = [...econ.awardedGameIds];
  for (const id of brandNewIds.slice(0, newlyAwarded)) {
    nextAwarded.push(id);
  }

  return {
    newlyAwarded,
    next: {
      ...econ,
      awardedGameIds: nextAwarded,
      highWaterValidCount: Math.max(econ.highWaterValidCount, currentValidCount),
      earnedFromCollection: econ.earnedFromCollection + newlyAwarded,
    },
  };
}

/** Concede +1 🪙 pra cada novo amigo aceito (os dois lados ganham +1 moedinha!). */
export function syncFriendCoins(
  econ: RoomEconomyState,
  acceptedFriendUserIds: string[],
): { next: RoomEconomyState; newlyAwarded: number } {
  const known = new Set(econ.awardedFriendIds);
  const fresh = [...new Set(acceptedFriendUserIds)].filter((id) => id && !known.has(id));
  if (fresh.length === 0) return { next: econ, newlyAwarded: 0 };
  return {
    newlyAwarded: fresh.length,
    next: {
      ...econ,
      awardedFriendIds: [...econ.awardedFriendIds, ...fresh],
      earnedFromSocial: econ.earnedFromSocial + fresh.length,
    },
  };
}

/** Concede +1 🪙 pela primeira sessão de cinema no quarto (pro dono e pros amigos presentes!). */
export function claimFirstCinemaCoin(
  econ: RoomEconomyState,
  roomHostUserId: string,
): { next: RoomEconomyState; awarded: boolean } {
  if (!roomHostUserId || econ.awardedCinemaHostIds.includes(roomHostUserId)) {
    return { next: econ, awarded: false };
  }
  return {
    awarded: true,
    next: {
      ...econ,
      awardedCinemaHostIds: [...econ.awardedCinemaHostIds, roomHostUserId],
      earnedFromSocial: econ.earnedFromSocial + 1,
    },
  };
}

export interface EconomySummary {
  coinsBalance: number;
  totalEarned: number;
  postersRemaining: number;
  shirtsRemaining: number;
  shortsRemaining: number;
  pantsRemaining: number;
  stickersRemaining: number;
  wallShelvesRemaining: number;
  wallArtRemaining: number;
  rugArtRemaining: number;
  maxBookcasesAllowed: number;
  monthlyPersonalFigureAvailable: boolean;
  monthlyGiftFigureAvailable: boolean;
  extraFiguresRemaining: number;
  totalPersonalFiguresAvailable: number;
  pcYoutubeUnlocked: boolean;
  bedsideMusicUnlocked: boolean;
  unlockedShopFurniture: string[];
}

export function computeEconomySummary(
  econ: RoomEconomyState,
  unlimited = false,
): EconomySummary {
  const month = currentMonthKey();
  const totalEarned =
    econ.earnedFromCollection + econ.earnedFromSocial + econ.creatorGrantedCoins;
  const coinsBalance = Math.max(0, totalEarned - econ.coinsSpent);

  if (unlimited) {
    return {
      coinsBalance,
      totalEarned,
      postersRemaining: 999,
      shirtsRemaining: 999,
      shortsRemaining: 999,
      pantsRemaining: 999,
      stickersRemaining: 999,
      wallShelvesRemaining: 999,
      wallArtRemaining: 999,
      rugArtRemaining: 999,
      maxBookcasesAllowed: 4,
      monthlyPersonalFigureAvailable: true,
      monthlyGiftFigureAvailable: true,
      extraFiguresRemaining: 999,
      totalPersonalFiguresAvailable: 999,
      pcYoutubeUnlocked: true,
      bedsideMusicUnlocked: true,
      unlockedShopFurniture: ["sofa-gamer", "minifridge", "plant-monstera", "arcade-mini"],
    };
  }

  const monthlyPersonalFigureAvailable = econ.personalFigureMonthUsed !== month;
  const monthlyGiftFigureAvailable = econ.giftFigureMonthUsed !== month;
  const extraFiguresRemaining = Math.max(0, econ.figuresPurchased - econ.figuresPurchasedUsed);

  return {
    coinsBalance,
    totalEarned,
    postersRemaining: Math.max(0, ECONOMY_FREE_BASE.poster + econ.postersPurchased - econ.postersUsed),
    shirtsRemaining: Math.max(0, ECONOMY_FREE_BASE.shirt + econ.shirtsPurchased - econ.shirtsUsed),
    shortsRemaining: Math.max(0, ECONOMY_FREE_BASE.shorts + econ.shortsPurchased - econ.shortsUsed),
    pantsRemaining: Math.max(0, ECONOMY_FREE_BASE.pants + econ.pantsPurchased - econ.pantsUsed),
    stickersRemaining: Math.max(
      0,
      ECONOMY_FREE_BASE.stickers + econ.stickersPurchased - econ.stickersUsed,
    ),
    wallShelvesRemaining: Math.max(
      0,
      ECONOMY_FREE_BASE.wallShelf + econ.wallShelvesPurchased - econ.wallShelvesUsed,
    ),
    wallArtRemaining: Math.max(0, ECONOMY_FREE_BASE.wallArt + econ.wallArtPurchased - econ.wallArtUsed),
    rugArtRemaining: Math.max(0, ECONOMY_FREE_BASE.rugArt + econ.rugArtPurchased - econ.rugArtUsed),
    maxBookcasesAllowed: Math.min(4, ECONOMY_FREE_BASE.bookcases + econ.extraBookcasesPurchased),
    monthlyPersonalFigureAvailable,
    monthlyGiftFigureAvailable,
    extraFiguresRemaining,
    totalPersonalFiguresAvailable: (monthlyPersonalFigureAvailable ? 1 : 0) + extraFiguresRemaining,
    pcYoutubeUnlocked: econ.pcYoutubeUnlocked,
    bedsideMusicUnlocked: econ.bedsideMusicUnlocked,
    unlockedShopFurniture: econ.unlockedShopFurniture ?? [],
  };
}

export type ShopItemKey = keyof typeof ECONOMY_PRICES;

export function purchaseShopItem(
  econ: RoomEconomyState,
  item: ShopItemKey,
): { ok: true; next: RoomEconomyState } | { ok: false; reason: string } {
  const summary = computeEconomySummary(econ, false);
  const price = ECONOMY_PRICES[item];
  if (summary.coinsBalance < price) {
    return {
      ok: false,
      reason: `Você precisa de ${price} moedinhas (tem ${summary.coinsBalance}). Cadastre mais caixinhas com capa e contracapa!`,
    };
  }
  const next: RoomEconomyState = { ...econ, coinsSpent: econ.coinsSpent + price };
  switch (item) {
    case "poster":
      next.postersPurchased += 1;
      break;
    case "shirt":
      next.shirtsPurchased += 1;
      break;
    case "shorts":
      next.shortsPurchased += 1;
      break;
    case "pants":
      next.pantsPurchased += 1;
      break;
    case "stickersPack3":
      next.stickersPurchased += 3;
      break;
    case "wallArt":
      next.wallArtPurchased += 1;
      break;
    case "rugArt":
      next.rugArtPurchased += 1;
      break;
    case "wallShelf":
      next.wallShelvesPurchased += 1;
      break;
    case "figure":
      next.figuresPurchased += 1;
      break;
    case "pcYoutube":
      if (econ.pcYoutubeUnlocked) return { ok: false, reason: "YouTube no PC já está liberado!" };
      next.pcYoutubeUnlocked = true;
      break;
    case "bedsideMusic":
      if (econ.bedsideMusicUnlocked) return { ok: false, reason: "Celular Spotify/Deezer já está liberado!" };
      next.bedsideMusicUnlocked = true;
      break;
    case "extraBookcase":
      if (ECONOMY_FREE_BASE.bookcases + econ.extraBookcasesPurchased >= 4) {
        return { ok: false, reason: "Você já atingiu o limite máximo de 4 estantes!" };
      }
      next.extraBookcasesPurchased += 1;
      break;
    case "furnitureSofa":
    case "furnitureFridge":
    case "furniturePlant":
    case "furnitureArcade": {
      const kindMap: Record<string, string> = {
        furnitureSofa: "sofa-gamer",
        furnitureFridge: "minifridge",
        furniturePlant: "plant-monstera",
        furnitureArcade: "arcade-mini",
      };
      const kind = kindMap[item]!;
      const curList = econ.unlockedShopFurniture ?? [];
      if (curList.includes(kind)) {
        return { ok: false, reason: "Você já comprou este móvel!" };
      }
      next.unlockedShopFurniture = [...curList, kind];
      break;
    }
  }
  return { ok: true, next };
}
