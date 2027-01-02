/**
 * Motor 3D Three.js do "Meu Quarto 3D" (inspiração BOXROOM):
 * - Quarto gamer 3D completo (4 paredes, teto, janela com luar, piso de madeira,
 *   tapete, mesa com setup e estantes de madeira escura com fitas LED reais).
 * - Câmera em primeira pessoa TOTALMENTE LIVRE: anda pelo quarto todo (WASD/setas),
 *   olha 360° e pra cima/baixo livremente (arraste no fundo ou botão direito),
 *   e sobe/desce a altura dos olhos pra inspecionar da base ao topo da estante.
 * - Estantes e prateleiras expansíveis (1 a 3 estantes, 4 a 6 prateleiras).
 * - Texturas HD com filtragem anisotrópica máxima pra lombadas e capas nítidas
 *   tanto de perto quanto à distância.
 * - Caixinhas nas proporções reais de cada console, mídias ópticas bem fininhas
 *   (~1,6mm) e trava central oculta quando a caixinha está fechada.
 */

import * as THREE from "three";
import {
  cancelAnimatedGifOwner,
  cancelAnimatedGifPrefix,
  clearAllAnimatedGifs,
  loadImageOrAnimatedGif,
  tickAllAnimatedGifs,
  type DrawableImageSource,
} from "./animatedGif3d";
import { buildActionFigureGroup } from "./actionFigures3d";
import { api } from "./api";
import { realCaseDimensions3D, type BoxFormatSpec } from "./boxFormats";
import { buildThreePhysicalMediaGroup, physicalMediaInfo } from "./media3d";
import { loadMediaOverride } from "./mediaConfig";
import {
  fetchReadingInteriorContent,
  type ReadingInteriorContent,
} from "./mediaSearchClient";
import { buildRemoteAvatar3D, type RemoteAvatar3DHandle } from "./roomAvatar3d";
import {
  buildCinemaComplex3D,
  CINEMA_DOOR_HALF_W,
  CINEMA_DOOR_X,
  CINEMA_END_Z,
  CINEMA_SCREEN_H,
  CINEMA_SCREEN_W,
  CINEMA_SCREEN_Z,
  CORRIDOR_END_Z,
  CORRIDOR_MID_Z,
  CORRIDOR_NORTH_FACE_Z,
  CORRIDOR_SOUTH_FACE_Z,
  CORRIDOR_START_Z,
  type CinemaComplex3DHandle,
  type CinemaSeatSpec,
} from "./roomCinema3d";
import {
  buildBedsidePhone3D,
  buildGiftBox3D,
  buildGoalsPlaque3D,
  buildInteractiveGuideBook3D,
  buildMirror3D,
  buildPlushComforter3D,
  buildPlushPillow3D,
  buildPlushShagRug3D,
  buildRiseGamingChair3D,
  buildRoundedDeskPeripherals3D,
  buildWardrobe3D,
  createRoomFloorTexture,
  createRoomWallTexture,
  createStickerCanvasTexture,
  type BedsidePhone3DHandle,
  type GoalsPlaque3DHandle,
  type GuideBook3DHandle,
  type PlushComforter3DHandle,
  type PlushRug3DHandle,
} from "./roomFurniture3d";
import { buildShopFurniture3D } from "./shopFurniture3d";
import { createDefaultGoalsPlaque, type GoalsPlaqueTransform } from "./roomEconomy";
import type { RemoteRoomPeer } from "./roomMultiplayer";
import {
  BOOKCASE_D,
  checkBookcaseCollision,
  checkRoomItemCollision,
  createDefaultFurnitureLayout,
  DEFAULT_SHELF_COUNT,
  defaultBookcaseUnit,
  FURNITURE_SPECS,
  getBookcaseHeight,
  getBookcaseInnerHalfW,
  getPosterDimensions,
  getShelfTopYs,
  ROOM_LEDS,
  SHELF_INNER_HALF_D,
  type ActionFigureItem,
  type BedBlanketStyleKey,
  type BedsideMusicState,
  type BookcaseStyleKey,
  type BookcaseUnit,
  type MobileQualityMode,
  type MovableFurnitureId,
  type RoomFurnitureLayout,
  type RoomFloorStyleKey,
  type RoomLedKey,
  type RoomPlacement,
  type RoomWallId,
  type RoomWallStyleKey,
  type RugStyleKey,
  type ShelfDivider,
  type ShelfLabel,
  type ShelfSticker,
  type ShopFurnitureItem,
  type ShopFurnitureKind,
  type WallPoster,
  type WallShelfItem,
} from "./roomShelfStore";

export interface SceneItemData {
  uid: string;
  title: string;
  platform: string | null;
  spec: BoxFormatSpec;
  coverUrl: string | null;
  backCoverUrl: string | null;
  badge: string;
  badgeColor: string;
  /** Selinho de canto em vermelho na capa (ex.: "QUERO JOGAR", "QUERO ASSISTIR", "QUERO LER") para itens da Wishlist! */
  wishlistSealLabel?: string | null;
  collectionGameId?: number;
  discCount?: number;
  discLabels?: string[];
  discArtUrls?: string[];
  readingAuthor?: string | null;
  readingGenre?: string | null;
  readingExcerpt?: string | null;
  placement: RoomPlacement;
}

export interface RoomHoverInfo {
  uid: string;
  title: string;
  platform: string | null;
  badge: string;
  badgeColor: string;
  bookcase: number;
  shelf: number;
  screenX: number;
  screenY: number;
}

export interface RoomEditableHover {
  kind:
    | "shelf-front"
    | "shelf-top"
    | "wall"
    | "door"
    | "pc"
    | "label"
    | "divider"
    | "poster"
    | "figure"
    | "book"
    | "phone"
    | "cinema-seat"
    | "cinema-screen"
    | "cinema-door"
    | "light-switch"
    | "bookcase-frame"
    | "floor"
    | "furniture";
  label: string;
  screenX: number;
  screenY: number;
}

export interface RoomSceneCallbacks {
  onHover?: (info: RoomHoverInfo | null) => void;
  onEditableHover?: (info: RoomEditableHover | null) => void;
  onInspectStart?: (uid: string) => void;
  onPlacementCommit?: (
    uid: string,
    next: {
      bookcase: number;
      shelf: number;
      x: number;
      z: number;
      rotY: number;
      flat: boolean;
      stackLevel: number;
      freePos?: { x: number; y: number; z: number } | null;
    },
  ) => void;
  onPlaceNewAt?: (target: {
    bookcase: number;
    shelf: number;
    x: number;
    z: number;
    stackLevel: number;
  }) => void;
  onPlaceBookcaseAt?: (target: { x: number; z: number; rotY: number }) => void;
  onBookcaseCollisionFeedback?: (reason: string | null) => void;
  onActionFigureClick?: (figureId: string) => void;
  onActionFigureMove?: (
    figureId: string,
    next: { x: number; y: number; z: number; rotY: number },
  ) => void;
  onPlaceFigureAt?: (target: { x: number; y: number; z: number; rotY: number }) => void;
  onMediaPulledChange?: (pulled: boolean, discIndex: number) => void;
  onShelfClick?: (hit: {
    bookcase: number;
    shelf: number;
    x: number;
    surface: "front" | "top";
  }) => void;
  onBookcaseClick?: (bookcaseId: number) => void;
  onLightSwitchClick?: (zone: "room" | "corridor" | "cinema") => void;
  onLabelClick?: (labelId: string) => void;
  onLabelMove?: (
    labelId: string,
    next: { bookcase: number; shelf: number; x: number; wallShelfId?: string | null },
  ) => void;
  onLabelResize?: (labelId: string, customW: number) => void;
  onDividerClick?: (dividerId: string) => void;
  onDividerMove?: (dividerId: string, x: number) => void;
  onWallClick?: (hit: {
    wall: RoomWallId;
    u: number;
    y: number;
    screenX: number;
    screenY: number;
  }) => void;
  onPlacePosterAt?: (hit: { wall: RoomWallId; u: number; y: number }) => void;
  onFloorClick?: (zone: "room" | "corridor" | "cinema") => void;
  onElevatorPanelChange?: (inside: boolean) => void;
  onCorridorDoorbellClick?: () => void;
  onPeepholeChange?: (active: boolean) => void;
  onLockedCinemaDoorClick?: () => void;
  onPlaceStickerAt?: (target: {
    freePos: { x: number; y: number; z: number };
    freeNormal: { x: number; y: number; z: number };
  }) => void;
  onStickerResize?: (stickerId: string, size: number) => void;
  onRugResize?: (next: { scaleX: number; scaleZ: number }) => void;
  onShopFurnitureClick?: (id: string) => void;
  onPlaceShopFurnitureAt?: (target: {
    kind: ShopFurnitureKind;
    movingId?: string;
    x: number;
    z: number;
    rotY: number;
  }) => void;
  onPosterClick?: (posterId: string) => void;
  onPosterMove?: (posterId: string, next: { wall: RoomWallId; u: number; y: number }) => void;
  onPosterResize?: (posterId: string, next: { customW: number; customH: number }) => void;
  onPcScreenClick?: () => void;
  onBedsidePhoneClick?: () => void;
  onWindowClick?: (hit: { screenX: number; screenY: number }) => void;
  onCinemaScreenClick?: () => void;
  onSeatChange?: (seat: CinemaSeatSpec | null) => void;
  onZoneChange?: (zone: "bedroom" | "corridor" | "cinema") => void;
  onGuideBookClick?: () => void;
  onFurnitureClick?: (id: MovableFurnitureId) => void;
  onPlaceFurnitureAt?: (target: {
    id: MovableFurnitureId;
    x: number;
    z: number;
    rotY: number;
  }) => void;
  onFurnitureCollisionFeedback?: (reason: string | null) => void;
  onTourBeaconScreenPos?: (pos: { x: number; y: number; visible: boolean } | null) => void;
  onGiftBoxClick?: (giftId: string) => void;
  onWallShelfClick?: (shelfId: string) => void;
  onWallShelfMove?: (
    shelfId: string,
    next: { wall: Exclude<RoomWallId, "door">; u: number; y: number },
  ) => void;
  onStickerClick?: (stickerId: string) => void;
  onStickerMove?: (
    stickerId: string,
    next: {
      freePos?: { x: number; y: number; z: number } | null;
      freeNormal?: { x: number; y: number; z: number } | null;
      wall: RoomWallId | null;
      bookcase: number;
      face: ShelfSticker["face"];
      u: number;
      y: number;
    },
  ) => void;
  onWardrobeClick?: () => void;
  onMirrorClick?: () => void;
  onGoalsPlaqueClick?: () => void;
  onGoalsPlaqueMove?: (next: GoalsPlaqueTransform) => void;
  onRemotePeerClick?: (userId: string) => void;
  onLocalPoseTick?: (pose: {
    x: number;
    y: number;
    z: number;
    yaw: number;
    pitch: number;
    seated?: boolean;
  }) => void;
  onQualityTierChange?: (tier: "low" | "medium" | "high") => void;
}

type MobileTier = "low" | "medium" | "high";

function detectInitialMobileTier(renderer: THREE.WebGLRenderer): MobileTier {
  try {
    const cores = navigator.hardwareConcurrency || 4;
    const mem = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 0;
    const gl = renderer.getContext();
    const dbg = gl.getExtension("WEBGL_debug_renderer_info");
    const gpu = (
      dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || "") : ""
    ).toLowerCase();

    const isLowGpu =
      /mali-g5[0-7]|mali-t|adreno \(tm\) [45]|adreno \(tm\) 61\d|adreno \(tm\) 62\d|powervr|swiftshader/.test(
        gpu,
      );
    const isHighGpu =
      /apple gpu|adreno \(tm\) [78]\d\d|immortalis|xclipse|mali-g71\d|mali-g72\d/.test(gpu);

    if (isLowGpu || cores <= 4 || (mem > 0 && mem <= 3)) return "low";
    if (isHighGpu && cores >= 6 && (mem === 0 || mem >= 6)) return "high";
    return "medium";
  } catch {
    return "medium";
  }
}

const PLANK_THICK = 0.04;
const SIDE_THICK = 0.055;

// Cursores personalizados (Rolo de tinta pro chão · Martelinho pra parede!)
const PAINT_ROLLER_CURSOR =
  `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='32' height='32' viewBox='0 0 32 32'%3E%3Crect x='3' y='3' width='18' height='8' rx='3' fill='%23ffb627' stroke='%23141a38' stroke-width='2'/%3E%3Cpath d='M21 7h4v6H14v5' fill='none' stroke='%23cbd5e1' stroke-width='2.4' stroke-linecap='round' stroke-linejoin='round'/%3E%3Crect x='11' y='18' width='6' height='11' rx='2.5' fill='%2338bdf8' stroke='%23141a38' stroke-width='1.8'/%3E%3C/svg%3E") 6 6, pointer`;
const HAMMER_CURSOR =
  `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='32' height='32' viewBox='0 0 32 32'%3E%3Cpath d='M6 12l6-6 9 4-3 3-3-1-5 5z' fill='%23e2e8f0' stroke='%23141a38' stroke-width='2' stroke-linejoin='round'/%3E%3Cpath d='M13 13l12 12' stroke='%23d97706' stroke-width='4.2' stroke-linecap='round'/%3E%3Cpath d='M13 13l12 12' stroke='%23fbbf24' stroke-width='1.6' stroke-linecap='round'/%3E%3C/svg%3E") 6 6, pointer`;

// Dimensões internas do quarto 3D completo (em metros virtuais)
const ROOM_HALF_W = 5.65;
const ROOM_BACK_Z = -BOOKCASE_D / 2 - 0.06;
const ROOM_FRONT_Z = 6.2;
const ROOM_CEIL_Y = 3.25;
const FLOOR_Y = -0.06;
const ROOM_CENTER_Z = (ROOM_BACK_Z + ROOM_FRONT_Z) / 2;
const DOOR_CENTER_X = 2.55;
const DOOR_FACE_Z = ROOM_FRONT_Z - 0.072;

function bookcaseLocalToWorld(
  bc: Pick<BookcaseUnit, "x" | "z" | "rotY">,
  localX: number,
  y: number,
  localZ: number,
): THREE.Vector3 {
  const c = Math.cos(bc.rotY);
  const s = Math.sin(bc.rotY);
  return new THREE.Vector3(
    bc.x + localX * c + localZ * s,
    y,
    bc.z - localX * s + localZ * c,
  );
}

function worldToBookcaseLocal(
  bc: Pick<BookcaseUnit, "x" | "z" | "rotY">,
  worldPt: THREE.Vector3,
): { localX: number; y: number; localZ: number } {
  const dx = worldPt.x - bc.x;
  const dz = worldPt.z - bc.z;
  const c = Math.cos(bc.rotY);
  const s = Math.sin(bc.rotY);
  return {
    localX: dx * c - dz * s,
    y: worldPt.y,
    localZ: dx * s + dz * c,
  };
}

const CINEMA_MID_Z = (CORRIDOR_END_Z + CINEMA_END_Z) / 2;

function wallCoordsToWorld(
  wall: RoomWallId,
  u: number,
  y: number,
  offset: number,
): { pos: THREE.Vector3; rotY: number; rotX?: number } {
  switch (wall) {
    case "back":
      return { pos: new THREE.Vector3(u, y, ROOM_BACK_Z + offset), rotY: 0 };
    case "front":
      return { pos: new THREE.Vector3(-u, y, ROOM_FRONT_Z - offset), rotY: Math.PI };
    case "left":
      return { pos: new THREE.Vector3(-ROOM_HALF_W + offset, y, ROOM_CENTER_Z - u), rotY: Math.PI / 2 };
    case "right":
      return { pos: new THREE.Vector3(ROOM_HALF_W - offset, y, ROOM_CENTER_Z + u), rotY: -Math.PI / 2 };
    case "door":
      return { pos: new THREE.Vector3(DOOR_CENTER_X - u, y, DOOR_FACE_Z - offset), rotY: Math.PI };
    case "corridor-north":
      return { pos: new THREE.Vector3(u, y, CORRIDOR_NORTH_FACE_Z + offset), rotY: 0 };
    case "corridor-south":
      return { pos: new THREE.Vector3(-u, y, CORRIDOR_SOUTH_FACE_Z - offset), rotY: Math.PI };
    case "corridor-left":
      return { pos: new THREE.Vector3(-ROOM_HALF_W + offset, y, CORRIDOR_MID_Z - u), rotY: Math.PI / 2 };
    case "corridor-right":
      return { pos: new THREE.Vector3(ROOM_HALF_W - offset, y, CORRIDOR_MID_Z + u), rotY: -Math.PI / 2 };
    case "cinema-left":
      return { pos: new THREE.Vector3(-ROOM_HALF_W + offset, y, CINEMA_MID_Z - u), rotY: Math.PI / 2 };
    case "cinema-right":
      return { pos: new THREE.Vector3(ROOM_HALF_W - offset, y, CINEMA_MID_Z + u), rotY: -Math.PI / 2 };
    case "cinema-front":
      return { pos: new THREE.Vector3(u, y, CORRIDOR_END_Z + 0.065 + offset), rotY: 0 };
    case "cinema-back":
      return { pos: new THREE.Vector3(-u, y, CINEMA_END_Z - offset), rotY: Math.PI };
    case "ceiling-room":
      return { pos: new THREE.Vector3(u, ROOM_CEIL_Y - offset, y), rotY: 0, rotX: Math.PI / 2 };
    case "ceiling-corridor":
      return { pos: new THREE.Vector3(u, FLOOR_Y + 3.2 - offset, y), rotY: 0, rotX: Math.PI / 2 };
    case "ceiling-cinema":
      return { pos: new THREE.Vector3(u, FLOOR_Y + 3.65 - offset, y), rotY: 0, rotX: Math.PI / 2 };
  }
}

function worldPointToWallCoords(wall: RoomWallId, pt: THREE.Vector3): { u: number; y: number } {
  if (wall === "door") {
    return {
      u: Math.max(-0.18, Math.min(0.18, DOOR_CENTER_X - pt.x)),
      y: Math.max(0.55, Math.min(1.68, pt.y)),
    };
  }
  const halfW = ROOM_HALF_W - 0.55;
  if (wall === "ceiling-room") {
    return {
      u: Math.max(-halfW, Math.min(halfW, pt.x)),
      y: Math.max(ROOM_BACK_Z + 0.45, Math.min(ROOM_FRONT_Z - 0.45, pt.z)),
    };
  }
  if (wall === "ceiling-corridor") {
    return {
      u: Math.max(-halfW, Math.min(halfW, pt.x)),
      y: Math.max(CORRIDOR_START_Z + 0.3, Math.min(CORRIDOR_END_Z - 0.3, pt.z)),
    };
  }
  if (wall === "ceiling-cinema") {
    return {
      u: Math.max(-halfW, Math.min(halfW, pt.x)),
      y: Math.max(CORRIDOR_END_Z + 0.55, Math.min(CINEMA_END_Z - 0.55, pt.z)),
    };
  }
  const maxY = wall.startsWith("cinema-") ? FLOOR_Y + 3.2 : ROOM_CEIL_Y - 0.55;
  const y = Math.max(0.65, Math.min(maxY, pt.y));
  const halfD = (ROOM_FRONT_Z - ROOM_BACK_Z) / 2 - 0.55;
  const halfCorrD = (CORRIDOR_END_Z - CORRIDOR_START_Z) / 2 - 0.35;
  const halfCinD = (CINEMA_END_Z - CORRIDOR_END_Z) / 2 - 0.55;
  switch (wall) {
    case "back":
      return { u: Math.max(-halfW, Math.min(halfW, pt.x)), y };
    case "front":
      return { u: Math.max(-halfW, Math.min(halfW, -pt.x)), y };
    case "left":
      return { u: Math.max(-halfD, Math.min(halfD, ROOM_CENTER_Z - pt.z)), y };
    case "right":
      return { u: Math.max(-halfD, Math.min(halfD, pt.z - ROOM_CENTER_Z)), y };
    case "corridor-north":
      return { u: Math.max(-halfW, Math.min(halfW, pt.x)), y };
    case "corridor-south":
      return { u: Math.max(-halfW, Math.min(halfW, -pt.x)), y };
    case "corridor-left":
      return { u: Math.max(-halfCorrD, Math.min(halfCorrD, CORRIDOR_MID_Z - pt.z)), y };
    case "corridor-right":
      return { u: Math.max(-halfCorrD, Math.min(halfCorrD, pt.z - CORRIDOR_MID_Z)), y };
    case "cinema-left":
      return { u: Math.max(-halfCinD, Math.min(halfCinD, CINEMA_MID_Z - pt.z)), y };
    case "cinema-right":
      return { u: Math.max(-halfCinD, Math.min(halfCinD, pt.z - CINEMA_MID_Z)), y };
    case "cinema-front":
      return { u: Math.max(-halfW, Math.min(halfW, pt.x)), y };
    case "cinema-back":
      return { u: Math.max(-halfW, Math.min(halfW, -pt.x)), y };
  }
}

function createShelfLabelTexture(
  label: ShelfLabel,
  maxAniso: number,
  plateW = 0.56,
  plateH = 0.035,
): THREE.CanvasTexture {
  const aspect = Math.max(4, Math.min(48, plateW / Math.max(0.015, plateH)));
  const H = 128;
  const W = Math.max(512, Math.min(2048, Math.round(H * aspect)));
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const ctx = c.getContext("2d")!;

  const palettes: Record<
    ShelfLabel["style"],
    { bg: string; border: string; fg: string; glow?: string }
  > = {
    gold: { bg: "#1c130b", border: "#f5b83b", fg: "#ffd875" },
    white: { bg: "#f4f6fb", border: "#cbd5e1", fg: "#0f172a" },
    "neon-cyan": { bg: "#081721", border: "#22d3ee", fg: "#67e8f9", glow: "#22d3ee" },
    "neon-blue": { bg: "#0a1638", border: "#3b82f6", fg: "#93c5fd", glow: "#3b82f6" },
    "neon-rose": { bg: "#240a16", border: "#fb7185", fg: "#fda4af", glow: "#fb7185" },
    wood: { bg: "#311c10", border: "#6e4628", fg: "#f3d5a5" },
  };
  const pal = palettes[label.style] ?? palettes.gold;

  ctx.fillStyle = pal.bg;
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = pal.border;
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, W - 16, H - 16);

  // Parafusinhos sutis nos cantos (plaquinha colecionador!)
  ctx.fillStyle = pal.border;
  for (const sx of [30, W - 30]) {
    ctx.beginPath();
    ctx.arc(sx, H / 2, 7, 0, Math.PI * 2);
    ctx.fill();
  }

  const text = label.text.trim() || "Prateleira";
  let fz = 66;
  ctx.font = `900 ${fz}px "Segoe UI", system-ui, sans-serif`;
  while (ctx.measureText(text).width > W - 120 && fz > 28) {
    fz -= 2;
    ctx.font = `900 ${fz}px "Segoe UI", system-ui, sans-serif`;
  }
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  if (pal.glow) {
    ctx.shadowColor = pal.glow;
    ctx.shadowBlur = 16;
  }
  ctx.fillStyle = pal.fg;
  ctx.fillText(text, W / 2, H / 2 + 2);

  const tex = new THREE.CanvasTexture(c);
  configureSharpTexture(tex, maxAniso);
  return tex;
}

/** Resolve a homografia CSS matrix3d que cola exatamente um retângulo HTML (0..w, 0..h) nos 4 cantos 2D da tela do monitor 3D! */
function computeMatrix3dFromQuad(
  w: number,
  h: number,
  p0: { x: number; y: number },
  p1: { x: number; y: number },
  p2: { x: number; y: number },
  p3: { x: number; y: number },
): string | null {
  const src: Array<[number, number]> = [
    [0, 0],
    [w, 0],
    [0, h],
    [w, h],
  ];
  const dst: Array<[number, number]> = [
    [p0.x, p0.y],
    [p1.x, p1.y],
    [p2.x, p2.y],
    [p3.x, p3.y],
  ];
  const M: number[][] = [];
  const rhs: number[] = [];
  for (let i = 0; i < 4; i++) {
    const [sx, sy] = src[i]!;
    const [dx, dy] = dst[i]!;
    M.push([sx, sy, 1, 0, 0, 0, -dx * sx, -dx * sy]);
    rhs.push(dx);
    M.push([0, 0, 0, sx, sy, 1, -dy * sx, -dy * sy]);
    rhs.push(dy);
  }
  const n = 8;
  for (let col = 0; col < n; col++) {
    let pivot = col;
    let maxVal = Math.abs(M[col]![col]!);
    for (let r = col + 1; r < n; r++) {
      const v = Math.abs(M[r]![col]!);
      if (v > maxVal) {
        maxVal = v;
        pivot = r;
      }
    }
    if (maxVal < 1e-9) return null;
    if (pivot !== col) {
      [M[col], M[pivot]] = [M[pivot]!, M[col]!];
      [rhs[col], rhs[pivot]] = [rhs[pivot]!, rhs[col]!];
    }
    const diag = M[col]![col]!;
    for (let c = col; c < n; c++) M[col]![c]! /= diag;
    rhs[col]! /= diag;
    for (let r = 0; r < n; r++) {
      if (r === col) continue;
      const factor = M[r]![col]!;
      if (Math.abs(factor) < 1e-12) continue;
      for (let c = col; c < n; c++) M[r]![c]! -= factor * M[col]![c]!;
      rhs[r]! -= factor * rhs[col]!;
    }
  }
  const [a, b, c, d, e, f, g, hh] = rhs;
  if (rhs.some((v) => !Number.isFinite(v))) return null;
  return `matrix3d(${a!.toFixed(6)},${d!.toFixed(6)},0,${g!.toFixed(8)},${b!.toFixed(6)},${e!.toFixed(6)},0,${hh!.toFixed(8)},0,0,1,0,${c!.toFixed(3)},${f!.toFixed(3)},0,1)`;
}

function sourceDims(src: DrawableImageSource | null): { w: number; h: number } {
  if (!src) return { w: 0, h: 0 };
  if (src instanceof HTMLImageElement) {
    return { w: src.naturalWidth || src.width, h: src.naturalHeight || src.height };
  }
  return { w: src.width, h: src.height };
}

function drawPosterCanvas(
  canvas: HTMLCanvasElement,
  poster: WallPoster,
  img: DrawableImageSource | null,
  isMobile = false,
) {
  const sz = getPosterDimensions(poster);
  const ratio = sz.h / Math.max(0.2, sz.w);
  const maxEdge = isMobile ? 1280 : 1920;
  let W: number;
  let H: number;
  if (ratio >= 1) {
    H = maxEdge;
    W = Math.max(512, Math.round(H / ratio));
  } else {
    W = maxEdge;
    H = Math.max(512, Math.round(W * ratio));
  }
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";

  const srcSz = sourceDims(img);
  if (img && srcSz.w > 0) {
    const sc = Math.max(W / srcSz.w, H / srcSz.h);
    const dw = srcSz.w * sc;
    const dh = srcSz.h * sc;
    ctx.drawImage(img, (W - dw) / 2, (H - dh) / 2, dw, dh);
    return;
  }

  // Arte de pôster estilizada gerada em alta resolução quando sem foto externa
  const hue = hueOf(poster.title || "Games");
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, `hsl(${hue}, 64%, 22%)`);
  bg.addColorStop(0.55, `hsl(${(hue + 40) % 360}, 60%, 12%)`);
  bg.addColorStop(1, "#090b14");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Halo geométrico retrô gamer
  const rad = ctx.createRadialGradient(W / 2, H * 0.42, 20, W / 2, H * 0.42, W * 0.46);
  rad.addColorStop(0, poster.lightColor || "#ffb627");
  rad.addColorStop(0.55, "rgba(255,255,255,0.06)");
  rad.addColorStop(1, "rgba(0,0,0,0)");
  ctx.globalAlpha = 0.45;
  ctx.fillStyle = rad;
  ctx.fillRect(0, 0, W, H);
  ctx.globalAlpha = 1;

  ctx.strokeStyle = "rgba(255,255,255,0.35)";
  ctx.lineWidth = 8;
  ctx.strokeRect(28, 28, W - 56, H - 56);

  ctx.fillStyle = "#ffffff";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const words = (poster.title || "GAME POSTER").toUpperCase().split(/\s+/);
  const lines: string[] = [];
  let curr = "";
  for (const w of words) {
    if ((curr + " " + w).trim().length > 13 && curr) {
      lines.push(curr);
      curr = w;
    } else {
      curr = (curr + " " + w).trim();
    }
  }
  if (curr) lines.push(curr);
  let fz = 74;
  ctx.font = `900 ${fz}px "Segoe UI", system-ui, sans-serif`;
  while (lines.some((l) => ctx.measureText(l).width > W - 110) && fz > 32) {
    fz -= 3;
    ctx.font = `900 ${fz}px "Segoe UI", system-ui, sans-serif`;
  }
  lines.slice(0, 4).forEach((line, i) => {
    ctx.fillText(line, W / 2, H * 0.48 + (i - (lines.length - 1) / 2) * (fz * 1.18));
  });
}

function getUserLocalClock(): { time: string; date: string; key: string } {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, "0");
  const mm = String(now.getMinutes()).padStart(2, "0");
  const dd = String(now.getDate()).padStart(2, "0");
  const mo = String(now.getMonth() + 1).padStart(2, "0");
  const yyyy = String(now.getFullYear());
  const time = `${hh}:${mm}`;
  const date = `${dd}/${mo}/${yyyy}`;
  return { time, date, key: `${date} ${time}` };
}

function drawPcScreenCanvas(
  canvas: HTMLCanvasElement,
  wallpaperImg: DrawableImageSource | null,
  _glowColor: string,
  showTaskbar: boolean,
  isMobile = false,
) {
  const W = isMobile ? 800 : 1280;
  const H = isMobile ? 360 : 580;
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";

  const wpSz = sourceDims(wallpaperImg);
  if (wallpaperImg && wpSz.w > 0) {
    const sc = Math.max(W / wpSz.w, H / wpSz.h);
    const dw = wpSz.w * sc;
    const dh = wpSz.h * sc;
    ctx.drawImage(wallpaperImg, (W - dw) / 2, (H - dh) / 2, dw, dh);
  } else {
    // Papel de parede icônico Windows 11 Bloom (azul safira + pétalas luminosas dobradas!)
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, "#040d21");
    bg.addColorStop(0.5, "#081c44");
    bg.addColorStop(1, "#030b1d");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Pétalas azuis brilhantes estilo Windows 11 Bloom no centro
    const cx = W * 0.52;
    const cy = H * 0.46;
    const petals: Array<{ rx: number; ry: number; ang: number; ox: number; oy: number; c0: string; c1: string }> = [
      { rx: W * 0.24, ry: H * 0.34, ang: -0.45, ox: -W * 0.08, oy: H * 0.03, c0: "#1d4ed8", c1: "#0f172a" },
      { rx: W * 0.22, ry: H * 0.32, ang: 0.35, ox: W * 0.07, oy: -H * 0.02, c0: "#2563eb", c1: "#0c2254" },
      { rx: W * 0.19, ry: H * 0.29, ang: -0.18, ox: -W * 0.02, oy: -H * 0.05, c0: "#38bdf8", c1: "#1e40af" },
      { rx: W * 0.15, ry: H * 0.22, ang: 0.55, ox: W * 0.03, oy: H * 0.04, c0: "#60a5fa", c1: "#1d4ed8" },
      { rx: W * 0.11, ry: H * 0.16, ang: -0.3, ox: 0, oy: 0, c0: "#93c5fd", c1: "#2563eb" },
    ];
    for (const p of petals) {
      ctx.save();
      ctx.translate(cx + p.ox, cy + p.oy);
      ctx.rotate(p.ang);
      const pg = ctx.createRadialGradient(-p.rx * 0.2, -p.ry * 0.2, 8, 0, 0, Math.max(p.rx, p.ry));
      pg.addColorStop(0, p.c0);
      pg.addColorStop(1, p.c1);
      ctx.globalAlpha = 0.85;
      ctx.fillStyle = pg;
      ctx.beginPath();
      ctx.ellipse(0, 0, p.rx, p.ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }

  // Reflexo diagonal sutil de vidro LCD ligado
  const sheen = ctx.createLinearGradient(0, 0, W * 0.65, H * 0.85);
  sheen.addColorStop(0, "rgba(255,255,255,0.09)");
  sheen.addColorStop(0.45, "rgba(255,255,255,0.015)");
  sheen.addColorStop(1, "rgba(0,0,0,0.07)");
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, W, H);

  if (showTaskbar) {
    // Ícones da Área de Trabalho do Windows 11 no canto esquerdo
    const scale = W / 1280;
    const desktopShortcuts = [
      { label: "Este PC", color: "#38bdf8", glyph: "💻" },
      { label: "Lixeira", color: "#94a3b8", glyph: "🗑️" },
      { label: "Metas & Loja", color: "#fbbf24", glyph: "🏆" },
      { label: "YouTube", color: "#ef4444", glyph: "▶" },
    ];
    desktopShortcuts.forEach((sc, i) => {
      const ix = Math.round(28 * scale);
      const iy = Math.round((26 + i * 76) * scale);
      const box = Math.round(44 * scale);
      ctx.fillStyle = "rgba(15, 23, 42, 0.52)";
      ctx.beginPath();
      ctx.roundRect(ix, iy, box, box, Math.round(8 * scale));
      ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,0.16)";
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = sc.color;
      ctx.font = `${Math.round(22 * scale)}px "Segoe UI Emoji", system-ui, sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(sc.glyph, ix + box / 2, iy + box / 2 + 1);
      ctx.fillStyle = "rgba(255,255,255,0.92)";
      ctx.font = `600 ${Math.round(12 * scale)}px "Segoe UI", system-ui, sans-serif`;
      ctx.fillText(sc.label, ix + box / 2, iy + box + Math.round(12 * scale));
    });

    // Barra de tarefas translúcida estilo Windows 11 no rodapé!
    const barH = Math.round(50 * scale);
    ctx.fillStyle = "rgba(18, 22, 34, 0.86)";
    ctx.fillRect(0, H - barH, W, barH);
    ctx.fillStyle = "rgba(255,255,255,0.14)";
    ctx.fillRect(0, H - barH, W, 1.5);

    // Widget de clima no canto esquerdo da barra do Windows 11
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "rgba(255,255,255,0.88)";
    ctx.font = `600 ${Math.round(13 * scale)}px "Segoe UI", system-ui, sans-serif`;
    ctx.fillText("⛅ 26°C", Math.round(18 * scale), H - barH / 2);

    // Ícones CENTRALIZADOS do Windows 11 (Logo 4 quadrados azul + Pesquisar + Edge + Explorer + Loja + YouTube)
    const winX = W / 2 - Math.round(145 * scale);
    const barMidY = H - barH / 2;
    const sq = Math.round(11 * scale);
    const gap = Math.round(2.5 * scale);
    const winColors = ["#38bdf8", "#60a5fa", "#2563eb", "#0ea5e9"];
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < 2; c++) {
        ctx.fillStyle = winColors[r * 2 + c]!;
        ctx.fillRect(winX + c * (sq + gap), barMidY - sq - gap / 2 + r * (sq + gap), sq, sq);
      }
    }

    // Pílula "Pesquisar" do Windows 11
    const pillX = winX + Math.round(36 * scale);
    const pillW = Math.round(122 * scale);
    const pillH = Math.round(28 * scale);
    ctx.fillStyle = "rgba(255,255,255,0.12)";
    ctx.beginPath();
    ctx.roundRect(pillX, barMidY - pillH / 2, pillW, pillH, pillH / 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.2)";
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = "rgba(255,255,255,0.78)";
    ctx.font = `500 ${Math.round(12 * scale)}px "Segoe UI", system-ui, sans-serif`;
    ctx.fillText("🔍 Pesquisar", pillX + Math.round(12 * scale), barMidY + 1);

    // Apps fixados na barra (Explorer, Edge, Loja, YouTube)
    const apps = [
      { col: "#f59e0b", active: true },
      { col: "#38bdf8", active: false },
      { col: "#a855f7", active: false },
      { col: "#ef4444", active: false },
    ];
    apps.forEach((app, idx) => {
      const ax = pillX + pillW + Math.round((24 + idx * 36) * scale);
      const sz = Math.round(24 * scale);
      ctx.fillStyle = app.col;
      ctx.beginPath();
      ctx.roundRect(ax - sz / 2, barMidY - sz / 2, sz, sz, Math.round(6 * scale));
      ctx.fill();
      if (app.active) {
        ctx.fillStyle = "#60a5fa";
        ctx.fillRect(ax - Math.round(6 * scale), H - Math.round(4 * scale), Math.round(12 * scale), Math.round(2.5 * scale));
      }
    });

    // Ícones Wi-Fi & Som + Relógio e data em tempo real do usuário (estilo Windows 11!)
    ctx.textAlign = "right";
    ctx.fillStyle = "rgba(255,255,255,0.82)";
    ctx.font = `${Math.round(14 * scale)}px "Segoe UI Emoji", system-ui, sans-serif`;
    ctx.fillText("📶 🔊", W - Math.round(112 * scale), barMidY);

    const clk = getUserLocalClock();
    ctx.textAlign = "right";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "rgba(255,255,255,0.95)";
    ctx.font = '700 17px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(clk.time, W - 22, H - barH + 16);
    ctx.fillStyle = "rgba(255,255,255,0.72)";
    ctx.font = '600 12px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(clk.date, W - 22, H - barH + 34);
  }
}

/* ---------------- Texturas procedurais com nitidez anisotrópica ---------------- */

function configureSharpTexture(tex: THREE.Texture, maxAniso: number) {
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.max(1, Math.min(16, maxAniso));
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = true;
}

function createDarkWoodTexture(vertical: boolean, maxAniso: number): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext("2d")!;

  const grad = ctx.createLinearGradient(0, 0, vertical ? 512 : 0, vertical ? 0 : 512);
  grad.addColorStop(0, "#3a2215");
  grad.addColorStop(0.35, "#2d190f");
  grad.addColorStop(0.7, "#362013");
  grad.addColorStop(1, "#24130b");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 160; i++) {
    const pos = (i / 160) * 512;
    const alpha = 0.04 + ((i * 37) % 10) * 0.011;
    ctx.strokeStyle =
      i % 3 === 0 ? `rgba(18, 9, 4, ${alpha * 1.4})` : `rgba(110, 68, 38, ${alpha})`;
    ctx.lineWidth = 1 + (i % 4);
    ctx.beginPath();
    for (let s = 0; s <= 512; s += 32) {
      const wave = Math.sin(s * 0.014 + i * 0.7) * 5 + Math.cos(s * 0.031 + i) * 2;
      if (vertical) {
        if (s === 0) ctx.moveTo(pos + wave, s);
        else ctx.lineTo(pos + wave, s);
      } else {
        if (s === 0) ctx.moveTo(s, pos + wave);
        else ctx.lineTo(s, pos + wave);
      }
    }
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  configureSharpTexture(tex, maxAniso);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function createLightOakTexture(vertical: boolean, maxAniso: number): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext("2d")!;

  const grad = ctx.createLinearGradient(0, 0, vertical ? 512 : 0, vertical ? 0 : 512);
  grad.addColorStop(0, "#c89d6c");
  grad.addColorStop(0.4, "#b68856");
  grad.addColorStop(0.75, "#c29463");
  grad.addColorStop(1, "#a67948");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 140; i++) {
    const pos = (i / 140) * 512;
    const alpha = 0.04 + ((i * 29) % 8) * 0.01;
    ctx.strokeStyle =
      i % 2 === 0 ? `rgba(110, 72, 34, ${alpha})` : `rgba(255, 232, 198, ${alpha * 0.8})`;
    ctx.lineWidth = 1 + (i % 3);
    ctx.beginPath();
    for (let s = 0; s <= 512; s += 32) {
      const wave = Math.sin(s * 0.012 + i * 0.6) * 4;
      if (vertical) {
        if (s === 0) ctx.moveTo(pos + wave, s);
        else ctx.lineTo(pos + wave, s);
      } else {
        if (s === 0) ctx.moveTo(s, pos + wave);
        else ctx.lineTo(s, pos + wave);
      }
    }
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  configureSharpTexture(tex, maxAniso);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function createFloorWoodTexture(maxAniso: number): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#1c120c";
  ctx.fillRect(0, 0, 512, 512);
  for (let row = 0; row < 8; row++) {
    const y = row * 64;
    ctx.fillStyle = row % 2 === 0 ? "#251811" : "#1f140e";
    ctx.fillRect(0, y + 1, 512, 62);
    ctx.fillStyle = "rgba(0,0,0,0.45)";
    ctx.fillRect(0, y, 512, 2);
    const splitX = ((row * 173 + 90) % 400) + 40;
    ctx.fillRect(splitX, y, 2, 64);
  }
  const tex = new THREE.CanvasTexture(c);
  configureSharpTexture(tex, maxAniso);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(7, 5);
  return tex;
}

function hueOf(text: string): number {
  let h = 0;
  for (let i = 0; i < text.length; i++) h = (h * 31 + text.charCodeAt(i)) % 360;
  return h;
}

function drawCoverCanvas(
  canvas: HTMLCanvasElement,
  item: SceneItemData,
  img: DrawableImageSource | null,
  isBack: boolean,
  isMobile = false,
) {
  const W = isMobile ? 512 : 768;
  const H = Math.max(384, Math.min(isMobile ? 720 : 1088, Math.round(W / item.spec.aspect)));
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  const hue = hueOf(item.title);

  const bg = ctx.createLinearGradient(0, 0, W, H);
  if (isBack) {
    bg.addColorStop(0, "#232c63");
    bg.addColorStop(1, "#0d1226");
  } else {
    bg.addColorStop(0, `hsl(${hue}, 62%, 34%)`);
    bg.addColorStop(1, `hsl(${(hue + 52) % 360}, 68%, 14%)`);
  }
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  const srcSz = sourceDims(img);
  if (img && srcSz.w > 0) {
    const sc = Math.max(W / srcSz.w, H / srcSz.h);
    const dw = srcSz.w * sc;
    const dh = srcSz.h * sc;
    ctx.drawImage(img, (W - dw) / 2, (H - dh) / 2, dw, dh);
  } else {
    ctx.fillStyle = "rgba(255,255,255,0.94)";
    ctx.font = `900 ${Math.round(W * 0.082)}px "Segoe UI", system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const words = item.title.split(/\s+/);
    const lines: string[] = [];
    let curr = "";
    for (const w of words) {
      if ((curr + " " + w).trim().length > 14 && curr) {
        lines.push(curr);
        curr = w;
      } else {
        curr = (curr + " " + w).trim();
      }
    }
    if (curr) lines.push(curr);
    lines.slice(0, 4).forEach((l, i) => {
      ctx.fillText(l, W / 2, H * 0.44 + (i - (lines.length - 1) / 2) * (W * 0.1));
    });
    if (item.platform) {
      ctx.fillStyle = "rgba(255,255,255,0.75)";
      ctx.font = `700 ${Math.round(W * 0.048)}px "Segoe UI", system-ui, sans-serif`;
      ctx.fillText(item.platform, W / 2, H * 0.72);
    }
    if (isBack) {
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(W - 210, H - 108, 168, 68);
      ctx.fillStyle = "#111111";
      for (let bx = W - 196; bx < W - 54; bx += 9) {
        ctx.fillRect(bx, H - 96, bx % 2 === 0 ? 5 : 3, 44);
      }
    }
  }

  const band = item.spec.band;
  let bandH = 0;
  if (band) {
    const pct = parseFloat(band.height) / 100 || 0.1;
    bandH = Math.round(H * pct);
    ctx.fillStyle = band.bg ?? "#141824";
    ctx.fillRect(0, 0, W, bandH);
    ctx.fillStyle = band.color;
    ctx.font = `${band.italic ? "italic " : ""}900 ${Math.round(bandH * 0.56)}px "Segoe UI", system-ui, sans-serif`;
    ctx.textAlign = band.align === "left" ? "left" : "center";
    ctx.textBaseline = "middle";
    ctx.fillText(band.text, band.align === "left" ? 40 : W / 2, bandH / 2 + 2);
  }

  // Selinho de canto em vermelho na capa de itens "Quero Jogar" / "Quero Assistir" / "Quero Ler"!
  if (!isBack && item.wishlistSealLabel) {
    const sealText = item.wishlistSealLabel.toUpperCase();
    ctx.save();
    const fontSize = Math.round(W * 0.044);
    ctx.font = `900 ${fontSize}px "Segoe UI", system-ui, sans-serif`;
    const tw = ctx.measureText(sealText).width;
    const padX = Math.round(W * 0.032);
    const padY = Math.round(W * 0.018);
    const sw = tw + padX * 2;
    const sh = fontSize + padY * 2;
    const margin = Math.round(W * 0.042);
    const topY = Math.max(margin, bandH + Math.round(W * 0.025));
    const cx = W - margin - sw / 2;
    const cy = topY + sh / 2;
    ctx.translate(cx, cy);
    ctx.rotate(-0.085); // leve inclinação de selo colado na capa!
    ctx.shadowColor = "rgba(0,0,0,0.48)";
    ctx.shadowBlur = Math.round(W * 0.022);
    ctx.shadowOffsetY = Math.round(W * 0.008);
    ctx.fillStyle = "rgba(255, 250, 250, 0.96)";
    ctx.beginPath();
    ctx.roundRect(-sw / 2, -sh / 2, sw, sh, Math.round(sh * 0.28));
    ctx.fill();
    ctx.shadowColor = "transparent";
    ctx.lineWidth = Math.max(3, Math.round(W * 0.009));
    ctx.strokeStyle = "#dc2626";
    ctx.stroke();
    ctx.fillStyle = "#dc2626";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(sealText, 0, 1);
    ctx.restore();
  }
}

function isDarkHex(hex: string): boolean {
  const clean = hex.replace("#", "").trim();
  if (clean.length !== 6) return true;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return 0.299 * r + 0.587 * g + 0.114 * b < 130;
}

/** Textura HD 256×1024 pra lombada super legível com compensação de proporção 1:1! */
function createSpineTexture(
  item: SceneItemData,
  dims: { w: number; h: number; d: number },
  maxAniso: number,
): THREE.CanvasTexture {
  const W = 256;
  const H = 1024;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const ctx = c.getContext("2d")!;

  const bgColor = item.spec.spineBg?.startsWith("#") ? item.spec.spineBg : item.spec.edge;
  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, W, H);

  // Sombreamento sutil nas bordas da lombada sem borrar o centro
  const sheen = ctx.createLinearGradient(0, 0, W, 0);
  sheen.addColorStop(0, "rgba(0,0,0,0.22)");
  sheen.addColorStop(0.18, "rgba(255,255,255,0.06)");
  sheen.addColorStop(0.82, "rgba(255,255,255,0.03)");
  sheen.addColorStop(1, "rgba(0,0,0,0.26)");
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, W, H);

  // Fator de compensação UV: garante letras com proporção real 1:1 mesmo em lombadas finas (PS1/PS3/Switch)!
  const physicalRatio = dims.h / Math.max(0.014, dims.d);
  const canvasRatio = H / W; // 4
  const stretch = Math.max(0.85, Math.min(2.6, physicalRatio / canvasRatio));

  // Selo do console no topo da lombada
  const topBandH = Math.round(Math.max(88, Math.min(132, 118 / Math.sqrt(stretch))));
  if (item.spec.band?.text) {
    ctx.fillStyle = item.spec.band.bg ?? "rgba(0,0,0,0.35)";
    ctx.fillRect(0, 0, W, topBandH);
    ctx.fillStyle = item.spec.band.color;
    const bandLabel = item.spec.band.text.slice(0, 10);
    let bandFont = 52;
    ctx.font = `900 ${bandFont}px "Segoe UI", system-ui, sans-serif`;
    while (ctx.measureText(bandLabel).width > W - 22 && bandFont > 26) {
      bandFont -= 2;
      ctx.font = `900 ${bandFont}px "Segoe UI", system-ui, sans-serif`;
    }
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(bandLabel, W / 2, topBandH / 2 + 2);
  }

  // Título vertical HD com proporção real 1:1 + auto-ajuste + contorno de contraste!
  const titleText = item.title.trim() || "Jogo";
  const maxTextSpan = 730;
  let fontSize = Math.min(168, Math.round(74 * stretch));
  ctx.save();
  ctx.translate(W / 2, 540);
  ctx.rotate(Math.PI / 2);
  ctx.scale(1 / stretch, 1);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `900 ${fontSize}px "Segoe UI", system-ui, sans-serif`;
  while (ctx.measureText(titleText).width / stretch > maxTextSpan && fontSize > 38) {
    fontSize -= 3;
    ctx.font = `900 ${fontSize}px "Segoe UI", system-ui, sans-serif`;
  }
  let displayTitle = titleText;
  if (ctx.measureText(displayTitle).width / stretch > maxTextSpan) {
    while (
      displayTitle.length > 4 &&
      ctx.measureText(displayTitle + "…").width / stretch > maxTextSpan
    ) {
      displayTitle = displayTitle.slice(0, -1);
    }
    displayTitle += "…";
  }

  const textDark = isDarkHex(item.spec.spineText);
  ctx.lineWidth = Math.max(4, Math.round(fontSize * 0.08));
  ctx.lineJoin = "round";
  ctx.strokeStyle = textDark ? "rgba(255,255,255,0.28)" : "rgba(0,0,0,0.52)";
  ctx.strokeText(displayTitle, 0, 0);
  ctx.fillStyle = item.spec.spineText;
  ctx.fillText(displayTitle, 0, 0);
  ctx.restore();

  // Pontinho da categoria na base da lombada
  ctx.fillStyle = item.badgeColor;
  ctx.beginPath();
  ctx.ellipse(W / 2, H - 54, 24, Math.round(24 / stretch), 0, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(c);
  configureSharpTexture(tex, maxAniso);
  return tex;
}

function createManualTexture(item: SceneItemData, maxAniso: number): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 680;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#161c36";
  ctx.fillRect(0, 0, 512, 680);
  ctx.strokeStyle = "rgba(255,255,255,0.22)";
  ctx.lineWidth = 10;
  ctx.strokeRect(28, 28, 456, 624);
  ctx.fillStyle = item.badgeColor;
  ctx.font = '800 32px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = "center";
  ctx.fillText("MANUAL DE INSTRUÇÕES", 256, 120);
  ctx.fillStyle = "#ffffff";
  let fz = 52;
  ctx.font = `900 ${fz}px "Segoe UI", system-ui, sans-serif`;
  while (ctx.measureText(item.title).width > 400 && fz > 24) {
    fz -= 2;
    ctx.font = `900 ${fz}px "Segoe UI", system-ui, sans-serif`;
  }
  ctx.fillText(item.title.slice(0, 28), 256, 336);
  ctx.fillStyle = "rgba(255,255,255,0.68)";
  ctx.font = '700 30px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(item.platform ?? item.spec.label.slice(0, 22), 256, 424);
  const tex = new THREE.CanvasTexture(c);
  configureSharpTexture(tex, maxAniso);
  return tex;
}

/* ---------------- Dimensões físicas e colisão 3D na estante ---------------- */

function footprintHalfX(
  dims: { w: number; h: number; d: number },
  rotY: number,
  flat: boolean,
): number {
  const c = Math.abs(Math.cos(rotY));
  const s = Math.abs(Math.sin(rotY));
  if (flat) return (c * dims.w + s * dims.h) / 2;
  return (c * dims.w + s * dims.d) / 2;
}

function footprintHalfZ(
  dims: { w: number; h: number; d: number },
  rotY: number,
  flat: boolean,
): number {
  const c = Math.abs(Math.cos(rotY));
  const s = Math.abs(Math.sin(rotY));
  if (flat) return (s * dims.w + c * dims.h) / 2;
  return (s * dims.w + c * dims.d) / 2;
}

function drawDiscFaceCanvas(
  canvas: HTMLCanvasElement,
  item: SceneItemData,
  discIndex: number,
  discCount: number,
  customDiscImg: DrawableImageSource | null,
  fallbackFrontImg: DrawableImageSource | null,
) {
  const S = 512;
  canvas.width = S;
  canvas.height = S;
  const ctx = canvas.getContext("2d")!;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";

  const customSz = sourceDims(customDiscImg);
  if (customDiscImg && customSz.w > 0) {
    const sc = Math.max(S / customSz.w, S / customSz.h);
    const dw = customSz.w * sc;
    const dh = customSz.h * sc;
    ctx.drawImage(customDiscImg, (S - dw) / 2, (S - dh) / 2, dw, dh);
    if (discCount > 1) {
      // Discreta faixa identificadora se o usuário usou a mesma imagem pra múltiplos discos
      ctx.fillStyle = "rgba(10, 12, 20, 0.78)";
      ctx.fillRect(S * 0.25, S * 0.76, S * 0.5, 34);
      ctx.fillStyle = "#ffffff";
      ctx.font = '900 20px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const lbl = item.discLabels?.[discIndex] || `DISC ${discIndex + 1} OF ${discCount}`;
      ctx.fillText(lbl.slice(0, 22), S / 2, S * 0.76 + 17);
    }
    return;
  }

  // Paleta autêntica por disco (estilo Gran Turismo 2 vermelho/azul no PS1 ou prata/azul no PS2!)
  const discPalettes = [
    ["#d1242f", "#9e1420"],
    ["#1850c8", "#0e328a"],
    ["#0e8c56", "#085735"],
    ["#c48612", "#875906"],
  ];
  const pal = discPalettes[discIndex % discPalettes.length]!;
  const isPs1 = item.spec.key === "ps1";
  const isPs2 = item.spec.key === "ps2";

  const fbSz = sourceDims(fallbackFrontImg);
  if (fallbackFrontImg && fbSz.w > 0) {
    const sc = Math.max(S / fbSz.w, S / fbSz.h);
    const dw = fbSz.w * sc;
    const dh = fbSz.h * sc;
    ctx.drawImage(fallbackFrontImg, (S - dw) / 2, (S - dh) / 2, dw, dh);
    if (discCount > 1) {
      ctx.fillStyle = pal[0]!;
      ctx.globalAlpha = 0.24;
      ctx.fillRect(0, 0, S, S);
      ctx.globalAlpha = 1;
    }
  } else {
    const grad = ctx.createLinearGradient(0, 0, S, S);
    if (isPs1 && discCount > 1) {
      grad.addColorStop(0, pal[0]!);
      grad.addColorStop(0.52, pal[1]!);
      grad.addColorStop(0.525, "#eef2f8");
      grad.addColorStop(1, "#cfd8e6");
    } else if (isPs2) {
      grad.addColorStop(0, "#1c48ba");
      grad.addColorStop(0.5, "#11245c");
      grad.addColorStop(1, "#0b132b");
    } else {
      grad.addColorStop(0, pal[0]!);
      grad.addColorStop(1, "#141828");
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, S, S);
  }

  // Faixa superior com nome do jogo e plataforma
  ctx.fillStyle = "rgba(8, 10, 18, 0.72)";
  ctx.fillRect(0, 44, S, 76);
  ctx.fillStyle = "#ffffff";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  let fz = 30;
  ctx.font = `900 ${fz}px "Segoe UI", system-ui, sans-serif`;
  while (ctx.measureText(item.title).width > 340 && fz > 16) {
    fz -= 2;
    ctx.font = `900 ${fz}px "Segoe UI", system-ui, sans-serif`;
  }
  ctx.fillText(item.title.slice(0, 28), S / 2, 72);
  ctx.fillStyle = isPs2 ? "#93c5fd" : "#e2e8f0";
  ctx.font = '800 17px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(
    isPs1 ? "PlayStation · COMPACT DISC" : isPs2 ? "PlayStation 2 · DVD-ROM" : (item.platform || item.spec.label).toUpperCase().slice(0, 24),
    S / 2,
    102,
  );

  // Rodapé do disco (ex.: DISC 1 OF 2 · ARCADE MODE)
  ctx.fillStyle = "rgba(8, 10, 18, 0.78)";
  ctx.fillRect(0, S - 114, S, 64);
  ctx.fillStyle = discCount > 1 ? "#ffd166" : "#ffffff";
  ctx.font = '900 22px "Segoe UI", system-ui, sans-serif';
  const discTag =
    item.discLabels?.[discIndex] ||
    (discCount > 1 ? `DISC ${discIndex + 1} OF ${discCount}` : isPs1 ? "COMPACT DISC" : "DVD-ROM");
  ctx.fillText(discTag.toUpperCase().slice(0, 26), S / 2, S - 82);
}

function createJewelHingeRibTexture(maxAniso: number): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 64;
  c.height = 256;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#16181f";
  ctx.fillRect(0, 0, 64, 256);
  for (let y = 0; y < 256; y += 6) {
    ctx.fillStyle = "rgba(255,255,255,0.09)";
    ctx.fillRect(4, y, 56, 2);
    ctx.fillStyle = "rgba(0,0,0,0.45)";
    ctx.fillRect(4, y + 3, 56, 2);
  }
  const tex = new THREE.CanvasTexture(c);
  configureSharpTexture(tex, maxAniso);
  return tex;
}

/* ---------------- Construtor da mídia física 3D dentro da caixinha ---------------- */

function buildPhysicalMediaGroup(
  item: SceneItemData,
  mediaFaceTex: THREE.Texture,
  caseW: number,
  caseH: number,
  disposablesOut?: Array<{ dispose: () => void }>,
  maxAniso = 4,
): THREE.Group {
  const format = item.spec.key;
  const info = physicalMediaInfo(format);
  const override = item.collectionGameId != null ? loadMediaOverride(item.collectionGameId) : null;
  const isDiscOrUmd = info.kind === "disc" || info.kind === "umd";
  const targetMaxDim = isDiscOrUmd
    ? format === "gamecube"
      ? Math.min(caseW, caseH) * 0.62
      : Math.min(caseW, caseH) * 0.82
    : format === "switch" ||
        format === "switch-2" ||
        format === "ds" ||
        format === "3ds" ||
        format === "ps-vita"
      ? Math.min(caseW, caseH) * 0.56
      : Math.min(caseW, caseH) * 0.84;

  const built = buildThreePhysicalMediaGroup({
    format,
    title: item.title,
    targetMaxDim,
    frontTexOverride: isDiscOrUmd && !override?.labelDataUrl ? mediaFaceTex : null,
    coverUrl: item.coverUrl,
    customLabelUrl: override?.labelDataUrl ?? null,
    labelFullBleed: override?.labelFullBleed ?? true,
    shellColor: override?.shellColor ?? null,
    translucent: override?.translucent ?? null,
    metallic: override?.metallic ?? null,
    maxAniso,
  });
  if (disposablesOut) {
    disposablesOut.push(...built.disposables);
  }
  return built.group;
}

/* ---------------- Estrutura de cada caixinha 3D na cena Three.js ---------------- */

interface DiscSlotEntry {
  discIndex: number;
  side: "right" | "left";
  group: THREE.Group;
  restPos: THREE.Vector3;
  restRotY: number;
  tex: THREE.CanvasTexture;
  canvas: HTMLCanvasElement;
}

interface PrintPagesHandle {
  kind: "livro" | "manga" | "hq";
  leftCanvas: HTMLCanvasElement;
  rightCanvas: HTMLCanvasElement;
  leftTex: THREE.CanvasTexture;
  rightTex: THREE.CanvasTexture;
  spreadIndex: number;
  loaded: boolean;
  loading: boolean;
  content: ReadingInteriorContent | null;
  loadedImgs: Map<string, HTMLImageElement>;
}

interface CaseObject {
  uid: string;
  item: SceneItemData;
  discCount: number;
  root: THREE.Group;
  lidPivot: THREE.Group;
  rightInteriorGroup: THREE.Group;
  leftInteriorGroup: THREE.Group;
  discSlots: DiscSlotEntry[];
  /** Mídia extra flutuante quando puxamos Disco 3 ou 4 de um jogo PS1 multi-disco! */
  extraDiscTextures: Map<number, THREE.CanvasTexture>;
  /** Páginas internas 3D reais para Livro (texto), Mangá (cenas P&B) e HQ (páginas coloridas)! */
  printPages?: PrintPagesHandle;
  dims: { w: number; h: number; d: number };
  targetPos: THREE.Vector3;
  targetQuat: THREE.Quaternion;
  lidAngle: number;
  mediaPull: number;
  pulledDiscIndex: number;
  mediaRotX: number;
  mediaRotY: number;
  disposables: Array<{ dispose: () => void }>;
}

/** Quebra linhas com precisão para renderizar texto literário nítido numa página 3D de Livro! */
function wrapCanvasLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number,
): string[] {
  const words = text.replace(/\s+/g, " ").trim().split(" ");
  const lines: string[] = [];
  let current = "";
  for (const w of words) {
    if (!w) continue;
    const test = current ? `${current} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = w;
      if (lines.length >= maxLines) break;
    } else {
      current = test;
    }
  }
  if (current && lines.length < maxLines) lines.push(current);
  return lines;
}

/** Desenha uma página real de LIVRO em alta resolução (papel creme, dobra, capítulo, letra capitular e texto!). */
function drawPrintBookPageCanvas(
  canvas: HTMLCanvasElement,
  side: "left" | "right",
  item: SceneItemData,
  text: string,
  pageNumber: number,
  isLoading: boolean,
) {
  const W = 512;
  const H = 740;
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  // Papel creme antigo com sombreado sutil na dobra do miolo
  const bg = ctx.createLinearGradient(0, 0, W, 0);
  if (side === "left") {
    bg.addColorStop(0, "#eadcc0");
    bg.addColorStop(0.12, "#f8f0de");
    bg.addColorStop(0.84, "#f4ead4");
    bg.addColorStop(1, "#cfbda0");
  } else {
    bg.addColorStop(0, "#cfbda0");
    bg.addColorStop(0.16, "#f4ead4");
    bg.addColorStop(0.88, "#f8f0de");
    bg.addColorStop(1, "#eadcc0");
  }
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Moldura delicada de página editorial
  ctx.strokeStyle = "rgba(125, 92, 54, 0.25)";
  ctx.lineWidth = 2;
  ctx.strokeRect(26, 26, W - 52, H - 52);

  // Cabeçalho corrente
  ctx.fillStyle = "#7a5732";
  ctx.font = '700 15px Georgia, "Times New Roman", serif';
  ctx.textAlign = side === "left" ? "left" : "right";
  ctx.fillText(
    (side === "left" ? item.title : item.readingGenre || item.readingAuthor || "LEITURA")
      .toUpperCase()
      .slice(0, 32),
    side === "left" ? 44 : W - 44,
    56,
  );
  ctx.fillStyle = "rgba(122, 87, 50, 0.35)";
  ctx.fillRect(44, 68, W - 88, 1.5);

  let y = 104;
  ctx.textAlign = "left";
  if (pageNumber === 1) {
    ctx.fillStyle = "#5b3516";
    ctx.font = '700 18px Georgia, "Times New Roman", serif';
    ctx.fillText("CAPÍTULO I", 44, y);
    y += 28;
    ctx.fillStyle = "#2b1b0e";
    ctx.font = 'bold 26px Georgia, "Times New Roman", serif';
    const titleLines = wrapCanvasLines(ctx, item.title, W - 88, 2);
    for (const tl of titleLines) {
      ctx.fillText(tl, 44, y);
      y += 30;
    }
    if (item.readingAuthor) {
      ctx.fillStyle = "#7a5732";
      ctx.font = 'italic 17px Georgia, "Times New Roman", serif';
      ctx.fillText(item.readingAuthor.slice(0, 42), 44, y);
      y += 28;
    }
    ctx.fillStyle = "rgba(122, 87, 50, 0.3)";
    ctx.fillRect(44, y - 10, 110, 2);
    y += 16;
  }

  if (isLoading && !text) {
    ctx.fillStyle = "#7a5732";
    ctx.font = 'italic 21px Georgia, "Times New Roman", serif';
    ctx.fillText("Abrindo páginas do livro…", 44, y + 30);
  } else {
    const cleanText =
      text.trim() ||
      `${item.title} — cada capítulo guarda descobertas, personagens e momentos que ficam marcados na memória de quem vira suas páginas.`;
    ctx.fillStyle = "#26180d";
    ctx.font = '21px Georgia, "Times New Roman", serif';
    const maxLines = Math.floor((H - 84 - y) / 31);
    const lines = wrapCanvasLines(ctx, cleanText, W - 88, Math.max(4, maxLines));
    for (const ln of lines) {
      ctx.fillText(ln, 44, y);
      y += 31;
    }
  }

  // Número da página no rodapé
  ctx.fillStyle = "#7a5732";
  ctx.font = '700 16px Georgia, "Times New Roman", serif';
  ctx.textAlign = "center";
  ctx.fillText(`— ${pageNumber} —`, W / 2, H - 36);
}

/** Desenha uma página real de MANGÁ (quadros em papel jornal) ou HQ (páginas coloridas em papel brilhante)! */
function drawPrintVisualPageCanvas(
  canvas: HTMLCanvasElement,
  side: "left" | "right",
  kind: "manga" | "hq",
  item: SceneItemData,
  img: HTMLImageElement | null,
  pageNumber: number,
  isLoading: boolean,
) {
  const W = 512;
  const H = 740;
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const isManga = kind === "manga";
  const bg = ctx.createLinearGradient(0, 0, W, 0);
  if (isManga) {
    if (side === "left") {
      bg.addColorStop(0, "#ded7c8");
      bg.addColorStop(0.1, "#f2ede2");
      bg.addColorStop(0.86, "#eee8dc");
      bg.addColorStop(1, "#bdb4a4");
    } else {
      bg.addColorStop(0, "#bdb4a4");
      bg.addColorStop(0.14, "#eee8dc");
      bg.addColorStop(0.9, "#f2ede2");
      bg.addColorStop(1, "#ded7c8");
    }
  } else {
    if (side === "left") {
      bg.addColorStop(0, "#e5ebf4");
      bg.addColorStop(0.08, "#ffffff");
      bg.addColorStop(0.88, "#f8fafc");
      bg.addColorStop(1, "#c4cfdf");
    } else {
      bg.addColorStop(0, "#c4cfdf");
      bg.addColorStop(0.12, "#f8fafc");
      bg.addColorStop(0.92, "#ffffff");
      bg.addColorStop(1, "#e5ebf4");
    }
  }
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  const padX = 24;
  const padTop = 26;
  const padBot = 52;
  const frameW = W - padX * 2;
  const frameH = H - padTop - padBot;

  // Moldura de quadro de mangá / HQ
  ctx.fillStyle = isManga ? "#f7f4ec" : "#0f172a";
  ctx.fillRect(padX, padTop, frameW, frameH);

  if (img && img.naturalWidth > 0 && img.naturalHeight > 0) {
    // Desenha a cena/página real mantendo proporção limpa (sem cortar balões de fala!)
    const imgRatio = img.naturalWidth / img.naturalHeight;
    const boxRatio = frameW / frameH;
    let dw = frameW;
    let dh = frameH;
    let dx = padX;
    let dy = padTop;
    if (imgRatio > boxRatio) {
      dh = frameW / imgRatio;
      dy = padTop + (frameH - dh) / 2;
    } else {
      dw = frameH * imgRatio;
      dx = padX + (frameW - dw) / 2;
    }
    ctx.drawImage(img, dx, dy, dw, dh);
  } else {
    // Quadros estilizados de mangá/HQ enquanto a cena real carrega!
    ctx.fillStyle = isManga ? "#ebe5d7" : "#1e293b";
    ctx.fillRect(padX + 10, padTop + 10, frameW - 20, frameH - 20);
    ctx.strokeStyle = isManga ? "#18181b" : "#facc15";
    ctx.lineWidth = 4;
    ctx.strokeRect(padX + 18, padTop + 18, frameW - 36, frameH * 0.42);
    ctx.strokeRect(padX + 18, padTop + frameH * 0.48, frameW * 0.44, frameH * 0.46);
    ctx.strokeRect(
      padX + 26 + frameW * 0.44,
      padTop + frameH * 0.48,
      frameW * 0.48 - 16,
      frameH * 0.46,
    );

    ctx.fillStyle = isManga ? "#18181b" : "#ffffff";
    ctx.font = '900 22px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = "center";
    ctx.fillText(
      isLoading
        ? isManga
          ? "Carregando cena do mangá…"
          : "Carregando cena da HQ…"
        : item.title.slice(0, 26),
      W / 2,
      H / 2 - 10,
    );
    ctx.fillStyle = isManga ? "#52525b" : "#fde047";
    ctx.font = '700 15px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(
      isManga ? "Páginas internas do Mangá" : "Páginas coloridas da HQ",
      W / 2,
      H / 2 + 22,
    );
  }

  ctx.strokeStyle = "#111827";
  ctx.lineWidth = isManga ? 5 : 4;
  ctx.strokeRect(padX, padTop, frameW, frameH);

  // Número da página no rodapé
  ctx.fillStyle = "#334155";
  ctx.font = '800 15px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = "center";
  ctx.fillText(isManga ? `Pág. ${pageNumber} ◂` : `Pág. ${pageNumber}`, W / 2, H - 18);
}

/** Constrói o berço circular + trava rosette (3 garras PS2 ou 10 dentes PS1) no interior! */
function addDiscTrayDetails(
  parent: THREE.Group,
  x: number,
  y: number,
  z: number,
  outerR: number,
  isPs2: boolean,
  isPs1: boolean,
  trayColor: number,
  disposables: Array<{ dispose: () => void }>,
) {
  // Aro circular em relevo que envolve o disco
  const wellRimGeo = new THREE.RingGeometry(outerR * 1.01, outerR * 1.07, 48);
  const wellRimMat = new THREE.MeshStandardMaterial({
    color: isPs2 ? 0x1a42ad : isPs1 ? 0x0f1116 : trayColor,
    roughness: 0.35,
    metalness: 0.08,
  });
  const wellRim = new THREE.Mesh(wellRimGeo, wellRimMat);
  wellRim.position.set(x, y, z + 0.0006);
  parent.add(wellRim);

  // Recorte circular levemente mais escuro sob o disco
  const wellFloorGeo = new THREE.CircleGeometry(outerR * 1.01, 44);
  const wellFloorMat = new THREE.MeshStandardMaterial({
    color: isPs2 ? 0x1e4bc4 : isPs1 ? 0x151820 : trayColor,
    roughness: 0.48,
    metalness: 0.05,
  });
  const wellFloor = new THREE.Mesh(wellFloorGeo, wellFloorMat);
  wellFloor.position.set(x, y, z + 0.0003);
  parent.add(wellFloor);

  // Trava central (rosette 3-prong do PS2 ou trava preta dentada do PS1!)
  const hubGeo = new THREE.CylinderGeometry(0.015, 0.018, 0.0036, isPs2 ? 18 : 24);
  hubGeo.rotateX(Math.PI / 2);
  const hubMat = new THREE.MeshStandardMaterial({
    color: isPs2 ? 0x3b6ef0 : 0x1d2029,
    roughness: 0.34,
    metalness: 0.12,
  });
  const hub = new THREE.Mesh(hubGeo, hubMat);
  hub.position.set(x, y, z + 0.0018);
  parent.add(hub);

  // 3 garras radiais características do botão push-button do PS2!
  const prongGeo = new THREE.BoxGeometry(0.004, 0.022, 0.003);
  const prongMat = new THREE.MeshStandardMaterial({
    color: isPs2 ? 0x6b95ff : 0x313644,
    roughness: 0.3,
  });
  for (let p = 0; p < 3; p++) {
    const prong = new THREE.Mesh(prongGeo, prongMat);
    prong.position.set(x, y, z + 0.0024);
    prong.rotation.z = (p * Math.PI * 2) / 3;
    parent.add(prong);
  }

  disposables.push(wellRimGeo, wellRimMat, wellFloorGeo, wellFloorMat, hubGeo, hubMat, prongGeo, prongMat);
}

function buildCaseObject(
  item: SceneItemData,
  maxAniso: number,
  isMobile = false,
): CaseObject {
  const mediaInfo = physicalMediaInfo(item.spec.key);
  const isDiscCase = mediaInfo.kind === "disc" || mediaInfo.kind === "umd";
  const isPs1 = item.spec.key === "ps1";
  const isPs2 = item.spec.key === "ps2";
  const discCount = isDiscCase ? Math.max(1, Math.min(4, item.discCount ?? 1)) : 1;
  const dims = realCaseDimensions3D(item.spec, discCount);
  const { w, h, d } = dims;
  const disposables: Array<{ dispose: () => void }> = [];

  const root = new THREE.Group();
  root.userData.uid = item.uid;

  // Texturas HD com filtragem anisotrópica máxima
  const frontCanvas = document.createElement("canvas");
  drawCoverCanvas(frontCanvas, item, null, false, isMobile);
  const frontTex = new THREE.CanvasTexture(frontCanvas);
  configureSharpTexture(frontTex, maxAniso);
  disposables.push(frontTex);

  const backCanvas = document.createElement("canvas");
  drawCoverCanvas(backCanvas, item, null, true, isMobile);
  const backTex = new THREE.CanvasTexture(backCanvas);
  configureSharpTexture(backTex, maxAniso);
  disposables.push(backTex);

  const spineTex = createSpineTexture(item, dims, maxAniso);
  const manualTex = createManualTexture(item, maxAniso);
  disposables.push(spineTex, manualTex);

  let loadedFrontImg: DrawableImageSource | null = null;
  const discSlots: DiscSlotEntry[] = [];
  const extraDiscTextures = new Map<number, THREE.CanvasTexture>();
  const discCustomImages = new Map<number, DrawableImageSource>();

  const redrawAllDiscFaces = () => {
    for (const slot of discSlots) {
      drawDiscFaceCanvas(
        slot.canvas,
        item,
        slot.discIndex,
        discCount,
        discCustomImages.get(slot.discIndex) ?? null,
        loadedFrontImg,
      );
      slot.tex.needsUpdate = true;
    }
  };

  if (item.coverUrl) {
    let firstFrameDone = false;
    loadImageOrAnimatedGif(
      item.coverUrl,
      (src) => {
        loadedFrontImg = src;
        drawCoverCanvas(frontCanvas, item, src, false, isMobile);
        frontTex.needsUpdate = true;
        if (!firstFrameDone) {
          firstFrameDone = true;
          redrawAllDiscFaces();
        }
      },
      { ownerKey: `case:${item.uid}:front` },
    );
  }
  if (item.backCoverUrl) {
    loadImageOrAnimatedGif(
      item.backCoverUrl,
      (src) => {
        drawCoverCanvas(backCanvas, item, src, true, isMobile);
        backTex.needsUpdate = true;
      },
      { ownerKey: `case:${item.uid}:back` },
    );
  }

  const edgeColor = isPs2 ? "#1e4cc4" : item.spec.edge;
  const spineSolidColor = item.spec.spineBg?.startsWith("#")
    ? item.spec.spineBg
    : edgeColor;
  const isCardboard = item.spec.faceClass === "box-cardboard";
  const shellRough = isCardboard ? 0.68 : isPs1 ? 0.14 : 0.28;

  const isPrintMedia = Boolean(item.spec.isPrintMedia);
  let paperEdgeTex: THREE.CanvasTexture | null = null;
  if (isPrintMedia) {
    const c = document.createElement("canvas");
    c.width = 128;
    c.height = 512;
    const ctx = c.getContext("2d");
    if (ctx) {
      const base = item.spec.pageColor ?? "#f3ead6";
      ctx.fillStyle = base;
      ctx.fillRect(0, 0, c.width, c.height);
      // Borda da capa dura / brochura nas pontas externas das folhas
      ctx.fillStyle = edgeColor;
      ctx.fillRect(0, 0, 10, c.height);
      ctx.fillRect(c.width - 10, 0, 10, c.height);
      // Linhas finas representando centenas de folhinhas empilhadas fechadas!
      for (let x = 12; x < c.width - 12; x += 4) {
        ctx.fillStyle = x % 8 === 0 ? "rgba(92,70,45,0.22)" : "rgba(92,70,45,0.10)";
        ctx.fillRect(x, 0, 1.5, c.height);
      }
      // Leve sombreado nas bordas das folhas
      const g = ctx.createLinearGradient(10, 0, c.width - 10, 0);
      g.addColorStop(0, "rgba(0,0,0,0.2)");
      g.addColorStop(0.15, "rgba(0,0,0,0)");
      g.addColorStop(0.85, "rgba(0,0,0,0)");
      g.addColorStop(1, "rgba(0,0,0,0.2)");
      ctx.fillStyle = g;
      ctx.fillRect(10, 0, c.width - 20, c.height);
    }
    paperEdgeTex = new THREE.CanvasTexture(c);
    paperEdgeTex.colorSpace = THREE.SRGBColorSpace;
    paperEdgeTex.anisotropy = Math.min(4, maxAniso);
    disposables.push(paperEdgeTex);
  }

  // PS1: acrílico cristal brilhante; Livro/Mangá/HQ: folhinhas empilhadas fechadas!
  const edgeMat = isPrintMedia && paperEdgeTex
    ? new THREE.MeshStandardMaterial({
        map: paperEdgeTex,
        roughness: 0.88,
        metalness: 0.0,
      })
    : isPs1
      ? isMobile
        ? new THREE.MeshStandardMaterial({
            color: 0xe6ecf5,
            roughness: 0.2,
            metalness: 0.08,
            transparent: true,
            opacity: 0.84,
          })
        : new THREE.MeshPhysicalMaterial({
            color: 0xe6ecf5,
            roughness: 0.14,
            metalness: 0.06,
            transparent: true,
            opacity: 0.82,
          })
      : new THREE.MeshStandardMaterial({
          color: edgeColor,
          roughness: shellRough,
          metalness: 0.05,
        });
  const spineSolidMat = isPs1
    ? new THREE.MeshStandardMaterial({ color: 0x181a22, roughness: 0.42 })
    : new THREE.MeshStandardMaterial({
        color: spineSolidColor,
        roughness: shellRough,
        metalness: 0.04,
      });
  const spineMat = new THREE.MeshStandardMaterial({
    map: spineTex,
    roughness: shellRough,
    metalness: 0.03,
  });
  const frontMat = new THREE.MeshStandardMaterial({
    map: frontTex,
    roughness: isPs1 ? 0.16 : shellRough,
    metalness: 0.03,
  });
  const backMat = new THREE.MeshStandardMaterial({
    map: backTex,
    roughness: isPs1 ? 0.16 : shellRough,
    metalness: 0.03,
  });

  const interiorColorHex = isPs2 ? 0x2456d6 : isPs1 ? 0x14161c : new THREE.Color(mediaInfo.trayBg).getHex();
  const trayMat = new THREE.MeshStandardMaterial({
    color: interiorColorHex,
    roughness: isPs1 ? 0.76 : isPs2 ? 0.42 : 0.54,
    metalness: isPs1 ? 0.02 : 0.06,
  });
  const manualMat = new THREE.MeshStandardMaterial({
    map: manualTex,
    roughness: 0.52,
  });
  disposables.push(edgeMat, spineSolidMat, spineMat, frontMat, backMat, trayMat, manualMat);

  // 1. Metade traseira da caixinha (verso + lombada única + berço interno direito)
  // Em PS1 multi-CD (fat jewel case), metade traseira e metade frontal têm espessuras mais equilibradas!
  const lidRatio = isPs1 && discCount >= 2 ? 0.44 : 0.16;
  const backDepth = d * (1 - lidRatio);
  const lidThick = d * lidRatio;

  const backBodyGeo = new THREE.BoxGeometry(w, h, backDepth);
  disposables.push(backBodyGeo);
  const backBody = new THREE.Mesh(backBodyGeo, [
    edgeMat,
    spineMat,
    edgeMat,
    edgeMat,
    trayMat,
    backMat,
  ]);
  backBody.position.z = -(d - backDepth) / 2;
  backBody.castShadow = true;
  backBody.receiveShadow = true;
  backBody.userData.uid = item.uid;
  root.add(backBody);

  const traySurfaceZ = backBody.position.z + backDepth / 2;

  // Grupo interior DIREITO (oculto quando fechado -> zero artefatos na frente!)
  const rightInteriorGroup = new THREE.Group();
  rightInteriorGroup.visible = false;
  root.add(rightInteriorGroup);

  const discCenterY = isPs2 ? -h * 0.095 : 0;
  const outerDiscR =
    item.spec.key === "gamecube" ? Math.min(w, h) * 0.31 : Math.min(w, h) * 0.41;

  // Detalhes autênticos do interior do PS2 (suporte de Memory Card no topo + berço azul!)
  if (isPs2) {
    const mcMat = new THREE.MeshStandardMaterial({
      color: 0x1b45b8,
      roughness: 0.38,
      metalness: 0.08,
    });
    const mcRecessGeo = new THREE.BoxGeometry(w * 0.44, h * 0.21, 0.0022);
    const mcRecess = new THREE.Mesh(mcRecessGeo, mcMat);
    mcRecess.position.set(0, h * 0.34, traySurfaceZ + 0.001);
    rightInteriorGroup.add(mcRecess);

    // 4 cantoneiras em relevo do encaixe de Memory Card PS2 (igual às fotos reais!)
    const bracketMat = new THREE.MeshStandardMaterial({
      color: 0x3569eb,
      roughness: 0.34,
      metalness: 0.1,
    });
    const bVGeo = new THREE.BoxGeometry(0.006, h * 0.055, 0.0055);
    const bHGeo = new THREE.BoxGeometry(w * 0.12, 0.006, 0.0055);
    for (const sx of [-1, 1]) {
      for (const sy of [-1, 1]) {
        const bv = new THREE.Mesh(bVGeo, bracketMat);
        bv.position.set(sx * w * 0.215, h * 0.34 + sy * h * 0.075, traySurfaceZ + 0.003);
        rightInteriorGroup.add(bv);
        const bh = new THREE.Mesh(bHGeo, bracketMat);
        bh.position.set(sx * w * 0.16, h * 0.34 + sy * h * 0.102, traySurfaceZ + 0.003);
        rightInteriorGroup.add(bh);
      }
    }
    disposables.push(mcMat, mcRecessGeo, bracketMat, bVGeo, bHGeo);
  }

  if (isDiscCase) {
    addDiscTrayDetails(
      rightInteriorGroup,
      0,
      discCenterY,
      traySurfaceZ,
      outerDiscR,
      isPs2,
      isPs1,
      interiorColorHex,
      disposables,
    );
  }

  // 2. Tampa frontal articulada na dobradiça esquerda (-w/2, 0, d/2 - lidThick/2)
  const lidPivot = new THREE.Group();
  lidPivot.position.set(-w / 2, 0, d / 2 - lidThick / 2);
  root.add(lidPivot);

  const lidGeo = new THREE.BoxGeometry(w, h, lidThick);
  disposables.push(lidGeo);
  const lidMesh = new THREE.Mesh(lidGeo, [
    edgeMat,
    spineSolidMat,
    edgeMat,
    edgeMat,
    frontMat,
    trayMat,
  ]);
  lidMesh.position.set(w / 2, 0, 0);
  lidMesh.castShadow = true;
  lidMesh.receiveShadow = true;
  lidMesh.userData.uid = item.uid;
  lidPivot.add(lidMesh);

  // Faixa plástica preta estriada à esquerda da tampa do PS1 (igual MediEvil / Overboard!)
  if (isPs1) {
    const ribTex = createJewelHingeRibTexture(maxAniso);
    const ribMat = new THREE.MeshStandardMaterial({ map: ribTex, roughness: 0.45 });
    const ribW = w * 0.095;
    const ribGeo = new THREE.BoxGeometry(ribW, h * 0.992, 0.0018);
    const ribStrip = new THREE.Mesh(ribGeo, ribMat);
    ribStrip.position.set(ribW / 2 + 0.001, 0, lidThick / 2 + 0.001);
    ribStrip.userData.uid = item.uid;
    lidPivot.add(ribStrip);
    disposables.push(ribTex, ribMat, ribGeo);
  }

  // Grupo interior ESQUERDO (oculto quando fechado!)
  const leftInteriorGroup = new THREE.Group();
  leftInteriorGroup.visible = false;
  lidPivot.add(leftInteriorGroup);
  const leftInnerZ = -lidThick / 2;

  const hasDualTray = isDiscCase && discCount >= 2;

  // Presilhas de manual internas do PS2 (2 abinhas semicirculares à esquerda, igual às fotos!)
  if (isPs2) {
    const clipMat = new THREE.MeshStandardMaterial({ color: 0x3b6ef0, roughness: 0.35 });
    const clipGeo = new THREE.BoxGeometry(w * 0.14, 0.016, 0.0045);
    for (const cy of [h * 0.38, -h * 0.38]) {
      const clip = new THREE.Mesh(clipGeo, clipMat);
      clip.position.set(w - w * 0.11, cy, leftInnerZ - 0.0024);
      leftInteriorGroup.add(clip);
    }
    disposables.push(clipMat, clipGeo);
  }

  // Manual interno / Páginas reais de Livro, Mangá ou HQ!
  let printPagesHandle: PrintPagesHandle | undefined;
  const printKind = item.spec.isPrintMedia ?? null;

  if (printKind) {
    // LIVRO, MANGÁ ou HQ: ZERO cartucho, ZERO "Manual de Instruções"!
    // Monta DUAS páginas abertas reais (esquerda na tampa aberta + direita no miolo)!
    const leftCanvas = document.createElement("canvas");
    const rightCanvas = document.createElement("canvas");
    if (printKind === "livro") {
      drawPrintBookPageCanvas(
        leftCanvas,
        "left",
        item,
        item.readingExcerpt?.slice(0, 420) ?? "",
        1,
        !item.readingExcerpt,
      );
      drawPrintBookPageCanvas(
        rightCanvas,
        "right",
        item,
        item.readingExcerpt?.slice(420, 860) ?? "",
        2,
        !item.readingExcerpt,
      );
    } else {
      drawPrintVisualPageCanvas(leftCanvas, "left", printKind, item, null, 1, true);
      drawPrintVisualPageCanvas(rightCanvas, "right", printKind, item, null, 2, true);
    }

    const leftTex = new THREE.CanvasTexture(leftCanvas);
    const rightTex = new THREE.CanvasTexture(rightCanvas);
    configureSharpTexture(leftTex, maxAniso);
    configureSharpTexture(rightTex, maxAniso);

    const pageMatL = new THREE.MeshBasicMaterial({ map: leftTex });
    const pageMatR = new THREE.MeshBasicMaterial({ map: rightTex });
    const pageGeo = new THREE.PlaneGeometry(w * 0.94, h * 0.95);

    const leftPageMesh = new THREE.Mesh(pageGeo, pageMatL);
    leftPageMesh.rotation.y = Math.PI;
    leftPageMesh.position.set(w / 2, 0, leftInnerZ - 0.0018);
    leftInteriorGroup.add(leftPageMesh);

    const rightPageMesh = new THREE.Mesh(pageGeo, pageMatR);
    rightPageMesh.position.set(0, 0, traySurfaceZ + 0.0022);
    rightInteriorGroup.add(rightPageMesh);

    disposables.push(leftTex, rightTex, pageMatL, pageMatR, pageGeo);
    printPagesHandle = {
      kind: printKind,
      leftCanvas,
      rightCanvas,
      leftTex,
      rightTex,
      spreadIndex: 0,
      loaded: false,
      loading: false,
      content: null,
      loadedImgs: new Map(),
    };
  } else if (!hasDualTray) {
    const manualGeo = new THREE.PlaneGeometry(w * 0.72, h * 0.74);
    disposables.push(manualGeo);
    const manualMesh = new THREE.Mesh(manualGeo, manualMat);
    manualMesh.rotation.y = Math.PI;
    manualMesh.position.set(w / 2, 0, leftInnerZ - 0.0016);
    leftInteriorGroup.add(manualMesh);
  } else {
    // 2ª BANDEJA DE DISCO (PS1 Multi-CD estilo Gran Turismo 2 OU PS2 2-DVDs azul!)
    const leftTrayHolder = new THREE.Group();
    leftTrayHolder.rotation.y = Math.PI;
    leftTrayHolder.position.set(w / 2, 0, leftInnerZ - 0.0012);
    leftInteriorGroup.add(leftTrayHolder);

    if (isPs2) {
      // Bandeja azul moldada na metade inferior esquerda do PS2 2-discos (igual foto 7!)
      const subTrayGeo = new THREE.BoxGeometry(w * 0.88, h * 0.64, 0.003);
      const subTrayMat = new THREE.MeshStandardMaterial({ color: 0x295de0, roughness: 0.4 });
      const subTray = new THREE.Mesh(subTrayGeo, subTrayMat);
      subTray.position.set(0, discCenterY, 0.0015);
      leftTrayHolder.add(subTray);
      disposables.push(subTrayGeo, subTrayMat);
    }

    addDiscTrayDetails(
      leftTrayHolder,
      0,
      discCenterY,
      0.003,
      outerDiscR,
      isPs2,
      isPs1,
      interiorColorHex,
      disposables,
    );
  }

  // 3. Constrói a(s) mídia(s) física(s) 3D!
  const createDiscSlot = (discIndex: number, side: "right" | "left") => {
    const canvas = document.createElement("canvas");
    drawDiscFaceCanvas(canvas, item, discIndex, discCount, null, loadedFrontImg);
    const tex = new THREE.CanvasTexture(canvas);
    configureSharpTexture(tex, maxAniso);
    disposables.push(tex);

    const mediaGroup = buildPhysicalMediaGroup(
      item,
      isDiscCase ? tex : frontTex,
      w,
      h,
      disposables,
      maxAniso,
    );
    mediaGroup.traverse((child) => {
      child.userData.uid = item.uid;
      child.userData.isMedia = true;
      child.userData.discIndex = discIndex;
    });

    const restPos =
      side === "right"
        ? new THREE.Vector3(0, discCenterY, traySurfaceZ + 0.0032)
        : new THREE.Vector3(w / 2, discCenterY, leftInnerZ - 0.0055);
    const restRotY = side === "right" ? 0 : Math.PI;

    mediaGroup.position.copy(restPos);
    mediaGroup.rotation.y = restRotY;

    if (side === "right") {
      rightInteriorGroup.add(mediaGroup);
    } else {
      leftInteriorGroup.add(mediaGroup);
    }

    const slot: DiscSlotEntry = {
      discIndex,
      side,
      group: mediaGroup,
      restPos,
      restRotY,
      tex,
      canvas,
    };
    discSlots.push(slot);

    // Carrega estampa real do disco assincronamente se houver URL pesquisada/enviada!
    const customUrl = item.discArtUrls?.[discIndex] || (discIndex === 0 ? item.discArtUrls?.[0] : undefined);
    if (customUrl) {
      const dImg = new Image();
      if (!customUrl.startsWith("data:")) dImg.crossOrigin = "anonymous";
      dImg.onload = () => {
        try {
          discCustomImages.set(discIndex, dImg);
          drawDiscFaceCanvas(canvas, item, discIndex, discCount, dImg, loadedFrontImg);
          tex.needsUpdate = true;
        } catch {
          // ignora se CORS bloquear
        }
      };
      dImg.src = customUrl;
    }
  };

  if (printKind) {
    // Livros, Mangás e HQs não têm cartucho nem disco — apenas as páginas internas abertas!
  } else if (hasDualTray) {
    if (isPs1) {
      // PS1 Multi-CD (igual Gran Turismo 2!): Disco 1 na bandeja ESQUERDA, Disco 2 na DIREITA!
      createDiscSlot(0, "left");
      createDiscSlot(1, "right");
    } else {
      // PS2 2-DVDs (igual foto 7!): Disco 1 na bandeja DIREITA (sob Memory Card), Disco 2 na ESQUERDA!
      createDiscSlot(0, "right");
      createDiscSlot(1, "left");
    }
  } else {
    createDiscSlot(0, "right");
  }

  // Pré-gera texturas pros Discos 3 e 4 (jogos PS1 de 3 ou 4 CDs, ex.: FF7/FF8/FF9!)
  for (let extraIdx = 2; extraIdx < discCount; extraIdx++) {
    const ec = document.createElement("canvas");
    drawDiscFaceCanvas(ec, item, extraIdx, discCount, null, loadedFrontImg);
    const etex = new THREE.CanvasTexture(ec);
    configureSharpTexture(etex, maxAniso);
    disposables.push(etex);
    extraDiscTextures.set(extraIdx, etex);
    const extraUrl = item.discArtUrls?.[extraIdx];
    if (extraUrl) {
      const eImg = new Image();
      if (!extraUrl.startsWith("data:")) eImg.crossOrigin = "anonymous";
      eImg.onload = () => {
        try {
          drawDiscFaceCanvas(ec, item, extraIdx, discCount, eImg, loadedFrontImg);
          etex.needsUpdate = true;
        } catch {
          // ignora
        }
      };
      eImg.src = extraUrl;
    }
  }

  return {
    uid: item.uid,
    item,
    discCount,
    root,
    lidPivot,
    rightInteriorGroup,
    leftInteriorGroup,
    discSlots,
    extraDiscTextures,
    printPages: printPagesHandle,
    dims,
    targetPos: new THREE.Vector3(),
    targetQuat: new THREE.Quaternion(),
    lidAngle: 0,
    mediaPull: 0,
    pulledDiscIndex: 0,
    mediaRotX: 0.14,
    mediaRotY: -0.35,
    disposables,
  };
}

/** Calcula posição e rotação exatas de uma caixinha (na prateleira da estante OU apoiada livremente na mesa do PC, prateleira avulsa, criado-mudo ou topo da estante!). */
function computeShelfTransform(
  placement: RoomPlacement,
  dims: { w: number; h: number; d: number },
  bc: BookcaseUnit,
  stackUnderHeight = 0,
): { pos: THREE.Vector3; quat: THREE.Quaternion } {
  if (placement.freePos) {
    const y = placement.flat
      ? placement.freePos.y + dims.d / 2 + 0.002
      : placement.freePos.y + dims.h / 2 + 0.002;
    const pos = new THREE.Vector3(placement.freePos.x, y, placement.freePos.z);
    const euler = new THREE.Euler(
      placement.flat ? -Math.PI / 2 : 0,
      placement.rotY,
      0,
      "YXZ",
    );
    return {
      pos,
      quat: new THREE.Quaternion().setFromEuler(euler),
    };
  }

  const shelfTopYs = getShelfTopYs(bc.shelfCount);
  const safeShelf = Math.max(0, Math.min(shelfTopYs.length - 1, placement.shelf));
  const topY = shelfTopYs[safeShelf] ?? shelfTopYs[0] ?? 0.04;
  const innerHalfW = getBookcaseInnerHalfW(bc.width);
  const localX = Math.max(-innerHalfW, Math.min(innerHalfW, placement.x));
  const localZ = Math.max(-SHELF_INNER_HALF_D, Math.min(SHELF_INNER_HALF_D, placement.z));
  const y = placement.flat ? topY + dims.d / 2 + stackUnderHeight : topY + dims.h / 2;
  const pos = bookcaseLocalToWorld(bc, localX, y, localZ);

  const bcQuat = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), bc.rotY);
  const localEuler = new THREE.Euler(
    placement.flat ? -Math.PI / 2 : 0,
    placement.rotY,
    0,
    "YXZ",
  );
  const localQuat = new THREE.Quaternion().setFromEuler(localEuler);
  return {
    pos,
    quat: bcQuat.multiply(localQuat),
  };
}

/* ---------------- Controlador da cena Three.js ---------------- */

export class RoomThreeController {
  private container: HTMLElement;
  private callbacks: RoomSceneCallbacks;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private isMobile: boolean;
  private maxAniso: number;
  private qualityMode: MobileQualityMode = "auto";
  private initialMobileTier: MobileTier = "medium";
  private mobileTier: MobileTier = "medium";
  private lowPixelScale = 0.85;
  private accentLights: THREE.PointLight[] = [];
  private bookcaseLampLights: THREE.PointLight[] = [];
  private posterSpotLights: Array<{
    zone: "bedroom" | "corridor" | "cinema";
    wall: RoomWallId;
    light: THREE.PointLight;
    baseIntensity: number;
  }> = [];
  private wallShelfLights: Array<{
    zone: "bedroom" | "corridor" | "cinema";
    wall: RoomWallId;
    light: THREE.PointLight;
    baseIntensity: number;
  }> = [];
  private peepholeHitMesh: THREE.Mesh | null = null;
  private lastBedDoorOpenForLight = false;
  private lastCinDoorOpenForLight = false;
  private lastElevDoorOpenForLight = false;
  private fpsFrames = 0;
  private fpsElapsed = 0;
  private fpsGoodWindows = 0;
  private fpsUpgradeCooldown = 0;

  // Layout dinâmico de estantes livres (posição, largura, prateleiras e estilo!)
  private bookcases: BookcaseUnit[] = [defaultBookcaseUnit(0, DEFAULT_SHELF_COUNT)];
  private currentLedKey: RoomLedKey = "amber";
  private currentLedOn = true;
  private roomBrightness = 65;
  private corridorBrightness = 70;
  private cinemaBrightness = 60;
  private roomLightColor = "#fff4e0";
  private elevatorDoorOpen = 0;
  private elevatorDoorTargetOpen = false;
  private elevatorDoorTimer = 0;
  private elevatorRiding = false;
  private insideElevator = false;
  private corridorVisitorLocked = false;
  private bedroomUnlockedByHost = false;
  private peepholeActive = false;
  private prePeepholePose: { pos: THREE.Vector3; yaw: number; pitch: number } | null = null;
  private ledBrightness = 80;

  // Interruptor 3D de luz ao lado da porta do quarto!
  private lightSwitchHitMesh: THREE.Mesh | null = null;
  private lightSwitchHighlight: THREE.LineSegments | null = null;
  private lightSwitchRocker: THREE.Mesh | null = null;
  private lightSwitchLedMat: THREE.MeshBasicMaterial | null = null;

  // Estrutura externa clicável das estantes (edição individual de LED, estilo e nova estante!)
  private bookcaseFrameMeshes: THREE.Mesh[] = [];
  private bookcaseFrameHighlight!: THREE.Group;

  // Luzes do quarto (reguláveis em tempo real!)
  private hemiLight!: THREE.HemisphereLight;
  private keyLight!: THREE.DirectionalLight;
  private fillLight!: THREE.DirectionalLight;
  private ceilLight!: THREE.PointLight;
  private bedroomFillLight!: THREE.PointLight;
  private ceilDiffuserMat!: THREE.MeshBasicMaterial;
  private activeCorridorFloorTex: THREE.Texture | null = null;
  private activeCinemaFloorTex: THREE.Texture | null = null;
  private labelResizeVisuals = new Map<string, THREE.Mesh>();
  private posterResizeVisuals = new Map<string, THREE.Mesh[]>();
  private stickerResizeVisuals = new Map<string, THREE.Mesh[]>();
  private hoveredResizeTarget: { kind: "label" | "poster" | "sticker" | "rug"; id: string } | null = null;
  private plushComforter!: PlushComforter3DHandle;
  private chairGroupRef: THREE.Group | null = null;
  private resizingRug = false;
  private resizingRugNext: { scaleX: number; scaleZ: number } = { scaleX: 1, scaleZ: 1 };
  private carryingFigureGroup: THREE.Group | null = null;
  private carryingFigureDisposables: Array<{ dispose: () => void }> = [];
  private carryingFigureMovingId: string | null = null;

  // Materiais reutilizados na reconstrução das estantes (6 estilos distintos!)
  private woodMatH!: THREE.MeshStandardMaterial;
  private woodMatV!: THREE.MeshStandardMaterial;
  private woodBackMat!: THREE.MeshStandardMaterial;
  private styleMats!: Record<
    BookcaseStyleKey,
    {
      side: THREE.Material;
      plank: THREE.Material;
      back: THREE.Material;
    }
  >;

  private bookcasesGroup = new THREE.Group();
  private bookcasesDisposables: Array<{ dispose: () => void }> = [];
  private labelsGroup = new THREE.Group();
  private labelsDisposables: Array<{ dispose: () => void }> = [];
  private activeLabels: ShelfLabel[] = [];
  private labelMeshes = new Map<string, THREE.Mesh>();
  private draggingLabelId: string | null = null;
  private draggingLabelNext: {
    bookcase: number;
    shelf: number;
    x: number;
    wallShelfId?: string | null;
  } | null = null;
  private pinnedWallGhost: { wall: RoomWallId; u: number; y: number } | null = null;
  private pendingStickerMesh: THREE.Mesh | null = null;
  private pendingStickerDisposables: Array<{ dispose: () => void }> = [];
  private pendingStickerSize = 0.28;
  private placingPosterMode = false;
  private resizingLabelId: string | null = null;
  private resizingLabelStartW = 0.56;
  private resizingLabelNextW = 0.56;
  private resizingStickerId: string | null = null;
  private resizingStickerStartSize = 0.22;
  private resizingStickerNextSize = 0.22;
  private wallMaterialsByWall = new Map<RoomWallId, THREE.MeshStandardMaterial>();
  private corridorDefaultMaterials = new Map<THREE.Mesh, THREE.Material>();
  private perWallActiveTextures = new Map<RoomWallId, THREE.Texture>();
  private deskTopMesh: THREE.Mesh | null = null;
  private deskLegMeshes: THREE.Mesh[] = [];
  private deskTowerGroup: THREE.Group | null = null;
  private shopFurnitureGroup = new THREE.Group();
  private shopFurnitureDisposables: Array<{ dispose: () => void }> = [];
  private placingShopFurnitureDraft: {
    kind: ShopFurnitureKind;
    movingId?: string;
    x: number;
    z: number;
    rotY: number;
  } | null = null;
  private dividersGroup = new THREE.Group();
  private dividersDisposables: Array<{ dispose: () => void }> = [];
  private activeDividers: ShelfDivider[] = [];
  private dividerMeshes = new Map<string, THREE.Mesh>();
  private postersGroup = new THREE.Group();
  private postersDisposables: Array<{ dispose: () => void }> = [];
  private activePosters: WallPoster[] = [];
  private posterGroups = new Map<string, THREE.Group>();
  private figuresGroup = new THREE.Group();
  private figuresDisposables: Array<{ dispose: () => void }> = [];
  private activeFigures: ActionFigureItem[] = [];
  private figureRoots = new Map<string, THREE.Group>();
  private floorMesh!: THREE.Mesh;
  private floorMat!: THREE.MeshStandardMaterial;
  private activeFloorTex: THREE.Texture | null = null;
  private figureSurfaceMeshes: THREE.Mesh[] = [];
  private bookcaseTopMeshes: THREE.Mesh[] = [];

  // Móveis livres do quarto (Cama, Criado-mudo, Mesa do PC, Cadeira Gamer Rise Mode!)
  private furnitureLayout: RoomFurnitureLayout = createDefaultFurnitureLayout();
  private furnitureGroups!: Record<MovableFurnitureId, THREE.Group>;
  private furnitureHitMeshes: Array<{ id: MovableFurnitureId; mesh: THREE.Object3D }> = [];
  private furnitureHighlightGroup!: THREE.Group;
  private placingFurnitureDraft: {
    id: MovableFurnitureId;
    x: number;
    z: number;
    rotY: number;
    blocked: boolean;
    reason?: string;
  } | null = null;

  // Livro Guia 3D interativo na mesa do PC (abre na mão com páginas ilustradas!)
  private guideBook!: GuideBook3DHandle;
  private bookHighlightMesh!: THREE.Mesh;
  private readingGuideBook = false;
  private guideBookOpenProgress = 0;
  private bookHandRotX = 0.0;
  private bookHandRotY = 0.0;

  // Marcador 3D pulsante do Tutorial Guiado ao Vivo
  private tourBeaconGroup!: THREE.Group;
  private tourBeaconWorld: THREE.Vector3 | null = null;
  private tourBeaconRing!: THREE.Mesh;
  private tourBeaconArrow!: THREE.Mesh;

  // Modo visitante (somente leitura) + amigos andando ao vivo no Quarto 3D!
  private readOnly = false;
  private remotePeersGroup = new THREE.Group();
  private remoteAvatars = new Map<string, RemoteAvatar3DHandle>();
  private lastPoseEmitAt = 0;

  // Papel de parede customizável + porta articulada 3D + caixa de presente atrás da porta!
  private wallMaterial!: THREE.MeshStandardMaterial;
  private sideWallMaterial!: THREE.MeshStandardMaterial;
  private activeWallTex: THREE.Texture | null = null;
  private doorPivot!: THREE.Group;
  private doorOpenAngle = 0;
  private doorTargetOpen = false;
  private doorAutoCloseTimer = 0;
  private doorGiftNoticeMesh!: THREE.Mesh;
  private giftBehindDoorGroup = new THREE.Group();
  private giftDisposables: Array<{ dispose: () => void }> = [];
  private activeGiftId: string | null = null;
  private giftGlowRing: THREE.Mesh | null = null;
  private giftLidPivot: THREE.Group | null = null;

  // Prateleiras avulsas na parede + adesivos colados nas estantes/paredes!
  private wallShelvesGroup = new THREE.Group();
  private wallShelfSurfaceMeshes: THREE.Mesh[] = [];
  private wallShelfGroups = new Map<string, THREE.Group>();
  private wallShelvesDisposables: Array<{ dispose: () => void }> = [];
  private activeWallShelves: WallShelfItem[] = [];
  private stickersGroup = new THREE.Group();
  private stickerMeshes = new Map<string, THREE.Mesh>();
  private stickersDisposables: Array<{ dispose: () => void }> = [];
  private activeStickers: ShelfSticker[] = [];
  private draggingWallShelfId: string | null = null;
  private draggingWallShelfPos: { wall: Exclude<RoomWallId, "door">; u: number; y: number } | null = null;
  private draggingStickerId: string | null = null;
  private draggingStickerNext: {
    freePos?: { x: number; y: number; z: number } | null;
    freeNormal?: { x: number; y: number; z: number } | null;
    wall: RoomWallId | null;
    bookcase: number;
    face: ShelfSticker["face"];
    u: number;
    y: number;
  } | null = null;
  private doorEntryAnim: { t: number; startZ: number; endZ: number } | null = null;

  // Espelho 3D com reflexo em tempo real do bonequinho do próprio jogador!
  private mirrorRenderTarget: THREE.WebGLRenderTarget | null = null;
  private mirrorCamera: THREE.PerspectiveCamera | null = null;
  private mirrorGlassMat: THREE.MeshBasicMaterial | null = null;
  private localMirrorAvatar: RemoteAvatar3DHandle | null = null;
  private localMirrorPeer: RemoteRoomPeer | null = null;
  private mirrorFrameCounter = 0;
  private mirrorForceRender = true;

  // Tela do PC gamer (papel de parede + brilho real de monitor ligado!)
  private pcScreenCanvas!: HTMLCanvasElement;
  private pcScreenTex!: THREE.CanvasTexture;
  private pcScreenMesh!: THREE.Mesh;
  private pcScreenLight!: THREE.PointLight;
  private pcBiasStripMat!: THREE.MeshBasicMaterial;
  private pcWallpaperUrl: string | null = null;
  private pcGlowColor = "#38bdf8";
  private pcShowTaskbar = true;
  private pcLoadedImg: DrawableImageSource | null = null;
  private pcLastClockKey = "";
  private pcClockCheckAccum = 0;
  private pcYoutubeOverlayEl: HTMLElement | null = null;
  private pcYoutubeActive = false;
  private windowStreetViewOverlayEl: HTMLElement | null = null;
  private windowStreetViewActive = false;
  private windowOpenTarget = false;
  private windowOpenAngle = 0;
  private windowLeftPivot: THREE.Group | null = null;
  private windowRightPivot: THREE.Group | null = null;
  private windowBackMesh: THREE.Mesh | null = null;
  private windowHitMesh: THREE.Mesh | null = null;
  private windowHighlightMesh: THREE.LineSegments | null = null;
  private windowMoonLight: THREE.PointLight | null = null;

  // Guarda-roupas customizável + Tapete fofinho movível + Celular 3D em pé no criado-mudo
  private wardrobeGroup!: THREE.Group;
  private wardrobeDisposables: THREE.Material[] = [];
  private plushRug!: PlushRug3DHandle;
  private bedsidePhone: BedsidePhone3DHandle | null = null;
  private goalsPlaque: GoalsPlaque3DHandle | null = null;
  private goalsPlaqueTransform: GoalsPlaqueTransform = createDefaultGoalsPlaque();
  private draggingGoalsPlaqueNext: GoalsPlaqueTransform | null = null;

  // Corredor + Sala de Cinema 3D vizinha (telão gigante + 18 poltronas sentáveis!)
  private cinemaComplex: CinemaComplex3DHandle | null = null;
  private cinemaDoorOpen = 0;
  private cinemaDoorTargetOpen = false;
  private cinemaDoorTimer = 0;
  private seatedCinemaSeat: CinemaSeatSpec | null = null;
  private currentZone: "bedroom" | "corridor" | "cinema" = "bedroom";
  private cinemaYoutubeOverlayEl: HTMLElement | null = null;
  private cinemaYoutubeActive = false;
  private resizingPosterId: string | null = null;
  private resizingPosterStart: { w: number; h: number } | null = null;
  private resizingPosterNext: { customW: number; customH: number } | null = null;

  private cases = new Map<string, CaseObject>();
  private ledBars: THREE.MeshBasicMaterial[] = [];
  private ledLights: THREE.PointLight[] = [];
  private ledBookcaseEntries: Array<{
    bookcaseId: number;
    mat: THREE.MeshBasicMaterial;
    lights: THREE.PointLight[];
  }> = [];
  private roomWallGlow: THREE.PointLight;
  private shelfPlanes: Array<{ bookcase: number; shelf: number; mesh: THREE.Mesh }> = [];
  private plankMeshes: THREE.Mesh[] = [];
  private wallMeshes: Array<{ wall: RoomWallId; mesh: THREE.Mesh }> = [];
  private dragFrontPlanes: Array<{ bookcase: number; mesh: THREE.Mesh }> = [];
  private placementCursor: THREE.Mesh;

  // Destaques verdes 3D nos locais editáveis + fantasmas de posicionamento livre
  private wallHighlightGroup!: THREE.Group;
  private shelfFrontHighlight!: THREE.Mesh;
  private shelfTopHighlight!: THREE.Mesh;
  private pcHighlightGroup!: THREE.Group;
  private figureHighlightRing!: THREE.Mesh;
  private bookcaseGhostGroup!: THREE.Group;
  private bookcaseGhostFillMat!: THREE.MeshBasicMaterial;
  private bookcaseGhostEdgeMat!: THREE.LineBasicMaterial;

  // Arraste de divisória, pôster e Action Figure
  private draggingDividerId: string | null = null;
  private draggingDividerX = 0;
  private draggingPosterId: string | null = null;
  private draggingPosterPos: { wall: RoomWallId; u: number; y: number } | null = null;
  private draggingFigureId: string | null = null;
  private draggingFigurePos: { x: number; y: number; z: number; rotY: number } | null = null;

  // Modo posicionamento livre de nova estante ou novo Action Figure no quarto!
  private placingBookcaseDraft: {
    id?: number;
    width: number;
    shelfCount: number;
    rotY: number;
    x: number;
    z: number;
    blocked: boolean;
    reason?: string;
  } | null = null;
  private placingFigureMode = false;
  private placingFigureRotY = 0;

  // Câmera em primeira pessoa LIVRE pelo quarto todo!
  private camPos = new THREE.Vector3(0, 1.24, 3.25);
  private desiredPos = new THREE.Vector3(0, 1.24, 3.25);
  private camYaw = 0;
  private desiredYaw = 0;
  private camPitch = -0.04;
  private desiredPitch = -0.04;

  // Estados de interação
  private placingNewMode = false;
  private canMoveCases = true;
  private carryingUid: string | null = null;
  private carryRotY = 0;
  private carryFlat = false;
  private hoveredUid: string | null = null;
  private draggingUid: string | null = null;
  private dragPlacement: {
    bookcase: number;
    shelf: number;
    x: number;
    z: number;
    rotY: number;
    flat: boolean;
    stackLevel: number;
  } | null = null;
  private dragFreePos: { x: number; y: number; z: number } | null = null;

  // Modo "Na mão em primeira pessoa" (caixinhas e Action Figures 3D!)
  private inspectingUid: string | null = null;
  private inspectingFigureId: string | null = null;
  private figureHandRotX = 0.08;
  private figureHandRotY = 0.28;
  private handOpen = false;
  private handMediaPulled = false;
  private handPulledDiscIndex = 0;
  private handRotX = 0.08;
  private handRotY = 0.34;

  // Pointer & teclado
  private raycaster = new THREE.Raycaster();
  private pointer = new THREE.Vector2();
  private camDrag: {
    pointerId: number;
    lastX: number;
    lastY: number;
    moved: number;
    button: number;
    mode:
      | "camera"
      | "hand-box"
      | "hand-media"
      | "hand-figure"
      | "hand-book"
      | "drag-shelf"
      | "drag-case-free"
      | "drag-label"
      | "resize-label"
      | "drag-divider"
      | "drag-poster"
      | "resize-poster"
      | "drag-figure"
      | "drag-wallshelf"
      | "drag-sticker"
      | "resize-sticker"
      | "resize-rug"
      | "drag-goals-plaque";
  } | null = null;
  private keysPressed = new Set<string>();
  // Controles móveis Twin-Stick (Alavanca Esquerda: andar 360° · Alavanca Direita: girar 360° + olhar cima/baixo!)
  private virtualStrafe = 0;
  private virtualForward = 0;
  private virtualLookYaw = 0;
  private virtualLookPitch = 0;
  private virtualVertical = 0;
  private activeTouches = new Map<number, { x: number; y: number }>();
  private lastPinchDist: number | null = null;

  private raf = 0;
  private lastTime = performance.now();
  private disposed = false;
  private resizeObserver: ResizeObserver | null = null;

  constructor(container: HTMLElement, callbacks: RoomSceneCallbacks) {
    this.container = container;
    this.callbacks = callbacks;

    const coarsePointer = window.matchMedia?.("(pointer: coarse)")?.matches ?? false;
    this.isMobile =
      coarsePointer || (navigator.maxTouchPoints > 0 && window.innerWidth <= 1024);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x0d0b10);
    // Neblina muito suave apenas fora do quarto pra nunca embaçar texto à distância!
    this.scene.fog = new THREE.Fog(0x0d0b10, 12, 26);

    const w = Math.max(320, container.clientWidth || 860);
    const h = Math.max(420, container.clientHeight || 620);
    this.camera = new THREE.PerspectiveCamera(46, w / h, 0.04, 35);
    this.camera.rotation.order = "YXZ";

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isMobile,
      alpha: false,
      powerPreference: "high-performance",
    });
    this.initialMobileTier = this.isMobile ? detectInitialMobileTier(this.renderer) : "high";
    this.mobileTier = this.initialMobileTier;
    this.renderer.setPixelRatio(
      Math.min(
        window.devicePixelRatio || 1,
        this.isMobile ? (this.mobileTier === "high" ? 1.6 : this.mobileTier === "low" ? 0.85 : 1.2) : 2,
      ),
    );
    this.renderer.setSize(w, h);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    const enableShadows = !this.isMobile || this.mobileTier === "high";
    this.renderer.shadowMap.enabled = enableShadows;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.domElement.className = "block h-full w-full touch-none outline-none";

    this.maxAniso = Math.min(
      this.isMobile ? (this.mobileTier === "high" ? 8 : 4) : 16,
      this.renderer.capabilities.getMaxAnisotropy() || 8,
    );

    container.replaceChildren(this.renderer.domElement);

    // Iluminação aconchegante do quarto inteiro (armazenada pra regulagem de brilho!)
    this.hemiLight = new THREE.HemisphereLight(0xffeedd, 0x1a1528, 0.62);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(0xfff1dc, 1.05);
    this.keyLight.position.set(2.8, 4.4, 4.8);
    this.keyLight.castShadow = !this.isMobile || this.mobileTier === "high";
    const shadowRes = this.isMobile ? 1024 : 2048;
    this.keyLight.shadow.mapSize.set(shadowRes, shadowRes);
    this.keyLight.shadow.camera.near = 0.5;
    this.keyLight.shadow.camera.far = 16;
    this.keyLight.shadow.camera.left = -6.0;
    this.keyLight.shadow.camera.right = 6.0;
    this.keyLight.shadow.camera.top = 3.5;
    this.keyLight.shadow.camera.bottom = -0.8;
    this.keyLight.shadow.bias = -0.0005;
    this.scene.add(this.keyLight);

    this.fillLight = new THREE.DirectionalLight(0x99bbff, 0.34);
    this.fillLight.position.set(-3.2, 2.0, 2.8);
    this.scene.add(this.fillLight);

    this.roomWallGlow = new THREE.PointLight(0xffb627, 2.0, 8.5, 1.5);
    this.roomWallGlow.position.set(0, 1.55, 1.15);
    this.scene.add(this.roomWallGlow);

    // Texturas e materiais pros 6 estilos de estante
    const woodH = createDarkWoodTexture(false, this.maxAniso);
    const woodV = createDarkWoodTexture(true, this.maxAniso);
    const oakH = createLightOakTexture(false, this.maxAniso);
    const oakV = createLightOakTexture(true, this.maxAniso);
    this.woodMatH = new THREE.MeshStandardMaterial({
      map: woodH,
      roughness: 0.44,
      metalness: 0.05,
    });
    this.woodMatV = new THREE.MeshStandardMaterial({
      map: woodV,
      roughness: 0.46,
      metalness: 0.05,
    });
    this.woodBackMat = new THREE.MeshStandardMaterial({
      map: woodH,
      color: 0x856653,
      roughness: 0.68,
      metalness: 0.02,
    });

    const oakMatH = new THREE.MeshStandardMaterial({ map: oakH, roughness: 0.42, metalness: 0.04 });
    const oakMatV = new THREE.MeshStandardMaterial({ map: oakV, roughness: 0.44, metalness: 0.04 });
    const oakBackMat = new THREE.MeshStandardMaterial({ map: oakH, color: 0xb89672, roughness: 0.64 });
    const matteBlackSide = new THREE.MeshStandardMaterial({ color: 0x161821, roughness: 0.42, metalness: 0.16 });
    const matteBlackBack = new THREE.MeshStandardMaterial({ color: 0x11131b, roughness: 0.62, metalness: 0.1 });
    const galleryWhiteSide = new THREE.MeshStandardMaterial({ color: 0xe6eaf2, roughness: 0.36, metalness: 0.04 });
    const galleryWhiteBack = new THREE.MeshStandardMaterial({ color: 0xd5dce8, roughness: 0.52, metalness: 0.03 });
    const industrialMetal = new THREE.MeshStandardMaterial({ color: 0x20232b, roughness: 0.34, metalness: 0.78 });
    const industrialBack = new THREE.MeshStandardMaterial({ color: 0x191b22, roughness: 0.65, metalness: 0.45 });
    const glassFrame = new THREE.MeshStandardMaterial({ color: 0x1c2633, roughness: 0.25, metalness: 0.82 });
    const glassPlank = new THREE.MeshStandardMaterial({
      color: 0xbae6fd,
      roughness: 0.12,
      metalness: 0.15,
      transparent: true,
      opacity: 0.42,
    });
    const glassBack = new THREE.MeshStandardMaterial({
      color: 0x182534,
      roughness: 0.22,
      metalness: 0.35,
      transparent: true,
      opacity: 0.65,
    });

    this.styleMats = {
      "dark-walnut": { side: this.woodMatV, plank: this.woodMatH, back: this.woodBackMat },
      "light-oak": { side: oakMatV, plank: oakMatH, back: oakBackMat },
      "matte-black": { side: matteBlackSide, plank: matteBlackSide, back: matteBlackBack },
      "gallery-white": { side: galleryWhiteSide, plank: galleryWhiteSide, back: galleryWhiteBack },
      industrial: { side: industrialMetal, plank: oakMatH, back: industrialBack },
      "glass-vitrine": { side: glassFrame, plank: glassPlank, back: glassBack },
    };

    // Cursor luminoso de posicionamento na madeira (criado antes do rebuildBookcases!)
    const cursorGeo = new THREE.RingGeometry(0.055, 0.085, 28);
    cursorGeo.rotateX(-Math.PI / 2);
    const cursorMat = new THREE.MeshBasicMaterial({
      color: 0xffb627,
      transparent: true,
      opacity: 0.88,
      side: THREE.DoubleSide,
    });
    this.placementCursor = new THREE.Mesh(cursorGeo, cursorMat);
    this.placementCursor.visible = false;
    this.scene.add(this.placementCursor);

    // Constrói o quarto fechado 360° (incluindo móveis e livro 3D) antes dos destaques editáveis!
    this.buildEnclosedBedroom();

    // Constrói os destaques verdes 3D de áreas editáveis
    this.buildEditableHighlights();
    this.scene.add(this.bookcasesGroup);
    this.scene.add(this.labelsGroup);
    this.scene.add(this.dividersGroup);
    this.scene.add(this.postersGroup);
    this.scene.add(this.figuresGroup);
    this.scene.add(this.remotePeersGroup);
    this.scene.add(this.wallShelvesGroup);
    this.scene.add(this.stickersGroup);
    this.scene.add(this.shopFurnitureGroup);
    this.scene.add(this.giftBehindDoorGroup);
    this.rebuildBookcases();
    this.applyMobileQualityTier(this.mobileTier);
    this.applyLightingLevels();

    this.bindEvents();
    this.loop(performance.now());
  }

  /** Constrói o quarto fechado 360° (4 paredes, teto, janela, tapete, mesa gamer). */
  private buildEnclosedBedroom() {
    const floorTex = createFloorWoodTexture(this.maxAniso);
    const roomW = ROOM_HALF_W * 2;
    const roomD = ROOM_FRONT_Z - ROOM_BACK_Z;
    const roomCenterZ = (ROOM_BACK_Z + ROOM_FRONT_Z) / 2;
    const wallH = ROOM_CEIL_Y - FLOOR_Y;
    const wallCenterY = FLOOR_Y + wallH / 2;

    const wallMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.9,
      metalness: 0.02,
    });
    const sideWallMat = new THREE.MeshStandardMaterial({
      color: 0xf4f2fa,
      roughness: 0.9,
      metalness: 0.02,
    });
    this.wallMaterial = wallMat;
    this.sideWallMaterial = sideWallMat;
    this.setRoomWallStyle("dark-slate", null);
    const ceilMat = new THREE.MeshStandardMaterial({
      color: 0x100e16,
      roughness: 0.95,
    });

    // Parede principal (atrás das estantes)
    const backWall = new THREE.Mesh(new THREE.PlaneGeometry(roomW, wallH), wallMat);
    backWall.position.set(0, wallCenterY, ROOM_BACK_Z);
    backWall.receiveShadow = true;
    backWall.userData.roomWall = "back" satisfies RoomWallId;
    this.scene.add(backWall);
    this.wallMeshes.push({ wall: "back", mesh: backWall });

    // Helper para mapear UVs proporcionais à parede inteira — garante papel de parede 100% CONTÍNUO sem emendas nem partes encolhidas ao redor de portas e janelas!
    const remapPlaneUv = (
      geo: THREE.PlaneGeometry,
      uMin: number,
      uMax: number,
      vMin: number,
      vMax: number,
    ) => {
      const uv = geo.attributes.uv as THREE.BufferAttribute;
      for (let i = 0; i < uv.count; i++) {
        const u = uv.getX(i);
        const v = uv.getY(i);
        uv.setXY(i, uMin + u * (uMax - uMin), vMin + v * (vMax - vMin));
      }
      uv.needsUpdate = true;
      return geo;
    };

    // Parede oposta (atrás do jogador quando olha pras estantes) — COM VÃO REAL RECORTADO PRA PORTA e UV contínua!
    const doorHoleHalfW = 0.47;
    const doorHoleH = 2.16;
    const doorLeftX = DOOR_CENTER_X - doorHoleHalfW; // 2.08
    const doorRightX = DOOR_CENTER_X + doorHoleHalfW; // 3.02

    const addFrontWallSeg = (x0: number, x1: number, y0: number, y1: number) => {
      const segW = Math.max(0.05, x1 - x0);
      const segH = Math.max(0.05, y1 - y0);
      // rotation.y = Math.PI -> local -X = +X (u=0 em ROOM_HALF_W, u=1 em -ROOM_HALF_W)
      const uMin = (ROOM_HALF_W - x1) / roomW;
      const uMax = (ROOM_HALF_W - x0) / roomW;
      const vMin = (y0 - FLOOR_Y) / wallH;
      const vMax = (y1 - FLOOR_Y) / wallH;
      const m = new THREE.Mesh(
        remapPlaneUv(new THREE.PlaneGeometry(segW, segH), uMin, uMax, vMin, vMax),
        wallMat,
      );
      m.rotation.y = Math.PI;
      m.position.set((x0 + x1) / 2, (y0 + y1) / 2, ROOM_FRONT_Z);
      m.receiveShadow = true;
      m.userData.roomWall = "front" satisfies RoomWallId;
      this.scene.add(m);
      this.wallMeshes.push({ wall: "front", mesh: m });
    };
    addFrontWallSeg(-ROOM_HALF_W, doorLeftX, FLOOR_Y, ROOM_CEIL_Y);
    addFrontWallSeg(doorRightX, ROOM_HALF_W, FLOOR_Y, ROOM_CEIL_Y);
    addFrontWallSeg(doorLeftX, doorRightX, FLOOR_Y + doorHoleH, ROOM_CEIL_Y);

    // Parede esquerda (com vão real recortado na Janela 3D em Z=2.85, Y=1.62 e UV 100% contínua!)
    const winHoleZ0 = 2.85 - 0.77;
    const winHoleZ1 = 2.85 + 0.77;
    const winHoleY0 = 1.62 - 0.6;
    const winHoleY1 = 1.62 + 0.6;
    const addLeftWallSeg = (z0: number, z1: number, y0: number, y1: number) => {
      const segW = Math.max(0.05, z1 - z0);
      const segH = Math.max(0.05, y1 - y0);
      // rotation.y = +Math.PI/2 -> local -X = +Z (u=0 em ROOM_FRONT_Z, u=1 em ROOM_BACK_Z)
      const uMin = (ROOM_FRONT_Z - z1) / roomD;
      const uMax = (ROOM_FRONT_Z - z0) / roomD;
      const vMin = (y0 - FLOOR_Y) / wallH;
      const vMax = (y1 - FLOOR_Y) / wallH;
      const m = new THREE.Mesh(
        remapPlaneUv(new THREE.PlaneGeometry(segW, segH), uMin, uMax, vMin, vMax),
        sideWallMat,
      );
      m.rotation.y = Math.PI / 2;
      m.position.set(-ROOM_HALF_W, (y0 + y1) / 2, (z0 + z1) / 2);
      m.receiveShadow = true;
      m.userData.roomWall = "left" satisfies RoomWallId;
      this.scene.add(m);
      this.wallMeshes.push({ wall: "left", mesh: m });
    };
    addLeftWallSeg(ROOM_BACK_Z, winHoleZ0, FLOOR_Y, ROOM_CEIL_Y);
    addLeftWallSeg(winHoleZ1, ROOM_FRONT_Z, FLOOR_Y, ROOM_CEIL_Y);
    addLeftWallSeg(winHoleZ0, winHoleZ1, FLOOR_Y, winHoleY0);
    addLeftWallSeg(winHoleZ0, winHoleZ1, winHoleY1, ROOM_CEIL_Y);

    // Parede direita
    const rightWall = new THREE.Mesh(new THREE.PlaneGeometry(roomD, wallH), sideWallMat);
    rightWall.rotation.y = -Math.PI / 2;
    rightWall.position.set(ROOM_HALF_W, wallCenterY, roomCenterZ);
    rightWall.receiveShadow = true;
    rightWall.userData.roomWall = "right" satisfies RoomWallId;
    this.scene.add(rightWall);
    this.wallMeshes.push({ wall: "right", mesh: rightWall });

    // Teto do quarto (editável com martelinho!) + luminária quente central do quarto
    const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(roomW, roomD), ceilMat);
    ceiling.rotation.x = Math.PI / 2;
    ceiling.position.set(0, ROOM_CEIL_Y, roomCenterZ);
    ceiling.userData.roomWall = "ceiling-room" satisfies RoomWallId;
    this.scene.add(ceiling);
    this.corridorDefaultMaterials.set(ceiling, ceilMat);
    this.wallMeshes.push({ wall: "ceiling-room", mesh: ceiling });

    const lampMount = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.22, 0.06, 24),
      new THREE.MeshStandardMaterial({ color: 0x201d28, roughness: 0.5, metalness: 0.4 }),
    );
    lampMount.position.set(0, ROOM_CEIL_Y - 0.03, 2.75);
    this.scene.add(lampMount);
    this.ceilDiffuserMat = new THREE.MeshBasicMaterial({ color: 0xfff0cc });
    const lampDiffuser = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.16, 0.025, 24),
      this.ceilDiffuserMat,
    );
    lampDiffuser.position.set(0, ROOM_CEIL_Y - 0.065, 2.75);
    this.scene.add(lampDiffuser);
    this.ceilLight = new THREE.PointLight(0xffe6ba, 2.2, 6.4, 1.6);
    this.ceilLight.position.set(0, ROOM_CEIL_Y - 0.22, 2.75);
    this.scene.add(this.ceilLight);
    this.bedroomFillLight = new THREE.PointLight(0xffe6ba, 1.35, 5.6, 1.6);
    this.bedroomFillLight.position.set(0, 1.95, 1.75);
    this.scene.add(this.bedroomFillLight);

    // Piso do quarto (personalizável 100% livre: pré-prontos, cor lisa ou foto do Google HD!)
    const floorMat = new THREE.MeshStandardMaterial({
      map: floorTex,
      roughness: 0.56,
      metalness: 0.08,
    });
    this.floorMat = floorMat;
    this.activeFloorTex = floorTex;
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(roomW, roomD), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, FLOOR_Y, roomCenterZ);
    floor.receiveShadow = true;
    floor.userData.roomFloor = true;
    this.floorMesh = floor;
    this.figureSurfaceMeshes.push(floor);
    this.scene.add(floor);

    // Tapete fofinho peludinho movível e personalizável (com textura shag + franjinhas!)
    this.plushRug = buildPlushShagRug3D(this.maxAniso);
    this.plushRug.root.position.set(
      this.furnitureLayout.rug.x,
      FLOOR_Y,
      this.furnitureLayout.rug.z,
    );
    this.plushRug.root.rotation.y = this.furnitureLayout.rug.rotY;
    this.scene.add(this.plushRug.root);

    // Rodapés de madeira escura nas 4 paredes (recortado no vão da porta!)
    const bbBack = new THREE.Mesh(new THREE.BoxGeometry(roomW, 0.14, 0.04), this.woodMatH);
    bbBack.position.set(0, FLOOR_Y + 0.07, ROOM_BACK_Z + 0.02);
    this.scene.add(bbBack);
    const bbFrontLeftW = Math.max(0.2, doorLeftX - 0.04 - -ROOM_HALF_W);
    const bbFrontLeft = new THREE.Mesh(
      new THREE.BoxGeometry(bbFrontLeftW, 0.14, 0.04),
      this.woodMatH,
    );
    bbFrontLeft.position.set(-ROOM_HALF_W + bbFrontLeftW / 2, FLOOR_Y + 0.07, ROOM_FRONT_Z - 0.02);
    this.scene.add(bbFrontLeft);
    const bbFrontRightW = Math.max(0.2, ROOM_HALF_W - (doorRightX + 0.04));
    const bbFrontRight = new THREE.Mesh(
      new THREE.BoxGeometry(bbFrontRightW, 0.14, 0.04),
      this.woodMatH,
    );
    bbFrontRight.position.set(
      doorRightX + 0.04 + bbFrontRightW / 2,
      FLOOR_Y + 0.07,
      ROOM_FRONT_Z - 0.02,
    );
    this.scene.add(bbFrontRight);
    const bbLeft = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.14, roomD), this.woodMatH);
    bbLeft.position.set(-ROOM_HALF_W + 0.02, FLOOR_Y + 0.07, roomCenterZ);
    this.scene.add(bbLeft);
    const bbRight = bbLeft.clone();
    bbRight.position.x = ROOM_HALF_W - 0.02;
    this.scene.add(bbRight);

    // JANELA 3D ARTICULADA NA PAREDE ESQUERDA (abre as 2 folhas + mostra vista real da rua no Street View!)
    const winGroup = new THREE.Group();
    winGroup.position.set(-ROOM_HALF_W + 0.03, 1.62, 2.85);
    winGroup.rotation.y = Math.PI / 2;

    const winInnerW = 1.54;
    const winInnerH = 1.2;
    const winFrameThick = 0.09;
    const winFrameDepth = 0.1;

    // Moldura vazada (topo, peitoril projetado e laterais)
    const wfTop = new THREE.Mesh(
      new THREE.BoxGeometry(winInnerW + winFrameThick * 2, winFrameThick, winFrameDepth),
      this.woodMatH,
    );
    wfTop.position.set(0, winInnerH / 2 + winFrameThick / 2, 0.01);
    winGroup.add(wfTop);
    const wfSill = new THREE.Mesh(
      new THREE.BoxGeometry(winInnerW + winFrameThick * 2 + 0.08, winFrameThick + 0.01, winFrameDepth + 0.07),
      this.woodMatH,
    );
    wfSill.position.set(0, -winInnerH / 2 - winFrameThick / 2, 0.04);
    winGroup.add(wfSill);
    for (const sx of [-1, 1]) {
      const wfSide = new THREE.Mesh(
        new THREE.BoxGeometry(winFrameThick, winInnerH, winFrameDepth),
        this.woodMatV,
      );
      wfSide.position.set(sx * (winInnerW / 2 + winFrameThick / 2), 0, 0.01);
      winGroup.add(wfSide);
    }

    // Recuo externo noturno atrás da janela (permite que as portinhas abram pra FORA visivelmente!)
    const nightBoxDepth = 0.92;
    const nightSkyMat = new THREE.MeshBasicMaterial({ color: 0x0e1936, side: THREE.BackSide });
    const nightBox = new THREE.Mesh(
      new THREE.BoxGeometry(winInnerW + 0.16, winInnerH + 0.16, nightBoxDepth),
      nightSkyMat,
    );
    nightBox.position.set(0, 0, -nightBoxDepth / 2 - 0.02);
    winGroup.add(nightBox);

    // Plano invisível no vão exato da janela (referência 3D pra projeção do Street View!)
    const winBack = new THREE.Mesh(
      new THREE.PlaneGeometry(winInnerW, winInnerH),
      new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }),
    );
    winBack.position.z = 0.012;
    winGroup.add(winBack);
    this.windowBackMesh = winBack;

    // Duas folhas articuladas da janela (abrem pra FORA do quarto em direção à rua!)
    const sashW = winInnerW / 2;
    const sashGlassMat = new THREE.MeshStandardMaterial({
      color: 0x8bb6ff,
      roughness: 0.12,
      metalness: 0.18,
      transparent: true,
      opacity: 0.24,
      side: THREE.DoubleSide,
    });
    const sashHandleMat = new THREE.MeshStandardMaterial({
      color: 0xd9b15f,
      roughness: 0.26,
      metalness: 0.85,
    });

    const buildWindowSash = (side: -1 | 1): THREE.Group => {
      const piv = new THREE.Group();
      piv.position.set(side * (winInnerW / 2), 0, -0.01);
      const dir = side < 0 ? 1 : -1;
      const cx = dir * (sashW / 2);

      // Vidro translúcido da folha
      const pane = new THREE.Mesh(new THREE.PlaneGeometry(sashW - 0.06, winInnerH - 0.08), sashGlassMat);
      pane.position.set(cx, 0, 0);
      piv.add(pane);

      // Contorno de madeira da folha + travessa horizontal central
      const railTop = new THREE.Mesh(new THREE.BoxGeometry(sashW, 0.045, 0.032), this.woodMatH);
      railTop.position.set(cx, winInnerH / 2 - 0.022, 0);
      piv.add(railTop);
      const railBot = new THREE.Mesh(new THREE.BoxGeometry(sashW, 0.045, 0.032), this.woodMatH);
      railBot.position.set(cx, -winInnerH / 2 + 0.022, 0);
      piv.add(railBot);
      const railMid = new THREE.Mesh(new THREE.BoxGeometry(sashW - 0.05, 0.032, 0.026), this.woodMatH);
      railMid.position.set(cx, 0, 0);
      piv.add(railMid);
      const stileOuter = new THREE.Mesh(new THREE.BoxGeometry(0.042, winInnerH, 0.032), this.woodMatV);
      stileOuter.position.set(dir * 0.021, 0, 0);
      piv.add(stileOuter);
      const stileInner = new THREE.Mesh(new THREE.BoxGeometry(0.036, winInnerH, 0.032), this.woodMatV);
      stileInner.position.set(dir * (sashW - 0.018), 0, 0);
      piv.add(stileInner);

      // Trava/puxador dourado no centro
      const latch = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.085, 0.024), sashHandleMat);
      latch.position.set(dir * (sashW - 0.036), -0.02, 0.024);
      piv.add(latch);

      winGroup.add(piv);
      return piv;
    };

    this.windowLeftPivot = buildWindowSash(-1);
    this.windowRightPivot = buildWindowSash(1);

    // Destaque verde sutil ao passar o mouse na janela + hitbox clicável
    const winHlGeo = new THREE.EdgesGeometry(
      new THREE.BoxGeometry(winInnerW + winFrameThick * 2 + 0.03, winInnerH + winFrameThick * 2 + 0.03, 0.08),
    );
    this.windowHighlightMesh = new THREE.LineSegments(
      winHlGeo,
      new THREE.LineBasicMaterial({ color: 0x34d399 }),
    );
    this.windowHighlightMesh.position.set(0, 0, 0.04);
    this.windowHighlightMesh.visible = false;
    winGroup.add(this.windowHighlightMesh);

    const winHitMat = new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    this.windowHitMesh = new THREE.Mesh(
      new THREE.BoxGeometry(winInnerW + winFrameThick * 2, winInnerH + winFrameThick * 2, 0.14),
      winHitMat,
    );
    this.windowHitMesh.position.set(0, 0, 0.05);
    winGroup.add(this.windowHitMesh);

    const moonLight = new THREE.PointLight(0x6c8cff, 0.65, 4.4, 1.6);
    moonLight.position.set(0, 0, 0.35);
    moonLight.userData.baseIntensity = 0.65;
    moonLight.visible = !this.isMobile || this.mobileTier === "high";
    winGroup.add(moonLight);
    this.windowMoonLight = moonLight;
    this.accentLights.push(moonLight);
    this.scene.add(winGroup);

    // Mesa gamer com PC ligado (tela brilhante personalizável + gabinete RGB!)
    const deskGroup = new THREE.Group();
    deskGroup.position.set(ROOM_HALF_W - 0.54, FLOOR_Y, 3.35);
    const deskTop = new THREE.Mesh(
      new THREE.BoxGeometry(0.88, 0.05, 2.08),
      this.woodMatH,
    );
    deskTop.position.set(0, 0.76, 0);
    deskTop.castShadow = true;
    deskTop.receiveShadow = true;
    deskTop.userData.figureSurface = "desk";
    this.deskTopMesh = deskTop;
    this.figureSurfaceMeshes.push(deskTop);
    deskGroup.add(deskTop);
    const legGeo = new THREE.BoxGeometry(0.06, 0.74, 0.06);
    const legMat = new THREE.MeshStandardMaterial({ color: 0x191b22, roughness: 0.4, metalness: 0.6 });
    this.deskLegMeshes = [];
    for (const [lx, lz] of [
      [-0.38, -0.94],
      [0.38, -0.94],
      [-0.38, 0.94],
      [0.38, 0.94],
    ] as const) {
      const leg = new THREE.Mesh(legGeo, legMat);
      leg.position.set(lx, 0.37, lz);
      leg.userData.baseLz = lz;
      this.deskLegMeshes.push(leg);
      deskGroup.add(leg);
    }

    // Monitor ultrawide ligado com brilho emissivo real e papel de parede clicável!
    const monBase = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.02, 0.34), legMat);
    monBase.position.set(0.2, 0.795, -0.14);
    deskGroup.add(monBase);
    const monStand = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.28, 0.1), legMat);
    monStand.position.set(0.24, 0.93, -0.14);
    deskGroup.add(monStand);
    const monFrame = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.53, 1.12), legMat);
    monFrame.position.set(0.19, 1.16, -0.14);
    monFrame.castShadow = true;
    deskGroup.add(monFrame);

    this.pcScreenCanvas = document.createElement("canvas");
    this.pcLastClockKey = getUserLocalClock().key;
    drawPcScreenCanvas(
      this.pcScreenCanvas,
      null,
      this.pcGlowColor,
      this.pcShowTaskbar,
      this.isMobile,
    );
    this.pcScreenTex = new THREE.CanvasTexture(this.pcScreenCanvas);
    configureSharpTexture(this.pcScreenTex, this.maxAniso);

    const pcScreenMat = new THREE.MeshStandardMaterial({
      map: this.pcScreenTex,
      emissive: new THREE.Color(0xffffff),
      emissiveMap: this.pcScreenTex,
      emissiveIntensity: 0.96,
      roughness: 0.68,
      metalness: 0.02,
    });
    this.pcScreenMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.06, 0.48), pcScreenMat);
    this.pcScreenMesh.rotation.y = -Math.PI / 2;
    this.pcScreenMesh.position.set(0.169, 1.16, -0.14);
    this.pcScreenMesh.userData.pcMonitor = true;
    deskGroup.add(this.pcScreenMesh);

    // Fita de luz ambiente atrás do monitor + luz real da tela iluminando a mesa!
    this.pcBiasStripMat = new THREE.MeshBasicMaterial({ color: this.pcGlowColor });
    const pcBiasStrip = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.42, 0.98), this.pcBiasStripMat);
    pcBiasStrip.position.set(0.215, 1.16, -0.14);
    deskGroup.add(pcBiasStrip);

    this.pcScreenLight = new THREE.PointLight(this.pcGlowColor, 1.35, 3.8, 1.5);
    this.pcScreenLight.position.set(-0.36, 1.06, -0.14);
    deskGroup.add(this.pcScreenLight);

    // Gabinete PC gamer com vidro temperado e 3 ventoinhas RGB na direita da mesa!
    const towerGrp = new THREE.Group();
    const towerBody = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.48, 0.24),
      new THREE.MeshStandardMaterial({ color: 0x151822, roughness: 0.36, metalness: 0.55 }),
    );
    towerBody.position.set(0.08, 1.025, 0.72);
    towerBody.castShadow = true;
    towerGrp.add(towerBody);
    const fanRingGeo = new THREE.TorusGeometry(0.044, 0.006, 10, 20);
    const fanMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
    for (const fy of [0.89, 1.02, 1.15]) {
      const fan = new THREE.Mesh(fanRingGeo, fanMat);
      fan.rotation.y = Math.PI / 2;
      fan.position.set(-0.132, fy, 0.72);
      towerGrp.add(fan);
    }
    this.deskTowerGroup = towerGrp;
    deskGroup.add(towerGrp);

    // Mousepad arredondado, teclado mecânico RGB e mouse gamer ergonômico arredondado!
    const deskPeripherals = buildRoundedDeskPeripherals3D(this.maxAniso);
    deskGroup.add(deskPeripherals);
    deskGroup.position.set(
      this.furnitureLayout.desk.x,
      FLOOR_Y,
      this.furnitureLayout.desk.z,
    );
    deskGroup.rotation.y = this.furnitureLayout.desk.rotY;
    this.scene.add(deskGroup);

    // CADEIRA GAMER RISE MODE 3D (azul denim + preto, arredondada, almofadas RISE e apoio de pés!)
    const chairGroup = buildRiseGamingChair3D(this.maxAniso);
    this.chairGroupRef = chairGroup;
    chairGroup.position.set(
      this.furnitureLayout.chair.x,
      FLOOR_Y,
      this.furnitureLayout.chair.z,
    );
    chairGroup.rotation.y = this.furnitureLayout.chair.rotY;
    this.scene.add(chairGroup);

    // LIVRO GUIA 3D INTERATIVO ("Guia do Quarto 3D" em cima da mesa do PC — abre em 3D!)
    this.guideBook = buildInteractiveGuideBook3D(this.maxAniso);
    this.scene.add(this.guideBook.root);
    this.snapGuideBookToDesk(true);

    // CAMA 3D ACONCHEGANTE (móvel livre pra mudar de lugar no quarto!)
    const bedGroup = new THREE.Group();
    bedGroup.position.set(
      this.furnitureLayout.bed.x,
      FLOOR_Y,
      this.furnitureLayout.bed.z,
    );
    bedGroup.rotation.y = this.furnitureLayout.bed.rotY;

    const bedFrame = new THREE.Mesh(
      new THREE.BoxGeometry(1.68, 0.3, 2.22),
      this.woodMatH,
    );
    bedFrame.position.set(0, 0.19, 0);
    bedFrame.castShadow = true;
    bedFrame.receiveShadow = true;
    bedGroup.add(bedFrame);

    // Pés da cama
    const footGeo = new THREE.BoxGeometry(0.08, 0.1, 0.08);
    for (const [fx, fz] of [
      [-0.78, -1.04],
      [0.78, -1.04],
      [-0.78, 1.04],
      [0.78, 1.04],
    ] as const) {
      const foot = new THREE.Mesh(footGeo, this.woodMatV);
      foot.position.set(fx, 0.05, fz);
      bedGroup.add(foot);
    }

    // Cabeceira de madeira escura encostada na parede oposta (+Z) com almofada estofada
    const headboard = new THREE.Mesh(
      new THREE.BoxGeometry(1.76, 1.14, 0.08),
      this.woodMatH,
    );
    headboard.position.set(0, 0.59, 1.09);
    headboard.castShadow = true;
    headboard.receiveShadow = true;
    bedGroup.add(headboard);

    const headCushion = new THREE.Mesh(
      new THREE.BoxGeometry(1.56, 0.64, 0.05),
      new THREE.MeshStandardMaterial({ color: 0x222638, roughness: 0.92 }),
    );
    headCushion.position.set(0, 0.72, 1.035);
    bedGroup.add(headCushion);

    // Colchão branco confortável
    const mattress = new THREE.Mesh(
      new THREE.BoxGeometry(1.56, 0.24, 2.08),
      new THREE.MeshStandardMaterial({ color: 0xe8eaf2, roughness: 0.9 }),
    );
    mattress.position.set(0, 0.44, -0.02);
    mattress.castShadow = true;
    mattress.receiveShadow = true;
    bedGroup.add(mattress);

    // Edredom fofinho 3D arredondado e editável (com relevo acolchoado e dobra fofinha!)
    this.plushComforter = buildPlushComforter3D(this.maxAniso);
    bedGroup.add(this.plushComforter.root);

    // Dois travesseiros fofinhos e realistas (esculpidos arredondados, nada quadrados!)
    for (const [px, rz] of [
      [-0.38, 0.04],
      [0.38, -0.04],
    ] as const) {
      const pillow = buildPlushPillow3D(this.maxAniso);
      pillow.position.set(px, 0.625, 0.72);
      pillow.rotation.set(0.32, 0, rz);
      bedGroup.add(pillow);
    }

    this.scene.add(bedGroup);

    // CRIADO-MUDO 3D INDEPENDENTE (pode mover separado da cama pra qualquer canto do quarto!)
    const nightstandGroup = new THREE.Group();
    nightstandGroup.position.set(
      this.furnitureLayout.nightstand.x,
      FLOOR_Y,
      this.furnitureLayout.nightstand.z,
    );
    nightstandGroup.rotation.y = this.furnitureLayout.nightstand.rotY;

    const nightstand = new THREE.Mesh(
      new THREE.BoxGeometry(0.52, 0.54, 0.46),
      this.woodMatH,
    );
    nightstand.position.set(0, 0.27, 0);
    nightstand.castShadow = true;
    nightstand.receiveShadow = true;
    nightstand.userData.figureSurface = "nightstand";
    this.figureSurfaceMeshes.push(nightstand);
    nightstandGroup.add(nightstand);
    const nsHandle = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.018, 0.02),
      new THREE.MeshStandardMaterial({ color: 0xd4a553, roughness: 0.3, metalness: 0.8 }),
    );
    nsHandle.position.set(0, 0.38, -0.235);
    nightstandGroup.add(nsHandle);
    const nsLampBase = new THREE.Mesh(
      new THREE.CylinderGeometry(0.05, 0.07, 0.06, 16),
      new THREE.MeshStandardMaterial({ color: 0x20232d, roughness: 0.4, metalness: 0.5 }),
    );
    nsLampBase.position.set(0, 0.57, 0);
    nightstandGroup.add(nsLampBase);
    const nsLampShade = new THREE.Mesh(
      new THREE.CylinderGeometry(0.09, 0.12, 0.16, 18),
      new THREE.MeshBasicMaterial({ color: 0xffe4b0 }),
    );
    nsLampShade.position.set(0, 0.68, 0);
    nightstandGroup.add(nsLampShade);
    const nsLight = new THREE.PointLight(0xffcf82, 0.75, 3.0, 1.6);
    nsLight.position.set(0, 0.74, -0.1);
    nsLight.userData.baseIntensity = 0.75;
    nsLight.visible = !this.isMobile || this.mobileTier === "high";
    nightstandGroup.add(nsLight);
    this.accentLights.push(nsLight);

    // CELULAR 3D EM PÉ NO SUPORTE AO LADO DO ABAJUR (Spotify & Deezer pro quarto + amigos!)
    this.bedsidePhone = buildBedsidePhone3D(this.maxAniso);
    this.bedsidePhone.root.position.set(0.155, 0.54, -0.055);
    this.bedsidePhone.root.rotation.y = Math.PI - 0.28;
    nightstandGroup.add(this.bedsidePhone.root);

    this.scene.add(nightstandGroup);

    // PLACA 3D ARRASTÁVEL DE METAS & MOEDINHAS (oculta pois Metas & Loja agora fica no PC)
    this.goalsPlaque = buildGoalsPlaque3D(this.maxAniso);
    this.placeStickerOnSurface(
      this.goalsPlaque.root,
      this.goalsPlaqueTransform.freePos,
      this.goalsPlaqueTransform.freeNormal,
      0,
    );
    this.goalsPlaque.root.visible = false;
    this.scene.add(this.goalsPlaque.root);

    // GUARDA-ROUPAS 3D COMPACTO (clica pra escolher roupas e mudar estilo/cor do armário!)
    const wardrobeGroup = buildWardrobe3D(this.woodMatH, this.woodMatV);
    this.wardrobeGroup = wardrobeGroup;
    wardrobeGroup.position.set(
      this.furnitureLayout.wardrobe.x,
      FLOOR_Y,
      this.furnitureLayout.wardrobe.z,
    );
    wardrobeGroup.rotation.y = this.furnitureLayout.wardrobe.rotY;
    this.scene.add(wardrobeGroup);

    // ESPELHO 3D DE CORPO INTEIRO (reflexo em tempo real pra se ver vestido com sua roupa e bonequinho!)
    const mirrorBuilt = buildMirror3D(this.woodMatH, this.woodMatV);
    mirrorBuilt.root.position.set(
      this.furnitureLayout.mirror.x,
      FLOOR_Y,
      this.furnitureLayout.mirror.z,
    );
    mirrorBuilt.root.rotation.y = this.furnitureLayout.mirror.rotY;
    this.mirrorGlassMat = mirrorBuilt.glassMat;
    this.mirrorRenderTarget = new THREE.WebGLRenderTarget(
      this.isMobile ? 256 : 512,
      this.isMobile ? 512 : 1024,
      { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter },
    );
    this.mirrorRenderTarget.texture.colorSpace = THREE.SRGBColorSpace;
    this.mirrorRenderTarget.texture.wrapS = THREE.ClampToEdgeWrapping;
    this.mirrorRenderTarget.texture.repeat.set(1, 1);
    this.mirrorRenderTarget.texture.offset.set(0, 0);
    this.mirrorGlassMat.map = this.mirrorRenderTarget.texture;
    this.mirrorGlassMat.needsUpdate = true;
    this.mirrorCamera = new THREE.PerspectiveCamera(44, 0.72 / 1.62, 0.1, 22);
    this.mirrorCamera.layers.enable(0);
    this.mirrorCamera.layers.enable(1);
    this.scene.add(mirrorBuilt.root);

    // Registra todos os móveis livres pra destaque verde e movimentação pelo quarto!
    this.furnitureGroups = {
      bed: bedGroup,
      nightstand: nightstandGroup,
      desk: deskGroup,
      chair: chairGroup,
      wardrobe: wardrobeGroup,
      mirror: mirrorBuilt.root,
      rug: this.plushRug.root,
    };
    this.furnitureHitMeshes = [];
    for (const fid of ["chair", "nightstand", "wardrobe", "mirror", "bed", "desk", "rug"] as MovableFurnitureId[]) {
      const grp = this.furnitureGroups[fid];
      grp.traverse((child) => {
        if (
          child instanceof THREE.Mesh &&
          !child.userData.pcMonitor &&
          !child.userData.bedsidePhone
        ) {
          child.userData.movableFurnitureId = fid;
          this.furnitureHitMeshes.push({ id: fid, mesh: child });
        }
      });
    }

    // PORTA 3D DO QUARTO (totalmente vedada na espessura da parede entre Quarto Z=6.20 e Corredor Z=6.24!)
    const doorGroup = new THREE.Group();
    doorGroup.position.set(DOOR_CENTER_X, FLOOR_Y, ROOM_FRONT_Z + 0.02);
    doorGroup.rotation.y = Math.PI;

    const doorFrameW = 1.12;
    const doorFrameH = 2.26;
    const doorW = 0.96;
    const doorH = 2.175;
    const frameDepth = 0.14; // cobre 100% do espaço entre ROOM_FRONT_Z (6.20) e CORRIDOR_NORTH_FACE_Z (6.24) sem frestas!

    // Guarnição / batente completo de madeira escura (vedação lateral, superior e nas duas faces da parede)
    const frameTop = new THREE.Mesh(
      new THREE.BoxGeometry(doorFrameW, 0.11, frameDepth),
      this.woodMatH,
    );
    frameTop.position.set(0, doorH + 0.035, 0);
    doorGroup.add(frameTop);
    for (const sx of [-1, 1]) {
      const jamb = new THREE.Mesh(
        new THREE.BoxGeometry(0.095, doorFrameH, frameDepth),
        this.woodMatV,
      );
      jamb.position.set(sx * 0.495, doorFrameH / 2, 0);
      doorGroup.add(jamb);
      // Rebaixo interno (batente de encosto da folha da porta pra vedar 100% qualquer fresta lateral!)
      const stopStrip = new THREE.Mesh(
        new THREE.BoxGeometry(0.032, doorH + 0.02, 0.034),
        this.woodMatV,
      );
      stopStrip.position.set(sx * 0.448, doorH / 2, -0.026);
      doorGroup.add(stopStrip);
      // Alizar externo (lado do corredor) e interno (lado do quarto) cobrindo o recorte da parede
      for (const sz of [-0.048, 0.048]) {
        const casing = new THREE.Mesh(
          new THREE.BoxGeometry(0.085, doorFrameH + 0.03, 0.028),
          this.woodMatV,
        );
        casing.position.set(sx * 0.525, doorFrameH / 2, sz);
        doorGroup.add(casing);
      }
    }
    const topStop = new THREE.Mesh(
      new THREE.BoxGeometry(0.94, 0.032, 0.034),
      this.woodMatH,
    );
    topStop.position.set(0, doorH - 0.008, -0.026);
    doorGroup.add(topStop);
    for (const sz of [-0.048, 0.048]) {
      const topCasing = new THREE.Mesh(
        new THREE.BoxGeometry(doorFrameW + 0.05, 0.09, 0.028),
        this.woodMatH,
      );
      topCasing.position.set(0, doorH + 0.055, sz);
      doorGroup.add(topCasing);
    }

    // Porta articulada em dobradiça (abre suavemente pra DENTRO do quarto, com Olho Mágico preso na própria folha!)
    this.doorPivot = new THREE.Group();
    this.doorPivot.position.set(doorW / 2 - 0.01, 0, 0.025);
    doorGroup.add(this.doorPivot);

    const doorLeaf = new THREE.Mesh(new THREE.BoxGeometry(doorW, doorH, 0.052), this.woodMatV);
    doorLeaf.position.set(-doorW / 2 + 0.01, doorH / 2, -0.022);
    doorLeaf.castShadow = true;
    doorLeaf.receiveShadow = true;
    doorLeaf.userData.roomWall = "door" satisfies RoomWallId;
    this.doorPivot.add(doorLeaf);

    const panelMat = new THREE.MeshStandardMaterial({
      color: 0x26150c,
      roughness: 0.52,
      metalness: 0.05,
    });
    const upperPanel = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.82, 0.014), panelMat);
    upperPanel.position.set(-doorW / 2 + 0.01, 1.54, 0.006);
    upperPanel.userData.roomWall = "door" satisfies RoomWallId;
    this.doorPivot.add(upperPanel);
    const lowerPanel = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.72, 0.014), panelMat);
    lowerPanel.position.set(-doorW / 2 + 0.01, 0.58, 0.006);
    lowerPanel.userData.roomWall = "door" satisfies RoomWallId;
    this.doorPivot.add(lowerPanel);
    // Molduras também na face voltada para o corredor (-Z)
    const upperPanelOut = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.82, 0.014), panelMat);
    upperPanelOut.position.set(-doorW / 2 + 0.01, 1.54, -0.05);
    this.doorPivot.add(upperPanelOut);
    const lowerPanelOut = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.72, 0.014), panelMat);
    lowerPanelOut.position.set(-doorW / 2 + 0.01, 0.58, -0.05);
    this.doorPivot.add(lowerPanelOut);
    // Insere a folha da porta no início de wallMeshes pra ter prioridade sobre a parede de trás!
    this.wallMeshes.unshift(
      { wall: "door", mesh: doorLeaf },
      { wall: "door", mesh: upperPanel },
      { wall: "door", mesh: lowerPanel },
    );

    // Maçaneta metálica escovada + espelho da fechadura nas DUAS faces (presa na folha pra girar junto com a porta!)
    const brassMat = new THREE.MeshStandardMaterial({
      color: 0xd9b15f,
      roughness: 0.25,
      metalness: 0.88,
    });
    for (const faceDir of [1, -1] as const) {
      const faceZ = faceDir > 0 ? 0.008 : -0.052;
      const lockPlate = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.17, 0.01), brassMat);
      lockPlate.position.set(-doorW / 2 + 0.01 - 0.37, 1.02, faceZ);
      lockPlate.userData.bedroomDoorHandle = true;
      this.doorPivot.add(lockPlate);
      const handleStem = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.05, 12), brassMat);
      handleStem.rotation.x = Math.PI / 2;
      handleStem.position.set(-doorW / 2 + 0.01 - 0.37, 1.05, faceZ + faceDir * 0.024);
      handleStem.userData.bedroomDoorHandle = true;
      this.doorPivot.add(handleStem);
      const handleBar = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.02, 0.018), brassMat);
      handleBar.position.set(-doorW / 2 + 0.01 - 0.32, 1.05, faceZ + faceDir * 0.046);
      handleBar.userData.bedroomDoorHandle = true;
      this.doorPivot.add(handleBar);
    }

    // OLHO MÁGICO 3D EM LATÃO PRESO NA PRÓPRIA FOLHA DA PORTA (abre e fecha junto com a porta!)
    const peepPivotGrp = new THREE.Group();
    peepPivotGrp.position.set(-doorW / 2 + 0.01, 1.48, -0.056);
    const peepLensMat = new THREE.MeshStandardMaterial({
      color: 0x050811,
      roughness: 0.06,
      metalness: 0.92,
    });
    const peepRim = new THREE.Mesh(new THREE.TorusGeometry(0.024, 0.007, 10, 20), brassMat);
    peepPivotGrp.add(peepRim);
    const peepGlass = new THREE.Mesh(new THREE.SphereGeometry(0.02, 12, 10), peepLensMat);
    peepGlass.scale.set(1, 1, 0.4);
    peepPivotGrp.add(peepGlass);
    // Ocular discreta do lado interno do quarto
    const peepInnerCap = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.018, 0.012, 14), brassMat);
    peepInnerCap.rotation.x = Math.PI / 2;
    peepInnerCap.position.set(0, 0, 0.066);
    peepPivotGrp.add(peepInnerCap);
    // Hitbox clicável do olho mágico (voltada para o corredor!)
    const peepHitMat = new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    this.peepholeHitMesh = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, 0.12), peepHitMat);
    this.peepholeHitMesh.position.set(0, 0, -0.03);
    peepPivotGrp.add(this.peepholeHitMesh);
    this.doorPivot.add(peepPivotGrp);

    // Aviso luminoso na porta quando chegou um PRESENTE de amigo atrás da porta!
    const noticeCanvas = document.createElement("canvas");
    noticeCanvas.width = 512;
    noticeCanvas.height = 192;
    const nctx = noticeCanvas.getContext("2d")!;
    nctx.fillStyle = "#991b1b";
    nctx.beginPath();
    nctx.roundRect(12, 12, 488, 168, 26);
    nctx.fill();
    nctx.strokeStyle = "#fbbf24";
    nctx.lineWidth = 8;
    nctx.stroke();
    nctx.fillStyle = "#fef08a";
    nctx.font = "900 26px 'Segoe UI', system-ui, sans-serif";
    nctx.textAlign = "center";
    nctx.textBaseline = "middle";
    nctx.fillText("🎁 PRESENTE ATRÁS DA PORTA!", 256, 74);
    nctx.fillStyle = "#ffffff";
    nctx.font = "700 21px 'Segoe UI', system-ui, sans-serif";
    nctx.fillText("Clique na porta pra abrir e pegar!", 256, 128);
    const noticeTex = new THREE.CanvasTexture(noticeCanvas);
    configureSharpTexture(noticeTex, this.maxAniso);
    this.doorGiftNoticeMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(0.76, 0.28),
      new THREE.MeshBasicMaterial({ map: noticeTex, transparent: true }),
    );
    this.doorGiftNoticeMesh.position.set(-doorW / 2 + 0.01, 1.38, 0.024);
    this.doorGiftNoticeMesh.visible = false;
    this.doorGiftNoticeMesh.userData.doorGiftNotice = true;
    this.doorPivot.add(this.doorGiftNoticeMesh);

    this.scene.add(doorGroup);

    // INTERRUPTOR 3D DE LUZ NA PAREDE AO LADO ESQUERDO DA PORTA (controla a luz ambiente e cor do quarto!)
    const swGroup = new THREE.Group();
    swGroup.position.set(3.32, FLOOR_Y + 1.28, ROOM_FRONT_Z - 0.012);
    swGroup.rotation.y = Math.PI;
    const swPlateMat = new THREE.MeshStandardMaterial({
      color: 0x262938,
      roughness: 0.35,
      metalness: 0.25,
    });
    const swBorderMat = new THREE.MeshStandardMaterial({
      color: 0x3b4259,
      roughness: 0.4,
      metalness: 0.35,
    });
    const swPlate = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.165, 0.014), swPlateMat);
    swPlate.castShadow = true;
    swGroup.add(swPlate);

    const swBezel = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.105, 0.018), swBorderMat);
    swBezel.position.set(0, 0.004, 0.003);
    swGroup.add(swBezel);

    const swRockerMat = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      roughness: 0.28,
      metalness: 0.1,
    });
    const swRocker = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.084, 0.018), swRockerMat);
    swRocker.position.set(0, 0.004, 0.012);
    swRocker.rotation.x = -0.2;
    swGroup.add(swRocker);
    this.lightSwitchRocker = swRocker;

    const swLedMat = new THREE.MeshBasicMaterial({ color: 0xfff4e0 });
    const swLed = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.008, 0.006), swLedMat);
    swLed.position.set(0, -0.058, 0.011);
    swGroup.add(swLed);
    this.lightSwitchLedMat = swLedMat;

    const swHighlightGeo = new THREE.BoxGeometry(0.145, 0.195, 0.036);
    const swHighlight = new THREE.LineSegments(
      new THREE.EdgesGeometry(swHighlightGeo),
      new THREE.LineBasicMaterial({ color: 0x34d399 }),
    );
    swHighlight.position.set(0, 0, 0.01);
    swHighlight.visible = false;
    swGroup.add(swHighlight);
    this.lightSwitchHighlight = swHighlight;

    const swHit = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.28, 0.06),
      new THREE.MeshBasicMaterial({ visible: false }),
    );
    swHit.position.set(0, 0, 0.02);
    swGroup.add(swHit);
    this.lightSwitchHitMesh = swHit;
    this.scene.add(swGroup);

    // CORREDOR + SALA DE CINEMA 3D VIZINHA (porta dupla com letreiro neon + telão gigante + 18 poltronas!)
    this.cinemaComplex = buildCinemaComplex3D(
      FLOOR_Y,
      ROOM_HALF_W,
      this.woodMatH,
      this.woodMatV,
      this.isMobile,
    );
    this.scene.add(this.cinemaComplex.root);
    // Registra pisos do corredor e do cinema como superfícies válidas pra apoiar Action Figures e caixinhas!
    this.figureSurfaceMeshes.push(
      this.cinemaComplex.corridorFloorMesh,
      this.cinemaComplex.cinemaFloorMesh,
    );
    // Registra todas as paredes/tetos do corredor e cinema como editáveis!
    // Guarda o material original para que mudar "Todas do quarto" NÃO mude o corredor, cinema ou tetos!
    for (const cw of this.cinemaComplex.corridorWallMeshes) {
      if (!Array.isArray(cw.mesh.material)) {
        this.corridorDefaultMaterials.set(cw.mesh, cw.mesh.material);
      }
      this.wallMeshes.push(cw);
    }
  }

  /** Destaques verdes 3D (quadro na parede, plaquinha na borda, divisória no topo e moldura no PC). */
  private buildEditableHighlights() {
    const borderMat = new THREE.MeshBasicMaterial({
      color: 0x34d399,
      transparent: true,
      opacity: 0.92,
      side: THREE.DoubleSide,
    });
    const fillMat = new THREE.MeshBasicMaterial({
      color: 0x22c55e,
      transparent: true,
      opacity: 0.16,
      side: THREE.DoubleSide,
      depthWrite: false,
    });

    // 1. Destaque em formato de quadro na parede (0.84 × 1.16m)
    const buildFrameOutline = (w: number, h: number, thick: number) => {
      const grp = new THREE.Group();
      const fill = new THREE.Mesh(new THREE.PlaneGeometry(w, h), fillMat);
      grp.add(fill);
      const topBar = new THREE.Mesh(new THREE.PlaneGeometry(w + thick, thick), borderMat);
      topBar.position.set(0, h / 2, 0.002);
      grp.add(topBar);
      const botBar = topBar.clone();
      botBar.position.y = -h / 2;
      grp.add(botBar);
      const leftBar = new THREE.Mesh(new THREE.PlaneGeometry(thick, h + thick), borderMat);
      leftBar.position.set(-w / 2, 0, 0.002);
      grp.add(leftBar);
      const rightBar = leftBar.clone();
      rightBar.position.x = w / 2;
      grp.add(rightBar);
      grp.visible = false;
      return grp;
    };

    this.wallHighlightGroup = buildFrameOutline(0.84, 1.16, 0.032);
    this.scene.add(this.wallHighlightGroup);

    // 2. Destaque verde na borda frontal da prateleira (escrever plaquinha)
    this.shelfFrontHighlight = new THREE.Mesh(
      new THREE.BoxGeometry(0.48, PLANK_THICK * 0.95, 0.012),
      new THREE.MeshBasicMaterial({
        color: 0x34d399,
        transparent: true,
        opacity: 0.62,
      }),
    );
    this.shelfFrontHighlight.visible = false;
    this.scene.add(this.shelfFrontHighlight);

    // 3. Destaque verde fantasma de divisória vertical em cima da prateleira
    this.shelfTopHighlight = new THREE.Mesh(
      new THREE.BoxGeometry(0.02, 0.42, BOOKCASE_D - 0.055),
      new THREE.MeshBasicMaterial({
        color: 0x22c55e,
        transparent: true,
        opacity: 0.44,
        depthWrite: false,
      }),
    );
    this.shelfTopHighlight.visible = false;
    this.scene.add(this.shelfTopHighlight);

    // 4. Destaque verde em volta da tela do PC gamer (filho da mesa pra acompanhar quando mover!)
    this.pcHighlightGroup = buildFrameOutline(1.09, 0.51, 0.026);
    this.pcHighlightGroup.position.set(0.165, 1.16, -0.14);
    this.pcHighlightGroup.rotation.y = -Math.PI / 2;
    this.furnitureGroups.desk.add(this.pcHighlightGroup);

    // 4b. Destaque verde ao redor do Livro Guia 3D na mesa do PC
    this.bookHighlightMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.25, 0.06, 0.32),
      new THREE.MeshBasicMaterial({
        color: 0x34d399,
        transparent: true,
        opacity: 0.28,
        wireframe: false,
        depthWrite: false,
      }),
    );
    this.bookHighlightMesh.visible = false;
    this.scene.add(this.bookHighlightMesh);

    // 4c. Destaque verde de bordas em torno de móveis livres (Cama, Mesa, Cadeira, Criado-mudo!)
    this.furnitureHighlightGroup = new THREE.Group();
    const fBoxGeo = new THREE.BoxGeometry(1, 1, 1);
    const fFill = new THREE.Mesh(
      fBoxGeo,
      new THREE.MeshBasicMaterial({
        color: 0x22c55e,
        transparent: true,
        opacity: 0.14,
        depthWrite: false,
      }),
    );
    const fEdge = new THREE.LineSegments(
      new THREE.EdgesGeometry(fBoxGeo),
      new THREE.LineBasicMaterial({ color: 0x34d399 }),
    );
    this.furnitureHighlightGroup.add(fFill, fEdge);
    this.furnitureHighlightGroup.visible = false;
    this.scene.add(this.furnitureHighlightGroup);

    // 4d. Marcador 3D pulsante do Tutorial Guiado ao Vivo (anel dourado + seta flutuante!)
    this.tourBeaconGroup = new THREE.Group();
    const beaconRingGeo = new THREE.TorusGeometry(0.18, 0.018, 12, 32);
    beaconRingGeo.rotateX(Math.PI / 2);
    this.tourBeaconRing = new THREE.Mesh(
      beaconRingGeo,
      new THREE.MeshBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.95 }),
    );
    this.tourBeaconArrow = new THREE.Mesh(
      new THREE.ConeGeometry(0.065, 0.16, 12),
      new THREE.MeshBasicMaterial({ color: 0x34d399 }),
    );
    this.tourBeaconArrow.rotation.x = Math.PI;
    this.tourBeaconArrow.position.y = 0.22;
    this.tourBeaconGroup.add(this.tourBeaconRing, this.tourBeaconArrow);
    this.tourBeaconGroup.visible = false;
    this.scene.add(this.tourBeaconGroup);

    // 5. Destaque verde em anel ao redor de Action Figures 3D editáveis
    const figRingGeo = new THREE.RingGeometry(0.092, 0.118, 32);
    figRingGeo.rotateX(-Math.PI / 2);
    this.figureHighlightRing = new THREE.Mesh(
      figRingGeo,
      new THREE.MeshBasicMaterial({
        color: 0x34d399,
        transparent: true,
        opacity: 0.9,
        side: THREE.DoubleSide,
      }),
    );
    this.figureHighlightRing.visible = false;
    this.scene.add(this.figureHighlightRing);

    // 6. Fantasma 3D de posicionamento livre de nova estante no chão (verde = livre, vermelho = bateu em móvel!)
    this.bookcaseGhostGroup = new THREE.Group();
    this.bookcaseGhostFillMat = new THREE.MeshBasicMaterial({
      color: 0x22c55e,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
    });
    this.bookcaseGhostEdgeMat = new THREE.LineBasicMaterial({
      color: 0x34d399,
    });
    const ghostBoxGeo = new THREE.BoxGeometry(1, 1, BOOKCASE_D);
    const ghostFill = new THREE.Mesh(ghostBoxGeo, this.bookcaseGhostFillMat);
    ghostFill.name = "ghostFill";
    const ghostEdges = new THREE.LineSegments(
      new THREE.EdgesGeometry(ghostBoxGeo),
      this.bookcaseGhostEdgeMat,
    );
    ghostEdges.name = "ghostEdges";
    this.bookcaseGhostGroup.add(ghostFill, ghostEdges);
    this.bookcaseGhostGroup.visible = false;
    this.scene.add(this.bookcaseGhostGroup);

    // 7. Destaque verde ao passar o mouse na estrutura da estante pra editar LED/estilo
    this.bookcaseFrameHighlight = new THREE.Group();
    const bcHlGeo = new THREE.BoxGeometry(1, 1, 1);
    const bcHlEdges = new THREE.LineSegments(
      new THREE.EdgesGeometry(bcHlGeo),
      new THREE.LineBasicMaterial({ color: 0x34d399 }),
    );
    this.bookcaseFrameHighlight.add(bcHlEdges);
    this.bookcaseFrameHighlight.visible = false;
    this.scene.add(this.bookcaseFrameHighlight);
  }

  private getBookcase(bookcaseId: number): BookcaseUnit {
    return (
      this.bookcases.find((b) => b.id === bookcaseId) ??
      this.bookcases[0] ??
      defaultBookcaseUnit(0, DEFAULT_SHELF_COUNT)
    );
  }

  private clearEditableHighlights() {
    if (!this.pinnedWallGhost) this.wallHighlightGroup.visible = false;
    this.shelfFrontHighlight.visible = false;
    this.shelfTopHighlight.visible = false;
    this.pcHighlightGroup.visible = false;
    this.figureHighlightRing.visible = false;
    this.bookHighlightMesh.visible = false;
    this.furnitureHighlightGroup.visible = false;
    if (this.bookcaseFrameHighlight) this.bookcaseFrameHighlight.visible = false;
    if (this.lightSwitchHighlight) this.lightSwitchHighlight.visible = false;
    if (this.cinemaComplex) {
      this.cinemaComplex.corridorSwitchHighlight.visible = false;
      this.cinemaComplex.cinemaSwitchHighlight.visible = false;
    }
    this.hoveredResizeTarget = null;
    if (this.bedsidePhone) this.bedsidePhone.highlightMesh.visible = false;
    if (this.goalsPlaque) this.goalsPlaque.highlightMesh.visible = false;
    if (this.windowHighlightMesh) this.windowHighlightMesh.visible = false;
    this.callbacks.onEditableHover?.(null);
  }

  private getDeskGuideBookRestTransform(): { pos: THREE.Vector3; quat: THREE.Quaternion } {
    const d = this.furnitureLayout.desk;
    const localPos = new THREE.Vector3(-0.22, 0.788, 0.56);
    localPos.applyAxisAngle(new THREE.Vector3(0, 1, 0), d.rotY);
    const pos = new THREE.Vector3(d.x + localPos.x, FLOOR_Y + localPos.y, d.z + localPos.z);
    const quat = new THREE.Quaternion().setFromAxisAngle(
      new THREE.Vector3(0, 1, 0),
      d.rotY - Math.PI / 2 - 0.16,
    );
    return { pos, quat };
  }

  private snapGuideBookToDesk(immediate = false) {
    if (!this.guideBook) return;
    const { pos, quat } = this.getDeskGuideBookRestTransform();
    if (immediate) {
      this.guideBook.root.position.copy(pos);
      this.guideBook.root.quaternion.copy(quat);
      this.guideBook.root.scale.setScalar(1);
    }
  }

  private updateEditableHighlight(clientX: number, clientY: number) {
    // No modo Olho Mágico não destaca nem permite interagir com nenhum objeto dentro do quarto!
    if (this.peepholeActive) {
      this.clearEditableHighlights();
      this.renderer.domElement.style.cursor = "grab";
      return;
    }

    const rect = this.renderer.domElement.getBoundingClientRect();
    const screenX = clientX - rect.left;
    const screenY = clientY - rect.top;

    if (!this.pinnedWallGhost) this.wallHighlightGroup.visible = false;
    this.shelfFrontHighlight.visible = false;
    this.shelfTopHighlight.visible = false;
    this.pcHighlightGroup.visible = false;
    this.figureHighlightRing.visible = false;
    this.bookHighlightMesh.visible = false;
    this.furnitureHighlightGroup.visible = false;
    if (this.bookcaseFrameHighlight) this.bookcaseFrameHighlight.visible = false;
    if (this.lightSwitchHighlight) this.lightSwitchHighlight.visible = false;
    if (this.windowHighlightMesh) this.windowHighlightMesh.visible = false;
    if (this.cinemaComplex) {
      this.cinemaComplex.corridorSwitchHighlight.visible = false;
      this.cinemaComplex.cinemaSwitchHighlight.visible = false;
    }
    this.hoveredResizeTarget = null;
    if (this.bedsidePhone) this.bedsidePhone.highlightMesh.visible = false;
    if (this.goalsPlaque) this.goalsPlaque.highlightMesh.visible = false;

    this.raycaster.setFromCamera(this.pointer, this.camera);

    // 0a-poster-ghost. Modo de escolher onde colocar o quadro/pôster flutuante na parede!
    if (!this.readOnly && this.placingPosterMode) {
      const wHit = this.raycastWallPoint();
      if (wHit) {
        const { pos, rotY, rotX } = wallCoordsToWorld(wHit.wall, wHit.u, wHit.y, 0.018);
        this.wallHighlightGroup.position.copy(pos);
        this.wallHighlightGroup.rotation.set(rotX ?? 0, rotY, 0);
        this.wallHighlightGroup.scale.setScalar(wHit.wall === "door" ? 0.78 : 1);
        this.wallHighlightGroup.visible = true;
        this.renderer.domElement.style.cursor = "crosshair";
        this.callbacks.onEditableHover?.({
          kind: wHit.wall === "door" ? "door" : "wall",
          label: "🖼️ Clique neste ponto da parede pra abrir o menu e criar seu Quadro / Pôster!",
          screenX,
          screenY,
        });
      } else {
        this.wallHighlightGroup.visible = false;
        this.renderer.domElement.style.cursor = "crosshair";
        this.callbacks.onEditableHover?.({
          kind: "wall",
          label: "🖼️ Aponte pra qualquer parede ou porta e clique pra escolher onde vai o quadro!",
          screenX,
          screenY,
        });
      }
      return;
    }

    // 0a-sticker. Carregando um adesivo novo na mão pra colar em qualquer lugar do quarto!
    if (!this.readOnly && this.pendingStickerMesh) {
      this.renderer.domElement.style.cursor = "crosshair";
      this.callbacks.onEditableHover?.({
        kind: "wall",
        label: "🏷️ Adesivo na mão · Clique em qualquer parede, estante, porta ou móvel pra colar!",
        screenX,
        screenY,
      });
      return;
    }

    // 0a-peer. Clique em um amigo 3D no quarto (apenas dono -> autorizar mover caixinhas ou tirar do quarto!)
    if (!this.readOnly && this.remotePeersGroup.children.length > 0) {
      const pHits = this.raycaster.intersectObjects(this.remotePeersGroup.children, true);
      const peerUid = pHits[0]?.object.userData.remotePeerUserId as string | undefined;
      if (peerUid) {
        this.renderer.domElement.style.cursor = "pointer";
        this.callbacks.onEditableHover?.({
          kind: "figure",
          label: "👤 Amigo no quarto · Clique pra autorizar mover caixinhas ou tirar do quarto",
          screenX,
          screenY,
        });
        return;
      }
    }

    // 0aa. Aviso de PRESENTE na porta ou Caixa de Presente 3D atrás da porta!
    if (!this.readOnly && this.activeGiftId) {
      if (this.giftBehindDoorGroup.children.length > 0 && this.doorOpenAngle > 0.3) {
        const gHits = this.raycaster.intersectObjects(this.giftBehindDoorGroup.children, true);
        if (gHits.length > 0) {
          this.renderer.domElement.style.cursor = "pointer";
          this.callbacks.onEditableHover?.({
            kind: "figure",
            label: "🎁 Caixa de Presente · Clique pra abrir e pegar seu Action Figure!",
            screenX,
            screenY,
          });
          return;
        }
      }
      if (!this.doorTargetOpen && this.doorPivot) {
        const dHits = this.raycaster.intersectObjects(this.doorPivot.children, true);
        if (dHits.length > 0) {
          this.renderer.domElement.style.cursor = "pointer";
          this.callbacks.onEditableHover?.({
            kind: "door",
            label: "🎁 Presente atrás da porta! Clique pra abrir a porta e pegar!",
            screenX,
            screenY,
          });
          return;
        }
      }
    }

    // 0a. Livro Guia 3D em cima da mesa do PC!
    if (this.guideBook && !this.readingGuideBook) {
      const bHits = this.raycaster.intersectObjects(this.guideBook.hitMeshes, false);
      if (bHits.length > 0) {
        const rest = this.getDeskGuideBookRestTransform();
        this.bookHighlightMesh.position.set(rest.pos.x, rest.pos.y + 0.025, rest.pos.z);
        this.bookHighlightMesh.quaternion.copy(rest.quat);
        this.bookHighlightMesh.visible = true;
        this.renderer.domElement.style.cursor = "pointer";
        this.callbacks.onEditableHover?.({
          kind: "book",
          label: "Livro Guia 3D · Clique pra abrir o manual ilustrado!",
          screenX,
          screenY,
        });
        return;
      }
    }

    // 0a-cinema. Portas da Sala de Cinema, Telão Gigante, Elevador, Campainha e Olho Mágico (no corredor/cinema!)
    if (this.cinemaComplex && this.camPos.z >= CORRIDOR_START_Z - 0.35) {
      if (this.camPos.z < CORRIDOR_END_Z + 0.2) {
        // Campainha 3D e Olho Mágico 3D na porta do quarto (lado do corredor!)
        const bellHits = this.raycaster.intersectObject(this.cinemaComplex.corridorDoorbellHitMesh, false);
        if (bellHits.length > 0 && bellHits[0]!.distance < 4.5) {
          this.renderer.domElement.style.cursor = "pointer";
          this.callbacks.onEditableHover?.({
            kind: "door",
            label: "🔔 Campainha · Clique pra tocar a campainha do quarto!",
            screenX,
            screenY,
          });
          return;
        }
        if (this.peepholeHitMesh && this.doorOpenAngle < 0.28) {
          const peepHits = this.raycaster.intersectObject(this.peepholeHitMesh, false);
          if (peepHits.length > 0 && peepHits[0]!.distance < 3.5) {
            this.renderer.domElement.style.cursor = "pointer";
            this.callbacks.onEditableHover?.({
              kind: "door",
              label: "👁️ Olho Mágico · Clique pra espiar dentro do quarto!",
              screenX,
              screenY,
            });
            return;
          }
        }
        if (this.insideElevator) {
          const epHits = this.raycaster.intersectObject(this.cinemaComplex.elevatorPanelHitMesh, false);
          if (epHits.length > 0 && epHits[0]!.distance < 3.0) {
            this.renderer.domElement.style.cursor = "pointer";
            this.callbacks.onEditableHover?.({
              kind: "door",
              label: "🛗 Painel do Elevador · Clique pra escolher o andar de um amigo!",
              screenX,
              screenY,
            });
            return;
          }
        }
      }

      const cDoorHits = this.raycaster.intersectObjects(
        this.cinemaComplex.cinemaDoorHitMeshes,
        false,
      );
      if (cDoorHits.length > 0 && cDoorHits[0]!.distance < 6.5) {
        this.renderer.domElement.style.cursor = this.corridorVisitorLocked ? "not-allowed" : "pointer";
        this.callbacks.onEditableHover?.({
          kind: "cinema-door",
          label: this.corridorVisitorLocked
            ? "🔒 Quarto do Cinema trancado para visitantes do corredor"
            : "🎬 Porta do Quarto do Cinema · Clique pra abrir e entrar!",
          screenX,
          screenY,
        });
        return;
      }

      if (this.camPos.z >= CORRIDOR_END_Z - 0.6) {
        const cSeatHits = this.raycaster.intersectObjects(this.cinemaComplex.seatHitMeshes, false);
        if (cSeatHits.length > 0 && cSeatHits[0]!.distance < 7.5) {
          const seatId = cSeatHits[0]!.object.userData.cinemaSeatId as string | undefined;
          const spec = seatId ? this.cinemaComplex.seats.get(seatId) : undefined;
          if (spec) {
            this.renderer.domElement.style.cursor = "pointer";
            this.callbacks.onEditableHover?.({
              kind: "cinema-seat",
              label:
                this.seatedCinemaSeat?.id === spec.id
                  ? `💺 ${spec.label} (você está sentado aqui) · Clique pra levantar`
                  : `💺 ${spec.label} · Clique pra sentar e assistir o filme!`,
              screenX,
              screenY,
            });
            return;
          }
        }

        const cScreenHits = this.raycaster.intersectObject(
          this.cinemaComplex.cinemaScreenMesh,
          false,
        );
        if (cScreenHits.length > 0) {
          this.renderer.domElement.style.cursor = "pointer";
          this.callbacks.onEditableHover?.({
            kind: "cinema-screen",
            label: this.readOnly
              ? "🎬 Telão do Cinema · Clique pra ver controles de som"
              : "🎬 Telão do Cinema · Clique pra escolher filme, YouTube ou transmitir tela!",
            screenX,
            screenY,
          });
          return;
        }
      }
    }

    // 0a-goals. Placa 3D arrastável de Metas & Moedinhas (apenas pro dono do quarto!)
    if (!this.readOnly && this.goalsPlaque && this.goalsPlaque.root.visible) {
      const gHits = this.raycaster.intersectObject(this.goalsPlaque.hitMesh, false);
      if (gHits.length > 0) {
        this.goalsPlaque.highlightMesh.visible = true;
        this.renderer.domElement.style.cursor = "grab";
        this.callbacks.onEditableHover?.({
          kind: "figure",
          label: "🏆 Metas & Moedinhas · Clique pra abrir a Loja · Arraste pra mover pra qualquer lugar!",
          screenX,
          screenY,
        });
        return;
      }
    }

    // 0a-window. Janela 3D na parede esquerda (abrir/fechar janela + editar vista da rua no Street View!)
    if (this.windowHitMesh && !this.isInCorridor()) {
      const wHits = this.raycaster.intersectObject(this.windowHitMesh, false);
      if (wHits.length > 0 && wHits[0]!.distance < 8.5) {
        if (this.windowHighlightMesh) this.windowHighlightMesh.visible = true;
        this.renderer.domElement.style.cursor = "pointer";
        this.callbacks.onEditableHover?.({
          kind: "wall",
          label: this.readOnly
            ? this.windowOpenTarget
              ? "🪟 Janela aberta · Clique pra fechar ou ver a rua!"
              : "🪟 Janela do quarto · Clique pra abrir e ver a vista lá fora!"
            : "🪟 Janela do quarto · Clique pra abrir ou editar sua vista (Street View)!",
          screenX,
          screenY,
        });
        return;
      }
    }

    // 0a-phone. Celular 3D em pé no criado-mudo ao lado do abajur (Spotify, Deezer & YT Music!)
    if (this.bedsidePhone && !this.isInCorridor()) {
      const phHits = this.raycaster.intersectObject(this.bedsidePhone.hitMesh, false);
      if (phHits.length > 0) {
        this.bedsidePhone.highlightMesh.visible = true;
        this.renderer.domElement.style.cursor = "pointer";
        this.callbacks.onEditableHover?.({
          kind: "phone",
          label: this.readOnly
            ? "📱 Celular do quarto · Clique pra ouvir música junto!"
            : "📱 Celular · Spotify, Deezer & YouTube Music!",
          screenX,
          screenY,
        });
        return;
      }
    }

    // 0. Action Figure 3D (Criador de Action Figure ou qualquer figure criado!)
    if (this.figuresGroup.children.length > 0) {
      const fHits = this.raycaster
        .intersectObjects(this.figuresGroup.children, true)
        .filter((h) => this.isHitReachable(h));
      const figId = fHits[0]?.object.userData.actionFigureId as string | undefined;
      if (figId) {
        const fig = this.activeFigures.find((f) => f.id === figId);
        if (fig) {
          this.figureHighlightRing.position.set(fig.x, fig.y + 0.005, fig.z);
          this.figureHighlightRing.scale.setScalar(Math.max(0.7, fig.scale || 1));
          this.figureHighlightRing.visible = true;
          this.renderer.domElement.style.cursor = this.readOnly ? "pointer" : "grab";
          const tip = this.readOnly
            ? `${fig.name} · Clique pra inspecionar em 360°`
            : fig.preset === "agumon"
              ? "Criador de Action Figure · Clique pra criar qualquer Action Figure! (Arraste pra mover)"
              : `${fig.name} · Arraste pra mover ou clique pra editar / criar outro`;
          this.callbacks.onEditableHover?.({
            kind: "figure",
            label: tip,
            screenX,
            screenY,
          });
          return;
        }
      }
    }

    if (this.readOnly) {
      this.renderer.domElement.style.cursor = "move";
      this.callbacks.onEditableHover?.(null);
      return;
    }

    // 1. Plaquinha existente (incluindo cantinho de esticar!)
    if (this.labelsGroup.children.length > 0) {
      const lHits = this.raycaster
        .intersectObjects(this.labelsGroup.children, true)
        .filter((h) => this.isHitReachable(h));
      if (lHits.length > 0) {
        const lid = lHits[0]?.object.userData.shelfLabelId as string | undefined;
        if (lid) this.hoveredResizeTarget = { kind: "label", id: lid };
        const isResize = lHits.some(
          (h) => h.distance - lHits[0]!.distance < 0.04 && Boolean(h.object.userData.shelfLabelResizeId),
        );
        this.renderer.domElement.style.cursor = isResize ? "ew-resize" : "grab";
        this.callbacks.onEditableHover?.({
          kind: "label",
          label: isResize
            ? "↔ Arraste pra esticar ou encolher a plaquinha!"
            : "Plaquinha · Arraste pra mover ou clique pra editar",
          screenX,
          screenY,
        });
        return;
      }
    }

    // 2. Divisória existente
    if (this.dividersGroup.children.length > 0) {
      const dHits = this.raycaster
        .intersectObjects(this.dividersGroup.children, false)
        .filter((h) => this.isHitReachable(h));
      if (dHits.length > 0) {
        this.renderer.domElement.style.cursor = "ew-resize";
        this.callbacks.onEditableHover?.({
          kind: "divider",
          label: "Divisória editável · Arraste ou clique",
          screenX,
          screenY,
        });
        return;
      }
    }

    // 2b. Prateleira avulsa na parede ou adesivo colado na estante/parede
    if (!this.readOnly && this.stickersGroup.children.length > 0) {
      const sHits = this.raycaster
        .intersectObjects(this.stickersGroup.children, true)
        .filter((h) => this.isHitReachable(h));
      if (sHits.length > 0) {
        const sid = sHits[0]?.object.userData.shelfStickerId as string | undefined;
        if (sid) this.hoveredResizeTarget = { kind: "sticker", id: sid };
        const isResize = sHits.some(
          (h) => h.distance - sHits[0]!.distance < 0.04 && Boolean(h.object.userData.shelfStickerResizeId),
        );
        this.renderer.domElement.style.cursor = isResize ? "nwse-resize" : "grab";
        this.callbacks.onEditableHover?.({
          kind: "label",
          label: isResize
            ? "↔ Arraste o canto pra esticar o adesivo do tamanho que quiser!"
            : "Adesivo · Arraste pra mover ou clique pra pegar na mão / deletar",
          screenX,
          screenY,
        });
        return;
      }
    }

    if (!this.readOnly && this.wallShelvesGroup.children.length > 0) {
      const wsHits = this.raycaster
        .intersectObjects(this.wallShelvesGroup.children, true)
        .filter((h) => this.isHitReachable(h));
      if (wsHits.length > 0) {
        this.renderer.domElement.style.cursor = "grab";
        this.callbacks.onEditableHover?.({
          kind: "shelf-top",
          label: "Prateleira avulsa · Arraste pela parede ou clique pra editar/remover",
          screenX,
          screenY,
        });
        return;
      }
    }

    // 3. Pôster já pendurado (bloqueia quadros do outro lado da parede!)
    const hoveredPoster = this.raycastPoster();
    if (hoveredPoster) {
      this.hoveredResizeTarget = { kind: "poster", id: hoveredPoster.posterId };
      this.renderer.domElement.style.cursor = hoveredPoster.isResize ? "nwse-resize" : "grab";
      this.callbacks.onEditableHover?.({
        kind: "poster",
        label: hoveredPoster.isResize
          ? "↔ Arraste este canto pra esticar/aumentar o quadro em HD!"
          : "Quadro editável · Arraste pra mover, puxe o canto pra esticar ou clique pra editar",
        screenX,
        screenY,
      });
      return;
    }

    // 3b. Interruptores 3D independentes do Corredor e da Sala de Cinema + Elevador!
    if (this.cinemaComplex) {
      const zone = this.getCurrentZoneId();
      if (zone === "corridor") {
        const cSwHits = this.raycaster.intersectObject(this.cinemaComplex.corridorSwitchHitMesh, false);
        if (cSwHits.length > 0 && this.isHitReachable(cSwHits[0]!)) {
          this.cinemaComplex.corridorSwitchHighlight.visible = true;
          this.renderer.domElement.style.cursor = "pointer";
          this.callbacks.onEditableHover?.({
            kind: "light-switch",
            label: "💡 Interruptor do Corredor · Controle a luz e cor exclusiva do corredor!",
            screenX,
            screenY,
          });
          return;
        }
        const elevHits = this.raycaster.intersectObject(this.cinemaComplex.elevatorHitMesh, false);
        if (elevHits.length > 0 && elevHits[0]!.distance < 6.0 && this.elevatorDoorOpen < 0.35) {
          this.renderer.domElement.style.cursor = "pointer";
          this.callbacks.onEditableHover?.({
            kind: "door",
            label: "🛗 Elevador · Clique pra abrir as portas e visitar seus amigos!",
            screenX,
            screenY,
          });
          return;
        }
      } else if (zone === "cinema") {
        const cinSwHits = this.raycaster.intersectObject(this.cinemaComplex.cinemaSwitchHitMesh, false);
        if (cinSwHits.length > 0 && this.isHitReachable(cinSwHits[0]!)) {
          this.cinemaComplex.cinemaSwitchHighlight.visible = true;
          this.renderer.domElement.style.cursor = "pointer";
          this.callbacks.onEditableHover?.({
            kind: "light-switch",
            label: "💡 Interruptor do Quarto do Cinema · Controle a luz e cor exclusiva!",
            screenX,
            screenY,
          });
          return;
        }
      }
    }

    // 4. Tela do PC gamer (apenas dentro do quarto)
    if (this.pcScreenMesh && !this.isInCorridor()) {
      const pcHits = this.raycaster.intersectObject(this.pcScreenMesh, false);
      if (pcHits.length > 0) {
        this.pcHighlightGroup.visible = true;
        this.renderer.domElement.style.cursor = "pointer";
        this.callbacks.onEditableHover?.({
          kind: "pc",
          label: "PC Gamer · Papel de parede HD & YouTube com som no monitor!",
          screenX,
          screenY,
        });
        return;
      }
    }

    // 4b. Interruptor 3D de luz ao lado da porta (apenas dentro do quarto)
    if (this.lightSwitchHitMesh && !this.isInCorridor()) {
      const swHits = this.raycaster.intersectObject(this.lightSwitchHitMesh, false);
      if (swHits.length > 0) {
        if (this.lightSwitchHighlight) this.lightSwitchHighlight.visible = true;
        this.renderer.domElement.style.cursor = "pointer";
        this.callbacks.onEditableHover?.({
          kind: "light-switch",
          label: "💡 Interruptor · Clique pra controlar a luz e a cor do quarto!",
          screenX,
          screenY,
        });
        return;
      }
    }

    // 5. Tábua da prateleira (apenas dentro do quarto!)
    if (this.plankMeshes.length > 0 && !this.isInCorridor()) {
      const plankHits = this.raycaster.intersectObjects(this.plankMeshes, false);
      if (plankHits.length > 0) {
        const hit = plankHits[0]!;
        const bcId = Number(hit.object.userData.bookcaseIndex ?? 0);
        const shelf = Number(hit.object.userData.shelfIndex ?? 0);
        const bc = this.getBookcase(bcId);
        const shelfTopYs = getShelfTopYs(bc.shelfCount);
        const topY = shelfTopYs[shelf] ?? 0.04;
        const innerHalfW = getBookcaseInnerHalfW(bc.width);
        const loc = worldToBookcaseLocal(bc, hit.point);
        const localX = Math.max(-innerHalfW + 0.06, Math.min(innerHalfW - 0.06, loc.localX));
        const isTop = (hit.face?.normal.y ?? 0) > 0.6;
        this.renderer.domElement.style.cursor = "pointer";

        if (isTop) {
          const bookcaseH = getBookcaseHeight(bc.shelfCount);
          const ceilY =
            shelf === 0
              ? bookcaseH - 0.1
              : (shelfTopYs[shelf - 1] ?? bookcaseH) - PLANK_THICK - 0.006;
          const bayH = Math.max(0.24, ceilY - topY);
          this.shelfTopHighlight.scale.y = bayH / 0.42;
          this.shelfTopHighlight.position.copy(
            bookcaseLocalToWorld(bc, localX, topY + bayH / 2, 0.005),
          );
          this.shelfTopHighlight.rotation.y = bc.rotY;
          this.shelfTopHighlight.visible = true;
          this.callbacks.onEditableHover?.({
            kind: "shelf-top",
            label: "Prateleira editável · Colocar divisória",
            screenX,
            screenY,
          });
        } else {
          const clampedLabelX = Math.max(
            -innerHalfW + 0.26,
            Math.min(innerHalfW - 0.26, localX),
          );
          this.shelfFrontHighlight.position.copy(
            bookcaseLocalToWorld(bc, clampedLabelX, topY - PLANK_THICK / 2, BOOKCASE_D / 2 - 0.006),
          );
          this.shelfFrontHighlight.rotation.y = bc.rotY;
          this.shelfFrontHighlight.visible = true;
          this.callbacks.onEditableHover?.({
            kind: "shelf-front",
            label: "Prateleira editável · Escrever plaquinha ou pôr divisória",
            screenX,
            screenY,
          });
        }
        return;
      }
    }

    // 5a. Estrutura da estante (apenas dentro do quarto!)
    if (this.bookcaseFrameMeshes.length > 0 && !this.isInCorridor()) {
      const frameHits = this.raycaster.intersectObjects(this.bookcaseFrameMeshes, false);
      if (frameHits.length > 0) {
        const hit = frameHits[0]!;
        const bcId = Number(hit.object.userData.bookcaseIndex ?? 0);
        const bc = this.getBookcase(bcId);
        const bcH = getBookcaseHeight(bc.shelfCount);
        const bcNum = Math.max(1, this.bookcases.findIndex((b) => b.id === bc.id) + 1);
        this.bookcaseFrameHighlight.position.set(bc.x, FLOOR_Y + bcH / 2, bc.z);
        this.bookcaseFrameHighlight.rotation.y = bc.rotY;
        this.bookcaseFrameHighlight.scale.set(bc.width + 0.05, bcH + 0.04, BOOKCASE_D + 0.05);
        this.bookcaseFrameHighlight.visible = true;
        this.renderer.domElement.style.cursor = "pointer";
        this.callbacks.onEditableHover?.({
          kind: "bookcase-frame",
          label: `Estante ${bcNum} · Clique pra editar LED, estilo ou colocar nova estante`,
          screenX,
          screenY,
        });
        return;
      }
    }

    // 5b. Móveis livres do quarto (respeita zona: no corredor não pega móveis de dentro do quarto!)
    if (this.furnitureHitMeshes.length > 0) {
      const fMeshes = this.furnitureHitMeshes.map((x) => x.mesh);
      const furnHits = this.raycaster
        .intersectObjects(fMeshes, false)
        .filter((h) => this.isHitReachable(h));
      const fid = furnHits[0]?.object.userData.movableFurnitureId as MovableFurnitureId | undefined;
      if (fid) {
        const spec = FURNITURE_SPECS[fid];
        const pos = this.furnitureLayout[fid];
        if (fid === "rug") {
          this.hoveredResizeTarget = { kind: "rug", id: "rug" };
          const isRugResize = furnHits.some(
            (h) => h.distance - furnHits[0]!.distance < 0.14 && Boolean(h.object.userData.rugResizeHandle),
          );
          this.furnitureHighlightGroup.visible = false;
          this.renderer.domElement.style.cursor = isRugResize ? "nwse-resize" : "pointer";
          this.callbacks.onEditableHover?.({
            kind: "furniture",
            label: isRugResize
              ? "↔ Arraste este canto verde pra esticar ou encolher o tapete!"
              : "Tapete Fofinho · Puxe o canto verde pra esticar ou clique pra editar/mover",
            screenX,
            screenY,
          });
          return;
        }
        const boxH =
          fid === "wardrobe"
            ? 1.9
            : fid === "mirror"
              ? 1.84
              : fid === "chair"
                ? 1.24
                : fid === "bed"
                  ? 1.1
                  : fid === "desk"
                    ? 1.38
                    : 0.78;
        this.furnitureHighlightGroup.position.set(pos.x, FLOOR_Y + boxH / 2, pos.z);
        this.furnitureHighlightGroup.rotation.y = pos.rotY;
        this.furnitureHighlightGroup.scale.set(spec.hw * 2 + 0.06, boxH + 0.04, spec.hd * 2 + 0.06);
        this.furnitureHighlightGroup.visible = true;
        this.renderer.domElement.style.cursor = "pointer";
        this.callbacks.onEditableHover?.({
          kind: "furniture",
          label:
            fid === "wardrobe"
              ? "👕 Guarda-roupas · Clique pra escolher/desenhar sua roupa ou mover"
              : fid === "mirror"
                ? "✨ Espelho 3D · Clique pra se olhar de perto ou mover o espelho"
                : fid === "bed"
                  ? "🛏️ Cama & Edredom fofinho · Clique pra trocar o desenho do edredom ou mover"
                  : fid === "chair"
                    ? "🪑 Cadeira Gamer · Clique pra mudar a cor ou mover"
                    : `${spec.label} · Clique pra mover ou girar`,
          screenX,
          screenY,
        });
        return;
      }
    }

    // 6. Chão do cômodo atual (Quarto, Corredor ou Cinema -> cursor rolo de tinta!) vs Parede / Teto (cursor martelinho!)
    const wallHit = this.raycastWallPoint();
    const zone = this.getCurrentZoneId();
    const activeFloorMesh =
      zone === "cinema"
        ? this.cinemaComplex?.cinemaFloorMesh ?? null
        : zone === "corridor"
          ? this.cinemaComplex?.corridorFloorMesh ?? null
          : this.floorMesh;
    const floorHits = activeFloorMesh ? this.raycaster.intersectObject(activeFloorMesh, false) : [];
    const floorHit = floorHits[0] ?? null;
    const isFloorCloser =
      Boolean(floorHit) &&
      (!wallHit || floorHit!.distance < wallHit.distance);

    if (isFloorCloser && floorHit) {
      this.renderer.domElement.style.cursor = PAINT_ROLLER_CURSOR;
      const zLabel =
        zone === "cinema"
          ? "🖌️ Chão do Cinema · Clique pra trocar o piso ou a cor"
          : zone === "corridor"
            ? "🖌️ Chão do Corredor · Clique pra trocar o piso ou a cor"
            : "🖌️ Chão do quarto · Clique pra trocar o piso ou a cor do chão";
      this.callbacks.onEditableHover?.({
        kind: "floor",
        label: zLabel,
        screenX,
        screenY,
      });
      return;
    }

    if (wallHit) {
      this.renderer.domElement.style.cursor = HAMMER_CURSOR;
      const isCeiling = wallHit.wall.startsWith("ceiling-");
      this.callbacks.onEditableHover?.({
        kind: wallHit.wall === "door" ? "door" : "wall",
        label: isCeiling
          ? "🔨 Teto editável · Clique pra editar o teto, colocar quadro ou adesivo"
          : wallHit.wall === "door"
            ? "🔨 Porta editável · Clique pra escolher Quadro, Papel de parede ou Adesivo"
            : "🔨 Parede editável · Clique pra Quadro, Papel de parede, Construção ou Adesivo",
        screenX,
        screenY,
      });
      return;
    }

    this.renderer.domElement.style.cursor = "move";
    this.callbacks.onEditableHover?.(null);
  }

  /** Reconstrói todas as estantes do quarto com posição livre (inclusive no meio!), largura esticável e estilos! */
  private rebuildBookcases() {
    while (this.bookcasesGroup.children.length > 0) {
      this.bookcasesGroup.remove(this.bookcasesGroup.children[0]!);
    }
    for (const d of this.bookcasesDisposables) d.dispose();
    this.bookcasesDisposables = [];
    this.ledBars = [];
    this.ledLights = [];
    this.ledBookcaseEntries = [];
    this.shelfPlanes = [];
    this.plankMeshes = [];
    this.bookcaseFrameMeshes = [];
    this.dragFrontPlanes = [];
    this.bookcaseTopMeshes = [];
    this.bookcaseLampLights = [];

    const invisibleMat = new THREE.MeshBasicMaterial({ visible: false });
    this.bookcasesDisposables.push(invisibleMat);

    for (let idx = 0; idx < this.bookcases.length; idx++) {
      const bc = this.bookcases[idx]!;
      const shelfTopYs = getShelfTopYs(bc.shelfCount);
      const bookcaseH = getBookcaseHeight(bc.shelfCount);
      const w = bc.width;
      const innerW = Math.max(1.2, w - SIDE_THICK * 2);
      const baseMats = this.styleMats[bc.style] ?? this.styleMats["dark-walnut"];
      let mats = baseMats;
      if (bc.customColor) {
        const tintCol = new THREE.Color(bc.customColor);
        const darkBackCol = tintCol.clone().multiplyScalar(0.68);
        const customSide = new THREE.MeshStandardMaterial({
          color: tintCol,
          roughness: 0.44,
          metalness: 0.08,
        });
        const customPlank = new THREE.MeshStandardMaterial({
          color: tintCol.clone().lerp(new THREE.Color(0xffffff), 0.08),
          roughness: 0.42,
          metalness: 0.06,
        });
        const customBack = new THREE.MeshStandardMaterial({
          color: darkBackCol,
          roughness: 0.65,
          metalness: 0.04,
        });
        this.bookcasesDisposables.push(customSide, customPlank, customBack);
        mats = { side: customSide, plank: customPlank, back: customBack };
      }

      const sideGeo = new THREE.BoxGeometry(SIDE_THICK, bookcaseH, BOOKCASE_D);
      const backPanelGeo = new THREE.BoxGeometry(w - SIDE_THICK, bookcaseH - 0.04, 0.026);
      const topCapGeo = new THREE.BoxGeometry(w + 0.06, 0.065, BOOKCASE_D + 0.05);
      const plinthGeo = new THREE.BoxGeometry(w + 0.02, 0.08, BOOKCASE_D + 0.02);
      const plankGeo = new THREE.BoxGeometry(innerW, PLANK_THICK, BOOKCASE_D - 0.03);
      const hitPlaneGeo = new THREE.PlaneGeometry(innerW, BOOKCASE_D - 0.04);
      const ledBarGeo = new THREE.BoxGeometry(innerW - 0.1, 0.011, 0.014);
      const dragPlaneGeo = new THREE.PlaneGeometry(w + 0.36, bookcaseH + 0.7);
      this.bookcasesDisposables.push(
        sideGeo,
        backPanelGeo,
        topCapGeo,
        plinthGeo,
        plankGeo,
        hitPlaneGeo,
        ledBarGeo,
        dragPlaneGeo,
      );

      const ledCeilingYs: number[] = [];
      for (let s = 0; s < bc.shelfCount; s++) {
        if (s === 0) {
          ledCeilingYs.push(bookcaseH - 0.095);
        } else {
          ledCeilingYs.push(shelfTopYs[s - 1]! - PLANK_THICK - 0.004);
        }
      }

      const unit = new THREE.Group();
      unit.position.set(bc.x, 0, bc.z);
      unit.rotation.y = bc.rotY;
      this.bookcasesGroup.add(unit);

      const leftSide = new THREE.Mesh(sideGeo, mats.side);
      leftSide.position.set(-w / 2 + SIDE_THICK / 2, bookcaseH / 2 - 0.06, 0);
      leftSide.castShadow = true;
      leftSide.receiveShadow = true;
      leftSide.userData.bookcaseIndex = bc.id;
      unit.add(leftSide);
      this.bookcaseFrameMeshes.push(leftSide);

      const rightSide = new THREE.Mesh(sideGeo, mats.side);
      rightSide.position.set(w / 2 - SIDE_THICK / 2, bookcaseH / 2 - 0.06, 0);
      rightSide.castShadow = true;
      rightSide.receiveShadow = true;
      rightSide.userData.bookcaseIndex = bc.id;
      unit.add(rightSide);
      this.bookcaseFrameMeshes.push(rightSide);

      const backPanel = new THREE.Mesh(backPanelGeo, mats.back);
      backPanel.position.set(0, bookcaseH / 2 - 0.06, -BOOKCASE_D / 2 + 0.015);
      backPanel.receiveShadow = true;
      backPanel.userData.bookcaseIndex = bc.id;
      unit.add(backPanel);
      this.bookcaseFrameMeshes.push(backPanel);

      const topCap = new THREE.Mesh(topCapGeo, mats.plank);
      topCap.position.set(0, bookcaseH - 0.06, 0.01);
      topCap.castShadow = true;
      topCap.receiveShadow = true;
      topCap.userData.figureSurface = "bookcase-top";
      topCap.userData.bookcaseIndex = bc.id;
      unit.add(topCap);
      this.bookcaseTopMeshes.push(topCap);
      this.bookcaseFrameMeshes.push(topCap);

      const plinth = new THREE.Mesh(plinthGeo, mats.side);
      plinth.position.set(0, -0.02, 0.005);
      plinth.receiveShadow = true;
      plinth.userData.bookcaseIndex = bc.id;
      unit.add(plinth);
      this.bookcaseFrameMeshes.push(plinth);

      // Plano frontal invisível por estante (acompanha a rotação da estante!)
      const dragPlane = new THREE.Mesh(dragPlaneGeo, invisibleMat);
      dragPlane.position.set(0, bookcaseH / 2, 0.02);
      dragPlane.userData.bookcaseIndex = bc.id;
      unit.add(dragPlane);
      this.dragFrontPlanes.push({ bookcase: bc.id, mesh: dragPlane });

      for (let s = 0; s < bc.shelfCount; s++) {
        const topY = shelfTopYs[s]!;
        const plank = new THREE.Mesh(plankGeo, mats.plank);
        plank.position.set(0, topY - PLANK_THICK / 2, 0.005);
        plank.castShadow = true;
        plank.receiveShadow = true;
        plank.userData.bookcaseIndex = bc.id;
        plank.userData.shelfIndex = s;
        plank.userData.figureSurface = "shelf";
        unit.add(plank);
        this.plankMeshes.push(plank);

        const hitPlane = new THREE.Mesh(hitPlaneGeo, invisibleMat);
        hitPlane.rotation.x = -Math.PI / 2;
        hitPlane.position.set(0, topY + 0.001, 0.005);
        hitPlane.userData.bookcaseIndex = bc.id;
        hitPlane.userData.shelfIndex = s;
        unit.add(hitPlane);
        this.shelfPlanes.push({ bookcase: bc.id, shelf: s, mesh: hitPlane });

        // Fita LED real embutida no vão (cada estante pode ter sua própria cor de LED!)
        const ledY = ledCeilingYs[s]!;
        const ledMat = new THREE.MeshBasicMaterial({ color: 0xffb627 });
        this.bookcasesDisposables.push(ledMat);
        const ledBar = new THREE.Mesh(ledBarGeo, ledMat);
        ledBar.position.set(0, ledY, BOOKCASE_D / 2 - 0.055);
        unit.add(ledBar);
        this.ledBars.push(ledMat);

        const shelfLights: THREE.PointLight[] = [];
        if (!this.isMobile) {
          const lightOffsets = this.bookcases.length === 1 ? [-w * 0.26, w * 0.26] : [0];
          for (const lx of lightOffsets) {
            const ledLight = new THREE.PointLight(
              0xffb627,
              this.bookcases.length === 1 ? 0.62 : 0.82,
              2.6,
              1.6,
            );
            ledLight.position.set(lx, ledY - 0.05, 0.16);
            unit.add(ledLight);
            this.ledLights.push(ledLight);
            shelfLights.push(ledLight);
          }
        }
        this.ledBookcaseEntries.push({
          bookcaseId: bc.id,
          mat: ledMat,
          lights: shelfLights,
        });
      }

      // Decoração sutil no topo da estante principal (abajur + mini console retrô)
      if (idx === 0) {
        const lampBaseGeo = new THREE.CylinderGeometry(0.055, 0.07, 0.04, 18);
        const lampBaseMat = new THREE.MeshStandardMaterial({
          color: 0x222630,
          roughness: 0.4,
          metalness: 0.5,
        });
        const lampBulbGeo = new THREE.SphereGeometry(0.068, 18, 14);
        const lampBulbMat = new THREE.MeshBasicMaterial({ color: 0xffe4a8 });
        const retroGeo = new THREE.BoxGeometry(0.32, 0.065, 0.22);
        const retroMat = new THREE.MeshStandardMaterial({
          color: 0x2a2d38,
          roughness: 0.45,
          metalness: 0.2,
        });
        const retroLedGeo = new THREE.BoxGeometry(0.03, 0.01, 0.01);
        const retroLedMat = new THREE.MeshBasicMaterial({ color: 0x22c55e });
        this.bookcasesDisposables.push(
          lampBaseGeo,
          lampBaseMat,
          lampBulbGeo,
          lampBulbMat,
          retroGeo,
          retroMat,
          retroLedGeo,
          retroLedMat,
        );

        const decorOffset = Math.min(1.22, w * 0.36);
        const lampBase = new THREE.Mesh(lampBaseGeo, lampBaseMat);
        lampBase.position.set(decorOffset, bookcaseH - 0.008, 0.02);
        unit.add(lampBase);
        const lampBulb = new THREE.Mesh(lampBulbGeo, lampBulbMat);
        lampBulb.position.set(decorOffset, bookcaseH + 0.065, 0.02);
        unit.add(lampBulb);
        if (!this.isMobile) {
          const lampLight = new THREE.PointLight(0xffd280, 0.75, 3.2, 1.6);
          lampLight.position.set(decorOffset, bookcaseH + 0.12, 0.14);
          lampLight.userData.baseIntensity = 0.75;
          unit.add(lampLight);
          this.bookcaseLampLights.push(lampLight);
        }

        const retroBox = new THREE.Mesh(retroGeo, retroMat);
        retroBox.position.set(-decorOffset * 0.92, bookcaseH + 0.005, 0.02);
        retroBox.castShadow = true;
        unit.add(retroBox);
        const retroLed = new THREE.Mesh(retroLedGeo, retroLedMat);
        retroLed.position.set(-decorOffset * 0.92 + 0.1, bookcaseH + 0.005, 0.132);
        unit.add(retroLed);
      }
    }

    this.setLed(this.currentLedKey, this.currentLedOn);
    this.refreshShelfTargets();
    this.rebuildShelfLabels();
    this.rebuildShelfDividers();
  }

  private getWallZone(wall: RoomWallId): "bedroom" | "corridor" | "cinema" {
    if (
      wall === "corridor-left" ||
      wall === "corridor-right" ||
      wall === "corridor-north" ||
      wall === "corridor-south" ||
      wall === "ceiling-corridor"
    ) {
      return "corridor";
    }
    if (
      wall === "cinema-left" ||
      wall === "cinema-right" ||
      wall === "cinema-front" ||
      wall === "cinema-back" ||
      wall === "ceiling-cinema"
    ) {
      return "cinema";
    }
    return "bedroom";
  }

  private applyLightingLevels() {
    const rt = Math.max(0, Math.min(1, this.roomBrightness / 100));
    const globalLt = Math.max(0, Math.min(1, this.ledBrightness / 100));

    const ambCol = new THREE.Color(this.roomLightColor || "#fff4e0");
    const activeZone: "bedroom" | "corridor" | "cinema" = this.peepholeActive
      ? "bedroom"
      : this.currentZone;
    const bedDoorOpen = this.doorOpenAngle > 0.04;
    const cinDoorOpen = this.cinemaDoorOpen > 0.04;
    const elevLightOn = this.elevatorDoorOpen > 0.04 || this.insideElevator;

    // Iluminação ambiente/direcional se adapta 100% à zona onde a câmera está!
    // Assim, zerar o Corredor deixa o Corredor ESCURO DE VERDADE, e zerar o Cinema deixa o Cinema ESCURO DE VERDADE!
    const activeZonePct =
      activeZone === "bedroom"
        ? this.roomBrightness
        : activeZone === "corridor"
          ? this.corridorBrightness
          : this.cinemaBrightness;
    const zt = Math.max(0, Math.min(1, activeZonePct / 100));

    this.hemiLight.color.setHex(0xfff6ea);
    this.hemiLight.intensity = zt === 0 ? 0.004 : 0.012 + zt * 0.28;
    this.keyLight.color.setHex(0xfff4e0);
    this.keyLight.intensity = zt * 0.22;
    this.fillLight.color.setHex(0x99bbff);
    this.fillLight.intensity = zt * 0.1;
    this.renderer.toneMappingExposure = 0.9 + zt * 0.2;

    // Multiplicadores estritos por cômodo — ZERO vazamento de luz entre Quarto, Corredor e Cinema!
    const bedZoneMult =
      activeZone === "bedroom" ? 1 : activeZone === "corridor" && bedDoorOpen ? 0.85 : 0;
    const corrZoneMult =
      activeZone === "corridor"
        ? 1
        : (activeZone === "bedroom" && bedDoorOpen) || (activeZone === "cinema" && cinDoorOpen)
          ? 0.55
          : 0;
    const cinZoneMult =
      activeZone === "cinema" ? 1 : activeZone === "corridor" && cinDoorOpen ? 0.6 : 0;

    // Quando você está no corredor com a porta do quarto aberta, encurta o alcance das luzes do quarto
    // para que o interior do quarto apareça iluminado pelo vão da porta SEM vazar pro teto do corredor!
    const inBed = activeZone === "bedroom";
    this.ceilLight.distance = inBed ? 6.6 : 3.65;
    this.ceilLight.color.copy(ambCol);
    this.ceilLight.intensity = rt * 3.35 * bedZoneMult;
    if (this.bedroomFillLight) {
      this.bedroomFillLight.distance = inBed ? 5.6 : 3.9;
      this.bedroomFillLight.color.copy(ambCol);
      this.bedroomFillLight.intensity = rt * 2.05 * bedZoneMult;
    }
    this.ceilDiffuserMat.color.copy(ambCol).multiplyScalar(0.18 + rt * 0.82);

    if (this.lightSwitchRocker) {
      this.lightSwitchRocker.rotation.x = rt > 0.01 ? -0.22 : 0.22;
    }
    if (this.lightSwitchLedMat) {
      this.lightSwitchLedMat.color.copy(rt > 0.01 ? ambCol : new THREE.Color(0xef4444));
    }

    // Luz do monitor do PC, janela noturna, abajur e lâmpadas das estantes — isoladas 100% no quarto!
    if (this.pcScreenLight) {
      this.pcScreenLight.intensity = 1.35 * bedZoneMult;
    }
    for (const al of this.accentLights) {
      const base = (al.userData.baseIntensity as number | undefined) ?? 0.7;
      al.intensity = base * bedZoneMult;
    }
    for (const bl of this.bookcaseLampLights) {
      const base = (bl.userData.baseIntensity as number | undefined) ?? 0.75;
      bl.intensity = base * bedZoneMult;
    }

    const baseScale = this.bookcases.length === 1 ? 0.68 : 0.92;
    if (this.ledBookcaseEntries.length > 0) {
      for (const entry of this.ledBookcaseEntries) {
        const bc = this.getBookcase(entry.bookcaseId);
        const bcLedOn = bc.ledOn ?? this.currentLedOn;
        const bcLt = Math.max(0, Math.min(1, (bc.ledBrightness ?? this.ledBrightness) / 100));
        const intensity = bcLedOn ? baseScale * bcLt * bedZoneMult : 0;
        for (const l of entry.lights) {
          l.intensity = intensity;
        }
      }
    } else {
      for (const light of this.ledLights) {
        light.intensity = this.currentLedOn ? baseScale * globalLt * bedZoneMult : 0;
      }
    }

    const primaryBc = this.bookcases[0];
    const primaryLedOn = primaryBc?.ledOn ?? this.currentLedOn;
    const primaryLt = Math.max(
      0,
      Math.min(1, (primaryBc?.ledBrightness ?? this.ledBrightness) / 100),
    );
    this.roomWallGlow.distance = inBed ? 7.6 : 4.5;
    this.roomWallGlow.intensity =
      (primaryLedOn
        ? (this.isMobile && this.mobileTier !== "high" ? 2.85 : 2.2) * primaryLt
        : 0.12 * rt) * bedZoneMult;

    // Luzes de pôsteres e prateleiras avulsas — NUNCA atravessam a parede divisória entre cômodos!
    const getZoneMultForWall = (zone: "bedroom" | "corridor" | "cinema", wall: RoomWallId) => {
      if (zone === "bedroom") {
        if (activeZone !== "bedroom" && (wall === "front" || wall === "door")) return 0;
        return bedZoneMult;
      }
      if (zone === "corridor") {
        if (activeZone !== "corridor" && (wall === "corridor-north" || wall === "corridor-south")) {
          return 0;
        }
        return corrZoneMult;
      }
      if (activeZone !== "cinema" && wall === "cinema-front") return 0;
      return cinZoneMult;
    };
    for (const p of this.posterSpotLights) {
      p.light.intensity = p.baseIntensity * getZoneMultForWall(p.zone, p.wall);
    }
    for (const s of this.wallShelfLights) {
      s.light.intensity = s.baseIntensity * getZoneMultForWall(s.zone, s.wall);
    }

    this.cinemaComplex?.setZoneLightMultipliers(
      corrZoneMult,
      cinZoneMult,
      elevLightOn && corrZoneMult > 0,
    );

    if (this.isMobile) {
      const ledColorHex = primaryBc?.ledColor
        ? new THREE.Color(primaryBc.ledColor).getHex()
        : (ROOM_LEDS.find((l) => l.key === this.currentLedKey)?.hex ?? 0xffb627);
      const useEmissiveShelf = this.mobileTier !== "high";
      this.woodBackMat.emissive.setHex(primaryLedOn && useEmissiveShelf ? ledColorHex : 0x000000);
      this.woodBackMat.emissiveIntensity =
        primaryLedOn && useEmissiveShelf ? 0.16 * primaryLt * bedZoneMult : 0;
    }
  }

  private applyMobileQualityTier(tier: MobileTier) {
    if (!this.isMobile) return;
    this.mobileTier = tier;
    const dpr = window.devicePixelRatio || 1;
    const targetPr =
      tier === "high"
        ? Math.min(dpr, 1.6)
        : tier === "medium"
          ? Math.min(dpr, 1.2)
          : Math.min(dpr, this.lowPixelScale);
    this.renderer.setPixelRatio(targetPr);
    const w = Math.max(300, this.container.clientWidth || 860);
    const h = Math.max(380, this.container.clientHeight || 620);
    this.renderer.setSize(w, h);

    const highOn = tier === "high";
    this.renderer.shadowMap.enabled = highOn;
    this.keyLight.castShadow = highOn;
    for (const al of this.accentLights) {
      al.visible = highOn;
    }
    this.applyLightingLevels();
    this.callbacks.onQualityTierChange?.(tier);
  }

  public setMobileQualityMode(mode: MobileQualityMode) {
    this.qualityMode = mode;
    this.fpsFrames = 0;
    this.fpsElapsed = 0;
    this.fpsGoodWindows = 0;
    this.fpsUpgradeCooldown = 0;
    if (!this.isMobile) return;
    if (mode === "auto") {
      this.lowPixelScale = 0.85;
      this.applyMobileQualityTier(this.initialMobileTier);
    } else {
      this.lowPixelScale = 0.85;
      this.applyMobileQualityTier(mode);
    }
  }

  private rebuildShelfLabels() {
    while (this.labelsGroup.children.length > 0) {
      this.labelsGroup.remove(this.labelsGroup.children[0]!);
    }
    for (const d of this.labelsDisposables) d.dispose();
    this.labelsDisposables = [];
    this.labelMeshes.clear();
    this.labelResizeVisuals.clear();

    for (const label of this.activeLabels) {
      const textLen = Math.max(6, Math.min(36, label.text.trim().length));
      const autoPlateW = Math.max(0.28, Math.min(1.18, 0.14 + textLen * 0.028));
      const plateW =
        typeof label.customW === "number" && Number.isFinite(label.customW)
          ? Math.max(0.22, Math.min(2.1, label.customW))
          : autoPlateW;
      const plateH = PLANK_THICK * 0.88;
      const plateD = 0.006;

      if (label.wallShelfId) {
        const sh = this.activeWallShelves.find((s) => s.id === label.wallShelfId);
        if (!sh) continue;
        const clampedW = Math.min(plateW, Math.max(0.22, sh.width - 0.06));
        const maxHalf = Math.max(0.05, sh.width / 2 - clampedW / 2);
        const clampedX = Math.max(-maxHalf, Math.min(maxHalf, label.x));
        const tex = createShelfLabelTexture(label, this.maxAniso, clampedW, 0.032);
        const isNeon = label.style.startsWith("neon-");
        const frontMat = new THREE.MeshStandardMaterial({
          map: tex,
          roughness: 0.32,
          metalness: label.style === "gold" ? 0.35 : 0.08,
          emissive: isNeon ? new THREE.Color(0xffffff) : new THREE.Color(0x000000),
          emissiveMap: isNeon ? tex : null,
          emissiveIntensity: isNeon ? 0.55 : 0,
        });
        const sideMat = new THREE.MeshStandardMaterial({
          color: label.style === "white" ? 0xcbd5e1 : 0x1b120b,
          roughness: 0.45,
        });
        const geo = new THREE.BoxGeometry(clampedW, 0.032, plateD);
        const mesh = new THREE.Mesh(geo, [sideMat, sideMat, sideMat, sideMat, frontMat, sideMat]);
        const { pos, rotY } = wallCoordsToWorld(sh.wall, sh.u, sh.y, 0.28 / 2 + 0.008);
        const offset = new THREE.Vector3(clampedX, 0, 0.28 / 2 + 0.004).applyAxisAngle(
          new THREE.Vector3(0, 1, 0),
          rotY,
        );
        mesh.position.copy(pos).add(offset);
        mesh.rotation.y = rotY;
        mesh.userData.shelfLabelId = label.id;
        mesh.userData.labelWidth = clampedW;
        if (!this.readOnly) {
          // Marcação VERDE CHAMATIVA que pisca quando o cursor chega perto!
          const visGeo = new THREE.BoxGeometry(0.011, 0.024, 0.006);
          const visMat = new THREE.MeshBasicMaterial({
            color: 0x22ff66,
            transparent: true,
            opacity: 0,
          });
          const visMesh = new THREE.Mesh(visGeo, visMat);
          visMesh.visible = false;
          visMesh.position.set(clampedW / 2 - 0.009, 0, 0.005);
          visMesh.userData.shelfLabelId = label.id;
          visMesh.userData.shelfLabelResizeId = label.id;
          mesh.add(visMesh);
          this.labelResizeVisuals.set(label.id, visMesh);

          const hitGeo = new THREE.BoxGeometry(0.044, 0.052, 0.022);
          const hitMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false });
          const hitMesh = new THREE.Mesh(hitGeo, hitMat);
          hitMesh.position.set(clampedW / 2 - 0.006, 0, 0.006);
          hitMesh.userData.shelfLabelId = label.id;
          hitMesh.userData.shelfLabelResizeId = label.id;
          mesh.add(hitMesh);
          this.labelsDisposables.push(visGeo, visMat, hitGeo, hitMat);
        }
        this.labelsGroup.add(mesh);
        this.labelMeshes.set(label.id, mesh);
        this.labelsDisposables.push(tex, frontMat, sideMat, geo);
        continue;
      }

      const bc = this.bookcases.find((b) => b.id === label.bookcase);
      if (!bc || label.shelf >= bc.shelfCount) continue;
      const shelfTopYs = getShelfTopYs(bc.shelfCount);
      const innerHalfW = getBookcaseInnerHalfW(bc.width);
      const topY = shelfTopYs[label.shelf] ?? 0.04;
      const clampedW = Math.min(plateW, Math.max(0.22, innerHalfW * 2 - 0.06));

      const tex = createShelfLabelTexture(label, this.maxAniso, clampedW, plateH);
      const isNeon = label.style.startsWith("neon-");
      const frontMat = new THREE.MeshStandardMaterial({
        map: tex,
        roughness: 0.32,
        metalness: label.style === "gold" ? 0.35 : 0.08,
        emissive: isNeon ? new THREE.Color(0xffffff) : new THREE.Color(0x000000),
        emissiveMap: isNeon ? tex : null,
        emissiveIntensity: isNeon ? 0.55 : 0,
      });
      const sideMat = new THREE.MeshStandardMaterial({
        color: label.style === "white" ? 0xcbd5e1 : 0x1b120b,
        roughness: 0.45,
      });
      const geo = new THREE.BoxGeometry(clampedW, plateH, plateD);
      const mesh = new THREE.Mesh(geo, [sideMat, sideMat, sideMat, sideMat, frontMat, sideMat]);
      const clampedX = Math.max(
        -innerHalfW + clampedW / 2,
        Math.min(innerHalfW - clampedW / 2, label.x),
      );
      mesh.position.copy(
        bookcaseLocalToWorld(bc, clampedX, topY - PLANK_THICK / 2, BOOKCASE_D / 2 - 0.007),
      );
      mesh.rotation.y = bc.rotY;
      mesh.userData.shelfLabelId = label.id;
      mesh.userData.labelWidth = clampedW;
      if (!this.readOnly) {
        // Marcação VERDE CHAMATIVA que pisca quando o cursor chega perto!
        const visGeo = new THREE.BoxGeometry(0.011, plateH * 0.66, 0.006);
        const visMat = new THREE.MeshBasicMaterial({
          color: 0x22ff66,
          transparent: true,
          opacity: 0,
        });
        const visMesh = new THREE.Mesh(visGeo, visMat);
        visMesh.visible = false;
        visMesh.position.set(clampedW / 2 - 0.009, 0, 0.005);
        visMesh.userData.shelfLabelId = label.id;
        visMesh.userData.shelfLabelResizeId = label.id;
        mesh.add(visMesh);
        this.labelResizeVisuals.set(label.id, visMesh);

        const hitGeo = new THREE.BoxGeometry(0.044, plateH + 0.018, 0.022);
        const hitMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false });
        const hitMesh = new THREE.Mesh(hitGeo, hitMat);
        hitMesh.position.set(clampedW / 2 - 0.006, 0, 0.006);
        hitMesh.userData.shelfLabelId = label.id;
        hitMesh.userData.shelfLabelResizeId = label.id;
        mesh.add(hitMesh);
        this.labelsDisposables.push(visGeo, visMat, hitGeo, hitMat);
      }
      this.labelsGroup.add(mesh);
      this.labelMeshes.set(label.id, mesh);
      this.labelsDisposables.push(tex, frontMat, sideMat, geo);
    }
  }

  private rebuildShelfDividers() {
    while (this.dividersGroup.children.length > 0) {
      this.dividersGroup.remove(this.dividersGroup.children[0]!);
    }
    for (const d of this.dividersDisposables) d.dispose();
    this.dividersDisposables = [];
    this.dividerMeshes.clear();

    const divThick = 0.018;
    const divDepth = BOOKCASE_D - 0.055;

    for (const div of this.activeDividers) {
      let mat: THREE.Material;
      if (div.style === "acrylic") {
        mat = this.isMobile
          ? new THREE.MeshStandardMaterial({
              color: 0x1e293b,
              roughness: 0.2,
              metalness: 0.1,
              transparent: true,
              opacity: 0.56,
            })
          : new THREE.MeshPhysicalMaterial({
              color: 0x1e293b,
              roughness: 0.12,
              metalness: 0.08,
              transparent: true,
              opacity: 0.56,
            });
        this.dividersDisposables.push(mat);
      } else if (div.style === "metal") {
        mat = new THREE.MeshStandardMaterial({
          color: 0x20242e,
          roughness: 0.34,
          metalness: 0.78,
        });
        this.dividersDisposables.push(mat);
      } else {
        mat = this.woodMatV;
      }

      if (div.wallShelfId) {
        const sh = this.activeWallShelves.find((s) => s.id === div.wallShelfId);
        if (!sh) continue;
        const wsDepth = 0.25;
        const wsDivH = Math.max(0.14, Math.min(0.44, div.height ?? 0.26));
        const geo = new THREE.BoxGeometry(divThick, wsDivH, wsDepth);
        const mesh = new THREE.Mesh(geo, mat);
        const maxHalf = Math.max(0.05, sh.width / 2 - 0.04);
        const clampedX = Math.max(-maxHalf, Math.min(maxHalf, div.x));
        const { pos, rotY } = wallCoordsToWorld(sh.wall, sh.u, sh.y, 0.28 / 2 + 0.008);
        const offset = new THREE.Vector3(clampedX, 0.036 / 2 + wsDivH / 2, 0).applyAxisAngle(
          new THREE.Vector3(0, 1, 0),
          rotY,
        );
        mesh.position.copy(pos).add(offset);
        mesh.rotation.y = rotY;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        mesh.userData.shelfDividerId = div.id;
        this.dividersGroup.add(mesh);
        this.dividerMeshes.set(div.id, mesh);
        this.dividersDisposables.push(geo);
        continue;
      }

      const bc = this.bookcases.find((b) => b.id === div.bookcase);
      if (!bc || div.shelf >= bc.shelfCount) continue;
      const shelfTopYs = getShelfTopYs(bc.shelfCount);
      const bookcaseH = getBookcaseHeight(bc.shelfCount);
      const innerHalfW = getBookcaseInnerHalfW(bc.width);
      const topY = shelfTopYs[div.shelf] ?? 0.04;
      const ceilY =
        div.shelf === 0
          ? bookcaseH - 0.1
          : (shelfTopYs[div.shelf - 1] ?? bookcaseH) - PLANK_THICK - 0.006;
      const bayH = Math.max(0.24, ceilY - topY);

      const geo = new THREE.BoxGeometry(divThick, bayH, divDepth);
      const mesh = new THREE.Mesh(geo, mat);
      const clampedX = Math.max(-innerHalfW + 0.04, Math.min(innerHalfW - 0.04, div.x));
      mesh.position.copy(bookcaseLocalToWorld(bc, clampedX, topY + bayH / 2, 0.005));
      mesh.rotation.y = bc.rotY;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.userData.shelfDividerId = div.id;
      this.dividersGroup.add(mesh);
      this.dividerMeshes.set(div.id, mesh);
      this.dividersDisposables.push(geo);
    }
  }

  private rebuildWallPosters() {
    cancelAnimatedGifPrefix("poster:");
    while (this.postersGroup.children.length > 0) {
      this.postersGroup.remove(this.postersGroup.children[0]!);
    }
    for (const d of this.postersDisposables) d.dispose();
    this.postersDisposables = [];
    this.posterGroups.clear();
    this.posterResizeVisuals.clear();
    this.posterSpotLights = [];

    for (const poster of this.activePosters) {
      const { w, h, doorFit } = getPosterDimensions(poster);
      const sz = { w, h };
      const group = new THREE.Group();
      const { pos, rotY, rotX } = wallCoordsToWorld(poster.wall, poster.u, poster.y, 0.014);
      group.position.copy(pos);
      group.rotation.set(rotX ?? 0, rotY, 0);

      const artCanvas = document.createElement("canvas");
      drawPosterCanvas(artCanvas, poster, null, this.isMobile);
      const artTex = new THREE.CanvasTexture(artCanvas);
      configureSharpTexture(artTex, this.maxAniso);
      this.postersDisposables.push(artTex);

      if (poster.imageUrl) {
        loadImageOrAnimatedGif(
          poster.imageUrl,
          (src) => {
            if (this.disposed) return;
            drawPosterCanvas(artCanvas, poster, src, this.isMobile);
            artTex.needsUpdate = true;
          },
          { ownerKey: `poster:${poster.id}` },
        );
      }

      const pStyle = poster.posterStyle ?? (poster.framed ? "black-modern" : "frameless");
      const isSheet = pStyle === "poster-sheet";
      const isFrameless = pStyle === "frameless";
      const depth = isSheet ? 0.002 : isFrameless ? 0.006 : pStyle === "gold-ornate" ? 0.036 : 0.028;
      const framePad =
        isSheet || isFrameless
          ? 0
          : pStyle === "white-gallery"
            ? 0.068 * doorFit
            : pStyle === "gold-ornate"
              ? 0.056 * doorFit
              : 0.045 * doorFit;

      if (isSheet) {
        // FOLHA DE PÔSTER REALISTA: papel fino com cantos levemente levantados e fitinhas translúcidas nos 4 cantos!
        const sheetGeo = new THREE.PlaneGeometry(sz.w, sz.h, 10, 10);
        const posAttr = sheetGeo.attributes.position as THREE.BufferAttribute;
        for (let vi = 0; vi < posAttr.count; vi++) {
          const vx = posAttr.getX(vi) / Math.max(0.01, sz.w / 2);
          const vy = posAttr.getY(vi) / Math.max(0.01, sz.h / 2);
          const cornerCurl =
            vy < -0.45 && Math.abs(vx) > 0.45
              ? Math.pow((Math.abs(vx) - 0.45) * (-vy - 0.45), 1.35) * 0.022
              : 0;
          const gentleWave = Math.sin(vx * 2.2) * Math.cos(vy * 1.8) * 0.0025;
          posAttr.setZ(vi, 0.003 + cornerCurl + gentleWave);
        }
        sheetGeo.computeVertexNormals();
        const artMat = new THREE.MeshStandardMaterial({
          map: artTex,
          roughness: 0.34,
          metalness: 0.04,
          side: THREE.DoubleSide,
          emissive: poster.lit ? new THREE.Color(0xffffff) : new THREE.Color(0x000000),
          emissiveMap: poster.lit ? artTex : null,
          emissiveIntensity: poster.lit ? (this.isMobile ? 0.36 : 0.22) : 0,
        });
        const sheetMesh = new THREE.Mesh(sheetGeo, artMat);
        sheetMesh.castShadow = true;
        sheetMesh.userData.wallPosterId = poster.id;
        group.add(sheetMesh);
        this.postersDisposables.push(sheetGeo, artMat);

        // 4 fitinhas adesivas discretas prendendo os cantos da folha de pôster na parede
        const tapeMat = new THREE.MeshStandardMaterial({
          color: 0xfef9c3,
          transparent: true,
          opacity: 0.55,
          roughness: 0.5,
        });
        const tapeGeo = new THREE.PlaneGeometry(0.068, 0.024);
        for (const [tx, ty, trz] of [
          [-sz.w / 2 + 0.018, sz.h / 2 - 0.018, Math.PI / 4],
          [sz.w / 2 - 0.018, sz.h / 2 - 0.018, -Math.PI / 4],
          [-sz.w / 2 + 0.018, -sz.h / 2 + 0.018, -Math.PI / 4],
          [sz.w / 2 - 0.018, -sz.h / 2 + 0.018, Math.PI / 4],
        ] as const) {
          const tape = new THREE.Mesh(tapeGeo, tapeMat);
          tape.position.set(tx, ty, 0.008);
          tape.rotation.z = trz;
          tape.userData.wallPosterId = poster.id;
          group.add(tape);
        }
        this.postersDisposables.push(tapeGeo, tapeMat);
      } else {
        const frameColors: Record<string, { color: number; rough: number; metal: number }> = {
          frameless: { color: 0x101118, rough: 0.7, metal: 0.02 },
          "black-modern": { color: 0x171516, rough: 0.42, metal: 0.14 },
          "wood-classic": { color: 0x5c361c, rough: 0.55, metal: 0.05 },
          "gold-ornate": { color: 0xd4a938, rough: 0.24, metal: 0.85 },
          "silver-metal": { color: 0xcbd5e1, rough: 0.22, metal: 0.88 },
          "neon-rgb": { color: 0x111827, rough: 0.3, metal: 0.4 },
          "white-gallery": { color: 0xf1f5f9, rough: 0.42, metal: 0.04 },
        };
        const fc = frameColors[pStyle] ?? frameColors["black-modern"]!;

        // Moldura / suporte do pôster
        const backGeo = new THREE.BoxGeometry(sz.w + framePad * 2, sz.h + framePad * 2, depth);
        const frameMat = new THREE.MeshStandardMaterial({
          color: fc.color,
          roughness: fc.rough,
          metalness: fc.metal,
        });
        const frameMesh = new THREE.Mesh(backGeo, frameMat);
        frameMesh.position.z = depth / 2;
        frameMesh.castShadow = true;
        frameMesh.receiveShadow = true;
        frameMesh.userData.wallPosterId = poster.id;
        group.add(frameMesh);
        this.postersDisposables.push(backGeo, frameMat);

        if (pStyle === "gold-ornate" || pStyle === "white-gallery") {
          const innerMat = new THREE.MeshStandardMaterial({
            color: pStyle === "gold-ornate" ? 0x1c140a : 0xffffff,
            roughness: 0.5,
          });
          const innerGeo = new THREE.PlaneGeometry(sz.w + framePad * 0.9, sz.h + framePad * 0.9);
          const innerMesh = new THREE.Mesh(innerGeo, innerMat);
          innerMesh.position.z = depth + 0.0009;
          innerMesh.userData.wallPosterId = poster.id;
          group.add(innerMesh);
          this.postersDisposables.push(innerGeo, innerMat);
        }

        if (pStyle === "neon-rgb") {
          const neonEdgeGeo = new THREE.EdgesGeometry(
            new THREE.BoxGeometry(sz.w + framePad * 2 + 0.006, sz.h + framePad * 2 + 0.006, depth + 0.004),
          );
          const neonEdgeMat = new THREE.LineBasicMaterial({
            color: new THREE.Color(poster.lightColor || "#38bdf8"),
          });
          const neonLines = new THREE.LineSegments(neonEdgeGeo, neonEdgeMat);
          neonLines.position.z = depth / 2;
          group.add(neonLines);
          this.postersDisposables.push(neonEdgeGeo, neonEdgeMat);
        }

        // Arte frontal nítida
        const artGeo = new THREE.PlaneGeometry(sz.w, sz.h);
        const artMat = new THREE.MeshStandardMaterial({
          map: artTex,
          roughness: isFrameless ? 0.72 : 0.48,
          metalness: 0.02,
          emissive: poster.lit ? new THREE.Color(0xffffff) : new THREE.Color(0x000000),
          emissiveMap: poster.lit ? artTex : null,
          emissiveIntensity: poster.lit ? (this.isMobile ? 0.38 : 0.24) : 0,
        });
        const artMesh = new THREE.Mesh(artGeo, artMat);
        artMesh.position.z = depth + 0.002;
        artMesh.userData.wallPosterId = poster.id;
        group.add(artMesh);
        this.postersDisposables.push(artGeo, artMat);
      }

      // Alça VERDE CHAMATIVA que pisca ao chegar perto com o mouse!
      if (!this.readOnly) {
        const arm = Math.max(0.042, Math.min(0.082, Math.min(sz.w, sz.h) * 0.1));
        const th = 0.011;
        const cornerX = sz.w / 2 + framePad - 0.006;
        const cornerY = -(sz.h / 2 + framePad - 0.006);
        const lMat = new THREE.MeshBasicMaterial({
          color: 0x22ff66,
          transparent: true,
          opacity: 0,
        });
        const hBarGeo = new THREE.BoxGeometry(arm, th, 0.005);
        const hBar = new THREE.Mesh(hBarGeo, lMat);
        hBar.visible = false;
        hBar.position.set(cornerX - arm / 2, cornerY, depth + 0.012);
        hBar.userData.wallPosterId = poster.id;
        hBar.userData.wallPosterResizeId = poster.id;
        group.add(hBar);

        const vBarGeo = new THREE.BoxGeometry(th, arm, 0.005);
        const vBar = new THREE.Mesh(vBarGeo, lMat);
        vBar.visible = false;
        vBar.position.set(cornerX, cornerY + arm / 2, depth + 0.012);
        vBar.userData.wallPosterId = poster.id;
        vBar.userData.wallPosterResizeId = poster.id;
        group.add(vBar);
        this.posterResizeVisuals.set(poster.id, [hBar, vBar]);

        const hitSz = Math.max(0.09, arm * 1.9);
        const gripGeo = new THREE.BoxGeometry(hitSz, hitSz, 0.024);
        const gripMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false });
        const gripMesh = new THREE.Mesh(gripGeo, gripMat);
        gripMesh.position.set(cornerX - hitSz * 0.35, cornerY + hitSz * 0.35, depth + 0.014);
        gripMesh.userData.wallPosterId = poster.id;
        gripMesh.userData.wallPosterResizeId = poster.id;
        group.add(gripMesh);
        this.postersDisposables.push(lMat, hBarGeo, vBarGeo, gripGeo, gripMat);
      }

      if (poster.lit) {
        const lColor = new THREE.Color(poster.lightColor || "#ffb627");
        const haloGeo = new THREE.PlaneGeometry(
          sz.w + framePad * 2 + 0.06,
          sz.h + framePad * 2 + 0.06,
        );
        const haloMat = new THREE.MeshBasicMaterial({
          color: lColor,
          transparent: true,
          opacity: 0.42,
        });
        const halo = new THREE.Mesh(haloGeo, haloMat);
        halo.position.z = -0.001;
        halo.userData.wallPosterId = poster.id;
        group.add(halo);

        const barW = Math.min(sz.w * 0.72, 0.76);
        const barGeo = new THREE.BoxGeometry(barW, 0.022, 0.075);
        const barMat = new THREE.MeshStandardMaterial({
          color: 0x181a22,
          roughness: 0.35,
          metalness: 0.7,
        });
        const bar = new THREE.Mesh(barGeo, barMat);
        bar.position.set(0, sz.h / 2 + framePad + 0.042, 0.048);
        bar.userData.wallPosterId = poster.id;
        group.add(bar);

        const stripGeo = new THREE.BoxGeometry(barW - 0.04, 0.008, 0.014);
        const stripMat = new THREE.MeshBasicMaterial({ color: lColor });
        const strip = new THREE.Mesh(stripGeo, stripMat);
        strip.position.set(0, sz.h / 2 + framePad + 0.029, 0.072);
        strip.userData.wallPosterId = poster.id;
        group.add(strip);

        if (!this.isMobile) {
          const spotLight = new THREE.PointLight(lColor, 0.72, 1.45, 2.0);
          spotLight.position.set(0, sz.h * 0.25, 0.26);
          group.add(spotLight);
          this.posterSpotLights.push({
            zone: this.getWallZone(poster.wall),
            wall: poster.wall,
            light: spotLight,
            baseIntensity: 0.72,
          });
        }

        this.postersDisposables.push(haloGeo, haloMat, barGeo, barMat, stripGeo, stripMat);
      }

      this.postersGroup.add(group);
      this.posterGroups.set(poster.id, group);
    }
    this.applyLightingLevels();
  }

  private rebuildActionFigures() {
    while (this.figuresGroup.children.length > 0) {
      this.figuresGroup.remove(this.figuresGroup.children[0]!);
    }
    for (const d of this.figuresDisposables) d.dispose();
    this.figuresDisposables = [];
    this.figureRoots.clear();

    for (const fig of this.activeFigures) {
      const grp = buildActionFigureGroup(fig, this.figuresDisposables, this.maxAniso);
      this.figuresGroup.add(grp);
      this.figureRoots.set(fig.id, grp);
    }
  }

  private getStackUnderHeight(
    placement: RoomPlacement,
    dims: { w: number; h: number; d: number },
    ignoreUid?: string,
  ): number {
    if (!placement.flat || placement.stackLevel <= 0) return 0;
    const bc = placement.bookcase ?? 0;
    const halfX = footprintHalfX(dims, placement.rotY, true);
    let total = 0;
    for (const other of this.cases.values()) {
      if (other.uid === ignoreUid) continue;
      const p = other.item.placement;
      if ((p.bookcase ?? 0) !== bc || p.shelf !== placement.shelf || !p.flat) continue;
      if (p.stackLevel >= placement.stackLevel) continue;
      const otherHalfX = footprintHalfX(other.dims, p.rotY, true);
      if (Math.abs(p.x - placement.x) < Math.min(halfX, otherHalfX) * 0.95) {
        total += other.dims.d + 0.002;
      }
    }
    return total;
  }

  private refreshShelfTargets() {
    for (const obj of this.cases.values()) {
      if (this.draggingUid === obj.uid || this.inspectingUid === obj.uid) continue;
      const bc = this.getBookcase(obj.item.placement.bookcase ?? 0);
      const under = this.getStackUnderHeight(obj.item.placement, obj.dims, obj.uid);
      const tf = computeShelfTransform(obj.item.placement, obj.dims, bc, under);
      obj.targetPos.copy(tf.pos);
      obj.targetQuat.copy(tf.quat);
    }
  }

  private clampCameraPosition(pos: THREE.Vector3) {
    // Permite entrar na cabine do Elevador no final do corredor (parede esquerda em Z ≈ CORRIDOR_MID_Z)!
    const inElevDoorZ = Math.abs(pos.z - CORRIDOR_MID_Z) <= 0.64;
    const canEnterElev = inElevDoorZ && this.elevatorDoorOpen > 0.35;
    const minX = canEnterElev || this.camPos.x < -ROOM_HALF_W + 0.1 ? -ROOM_HALF_W - 1.48 : -ROOM_HALF_W + 0.45;
    pos.x = Math.max(minX, Math.min(ROOM_HALF_W - 0.45, pos.x));
    if (pos.x < -ROOM_HALF_W + 0.25) {
      // Dentro da cabine do elevador: limita Z às paredes internas da cabine!
      pos.z = Math.max(CORRIDOR_MID_Z - 0.62, Math.min(CORRIDOR_MID_Z + 0.62, pos.z));
      if (this.elevatorDoorOpen < 0.35 && pos.x > -ROOM_HALF_W - 0.32) {
        pos.x = -ROOM_HALF_W - 0.32;
      }
    } else {
      pos.z = Math.max(0.46, Math.min(CINEMA_END_Z - 1.35, pos.z));
    }
    pos.y = Math.max(0.38, Math.min(2.65, pos.y));

    // Parede entre Quarto (Z <= 6.20) e Corredor (Z >= 6.20) — só atravessa pelo vão da porta aberta!
    const inBedroomDoorX = Math.abs(pos.x - DOOR_CENTER_X) <= 0.46;
    const canCrossBedroomDoor = inBedroomDoorX && this.doorOpenAngle > 0.55;
    if (!canCrossBedroomDoor) {
      if (this.camPos.z <= CORRIDOR_START_Z && pos.z > CORRIDOR_START_Z - 0.42) {
        pos.z = CORRIDOR_START_Z - 0.42;
      } else if (this.camPos.z > CORRIDOR_START_Z && pos.z < CORRIDOR_START_Z + 0.42) {
        pos.z = CORRIDOR_START_Z + 0.42;
      }
    }

    // Parede entre Corredor (Z <= 8.45) e Sala de Cinema (Z >= 8.45) — só atravessa pela porta dupla aberta!
    const inCinemaDoorX = Math.abs(pos.x - CINEMA_DOOR_X) <= CINEMA_DOOR_HALF_W - 0.08;
    const canCrossCinemaDoor = inCinemaDoorX && this.cinemaDoorOpen > 0.45;
    if (!canCrossCinemaDoor) {
      if (this.camPos.z <= CORRIDOR_END_Z && pos.z > CORRIDOR_END_Z - 0.42) {
        pos.z = CORRIDOR_END_Z - 0.42;
      } else if (this.camPos.z > CORRIDOR_END_Z && pos.z < CORRIDOR_END_Z + 0.42) {
        pos.z = CORRIDOR_END_Z + 0.42;
      }
    }

    // Colisões com móveis/estantes só valem dentro do Quarto (Z < 6.0)!
    if (pos.z < CORRIDOR_START_Z - 0.1) {
      // Evita entrar dentro da mesa gamer no canto direito
      if (pos.x > ROOM_HALF_W - 1.38 && pos.z > 2.05 && pos.z < 4.65) {
        pos.x = ROOM_HALF_W - 1.38;
      }
      // Evita entrar dentro da cama no canto esquerdo-fundo
      if (pos.x < -2.15 && pos.z > 3.52) {
        const dx = -2.15 - pos.x;
        const dz = pos.z - 3.52;
        if (dx < dz) pos.x = -2.15;
        else pos.z = 3.52;
      }
      // Evita atravessar qualquer estante (inclusive as colocadas no meio do quarto!)
      for (const bc of this.bookcases) {
        const loc = worldToBookcaseLocal(bc, pos);
        const padW = bc.width / 2 + 0.34;
        const padD = BOOKCASE_D / 2 + 0.34;
        if (Math.abs(loc.localX) < padW && Math.abs(loc.localZ) < padD) {
          const pushX = padW - Math.abs(loc.localX);
          const pushZ = padD - Math.abs(loc.localZ);
          let nx = loc.localX;
          let nz = loc.localZ;
          if (pushZ <= pushX) {
            nz = loc.localZ >= 0 ? padD : -padD;
          } else {
            nx = loc.localX >= 0 ? padW : -padW;
          }
          const pushed = bookcaseLocalToWorld(bc, nx, pos.y, nz);
          pos.x = pushed.x;
          pos.z = pushed.z;
        }
      }
    }
  }

  /* ---------------- API pública chamada pelo React ---------------- */

  public setBookcases(bookcases: BookcaseUnit[]) {
    if (bookcases.length === 0) return;
    const prevSig = JSON.stringify(this.bookcases);
    const nextSig = JSON.stringify(bookcases);
    if (prevSig === nextSig) return;
    this.bookcases = bookcases.map((b) => ({ ...b }));
    this.rebuildBookcases();
    this.rebuildShelfStickers();
  }

  public syncActionFigures(figures: ActionFigureItem[]) {
    const prevSig = JSON.stringify(this.activeFigures);
    const nextSig = JSON.stringify(figures);
    if (prevSig === nextSig) return;
    this.activeFigures = figures;
    this.rebuildActionFigures();
  }

  public setPlacingBookcase(
    draft: { id?: number; width: number; shelfCount: number; rotY: number } | null,
  ) {
    if (!draft) {
      this.placingBookcaseDraft = null;
      this.bookcaseGhostGroup.visible = false;
      this.callbacks.onBookcaseCollisionFeedback?.(null);
      return;
    }
    const forward = new THREE.Vector3(0, 0, -1).applyEuler(new THREE.Euler(0, this.camYaw, 0));
    const startX = Math.max(-4.0, Math.min(4.0, this.camPos.x + forward.x * 2.1));
    const startZ = Math.max(0.5, Math.min(4.5, this.camPos.z + forward.z * 2.1));
    const check = checkBookcaseCollision(
      { id: draft.id, x: startX, z: startZ, rotY: draft.rotY, width: draft.width },
      this.bookcases,
      this.furnitureLayout,
    );
    this.placingBookcaseDraft = {
      ...draft,
      x: startX,
      z: startZ,
      blocked: check.blocked,
      reason: check.reason,
    };
    this.updateBookcaseGhostVisual();
    this.callbacks.onBookcaseCollisionFeedback?.(check.blocked ? (check.reason ?? "Local bloqueado") : null);
  }

  public rotatePlacingBookcase(deltaRad: number) {
    if (!this.placingBookcaseDraft) return;
    this.placingBookcaseDraft.rotY += deltaRad;
    const check = checkBookcaseCollision(
      {
        id: this.placingBookcaseDraft.id,
        x: this.placingBookcaseDraft.x,
        z: this.placingBookcaseDraft.z,
        rotY: this.placingBookcaseDraft.rotY,
        width: this.placingBookcaseDraft.width,
      },
      this.bookcases,
      this.furnitureLayout,
    );
    this.placingBookcaseDraft.blocked = check.blocked;
    this.placingBookcaseDraft.reason = check.reason;
    this.updateBookcaseGhostVisual();
    this.callbacks.onBookcaseCollisionFeedback?.(check.blocked ? (check.reason ?? "Local bloqueado") : null);
  }

  public setFurnitureLayout(layout: RoomFurnitureLayout) {
    this.furnitureLayout = layout;
    if (!this.furnitureGroups) return;
    for (const fid of ["bed", "nightstand", "desk", "chair", "wardrobe", "mirror", "rug"] as MovableFurnitureId[]) {
      const grp = this.furnitureGroups[fid];
      const pos = layout[fid];
      if (!grp || !pos) continue;
      grp.position.set(pos.x, FLOOR_Y, pos.z);
      grp.rotation.y = pos.rotY;
    }
    this.applyDeskWidth(layout.desk?.width ?? 2.08);
    if (!this.readingGuideBook) {
      this.snapGuideBookToDesk(true);
    }
  }

  private applyDeskWidth(width: number) {
    const w = Math.max(1.45, Math.min(3.2, width || 2.08));
    const ratio = w / 2.08;
    if (this.deskTopMesh) {
      this.deskTopMesh.scale.z = ratio;
    }
    for (const leg of this.deskLegMeshes) {
      const baseLz = Number(leg.userData.baseLz ?? 0.94);
      leg.position.z = Math.sign(baseLz) * Math.max(0.55, w / 2 - 0.1);
    }
    if (this.deskTowerGroup) {
      this.deskTowerGroup.position.z = Math.max(-0.2, w / 2 - 1.04);
    }
  }

  public setPlacingPosterMode(active: boolean) {
    this.placingPosterMode = active;
    if (!active && !this.pinnedWallGhost) {
      this.wallHighlightGroup.visible = false;
    }
  }

  /** Aplica estilos individuais de papel de parede por parede ("Só esta parede"!). */
  public setPerWallStyles(
    perWall?: Partial<
      Record<RoomWallId, { style: RoomWallStyleKey; customUrl?: string | null; color?: string }>
    >,
  ) {
    // Primeiro restaura todas as paredes sem override para o seu material padrão:
    // - Paredes do QUARTO voltam para o papel de parede global do quarto (wallMaterial / sideWallMaterial)
    // - Paredes do CORREDOR voltam para o material próprio do corredor (NUNCA afetadas por "Todas as paredes" do quarto!)
    for (const wm of this.wallMeshes) {
      if (wm.wall === "door") continue;
      const ov = perWall?.[wm.wall];
      if (!ov) {
        if (
          wm.wall.startsWith("corridor-") ||
          wm.wall.startsWith("cinema-") ||
          wm.wall.startsWith("ceiling-")
        ) {
          const origMat = this.corridorDefaultMaterials.get(wm.mesh);
          if (origMat) wm.mesh.material = origMat;
        } else {
          const isSide = wm.wall === "left" || wm.wall === "right";
          wm.mesh.material = isSide ? this.sideWallMaterial : this.wallMaterial;
        }
      }
    }
    if (!perWall) return;
    for (const [wKey, ov] of Object.entries(perWall) as Array<
      [RoomWallId, { style: RoomWallStyleKey; customUrl?: string | null; color?: string } | undefined]
    >) {
      if (!ov || wKey === "door") continue;
      let mat = this.wallMaterialsByWall.get(wKey);
      if (!mat) {
        mat = new THREE.MeshStandardMaterial({
          color: 0xffffff,
          roughness: 0.9,
          metalness: 0.02,
        });
        this.wallMaterialsByWall.set(wKey, mat);
      }
      for (const wm of this.wallMeshes) {
        if (wm.wall === wKey) wm.mesh.material = mat;
      }
      const applyLocalTex = (tex: THREE.Texture) => {
        const prev = this.perWallActiveTextures.get(wKey);
        this.perWallActiveTextures.set(wKey, tex);
        mat!.map = tex;
        mat!.color.setHex(0xffffff);
        mat!.needsUpdate = true;
        if (prev && prev !== tex) prev.dispose();
      };
      if (ov.style === "custom" && ov.customUrl) {
        let localWallTex: THREE.Texture | null = null;
        loadImageOrAnimatedGif(
          ov.customUrl,
          (src) => {
            if (this.disposed) return;
            if (!localWallTex) {
              const t = new THREE.Texture(src);
              t.colorSpace = THREE.SRGBColorSpace;
              t.wrapS = THREE.RepeatWrapping;
              t.wrapT = THREE.ClampToEdgeWrapping;
              t.minFilter = THREE.LinearMipmapLinearFilter;
              t.magFilter = THREE.LinearFilter;
              t.anisotropy = this.maxAniso;
              t.needsUpdate = true;
              localWallTex = t;
              applyLocalTex(t);
            } else {
              localWallTex.image = src;
              localWallTex.needsUpdate = true;
            }
          },
          { ownerKey: `perwall:${wKey}` },
        );
      } else {
        cancelAnimatedGifOwner(`perwall:${wKey}`);
        const { tex } = createRoomWallTexture(ov.style, this.maxAniso, ov.color || "#1b1c26");
        applyLocalTex(tex);
      }
    }
  }

  /** Atualiza o desenho/cor/foto do Edredom fofinho da cama em tempo real! */
  public setBedBlanketAppearance(
    style: BedBlanketStyleKey,
    color: string | null,
    imageUrl: string | null,
  ) {
    this.plushComforter?.updateAppearance(style, color, imageUrl);
  }

  /** Muda a cor da Cadeira Gamer 3D do quarto em tempo real! */
  public setChairColor(hex: string | null | undefined) {
    const fn = this.chairGroupRef?.userData.setChairColor as ((h: string) => void) | undefined;
    if (fn && hex) fn(hex);
  }

  /** Atualiza o tamanho (escala) do Tapete Fofinho do chão! */
  public setRugScale(scaleX: number, scaleZ: number) {
    const sx = Math.max(0.55, Math.min(2.2, scaleX || 1));
    const sz = Math.max(0.55, Math.min(2.2, scaleZ || 1));
    this.resizingRugNext = { scaleX: sx, scaleZ: sz };
    if (this.plushRug) {
      this.plushRug.root.scale.set(sx, 1, sz);
    }
  }

  /** Reconstrói os móveis extras comprados na Lojinha (modelos 3D arredondados e realistas)! */
  public syncShopFurniture(items: ShopFurnitureItem[]) {
    while (this.shopFurnitureGroup.children.length > 0) {
      this.shopFurnitureGroup.remove(this.shopFurnitureGroup.children[0]!);
    }
    for (const d of this.shopFurnitureDisposables) d.dispose();
    this.shopFurnitureDisposables = [];

    for (const item of items) {
      const built = buildShopFurniture3D(item.kind, this.maxAniso);
      built.group.position.set(item.x, FLOOR_Y, item.z);
      built.group.rotation.y = item.rotY;
      built.group.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.userData.shopFurnitureId = item.id;
        }
      });
      this.shopFurnitureDisposables.push(...built.disposables);
      this.shopFurnitureGroup.add(built.group);
    }
  }

  public setPlacingShopFurniture(
    draft: { kind: ShopFurnitureKind; movingId?: string; rotY: number } | null,
  ) {
    if (!draft) {
      this.placingShopFurnitureDraft = null;
      if (!this.placingBookcaseDraft && !this.placingFurnitureDraft) {
        this.bookcaseGhostGroup.visible = false;
      }
      return;
    }
    this.placingShopFurnitureDraft = {
      kind: draft.kind,
      movingId: draft.movingId,
      x: 0,
      z: 2.5,
      rotY: draft.rotY,
    };
    this.updateShopFurnitureGhostVisual();
  }

  public rotatePlacingShopFurniture(deltaRad: number) {
    if (!this.placingShopFurnitureDraft) return;
    this.placingShopFurnitureDraft.rotY += deltaRad;
    this.updateShopFurnitureGhostVisual();
  }

  private updateShopFurnitureGhostVisual() {
    const d = this.placingShopFurnitureDraft;
    if (!d) {
      if (!this.placingBookcaseDraft && !this.placingFurnitureDraft) {
        this.bookcaseGhostGroup.visible = false;
      }
      return;
    }
    const dims =
      d.kind === "sofa-gamer"
        ? { w: 1.56, h: 0.78, depth: 0.76 }
        : d.kind === "minifridge"
          ? { w: 0.56, h: 0.9, depth: 0.52 }
          : d.kind === "plant-monstera"
            ? { w: 0.55, h: 1.05, depth: 0.55 }
            : { w: 0.68, h: 1.65, depth: 0.62 };
    this.bookcaseGhostGroup.position.set(d.x, FLOOR_Y + dims.h / 2, d.z);
    this.bookcaseGhostGroup.rotation.y = d.rotY;
    this.bookcaseGhostGroup.scale.set(dims.w, dims.h, dims.depth / BOOKCASE_D);
    this.bookcaseGhostFillMat.color.setHex(0x22c55e);
    this.bookcaseGhostEdgeMat.color.setHex(0x34d399);
    this.bookcaseGhostGroup.visible = true;
  }

  public setPlacingFurniture(draft: { id: MovableFurnitureId; rotY: number } | null) {
    if (!draft) {
      this.placingFurnitureDraft = null;
      if (!this.placingBookcaseDraft) this.bookcaseGhostGroup.visible = false;
      this.callbacks.onFurnitureCollisionFeedback?.(null);
      return;
    }
    const curr = this.furnitureLayout[draft.id];
    const spec = FURNITURE_SPECS[draft.id];
    const check = checkRoomItemCollision(
      {
        kind: "furniture",
        furnitureId: draft.id,
        x: curr.x,
        z: curr.z,
        rotY: draft.rotY,
        hw: spec.hw,
        hd: spec.hd,
      },
      this.bookcases,
      this.furnitureLayout,
    );
    this.placingFurnitureDraft = {
      id: draft.id,
      x: curr.x,
      z: curr.z,
      rotY: draft.rotY,
      blocked: check.blocked,
      reason: check.reason,
    };
    this.updateFurnitureGhostVisual();
    this.callbacks.onFurnitureCollisionFeedback?.(
      check.blocked ? (check.reason ?? "Local bloqueado") : null,
    );
  }

  public rotatePlacingFurniture(deltaRad: number) {
    if (!this.placingFurnitureDraft) return;
    this.placingFurnitureDraft.rotY += deltaRad;
    const spec = FURNITURE_SPECS[this.placingFurnitureDraft.id];
    const check = checkRoomItemCollision(
      {
        kind: "furniture",
        furnitureId: this.placingFurnitureDraft.id,
        x: this.placingFurnitureDraft.x,
        z: this.placingFurnitureDraft.z,
        rotY: this.placingFurnitureDraft.rotY,
        hw: spec.hw,
        hd: spec.hd,
      },
      this.bookcases,
      this.furnitureLayout,
    );
    this.placingFurnitureDraft.blocked = check.blocked;
    this.placingFurnitureDraft.reason = check.reason;
    this.updateFurnitureGhostVisual();
    this.callbacks.onFurnitureCollisionFeedback?.(
      check.blocked ? (check.reason ?? "Local bloqueado") : null,
    );
  }

  private updateFurnitureGhostVisual() {
    const d = this.placingFurnitureDraft;
    if (!d) {
      if (!this.placingBookcaseDraft) this.bookcaseGhostGroup.visible = false;
      return;
    }
    const spec = FURNITURE_SPECS[d.id];
    const h =
      d.id === "wardrobe"
        ? 1.88
        : d.id === "mirror"
          ? 1.84
          : d.id === "chair"
            ? 1.2
            : d.id === "bed"
              ? 1.05
              : d.id === "desk"
                ? 1.2
                : 0.72;
    this.bookcaseGhostGroup.position.set(d.x, FLOOR_Y + h / 2, d.z);
    this.bookcaseGhostGroup.rotation.y = d.rotY;
    this.bookcaseGhostGroup.scale.set(spec.hw * 2, h, (spec.hd * 2) / BOOKCASE_D);
    const col = d.blocked ? 0xef4444 : 0x22c55e;
    this.bookcaseGhostFillMat.color.setHex(col);
    this.bookcaseGhostEdgeMat.color.setHex(d.blocked ? 0xf87171 : 0x34d399);
    this.bookcaseGhostGroup.visible = true;
  }

  public setRoomWallStyle(
    style: RoomWallStyleKey,
    customUrl: string | null,
    solidColor = "#1b1c26",
  ) {
    if (!this.wallMaterial || !this.sideWallMaterial) return;
    const applyTex = (tex: THREE.Texture) => {
      const prev = this.activeWallTex;
      this.activeWallTex = tex;
      this.wallMaterial.map = tex;
      this.wallMaterial.color.setHex(0xffffff);
      this.wallMaterial.needsUpdate = true;
      this.sideWallMaterial.map = tex;
      this.sideWallMaterial.color.setHex(0xf2effa);
      this.sideWallMaterial.needsUpdate = true;
      if (prev && prev !== tex) prev.dispose();
    };

    if (style === "custom" && customUrl) {
      let wallTex: THREE.Texture | null = null;
      loadImageOrAnimatedGif(
        customUrl,
        (src) => {
          if (this.disposed) return;
          if (!wallTex) {
            const t = new THREE.Texture(src);
            t.colorSpace = THREE.SRGBColorSpace;
            t.wrapS = THREE.RepeatWrapping;
            t.wrapT = THREE.ClampToEdgeWrapping;
            t.minFilter = THREE.LinearMipmapLinearFilter;
            t.magFilter = THREE.LinearFilter;
            t.anisotropy = this.maxAniso;
            t.needsUpdate = true;
            wallTex = t;
            applyTex(t);
          } else {
            wallTex.image = src;
            wallTex.needsUpdate = true;
          }
        },
        {
          ownerKey: "room-wall-main",
          onError: () => {
            const { tex } = createRoomWallTexture("dark-slate", this.maxAniso);
            applyTex(tex);
          },
        },
      );
      return;
    }

    cancelAnimatedGifOwner("room-wall-main");
    const { tex } = createRoomWallTexture(style, this.maxAniso, solidColor);
    applyTex(tex);
  }

  /** Atualiza o chão do Quarto 3D ao vivo (pré-prontos, cor lisa ou qualquer imagem HD do Google!). */
  public setRoomFloorStyle(
    style: RoomFloorStyleKey,
    customUrl: string | null,
    solidColor = "#2b1b11",
  ) {
    if (!this.floorMat) return;
    const applyTex = (tex: THREE.Texture, roughness = 0.56) => {
      const prev = this.activeFloorTex;
      this.activeFloorTex = tex;
      this.floorMat.map = tex;
      this.floorMat.roughness = roughness;
      this.floorMat.color.setHex(0xffffff);
      this.floorMat.needsUpdate = true;
      if (prev && prev !== tex) prev.dispose();
    };

    if (style === "custom" && customUrl) {
      let floorTex: THREE.Texture | null = null;
      loadImageOrAnimatedGif(
        customUrl,
        (src) => {
          if (this.disposed) return;
          if (!floorTex) {
            const t = new THREE.Texture(src);
            t.colorSpace = THREE.SRGBColorSpace;
            t.wrapS = THREE.ClampToEdgeWrapping;
            t.wrapT = THREE.ClampToEdgeWrapping;
            t.minFilter = THREE.LinearMipmapLinearFilter;
            t.magFilter = THREE.LinearFilter;
            t.anisotropy = this.maxAniso;
            t.needsUpdate = true;
            floorTex = t;
            applyTex(t, 0.5);
          } else {
            floorTex.image = src;
            floorTex.needsUpdate = true;
          }
        },
        {
          ownerKey: "room-floor-main",
          onError: () => {
            const { tex, roughness } = createRoomFloorTexture("wood-dark", this.maxAniso);
            applyTex(tex, roughness);
          },
        },
      );
      return;
    }

    cancelAnimatedGifOwner("room-floor-main");
    const { tex, roughness } = createRoomFloorTexture(style, this.maxAniso, solidColor);
    applyTex(tex, roughness);
  }

  /** Atualiza estilo de madeira/clean e cor personalizada do Guarda-Roupas 3D ao vivo! */
  public setWardrobeAppearance(style: BookcaseStyleKey, customColor: string | null) {
    if (!this.wardrobeGroup) return;
    for (const m of this.wardrobeDisposables) m.dispose();
    this.wardrobeDisposables = [];

    const baseMats = this.styleMats[style] ?? this.styleMats["dark-walnut"];
    let bodyMat: THREE.Material = baseMats.side;
    let trimMat: THREE.Material = baseMats.plank;
    let doorMat: THREE.Material;
    let handleMat: THREE.Material;

    if (customColor && /^#[0-9a-f]{3,8}$/i.test(customColor)) {
      const col = new THREE.Color(customColor);
      const trimCol = col.clone().lerp(new THREE.Color(0xffffff), 0.08);
      const doorCol = col.clone().multiplyScalar(0.86);
      bodyMat = new THREE.MeshStandardMaterial({ color: col, roughness: 0.44, metalness: 0.08 });
      trimMat = new THREE.MeshStandardMaterial({ color: trimCol, roughness: 0.42, metalness: 0.08 });
      doorMat = new THREE.MeshStandardMaterial({ color: doorCol, roughness: 0.46, metalness: 0.06 });
      const lum = col.r * 0.299 + col.g * 0.587 + col.b * 0.114;
      handleMat = new THREE.MeshStandardMaterial({
        color: lum > 0.62 ? 0x222530 : 0xe6bf68,
        roughness: 0.25,
        metalness: 0.85,
      });
      this.wardrobeDisposables.push(bodyMat, trimMat, doorMat, handleMat);
    } else {
      const isWhite = style === "gallery-white";
      const isMetal = style === "industrial" || style === "glass-vitrine";
      const doorHex =
        style === "gallery-white"
          ? 0xe8e4dc
          : style === "matte-black"
            ? 0x16171d
            : style === "light-oak"
              ? 0xa47448
              : style === "industrial"
                ? 0x272d38
                : style === "glass-vitrine"
                  ? 0x233042
                  : 0x2c180e;
      doorMat = new THREE.MeshStandardMaterial({
        color: doorHex,
        roughness: isMetal ? 0.34 : 0.48,
        metalness: isMetal ? 0.48 : 0.06,
      });
      handleMat = new THREE.MeshStandardMaterial({
        color: isWhite ? 0x252832 : isMetal ? 0xcbd5e1 : 0xe6bf68,
        roughness: 0.25,
        metalness: 0.85,
      });
      this.wardrobeDisposables.push(doorMat, handleMat);
    }

    this.wardrobeGroup.traverse((obj) => {
      if (!(obj instanceof THREE.Mesh)) return;
      const part = obj.userData.wardrobePart as string | undefined;
      if (part === "body") obj.material = bodyMat;
      else if (part === "trim") obj.material = trimMat;
      else if (part === "door") obj.material = doorMat;
      else if (part === "handle") obj.material = handleMat;
    });
  }

  /** Atualiza o estilo/cor/desenho (mantendo textura fofinha peluda!) do Tapete 3D ao vivo! */
  public setRugAppearance(style: RugStyleKey, color: string | null, imageUrl: string | null) {
    this.plushRug?.updateAppearance(style, color, imageUrl);
  }

  /** Exibe um balãozinho de conversa flutuante 3D acima da cabeça de um amigo ou do próprio avatar no espelho! */
  public showAvatarSpeechBubble(userId: string, text: string) {
    const remote = this.remoteAvatars.get(userId);
    if (remote) {
      remote.setSpeechBubble(text);
    }
    if (this.localMirrorAvatar && this.localMirrorPeer?.userId === userId) {
      this.localMirrorAvatar.setSpeechBubble(text);
      this.mirrorForceRender = true;
    }
  }

  /** Atualiza o anel verde pulsante de fala (Voz por Proximidade 3D) nos bonequinhos! */
  public setAvatarSpeakingIds(speakingIds: Set<string>) {
    for (const [uid, avatar] of this.remoteAvatars.entries()) {
      avatar.setSpeaking(speakingIds.has(uid));
    }
    if (this.localMirrorAvatar && this.localMirrorPeer) {
      this.localMirrorAvatar.setSpeaking(speakingIds.has(this.localMirrorPeer.userId));
    }
  }

  /** Senta no sofazão do Quarto do Cinema olhando pro Telão inteiro! */
  public sitInCinemaSeat(seatId: string) {
    const spec = this.cinemaComplex?.seats.get(seatId);
    if (!spec) return;
    this.seatedCinemaSeat = spec;
    this.desiredPos.set(spec.x, spec.eyeY, spec.z);
    this.desiredYaw = spec.yaw;
    this.desiredPitch = 0.11;
    this.callbacks.onSeatChange?.(spec);
  }

  public standUpFromCinemaSeat() {
    if (!this.seatedCinemaSeat) return;
    const prev = this.seatedCinemaSeat;
    this.seatedCinemaSeat = null;
    this.desiredPos.set(prev.x, prev.floorY + 1.56, Math.min(CINEMA_SCREEN_Z - 2.2, prev.z + 0.95));
    this.callbacks.onSeatChange?.(null);
  }

  /** Leva a câmera suavemente direto pra Sala de Cinema 3D (ou de volta pro Quarto)! */
  public goToCinemaRoom() {
    this.seatedCinemaSeat = null;
    this.callbacks.onSeatChange?.(null);
    this.cinemaDoorTargetOpen = true;
    this.cinemaDoorTimer = 6;
    this.camPos.set(0, 1.38, CORRIDOR_END_Z + 1.05);
    this.desiredPos.set(0, 1.38, CORRIDOR_END_Z + 1.05);
    this.camYaw = Math.PI;
    this.desiredYaw = Math.PI;
    this.camPitch = 0.02;
    this.desiredPitch = 0.02;
  }

  public goToBedroom() {
    this.seatedCinemaSeat = null;
    this.callbacks.onSeatChange?.(null);
    this.camPos.set(0, 1.24, 3.25);
    this.desiredPos.set(0, 1.24, 3.25);
    this.camYaw = 0;
    this.desiredYaw = 0;
    this.camPitch = -0.04;
    this.desiredPitch = -0.04;
  }

  public setCinemaDimmed(dimmed: boolean) {
    this.cinemaComplex?.setDimmed(dimmed);
  }

  public setCinemaVideoElement(videoEl: HTMLVideoElement | null) {
    this.cinemaComplex?.setScreenVideoElement(videoEl);
  }

  public setCinemaStandby(title: string, subtitle: string) {
    this.cinemaComplex?.setScreenStandby(title, subtitle);
  }

  public setCinemaYoutubeOverlayElement(el: HTMLElement | null) {
    this.cinemaYoutubeOverlayEl = el;
    if (el) {
      el.style.visibility = "hidden";
      el.style.opacity = "0";
    }
  }

  public setCinemaYoutubeState(active: boolean) {
    this.cinemaYoutubeActive = active;
    if (!active && this.cinemaYoutubeOverlayEl) {
      this.cinemaYoutubeOverlayEl.style.visibility = "hidden";
      this.cinemaYoutubeOverlayEl.style.opacity = "0";
    }
  }

  private updateCinemaYoutubeOverlay() {
    const el = this.cinemaYoutubeOverlayEl;
    const screen = this.cinemaComplex?.cinemaScreenMesh;
    if (!el || !screen) return;
    if (
      !this.cinemaYoutubeActive ||
      this.camPos.z < CORRIDOR_END_Z - 1.2 ||
      this.inspectingUid ||
      this.inspectingFigureId ||
      this.readingGuideBook
    ) {
      el.style.visibility = "hidden";
      el.style.opacity = "0";
      return;
    }

    const vw = this.renderer.domElement.clientWidth;
    const vh = this.renderer.domElement.clientHeight;
    if (vw < 10 || vh < 10) return;

    screen.updateWorldMatrix(true, false);
    const wm = screen.matrixWorld;
    const center = new THREE.Vector3(0, 0, 0).applyMatrix4(wm);
    const normal = new THREE.Vector3(0, 0, 1).transformDirection(wm).normalize();
    const toCam = this.camera.position.clone().sub(center);
    if (toCam.length() > 18 || toCam.dot(normal) <= 0.08) {
      el.style.visibility = "hidden";
      el.style.opacity = "0";
      return;
    }

    const hw = CINEMA_SCREEN_W / 2 - 0.04;
    const hh = CINEMA_SCREEN_H / 2 - 0.04;
    const localCorners = [
      new THREE.Vector3(-hw, hh, 0.008),
      new THREE.Vector3(hw, hh, 0.008),
      new THREE.Vector3(-hw, -hh, 0.008),
      new THREE.Vector3(hw, -hh, 0.008),
    ];

    const screenPts: Array<{ x: number; y: number }> = [];
    for (const lc of localCorners) {
      const worldPt = lc.applyMatrix4(wm);
      const viewPt = worldPt.clone().applyMatrix4(this.camera.matrixWorldInverse);
      if (viewPt.z >= -0.05) {
        el.style.visibility = "hidden";
        el.style.opacity = "0";
        return;
      }
      const ndc = worldPt.project(this.camera);
      screenPts.push({
        x: (ndc.x * 0.5 + 0.5) * vw,
        y: (-ndc.y * 0.5 + 0.5) * vh,
      });
    }

    const baseW = 960;
    const baseH = 448;
    const mat = computeMatrix3dFromQuad(
      baseW,
      baseH,
      screenPts[0]!,
      screenPts[1]!,
      screenPts[2]!,
      screenPts[3]!,
    );
    if (!mat) {
      el.style.visibility = "hidden";
      el.style.opacity = "0";
      return;
    }

    el.style.transform = mat;
    el.style.visibility = "visible";
    el.style.opacity = "1";
  }

  /** Atualiza tela acesa do celular 3D no criado-mudo (Spotify / Deezer)! */
  public setBedsideMusic(music: BedsideMusicState | null) {
    this.bedsidePhone?.updateScreen(music);
  }

  /** Foca a câmera suavemente no celular em pé no criado-mudo! */
  public focusBedsidePhone() {
    const ns = this.furnitureLayout.nightstand;
    const target = new THREE.Vector3(ns.x + 0.12, FLOOR_Y + 0.66, ns.z - 0.05);
    const camOffset = new THREE.Vector3(0, 0.22, -1.05).applyAxisAngle(
      new THREE.Vector3(0, 1, 0),
      ns.rotY,
    );
    this.desiredPos.set(target.x + camOffset.x, target.y + camOffset.y, target.z + camOffset.z);
    this.clampCameraPosition(this.desiredPos);
    const dx = target.x - this.desiredPos.x;
    const dy = target.y - this.desiredPos.y;
    const dz = target.z - this.desiredPos.z;
    this.desiredYaw = Math.atan2(-dx, -dz);
    this.desiredPitch = Math.atan2(dy, Math.hypot(dx, dz));
  }

  /** Registra o container HTML do YouTube para colar em perspectiva 3D exata na tela do monitor do PC! */
  public setPcYoutubeOverlayElement(el: HTMLElement | null) {
    this.pcYoutubeOverlayEl = el;
    if (el) {
      el.style.visibility = "hidden";
      el.style.opacity = "0";
    }
  }

  /** Abre ou fecha as 2 folhas articuladas da Janela 3D! */
  public setWindowOpen(open: boolean) {
    this.windowOpenTarget = open;
    if (this.windowMoonLight) {
      this.windowMoonLight.userData.baseIntensity = open ? 1.15 : 0.65;
      this.windowMoonLight.color.setHex(open && this.windowStreetViewActive ? 0xfff5e0 : 0x6c8cff);
      this.applyLightingLevels();
    }
  }

  /** Registra o container HTML do Street View para projetar em perspectiva 3D real dentro do vão da Janela! */
  public setWindowStreetViewOverlayElement(el: HTMLElement | null) {
    this.windowStreetViewOverlayEl = el;
    if (el) {
      el.style.visibility = "hidden";
      el.style.opacity = "0";
    }
  }

  public setWindowStreetViewActive(active: boolean) {
    this.windowStreetViewActive = active;
    // Quando o Street View 3D está ativo, as portinhas 3D sincronizadas aparecem no próprio overlay da janela
    // (evitando duplicação ou sobreposição atrás do iframe)
    if (this.windowLeftPivot) this.windowLeftPivot.visible = !active;
    if (this.windowRightPivot) this.windowRightPivot.visible = !active;
    if (this.windowMoonLight) {
      this.windowMoonLight.color.setHex(this.windowOpenTarget && active ? 0xfff5e0 : 0x6c8cff);
    }
    if (!active && this.windowStreetViewOverlayEl) {
      this.windowStreetViewOverlayEl.style.visibility = "hidden";
      this.windowStreetViewOverlayEl.style.opacity = "0";
    }
  }

  /** Aproxima suavemente a câmera da janela aberta pra olhar a rua e girar a vista! */
  public focusWindowView() {
    this.desiredPos.set(-ROOM_HALF_W + 1.32, 1.56, 2.85);
    this.clampCameraPosition(this.desiredPos);
    this.desiredYaw = Math.PI / 2; // olhando direto pra parede esquerda (-X, janela!)
    this.desiredPitch = -0.02;
  }

  private updateWindowStreetViewOverlay() {
    const el = this.windowStreetViewOverlayEl;
    if (!el || !this.windowStreetViewActive || !this.windowBackMesh) {
      if (el) {
        el.style.visibility = "hidden";
        el.style.opacity = "0";
      }
      return;
    }

    // Só aparece quando estamos dentro do quarto (ou espiando pelo olho mágico!) e não estamos inspecionando objeto na mão
    if (
      (!this.peepholeActive && this.currentZone !== "bedroom") ||
      this.inspectingUid ||
      this.inspectingFigureId ||
      this.readingGuideBook
    ) {
      el.style.visibility = "hidden";
      el.style.opacity = "0";
      return;
    }

    const vw = this.container.clientWidth || 1;
    const vh = this.container.clientHeight || 1;
    const mesh = this.windowBackMesh;
    mesh.updateMatrixWorld(true);
    const wm = mesh.matrixWorld;
    const center = new THREE.Vector3(0, 0, 0).applyMatrix4(wm);
    const normal = new THREE.Vector3(0, 0, 1).transformDirection(wm).normalize();
    const toCam = this.camera.position.clone().sub(center);
    if (toCam.length() > 14 || toCam.dot(normal) <= 0.08) {
      el.style.visibility = "hidden";
      el.style.opacity = "0";
      return;
    }

    const hw = 1.54 / 2;
    const hh = 1.2 / 2;
    const localCorners = [
      new THREE.Vector3(-hw, hh, 0.008),
      new THREE.Vector3(hw, hh, 0.008),
      new THREE.Vector3(-hw, -hh, 0.008),
      new THREE.Vector3(hw, -hh, 0.008),
    ];

    const screenPts: Array<{ x: number; y: number }> = [];
    for (const lc of localCorners) {
      const worldPt = lc.applyMatrix4(wm);
      const viewPt = worldPt.clone().applyMatrix4(this.camera.matrixWorldInverse);
      if (viewPt.z >= -0.05) {
        el.style.visibility = "hidden";
        el.style.opacity = "0";
        return;
      }
      const ndc = worldPt.project(this.camera);
      screenPts.push({
        x: (ndc.x * 0.5 + 0.5) * vw,
        y: (-ndc.y * 0.5 + 0.5) * vh,
      });
    }

    const baseW = 640;
    const baseH = 500;
    const mat = computeMatrix3dFromQuad(
      baseW,
      baseH,
      screenPts[0]!,
      screenPts[1]!,
      screenPts[2]!,
      screenPts[3]!,
    );
    if (!mat) {
      el.style.visibility = "hidden";
      el.style.opacity = "0";
      return;
    }

    el.style.transform = mat;
    el.style.visibility = "visible";
    el.style.opacity = "1";
  }

  public setPcYoutubeState(active: boolean) {
    this.pcYoutubeActive = active;
    if (!active && this.pcYoutubeOverlayEl) {
      this.pcYoutubeOverlayEl.style.visibility = "hidden";
      this.pcYoutubeOverlayEl.style.opacity = "0";
    }
  }

  private updatePcYoutubeOverlay() {
    const el = this.pcYoutubeOverlayEl;
    if (!el || !this.pcScreenMesh) return;
    if (
      !this.pcYoutubeActive ||
      this.inspectingUid ||
      this.inspectingFigureId ||
      this.readingGuideBook
    ) {
      el.style.visibility = "hidden";
      el.style.opacity = "0";
      return;
    }

    const vw = this.renderer.domElement.clientWidth;
    const vh = this.renderer.domElement.clientHeight;
    if (vw < 10 || vh < 10) return;

    this.pcScreenMesh.updateWorldMatrix(true, false);
    const wm = this.pcScreenMesh.matrixWorld;

    // Verifica se a câmera está na frente da tela (não olhando por trás do monitor!)
    const screenCenter = new THREE.Vector3(0, 0, 0).applyMatrix4(wm);
    const screenNormal = new THREE.Vector3(0, 0, 1)
      .transformDirection(wm)
      .normalize();
    const toCam = this.camera.position.clone().sub(screenCenter);
    const dist = toCam.length();
    if (dist > 11 || toCam.dot(screenNormal) <= 0.08) {
      el.style.visibility = "hidden";
      el.style.opacity = "0";
      return;
    }

    // 4 cantos locais da PlaneGeometry(1.06, 0.48)
    const hw = 0.525;
    const hh = 0.235;
    const localCorners = [
      new THREE.Vector3(-hw, hh, 0.002),
      new THREE.Vector3(hw, hh, 0.002),
      new THREE.Vector3(-hw, -hh, 0.002),
      new THREE.Vector3(hw, -hh, 0.002),
    ];

    const screenPts: Array<{ x: number; y: number }> = [];
    for (const lc of localCorners) {
      const worldPt = lc.applyMatrix4(wm);
      const viewPt = worldPt.clone().applyMatrix4(this.camera.matrixWorldInverse);
      if (viewPt.z >= -0.05) {
        el.style.visibility = "hidden";
        el.style.opacity = "0";
        return;
      }
      const ndc = worldPt.project(this.camera);
      screenPts.push({
        x: (ndc.x * 0.5 + 0.5) * vw,
        y: (-ndc.y * 0.5 + 0.5) * vh,
      });
    }

    const baseW = 640;
    const baseH = 290;
    const mat = computeMatrix3dFromQuad(
      baseW,
      baseH,
      screenPts[0]!,
      screenPts[1]!,
      screenPts[2]!,
      screenPts[3]!,
    );
    if (!mat) {
      el.style.visibility = "hidden";
      el.style.opacity = "0";
      return;
    }

    el.style.transform = mat;
    el.style.visibility = "visible";
    el.style.opacity = "1";
  }

  public triggerDoorOpen(seconds = 5.0) {
    this.doorTargetOpen = true;
    this.doorAutoCloseTimer = Math.max(this.doorAutoCloseTimer, seconds);
  }

  public focusDoor() {
    this.desiredPos.set(2.35, 1.32, 3.85);
    this.clampCameraPosition(this.desiredPos);
    const dx = 2.55 - this.desiredPos.x;
    const dy = 1.15 - this.desiredPos.y;
    const dz = ROOM_FRONT_Z - this.desiredPos.z;
    this.desiredYaw = Math.atan2(-dx, -dz);
    this.desiredPitch = Math.atan2(dy, Math.hypot(dx, dz));
  }

  /** Posiciona o amigo visitante POR TRÁS da porta (no corredor!) entrando pela porta aberta! */
  public enterFromDoorway() {
    this.triggerDoorOpen(5.2);
    const startZ = ROOM_FRONT_Z + 0.72;
    const endZ = ROOM_FRONT_Z - 1.5;
    this.camPos.set(DOOR_CENTER_X, 1.24, startZ);
    this.desiredPos.set(DOOR_CENTER_X, 1.24, startZ);
    this.camYaw = 0;
    this.desiredYaw = 0;
    this.camPitch = -0.04;
    this.desiredPitch = -0.04;
    this.doorEntryAnim = { t: 0, startZ, endZ };
    this.lastPoseEmitAt = 0;
  }

  public setPendingGift(
    gift: { id: string; boxColor: string; ribbonColor: string } | null,
  ) {
    this.activeGiftId = gift?.id ?? null;
    if (this.doorGiftNoticeMesh) {
      this.doorGiftNoticeMesh.visible = Boolean(gift) && !this.readOnly;
    }
    while (this.giftBehindDoorGroup.children.length > 0) {
      this.giftBehindDoorGroup.remove(this.giftBehindDoorGroup.children[0]!);
    }
    for (const d of this.giftDisposables) d.dispose();
    this.giftDisposables = [];
    this.giftGlowRing = null;
    this.giftLidPivot = null;

    if (!gift || this.readOnly) return;
    const built = buildGiftBox3D(gift.boxColor, gift.ribbonColor);
    built.root.position.set(DOOR_CENTER_X, FLOOR_Y, ROOM_FRONT_Z + 0.42);
    built.root.scale.setScalar(1.3);
    built.root.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.userData.giftBoxId = gift.id;
        this.giftDisposables.push(obj.geometry);
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const m of mats) this.giftDisposables.push(m);
      }
    });
    this.giftGlowRing = built.glowRing;
    this.giftLidPivot = built.lidPivot;
    this.giftBehindDoorGroup.add(built.root);
  }

  public syncWallShelves(shelves: WallShelfItem[]) {
    this.activeWallShelves = shelves;
    while (this.wallShelvesGroup.children.length > 0) {
      this.wallShelvesGroup.remove(this.wallShelvesGroup.children[0]!);
    }
    for (const d of this.wallShelvesDisposables) d.dispose();
    this.wallShelvesDisposables = [];
    this.wallShelfSurfaceMeshes = [];
    this.wallShelfGroups.clear();
    this.wallShelfLights = [];

    const bracketMat = new THREE.MeshStandardMaterial({
      color: 0x1b1e29,
      roughness: 0.35,
      metalness: 0.78,
    });
    this.wallShelvesDisposables.push(bracketMat);

    for (const sh of shelves) {
      const mats = this.styleMats[sh.style] ?? this.styleMats["dark-walnut"];
      const depth = 0.28;
      const thick = 0.036;
      const grp = new THREE.Group();
      const { pos, rotY } = wallCoordsToWorld(sh.wall, sh.u, sh.y, depth / 2 + 0.008);
      grp.position.copy(pos);
      grp.rotation.y = rotY;

      const plankGeo = new THREE.BoxGeometry(sh.width, thick, depth);
      const plank = new THREE.Mesh(plankGeo, mats.plank);
      plank.castShadow = true;
      plank.receiveShadow = true;
      plank.userData.wallShelfId = sh.id;
      plank.userData.figureSurface = "wall-shelf";
      this.wallShelfSurfaceMeshes.push(plank);
      this.wallShelvesDisposables.push(plankGeo);
      grp.add(plank);

      // Dois suportes metálicos discretos embaixo da prateleira avulsa
      const brGeo = new THREE.BoxGeometry(0.025, 0.11, 0.2);
      this.wallShelvesDisposables.push(brGeo);
      for (const sx of [-1, 1]) {
        const br = new THREE.Mesh(brGeo, bracketMat);
        br.position.set(sx * Math.max(0.18, sh.width / 2 - 0.16), -0.072, -0.025);
        br.userData.wallShelfId = sh.id;
        grp.add(br);
      }

      if (sh.lit) {
        // LED na parte de CIMA da prateleira avulsa iluminando para cima!
        const ledGeo = new THREE.BoxGeometry(Math.max(0.2, sh.width - 0.06), 0.009, 0.016);
        const curLedColor = this.ledBars[0]?.color.getHex() ?? 0xffb627;
        const ledMat = new THREE.MeshBasicMaterial({ color: curLedColor });
        const strip = new THREE.Mesh(ledGeo, ledMat);
        strip.position.set(0, thick / 2 + 0.0045, -depth / 2 + 0.024);
        this.wallShelvesDisposables.push(ledGeo, ledMat);
        grp.add(strip);
        if (!this.isMobile) {
          const upLight = new THREE.PointLight(curLedColor, 0.55, 1.45, 1.85);
          upLight.position.set(0, thick / 2 + 0.14, 0);
          grp.add(upLight);
          this.wallShelfLights.push({
            zone: this.getWallZone(sh.wall),
            wall: sh.wall,
            light: upLight,
            baseIntensity: 0.55,
          });
        }
      }

      this.wallShelfGroups.set(sh.id, grp);
      this.wallShelvesGroup.add(grp);
    }
    this.rebuildShelfLabels();
    this.rebuildShelfDividers();
    this.applyLightingLevels();
  }

  /** Mostra ou oculta o quadro fantasma verde flutuando na parede (ao escolher Quadro no menu circular). */
  public setWallPosterGhost(hit: { wall: RoomWallId; u: number; y: number } | null) {
    this.pinnedWallGhost = hit;
    if (!hit) {
      this.wallHighlightGroup.visible = false;
      return;
    }
    const { pos, rotY, rotX } = wallCoordsToWorld(hit.wall, hit.u, hit.y, 0.018);
    this.wallHighlightGroup.position.copy(pos);
    this.wallHighlightGroup.rotation.set(rotX ?? 0, rotY, 0);
    this.wallHighlightGroup.scale.setScalar(hit.wall === "door" ? 0.78 : 1);
    this.wallHighlightGroup.visible = true;
  }

  /** Coloca um adesivo recém-criado na mão do jogador pra carregar e colar onde quiser! */
  public setPendingSticker(sticker: ShelfSticker | null) {
    if (this.pendingStickerMesh) {
      this.scene.remove(this.pendingStickerMesh);
      this.pendingStickerMesh = null;
    }
    for (const d of this.pendingStickerDisposables) d.dispose();
    this.pendingStickerDisposables = [];

    if (!sticker) return;
    const { tex, refreshWithImage } = createStickerCanvasTexture(sticker, this.maxAniso);
    const mat = new THREE.MeshStandardMaterial({
      map: tex,
      transparent: true,
      alphaTest: 0.12,
      roughness: 0.35,
      metalness: 0.05,
      side: THREE.DoubleSide,
    });
    const sz = Math.max(0.16, Math.min(0.42, sticker.size || 0.28));
    this.pendingStickerSize = sz;
    const geo = new THREE.PlaneGeometry(sz, sz);
    const mesh = new THREE.Mesh(geo, mat);
    this.pendingStickerDisposables.push(tex, mat, geo);
    if (sticker.imageUrl) {
      loadImageOrAnimatedGif(
        sticker.imageUrl,
        (src) => {
          if (!this.disposed) refreshWithImage(src);
        },
        { ownerKey: "pending-sticker" },
      );
    } else {
      cancelAnimatedGifOwner("pending-sticker");
    }
    this.pendingStickerMesh = mesh;
    this.scene.add(mesh);
  }

  public syncShelfStickers(stickers: ShelfSticker[]) {
    this.activeStickers = stickers;
    this.rebuildShelfStickers();
  }

  public setGoalsPlaque(
    transform: GoalsPlaqueTransform,
    balance: number,
    isCreator: boolean,
    _visible = false,
  ) {
    this.goalsPlaqueTransform = transform;
    if (!this.goalsPlaque) return;
    // Plaquinha 3D de Metas & Lojinha oculta (agora Metas & Lojinha ficam dentro do PC!)
    this.goalsPlaque.root.visible = false;
    this.goalsPlaque.updateCoins(balance, isCreator);
  }

  /** Orienta um objeto/adesivo plano colado perfeitamente rente a QUALQUER superfície 3D (vertical ou horizontal)! */
  private placeStickerOnSurface(
    mesh: THREE.Object3D,
    pos: { x: number; y: number; z: number },
    normal: { x: number; y: number; z: number },
    rotZ: number,
  ) {
    const n = new THREE.Vector3(normal.x, normal.y, normal.z).normalize();
    if (n.lengthSq() < 0.001) n.set(0, 0, 1);
    const p = new THREE.Vector3(pos.x, pos.y, pos.z).addScaledVector(n, 0.007);
    mesh.position.copy(p);
    if (Math.abs(n.y) > 0.85) {
      mesh.up.set(0, 0, -1);
    } else {
      mesh.up.set(0, 1, 0);
    }
    mesh.lookAt(p.clone().add(n));
    mesh.up.set(0, 1, 0);
    if (rotZ) mesh.rotateZ(rotZ);
  }

  /** Molda/dobra os vértices de um adesivo sobre saliências e bordas reais da superfície 3D! */
  private conformStickerToSurface(mesh: THREE.Mesh, normal: { x: number; y: number; z: number }) {
    const geo = mesh.geometry as THREE.PlaneGeometry;
    const posAttr = geo.attributes.position as THREE.BufferAttribute;
    if (!posAttr || posAttr.count <= 4) return;
    mesh.updateMatrixWorld(true);
    const invMat = mesh.matrixWorld.clone().invert();
    const nVec = new THREE.Vector3(normal.x, normal.y, normal.z).normalize();
    const surfaceRoots: THREE.Object3D[] = [
      this.bookcasesGroup,
      this.wallShelvesGroup,
      this.furnitureGroups.desk,
      this.furnitureGroups.chair,
      this.furnitureGroups.wardrobe,
      this.furnitureGroups.bed,
      this.furnitureGroups.nightstand,
      this.furnitureGroups.mirror,
      ...this.wallMeshes.map((w) => w.mesh),
    ];
    const rc = new THREE.Raycaster();
    const vWorld = new THREE.Vector3();
    const dir = nVec.clone().negate();
    for (let i = 0; i < posAttr.count; i++) {
      vWorld.set(posAttr.getX(i), posAttr.getY(i), 0).applyMatrix4(mesh.matrixWorld);
      const origin = vWorld.clone().addScaledVector(nVec, 0.14);
      rc.set(origin, dir);
      rc.far = 0.34;
      const hits = rc.intersectObjects(surfaceRoots, true);
      const h = hits.find((hit) => {
        const obj = hit.object as THREE.Mesh;
        if (!obj.visible || obj.userData.mirrorGlass || obj.userData.pcMonitor) return false;
        const m = obj.material;
        if (!Array.isArray(m) && m && m.visible === false) return false;
        return true;
      });
      if (h) {
        const snapped = h.point.clone().addScaledVector(nVec, 0.005).applyMatrix4(invMat);
        posAttr.setXYZ(i, snapped.x, snapped.y, snapped.z);
      }
    }
    posAttr.needsUpdate = true;
    geo.computeVertexNormals();
  }

  private rebuildShelfStickers() {
    cancelAnimatedGifPrefix("sticker:");
    while (this.stickersGroup.children.length > 0) {
      this.stickersGroup.remove(this.stickersGroup.children[0]!);
    }
    for (const d of this.stickersDisposables) d.dispose();
    this.stickersDisposables = [];
    this.stickerMeshes.clear();
    this.stickerResizeVisuals.clear();

    for (const st of this.activeStickers) {
      const { tex, refreshWithImage } = createStickerCanvasTexture(st, this.maxAniso);
      const mat = new THREE.MeshStandardMaterial({
        map: tex,
        transparent: true,
        alphaTest: 0.12,
        roughness: 0.42,
        metalness: 0.04,
        side: THREE.DoubleSide,
        polygonOffset: true,
        polygonOffsetFactor: -2,
      });
      // Malha subdividida (8×8) para o adesivo se moldar e dobrar sobre saliências e bordas reais!
      const geo = new THREE.PlaneGeometry(st.size, st.size, 8, 8);
      const mesh = new THREE.Mesh(geo, mat);
      mesh.userData.shelfStickerId = st.id;
      this.stickersDisposables.push(tex, mat, geo);

      if (st.freePos && st.freeNormal) {
        this.placeStickerOnSurface(mesh, st.freePos, st.freeNormal, st.rotZ);
        this.conformStickerToSurface(mesh, st.freeNormal);
      } else if (st.wall) {
        const { pos, rotY } = wallCoordsToWorld(st.wall, st.u, st.y, 0.017);
        mesh.position.copy(pos);
        mesh.rotation.set(0, rotY, st.rotZ);
      } else {
        const bc = this.getBookcase(st.bookcase);
        let lx = 0;
        let lz = 0;
        let localRotY = 0;
        if (st.face === "left") {
          lx = -bc.width / 2 - 0.004;
          lz = Math.max(-BOOKCASE_D / 2 + 0.08, Math.min(BOOKCASE_D / 2 - 0.08, st.u * BOOKCASE_D));
          localRotY = -Math.PI / 2;
        } else if (st.face === "right") {
          lx = bc.width / 2 + 0.004;
          lz = Math.max(-BOOKCASE_D / 2 + 0.08, Math.min(BOOKCASE_D / 2 - 0.08, st.u * BOOKCASE_D));
          localRotY = Math.PI / 2;
        } else if (st.face === "front") {
          lx = Math.max(-bc.width / 2 + 0.12, Math.min(bc.width / 2 - 0.12, st.u * bc.width));
          lz = BOOKCASE_D / 2 + 0.005;
          localRotY = 0;
        } else {
          lx = Math.max(-bc.width / 2 + 0.15, Math.min(bc.width / 2 - 0.15, st.u * bc.width));
          lz = -BOOKCASE_D / 2 + 0.032;
          localRotY = 0;
        }
        const worldPos = bookcaseLocalToWorld(bc, lx, st.y, lz);
        mesh.position.copy(worldPos);
        mesh.rotation.set(0, bc.rotY + localRotY, st.rotZ);
      }
      if (!this.readOnly) {
        // Cantoneira L VERDE CHAMATIVA que pisca ao chegar perto com o mouse!
        const arm = Math.max(0.022, Math.min(0.075, st.size * 0.18));
        const th = Math.max(0.006, Math.min(0.012, arm * 0.18));
        const cx = st.size / 2 - 0.004;
        const cy = -st.size / 2 + 0.004;
        const lMat = new THREE.MeshBasicMaterial({
          color: 0x22ff66,
          transparent: true,
          opacity: 0,
        });
        const hGeo = new THREE.BoxGeometry(arm, th, 0.005);
        const hMesh = new THREE.Mesh(hGeo, lMat);
        hMesh.visible = false;
        hMesh.position.set(cx - arm / 2, cy, 0.008);
        hMesh.userData.shelfStickerId = st.id;
        hMesh.userData.shelfStickerResizeId = st.id;
        mesh.add(hMesh);

        const vGeo = new THREE.BoxGeometry(th, arm, 0.005);
        const vMesh = new THREE.Mesh(vGeo, lMat);
        vMesh.visible = false;
        vMesh.position.set(cx, cy + arm / 2, 0.008);
        vMesh.userData.shelfStickerId = st.id;
        vMesh.userData.shelfStickerResizeId = st.id;
        mesh.add(vMesh);
        this.stickerResizeVisuals.set(st.id, [hMesh, vMesh]);

        const hitSz = Math.max(0.055, Math.min(0.14, arm * 2.1));
        const gGeo = new THREE.BoxGeometry(hitSz, hitSz, 0.02);
        const gMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false });
        const gMesh = new THREE.Mesh(gGeo, gMat);
        gMesh.position.set(cx - hitSz * 0.35, cy + hitSz * 0.35, 0.01);
        gMesh.userData.shelfStickerId = st.id;
        gMesh.userData.shelfStickerResizeId = st.id;
        mesh.add(gMesh);
        this.stickersDisposables.push(lMat, hGeo, vGeo, gGeo, gMat);
      }
      this.stickerMeshes.set(st.id, mesh);
      this.stickersGroup.add(mesh);

      if (st.imageUrl) {
        loadImageOrAnimatedGif(
          st.imageUrl,
          (src) => {
            if (!this.disposed) refreshWithImage(src);
          },
          { ownerKey: `sticker:${st.id}` },
        );
      }
    }
  }

  /** Atualiza o avatar local (oculto da 1ª pessoa, visível apenas no Espelho 3D!). */
  public setLocalAvatarProfile(peer: RemoteRoomPeer | null) {
    this.localMirrorPeer = peer;
    this.mirrorForceRender = true;
    if (!peer) {
      if (this.localMirrorAvatar) {
        this.scene.remove(this.localMirrorAvatar.root);
        this.localMirrorAvatar.dispose();
        this.localMirrorAvatar = null;
      }
      return;
    }
    const synced: RemoteRoomPeer = {
      ...peer,
      x: this.camPos.x,
      y: this.camPos.y,
      z: this.camPos.z,
      yaw: this.camYaw,
      pitch: this.camPitch,
    };
    if (this.localMirrorAvatar) {
      this.localMirrorAvatar.updatePeer(synced);
    } else {
      const av = buildRemoteAvatar3D(synced, FLOOR_Y, { hideNametag: true, layer: 1 });
      this.localMirrorAvatar = av;
      this.scene.add(av.root);
    }
  }

  /** Posiciona a câmera na frente do Espelho 3D pra você se ver de corpo inteiro vestido! */
  public focusMirror() {
    const m = this.furnitureLayout.mirror;
    const fwd = new THREE.Vector3(0, 0, 1).applyAxisAngle(new THREE.Vector3(0, 1, 0), m.rotY);
    this.desiredPos.set(m.x + fwd.x * 1.9, 1.18, m.z + fwd.z * 1.9);
    this.clampCameraPosition(this.desiredPos);
    const dx = m.x - this.desiredPos.x;
    const dy = FLOOR_Y + 1.0 - this.desiredPos.y;
    const dz = m.z - this.desiredPos.z;
    this.desiredYaw = Math.atan2(-dx, -dz);
    this.desiredPitch = Math.atan2(dy, Math.hypot(dx, dz));
  }

  public setReadOnly(readOnly: boolean) {
    this.readOnly = readOnly;
    if (readOnly) {
      this.placingBookcaseDraft = null;
      this.placingFurnitureDraft = null;
      this.placingFigureMode = false;
      this.placingNewMode = false;
      this.bookcaseGhostGroup.visible = false;
      this.clearEditableHighlights();
    }
  }

  /** Controla separadamente se o usuário pode mover/carregar caixinhas (dono sempre sim; amigo só se autorizado!). */
  public setCanMoveCases(allowed: boolean) {
    this.canMoveCases = allowed;
    if (!allowed) {
      this.carryingUid = null;
      this.draggingUid = null;
      this.dragPlacement = null;
      this.placementCursor.visible = false;
    }
  }

  /** Ativa/desativa o modo "Carregar caixinha pelo quarto" (anda livremente com a caixinha na mão e coloca em qualquer superfície!). */
  public setCarryingCase(uid: string | null) {
    this.carryingUid = uid;
    if (uid) {
      this.inspectingUid = null;
      this.inspectingFigureId = null;
      this.readingGuideBook = false;
      const obj = this.cases.get(uid);
      this.carryFlat = obj?.item.placement.flat ?? false;
      this.carryRotY = 0;
      this.clearEditableHighlights();
    } else {
      this.placementCursor.visible = false;
      this.refreshShelfTargets();
    }
  }

  public rotateCarryingCase(deltaRad: number) {
    if (!this.carryingUid) return;
    this.carryRotY += deltaRad;
  }

  public toggleCarryingFlat() {
    if (!this.carryingUid) return;
    this.carryFlat = !this.carryFlat;
  }

  public syncRemotePeers(peers: RemoteRoomPeer[]) {
    const keepIds = new Set<string>();
    for (const peer of peers) {
      keepIds.add(peer.userId);
      const existing = this.remoteAvatars.get(peer.userId);
      if (existing) {
        existing.updatePeer(peer);
      } else {
        const avatar = buildRemoteAvatar3D(peer, FLOOR_Y);
        this.remoteAvatars.set(peer.userId, avatar);
        this.remotePeersGroup.add(avatar.root);
      }
    }
    for (const [uid, avatar] of this.remoteAvatars) {
      if (!keepIds.has(uid)) {
        this.remotePeersGroup.remove(avatar.root);
        avatar.dispose();
        this.remoteAvatars.delete(uid);
      }
    }
  }

  public setReadingGuideBook(open: boolean) {
    this.readingGuideBook = open;
    this.bookHandRotX = 0;
    this.bookHandRotY = 0;
    if (open) {
      this.inspectingUid = null;
      this.inspectingFigureId = null;
      this.clearEditableHighlights();
    }
  }

  public setGuideBookSpread(spreadIndex: number, flipDir?: 1 | -1) {
    if (!this.guideBook) return;
    this.guideBook.setSpread(spreadIndex);
    if (flipDir) this.guideBook.triggerPageFlip(flipDir);
  }

  public focusTourStep(
    step: {
      camPos: [number, number, number];
      lookAt: [number, number, number];
      beaconWorld?: [number, number, number];
    } | null,
  ) {
    if (!step) {
      this.tourBeaconWorld = null;
      this.tourBeaconGroup.visible = false;
      this.callbacks.onTourBeaconScreenPos?.(null);
      return;
    }
    this.desiredPos.set(step.camPos[0], step.camPos[1], step.camPos[2]);
    this.clampCameraPosition(this.desiredPos);
    const dx = step.lookAt[0] - this.desiredPos.x;
    const dy = step.lookAt[1] - this.desiredPos.y;
    const dz = step.lookAt[2] - this.desiredPos.z;
    const horiz = Math.hypot(dx, dz) || 0.001;
    this.desiredYaw = Math.atan2(-dx, -dz);
    this.desiredPitch = Math.max(-1.15, Math.min(1.15, Math.atan2(dy, horiz)));

    if (step.beaconWorld) {
      this.tourBeaconWorld = new THREE.Vector3(
        step.beaconWorld[0],
        step.beaconWorld[1],
        step.beaconWorld[2],
      );
      this.tourBeaconGroup.position.copy(this.tourBeaconWorld);
      this.tourBeaconGroup.visible = true;
    } else {
      this.tourBeaconWorld = null;
      this.tourBeaconGroup.visible = false;
      this.callbacks.onTourBeaconScreenPos?.(null);
    }
  }

  public getTourWorldAnchors() {
    const bc = this.bookcases[0] ?? defaultBookcaseUnit(0, DEFAULT_SHELF_COUNT);
    const shelfTopYs = getShelfTopYs(bc.shelfCount);
    const firstCase = [...this.cases.values()][0];
    const caseWorld = firstCase
      ? firstCase.targetPos.clone()
      : bookcaseLocalToWorld(bc, -0.5, (shelfTopYs[0] ?? 1.66) + 0.14, 0.06);
    const shelfPlankWorld = bookcaseLocalToWorld(
      bc,
      0.22,
      (shelfTopYs[1] ?? 1.12) - 0.01,
      BOOKCASE_D / 2,
    );
    const wallWorld = new THREE.Vector3(-2.6, 1.65, ROOM_BACK_Z + 0.04);

    // Posições reais do monitor, livro guia e cadeira (mesmo se o usuário já tiver movido!)
    const desk = this.furnitureLayout.desk;
    const monLocal = new THREE.Vector3(0.16, 1.16, -0.14).applyAxisAngle(
      new THREE.Vector3(0, 1, 0),
      desk.rotY,
    );
    const monitorWorld = new THREE.Vector3(desk.x + monLocal.x, FLOOR_Y + monLocal.y, desk.z + monLocal.z);
    const deskFrontDir = new THREE.Vector3(-1, 0, 0).applyAxisAngle(
      new THREE.Vector3(0, 1, 0),
      desk.rotY,
    );
    const bookRest = this.getDeskGuideBookRestTransform().pos;
    const chair = this.furnitureLayout.chair;
    const chairWorld = new THREE.Vector3(chair.x, FLOOR_Y + 0.78, chair.z);
    const ward = this.furnitureLayout.wardrobe;
    const wardrobeWorld = new THREE.Vector3(ward.x, FLOOR_Y + 1.12, ward.z);
    const wardFwd = new THREE.Vector3(0, 0, 1).applyAxisAngle(new THREE.Vector3(0, 1, 0), ward.rotY);
    const mir = this.furnitureLayout.mirror;
    const mirrorWorld = new THREE.Vector3(mir.x, FLOOR_Y + 1.05, mir.z);
    const mirFwd = new THREE.Vector3(0, 0, 1).applyAxisAngle(new THREE.Vector3(0, 1, 0), mir.rotY);
    const ns = this.furnitureLayout.nightstand;
    const phoneLocal = new THREE.Vector3(0.155, 0.64, -0.055).applyAxisAngle(
      new THREE.Vector3(0, 1, 0),
      ns.rotY,
    );
    const phoneWorld = new THREE.Vector3(ns.x + phoneLocal.x, FLOOR_Y + phoneLocal.y, ns.z + phoneLocal.z);
    const nsFwd = new THREE.Vector3(0, 0, -1).applyAxisAngle(new THREE.Vector3(0, 1, 0), ns.rotY);
    const rug = this.furnitureLayout.rug;
    const rugWorld = new THREE.Vector3(rug.x, FLOOR_Y + 0.06, rug.z);

    return {
      caseWorld: [caseWorld.x, caseWorld.y, caseWorld.z] as [number, number, number],
      shelfPlankWorld: [shelfPlankWorld.x, shelfPlankWorld.y, shelfPlankWorld.z] as [number, number, number],
      wallWorld: [wallWorld.x, wallWorld.y, wallWorld.z] as [number, number, number],
      monitorWorld: [monitorWorld.x, monitorWorld.y, monitorWorld.z] as [number, number, number],
      deskCamPos: [
        Math.max(-4.8, Math.min(4.8, desk.x + deskFrontDir.x * 1.48)),
        1.28,
        Math.max(0.4, Math.min(5.2, desk.z + deskFrontDir.z * 1.48)),
      ] as [number, number, number],
      phoneWorld: [phoneWorld.x, phoneWorld.y, phoneWorld.z] as [number, number, number],
      phoneCamPos: [
        Math.max(-4.8, Math.min(4.8, phoneWorld.x + nsFwd.x * 1.25)),
        1.05,
        Math.max(0.5, Math.min(5.4, phoneWorld.z + nsFwd.z * 1.25)),
      ] as [number, number, number],
      rugWorld: [rugWorld.x, rugWorld.y, rugWorld.z] as [number, number, number],
      rugCamPos: [
        Math.max(-4.4, Math.min(4.4, rug.x)),
        1.78,
        Math.max(0.8, Math.min(5.2, rug.z + 1.85)),
      ] as [number, number, number],
      bookWorld: [bookRest.x, bookRest.y + 0.06, bookRest.z] as [number, number, number],
      chairWorld: [chairWorld.x, chairWorld.y, chairWorld.z] as [number, number, number],
      chairCamPos: [
        Math.max(-4.6, Math.min(4.6, chair.x - 1.65)),
        1.32,
        Math.max(0.6, Math.min(5.1, chair.z - 0.85)),
      ] as [number, number, number],
      wardrobeWorld: [wardrobeWorld.x, wardrobeWorld.y, wardrobeWorld.z] as [number, number, number],
      wardrobeCamPos: [
        Math.max(-4.8, Math.min(4.8, ward.x + wardFwd.x * 1.75)),
        1.28,
        Math.max(0.5, Math.min(5.2, ward.z + wardFwd.z * 1.75)),
      ] as [number, number, number],
      mirrorWorld: [mirrorWorld.x, mirrorWorld.y, mirrorWorld.z] as [number, number, number],
      mirrorCamPos: [
        Math.max(-4.8, Math.min(4.8, mir.x + mirFwd.x * 1.9)),
        1.2,
        Math.max(0.5, Math.min(5.2, mir.z + mirFwd.z * 1.9)),
      ] as [number, number, number],
      doorWorld: [DOOR_CENTER_X, 1.25, ROOM_FRONT_Z - 0.06] as [number, number, number],
      doorCamPos: [DOOR_CENTER_X - 0.2, 1.32, ROOM_FRONT_Z - 2.35] as [number, number, number],
      cinemaScreenWorld: [0, FLOOR_Y + 2.02, CINEMA_SCREEN_Z] as [number, number, number],
      cinemaCamPos: [0, 1.48, 10.6] as [number, number, number],
    };
  }

  public setPlacingFigure(
    active: boolean,
    previewFigure?: Omit<ActionFigureItem, "x" | "y" | "z" | "rotY"> | null,
    movingId?: string | null,
  ) {
    this.placingFigureMode = active;
    this.carryingFigureMovingId = active ? (movingId ?? null) : null;
    if (this.carryingFigureGroup) {
      this.scene.remove(this.carryingFigureGroup);
      this.carryingFigureGroup = null;
    }
    for (const d of this.carryingFigureDisposables) d.dispose();
    this.carryingFigureDisposables = [];

    if (!active) {
      this.placementCursor.visible = false;
      for (const grp of this.figureRoots.values()) grp.visible = true;
      return;
    }
    // Se estamos movendo um Action Figure existente, carrega o próprio figure na mão enquanto anda!
    if (movingId && this.figureRoots.has(movingId)) {
      for (const [id, grp] of this.figureRoots) {
        grp.visible = id === movingId || true;
      }
      return;
    }
    if (previewFigure) {
      const dummy: ActionFigureItem = {
        ...previewFigure,
        x: 0,
        y: 0,
        z: 0,
        rotY: 0,
      };
      this.carryingFigureGroup = buildActionFigureGroup(
        dummy,
        this.carryingFigureDisposables,
        this.maxAniso,
      );
      this.scene.add(this.carryingFigureGroup);
    }
  }

  private updateBookcaseGhostVisual() {
    const d = this.placingBookcaseDraft;
    if (!d) {
      this.bookcaseGhostGroup.visible = false;
      return;
    }
    const h = getBookcaseHeight(d.shelfCount);
    this.bookcaseGhostGroup.position.set(d.x, FLOOR_Y + h / 2, d.z);
    this.bookcaseGhostGroup.rotation.y = d.rotY;
    this.bookcaseGhostGroup.scale.set(d.width, h, 1);
    const col = d.blocked ? 0xef4444 : 0x22c55e;
    this.bookcaseGhostFillMat.color.setHex(col);
    this.bookcaseGhostEdgeMat.color.setHex(d.blocked ? 0xf87171 : 0x34d399);
    this.bookcaseGhostGroup.visible = true;
  }

  public syncItems(items: SceneItemData[]) {
    const nextUids = new Set(items.map((i) => i.uid));

    for (const [uid, obj] of this.cases) {
      if (!nextUids.has(uid)) {
        this.scene.remove(obj.root);
        obj.disposables.forEach((d) => d.dispose());
        this.cases.delete(uid);
        if (this.inspectingUid === uid) this.inspectingUid = null;
        if (this.draggingUid === uid) {
          this.draggingUid = null;
          this.dragPlacement = null;
        }
      }
    }

    const newlyCreated: CaseObject[] = [];
    for (const item of items) {
      let obj = this.cases.get(item.uid);
      const needsRebuild =
        !obj ||
        obj.item.spec.key !== item.spec.key ||
        obj.item.coverUrl !== item.coverUrl ||
        obj.item.backCoverUrl !== item.backCoverUrl ||
        obj.item.title !== item.title ||
        (obj.item.discCount ?? 1) !== (item.discCount ?? 1) ||
        JSON.stringify(obj.item.discArtUrls ?? []) !== JSON.stringify(item.discArtUrls ?? []);

      if (needsRebuild) {
        if (obj) {
          this.scene.remove(obj.root);
          obj.disposables.forEach((d) => d.dispose());
        }
        obj = buildCaseObject(item, this.maxAniso, this.isMobile);
        this.scene.add(obj.root);
        this.cases.set(item.uid, obj);
        newlyCreated.push(obj);
      } else if (obj) {
        obj.item = item;
      }
    }

    this.refreshShelfTargets();
    for (const obj of newlyCreated) {
      obj.root.position.copy(obj.targetPos);
      obj.root.quaternion.copy(obj.targetQuat);
    }
  }

  public setLed(ledKey: RoomLedKey, enabled: boolean) {
    this.currentLedKey = ledKey;
    this.currentLedOn = enabled;
    const spec = ROOM_LEDS.find((l) => l.key === ledKey) ?? ROOM_LEDS[0]!;
    const globalColor = new THREE.Color(spec.hex);
    const offColor = new THREE.Color(0x2a1f1a);
    const bcColorMap = new Map<number, THREE.Color>();
    for (const bc of this.bookcases) {
      bcColorMap.set(bc.id, bc.ledColor ? new THREE.Color(bc.ledColor) : globalColor);
    }
    if (this.ledBookcaseEntries.length > 0) {
      for (const entry of this.ledBookcaseEntries) {
        const bc = this.getBookcase(entry.bookcaseId);
        const bcLedOn = bc.ledOn ?? enabled;
        const col = bcColorMap.get(entry.bookcaseId) ?? globalColor;
        entry.mat.color.copy(bcLedOn ? col : offColor);
        for (const l of entry.lights) l.color.copy(col);
      }
    } else {
      for (const mat of this.ledBars) {
        mat.color.copy(enabled ? globalColor : offColor);
      }
      for (const light of this.ledLights) {
        light.color.copy(globalColor);
      }
    }
    this.roomWallGlow.color.copy(bcColorMap.get(this.bookcases[0]?.id ?? 0) ?? globalColor);
    if (this.placementCursor) {
      (this.placementCursor.material as THREE.MeshBasicMaterial).color.copy(globalColor);
    }
    this.applyLightingLevels();
  }

  public setRoomLighting(roomBrightness: number, ledBrightness: number, roomLightColor?: string) {
    this.roomBrightness = Math.max(0, Math.min(100, roomBrightness));
    this.ledBrightness = Math.max(0, Math.min(100, ledBrightness));
    if (roomLightColor) {
      this.roomLightColor = roomLightColor;
    }
    this.applyLightingLevels();
  }

  public setCorridorLighting(brightnessPct: number, colorHex?: string) {
    this.corridorBrightness = Math.max(0, Math.min(100, brightnessPct));
    this.cinemaComplex?.setCorridorLight(this.corridorBrightness, colorHex);
    this.applyLightingLevels();
  }

  public setCinemaLighting(brightnessPct: number, colorHex?: string) {
    this.cinemaBrightness = Math.max(0, Math.min(100, brightnessPct));
    this.cinemaComplex?.setCinemaLight(this.cinemaBrightness, colorHex);
    this.applyLightingLevels();
  }

  public setCorridorVisitorLocked(locked: boolean) {
    this.corridorVisitorLocked = locked;
    if (locked) {
      this.bedroomUnlockedByHost = false;
      this.doorTargetOpen = false;
      this.cinemaDoorTargetOpen = false;
    }
  }

  public unlockVisitorBedroomDoor() {
    this.bedroomUnlockedByHost = true;
    this.doorTargetOpen = true;
    this.doorAutoCloseTimer = 14;
    if (this.peepholeActive) {
      this.setPeepholeMode(false);
    }
  }

  /** Posiciona o jogador DENTRO do elevador chegando no corredor e desliza as portas pra abrir! */
  public startInsideElevator(floorLabel = "T  ●") {
    this.elevatorRiding = false;
    this.camPos.set(-ROOM_HALF_W - 1.05, 1.28, CORRIDOR_MID_Z);
    this.desiredPos.copy(this.camPos);
    this.camYaw = -Math.PI / 2; // olhando pra +X (saída do elevador pro corredor!)
    this.desiredYaw = -Math.PI / 2;
    this.camPitch = -0.02;
    this.desiredPitch = -0.02;
    this.currentZone = "corridor";
    this.elevatorDoorOpen = 0;
    this.elevatorDoorTargetOpen = false;
    this.cinemaComplex?.setElevatorOpenAmount(0);
    this.cinemaComplex?.setElevatorDisplayText(floorLabel);
    this.applyLightingLevels();
    window.setTimeout(() => {
      if (this.disposed) return;
      this.playElevatorArrivalChime();
      this.elevatorDoorTargetOpen = true;
      this.elevatorDoorTimer = 8;
    }, 420);
  }

  /** Campainha metálica clássica de elevador ("Ding-Dong!" em dois tons com harmônicos de sino!). */
  private playElevatorArrivalChime(existingCtx?: AudioContext, startAt?: number) {
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = existingCtx ?? new AudioCtx();
      const t0 = startAt ?? ctx.currentTime + 0.02;

      const strikeBell = (freq: number, at: number, vol: number, dur: number) => {
        const partials: Array<[number, number]> = [
          [1, vol],
          [2.0, vol * 0.34],
          [2.76, vol * 0.16],
        ];
        for (const [mult, amp] of partials) {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = "sine";
          osc.frequency.setValueAtTime(freq * mult, at);
          gain.gain.setValueAtTime(0.0001, at);
          gain.gain.linearRampToValueAtTime(amp, at + 0.008);
          gain.gain.exponentialRampToValueAtTime(0.0001, at + dur / Math.sqrt(mult));
          osc.connect(gain).connect(ctx.destination);
          osc.start(at);
          osc.stop(at + dur + 0.05);
        }
      };

      // Clássico "Ding-Dong" de elevador (Si5 -> Sol#5 / Mi5)
      strikeBell(987.77, t0, 0.095, 1.05);
      strikeBell(783.99, t0 + 0.27, 0.088, 1.35);

      if (!existingCtx) {
        window.setTimeout(() => {
          void ctx.close().catch(() => {});
        }, 2000);
      }
    } catch {
      // ignora se áudio bloqueado
    }
  }

  /** Fecha as portas do elevador, toca musiquinha clássica de elevador (Bossa Nova), sobe os andares, toca o "Ding-Dong!" e chama onArrive! */
  public playElevatorRide(destLabel: string, onArrive: () => void) {
    if (this.elevatorRiding) return;
    this.elevatorRiding = true;
    this.elevatorDoorTargetOpen = false;
    this.elevatorDoorTimer = 0;
    // Garante que o jogador está centralizado dentro da cabine olhando pra porta
    this.desiredPos.set(-ROOM_HALF_W - 1.05, 1.28, CORRIDOR_MID_Z);
    this.desiredYaw = -Math.PI / 2;
    this.desiredPitch = 0;

    // Música típica de elevador (Bossa Nova suave em piano elétrico + baixo + motor discreto + campainha "Ding-Dong!")
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        const ctx = new AudioCtx();
        const now = ctx.currentTime;

        // 1) Motor suave do elevador (sobe e freia antes da chegada)
        const hum = ctx.createOscillator();
        const humGain = ctx.createGain();
        hum.type = "sine";
        hum.frequency.setValueAtTime(56, now + 0.3);
        hum.frequency.linearRampToValueAtTime(76, now + 1.2);
        hum.frequency.setValueAtTime(76, now + 4.1);
        hum.frequency.linearRampToValueAtTime(54, now + 4.75);
        humGain.gain.setValueAtTime(0.0001, now);
        humGain.gain.linearRampToValueAtTime(0.026, now + 0.7);
        humGain.gain.setValueAtTime(0.026, now + 4.1);
        humGain.gain.linearRampToValueAtTime(0.0001, now + 4.8);
        hum.connect(humGain).connect(ctx.destination);
        hum.start(now + 0.25);
        hum.stop(now + 4.85);

        // 2) Musiquinha de elevador (Bossa Nova / Muzak suave em Rhodes + baixo!)
        const musicBus = ctx.createGain();
        const musicFilter = ctx.createBiquadFilter();
        musicFilter.type = "lowpass";
        musicFilter.frequency.setValueAtTime(1650, now);
        musicBus.gain.setValueAtTime(0.0001, now);
        musicBus.gain.linearRampToValueAtTime(0.85, now + 0.45);
        musicBus.gain.setValueAtTime(0.85, now + 4.15);
        musicBus.gain.linearRampToValueAtTime(0.0001, now + 4.75);
        musicBus.connect(musicFilter).connect(ctx.destination);

        const playRhodesNote = (freq: number, start: number, dur: number, vol: number) => {
          const osc = ctx.createOscillator();
          const osc2 = ctx.createOscillator();
          const g = ctx.createGain();
          osc.type = "triangle";
          osc2.type = "sine";
          osc.frequency.setValueAtTime(freq, start);
          osc2.frequency.setValueAtTime(freq * 2, start);
          g.gain.setValueAtTime(0.0001, start);
          g.gain.linearRampToValueAtTime(vol, start + 0.015);
          g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
          const g2 = ctx.createGain();
          g2.gain.setValueAtTime(0.22, start);
          osc.connect(g);
          osc2.connect(g2).connect(g);
          g.connect(musicBus);
          osc.start(start);
          osc2.start(start);
          osc.stop(start + dur + 0.04);
          osc2.stop(start + dur + 0.04);
        };

        // Progressão clássica de Bossa Nova de elevador: Fmaj7 -> G7 -> Em7 -> A7 -> Dm7 -> G13 -> Cmaj7
        const beat = 0.28;
        const chords: Array<{ t: number; bass: number; notes: number[]; melody?: number }> = [
          { t: 0.35, bass: 174.61, notes: [349.23, 440.0, 523.25, 659.25], melody: 783.99 },
          { t: 0.35 + beat * 1.5, bass: 174.61, notes: [349.23, 440.0, 523.25, 659.25], melody: 659.25 },
          { t: 0.35 + beat * 3.0, bass: 196.0, notes: [392.0, 493.88, 587.33, 698.46], melody: 783.99 },
          { t: 0.35 + beat * 4.5, bass: 196.0, notes: [392.0, 493.88, 587.33, 698.46], melody: 880.0 },
          { t: 0.35 + beat * 6.0, bass: 164.81, notes: [329.63, 392.0, 493.88, 587.33], melody: 783.99 },
          { t: 0.35 + beat * 7.5, bass: 164.81, notes: [329.63, 392.0, 493.88, 587.33], melody: 659.25 },
          { t: 0.35 + beat * 9.0, bass: 146.83, notes: [293.66, 349.23, 440.0, 523.25], melody: 587.33 },
          { t: 0.35 + beat * 10.5, bass: 196.0, notes: [349.23, 440.0, 493.88, 659.25], melody: 659.25 },
          { t: 0.35 + beat * 12.0, bass: 130.81, notes: [261.63, 329.63, 392.0, 493.88], melody: 523.25 },
          { t: 0.35 + beat * 13.5, bass: 130.81, notes: [329.63, 392.0, 493.88, 659.25], melody: 659.25 },
        ];
        for (const ch of chords) {
          playRhodesNote(ch.bass, now + ch.t, beat * 1.4, 0.042);
          for (const n of ch.notes) {
            playRhodesNote(n, now + ch.t, beat * 1.25, 0.017);
          }
          if (ch.melody) {
            playRhodesNote(ch.melody, now + ch.t + 0.06, beat * 1.15, 0.028);
          }
        }

        // 3) Campainha clássica de elevador ("Ding-Dong!") na chegada!
        this.playElevatorArrivalChime(ctx, now + 4.82);

        window.setTimeout(() => {
          void ctx.close().catch(() => {});
        }, 6800);
      }
    } catch {
      // ignora se áudio bloqueado
    }

    const steps = ["T ▲", "1 ▲", "2 ▲", "3 ▲", "4 ▲", "5 ▲", destLabel.slice(0, 8).toUpperCase()];
    steps.forEach((lbl, idx) => {
      window.setTimeout(() => {
        if (!this.disposed) this.cinemaComplex?.setElevatorDisplayText(lbl);
      }, 450 + idx * 660);
    });

    window.setTimeout(() => {
      if (this.disposed) return;
      this.elevatorRiding = false;
      onArrive();
    }, 5550);
  }

  /** Ativa ou sai do modo Olho Mágico (espia dentro do quarto com lente grande-angular limitada!). */
  public setPeepholeMode(active: boolean) {
    if (active === this.peepholeActive) return;
    if (active) {
      this.prePeepholePose = {
        pos: this.camPos.clone(),
        yaw: this.camYaw,
        pitch: this.camPitch,
      };
      this.peepholeActive = true;
      this.camPos.set(DOOR_CENTER_X, FLOOR_Y + 1.48, ROOM_FRONT_Z - 0.14);
      this.desiredPos.copy(this.camPos);
      this.camYaw = 0;
      this.desiredYaw = 0;
      this.camPitch = -0.05;
      this.desiredPitch = -0.05;
      this.camera.fov = 106; // Efeito olho mágico (grande-angular convexa!)
      this.camera.updateProjectionMatrix();
      this.applyLightingLevels();
      this.callbacks.onPeepholeChange?.(true);
    } else {
      this.peepholeActive = false;
      this.camera.fov = 52;
      this.camera.updateProjectionMatrix();
      if (this.prePeepholePose) {
        this.camPos.copy(this.prePeepholePose.pos);
        this.desiredPos.copy(this.prePeepholePose.pos);
        this.camYaw = this.prePeepholePose.yaw;
        this.desiredYaw = this.prePeepholePose.yaw;
        this.camPitch = this.prePeepholePose.pitch;
        this.desiredPitch = this.prePeepholePose.pitch;
        this.prePeepholePose = null;
      }
      this.applyLightingLevels();
      this.callbacks.onPeepholeChange?.(false);
    }
  }

  public setZoneFloorStyle(
    zone: "corridor" | "cinema",
    style: RoomFloorStyleKey | undefined,
    customUrl: string | null | undefined,
    solidColor?: string,
  ) {
    if (!this.cinemaComplex || !style) return;
    const targetMat =
      zone === "cinema"
        ? this.cinemaComplex.cinemaFloorMat
        : this.cinemaComplex.corridorFloorMat;
    const applyTex = (tex: THREE.Texture, roughness = 0.62) => {
      if (zone === "cinema") {
        if (this.activeCinemaFloorTex && this.activeCinemaFloorTex !== tex) {
          this.activeCinemaFloorTex.dispose();
        }
        this.activeCinemaFloorTex = tex;
      } else {
        if (this.activeCorridorFloorTex && this.activeCorridorFloorTex !== tex) {
          this.activeCorridorFloorTex.dispose();
        }
        this.activeCorridorFloorTex = tex;
      }
      targetMat.map = tex;
      targetMat.roughness = roughness;
      targetMat.color.setHex(0xffffff);
      targetMat.needsUpdate = true;
    };

    if (style === "custom" && customUrl) {
      let zoneTex: THREE.Texture | null = null;
      loadImageOrAnimatedGif(
        customUrl,
        (src) => {
          if (this.disposed) return;
          if (!zoneTex) {
            const t = new THREE.Texture(src);
            t.colorSpace = THREE.SRGBColorSpace;
            t.wrapS = THREE.RepeatWrapping;
            t.wrapT = THREE.RepeatWrapping;
            t.repeat.set(zone === "cinema" ? 3 : 2, zone === "cinema" ? 3 : 1);
            t.anisotropy = this.maxAniso;
            t.needsUpdate = true;
            zoneTex = t;
            applyTex(t, 0.62);
          } else {
            zoneTex.image = src;
            zoneTex.needsUpdate = true;
          }
        },
        { ownerKey: `zone-floor:${zone}` },
      );
      return;
    }
    cancelAnimatedGifOwner(`zone-floor:${zone}`);
    const { tex, roughness } = createRoomFloorTexture(
      style,
      this.maxAniso,
      solidColor || (zone === "cinema" ? "#190d14" : "#2a1420"),
    );
    applyTex(tex, roughness);
  }

  public syncShelfLabels(labels: ShelfLabel[]) {
    this.activeLabels = labels;
    this.rebuildShelfLabels();
  }

  public syncShelfDividers(dividers: ShelfDivider[]) {
    this.activeDividers = dividers;
    this.rebuildShelfDividers();
  }

  public syncWallPosters(posters: WallPoster[]) {
    this.activePosters = posters;
    this.rebuildWallPosters();
  }

  public setPcScreen(wallpaperUrl: string | null, glowColor: string, showTaskbar: boolean) {
    const urlChanged = wallpaperUrl !== this.pcWallpaperUrl;
    this.pcWallpaperUrl = wallpaperUrl;
    this.pcGlowColor = glowColor || "#38bdf8";
    this.pcShowTaskbar = showTaskbar;

    const col = new THREE.Color(this.pcGlowColor);
    if (this.pcScreenLight) this.pcScreenLight.color.copy(col);
    if (this.pcBiasStripMat) this.pcBiasStripMat.color.copy(col);

    if (!wallpaperUrl) {
      cancelAnimatedGifOwner("pc-wallpaper");
      this.pcLoadedImg = null;
      drawPcScreenCanvas(
        this.pcScreenCanvas,
        null,
        this.pcGlowColor,
        this.pcShowTaskbar,
        this.isMobile,
      );
      this.pcScreenTex.needsUpdate = true;
      return;
    }

    if (!urlChanged && this.pcLoadedImg) {
      drawPcScreenCanvas(
        this.pcScreenCanvas,
        this.pcLoadedImg,
        this.pcGlowColor,
        this.pcShowTaskbar,
        this.isMobile,
      );
      this.pcScreenTex.needsUpdate = true;
      return;
    }

    loadImageOrAnimatedGif(
      wallpaperUrl,
      (src) => {
        if (this.disposed) return;
        this.pcLoadedImg = src;
        drawPcScreenCanvas(
          this.pcScreenCanvas,
          src,
          this.pcGlowColor,
          this.pcShowTaskbar,
          this.isMobile,
        );
        this.pcScreenTex.needsUpdate = true;
      },
      { ownerKey: "pc-wallpaper" },
    );
  }

  public setModes(opts: { placingNew: boolean }) {
    this.placingNewMode = opts.placingNew;
    if (!opts.placingNew && !this.draggingUid) {
      this.placementCursor.visible = false;
    }
  }

  public focusShelf(target: "all" | number, bookcaseId = 0) {
    const bc = this.getBookcase(bookcaseId);
    const bookcaseH = getBookcaseHeight(bc.shelfCount);
    const shelfTopYs = getShelfTopYs(bc.shelfCount);
    const dist = target === "all" ? 3.25 : 1.58;
    const lookY =
      target === "all"
        ? bookcaseH * 0.52
        : (shelfTopYs[Math.max(0, Math.min(bc.shelfCount - 1, target))] ?? 1.0) + 0.2;

    const frontPos = bookcaseLocalToWorld(bc, 0, lookY, dist);
    this.desiredPos.copy(frontPos);
    this.desiredYaw = bc.rotY;
    this.desiredPitch = target === "all" ? -0.03 : -0.02;
    this.clampCameraPosition(this.desiredPos);
  }

  public focusPcDesk() {
    this.desiredPos.set(3.55, 1.15, 2.75);
    this.desiredYaw = -Math.PI * 0.44;
    this.desiredPitch = -0.14;
    this.clampCameraPosition(this.desiredPos);
  }

  public zoomStep(delta: number) {
    // Anda pra frente (-delta) ou pra trás (+delta) na direção que o jogador está olhando!
    const forwardX = -Math.sin(this.desiredYaw);
    const forwardZ = -Math.cos(this.desiredYaw);
    this.desiredPos.x -= forwardX * delta;
    this.desiredPos.z -= forwardZ * delta;
    this.clampCameraPosition(this.desiredPos);
  }

  public moveHeightStep(deltaY: number) {
    this.desiredPos.y += deltaY;
    this.clampCameraPosition(this.desiredPos);
  }

  /** Alavanca ESQUERDA (celular): caminha em todas as direções (strafe: -1..+1, forward: -1..+1). */
  public setVirtualMove(strafe: number, forward: number) {
    this.virtualStrafe = Math.max(-1, Math.min(1, strafe));
    this.virtualForward = Math.max(-1, Math.min(1, forward));
  }

  /** Alavanca DIREITA (celular): gira 360° e olha pra cima/baixo (yaw: -1..+1, pitch: -1..+1). */
  public setVirtualLook(yaw: number, pitch: number) {
    this.virtualLookYaw = Math.max(-1, Math.min(1, yaw));
    this.virtualLookPitch = Math.max(-1, Math.min(1, pitch));
  }

  /** Botões de segurar Subir (+1) / Descer (-1) altura no celular. */
  public setVirtualVertical(dir: number) {
    this.virtualVertical = Math.max(-1, Math.min(1, dir));
  }

  public setInspection(uid: string | null) {
    this.inspectingUid = uid;
    this.handOpen = false;
    this.handMediaPulled = false;
    this.handRotX = 0.08;
    this.handRotY = 0.34;
    if (uid) {
      const obj = this.cases.get(uid);
      if (obj) {
        obj.mediaRotX = 0.14;
        obj.mediaRotY = -0.35;
      }
    } else {
      this.refreshShelfTargets();
    }
  }

  private renderPrintSpreadOnCase(obj: CaseObject) {
    const pp = obj.printPages;
    if (!pp) return;
    const content = pp.content;
    if (pp.kind === "livro") {
      const pages = content?.textPages ?? [];
      const totalSpreads = Math.max(1, Math.ceil(pages.length / 2));
      const idx = ((pp.spreadIndex % totalSpreads) + totalSpreads) % totalSpreads;
      pp.spreadIndex = idx;
      drawPrintBookPageCanvas(
        pp.leftCanvas,
        "left",
        obj.item,
        pages[idx * 2] ?? obj.item.readingExcerpt ?? "",
        idx * 2 + 1,
        pp.loading,
      );
      drawPrintBookPageCanvas(
        pp.rightCanvas,
        "right",
        obj.item,
        pages[idx * 2 + 1] ?? "",
        idx * 2 + 2,
        pp.loading,
      );
      pp.leftTex.needsUpdate = true;
      pp.rightTex.needsUpdate = true;
      return;
    }

    const urls = content?.sceneUrls ?? [];
    const totalSpreads = Math.max(1, Math.ceil(urls.length / 2));
    const idx = ((pp.spreadIndex % totalSpreads) + totalSpreads) % totalSpreads;
    pp.spreadIndex = idx;
    const leftUrl = urls[idx * 2] ?? null;
    const rightUrl = urls[idx * 2 + 1] ?? leftUrl;
    const leftImg = leftUrl ? (pp.loadedImgs.get(leftUrl) ?? null) : null;
    const rightImg = rightUrl ? (pp.loadedImgs.get(rightUrl) ?? null) : null;
    drawPrintVisualPageCanvas(
      pp.leftCanvas,
      "left",
      pp.kind,
      obj.item,
      leftImg,
      idx * 2 + 1,
      pp.loading && !leftImg,
    );
    drawPrintVisualPageCanvas(
      pp.rightCanvas,
      "right",
      pp.kind,
      obj.item,
      rightImg,
      idx * 2 + 2,
      pp.loading && !rightImg,
    );
    pp.leftTex.needsUpdate = true;
    pp.rightTex.needsUpdate = true;
  }

  private async ensurePrintPagesLoaded(obj: CaseObject) {
    const pp = obj.printPages;
    if (!pp || pp.loaded || pp.loading) return;
    pp.loading = true;
    this.renderPrintSpreadOnCase(obj);
    try {
      const content = await fetchReadingInteriorContent({
        format: pp.kind,
        title: obj.item.title,
        author: obj.item.readingAuthor,
        savedExcerpt: obj.item.readingExcerpt,
      });
      pp.content = content;
      pp.loaded = true;
      pp.loading = false;
      this.renderPrintSpreadOnCase(obj);

      // Para Mangá e HQ: baixa as imagens das cenas via proxy Supabase (zero erro de CORS no WebGL!)
      if (pp.kind !== "livro" && content.sceneUrls.length > 0) {
        const loadSceneUrl = async (url: string) => {
          try {
            const blob = await api.baixarImagemExterna(url);
            const src = blob ? URL.createObjectURL(blob) : url;
            const img = new Image();
            if (!blob) img.crossOrigin = "anonymous";
            await new Promise<void>((resolve) => {
              img.onload = () => {
                if (img.naturalWidth > 0) {
                  pp.loadedImgs.set(url, img);
                  this.renderPrintSpreadOnCase(obj);
                }
                if (blob) URL.revokeObjectURL(src);
                resolve();
              };
              img.onerror = () => {
                if (blob) URL.revokeObjectURL(src);
                resolve();
              };
              img.src = src;
            });
          } catch {
            // ignora imagem indisponível
          }
        };
        await Promise.all(content.sceneUrls.slice(0, 6).map((u) => loadSceneUrl(u)));
      }
    } catch {
      pp.loading = false;
      this.renderPrintSpreadOnCase(obj);
    }
  }

  public flipHandPrintPage(delta: number) {
    if (!this.inspectingUid) return;
    const obj = this.cases.get(this.inspectingUid);
    if (!obj?.printPages) return;
    obj.printPages.spreadIndex = Math.max(0, obj.printPages.spreadIndex + delta);
    this.renderPrintSpreadOnCase(obj);
  }

  public setHandCaseOpen(open: boolean) {
    this.handOpen = open;
    if (!open) {
      this.handMediaPulled = false;
      this.callbacks.onMediaPulledChange?.(false, this.handPulledDiscIndex);
    } else {
      this.handRotX = 0.05;
      this.handRotY = 0.08;
      if (this.inspectingUid) {
        const obj = this.cases.get(this.inspectingUid);
        if (obj?.printPages) {
          void this.ensurePrintPagesLoaded(obj);
        }
      }
    }
  }

  public setHandMediaPulled(pulled: boolean, discIndex?: number) {
    if (pulled && !this.handOpen) this.handOpen = true;
    const nextIdx = discIndex ?? this.handPulledDiscIndex;
    this.handPulledDiscIndex = nextIdx;
    this.handMediaPulled = pulled;
    if (this.inspectingUid) {
      const obj = this.cases.get(this.inspectingUid);
      if (obj) {
        obj.pulledDiscIndex = nextIdx;
        // Se puxou Disco 3 ou 4 (jogos PS1 3-4 CDs), aplica a textura do disco escolhido na bandeja direita!
        if (nextIdx >= 2) {
          const extraTex = obj.extraDiscTextures.get(nextIdx);
          const rightSlot = obj.discSlots.find((s) => s.side === "right") ?? obj.discSlots[0];
          if (extraTex && rightSlot) {
            const firstMesh = rightSlot.group.children[0] as THREE.Mesh | undefined;
            if (firstMesh && firstMesh.material instanceof THREE.MeshStandardMaterial) {
              firstMesh.material.map = extraTex;
              firstMesh.material.needsUpdate = true;
            }
          }
        } else {
          // Restaura texturas originais dos Discos 1 e 2!
          for (const s of obj.discSlots) {
            const firstMesh = s.group.children[0] as THREE.Mesh | undefined;
            if (firstMesh && firstMesh.material instanceof THREE.MeshStandardMaterial) {
              firstMesh.material.map = s.tex;
              firstMesh.material.needsUpdate = true;
            }
          }
        }
      }
    }
    this.callbacks.onMediaPulledChange?.(pulled, nextIdx);
  }

  public resetHandRotation() {
    this.handRotX = 0.08;
    this.handRotY = 0.34;
  }

  public setFigureInspection(figureId: string | null) {
    this.inspectingFigureId = figureId;
    this.figureHandRotX = 0.08;
    this.figureHandRotY = 0.28;
    if (figureId) {
      this.inspectingUid = null;
      this.clearEditableHighlights();
    }
  }

  public resetFigureHandRotation() {
    this.figureHandRotX = 0.08;
    this.figureHandRotY = 0.28;
  }

  /** Inclina o Action Figure na mão pra mostrar a gravação dourada embaixo do pedestal! */
  public lookUnderFigureBase() {
    this.figureHandRotX = -1.48;
    this.figureHandRotY = 0;
  }

  /* ---------------- Raycast e colisão real na prateleira ---------------- */

  private updatePointerNdc(clientX: number, clientY: number) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
  }

  private getCurrentZoneId(): "room" | "corridor" | "cinema" {
    if (this.camPos.z >= CORRIDOR_END_Z - 0.04) return "cinema";
    if (this.camPos.z >= CORRIDOR_START_Z - 0.04) return "corridor";
    return "room";
  }

  private isInCorridor(): boolean {
    return this.getCurrentZoneId() !== "room";
  }

  private isPointReachableInZone(pt: THREE.Vector3): boolean {
    const z = this.getCurrentZoneId();
    if (z === "cinema") {
      // Na sala de cinema: só alcança objetos dentro do cinema!
      return pt.z >= CORRIDOR_END_Z - 0.04;
    }
    if (z === "corridor") {
      // No corredor: só alcança objetos dentro do corredor (NUNCA dentro do quarto nem do cinema!)
      return pt.z >= CORRIDOR_START_Z + 0.01 && pt.z <= CORRIDOR_END_Z + 0.02;
    }
    // Dentro do quarto: só alcança objetos dentro do quarto!
    return pt.z <= CORRIDOR_START_Z + 0.01;
  }

  /**
   * Distância até a primeira parede opaca no raio atual da câmera.
   * Impede 100% que o mouse interaja, destaque ou edite qualquer objeto do outro lado de um muro!
   */
  private getOpaqueWallBarrierDistance(): number {
    const blockers: THREE.Object3D[] = [];
    for (const w of this.wallMeshes) {
      if (w.wall === "door") continue;
      blockers.push(w.mesh);
    }
    if (this.doorOpenAngle < 0.25 && this.doorPivot) {
      blockers.push(this.doorPivot);
    }
    if (this.cinemaDoorOpen < 0.2 && this.cinemaComplex) {
      blockers.push(...this.cinemaComplex.cinemaDoorHitMeshes);
    }
    if (blockers.length === 0) return Infinity;
    const hits = this.raycaster.intersectObjects(blockers, true);
    return hits.length > 0 ? hits[0]!.distance : Infinity;
  }

  private isHitReachable(hit: THREE.Intersection): boolean {
    if (!this.isPointReachableInZone(hit.point)) return false;
    const wallDist = this.getOpaqueWallBarrierDistance();
    return hit.distance <= wallDist + 0.045;
  }

  private raycastCase(): { uid: string; isMedia: boolean; discIndex: number; distance: number } | null {
    const targets: THREE.Object3D[] = [];
    for (const obj of this.cases.values()) targets.push(obj.root);
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const wallDist = this.getOpaqueWallBarrierDistance();
    const hits = this.raycaster.intersectObjects(targets, true);
    for (const h of hits) {
      if (h.distance > wallDist + 0.045) break;
      if (!this.isPointReachableInZone(h.point)) continue;
      const uid = h.object.userData.uid as string | undefined;
      if (uid) {
        return {
          uid,
          isMedia: Boolean(h.object.userData.isMedia),
          discIndex: Number(h.object.userData.discIndex ?? 0),
          distance: h.distance,
        };
      }
    }
    return null;
  }

  public resolveNonOverlappingPlacement(
    bookcase: number,
    shelf: number,
    desiredX: number,
    desiredZ: number,
    rotY: number,
    flat: boolean,
    dims: { w: number; h: number; d: number },
    ignoreUid?: string,
  ): { x: number; z: number; stackLevel: number } {
    const bc = this.getBookcase(bookcase);
    const innerHalfW = getBookcaseInnerHalfW(bc.width);
    const halfX = footprintHalfX(dims, rotY, flat);
    const halfZ = footprintHalfZ(dims, rotY, flat);
    const minX = -innerHalfW + halfX;
    const maxX = innerHalfW - halfX;
    let x = Math.max(minX, Math.min(maxX, desiredX));
    // Física de parede traseira da estante: nunca atravessa o fundo nem cai pela frente!
    const minZ = Math.min(0, -BOOKCASE_D / 2 + 0.032 + halfZ);
    const maxZ = Math.max(0, BOOKCASE_D / 2 - 0.012 - halfZ);
    const z = Math.max(minZ, Math.min(maxZ, desiredZ));

    const GAP = 0.004;

    if (flat) {
      let stackLevel = 0;
      for (const other of this.cases.values()) {
        if (other.uid === ignoreUid) continue;
        const p = other.item.placement;
        if (p.freePos || (p.bookcase ?? 0) !== bookcase || p.shelf !== shelf || !p.flat) continue;
        const otherHalfX = footprintHalfX(other.dims, p.rotY, true);
        if (Math.abs(p.x - x) < Math.min(halfX, otherHalfX) * 0.85) {
          stackLevel = Math.max(stackLevel, p.stackLevel + 1);
        }
      }
      if (stackLevel > 0) {
        return { x, z, stackLevel: Math.min(stackLevel, 5) };
      }
    }

    const blockers: Array<{ cx: number; half: number }> = [];
    for (const other of this.cases.values()) {
      if (other.uid === ignoreUid) continue;
      const p = other.item.placement;
      if (p.freePos || (p.bookcase ?? 0) !== bookcase || p.shelf !== shelf) continue;
      const otherHalf = footprintHalfX(other.dims, p.rotY, p.flat);
      blockers.push({ cx: p.x, half: otherHalf });
    }
    // Divisórias verticais da prateleira também funcionam como barreiras físicas reais!
    for (const div of this.activeDividers) {
      if (div.bookcase !== bookcase || div.shelf !== shelf) continue;
      blockers.push({ cx: div.x, half: 0.012 });
    }
    // Action Figures apoiados nessa prateleira também bloqueiam fisicamente as caixinhas!
    const shelfTopY = getShelfTopYs(bc.shelfCount)[shelf] ?? 0;
    for (const fig of this.activeFigures) {
      if (Math.abs(fig.y - shelfTopY) > 0.1) continue;
      const loc = worldToBookcaseLocal(bc, new THREE.Vector3(fig.x, fig.y, fig.z));
      if (Math.abs(loc.localX) <= innerHalfW + 0.1 && Math.abs(loc.localZ) <= BOOKCASE_D / 2 + 0.08) {
        blockers.push({ cx: loc.localX, half: 0.105 * Math.max(0.65, fig.scale || 1) });
      }
    }

    for (let pass = 0; pass < 8; pass++) {
      let moved = false;
      for (const b of blockers) {
        const minDist = halfX + b.half + GAP;
        const dx = x - b.cx;
        if (Math.abs(dx) < minDist) {
          const leftSpot = b.cx - minDist;
          const rightSpot = b.cx + minDist;
          const canLeft = leftSpot >= minX;
          const canRight = rightSpot <= maxX;
          if (dx < 0 && canLeft) x = leftSpot;
          else if (dx >= 0 && canRight) x = rightSpot;
          else if (canRight) x = rightSpot;
          else if (canLeft) x = leftSpot;
          moved = true;
        }
      }
      if (!moved) break;
    }

    x = Math.max(minX, Math.min(maxX, x));
    return { x, z, stackLevel: 0 };
  }

  /**
   * Física 3D sólida pra caixinhas em superfícies livres (prateleiras avulsas, mesa do PC, criado-mudo, topo de estante):
   * - Nunca entra em outra caixinha!
   * - Nunca atravessa nenhuma das 4 paredes nem sai da prateleira avulsa!
   * - Nunca atravessa Action Figures, Monitor/Gabinete do PC, Livro Guia nem paredes laterais das estantes!
   */
  public resolveFreeCasePosition(
    desired: { x: number; y: number; z: number },
    rotY: number,
    flat: boolean,
    dims: { w: number; h: number; d: number },
    ignoreUid?: string,
  ): { x: number; y: number; z: number } {
    const extX = footprintHalfX(dims, rotY, flat);
    const extZ = footprintHalfZ(dims, rotY, flat);
    const myH = flat ? dims.d : dims.h;
    const y = desired.y;
    let x = desired.x;
    let z = desired.z;

    // 1. Detecta se está em cima de uma prateleira avulsa flutuante (pra prender dentro da tábua e longe da parede!)
    let activeWallShelf: {
      center: THREE.Vector3;
      rotY: number;
      halfW: number;
      halfD: number;
    } | null = null;
    for (const sh of this.activeWallShelves) {
      const topY = sh.y + 0.018;
      if (Math.abs(y - topY) > 0.065) continue;
      const { pos, rotY: shRotY } = wallCoordsToWorld(sh.wall, sh.u, sh.y, 0.148);
      const dx = x - pos.x;
      const dz = z - pos.z;
      const cos = Math.cos(-shRotY);
      const sin = Math.sin(-shRotY);
      const lx = dx * cos + dz * sin;
      const lz = -dx * sin + dz * cos;
      if (Math.abs(lx) <= sh.width / 2 + 0.25 && Math.abs(lz) <= 0.28) {
        activeWallShelf = {
          center: pos,
          rotY: shRotY,
          halfW: sh.width / 2,
          halfD: 0.14,
        };
        break;
      }
    }

    const clampToRoomAndShelf = () => {
      if (activeWallShelf) {
        const { center, rotY: sRot, halfW, halfD } = activeWallShelf;
        const cos = Math.cos(-sRot);
        const sin = Math.sin(-sRot);
        const dx = x - center.x;
        const dz = z - center.z;
        let lx = dx * cos + dz * sin;
        let lz = -dx * sin + dz * cos;
        const locExtX = footprintHalfX(dims, rotY - sRot, flat);
        const locExtZ = footprintHalfZ(dims, rotY - sRot, flat);
        const maxLx = Math.max(0, halfW - locExtX - 0.008);
        const minLz = -halfD + locExtZ + 0.014; // nunca atravessa a parede atrás da prateleira avulsa!
        const maxLz = halfD - locExtZ - 0.006;
        lx = Math.max(-maxLx, Math.min(maxLx, lx));
        lz = minLz <= maxLz ? Math.max(minLz, Math.min(maxLz, lz)) : (minLz + maxLz) / 2;
        const wCos = Math.cos(sRot);
        const wSin = Math.sin(sRot);
        x = center.x + lx * wCos + lz * wSin;
        z = center.z - lx * wSin + lz * wCos;
      }

      // Sempre garante física sólida contra as 4 paredes do quarto!
      const wallMargin = 0.018;
      x = Math.max(-ROOM_HALF_W + extX + wallMargin, Math.min(ROOM_HALF_W - extX - wallMargin, x));
      z = Math.max(ROOM_BACK_Z + extZ + wallMargin, Math.min(ROOM_FRONT_Z - extZ - wallMargin, z));
    };

    // 2. Coleta TODOS os obstáculos sólidos na mesma faixa de altura!
    const blockers: Array<{ cx: number; cz: number; hx: number; hz: number }> = [];

    // 2a. Outras caixinhas de jogos 3D (tanto livres quanto em estantes!)
    for (const other of this.cases.values()) {
      if (other.uid === ignoreUid) continue;
      const p = other.item.placement;
      const oH = p.flat ? other.dims.d : other.dims.h;
      let ox: number;
      let oy: number;
      let oz: number;
      let oRotY: number;
      if (p.freePos) {
        ox = p.freePos.x;
        oy = p.freePos.y;
        oz = p.freePos.z;
        oRotY = p.rotY;
      } else {
        const bc = this.getBookcase(p.bookcase ?? 0);
        const under = this.getStackUnderHeight(p, other.dims, other.uid);
        const tf = computeShelfTransform(p, other.dims, bc, under);
        ox = tf.pos.x;
        oy = tf.pos.y - oH / 2;
        oz = tf.pos.z;
        oRotY = bc.rotY + p.rotY;
      }
      if (y + myH <= oy + 0.01 || oy + oH <= y + 0.01) continue;
      blockers.push({
        cx: ox,
        cz: oz,
        hx: footprintHalfX(other.dims, oRotY, p.flat),
        hz: footprintHalfZ(other.dims, oRotY, p.flat),
      });
    }

    // 2b. Action Figures 3D (Agumon e todos os outros!)
    for (const fig of this.activeFigures) {
      const sc = Math.max(0.65, fig.scale || 1);
      const figH = 0.24 * sc;
      if (y + myH <= fig.y + 0.01 || fig.y + figH <= y + 0.01) continue;
      blockers.push({
        cx: fig.x,
        cz: fig.z,
        hx: 0.105 * sc,
        hz: 0.105 * sc,
      });
    }

    // 2c. Objetos sólidos em cima da Mesa do PC (Monitor, Gabinete RGB e Livro Guia 3D!)
    const desk = this.furnitureLayout.desk;
    const deskTopY = FLOOR_Y + 0.785;
    if (y >= deskTopY - 0.12 && y <= deskTopY + 0.65) {
      const deskObjs: Array<{ lx: number; lz: number; hx: number; hz: number }> = [
        { lx: 0.2, lz: -0.14, hx: 0.14, hz: 0.57 },
        { lx: 0.08, lz: 0.72, hx: 0.23, hz: 0.14 },
        { lx: -0.22, lz: 0.56, hx: 0.15, hz: 0.17 },
      ];
      const cos = Math.cos(desk.rotY);
      const sin = Math.sin(desk.rotY);
      for (const o of deskObjs) {
        const wx = desk.x + o.lx * cos + o.lz * sin;
        const wz = desk.z - o.lx * sin + o.lz * cos;
        const bhx = Math.abs(cos) * o.hx + Math.abs(sin) * o.hz;
        const bhz = Math.abs(sin) * o.hx + Math.abs(cos) * o.hz;
        blockers.push({ cx: wx, cz: wz, hx: bhx, hz: bhz });
      }
    }

    // 2d. Guarda-roupas e Espelho (nunca atravessa móveis altos!)
    for (const fid of ["wardrobe", "mirror"] as const) {
      const pos = this.furnitureLayout[fid];
      const spec = FURNITURE_SPECS[fid];
      const fh = fid === "wardrobe" ? 1.9 : 1.84;
      if (y >= FLOOR_Y + fh) continue;
      const cos = Math.abs(Math.cos(pos.rotY));
      const sin = Math.abs(Math.sin(pos.rotY));
      blockers.push({
        cx: pos.x,
        cz: pos.z,
        hx: cos * spec.hw + sin * spec.hd,
        hz: sin * spec.hw + cos * spec.hd,
      });
    }

    // 2e. Corpo das estantes (se não estiver apoiada no topo dela!)
    for (const bc of this.bookcases) {
      const bcH = getBookcaseHeight(bc.shelfCount);
      if (y >= bcH - 0.12) continue;
      const cos = Math.abs(Math.cos(bc.rotY));
      const sin = Math.abs(Math.sin(bc.rotY));
      blockers.push({
        cx: bc.x,
        cz: bc.z,
        hx: cos * (bc.width / 2) + sin * (BOOKCASE_D / 2),
        hz: sin * (bc.width / 2) + cos * (BOOKCASE_D / 2),
      });
    }

    // 3. Resolve todas as colisões iterativamente empurrando pelo menor eixo de penetração!
    const GAP = 0.005;
    clampToRoomAndShelf();
    for (let pass = 0; pass < 10; pass++) {
      let pushed = false;
      for (const b of blockers) {
        const dx = x - b.cx;
        const dz = z - b.cz;
        const penX = extX + b.hx + GAP - Math.abs(dx);
        const penZ = extZ + b.hz + GAP - Math.abs(dz);
        if (penX > 0 && penZ > 0) {
          const preferX = activeWallShelf
            ? Math.abs(Math.cos(activeWallShelf.rotY)) > 0.5
              ? penX <= penZ * 2.4
              : penX * 2.4 < penZ
            : penX <= penZ;
          if (preferX) {
            x += (dx >= 0 ? 1 : -1) * penX;
          } else {
            z += (dz >= 0 ? 1 : -1) * penZ;
          }
          pushed = true;
        }
      }
      clampToRoomAndShelf();
      if (!pushed) break;
    }

    return {
      x: Number(x.toFixed(4)),
      y: Number(y.toFixed(4)),
      z: Number(z.toFixed(4)),
    };
  }

  public resolvePoseForUid(
    uid: string,
    rotY: number,
    flat: boolean,
  ): { x: number; z: number; stackLevel: number; freePos?: { x: number; y: number; z: number } | null } | null {
    const obj = this.cases.get(uid);
    if (!obj) return null;
    const p = obj.item.placement;
    if (p.freePos) {
      const resolvedFree = this.resolveFreeCasePosition(p.freePos, rotY, flat, obj.dims, uid);
      return {
        x: p.x,
        z: p.z,
        stackLevel: 0,
        freePos: resolvedFree,
      };
    }
    return this.resolveNonOverlappingPlacement(
      p.bookcase ?? 0,
      p.shelf,
      p.x,
      p.z,
      rotY,
      flat,
      obj.dims,
      uid,
    );
  }

  private raycastShelfDragPoint(): { bookcase: number; shelf: number; x: number; z: number } | null {
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const frontMeshes = this.dragFrontPlanes.map((p) => p.mesh);
    const frontHits = this.raycaster.intersectObjects(frontMeshes, false);
    if (frontHits.length > 0) {
      const hit = frontHits[0]!;
      const bookcase = (hit.object.userData.bookcaseIndex as number) ?? 0;
      const bc = this.getBookcase(bookcase);
      const shelfTopYs = getShelfTopYs(bc.shelfCount);
      const innerHalfW = getBookcaseInnerHalfW(bc.width);
      const pt = hit.point;
      let bestShelf = 0;
      let bestDist = Infinity;
      for (let s = 0; s < bc.shelfCount; s++) {
        const centerY = (shelfTopYs[s] ?? 0) + 0.18;
        const d = Math.abs(pt.y - centerY);
        if (d < bestDist) {
          bestDist = d;
          bestShelf = s;
        }
      }
      const loc = worldToBookcaseLocal(bc, pt);
      const x = Math.max(-innerHalfW, Math.min(innerHalfW, loc.localX));

      const plankEntry = this.shelfPlanes.find(
        (sp) => sp.bookcase === bookcase && sp.shelf === bestShelf,
      );
      let z = 0.01;
      if (plankEntry) {
        const plankHits = this.raycaster.intersectObject(plankEntry.mesh, false);
        if (plankHits.length > 0) {
          const plankLoc = worldToBookcaseLocal(bc, plankHits[0]!.point);
          z = Math.max(
            -SHELF_INNER_HALF_D,
            Math.min(SHELF_INNER_HALF_D, plankLoc.localZ),
          );
        }
      }
      return { bookcase, shelf: bestShelf, x, z };
    }
    return this.raycastShelfPlane();
  }

  private raycastShelfPlane(): { bookcase: number; shelf: number; x: number; z: number } | null {
    const meshes = this.shelfPlanes.map((p) => p.mesh);
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hits = this.raycaster.intersectObjects(meshes, false);
    if (hits.length === 0) return null;
    const hit = hits[0]!;
    const bookcase = (hit.object.userData.bookcaseIndex as number) ?? 0;
    const shelf = (hit.object.userData.shelfIndex as number) ?? 0;
    const bc = this.getBookcase(bookcase);
    const innerHalfW = getBookcaseInnerHalfW(bc.width);
    const loc = worldToBookcaseLocal(bc, hit.point);
    const x = Math.max(-innerHalfW, Math.min(innerHalfW, loc.localX));
    const z = Math.max(-SHELF_INNER_HALF_D, Math.min(SHELF_INNER_HALF_D, loc.localZ));
    return { bookcase, shelf, x, z };
  }

  private raycastDivider(): string | null {
    if (this.dividersGroup.children.length === 0) return null;
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hits = this.raycaster
      .intersectObjects(this.dividersGroup.children, false)
      .filter((h) => this.isHitReachable(h));
    const id = hits[0]?.object.userData.shelfDividerId as string | undefined;
    return id ?? null;
  }

  private raycastPoster(): { posterId: string; isResize: boolean; distance: number } | null {
    if (this.postersGroup.children.length === 0) return null;
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const wallDist = this.getOpaqueWallBarrierDistance();
    const curZone = this.getCurrentZoneId();
    const hits = this.raycaster.intersectObjects(this.postersGroup.children, true).filter((h) => {
      if (h.distance > wallDist + 0.045) return false;
      if (!this.isPointReachableInZone(h.point)) return false;
      const pid = (h.object.userData.wallPosterId || h.object.userData.wallPosterResizeId) as
        | string
        | undefined;
      if (!pid) return false;
      const poster = this.activePosters.find((p) => p.id === pid);
      if (!poster) return false;
      // Garante que o pôster pertence exatamente ao cômodo atual (nunca vaza do outro lado da parede!)
      const pZone =
        poster.wall.startsWith("cinema-") || poster.wall === "ceiling-cinema"
          ? "cinema"
          : poster.wall.startsWith("corridor-") || poster.wall === "ceiling-corridor"
            ? "corridor"
            : "room";
      return pZone === curZone;
    });
    if (hits.length === 0) return null;
    const firstDist = hits[0]!.distance;
    for (const h of hits) {
      if (h.distance - firstDist > 0.05) break;
      const rid = h.object.userData.wallPosterResizeId as string | undefined;
      if (rid) return { posterId: rid, isResize: true, distance: h.distance };
    }
    for (const h of hits) {
      const pid = h.object.userData.wallPosterId as string | undefined;
      if (pid) return { posterId: pid, isResize: false, distance: h.distance };
    }
    return null;
  }

  private raycastActionFigure(): { id: string; distance: number } | null {
    if (this.figuresGroup.children.length === 0) return null;
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hits = this.raycaster
      .intersectObjects(this.figuresGroup.children, true)
      .filter((h) => this.isHitReachable(h));
    for (const h of hits) {
      const id = h.object.userData.actionFigureId as string | undefined;
      if (id) return { id, distance: h.distance };
    }
    return null;
  }

  private raycastFigureSurface(): { x: number; y: number; z: number } | null {
    const targets: THREE.Object3D[] = [
      ...this.plankMeshes,
      ...this.bookcaseTopMeshes,
      ...this.wallShelfSurfaceMeshes,
      ...this.figureSurfaceMeshes,
    ];
    if (targets.length === 0) return null;
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hits = this.raycaster.intersectObjects(targets, false);
    for (const h of hits) {
      // Aceita superfícies horizontais voltadas pra cima (mesa do PC, tábuas, topo da estante, criado-mudo, chão)
      const worldNorm = h.face?.normal
        ? h.face.normal.clone().transformDirection(h.object.matrixWorld)
        : new THREE.Vector3(0, 1, 0);
      if (worldNorm.y > 0.65) {
        return { x: h.point.x, y: h.point.y + 0.001, z: h.point.z };
      }
    }
    return null;
  }

  private raycastFloorPoint(): { x: number; z: number } | null {
    if (!this.floorMesh) return null;
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hits = this.raycaster.intersectObject(this.floorMesh, false);
    if (hits.length === 0) return null;
    const pt = hits[0]!.point;
    return {
      x: Math.max(-ROOM_HALF_W + 0.5, Math.min(ROOM_HALF_W - 0.5, pt.x)),
      z: Math.max(ROOM_BACK_Z + 0.28, Math.min(ROOM_FRONT_Z - 0.35, pt.z)),
    };
  }

  private raycastWallPoint(
    ignoreBookcaseBlock = false,
  ): { wall: RoomWallId; u: number; y: number; distance: number } | null {
    const curZone = this.getCurrentZoneId();
    const wallTargets = this.wallMeshes
      .filter((w) => {
        if (w.wall === "door") return curZone === "room";
        if (curZone === "cinema") {
          return w.wall.startsWith("cinema-") || w.wall === "ceiling-cinema";
        }
        if (curZone === "corridor") {
          return w.wall.startsWith("corridor-") || w.wall === "ceiling-corridor";
        }
        return (
          w.wall === "back" ||
          w.wall === "front" ||
          w.wall === "left" ||
          w.wall === "right" ||
          w.wall === "ceiling-room"
        );
      })
      .map((w) => w.mesh);
    if (wallTargets.length === 0) return null;
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hits = this.raycaster.intersectObjects(wallTargets, false);
    if (hits.length === 0) return null;
    const hit = hits[0]!;
    const wall = hit.object.userData.roomWall as RoomWallId | undefined;
    if (!wall) return null;
    if (wall === "back" && !ignoreBookcaseBlock) {
      for (const bc of this.bookcases) {
        // Só bloqueia parede de trás se a estante realmente estiver encostada na parede de trás
        if (Math.abs(bc.z) < 0.35 && Math.abs(Math.sin(bc.rotY)) < 0.35) {
          const bookcaseH = getBookcaseHeight(bc.shelfCount);
          if (Math.abs(hit.point.x - bc.x) < bc.width / 2 + 0.05 && hit.point.y < bookcaseH + 0.05) {
            return null;
          }
        }
      }
    }
    const coords = worldPointToWallCoords(wall, hit.point);
    return { wall, u: coords.u, y: coords.y, distance: hit.distance };
  }

  private raycastStickerSurface(): {
    freePos: { x: number; y: number; z: number };
    freeNormal: { x: number; y: number; z: number };
  } | null {
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const surfaceRoots: THREE.Object3D[] = [
      this.bookcasesGroup,
      this.wallShelvesGroup,
      this.furnitureGroups.desk,
      this.furnitureGroups.chair,
      this.furnitureGroups.wardrobe,
      this.furnitureGroups.bed,
      this.furnitureGroups.nightstand,
      this.furnitureGroups.mirror,
      ...this.wallMeshes.map((w) => w.mesh),
    ];
    const hits = this.raycaster.intersectObjects(surfaceRoots, true);
    const validHit = hits.find((h) => {
      const obj = h.object as THREE.Mesh;
      if (!obj.visible || !h.face) return false;
      if (obj.userData.mirrorGlass || obj.userData.pcMonitor) return false;
      const mat = obj.material;
      if (!Array.isArray(mat) && mat && mat.visible === false) return false;
      return true;
    });
    if (!validHit || !validHit.face) return null;
    const worldNormal = validHit.face.normal
      .clone()
      .transformDirection(validHit.object.matrixWorld)
      .normalize();
    const pt = validHit.point;
    return {
      freePos: {
        x: Number(pt.x.toFixed(4)),
        y: Number(pt.y.toFixed(4)),
        z: Number(pt.z.toFixed(4)),
      },
      freeNormal: {
        x: Number(worldNormal.x.toFixed(4)),
        y: Number(worldNormal.y.toFixed(4)),
        z: Number(worldNormal.z.toFixed(4)),
      },
    };
  }

  private handleShortSceneClick(clientX: number, clientY: number) {
    // No modo Olho Mágico é proibido clicar, pegar ou interagir com absolutamente nada dentro do quarto!
    if (this.peepholeActive) return;

    this.raycaster.setFromCamera(this.pointer, this.camera);

    // 0. Action Figure 3D (Criador de Action Figure ou qualquer figure criado!)
    const figHit = this.raycastActionFigure();
    if (figHit) {
      this.callbacks.onActionFigureClick?.(figHit.id);
      return;
    }

    // 0aa. Presente atrás da porta (clica na caixa de presente ou em qualquer ponto da porta pra abrir!)
    if (!this.readOnly && this.activeGiftId) {
      if (this.giftBehindDoorGroup.children.length > 0 && this.doorOpenAngle > 0.3) {
        const gHits = this.raycaster.intersectObjects(this.giftBehindDoorGroup.children, true);
        if (gHits.length > 0) {
          this.callbacks.onGiftBoxClick?.(this.activeGiftId);
          return;
        }
      }
      if (!this.doorTargetOpen && this.doorPivot) {
        const dHits = this.raycaster.intersectObjects(this.doorPivot.children, true);
        if (dHits.length > 0) {
          this.triggerDoorOpen(18);
          return;
        }
      }
    }

    // 0a. Livro Guia 3D na mesa do PC (apenas dentro do quarto!)
    if (this.guideBook && !this.readingGuideBook && !this.isInCorridor()) {
      const bHits = this.raycaster.intersectObjects(this.guideBook.hitMeshes, false);
      if (bHits.length > 0) {
        this.callbacks.onGuideBookClick?.();
        return;
      }
    }

    // 0a-cinema. Portas da Sala de Cinema, Elevador, Campainha 3D, Olho Mágico, Poltronas e Telão!
    if (this.cinemaComplex && this.camPos.z >= CORRIDOR_START_Z - 0.35) {
      if (this.camPos.z < CORRIDOR_END_Z + 0.2) {
        // Campainha 3D ao lado da porta do quarto
        const bellHits = this.raycaster.intersectObject(this.cinemaComplex.corridorDoorbellHitMesh, false);
        if (bellHits.length > 0 && bellHits[0]!.distance < 4.5) {
          this.callbacks.onCorridorDoorbellClick?.();
          return;
        }
        // Olho Mágico 3D preso na folha da porta do quarto (espia dentro do quarto!)
        if (this.peepholeHitMesh && this.doorOpenAngle < 0.28) {
          const peepHits = this.raycaster.intersectObject(this.peepholeHitMesh, false);
          if (peepHits.length > 0 && peepHits[0]!.distance < 3.5) {
            this.setPeepholeMode(true);
            return;
          }
        }
        // Painel interno do elevador -> abre lista de amigos
        if (this.insideElevator) {
          const epHits = this.raycaster.intersectObject(this.cinemaComplex.elevatorPanelHitMesh, false);
          if (epHits.length > 0 && epHits[0]!.distance < 3.0) {
            this.callbacks.onElevatorPanelChange?.(true);
            return;
          }
        }
        // Porta externa do elevador -> desliza e abre pra entrar!
        const elevHits = this.raycaster.intersectObject(this.cinemaComplex.elevatorHitMesh, false);
        if (elevHits.length > 0 && elevHits[0]!.distance < 6.0 && this.elevatorDoorOpen < 0.35) {
          this.elevatorDoorTargetOpen = true;
          this.elevatorDoorTimer = 9;
          return;
        }
      }

      const cDoorHits = this.raycaster.intersectObjects(
        this.cinemaComplex.cinemaDoorHitMeshes,
        false,
      );
      if (cDoorHits.length > 0 && cDoorHits[0]!.distance < 6.5) {
        if (this.corridorVisitorLocked) {
          this.callbacks.onLockedCinemaDoorClick?.();
          return;
        }
        this.cinemaDoorTargetOpen = !this.cinemaDoorTargetOpen;
        this.cinemaDoorTimer = this.cinemaDoorTargetOpen ? 10 : 0;
        return;
      }

      if (this.camPos.z >= CORRIDOR_END_Z - 0.6) {
        const cSeatHits = this.raycaster.intersectObjects(this.cinemaComplex.seatHitMeshes, false);
        if (cSeatHits.length > 0 && cSeatHits[0]!.distance < 7.5) {
          const seatId = cSeatHits[0]!.object.userData.cinemaSeatId as string | undefined;
          if (seatId) {
            if (this.seatedCinemaSeat?.id === seatId) {
              this.standUpFromCinemaSeat();
            } else {
              this.sitInCinemaSeat(seatId);
            }
            return;
          }
        }

        const cScreenHits = this.raycaster.intersectObject(
          this.cinemaComplex.cinemaScreenMesh,
          false,
        );
        if (cScreenHits.length > 0) {
          this.callbacks.onCinemaScreenClick?.();
          return;
        }
      }
    }

    // 0a-doorhandle. Maçaneta da porta do quarto abre a porta pro corredor/Cinema (bloqueada se visitante no corredor sem autorização!)
    if (this.doorPivot) {
      const dhHits = this.raycaster.intersectObjects(this.doorPivot.children, true);
      if (dhHits[0]?.object.userData.bedroomDoorHandle) {
        if (this.corridorVisitorLocked && !this.bedroomUnlockedByHost) {
          this.callbacks.onCorridorDoorbellClick?.();
          return;
        }
        this.doorTargetOpen = !this.doorTargetOpen;
        this.doorAutoCloseTimer = this.doorTargetOpen ? 10 : 0;
        return;
      }
    }

    // 0a-window. Clique na Janela 3D do quarto -> abre menu com "Abrir janela" e "Editar sua vista"!
    if (this.windowHitMesh && !this.isInCorridor()) {
      const wHits = this.raycaster.intersectObject(this.windowHitMesh, false);
      if (wHits.length > 0 && wHits[0]!.distance < 8.5) {
        const rect = this.renderer.domElement.getBoundingClientRect();
        this.callbacks.onWindowClick?.({
          screenX: clientX - rect.left,
          screenY: clientY - rect.top,
        });
        return;
      }
    }

    // 0a-phone. Celular 3D em pé no criado-mudo (apenas dentro do quarto!)
    if (this.bedsidePhone && !this.isInCorridor()) {
      const phHits = this.raycaster.intersectObject(this.bedsidePhone.hitMesh, false);
      if (phHits.length > 0) {
        this.callbacks.onBedsidePhoneClick?.();
        return;
      }
    }

    // No modo visitante (somente leitura), bloqueia qualquer edição em plaquinhas, PC, pôsteres, estantes, móveis e paredes!
    if (this.readOnly) {
      const hitCase = this.raycastCase();
      if (hitCase) {
        this.callbacks.onInspectStart?.(hitCase.uid);
      }
      return;
    }

    // 0b. Clique em um amigo 3D no quarto (apenas dono -> autorizar mover caixinhas ou tirar do quarto!)
    if (this.remotePeersGroup.children.length > 0) {
      const pHits = this.raycaster.intersectObjects(this.remotePeersGroup.children, true);
      const peerUid = pHits[0]?.object.userData.remotePeerUserId as string | undefined;
      if (peerUid) {
        this.callbacks.onRemotePeerClick?.(peerUid);
        return;
      }
    }

    // 1. Plaquinha de texto na prateleira
    if (this.labelsGroup.children.length > 0) {
      const lHits = this.raycaster
        .intersectObjects(this.labelsGroup.children, true)
        .filter((h) => this.isHitReachable(h));
      const labelId = lHits[0]?.object.userData.shelfLabelId as string | undefined;
      if (labelId) {
        this.callbacks.onLabelClick?.(labelId);
        return;
      }
    }

    // 1b. Adesivo colado na estante/parede
    if (this.stickersGroup.children.length > 0) {
      const sHits = this.raycaster
        .intersectObjects(this.stickersGroup.children, true)
        .filter((h) => this.isHitReachable(h));
      const stickerId = sHits[0]?.object.userData.shelfStickerId as string | undefined;
      if (stickerId) {
        this.callbacks.onStickerClick?.(stickerId);
        return;
      }
    }

    // 1c. Prateleira avulsa na parede
    if (this.wallShelvesGroup.children.length > 0) {
      const wsHits = this.raycaster
        .intersectObjects(this.wallShelvesGroup.children, true)
        .filter((h) => this.isHitReachable(h));
      const wsId = wsHits[0]?.object.userData.wallShelfId as string | undefined;
      if (wsId) {
        this.callbacks.onWallShelfClick?.(wsId);
        return;
      }
    }

    // 2. Tela do PC gamer (apenas dentro do quarto!)
    if (this.pcScreenMesh && !this.isInCorridor()) {
      const pcHits = this.raycaster.intersectObject(this.pcScreenMesh, false);
      if (pcHits.length > 0) {
        this.callbacks.onPcScreenClick?.();
        return;
      }
    }

    // 2b. Interruptores 3D independentes (Quarto, Corredor ou Cinema!)
    const clickZone = this.getCurrentZoneId();
    if (clickZone === "room" && this.lightSwitchHitMesh) {
      const swHits = this.raycaster.intersectObject(this.lightSwitchHitMesh, false);
      if (swHits.length > 0 && this.isHitReachable(swHits[0]!)) {
        this.callbacks.onLightSwitchClick?.("room");
        return;
      }
    }
    if (clickZone === "corridor" && this.cinemaComplex) {
      const cSwHits = this.raycaster.intersectObject(this.cinemaComplex.corridorSwitchHitMesh, false);
      if (cSwHits.length > 0 && this.isHitReachable(cSwHits[0]!)) {
        this.callbacks.onLightSwitchClick?.("corridor");
        return;
      }
    }
    if (clickZone === "cinema" && this.cinemaComplex) {
      const cinSwHits = this.raycaster.intersectObject(this.cinemaComplex.cinemaSwitchHitMesh, false);
      if (cinSwHits.length > 0 && this.isHitReachable(cinSwHits[0]!)) {
        this.callbacks.onLightSwitchClick?.("cinema");
        return;
      }
    }

    // 3. Pôster / quadro já pendurado na parede ou porta
    const clickedPoster = this.raycastPoster();
    if (clickedPoster) {
      this.callbacks.onPosterClick?.(clickedPoster.posterId);
      return;
    }

    // 4. Tábua da prateleira (apenas dentro do quarto!)
    if (this.plankMeshes.length > 0 && !this.isInCorridor()) {
      const plankHits = this.raycaster.intersectObjects(this.plankMeshes, false);
      if (plankHits.length > 0) {
        const hit = plankHits[0]!;
        const bookcase = Number(hit.object.userData.bookcaseIndex ?? 0);
        const shelf = Number(hit.object.userData.shelfIndex ?? 0);
        const bc = this.getBookcase(bookcase);
        const innerHalfW = getBookcaseInnerHalfW(bc.width);
        const loc = worldToBookcaseLocal(bc, hit.point);
        const localX = Math.max(-innerHalfW + 0.08, Math.min(innerHalfW - 0.08, loc.localX));
        const isTop = (hit.face?.normal.y ?? 0) > 0.6;
        this.callbacks.onShelfClick?.({
          bookcase,
          shelf,
          x: localX,
          surface: isTop ? "top" : "front",
        });
        return;
      }
    }

    // 4a. Estrutura externa da estante (apenas dentro do quarto!)
    if (this.bookcaseFrameMeshes.length > 0 && !this.isInCorridor()) {
      const frameHits = this.raycaster.intersectObjects(this.bookcaseFrameMeshes, false);
      if (frameHits.length > 0) {
        const hit = frameHits[0]!;
        const bookcase = Number(hit.object.userData.bookcaseIndex ?? 0);
        this.callbacks.onBookcaseClick?.(bookcase);
        return;
      }
    }

    // 4b. Móvel livre do quarto (respeita zona: no corredor só interage com o que está no corredor!)
    if (this.furnitureHitMeshes.length > 0) {
      const fMeshes = this.furnitureHitMeshes.map((x) => x.mesh);
      const furnHits = this.raycaster
        .intersectObjects(fMeshes, false)
        .filter((h) => this.isHitReachable(h));
      const fid = furnHits[0]?.object.userData.movableFurnitureId as MovableFurnitureId | undefined;
      if (fid) {
        if (fid === "wardrobe") {
          this.callbacks.onWardrobeClick?.();
        } else if (fid === "mirror") {
          this.callbacks.onMirrorClick?.();
        } else {
          this.callbacks.onFurnitureClick?.(fid);
        }
        return;
      }
    }

    // 4c. Móveis extras comprados na Lojinha
    if (this.shopFurnitureGroup.children.length > 0) {
      const sfHits = this.raycaster
        .intersectObjects(this.shopFurnitureGroup.children, true)
        .filter((h) => this.isHitReachable(h));
      const sfId = sfHits[0]?.object.userData.shopFurnitureId as string | undefined;
      if (sfId) {
        this.callbacks.onShopFurnitureClick?.(sfId);
        return;
      }
    }

    // 5. Chão do cômodo atual (Quarto, Corredor ou Cinema!) vs Parede / Teto / Porta!
    const wallHit = this.raycastWallPoint();
    const activeFloorMesh =
      clickZone === "cinema"
        ? this.cinemaComplex?.cinemaFloorMesh ?? null
        : clickZone === "corridor"
          ? this.cinemaComplex?.corridorFloorMesh ?? null
          : this.floorMesh;
    const floorHits = activeFloorMesh ? this.raycaster.intersectObject(activeFloorMesh, false) : [];
    const floorHit = floorHits[0] ?? null;
    if (floorHit && (!wallHit || floorHit.distance < wallHit.distance)) {
      this.callbacks.onFloorClick?.(clickZone);
      return;
    }
    if (wallHit) {
      const rect = this.renderer.domElement.getBoundingClientRect();
      this.callbacks.onWallClick?.({
        wall: wallHit.wall,
        u: wallHit.u,
        y: wallHit.y,
        screenX: clientX - rect.left,
        screenY: clientY - rect.top,
      });
    }
  }

  /* ---------------- Eventos de mouse, toque e teclado ---------------- */

  private bindEvents() {
    const el = this.renderer.domElement;

    const onContextMenu = (e: MouseEvent) => e.preventDefault();

    const onDown = (e: PointerEvent) => {
      this.updatePointerNdc(e.clientX, e.clientY);
      el.setPointerCapture(e.pointerId);

      // Pinça com 2 dedos no celular pra andar pra frente/trás suavemente!
      if (e.pointerType === "touch") {
        this.activeTouches.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (this.activeTouches.size >= 2) {
          // Cancela arraste de 1 dedo pra pinça não mover caixinha nem disparar clique!
          this.camDrag = null;
          this.draggingUid = null;
          this.dragPlacement = null;
          this.draggingDividerId = null;
          this.draggingPosterId = null;
          this.placementCursor.visible = false;
          const pts = [...this.activeTouches.values()];
          this.lastPinchDist = Math.hypot(pts[0]!.x - pts[1]!.x, pts[0]!.y - pts[1]!.y);
          return;
        }
      }

      if (this.readingGuideBook) {
        this.camDrag = {
          pointerId: e.pointerId,
          lastX: e.clientX,
          lastY: e.clientY,
          moved: 0,
          button: e.button,
          mode: "hand-book",
        };
        return;
      }

      if (this.inspectingFigureId) {
        this.camDrag = {
          pointerId: e.pointerId,
          lastX: e.clientX,
          lastY: e.clientY,
          moved: 0,
          button: e.button,
          mode: "hand-figure",
        };
        return;
      }

      if (this.inspectingUid) {
        const hit = this.raycastCase();
        if (
          hit &&
          hit.uid === this.inspectingUid &&
          hit.isMedia &&
          this.handOpen &&
          !this.handMediaPulled
        ) {
          this.setHandMediaPulled(true, hit.discIndex);
          return;
        }
        this.camDrag = {
          pointerId: e.pointerId,
          lastX: e.clientX,
          lastY: e.clientY,
          moved: 0,
          button: e.button,
          mode: this.handMediaPulled ? "hand-media" : "hand-box",
        };
        return;
      }

      // No modo Olho Mágico, arrastar só move o olhar limitado da lente — NUNCA pega nem arrasta nada!
      if (this.peepholeActive) {
        this.camDrag = {
          pointerId: e.pointerId,
          lastX: e.clientX,
          lastY: e.clientY,
          moved: 0,
          button: e.button,
          mode: "camera",
        };
        return;
      }

      // Botão direito sempre olha livremente 360° e pra cima/baixo!
      if (e.button === 2) {
        this.camDrag = {
          pointerId: e.pointerId,
          lastX: e.clientX,
          lastY: e.clientY,
          moved: 0,
          button: e.button,
          mode: "camera",
        };
        return;
      }

      if (this.placingFurnitureDraft && e.button === 0) {
        const floorPt = this.raycastFloorPoint();
        if (floorPt) {
          const spec = FURNITURE_SPECS[this.placingFurnitureDraft.id];
          const check = checkRoomItemCollision(
            {
              kind: "furniture",
              furnitureId: this.placingFurnitureDraft.id,
              x: floorPt.x,
              z: floorPt.z,
              rotY: this.placingFurnitureDraft.rotY,
              hw: spec.hw,
              hd: spec.hd,
            },
            this.bookcases,
            this.furnitureLayout,
          );
          this.placingFurnitureDraft.x = floorPt.x;
          this.placingFurnitureDraft.z = floorPt.z;
          this.placingFurnitureDraft.blocked = check.blocked;
          this.placingFurnitureDraft.reason = check.reason;
          this.updateFurnitureGhostVisual();
          if (!check.blocked) {
            this.callbacks.onPlaceFurnitureAt?.({
              id: this.placingFurnitureDraft.id,
              x: floorPt.x,
              z: floorPt.z,
              rotY: this.placingFurnitureDraft.rotY,
            });
          } else {
            this.callbacks.onFurnitureCollisionFeedback?.(
              check.reason ?? "Não cabe aqui (encostando em outro móvel)",
            );
          }
          return;
        }
      }

      if (this.placingBookcaseDraft && e.button === 0) {
        const floorPt = this.raycastFloorPoint();
        if (floorPt) {
          const check = checkBookcaseCollision(
            {
              id: this.placingBookcaseDraft.id,
              x: floorPt.x,
              z: floorPt.z,
              rotY: this.placingBookcaseDraft.rotY,
              width: this.placingBookcaseDraft.width,
            },
            this.bookcases,
            this.furnitureLayout,
          );
          this.placingBookcaseDraft.x = floorPt.x;
          this.placingBookcaseDraft.z = floorPt.z;
          this.placingBookcaseDraft.blocked = check.blocked;
          this.placingBookcaseDraft.reason = check.reason;
          this.updateBookcaseGhostVisual();
          if (!check.blocked) {
            this.callbacks.onPlaceBookcaseAt?.({
              x: floorPt.x,
              z: floorPt.z,
              rotY: this.placingBookcaseDraft.rotY,
            });
          } else {
            this.callbacks.onBookcaseCollisionFeedback?.(
              check.reason ?? "Não cabe aqui (encostando em outro móvel)",
            );
          }
          return;
        }
      }

      if (this.placingFigureMode && e.button === 0) {
        const surf = this.raycastFigureSurface();
        if (surf) {
          const rotTowardCam = Math.atan2(this.camPos.x - surf.x, this.camPos.z - surf.z);
          this.callbacks.onPlaceFigureAt?.({
            x: surf.x,
            y: surf.y,
            z: surf.z,
            rotY: rotTowardCam + this.placingFigureRotY,
          });
          return;
        }
      }

      if (this.placingNewMode && e.button === 0) {
        const shelfHit = this.raycastShelfDragPoint();
        if (shelfHit) {
          const resolved = this.resolveNonOverlappingPlacement(
            shelfHit.bookcase,
            shelfHit.shelf,
            shelfHit.x,
            shelfHit.z,
            Math.PI / 2,
            false,
            { w: 0.25, h: 0.31, d: 0.036 },
          );
          this.callbacks.onPlaceNewAt?.({
            bookcase: shelfHit.bookcase,
            shelf: shelfHit.shelf,
            x: resolved.x,
            z: resolved.z,
            stackLevel: resolved.stackLevel,
          });
          return;
        }
      }

      // Modo CARREGANDO CAIXINHA PELO QUARTO: clique curto solta em qualquer estante, mesa do PC, prateleira avulsa ou criado-mudo!
      if (this.carryingUid && e.button === 0) {
        this.camDrag = {
          pointerId: e.pointerId,
          lastX: e.clientX,
          lastY: e.clientY,
          moved: 0,
          button: e.button,
          mode: "camera",
        };
        return;
      }

      // 1) PRIORIDADE MÁXIMA: alças de esticar (plaquinha, adesivo, pôster/quadro) SEMPRE vencem caixinhas!
      if (!this.readOnly && e.button === 0) {
        this.raycaster.setFromCamera(this.pointer, this.camera);
        if (this.labelsGroup.children.length > 0) {
          const lHits = this.raycaster
            .intersectObjects(this.labelsGroup.children, true)
            .filter((h) => this.isHitReachable(h));
          const resizeLblHit = lHits.find(
            (h) => h.distance - (lHits[0]?.distance ?? 0) < 0.05 && Boolean(h.object.userData.shelfLabelResizeId),
          );
          const resizeLblId = resizeLblHit?.object.userData.shelfLabelResizeId as string | undefined;
          if (resizeLblId) {
            const mesh = this.labelMeshes.get(resizeLblId);
            const startW = Number(mesh?.userData.labelWidth ?? 0.56);
            this.resizingLabelId = resizeLblId;
            this.resizingLabelStartW = startW;
            this.resizingLabelNextW = startW;
            this.camDrag = {
              pointerId: e.pointerId,
              lastX: e.clientX,
              lastY: e.clientY,
              moved: 0,
              button: e.button,
              mode: "resize-label",
            };
            return;
          }
        }
        if (this.stickersGroup.children.length > 0) {
          const sHits = this.raycaster
            .intersectObjects(this.stickersGroup.children, true)
            .filter((h) => this.isHitReachable(h));
          const resizeStkHit = sHits.find(
            (h) => h.distance - (sHits[0]?.distance ?? 0) < 0.05 && Boolean(h.object.userData.shelfStickerResizeId),
          );
          const resizeSid = resizeStkHit?.object.userData.shelfStickerResizeId as string | undefined;
          if (resizeSid) {
            const st = this.activeStickers.find((x) => x.id === resizeSid);
            if (st) {
              this.resizingStickerId = resizeSid;
              this.resizingStickerStartSize = st.size || 0.22;
              this.resizingStickerNextSize = st.size || 0.22;
              this.camDrag = {
                pointerId: e.pointerId,
                lastX: e.clientX,
                lastY: e.clientY,
                moved: 0,
                button: e.button,
                mode: "resize-sticker",
              };
              return;
            }
          }
        }
        const pResizeHit = this.raycastPoster();
        if (pResizeHit?.isResize) {
          const poster = this.activePosters.find((p) => p.id === pResizeHit.posterId);
          if (poster) {
            const cur = getPosterDimensions(poster);
            this.resizingPosterId = poster.id;
            this.resizingPosterStart = { w: cur.w, h: cur.h };
            this.resizingPosterNext = { customW: cur.w, customH: cur.h };
            this.camDrag = {
              pointerId: e.pointerId,
              lastX: e.clientX,
              lastY: e.clientY,
              moved: 0,
              button: e.button,
              mode: "resize-poster",
            };
            return;
          }
        }
        // Alça verde de esticar o tapete do chão!
        if (this.plushRug && !this.isInCorridor()) {
          const rHits = this.raycaster.intersectObject(this.plushRug.resizeHitMesh, false);
          if (rHits.length > 0 && this.isHitReachable(rHits[0]!)) {
            this.resizingRug = true;
            this.resizingRugNext = {
              scaleX: this.plushRug.root.scale.x || 1,
              scaleZ: this.plushRug.root.scale.z || 1,
            };
            this.camDrag = {
              pointerId: e.pointerId,
              lastX: e.clientX,
              lastY: e.clientY,
              moved: 0,
              button: e.button,
              mode: "resize-rug",
            };
            return;
          }
        }
      }

      // 2) Comparação por distância real da câmera: caixinha SÓ vence se NÃO houver Action Figure ou Plaquinha mais perto!
      if ((!this.readOnly || this.canMoveCases) && e.button === 0) {
        const hit = this.raycastCase();
        if (hit) {
          const figAhead = !this.readOnly ? this.raycastActionFigure() : null;
          let labelAheadDist = Infinity;
          if (!this.readOnly && this.labelsGroup.children.length > 0) {
            this.raycaster.setFromCamera(this.pointer, this.camera);
            const lh = this.raycaster
              .intersectObjects(this.labelsGroup.children, true)
              .filter((h) => this.isHitReachable(h));
            if (lh.length > 0) labelAheadDist = lh[0]!.distance;
          }
          const figWins = Boolean(figAhead && figAhead.distance <= hit.distance + 0.06);
          const labelWins = labelAheadDist <= hit.distance + 0.06;
          if (!figWins && !labelWins) {
            const obj = this.cases.get(hit.uid);
            if (obj) {
              this.draggingUid = hit.uid;
              this.dragPlacement = {
                bookcase: obj.item.placement.bookcase ?? 0,
                shelf: obj.item.placement.shelf,
                x: obj.item.placement.x,
                z: obj.item.placement.z,
                rotY: obj.item.placement.rotY,
                flat: obj.item.placement.flat,
                stackLevel: obj.item.placement.stackLevel,
              };
              if (obj.item.placement.freePos) {
                this.dragFreePos = { ...obj.item.placement.freePos };
                this.camDrag = {
                  pointerId: e.pointerId,
                  lastX: e.clientX,
                  lastY: e.clientY,
                  moved: 0,
                  button: e.button,
                  mode: "drag-case-free",
                };
              } else {
                this.dragFreePos = null;
                this.camDrag = {
                  pointerId: e.pointerId,
                  lastX: e.clientX,
                  lastY: e.clientY,
                  moved: 0,
                  button: e.button,
                  mode: "drag-shelf",
                };
              }
              return;
            }
          }
        }
      }

      if (!this.readOnly) {
      // Clique em Action Figure -> arrasta livremente pra qualquer superfície do quarto ou clique curto pra editar/criar!
      if (e.button === 0) {
        const figHit = this.raycastActionFigure();
        if (figHit) {
          const fig = this.activeFigures.find((f) => f.id === figHit.id);
          if (fig) {
            this.draggingFigureId = figHit.id;
            this.draggingFigurePos = { x: fig.x, y: fig.y, z: fig.z, rotY: fig.rotY };
            this.camDrag = {
              pointerId: e.pointerId,
              lastX: e.clientX,
              lastY: e.clientY,
              moved: 0,
              button: e.button,
              mode: "drag-figure",
            };
            return;
          }
        }
      }

      // Clique em plaquinha -> arrasta no meio pra mover, ou clique curto pra editar!
      if (e.button === 0 && !this.readOnly && this.labelsGroup.children.length > 0) {
        this.raycaster.setFromCamera(this.pointer, this.camera);
        const lHits = this.raycaster
          .intersectObjects(this.labelsGroup.children, true)
          .filter((h) => this.isHitReachable(h));
        const lblId = lHits[0]?.object.userData.shelfLabelId as string | undefined;
        if (lblId) {
          const lbl = this.activeLabels.find((l) => l.id === lblId);
          if (lbl) {
            this.draggingLabelId = lblId;
            this.draggingLabelNext = {
              bookcase: lbl.bookcase,
              shelf: lbl.shelf,
              x: lbl.x,
              wallShelfId: lbl.wallShelfId ?? null,
            };
            this.camDrag = {
              pointerId: e.pointerId,
              lastX: e.clientX,
              lastY: e.clientY,
              moved: 0,
              button: e.button,
              mode: "drag-label",
            };
            return;
          }
        }
      }

      // Clique em divisória -> arrasta pra deslizar ou clique curto pra editar/remover!
      if (e.button === 0) {
        const divId = this.raycastDivider();
        if (divId) {
          const div = this.activeDividers.find((d) => d.id === divId);
          if (div) {
            this.draggingDividerId = divId;
            this.draggingDividerX = div.x;
            this.camDrag = {
              pointerId: e.pointerId,
              lastX: e.clientX,
              lastY: e.clientY,
              moved: 0,
              button: e.button,
              mode: "drag-divider",
            };
            return;
          }
        }

        // Clique em adesivo -> arrasta pra qualquer parede/porta/estante ou clique curto pra remover!
        // Placa 3D arrastável de Metas & Moedinhas -> clique curto abre Loja/Metas, arrastar cola em qualquer superfície!
        if (!this.readOnly && this.goalsPlaque && this.goalsPlaque.root.visible) {
          this.raycaster.setFromCamera(this.pointer, this.camera);
          const gpHits = this.raycaster.intersectObject(this.goalsPlaque.hitMesh, false);
          if (gpHits.length > 0) {
            this.draggingGoalsPlaqueNext = {
              freePos: { ...this.goalsPlaqueTransform.freePos },
              freeNormal: { ...this.goalsPlaqueTransform.freeNormal },
            };
            this.camDrag = {
              pointerId: e.pointerId,
              lastX: e.clientX,
              lastY: e.clientY,
              moved: 0,
              button: e.button,
              mode: "drag-goals-plaque",
            };
            return;
          }
        }

        if (this.stickersGroup.children.length > 0) {
          this.raycaster.setFromCamera(this.pointer, this.camera);
          const sHits = this.raycaster
            .intersectObjects(this.stickersGroup.children, true)
            .filter((h) => this.isHitReachable(h));
          const sid = sHits[0]?.object.userData.shelfStickerId as string | undefined;
          if (sid) {
            const st = this.activeStickers.find((x) => x.id === sid);
            if (st) {
              this.draggingStickerId = sid;
              this.draggingStickerNext = {
                freePos: st.freePos ?? null,
                freeNormal: st.freeNormal ?? null,
                wall: st.wall ?? null,
                bookcase: st.bookcase,
                face: st.face,
                u: st.u,
                y: st.y,
              };
              this.camDrag = {
                pointerId: e.pointerId,
                lastX: e.clientX,
                lastY: e.clientY,
                moved: 0,
                button: e.button,
                mode: "drag-sticker",
              };
              return;
            }
          }
        }

        // Clique em prateleira avulsa -> arrasta livremente por qualquer parede ou clique curto pra editar/remover!
        if (this.wallShelvesGroup.children.length > 0) {
          this.raycaster.setFromCamera(this.pointer, this.camera);
          const wsHits = this.raycaster
            .intersectObjects(this.wallShelvesGroup.children, true)
            .filter((h) => this.isHitReachable(h));
          const wsid = wsHits[0]?.object.userData.wallShelfId as string | undefined;
          if (wsid) {
            const grp = this.wallShelfGroups.get(wsid);
            if (grp) {
              this.draggingWallShelfId = wsid;
              this.draggingWallShelfPos = null;
              this.camDrag = {
                pointerId: e.pointerId,
                lastX: e.clientX,
                lastY: e.clientY,
                moved: 0,
                button: e.button,
                mode: "drag-wallshelf",
              };
              return;
            }
          }
        }

        // Clique em pôster/quadro -> canto estica em HD, corpo arrasta livremente ou clique curto pra editar!
        const posterHit = this.raycastPoster();
        if (posterHit) {
          const poster = this.activePosters.find((p) => p.id === posterHit.posterId);
          if (poster) {
            if (posterHit.isResize) {
              const cur = getPosterDimensions(poster);
              this.resizingPosterId = poster.id;
              this.resizingPosterStart = { w: cur.w, h: cur.h };
              this.resizingPosterNext = { customW: cur.w, customH: cur.h };
              this.camDrag = {
                pointerId: e.pointerId,
                lastX: e.clientX,
                lastY: e.clientY,
                moved: 0,
                button: e.button,
                mode: "resize-poster",
              };
              return;
            }
            this.draggingPosterId = posterHit.posterId;
            this.draggingPosterPos = { wall: poster.wall, u: poster.u, y: poster.y };
            this.camDrag = {
              pointerId: e.pointerId,
              lastX: e.clientX,
              lastY: e.clientY,
              moved: 0,
              button: e.button,
              mode: "drag-poster",
            };
            return;
          }
        }
      }
      }

      // Arrastar no fundo vazio do quarto olha livremente 360° e pra cima/baixo!
      // No celular, tocar numa área editável já acende o destaque verde imediatamente!
      if (e.pointerType === "touch" && !this.placingNewMode) {
        this.updateEditableHighlight(e.clientX, e.clientY);
      }
      this.camDrag = {
        pointerId: e.pointerId,
        lastX: e.clientX,
        lastY: e.clientY,
        moved: 0,
        button: e.button,
        mode: "camera",
      };
    };

    const onMove = (e: PointerEvent) => {
      this.updatePointerNdc(e.clientX, e.clientY);

      // Pinça com 2 dedos no celular -> aproxima / afasta na direção do olhar!
      if (e.pointerType === "touch" && this.activeTouches.has(e.pointerId)) {
        this.activeTouches.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (this.activeTouches.size >= 2 && !this.inspectingUid && !this.peepholeActive) {
          const pts = [...this.activeTouches.values()];
          const dist = Math.hypot(pts[0]!.x - pts[1]!.x, pts[0]!.y - pts[1]!.y);
          if (this.lastPinchDist != null) {
            const delta = dist - this.lastPinchDist;
            if (Math.abs(delta) > 0.5) {
              const forward = new THREE.Vector3(0, 0, -1).applyEuler(
                new THREE.Euler(this.desiredPitch, this.desiredYaw, 0, "YXZ"),
              );
              this.desiredPos.addScaledVector(forward, delta * 0.011);
              this.clampCameraPosition(this.desiredPos);
            }
          }
          this.lastPinchDist = dist;
          return;
        }
      }

      if (this.camDrag && this.camDrag.pointerId === e.pointerId) {
        const dx = e.clientX - this.camDrag.lastX;
        const dy = e.clientY - this.camDrag.lastY;
        this.camDrag.lastX = e.clientX;
        this.camDrag.lastY = e.clientY;
        this.camDrag.moved += Math.abs(dx) + Math.abs(dy);

        if (this.camDrag.mode === "camera") {
          if (this.camDrag.moved >= 6) this.clearEditableHighlights();
          // Liberdade total: 360° horizontal (sem trava) + olhar bem pra cima e pra baixo!
          const yawSens = this.isMobile ? 0.0058 : 0.0046;
          const pitchSens = this.isMobile ? 0.0048 : 0.004;
          this.desiredYaw -= dx * yawSens;
          this.desiredPitch = Math.max(-1.22, Math.min(1.22, this.desiredPitch - dy * pitchSens));
        } else if (this.camDrag.mode === "hand-figure") {
          this.figureHandRotY += dx * 0.012;
          // Permite inclinar até 90° pra cima/baixo pra olhar a gravação embaixo do pedestal!
          this.figureHandRotX = Math.max(-1.58, Math.min(1.58, this.figureHandRotX + dy * 0.009));
        } else if (this.camDrag.mode === "hand-book") {
          this.bookHandRotY = Math.max(-0.65, Math.min(0.65, this.bookHandRotY + dx * 0.007));
          this.bookHandRotX = Math.max(-0.45, Math.min(0.45, this.bookHandRotX + dy * 0.007));
        } else if (this.camDrag.mode === "hand-box") {
          this.handRotY += dx * 0.011;
          this.handRotX = Math.max(-1.05, Math.min(1.05, this.handRotX + dy * 0.009));
        } else if (this.camDrag.mode === "hand-media" && this.inspectingUid) {
          const obj = this.cases.get(this.inspectingUid);
          if (obj) {
            obj.mediaRotY += dx * 0.013;
            obj.mediaRotX = Math.max(-1.3, Math.min(1.3, obj.mediaRotX + dy * 0.011));
          }
        } else if (
          this.camDrag.mode === "drag-wallshelf" &&
          this.draggingWallShelfId &&
          this.camDrag.moved >= 6
        ) {
          const wallHit = this.raycastWallPoint();
          if (wallHit && wallHit.wall !== "door") {
            const clampedY = Math.max(0.45, Math.min(2.45, wallHit.y));
            this.draggingWallShelfPos = { wall: wallHit.wall, u: wallHit.u, y: clampedY };
            const grp = this.wallShelfGroups.get(this.draggingWallShelfId);
            if (grp) {
              const { pos, rotY } = wallCoordsToWorld(wallHit.wall, wallHit.u, clampedY, 0.148);
              grp.position.copy(pos);
              grp.rotation.y = rotY;
            }
            el.style.cursor = "grabbing";
          }
        } else if (
          this.camDrag.mode === "drag-goals-plaque" &&
          this.goalsPlaque &&
          this.draggingGoalsPlaqueNext &&
          this.camDrag.moved >= 6
        ) {
          this.raycaster.setFromCamera(this.pointer, this.camera);
          const surfaceRoots: THREE.Object3D[] = [
            this.bookcasesGroup,
            this.wallShelvesGroup,
            this.furnitureGroups.desk,
            this.furnitureGroups.chair,
            this.furnitureGroups.wardrobe,
            this.furnitureGroups.bed,
            this.furnitureGroups.nightstand,
            this.furnitureGroups.mirror,
            ...this.wallMeshes.map((w) => w.mesh),
          ];
          const hits = this.raycaster.intersectObjects(surfaceRoots, true);
          const validHit = hits.find((h) => {
            const obj = h.object as THREE.Mesh;
            if (!obj.visible || !h.face) return false;
            if (obj.userData.mirrorGlass || obj.userData.pcMonitor) return false;
            const mat = obj.material;
            if (!Array.isArray(mat) && mat && mat.visible === false) return false;
            return true;
          });
          if (validHit && validHit.face) {
            const worldNormal = validHit.face.normal
              .clone()
              .transformDirection(validHit.object.matrixWorld)
              .normalize();
            const pt = validHit.point;
            const fp = {
              x: Number(pt.x.toFixed(4)),
              y: Number(pt.y.toFixed(4)),
              z: Number(pt.z.toFixed(4)),
            };
            const fn = {
              x: Number(worldNormal.x.toFixed(4)),
              y: Number(worldNormal.y.toFixed(4)),
              z: Number(worldNormal.z.toFixed(4)),
            };
            this.draggingGoalsPlaqueNext = { freePos: fp, freeNormal: fn };
            this.placeStickerOnSurface(this.goalsPlaque.root, fp, fn, 0);
            el.style.cursor = "grabbing";
          }
        } else if (
          this.camDrag.mode === "drag-sticker" &&
          this.draggingStickerId &&
          this.draggingStickerNext &&
          this.camDrag.moved >= 6
        ) {
          // Permite colar o adesivo em QUALQUER superfície 3D do quarto (fundo interno da estante,
          // encima das prateleiras, guarda-roupas, mesa do PC, cadeira, cama, prateleiras avulsas, paredes e porta — EXCETO caixinhas de jogos!)
          this.raycaster.setFromCamera(this.pointer, this.camera);
          const surfaceRoots: THREE.Object3D[] = [
            this.bookcasesGroup,
            this.wallShelvesGroup,
            this.furnitureGroups.desk,
            this.furnitureGroups.chair,
            this.furnitureGroups.wardrobe,
            this.furnitureGroups.bed,
            this.furnitureGroups.nightstand,
            this.furnitureGroups.mirror,
            ...this.wallMeshes.map((w) => w.mesh),
          ];
          const hits = this.raycaster.intersectObjects(surfaceRoots, true);
          const validHit = hits.find((h) => {
            const obj = h.object as THREE.Mesh;
            if (!obj.visible || !h.face) return false;
            if (obj.userData.mirrorGlass || obj.userData.pcMonitor) return false;
            const mat = obj.material;
            if (!Array.isArray(mat) && mat && mat.visible === false) return false;
            return true;
          });
          const mesh = this.stickerMeshes.get(this.draggingStickerId);
          if (validHit && validHit.face && mesh) {
            const worldNormal = validHit.face.normal
              .clone()
              .transformDirection(validHit.object.matrixWorld)
              .normalize();
            const pt = validHit.point;
            const fp = { x: Number(pt.x.toFixed(4)), y: Number(pt.y.toFixed(4)), z: Number(pt.z.toFixed(4)) };
            const fn = {
              x: Number(worldNormal.x.toFixed(4)),
              y: Number(worldNormal.y.toFixed(4)),
              z: Number(worldNormal.z.toFixed(4)),
            };
            const st = this.activeStickers.find((x) => x.id === this.draggingStickerId);
            this.draggingStickerNext = {
              ...this.draggingStickerNext,
              freePos: fp,
              freeNormal: fn,
              wall: null,
            };
            this.placeStickerOnSurface(mesh, fp, fn, st?.rotZ ?? 0);
            el.style.cursor = "grabbing";
          }
        } else if (
          this.camDrag.mode === "resize-poster" &&
          this.resizingPosterId &&
          this.resizingPosterStart
        ) {
          const poster = this.activePosters.find((p) => p.id === this.resizingPosterId);
          const wallHit = this.raycastWallPoint(true);
          if (poster && wallHit && wallHit.wall === poster.wall) {
            const maxW = poster.wall === "door" ? 0.74 : 2.55;
            const maxH = poster.wall === "door" ? 1.7 : 2.0;
            const nextW = Math.max(0.36, Math.min(maxW, Math.abs(wallHit.u - poster.u) * 2));
            const nextH = Math.max(0.36, Math.min(maxH, Math.abs(poster.y - wallHit.y) * 2));
            this.resizingPosterNext = {
              customW: Number(nextW.toFixed(2)),
              customH: Number(nextH.toFixed(2)),
            };
            const grp = this.posterGroups.get(this.resizingPosterId);
            if (grp) {
              grp.scale.set(
                nextW / Math.max(0.1, this.resizingPosterStart.w),
                nextH / Math.max(0.1, this.resizingPosterStart.h),
                1,
              );
            }
            el.style.cursor = "nwse-resize";
          }
        } else if (
          this.camDrag.mode === "drag-poster" &&
          this.draggingPosterId &&
          this.camDrag.moved >= 6
        ) {
          const wallHit = this.raycastWallPoint(true);
          if (wallHit) {
            this.draggingPosterPos = { wall: wallHit.wall, u: wallHit.u, y: wallHit.y };
            const grp = this.posterGroups.get(this.draggingPosterId);
            if (grp) {
              const { pos, rotY, rotX } = wallCoordsToWorld(wallHit.wall, wallHit.u, wallHit.y, 0.014);
              grp.position.copy(pos);
              grp.rotation.set(rotX ?? 0, rotY, 0);
            }
            el.style.cursor = "grabbing";
          }
        } else if (
          this.camDrag.mode === "drag-figure" &&
          this.draggingFigureId &&
          this.draggingFigurePos &&
          this.camDrag.moved >= 6
        ) {
          const surf = this.raycastFigureSurface();
          if (surf) {
            this.draggingFigurePos.x = surf.x;
            this.draggingFigurePos.y = surf.y;
            this.draggingFigurePos.z = surf.z;
            const grp = this.figureRoots.get(this.draggingFigureId);
            if (grp) {
              grp.position.set(surf.x, surf.y, surf.z);
              grp.rotation.y = this.draggingFigurePos.rotY;
            }
            this.placementCursor.position.set(surf.x, surf.y + 0.004, surf.z);
            this.placementCursor.visible = true;
            el.style.cursor = "grabbing";
          }
        } else if (
          this.camDrag.mode === "resize-label" &&
          this.resizingLabelId
        ) {
          const nextW = Math.max(
            0.22,
            Math.min(2.0, this.resizingLabelNextW + dx * 0.0045),
          );
          this.resizingLabelNextW = Number(nextW.toFixed(3));
          const mesh = this.labelMeshes.get(this.resizingLabelId);
          if (mesh) {
            mesh.scale.x = nextW / Math.max(0.1, this.resizingLabelStartW);
          }
          el.style.cursor = "ew-resize";
        } else if (
          this.camDrag.mode === "resize-sticker" &&
          this.resizingStickerId
        ) {
          // Adesivo pode ser esticado livremente até ficar gigante (até 4.2m)!
          const speed = Math.max(0.0024, this.resizingStickerNextSize * 0.006);
          const delta = (dx - dy) * speed;
          const nextSz = Math.max(0.08, Math.min(4.2, this.resizingStickerNextSize + delta));
          this.resizingStickerNextSize = Number(nextSz.toFixed(3));
          const mesh = this.stickerMeshes.get(this.resizingStickerId);
          if (mesh) {
            const sc = nextSz / Math.max(0.06, this.resizingStickerStartSize);
            mesh.scale.set(sc, sc, 1);
          }
          el.style.cursor = "nwse-resize";
        } else if (this.camDrag.mode === "resize-rug" && this.resizingRug && this.plushRug) {
          // Estica / aumenta o tapete livremente puxando o canto verde!
          const nextSx = Math.max(0.55, Math.min(2.2, this.resizingRugNext.scaleX + dx * 0.0045));
          const nextSz = Math.max(0.55, Math.min(2.2, this.resizingRugNext.scaleZ + dy * 0.0045));
          this.resizingRugNext = {
            scaleX: Number(nextSx.toFixed(3)),
            scaleZ: Number(nextSz.toFixed(3)),
          };
          this.plushRug.root.scale.set(this.resizingRugNext.scaleX, 1, this.resizingRugNext.scaleZ);
          el.style.cursor = "nwse-resize";
        } else if (
          this.camDrag.mode === "drag-label" &&
          this.draggingLabelId &&
          this.draggingLabelNext &&
          this.camDrag.moved >= 6
        ) {
          // Arrasta a plaquinha livremente de um lado pro outro ou pra outra prateleira (estante ou avulsa)!
          this.raycaster.setFromCamera(this.pointer, this.camera);
          const mesh = this.labelMeshes.get(this.draggingLabelId);
          const wsHits =
            this.wallShelfSurfaceMeshes.length > 0
              ? this.raycaster.intersectObjects(this.wallShelfSurfaceMeshes, false)
              : [];
          const plankHits =
            this.plankMeshes.length > 0
              ? this.raycaster.intersectObjects(this.plankMeshes, false)
              : [];
          const wsHit = wsHits[0] ?? null;
          const pHit = plankHits[0] ?? null;
          if (wsHit && (!pHit || wsHit.distance < pHit.distance)) {
            const wsId = wsHit.object.userData.wallShelfId as string | undefined;
            const sh = this.activeWallShelves.find((s) => s.id === wsId);
            if (sh && mesh) {
              const { pos, rotY } = wallCoordsToWorld(sh.wall, sh.u, sh.y, 0.28 / 2 + 0.008);
              const localPt = wsHit.point
                .clone()
                .sub(pos)
                .applyAxisAngle(new THREE.Vector3(0, 1, 0), -rotY);
              const maxHalf = Math.max(0.05, sh.width / 2 - 0.14);
              const clampedX = Math.max(-maxHalf, Math.min(maxHalf, localPt.x));
              this.draggingLabelNext = {
                bookcase: this.draggingLabelNext.bookcase,
                shelf: this.draggingLabelNext.shelf,
                x: Number(clampedX.toFixed(3)),
                wallShelfId: sh.id,
              };
              const offset = new THREE.Vector3(clampedX, 0, 0.28 / 2 + 0.004).applyAxisAngle(
                new THREE.Vector3(0, 1, 0),
                rotY,
              );
              mesh.position.copy(pos).add(offset);
              mesh.rotation.y = rotY;
              el.style.cursor = "grabbing";
            }
          } else if (pHit && mesh) {
            const bcId = Number(pHit.object.userData.bookcaseIndex ?? 0);
            const shelfIdx = Number(pHit.object.userData.shelfIndex ?? 0);
            const bc = this.getBookcase(bcId);
            const shelfTopYs = getShelfTopYs(bc.shelfCount);
            const topY = shelfTopYs[shelfIdx] ?? 0.04;
            const innerHalfW = getBookcaseInnerHalfW(bc.width);
            const loc = worldToBookcaseLocal(bc, pHit.point);
            const clampedX = Math.max(-innerHalfW + 0.16, Math.min(innerHalfW - 0.16, loc.localX));
            this.draggingLabelNext = {
              bookcase: bcId,
              shelf: shelfIdx,
              x: Number(clampedX.toFixed(3)),
              wallShelfId: null,
            };
            mesh.position.copy(
              bookcaseLocalToWorld(bc, clampedX, topY - PLANK_THICK / 2, BOOKCASE_D / 2 - 0.007),
            );
            mesh.rotation.y = bc.rotY;
            el.style.cursor = "grabbing";
          } else {
            const shelfHit = this.raycastShelfDragPoint();
            if (shelfHit && mesh) {
              const bc = this.getBookcase(shelfHit.bookcase);
              const shelfTopYs = getShelfTopYs(bc.shelfCount);
              const topY = shelfTopYs[shelfHit.shelf] ?? 0.04;
              const innerHalfW = getBookcaseInnerHalfW(bc.width);
              const clampedX = Math.max(-innerHalfW + 0.16, Math.min(innerHalfW - 0.16, shelfHit.x));
              this.draggingLabelNext = {
                bookcase: shelfHit.bookcase,
                shelf: shelfHit.shelf,
                x: Number(clampedX.toFixed(3)),
                wallShelfId: null,
              };
              mesh.position.copy(
                bookcaseLocalToWorld(bc, clampedX, topY - PLANK_THICK / 2, BOOKCASE_D / 2 - 0.007),
              );
              mesh.rotation.y = bc.rotY;
              el.style.cursor = "grabbing";
            }
          }
        } else if (
          this.camDrag.mode === "drag-divider" &&
          this.draggingDividerId &&
          this.camDrag.moved >= 6
        ) {
          const div = this.activeDividers.find((d) => d.id === this.draggingDividerId);
          if (div?.wallShelfId) {
            const sh = this.activeWallShelves.find((s) => s.id === div.wallShelfId);
            if (sh) {
              // Projeta o raio do mouse no plano frontal da prateleira avulsa (arrasta clicando em QUALQUER ponto da divisória!)
              const { pos, rotY } = wallCoordsToWorld(sh.wall, sh.u, sh.y, 0.28 / 2 + 0.008);
              const planeNormal = new THREE.Vector3(0, 0, 1).applyAxisAngle(
                new THREE.Vector3(0, 1, 0),
                rotY,
              );
              const dragPlane = new THREE.Plane().setFromNormalAndCoplanarPoint(planeNormal, pos);
              this.raycaster.setFromCamera(this.pointer, this.camera);
              const hitPt = new THREE.Vector3();
              if (this.raycaster.ray.intersectPlane(dragPlane, hitPt)) {
                const localPt = hitPt
                  .clone()
                  .sub(pos)
                  .applyAxisAngle(new THREE.Vector3(0, 1, 0), -rotY);
                const maxHalf = Math.max(0.05, sh.width / 2 - 0.04);
                const clampedX = Math.max(-maxHalf, Math.min(maxHalf, localPt.x));
                this.draggingDividerX = Number(clampedX.toFixed(3));
                const mesh = this.dividerMeshes.get(div.id);
                if (mesh) {
                  const wsDivH = Math.max(0.14, Math.min(0.44, div.height ?? 0.26));
                  const offset = new THREE.Vector3(clampedX, 0.036 / 2 + wsDivH / 2, 0).applyAxisAngle(
                    new THREE.Vector3(0, 1, 0),
                    rotY,
                  );
                  mesh.position.copy(pos).add(offset);
                }
                el.style.cursor = "ew-resize";
              }
            }
          } else {
            const shelfHit = this.raycastShelfDragPoint();
            if (div && shelfHit && shelfHit.bookcase === div.bookcase) {
              const bc = this.getBookcase(div.bookcase);
              const innerHalfW = getBookcaseInnerHalfW(bc.width);
              const clampedX = Math.max(-innerHalfW + 0.05, Math.min(innerHalfW - 0.05, shelfHit.x));
              this.draggingDividerX = clampedX;
              const mesh = this.dividerMeshes.get(div.id);
              if (mesh) {
                const worldPt = bookcaseLocalToWorld(bc, clampedX, mesh.position.y, 0.005);
                mesh.position.x = worldPt.x;
                mesh.position.z = worldPt.z;
              }
              el.style.cursor = "ew-resize";
            }
          }
        } else if (
          this.camDrag.mode === "drag-shelf" &&
          this.draggingUid &&
          this.dragPlacement &&
          this.camDrag.moved >= 6
        ) {
          const obj = this.cases.get(this.draggingUid);
          const shelfHit = this.raycastShelfDragPoint();
          if (shelfHit && obj) {
            const bc = this.getBookcase(shelfHit.bookcase);
            const shelfTopYs = getShelfTopYs(bc.shelfCount);
            const resolved = this.resolveNonOverlappingPlacement(
              shelfHit.bookcase,
              shelfHit.shelf,
              shelfHit.x,
              shelfHit.z,
              this.dragPlacement.rotY,
              this.dragPlacement.flat,
              obj.dims,
              this.draggingUid,
            );
            this.dragPlacement.bookcase = shelfHit.bookcase;
            this.dragPlacement.shelf = shelfHit.shelf;
            this.dragPlacement.x = resolved.x;
            this.dragPlacement.z = resolved.z;
            this.dragPlacement.stackLevel = resolved.stackLevel;
            const cursorPos = bookcaseLocalToWorld(
              bc,
              resolved.x,
              (shelfTopYs[shelfHit.shelf] ?? 0) + 0.004,
              resolved.z,
            );
            this.placementCursor.position.copy(cursorPos);
            this.placementCursor.visible = true;
            el.style.cursor = "grabbing";
          }
        } else if (
          this.camDrag.mode === "drag-case-free" &&
          this.draggingUid &&
          this.dragPlacement &&
          this.camDrag.moved >= 6
        ) {
          // Arrasta livremente a caixinha ao longo da prateleira avulsa, mesa do PC, criado-mudo, topo de estante ou de volta pra estante!
          const obj = this.cases.get(this.draggingUid);
          const shelfHit = this.raycastShelfDragPoint();
          const surfHit = this.raycastFigureSurface();
          const shelfDist = shelfHit
            ? this.camera.position.distanceTo(
                bookcaseLocalToWorld(
                  this.getBookcase(shelfHit.bookcase),
                  shelfHit.x,
                  getShelfTopYs(this.getBookcase(shelfHit.bookcase).shelfCount)[shelfHit.shelf] ?? 1,
                  shelfHit.z,
                ),
              )
            : Infinity;
          const surfDist = surfHit
            ? this.camera.position.distanceTo(new THREE.Vector3(surfHit.x, surfHit.y, surfHit.z))
            : Infinity;

          if (surfHit && surfDist <= shelfDist && obj) {
            const safePos = this.resolveFreeCasePosition(
              surfHit,
              this.dragPlacement.rotY,
              this.dragPlacement.flat,
              obj.dims,
              this.draggingUid,
            );
            this.dragFreePos = safePos;
            this.placementCursor.position.set(safePos.x, safePos.y + 0.004, safePos.z);
            this.placementCursor.visible = true;
            el.style.cursor = "grabbing";
          } else if (shelfHit && obj) {
            const bc = this.getBookcase(shelfHit.bookcase);
            const shelfTopYs = getShelfTopYs(bc.shelfCount);
            const resolved = this.resolveNonOverlappingPlacement(
              shelfHit.bookcase,
              shelfHit.shelf,
              shelfHit.x,
              shelfHit.z,
              this.dragPlacement.rotY,
              this.dragPlacement.flat,
              obj.dims,
              this.draggingUid,
            );
            this.dragFreePos = null;
            this.dragPlacement.bookcase = shelfHit.bookcase;
            this.dragPlacement.shelf = shelfHit.shelf;
            this.dragPlacement.x = resolved.x;
            this.dragPlacement.z = resolved.z;
            this.dragPlacement.stackLevel = resolved.stackLevel;
            const cursorPos = bookcaseLocalToWorld(
              bc,
              resolved.x,
              (shelfTopYs[shelfHit.shelf] ?? 0) + 0.004,
              resolved.z,
            );
            this.placementCursor.position.copy(cursorPos);
            this.placementCursor.visible = true;
            el.style.cursor = "grabbing";
          }
        }
        return;
      }

      if (this.inspectingUid || this.inspectingFigureId || this.readingGuideBook) {
        this.hoveredUid = null;
        this.callbacks.onHover?.(null);
        this.clearEditableHighlights();
        return;
      }

      if (this.placingShopFurnitureDraft) {
        this.clearEditableHighlights();
        const floorPt = this.raycastFloorPoint();
        if (floorPt) {
          this.placingShopFurnitureDraft.x = floorPt.x;
          this.placingShopFurnitureDraft.z = floorPt.z;
          this.updateShopFurnitureGhostVisual();
          el.style.cursor = "copy";
        }
        return;
      }

      if (this.placingFurnitureDraft) {
        this.clearEditableHighlights();
        const floorPt = this.raycastFloorPoint();
        if (floorPt) {
          const spec = FURNITURE_SPECS[this.placingFurnitureDraft.id];
          const check = checkRoomItemCollision(
            {
              kind: "furniture",
              furnitureId: this.placingFurnitureDraft.id,
              x: floorPt.x,
              z: floorPt.z,
              rotY: this.placingFurnitureDraft.rotY,
              hw: spec.hw,
              hd: spec.hd,
            },
            this.bookcases,
            this.furnitureLayout,
          );
          this.placingFurnitureDraft.x = floorPt.x;
          this.placingFurnitureDraft.z = floorPt.z;
          this.placingFurnitureDraft.blocked = check.blocked;
          this.placingFurnitureDraft.reason = check.reason;
          this.updateFurnitureGhostVisual();
          this.callbacks.onFurnitureCollisionFeedback?.(
            check.blocked ? (check.reason ?? "Encostando em outro móvel") : null,
          );
          el.style.cursor = check.blocked ? "not-allowed" : "copy";
        }
        return;
      }

      if (this.placingBookcaseDraft) {
        this.clearEditableHighlights();
        const floorPt = this.raycastFloorPoint();
        if (floorPt) {
          const check = checkBookcaseCollision(
            {
              id: this.placingBookcaseDraft.id,
              x: floorPt.x,
              z: floorPt.z,
              rotY: this.placingBookcaseDraft.rotY,
              width: this.placingBookcaseDraft.width,
            },
            this.bookcases,
            this.furnitureLayout,
          );
          this.placingBookcaseDraft.x = floorPt.x;
          this.placingBookcaseDraft.z = floorPt.z;
          this.placingBookcaseDraft.blocked = check.blocked;
          this.placingBookcaseDraft.reason = check.reason;
          this.updateBookcaseGhostVisual();
          this.callbacks.onBookcaseCollisionFeedback?.(
            check.blocked ? (check.reason ?? "Encostando em outro móvel") : null,
          );
          el.style.cursor = check.blocked ? "not-allowed" : "copy";
        }
        return;
      }

      if (this.carryingUid) {
        this.clearEditableHighlights();
        const shelfHit = this.raycastShelfDragPoint();
        const surfHit = this.raycastFigureSurface();
        const shelfDist = shelfHit
          ? this.camera.position.distanceTo(
              bookcaseLocalToWorld(
                this.getBookcase(shelfHit.bookcase),
                shelfHit.x,
                getShelfTopYs(this.getBookcase(shelfHit.bookcase).shelfCount)[shelfHit.shelf] ?? 1,
                shelfHit.z,
              ),
            )
          : Infinity;
        const surfDist = surfHit
          ? this.camera.position.distanceTo(new THREE.Vector3(surfHit.x, surfHit.y, surfHit.z))
          : Infinity;

        if (shelfHit && shelfDist <= surfDist) {
          const bc = this.getBookcase(shelfHit.bookcase);
          const shelfTopYs = getShelfTopYs(bc.shelfCount);
          const cursorPos = bookcaseLocalToWorld(
            bc,
            shelfHit.x,
            (shelfTopYs[shelfHit.shelf] ?? 0) + 0.004,
            shelfHit.z,
          );
          this.placementCursor.position.copy(cursorPos);
          this.placementCursor.visible = true;
          el.style.cursor = "copy";
        } else if (surfHit) {
          const carryObj = this.cases.get(this.carryingUid);
          const rotTowardCam = Math.atan2(this.camPos.x - surfHit.x, this.camPos.z - surfHit.z);
          const safePos = carryObj
            ? this.resolveFreeCasePosition(
                surfHit,
                rotTowardCam + this.carryRotY,
                this.carryFlat,
                carryObj.dims,
                this.carryingUid,
              )
            : surfHit;
          this.placementCursor.position.set(safePos.x, safePos.y + 0.004, safePos.z);
          this.placementCursor.visible = true;
          el.style.cursor = "copy";
        } else {
          this.placementCursor.visible = false;
          el.style.cursor = "move";
        }
        return;
      }

      if (this.placingFigureMode) {
        this.clearEditableHighlights();
        const surf = this.raycastFigureSurface();
        if (surf) {
          this.placementCursor.position.set(surf.x, surf.y + 0.004, surf.z);
          this.placementCursor.visible = true;
          el.style.cursor = "copy";
        } else {
          this.placementCursor.visible = false;
        }
        return;
      }

      if (this.placingNewMode) {
        this.clearEditableHighlights();
        const shelfHit = this.raycastShelfDragPoint();
        if (shelfHit) {
          const bc = this.getBookcase(shelfHit.bookcase);
          const shelfTopYs = getShelfTopYs(bc.shelfCount);
          const cursorPos = bookcaseLocalToWorld(
            bc,
            shelfHit.x,
            (shelfTopYs[shelfHit.shelf] ?? 0) + 0.004,
            shelfHit.z,
          );
          this.placementCursor.position.copy(cursorPos);
          this.placementCursor.visible = true;
        } else {
          this.placementCursor.visible = false;
        }
        return;
      }

      // No modo Olho Mágico NUNCA mostra tooltip nem destaque de nenhuma caixinha, livro, série ou objeto!
      if (this.peepholeActive) {
        this.hoveredUid = null;
        this.callbacks.onHover?.(null);
        this.clearEditableHighlights();
        el.style.cursor = "grab";
        return;
      }

      // Hover com prioridade inteligente: alças de esticar, Action Figures e Plaquinhas mais próximos vencem caixinhas atrás!
      const hit = this.raycastCase();
      let caseBlockedByForeground = false;
      if (hit && !this.readOnly) {
        const figAhead = this.raycastActionFigure();
        if (figAhead && figAhead.distance <= hit.distance + 0.06) {
          caseBlockedByForeground = true;
        }
        if (!caseBlockedByForeground && this.labelsGroup.children.length > 0) {
          this.raycaster.setFromCamera(this.pointer, this.camera);
          const lHits = this.raycaster
            .intersectObjects(this.labelsGroup.children, true)
            .filter((h) => this.isHitReachable(h));
          if (
            lHits.length > 0 &&
            (lHits[0]!.distance <= hit.distance + 0.06 ||
              lHits.some((h) => Boolean(h.object.userData.shelfLabelResizeId)))
          ) {
            caseBlockedByForeground = true;
          }
        }
        if (!caseBlockedByForeground && this.stickersGroup.children.length > 0) {
          this.raycaster.setFromCamera(this.pointer, this.camera);
          const sHits = this.raycaster
            .intersectObjects(this.stickersGroup.children, true)
            .filter((h) => this.isHitReachable(h));
          if (sHits.length > 0 && sHits[0]!.distance <= hit.distance + 0.05) {
            caseBlockedByForeground = true;
          }
        }
      }

      if (hit && !caseBlockedByForeground) {
        this.clearEditableHighlights();
        this.hoveredUid = hit.uid;
        el.style.cursor = "grab";
        const obj = this.cases.get(hit.uid);
        if (obj) {
          const rect = el.getBoundingClientRect();
          this.callbacks.onHover?.({
            uid: obj.uid,
            title: obj.item.title,
            platform: obj.item.platform,
            badge: obj.item.badge,
            badgeColor: obj.item.badgeColor,
            bookcase: obj.item.placement.bookcase ?? 0,
            shelf: obj.item.placement.shelf,
            screenX: e.clientX - rect.left,
            screenY: e.clientY - rect.top,
          });
        }
      } else {
        this.hoveredUid = null;
        this.callbacks.onHover?.(null);
        this.updateEditableHighlight(e.clientX, e.clientY);
      }
    };

    const onUp = (e: PointerEvent) => {
      if (e.pointerType === "touch") {
        this.activeTouches.delete(e.pointerId);
        if (this.activeTouches.size < 2) {
          this.lastPinchDist = null;
        }
      }
      if (!this.camDrag || this.camDrag.pointerId !== e.pointerId) return;
      const drag = this.camDrag;
      this.camDrag = null;

      if (drag.mode === "drag-figure" && this.draggingFigureId && this.draggingFigurePos) {
        const fid = this.draggingFigureId;
        const nextPos = { ...this.draggingFigurePos };
        this.draggingFigureId = null;
        this.draggingFigurePos = null;
        this.placementCursor.visible = false;
        el.style.cursor = "move";
        if (drag.moved < 7) {
          this.callbacks.onActionFigureClick?.(fid);
        } else {
          this.callbacks.onActionFigureMove?.(fid, nextPos);
        }
        return;
      }

      if (drag.mode === "drag-wallshelf" && this.draggingWallShelfId) {
        const wsid = this.draggingWallShelfId;
        const nextPos = this.draggingWallShelfPos;
        this.draggingWallShelfId = null;
        this.draggingWallShelfPos = null;
        el.style.cursor = "move";
        if (drag.moved < 7 || !nextPos) {
          this.callbacks.onWallShelfClick?.(wsid);
        } else {
          this.callbacks.onWallShelfMove?.(wsid, nextPos);
        }
        return;
      }

      if (drag.mode === "drag-goals-plaque" && this.draggingGoalsPlaqueNext) {
        const nextGp = { ...this.draggingGoalsPlaqueNext };
        this.draggingGoalsPlaqueNext = null;
        el.style.cursor = "move";
        if (drag.moved < 7) {
          this.callbacks.onGoalsPlaqueClick?.();
        } else {
          this.goalsPlaqueTransform = nextGp;
          this.callbacks.onGoalsPlaqueMove?.(nextGp);
        }
        return;
      }

      if (drag.mode === "drag-sticker" && this.draggingStickerId && this.draggingStickerNext) {
        const sid = this.draggingStickerId;
        const nextSt = { ...this.draggingStickerNext };
        this.draggingStickerId = null;
        this.draggingStickerNext = null;
        el.style.cursor = "move";
        if (drag.moved < 7) {
          this.callbacks.onStickerClick?.(sid);
        } else {
          this.callbacks.onStickerMove?.(sid, nextSt);
        }
        return;
      }

      if (drag.mode === "resize-poster" && this.resizingPosterId && this.resizingPosterNext) {
        const pid = this.resizingPosterId;
        const nextDims = { ...this.resizingPosterNext };
        const grp = this.posterGroups.get(pid);
        if (grp) grp.scale.set(1, 1, 1);
        this.resizingPosterId = null;
        this.resizingPosterStart = null;
        this.resizingPosterNext = null;
        el.style.cursor = "move";
        if (drag.moved < 6) {
          this.callbacks.onPosterClick?.(pid);
        } else {
          this.callbacks.onPosterResize?.(pid, nextDims);
        }
        return;
      }

      if (drag.mode === "drag-poster" && this.draggingPosterId && this.draggingPosterPos) {
        const pid = this.draggingPosterId;
        const nextPos = { ...this.draggingPosterPos };
        this.draggingPosterId = null;
        this.draggingPosterPos = null;
        el.style.cursor = "move";
        if (drag.moved < 7) {
          this.callbacks.onPosterClick?.(pid);
        } else {
          this.callbacks.onPosterMove?.(pid, nextPos);
        }
        return;
      }

      if (drag.mode === "resize-label" && this.resizingLabelId) {
        const lid = this.resizingLabelId;
        const nextW = this.resizingLabelNextW;
        const mesh = this.labelMeshes.get(lid);
        if (mesh) mesh.scale.x = 1;
        this.resizingLabelId = null;
        el.style.cursor = "move";
        if (drag.moved < 5) {
          this.callbacks.onLabelClick?.(lid);
        } else {
          this.callbacks.onLabelResize?.(lid, nextW);
        }
        return;
      }

      if (drag.mode === "resize-sticker" && this.resizingStickerId) {
        const sid = this.resizingStickerId;
        const nextSz = this.resizingStickerNextSize;
        const mesh = this.stickerMeshes.get(sid);
        if (mesh) mesh.scale.set(1, 1, 1);
        this.resizingStickerId = null;
        el.style.cursor = "move";
        if (drag.moved < 5) {
          this.callbacks.onStickerClick?.(sid);
        } else {
          this.callbacks.onStickerResize?.(sid, nextSz);
        }
        return;
      }

      if (drag.mode === "resize-rug" && this.resizingRug) {
        const nextScale = { ...this.resizingRugNext };
        this.resizingRug = false;
        el.style.cursor = "move";
        if (drag.moved < 5) {
          this.callbacks.onFurnitureClick?.("rug");
        } else {
          this.callbacks.onRugResize?.(nextScale);
        }
        return;
      }

      if (drag.mode === "drag-label" && this.draggingLabelId && this.draggingLabelNext) {
        const lblId = this.draggingLabelId;
        const nextLbl = { ...this.draggingLabelNext };
        this.draggingLabelId = null;
        this.draggingLabelNext = null;
        el.style.cursor = "move";
        if (drag.moved < 7) {
          this.callbacks.onLabelClick?.(lblId);
        } else {
          this.callbacks.onLabelMove?.(lblId, nextLbl);
        }
        return;
      }

      if (drag.mode === "drag-divider" && this.draggingDividerId) {
        const divId = this.draggingDividerId;
        const nextX = this.draggingDividerX;
        this.draggingDividerId = null;
        el.style.cursor = "move";
        if (drag.moved < 7) {
          this.callbacks.onDividerClick?.(divId);
        } else {
          this.callbacks.onDividerMove?.(divId, nextX);
        }
        return;
      }

      if (
        (drag.mode === "drag-shelf" || drag.mode === "drag-case-free") &&
        this.draggingUid &&
        this.dragPlacement
      ) {
        const uid = this.draggingUid;
        const committed = { ...this.dragPlacement };
        const freePos = drag.mode === "drag-case-free" ? this.dragFreePos : null;
        this.draggingUid = null;
        this.dragPlacement = null;
        this.dragFreePos = null;
        this.placementCursor.visible = false;
        el.style.cursor = "grab";
        if (drag.moved < 7) {
          this.callbacks.onInspectStart?.(uid);
        } else {
          this.callbacks.onPlacementCommit?.(uid, { ...committed, freePos });
        }
        return;
      }

      // Clique curto no fundo (sem arrastar a câmera) -> se estiver carregando caixinha, pousa ela na superfície clicada!
      this.clearEditableHighlights();
      if (
        drag.mode === "camera" &&
        drag.button === 0 &&
        drag.moved < 6 &&
        this.carryingUid
      ) {
        const uid = this.carryingUid;
        const obj = this.cases.get(uid);
        if (obj) {
          const shelfHit = this.raycastShelfDragPoint();
          const surfHit = this.raycastFigureSurface();
          const shelfDist = shelfHit
            ? this.camera.position.distanceTo(
                bookcaseLocalToWorld(
                  this.getBookcase(shelfHit.bookcase),
                  shelfHit.x,
                  getShelfTopYs(this.getBookcase(shelfHit.bookcase).shelfCount)[shelfHit.shelf] ?? 1,
                  shelfHit.z,
                ),
              )
            : Infinity;
          const surfDist = surfHit
            ? this.camera.position.distanceTo(new THREE.Vector3(surfHit.x, surfHit.y, surfHit.z))
            : Infinity;

          if (shelfHit && shelfDist <= surfDist) {
            const resolved = this.resolveNonOverlappingPlacement(
              shelfHit.bookcase,
              shelfHit.shelf,
              shelfHit.x,
              shelfHit.z,
              this.carryRotY,
              this.carryFlat,
              obj.dims,
              uid,
            );
            this.carryingUid = null;
            this.placementCursor.visible = false;
            this.callbacks.onPlacementCommit?.(uid, {
              bookcase: shelfHit.bookcase,
              shelf: shelfHit.shelf,
              x: resolved.x,
              z: resolved.z,
              rotY: this.carryRotY,
              flat: this.carryFlat,
              stackLevel: resolved.stackLevel,
              freePos: null,
            });
            return;
          }
          if (surfHit) {
            const rotTowardCam = Math.atan2(this.camPos.x - surfHit.x, this.camPos.z - surfHit.z);
            const finalRotY = rotTowardCam + this.carryRotY;
            const safePos = this.resolveFreeCasePosition(
              surfHit,
              finalRotY,
              this.carryFlat,
              obj.dims,
              uid,
            );
            this.carryingUid = null;
            this.placementCursor.visible = false;
            this.callbacks.onPlacementCommit?.(uid, {
              bookcase: obj.item.placement.bookcase ?? 0,
              shelf: obj.item.placement.shelf,
              x: obj.item.placement.x,
              z: obj.item.placement.z,
              rotY: finalRotY,
              flat: this.carryFlat,
              stackLevel: 0,
              freePos: safePos,
            });
            return;
          }
        }
        return;
      }

      if (
        drag.mode === "camera" &&
        drag.button === 0 &&
        drag.moved < 6 &&
        this.placingPosterMode
      ) {
        const wHit = this.raycastWallPoint();
        if (wHit) {
          this.placingPosterMode = false;
          this.callbacks.onPlacePosterAt?.({ wall: wHit.wall, u: wHit.u, y: wHit.y });
        }
        return;
      }

      if (
        drag.mode === "camera" &&
        drag.button === 0 &&
        drag.moved < 6 &&
        this.placingShopFurnitureDraft
      ) {
        const fPt = this.raycastFloorPoint();
        if (fPt) {
          const d = this.placingShopFurnitureDraft;
          this.placingShopFurnitureDraft = null;
          this.bookcaseGhostGroup.visible = false;
          this.callbacks.onPlaceShopFurnitureAt?.({
            kind: d.kind,
            movingId: d.movingId,
            x: Number(fPt.x.toFixed(2)),
            z: Number(fPt.z.toFixed(2)),
            rotY: d.rotY,
          });
        }
        return;
      }

      if (
        drag.mode === "camera" &&
        drag.button === 0 &&
        drag.moved < 6 &&
        this.pendingStickerMesh
      ) {
        const surf = this.raycastStickerSurface();
        if (surf) {
          this.callbacks.onPlaceStickerAt?.(surf);
        }
        return;
      }

      if (
        drag.mode === "camera" &&
        drag.button === 0 &&
        drag.moved < 6 &&
        !this.inspectingUid &&
        !this.placingNewMode
      ) {
        this.handleShortSceneClick(e.clientX, e.clientY);
      }
    };

    const onWheel = (e: WheelEvent) => {
      if (this.peepholeActive) {
        e.preventDefault();
        return;
      }
      if (this.inspectingUid || this.inspectingFigureId || this.readingGuideBook) return;
      e.preventDefault();
      // Scroll caminha suavemente na direção que o jogador está olhando!
      const step = e.deltaY * 0.0024;
      const forward = new THREE.Vector3(0, 0, -1).applyEuler(
        new THREE.Euler(this.desiredPitch, this.desiredYaw, 0, "YXZ"),
      );
      this.desiredPos.addScaledVector(forward, -step);
      this.clampCameraPosition(this.desiredPos);
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      const k = e.key.toLowerCase();
      if (k === " " && !this.inspectingUid) {
        // Evita rolar a página quando o usuário sobe a câmera com Espaço (se o canvas foi interagido)
        if (document.activeElement === el || this.container.contains(document.activeElement)) {
          e.preventDefault();
        }
      }
      this.keysPressed.add(k);

      if (this.placingShopFurnitureDraft) {
        if (k === "q") this.rotatePlacingShopFurniture(-Math.PI / 4);
        if (k === "e") this.rotatePlacingShopFurniture(Math.PI / 4);
        if (k === "r") this.rotatePlacingShopFurniture(Math.PI / 2);
      }

      if (this.placingFurnitureDraft) {
        if (k === "q") this.rotatePlacingFurniture(-Math.PI / 4);
        if (k === "e") this.rotatePlacingFurniture(Math.PI / 4);
        if (k === "r") this.rotatePlacingFurniture(Math.PI / 2);
      }

      if (this.placingBookcaseDraft) {
        if (k === "q") this.rotatePlacingBookcase(-Math.PI / 4);
        if (k === "e") this.rotatePlacingBookcase(Math.PI / 4);
        if (k === "r") this.rotatePlacingBookcase(Math.PI / 2);
      }

      if (this.draggingFigureId && this.draggingFigurePos) {
        if (k === "q") this.draggingFigurePos.rotY -= Math.PI / 8;
        if (k === "e") this.draggingFigurePos.rotY += Math.PI / 8;
        const grp = this.figureRoots.get(this.draggingFigureId);
        if (grp) grp.rotation.y = this.draggingFigurePos.rotY;
      }

      if (this.placingFigureMode) {
        if (k === "q") this.placingFigureRotY -= Math.PI / 8;
        if (k === "e") this.placingFigureRotY += Math.PI / 8;
      }

      if (this.carryingUid) {
        if (k === "q") this.carryRotY -= Math.PI / 8;
        if (k === "e") this.carryRotY += Math.PI / 8;
        if (k === "r") this.carryFlat = !this.carryFlat;
      }

      if (this.draggingUid && this.dragPlacement) {
        const obj = this.cases.get(this.draggingUid);
        if (k === "q") this.dragPlacement.rotY -= Math.PI / 12;
        if (k === "e") this.dragPlacement.rotY += Math.PI / 12;
        if (k === "r") {
          this.dragPlacement.flat = !this.dragPlacement.flat;
          if (!this.dragPlacement.flat) {
            this.dragPlacement.rotY = Math.PI / 2;
            this.dragPlacement.stackLevel = 0;
          }
        }
        if (obj && (k === "q" || k === "e" || k === "r")) {
          if (this.dragFreePos) {
            this.dragFreePos = this.resolveFreeCasePosition(
              this.dragFreePos,
              this.dragPlacement.rotY,
              this.dragPlacement.flat,
              obj.dims,
              this.draggingUid,
            );
          } else {
            const resolved = this.resolveNonOverlappingPlacement(
              this.dragPlacement.bookcase,
              this.dragPlacement.shelf,
              this.dragPlacement.x,
              this.dragPlacement.z,
              this.dragPlacement.rotY,
              this.dragPlacement.flat,
              obj.dims,
              this.draggingUid,
            );
            this.dragPlacement.x = resolved.x;
            this.dragPlacement.z = resolved.z;
            this.dragPlacement.stackLevel = resolved.stackLevel;
          }
        }
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      this.keysPressed.delete(e.key.toLowerCase());
    };

    el.tabIndex = 0;
    el.addEventListener("contextmenu", onContextMenu);
    el.addEventListener("pointerdown", onDown);
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerup", onUp);
    el.addEventListener("pointercancel", onUp);
    el.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);

    this.resizeObserver = new ResizeObserver(() => {
      if (this.disposed) return;
      const w = Math.max(300, this.container.clientWidth);
      const h = Math.max(380, this.container.clientHeight);
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h);
    });
    this.resizeObserver.observe(this.container);

    this.unbindEvents = () => {
      el.removeEventListener("contextmenu", onContextMenu);
      el.removeEventListener("pointerdown", onDown);
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerup", onUp);
      el.removeEventListener("pointercancel", onUp);
      el.removeEventListener("wheel", onWheel);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      this.resizeObserver?.disconnect();
    };
  }

  private unbindEvents = () => {};

  /* ---------------- Loop de animação 60fps ---------------- */

  private loop = (now: number) => {
    if (this.disposed) return;
    this.raf = requestAnimationFrame(this.loop);
    const dt = Math.min((now - this.lastTime) / 1000, 0.06);
    this.lastTime = now;
    const damp = 1 - Math.exp(-dt * 10);
    // Avança todos os GIFs animados em quadros, adesivos, papéis de parede, tela do PC, tapete e edredom!
    tickAllAnimatedGifs(dt * 1000);

    // Atualiza o relógio em tempo real do usuário na telinha do PC gamer!
    if (this.pcShowTaskbar && this.pcScreenCanvas && this.pcScreenTex) {
      this.pcClockCheckAccum += dt;
      if (this.pcClockCheckAccum >= 1.0) {
        this.pcClockCheckAccum = 0;
        const clk = getUserLocalClock();
        if (clk.key !== this.pcLastClockKey) {
          this.pcLastClockKey = clk.key;
          drawPcScreenCanvas(
            this.pcScreenCanvas,
            this.pcLoadedImg,
            this.pcGlowColor,
            this.pcShowTaskbar,
            this.isMobile,
          );
          this.pcScreenTex.needsUpdate = true;
        }
      }
    }

    // Governador adaptativo de FPS no celular (ajusta a qualidade sozinho conforme a potência real!)
    if (this.isMobile && this.qualityMode === "auto" && !document.hidden) {
      this.fpsFrames++;
      this.fpsElapsed += dt;
      if (this.fpsUpgradeCooldown > 0) this.fpsUpgradeCooldown -= dt;
      if (this.fpsElapsed >= 1.6) {
        const avgFps = this.fpsFrames / this.fpsElapsed;
        this.fpsFrames = 0;
        this.fpsElapsed = 0;

        if (avgFps < 38) {
          this.fpsGoodWindows = 0;
          this.fpsUpgradeCooldown = 7;
          if (this.mobileTier === "high") {
            this.applyMobileQualityTier("medium");
          } else if (this.mobileTier === "medium") {
            this.applyMobileQualityTier("low");
          } else if (this.lowPixelScale > 0.72) {
            this.lowPixelScale = 0.7;
            this.applyMobileQualityTier("low");
          }
        } else if (avgFps >= 53 && this.fpsUpgradeCooldown <= 0) {
          this.fpsGoodWindows++;
          if (this.fpsGoodWindows >= 2) {
            this.fpsGoodWindows = 0;
            if (this.mobileTier === "low") {
              this.lowPixelScale = 0.85;
              this.applyMobileQualityTier("medium");
            } else if (
              this.mobileTier === "medium" &&
              (this.initialMobileTier === "high" || avgFps >= 57)
            ) {
              this.applyMobileQualityTier("high");
            }
          }
        } else {
          this.fpsGoodWindows = 0;
        }
      }
    }

    // Caminhada livre em primeira pessoa pelo quarto todo (desabilitada durante Olho Mágico e viagem de Elevador!)
    if (
      !this.inspectingUid &&
      !this.inspectingFigureId &&
      !this.readingGuideBook &&
      !this.peepholeActive &&
      !this.elevatorRiding
    ) {
      const walkSpeed = (this.isMobile ? 2.75 : 2.35) * dt;
      const turnYawSpeed = 2.2 * dt;
      const turnPitchSpeed = 1.55 * dt;
      const verticalSpeed = 1.45 * dt;

      // Alavanca DIREITA (celular): gira 360° e olha pra cima/baixo!
      if (Math.abs(this.virtualLookYaw) > 0.06) {
        this.desiredYaw -= this.virtualLookYaw * turnYawSpeed;
      }
      if (Math.abs(this.virtualLookPitch) > 0.06) {
        this.desiredPitch = Math.max(
          -1.22,
          Math.min(1.22, this.desiredPitch + this.virtualLookPitch * turnPitchSpeed),
        );
      }

      const fwdX = -Math.sin(this.desiredYaw);
      const fwdZ = -Math.cos(this.desiredYaw);
      const rightX = Math.cos(this.desiredYaw);
      const rightZ = -Math.sin(this.desiredYaw);

      let moved = false;
      if (this.keysPressed.has("w") || this.keysPressed.has("arrowup")) {
        this.desiredPos.x += fwdX * walkSpeed;
        this.desiredPos.z += fwdZ * walkSpeed;
        moved = true;
      }
      if (this.keysPressed.has("s") || this.keysPressed.has("arrowdown")) {
        this.desiredPos.x -= fwdX * walkSpeed;
        this.desiredPos.z -= fwdZ * walkSpeed;
        moved = true;
      }
      if (this.keysPressed.has("a") || this.keysPressed.has("arrowleft")) {
        this.desiredPos.x -= rightX * walkSpeed;
        this.desiredPos.z -= rightZ * walkSpeed;
        moved = true;
      }
      if (this.keysPressed.has("d") || this.keysPressed.has("arrowright")) {
        this.desiredPos.x += rightX * walkSpeed;
        this.desiredPos.z += rightZ * walkSpeed;
        moved = true;
      }

      // Subir e descer a altura dos olhos ao longo da estante (sem conflitar ao girar caixa!)
      const canVertKeys = !this.draggingUid && !this.carryingUid;
      if (
        this.keysPressed.has("pageup") ||
        (canVertKeys && (this.keysPressed.has("e") || this.keysPressed.has(" ")))
      ) {
        this.desiredPos.y += verticalSpeed;
        moved = true;
      }
      if (
        this.keysPressed.has("pagedown") ||
        this.keysPressed.has("c") ||
        this.keysPressed.has("shift") ||
        (canVertKeys && this.keysPressed.has("q"))
      ) {
        this.desiredPos.y -= verticalSpeed;
        moved = true;
      }

      // Alavanca ESQUERDA (celular): anda livremente em todas as direções (frente/trás/lados)!
      if (Math.abs(this.virtualForward) > 0.06 || Math.abs(this.virtualStrafe) > 0.06) {
        this.desiredPos.x += (fwdX * this.virtualForward + rightX * this.virtualStrafe) * walkSpeed;
        this.desiredPos.z += (fwdZ * this.virtualForward + rightZ * this.virtualStrafe) * walkSpeed;
        moved = true;
      }
      if (Math.abs(this.virtualVertical) > 0.04) {
        this.desiredPos.y += this.virtualVertical * verticalSpeed;
        moved = true;
      }

      if (moved) {
        if (this.seatedCinemaSeat) {
          this.seatedCinemaSeat = null;
          this.callbacks.onSeatChange?.(null);
        }
        this.clampCameraPosition(this.desiredPos);
      }
    }

    // No modo Olho Mágico, limita o ângulo de visão para parecer um olho mágico real na porta!
    if (this.peepholeActive) {
      this.desiredYaw = Math.max(-0.72, Math.min(0.72, this.desiredYaw));
      this.desiredPitch = Math.max(-0.46, Math.min(0.44, this.desiredPitch));
    }

    // Auto-abre a porta do quarto / cinema / elevador quando o jogador chega perto (respeitando bloqueio de visitante!)
    if (!this.doorEntryAnim && !this.peepholeActive && !this.elevatorRiding) {
      const distBedDoor = Math.hypot(
        this.camPos.x - DOOR_CENTER_X,
        this.camPos.z - CORRIDOR_START_Z,
      );
      const canAutoOpenBed = !this.corridorVisitorLocked || this.bedroomUnlockedByHost;
      if (canAutoOpenBed && distBedDoor < 1.35) {
        this.doorTargetOpen = true;
        this.doorAutoCloseTimer = Math.max(this.doorAutoCloseTimer, 2.2);
      }
      const distCinDoor = Math.hypot(
        this.camPos.x - CINEMA_DOOR_X,
        this.camPos.z - CORRIDOR_END_Z,
      );
      if (!this.corridorVisitorLocked && distCinDoor < 1.65) {
        this.cinemaDoorTargetOpen = true;
        this.cinemaDoorTimer = Math.max(this.cinemaDoorTimer, 2.8);
      }
      const distElev = Math.hypot(
        this.camPos.x - -ROOM_HALF_W,
        this.camPos.z - CORRIDOR_MID_Z,
      );
      if (distElev < 1.55) {
        this.elevatorDoorTargetOpen = true;
        this.elevatorDoorTimer = Math.max(this.elevatorDoorTimer, 3.2);
      }
    }

    // Animação suave da porta do Elevador + detecção de entrada na cabine 3D!
    if (this.elevatorDoorTimer > 0 && !this.elevatorRiding) {
      this.elevatorDoorTimer = Math.max(0, this.elevatorDoorTimer - dt);
      if (this.elevatorDoorTimer === 0 && !this.insideElevator) {
        this.elevatorDoorTargetOpen = false;
      }
    }
    const targetElevOpen = this.elevatorDoorTargetOpen && !this.elevatorRiding ? 1 : 0;
    this.elevatorDoorOpen += (targetElevOpen - this.elevatorDoorOpen) * (1 - Math.exp(-dt * 4.8));
    this.cinemaComplex?.setElevatorOpenAmount(this.elevatorDoorOpen);

    const nowInElev =
      this.camPos.x < -ROOM_HALF_W - 0.16 &&
      Math.abs(this.camPos.z - CORRIDOR_MID_Z) < 0.85;
    if (nowInElev !== this.insideElevator) {
      this.insideElevator = nowInElev;
      this.callbacks.onElevatorPanelChange?.(nowInElev);
    }

    // Animação suave da porta dupla da Sala de Cinema
    if (this.cinemaDoorTimer > 0) {
      this.cinemaDoorTimer = Math.max(0, this.cinemaDoorTimer - dt);
      if (this.cinemaDoorTimer === 0) this.cinemaDoorTargetOpen = false;
    }
    const targetCinOpen = this.cinemaDoorTargetOpen ? 1 : 0;
    this.cinemaDoorOpen += (targetCinOpen - this.cinemaDoorOpen) * (1 - Math.exp(-dt * 5.2));
    this.cinemaComplex?.setDoorOpenAmount(this.cinemaDoorOpen);

    // Detecta mudança de cômodo (Quarto <-> Corredor <-> Sala de Cinema) ou abertura/fechamento de portas e atualiza iluminação isolada!
    const nextZone: "bedroom" | "corridor" | "cinema" =
      this.camPos.z >= CORRIDOR_END_Z
        ? "cinema"
        : this.camPos.z >= CORRIDOR_START_Z
          ? "corridor"
          : "bedroom";
    const nowBedOpen = this.doorOpenAngle > 0.04;
    const nowCinOpen = this.cinemaDoorOpen > 0.04;
    const nowElevOpen = this.elevatorDoorOpen > 0.04 || this.insideElevator;
    if (
      nextZone !== this.currentZone ||
      nowBedOpen !== this.lastBedDoorOpenForLight ||
      nowCinOpen !== this.lastCinDoorOpenForLight ||
      nowElevOpen !== this.lastElevDoorOpenForLight
    ) {
      const zoneChanged = nextZone !== this.currentZone;
      this.currentZone = nextZone;
      this.lastBedDoorOpenForLight = nowBedOpen;
      this.lastCinDoorOpenForLight = nowCinOpen;
      this.lastElevDoorOpenForLight = nowElevOpen;
      this.applyLightingLevels();
      if (zoneChanged) this.callbacks.onZoneChange?.(nextZone);
    }

    // Animação de entrada do visitante vindo POR TRÁS DA PORTA (do corredor pra dentro do quarto!)
    if (this.doorEntryAnim) {
      this.doorEntryAnim.t = Math.min(1, this.doorEntryAnim.t + dt / 1.35);
      const ease = 0.5 - 0.5 * Math.cos(this.doorEntryAnim.t * Math.PI);
      const curZ =
        this.doorEntryAnim.startZ + (this.doorEntryAnim.endZ - this.doorEntryAnim.startZ) * ease;
      this.camPos.set(DOOR_CENTER_X, 1.24, curZ);
      this.desiredPos.set(DOOR_CENTER_X, 1.24, curZ);
      this.camYaw = 0;
      this.desiredYaw = 0;
      if (this.doorEntryAnim.t >= 1) {
        this.doorEntryAnim = null;
      }
    } else {
      // Amortecimento suave da câmera em primeira pessoa
      this.camPos.lerp(this.desiredPos, damp);
      this.camYaw += (this.desiredYaw - this.camYaw) * damp;
      this.camPitch += (this.desiredPitch - this.camPitch) * damp;
    }

    this.camera.position.copy(this.camPos);
    if (this.elevatorRiding) {
      // Vibração sutil e realista da cabine do elevador se movendo!
      this.camera.position.y += Math.sin(now * 0.045) * 0.008;
      this.camera.position.x += Math.cos(now * 0.032) * 0.003;
    }
    this.camera.rotation.set(this.camPitch, this.camYaw, 0, "YXZ");

    const camForward = new THREE.Vector3(0, 0, -1).applyQuaternion(this.camera.quaternion);
    const camRight = new THREE.Vector3(1, 0, 0).applyQuaternion(this.camera.quaternion);
    const camUp = new THREE.Vector3(0, 1, 0).applyQuaternion(this.camera.quaternion);

    for (const obj of this.cases.values()) {
      if (this.inspectingUid === obj.uid) {
        const isMultiTray = obj.discSlots.length >= 2;
        const handDist = this.handMediaPulled ? 0.92 : this.handOpen && isMultiTray ? 0.86 : 0.72;
        const sideShift = this.handMediaPulled
          ? -0.14
          : this.handOpen
            ? isMultiTray
              ? 0.13
              : 0.09
            : 0;
        obj.targetPos
          .copy(this.camera.position)
          .addScaledVector(camForward, handDist)
          .addScaledVector(camRight, sideShift)
          .addScaledVector(camUp, -0.02);

        const handEuler = new THREE.Euler(this.handRotX, this.handRotY, 0, "YXZ");
        obj.targetQuat
          .copy(this.camera.quaternion)
          .multiply(new THREE.Quaternion().setFromEuler(handEuler));

        obj.root.position.lerp(obj.targetPos, damp);
        obj.root.quaternion.slerp(obj.targetQuat, damp);

        // Abre amplamente (~168°) pra exibir os dois lados internos (Memory Card / 2 discos!)
        const desiredLid = this.handOpen ? (isMultiTray ? -2.95 : -2.82) : 0;
        obj.lidAngle += (desiredLid - obj.lidAngle) * damp;
        obj.lidPivot.rotation.y = obj.lidAngle;

        // Só exibe interior (berços, Memory Card, presilhas, manual e discos) quando a tampa abre!
        const interiorVisible = this.handOpen || obj.lidAngle < -0.14;
        obj.rightInteriorGroup.visible = interiorVisible;
        obj.leftInteriorGroup.visible = this.handOpen || obj.lidAngle < -0.1;

        const desiredPull = this.handMediaPulled ? 1 : 0;
        obj.mediaPull += (desiredPull - obj.mediaPull) * damp;

        // Identifica qual slot físico de disco está sendo puxado pra frente!
        const activeSlot =
          obj.discSlots.find((s) => s.discIndex === obj.pulledDiscIndex) ??
          obj.discSlots.find((s) => s.side === "right") ??
          obj.discSlots[0];

        for (const slot of obj.discSlots) {
          const isPulledSlot = activeSlot === slot && obj.mediaPull > 0.02;
          if (isPulledSlot) {
            if (slot.side === "right") {
              slot.group.position.set(
                slot.restPos.x + obj.mediaPull * 0.22,
                slot.restPos.y * (1 - obj.mediaPull) + Math.sin(now * 0.0025) * 0.007 * obj.mediaPull,
                slot.restPos.z + obj.mediaPull * 0.28,
              );
              slot.group.rotation.set(
                obj.mediaRotX * obj.mediaPull,
                slot.restRotY + obj.mediaRotY * obj.mediaPull,
                0,
              );
            } else {
              // Disco da bandeja esquerda sai para frente (-Z no espaço local da tampa aberta!)
              slot.group.position.set(
                slot.restPos.x - obj.mediaPull * 0.06,
                slot.restPos.y * (1 - obj.mediaPull) + Math.sin(now * 0.0025) * 0.007 * obj.mediaPull,
                slot.restPos.z - obj.mediaPull * 0.3,
              );
              slot.group.rotation.set(
                obj.mediaRotX * obj.mediaPull,
                slot.restRotY + obj.mediaRotY * obj.mediaPull,
                0,
              );
            }
            slot.group.scale.setScalar(1 + obj.mediaPull * 0.22);
          } else {
            slot.group.position.copy(slot.restPos);
            slot.group.rotation.set(0, slot.restRotY, 0);
            slot.group.scale.setScalar(1);
          }
        }
        continue;
      }

      // Fecha tampa e oculta TODO o interior quando na estante!
      if (Math.abs(obj.lidAngle) > 0.005) {
        obj.lidAngle += (0 - obj.lidAngle) * damp;
        obj.lidPivot.rotation.y = obj.lidAngle;
      }
      if (obj.mediaPull > 0.01) {
        obj.mediaPull += (0 - obj.mediaPull) * damp;
      }
      for (const slot of obj.discSlots) {
        slot.group.position.copy(slot.restPos);
        slot.group.rotation.set(0, slot.restRotY, 0);
        slot.group.scale.setScalar(1);
      }
      const interiorOpen = obj.lidAngle < -0.14;
      obj.rightInteriorGroup.visible = interiorOpen;
      obj.leftInteriorGroup.visible = obj.lidAngle < -0.1;

      if (this.carryingUid === obj.uid) {
        // Carregando a caixinha na mão enquanto anda livremente pelo quarto!
        const bobY = Math.sin(now * 0.0055) * 0.008;
        const carryPos = this.camera.position
          .clone()
          .addScaledVector(camForward, 0.52)
          .addScaledVector(camRight, 0.19)
          .addScaledVector(camUp, -0.15 + bobY);
        const carryQuat = this.camera.quaternion
          .clone()
          .multiply(
            new THREE.Quaternion().setFromEuler(
              new THREE.Euler(
                this.carryFlat ? -Math.PI / 2 + 0.25 : 0.1,
                -0.38 + this.carryRotY,
                0,
                "YXZ",
              ),
            ),
          );
        obj.root.position.lerp(carryPos, 1 - Math.exp(-dt * 16));
        obj.root.quaternion.slerp(carryQuat, 1 - Math.exp(-dt * 16));
      } else if (this.draggingUid === obj.uid && this.dragPlacement) {
        const nextPlacement: RoomPlacement = {
          ...obj.item.placement,
          ...this.dragPlacement,
          freePos: this.dragFreePos,
        };
        const bc = this.getBookcase(nextPlacement.bookcase ?? 0);
        const under = this.dragFreePos ? 0 : this.getStackUnderHeight(nextPlacement, obj.dims, obj.uid);
        const tf = computeShelfTransform(nextPlacement, obj.dims, bc, under);
        tf.pos.y += this.dragFreePos ? 0.032 : 0.045;
        obj.root.position.lerp(tf.pos, 1 - Math.exp(-dt * 18));
        obj.root.quaternion.slerp(tf.quat, 1 - Math.exp(-dt * 16));
      } else {
        const hoverOffset = this.hoveredUid === obj.uid && !obj.item.placement.freePos ? 0.045 : 0;
        const pos = obj.targetPos.clone();
        if (hoverOffset > 0) {
          const bc = this.getBookcase(obj.item.placement.bookcase ?? 0);
          pos.x += Math.sin(bc.rotY) * hoverOffset;
          pos.z += Math.cos(bc.rotY) * hoverOffset;
        }
        obj.root.position.lerp(pos, damp);
        obj.root.quaternion.slerp(obj.targetQuat, damp);
      }
    }

    // Animação suave dos Action Figures 3D (pegar na mão pra girar 360°, CARREGAR andando pelo quarto ou devolver!)
    const figDamp = 1 - Math.exp(-dt * 14);
    for (const fig of this.activeFigures) {
      const grp = this.figureRoots.get(fig.id);
      if (!grp || this.draggingFigureId === fig.id) continue;
      if (this.placingFigureMode && this.carryingFigureMovingId === fig.id) {
        // Carregando este Action Figure na mão enquanto anda livremente!
        const bobY = Math.sin(now * 0.0055) * 0.008;
        const carryPos = this.camera.position
          .clone()
          .addScaledVector(camForward, 0.58)
          .addScaledVector(camRight, 0.2)
          .addScaledVector(camUp, -0.22 + bobY);
        const carryQuat = this.camera.quaternion
          .clone()
          .multiply(
            new THREE.Quaternion().setFromEuler(
              new THREE.Euler(0.08, -0.25 + this.placingFigureRotY, 0, "YXZ"),
            ),
          );
        grp.position.lerp(carryPos, figDamp);
        grp.quaternion.slerp(carryQuat, figDamp);
        grp.scale.lerp(new THREE.Vector3(0.75, 0.75, 0.75), figDamp);
        continue;
      }
      if (this.inspectingFigureId === fig.id) {
        const handPos = this.camera.position
          .clone()
          .addScaledVector(camForward, 0.56)
          .addScaledVector(camUp, -0.115);
        const handQuat = this.camera.quaternion
          .clone()
          .multiply(
            new THREE.Quaternion().setFromEuler(
              new THREE.Euler(this.figureHandRotX, this.figureHandRotY, 0, "YXZ"),
            ),
          );
        grp.position.lerp(handPos, figDamp);
        grp.quaternion.slerp(handQuat, figDamp);
        const targetSc = 1.08;
        grp.scale.lerp(new THREE.Vector3(targetSc, targetSc, targetSc), figDamp);
      } else {
        const restPos = new THREE.Vector3(fig.x, fig.y, fig.z);
        const restQuat = new THREE.Quaternion().setFromAxisAngle(
          new THREE.Vector3(0, 1, 0),
          fig.rotY,
        );
        const restSc = Math.max(0.55, Math.min(2.2, fig.scale || 1));
        grp.position.lerp(restPos, figDamp);
        grp.quaternion.slerp(restQuat, figDamp);
        grp.scale.lerp(new THREE.Vector3(restSc, restSc, restSc), figDamp);
      }
    }

    // Action Figure NOVO sendo carregado na mão enquanto anda pelo quarto!
    if (this.placingFigureMode && this.carryingFigureGroup) {
      const bobY = Math.sin(now * 0.0055) * 0.008;
      const carryPos = this.camera.position
        .clone()
        .addScaledVector(camForward, 0.58)
        .addScaledVector(camRight, 0.2)
        .addScaledVector(camUp, -0.22 + bobY);
      const carryQuat = this.camera.quaternion
        .clone()
        .multiply(
          new THREE.Quaternion().setFromEuler(
            new THREE.Euler(0.08, -0.25 + this.placingFigureRotY, 0, "YXZ"),
          ),
        );
      this.carryingFigureGroup.position.lerp(carryPos, figDamp);
      this.carryingFigureGroup.quaternion.slerp(carryQuat, figDamp);
      this.carryingFigureGroup.scale.setScalar(0.75);
    }

    // Marcações VERDES CHAMATIVAS de esticar (plaquinhas, quadros, adesivos e tapete): aparecem piscando quando o cursor chega perto!
    const resizeBlinkOpacity = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(now * 0.011));
    const activeLblId =
      this.resizingLabelId ??
      (this.hoveredResizeTarget?.kind === "label" ? this.hoveredResizeTarget.id : null);
    for (const [id, mesh] of this.labelResizeVisuals) {
      const on = id === activeLblId;
      mesh.visible = on;
      if (on) (mesh.material as THREE.MeshBasicMaterial).opacity = resizeBlinkOpacity;
    }
    const activePstId =
      this.resizingPosterId ??
      (this.hoveredResizeTarget?.kind === "poster" ? this.hoveredResizeTarget.id : null);
    for (const [id, meshes] of this.posterResizeVisuals) {
      const on = id === activePstId;
      for (const m of meshes) {
        m.visible = on;
        if (on) (m.material as THREE.MeshBasicMaterial).opacity = resizeBlinkOpacity;
      }
    }
    const activeStkId =
      this.resizingStickerId ??
      (this.hoveredResizeTarget?.kind === "sticker" ? this.hoveredResizeTarget.id : null);
    for (const [id, meshes] of this.stickerResizeVisuals) {
      const on = id === activeStkId;
      for (const m of meshes) {
        m.visible = on;
        if (on) (m.material as THREE.MeshBasicMaterial).opacity = resizeBlinkOpacity;
      }
    }
    if (this.plushRug) {
      const rugOn = this.resizingRug || this.hoveredResizeTarget?.kind === "rug";
      for (const m of this.plushRug.resizeVisuals) {
        m.visible = !this.readOnly && rugOn;
        if (!this.readOnly && rugOn) {
          (m.material as THREE.MeshBasicMaterial).opacity = resizeBlinkOpacity;
        }
      }
    }

    // Animação suave do Livro Guia 3D (abre na mão em 3D com páginas ilustradas ou pousa na mesa!)
    if (this.guideBook) {
      this.guideBook.tick(dt);
      const bookDamp = 1 - Math.exp(-dt * 11);
      const targetOpen = this.readingGuideBook ? 1 : 0;
      this.guideBookOpenProgress += (targetOpen - this.guideBookOpenProgress) * bookDamp;
      this.guideBook.setOpenProgress(this.guideBookOpenProgress);

      if (this.readingGuideBook) {
        const handDist = this.isMobile ? 0.56 : 0.49;
        const handPos = this.camera.position
          .clone()
          .addScaledVector(camForward, handDist)
          .addScaledVector(camUp, -0.025);
        // Rotação: páginas (+Y local do livro) apontam direto pra câmera (+Z local da câmera)
        const handQuat = this.camera.quaternion
          .clone()
          .multiply(
            new THREE.Quaternion().setFromEuler(
              new THREE.Euler(Math.PI / 2 - 0.14 + this.bookHandRotX, this.bookHandRotY, 0, "YXZ"),
            ),
          );
        this.guideBook.root.position.lerp(handPos, bookDamp);
        this.guideBook.root.quaternion.slerp(handQuat, bookDamp);
        const targetSc = this.isMobile ? 0.96 : 1.06;
        this.guideBook.root.scale.lerp(new THREE.Vector3(targetSc, targetSc, targetSc), bookDamp);
      } else {
        const rest = this.getDeskGuideBookRestTransform();
        this.guideBook.root.position.lerp(rest.pos, bookDamp);
        this.guideBook.root.quaternion.slerp(rest.quat, bookDamp);
        this.guideBook.root.scale.lerp(new THREE.Vector3(1, 1, 1), bookDamp);
      }
    }

    // Animação e projeção em tela do marcador 3D do Tutorial Guiado ao Vivo!
    if (this.tourBeaconWorld && this.tourBeaconGroup.visible) {
      const pulse = 1 + Math.sin(now * 0.0065) * 0.18;
      this.tourBeaconRing.scale.setScalar(pulse);
      this.tourBeaconArrow.position.y = 0.22 + Math.sin(now * 0.0075) * 0.055;
      this.tourBeaconArrow.rotation.y = now * 0.0024;

      const proj = this.tourBeaconWorld.clone().project(this.camera);
      const inFront = proj.z < 1 && proj.z > -1;
      const w = this.container.clientWidth;
      const h = this.container.clientHeight;
      this.callbacks.onTourBeaconScreenPos?.({
        x: (proj.x * 0.5 + 0.5) * w,
        y: (-proj.y * 0.5 + 0.5) * h,
        visible: inFront,
      });
    }

    // Animação suave da porta 3D articulada (abre pra revelar amigos entrando ou presente atrás da porta!)
    if (this.doorPivot) {
      if (this.doorAutoCloseTimer > 0) {
        this.doorAutoCloseTimer -= dt;
        if (this.doorAutoCloseTimer <= 0) {
          this.doorTargetOpen = false;
        }
      }
      // Abre pra DENTRO do quarto (+1.48 rad) revelando o corredor iluminado e a caixa de presente!
      const targetAngle = this.doorTargetOpen ? 1.48 : 0;
      this.doorOpenAngle += (targetAngle - this.doorOpenAngle) * (1 - Math.exp(-dt * 5.5));
      this.doorPivot.rotation.y = this.doorOpenAngle;
    }

    if (this.giftGlowRing) {
      this.giftGlowRing.scale.setScalar(1 + Math.sin(now * 0.006) * 0.14);
    }
    if (this.giftLidPivot) {
      this.giftLidPivot.rotation.x = Math.sin(now * 0.004) * 0.04;
    }

    // Animação dos amigos andando ao vivo no Quarto 3D + transmissão da nossa posição!
    for (const avatar of this.remoteAvatars.values()) {
      avatar.tick(dt, now);
    }
    if (this.callbacks.onLocalPoseTick && now - this.lastPoseEmitAt >= 68) {
      this.lastPoseEmitAt = now;
      this.callbacks.onLocalPoseTick({
        x: this.camPos.x,
        y: this.camPos.y,
        z: this.camPos.z,
        yaw: this.camYaw,
        pitch: this.camPitch,
        seated: Boolean(this.seatedCinemaSeat),
      });
    }

    // Atualiza o bonequinho do próprio jogador (Layer 1) e renderiza o reflexo real no Espelho 3D!
    if (this.localMirrorAvatar && this.localMirrorPeer) {
      this.localMirrorAvatar.updatePeer({
        ...this.localMirrorPeer,
        x: this.camPos.x,
        y: this.camPos.y,
        z: this.camPos.z,
        yaw: this.camYaw,
        pitch: this.camPitch,
      });
      this.localMirrorAvatar.tick(dt, now);
    }

    if (
      this.mirrorRenderTarget &&
      this.mirrorCamera &&
      this.furnitureGroups?.mirror
    ) {
      this.mirrorFrameCounter++;
      const shouldRenderMirror =
        this.mirrorForceRender || !this.isMobile || this.mirrorFrameCounter % 2 === 0;
      if (shouldRenderMirror) {
        const m = this.furnitureLayout.mirror;
        const mirrorCenter = new THREE.Vector3(m.x, FLOOR_Y + 0.95, m.z);
        const mirrorNormal = new THREE.Vector3(0, 0, 1)
          .applyAxisAngle(new THREE.Vector3(0, 1, 0), m.rotY)
          .normalize();
        const toCam = this.camera.position.clone().sub(mirrorCenter);
        const distInFront = toCam.dot(mirrorNormal);
        const camLookDir = new THREE.Vector3(0, 0, -1).applyQuaternion(this.camera.quaternion);
        const toMirrorDir = mirrorCenter.clone().sub(this.camera.position).normalize();
        if (
          this.mirrorForceRender ||
          (distInFront > 0.1 && distInFront < 14.5 && camLookDir.dot(toMirrorDir) > -0.25)
        ) {
          this.mirrorForceRender = false;
          const reflectDist = Math.max(1.25, Math.min(4.2, Math.abs(distInFront)));
          this.mirrorCamera.position
            .copy(mirrorCenter)
            .addScaledVector(mirrorNormal, -reflectDist);
          this.mirrorCamera.position.y = Math.max(FLOOR_Y + 0.85, Math.min(FLOOR_Y + 1.45, this.camera.position.y - 0.12));
          this.mirrorCamera.fov = THREE.MathUtils.clamp(
            (2 * Math.atan(1.62 / (2 * reflectDist)) * 180) / Math.PI + 6,
            30,
            62,
          );
          this.mirrorCamera.updateProjectionMatrix();
          this.mirrorCamera.lookAt(
            mirrorCenter.x + (this.camera.position.x - mirrorCenter.x) * 0.25,
            FLOOR_Y + 0.88,
            mirrorCenter.z + (this.camera.position.z - mirrorCenter.z) * 0.25,
          );
          this.furnitureGroups.mirror.visible = false;
          if (this.cinemaComplex) this.cinemaComplex.root.visible = false;
          // Corrige vazamento no espelho: oculta pôsteres/adesivos/prateleiras que ficam ATRÁS do plano do espelho (ex.: parede do corredor)!
          const hiddenBehindMirror: THREE.Object3D[] = [];
          const tmpWorld = new THREE.Vector3();
          const hideIfBehind = (grp: THREE.Group) => {
            for (const ch of grp.children) {
              if (!ch.visible) continue;
              ch.getWorldPosition(tmpWorld);
              if (tmpWorld.sub(mirrorCenter).dot(mirrorNormal) < 0.04) {
                ch.visible = false;
                hiddenBehindMirror.push(ch);
              }
            }
          };
          hideIfBehind(this.postersGroup);
          hideIfBehind(this.stickersGroup);
          hideIfBehind(this.wallShelvesGroup);
          this.renderer.setRenderTarget(this.mirrorRenderTarget);
          this.renderer.render(this.scene, this.mirrorCamera);
          this.renderer.setRenderTarget(null);
          for (const ch of hiddenBehindMirror) ch.visible = true;
          this.furnitureGroups.mirror.visible = true;
          if (this.cinemaComplex) this.cinemaComplex.root.visible = true;
        }
      }
    }

    // Adesivo recém-criado sendo carregado na mão do jogador (flutua na mão enquanto anda até colar!)
    if (this.pendingStickerMesh) {
      const bobY = Math.sin(now * 0.006) * 0.007;
      const handPos = this.camera.position
        .clone()
        .addScaledVector(camForward, 0.48)
        .addScaledVector(camRight, 0.16)
        .addScaledVector(camUp, -0.14 + bobY);
      this.pendingStickerMesh.position.lerp(handPos, 1 - Math.exp(-dt * 18));
      this.pendingStickerMesh.quaternion.slerp(
        this.camera.quaternion
          .clone()
          .multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0.08, -0.25, 0.05, "YXZ"))),
        1 - Math.exp(-dt * 18),
      );
      const s = Math.min(0.65, 0.18 / Math.max(0.16, this.pendingStickerSize));
      this.pendingStickerMesh.scale.setScalar(s);
    }

    // Animação suave das 2 folhas articuladas da Janela 3D do quarto (abrem pra FORA em direção à rua!)
    if (this.windowLeftPivot && this.windowRightPivot) {
      const targetWinAngle = this.windowOpenTarget ? 1.18 : 0;
      this.windowOpenAngle += (targetWinAngle - this.windowOpenAngle) * (1 - Math.exp(-dt * 5.2));
      this.windowLeftPivot.rotation.y = this.windowOpenAngle;
      this.windowRightPivot.rotation.y = -this.windowOpenAngle;
    }

    this.renderer.render(this.scene, this.camera);
    this.updatePcYoutubeOverlay();
    this.updateCinemaYoutubeOverlay();
    this.updateWindowStreetViewOverlay();
  };

  public dispose() {
    if (this.disposed) return;
    this.disposed = true;
    clearAllAnimatedGifs();
    cancelAnimationFrame(this.raf);
    this.unbindEvents();
    this.localMirrorAvatar?.dispose();
    this.mirrorRenderTarget?.dispose();
    this.plushRug?.dispose();
    this.plushComforter?.dispose();
    this.bedsidePhone?.dispose();
    this.goalsPlaque?.dispose();
    this.cinemaComplex?.dispose();
    for (const m of this.wardrobeDisposables) m.dispose();
    this.wardrobeDisposables = [];
    for (const avatar of this.remoteAvatars.values()) {
      avatar.dispose();
    }
    this.remoteAvatars.clear();
    this.guideBook?.dispose();
    this.activeWallTex?.dispose();
    this.activeFloorTex?.dispose();
    for (const d of this.giftDisposables) d.dispose();
    for (const d of this.wallShelvesDisposables) d.dispose();
    for (const d of this.stickersDisposables) d.dispose();
    for (const d of this.bookcasesDisposables) d.dispose();
    for (const d of this.labelsDisposables) d.dispose();
    for (const d of this.dividersDisposables) d.dispose();
    for (const d of this.postersDisposables) d.dispose();
    for (const d of this.figuresDisposables) d.dispose();
    for (const obj of this.cases.values()) {
      obj.disposables.forEach((d) => d.dispose());
    }
    this.cases.clear();
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }
}
