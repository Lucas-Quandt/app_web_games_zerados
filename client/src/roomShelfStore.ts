// Persistência local (localStorage) do Meu Quarto 3D estilo BOXROOM:
// estantes livres em qualquer lugar do quarto (inclusive no meio!) com estilos
// personalizáveis e largura esticável, caixinhas 3D, pôsteres (inclusive atrás da porta),
// e Action Figures 3D colecionáveis (com Agumon na mesa do PC!).

import { boxFormatSpec, detectBoxFormat, realCaseDimensions3D } from "./boxFormats";
import {
  createDefaultRoomEconomy,
  normalizeRoomEconomy,
  type RoomEconomyState,
} from "./roomEconomy";
import type { BoxFormatKey, Game } from "./supabaseApi";

export const DEFAULT_SHELF_COUNT = 4;
export const MIN_SHELF_COUNT = 4;
export const MAX_SHELF_COUNT = 6;
export const MIN_BOOKCASE_COUNT = 1;
export const MAX_BOOKCASE_COUNT = 6;

/** Dimensões padrão de cada estante. */
export const BOOKCASE_W = 3.24;
export const MIN_BOOKCASE_W = 1.8;
export const MAX_BOOKCASE_W = 4.4;
export const BOOKCASE_D = 0.44;
export const BOOKCASE_SIDE_THICK = 0.055;
export const BOOKCASE_STEP_X = 3.36;

/** Largura útil padrão (3.24m) e helper dinâmico para estantes esticadas! */
export const SHELF_INNER_HALF_W = 1.562;
export const SHELF_INNER_HALF_D = 0.178;

export function getBookcaseInnerHalfW(width: number = BOOKCASE_W): number {
  return Math.max(0.75, width / 2 - BOOKCASE_SIDE_THICK - 0.003);
}

export type BookcaseStyleKey =
  | "dark-walnut"
  | "light-oak"
  | "matte-black"
  | "gallery-white"
  | "industrial"
  | "glass-vitrine";

export interface BookcaseStyleSpec {
  key: BookcaseStyleKey;
  label: string;
  swatch: string;
  accent: string;
}

export const BOOKCASE_STYLES: BookcaseStyleSpec[] = [
  { key: "dark-walnut", label: "Madeira escura", swatch: "#362013", accent: "#6e4628" },
  { key: "light-oak", label: "Carvalho claro", swatch: "#b88958", accent: "#d8b489" },
  { key: "matte-black", label: "Preto gamer", swatch: "#181a22", accent: "#33394a" },
  { key: "gallery-white", label: "Branco vitrine", swatch: "#e8ecf4", accent: "#cbd5e1" },
  { key: "industrial", label: "Industrial metal", swatch: "#242730", accent: "#9a6b3e" },
  { key: "glass-vitrine", label: "Vitrine vidro", swatch: "#1e3a4c", accent: "#7dd3fc" },
];

export interface BookcaseUnit {
  id: number;
  x: number;
  z: number;
  /** Rotação no eixo Y em radianos (0 = de frente pro +Z, PI = -Z, ±PI/2 = laterais). */
  rotY: number;
  /** Largura total em metros (1.80m .. 4.40m — pode esticar!). */
  width: number;
  /** Quantidade de prateleiras (4 .. 6). */
  shelfCount: number;
  style: BookcaseStyleKey;
  /** Cor personalizada individual pra essa estante (opcional — permite cada estante ter uma cor!). */
  customColor?: string | null;
  /** Cor individual da fita LED dessa estante (ex.: "#ffb627" ou "#a855f7"; null = segue o LED geral). */
  ledColor?: string | null;
  /** LED individual ligado/desligado para esta estante (se omitido, segue room.ledOn). */
  ledOn?: boolean;
  /** Brilho individual do LED desta estante (0 .. 100; se omitido, segue room.ledBrightness). */
  ledBrightness?: number;
}

export const BOOKCASE_COLOR_SWATCHES: Array<{ label: string; color: string | null }> = [
  { label: "Padrão do estilo", color: null },
  { label: "Azul Gamer", color: "#1d4ed8" },
  { label: "Roxo Neon", color: "#6d28d9" },
  { label: "Vermelho Rubi", color: "#b91c1c" },
  { label: "Verde Esmeralda", color: "#047857" },
  { label: "Rosa Chiclete", color: "#be185d" },
  { label: "Amarelo Ouro", color: "#b45309" },
  { label: "Ciano Tech", color: "#0e7490" },
  { label: "Cinza Grafite", color: "#334155" },
];

export function getBookcaseCenterX(bookcaseIndex: number): number {
  if (bookcaseIndex === 1) return BOOKCASE_STEP_X;
  if (bookcaseIndex === 2) return -BOOKCASE_STEP_X;
  return 0;
}

export function getBookcaseLabel(bookcaseIndex: number, bookcases?: BookcaseUnit[]): string {
  const idx = bookcases ? bookcases.findIndex((b) => b.id === bookcaseIndex) : bookcaseIndex;
  const num = idx >= 0 ? idx + 1 : bookcaseIndex + 1;
  return `Estante ${num}`;
}

export function defaultBookcaseUnit(id: number, shelfCount = DEFAULT_SHELF_COUNT): BookcaseUnit {
  return {
    id,
    x: getBookcaseCenterX(id),
    z: 0,
    rotY: 0,
    width: BOOKCASE_W,
    shelfCount: Math.max(MIN_SHELF_COUNT, Math.min(MAX_SHELF_COUNT, shelfCount)),
    style: "dark-walnut",
  };
}

/** Teste 2D SAT (OBB vs OBB) pra garantir que nenhuma estante bata em móveis ou outras estantes! */
function obbOverlap2D(
  a: { x: number; z: number; hw: number; hd: number; rotY: number },
  b: { x: number; z: number; hw: number; hd: number; rotY: number },
): boolean {
  const getAxes = (o: { rotY: number }) => {
    const c = Math.cos(o.rotY);
    const s = Math.sin(o.rotY);
    return [
      { x: c, z: -s },
      { x: s, z: c },
    ];
  };
  const getCorners = (o: { x: number; z: number; hw: number; hd: number; rotY: number }) => {
    const c = Math.cos(o.rotY);
    const s = Math.sin(o.rotY);
    const wx = c * o.hw;
    const wz = -s * o.hw;
    const dx = s * o.hd;
    const dz = c * o.hd;
    return [
      { x: o.x - wx - dx, z: o.z - wz - dz },
      { x: o.x + wx - dx, z: o.z + wz - dz },
      { x: o.x + wx + dx, z: o.z + wz + dz },
      { x: o.x - wx + dx, z: o.z - wz + dz },
    ];
  };
  const ca = getCorners(a);
  const cb = getCorners(b);
  const axes = [...getAxes(a), ...getAxes(b)];
  for (const axis of axes) {
    let minA = Infinity;
    let maxA = -Infinity;
    for (const p of ca) {
      const proj = p.x * axis.x + p.z * axis.z;
      if (proj < minA) minA = proj;
      if (proj > maxA) maxA = proj;
    }
    let minB = Infinity;
    let maxB = -Infinity;
    for (const p of cb) {
      const proj = p.x * axis.x + p.z * axis.z;
      if (proj < minB) minB = proj;
      if (proj > maxB) maxB = proj;
    }
    if (maxA <= minB || maxB <= minA) return false;
  }
  return true;
}

export type MovableFurnitureId =
  | "bed"
  | "nightstand"
  | "desk"
  | "chair"
  | "wardrobe"
  | "mirror"
  | "rug";

export interface FurnitureTransform {
  x: number;
  z: number;
  rotY: number;
  /** Largura/comprimento esticável (usado na Mesa do PC, padrão 2.08m!). */
  width?: number;
}

export type ShopFurnitureKind = "sofa-gamer" | "minifridge" | "plant-monstera" | "arcade-mini";

export interface ShopFurnitureItem {
  id: string;
  kind: ShopFurnitureKind;
  x: number;
  z: number;
  rotY: number;
}

export type RoomFurnitureLayout = Record<MovableFurnitureId, FurnitureTransform>;

export interface FurnitureSpec {
  id: MovableFurnitureId;
  label: string;
  hw: number;
  hd: number;
  defaultPos: FurnitureTransform;
}

export const FURNITURE_SPECS: Record<MovableFurnitureId, FurnitureSpec> = {
  bed: {
    id: "bed",
    label: "Cama",
    hw: 0.88,
    hd: 1.15,
    defaultPos: { x: -3.75, z: 5.02, rotY: 0 },
  },
  nightstand: {
    id: "nightstand",
    label: "Criado-mudo",
    hw: 0.28,
    hd: 0.25,
    defaultPos: { x: -2.55, z: 5.86, rotY: 0 },
  },
  desk: {
    id: "desk",
    label: "Mesa do PC",
    hw: 0.46,
    hd: 1.06,
    defaultPos: { x: 5.11, z: 3.35, rotY: 0 },
  },
  chair: {
    id: "chair",
    label: "Cadeira Gamer",
    hw: 0.34,
    hd: 0.34,
    defaultPos: { x: 4.18, z: 3.24, rotY: Math.PI / 2 - 0.18 },
  },
  wardrobe: {
    id: "wardrobe",
    label: "Guarda-roupas",
    hw: 0.48,
    hd: 0.27,
    defaultPos: { x: -5.24, z: 1.15, rotY: Math.PI / 2 },
  },
  mirror: {
    id: "mirror",
    label: "Espelho 3D",
    hw: 0.42,
    hd: 0.14,
    defaultPos: { x: 0.85, z: 5.92, rotY: Math.PI },
  },
  rug: {
    id: "rug",
    label: "Tapete fofinho",
    hw: 1.78,
    hd: 1.18,
    defaultPos: { x: 0, z: 1.95, rotY: 0 },
  },
};

export function createDefaultFurnitureLayout(): RoomFurnitureLayout {
  return {
    bed: { ...FURNITURE_SPECS.bed.defaultPos },
    nightstand: { ...FURNITURE_SPECS.nightstand.defaultPos },
    desk: { ...FURNITURE_SPECS.desk.defaultPos },
    chair: { ...FURNITURE_SPECS.chair.defaultPos },
    wardrobe: { ...FURNITURE_SPECS.wardrobe.defaultPos },
    mirror: { ...FURNITURE_SPECS.mirror.defaultPos },
    rug: { ...FURNITURE_SPECS.rug.defaultPos },
  };
}

/** Verifica colisão 2D (OBB) para QUALQUER móvel (cama, mesa, cadeira, criado-mudo) ou estante! */
export function checkRoomItemCollision(
  candidate: {
    kind: "bookcase" | "furniture";
    bookcaseId?: number;
    furnitureId?: MovableFurnitureId;
    x: number;
    z: number;
    rotY: number;
    hw: number;
    hd: number;
  },
  existingBookcases: BookcaseUnit[],
  furniture: RoomFurnitureLayout = createDefaultFurnitureLayout(),
): { blocked: boolean; reason?: string } {
  const hw = candidate.hw + 0.03;
  const hd = candidate.hd + 0.03;
  const c = Math.cos(candidate.rotY);
  const s = Math.sin(candidate.rotY);
  const wx = c * hw;
  const wz = -s * hw;
  const dx = s * hd;
  const dz = c * hd;
  const corners = [
    { x: candidate.x - wx - dx, z: candidate.z - wz - dz },
    { x: candidate.x + wx - dx, z: candidate.z + wz - dz },
    { x: candidate.x + wx + dx, z: candidate.z + wz + dz },
    { x: candidate.x - wx + dx, z: candidate.z - wz + dz },
  ];

  // Limites internos das 4 paredes do quarto (ROOM_HALF_W=5.65, ROOM_BACK_Z=-0.28, ROOM_FRONT_Z=6.2)
  for (const pt of corners) {
    if (pt.x < -5.58 || pt.x > 5.58 || pt.z < -0.27 || pt.z > 6.14) {
      return { blocked: true, reason: "Fora dos limites das paredes do quarto" };
    }
  }

  // O tapete fica rente ao chão, então pode ficar em qualquer parte livre ou sob móveis!
  if (candidate.kind === "furniture" && candidate.furnitureId === "rug") {
    return { blocked: false };
  }

  const candBox = { x: candidate.x, z: candidate.z, hw, hd, rotY: candidate.rotY };

  // Área livre de abertura da porta do quarto
  if (obbOverlap2D(candBox, { x: 2.55, z: 5.7, hw: 0.68, hd: 0.52, rotY: 0 })) {
    return { blocked: true, reason: "Área de abertura da porta" };
  }

  // Colisão com móveis do quarto (cama, criado-mudo, mesa, cadeira, guarda-roupas, espelho)
  for (const fid of ["bed", "nightstand", "desk", "chair", "wardrobe", "mirror"] as MovableFurnitureId[]) {
    if (candidate.kind === "furniture" && candidate.furnitureId === fid) continue;
    const fPos = furniture[fid];
    const spec = FURNITURE_SPECS[fid];
    // Permite aproximar a cadeira bem rente à frente da mesa do PC!
    const chairDeskPair =
      candidate.kind === "furniture" &&
      ((candidate.furnitureId === "chair" && fid === "desk") ||
        (candidate.furnitureId === "desk" && fid === "chair"));
    const pad = chairDeskPair ? -0.06 : 0.02;
    const otherBox = {
      x: fPos.x,
      z: fPos.z,
      hw: Math.max(0.18, spec.hw + pad),
      hd: Math.max(0.18, spec.hd + pad),
      rotY: fPos.rotY,
    };
    if (obbOverlap2D(candBox, otherBox)) {
      return { blocked: true, reason: `Espaço ocupado por: ${spec.label}` };
    }
  }

  // Colisão com as estantes do quarto
  for (const other of existingBookcases) {
    if (candidate.kind === "bookcase" && candidate.bookcaseId != null && other.id === candidate.bookcaseId) {
      continue;
    }
    const otherBox = {
      x: other.x,
      z: other.z,
      hw: other.width / 2 + 0.03,
      hd: BOOKCASE_D / 2 + 0.03,
      rotY: other.rotY,
    };
    if (obbOverlap2D(candBox, otherBox)) {
      return { blocked: true, reason: "Encostando em uma estante" };
    }
  }

  return { blocked: false };
}

/** Verifica se uma estante em (x, z, rotY, width) cabe sem bater nas paredes, móveis, porta ou outras estantes. */
export function checkBookcaseCollision(
  candidate: { id?: number; x: number; z: number; rotY: number; width: number },
  existing: BookcaseUnit[],
  furniture?: RoomFurnitureLayout,
): { blocked: boolean; reason?: string } {
  return checkRoomItemCollision(
    {
      kind: "bookcase",
      bookcaseId: candidate.id,
      x: candidate.x,
      z: candidate.z,
      rotY: candidate.rotY,
      hw: candidate.width / 2 + 0.01,
      hd: BOOKCASE_D / 2 + 0.01,
    },
    existing,
    furniture,
  );
}

/** Alturas das superfícies superiores das tábuas (índice 0 = topo .. N-1 = base). */
export function getShelfTopYs(shelfCount: number): number[] {
  const n = Math.max(MIN_SHELF_COUNT, Math.min(MAX_SHELF_COUNT, Math.round(shelfCount)));
  if (n === 4) return [1.66, 1.12, 0.58, 0.04];
  if (n === 5) return [1.88, 1.42, 0.96, 0.5, 0.04];
  return [2.14, 1.72, 1.3, 0.88, 0.46, 0.04];
}

/** Altura total do móvel da estante conforme a quantidade de prateleiras. */
export function getBookcaseHeight(shelfCount: number): number {
  const n = Math.max(MIN_SHELF_COUNT, Math.min(MAX_SHELF_COUNT, Math.round(shelfCount)));
  if (n === 4) return 2.32;
  if (n === 5) return 2.48;
  return 2.68;
}

export type ShelfPosePreset = "spine" | "angled" | "front" | "flat";

export interface RoomPlacement {
  uid: string;
  /** ID da estante do quarto (BookcaseUnit.id). */
  bookcase?: number;
  /** Qual das prateleiras (0 = topo .. shelfCount-1 = base). */
  shelf: number;
  /** Posição horizontal livre ao longo da tábua local. */
  x: number;
  /** Profundidade livre na tábua (-0.14 .. +0.14). */
  z: number;
  /** Rotação livre no eixo Y em radianos (ex.: PI/2 lombada, 0 vitrine, 0.42 de lado). */
  rotY: number;
  /** Se true, a caixinha está deitada na tábua (pode ser empilhada!). */
  flat: boolean;
  /** Nível de empilhamento quando deitada (0 = tábua, 1 = em cima de outra, etc.). */
  stackLevel: number;
  /** Posição 3D livre fora da estante (ex.: Mesa do PC, Prateleira Avulsa, Criado-mudo, Topo de estante!). */
  freePos?: { x: number; y: number; z: number } | null;
  source: "collection" | "wishlist";
  gameId?: number;
  wishlistId?: string;
}

export type WishlistKind = "zerar" | "assistir" | "ler";

export interface WishlistGame {
  id: string;
  wishKind?: WishlistKind;
  title: string;
  platform: string;
  boxFormat: BoxFormatKey;
  coverUrl: string | null;
  backCoverUrl: string | null;
  discCount?: number;
  discLabels?: string[];
  discArtUrls?: string[];
  readingExcerpt?: string | null;
  notes: string;
  createdAt: string;
}

export type RoomLedKey = "amber" | "purple" | "cyan" | "emerald" | "crimson" | "white";

export interface RoomLedSpec {
  key: RoomLedKey;
  label: string;
  color: string;
  hex: number;
}

export const ROOM_LEDS: RoomLedSpec[] = [
  { key: "amber", label: "Âmbar quente", color: "#ffb627", hex: 0xffb627 },
  { key: "purple", label: "Roxo gamer", color: "#a855f7", hex: 0xa855f7 },
  { key: "cyan", label: "Ciano neon", color: "#22d3ee", hex: 0x22d3ee },
  { key: "emerald", label: "Esmeralda", color: "#34d399", hex: 0x34d399 },
  { key: "crimson", label: "Rubi", color: "#fb7185", hex: 0xfb7185 },
  { key: "white", label: "Branco vitrine", color: "#fff8eb", hex: 0xfff4e0 },
];

export type ShelfLabelStyle = "gold" | "white" | "neon-cyan" | "neon-blue" | "neon-rose" | "wood";

export interface ShelfLabel {
  id: string;
  bookcase: number;
  shelf: number;
  /** Quando preenchido, a plaquinha está presa na frente dessa prateleira avulsa de parede! */
  wallShelfId?: string | null;
  /** Posição horizontal local na frente da tábua. */
  x: number;
  /** Largura customizada em metros quando o usuário estica a plaquinha pelo canto! */
  customW?: number;
  text: string;
  style: ShelfLabelStyle;
}

export type DividerStyle = "wood" | "acrylic" | "metal";

export interface ShelfDivider {
  id: string;
  bookcase: number;
  shelf: number;
  /** Quando preenchido, a divisória está em cima dessa prateleira avulsa de parede! */
  wallShelfId?: string | null;
  /** Altura customizada (em metros) para divisórias em prateleiras avulsas (0.14 .. 0.44). */
  height?: number;
  /** Posição horizontal local na tábua. */
  x: number;
  style: DividerStyle;
}

export type RoomWallId =
  | "back"
  | "front"
  | "left"
  | "right"
  | "door"
  | "corridor-north"
  | "corridor-south"
  | "corridor-left"
  | "corridor-right"
  | "cinema-left"
  | "cinema-right"
  | "cinema-front"
  | "cinema-back"
  | "ceiling-room"
  | "ceiling-corridor"
  | "ceiling-cinema";

export type ExtraGarmentKind =
  | "regata"
  | "moletom"
  | "casaco"
  | "sobretudo"
  | "oculos"
  | "bone"
  | "chapeu";

export interface ExtraGarmentItem {
  id: string;
  kind: ExtraGarmentKind;
  name: string;
  color: string;
  design: string;
  imageUrl?: string | null;
}

export interface EquippedAvatarExtras {
  topKind?: "camisa" | "regata" | "moletom" | "casaco" | "sobretudo";
  topColor?: string;
  topDesign?: string;
  topImageUrl?: string | null;
  glasses?: { color: string; design: string } | null;
  headwear?: { kind: "bone" | "chapeu"; color: string; design: string } | null;
}

export type RoomZoneId = "room" | "corridor" | "cinema";
export type PosterSizeKey = "small" | "medium" | "large" | "wide";

export type PosterFrameStyle =
  | "poster-sheet"
  | "frameless"
  | "black-modern"
  | "wood-classic"
  | "gold-ornate"
  | "silver-metal"
  | "neon-rgb"
  | "white-gallery";

export const POSTER_FRAME_STYLES: Array<{
  key: PosterFrameStyle;
  label: string;
  swatch: string;
  desc: string;
}> = [
  { key: "poster-sheet", label: "Folha de Pôster", swatch: "#f8fafc", desc: "Papel fino com fita nos cantos" },
  { key: "frameless", label: "Sem moldura", swatch: "#1e293b", desc: "Placa lisa colada na parede" },
  { key: "black-modern", label: "Quadro Preto", swatch: "#171717", desc: "Moldura moderna fosca" },
  { key: "wood-classic", label: "Madeira Clássica", swatch: "#7c4a25", desc: "Moldura madeira nobre" },
  { key: "gold-ornate", label: "Dourado Luxo", swatch: "#d4af37", desc: "Moldura dourada dupla" },
  { key: "silver-metal", label: "Prata Metálico", swatch: "#cbd5e1", desc: "Moldura alumínio escovado" },
  { key: "neon-rgb", label: "Quadro Neon", swatch: "#38bdf8", desc: "Moldura gamer com borda neon" },
  { key: "white-gallery", label: "Galeria Branco", swatch: "#f1f5f9", desc: "Moldura branca com passe-partout" },
];

export interface WallPoster {
  id: string;
  wall: RoomWallId;
  /** Coordenada horizontal ao longo da parede (ou porta). */
  u: number;
  /** Altura do centro do pôster (em metros). */
  y: number;
  title: string;
  imageUrl: string | null;
  size: PosterSizeKey;
  /** Largura/altura livres em metros quando o usuário estica o pôster/quadro na parede! */
  customW?: number;
  customH?: number;
  framed: boolean;
  /** Estilo visual detalhado: folha de pôster, sem moldura ou vários estilos de quadro! */
  posterStyle?: PosterFrameStyle;
  lit: boolean;
  lightColor: string;
  /** Se true, a imagem/título já foram criados e estão travados ("criou, travou" — só move, estica, luz ou exclui!). */
  locked?: boolean;
}

export const POSTER_SIZES: Record<PosterSizeKey, { label: string; w: number; h: number }> = {
  small: { label: "Pequeno", w: 0.56, h: 0.78 },
  medium: { label: "Médio", w: 0.84, h: 1.16 },
  large: { label: "Grande", w: 1.16, h: 1.58 },
  wide: { label: "Paisagem", w: 1.48, h: 0.86 },
};

export function getPosterDimensions(poster: Pick<WallPoster, "size" | "wall" | "customW" | "customH">): {
  w: number;
  h: number;
  doorFit: number;
} {
  const base = POSTER_SIZES[poster.size] ?? POSTER_SIZES.medium;
  const rawW =
    typeof poster.customW === "number" && Number.isFinite(poster.customW)
      ? Math.max(0.32, Math.min(2.6, poster.customW))
      : base.w;
  const rawH =
    typeof poster.customH === "number" && Number.isFinite(poster.customH)
      ? Math.max(0.32, Math.min(2.05, poster.customH))
      : base.h;
  if (poster.wall === "door") {
    const fitW = rawW > 0.74 ? 0.74 / rawW : 1;
    const fitH = rawH > 1.72 ? 1.72 / rawH : 1;
    const doorFit = Math.min(fitW, fitH);
    return { w: rawW * doorFit, h: rawH * doorFit, doorFit };
  }
  return { w: rawW, h: rawH, doorFit: 1 };
}

export type MusicProvider = "spotify" | "deezer" | "ytmusic";

export interface BedsideMusicState {
  provider: MusicProvider;
  url: string;
  title: string;
  playing: boolean;
  volume: number;
  currentTime?: number;
  updatedAt?: number;
}

export function parseYouTubeMusicEmbedUrl(
  input: string,
): { embedUrl: string; kind: "video" | "playlist"; id: string; videoId?: string; playlistId?: string } | null {
  const raw = input.trim();
  if (!raw) return null;
  try {
    const u = new URL(raw.startsWith("http") ? raw : `https://${raw}`);
    const host = u.hostname.replace(/^www\./, "").toLowerCase();
    const isYtHost =
      host === "music.youtube.com" ||
      host === "youtube.com" ||
      host === "m.youtube.com" ||
      host === "youtu.be";
    if (!isYtHost && !/^[a-zA-Z0-9_-]{11}$/.test(raw)) return null;
    const listId = u.searchParams.get("list");
    const vid = parseYouTubeVideoId(raw);
    if (vid) {
      const listParam = listId && /^[a-zA-Z0-9_-]{10,}$/.test(listId) ? `&list=${encodeURIComponent(listId)}` : "";
      return {
        kind: "video",
        id: vid,
        videoId: vid,
        playlistId: listId ?? undefined,
        embedUrl: `https://www.youtube.com/embed/${vid}?autoplay=1&enablejsapi=1&rel=0&modestbranding=1&playsinline=1${listParam}`,
      };
    }
    if (listId && /^[a-zA-Z0-9_-]{10,}$/.test(listId)) {
      return {
        kind: "playlist",
        id: listId,
        playlistId: listId,
        embedUrl: `https://www.youtube.com/embed/videoseries?list=${encodeURIComponent(listId)}&autoplay=1&enablejsapi=1&rel=0&modestbranding=1&playsinline=1`,
      };
    }
  } catch {
    const vid = parseYouTubeVideoId(raw);
    if (vid) {
      return {
        kind: "video",
        id: vid,
        videoId: vid,
        embedUrl: `https://www.youtube.com/embed/${vid}?autoplay=1&enablejsapi=1&rel=0&modestbranding=1&playsinline=1`,
      };
    }
  }
  return null;
}

export function parseYouTubeVideoId(input: string): string | null {
  const raw = input.trim();
  if (!raw) return null;
  if (/^[a-zA-Z0-9_-]{11}$/.test(raw)) return raw;
  try {
    const u = new URL(raw.startsWith("http") ? raw : `https://${raw}`);
    const host = u.hostname.replace(/^www\./, "").toLowerCase();
    if (host === "youtu.be") {
      const id = u.pathname.split("/").filter(Boolean)[0] ?? "";
      return /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
    }
    if (host === "youtube.com" || host === "m.youtube.com" || host === "music.youtube.com") {
      const v = u.searchParams.get("v");
      if (v && /^[a-zA-Z0-9_-]{11}$/.test(v)) return v;
      const parts = u.pathname.split("/").filter(Boolean);
      const markerIdx = parts.findIndex((p) => p === "embed" || p === "shorts" || p === "live" || p === "v");
      if (markerIdx >= 0 && parts[markerIdx + 1] && /^[a-zA-Z0-9_-]{11}$/.test(parts[markerIdx + 1]!)) {
        return parts[markerIdx + 1]!;
      }
    }
  } catch {
    // tenta regex
  }
  const m = raw.match(/(?:v=|youtu\.be\/|embed\/|shorts\/|live\/)([a-zA-Z0-9_-]{11})/);
  return m?.[1] ?? null;
}

export function parseSpotifyEmbedUrl(input: string): { embedUrl: string; kind: string; id: string } | null {
  const raw = input.trim();
  if (!raw) return null;
  const uriMatch = raw.match(/^spotify:(track|album|playlist|episode|show|artist):([a-zA-Z0-9]+)$/i);
  if (uriMatch) {
    const kind = uriMatch[1]!.toLowerCase();
    const id = uriMatch[2]!;
    return {
      kind,
      id,
      embedUrl: `https://open.spotify.com/embed/${kind}/${id}?utm_source=generator&theme=0`,
    };
  }
  const urlMatch = raw.match(
    /open\.spotify\.com\/(?:embed\/|intl-[a-z-]+\/)?(track|album|playlist|episode|show|artist)\/([a-zA-Z0-9]+)/i,
  );
  if (urlMatch) {
    const kind = urlMatch[1]!.toLowerCase();
    const id = urlMatch[2]!;
    return {
      kind,
      id,
      embedUrl: `https://open.spotify.com/embed/${kind}/${id}?utm_source=generator&theme=0`,
    };
  }
  return null;
}

export function parseDeezerEmbedUrl(input: string): { embedUrl: string; kind: string; id: string } | null {
  const raw = input.trim();
  if (!raw) return null;
  const match = raw.match(
    /deezer\.com\/(?:widget\/(?:dark|light)\/|[a-z]{2}\/)?(track|album|playlist|artist|episode)\/(\d+)/i,
  );
  if (match) {
    const kind = match[1]!.toLowerCase();
    const id = match[2]!;
    return {
      kind,
      id,
      embedUrl: `https://widget.deezer.com/widget/dark/${kind}/${id}`,
    };
  }
  return null;
}

export interface ActionFigurePart3D {
  shape: "sphere" | "box" | "cylinder" | "cone" | "torus" | "capsule";
  color: string;
  p: [number, number, number];
  s: [number, number, number];
  r?: [number, number, number];
  roughness?: number;
  metalness?: number;
  emissive?: string | null;
}

export interface ActionFigureItem {
  id: string;
  name: string;
  plaqueText: string;
  preset?: "agumon" | "custom";
  /** Imagem recortada (data URL PNG transparente ou URL/asset) renderizada em extrusão 3D real no pedestal! */
  imageUrl?: string | null;
  baseColor: string;
  accentColor: string;
  /** Coordenadas 3D mundiais da base da estatueta (apoiada na mesa do PC, prateleira, criado-mudo ou topo da estante!). */
  x: number;
  y: number;
  z: number;
  rotY: number;
  scale: number;
  /** Se true, foi recebido de presente de um amigo (tamanho original bloqueado + gravação embaixo do pedestal!). */
  isGift?: boolean;
  giftedBy?: string | null;
  giftedByName?: string | null;
  giftedAt?: string | null;
  /** Se true, foi criado com o Passe Mensal Exclusivo de Presente: fica EMBRULHADO na caixa de presente e só pode ser enviado a um amigo! */
  wrappedForGift?: boolean;
  giftBoxColor?: string;
  giftRibbonColor?: string;
  parts?: ActionFigurePart3D[];
}

export function createDefaultAgumonFigure(): ActionFigureItem {
  return {
    id: "fig-agumon-default",
    name: "Criador de Action Figure",
    plaqueText: "CRIADOR DE ACTION FIGURE",
    preset: "agumon",
    imageUrl: null,
    baseColor: "#141720",
    accentColor: "#ef4444",
    // Em cima da mesa do PC gamer (superfície em y = 0.725), ao lado esquerdo do monitor, virado pro quarto!
    x: 4.98,
    y: 0.725,
    z: 2.48,
    rotY: -Math.PI * 0.62,
    scale: 1.0,
  };
}

export type RoomWallStyleKey =
  | "dark-slate"
  | "brick-dark"
  | "brick-white"
  | "wood-slats"
  | "hex-cyber"
  | "starry-night"
  | "concrete-loft"
  | "cream-cozy"
  | "marble-dark"
  | "striped-retro"
  | "geometric-gold"
  | "pixel-arcade"
  | "solid-color"
  | "custom";

export interface RoomWallStyleSpec {
  key: RoomWallStyleKey;
  label: string;
  swatch: string;
  accent: string;
}

export const ROOM_WALL_STYLES: RoomWallStyleSpec[] = [
  { key: "dark-slate", label: "Escuro gamer", swatch: "#15131f", accent: "#252038" },
  { key: "brick-dark", label: "Tijolinho loft escuro", swatch: "#261b1c", accent: "#422b2b" },
  { key: "brick-white", label: "Tijolinho branco", swatch: "#e5e3de", accent: "#c5c0b7" },
  { key: "wood-slats", label: "Ripado madeira", swatch: "#3d2616", accent: "#6e472a" },
  { key: "hex-cyber", label: "Hexágono cyber", swatch: "#10192b", accent: "#22d3ee" },
  { key: "starry-night", label: "Noite estrelada", swatch: "#0c1228", accent: "#818cf8" },
  { key: "concrete-loft", label: "Cimento queimado", swatch: "#353944", accent: "#525866" },
  { key: "cream-cozy", label: "Off-white clean", swatch: "#dcd6ca", accent: "#bfb6a4" },
  { key: "marble-dark", label: "Mármore preto & ouro", swatch: "#14151a", accent: "#d4af37" },
  { key: "striped-retro", label: "Listrado retrô", swatch: "#1c2538", accent: "#334466" },
  { key: "geometric-gold", label: "Geométrico dourado", swatch: "#182230", accent: "#eab308" },
  { key: "pixel-arcade", label: "Pixel arcade 8-bit", swatch: "#140f2c", accent: "#ec4899" },
];

export const ROOM_WALL_SOLID_COLORS: Array<{ label: string; hex: string }> = [
  { label: "Grafite", hex: "#1b1c26" },
  { label: "Preto fosco", hex: "#111216" },
  { label: "Cinza chumbo", hex: "#383d49" },
  { label: "Cinza claro", hex: "#9aa1ad" },
  { label: "Branco gelo", hex: "#e8e8e6" },
  { label: "Creme suave", hex: "#e2d8c5" },
  { label: "Areia", hex: "#cbb799" },
  { label: "Marrom café", hex: "#4a3428" },
  { label: "Azul marinho", hex: "#162647" },
  { label: "Azul petróleo", hex: "#153d4d" },
  { label: "Azul céu", hex: "#4a84b8" },
  { label: "Roxo gamer", hex: "#2d1b4e" },
  { label: "Lilás suave", hex: "#7c65a8" },
  { label: "Verde musgo", hex: "#1d3d30" },
  { label: "Verde menta", hex: "#4f8d78" },
  { label: "Vinho escuro", hex: "#4d1a26" },
  { label: "Terracota", hex: "#9c4a35" },
  { label: "Rosa antigo", hex: "#9e5c72" },
];

export type RugStyleKey =
  | "plush-purple"
  | "persian-wine"
  | "cream-cloud"
  | "gamer-grid"
  | "forest-moss"
  | "retro-check"
  | "galaxy-shag"
  | "solid-color"
  | "custom";

export interface RugStyleSpec {
  key: Exclude<RugStyleKey, "solid-color" | "custom">;
  label: string;
  swatch: string;
  accent: string;
}

export const RUG_STYLES: RugStyleSpec[] = [
  { key: "plush-purple", label: "Roxo felpudo", swatch: "#31284a", accent: "#9b84d8" },
  { key: "persian-wine", label: "Persa vinho & ouro", swatch: "#5a1a28", accent: "#eab308" },
  { key: "cream-cloud", label: "Nuvem off-white", swatch: "#e5dfd3", accent: "#c5baa5" },
  { key: "gamer-grid", label: "Cyber neon", swatch: "#10192e", accent: "#22d3ee" },
  { key: "forest-moss", label: "Verde musgo macio", swatch: "#1e3d30", accent: "#4ade80" },
  { key: "retro-check", label: "Xadrez conforto", swatch: "#292338", accent: "#f59e0b" },
  { key: "galaxy-shag", label: "Galáxia estrelada", swatch: "#12102c", accent: "#ec4899" },
];

export type RoomFloorStyleKey =
  | "wood-dark"
  | "wood-oak"
  | "marble-black"
  | "marble-white"
  | "checker-retro"
  | "carpet-gamer"
  | "concrete-loft"
  | "tatami-zen"
  | "grass-pixel"
  | "solid-color"
  | "custom";

export interface RoomFloorStyleSpec {
  key: Exclude<RoomFloorStyleKey, "solid-color" | "custom">;
  label: string;
  swatch: string;
  accent: string;
}

export const ROOM_FLOOR_STYLES: RoomFloorStyleSpec[] = [
  { key: "wood-dark", label: "Madeira escura", swatch: "#2b1b11", accent: "#4f3320" },
  { key: "wood-oak", label: "Carvalho claro", swatch: "#b08252", accent: "#d1a97a" },
  { key: "marble-black", label: "Mármore preto", swatch: "#16171d", accent: "#d4af37" },
  { key: "marble-white", label: "Mármore branco", swatch: "#e6e4df", accent: "#b6b1a6" },
  { key: "checker-retro", label: "Xadrez arcade", swatch: "#1b1c26", accent: "#e2e8f0" },
  { key: "carpet-gamer", label: "Carpete gamer", swatch: "#1c1630", accent: "#6d28d9" },
  { key: "concrete-loft", label: "Cimento queimado", swatch: "#3c404b", accent: "#5a606f" },
  { key: "tatami-zen", label: "Tatame japonês", swatch: "#b5a676", accent: "#3f4f35" },
  { key: "grass-pixel", label: "Gramado 8-bit", swatch: "#2f6b2f", accent: "#4ea83b" },
];

export interface WallShelfItem {
  id: string;
  wall: Exclude<RoomWallId, "door">;
  /** Coordenada horizontal ao longo da parede. */
  u: number;
  /** Altura da prateleira avulsa na parede (metros). */
  y: number;
  /** Largura em metros (0.60 .. 1.90). */
  width: number;
  style: BookcaseStyleKey;
  lit: boolean;
}

export interface ShelfSticker {
  id: string;
  /** Se colado livremente em QUALQUER superfície 3D (fundo da estante, tábua, mesa, cadeira, guarda-roupas, parede...). */
  freePos?: { x: number; y: number; z: number } | null;
  freeNormal?: { x: number; y: number; z: number } | null;
  /** Se colado numa parede/porta livre (ao arrastar pra qualquer lugar!), usa wall; senão usa bookcase + face! */
  wall?: RoomWallId | null;
  bookcase: number;
  /** Em qual face da estante o adesivo está colado! */
  face: "left" | "right" | "back" | "front";
  /** Posição horizontal (na parede em metros, ou relativa na face da estante). */
  u: number;
  /** Altura em metros (0.15 .. 2.7). */
  y: number;
  /** Tamanho em metros (0.10 .. 0.36). */
  size: number;
  /** Rotação leve do adesivo em radianos. */
  rotZ: number;
  label: string;
  imageUrl?: string | null;
  preset?: string | null;
}

export const STICKER_PRESETS: Array<{ key: string; label: string; emoji: string; bg: string; accent: string }> = [
  { key: "gamepad", label: "Gamer Pro", emoji: "🎮", bg: "#1d4ed8", accent: "#38bdf8" },
  { key: "star5", label: "5 Estrelas", emoji: "⭐", bg: "#b45309", accent: "#fde047" },
  { key: "trophy", label: "Platina", emoji: "🏆", bg: "#6d28d9", accent: "#c4b5fd" },
  { key: "heart", label: "Vida Extra", emoji: "❤️", bg: "#be123c", accent: "#fda4af" },
  { key: "bolt", label: "Turbo RGB", emoji: "⚡", bg: "#0f766e", accent: "#5eead4" },
  { key: "fire", label: "Boss Fight", emoji: "🔥", bg: "#c2410c", accent: "#fdba74" },
  { key: "skull", label: "Survival", emoji: "💀", bg: "#1e293b", accent: "#cbd5e1" },
  { key: "crown", label: "Zerado 100%", emoji: "👑", bg: "#854d0e", accent: "#fef08a" },
];

export type BedBlanketStyleKey =
  | "navy-plush"
  | "galaxy"
  | "pastel-clouds"
  | "checkered"
  | "gamer-rgb"
  | "minimal-cream"
  | "solid-color"
  | "custom";

export const BED_BLANKET_STYLES: Array<{ key: Exclude<BedBlanketStyleKey, "custom">; label: string; preview: string }> = [
  { key: "navy-plush", label: "Azul Aconchego", preview: "#1e294a" },
  { key: "minimal-cream", label: "Creme Hotel", preview: "#e8e1d5" },
  { key: "galaxy", label: "Galáxia", preview: "#241748" },
  { key: "pastel-clouds", label: "Nuvens Suaves", preview: "#7db3e8" },
  { key: "checkered", label: "Xadrez Retrô", preview: "#6d283b" },
  { key: "gamer-rgb", label: "Gamer Neon", preview: "#131728" },
  { key: "solid-color", label: "Cor Lisa", preview: "#38bdf8" },
];

export const CHAIR_COLOR_PRESETS: Array<{ label: string; hex: string }> = [
  { label: "Azul Gamer", hex: "#22498a" },
  { label: "Preta Stealth", hex: "#232630" },
  { label: "Vermelha Racing", hex: "#b91c1c" },
  { label: "Roxa Neon", hex: "#6d28d9" },
  { label: "Rosa Sakura", hex: "#db2777" },
  { label: "Verde Esmeralda", hex: "#15803d" },
  { label: "Branca Gelo", hex: "#cbd5e1" },
  { label: "Laranja Fogo", hex: "#ea580c" },
  { label: "Amarela Ouro", hex: "#ca8a04" },
];

export type MobileQualityMode = "auto" | "low" | "medium" | "high";

export interface RoomWindowView {
  address: string;
  displayName: string;
  lat: number;
  lng: number;
  heading: number;
  pitch: number;
}

export interface RoomState {
  placements: RoomPlacement[];
  wishlist: WishlistGame[];
  led: RoomLedKey;
  ledOn: boolean;
  /** Lista completa de estantes com posição livre, largura, prateleiras e estilo! */
  bookcases: BookcaseUnit[];
  /** Mantidos sincronizados pra compatibilidade legada. */
  bookcaseCount: number;
  shelfCount: number;
  shelfLabels: ShelfLabel[];
  shelfDividers: ShelfDivider[];
  wallPosters: WallPoster[];
  /** Action Figures 3D colecionáveis no quarto (inicia com Agumon realista na mesa do PC!). */
  actionFigures: ActionFigureItem[];
  /** Posições e rotações livres dos móveis do quarto (cama, criado-mudo, mesa do PC, cadeira gamer!). */
  furniture: RoomFurnitureLayout;
  /** Estilo ou foto do papel de parede das paredes do quarto 3D! */
  roomWallStyle: RoomWallStyleKey;
  roomWallCustomUrl: string | null;
  /** Cor lisa normal das paredes quando roomWallStyle === "solid-color". */
  roomWallColor?: string;
  /** Estilo individual por parede (quando o usuário escolhe mudar "Só esta parede"!). */
  perWallStyles?: Partial<
    Record<
      RoomWallId,
      { style: RoomWallStyleKey; customUrl?: string | null; color?: string }
    >
  >;
  /** Móveis extras comprados na Lojinha e posicionados no quarto! */
  shopFurniture?: ShopFurnitureItem[];
  /** Estilo, cor lisa ou imagem personalizada (Google HD / foto) do CHÃO do Quarto 3D (100% livre!). */
  roomFloorStyle?: RoomFloorStyleKey;
  roomFloorCustomUrl?: string | null;
  roomFloorColor?: string;
  /** Chão independente do Corredor e do Cinema! */
  corridorFloorStyle?: RoomFloorStyleKey;
  corridorFloorCustomUrl?: string | null;
  corridorFloorColor?: string;
  cinemaFloorStyle?: RoomFloorStyleKey;
  cinemaFloorCustomUrl?: string | null;
  cinemaFloorColor?: string;
  /** Prateleiras avulsas flutuantes presas direto nas paredes! */
  wallShelves: WallShelfItem[];
  /** Adesivos personalizados colados nas estantes! */
  shelfStickers: ShelfSticker[];
  /** Brilho geral da iluminação do quarto (0 .. 100). */
  roomBrightness: number;
  /** Cor da iluminação ambiente/teto do quarto (controlada pelo interruptor ao lado da porta!). */
  roomLightColor?: string;
  /** Iluminação independente do Corredor (0 .. 100 + cor). */
  corridorBrightness?: number;
  corridorLightColor?: string;
  /** Iluminação independente da Sala de Cinema (0 .. 100 + cor). */
  cinemaBrightness?: number;
  cinemaLightColor?: string;
  /** Peças extras de roupa & acessórios (regata, moletom, casaco, sobretudo, óculos, boné, chapéu). */
  savedExtraGarments?: ExtraGarmentItem[];
  equippedExtras?: EquippedAvatarExtras;
  /** Intensidade das fitas LED da estante (0 .. 100). */
  ledBrightness: number;
  /** Papel de parede personalizado na tela do PC do quarto. */
  pcWallpaperUrl: string | null;
  /** Cor da iluminação/brilho emitido pela tela do PC. */
  pcGlowColor: string;
  /** Mostra barra de tarefas e relógio na tela do PC pra visual de monitor ligado. */
  pcShowTaskbar: boolean;
  /** Qualidade adaptativa no celular ("auto" ajusta sozinho por potência e FPS!). */
  mobileQuality: MobileQualityMode;
  /** Estilo e cor personalizada do Guarda-Roupas 3D. */
  wardrobeStyle?: BookcaseStyleKey;
  wardrobeColor?: string | null;
  /** Estilo, cor ou imagem da internet (com textura peluda fofinha!) do Tapete 3D + escala livre ao esticar! */
  rugStyle?: RugStyleKey;
  rugColor?: string | null;
  rugImageUrl?: string | null;
  rugScaleX?: number;
  rugScaleZ?: number;
  /** Edredom fofinho da cama (estampa, cor ou imagem personalizada!) */
  bedBlanketStyle?: BedBlanketStyleKey;
  bedBlanketColor?: string | null;
  bedBlanketImageUrl?: string | null;
  /** Cor personalizada da Cadeira Gamer 3D do quarto! */
  chairColor?: string | null;
  /** Vídeo do YouTube tocando direto dentro da tela do monitor do PC gamer! */
  pcYoutubeUrl?: string | null;
  pcYoutubeTitle?: string | null;
  pcYoutubePlaying?: boolean;
  pcYoutubeVolume?: number;
  /** Música tocando no celular em pé ao lado do abajur no criado-mudo (Spotify / Deezer)! */
  bedsideMusic?: BedsideMusicState | null;
  /** Janela 3D do quarto: aberta/fechada + vista real da rua no Street View olhando de dentro da casa pra fora! */
  windowOpen?: boolean;
  windowView?: RoomWindowView | null;
  /** IDs de itens da coleção que o usuário tirou do Quarto 3D (continuam nas grades, não voltam sozinhos pra mesa!). */
  dismissedGameIds?: number[];
  /** Flag indicando que o quarto já passou pela primeira sincronização de empilhamento automático na mesa do PC. */
  deskAutoSyncReady?: boolean;
  /** Economia de Moedinhas (🪙), limites de criação ("criou, travou"), passes mensais e placa 3D de Metas. */
  economy?: RoomEconomyState;
  seeded: boolean;
}

export const POSE_LABELS: Record<ShelfPosePreset, string> = {
  spine: "De lombada",
  angled: "Meio de lado",
  front: "Vitrine",
  flat: "Deitada",
};

export function presetToTransform(preset: ShelfPosePreset): {
  rotY: number;
  flat: boolean;
} {
  switch (preset) {
    case "spine":
      return { rotY: Math.PI / 2, flat: false };
    case "angled":
      return { rotY: 0.42, flat: false };
    case "front":
      return { rotY: 0, flat: false };
    case "flat":
      return { rotY: -0.14, flat: true };
  }
}

export function detectPosePreset(p: Pick<RoomPlacement, "rotY" | "flat">): ShelfPosePreset {
  if (p.flat) return "flat";
  const a = Math.abs(Math.atan2(Math.sin(p.rotY), Math.cos(p.rotY)));
  if (a > 1.1) return "spine";
  if (a > 0.2) return "angled";
  return "front";
}

export function nextPosePreset(curr: ShelfPosePreset): ShelfPosePreset {
  const order: ShelfPosePreset[] = ["spine", "angled", "front", "flat"];
  return order[(order.indexOf(curr) + 1) % order.length] ?? "angled";
}

const ROOM_STORAGE_KEY = "mjz.room3d.boxroom.v3";

export function hasLocalRoomSaved(): boolean {
  try {
    return Boolean(window.localStorage.getItem(ROOM_STORAGE_KEY));
  } catch {
    return false;
  }
}

export function normalizeRoomState(
  parsed: Partial<RoomState> | null | undefined,
  collectionGames: Game[],
  localMobileQuality?: MobileQualityMode,
): RoomState {
  if (parsed && Array.isArray(parsed.placements)) {
    const legacyShelfCount = Math.max(
      MIN_SHELF_COUNT,
      Math.min(MAX_SHELF_COUNT, parsed.shelfCount ?? DEFAULT_SHELF_COUNT),
    );
    const legacyBcCount = Math.max(
      MIN_BOOKCASE_COUNT,
      Math.min(MAX_BOOKCASE_COUNT, parsed.bookcaseCount ?? 1),
    );

    let bookcases: BookcaseUnit[];
    if (Array.isArray(parsed.bookcases) && parsed.bookcases.length > 0) {
      bookcases = parsed.bookcases.slice(0, MAX_BOOKCASE_COUNT).map((b, idx) => ({
        id: typeof b.id === "number" ? b.id : idx,
        x: typeof b.x === "number" && Number.isFinite(b.x) ? b.x : getBookcaseCenterX(idx),
        z: typeof b.z === "number" && Number.isFinite(b.z) ? b.z : 0,
        rotY: typeof b.rotY === "number" && Number.isFinite(b.rotY) ? b.rotY : 0,
        width: Math.max(
          MIN_BOOKCASE_W,
          Math.min(MAX_BOOKCASE_W, typeof b.width === "number" ? b.width : BOOKCASE_W),
        ),
        shelfCount: Math.max(
          MIN_SHELF_COUNT,
          Math.min(MAX_SHELF_COUNT, b.shelfCount ?? legacyShelfCount),
        ),
        style: BOOKCASE_STYLES.some((s) => s.key === b.style) ? b.style : "dark-walnut",
        customColor: typeof b.customColor === "string" ? b.customColor : null,
        ledColor:
          typeof b.ledColor === "string" && /^#[0-9a-f]{3,8}$/i.test(b.ledColor)
            ? b.ledColor
            : null,
        ledOn: typeof b.ledOn === "boolean" ? b.ledOn : undefined,
        ledBrightness:
          typeof b.ledBrightness === "number" && Number.isFinite(b.ledBrightness)
            ? Math.max(0, Math.min(100, b.ledBrightness))
            : undefined,
      }));
    } else {
      bookcases = Array.from({ length: legacyBcCount }, (_, i) =>
        defaultBookcaseUnit(i, legacyShelfCount),
      );
    }

    const bcMap = new Map(bookcases.map((b) => [b.id, b]));
    const fallbackBcId = bookcases[0]?.id ?? 0;

    const rawActionFigures: ActionFigureItem[] = Array.isArray(parsed.actionFigures)
      ? parsed.actionFigures.map((fig) =>
          fig.preset === "agumon" || fig.id === "fig-agumon-default"
            ? {
                ...fig,
                preset: "agumon" as const,
                name: "Criador de Action Figure",
                plaqueText: "CRIADOR DE ACTION FIGURE",
              }
            : fig,
        )
      : [];
    // Garante sempre a presença do Criador de Action Figure fixo (inclusive restaurando contas onde foi removido em testes!)
    const hasCreatorFigure = rawActionFigures.some(
      (f) => f.preset === "agumon" || f.id === "fig-agumon-default",
    );
    const actionFigures: ActionFigureItem[] = hasCreatorFigure
      ? rawActionFigures
      : [createDefaultAgumonFigure(), ...rawActionFigures];

    const defFurn = createDefaultFurnitureLayout();
    const rawFurn = parsed.furniture as Partial<RoomFurnitureLayout> | undefined;
    const furniture: RoomFurnitureLayout = {
      bed:
        rawFurn?.bed && Number.isFinite(rawFurn.bed.x) && Number.isFinite(rawFurn.bed.z)
          ? { x: rawFurn.bed.x, z: rawFurn.bed.z, rotY: Number.isFinite(rawFurn.bed.rotY) ? rawFurn.bed.rotY : 0 }
          : defFurn.bed,
      nightstand:
        rawFurn?.nightstand && Number.isFinite(rawFurn.nightstand.x) && Number.isFinite(rawFurn.nightstand.z)
          ? {
              x: rawFurn.nightstand.x,
              z: rawFurn.nightstand.z,
              rotY: Number.isFinite(rawFurn.nightstand.rotY) ? rawFurn.nightstand.rotY : 0,
            }
          : defFurn.nightstand,
      desk:
        rawFurn?.desk && Number.isFinite(rawFurn.desk.x) && Number.isFinite(rawFurn.desk.z)
          ? {
              x: rawFurn.desk.x,
              z: rawFurn.desk.z,
              rotY: Number.isFinite(rawFurn.desk.rotY) ? rawFurn.desk.rotY : 0,
              width:
                typeof rawFurn.desk.width === "number" && Number.isFinite(rawFurn.desk.width)
                  ? Math.max(1.45, Math.min(3.2, rawFurn.desk.width))
                  : undefined,
            }
          : defFurn.desk,
      chair:
        rawFurn?.chair && Number.isFinite(rawFurn.chair.x) && Number.isFinite(rawFurn.chair.z)
          ? {
              x: rawFurn.chair.x,
              z: rawFurn.chair.z,
              rotY: Number.isFinite(rawFurn.chair.rotY) ? rawFurn.chair.rotY : defFurn.chair.rotY,
            }
          : defFurn.chair,
      wardrobe:
        rawFurn?.wardrobe &&
        Number.isFinite(rawFurn.wardrobe.x) &&
        Number.isFinite(rawFurn.wardrobe.z)
          ? {
              x: rawFurn.wardrobe.x,
              z: rawFurn.wardrobe.z,
              rotY: Number.isFinite(rawFurn.wardrobe.rotY)
                ? rawFurn.wardrobe.rotY
                : defFurn.wardrobe.rotY,
            }
          : defFurn.wardrobe,
      mirror:
        rawFurn?.mirror &&
        typeof rawFurn.mirror.x === "number" &&
        typeof rawFurn.mirror.z === "number"
          ? {
              x: rawFurn.mirror.x,
              z: rawFurn.mirror.z,
              rotY: typeof rawFurn.mirror.rotY === "number" ? rawFurn.mirror.rotY : defFurn.mirror.rotY,
            }
          : defFurn.mirror,
      rug:
        rawFurn?.rug &&
        typeof rawFurn.rug.x === "number" &&
        typeof rawFurn.rug.z === "number"
          ? {
              x: rawFurn.rug.x,
              z: rawFurn.rug.z,
              rotY: typeof rawFurn.rug.rotY === "number" ? rawFurn.rug.rotY : defFurn.rug.rotY,
            }
          : defFurn.rug,
    };

    const parsedQuality: MobileQualityMode =
      parsed.mobileQuality === "low" ||
      parsed.mobileQuality === "medium" ||
      parsed.mobileQuality === "high"
        ? parsed.mobileQuality
        : "auto";

    return {
      placements: parsed.placements.map((p) => {
        const bc = bcMap.get(p.bookcase ?? fallbackBcId) ?? bookcases[0]!;
        return {
          ...p,
          bookcase: bc.id,
          shelf: Math.max(0, Math.min(bc.shelfCount - 1, p.shelf ?? 0)),
        };
      }),
      wishlist: Array.isArray(parsed.wishlist) ? parsed.wishlist : [],
      led: parsed.led ?? "amber",
      ledOn: parsed.ledOn ?? true,
      bookcases,
      bookcaseCount: bookcases.length,
      shelfCount: bookcases[0]?.shelfCount ?? legacyShelfCount,
      shelfLabels: Array.isArray(parsed.shelfLabels) ? parsed.shelfLabels : [],
      shelfDividers: Array.isArray(parsed.shelfDividers) ? parsed.shelfDividers : [],
      wallPosters: Array.isArray(parsed.wallPosters) ? parsed.wallPosters : [],
      actionFigures,
      furniture,
      roomWallStyle:
        parsed.roomWallStyle &&
        (parsed.roomWallStyle === "custom" ||
          parsed.roomWallStyle === "solid-color" ||
          ROOM_WALL_STYLES.some((s) => s.key === parsed.roomWallStyle))
          ? parsed.roomWallStyle
          : "dark-slate",
      roomWallCustomUrl:
        typeof parsed.roomWallCustomUrl === "string" ? parsed.roomWallCustomUrl : null,
      roomWallColor:
        typeof parsed.roomWallColor === "string" && /^#[0-9a-f]{3,8}$/i.test(parsed.roomWallColor)
          ? parsed.roomWallColor
          : "#1b1c26",
      perWallStyles:
        parsed.perWallStyles && typeof parsed.perWallStyles === "object"
          ? parsed.perWallStyles
          : undefined,
      shopFurniture: Array.isArray(parsed.shopFurniture)
        ? parsed.shopFurniture.filter(
            (sf): sf is ShopFurnitureItem =>
              Boolean(sf && typeof sf.id === "string" && typeof sf.kind === "string"),
          )
        : [],
      roomFloorStyle:
        parsed.roomFloorStyle &&
        (parsed.roomFloorStyle === "custom" ||
          parsed.roomFloorStyle === "solid-color" ||
          ROOM_FLOOR_STYLES.some((s) => s.key === parsed.roomFloorStyle))
          ? parsed.roomFloorStyle
          : "wood-dark",
      roomFloorCustomUrl:
        typeof parsed.roomFloorCustomUrl === "string" ? parsed.roomFloorCustomUrl : null,
      roomFloorColor:
        typeof parsed.roomFloorColor === "string" && /^#[0-9a-f]{3,8}$/i.test(parsed.roomFloorColor)
          ? parsed.roomFloorColor
          : "#2b1b11",
      corridorFloorStyle: parsed.corridorFloorStyle,
      corridorFloorCustomUrl:
        typeof parsed.corridorFloorCustomUrl === "string" ? parsed.corridorFloorCustomUrl : null,
      corridorFloorColor:
        typeof parsed.corridorFloorColor === "string" && /^#[0-9a-f]{3,8}$/i.test(parsed.corridorFloorColor)
          ? parsed.corridorFloorColor
          : "#2a1420",
      cinemaFloorStyle: parsed.cinemaFloorStyle,
      cinemaFloorCustomUrl:
        typeof parsed.cinemaFloorCustomUrl === "string" ? parsed.cinemaFloorCustomUrl : null,
      cinemaFloorColor:
        typeof parsed.cinemaFloorColor === "string" && /^#[0-9a-f]{3,8}$/i.test(parsed.cinemaFloorColor)
          ? parsed.cinemaFloorColor
          : "#190d14",
      wallShelves: Array.isArray(parsed.wallShelves) ? parsed.wallShelves : [],
      shelfStickers: Array.isArray(parsed.shelfStickers) ? parsed.shelfStickers : [],
      roomBrightness:
        typeof parsed.roomBrightness === "number"
          ? Math.max(0, Math.min(100, parsed.roomBrightness))
          : 65,
      roomLightColor:
        typeof parsed.roomLightColor === "string" &&
        /^#[0-9a-f]{3,8}$/i.test(parsed.roomLightColor)
          ? parsed.roomLightColor
          : "#fff4e0",
      corridorBrightness:
        typeof parsed.corridorBrightness === "number"
          ? Math.max(0, Math.min(100, parsed.corridorBrightness))
          : 70,
      corridorLightColor:
        typeof parsed.corridorLightColor === "string" &&
        /^#[0-9a-f]{3,8}$/i.test(parsed.corridorLightColor)
          ? parsed.corridorLightColor
          : "#ffcf88",
      cinemaBrightness:
        typeof parsed.cinemaBrightness === "number"
          ? Math.max(0, Math.min(100, parsed.cinemaBrightness))
          : 60,
      cinemaLightColor:
        typeof parsed.cinemaLightColor === "string" &&
        /^#[0-9a-f]{3,8}$/i.test(parsed.cinemaLightColor)
          ? parsed.cinemaLightColor
          : "#ffe1b5",
      savedExtraGarments: Array.isArray(parsed.savedExtraGarments)
        ? parsed.savedExtraGarments
        : [],
      equippedExtras:
        parsed.equippedExtras && typeof parsed.equippedExtras === "object"
          ? parsed.equippedExtras
          : undefined,
      ledBrightness:
        typeof parsed.ledBrightness === "number"
          ? Math.max(0, Math.min(100, parsed.ledBrightness))
          : 80,
      pcWallpaperUrl: typeof parsed.pcWallpaperUrl === "string" ? parsed.pcWallpaperUrl : null,
      pcGlowColor: typeof parsed.pcGlowColor === "string" ? parsed.pcGlowColor : "#38bdf8",
      pcShowTaskbar: parsed.pcShowTaskbar ?? true,
      wardrobeStyle:
        parsed.wardrobeStyle && BOOKCASE_STYLES.some((s) => s.key === parsed.wardrobeStyle)
          ? parsed.wardrobeStyle
          : "dark-walnut",
      wardrobeColor:
        typeof parsed.wardrobeColor === "string" && /^#[0-9a-f]{3,8}$/i.test(parsed.wardrobeColor)
          ? parsed.wardrobeColor
          : null,
      rugStyle:
        parsed.rugStyle &&
        (parsed.rugStyle === "custom" ||
          parsed.rugStyle === "solid-color" ||
          RUG_STYLES.some((r) => r.key === parsed.rugStyle))
          ? parsed.rugStyle
          : "plush-purple",
      rugColor:
        typeof parsed.rugColor === "string" && /^#[0-9a-f]{3,8}$/i.test(parsed.rugColor)
          ? parsed.rugColor
          : "#31284a",
      rugImageUrl: typeof parsed.rugImageUrl === "string" ? parsed.rugImageUrl : null,
      rugScaleX:
        typeof parsed.rugScaleX === "number" && Number.isFinite(parsed.rugScaleX)
          ? Math.max(0.55, Math.min(2.2, parsed.rugScaleX))
          : 1,
      rugScaleZ:
        typeof parsed.rugScaleZ === "number" && Number.isFinite(parsed.rugScaleZ)
          ? Math.max(0.55, Math.min(2.2, parsed.rugScaleZ))
          : 1,
      bedBlanketStyle:
        parsed.bedBlanketStyle &&
        (parsed.bedBlanketStyle === "custom" ||
          BED_BLANKET_STYLES.some((b) => b.key === parsed.bedBlanketStyle))
          ? parsed.bedBlanketStyle
          : "navy-plush",
      bedBlanketColor:
        typeof parsed.bedBlanketColor === "string" && /^#[0-9a-f]{3,8}$/i.test(parsed.bedBlanketColor)
          ? parsed.bedBlanketColor
          : "#1e294a",
      bedBlanketImageUrl:
        typeof parsed.bedBlanketImageUrl === "string" ? parsed.bedBlanketImageUrl : null,
      chairColor:
        typeof parsed.chairColor === "string" && /^#[0-9a-f]{3,8}$/i.test(parsed.chairColor)
          ? parsed.chairColor
          : "#22498a",
      pcYoutubeUrl: typeof parsed.pcYoutubeUrl === "string" ? parsed.pcYoutubeUrl : null,
      pcYoutubeTitle: typeof parsed.pcYoutubeTitle === "string" ? parsed.pcYoutubeTitle : null,
      pcYoutubePlaying: Boolean(parsed.pcYoutubePlaying),
      pcYoutubeVolume:
        typeof parsed.pcYoutubeVolume === "number"
          ? Math.max(0, Math.min(100, Math.round(parsed.pcYoutubeVolume)))
          : 65,
      bedsideMusic:
        parsed.bedsideMusic &&
        (parsed.bedsideMusic.provider === "spotify" ||
          parsed.bedsideMusic.provider === "deezer" ||
          parsed.bedsideMusic.provider === "ytmusic") &&
        typeof parsed.bedsideMusic.url === "string" &&
        parsed.bedsideMusic.url.trim()
          ? {
              provider: parsed.bedsideMusic.provider,
              url: parsed.bedsideMusic.url,
              title: typeof parsed.bedsideMusic.title === "string" ? parsed.bedsideMusic.title : "",
              playing: Boolean(parsed.bedsideMusic.playing),
              volume:
                typeof parsed.bedsideMusic.volume === "number"
                  ? Math.max(0, Math.min(100, Math.round(parsed.bedsideMusic.volume)))
                  : 70,
              currentTime:
                typeof parsed.bedsideMusic.currentTime === "number"
                  ? Math.max(0, parsed.bedsideMusic.currentTime)
                  : undefined,
              updatedAt:
                typeof parsed.bedsideMusic.updatedAt === "number"
                  ? parsed.bedsideMusic.updatedAt
                  : undefined,
            }
          : null,
      windowOpen: Boolean(parsed.windowOpen),
      windowView:
        parsed.windowView &&
        typeof parsed.windowView.lat === "number" &&
        Number.isFinite(parsed.windowView.lat) &&
        typeof parsed.windowView.lng === "number" &&
        Number.isFinite(parsed.windowView.lng)
          ? {
              address: typeof parsed.windowView.address === "string" ? parsed.windowView.address : "",
              displayName:
                typeof parsed.windowView.displayName === "string" ? parsed.windowView.displayName : "",
              lat: parsed.windowView.lat,
              lng: parsed.windowView.lng,
              heading:
                typeof parsed.windowView.heading === "number" && Number.isFinite(parsed.windowView.heading)
                  ? ((Math.round(parsed.windowView.heading) % 360) + 360) % 360
                  : 0,
              pitch:
                typeof parsed.windowView.pitch === "number" && Number.isFinite(parsed.windowView.pitch)
                  ? Math.max(-35, Math.min(35, Math.round(parsed.windowView.pitch)))
                  : 0,
            }
          : null,
      mobileQuality: localMobileQuality ?? parsedQuality,
      dismissedGameIds: Array.isArray(parsed.dismissedGameIds)
        ? parsed.dismissedGameIds.filter((n): n is number => typeof n === "number")
        : [],
      deskAutoSyncReady: Boolean(parsed.deskAutoSyncReady),
      economy: normalizeRoomEconomy(parsed.economy),
      seeded: true,
    };
  }

  return createSeededRoomState(collectionGames);
}

function createSeededRoomState(collectionGames: Game[]): RoomState {
  const seeded: RoomPlacement[] = [];
  const sample = collectionGames.slice(0, 14);
  let spineCursorX = -1.32;

  sample.forEach((g, idx) => {
    const spec = g.boxFormat ? boxFormatSpec(g.boxFormat) : detectBoxFormat(g.platform);
    const dims = realCaseDimensions3D(spec);

    if (idx < 4) {
      const x = spineCursorX + dims.d / 2;
      spineCursorX += dims.d + 0.008;
      seeded.push({
        uid: `seed-${g.id}`,
        bookcase: 0,
        shelf: 0,
        x,
        z: 0.02,
        rotY: Math.PI / 2,
        flat: false,
        stackLevel: 0,
        source: "collection",
        gameId: g.id,
      });
    } else if (idx === 4) {
      seeded.push({
        uid: `seed-${g.id}`,
        bookcase: 0,
        shelf: 0,
        x: Math.max(spineCursorX + 0.28, -0.18),
        z: 0.0,
        rotY: 0.22,
        flat: false,
        stackLevel: 0,
        source: "collection",
        gameId: g.id,
      });
    } else if (idx === 5) {
      seeded.push({
        uid: `seed-${g.id}`,
        bookcase: 0,
        shelf: 0,
        x: 0.72,
        z: 0.0,
        rotY: -0.2,
        flat: false,
        stackLevel: 0,
        source: "collection",
        gameId: g.id,
      });
    } else if (idx < 8) {
      seeded.push({
        uid: `seed-${g.id}`,
        bookcase: 0,
        shelf: 1,
        x: -0.88,
        z: 0.01,
        rotY: idx === 6 ? -0.06 : 0.08,
        flat: true,
        stackLevel: idx - 6,
        source: "collection",
        gameId: g.id,
      });
    } else {
      const rel = idx - 8;
      const shelf = rel < 3 ? 1 : 2;
      const col = rel < 3 ? rel : rel - 3;
      seeded.push({
        uid: `seed-${g.id}`,
        bookcase: 0,
        shelf,
        x: -0.12 + col * 0.42,
        z: 0.01,
        rotY: col % 2 === 0 ? 0.32 : Math.PI / 2,
        flat: false,
        stackLevel: 0,
        source: "collection",
        gameId: g.id,
      });
    }
  });

  return {
    placements: seeded,
    wishlist: [],
    led: "amber",
    ledOn: true,
    bookcases: [defaultBookcaseUnit(0, DEFAULT_SHELF_COUNT)],
    bookcaseCount: 1,
    shelfCount: DEFAULT_SHELF_COUNT,
    shelfLabels: [],
    shelfDividers: [],
    wallPosters: [],
    actionFigures: [createDefaultAgumonFigure()],
    furniture: createDefaultFurnitureLayout(),
    roomWallStyle: "dark-slate",
    roomWallCustomUrl: null,
    roomWallColor: "#1b1c26",
    roomFloorStyle: "wood-dark",
    roomFloorCustomUrl: null,
    roomFloorColor: "#2b1b11",
    wallShelves: [],
    shelfStickers: [],
    roomBrightness: 65,
    ledBrightness: 80,
    pcWallpaperUrl: null,
    pcGlowColor: "#38bdf8",
    pcShowTaskbar: true,
    wardrobeStyle: "dark-walnut",
    wardrobeColor: null,
    rugStyle: "plush-purple",
    rugColor: "#31284a",
    rugImageUrl: null,
    pcYoutubeUrl: null,
    pcYoutubeTitle: null,
    pcYoutubePlaying: false,
    pcYoutubeVolume: 65,
    bedsideMusic: null,
    mobileQuality: "auto",
    dismissedGameIds: [],
    deskAutoSyncReady: true,
    economy: createDefaultRoomEconomy(),
    seeded: true,
  };
}

const PC_DESK_TOP_Y = 0.725;
const PC_DESK_STACK_LOCAL_X = -0.22;
const PC_DESK_STACK_LOCAL_Z = -0.52;

/** Calcula o ponto base da pilha em cima da mesa do PC (acompanha posição e rotação livre da mesa!). */
export function getPcDeskStackAnchor(desk: FurnitureTransform): {
  x: number;
  z: number;
  y: number;
  rotY: number;
} {
  const cos = Math.cos(desk.rotY);
  const sin = Math.sin(desk.rotY);
  return {
    x: desk.x + PC_DESK_STACK_LOCAL_X * cos + PC_DESK_STACK_LOCAL_Z * sin,
    z: desk.z - PC_DESK_STACK_LOCAL_X * sin + PC_DESK_STACK_LOCAL_Z * cos,
    y: PC_DESK_TOP_Y,
    rotY: desk.rotY - Math.PI / 2,
  };
}

/**
 * Empilha automaticamente um ou mais itens da coleção (Games, Filmes, Animes, Séries, Doramas,
 * Livros/Mangás/HQs) em cima da mesa do PC, um em cima do outro na ordem de cadastro!
 */
export function appendCollectionItemsToPcDesk(
  room: RoomState,
  itemsToAdd: Game[],
  allGames: Game[],
): RoomState {
  if (itemsToAdd.length === 0) return room;
  const placedIds = new Set(
    room.placements
      .filter((p) => p.source === "collection" && p.gameId != null)
      .map((p) => p.gameId!),
  );
  const ordered = [...itemsToAdd]
    .filter((g) => !placedIds.has(g.id))
    .sort((a, b) => a.id - b.id);
  if (ordered.length === 0) return room;

  const gameById = new Map<number, Game>();
  for (const g of allGames) gameById.set(g.id, g);
  for (const g of ordered) gameById.set(g.id, g);

  const anchor = getPcDeskStackAnchor(room.furniture.desk);
  let topY = anchor.y;
  let pileCount = 0;

  for (const p of room.placements) {
    if (!p.freePos) continue;
    const dist = Math.hypot(p.freePos.x - anchor.x, p.freePos.z - anchor.z);
    if (dist <= 0.24 && p.freePos.y >= anchor.y - 0.06) {
      const refGame = p.gameId != null ? gameById.get(p.gameId) : undefined;
      const refSpec = refGame
        ? refGame.boxFormat
          ? boxFormatSpec(refGame.boxFormat)
          : detectBoxFormat(refGame.platform, refGame.mediaType)
        : boxFormatSpec("padrao");
      const refDims = realCaseDimensions3D(refSpec);
      const itemH = p.flat ? refDims.d : refDims.h;
      topY = Math.max(topY, p.freePos.y + itemH + 0.003);
      pileCount += 1;
    }
  }

  const fallbackBcId = room.bookcases[0]?.id ?? 0;
  const newPlacements: RoomPlacement[] = [];
  for (const g of ordered) {
    const spec = g.boxFormat
      ? boxFormatSpec(g.boxFormat)
      : detectBoxFormat(g.platform, g.mediaType);
    const dims = realCaseDimensions3D(spec);
    const naturalJitter = ((pileCount % 3) - 1) * 0.045;
    newPlacements.push({
      uid: `desk-${g.id}-${Date.now().toString(36)}`,
      bookcase: fallbackBcId,
      shelf: 0,
      x: 0,
      z: 0,
      rotY: anchor.rotY + naturalJitter,
      flat: true,
      stackLevel: pileCount,
      freePos: { x: anchor.x, y: topY, z: anchor.z },
      source: "collection",
      gameId: g.id,
    });
    topY += dims.d + 0.003;
    pileCount += 1;
  }

  const addedIds = new Set(ordered.map((g) => g.id));
  const nextDismissed = (room.dismissedGameIds ?? []).filter((id) => !addedIds.has(id));

  return {
    ...room,
    placements: [...room.placements, ...newPlacements],
    dismissedGameIds: nextDismissed,
    deskAutoSyncReady: true,
  };
}

/**
 * Sincroniza itens recém-cadastrados da coleção pra pilha da mesa do PC,
 * respeitando sempre itens que o usuário removeu do quarto (dismissedGameIds)!
 */
export function syncUnplacedCollectionToPcDesk(
  room: RoomState,
  allGames: Game[],
): { room: RoomState; changed: boolean } {
  const placedIds = new Set(
    room.placements
      .filter((p) => p.source === "collection" && p.gameId != null)
      .map((p) => p.gameId!),
  );
  const dismissed = new Set(room.dismissedGameIds ?? []);

  // Primeira migração de quartos antigos: preserva jogos antigos que o usuário já havia tirado da estante,
  // mas já empilha na mesa todos os novos nichos (Filmes, Animes, Séries, Doramas, Livros/Mangás)!
  if (!room.deskAutoSyncReady) {
    const legacyDismissed = new Set(dismissed);
    const nonGamesToStack: Game[] = [];
    for (const g of allGames) {
      if (placedIds.has(g.id) || dismissed.has(g.id)) continue;
      if ((g.mediaType ?? "games") === "games") {
        legacyDismissed.add(g.id);
      } else {
        nonGamesToStack.push(g);
      }
    }
    const baseRoom: RoomState = {
      ...room,
      dismissedGameIds: [...legacyDismissed],
      deskAutoSyncReady: true,
    };
    const nextRoom =
      nonGamesToStack.length > 0
        ? appendCollectionItemsToPcDesk(baseRoom, nonGamesToStack, allGames)
        : baseRoom;
    return { room: nextRoom, changed: true };
  }

  const missing = allGames.filter((g) => !placedIds.has(g.id) && !dismissed.has(g.id));
  if (missing.length === 0) return { room, changed: false };
  return {
    room: appendCollectionItemsToPcDesk(room, missing, allGames),
    changed: true,
  };
}

export function loadRoomState(collectionGames: Game[]): RoomState {
  try {
    const raw = window.localStorage.getItem(ROOM_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<RoomState>;
      if (parsed && Array.isArray(parsed.placements)) {
        return normalizeRoomState(parsed, collectionGames);
      }
    }
  } catch {
    // Fallback pro seed abaixo
  }

  const initial = createSeededRoomState(collectionGames);
  if (collectionGames.length > 0) saveRoomState(initial);
  return initial;
}

export function saveRoomState(state: RoomState): void {
  try {
    window.localStorage.setItem(ROOM_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Quota ou modo privado
  }
}

export function createUid(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}
