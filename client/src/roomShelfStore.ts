// Persistência local (localStorage) do Meu Quarto 3D estilo BOXROOM:
// estantes livres em qualquer lugar do quarto (inclusive no meio!) com estilos
// personalizáveis e largura esticável, caixinhas 3D, pôsteres (inclusive atrás da porta),
// e Action Figures 3D colecionáveis (com Agumon na mesa do PC!).

import { boxFormatSpec, detectBoxFormat, realCaseDimensions3D } from "./boxFormats";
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

export type MovableFurnitureId = "bed" | "nightstand" | "desk" | "chair" | "wardrobe" | "mirror";

export interface FurnitureTransform {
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
};

export function createDefaultFurnitureLayout(): RoomFurnitureLayout {
  return {
    bed: { ...FURNITURE_SPECS.bed.defaultPos },
    nightstand: { ...FURNITURE_SPECS.nightstand.defaultPos },
    desk: { ...FURNITURE_SPECS.desk.defaultPos },
    chair: { ...FURNITURE_SPECS.chair.defaultPos },
    wardrobe: { ...FURNITURE_SPECS.wardrobe.defaultPos },
    mirror: { ...FURNITURE_SPECS.mirror.defaultPos },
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

export interface WishlistGame {
  id: string;
  title: string;
  platform: string;
  boxFormat: BoxFormatKey;
  coverUrl: string | null;
  backCoverUrl: string | null;
  discCount?: number;
  discLabels?: string[];
  discArtUrls?: string[];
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
  /** Posição horizontal local na frente da tábua. */
  x: number;
  text: string;
  style: ShelfLabelStyle;
}

export type DividerStyle = "wood" | "acrylic" | "metal";

export interface ShelfDivider {
  id: string;
  bookcase: number;
  shelf: number;
  /** Posição horizontal local na tábua. */
  x: number;
  style: DividerStyle;
}

export type RoomWallId = "back" | "front" | "left" | "right" | "door";
export type PosterSizeKey = "small" | "medium" | "large" | "wide";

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
  framed: boolean;
  lit: boolean;
  lightColor: string;
}

export const POSTER_SIZES: Record<PosterSizeKey, { label: string; w: number; h: number }> = {
  small: { label: "Pequeno", w: 0.56, h: 0.78 },
  medium: { label: "Médio", w: 0.84, h: 1.16 },
  large: { label: "Grande", w: 1.16, h: 1.58 },
  wide: { label: "Paisagem", w: 1.48, h: 0.86 },
};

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
  parts?: ActionFigurePart3D[];
}

export function createDefaultAgumonFigure(): ActionFigureItem {
  return {
    id: "fig-agumon-default",
    name: "Agumon (Digimon)",
    plaqueText: "AGUMON",
    preset: "agumon",
    imageUrl: null,
    baseColor: "#141720",
    accentColor: "#f59e0b",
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
  | "wood-slats"
  | "hex-cyber"
  | "starry-night"
  | "concrete-loft"
  | "cream-cozy"
  | "custom";

export interface RoomWallStyleSpec {
  key: RoomWallStyleKey;
  label: string;
  swatch: string;
  accent: string;
}

export const ROOM_WALL_STYLES: RoomWallStyleSpec[] = [
  { key: "dark-slate", label: "Escuro gamer", swatch: "#15131f", accent: "#252038" },
  { key: "brick-dark", label: "Tijolinho loft", swatch: "#261b1c", accent: "#422b2b" },
  { key: "wood-slats", label: "Ripado madeira", swatch: "#3d2616", accent: "#6e472a" },
  { key: "hex-cyber", label: "Hexágono cyber", swatch: "#10192b", accent: "#22d3ee" },
  { key: "starry-night", label: "Noite estrelada", swatch: "#0c1228", accent: "#818cf8" },
  { key: "concrete-loft", label: "Cimento queimado", swatch: "#353944", accent: "#525866" },
  { key: "cream-cozy", label: "Off-white clean", swatch: "#dcd6ca", accent: "#bfb6a4" },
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

export type MobileQualityMode = "auto" | "low" | "medium" | "high";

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
  /** Prateleiras avulsas flutuantes presas direto nas paredes! */
  wallShelves: WallShelfItem[];
  /** Adesivos personalizados colados nas estantes! */
  shelfStickers: ShelfSticker[];
  /** Brilho geral da iluminação do quarto (0 .. 100). */
  roomBrightness: number;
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
      }));
    } else {
      bookcases = Array.from({ length: legacyBcCount }, (_, i) =>
        defaultBookcaseUnit(i, legacyShelfCount),
      );
    }

    const bcMap = new Map(bookcases.map((b) => [b.id, b]));
    const fallbackBcId = bookcases[0]?.id ?? 0;

    const actionFigures: ActionFigureItem[] = Array.isArray(parsed.actionFigures)
      ? parsed.actionFigures
      : [createDefaultAgumonFigure()];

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
          ? { x: rawFurn.desk.x, z: rawFurn.desk.z, rotY: Number.isFinite(rawFurn.desk.rotY) ? rawFurn.desk.rotY : 0 }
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
          ROOM_WALL_STYLES.some((s) => s.key === parsed.roomWallStyle))
          ? parsed.roomWallStyle
          : "dark-slate",
      roomWallCustomUrl:
        typeof parsed.roomWallCustomUrl === "string" ? parsed.roomWallCustomUrl : null,
      wallShelves: Array.isArray(parsed.wallShelves) ? parsed.wallShelves : [],
      shelfStickers: Array.isArray(parsed.shelfStickers) ? parsed.shelfStickers : [],
      roomBrightness:
        typeof parsed.roomBrightness === "number"
          ? Math.max(0, Math.min(100, parsed.roomBrightness))
          : 65,
      ledBrightness:
        typeof parsed.ledBrightness === "number"
          ? Math.max(0, Math.min(100, parsed.ledBrightness))
          : 80,
      pcWallpaperUrl: typeof parsed.pcWallpaperUrl === "string" ? parsed.pcWallpaperUrl : null,
      pcGlowColor: typeof parsed.pcGlowColor === "string" ? parsed.pcGlowColor : "#38bdf8",
      pcShowTaskbar: parsed.pcShowTaskbar ?? true,
      mobileQuality: localMobileQuality ?? parsedQuality,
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
    wallShelves: [],
    shelfStickers: [],
    roomBrightness: 65,
    ledBrightness: 80,
    pcWallpaperUrl: null,
    pcGlowColor: "#38bdf8",
    pcShowTaskbar: true,
    mobileQuality: "auto",
    seeded: true,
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
