// Persistência local (localStorage) do Meu Quarto 3D estilo BOXROOM:
// posicionamento livre contínuo (estante, prateleira, x, z, ângulo rotY,
// deitada/empilhada), estantes e prateleiras expansíveis, "Quero zerar" e LED.

import { boxFormatSpec, detectBoxFormat, realCaseDimensions3D } from "./boxFormats";
import type { BoxFormatKey, Game } from "./supabaseApi";

export const DEFAULT_SHELF_COUNT = 4;
export const MIN_SHELF_COUNT = 4;
export const MAX_SHELF_COUNT = 6;
export const MIN_BOOKCASE_COUNT = 1;
export const MAX_BOOKCASE_COUNT = 3;

/** Largura externa de cada módulo de estante e distância entre centros. */
export const BOOKCASE_W = 3.24;
export const BOOKCASE_STEP_X = 3.36;

/** Largura útil exata até encostar nas laterais internas de madeira (±1.565m). */
export const SHELF_INNER_HALF_W = 1.562;
export const SHELF_INNER_HALF_D = 0.178;

/**
 * Posição X do centro de cada estante no quarto:
 * - Estante 0 (principal): x = 0 (centro da parede)
 * - Estante 1 (2ª): x = +3.36 (lado direito)
 * - Estante 2 (3ª): x = -3.36 (lado esquerdo)
 */
export function getBookcaseCenterX(bookcaseIndex: number): number {
  if (bookcaseIndex === 1) return BOOKCASE_STEP_X;
  if (bookcaseIndex === 2) return -BOOKCASE_STEP_X;
  return 0;
}

export function getBookcaseLabel(bookcaseIndex: number): string {
  if (bookcaseIndex === 1) return "Estante 2 (Dir.)";
  if (bookcaseIndex === 2) return "Estante 3 (Esq.)";
  return "Estante 1";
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
  /** Qual estante do quarto (0 = Estante 1 centro, 1 = Estante 2 direita, 2 = Estante 3 esquerda). */
  bookcase?: number;
  /** Qual das prateleiras (0 = topo .. shelfCount-1 = base). */
  shelf: number;
  /** Posição horizontal livre ao longo da tábua local (-1.46 .. +1.46). */
  x: number;
  /** Profundidade livre na tábua (-0.14 .. +0.14). */
  z: number;
  /** Rotação livre no eixo Y em radianos (ex.: PI/2 lombada, 0 vitrine, 0.42 de lado). */
  rotY: number;
  /** Se true, a caixinha está deitada na tábua (pode ser empilhada!). */
  flat: boolean;
  /** Nível de empilhamento quando deitada (0 = tábua, 1 = em cima de outra, etc.). */
  stackLevel: number;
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
  /** Posição horizontal local na frente da tábua (-1.45 .. +1.45). */
  x: number;
  text: string;
  style: ShelfLabelStyle;
}

export type DividerStyle = "wood" | "acrylic" | "metal";

export interface ShelfDivider {
  id: string;
  bookcase: number;
  shelf: number;
  /** Posição horizontal local na tábua (-1.50 .. +1.50). */
  x: number;
  style: DividerStyle;
}

export type RoomWallId = "back" | "front" | "left" | "right";
export type PosterSizeKey = "small" | "medium" | "large" | "wide";

export interface WallPoster {
  id: string;
  wall: RoomWallId;
  /** Coordenada horizontal ao longo da parede (em metros, centro = 0). */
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

export type MobileQualityMode = "auto" | "low" | "medium" | "high";

export interface RoomState {
  placements: RoomPlacement[];
  wishlist: WishlistGame[];
  led: RoomLedKey;
  ledOn: boolean;
  bookcaseCount: number;
  shelfCount: number;
  shelfLabels: ShelfLabel[];
  shelfDividers: ShelfDivider[];
  wallPosters: WallPoster[];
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
      // Lombada esquerda virada pra frente (+Z): gira +90° (Math.PI / 2)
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

export function loadRoomState(collectionGames: Game[]): RoomState {
  try {
    const raw = window.localStorage.getItem(ROOM_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<RoomState>;
      if (parsed && Array.isArray(parsed.placements)) {
        const bookcaseCount = Math.max(
          MIN_BOOKCASE_COUNT,
          Math.min(MAX_BOOKCASE_COUNT, parsed.bookcaseCount ?? 1),
        );
        const shelfCount = Math.max(
          MIN_SHELF_COUNT,
          Math.min(MAX_SHELF_COUNT, parsed.shelfCount ?? DEFAULT_SHELF_COUNT),
        );
        return {
          placements: parsed.placements.map((p) => ({
            ...p,
            bookcase: Math.max(0, Math.min(bookcaseCount - 1, p.bookcase ?? 0)),
            shelf: Math.max(0, Math.min(shelfCount - 1, p.shelf ?? 0)),
          })),
          wishlist: Array.isArray(parsed.wishlist) ? parsed.wishlist : [],
          led: parsed.led ?? "amber",
          ledOn: parsed.ledOn ?? true,
          bookcaseCount,
          shelfCount,
          shelfLabels: Array.isArray(parsed.shelfLabels) ? parsed.shelfLabels : [],
          shelfDividers: Array.isArray(parsed.shelfDividers) ? parsed.shelfDividers : [],
          wallPosters: Array.isArray(parsed.wallPosters) ? parsed.wallPosters : [],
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
          mobileQuality:
            parsed.mobileQuality === "low" ||
            parsed.mobileQuality === "medium" ||
            parsed.mobileQuality === "high"
              ? parsed.mobileQuality
              : "auto",
          seeded: true,
        };
      }
    }
  } catch {
    // Fallback pro seed abaixo
  }

  // Composição inicial limpa e SEM nenhuma sobreposição, usando as dimensões
  // reais de cada console: fileira coladinha de lombadas à esquerda na P1 +
  // destaques espaçados à direita + pilha limpa na P2!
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

  const initial: RoomState = {
    placements: seeded,
    wishlist: [],
    led: "amber",
    ledOn: true,
    bookcaseCount: 1,
    shelfCount: DEFAULT_SHELF_COUNT,
    shelfLabels: [],
    shelfDividers: [],
    wallPosters: [],
    roomBrightness: 65,
    ledBrightness: 80,
    pcWallpaperUrl: null,
    pcGlowColor: "#38bdf8",
    pcShowTaskbar: true,
    mobileQuality: "auto",
    seeded: true,
  };
  if (sample.length > 0) saveRoomState(initial);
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
