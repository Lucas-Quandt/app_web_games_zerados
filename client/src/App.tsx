import {
  Component,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  Bell,
  BookOpen,
  CalendarDays,
  Car,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Clock3,
  Crosshair,
  Crown,
  Disc3,
  Eye,
  FlipHorizontal2,
  Gamepad2,
  Gem,
  Ghost,
  Gift,
  Globe,
  Hand,
  ImagePlus,
  Infinity as InfinityIcon,
  LayoutDashboard,
  Link2,
  LogOut,
  Music,
  Palette,
  Pause,
  PawPrint,
  Pencil,
  Play,
  Plus,
  Pyramid,
  Radiation,
  Repeat2,
  RotateCcw,
  Rocket,
  Search,
  Sparkles,
  Star,
  Swords,
  Trash2,
  TreePine,
  Trophy,
  Users,
  Volume2,
  VolumeX,
  X,
  type LucideIcon,
} from "lucide-react";
import { api, type ApiResponse } from "./api";
import {
  downloadArtImage,
  fileToArtJpeg,
  fileToReferenceJpeg,
  isPublicHttpUrl,
  searchArtClient,
  urlToReferenceJpeg,
  type ClientArtSearch,
} from "./artClient";
import { startMascot3D, startMascotSpec3D } from "./mascot3d";
import { startRottenWorms3D } from "./rotten3d";
import { physicalMediaInfo, startPhysicalMedia3D } from "./media3d";
import {
  detectDefaultShellAppearance,
  importLabelFromFile,
  importLabelFromUrl,
  loadMediaOverride,
  saveMediaOverride,
  searchPhysicalLabelImages,
  SHELL_COLOR_PRESETS,
  type MediaLabelCandidate,
  type MediaOverride,
} from "./mediaConfig";
import { GenreBadgeIcon, PlatformConsoleArt } from "./dashboardVisuals";
import { GameRoomBackdrop } from "./GameRoomBackdrop";
import { subscribeSocialNotifications } from "./roomMultiplayer";
import { RoomShelf3D } from "./RoomShelf3D";
import { FriendsSocialModal, ProfileAvatar, ProfileEditModal } from "./SocialModals";
import type { RoomInviteEntry, UserProfile } from "./supabaseApi";

import cover007 from "./assets/covers/007.jpg";
import coverAcOrigins from "./assets/covers/ac-origins.jpg";
import coverFallout3 from "./assets/covers/fallout3.jpg";
import coverFf1 from "./assets/covers/ff1.jpg";
import coverPlanetZoo from "./assets/covers/planet-zoo.jpg";
import coverRe1 from "./assets/covers/re1.jpg";
import coverTales from "./assets/covers/tales.jpg";
import coverGodOfWar1 from "./assets/covers/god-of-war-1.jpg";
import coverOnimusha from "./assets/covers/onimusha.jpg";
import back007 from "./assets/covers/007-back.jpg";
import backAcOrigins from "./assets/covers/ac-origins-back.jpg";
import backFallout3 from "./assets/covers/fallout3-back.jpg";
import backFf1 from "./assets/covers/ff1-back.jpg";
import backPlanetZoo from "./assets/covers/planet-zoo-back.jpg";
import backRe1 from "./assets/covers/re1-back.jpg";
import backTales from "./assets/covers/tales-back.jpg";
import backGodOfWar1 from "./assets/covers/god-of-war-1-back.jpg";
import backOnimusha from "./assets/covers/onimusha-back.jpg";
import theme007 from "./assets/themes/007.mp3";
import themeAcOrigins from "./assets/themes/ac-origins.mp3";
import themeFallout3 from "./assets/themes/fallout3.mp3";
import themeFf1 from "./assets/themes/ff1.mp3";
import themePlanetZoo from "./assets/themes/planet-zoo.mp3";
import themeRe1 from "./assets/themes/re1.mp3";
import themeTales from "./assets/themes/tales.mp3";
import themeGodOfWar1 from "./assets/themes/god-of-war-1.mp3";
import backdrop007 from "./assets/backdrops/007.jpg";
import backdropAcOrigins from "./assets/backdrops/ac-origins.jpg";
import backdropFallout3 from "./assets/backdrops/fallout3.jpg";
import backdropFf1 from "./assets/backdrops/ff1.jpg";
import backdropPlanetZoo from "./assets/backdrops/planet-zoo.jpg";
import backdropRe1 from "./assets/backdrops/re1.jpg";
import backdropTales from "./assets/backdrops/tales.jpg";
import backdropGodOfWar1 from "./assets/backdrops/god-of-war-1.jpg";
import backdropOnimusha from "./assets/backdrops/onimusha.jpg";

type Game = ApiResponse<typeof api, "listGames">["games"][number];
type SectionKey = Game["section"];
type TabKey = "dashboard" | "quarto" | SectionKey;
type SortKey =
  | "recentes"
  | "nota"
  | "horas"
  | "lancamento-desc"
  | "lancamento-asc"
  | "titulo";

function releaseYearOf(releaseOn: string | null): number | null {
  if (!releaseOn) return null;
  const m = releaseOn.match(/^(\d{4})/);
  if (!m) return null;
  const y = Number(m[1]);
  return Number.isFinite(y) && y >= 1950 && y <= 2100 ? y : null;
}

function releaseDecadeOf(releaseOn: string | null): number | null {
  const y = releaseYearOf(releaseOn);
  return y != null ? Math.floor(y / 10) * 10 : null;
}

function formatDecadeLabel(decade: number): string {
  const short = decade < 2000 ? `${decade - 1900}` : `${decade}`;
  return `Anos ${short} (${decade}–${decade + 9})`;
}

const COVERS: Record<string, string> = {
  "007": cover007 as string,
  "ac-origins": coverAcOrigins as string,
  fallout3: coverFallout3 as string,
  ff1: coverFf1 as string,
  "planet-zoo": coverPlanetZoo as string,
  re1: coverRe1 as string,
  tales: coverTales as string,
  "god-of-war-1": coverGodOfWar1 as string,
  onimusha: coverOnimusha as string,
};

// Contracapas reais (verso da caixinha) dos 7 jogos da coleção.
// Planet Zoo: verso físico do PS5 (Lucas zerou no PC, sem caixa física de PC).
const BACK_COVERS: Record<string, string> = {
  "007": back007 as string,
  "ac-origins": backAcOrigins as string,
  fallout3: backFallout3 as string,
  ff1: backFf1 as string,
  "planet-zoo": backPlanetZoo as string,
  re1: backRe1 as string,
  tales: backTales as string,
  "god-of-war-1": backGodOfWar1 as string,
  onimusha: backOnimusha as string,
};

/**
 * Música tema dos 7 jogos da coleção: trechos oficiais de 30s (prévias
 * do Apple Music) guardados como MP3 dentro do próprio app, tocando em
 * loop na ficha do jogo. Antes o app tocava o link externo da Apple
 * (arquivo .m4a servido como audio/x-m4p) e o navegador do celular do
 * Lucas recusava todos os 7 ("Não consegui tocar esse link agora") —
 * com os bytes próprios, o áudio vem da mesma origem da página, em
 * MP3, que qualquer aparelho toca. Um link informado pelo Lucas no
 * formulário tem prioridade sobre estes.
 */
const THEMES: Record<string, { title: string; artist: string; src: string }> = {
  ff1: {
    title: "Prelude",
    artist: "Nobuo Uematsu · trilha do PS1",
    src: themeFf1 as string,
  },
  re1: {
    title: "Resident Evil — Main Title",
    artist: "Dr. Hoffman · versão remasterizada",
    src: themeRe1 as string,
  },
  "ac-origins": {
    title: "Assassin's Creed Origins Main Theme",
    artist: "Sarah Schachner · trilha oficial",
    src: themeAcOrigins as string,
  },
  tales: {
    title: "Opening Theme (Tales of Symphonia)",
    artist: "Triforce Quartet",
    src: themeTales as string,
  },
  "planet-zoo": {
    title: "You, Me & Other Animals",
    artist: "JJ Ipsen feat. Young Mbazo · trilha oficial",
    src: themePlanetZoo as string,
  },
  fallout3: {
    title: "Main Title",
    artist: "Inon Zur · trilha oficial",
    src: themeFallout3 as string,
  },
  "007": {
    title: "First Light",
    artist: "Lana Del Rey · tema oficial do jogo",
    src: theme007 as string,
  },
  "god-of-war-1": {
    title: "The Vengeful Spartan",
    artist: "Gerard Marino · trilha oficial de 2005",
    src: themeGodOfWar1 as string,
  },
};

/**
 * Arte temática do card da ficha 3D (pedido do Lucas em 28/12/2026):
 * o fundo atrás da caixinha girando é uma imagem DIFERENTE da capa e
 * da contracapa — cenário/cena do próprio jogo, como papel de parede
 * temático: castelo pixel à noite no FF1, corredor da mansão Spencer
 * no Resident Evil 1, Bayek de camelo diante das pirâmides no AC
 * Origins, a turma em Sylvarant no Tales, leão na savana no Planet
 * Zoo, monumento de Washington na Capital Wasteland no Fallout 3 e
 * o Aston Martin na estrada de montanha no 007. Bytes próprios,
 * recorte vertical leve (720px) pro Galaxy A20s, sem desfoque.
 * Jogo futuro: a busca automática traz cenário/cena distinto e guarda
 * no app (backdropUrl); sem imagem, cenário de cores do gênero —
 * nunca a capa/contracapa repetida.
 */
const BACKDROPS: Record<string, string> = {
  "007": backdrop007 as string,
  "ac-origins": backdropAcOrigins as string,
  fallout3: backdropFallout3 as string,
  ff1: backdropFf1 as string,
  "planet-zoo": backdropPlanetZoo as string,
  re1: backdropRe1 as string,
  tales: backdropTales as string,
  "god-of-war-1": backdropGodOfWar1 as string,
  onimusha: backdropOnimusha as string,
};
interface ThemeArt {
  /** Véu de cor sobre a arte desfocada. */
  wash: string;
  /** Brilho ambiente atrás da caixinha. */
  glow: string;
  accent: string;
  Icon: LucideIcon;
}

const THEME_ART: Record<string, ThemeArt> = {
  ff1: {
    wash: "linear-gradient(180deg, rgb(10 10 45 / 0.62), transparent 34%, transparent 62%, rgb(8 10 40 / 0.55))",
    glow: "radial-gradient(circle at 50% 42%, rgb(129 140 248 / 0.5), transparent 62%)",
    accent: "#a5b4fc",
    Icon: Gem,
  },
  re1: {
    wash: "linear-gradient(180deg, rgb(2 10 6 / 0.66), transparent 34%, transparent 60%, rgb(2 8 5 / 0.6))",
    glow: "radial-gradient(circle at 50% 42%, rgb(220 38 38 / 0.32), transparent 62%)",
    accent: "#f87171",
    Icon: Ghost,
  },
  "ac-origins": {
    wash: "linear-gradient(180deg, rgb(60 28 4 / 0.55), transparent 34%, transparent 62%, rgb(45 22 2 / 0.5))",
    glow: "radial-gradient(circle at 50% 38%, rgb(251 191 36 / 0.5), transparent 62%)",
    accent: "#fcd34d",
    Icon: Pyramid,
  },
  tales: {
    wash: "linear-gradient(180deg, rgb(4 40 34 / 0.58), transparent 34%, transparent 62%, rgb(4 30 26 / 0.5))",
    glow: "radial-gradient(circle at 50% 42%, rgb(52 211 153 / 0.42), transparent 62%)",
    accent: "#6ee7b7",
    Icon: TreePine,
  },
  "planet-zoo": {
    wash: "linear-gradient(180deg, rgb(24 42 6 / 0.55), transparent 34%, transparent 62%, rgb(18 34 4 / 0.5))",
    glow: "radial-gradient(circle at 50% 38%, rgb(190 242 100 / 0.45), transparent 62%)",
    accent: "#bef264",
    Icon: PawPrint,
  },
  fallout3: {
    wash: "linear-gradient(180deg, rgb(30 26 8 / 0.6), transparent 34%, transparent 62%, rgb(22 18 6 / 0.55))",
    glow: "radial-gradient(circle at 50% 42%, rgb(250 204 21 / 0.38), transparent 62%)",
    accent: "#facc15",
    Icon: Radiation,
  },
  "007": {
    wash: "linear-gradient(180deg, rgb(5 8 10 / 0.62), transparent 34%, transparent 62%, rgb(5 6 8 / 0.55))",
    glow: "radial-gradient(circle at 50% 42%, rgb(251 191 36 / 0.4), transparent 62%)",
    accent: "#fbbf24",
    Icon: Crosshair,
  },
  "god-of-war-1": {
    wash: "linear-gradient(180deg, rgb(35 8 4 / 0.6), transparent 34%, transparent 62%, rgb(28 6 3 / 0.58))",
    glow: "radial-gradient(circle at 50% 42%, rgb(249 115 22 / 0.45), transparent 62%)",
    accent: "#fb923c",
    Icon: Swords,
  },
  onimusha: {
    wash: "linear-gradient(180deg, rgb(24 6 8 / 0.62), transparent 34%, transparent 62%, rgb(18 4 6 / 0.58))",
    glow: "radial-gradient(circle at 50% 42%, rgb(220 38 38 / 0.42), transparent 62%)",
    accent: "#f87171",
    Icon: Swords,
  },
};

/**
 * Tema do card: o do jogo conhecido; jogo futuro com arte de fundo
 * buscada usa as cores da seção sobre ela; sem imagem nenhuma,
 * cenário de cores/ambiente do gênero (nunca capa/contracapa).
 */
function themeArtOf(game: Game): ThemeArt {
  const known = game.coverKey ? THEME_ART[game.coverKey] : undefined;
  if (known) return known;
  const s = sectionOf(game.section);
  if (game.backdropUrl) {
    return {
      wash: "linear-gradient(180deg, rgb(8 10 30 / 0.62), transparent 34%, transparent 62%, rgb(8 10 30 / 0.55))",
      glow: `radial-gradient(circle at 50% 42%, ${s.color}55, transparent 62%)`,
      accent: s.color,
      Icon: Gamepad2,
    };
  }
  const genre = (game.genre ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
  const scenes: Array<{ match: RegExp; from: string; to: string; accent: string; Icon: LucideIcon }> = [
    { match: /terror|horror|survival/, from: "#0a1f14", to: "#04120a", accent: "#f87171", Icon: Ghost },
    { match: /rpg|fantasia|aventura/, from: "#2a1a5e", to: "#120a33", accent: "#a5b4fc", Icon: Swords },
    { match: /corrida|racing|esporte/, from: "#7a2d0c", to: "#2b1004", accent: "#fdba74", Icon: Car },
    { match: /tiro|fps|acao|guerra/, from: "#3d3410", to: "#171204", accent: "#facc15", Icon: Crosshair },
    { match: /ficcao|sci|espaco|futur/, from: "#0b2a4a", to: "#04101f", accent: "#7dd3fc", Icon: Rocket },
    { match: /simula|gerencia|estrategia|constru/, from: "#1d3d12", to: "#0a1a05", accent: "#bef264", Icon: TreePine },
    { match: /plataforma|puzzle|quebra/, from: "#5e1a4a", to: "#260a1e", accent: "#f9a8d4", Icon: Sparkles },
  ];
  const scene = scenes.find((sc) => sc.match.test(genre));
  if (scene) {
    return {
      wash: `linear-gradient(165deg, ${scene.from}, ${scene.to} 75%)`,
      glow: `radial-gradient(circle at 50% 42%, ${scene.accent}59, transparent 62%)`,
      accent: scene.accent,
      Icon: scene.Icon,
    };
  }
  return {
    wash: `linear-gradient(160deg, ${s.color}59, rgb(10 12 35 / 0.72) 60%, rgb(8 10 30 / 0.92))`,
    glow: `radial-gradient(circle at 50% 42%, ${s.color}66, transparent 62%)`,
    accent: s.color,
    Icon: Gamepad2,
  };
}

/** Arte de fundo do card: cenário do jogo, nunca capa/contracapa. */
function backdropSrc(game: Game): string | null {
  if (game.backdropUrl) return game.backdropUrl;
  return game.coverKey ? (BACKDROPS[game.coverKey] ?? null) : null;
}

const SECTIONS: Array<{
  key: SectionKey;
  label: string;
  color: string;
  dateLabel: string;
  emptyTitle: string;
  emptyText: string;
}> = [
  {
    key: "zerados",
    label: "Zerados",
    color: "#ffb627",
    dateLabel: "Zerado em",
    emptyTitle: "Nenhum jogo zerado ainda",
    emptyText: "Quando tu zerar o primeiro, ele entra aqui com a capinha e tudo.",
  },
  {
    key: "rezerados",
    label: "Rezerados",
    color: "#22d3ee",
    dateLabel: "Rezerado em",
    emptyTitle: "Nenhum rezerado ainda",
    emptyText: "Zerou de novo aquele jogão? Registra aqui pra guardar a revanche.",
  },
  {
    key: "platinados",
    label: "Platinados",
    color: "#a78bfa",
    dateLabel: "Platina em",
    emptyTitle: "Nenhuma platina ainda",
    emptyText: "A primeira platina vai brilhar aqui, com troféu e tudo.",
  },
  {
    key: "infinitos",
    label: "Infinitos",
    color: "#34d399",
    dateLabel: "Data",
    emptyTitle: "Nenhum infinito ainda",
    emptyText: "Aqueles jogos sem fim, que tu sempre volta a jogar, moram aqui.",
  },
];

function sectionOf(key: SectionKey) {
  return SECTIONS.find((s) => s.key === key) ?? SECTIONS[0]!;
}

/**
 * Formato físico da caixinha de cada plataforma: proporção (largura/altura),
 * espessura, cor da lombada, faixa do topo e detalhes característicos,
 * imitando a caixa original de cada console.
 */
type BoxFormatKey = NonNullable<Game["boxFormat"]>;

interface BoxBand {
  bg?: string;
  className?: string;
  text: string;
  color: string;
  height: string;
  align?: "center" | "left";
  italic?: boolean;
}

interface BoxFormatSpec {
  key: BoxFormatKey;
  label: string;
  aspect: number;
  depth: number;
  radius: number;
  spineBg?: string;
  spineClass?: string;
  spineText: string;
  edge: string;
  frame?: string;
  framePad?: number;
  faceClass?: string;
  band?: BoxBand;
  rainbow?: boolean;
}

const BOX_FORMATS: BoxFormatSpec[] = [
  { key: "padrao", label: "Padrão da coleção", aspect: 0.75, depth: 30, radius: 12, spineText: "#ffffff", edge: "#1b2450" },
  { key: "ps1", label: "PlayStation 1 (jewel case)", aspect: 1.08, depth: 18, radius: 4, spineBg: "#e8ecf4", spineText: "#1a1a2e", edge: "#cfd6e4", frame: "#dfe5ef", framePad: 1.6, faceClass: "box-jewel-edge" },
  { key: "ps2", label: "PlayStation 2", aspect: 0.71, depth: 26, radius: 8, spineBg: "#111111", spineText: "#ffffff", edge: "#1a1a1a", band: { bg: "#111111", text: "PS2", color: "#ffffff", height: "8%" } },
  { key: "ps3", label: "PlayStation 3", aspect: 0.79, depth: 24, radius: 10, spineBg: "#151515", spineText: "#ffffff", edge: "#222222", band: { bg: "#151515", text: "PS3", color: "#ffffff", height: "10%" } },
  { key: "ps4", label: "PlayStation 4", aspect: 0.79, depth: 24, radius: 10, spineBg: "#0a2a6b", spineText: "#ffffff", edge: "#0a2a6b", band: { bg: "#0652c5", text: "PS4", color: "#ffffff", height: "11%" } },
  { key: "ps5", label: "PlayStation 5", aspect: 0.79, depth: 24, radius: 10, spineBg: "#f4f4f6", spineText: "#111111", edge: "#e8e8ec", frame: "#f4f4f6", framePad: 2, band: { bg: "#ffffff", text: "PS5", color: "#111111", height: "11%" } },
  { key: "psp", label: "PSP (PlayStation Portable)", aspect: 0.59, depth: 18, radius: 7, spineBg: "#15171e", spineText: "#ffffff", edge: "#1b1f29", band: { bg: "#15171e", text: "PSP", color: "#ffffff", height: "10%" } },
  { key: "ps-vita", label: "PlayStation Vita", aspect: 0.78, depth: 16, radius: 8, spineBg: "#0652c5", spineText: "#ffffff", edge: "#0a2a6b", band: { bg: "#0652c5", text: "PS VITA", color: "#ffffff", height: "11%" } },
  { key: "xbox-classico", label: "Xbox clássico", aspect: 0.71, depth: 26, radius: 8, spineBg: "#0e5a12", spineText: "#ffffff", edge: "#0e5a12", band: { bg: "#107c10", text: "XBOX", color: "#ffffff", height: "11%" } },
  { key: "xbox-360", label: "Xbox 360", aspect: 0.71, depth: 26, radius: 8, spineBg: "#eef6ee", spineText: "#107c10", edge: "#d8e8d8", band: { bg: "#58a618", text: "XBOX 360", color: "#ffffff", height: "11%" } },
  { key: "xbox-one", label: "Xbox One", aspect: 0.79, depth: 24, radius: 10, spineBg: "#107c10", spineText: "#ffffff", edge: "#0e5a12", band: { bg: "#107c10", text: "XBOX ONE", color: "#ffffff", height: "11%" } },
  { key: "xbox-series", label: "Xbox Series X|S", aspect: 0.79, depth: 24, radius: 10, spineBg: "#0c4f10", spineText: "#ffffff", edge: "#0c4f10", band: { bg: "#0e5a12", text: "XBOX SERIES X|S", color: "#ffffff", height: "11%" } },
  { key: "nes", label: "NES / Nintendinho (papelão)", aspect: 0.74, depth: 34, radius: 5, spineBg: "#111111", spineText: "#ffffff", edge: "#1a1a1a", faceClass: "box-cardboard", band: { bg: "#111111", text: "Nintendo", color: "#ffffff", height: "10%", italic: true } },
  { key: "snes", label: "Super Nintendo (papelão horizontal)", aspect: 1.41, depth: 38, radius: 4, spineBg: "#15161b", spineText: "#ffffff", edge: "#111217", frame: "#15161b", framePad: 1.6, faceClass: "box-cardboard", band: { bg: "#15161b", text: "SUPER NINTENDO", color: "#ef4444", height: "11%" } },
  { key: "n64", label: "Nintendo 64 (papelão)", aspect: 0.74, depth: 34, radius: 5, spineBg: "#c8102e", spineText: "#ffffff", edge: "#8f0b21", faceClass: "box-cardboard", band: { bg: "#111111", text: "NINTENDO 64", color: "#ffffff", height: "10%" } },
  { key: "gamecube", label: "GameCube", aspect: 0.71, depth: 26, radius: 8, spineBg: "#23233d", spineText: "#ffffff", edge: "#23233d", band: { bg: "#23233d", text: "NINTENDO GAMECUBE", color: "#ffffff", height: "9%" } },
  { key: "wii", label: "Wii", aspect: 0.71, depth: 26, radius: 8, spineBg: "#f5f5f7", spineText: "#555b66", edge: "#e8e8ec", frame: "#f7f7f9", framePad: 2.6, band: { bg: "#f7f7f9", text: "Wii", color: "#8a8f98", height: "10%", align: "left" } },
  { key: "wii-u", label: "Wii U", aspect: 0.79, depth: 24, radius: 10, spineBg: "#009ac7", spineText: "#ffffff", edge: "#00779c", band: { bg: "#009ac7", text: "Wii U", color: "#ffffff", height: "11%" } },
  { key: "switch", label: "Nintendo Switch", aspect: 0.61, depth: 16, radius: 7, spineBg: "#e60012", spineText: "#ffffff", edge: "#b3000e", band: { bg: "#e60012", text: "NINTENDO SWITCH", color: "#ffffff", height: "9%" } },
  { key: "switch-2", label: "Nintendo Switch 2", aspect: 0.61, depth: 16, radius: 7, spineBg: "#e60012", spineText: "#ffffff", edge: "#b3000e", frame: "#e60012", framePad: 1.8, band: { bg: "#e60012", text: "NINTENDO SWITCH 2", color: "#ffffff", height: "11%" } },
  { key: "game-boy", label: "Game Boy (papelão)", aspect: 0.98, depth: 22, radius: 5, spineBg: "#9aa0a6", spineText: "#22242a", edge: "#8b9096", frame: "#c9ccd1", framePad: 2, faceClass: "box-cardboard", band: { bg: "#c9ccd1", text: "GAME BOY", color: "#2b2f6e", height: "12%" } },
  { key: "gbc", label: "Game Boy Color (papelão)", aspect: 0.98, depth: 22, radius: 5, spineBg: "#6d28d9", spineText: "#ffffff", edge: "#4c1d95", faceClass: "box-cardboard", band: { bg: "#5b21b6", text: "GAME BOY COLOR", color: "#fde047", height: "12%" } },
  { key: "gba", label: "Game Boy Advance (papelão quadrado)", aspect: 1.0, depth: 32, radius: 3, spineBg: "linear-gradient(180deg, #34394b 0%, #1d202b 100%)", spineText: "#ffffff", edge: "#202430", faceClass: "box-cardboard" },
  { key: "ds", label: "Nintendo DS", aspect: 0.9, depth: 20, radius: 7, spineBg: "#1c1c22", spineText: "#ffffff", edge: "#1c1c22", band: { bg: "#1c1c22", text: "NINTENDO DS", color: "#ffffff", height: "10%" } },
  { key: "3ds", label: "Nintendo 3DS", aspect: 0.9, depth: 20, radius: 7, spineBg: "#f2f2f4", spineText: "#c8102e", edge: "#e6e6ea", frame: "#f7f7f9", framePad: 2, band: { bg: "#f7f7f9", text: "NINTENDO 3DS", color: "#d40000", height: "10%" } },
  { key: "master-system", label: "Master System (quadriculada)", aspect: 0.74, depth: 28, radius: 6, spineClass: "box-grid-master", spineText: "#d5001c", edge: "#eeeeee", frame: "#f8f8f8", framePad: 1.5, band: { className: "box-grid-master", text: "MASTER SYSTEM", color: "#d5001c", height: "13%" } },
  { key: "mega-drive", label: "Mega Drive (caixa plástica)", aspect: 0.72, depth: 30, radius: 6, spineClass: "box-grid-mega", spineText: "#ffffff", edge: "#111111", band: { className: "box-grid-mega", text: "MEGA DRIVE", color: "#ffffff", height: "13%" } },
  { key: "saturn", label: "Sega Saturn", aspect: 0.56, depth: 28, radius: 6, spineBg: "#101018", spineText: "#ffffff", edge: "#101018", band: { bg: "#101018", text: "SEGA SATURN", color: "#ffffff", height: "8%" } },
  { key: "dreamcast", label: "Dreamcast (jewel case)", aspect: 1.08, depth: 18, radius: 4, spineBg: "#f4f4f6", spineText: "#e85d04", edge: "#e2e2e8", frame: "#f0f0f4", framePad: 1.6, faceClass: "box-jewel-edge", band: { bg: "#ffffff", text: "Dreamcast", color: "#e85d04", height: "11%", italic: true } },
  { key: "atari-2600", label: "Atari 2600 (papelão anos 80)", aspect: 0.74, depth: 32, radius: 5, spineBg: "#191919", spineText: "#ffffff", edge: "#191919", faceClass: "box-cardboard", band: { bg: "#191919", text: "ATARI 2600", color: "#ffffff", height: "11%" }, rainbow: true },
  { key: "pc", label: "PC (caixa grande)", aspect: 0.75, depth: 44, radius: 6, spineBg: "#1d2a52", spineText: "#ffffff", edge: "#141d3a", faceClass: "box-cardboard", band: { bg: "#1d2a52", text: "PC", color: "#ffffff", height: "10%" } },
  { key: "celular", label: "Celular", aspect: 0.56, depth: 14, radius: 18, spineText: "#ffffff", edge: "#1b2450" },
];

function boxFormatSpec(key: BoxFormatKey): BoxFormatSpec {
  return BOX_FORMATS.find((f) => f.key === key) ?? BOX_FORMATS[0]!;
}

/** Detecta o formato da caixa pelo texto livre do campo plataforma. */
function detectBoxFormat(platform: string | null): BoxFormatSpec {
  const text = ` ${(platform ?? "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()} `;
  const rules: Array<[RegExp, BoxFormatKey]> = [
    [/ ps ?5 | playstation ?5 /, "ps5"],
    [/ ps ?4 | playstation ?4 /, "ps4"],
    [/ ps ?3 | playstation ?3 /, "ps3"],
    [/ ps ?2 | playstation ?2 /, "ps2"],
    [/ ps ?vita | vita /, "ps-vita"],
    [/ psp | playstation portable /, "psp"],
    [/ ps ?1 | psx | playstation ?1 | playstation /, "ps1"],
    [/ xbox series /, "xbox-series"],
    [/ xbox one /, "xbox-one"],
    [/ xbox ?360 /, "xbox-360"],
    [/ xbox classico | xbox original /, "xbox-classico"],
    [/ xbox /, "xbox-one"],
    [/ switch ?2 | nintendo switch ?2 /, "switch-2"],
    [/ switch /, "switch"],
    [/ wii ?u /, "wii-u"],
    [/ wii /, "wii"],
    [/ gamecube | game cube | gc /, "gamecube"],
    [/ nintendo ?64 | n64 /, "n64"],
    [/ super nintendo | snes /, "snes"],
    [/ game boy advance | gba /, "gba"],
    [/ game boy color | gbc /, "gbc"],
    [/ game boy | gb /, "game-boy"],
    [/ 3ds /, "3ds"],
    [/ nintendo ds | ds | nds /, "ds"],
    [/ nes | nintendinho | nintendo /, "nes"],
    [/ master system /, "master-system"],
    [/ mega drive | megadrive | genesis /, "mega-drive"],
    [/ saturn /, "saturn"],
    [/ dreamcast /, "dreamcast"],
    [/ atari /, "atari-2600"],
    [/ pc | windows | computador | steam | epic /, "pc"],
    [/ celular | android | ios | mobile | smartphone /, "celular"],
  ];
  for (const [pattern, key] of rules) {
    if (pattern.test(text)) return boxFormatSpec(key);
  }
  return boxFormatSpec("padrao");
}

/** Formato do jogo: o escolhido manualmente, ou o detectado pela plataforma. */
function boxFormatOf(game: Game): BoxFormatSpec {
  return game.boxFormat ? boxFormatSpec(game.boxFormat) : detectBoxFormat(game.platform);
}

function fmtDate(iso: string | null): string {
  if (!iso) return "Não registrada";
  const [y = "", m = "", d = ""] = iso.split("-");
  return `${d}/${m}/${y}`;
}

function fmtHoursFull(seconds: number | null): string {
  if (seconds == null) return "Não registradas";
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(h)}:${pad(m)}:${pad(s)}`;
}

function fmtHoursShort(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  return m > 0 ? `${h}h${String(m).padStart(2, "0")}` : `${h}h`;
}

// Limite aceito pelo servidor (hoursSeconds), pra avisar aqui em vez de
// cair no erro genérico de salvar.
const MAX_HOURS_SECONDS = 100_000_000;

// Aceita do jeito que o Lucas digita: 23:08:14, 23:08, 23h08, 23h08m14s,
// 230814 (HHMMSS juntinho), 2308 (HHMM), 23,5 ou só o número de horas (23).
// Atenção: 4 dígitos é HHMM e 5+ dígitos é horas+MMSS — nunca é um
// número gigante de horas (era isso que quebrava o salvamento).
function parseHours(text: string): number | null | "invalid" {
  const t = text.trim().toLowerCase().replace(/\s+/g, "");
  if (!t) return null;
  const total = (h: number, m = 0, s = 0): number | "invalid" => {
    if (m > 59 || s > 59) return "invalid";
    const value = h * 3600 + m * 60 + s;
    return value > MAX_HOURS_SECONDS ? "invalid" : value;
  };
  // 23:08:14, 23:08 (também com ponto e 2 dígitos: 23.08.14;
  // ponto com 1 dígito é decimal, tipo 23.5 horas)
  let match =
    t.match(/^(\d+):(\d{1,2})(?::(\d{1,2}))?$/) ??
    t.match(/^(\d+)\.(\d{2})(?:\.(\d{2}))?$/);
  if (match) return total(Number(match[1]), Number(match[2]), Number(match[3] ?? 0));
  // 23h08, 23h08m, 23h08m14s, 23h
  match = t.match(/^(\d+)h(?:(\d{1,2})(?:m|min)?)?(?:(\d{1,2})s)?$/);
  if (match) return total(Number(match[1]), Number(match[2] ?? 0), Number(match[3] ?? 0));
  // 23horas / 45m / 45min
  match = t.match(/^(\d+)(?:horas?|hrs?)$/);
  if (match) return total(Number(match[1]));
  match = t.match(/^(\d+)(?:m|min)$/);
  if (match) {
    const value = Number(match[1]) * 60;
    return value > MAX_HOURS_SECONDS ? "invalid" : value;
  }
  // 23,5 ou 23.5 (horas com decimal), com ou sem "h" no fim
  match = t.match(/^(\d+)[.,](\d+)h?$/);
  if (match) {
    const value = Math.round(Number(`${match[1]}.${match[2]}`) * 3600);
    return value > MAX_HOURS_SECONDS ? "invalid" : value;
  }
  // Só dígitos: 2308 = 23:08, 230814 = 23:08:14, 1001456 = 100:14:56.
  // 1 a 3 dígitos é o número de horas (23 = 23:00:00).
  if (/^\d+$/.test(t)) {
    if (t.length === 4) return total(Number(t.slice(0, 2)), Number(t.slice(2)));
    if (t.length >= 5) {
      return total(
        Number(t.slice(0, -4)),
        Number(t.slice(-4, -2)),
        Number(t.slice(-2)),
      );
    }
    return total(Number(t));
  }
  return "invalid";
}

function Stars({ rating, size = 16 }: { rating: number | null; size?: number }) {
  if (rating == null) {
    return <span className="text-sm text-[var(--dim)]">Sem nota</span>;
  }
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`Nota ${rating} de 5`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star
          key={n}
          size={size}
          className={
            n <= rating
              ? "fill-[var(--star)] text-[var(--star)]"
              : "text-[var(--dim)] opacity-40"
          }
        />
      ))}
    </span>
  );
}

const PLACEHOLDER_HUES = [222, 262, 160, 24, 340, 190, 96];

/**
 * Chave de comparação de título pro formulário reconhecer o mesmo jogo
 * já na coleção (o servidor faz a conferência completa ao salvar):
 * sem acento/caixa/pontuação e sem sufixo de edição.
 */
function titleMatchKey(title: string): string {
  return title
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .replace(
      /\b(game of the year|definitive|complete|console|deluxe|ultimate|gold|special|anniversary|enhanced)? ?edition\b/g,
      "",
    )
    .replace(/\bgoty\b/g, "")
    .replace(/\s+/g, " ")
    .trim()
    // "God of War 1" = primeiro God of War (idem Final Fantasy 1 etc.).
    .replace(/\s+1$/, "");
}

function coverSrc(game: Game): string | undefined {
  return game.coverUrl ?? (game.coverKey ? COVERS[game.coverKey] : undefined);
}

function backCoverSrc(game: Game): string | undefined {
  return (
    game.coverBackUrl ??
    (game.coverKey ? BACK_COVERS[game.coverKey] : undefined)
  );
}

function placeholderHue(game: Game): number {
  return (
    PLACEHOLDER_HUES[
      [...game.title].reduce((acc, ch) => acc + ch.charCodeAt(0), 0) % PLACEHOLDER_HUES.length
    ] ?? 222
  );
}

/** Arte da capa preenchendo o pai (foto real ou capinha desenhada). */
function CoverArt({ game }: { game: Game }) {
  const src = coverSrc(game);
  if (src) {
    return (
      <img
        src={src}
        alt={`Capa de ${game.title}`}
        className="h-full w-full object-cover"
        loading="lazy"
        draggable={false}
      />
    );
  }
  const hue = placeholderHue(game);
  return (
    <div
      className="flex h-full w-full flex-col items-center justify-center gap-2 p-3 text-center"
      style={{
        background: `linear-gradient(160deg, hsl(${hue} 70% 38%), hsl(${(hue + 50) % 360} 75% 20%))`,
      }}
      role="img"
      aria-label={`Capinha de ${game.title}`}
    >
      <Gamepad2 size={34} className="text-white/85" />
      <span className="font-[family-name:var(--font-display)] text-base leading-tight font-bold text-white">
        {game.title}
      </span>
    </div>
  );
}

/** Faixa do topo característica da plataforma (PS4 azul, Switch vermelha…). */
function BandOverlay({ spec }: { spec: BoxFormatSpec }) {
  const band = spec.band;
  if (!band) return null;
  return (
    <>
      <div
        aria-hidden
        className={`absolute inset-x-0 top-0 z-10 flex items-center overflow-hidden ${
          band.align === "left" ? "justify-start pl-[6%]" : "justify-center"
        } ${band.className ?? ""}`}
        style={{
          height: band.height,
          backgroundColor: band.bg,
          boxShadow: "0 1px 4px rgb(0 0 0 / 0.35)",
        }}
      >
        <span
          className="font-[family-name:var(--font-display)] truncate font-extrabold tracking-[0.14em] whitespace-nowrap"
          style={{
            color: band.color,
            fontStyle: band.italic ? "italic" : undefined,
            fontSize: "clamp(6px, 6.5cqw, 15px)",
            textShadow:
              band.color === "#ffffff" ? "0 1px 2px rgb(0 0 0 / 0.45)" : undefined,
          }}
        >
          {band.text}
        </span>
      </div>
      {spec.rainbow && (
        <div
          aria-hidden
          className="box-rainbow-atari absolute inset-x-0 z-10"
          style={{ top: band.height, height: "3%" }}
        />
      )}
    </>
  );
}

/**
 * Face da caixa (frente ou verso) no formato da plataforma: moldura da
 * caixa física, arte ajustada sem distorcer e faixa do topo por cima.
 */
function BoxFace({
  spec,
  showBand = true,
  children,
}: {
  spec: BoxFormatSpec;
  showBand?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div
      className={`relative h-full w-full overflow-hidden ${spec.faceClass ?? ""}`}
      style={{
        backgroundColor: spec.frame,
        padding: spec.framePad ? `${spec.framePad}%` : undefined,
        containerType: "inline-size",
      }}
    >
      <div
        className="relative h-full w-full overflow-hidden"
        style={{ borderRadius: Math.max(2, spec.radius - 3) }}
      >
        {children}
        {showBand && <BandOverlay spec={spec} />}
      </div>
    </div>
  );
}

/**
 * Capinha fora do modo 3D (prateleira das abas, Dashboard, último zerado):
 * sempre no tamanho padrão da coleção, uniforme pra todos os jogos, com a
 * arte preenchendo via recorte central. O formato específico de cada
 * console (proporção/espessura) só aparece na caixinha 3D da ficha; aqui
 * ficam só os detalhes de identificação da plataforma (faixa/moldura).
 */
function Cover({ game, className = "" }: { game: Game; className?: string }) {
  const spec = boxFormatOf(game);
  const standard = boxFormatSpec("padrao");
  return (
    <div
      className={`cover-case w-full ${className}`}
      style={{ aspectRatio: standard.aspect, borderRadius: standard.radius }}
    >
      <BoxFace spec={spec}>
        <CoverArt game={game} />
      </BoxFace>
    </div>
  );
}

const FIVE_STAR_SPARKLES: Array<{
  top: string;
  left: string;
  size: number;
  delay: string;
  duration: string;
  kind: "four" | "five";
}> = [
  { top: "9%", left: "14%", size: 14, delay: "0s", duration: "2.4s", kind: "four" },
  { top: "14%", left: "82%", size: 12, delay: "0.6s", duration: "2.8s", kind: "five" },
  { top: "34%", left: "5%", size: 10, delay: "1.1s", duration: "2.3s", kind: "five" },
  { top: "42%", left: "90%", size: 15, delay: "0.35s", duration: "2.7s", kind: "four" },
  { top: "66%", left: "8%", size: 13, delay: "1.45s", duration: "2.5s", kind: "four" },
  { top: "71%", left: "86%", size: 11, delay: "0.9s", duration: "2.9s", kind: "five" },
  { top: "24%", left: "24%", size: 9, delay: "1.75s", duration: "2.2s", kind: "four" },
];

const ONE_STAR_STINK_WISPS: Array<{
  top: string;
  left: string;
  width: number;
  delay: string;
  duration: string;
}> = [
  { top: "2%", left: "26%", width: 22, delay: "0s", duration: "2.9s" },
  { top: "-2%", left: "48%", width: 26, delay: "0.9s", duration: "3.3s" },
  { top: "4%", left: "68%", width: 20, delay: "1.7s", duration: "3.0s" },
  { top: "16%", left: "12%", width: 18, delay: "1.2s", duration: "3.2s" },
];

const ONE_STAR_PUFFS: Array<{
  top: string;
  left: string;
  size: number;
  delay: string;
}> = [
  { top: "14%", left: "34%", size: 22, delay: "0.3s" },
  { top: "8%", left: "60%", size: 18, delay: "1.4s" },
  { top: "24%", left: "78%", size: 16, delay: "2.1s" },
];

/**
 * Sobreposição WebGL 3D de 3 mosquinhas orbitando e nuvens de cheiro ruim
 * (exclusiva de jogos 1 estrela). Se o WebGL não estiver disponível, volta
 * automaticamente pras 3 mosquinhas em SVG.
 */
function RottenWorms3D({ gameId }: { gameId: number }) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [fallback, setFallback] = useState(false);

  useEffect(() => {
    setFallback(false);
  }, [gameId]);

  useEffect(() => {
    if (fallback) return;
    const container = containerRef.current;
    if (!container) return;
    let stop: (() => void) | null = null;
    try {
      stop = startRottenWorms3D(container, {
        seed: gameId,
        onFail: () => setFallback(true),
      });
    } catch {
      stop = null;
    }
    if (!stop) {
      setFallback(true);
      return;
    }
    return stop;
  }, [fallback, gameId]);

  if (fallback) {
    return (
      <>
        {[
          { top: "6%", left: "32%", delay: "0s" },
          { top: "13%", left: "72%", delay: "1.1s" },
          { top: "28%", left: "50%", delay: "2.0s" },
        ].map((fly, idx) => (
          <svg
            key={`fly-${idx}`}
            aria-hidden
            viewBox="0 0 20 14"
            width={14}
            className="stink-fly"
            style={{ top: fly.top, left: fly.left, animationDelay: fly.delay }}
          >
            <ellipse cx="7.5" cy="4.5" rx="4.2" ry="2.2" fill="#e2f8c8" opacity="0.72" transform="rotate(-22 7.5 4.5)" />
            <ellipse cx="12.5" cy="4.5" rx="4.2" ry="2.2" fill="#e2f8c8" opacity="0.72" transform="rotate(22 12.5 4.5)" />
            <ellipse cx="10" cy="8.2" rx="4.2" ry="2.7" fill="#1e2414" />
            <circle cx="13.8" cy="7.8" r="1.3" fill="#dc2626" />
          </svg>
        ))}
      </>
    );
  }

  return (
    <div
      ref={containerRef}
      aria-hidden
      className="pointer-events-none absolute -inset-3 z-[24]"
    />
  );
}

const SHELF_REST_POSE = { x: 5, y: 24 };

/**
 * Caixinha 3D da prateleira: fica parada num ângulo levemente de lado
 * pra mostrar a lombada e a espessura real da caixa de cada console;
 * passar o mouse ou arrastar gira a caixinha pra espiar a lombada e o
 * verso, e ao soltar/sair ela volta suavemente pra posição inicial.
 */
function ShelfBox3D({
  game,
  onOpen,
}: {
  game: Game;
  onOpen: () => void;
}) {
  const s = sectionOf(game.section);
  const spec = boxFormatOf(game);
  const boxRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    dragging: boolean;
  } | null>(null);
  const suppressClickRef = useRef(false);

  const depth = Math.max(12, Math.round(spec.depth * 0.72));
  const half = depth / 2;
  const radius = Math.max(3, Math.round(spec.radius * 0.75));
  const frontRadius = `${Math.max(2, radius - 2)}px ${radius}px ${radius}px ${Math.max(2, radius - 2)}px`;
  const backRadius = `${radius}px ${Math.max(2, radius - 2)}px ${Math.max(2, radius - 2)}px ${radius}px`;
  const sectionSpine = !spec.spineBg && !spec.spineClass;
  const edgeBg = sectionSpine
    ? `linear-gradient(180deg, ${s.color}, #1b2450 130%)`
    : (spec.spineBg ?? spec.edge);
  const backCover = backCoverSrc(game);
  const isLandscape = spec.aspect >= 1.15;
  const isSquareish = spec.aspect >= 0.9;
  const isFiveStar = game.rating === 5;
  const isOneStar = game.rating === 1;

  function setTransform(x: number, y: number, instant: boolean) {
    const el = boxRef.current;
    if (!el) return;
    el.style.transition = instant
      ? "none"
      : "transform 0.55s cubic-bezier(0.22, 1, 0.36, 1)";
    el.style.transform = `rotateX(${x}deg) rotateY(${y}deg)`;
  }

  function onPointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      dragging: false,
    };
  }

  function onPointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    const drag = dragRef.current;
    if (drag && drag.pointerId === event.pointerId) {
      const dx = event.clientX - drag.startX;
      const dy = event.clientY - drag.startY;
      if (!drag.dragging) {
        // No toque, só captura o arraste se o gesto for horizontal
        // (senão deixa a página rolar normalmente pra cima/baixo).
        if (Math.abs(dx) < 8) return;
        if (event.pointerType === "touch" && Math.abs(dy) > Math.abs(dx)) {
          dragRef.current = null;
          return;
        }
        drag.dragging = true;
        try {
          event.currentTarget.setPointerCapture(event.pointerId);
        } catch {
          // Alguns navegadores dispensam capture; segue normalmente.
        }
      }
      const rotY = SHELF_REST_POSE.y + Math.max(-195, Math.min(195, dx * 0.85));
      const rotX = Math.max(-24, Math.min(24, SHELF_REST_POSE.x - dy * 0.25));
      setTransform(rotX, rotY, true);
      return;
    }

    // Hover suave no desktop (sem clicar): acompanha o mouse levemente.
    if (event.pointerType === "touch") return;
    const rect = event.currentTarget.getBoundingClientRect();
    const px = (event.clientX - rect.left) / rect.width - 0.5;
    const py = (event.clientY - rect.top) / rect.height - 0.5;
    const el = boxRef.current;
    if (el) {
      el.style.transition = "transform 0.22s ease-out";
      el.style.transform = `rotateX(${SHELF_REST_POSE.x - py * 12}deg) rotateY(${SHELF_REST_POSE.y + px * 28}deg)`;
    }
  }

  function finishPointer(event: ReactPointerEvent<HTMLDivElement>, cancelled = false) {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    dragRef.current = null;
    if (drag.dragging) {
      suppressClickRef.current = true;
      window.setTimeout(() => {
        suppressClickRef.current = false;
      }, 60);
      setTransform(SHELF_REST_POSE.x, SHELF_REST_POSE.y, false);
      return;
    }
    if (!cancelled) {
      setTransform(SHELF_REST_POSE.x, SHELF_REST_POSE.y, false);
    }
  }

  function onPointerLeave() {
    if (dragRef.current?.dragging) return;
    setTransform(SHELF_REST_POSE.x, SHELF_REST_POSE.y, false);
  }

  return (
    <div
      className={`shelf-box3d-scene relative flex aspect-[4/5] w-full items-center justify-center ${isFiveStar ? "five-star-stage" : isOneStar ? "one-star-stage" : ""}`}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={(e) => finishPointer(e, false)}
      onPointerCancel={(e) => finishPointer(e, true)}
      onPointerLeave={onPointerLeave}
      onClick={(e) => {
        if (suppressClickRef.current) {
          e.preventDefault();
          e.stopPropagation();
          return;
        }
        onOpen();
      }}
    >
      {/* Holofote teatral 3D + estrelinhas (exclusivo de jogos 5 estrelas!) */}
      {isFiveStar && (
        <>
          <div aria-hidden className="spotlight-lamp" />
          <div aria-hidden className="spotlight-cone-back" />
          <div aria-hidden className="spotlight-floor-pool" />
          {FIVE_STAR_SPARKLES.map((sp, idx) => (
            <svg
              key={idx}
              aria-hidden
              viewBox="0 0 24 24"
              width={sp.size}
              height={sp.size}
              className="spotlight-star"
              style={{
                top: sp.top,
                left: sp.left,
                animationDelay: sp.delay,
                animationDuration: sp.duration,
              }}
            >
              {sp.kind === "four" ? (
                <path
                  fill="currentColor"
                  d="M12 1.5 14.3 9.7 22.5 12l-8.2 2.3L12 22.5l-2.3-8.2L1.5 12l8.2-2.3Z"
                />
              ) : (
                <path
                  fill="currentColor"
                  d="m12 2 2.9 6.1 6.7.9-4.9 4.7 1.2 6.7L12 17.2 6.1 20.4l1.2-6.7L2.4 9l6.7-.9Z"
                />
              )}
            </svg>
          ))}
        </>
      )}

      {/* Efeito 3D de cheiro ruim + poça tóxica no chão (exclusivo de jogos 1 estrela!) */}
      {isOneStar && (
        <>
          <div aria-hidden className="stink-miasma-back" />
          <div aria-hidden className="stink-floor-pool" />
        </>
      )}

      {/* Sombra na base da estante */}
      <div
        aria-hidden
        className="box3d-shadow pointer-events-none absolute bottom-2 left-1/2 h-5 w-3/4 -translate-x-1/2 rounded-full"
      />
      <div
        ref={boxRef}
        className={`shelf-box3d ${isFiveStar ? "shelf-box3d-five-star" : isOneStar ? "shelf-box3d-one-star" : ""}`}
        style={{
          ...(isLandscape
            ? { width: "88%" }
            : isSquareish
              ? { width: "78%" }
              : { height: "86%" }),
          aspectRatio: spec.aspect,
          transform: `rotateX(${SHELF_REST_POSE.x}deg) rotateY(${SHELF_REST_POSE.y}deg)`,
        }}
      >
        {/* Frente */}
        <div
          className="box3d-face box3d-front"
          style={{ transform: `translateZ(${half}px)`, borderRadius: frontRadius }}
        >
          <BoxFace spec={spec}>
            <CoverArt game={game} />
          </BoxFace>
        </div>

        {/* Verso (contracapa real ou verso leve estilizado) */}
        <div
          className="box3d-face box3d-back text-white"
          style={{
            transform: `rotateY(180deg) translateZ(${half}px)`,
            borderRadius: backRadius,
            background: "linear-gradient(165deg, #232c63 0%, #141a38 62%, #0d1226 100%)",
          }}
        >
          <BoxFace spec={spec}>
            {backCover ? (
              <img
                src={backCover}
                alt=""
                className="h-full w-full object-cover"
                loading="lazy"
                draggable={false}
              />
            ) : (
              <div className="flex h-full w-full flex-col items-center justify-center gap-1.5 bg-gradient-to-b from-[#1e2756] to-[#0f142e] p-3 pt-6 text-center">
                <span
                  className="rounded-full px-2 py-0.5 text-[9px] font-extrabold tracking-wide text-[#141a38] uppercase"
                  style={{ backgroundColor: s.color }}
                >
                  {s.label}
                </span>
                <span className="font-[family-name:var(--font-display)] line-clamp-3 text-xs leading-tight font-extrabold">
                  {game.title}
                </span>
                {game.platform && (
                  <span className="text-[10px] font-semibold text-white/70">
                    {game.platform}
                  </span>
                )}
              </div>
            )}
          </BoxFace>
        </div>

        {/* Lombada esquerda (visível no ângulo de repouso!) */}
        <div
          aria-hidden
          className={`box3d-face top-0 left-0 flex h-full items-center justify-center overflow-hidden ${spec.spineClass ?? ""}`}
          style={{
            width: depth,
            transform: `rotateY(-90deg) translateZ(${half}px)`,
            background: spec.spineClass ? undefined : edgeBg,
            boxShadow: "inset 0 0 0 1px rgb(0 0 0 / 0.25)",
          }}
        >
          <span
            className="font-[family-name:var(--font-display)] max-h-[90%] truncate text-[9px] font-extrabold tracking-wide whitespace-nowrap [writing-mode:vertical-rl]"
            style={{
              color: spec.spineText,
              textShadow:
                spec.spineText === "#ffffff"
                  ? "0 1px 2px rgb(0 0 0 / 0.55)"
                  : "0 1px 2px rgb(255 255 255 / 0.55)",
            }}
          >
            {game.title}
          </span>
        </div>

        {/* Borda direita */}
        <div
          aria-hidden
          className="box3d-face top-0 right-0 h-full"
          style={{
            width: depth,
            transform: `rotateY(90deg) translateZ(${half}px)`,
            background: sectionSpine
              ? "linear-gradient(180deg, #2b3563, #141a38)"
              : `linear-gradient(180deg, ${spec.edge}, rgb(0 0 0 / 0.35)), ${spec.edge}`,
          }}
        />

        {/* Topo */}
        <div
          aria-hidden
          className="box3d-face top-0 left-0 w-full"
          style={{
            height: depth,
            transform: `rotateX(90deg) translateZ(${half}px)`,
            background: spec.spineClass ? spec.edge : edgeBg,
          }}
        />

        {/* Base */}
        <div
          aria-hidden
          className="box3d-face bottom-0 left-0 w-full"
          style={{
            height: depth,
            transform: `rotateX(-90deg) translateZ(${half}px)`,
            background: sectionSpine ? "#141a38" : spec.edge,
          }}
        />
      </div>
      {/* Véu frontal do feixe de luz pra envolver a caixinha 3D em profundidade */}
      {isFiveStar && <div aria-hidden className="spotlight-cone-front" />}

      {/* Vermes 3D roendo a capinha, ondas de cheiro ruim e mosquinhas (apenas 1 estrela!) */}
      {isOneStar && (
        <>
          {ONE_STAR_STINK_WISPS.map((wisp, idx) => (
            <svg
              key={`wisp-${idx}`}
              aria-hidden
              viewBox="0 0 28 60"
              width={wisp.width}
              className="stink-wisp"
              style={{
                top: wisp.top,
                left: wisp.left,
                animationDelay: wisp.delay,
                animationDuration: wisp.duration,
              }}
            >
              <path
                d="M14 56 C6 45 22 36 13 25 C5 15 21 9 14 2"
                fill="none"
                stroke="currentColor"
                strokeWidth="3.2"
                strokeLinecap="round"
                opacity="0.88"
              />
              <path
                d="M18 52 C12 43 24 35 17 26 C11 18 22 12 17 6"
                fill="none"
                stroke="#d9f99d"
                strokeWidth="1.5"
                strokeLinecap="round"
                opacity="0.55"
              />
            </svg>
          ))}

          {ONE_STAR_PUFFS.map((puff, idx) => (
            <div
              key={`puff-${idx}`}
              aria-hidden
              className="stink-puff"
              style={{
                top: puff.top,
                left: puff.left,
                width: puff.size,
                height: puff.size,
                animationDelay: puff.delay,
              }}
            />
          ))}

          {/* Vermes em WebGL 3D real, bolhas tóxicas 3D e mosquinhas 3D orbitando */}
          <SafeBoundary fallback={null}>
            <RottenWorms3D gameId={game.id} />
          </SafeBoundary>
        </>
      )}
    </div>
  );
}

/** Descrição curta da contracapa gerada, só com dados conhecidos da ficha. */
function backBlurb(game: Game): string {
  const s = sectionOf(game.section);
  const year = game.releaseOn?.slice(0, 4);
  const intro = [
    game.genre ? `Um ${game.genre}` : null,
    game.developer ? `da ${game.developer}` : null,
    year ? `lançado em ${year}` : null,
  ]
    .filter(Boolean)
    .join(" ");
  const verdict = [
    `${s.label === "Infinitos" ? "Na coleção" : s.label.replace(/s$/, "")} pelo Lucas`,
    game.hoursSeconds != null ? `em ${fmtHoursShort(game.hoursSeconds)} de jogo` : null,
    game.rating != null ? `com nota ${game.rating} de 5` : null,
  ]
    .filter(Boolean)
    .join(" ");
  const sentences = [
    intro ? `${intro.charAt(0).toUpperCase()}${intro.slice(1)}.` : null,
    `${verdict}.`,
  ].filter(Boolean);
  return sentences.join(" ");
}

/**
 * Contracapa gerada no estilo de caixa de verdade, usada no verso da
 * caixinha 3D quando o jogo não tem contracapa real: arte da capa como
 * fundo e em capturas emolduradas, título, descrição curta, ficha do
 * Lucas, selo de nota e código de barras. A faixa da plataforma vem do
 * BoxFace, igual à contracapa real.
 */
function GeneratedBackCover({
  game,
  spec,
  rows,
}: {
  game: Game;
  spec: BoxFormatSpec;
  rows: Array<[string, string]>;
}) {
  const s = sectionOf(game.section);
  const src = coverSrc(game);
  const hue = placeholderHue(game);
  const shots = ["18% 22%", "50% 55%", "82% 30%"];
  return (
    <div className="relative h-full w-full overflow-hidden text-white">
      {/* Fundo: arte da capa desfocada e escurecida (ou cor do tema) */}
      {src ? (
        <img
          src={src}
          alt=""
          aria-hidden
          draggable={false}
          className="absolute inset-0 h-full w-full scale-125 object-cover brightness-[0.45] saturate-150 blur-[3px]"
        />
      ) : (
        <div
          aria-hidden
          className="absolute inset-0"
          style={{
            background: `linear-gradient(160deg, hsl(${hue} 70% 34%), hsl(${(hue + 50) % 360} 75% 16%))`,
          }}
        />
      )}
      <div
        aria-hidden
        className="absolute inset-0"
        style={{
          background:
            "linear-gradient(180deg, rgb(5 8 24 / 0.25) 0%, rgb(5 8 24 / 0.55) 42%, rgb(5 8 24 / 0.88) 100%)",
        }}
      />
      <div className="relative flex h-full flex-col px-[6cqw] pb-[4cqw]">
        {/* Respiro pra faixa da plataforma do BoxFace */}
        <div
          aria-hidden
          className="shrink-0"
          style={{ height: spec.band ? `calc(${spec.band.height} + 2%)` : "4%" }}
        />
        <div className="flex shrink-0 flex-wrap items-center gap-1.5">
          <span
            className="rounded-full px-2 py-0.5 font-extrabold tracking-wide text-[#141a38] uppercase"
            style={{ backgroundColor: s.color, fontSize: "3.7cqw" }}
          >
            {s.label}
          </span>
          {game.genre && (
            <span
              className="rounded-full bg-white/15 px-2 py-0.5 font-bold tracking-wide uppercase ring-1 ring-white/35"
              style={{ fontSize: "3.7cqw" }}
            >
              {game.genre}
            </span>
          )}
        </div>
        <p
          className="font-[family-name:var(--font-display)] mt-[2cqw] line-clamp-2 shrink-0 leading-[1.04] font-extrabold"
          style={{
            fontSize: game.title.length > 22 ? "7.2cqw" : "8.6cqw",
            textShadow: "0 2px 10px rgb(0 0 0 / 0.65)",
          }}
        >
          {game.title}
        </p>
        <div className="mt-[1.2cqw] flex shrink-0 items-center gap-2">
          <Stars rating={game.rating} size={14} />
          {game.rating != null && (
            <span className="font-bold text-white/85" style={{ fontSize: "4cqw" }}>
              Nota do Lucas: {game.rating}/5
            </span>
          )}
        </div>
        <p
          className="mt-[1.6cqw] line-clamp-2 shrink-0 leading-snug text-white/90"
          style={{ fontSize: "4.3cqw", textShadow: "0 1px 6px rgb(0 0 0 / 0.7)" }}
        >
          {backBlurb(game)}
        </p>

        {/* Capturas emolduradas, como numa contracapa de verdade */}
        <div className="mt-[2.6cqw] grid shrink-0 grid-cols-3 gap-[2cqw]" aria-hidden>
          {shots.map((pos, i) => (
            <div
              key={pos}
              className="overflow-hidden rounded-[1.8cqw] shadow-lg ring-2 ring-white/50"
              style={{ aspectRatio: "16 / 10", transform: `rotate(${i === 1 ? 0 : i === 0 ? -1.2 : 1.2}deg)` }}
            >
              {src ? (
                <img
                  src={src}
                  alt=""
                  draggable={false}
                  className="h-full w-full scale-150 object-cover"
                  style={{ objectPosition: pos }}
                />
              ) : (
                <div
                  className="flex h-full w-full items-center justify-center"
                  style={{
                    background: `linear-gradient(${140 + i * 50}deg, hsl(${(hue + i * 40) % 360} 72% 42%), hsl(${(hue + 60 + i * 40) % 360} 78% 20%))`,
                  }}
                >
                  <Gamepad2 size={20} className="text-white/85" />
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Ficha do Lucas */}
        <dl
          className="mt-[2.8cqw] shrink-0 space-y-[0.7cqw] rounded-[2.5cqw] bg-black/55 px-[3.5cqw] py-[2.2cqw] leading-tight ring-1 ring-white/20"
          style={{ fontSize: "4.1cqw" }}
        >
          {rows.map(([label, value]) => (
            <div key={label} className="flex items-baseline justify-between gap-3">
              <dt className="shrink-0 text-white/65">{label}</dt>
              <dd className="truncate text-right font-bold">{value}</dd>
            </div>
          ))}
        </dl>

        {/* Rodapé: selo de nota, coleção e código de barras */}
        <div className="mt-auto flex shrink-0 items-end justify-between gap-3 pt-[2.4cqw]">
          <div className="flex items-center gap-2">
            {game.rating != null && (
              <div
                aria-hidden
                className="flex flex-col items-center justify-center rounded-[1.5cqw] bg-white leading-none font-extrabold text-[#141a38]"
                style={{ width: "11cqw", height: "11cqw" }}
              >
                <span style={{ fontSize: "6cqw" }}>{game.rating}</span>
                <span style={{ fontSize: "2.8cqw" }}>DE 5</span>
              </div>
            )}
            <p className="leading-tight text-white/75" style={{ fontSize: "3.9cqw" }}>
              Da coleção do Lucas
              <br />
              {game.platform ?? spec.label}
            </p>
          </div>
          <div aria-hidden className="rounded bg-white px-2 py-1.5">
            <div className="box3d-barcode h-6 w-20" />
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Mídia física 3D interativa (cartucho, CD, DVD, Blu-ray, UMD ou Game Card)
 * exibida quando o usuário abre a caixinha 3D do jogo.
 * Usa um container dedicado que cria um canvas WebGL novo a cada montagem
 * (imune ao StrictMode do React no Edge/Chrome).
 */
function PhysicalMedia3D({
  game,
  format,
  override,
}: {
  game: Game;
  format: BoxFormatKey;
  override: MediaOverride | null;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [failed, setFailed] = useState(false);
  const cover = coverSrc(game) ?? null;
  const customLabel = override?.labelDataUrl ?? null;
  const labelFullBleed = override?.labelFullBleed ?? true;
  const shellColor = override?.shellColor ?? null;
  const translucent = override?.translucent ?? null;
  const metallic = override?.metallic ?? null;

  useEffect(() => {
    setFailed(false);
  }, [game.id, format, cover, customLabel, shellColor, translucent, metallic]);

  useEffect(() => {
    if (failed) return;
    const container = containerRef.current;
    if (!container) return;
    let stop: (() => void) | null = null;
    try {
      stop = startPhysicalMedia3D(container, {
        format,
        title: game.title,
        coverUrl: cover,
        customLabelUrl: customLabel,
        labelFullBleed,
        shellColor,
        translucent,
        metallic,
        onFail: () => setFailed(true),
      });
    } catch {
      stop = null;
    }
    if (!stop) {
      setFailed(true);
      return;
    }
    return stop;
  }, [
    failed,
    format,
    game.title,
    cover,
    customLabel,
    labelFullBleed,
    shellColor,
    translucent,
    metallic,
  ]);

  if (failed) {
    return (
      <div className="flex h-44 w-44 items-center justify-center rounded-2xl bg-black/45 p-3 text-center text-xs font-semibold text-white/85 ring-1 ring-white/25 backdrop-blur">
        Seu navegador não liberou o WebGL pra exibir a mídia 3D agora.
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className="h-60 w-60 drop-shadow-[0_18px_28px_rgba(0,0,0,0.65)] sm:h-68 sm:w-68"
    />
  );
}

const FRONT_POSE = { x: 6, y: 22 };

/**
 * Caixa de jogo 3D girável: frente com a arte, lombada com o título,
 * verso com a contracapa real do jogo (ou uma contracapa gerada no
 * estilo de caixa de verdade, quando não há verso real). Ao abrir a
 * ficha ela já gira sozinha; arrastar pausa o giro e gira com inércia,
 * e o giro automático retoma sozinho um instante depois de soltar
 * (se estava ligado). Toque duplo ou botão volta pra frente.
 */
function Cover3D({ game }: { game: Game }) {
  const s = sectionOf(game.section);
  const spec = boxFormatOf(game);
  // A rotação vai direto no elemento (sem setState a cada quadro):
  // re-renderizar a caixa 3D 60x por segundo pesava demais no celular
  // do Lucas e a ficha abria em tela preta.
  const boxRef = useRef<HTMLDivElement | null>(null);
  const [opened, setOpened] = useState(false);
  const [showMediaTools, setShowMediaTools] = useState(false);
  const [mediaOverride, setMediaOverride] = useState<MediaOverride | null>(() =>
    loadMediaOverride(game.id),
  );
  const [labelQuery, setLabelQuery] = useState("");
  const [labelUrlInput, setLabelUrlInput] = useState("");
  const [labelSearching, setLabelSearching] = useState(false);
  const [labelImporting, setLabelImporting] = useState(false);
  const [labelResults, setLabelResults] = useState<MediaLabelCandidate[]>([]);
  const [labelStatus, setLabelStatus] = useState<string | null>(null);
  const labelFileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setMediaOverride(loadMediaOverride(game.id));
    setShowMediaTools(false);
    setLabelResults([]);
    setLabelStatus(null);
    setLabelQuery("");
    setLabelUrlInput("");
  }, [game.id]);

  function updateMediaOverride(patch: Partial<MediaOverride> | null) {
    setMediaOverride((prev) => {
      const next: MediaOverride | null =
        patch === null ? null : { ...(prev ?? {}), ...patch };
      saveMediaOverride(game.id, next);
      return next;
    });
  }

  async function handleSearchLabels() {
    setLabelSearching(true);
    setLabelStatus(null);
    try {
      const releaseYear = game.releaseOn ? Number(game.releaseOn.slice(0, 4)) : null;
      const found = await searchPhysicalLabelImages({
        title: game.title,
        format: spec.key,
        platform: game.platform,
        releaseYear: Number.isFinite(releaseYear) ? releaseYear : null,
        customQuery: labelQuery.trim() || null,
      });
      setLabelResults(found);
      if (found.length === 0) {
        setLabelStatus(
          "Não achei nenhuma foto de rótulo com esse termo. Tenta digitar o nome do jogo em inglês ou enviar a foto direto!",
        );
      }
    } catch {
      setLabelStatus("Não consegui pesquisar agora. Tenta de novo em instantes.");
    } finally {
      setLabelSearching(false);
    }
  }

  async function handlePickLabelUrl(url: string) {
    setLabelImporting(true);
    setLabelStatus(null);
    try {
      const dataUrl = await importLabelFromUrl(url);
      if (!dataUrl) {
        setLabelStatus("Esse site bloqueou o download da imagem. Tenta outra opção ou envia a foto salva no aparelho.");
        return;
      }
      updateMediaOverride({ labelDataUrl: dataUrl, labelFullBleed: true });
      setLabelUrlInput("");
      setLabelStatus("Rótulo aplicado no modelo 3D!");
    } finally {
      setLabelImporting(false);
    }
  }

  async function handlePickLabelFile(file: File | null) {
    if (!file) return;
    setLabelImporting(true);
    setLabelStatus(null);
    try {
      const dataUrl = await importLabelFromFile(file);
      if (!dataUrl) {
        setLabelStatus("Não consegui ler essa imagem. Tenta JPG, PNG ou WEBP.");
        return;
      }
      updateMediaOverride({ labelDataUrl: dataUrl, labelFullBleed: true });
      setLabelStatus("Foto aplicada no rótulo 3D!");
    } finally {
      setLabelImporting(false);
      if (labelFileInputRef.current) labelFileInputRef.current.value = "";
    }
  }
  // Já nasce girando sozinha ao selecionar a caixinha (respeita quem
  // pediu menos movimento no aparelho).
  const [spinning, setSpinning] = useState(
    () =>
      typeof window === "undefined" ||
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const rotRef = useRef(FRONT_POSE);
  const dragRef = useRef<{
    pointerId: number;
    lastX: number;
    lastY: number;
    lastT: number;
    moved: number;
  } | null>(null);
  const velRef = useRef({ x: 0, y: 0 });
  const rafRef = useRef<number | null>(null);
  const lastTapRef = useRef(0);
  // Giro automático pausado pelo dedo: retoma depois de soltar.
  const resumeTimerRef = useRef<number | null>(null);
  const resumeSpinRef = useRef(false);

  function cancelResume() {
    if (resumeTimerRef.current != null) window.clearTimeout(resumeTimerRef.current);
    resumeTimerRef.current = null;
    resumeSpinRef.current = false;
  }

  function scheduleResume(delayMs: number) {
    if (!resumeSpinRef.current) return;
    if (resumeTimerRef.current != null) window.clearTimeout(resumeTimerRef.current);
    resumeTimerRef.current = window.setTimeout(() => {
      resumeTimerRef.current = null;
      resumeSpinRef.current = false;
      setSpinning(true);
    }, delayMs);
  }

  function apply(next: { x: number; y: number }) {
    const clamped = { x: Math.max(-28, Math.min(28, next.x)), y: next.y };
    rotRef.current = clamped;
    if (boxRef.current) {
      boxRef.current.style.transform = `rotateX(${clamped.x}deg) rotateY(${clamped.y}deg)`;
    }
  }

  function stopMotion() {
    if (rafRef.current != null) cancelAnimationFrame(rafRef.current);
    rafRef.current = null;
  }

  useEffect(
    () => () => {
      stopMotion();
      if (resumeTimerRef.current != null) window.clearTimeout(resumeTimerRef.current);
    },
    [],
  );

  // Giro automático lento, só pra ficar olhando.
  useEffect(() => {
    if (!spinning) return;
    let raf = 0;
    let last = performance.now();
    const step = (now: number) => {
      const dt = Math.min(50, now - last);
      last = now;
      apply({ x: rotRef.current.x, y: rotRef.current.y + dt * 0.045 });
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [spinning]);

  function animateTo(target: { x: number; y: number }) {
    stopMotion();
    cancelResume();
    setSpinning(false);
    const from = { ...rotRef.current };
    const start = performance.now();
    const duration = 550;
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const ease = 1 - Math.pow(1 - t, 3);
      apply({
        x: from.x + (target.x - from.x) * ease,
        y: from.y + (target.y - from.y) * ease,
      });
      if (t < 1) rafRef.current = requestAnimationFrame(step);
      else rafRef.current = null;
    };
    rafRef.current = requestAnimationFrame(step);
  }

  function goFront() {
    setOpened(false);
    const turns = Math.round((rotRef.current.y - FRONT_POSE.y) / 360);
    animateTo({ x: FRONT_POSE.x, y: turns * 360 + FRONT_POSE.y });
  }

  function goBack() {
    setOpened(false);
    const turns = Math.round((rotRef.current.y - 180) / 360);
    animateTo({ x: 0, y: turns * 360 + 180 });
  }

  function toggleOpenCase() {
    if (opened) {
      setOpened(false);
      const turns = Math.round((rotRef.current.y - FRONT_POSE.y) / 360);
      animateTo({ x: FRONT_POSE.x, y: turns * 360 + FRONT_POSE.y });
      return;
    }
    const turns = Math.round(rotRef.current.y / 360);
    animateTo({ x: 5, y: turns * 360 + 6 });
    setOpened(true);
  }

  function startInertia() {
    stopMotion();
    let last = performance.now();
    const step = (now: number) => {
      const dt = Math.min(50, now - last);
      last = now;
      const vel = velRef.current;
      if (Math.abs(vel.y) < 0.008 && Math.abs(vel.x) < 0.008) {
        rafRef.current = null;
        return;
      }
      apply({
        x: rotRef.current.x + vel.x * dt,
        y: rotRef.current.y + vel.y * dt,
      });
      const decay = Math.pow(0.94, dt / 16.7);
      vel.x *= decay;
      vel.y *= decay;
      rafRef.current = requestAnimationFrame(step);
    };
    rafRef.current = requestAnimationFrame(step);
  }

  function onPointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    if (opened) return;
    stopMotion();
    // Pausa o giro automático enquanto o dedo manda; lembra de retomar.
    resumeSpinRef.current = spinning || resumeSpinRef.current;
    if (resumeTimerRef.current != null) window.clearTimeout(resumeTimerRef.current);
    resumeTimerRef.current = null;
    setSpinning(false);
    event.currentTarget.setPointerCapture(event.pointerId);
    dragRef.current = {
      pointerId: event.pointerId,
      lastX: event.clientX,
      lastY: event.clientY,
      lastT: performance.now(),
      moved: 0,
    };
    velRef.current = { x: 0, y: 0 };
  }

  function onPointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    const now = performance.now();
    const dt = Math.max(1, now - drag.lastT);
    const dx = event.clientX - drag.lastX;
    const dy = event.clientY - drag.lastY;
    drag.moved += Math.abs(dx) + Math.abs(dy);
    const dRotY = dx * 0.55;
    const dRotX = -dy * 0.35;
    apply({ x: rotRef.current.x + dRotX, y: rotRef.current.y + dRotY });
    // Velocidade suavizada pra inércia ao soltar.
    velRef.current = {
      x: velRef.current.x * 0.6 + (dRotX / dt) * 0.4,
      y: velRef.current.y * 0.6 + (dRotY / dt) * 0.4,
    };
    drag.lastX = event.clientX;
    drag.lastY = event.clientY;
    drag.lastT = now;
  }

  function onPointerUp(event: ReactPointerEvent<HTMLDivElement>) {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    dragRef.current = null;
    if (drag.moved < 8) {
      // Toque: o segundo toque rápido volta pra frente.
      const now = performance.now();
      if (now - lastTapRef.current < 320) {
        lastTapRef.current = 0;
        goFront();
        return;
      }
      lastTapRef.current = now;
      scheduleResume(1600);
      return;
    }
    startInertia();
    // Depois da inércia, volta a girar sozinha (se estava girando).
    scheduleResume(2800);
  }

  const depth = spec.depth;
  const half = depth / 2;
  const backRows: Array<[string, string]> = [
    [s.dateLabel, fmtDate(game.finishedOn)],
    ["Horas de jogo", fmtHoursFull(game.hoursSeconds)],
    ["Plataforma", game.platform ?? "Não registrada"],
    ["Gênero", game.genre ?? "Não registrado"],
    ["Desenvolvedora", game.developer ?? "Não registrada"],
    ["Lançamento", fmtDate(game.releaseOn)],
  ];
  if (game.section === "rezerados") {
    backRows.push([
      "Rezeramento",
      game.replayNumber != null ? `${game.replayNumber}ª vez` : "Não registrado",
    ]);
  }
  if (game.section === "platinados") {
    backRows.push([
      "Total de platinas",
      game.platinumTotal != null ? String(game.platinumTotal) : "Não registrado",
    ]);
  }

  // Lombada/bordas na cor da plataforma; no formato padrão (e celular),
  // segue a cor da seção, como antes.
  const sectionSpine = !spec.spineBg && !spec.spineClass;
  const edgeBg = sectionSpine
    ? `linear-gradient(180deg, ${s.color}, #1b2450 130%)`
    : (spec.spineBg ?? spec.edge);
  const backCover = backCoverSrc(game);
  const mediaInfo = physicalMediaInfo(spec.key);
  const defaultShell = detectDefaultShellAppearance(game.title, spec.key);
  const isCartOrCard = mediaInfo.kind === "cartridge" || mediaInfo.kind === "card";
  const boxWidth =
    spec.aspect > 1.15
      ? "min(336px, 84vw)"
      : `min(${Math.round(318 * spec.aspect)}px, ${spec.aspect >= 0.95 ? 86 : 68}vw)`;
  const frontRadius = `${Math.max(2, spec.radius - 4)}px ${spec.radius}px ${spec.radius}px ${Math.max(2, spec.radius - 4)}px`;
  const backRadius = `${spec.radius}px ${Math.max(2, spec.radius - 4)}px ${Math.max(2, spec.radius - 4)}px ${spec.radius}px`;

  return (
    <div>
      <div
        className="box3d-scene relative mx-auto flex items-center justify-center py-4 outline-none"
        role="img"
        aria-label={`Caixa 3D de ${game.title} no formato ${spec.label}. ${opened ? "Caixinha aberta mostrando a mídia física em 3D." : "Arrasta pra girar e ver a lombada e o verso."}`}
        tabIndex={0}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onKeyDown={(event) => {
          if (opened) return;
          if (event.key === "ArrowLeft") apply({ ...rotRef.current, y: rotRef.current.y - 18 });
          if (event.key === "ArrowRight") apply({ ...rotRef.current, y: rotRef.current.y + 18 });
          if (event.key === "ArrowUp") apply({ ...rotRef.current, x: rotRef.current.x + 8 });
          if (event.key === "ArrowDown") apply({ ...rotRef.current, x: rotRef.current.x - 8 });
        }}
      >
        <div
          aria-hidden
          className="box3d-shadow absolute bottom-1 left-1/2 h-8 w-56 -translate-x-1/2 rounded-full"
        />
        <div
          ref={boxRef}
          className="box3d"
          style={{
            width: boxWidth,
            aspectRatio: spec.aspect,
            transform: `rotateX(${FRONT_POSE.x}deg) rotateY(${FRONT_POSE.y}deg)`,
          }}
        >
          {/* Interior da caixinha (berço do disco/cartucho visível quando abre!) */}
          <div
            aria-hidden
            className="box3d-face inset-0 overflow-hidden"
            style={{
              transform: `translateZ(${Math.max(1, half - 2)}px)`,
              borderRadius: frontRadius,
              background: `radial-gradient(circle at 50% 48%, ${mediaInfo.trayAccent}28, ${mediaInfo.trayBg} 72%)`,
              boxShadow: "inset 0 0 18px rgb(0 0 0 / 0.72), inset 0 0 0 2px rgb(255 255 255 / 0.08)",
            }}
          >
            {mediaInfo.kind === "disc" || mediaInfo.kind === "umd" ? (
              <div className="flex h-full w-full items-center justify-center p-5">
                <div
                  className="flex aspect-square w-4/5 items-center justify-center rounded-full"
                  style={{
                    boxShadow: "inset 0 2px 12px rgb(0 0 0 / 0.65), 0 0 0 1px rgb(255 255 255 / 0.12)",
                    background: "radial-gradient(circle, rgb(0 0 0 / 0.35), transparent 70%)",
                  }}
                >
                  <div className="flex h-9 w-9 items-center justify-center rounded-full bg-black/55 ring-2 ring-white/20">
                    <div className="h-3.5 w-3.5 rounded-full bg-white/25" />
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex h-full w-full items-center justify-center p-6">
                <div
                  className="h-3/4 w-3/4 rounded-2xl"
                  style={{
                    boxShadow: "inset 0 3px 14px rgb(0 0 0 / 0.7), 0 0 0 1px rgb(255 255 255 / 0.12)",
                    background: "linear-gradient(180deg, rgb(0 0 0 / 0.3), rgb(0 0 0 / 0.5))",
                  }}
                />
              </div>
            )}
          </div>

          {/* Tampa frontal articulada (abre para a esquerda como caixa real!) */}
          <div
            className="box3d-lid"
            style={{
              transform: `translateZ(${half}px) rotateY(${opened ? -132 : 0}deg)`,
            }}
          >
            {/* Lado externo da tampa: arte da capa */}
            <div
              className="box3d-face box3d-front"
              style={{ borderRadius: frontRadius }}
            >
              <BoxFace spec={spec}>
                <CoverArt game={game} />
              </BoxFace>
            </div>
            {/* Lado interno da tampa: encarte/manual quando a caixinha abre */}
            <div
              aria-hidden
              className="box3d-face inset-0 flex flex-col justify-between overflow-hidden p-4 text-white"
              style={{
                transform: "rotateY(180deg)",
                borderRadius: backRadius,
                background: `linear-gradient(160deg, ${mediaInfo.trayBg}, #0b0e1c 92%)`,
                boxShadow: "inset 0 0 14px rgb(0 0 0 / 0.75), inset 0 0 0 1px rgb(255 255 255 / 0.1)",
              }}
            >
              <div className="flex items-center justify-between text-[10px] font-bold tracking-wider text-white/55 uppercase">
                <span>Manual</span>
                <span>{game.platform ?? spec.label}</span>
              </div>
              <div className="mx-auto flex w-4/5 flex-col items-center rounded-xl bg-white/8 p-3 text-center ring-1 ring-white/15">
                <span className="font-[family-name:var(--font-display)] line-clamp-2 text-xs font-extrabold">
                  {game.title}
                </span>
                <span className="mt-1 text-[10px] text-white/65">
                  {mediaInfo.label}
                </span>
              </div>
              <div className="flex justify-between px-3 opacity-35">
                <span className="h-6 w-1.5 rounded-full bg-white" />
                <span className="h-6 w-1.5 rounded-full bg-white" />
              </div>
            </div>
          </div>

          {/* Verso: contracapa real do jogo; sem ela, contracapa gerada */}
          <div
            className="box3d-face box3d-back text-white"
            style={{
              transform: `rotateY(180deg) translateZ(${half}px)`,
              borderRadius: backRadius,
              background: `linear-gradient(165deg, #232c63 0%, #141a38 62%, #0d1226 100%)`,
            }}
          >
            <BoxFace spec={spec}>
              {backCover ? (
                <img
                  src={backCover}
                  alt={`Contracapa de ${game.title}`}
                  className="h-full w-full object-cover"
                  loading="lazy"
                  draggable={false}
                />
              ) : (
                <GeneratedBackCover game={game} spec={spec} rows={backRows} />
              )}
            </BoxFace>
          </div>

          {/* Lombada esquerda, com o título */}
          <div
            aria-hidden
            className={`box3d-face top-0 left-0 flex h-full items-center justify-center overflow-hidden ${spec.spineClass ?? ""}`}
            style={{
              width: depth,
              transform: `rotateY(-90deg) translateZ(${half}px)`,
              background: spec.spineClass ? undefined : edgeBg,
              boxShadow: "inset 0 0 0 1px rgb(0 0 0 / 0.25)",
            }}
          >
            <span
              className="font-[family-name:var(--font-display)] max-h-[92%] truncate text-sm font-extrabold tracking-wide whitespace-nowrap [writing-mode:vertical-rl]"
              style={{
                color: spec.spineText,
                textShadow:
                  spec.spineText === "#ffffff"
                    ? "0 1px 3px rgb(0 0 0 / 0.6)"
                    : "0 1px 2px rgb(255 255 255 / 0.6)",
              }}
            >
              {game.title}
              {game.platform ? ` · ${game.platform}` : ""}
            </span>
          </div>

          {/* Borda direita (abertura da caixa) */}
          <div
            aria-hidden
            className="box3d-face top-0 right-0 h-full"
            style={{
              width: depth,
              transform: `rotateY(90deg) translateZ(${half}px)`,
              background: sectionSpine
                ? "linear-gradient(180deg, #2b3563, #141a38)"
                : `linear-gradient(180deg, ${spec.edge}, rgb(0 0 0 / 0.35)), ${spec.edge}`,
            }}
          />
          {/* Topo e base */}
          <div
            aria-hidden
            className="box3d-face top-0 left-0 w-full"
            style={{
              height: depth,
              transform: `rotateX(90deg) translateZ(${half}px)`,
              background: spec.spineClass ? spec.edge : edgeBg,
            }}
          />
          {/* Base */}
          <div
            aria-hidden
            className="box3d-face bottom-0 left-0 w-full"
            style={{
              height: depth,
              transform: `rotateX(-90deg) translateZ(${half}px)`,
              background: sectionSpine ? "#141a38" : spec.edge,
            }}
          />
        </div>

        {/* Mídia física 3D saindo de dentro da caixinha aberta! */}
        {opened && (
          <div className="media-pop-out absolute inset-0 z-20 flex items-center justify-center">
            <SafeBoundary fallback={null}>
              <PhysicalMedia3D
                game={game}
                format={spec.key}
                override={mediaOverride}
              />
            </SafeBoundary>
          </div>
        )}
      </div>

      <p
        className="mt-1 flex items-center justify-center gap-1.5 text-center text-sm font-medium text-white/85"
        style={{ textShadow: "0 1px 8px rgb(0 0 0 / 0.7)" }}
      >
        <Hand size={15} />
        {opened
          ? "Arrasta a fita/disco pra girar 360° e ver frente e verso"
          : "Ela já gira sozinha · arrasta pra girar do teu jeito"}
      </p>
      <p
        className="mt-0.5 text-center text-xs font-semibold text-white/70"
        style={{ textShadow: "0 1px 8px rgb(0 0 0 / 0.7)" }}
      >
        {opened
          ? `${mediaInfo.label} · ${isCartOrCard && !mediaOverride?.shellColor ? defaultShell.label : mediaInfo.subtitle}`
          : `Caixinha no formato ${spec.label}`}
      </p>

      <div className="mt-3 flex flex-wrap justify-center gap-2">
        <button
          type="button"
          onClick={toggleOpenCase}
          aria-pressed={opened}
          className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-sm font-extrabold whitespace-nowrap shadow transition ${
            opened
              ? "bg-white text-[#141a38]"
              : "bg-white/20 text-white ring-1 ring-white/40 hover:bg-white/30"
          }`}
        >
          <Disc3 size={15} />
          {opened ? "Fechar caixinha" : "Abrir caixinha"}
        </button>
        {opened && (
          <button
            type="button"
            onClick={() => setShowMediaTools((v) => !v)}
            aria-pressed={showMediaTools}
            className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-sm font-bold whitespace-nowrap ring-1 transition ${
              showMediaTools
                ? "bg-[#ffb627] text-[#141a38] ring-[#ffb627]"
                : "bg-white/15 text-white ring-white/30 hover:bg-white/25"
            }`}
          >
            <Palette size={15} /> Cor / Rótulo
          </button>
        )}
        <button
          type="button"
          onClick={goFront}
          className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3.5 py-2 text-sm font-bold whitespace-nowrap text-white ring-1 ring-white/30"
        >
          <RotateCcw size={15} /> Frente
        </button>
        <button
          type="button"
          onClick={goBack}
          className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3.5 py-2 text-sm font-bold whitespace-nowrap text-white ring-1 ring-white/30"
        >
          <FlipHorizontal2 size={15} /> Verso
        </button>
        {!opened && (
          <button
            type="button"
            onClick={() => {
              stopMotion();
              cancelResume();
              setSpinning((v) => !v);
            }}
            aria-pressed={spinning}
            className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-sm font-bold whitespace-nowrap text-[#141a38]"
            style={{ backgroundColor: s.color }}
          >
            {spinning ? <Pause size={15} /> : <Play size={15} />}
            {spinning ? "Parar" : "Girar sozinha"}
          </button>
        )}
      </div>

      {/* Painel compacto pra buscar rótulo real na internet, subir foto ou trocar cor/translúcido */}
      {opened && showMediaTools && (
        <div className="mx-auto mt-3 max-w-md space-y-3 rounded-2xl bg-[#0e1430]/90 p-3.5 text-left text-white shadow-xl ring-1 ring-white/20 backdrop-blur-md">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-extrabold tracking-wide text-[#ffb627] uppercase">
              Personalizar {isCartOrCard ? "cartucho / cartão 3D" : "disco 3D"}
            </span>
            {mediaOverride && (
              <button
                type="button"
                onClick={() => {
                  updateMediaOverride(null);
                  setLabelStatus("Voltou pro padrão automático do jogo.");
                }}
                className="text-[11px] font-bold text-white/70 underline hover:text-white"
              >
                Restaurar automático
              </button>
            )}
          </div>

          {/* 1. Rótulo real do cartucho/disco */}
          <div className="space-y-2">
            <p className="text-xs font-bold text-white/90">
              Rótulo real do {isCartOrCard ? "cartucho" : "disco"} (pode ser diferente da capa!)
            </p>
            <div className="flex gap-1.5">
              <input
                type="text"
                value={labelQuery}
                onChange={(e) => setLabelQuery(e.target.value)}
                placeholder={`Ex: ${game.title} ${game.platform ?? ""} label`}
                className="min-w-0 flex-1 rounded-xl bg-white/10 px-2.5 py-1.5 text-xs text-white placeholder:text-white/45 ring-1 ring-white/20 outline-none focus:ring-[#ffb627]"
              />
              <button
                type="button"
                disabled={labelSearching}
                onClick={() => void handleSearchLabels()}
                className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-[#ffb627] px-3 py-1.5 text-xs font-extrabold text-[#141a38] disabled:opacity-60"
              >
                <Search size={13} />
                {labelSearching ? "Buscando..." : "Buscar IA"}
              </button>
            </div>

            {labelResults.length > 0 && (
              <div className="grid grid-cols-4 gap-1.5 pt-1">
                {labelResults.map((cand) => (
                  <button
                    key={cand.id}
                    type="button"
                    disabled={labelImporting}
                    onClick={() => void handlePickLabelUrl(cand.url)}
                    title={`${cand.label} (${cand.source})`}
                    className="group relative aspect-square overflow-hidden rounded-lg bg-black/40 ring-1 ring-white/20 transition hover:ring-2 hover:ring-[#ffb627]"
                  >
                    <img
                      src={cand.previewUrl}
                      alt={cand.label}
                      className="h-full w-full object-cover"
                      referrerPolicy="no-referrer"
                    />
                  </button>
                ))}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-1.5">
              <input
                ref={labelFileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => void handlePickLabelFile(e.target.files?.[0] ?? null)}
              />
              <button
                type="button"
                disabled={labelImporting}
                onClick={() => labelFileInputRef.current?.click()}
                className="inline-flex items-center gap-1 rounded-lg bg-white/15 px-2.5 py-1.5 text-[11px] font-bold text-white ring-1 ring-white/25 hover:bg-white/25"
              >
                <ImagePlus size={13} /> Enviar foto do aparelho
              </button>
              <div className="flex min-w-0 flex-1 items-center gap-1">
                <input
                  type="url"
                  value={labelUrlInput}
                  onChange={(e) => setLabelUrlInput(e.target.value)}
                  placeholder="Ou cola link da imagem..."
                  className="min-w-0 flex-1 rounded-lg bg-white/10 px-2 py-1.5 text-[11px] text-white placeholder:text-white/45 ring-1 ring-white/20 outline-none focus:ring-[#ffb627]"
                />
                {labelUrlInput.trim() && (
                  <button
                    type="button"
                    disabled={labelImporting}
                    onClick={() => void handlePickLabelUrl(labelUrlInput)}
                    className="rounded-lg bg-white px-2 py-1.5 text-[11px] font-extrabold text-[#141a38]"
                  >
                    Aplicar
                  </button>
                )}
              </div>
            </div>

            {mediaOverride?.labelDataUrl && (
              <button
                type="button"
                onClick={() =>
                  updateMediaOverride({ labelDataUrl: null, labelFullBleed: false })
                }
                className="text-[11px] font-semibold text-rose-300 underline hover:text-rose-200"
              >
                Voltar a usar a capa da caixinha no rótulo
              </button>
            )}
            {labelStatus && (
              <p className="text-[11px] font-semibold text-[#ffd166]">{labelStatus}</p>
            )}
          </div>

          {/* 2. Cor e translucidez da carcaça (para cartuchos e game cards) */}
          {isCartOrCard && (
            <div className="space-y-2 border-t border-white/15 pt-2.5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-bold text-white/90">Cor da carcaça</p>
                <label className="inline-flex cursor-pointer items-center gap-1.5 text-[11px] font-semibold text-white/80">
                  <input
                    type="checkbox"
                    checked={mediaOverride?.translucent ?? defaultShell.translucent}
                    onChange={(e) =>
                      updateMediaOverride({ translucent: e.target.checked })
                    }
                    className="h-3.5 w-3.5 accent-[#ffb627]"
                  />
                  Translúcido (ver placa interna)
                </label>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {SHELL_COLOR_PRESETS.map((preset) => {
                  const isAuto = preset.id === "auto";
                  const active = isAuto
                    ? !mediaOverride?.shellColor
                    : mediaOverride?.shellColor === preset.color &&
                      (mediaOverride?.translucent ?? false) === preset.translucent;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      title={preset.label}
                      onClick={() =>
                        isAuto
                          ? updateMediaOverride({
                              shellColor: null,
                              translucent: null,
                              metallic: null,
                            })
                          : updateMediaOverride({
                              shellColor: preset.color,
                              translucent: preset.translucent,
                              metallic: Boolean(preset.metallic),
                            })
                      }
                      className={`inline-flex items-center gap-1.5 rounded-full px-2 py-1 text-[11px] font-bold transition ${
                        active
                          ? "bg-white text-[#141a38] ring-2 ring-[#ffb627]"
                          : "bg-white/10 text-white/85 ring-1 ring-white/20 hover:bg-white/20"
                      }`}
                    >
                      {!isAuto && (
                        <span
                          className="h-3 w-3 rounded-full ring-1 ring-white/50"
                          style={{
                            background: preset.translucent
                              ? `radial-gradient(circle at 35% 35%, #fff, ${preset.color} 60%)`
                              : preset.color,
                            opacity: preset.translucent ? 0.85 : 1,
                          }}
                        />
                      )}
                      {isAuto ? "Auto" : preset.label.split(" (")[0]}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/**
 * Caixinha 3D em miniatura pro Dashboard (Jogo com mais / menos horas):
 * mantém a proporção real da plataforma, frente, lombada e contracapa,
 * girando suavemente em CSS puro sem pesar no celular.
 */
function MiniCover3D({ game }: { game: Game }) {
  const s = sectionOf(game.section);
  const spec = boxFormatOf(game);
  const depth = Math.max(8, Math.round(spec.depth * 0.46));
  const half = depth / 2;
  const radius = Math.max(2, Math.round(spec.radius * 0.55));
  const frontRadius = `${Math.max(1, radius - 2)}px ${radius}px ${radius}px ${Math.max(1, radius - 2)}px`;
  const backRadius = `${radius}px ${Math.max(1, radius - 2)}px ${Math.max(1, radius - 2)}px ${radius}px`;
  const sectionSpine = !spec.spineBg && !spec.spineClass;
  const edgeBg = sectionSpine
    ? `linear-gradient(180deg, ${s.color}, #1b2450 130%)`
    : (spec.spineBg ?? spec.edge);
  const backCover = backCoverSrc(game);
  const backRows: Array<[string, string]> = [
    [s.dateLabel, fmtDate(game.finishedOn)],
    ["Horas", fmtHoursFull(game.hoursSeconds)],
    ["Plataforma", game.platform ?? "—"],
  ];
  const targetHeight = spec.aspect > 1.15 ? 92 : spec.aspect >= 0.95 ? 108 : 128;
  const boxWidth = Math.round(targetHeight * spec.aspect);

  return (
    <span
      aria-hidden
      className="mini-box3d-scene relative mx-auto my-2 flex h-[146px] items-center justify-center"
    >
      <span
        className="box3d-shadow absolute bottom-1 left-1/2 h-4 w-24 -translate-x-1/2 rounded-full"
      />
      <span
        className="mini-box3d block"
        style={{
          width: boxWidth,
          height: targetHeight,
        }}
      >
        {/* Frente */}
        <span
          className="box3d-face box3d-front block"
          style={{ transform: `translateZ(${half}px)`, borderRadius: frontRadius }}
        >
          <BoxFace spec={spec}>
            <CoverArt game={game} />
          </BoxFace>
        </span>

        {/* Verso */}
        <span
          className="box3d-face box3d-back block text-white"
          style={{
            transform: `rotateY(180deg) translateZ(${half}px)`,
            borderRadius: backRadius,
            background: "linear-gradient(165deg, #232c63 0%, #141a38 62%, #0d1226 100%)",
          }}
        >
          <BoxFace spec={spec}>
            {backCover ? (
              <img
                src={backCover}
                alt=""
                className="h-full w-full object-cover"
                loading="lazy"
                draggable={false}
              />
            ) : (
              <GeneratedBackCover game={game} spec={spec} rows={backRows} />
            )}
          </BoxFace>
        </span>

        {/* Lombada esquerda */}
        <span
          className={`box3d-face top-0 left-0 flex h-full items-center justify-center overflow-hidden ${spec.spineClass ?? ""}`}
          style={{
            width: depth,
            transform: `rotateY(-90deg) translateZ(${half}px)`,
            background: spec.spineClass ? undefined : edgeBg,
            boxShadow: "inset 0 0 0 1px rgb(0 0 0 / 0.25)",
          }}
        >
          <span
            className="font-[family-name:var(--font-display)] max-h-[90%] truncate text-[7px] font-extrabold tracking-wide whitespace-nowrap [writing-mode:vertical-rl]"
            style={{ color: spec.spineText }}
          >
            {game.title}
          </span>
        </span>

        {/* Borda direita */}
        <span
          className="box3d-face top-0 right-0 block h-full"
          style={{
            width: depth,
            transform: `rotateY(90deg) translateZ(${half}px)`,
            background: sectionSpine
              ? "linear-gradient(180deg, #2b3563, #141a38)"
              : `linear-gradient(180deg, ${spec.edge}, rgb(0 0 0 / 0.35)), ${spec.edge}`,
          }}
        />

        {/* Topo */}
        <span
          className="box3d-face top-0 left-0 block w-full"
          style={{
            height: depth,
            transform: `rotateX(90deg) translateZ(${half}px)`,
            background: spec.spineClass ? spec.edge : edgeBg,
          }}
        />

        {/* Base */}
        <span
          className="box3d-face bottom-0 left-0 block w-full"
          style={{
            height: depth,
            transform: `rotateX(-90deg) translateZ(${half}px)`,
            background: sectionSpine ? "#141a38" : spec.edge,
          }}
        />
      </span>
    </span>
  );
}

/** Ordena a prateleira (e a navegação anterior/próximo do card). */
function sortGames(list: Game[], sort: SortKey): Game[] {
  const byDate = (a: Game, b: Game) =>
    (b.finishedOn ?? "").localeCompare(a.finishedOn ?? "") || b.id - a.id;
  const copy = [...list];
  switch (sort) {
    case "nota":
      return copy.sort((a, b) => (b.rating ?? -1) - (a.rating ?? -1) || byDate(a, b));
    case "horas":
      return copy.sort(
        (a, b) => (b.hoursSeconds ?? -1) - (a.hoursSeconds ?? -1) || byDate(a, b),
      );
    case "lancamento-desc":
      return copy.sort((a, b) => {
        if (!a.releaseOn && !b.releaseOn) return byDate(a, b);
        if (!a.releaseOn) return 1;
        if (!b.releaseOn) return -1;
        return b.releaseOn.localeCompare(a.releaseOn) || byDate(a, b);
      });
    case "lancamento-asc":
      return copy.sort((a, b) => {
        if (!a.releaseOn && !b.releaseOn) return byDate(a, b);
        if (!a.releaseOn) return 1;
        if (!b.releaseOn) return -1;
        return a.releaseOn.localeCompare(b.releaseOn) || byDate(a, b);
      });
    case "titulo":
      return copy.sort((a, b) => a.title.localeCompare(b.title, "pt-BR"));
    default:
      return copy.sort(byDate);
  }
}

export function App({
  userEmail,
  onSignOut,
}: {
  userEmail?: string | null;
  onSignOut?: () => void;
} = {}) {
  const queryClient = useQueryClient();

  // Perfil próprio, amigos, convites ao vivo e modo visitante (somente leitura!)
  const [visitingProfile, setVisitingProfile] = useState<UserProfile | null>(null);
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [friendsModalOpen, setFriendsModalOpen] = useState(false);
  const [friendsModalTab, setFriendsModalTab] = useState<"friends" | "requests" | "search">(
    "friends",
  );
  const isVisiting = visitingProfile !== null;

  const myProfileQuery = useQuery({
    queryKey: ["my-profile"],
    queryFn: () => api.getMyProfile(),
  });
  const myProfile = myProfileQuery.data ?? null;

  const friendsQuery = useQuery({
    queryKey: ["friends"],
    queryFn: () => api.listFriends(),
  });
  const friendsList = friendsQuery.data?.friends ?? [];
  const incomingRequests = friendsQuery.data?.incoming ?? [];
  const outgoingRequests = friendsQuery.data?.outgoing ?? [];

  const invitesQuery = useQuery({
    queryKey: ["room-invites"],
    queryFn: () => api.listIncomingRoomInvites(),
    refetchInterval: 25000,
  });
  const incomingInvites = invitesQuery.data ?? [];

  const giftsQuery = useQuery({
    queryKey: ["unopened-gifts"],
    queryFn: () => api.listUnopenedGifts(),
    refetchInterval: 25000,
  });
  const unopenedGifts = giftsQuery.data ?? [];

  const clothingGiftsQuery = useQuery({
    queryKey: ["unclaimed-clothing-gifts"],
    queryFn: () => api.listUnclaimedClothingGifts(),
    refetchInterval: 25000,
  });
  const unclaimedClothingGifts = clothingGiftsQuery.data ?? [];

  const totalPendingDoorGifts = unopenedGifts.length + unclaimedClothingGifts.length;
  const firstDoorGiftSender =
    unopenedGifts[0]?.senderProfile ?? unclaimedClothingGifts[0]?.senderProfile ?? null;
  const socialBadgeCount = incomingRequests.length + incomingInvites.length;

  useEffect(() => {
    if (!myProfile?.userId) return;
    return subscribeSocialNotifications(myProfile.userId, {
      onInviteChange: () => {
        void queryClient.invalidateQueries({ queryKey: ["room-invites"] });
      },
      onFriendshipChange: () => {
        void queryClient.invalidateQueries({ queryKey: ["friends"] });
      },
      onGiftChange: () => {
        void queryClient.invalidateQueries({ queryKey: ["unopened-gifts"] });
      },
      onClothingGiftChange: () => {
        void queryClient.invalidateQueries({ queryKey: ["unclaimed-clothing-gifts"] });
        setNotice("🎁 Um amigo enviou uma roupa de presente! Entre no seu Quarto 3D e olhe atrás da porta!");
      },
    });
  }, [myProfile?.userId, queryClient]);

  const gamesQuery = useQuery({
    queryKey: ["games", visitingProfile?.userId ?? "me"],
    queryFn: () =>
      api.listGames(visitingProfile ? { userId: visitingProfile.userId } : {}),
  });
  const games = useMemo(() => gamesQuery.data?.games ?? [], [gamesQuery.data]);

  const [tab, setTab] = useState<TabKey>("dashboard");
  const [section, setSection] = useState<SectionKey>("zerados");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<SortKey>("recentes");
  const [filterGenre, setFilterGenre] = useState("");
  const [filterDeveloper, setFilterDeveloper] = useState("");
  const [filterDecade, setFilterDecade] = useState("");
  const [filterReleaseYear, setFilterReleaseYear] = useState("");
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [formGame, setFormGame] = useState<Game | "new" | null>(null);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    setFilterGenre("");
    setFilterDeveloper("");
    setFilterDecade("");
    setFilterReleaseYear("");
  }, [section]);

  const invalidate = () =>
    queryClient.invalidateQueries({
      queryKey: ["games", visitingProfile?.userId ?? "me"],
    });

  function enterFriendProfile(profile: UserProfile) {
    setVisitingProfile(profile);
    setSelectedId(null);
    setFormGame(null);
    setQuery("");
    clearShelfFilters();
    setTab("dashboard");
  }

  function enterFriendRoom3D(profile: UserProfile) {
    setVisitingProfile(profile);
    setSelectedId(null);
    setFormGame(null);
    setTab("quarto");
  }

  function acceptRoomInvite(invite: RoomInviteEntry) {
    void api.dismissRoomInvite(invite.id).finally(() => {
      void queryClient.invalidateQueries({ queryKey: ["room-invites"] });
    });
    enterFriendRoom3D(invite.hostProfile);
    setNotice(`Você entrou no Quarto 3D de @${invite.hostProfile.username}!`);
  }

  function exitVisiting() {
    setVisitingProfile(null);
    setSelectedId(null);
    setQuery("");
    clearShelfFilters();
  }

  const deleteGame = useMutation({
    mutationFn: (id: number) => api.deleteGame({ id }),
    onSuccess: () => {
      setSelectedId(null);
      setNotice("Jogo removido da coleção.");
    },
    onError: () => setNotice("Não consegui remover. Tenta de novo."),
    onSettled: invalidate,
  });

  const counts = useMemo(() => {
    const map = new Map<SectionKey, number>();
    for (const g of games) map.set(g.section, (map.get(g.section) ?? 0) + 1);
    return map;
  }, [games]);

  const stats = useMemo(() => {
    const totalSeconds = games.reduce((acc, g) => acc + (g.hoursSeconds ?? 0), 0);
    const rated = games.filter((g) => g.rating != null);
    const avg = rated.length
      ? rated.reduce((acc, g) => acc + (g.rating ?? 0), 0) / rated.length
      : null;
    return { totalSeconds, avg };
  }, [games]);

  const latest = useMemo(() => {
    const dated = games
      .filter((g) => g.section === "zerados" && g.finishedOn)
      .sort((a, b) => (b.finishedOn ?? "").localeCompare(a.finishedOn ?? ""));
    return dated[0] ?? null;
  }, [games]);

  const sectionGames = useMemo(
    () => games.filter((g) => g.section === section),
    [games, section],
  );

  const filterOptions = useMemo(() => {
    const genreCounts = new Map<string, number>();
    const devCounts = new Map<string, number>();
    const decadeCounts = new Map<number, number>();
    const yearCounts = new Map<number, number>();
    for (const g of sectionGames) {
      const genre = g.genre?.trim();
      if (genre) genreCounts.set(genre, (genreCounts.get(genre) ?? 0) + 1);
      const dev = g.developer?.trim();
      if (dev) devCounts.set(dev, (devCounts.get(dev) ?? 0) + 1);
      const dec = releaseDecadeOf(g.releaseOn);
      if (dec != null) decadeCounts.set(dec, (decadeCounts.get(dec) ?? 0) + 1);
      const yr = releaseYearOf(g.releaseOn);
      if (yr != null) yearCounts.set(yr, (yearCounts.get(yr) ?? 0) + 1);
    }
    return {
      genres: [...genreCounts.entries()].sort((a, b) => a[0].localeCompare(b[0], "pt-BR")),
      developers: [...devCounts.entries()].sort((a, b) => a[0].localeCompare(b[0], "pt-BR")),
      decades: [...decadeCounts.entries()].sort((a, b) => a[0] - b[0]),
      years: [...yearCounts.entries()].sort((a, b) => b[0] - a[0]),
    };
  }, [sectionGames]);

  const hasActiveFilters = Boolean(
    filterGenre || filterDeveloper || filterDecade || filterReleaseYear,
  );

  function clearShelfFilters() {
    setFilterGenre("");
    setFilterDeveloper("");
    setFilterDecade("");
    setFilterReleaseYear("");
  }

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = sectionGames.filter((g) => {
      if (q) {
        const hay = `${g.title} ${g.genre ?? ""} ${g.developer ?? ""} ${g.platform ?? ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (filterGenre && (g.genre?.trim() ?? "") !== filterGenre) return false;
      if (filterDeveloper && (g.developer?.trim() ?? "") !== filterDeveloper) return false;
      if (filterDecade) {
        const dec = releaseDecadeOf(g.releaseOn);
        if (dec == null || String(dec) !== filterDecade) return false;
      }
      if (filterReleaseYear) {
        const yr = releaseYearOf(g.releaseOn);
        if (yr == null || String(yr) !== filterReleaseYear) return false;
      }
      return true;
    });
    return sortGames(filtered, sort);
  }, [
    sectionGames,
    query,
    filterGenre,
    filterDeveloper,
    filterDecade,
    filterReleaseYear,
    sort,
  ]);

  const selected = games.find((g) => g.id === selectedId) ?? null;

  // Navegação anterior/próximo dentro do card (pedido do Lucas em
  // 28/12/2026): passa de jogo sem fechar a ficha, na ordem da
  // prateleira da mesma aba — respeitando busca e ordenação ativas
  // quando o jogo foi aberto de lá. Aberto pelo Dashboard, navega
  // pelos jogos da seção dele na ordenação atual. Nas pontas volta
  // pro começo (loop).
  const [navDirection, setNavDirection] = useState(0);
  const navGames = useMemo(() => {
    if (!selected) return [];
    if (
      tab !== "dashboard" &&
      selected.section === section &&
      visible.some((g) => g.id === selected.id)
    ) {
      return visible;
    }
    return sortGames(
      games.filter((g) => g.section === selected.section),
      sort,
    );
  }, [selected, tab, section, visible, games, sort]);
  const navIndex = selected
    ? navGames.findIndex((g) => g.id === selected.id)
    : -1;
  const prevGame =
    navGames.length > 1 && navIndex >= 0
      ? navGames[(navIndex - 1 + navGames.length) % navGames.length]
      : undefined;
  const nextGame =
    navGames.length > 1 && navIndex >= 0
      ? navGames[(navIndex + 1) % navGames.length]
      : undefined;

  function openGame(id: number) {
    setNavDirection(0);
    setSelectedId(id);
  }

  function navigateGame(direction: 1 | -1) {
    const target = direction === 1 ? nextGame : prevGame;
    if (!target) return;
    setNavDirection(direction);
    setSelectedId(target.id);
  }
  const activeSection = sectionOf(section);

  return (
    <div className="relative min-h-screen bg-[var(--bg)] text-[var(--text)]">
      <GameRoomBackdrop />
      <div className="relative z-10">
      {/* Alerta ao vivo quando um amigo enviou um PRESENTE (Action Figure ou Roupa — só abre lá no Quarto 3D atrás da porta!) */}
      {!isVisiting && totalPendingDoorGifts > 0 && firstDoorGiftSender && tab !== "quarto" && (
        <div className="mx-auto max-w-5xl px-4 pt-3">
          <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-2xl bg-gradient-to-r from-red-600/90 via-rose-600/90 to-amber-600/90 px-4 py-2.5 text-white shadow-lg ring-2 ring-[#fbbf24]/70 backdrop-blur">
            <div className="flex min-w-0 items-center gap-2.5">
              <Gift size={18} className="shrink-0 animate-bounce text-[#fef08a]" />
              <div className="min-w-0">
                <p className="truncate text-xs font-extrabold sm:text-sm">
                  🎁 {firstDoorGiftSender.displayName} (@{firstDoorGiftSender.username}) te enviou um presente!
                </p>
                <p className="truncate text-[11px] text-white/90">
                  Entre no seu Quarto 3D e olhe atrás da porta pra abrir!
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setTab("quarto")}
              className="rounded-full bg-[#fef08a] px-3.5 py-1.5 text-xs font-extrabold text-[#141a38] shadow"
            >
              Ir pro meu Quarto 3D
            </button>
          </div>
        </div>
      )}

      {/* Banner ao vivo quando um amigo convida pro Quarto 3D dele! */}
      {incomingInvites.length > 0 &&
        !(isVisiting && tab === "quarto" && visitingProfile?.userId === incomingInvites[0]?.hostUserId) && (
          <div className="mx-auto max-w-5xl px-4 pt-3">
            <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-2xl bg-gradient-to-r from-purple-600/90 to-indigo-600/90 px-4 py-2.5 text-white shadow-lg ring-1 ring-purple-300/40 backdrop-blur">
              <div className="flex min-w-0 items-center gap-2.5">
                <Bell size={16} className="shrink-0 animate-bounce text-[#ffd166]" />
                <ProfileAvatar profile={incomingInvites[0]!.hostProfile} size="sm" />
                <div className="min-w-0">
                  <p className="truncate text-xs font-extrabold sm:text-sm">
                    {incomingInvites[0]!.hostProfile.displayName} (@
                    {incomingInvites[0]!.hostProfile.username}) te convidou pro Quarto 3D!
                  </p>
                  <p className="truncate text-[11px] text-white/80">
                    {incomingInvites[0]!.message || "Entre agora pra explorar o quarto juntos em tempo real!"}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => acceptRoomInvite(incomingInvites[0]!)}
                  className="rounded-full bg-[#ffb627] px-3.5 py-1.5 text-xs font-extrabold text-[#141a38] shadow"
                >
                  Entrar no Quarto 3D
                </button>
                <button
                  type="button"
                  onClick={() => {
                    void api.dismissRoomInvite(incomingInvites[0]!.id).finally(() => {
                      void queryClient.invalidateQueries({ queryKey: ["room-invites"] });
                    });
                  }}
                  aria-label="Dispensar convite"
                  className="rounded-full bg-white/15 p-1.5 text-white/85 hover:bg-white/25"
                >
                  <X size={14} />
                </button>
              </div>
            </div>
          </div>
        )}

      {/* Resumo da coleção */}
      <header className="pt-safe">
        <div className="mx-auto max-w-5xl px-4 pt-5">
          <div
            className={`relative overflow-hidden rounded-3xl px-5 py-6 text-white shadow-lg ${
              isVisiting
                ? "bg-gradient-to-br from-[#142d4c] via-[#1c3963] to-[#2e2664] ring-2 ring-sky-400/50"
                : "bg-gradient-to-br from-[#1b2450] via-[#232c63] to-[#3b2a6e]"
            }`}
          >
            <div
              aria-hidden
              className="absolute -top-10 -right-6 opacity-15"
            >
              <Gamepad2 size={170} />
            </div>
            <div className="relative z-10 flex flex-wrap items-start justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                {isVisiting ? (
                  <>
                    <ProfileAvatar profile={visitingProfile} size="md" />
                    <div className="min-w-0">
                      <span className="inline-flex items-center gap-1 rounded-full bg-sky-400/20 px-2.5 py-0.5 text-[10px] font-extrabold tracking-wide text-sky-200 uppercase ring-1 ring-sky-300/40">
                        <Eye size={11} /> Visitando perfil (somente leitura)
                      </span>
                      <h1 className="font-[family-name:var(--font-display)] mt-1 truncate text-2xl font-extrabold tracking-tight sm:text-3xl">
                        {visitingProfile.displayName}
                      </h1>
                      <p className="text-xs font-semibold text-white/70">
                        @{visitingProfile.username}
                      </p>
                    </div>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => setProfileModalOpen(true)}
                      title="Editar foto, nome e @usuario do seu perfil"
                      className="group flex min-w-0 items-center gap-3 rounded-2xl pr-2 text-left transition hover:bg-white/8"
                    >
                      <ProfileAvatar profile={myProfile} size="md" />
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-white/75">
                          {myProfile
                            ? `@${myProfile.username} · Editar perfil`
                            : "Zerados, rezerados, platinados e infinitos"}
                        </p>
                        <h1 className="font-[family-name:var(--font-display)] mt-0.5 truncate text-2xl font-extrabold tracking-tight sm:text-3xl">
                          {myProfile ? myProfile.displayName : "Minha coleção"}
                        </h1>
                      </div>
                    </button>
                  </>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {isVisiting && (
                  <button
                    type="button"
                    onClick={exitVisiting}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#ffb627] px-3.5 py-1.5 text-xs font-extrabold text-[#141a38] shadow"
                  >
                    <ArrowLeft size={14} /> Voltar pro meu perfil
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setFriendsModalTab(socialBadgeCount > 0 ? "requests" : "friends");
                    setFriendsModalOpen(true);
                  }}
                  className="relative inline-flex shrink-0 items-center gap-1.5 rounded-full bg-white/12 px-3 py-1.5 text-xs font-bold text-white/95 ring-1 ring-white/20 backdrop-blur transition hover:bg-white/20"
                >
                  <Users size={14} />
                  <span>Amigos</span>
                  {socialBadgeCount > 0 && (
                    <span className="rounded-full bg-rose-500 px-1.5 py-0.5 text-[10px] leading-none font-black text-white">
                      {socialBadgeCount}
                    </span>
                  )}
                </button>

                {!isVisiting && myProfile && (
                  <button
                    type="button"
                    onClick={() => setProfileModalOpen(true)}
                    className="inline-flex shrink-0 items-center gap-1 rounded-full bg-white/10 px-2.5 py-1.5 text-xs font-bold text-white/90 ring-1 ring-white/15 backdrop-blur transition hover:bg-white/20"
                    title="Editar meu perfil"
                  >
                    <Pencil size={12} />
                    <span className="hidden sm:inline">Perfil</span>
                  </button>
                )}

                {onSignOut && !isVisiting && (
                  <button
                    type="button"
                    onClick={onSignOut}
                    title={userEmail ? `Conectado como ${userEmail}` : "Sair da conta"}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-white/12 px-3 py-1.5 text-xs font-bold text-white/95 ring-1 ring-white/20 backdrop-blur transition hover:bg-white/20"
                  >
                    <LogOut size={14} />
                    <span>Sair</span>
                  </button>
                )}
              </div>
            </div>
            {!isVisiting && userEmail && (
              <p className="relative z-10 mt-1.5 truncate text-xs text-white/60">
                Sincronizado na nuvem · {userEmail}
              </p>
            )}
            <div className="mt-5 grid grid-cols-3 gap-3">
              <div>
                <p className="font-[family-name:var(--font-display)] text-2xl font-extrabold whitespace-nowrap text-[#ffb627] sm:text-3xl">
                  {counts.get("zerados") ?? 0}
                </p>
                <p className="text-xs font-medium text-white/75">jogos zerados</p>
              </div>
              <div>
                <p className="font-[family-name:var(--font-display)] text-2xl font-extrabold whitespace-nowrap text-[#22d3ee] sm:text-3xl">
                  {fmtHoursShort(stats.totalSeconds)}
                </p>
                <p className="text-xs font-medium text-white/75">de jogo somadas</p>
              </div>
              <div>
                <p className="font-[family-name:var(--font-display)] flex items-center gap-1 text-2xl font-extrabold whitespace-nowrap text-[#a78bfa] sm:text-3xl">
                  {stats.avg != null ? stats.avg.toFixed(1).replace(".", ",") : "—"}
                  <Star size={20} className="fill-[#ffb627] text-[#ffb627]" />
                </p>
                <p className="text-xs font-medium text-white/75">nota média</p>
              </div>
            </div>
            {latest && (
              <button
                type="button"
                onClick={() => openGame(latest.id)}
                className="mt-5 flex w-full items-center gap-3 rounded-2xl bg-white/10 p-3 text-left backdrop-blur transition hover:bg-white/15"
                aria-label={`Último zerado: ${latest.title}. Abrir ficha`}
              >
                <div className="w-10 shrink-0">
                  <Cover game={latest} />
                </div>
                <span className="min-w-0">
                  <span className="block text-xs font-semibold tracking-wide text-[#ffb627] uppercase">
                    Último zerado
                  </span>
                  <span className="block truncate font-semibold">{latest.title}</span>
                  <span className="block text-sm text-white/75">
                    {fmtDate(latest.finishedOn)}
                    {latest.platform ? ` · ${latest.platform}` : ""}
                  </span>
                </span>
                <span className="ml-auto shrink-0">
                  <Stars rating={latest.rating} size={14} />
                </span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Abas: Dashboard + Meu Quarto 3D + seções da coleção */}
      <nav
        aria-label="Seções da coleção"
        className="sticky top-0 z-20 mt-4 bg-[var(--bg)]/82 backdrop-blur-md"
      >
        <div className="mx-auto grid max-w-5xl grid-cols-3 gap-1 px-3 py-2 sm:grid-cols-6 sm:gap-1.5 sm:px-4">
          <button
            type="button"
            onClick={() => setTab("dashboard")}
            aria-pressed={tab === "dashboard"}
            className={`rounded-2xl px-0.5 py-2 text-center transition ${
              tab === "dashboard"
                ? "bg-[#fb7185] text-[#141a38] shadow-md"
                : "bg-[var(--surface)] text-[var(--dim)]"
            }`}
          >
            <span className="flex items-center justify-center gap-1 text-xs font-bold tracking-tight whitespace-nowrap sm:text-sm">
              <LayoutDashboard size={15} className="hidden shrink-0 sm:block" />
              Dashboard
            </span>
            <span
              className={`block text-xs ${tab === "dashboard" ? "text-[#141a38]/70" : ""}`}
            >
              estatísticas
            </span>
          </button>
          <button
            type="button"
            onClick={() => setTab("quarto")}
            aria-pressed={tab === "quarto"}
            className={`rounded-2xl px-0.5 py-2 text-center transition ${
              tab === "quarto"
                ? "bg-[#f59e0b] text-[#141a38] shadow-md"
                : "bg-[var(--surface)] text-[var(--dim)]"
            }`}
          >
            <span className="flex items-center justify-center gap-1 text-xs font-bold tracking-tight whitespace-nowrap sm:text-sm">
              <BookOpen size={15} className="hidden shrink-0 sm:block" />
              Quarto 3D
            </span>
            <span
              className={`block text-xs ${tab === "quarto" ? "text-[#141a38]/70" : ""}`}
            >
              estante
            </span>
          </button>
          {SECTIONS.map((s) => {
            const active = tab === s.key;
            return (
              <button
                key={s.key}
                type="button"
                onClick={() => {
                  setTab(s.key);
                  setSection(s.key);
                }}
                aria-pressed={active}
                className={`rounded-2xl px-0.5 py-2 text-center transition ${
                  active
                    ? "text-[#141a38] shadow-md"
                    : "bg-[var(--surface)] text-[var(--dim)]"
                }`}
                style={active ? { backgroundColor: s.color } : undefined}
              >
                <span className="block text-xs font-bold tracking-tight whitespace-nowrap sm:text-sm">
                  {s.label}
                </span>
                <span className={`block text-xs ${active ? "text-[#141a38]/70" : ""}`}>
                  {counts.get(s.key) ?? 0}{" "}
                  {(counts.get(s.key) ?? 0) === 1 ? "jogo" : "jogos"}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      <main className="mx-auto max-w-5xl px-4 pb-32">
        {tab === "dashboard" ? (
          gamesQuery.isPending ? (
            <p className="py-16 text-center text-[var(--dim)]">Carregando tua coleção…</p>
          ) : gamesQuery.isError ? (
            <div className="py-16 text-center">
              <p className="text-[var(--dim)]">Não consegui carregar a coleção agora.</p>
              <button
                type="button"
                onClick={() => gamesQuery.refetch()}
                className="mt-4 rounded-2xl bg-[var(--accent)] px-5 py-2.5 font-bold text-[var(--on-accent)]"
              >
                Tentar de novo
              </button>
            </div>
          ) : (
            <Dashboard games={games} onSelect={openGame} />
          )
        ) : tab === "quarto" ? (
          <RoomShelf3D
            key={visitingProfile?.userId ?? "my-room"}
            games={games}
            coverOf={coverSrc}
            backCoverOf={backCoverSrc}
            roomOwnerUserId={visitingProfile?.userId ?? myProfile?.userId ?? null}
            roomOwnerProfile={visitingProfile ?? myProfile}
            myProfile={myProfile}
            readOnly={isVisiting}
            friends={friendsList}
            unopenedGifts={isVisiting ? [] : unopenedGifts}
            unclaimedClothingGifts={isVisiting ? [] : unclaimedClothingGifts}
            onGiftsChanged={() => {
              void queryClient.invalidateQueries({ queryKey: ["unopened-gifts"] });
            }}
            onClothingGiftsChanged={() => {
              void queryClient.invalidateQueries({ queryKey: ["unclaimed-clothing-gifts"] });
            }}
            onProfileUpdated={(updated) => {
              queryClient.setQueryData(["my-profile"], updated);
            }}
            onOpenInviteFriends={() => {
              setFriendsModalTab("friends");
              setFriendsModalOpen(true);
            }}
            onExitVisit={exitVisiting}
          />
        ) : (
          <>
        {/* Busca, ordenação e filtros */}
        <div className="mt-2 space-y-2">
          <div className="flex flex-wrap gap-2">
            <label className="relative min-w-[180px] flex-1">
              <Search
                size={18}
                className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[var(--dim)]"
              />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Buscar jogo, gênero ou estúdio…"
                aria-label="Buscar jogo pelo título, gênero ou desenvolvedora"
                className="w-full rounded-2xl border border-[var(--border)] bg-[var(--surface)] py-2 pr-3 pl-10 text-base outline-none placeholder:text-[var(--dim)] focus:border-[var(--accent)]"
              />
            </label>
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as SortKey)}
              aria-label="Ordenar jogos"
              className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm font-semibold outline-none focus:border-[var(--accent)] sm:text-base"
            >
              <option value="recentes">Zerados mais recentes</option>
              <option value="lancamento-desc">Lançamento (mais novos)</option>
              <option value="lancamento-asc">Lançamento (mais antigos)</option>
              <option value="nota">Melhor nota</option>
              <option value="horas">Mais horas</option>
              <option value="titulo">Nome (A–Z)</option>
            </select>
          </div>

          {/* Filtros por Gênero, Desenvolvedora, Década e Ano de lançamento */}
          {sectionGames.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              {filterOptions.genres.length > 0 && (
                <select
                  value={filterGenre}
                  onChange={(e) => setFilterGenre(e.target.value)}
                  aria-label="Filtrar por gênero"
                  className={`rounded-xl border px-2.5 py-1.5 text-xs font-semibold outline-none transition sm:text-sm ${
                    filterGenre
                      ? "border-[var(--accent)] bg-[var(--accent)]/15 text-[var(--text)]"
                      : "border-[var(--border)] bg-[var(--surface)] text-[var(--dim)] focus:border-[var(--accent)]"
                  }`}
                >
                  <option value="">Todos os gêneros</option>
                  {filterOptions.genres.map(([genre, count]) => (
                    <option key={genre} value={genre}>
                      {genre} ({count})
                    </option>
                  ))}
                </select>
              )}

              {filterOptions.developers.length > 0 && (
                <select
                  value={filterDeveloper}
                  onChange={(e) => setFilterDeveloper(e.target.value)}
                  aria-label="Filtrar por desenvolvedora"
                  className={`rounded-xl border px-2.5 py-1.5 text-xs font-semibold outline-none transition sm:text-sm ${
                    filterDeveloper
                      ? "border-[var(--accent)] bg-[var(--accent)]/15 text-[var(--text)]"
                      : "border-[var(--border)] bg-[var(--surface)] text-[var(--dim)] focus:border-[var(--accent)]"
                  }`}
                >
                  <option value="">Todas as desenvolvedoras</option>
                  {filterOptions.developers.map(([dev, count]) => (
                    <option key={dev} value={dev}>
                      {dev} ({count})
                    </option>
                  ))}
                </select>
              )}

              {filterOptions.decades.length > 0 && (
                <select
                  value={filterDecade}
                  onChange={(e) => {
                    setFilterDecade(e.target.value);
                    if (e.target.value && filterReleaseYear) {
                      const yr = Number(filterReleaseYear);
                      if (Math.floor(yr / 10) * 10 !== Number(e.target.value)) {
                        setFilterReleaseYear("");
                      }
                    }
                  }}
                  aria-label="Filtrar por década de lançamento"
                  className={`rounded-xl border px-2.5 py-1.5 text-xs font-semibold outline-none transition sm:text-sm ${
                    filterDecade
                      ? "border-[var(--accent)] bg-[var(--accent)]/15 text-[var(--text)]"
                      : "border-[var(--border)] bg-[var(--surface)] text-[var(--dim)] focus:border-[var(--accent)]"
                  }`}
                >
                  <option value="">Todas as décadas</option>
                  {filterOptions.decades.map(([dec, count]) => (
                    <option key={dec} value={String(dec)}>
                      {formatDecadeLabel(dec)} ({count})
                    </option>
                  ))}
                </select>
              )}

              {filterOptions.years.length > 0 && (
                <select
                  value={filterReleaseYear}
                  onChange={(e) => {
                    const nextYear = e.target.value;
                    setFilterReleaseYear(nextYear);
                    if (nextYear) {
                      setFilterDecade(String(Math.floor(Number(nextYear) / 10) * 10));
                    }
                  }}
                  aria-label="Filtrar por ano de lançamento"
                  className={`rounded-xl border px-2.5 py-1.5 text-xs font-semibold outline-none transition sm:text-sm ${
                    filterReleaseYear
                      ? "border-[var(--accent)] bg-[var(--accent)]/15 text-[var(--text)]"
                      : "border-[var(--border)] bg-[var(--surface)] text-[var(--dim)] focus:border-[var(--accent)]"
                  }`}
                >
                  <option value="">Ano de lançamento</option>
                  {filterOptions.years.map(([yr, count]) => (
                    <option key={yr} value={String(yr)}>
                      {yr} ({count})
                    </option>
                  ))}
                </select>
              )}

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={clearShelfFilters}
                  className="inline-flex items-center gap-1 rounded-xl bg-[var(--surface-2)] px-2.5 py-1.5 text-xs font-bold text-[var(--text)] ring-1 ring-[var(--border)]/60 transition hover:ring-[var(--accent)] sm:text-sm"
                >
                  <X size={14} /> Limpar filtros ({visible.length}/{sectionGames.length})
                </button>
              )}
            </div>
          )}
        </div>

        {gamesQuery.isPending ? (
          <p className="py-16 text-center text-[var(--dim)]">Carregando tua coleção…</p>
        ) : gamesQuery.isError ? (
          <div className="py-16 text-center">
            <p className="text-[var(--dim)]">Não consegui carregar a coleção agora.</p>
            <button
              type="button"
              onClick={() => gamesQuery.refetch()}
              className="mt-4 rounded-2xl bg-[var(--accent)] px-5 py-2.5 font-bold text-[var(--on-accent)]"
            >
              Tentar de novo
            </button>
          </div>
        ) : visible.length === 0 ? (
          <div className="py-14 text-center">
            <div
              className="mx-auto flex h-20 w-20 items-center justify-center rounded-3xl"
              style={{ backgroundColor: `${activeSection.color}26`, color: activeSection.color }}
            >
              {section === "platinados" ? (
                <Trophy size={38} />
              ) : section === "rezerados" ? (
                <Repeat2 size={38} />
              ) : section === "infinitos" ? (
                <InfinityIcon size={38} />
              ) : (
                <Gamepad2 size={38} />
              )}
            </div>
            <h2 className="font-[family-name:var(--font-display)] mt-4 text-xl font-bold">
              {query.trim()
                ? `Nada de “${query.trim()}” em ${activeSection.label}`
                : hasActiveFilters
                  ? `Nenhum jogo encontrado com esses filtros em ${activeSection.label}`
                  : activeSection.emptyTitle}
            </h2>
            <p className="mx-auto mt-1 max-w-xs text-[var(--dim)]">
              {query.trim() || hasActiveFilters
                ? "Limpa a busca ou os filtros pra ver toda a prateleira."
                : activeSection.emptyText}
            </p>
            {query.trim() || hasActiveFilters ? (
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  clearShelfFilters();
                }}
                className="mt-5 inline-flex items-center gap-2 rounded-2xl bg-[var(--surface)] px-5 py-3 font-bold text-[var(--text)] ring-1 ring-[var(--border)] transition hover:ring-[var(--accent)]"
              >
                <X size={17} /> Limpar busca e filtros
              </button>
            ) : !isVisiting ? (
              <button
                type="button"
                onClick={() => setFormGame("new")}
                className="mt-5 inline-flex items-center gap-2 rounded-2xl px-5 py-3 font-bold text-[#141a38] shadow-md"
                style={{ backgroundColor: activeSection.color }}
              >
                <Plus size={19} /> Adicionar jogo
              </button>
            ) : null}
          </div>
        ) : (
          <ul className="mt-4 grid grid-cols-2 items-start gap-x-4 gap-y-6 sm:grid-cols-3 lg:grid-cols-4">
            {visible.map((game) => (
              <li key={game.id}>
                <ShelfBox3D game={game} onOpen={() => openGame(game.id)} />
                <button
                  type="button"
                  onClick={() => openGame(game.id)}
                  className="mt-1.5 block w-full text-left transition active:scale-[0.98]"
                  aria-label={`${game.title}. Abrir ficha`}
                >
                  <span className="block leading-snug font-bold">{game.title}</span>
                  <span className="mt-1 block">
                    <Stars rating={game.rating} size={15} />
                  </span>
                  <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm text-[var(--dim)]">
                    {game.platform && (
                      <span className="rounded-md bg-[var(--surface-2)] px-1.5 py-0.5 text-xs font-bold text-[var(--text)]">
                        {game.platform}
                      </span>
                    )}
                    {game.finishedOn && <span>{fmtDate(game.finishedOn)}</span>}
                    {game.hoursSeconds != null && (
                      <span className="inline-flex items-center gap-1">
                        <Clock3 size={13} /> {fmtHoursShort(game.hoursSeconds)}
                      </span>
                    )}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
          </>
        )}
      </main>
      </div>

      {/* Botão de adicionar (oculto ao visitar o perfil de um amigo!) */}
      {!isVisiting && (
        <button
          type="button"
          onClick={() => setFormGame("new")}
          className="fixed right-4 bottom-safe-offset-4 z-30 inline-flex items-center gap-2 rounded-full bg-[var(--accent)] px-5 py-3.5 font-bold text-[var(--on-accent)] shadow-xl transition active:scale-95"
        >
          <Plus size={20} /> Adicionar jogo
        </button>
      )}

      {notice && (
        <div
          role="status"
          className="fixed bottom-safe-offset-20 left-1/2 z-40 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 rounded-2xl bg-[var(--surface)] px-4 py-3 text-center font-medium shadow-xl ring-1 ring-[var(--border)]"
        >
          {notice}
          <button
            type="button"
            onClick={() => setNotice("")}
            aria-label="Fechar aviso"
            className="ml-2 inline-flex align-middle text-[var(--dim)]"
          >
            <X size={17} />
          </button>
        </div>
      )}

      {selected && (
        <DetailSheet
          game={selected}
          position={navIndex >= 0 ? navIndex + 1 : 1}
          total={navGames.length}
          prevTitle={prevGame?.title}
          nextTitle={nextGame?.title}
          direction={navDirection}
          onPrev={prevGame ? () => navigateGame(-1) : undefined}
          onNext={nextGame ? () => navigateGame(1) : undefined}
          onClose={() => setSelectedId(null)}
          onEdit={() => {
            setFormGame(selected);
            setSelectedId(null);
          }}
          onDelete={() => deleteGame.mutate(selected.id)}
          deleting={deleteGame.isPending}
          readOnly={isVisiting}
        />
      )}

      {!isVisiting && formGame && (
        <GameForm
          key={formGame === "new" ? `new-${section}` : `edit-${formGame.id}`}
          game={formGame === "new" ? null : formGame}
          games={games}
          defaultSection={section}
          onClose={() => setFormGame(null)}
          onSaved={(msg) => {
            setFormGame(null);
            setNotice(msg);
            invalidate();
          }}
        />
      )}

      {profileModalOpen && myProfile && (
        <ProfileEditModal
          profile={myProfile}
          onClose={() => setProfileModalOpen(false)}
          onSaved={(updated) => {
            queryClient.setQueryData(["my-profile"], updated);
            setNotice(`Perfil atualizado: ${updated.displayName} (@${updated.username})!`);
          }}
        />
      )}

      {friendsModalOpen && (
        <FriendsSocialModal
          myProfile={myProfile}
          friends={friendsList}
          incoming={incomingRequests}
          outgoing={outgoingRequests}
          invites={incomingInvites}
          initialTab={friendsModalTab}
          onClose={() => setFriendsModalOpen(false)}
          onRefresh={() => {
            void queryClient.invalidateQueries({ queryKey: ["friends"] });
            void queryClient.invalidateQueries({ queryKey: ["room-invites"] });
          }}
          onVisitProfile={enterFriendProfile}
          onVisitRoom3D={enterFriendRoom3D}
          onAcceptInvite={acceptRoomInvite}
          onNotify={(msg) => setNotice(msg)}
        />
      )}
    </div>
  );
}

const CHART_COLORS = [
  "#ffb627",
  "#22d3ee",
  "#a78bfa",
  "#34d399",
  "#fb7185",
  "#60a5fa",
  "#f472b6",
  "#a3e635",
];

function countBy(values: Array<string | null>): Array<{ label: string; count: number }> {
  const map = new Map<string, number>();
  for (const v of values) {
    const label = v?.trim();
    if (label) map.set(label, (map.get(label) ?? 0) + 1);
  }
  return [...map.entries()]
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label, "pt-BR"));
}

function BarRow({
  label,
  count,
  max,
  color,
  suffix,
  highlight = false,
  leading,
}: {
  label: string;
  count: number;
  max: number;
  color: string;
  suffix: string;
  highlight?: boolean;
  leading?: ReactNode;
}) {
  return (
    <li>
      <div className="flex items-center justify-between gap-3">
        <span className="flex min-w-0 items-center gap-2 font-semibold">
          {leading}
          {highlight && <Crown size={16} className="shrink-0 text-[var(--star)]" />}
          <span className="truncate">{label}</span>
        </span>
        <span className="shrink-0 text-sm font-bold text-[var(--dim)]">
          {count} {suffix}
        </span>
      </div>
      <div
        className="mt-1.5 h-3.5 overflow-hidden rounded-full bg-[var(--surface-2)]"
        role="img"
        aria-label={`${label}: ${count} ${suffix}`}
      >
        <div
          className="h-full rounded-full transition-[width] duration-500"
          style={{
            width: `${max > 0 ? Math.max(8, (count / max) * 100) : 0}%`,
            backgroundColor: color,
          }}
        />
      </div>
    </li>
  );
}

const HOURS_TOP_LIMIT = 10;
const HOURS_PAGE_SIZE = 15;

function Dashboard({
  games,
  onSelect,
}: {
  games: Game[];
  onSelect: (id: number) => void;
}) {
  const [hoursExpanded, setHoursExpanded] = useState(false);
  const [hoursPage, setHoursPage] = useState(1);

  const zerados = games.filter((g) => g.section === "zerados");
  const rezerados = games.filter((g) => g.section === "rezerados");
  const platinados = games.filter((g) => g.section === "platinados");

  const uniqueZerados = new Set(zerados.map((g) => g.title.trim().toLowerCase())).size;

  const genres = countBy(zerados.map((g) => g.genre));
  const topGenreCount = genres[0]?.count ?? 0;
  const topGenres = genres.filter((g) => g.count === topGenreCount && topGenreCount > 0);

  const byDateDesc = (a: Game, b: Game) =>
    (b.finishedOn ?? "").localeCompare(a.finishedOn ?? "") || b.id - a.id;
  const lastZerado =
    zerados.filter((g) => g.finishedOn).sort(byDateDesc)[0] ??
    zerados.sort((a, b) => b.id - a.id)[0] ??
    null;
  const lastPlatinado =
    platinados.filter((g) => g.finishedOn).sort(byDateDesc)[0] ?? platinados[0] ?? null;

  const years = countBy(zerados.map((g) => g.finishedOn?.slice(0, 4) ?? null));
  const topYear = years[0] ?? null;
  const yearsAsc = [...years].sort((a, b) => a.label.localeCompare(b.label));

  const platforms = countBy(zerados.map((g) => g.platform));

  const withHours = zerados
    .filter((g) => g.hoursSeconds != null && g.hoursSeconds > 0)
    .sort((a, b) => (b.hoursSeconds ?? 0) - (a.hoursSeconds ?? 0));
  const mostHours = withHours[0] ?? null;
  const leastHours = withHours.length > 1 ? (withHours[withHours.length - 1] ?? null) : null;
  const noHours = zerados.filter((g) => g.hoursSeconds == null);

  // Jogo com mais horas e menos horas dentro de cada gênero
  const hoursByGenre = useMemo(() => {
    const groups = new Map<string, Game[]>();
    for (const g of withHours) {
      const label = g.genre?.trim();
      if (!label) continue;
      const list = groups.get(label) ?? [];
      list.push(g);
      groups.set(label, list);
    }
    return [...groups.entries()]
      .map(([genre, list]) => {
        const sorted = [...list].sort(
          (a, b) => (b.hoursSeconds ?? 0) - (a.hoursSeconds ?? 0),
        );
        return {
          genre,
          count: sorted.length,
          most: sorted[0]!,
          least: sorted.length > 1 ? (sorted[sorted.length - 1] ?? null) : null,
        };
      })
      .sort((a, b) => b.count - a.count || a.genre.localeCompare(b.genre, "pt-BR"));
  }, [withHours]);

  const hasMoreThanTop10 = withHours.length > HOURS_TOP_LIMIT;
  const totalHoursPages = Math.max(1, Math.ceil(withHours.length / HOURS_PAGE_SIZE));
  const safeHoursPage = Math.min(hoursPage, totalHoursPages);
  const needsHoursPagination = hoursExpanded && withHours.length > HOURS_PAGE_SIZE;
  const hoursStartIndex = needsHoursPagination
    ? (safeHoursPage - 1) * HOURS_PAGE_SIZE
    : 0;
  const visibleHours = !hoursExpanded
    ? withHours.slice(0, HOURS_TOP_LIMIT)
    : needsHoursPagination
      ? withHours.slice(hoursStartIndex, hoursStartIndex + HOURS_PAGE_SIZE)
      : withHours;

  const hoursPageNumbers = useMemo(() => {
    if (totalHoursPages <= 7) {
      return Array.from({ length: totalHoursPages }, (_, idx) => idx + 1);
    }
    const set = new Set<number>([
      1,
      totalHoursPages,
      safeHoursPage,
      Math.max(1, safeHoursPage - 1),
      Math.min(totalHoursPages, safeHoursPage + 1),
    ]);
    const sorted = [...set].sort((a, b) => a - b);
    const out: Array<number | "ellipsis"> = [];
    for (let i = 0; i < sorted.length; i++) {
      const curr = sorted[i]!;
      const prev = sorted[i - 1];
      if (prev != null && curr - prev > 1) out.push("ellipsis");
      out.push(curr);
    }
    return out;
  }, [totalHoursPages, safeHoursPage]);

  // Jogo mais rezerado: maior número de rezeramento (ou mais registros).
  const replayGroups = new Map<string, { game: Game; score: number; entries: number }>();
  for (const g of rezerados) {
    const key = g.title.trim().toLowerCase();
    const prev = replayGroups.get(key);
    replayGroups.set(key, {
      game: g,
      score: Math.max(prev?.score ?? 0, g.replayNumber ?? 0),
      entries: (prev?.entries ?? 0) + 1,
    });
  }
  const mostReplayed =
    [...replayGroups.values()].sort(
      (a, b) => Math.max(b.score, b.entries) - Math.max(a.score, a.entries),
    )[0] ?? null;

  const cards: Array<{
    label: string;
    value: string;
    sub: string;
    color: string;
    game?: Game | null;
    genreIcon?: string | null;
  }> = [
    {
      label: "Jogos zerados únicos",
      value: String(uniqueZerados),
      sub: uniqueZerados === 1 ? "jogo na prateleira" : "jogos na prateleira",
      color: "#ffb627",
    },
    {
      label: "Total geral",
      value: String(games.length),
      sub: "em todas as seções",
      color: "#60a5fa",
    },
    {
      label: "Platinados",
      value: String(platinados.length),
      sub: platinados.length === 0 ? "nenhuma platina ainda" : "troféus na coleção",
      color: "#a78bfa",
    },
    {
      label: "Gênero mais zerado",
      value: topGenres.length ? topGenres.map((g) => g.label).join(" e ") : "—",
      sub: topGenres.length
        ? topGenres.length > 1
          ? `empatados, ${topGenreCount} jogos cada`
          : `${topGenreCount} ${topGenreCount === 1 ? "jogo" : "jogos"}`
        : "sem gênero registrado",
      color: "#fb7185",
      genreIcon: topGenres[0]?.label ?? null,
    },
    {
      label: "Ano com mais zeramentos",
      value: topYear?.label ?? "—",
      sub: topYear
        ? `${topYear.count} ${topYear.count === 1 ? "zeramento" : "zeramentos"}`
        : "sem data registrada",
      color: "#34d399",
    },
    {
      label: "Último jogo zerado",
      value: lastZerado?.title ?? "Nenhum ainda",
      sub: lastZerado ? fmtDate(lastZerado.finishedOn) : "o primeiro vem aí",
      color: "#22d3ee",
      game: lastZerado,
    },
    {
      label: "Último platinado",
      value: lastPlatinado?.title ?? "Nenhuma ainda",
      sub: lastPlatinado
        ? fmtDate(lastPlatinado.finishedOn)
        : "a primeira platina vem aí",
      color: "#f472b6",
      game: lastPlatinado,
    },
    {
      label: "Jogo mais rezerado",
      value: mostReplayed?.game.title ?? "Nenhum ainda",
      sub: mostReplayed
        ? `${Math.max(mostReplayed.score, mostReplayed.entries)}ª vez zerado`
        : "sem rezerados ainda",
      color: "#a3e635",
      game: mostReplayed?.game ?? null,
    },
  ];

  return (
    <div className="pt-3">
      <h2 className="font-[family-name:var(--font-display)] flex items-center gap-2 text-2xl font-extrabold">
        <LayoutDashboard size={24} className="text-[#fb7185]" /> Dashboard
      </h2>
      <p className="mt-0.5 text-sm text-[var(--dim)]">
        Tuas estatísticas da coleção, atualizando sozinhas a cada jogo novo.
      </p>

      {/* Cards de estatísticas */}
      <ul className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        {cards.map((card) => {
          const content = (
            <>
              <span
                aria-hidden
                className="block h-1.5 w-8 rounded-full"
                style={{ backgroundColor: card.color }}
              />
              <p className="mt-2.5 text-xs font-semibold tracking-wide text-[var(--dim)] uppercase">
                {card.label}
              </p>
              {card.game ? (
                <div className="mt-2 flex items-center gap-2.5">
                  <span className="w-12 shrink-0">
                    <Cover game={card.game} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="font-[family-name:var(--font-display)] line-clamp-2 text-base leading-tight font-extrabold break-words">
                      {card.value}
                    </p>
                    <p className="mt-0.5 truncate text-xs text-[var(--dim)]">
                      {card.sub}
                    </p>
                  </div>
                </div>
              ) : (
                <>
                  <p className="font-[family-name:var(--font-display)] mt-0.5 flex items-center gap-2 text-xl leading-tight font-extrabold break-words">
                    {card.genreIcon && (
                      <GenreBadgeIcon genre={card.genreIcon} size={22} />
                    )}
                    <span className="min-w-0">{card.value}</span>
                  </p>
                  <p className="mt-0.5 text-sm text-[var(--dim)]">{card.sub}</p>
                </>
              )}
            </>
          );
          return (
            <li
              key={card.label}
              className="rounded-3xl bg-[var(--surface)] shadow-sm ring-1 ring-[var(--border)]/50"
            >
              {card.game ? (
                <button
                  type="button"
                  onClick={() => onSelect(card.game!.id)}
                  aria-label={`${card.label}: ${card.value}. Abrir ficha`}
                  className="block h-full w-full rounded-3xl p-3.5 text-left transition hover:ring-1 hover:ring-[var(--accent)]/60 active:scale-[0.98]"
                >
                  {content}
                </button>
              ) : (
                <div className="p-3.5">{content}</div>
              )}
            </li>
          );
        })}
      </ul>

      {/* Gêneros mais zerados */}
      <section
        aria-label="Gêneros mais zerados"
        className="mt-4 rounded-3xl bg-[var(--surface)] p-5 shadow-sm ring-1 ring-[var(--border)]/50"
      >
        <h3 className="font-[family-name:var(--font-display)] text-lg font-extrabold">
          Gêneros mais jogados
        </h3>
        <p className="text-sm text-[var(--dim)]">
          {topGenres.length
            ? topGenres.length > 1
              ? `${topGenres.map((g) => g.label).join(" e ")} empatados no topo, com ${topGenreCount} jogos zerados cada.`
              : `${topGenres[0]?.label} lidera, com ${topGenreCount} ${topGenreCount === 1 ? "jogo zerado" : "jogos zerados"}.`
            : "Quando tu zerar os primeiros jogos, o ranking aparece aqui."}
        </p>
        {genres.length > 0 ? (
          <ul className="mt-4 space-y-3.5">
            {genres.map((genre, i) => (
              <BarRow
                key={genre.label}
                label={genre.label}
                count={genre.count}
                max={topGenreCount}
                color={CHART_COLORS[i % CHART_COLORS.length] ?? "#ffb627"}
                suffix={genre.count === 1 ? "jogo" : "jogos"}
                highlight={genre.count === topGenreCount}
                leading={<GenreBadgeIcon genre={genre.label} size={22} />}
              />
            ))}
          </ul>
        ) : (
          <p className="mt-4 text-[var(--dim)]">Nenhum gênero registrado ainda.</p>
        )}
      </section>

      {/* Ranking de horas */}
      <section
        aria-label="Jogos com mais horas para zerar"
        className="mt-4 rounded-3xl bg-[var(--surface)] p-5 shadow-sm ring-1 ring-[var(--border)]/50"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h3 className="font-[family-name:var(--font-display)] text-lg font-extrabold">
              Mais horas pra zerar
            </h3>
            <p className="text-sm text-[var(--dim)]">
              {hasMoreThanTop10 && !hoursExpanded
                ? `Top ${HOURS_TOP_LIMIT} de ${withHours.length} jogos com tempo registrado.`
                : "Ranking pelo tempo de jogo registrado de cada zeramento."}
            </p>
          </div>
          {hasMoreThanTop10 && (
            <span className="rounded-full bg-[var(--surface-2)] px-2.5 py-0.5 text-xs font-bold text-[var(--dim)]">
              {hoursExpanded
                ? `${withHours.length} jogos`
                : `Top ${HOURS_TOP_LIMIT} / ${withHours.length}`}
            </span>
          )}
        </div>
        {withHours.length > 0 ? (
          <>
            <ol className="mt-4 space-y-3">
              {visibleHours.map((game, idx) => {
                const rank = hoursStartIndex + idx + 1;
                return (
                  <li key={game.id}>
                    <button
                      type="button"
                      onClick={() => onSelect(game.id)}
                      className="flex w-full items-center gap-3 text-left"
                      aria-label={`${rank}º lugar: ${game.title}, ${fmtHoursFull(game.hoursSeconds)}. Abrir ficha`}
                    >
                      <span className="font-[family-name:var(--font-display)] w-8 shrink-0 text-center text-base font-extrabold text-[var(--dim)] tabular-nums">
                        {rank}º
                      </span>
                      <span className="w-10 shrink-0">
                        <Cover game={game} />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-baseline justify-between gap-3">
                          <span className="truncate font-semibold">{game.title}</span>
                          <span className="shrink-0 font-bold tabular-nums">
                            {fmtHoursFull(game.hoursSeconds)}
                          </span>
                        </span>
                        <span className="mt-1.5 block h-3 overflow-hidden rounded-full bg-[var(--surface-2)]">
                          <span
                            className="block h-full rounded-full"
                            style={{
                              width: `${Math.max(6, ((game.hoursSeconds ?? 0) / (mostHours?.hoursSeconds ?? 1)) * 100)}%`,
                              backgroundColor:
                                CHART_COLORS[(rank - 1) % CHART_COLORS.length] ?? "#ffb627",
                            }}
                          />
                        </span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ol>

            {/* Expandidor depois do 10º colocado + paginação quando o ranking fica grande */}
            {hasMoreThanTop10 && (
              <div className="mt-4 flex flex-col items-center gap-3 border-t border-[var(--border)]/40 pt-3.5">
                {!hoursExpanded ? (
                  <button
                    type="button"
                    onClick={() => {
                      setHoursPage(1);
                      setHoursExpanded(true);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[var(--surface-2)] px-4 py-2 text-sm font-bold text-[var(--text)] ring-1 ring-[var(--border)]/60 transition hover:ring-[var(--accent)] active:scale-[0.98]"
                  >
                    <ChevronDown size={16} />
                    Ver ranking completo (+{withHours.length - HOURS_TOP_LIMIT}{" "}
                    {withHours.length - HOURS_TOP_LIMIT === 1 ? "jogo" : "jogos"})
                  </button>
                ) : (
                  <>
                    {needsHoursPagination && (
                      <div className="flex w-full flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-[var(--dim)]">
                          Mostrando {hoursStartIndex + 1}–
                          {Math.min(hoursStartIndex + HOURS_PAGE_SIZE, withHours.length)} de{" "}
                          {withHours.length} · Página {safeHoursPage} de {totalHoursPages}
                        </span>
                        <nav
                          aria-label="Paginação do ranking de horas"
                          className="flex items-center gap-1"
                        >
                          <button
                            type="button"
                            disabled={safeHoursPage <= 1}
                            onClick={() => setHoursPage((p) => Math.max(1, p - 1))}
                            aria-label="Página anterior"
                            className="inline-flex items-center gap-1 rounded-full bg-[var(--surface-2)] px-2.5 py-1.5 text-xs font-bold text-[var(--text)] ring-1 ring-[var(--border)]/50 transition hover:ring-[var(--accent)] disabled:opacity-40"
                          >
                            <ChevronLeft size={14} /> Anterior
                          </button>
                          {hoursPageNumbers.map((item, idx) =>
                            item === "ellipsis" ? (
                              <span
                                key={`dots-${idx}`}
                                className="px-1 text-xs font-bold text-[var(--dim)]"
                              >
                                …
                              </span>
                            ) : (
                              <button
                                key={item}
                                type="button"
                                aria-current={item === safeHoursPage ? "page" : undefined}
                                onClick={() => setHoursPage(item)}
                                className={`h-7 min-w-7 rounded-full px-2 text-xs font-extrabold tabular-nums transition ${
                                  item === safeHoursPage
                                    ? "bg-[var(--accent)] text-[var(--on-accent)] shadow-sm"
                                    : "bg-[var(--surface-2)] text-[var(--text)] ring-1 ring-[var(--border)]/40 hover:ring-[var(--accent)]"
                                }`}
                              >
                                {item}
                              </button>
                            ),
                          )}
                          <button
                            type="button"
                            disabled={safeHoursPage >= totalHoursPages}
                            onClick={() =>
                              setHoursPage((p) => Math.min(totalHoursPages, p + 1))
                            }
                            aria-label="Próxima página"
                            className="inline-flex items-center gap-1 rounded-full bg-[var(--surface-2)] px-2.5 py-1.5 text-xs font-bold text-[var(--text)] ring-1 ring-[var(--border)]/50 transition hover:ring-[var(--accent)] disabled:opacity-40"
                          >
                            Próxima <ChevronRight size={14} />
                          </button>
                        </nav>
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setHoursExpanded(false);
                        setHoursPage(1);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-full bg-[var(--surface-2)] px-4 py-1.5 text-xs font-bold text-[var(--dim)] ring-1 ring-[var(--border)]/50 transition hover:text-[var(--text)] hover:ring-[var(--accent)]"
                    >
                      <ChevronUp size={15} /> Recolher pro Top {HOURS_TOP_LIMIT}
                    </button>
                  </>
                )}
              </div>
            )}
          </>
        ) : (
          <p className="mt-4 text-[var(--dim)]">
            Nenhum jogo com horas registradas ainda.
          </p>
        )}
        {noHours.length > 0 && (
          <p className="mt-4 text-sm text-[var(--dim)]">
            Sem horas registradas: {noHours.map((g) => g.title).join(", ")}.
          </p>
        )}
      </section>

      {/* Mais e menos horas, com capinha */}
      {(mostHours || leastHours) && (
        <div className="mt-4 grid grid-cols-2 gap-2.5">
          {[
            {
              label: "Jogo com mais horas",
              game: mostHours,
              color: "#ffb627",
            },
            {
              label: "Jogo com menos horas",
              game: leastHours,
              color: "#22d3ee",
            },
          ].map(
            ({ label, game, color }) =>
              game && (
                <button
                  key={label}
                  type="button"
                  onClick={() => onSelect(game.id)}
                  aria-label={`${label}: ${game.title}, ${fmtHoursFull(game.hoursSeconds)}. Abrir ficha`}
                  className="rounded-3xl bg-[var(--surface)] p-4 text-left shadow-sm ring-1 ring-[var(--border)]/50 transition active:scale-[0.98]"
                >
                  <span
                    className="inline-block rounded-full px-2.5 py-0.5 text-xs font-extrabold tracking-wide text-[#141a38] uppercase"
                    style={{ backgroundColor: color }}
                  >
                    {label}
                  </span>
                  <span className="mt-2 block">
                    <SafeBoundary
                      fallback={
                        <span className="mx-auto mt-1 block w-24">
                          <Cover game={game} />
                        </span>
                      }
                    >
                      <MiniCover3D game={game} />
                    </SafeBoundary>
                  </span>
                  <span className="font-[family-name:var(--font-display)] mt-3 block leading-tight font-extrabold">
                    {game.title}
                  </span>
                  <span className="mt-1 flex items-center gap-1.5 text-sm font-semibold text-[var(--dim)]">
                    <Clock3 size={14} /> {fmtHoursFull(game.hoursSeconds)} de jogo
                  </span>
                </button>
              ),
          )}
        </div>
      )}

      {/* Mais e menos horas por gênero (mesmas caixinhas 3D girando no mesmo tamanho!) */}
      {hoursByGenre.length > 0 && (
        <section
          aria-label="Jogos com mais e menos horas por gênero"
          className="mt-4 space-y-4 rounded-3xl bg-[var(--surface)] p-5 shadow-sm ring-1 ring-[var(--border)]/50"
        >
          <div>
            <h3 className="font-[family-name:var(--font-display)] text-lg font-extrabold">
              Mais e menos horas por gênero
            </h3>
            <p className="text-sm text-[var(--dim)]">
              O zeramento mais longo e o mais rápido em cada gênero da tua coleção.
            </p>
          </div>
          <div className="space-y-4">
            {hoursByGenre.map(({ genre, count, most, least }) => (
              <div
                key={genre}
                className="rounded-3xl bg-[var(--surface-2)]/55 p-3.5 ring-1 ring-[var(--border)]/45"
              >
                <div className="flex items-center justify-between gap-2 pb-3">
                  <span className="flex min-w-0 items-center gap-2 font-[family-name:var(--font-display)] text-base font-extrabold">
                    <GenreBadgeIcon genre={genre} size={22} />
                    <span className="truncate">{genre}</span>
                  </span>
                  <span className="shrink-0 rounded-full bg-[var(--surface)] px-2.5 py-0.5 text-xs font-bold text-[var(--dim)]">
                    {count} {count === 1 ? "jogo" : "jogos"}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => onSelect(most.id)}
                    aria-label={`${genre} — mais horas: ${most.title}, ${fmtHoursFull(most.hoursSeconds)}. Abrir ficha`}
                    className="rounded-3xl bg-[var(--surface)] p-4 text-left shadow-sm ring-1 ring-[var(--border)]/50 transition hover:ring-[#ffb627]/70 active:scale-[0.98]"
                  >
                    <span className="inline-block rounded-full bg-[#ffb627] px-2.5 py-0.5 text-xs font-extrabold tracking-wide text-[#141a38] uppercase">
                      Mais horas
                    </span>
                    <span className="mt-2 block">
                      <SafeBoundary
                        fallback={
                          <span className="mx-auto mt-1 block w-24">
                            <Cover game={most} />
                          </span>
                        }
                      >
                        <MiniCover3D game={most} />
                      </SafeBoundary>
                    </span>
                    <span className="font-[family-name:var(--font-display)] mt-3 block leading-tight font-extrabold">
                      {most.title}
                    </span>
                    <span className="mt-1 flex items-center gap-1.5 text-sm font-semibold text-[var(--dim)]">
                      <Clock3 size={14} /> {fmtHoursFull(most.hoursSeconds)} de jogo
                    </span>
                  </button>

                  {least ? (
                    <button
                      type="button"
                      onClick={() => onSelect(least.id)}
                      aria-label={`${genre} — menos horas: ${least.title}, ${fmtHoursFull(least.hoursSeconds)}. Abrir ficha`}
                      className="rounded-3xl bg-[var(--surface)] p-4 text-left shadow-sm ring-1 ring-[var(--border)]/50 transition hover:ring-[#22d3ee]/70 active:scale-[0.98]"
                    >
                      <span className="inline-block rounded-full bg-[#22d3ee] px-2.5 py-0.5 text-xs font-extrabold tracking-wide text-[#141a38] uppercase">
                        Menos horas
                      </span>
                      <span className="mt-2 block">
                        <SafeBoundary
                          fallback={
                            <span className="mx-auto mt-1 block w-24">
                              <Cover game={least} />
                            </span>
                          }
                        >
                          <MiniCover3D game={least} />
                        </SafeBoundary>
                      </span>
                      <span className="font-[family-name:var(--font-display)] mt-3 block leading-tight font-extrabold">
                        {least.title}
                      </span>
                      <span className="mt-1 flex items-center gap-1.5 text-sm font-semibold text-[var(--dim)]">
                        <Clock3 size={14} /> {fmtHoursFull(least.hoursSeconds)} de jogo
                      </span>
                    </button>
                  ) : (
                    <div className="flex flex-col justify-between rounded-3xl bg-[var(--surface)]/65 p-4 text-left ring-1 ring-[var(--border)]/35">
                      <span className="inline-block w-fit rounded-full bg-[#22d3ee]/25 px-2.5 py-0.5 text-xs font-extrabold tracking-wide text-[#22d3ee] uppercase">
                        Menos horas
                      </span>
                      <div className="my-auto flex flex-col items-center justify-center py-6 text-center">
                        <Clock3 size={28} className="text-[var(--dim)] opacity-45" />
                        <p className="mt-2 max-w-[180px] text-xs font-medium text-[var(--dim)]">
                          Só 1 jogo com horas em {genre}. Quando zerar outro, a caixinha 3D do mais rápido aparece aqui.
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Plataformas e anos */}
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <section
          aria-label="Zeramentos por plataforma"
          className="rounded-3xl bg-[var(--surface)] p-5 shadow-sm ring-1 ring-[var(--border)]/50"
        >
          <h3 className="font-[family-name:var(--font-display)] text-lg font-extrabold">
            Por plataforma
          </h3>
          {platforms.length > 0 ? (
            <ul className="mt-4 space-y-3.5">
              {platforms.map((platform, i) => (
                <BarRow
                  key={platform.label}
                  label={platform.label}
                  count={platform.count}
                  max={platforms[0]?.count ?? 0}
                  color={CHART_COLORS[(i + 3) % CHART_COLORS.length] ?? "#34d399"}
                  suffix={platform.count === 1 ? "jogo" : "jogos"}
                  leading={<PlatformConsoleArt platform={platform.label} size={32} />}
                />
              ))}
            </ul>
          ) : (
            <p className="mt-3 text-[var(--dim)]">Nenhuma plataforma registrada ainda.</p>
          )}
        </section>

        <section
          aria-label="Zeramentos por ano"
          className="rounded-3xl bg-[var(--surface)] p-5 shadow-sm ring-1 ring-[var(--border)]/50"
        >
          <h3 className="font-[family-name:var(--font-display)] text-lg font-extrabold">
            Por ano de zeramento
          </h3>
          {yearsAsc.length > 0 ? (
            <ul className="mt-4 space-y-3.5">
              {yearsAsc.map((year, i) => (
                <BarRow
                  key={year.label}
                  label={year.label}
                  count={year.count}
                  max={topYear?.count ?? 0}
                  color={CHART_COLORS[(i + 5) % CHART_COLORS.length] ?? "#60a5fa"}
                  suffix={year.count === 1 ? "zeramento" : "zeramentos"}
                  highlight={year.count === (topYear?.count ?? 0)}
                />
              ))}
            </ul>
          ) : (
            <p className="mt-3 text-[var(--dim)]">Nenhuma data registrada ainda.</p>
          )}
        </section>
      </div>
    </div>
  );
}

/**
 * Rede de proteção da ficha: se a caixinha 3D ou o tocador de música
 * quebrarem no aparelho, só aquela parte some — a ficha continua
 * abrindo com os dados do jogo, em vez de a tela ficar toda preta.
 */
class SafeBoundary extends Component<
  { fallback: ReactNode; children: ReactNode },
  { failed: boolean }
> {
  override state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  override componentDidCatch() {
    // A parte que quebrou já foi trocada pelo fallback.
  }

  override render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

function Sheet({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center">
      {/* Sem desfoque de fundo: blur em tela cheia sobre a caixa 3D
          girando derrubava a pintura da ficha no celular do Lucas. */}
      <button
        type="button"
        aria-label="Fechar"
        onClick={onClose}
        className="absolute inset-0 bg-black/60"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="sheet-up relative max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-[var(--surface)] pb-safe shadow-2xl sm:rounded-3xl"
        style={{ maxHeight: "92dvh" }}
      >
        {children}
      </div>
    </div>
  );
}

/** Extrai o ID de um link do YouTube, se for um. */
function youtubeId(url: string): string | null {
  const match = url.match(
    /(?:youtube\.com\/(?:watch\?[^#]*v=|embed\/|shorts\/|live\/)|youtu\.be\/)([A-Za-z0-9_-]{6,})/,
  );
  return match?.[1] ?? null;
}

/**
 * Um único elemento de áudio reaproveitado em todas as aberturas da
 * ficha. Antes cada abertura criava um <audio> novo e, ao fechar, o
 * app limpava a fonte (removeAttribute + load); ao reabrir o MESMO
 * jogo, o navegador do celular recusava tocar de novo e aparecia
 * "Não consegui tocar esse link agora". Agora o elemento é o mesmo
 * sempre: ao fechar só pausa (a fonte nunca é limpa), ao reabrir o
 * mesmo jogo volta pro começo e toca de novo, e ao trocar de jogo só
 * troca a fonte. Nada roda fora da ficha.
 */
let sharedThemeAudio: HTMLAudioElement | null = null;
let sharedThemeSrc: string | null = null;
let sharedThemeOwner: object | null = null;

function themeAudio(): HTMLAudioElement {
  if (!sharedThemeAudio) {
    sharedThemeAudio = new Audio();
    sharedThemeAudio.loop = true;
    sharedThemeAudio.preload = "auto";
  }
  return sharedThemeAudio;
}

/**
 * Música tema na ficha do jogo: toca sozinha ao abrir (o toque que
 * selecionou o jogo libera o áudio no celular), em loop, sem botão
 * de play nem controle de volume — só um botão de mudo pra silenciar
 * quando o Lucas quiser. A escolha de mudo fica salva. Ao fechar a
 * ficha ou trocar de jogo, para. Fonte: link do Lucas (áudio direto
 * ou YouTube) ou, pros 7 jogos da coleção, o tema embutido. Sem
 * fonte, avisa sem quebrar.
 */
// Jogos já pedidos pra IA buscar música tema nesta sessão.
const themeGenerationTried = new Set<number>();

function ThemePlayer({ game }: { game: Game }) {
  const s = sectionOf(game.section);
  const queryClient = useQueryClient();
  const builtin = game.coverKey ? THEMES[game.coverKey] : undefined;
  const customUrl = game.themeUrl?.trim() || null;
  const ytId = customUrl ? youtubeId(customUrl) : null;
  // Link do YouTube manda sozinho: nada de tema embutido tocando junto.
  const audioSrc = ytId ? null : customUrl ? customUrl : (builtin?.src ?? null);
  const title = customUrl ? "Música tema" : (builtin?.title ?? "Música tema");
  const subtitle = customUrl
    ? ytId
      ? "Música tema · YouTube"
      : "Música tema · Áudio"
    : builtin
      ? `${builtin.artist} · trecho de 30s em loop`
      : null;

  const [findingTheme, setFindingTheme] = useState(false);
  const [themeNotFound, setThemeNotFound] = useState(false);

  // Jogo salvo ainda sem música tema: a Gemini IA busca a trilha oficial
  // dele uma vez, guarda no Supabase e o player carrega sozinho.
  useEffect(() => {
    if (audioSrc || ytId) return;
    if (themeGenerationTried.has(game.id)) return;
    themeGenerationTried.add(game.id);
    let cancelled = false;
    setFindingTheme(true);
    setThemeNotFound(false);
    api
      .buscarTemaJogo({ id: game.id, save: true })
      .then((res) => {
        if (cancelled) return;
        if (res.themeUrl) {
          void queryClient.invalidateQueries({ queryKey: ["games"] });
        } else {
          setThemeNotFound(true);
        }
      })
      .catch(() => {
        if (!cancelled) setThemeNotFound(true);
      })
      .finally(() => {
        if (!cancelled) setFindingTheme(false);
      });
    return () => {
      cancelled = true;
    };
  }, [audioSrc, ytId, game.id, queryClient]);

  async function retryFindTheme() {
    if (findingTheme) return;
    setFindingTheme(true);
    setThemeNotFound(false);
    try {
      const res = await api.buscarTemaJogo({ id: game.id, force: true, save: true });
      if (res.themeUrl) {
        void queryClient.invalidateQueries({ queryKey: ["games"] });
      } else {
        setThemeNotFound(true);
      }
    } catch {
      setThemeNotFound(true);
    } finally {
      setFindingTheme(false);
    }
  }

  const ytRef = useRef<HTMLIFrameElement | null>(null);
  const fadeRef = useRef<number | null>(null);
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);
  // O aparelho barrou o início automático: não é erro do arquivo,
  // é só tocar na tela que o tema começa.
  const [needsTap, setNeedsTap] = useState(false);
  const [muted, setMuted] = useState(() => {
    // localStorage pode lançar erro em alguns WebViews: nunca deixar
    // isso derrubar a ficha inteira.
    try {
      return localStorage.getItem("tema-mudo") === "1";
    } catch {
      return false;
    }
  });
  const mutedRef = useRef(muted);
  // Volume fixo (sem controle na tela): aproveita o que o Lucas já
  // tinha ajustado antes, senão um nível agradável.
  const [targetVolume] = useState(() => {
    try {
      const saved = Number(localStorage.getItem("tema-volume"));
      return saved > 0 && saved <= 1 ? saved : 0.7;
    } catch {
      return 0.7;
    }
  });

  // Toca sozinha ao abrir a ficha, subindo o volume aos poucos.
  // Começa já na abertura, colada no toque que selecionou o jogo:
  // esperar fazia o navegador do celular esquecer que houve toque e
  // barrar o áudio. Vale pra toda abertura, inclusive reabrindo o
  // mesmo jogo várias vezes seguidas.
  useEffect(() => {
    if (!audioSrc) return;
    const audio = themeAudio();
    const owner = {};
    sharedThemeOwner = owner;
    let cancelled = false;
    let retried = false;

    const fadeIn = () => {
      if (fadeRef.current != null) cancelAnimationFrame(fadeRef.current);
      const start = performance.now();
      const step = (now: number) => {
        if (cancelled) return;
        // O carimbo do quadro pode vir um tiquinho antes do
        // performance.now(): sem travar em 0, o volume ficava
        // negativo e o navegador lançava erro.
        const t = Math.max(0, Math.min(1, (now - start) / 900));
        audio.volume = targetVolume * t;
        if (t < 1) fadeRef.current = requestAnimationFrame(step);
      };
      fadeRef.current = requestAnimationFrame(step);
    };

    const tryPlay = async (isRetry = false): Promise<void> => {
      try {
        await audio.play();
        if (cancelled) {
          // Fechou a ficha enquanto carregava: não deixa tocando.
          if (sharedThemeOwner === owner) audio.pause();
          return;
        }
        setPlaying(true);
        setFailed(false);
        setNeedsTap(false);
        fadeIn();
      } catch (err) {
        if (cancelled) return;
        setPlaying(false);
        const name = err instanceof DOMException ? err.name : "";
        if (name === "NotAllowedError") {
          // O aparelho quer um toque: o próximo toque na tela (ou no
          // botão de mudo) começa o tema.
          setNeedsTap(true);
        } else if (name === "AbortError") {
          // Play interrompido por pausa/troca rápida de ficha: tenta
          // de novo um instante depois, sem mostrar erro.
          if (!isRetry) {
            window.setTimeout(() => {
              if (!cancelled && audio.paused) void tryPlay(true);
            }, 300);
          }
        } else if (!retried) {
          retried = true;
          audio.load();
          void tryPlay(true);
        } else {
          setFailed(true);
        }
      }
    };

    const onPlay = () => {
      if (cancelled) return;
      setPlaying(true);
      setFailed(false);
      setNeedsTap(false);
    };
    const onPause = () => {
      if (!cancelled) setPlaying(false);
    };
    const onError = () => {
      if (cancelled) return;
      if (!retried) {
        // Uma segunda chance recarregando a fonte antes de desistir.
        retried = true;
        audio.load();
        void tryPlay(true);
      } else {
        setFailed(true);
        setPlaying(false);
      }
    };
    // Se o início automático for barrado, qualquer toque na ficha
    // (arrastar a caixinha, botão de mudo…) libera e começa o tema.
    const onTapRetry = () => {
      if (!cancelled && audio.paused) void tryPlay(true);
    };
    // Saiu do app com a ficha aberta: pausa; voltou, retoma sozinho.
    let resumeOnVisible = false;
    const onVisibility = () => {
      if (document.hidden) {
        if (!audio.paused) {
          resumeOnVisible = true;
          audio.pause();
        }
      } else if (resumeOnVisible && !cancelled) {
        resumeOnVisible = false;
        void tryPlay(true);
      }
    };

    audio.addEventListener("play", onPlay);
    audio.addEventListener("pause", onPause);
    audio.addEventListener("error", onError);
    document.addEventListener("pointerdown", onTapRetry);
    document.addEventListener("visibilitychange", onVisibility);

    if (sharedThemeSrc !== audioSrc) {
      sharedThemeSrc = audioSrc;
      audio.src = audioSrc;
    }
    try {
      audio.currentTime = 0;
    } catch {
      // Ainda carregando: começa do início do mesmo jeito.
    }
    audio.muted = mutedRef.current;
    audio.volume = 0;
    void tryPlay();

    return () => {
      cancelled = true;
      if (fadeRef.current != null) cancelAnimationFrame(fadeRef.current);
      audio.removeEventListener("play", onPlay);
      audio.removeEventListener("pause", onPause);
      audio.removeEventListener("error", onError);
      document.removeEventListener("pointerdown", onTapRetry);
      document.removeEventListener("visibilitychange", onVisibility);
      // Só pausa: limpar a fonte aqui era o que quebrava a música
      // ao reabrir o mesmo jogo.
      if (sharedThemeOwner === owner) audio.pause();
    };
    // Só na abertura da ficha deste jogo.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [audioSrc, game.id]);

  function ytCommand(func: string, args: unknown[] = []) {
    ytRef.current?.contentWindow?.postMessage(
      JSON.stringify({ event: "command", func, args }),
      "*",
    );
  }

  // Para YouTube oculto (só áudio): pausa ao sair da aba, retoma ao voltar
  // e garante o play no primeiro toque caso o navegador barre autoplay.
  useEffect(() => {
    if (!ytId) return;
    let interacted = false;
    const onPointerDown = () => {
      if (interacted) return;
      interacted = true;
      ytCommand("setVolume", [Math.round(targetVolume * 100)]);
      ytCommand(mutedRef.current ? "mute" : "unMute");
      ytCommand("playVideo");
    };
    const onVisibility = () => {
      if (document.hidden) {
        ytCommand("pauseVideo");
      } else {
        ytCommand("setVolume", [Math.round(targetVolume * 100)]);
        ytCommand(mutedRef.current ? "mute" : "unMute");
        ytCommand("playVideo");
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("visibilitychange", onVisibility);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ytId, game.id]);

  function toggleMute() {
    const next = !muted;
    setMuted(next);
    mutedRef.current = next;
    try {
      localStorage.setItem("tema-mudo", next ? "1" : "0");
    } catch {
      // Sem salvar a escolha, tudo bem: vale só nesta abertura.
    }
    if (ytId) {
      ytCommand(next ? "mute" : "unMute");
      ytCommand("playVideo");
      return;
    }
    if (!audioSrc) return;
    const audio = themeAudio();
    audio.muted = next;
    // Se o início automático tinha sido barrado, este toque libera:
    // começa a tocar já no estado de mudo escolhido.
    if (audio.paused) {
      if (sharedThemeSrc !== audioSrc) {
        sharedThemeSrc = audioSrc;
        audio.src = audioSrc;
      }
      audio.volume = targetVolume;
      audio
        .play()
        .then(() => {
          setPlaying(true);
          setFailed(false);
          setNeedsTap(false);
        })
        .catch(() => setFailed(true));
    }
  }

  if (!audioSrc && !ytId) {
    return (
      <div className="mx-5 mt-1 flex items-center gap-3 rounded-2xl bg-[var(--surface-2)] px-4 py-3">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--surface)] text-[var(--dim)]">
          <Music size={20} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-bold">
            {findingTheme
              ? "Procurando música tema com IA…"
              : "Música tema ainda não disponível"}
          </span>
          <span className="block text-sm text-[var(--dim)]">
            {findingTheme
              ? "A Gemini IA está buscando a trilha oficial desse jogo."
              : themeNotFound
                ? "Não achei automaticamente. Tenta de novo ou cola um link no Editar."
                : "Cola um link de música no Editar ou busca com IA ao lado."}
          </span>
        </span>
        {!findingTheme && (
          <button
            type="button"
            onClick={() => void retryFindTheme()}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[var(--accent)] px-3 py-1.5 text-xs font-extrabold text-[var(--on-accent)] shadow"
          >
            <Sparkles size={14} /> Buscar com IA
          </button>
        )}
      </div>
    );
  }

  const isPlaying = ytId ? true : playing;
  const ytOrigin =
    typeof window !== "undefined" ? `&origin=${encodeURIComponent(window.location.origin)}` : "";
  return (
    <div className="relative mx-5 mt-1 rounded-2xl bg-[var(--surface-2)] px-4 py-3">
      <div className="flex items-center gap-3">
        <span
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[#141a38] shadow"
          style={{ backgroundColor: s.color }}
          aria-hidden
        >
          <Music size={20} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-2 font-bold">
            <span className="truncate">{title}</span>
            {isPlaying && !muted && (
              <span aria-hidden className="theme-eq shrink-0" style={{ color: s.color }}>
                <span />
                <span />
                <span />
              </span>
            )}
          </span>
          <span className="block text-sm leading-snug text-[var(--dim)]">
            {failed
              ? "Não consegui tocar o tema agora. Toca na tela pra tentar de novo."
              : needsTap && !playing
                ? "Toca na tela pra ouvir o tema."
                : muted
                  ? `Mudo · ${subtitle ?? ""}`
                  : isPlaying
                    ? `Tocando · ${subtitle ?? ""}`
                    : (subtitle ?? "")}
          </span>
        </span>
        <button
          type="button"
          onClick={toggleMute}
          aria-label={muted ? "Desmutar música tema" : "Deixar música tema muda"}
          aria-pressed={muted}
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full shadow ${
            muted
              ? "bg-[var(--surface)] text-[var(--dim)] ring-1 ring-[var(--border)]"
              : "text-[#141a38]"
          }`}
          style={muted ? undefined : { backgroundColor: s.color }}
        >
          {muted ? <VolumeX size={20} /> : <Volume2 size={20} />}
        </button>
      </div>

      {ytId && (
        <div
          aria-hidden
          className="pointer-events-none absolute top-0 left-0 h-px w-px overflow-hidden opacity-0"
        >
          <iframe
            ref={ytRef}
            tabIndex={-1}
            title={`Música tema de ${game.title} no YouTube`}
            src={`https://www.youtube-nocookie.com/embed/${ytId}?autoplay=1&loop=1&playlist=${ytId}&rel=0&enablejsapi=1&playsinline=1${ytOrigin}`}
            className="h-52 w-52"
            allow="autoplay; encrypted-media"
            onLoad={() => {
              ytCommand("setVolume", [Math.round(targetVolume * 100)]);
              ytCommand(mutedRef.current ? "mute" : "unMute");
              ytCommand("playVideo");
            }}
          />
        </div>
      )}
    </div>
  );
}

/**
 * Bonequinho temático do card 3D (pedido do Lucas em 28/12/2026):
 * um elementozinho relacionado ao jogo, no canto do card, se
 * mexendo — cristal flutuando no FF1, zumbi balançando no Resident
 * Evil 1, águia Senu batendo as asas no AC Origins, Noishe abanando
 * o rabo no Tales, leão no Planet Zoo, Vault Boy acenando no
 * Fallout 3 e agente de terno no 007. Jogo futuro sem bonequinho
 * conhecido ganha um pelo gênero (ou pelo título, quando ele
 * entrega o universo).
 *
 * A pedido do Lucas, o bonequinho agora é 3D de verdade: modelo
 * low-poly montado por código e renderizado em WebGL puro no
 * próprio app (ver mascot3d.ts), com cel shading, contorno e um
 * toque de PS1 — leve pro Galaxy A20s, sem biblioteca pesada. Se o
 * WebGL falhar no aparelho, volta sozinho pro desenho em SVG
 * (MascotArt), que continua aqui como reserva.
 */
type MascotKind =
  // Personagens de franquia/jogo conhecido (biblioteca).
  | "kratos"
  | "samanosuke"
  | "mario"
  | "sonic"
  | "link"
  | "pikachu"
  | "kirby"
  | "megaman"
  | "samus"
  | "crash"
  | "spyro"
  | "pacman"
  | "creeper"
  | "ryu"
  | "scorpion"
  | "geralt"
  | "lara"
  | "chief"
  | "dante"
  | "slime"
  | "snake"
  | "wander"
  | "sora"
  | "cloud"
  | "crono"
  | "alucard"
  | "agumon"
  | "goku"
  | "luffy"
  | "naruto"
  | "batman"
  | "spiderman"
  | "vader"
  | "sans"
  | "hollowknight"
  | "cuphead"
  | "rayman"
  | "ratchet"
  | "sly"
  | "jak"
  | "banjo"
  | "doomguy"
  | "prince"
  | "crystal"
  | "zombie"
  | "eagle"
  | "dog"
  | "lion"
  | "vault"
  | "agent"
  // Temáticos pelo tema/época/gênero do jogo (reserva quando a IA não
  // gerou um sob medida): samurai, pirata, cowboy, robô, vampiro...
  | "samurai"
  | "ninja"
  | "pirate"
  | "cowboy"
  | "soldier"
  | "gangster"
  | "mage"
  | "vampire"
  | "viking"
  | "astronaut"
  | "robot"
  | "dinosaur"
  | "dragon"
  | "fighter"
  | "footballer"
  | "skater"
  | "ghost"
  | "knight"
  | "car"
  | "rocket"
  | "gamepad";

const MASCOT_LABELS: Record<MascotKind, { short: string; full: string }> = {
  kratos: { short: "Kratos", full: "Kratos com as Lâminas do Caos" },
  samanosuke: { short: "Samanosuke", full: "Samanosuke, o samurai do Onimusha, de armadura vermelha e katana" },
  mario: { short: "Mario", full: "Mario de boné vermelho pulando" },
  sonic: { short: "Sonic", full: "Sonic correndo com anel dourado" },
  link: { short: "Link", full: "Link de gorro verde com espada e escudo" },
  pikachu: { short: "Pikachu", full: "Pikachu soltando faísca" },
  kirby: { short: "Kirby", full: "Kirby flutuando" },
  megaman: { short: "Mega Man", full: "Mega Man com o canhão no braço" },
  samus: { short: "Samus", full: "Samus de armadura laranja" },
  crash: { short: "Crash", full: "Crash girando" },
  spyro: { short: "Spyro", full: "Spyro, o dragãozinho roxo" },
  pacman: { short: "Pac-Man", full: "Pac-Man comendo bolinhas" },
  creeper: { short: "Creeper", full: "Creeper verdinho" },
  ryu: { short: "Ryu", full: "Ryu de faixa vermelha em pose de luta" },
  scorpion: { short: "Scorpion", full: "Scorpion de máscara amarela" },
  geralt: { short: "Geralt", full: "Geralt, o bruxo de cabelo branco" },
  lara: { short: "Lara Croft", full: "Lara Croft com as pistolas" },
  chief: { short: "Master Chief", full: "Master Chief de armadura verde" },
  dante: { short: "Dante", full: "Dante de sobretudo vermelho" },
  slime: { short: "Slime", full: "Slime azul pulando" },
  snake: { short: "Solid Snake", full: "Solid Snake de bandana" },
  wander: { short: "Wander", full: "Wander com a espada ancestral" },
  sora: { short: "Sora", full: "Sora com a Keyblade" },
  cloud: { short: "Cloud", full: "Cloud com a espada larga" },
  crono: { short: "Crono", full: "Crono de cabelo vermelho e katana" },
  alucard: { short: "Alucard", full: "Alucard de capa e cabelo branco" },
  agumon: { short: "Agumon", full: "Agumon, o Digimon dinossaurinho laranja" },
  goku: { short: "Goku", full: "Goku de roupa laranja soltando energia" },
  luffy: { short: "Luffy", full: "Luffy de chapéu de palha" },
  naruto: { short: "Naruto", full: "Naruto de roupa laranja e bandana da Vila da Folha" },
  batman: { short: "Batman", full: "Batman de capa e orelhas pontudas" },
  spiderman: { short: "Homem-Aranha", full: "Homem-Aranha de máscara vermelha" },
  vader: { short: "Darth Vader", full: "Darth Vader de capacete preto e sabre vermelho" },
  sans: { short: "Sans", full: "Sans de moletom azul e olho brilhando" },
  hollowknight: { short: "Knight", full: "O Knight de máscara branca e chifres" },
  cuphead: { short: "Cuphead", full: "Cuphead, a xícara de canudinho vermelho" },
  rayman: { short: "Rayman", full: "Rayman de mãos e pés flutuando" },
  ratchet: { short: "Ratchet", full: "Ratchet, o lombax de orelhas compridas" },
  sly: { short: "Sly Cooper", full: "Sly Cooper, o guaxinim ladrão de bengala" },
  jak: { short: "Jak", full: "Jak com o Daxter no ombro" },
  banjo: { short: "Banjo", full: "Banjo, o urso com a Kazooie na mochila" },
  doomguy: { short: "Doomguy", full: "Doomguy de armadura verde" },
  prince: { short: "Príncipe", full: "O Príncipe com a Adaga do Tempo" },
  crystal: { short: "Cristal", full: "Cristal da Luz flutuando" },
  zombie: { short: "Zumbi", full: "Zumbi da mansão balançando" },
  eagle: { short: "Senu", full: "Senu, a águia, batendo as asas" },
  dog: { short: "Noishe", full: "Noishe abanando o rabo" },
  lion: { short: "Leão", full: "Leão da savana" },
  vault: { short: "Vault Boy", full: "Vault Boy acenando" },
  agent: { short: "Agente 007", full: "Agente de terno e óculos escuros" },
  samurai: { short: "Samurai", full: "Samurai de katana, pelo tema do jogo" },
  ninja: { short: "Ninja", full: "Ninja de máscara e katana, pelo tema do jogo" },
  pirate: { short: "Pirata", full: "Pirata de chapéu e espada, pelo tema do jogo" },
  cowboy: { short: "Cowboy", full: "Cowboy de chapéu e revólver, pelo tema do jogo" },
  soldier: { short: "Soldado", full: "Soldado de capacete, pelo tema do jogo" },
  gangster: { short: "Gangster", full: "Gangster de terno e chapéu, pelo tema do jogo" },
  mage: { short: "Mago", full: "Mago de chapéu pontudo e cajado, pelo tema do jogo" },
  vampire: { short: "Vampiro", full: "Vampiro de capa vermelha, pelo tema do jogo" },
  viking: { short: "Viking", full: "Viking de capacete com chifres e machado, pelo tema do jogo" },
  astronaut: { short: "Astronauta", full: "Astronauta de capacete de vidro, pelo tema do jogo" },
  robot: { short: "Robô", full: "Robôzinho de antena, pelo tema do jogo" },
  dinosaur: { short: "Dinossauro", full: "Dinossaurinho verde, pelo tema do jogo" },
  dragon: { short: "Dragão", full: "Dragãozinho batendo as asas, pelo tema do jogo" },
  fighter: { short: "Lutador", full: "Lutador de faixa na cabeça, pelo gênero do jogo" },
  footballer: { short: "Jogador", full: "Jogador de futebol com a bola, pelo gênero do jogo" },
  skater: { short: "Skatista", full: "Skatista no skate, pelo tema do jogo" },
  ghost: { short: "Fantasma", full: "Fantasma flutuando" },
  knight: { short: "Cavaleiro", full: "Cavaleiro de espada e escudo" },
  car: { short: "Carrinho", full: "Carrinho de corrida" },
  rocket: { short: "Foguete", full: "Foguete decolando" },
  gamepad: { short: "Controle", full: "Controlezinho pulando" },
};

/**
 * Personagens da biblioteca: pra esses o bonequinho já é o do jogo e a
 * IA não gera um sob medida. Os temáticos (samurai, pirata...) são
 * reserva — o sob medida gerado pela IA tem prioridade sobre eles.
 */
const LIBRARY_MASCOT_KINDS = new Set<MascotKind>([
  "kratos", "samanosuke", "mario", "sonic", "link", "pikachu", "kirby",
  "megaman", "samus", "crash", "spyro", "pacman", "creeper", "ryu",
  "scorpion", "geralt", "lara", "chief", "dante", "slime", "snake",
  "wander", "sora", "cloud", "crono", "alucard", "agumon", "goku",
  "luffy", "naruto", "batman", "spiderman", "vader", "sans",
  "hollowknight", "cuphead", "rayman", "ratchet", "sly", "jak", "banjo",
  "doomguy", "prince", "crystal", "zombie", "eagle", "dog", "lion",
  "vault", "agent",
]);

function normalizeForMascot(value: string | null | undefined): string {
  return (value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

/**
 * Qual bonequinho combina com o jogo, lendo título + gênero +
 * desenvolvedora + ano: primeiro o personagem da franquia conhecida,
 * depois o tema/época que o título entrega (samurai, pirata, cowboy,
 * robô, vampiro...), por último o gênero. Jogo fora da biblioteca
 * ganha um sob medida gerado pela IA (ver GameMascot), que tem
 * prioridade sobre o temático.
 */
function mascotKindOf(game: Game): MascotKind {
  const byCoverKey: Record<string, MascotKind> = {
    ff1: "crystal",
    re1: "zombie",
    "ac-origins": "eagle",
    tales: "dog",
    "planet-zoo": "lion",
    fallout3: "vault",
    "007": "agent",
    "god-of-war-1": "kratos",
    onimusha: "samanosuke",
  };
  const known = game.coverKey ? byCoverKey[game.coverKey] : undefined;
  if (known) return known;
  const title = normalizeForMascot(game.title);
  // Franquias famosas ganham o personagem do jogo (pedido do Lucas depois
  // do God Of War 1 vir com um cavaleiro genérico e do Onimusha vir com
  // bonequinho nada a ver em vez do Samanosuke).
  if (/god of war|kratos/.test(title)) return "kratos";
  if (/onimusha|samanosuke/.test(title)) return "samanosuke";
  if (/\bmario\b|luigi|donkey kong|yoshi|wario/.test(title)) return "mario";
  if (/sonic/.test(title)) return "sonic";
  if (/zelda|\blink\b|hyrule/.test(title)) return "link";
  if (/pokemon|pikachu/.test(title)) return "pikachu";
  if (/kirby/.test(title)) return "kirby";
  if (/mega ?man|rockman/.test(title)) return "megaman";
  if (/metroid|samus/.test(title)) return "samus";
  if (/crash bandicoot|\bcrash\b/.test(title)) return "crash";
  if (/spyro/.test(title)) return "spyro";
  if (/pac ?man/.test(title)) return "pacman";
  if (/minecraft|creeper/.test(title)) return "creeper";
  if (/street fighter|\bryu\b/.test(title)) return "ryu";
  if (/mortal kombat|scorpion|sub zero/.test(title)) return "scorpion";
  if (/witcher|geralt/.test(title)) return "geralt";
  if (/tomb raider|lara croft/.test(title)) return "lara";
  if (/\bhalo\b|master chief/.test(title)) return "chief";
  if (/devil may cry|\bdante\b/.test(title)) return "dante";
  if (/dragon quest/.test(title)) return "slime";
  if (/metal gear|solid snake/.test(title)) return "snake";
  if (/shadow of the colossus/.test(title)) return "wander";
  if (/kingdom hearts/.test(title)) return "sora";
  if (/final fantasy (vii|7)\b|cloud strife/.test(title)) return "cloud";
  if (/chrono trigger|crono/.test(title)) return "crono";
  if (/castlevania|alucard/.test(title)) return "alucard";
  if (/digimon|agumon/.test(title)) return "agumon";
  if (/dragon ball|goku/.test(title)) return "goku";
  if (/one piece|luffy/.test(title)) return "luffy";
  if (/naruto/.test(title)) return "naruto";
  if (/batman/.test(title)) return "batman";
  if (/spider ?man|homem aranha/.test(title)) return "spiderman";
  if (/star wars|darth vader/.test(title)) return "vader";
  if (/undertale|\bsans\b/.test(title)) return "sans";
  if (/hollow knight/.test(title)) return "hollowknight";
  if (/cuphead/.test(title)) return "cuphead";
  if (/rayman/.test(title)) return "rayman";
  if (/ratchet/.test(title)) return "ratchet";
  if (/sly cooper/.test(title)) return "sly";
  if (/jak and daxter/.test(title)) return "jak";
  if (/banjo/.test(title)) return "banjo";
  if (/\bdoom\b/.test(title)) return "doomguy";
  if (/prince of persia/.test(title)) return "prince";
  if (/resident evil/.test(title)) return "zombie";
  if (/black flag/.test(title)) return "pirate";
  if (/assassin/.test(title)) return "eagle";
  if (/fallout/.test(title)) return "vault";
  if (/007|james bond/.test(title)) return "agent";
  if (/planet zoo|\bzoo\b|safari/.test(title)) return "lion";
  if (/final fantasy/.test(title)) return "crystal";
  if (/tales of/.test(title)) return "dog";
  // Tema/época pelo título, gênero e desenvolvedora.
  const theme = `${title} ${normalizeForMascot(game.genre)} ${normalizeForMascot(game.developer)}`;
  if (/samurai|sekiro|ghost of tsushima|ronin|katana|shogun/.test(theme)) return "samurai";
  if (/ninja|shinobi/.test(theme)) return "ninja";
  if (/pirat|sea of thieves|tesouro|naval/.test(theme)) return "pirate";
  if (/cowboy|red dead|faroeste|western|velho oeste/.test(theme)) return "cowboy";
  if (/vampir|dracula|vampyr/.test(theme)) return "vampire";
  if (/viking|valhalla|nordico|norse/.test(theme)) return "viking";
  if (/mago|wizard|hogwarts|harry potter|magia|feiticeiro/.test(theme)) return "mage";
  if (/robo|robot|android|astro bot|detroit|portal/.test(theme)) return "robot";
  if (/astronauta|dead space|among us|espacial|espaco|alien/.test(theme)) return "astronaut";
  if (/dinossauro|jurassic|dino/.test(theme)) return "dinosaur";
  if (/dragao|dragon|skyrim/.test(theme)) return "dragon";
  if (/zumbi|zombie|dead rising|left 4 dead/.test(theme)) return "zombie";
  if (/call of duty|battlefield|medal of honor|guerra|soldado/.test(theme)) return "soldier";
  if (/grand theft auto|\bgta\b|mafia|gangster/.test(theme)) return "gangster";
  if (/tony hawk|skate/.test(theme)) return "skater";
  if (/fifa|\bpes\b|futebol|soccer|efootball/.test(theme)) return "footballer";
  const genre = normalizeForMascot(game.genre);
  if (/terror|horror|survival/.test(genre)) return "ghost";
  if (/luta|fighting/.test(genre)) return "fighter";
  if (/corrida|racing/.test(genre)) return "car";
  if (/esporte|sport/.test(genre)) return "footballer";
  if (/ficcao|sci|espaco|futur/.test(genre)) return "rocket";
  if (/tiro|fps|guerra/.test(genre)) return "soldier";
  if (/rpg|fantasia|aventura/.test(genre)) return "knight";
  if (/acao/.test(genre)) return "agent";
  if (/simula|gerencia|estrategia|constru/.test(genre)) return "dog";
  return "gamepad";
}

function MascotSparkle({
  x,
  y,
  delay = "0s",
  color = "#fde68a",
}: {
  x: number;
  y: number;
  delay?: string;
  color?: string;
}) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path
        className="mascot-sparkle"
        style={{ animationDelay: delay }}
        d="M0 -7 L2 -2 L7 0 L2 2 L0 7 L-2 2 L-7 0 L-2 -2 Z"
        fill={color}
      />
    </g>
  );
}


/**
 * Reserva em SVG dos bonequinhos de franquia (só aparece se o WebGL
 * falhar no aparelho): desenho simples, mas do personagem do jogo —
 * Kratos, Mario, Sonic, Link, Pikachu e companhia, nunca o genérico.
 */
function FranchiseMascotArt({ kind }: { kind: MascotKind }) {
  const outline = "rgb(0 0 0 / 0.28)";
  const eyes = (
    <>
      <circle cx="50" cy="46" r="3.2" fill="#111827" />
      <circle cx="70" cy="46" r="3.2" fill="#111827" />
      <circle cx="51.2" cy="44.8" r="1.1" fill="#ffffff" />
      <circle cx="71.2" cy="44.8" r="1.1" fill="#ffffff" />
    </>
  );
  switch (kind) {
    case "kirby":
      return (
        <g className="mascot-float">
          <ellipse cx="34" cy="98" rx="14" ry="7" fill="#e11d48" stroke={outline} />
          <ellipse cx="86" cy="98" rx="14" ry="7" fill="#e11d48" stroke={outline} />
          <ellipse cx="22" cy="62" rx="9" ry="15" fill="#f9a8d4" transform="rotate(28 22 62)" />
          <ellipse cx="98" cy="62" rx="9" ry="15" fill="#f9a8d4" transform="rotate(-28 98 62)" />
          <circle cx="60" cy="62" r="38" fill="#fbcfe8" stroke={outline} strokeWidth="1.5" />
          <ellipse cx="47" cy="56" rx="4.5" ry="9" fill="#1e3a8a" />
          <ellipse cx="73" cy="56" rx="4.5" ry="9" fill="#1e3a8a" />
          <circle cx="47" cy="51" r="2" fill="#ffffff" />
          <circle cx="73" cy="51" r="2" fill="#ffffff" />
          <ellipse cx="60" cy="74" rx="6" ry="7" fill="#9d174d" />
          <circle cx="36" cy="70" r="6" fill="#fb7185" opacity="0.85" />
          <circle cx="84" cy="70" r="6" fill="#fb7185" opacity="0.85" />
        </g>
      );
    case "pacman":
      return (
        <g className="mascot-bob">
          <circle cx="56" cy="60" r="38" fill="#facc15" stroke={outline} strokeWidth="1.5" />
          <polygon points="56,60 96,38 96,82" fill="#422006" opacity="0.9" />
          <circle cx="44" cy="42" r="4.5" fill="#111827" />
          <circle cx="104" cy="60" r="5" fill="#fef3c7" />
          <circle cx="116" cy="60" r="4" fill="#fef3c7" />
        </g>
      );
    case "creeper":
      return (
        <g className="mascot-bob">
          <rect x="42" y="86" width="14" height="20" fill="#16a34a" stroke={outline} />
          <rect x="64" y="86" width="14" height="20" fill="#15803d" stroke={outline} />
          <rect x="44" y="58" width="32" height="34" fill="#22c55e" stroke={outline} />
          <rect x="32" y="14" width="56" height="52" fill="#4ade80" stroke={outline} strokeWidth="1.5" />
          <rect x="42" y="28" width="12" height="12" fill="#052e16" />
          <rect x="66" y="28" width="12" height="12" fill="#052e16" />
          <rect x="54" y="40" width="12" height="14" fill="#052e16" />
          <rect x="44" y="50" width="10" height="14" fill="#052e16" />
          <rect x="66" y="50" width="10" height="14" fill="#052e16" />
        </g>
      );
    case "slime":
      return (
        <g className="mascot-bob">
          <path d="M60 18 Q84 52 88 84 Q89 104 60 104 Q31 104 32 84 Q36 52 60 18 Z" fill="#38bdf8" stroke={outline} strokeWidth="1.5" />
          <path d="M60 18 Q66 8 72 14 Q64 16 60 24 Z" fill="#38bdf8" />
          <ellipse cx="60" cy="86" rx="20" ry="12" fill="#7dd3fc" opacity="0.8" />
          <circle cx="48" cy="62" r="4" fill="#111827" />
          <circle cx="72" cy="62" r="4" fill="#111827" />
          <path d="M50 76 Q60 82 70 76" fill="none" stroke="#075985" strokeWidth="3" strokeLinecap="round" />
          <circle cx="38" cy="72" r="5" fill="#fda4af" opacity="0.85" />
          <circle cx="82" cy="72" r="5" fill="#fda4af" opacity="0.85" />
        </g>
      );
    case "pikachu":
      return (
        <g className="mascot-bob">
          <path d="M84 88 L102 70 L94 66 L112 44 L118 52 L100 78 L108 82 L90 98 Z" fill="#facc15" stroke={outline} />
          <path d="M38 30 L22 4 L34 2 L46 24 Z" fill="#fde047" stroke={outline} />
          <path d="M82 30 L98 4 L86 2 L74 24 Z" fill="#fde047" stroke={outline} />
          <path d="M26 12 L22 4 L34 2 L36 10 Z" fill="#111827" />
          <path d="M94 12 L98 4 L86 2 L84 10 Z" fill="#111827" />
          <ellipse cx="60" cy="88" rx="26" ry="20" fill="#fde047" stroke={outline} />
          <circle cx="60" cy="52" r="27" fill="#fde047" stroke={outline} strokeWidth="1.5" />
          <circle cx="38" cy="60" r="8" fill="#ef4444" stroke={outline} />
          <circle cx="82" cy="60" r="8" fill="#ef4444" stroke={outline} />
          {eyes}
          <path d="M52 62 Q60 68 68 62" fill="none" stroke="#92400e" strokeWidth="2.6" strokeLinecap="round" />
        </g>
      );
    case "sonic":
      return (
        <g className="mascot-bob">
          <path d="M42 34 Q14 30 6 12 Q28 16 40 26 Q22 22 12 26 Q34 34 44 44 Z" fill="#1d4ed8" stroke={outline} />
          <path d="M78 34 Q106 30 114 12 Q92 16 80 26 Q98 22 108 26 Q86 34 76 44 Z" fill="#1d4ed8" stroke={outline} />
          <ellipse cx="60" cy="86" rx="24" ry="22" fill="#2563eb" stroke={outline} />
          <ellipse cx="60" cy="90" rx="14" ry="15" fill="#fde8c8" />
          <ellipse cx="40" cy="106" rx="14" ry="6.5" fill="#dc2626" stroke={outline} />
          <ellipse cx="80" cy="106" rx="14" ry="6.5" fill="#dc2626" stroke={outline} />
          <polygon points="40,28 34,10 48,20" fill="#2563eb" stroke={outline} />
          <polygon points="80,28 86,10 72,20" fill="#2563eb" stroke={outline} />
          <circle cx="60" cy="48" r="26" fill="#2563eb" stroke={outline} strokeWidth="1.5" />
          <ellipse cx="60" cy="58" rx="16" ry="11" fill="#fde8c8" />
          <ellipse cx="60" cy="52" rx="5.5" ry="4" fill="#111827" />
          <ellipse cx="50" cy="42" rx="6" ry="9" fill="#ffffff" />
          <ellipse cx="70" cy="42" rx="6" ry="9" fill="#ffffff" />
          <circle cx="51" cy="44" r="3" fill="#16a34a" />
          <circle cx="69" cy="44" r="3" fill="#16a34a" />
          <circle cx="102" cy="76" r="11" fill="none" stroke="#facc15" strokeWidth="5" />
        </g>
      );
    case "spyro":
      return (
        <g className="mascot-float">
          <path d="M38 62 Q14 48 10 30 Q30 34 40 48 Z" fill="#f59e0b" stroke={outline} />
          <path d="M82 62 Q106 48 110 30 Q90 34 80 48 Z" fill="#f59e0b" stroke={outline} />
          <ellipse cx="60" cy="88" rx="25" ry="21" fill="#8b5cf6" stroke={outline} />
          <ellipse cx="60" cy="92" rx="14" ry="15" fill="#fde8c8" />
          <path d="M42 28 Q34 12 24 10 Q32 24 36 34 Z" fill="#f59e0b" stroke={outline} />
          <path d="M78 28 Q86 12 96 10 Q88 24 84 34 Z" fill="#f59e0b" stroke={outline} />
          <circle cx="60" cy="50" r="26" fill="#8b5cf6" stroke={outline} strokeWidth="1.5" />
          <ellipse cx="60" cy="60" rx="15" ry="10" fill="#a78bfa" />
          <circle cx="54" cy="57" r="2.6" fill="#7c3aed" />
          <circle cx="66" cy="57" r="2.6" fill="#7c3aed" />
          {eyes}
          <circle cx="40" cy="58" r="5" fill="#fda4af" opacity="0.85" />
          <circle cx="80" cy="58" r="5" fill="#fda4af" opacity="0.85" />
        </g>
      );
    default:
      break;
  }
  // Humanoides de franquia: corpo chibi + acessório do personagem.
  const skins: Partial<Record<MascotKind, { skin: string; top: string; bottom: string; hair: string }>> = {
    kratos: { skin: "#f5f5f4", top: "#e7e5e4", bottom: "#7c2d12", hair: "#f5f5f4" },
    mario: { skin: "#ffd9b3", top: "#dc2626", bottom: "#1d4ed8", hair: "#6b3410" },
    link: { skin: "#ffd9b3", top: "#16a34a", bottom: "#d6c7a8", hair: "#facc15" },
    megaman: { skin: "#ffd9b3", top: "#2563eb", bottom: "#1d4ed8", hair: "#2563eb" },
    samus: { skin: "#ea580c", top: "#ea580c", bottom: "#b91c1c", hair: "#ea580c" },
    crash: { skin: "#f97316", top: "#f97316", bottom: "#2563eb", hair: "#dc2626" },
    ryu: { skin: "#f2c9a0", top: "#f8fafc", bottom: "#f1f5f9", hair: "#111827" },
    scorpion: { skin: "#f2c9a0", top: "#111827", bottom: "#111827", hair: "#111827" },
    geralt: { skin: "#f2c9a0", top: "#44403c", bottom: "#292524", hair: "#e7e5e4" },
    lara: { skin: "#f2c9a0", top: "#0f766e", bottom: "#78716c", hair: "#4a2c14" },
    chief: { skin: "#4d7c0f", top: "#4d7c0f", bottom: "#365314", hair: "#4d7c0f" },
    dante: { skin: "#ffd9b3", top: "#991b1b", bottom: "#111827", hair: "#e7e5e4" },
    samanosuke: { skin: "#f2c9a0", top: "#dc2626", bottom: "#7f1d1d", hair: "#111827" },
    snake: { skin: "#f2c9a0", top: "#4d7c0f", bottom: "#365314", hair: "#4a2c14" },
    wander: { skin: "#ffd9b3", top: "#d6c7a8", bottom: "#78716c", hair: "#dc2626" },
    sora: { skin: "#ffd9b3", top: "#111827", bottom: "#dc2626", hair: "#92400e" },
    cloud: { skin: "#ffd9b3", top: "#1e3a8a", bottom: "#111827", hair: "#facc15" },
    crono: { skin: "#ffd9b3", top: "#0f766e", bottom: "#92400e", hair: "#dc2626" },
    alucard: { skin: "#f5f5f4", top: "#111827", bottom: "#1f2937", hair: "#e7e5e4" },
    goku: { skin: "#f2c9a0", top: "#f97316", bottom: "#1d4ed8", hair: "#111827" },
    luffy: { skin: "#f2c9a0", top: "#dc2626", bottom: "#1d4ed8", hair: "#111827" },
    naruto: { skin: "#ffd9b3", top: "#f97316", bottom: "#f97316", hair: "#facc15" },
    batman: { skin: "#f2c9a0", top: "#374151", bottom: "#111827", hair: "#111827" },
    spiderman: { skin: "#dc2626", top: "#dc2626", bottom: "#1d4ed8", hair: "#dc2626" },
    vader: { skin: "#111827", top: "#111827", bottom: "#030712", hair: "#111827" },
    sans: { skin: "#ffffff", top: "#38bdf8", bottom: "#111827", hair: "#ffffff" },
    hollowknight: { skin: "#ffffff", top: "#1f2937", bottom: "#111827", hair: "#ffffff" },
    cuphead: { skin: "#ffffff", top: "#111827", bottom: "#dc2626", hair: "#dc2626" },
    rayman: { skin: "#ffd9b3", top: "#7c3aed", bottom: "#7c3aed", hair: "#facc15" },
    ratchet: { skin: "#f59e0b", top: "#0f766e", bottom: "#44403c", hair: "#b45309" },
    sly: { skin: "#9ca3af", top: "#1d4ed8", bottom: "#1e3a8a", hair: "#374151" },
    jak: { skin: "#f2c9a0", top: "#1d4ed8", bottom: "#f8fafc", hair: "#facc15" },
    banjo: { skin: "#92400e", top: "#2563eb", bottom: "#facc15", hair: "#78350f" },
    doomguy: { skin: "#4d7c0f", top: "#4d7c0f", bottom: "#365314", hair: "#4d7c0f" },
    prince: { skin: "#f2c9a0", top: "#0ea5e9", bottom: "#d6c7a8", hair: "#111827" },
    samurai: { skin: "#f2c9a0", top: "#1e3a8a", bottom: "#111827", hair: "#111827" },
    ninja: { skin: "#f2c9a0", top: "#111827", bottom: "#111827", hair: "#111827" },
    pirate: { skin: "#f2c9a0", top: "#7f1d1d", bottom: "#292524", hair: "#4a2c14" },
    cowboy: { skin: "#f2c9a0", top: "#92400e", bottom: "#1d4ed8", hair: "#4a2c14" },
    soldier: { skin: "#f2c9a0", top: "#4d7c0f", bottom: "#365314", hair: "#4a2c14" },
    gangster: { skin: "#f2c9a0", top: "#1f2937", bottom: "#111827", hair: "#111827" },
    mage: { skin: "#ffd9b3", top: "#6d28d9", bottom: "#4c1d95", hair: "#e7e5e4" },
    vampire: { skin: "#f5f5f4", top: "#111827", bottom: "#111827", hair: "#111827" },
    viking: { skin: "#f2c9a0", top: "#78716c", bottom: "#44403c", hair: "#b45309" },
    astronaut: { skin: "#ffd9b3", top: "#f8fafc", bottom: "#e2e8f0", hair: "#4a2c14" },
    robot: { skin: "#cbd5e1", top: "#94a3b8", bottom: "#64748b", hair: "#64748b" },
    dinosaur: { skin: "#4ade80", top: "#22c55e", bottom: "#16a34a", hair: "#16a34a" },
    dragon: { skin: "#16a34a", top: "#15803d", bottom: "#14532d", hair: "#facc15" },
    fighter: { skin: "#f2c9a0", top: "#dc2626", bottom: "#111827", hair: "#111827" },
    footballer: { skin: "#f2c9a0", top: "#facc15", bottom: "#16a34a", hair: "#111827" },
    skater: { skin: "#ffd9b3", top: "#0ea5e9", bottom: "#1f2937", hair: "#4a2c14" },
    agumon: { skin: "#f97316", top: "#f97316", bottom: "#ea580c", hair: "#f97316" },
  };
  const c = skins[kind] ?? { skin: "#ffd9b3", top: "#6d28d9", bottom: "#312e81", hair: "#111827" };
  return (
    <g className="mascot-bob">
      <path d="M42 78 Q28 84 24 96" fill="none" stroke={c.top} strokeWidth="13" strokeLinecap="round" />
      <path d="M78 78 Q92 72 95 58" fill="none" stroke={c.top} strokeWidth="13" strokeLinecap="round" />
      <circle cx="24" cy="99" r="7.5" fill={c.skin} stroke={outline} />
      <circle cx="96" cy="52" r="7.5" fill={c.skin} stroke={outline} />
      <path d="M38 108 L43 72 Q60 64 77 72 L82 108 Z" fill={c.top} stroke={outline} />
      <rect x="41" y="96" width="38" height="12" fill={c.bottom} />
      <circle cx="60" cy="44" r="24" fill={c.skin} stroke={outline} strokeWidth="1.5" />
      {kind !== "kratos" && kind !== "samus" && kind !== "chief" && kind !== "scorpion" && (
        <path d="M36 42 Q38 18 60 18 Q82 18 84 42 Q72 29 55 30 Q43 31 36 42 Z" fill={c.hair} stroke={outline} />
      )}
      {eyes}
      {kind === "kratos" && (
        <>
          <path d="M44 22 L52 44 L44 58" fill="none" stroke="#dc2626" strokeWidth="7" strokeLinecap="round" />
          <path d="M46 72 L74 96" stroke="#dc2626" strokeWidth="8" strokeLinecap="round" />
          <path d="M44 56 Q60 82 76 56 Q74 74 60 76 Q46 74 44 56 Z" fill="#292524" />
          <path d="M40 40 L54 44 M80 40 L66 44" stroke="#111827" strokeWidth="3" strokeLinecap="round" />
          <polygon points="14,92 26,78 30,104 18,108" fill="#a8a29e" stroke={outline} />
          <polygon points="98,44 110,30 112,56 100,58" fill="#a8a29e" stroke={outline} />
          <path d="M20 84 Q14 96 22 102 M104 38 Q98 50 106 54" fill="none" stroke="#f97316" strokeWidth="4" strokeLinecap="round" />
        </>
      )}
      {kind === "mario" && (
        <>
          <path d="M34 38 Q36 14 60 14 Q84 14 86 38 L34 38 Z" fill="#dc2626" stroke={outline} />
          <ellipse cx="60" cy="40" rx="30" ry="6" fill="#b91c1c" stroke={outline} />
          <circle cx="60" cy="27" r="8" fill="#ffffff" stroke={outline} />
          <path d="M56 22 L56 32 M64 22 L64 32" stroke="#dc2626" strokeWidth="3.4" />
          <ellipse cx="60" cy="52" rx="7" ry="5.5" fill="#f2c9a0" stroke={outline} />
          <path d="M44 58 Q60 66 76 58 Q72 68 60 66 Q48 68 44 58 Z" fill="#4a2c14" />
          <rect x="48" y="74" width="24" height="24" fill="#1d4ed8" />
          <circle cx="52" cy="78" r="3" fill="#facc15" />
          <circle cx="68" cy="78" r="3" fill="#facc15" />
        </>
      )}
      {kind === "link" && (
        <>
          <path d="M34 40 Q40 14 62 16 Q96 20 104 44 Q84 34 76 42 Q50 30 34 40 Z" fill="#16a34a" stroke={outline} />
          <polygon points="37,44 20,38 36,54" fill="#ffd9b3" stroke={outline} />
          <polygon points="83,44 100,38 84,54" fill="#ffd9b3" stroke={outline} />
          <polygon points="96,50 112,16 105,14 90,46" fill="#bae6fd" stroke={outline} />
          <path d="M14 66 L36 66 L36 88 Q36 100 25 105 Q14 100 14 88 Z" fill="#1d4ed8" stroke="#cbd5e1" strokeWidth="3" />
        </>
      )}
      {kind === "megaman" && (
        <>
          <path d="M34 46 Q32 16 60 16 Q88 16 86 46 L74 46 Q76 30 60 30 Q44 30 46 46 Z" fill="#2563eb" stroke={outline} />
          <rect x="53" y="18" width="14" height="18" rx="5" fill="#7dd3fc" stroke={outline} />
          <rect x="88" y="42" width="24" height="17" rx="7" fill="#38bdf8" stroke={outline} />
          <circle cx="112" cy="50" r="5" fill="#bae6fd" />
        </>
      )}
      {(kind === "samus" || kind === "chief") && (
        <>
          <circle cx="60" cy="44" r="25" fill={kind === "samus" ? "#ea580c" : "#4d7c0f"} stroke={outline} strokeWidth="1.5" />
          <rect x="40" y="38" width="40" height="13" rx="6" fill={kind === "samus" ? "#4ade80" : "#f59e0b"} stroke={outline} />
        </>
      )}
      {kind === "crash" && (
        <>
          <polygon points="42,26 34,6 50,18" fill="#f97316" stroke={outline} />
          <polygon points="78,26 86,6 70,18" fill="#f97316" stroke={outline} />
          <path d="M52 20 Q60 4 68 20 Q60 14 52 20 Z" fill="#dc2626" />
          <ellipse cx="60" cy="58" rx="16" ry="10" fill="#fde8c8" />
          <circle cx="60" cy="52" r="5.5" fill="#dc2626" stroke={outline} />
          <rect x="46" y="62" width="28" height="8" rx="3" fill="#ffffff" stroke={outline} />
        </>
      )}
      {kind === "ryu" && (
        <>
          <rect x="35" y="30" width="50" height="10" rx="4" fill="#dc2626" stroke={outline} />
          <path d="M84 34 Q102 40 104 56 Q94 50 86 44 Z" fill="#dc2626" stroke={outline} />
          <rect x="41" y="92" width="38" height="7" fill="#111827" />
        </>
      )}
      {kind === "scorpion" && (
        <>
          <path d="M34 48 Q34 16 60 16 Q86 16 86 48 L76 48 Q74 30 60 30 Q46 30 44 48 Z" fill="#111827" stroke={outline} />
          <path d="M42 52 Q60 44 78 52 L74 68 Q60 74 46 68 Z" fill="#facc15" stroke={outline} />
          <rect x="48" y="74" width="24" height="26" fill="#facc15" />
        </>
      )}
      {kind === "geralt" && (
        <>
          <rect x="34" y="34" width="10" height="38" rx="5" fill="#e7e5e4" stroke={outline} />
          <rect x="76" y="34" width="10" height="38" rx="5" fill="#e7e5e4" stroke={outline} />
          <path d="M46 56 Q60 78 74 56 Q72 70 60 72 Q48 70 46 56 Z" fill="#d6d3d1" />
          <polygon points="88,66 108,24 102,22 84,60" fill="#a8a29e" stroke={outline} />
        </>
      )}
      {kind === "lara" && (
        <>
          <path d="M80 30 Q98 52 92 84 Q84 58 76 44 Z" fill="#4a2c14" stroke={outline} />
          <rect x="6" y="92" width="20" height="6" rx="3" fill="#374151" stroke={outline} />
          <rect x="94" y="44" width="20" height="6" rx="3" fill="#374151" stroke={outline} />
        </>
      )}
      {kind === "dante" && (
        <>
          <rect x="34" y="34" width="10" height="34" rx="5" fill="#e7e5e4" stroke={outline} />
          <rect x="76" y="34" width="10" height="34" rx="5" fill="#e7e5e4" stroke={outline} />
          <polygon points="88,64 110,20 103,18 83,58" fill="#a8a29e" stroke={outline} />
          <rect x="6" y="92" width="20" height="6" rx="3" fill="#d6d3d1" stroke={outline} />
        </>
      )}
      {(kind === "samanosuke" || kind === "samurai") && (
        <>
          <circle cx="60" cy="18" r="8" fill="#111827" stroke={outline} />
          <rect x="40" y="70" width="40" height="9" fill="#d4af37" />
          <polygon points="92,52 112,14 106,12 86,46" fill="#e2e8f0" stroke={outline} />
          {kind === "samanosuke" && (
            <circle cx="24" cy="99" r="10" fill="#d4af37" stroke={outline} />
          )}
        </>
      )}
      {(kind === "snake" || kind === "naruto" || kind === "fighter") && (
        <rect x="35" y="30" width="50" height="10" rx="4" fill={kind === "snake" ? "#2563eb" : kind === "naruto" ? "#1d4ed8" : "#dc2626"} stroke={outline} />
      )}
      {kind === "wander" && (
        <>
          <rect x="34" y="34" width="9" height="30" rx="4" fill="#dc2626" stroke={outline} />
          <rect x="77" y="34" width="9" height="30" rx="4" fill="#dc2626" stroke={outline} />
          <polygon points="90,50 110,18 104,16 85,44" fill="#e2e8f0" stroke={outline} />
        </>
      )}
      {kind === "sora" && (
        <>
          <path d="M38 34 L46 14 L56 30 L64 12 L72 30 L84 16 L82 38 Q60 26 38 34 Z" fill="#92400e" stroke={outline} />
          <rect x="88" y="20" width="7" height="44" rx="3" fill="#cbd5e1" stroke={outline} />
          <circle cx="101" cy="24" r="8" fill="none" stroke="#facc15" strokeWidth="4" />
        </>
      )}
      {(kind === "cloud" || kind === "crono" || kind === "goku") && (
        <path d="M36 40 L42 14 L54 30 L62 10 L70 30 L82 16 L84 42 Q60 26 36 40 Z" fill={kind === "crono" ? "#dc2626" : kind === "cloud" ? "#facc15" : "#111827"} stroke={outline} />
      )}
      {kind === "cloud" && (
        <polygon points="88,58 112,10 104,8 82,52" fill="#cbd5e1" stroke={outline} />
      )}
      {kind === "alucard" && (
        <>
          <rect x="33" y="32" width="10" height="40" rx="5" fill="#e7e5e4" stroke={outline} />
          <rect x="77" y="32" width="10" height="40" rx="5" fill="#e7e5e4" stroke={outline} />
          <path d="M36 70 L24 108 L42 108 L42 76 Z M84 70 L96 108 L78 108 L78 76 Z" fill="#7f1d1d" stroke={outline} />
        </>
      )}
      {kind === "luffy" && (
        <>
          <ellipse cx="60" cy="32" rx="34" ry="9" fill="#fde68a" stroke={outline} />
          <path d="M38 32 Q42 14 60 14 Q78 14 82 32 Z" fill="#fde68a" stroke={outline} />
          <rect x="40" y="26" width="40" height="6" fill="#dc2626" />
        </>
      )}
      {kind === "batman" && (
        <>
          <polygon points="40,34 36,10 52,26" fill="#111827" stroke={outline} />
          <polygon points="80,34 84,10 68,26" fill="#111827" stroke={outline} />
          <path d="M34 40 Q36 18 60 18 Q84 18 86 40 L74 36 L68 46 L60 38 L52 46 L46 36 Z" fill="#111827" stroke={outline} />
          <ellipse cx="60" cy="82" rx="13" ry="8" fill="#facc15" stroke={outline} />
        </>
      )}
      {kind === "spiderman" && (
        <>
          <path d="M38 34 Q60 44 82 34 M40 54 Q60 64 80 54" fill="none" stroke="#7f1d1d" strokeWidth="2.4" />
          <ellipse cx="48" cy="46" rx="7" ry="9" fill="#ffffff" stroke="#111827" strokeWidth="2.4" transform="rotate(-18 48 46)" />
          <ellipse cx="72" cy="46" rx="7" ry="9" fill="#ffffff" stroke="#111827" strokeWidth="2.4" transform="rotate(18 72 46)" />
        </>
      )}
      {kind === "vader" && (
        <>
          <path d="M34 52 Q32 14 60 14 Q88 14 86 52 L94 66 L26 66 Z" fill="#111827" stroke={outline} />
          <polygon points="46,50 74,50 68,66 52,66" fill="#030712" stroke="#374151" />
          <rect x="96" y="16" width="6" height="48" rx="3" fill="#ef4444" />
        </>
      )}
      {kind === "sans" && (
        <>
          <circle cx="50" cy="46" r="5" fill="#111827" />
          <circle cx="70" cy="46" r="5" fill="#111827" />
          <circle cx="70" cy="46" r="2.6" fill="#38bdf8" />
          <path d="M46 60 Q60 66 74 60" fill="none" stroke="#111827" strokeWidth="3" strokeLinecap="round" />
        </>
      )}
      {kind === "hollowknight" && (
        <>
          <path d="M42 30 Q28 6 18 8 Q30 26 36 40 Z M78 30 Q92 6 102 8 Q90 26 84 40 Z" fill="#ffffff" stroke={outline} />
          <ellipse cx="48" cy="48" rx="5" ry="8" fill="#111827" />
          <ellipse cx="72" cy="48" rx="5" ry="8" fill="#111827" />
        </>
      )}
      {kind === "cuphead" && (
        <>
          <path d="M38 34 L82 34 L76 64 Q60 72 44 64 Z" fill="#ffffff" stroke={outline} />
          <path d="M82 40 Q98 44 90 58" fill="none" stroke="#ffffff" strokeWidth="6" />
          <rect x="62" y="8" width="8" height="30" rx="4" fill="#dc2626" stroke={outline} transform="rotate(14 66 22)" />
        </>
      )}
      {kind === "rayman" && (
        <>
          <path d="M42 30 Q60 8 84 24 Q64 22 56 34 Q48 24 42 30 Z" fill="#facc15" stroke={outline} />
          <ellipse cx="60" cy="56" rx="17" ry="11" fill="#ffd9b3" stroke={outline} />
          <circle cx="60" cy="52" r="5" fill="#f2c9a0" stroke={outline} />
        </>
      )}
      {(kind === "ratchet" || kind === "sly" || kind === "banjo" || kind === "agumon" || kind === "dinosaur" || kind === "dragon") && (
        <>
          <polygon points="40,28 30,4 50,18" fill={c.skin} stroke={outline} />
          <polygon points="80,28 90,4 70,18" fill={c.skin} stroke={outline} />
          <ellipse cx="60" cy="58" rx="16" ry="10" fill="#fde8c8" />
          <circle cx="60" cy="52" r="5" fill="#111827" />
          {kind === "dragon" && (
            <>
              <path d="M38 66 Q14 52 10 34 Q30 38 40 52 Z" fill="#f59e0b" stroke={outline} />
              <path d="M82 66 Q106 52 110 34 Q90 38 80 52 Z" fill="#f59e0b" stroke={outline} />
            </>
          )}
          {kind === "sly" && <rect x="35" y="38" width="50" height="13" rx="6" fill="#111827" />}
        </>
      )}
      {kind === "jak" && (
        <>
          <polygon points="38,40 18,30 36,52" fill="#f2c9a0" stroke={outline} />
          <polygon points="82,40 102,30 84,52" fill="#f2c9a0" stroke={outline} />
          <circle cx="88" cy="66" r="11" fill="#f97316" stroke={outline} />
        </>
      )}
      {kind === "doomguy" && (
        <>
          <circle cx="60" cy="44" r="25" fill="#4d7c0f" stroke={outline} strokeWidth="1.5" />
          <rect x="40" y="38" width="40" height="13" rx="6" fill="#f59e0b" stroke={outline} />
        </>
      )}
      {kind === "prince" && (
        <polygon points="92,52 110,22 104,20 86,46" fill="#facc15" stroke={outline} />
      )}
      {kind === "ninja" && (
        <>
          <path d="M34 44 Q36 18 60 18 Q84 18 86 44 L86 54 L34 54 Z" fill="#111827" stroke={outline} />
          <polygon points="90,52 110,20 104,18 84,46" fill="#e2e8f0" stroke={outline} />
        </>
      )}
      {(kind === "pirate" || kind === "cowboy" || kind === "gangster") && (
        <>
          <ellipse cx="60" cy="34" rx="36" ry="9" fill={kind === "pirate" ? "#111827" : kind === "cowboy" ? "#92400e" : "#1f2937"} stroke={outline} />
          <path d="M40 34 Q44 14 60 14 Q76 14 80 34 Z" fill={kind === "pirate" ? "#111827" : kind === "cowboy" ? "#92400e" : "#1f2937"} stroke={outline} />
          {kind === "pirate" && <circle cx="60" cy="24" r="6" fill="#ffffff" />}
          {kind === "pirate" && <circle cx="70" cy="46" r="7" fill="#111827" />}
        </>
      )}
      {kind === "soldier" && (
        <path d="M34 40 Q36 16 60 16 Q84 16 86 40 L92 44 L28 44 Z" fill="#4d7c0f" stroke={outline} />
      )}
      {kind === "mage" && (
        <>
          <polygon points="60,2 84,40 36,40" fill="#6d28d9" stroke={outline} />
          <ellipse cx="60" cy="42" rx="36" ry="8" fill="#5b21b6" stroke={outline} />
          <path d="M46 58 Q60 88 74 58 Q72 78 60 80 Q48 78 46 58 Z" fill="#e7e5e4" />
        </>
      )}
      {kind === "vampire" && (
        <>
          <path d="M36 66 L22 108 L42 108 L42 74 Z M84 66 L98 108 L78 108 L78 74 Z" fill="#7f1d1d" stroke={outline} />
          <polygon points="50,58 54,58 52,66" fill="#ffffff" />
          <polygon points="66,58 70,58 68,66" fill="#ffffff" />
        </>
      )}
      {kind === "viking" && (
        <>
          <path d="M36 38 Q38 16 60 16 Q82 16 84 38 L36 38 Z" fill="#9ca3af" stroke={outline} />
          <path d="M38 28 Q20 24 16 8 Q30 14 40 20 Z M82 28 Q100 24 104 8 Q90 14 80 20 Z" fill="#fde8c8" stroke={outline} />
          <path d="M46 56 Q60 80 74 56 Q72 72 60 74 Q48 72 46 56 Z" fill="#b45309" />
        </>
      )}
      {kind === "astronaut" && (
        <circle cx="60" cy="44" r="28" fill="#bae6fd" opacity="0.45" stroke="#e2e8f0" strokeWidth="3" />
      )}
      {kind === "robot" && (
        <>
          <rect x="36" y="20" width="48" height="44" rx="8" fill="#cbd5e1" stroke={outline} />
          <line x1="60" y1="20" x2="60" y2="8" stroke="#64748b" strokeWidth="4" />
          <circle cx="60" cy="7" r="5" fill="#38bdf8" stroke={outline} />
          <circle cx="50" cy="42" r="5" fill="#0ea5e9" />
          <circle cx="70" cy="42" r="5" fill="#0ea5e9" />
        </>
      )}
      {kind === "footballer" && (
        <>
          <circle cx="96" cy="98" r="13" fill="#ffffff" stroke={outline} />
          <polygon points="96,90 103,96 100,105 92,105 89,96" fill="#111827" />
        </>
      )}
      {kind === "skater" && (
        <>
          <path d="M34 38 Q36 16 60 16 Q84 16 86 38 L34 38 Z" fill="#dc2626" stroke={outline} />
          <ellipse cx="60" cy="40" rx="30" ry="6" fill="#b91c1c" stroke={outline} />
          <rect x="24" y="106" width="72" height="7" rx="3.5" fill="#f59e0b" stroke={outline} transform="rotate(-4 60 109)" />
        </>
      )}
    </g>
  );
}

function MascotArt({ kind }: { kind: MascotKind }) {
  const outline = "rgb(0 0 0 / 0.28)";
  const franchise: MascotKind[] = [
    "kratos", "samanosuke", "mario", "sonic", "link", "pikachu", "kirby",
    "megaman", "samus", "crash", "spyro", "pacman", "creeper", "ryu",
    "scorpion", "geralt", "lara", "chief", "dante", "slime", "snake",
    "wander", "sora", "cloud", "crono", "alucard", "agumon", "goku",
    "luffy", "naruto", "batman", "spiderman", "vader", "sans",
    "hollowknight", "cuphead", "rayman", "ratchet", "sly", "jak", "banjo",
    "doomguy", "prince", "samurai", "ninja", "pirate", "cowboy", "soldier",
    "gangster", "mage", "vampire", "viking", "astronaut", "robot",
    "dinosaur", "dragon", "fighter", "footballer", "skater",
  ];
  if (franchise.includes(kind)) return <FranchiseMascotArt kind={kind} />;
  switch (kind) {
    case "crystal":
      return (
        <>
          <circle cx="60" cy="56" r="40" fill="#818cf8" opacity="0.22" />
          <g className="mascot-float">
            <polygon points="34,52 45,66 41,94 26,94 24,68" fill="#a5b4fc" stroke={outline} />
            <polygon points="86,52 96,68 94,94 79,94 75,66" fill="#818cf8" stroke={outline} />
            <polygon points="60,12 79,42 70,94 50,94 41,42" fill="#7dd3fc" stroke={outline} strokeWidth="1.5" />
            <polygon points="60,12 79,42 60,54 41,42" fill="#e0f2fe" opacity="0.9" />
            <polygon points="60,54 70,94 50,94" fill="#0284c7" opacity="0.55" />
            <line x1="60" y1="54" x2="60" y2="94" stroke="#e0f2fe" strokeWidth="2" opacity="0.8" />
            <ellipse cx="60" cy="97" rx="30" ry="7" fill="#312e81" />
            <circle cx="42" cy="95" r="5" fill="#4338ca" />
            <circle cx="78" cy="95" r="6" fill="#3730a3" />
          </g>
          <MascotSparkle x={22} y={30} />
          <MascotSparkle x={98} y={24} delay="0.5s" />
          <MascotSparkle x={90} y={58} delay="1s" color="#bae6fd" />
        </>
      );
    case "zombie":
      return (
        <g className="mascot-sway">
          <rect x="6" y="64" width="36" height="13" rx="6.5" fill="#65a30d" transform="rotate(-16 42 70)" />
          <circle cx="11" cy="59" r="8.5" fill="#84cc16" stroke={outline} />
          <rect x="78" y="64" width="36" height="13" rx="6.5" fill="#65a30d" transform="rotate(16 78 70)" />
          <circle cx="109" cy="59" r="8.5" fill="#84cc16" stroke={outline} />
          <path d="M38 108 L42 76 Q60 67 78 76 L82 108 Z" fill="#4d7c0f" stroke={outline} />
          <path d="M50 72 L60 84 L70 72 L64 69 L60 75 L56 69 Z" fill="#365314" />
          <circle cx="34" cy="48" r="6" fill="#8fbf6f" stroke={outline} />
          <circle cx="86" cy="48" r="6" fill="#8fbf6f" stroke={outline} />
          <circle cx="60" cy="46" r="27" fill="#9ccb7a" stroke={outline} strokeWidth="1.5" />
          <path
            d="M34 44 Q31 18 52 20 L47 29 L60 15 L64 28 L77 18 Q89 28 86 45 Q78 32 67 34 Q52 30 42 37 Q36 40 34 44 Z"
            fill="#1a2e05"
          />
          <circle cx="50" cy="49" r="5" fill="#f8fafc" />
          <circle cx="51.5" cy="50" r="2.2" fill="#111827" />
          <circle cx="71" cy="49" r="4" fill="#f8fafc" />
          <circle cx="69.5" cy="50.5" r="1.8" fill="#b91c1c" />
          <path d="M41 41 L55 44 M79 41 L66 44" stroke="#1a2e05" strokeWidth="3" strokeLinecap="round" />
          <path d="M48 63 L54 58 L58 64 L64 58 L70 63" fill="none" stroke="#1a2e05" strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M76 58 L82 64 M82 58 L76 64" stroke="#365314" strokeWidth="1.8" strokeLinecap="round" />
          <ellipse cx="94" cy="100" rx="5" ry="10" fill="#22c55e" transform="rotate(24 94 100)" />
          <ellipse cx="102" cy="102" rx="4.5" ry="9" fill="#16a34a" transform="rotate(48 102 102)" />
        </g>
      );
    case "eagle":
      return (
        <g className="mascot-bob">
          <g className="mascot-wing-l">
            <path d="M54 60 Q18 34 5 12 Q27 11 41 24 Q30 23 23 17 Q45 34 56 48 Z" fill="#7c4a21" stroke={outline} />
            <path d="M48 52 Q28 36 16 22" fill="none" stroke="#5b3413" strokeWidth="2.5" strokeLinecap="round" />
          </g>
          <g className="mascot-wing-r">
            <path d="M66 60 Q102 34 115 12 Q93 11 79 24 Q90 23 97 17 Q75 34 64 48 Z" fill="#7c4a21" stroke={outline} />
            <path d="M72 52 Q92 36 104 22" fill="none" stroke="#5b3413" strokeWidth="2.5" strokeLinecap="round" />
          </g>
          <polygon points="48,86 72,86 79,107 60,100 41,107" fill="#f5f0e6" stroke={outline} />
          <ellipse cx="60" cy="66" rx="17" ry="27" fill="#8a5a2b" stroke={outline} />
          <ellipse cx="60" cy="73" rx="11" ry="18" fill="#a9743f" />
          <path d="M52 64 Q60 70 68 64 M52 76 Q60 82 68 76" fill="none" stroke="#7c4a21" strokeWidth="2" strokeLinecap="round" />
          <circle cx="60" cy="37" r="15.5" fill="#f8f4ea" stroke={outline} />
          <polygon points="51,41 69,41 60,55" fill="#f59e0b" stroke={outline} />
          <circle cx="53.5" cy="36" r="2.7" fill="#111827" />
          <circle cx="66.5" cy="36" r="2.7" fill="#111827" />
          <path d="M47 30 L57 33 M73 30 L63 33" stroke="#7c4a21" strokeWidth="2.6" strokeLinecap="round" />
          <path d="M48 96 Q44 103 39 102 M52 97 Q50 104 45 104 M72 96 Q76 103 81 102 M68 97 Q70 104 75 104" fill="none" stroke="#f59e0b" strokeWidth="3" strokeLinecap="round" />
        </g>
      );
    case "dog":
      return (
        <g className="mascot-bob">
          <g className="mascot-tail">
            <path d="M84 86 Q109 82 107 57 Q99 72 84 73 Z" fill="#d9e8c9" stroke={outline} />
            <circle cx="106" cy="59" r="6" fill="#7fae5a" />
          </g>
          <ellipse cx="56" cy="85" rx="29" ry="24" fill="#eef3e4" stroke={outline} />
          <ellipse cx="52" cy="90" rx="16" ry="15" fill="#ffffff" opacity="0.75" />
          <rect x="39" y="84" width="11" height="22" rx="5.5" fill="#e2ecd2" stroke={outline} />
          <rect x="62" y="84" width="11" height="22" rx="5.5" fill="#e2ecd2" stroke={outline} />
          <ellipse cx="44" cy="106" rx="8" ry="4.5" fill="#ffffff" stroke={outline} />
          <ellipse cx="68" cy="106" rx="8" ry="4.5" fill="#ffffff" stroke={outline} />
          <path d="M35 29 Q20 44 29 68 Q42 59 42 39 Z" fill="#7fae5a" stroke={outline} />
          <path d="M77 29 Q92 44 83 68 Q70 59 70 39 Z" fill="#7fae5a" stroke={outline} />
          <circle cx="56" cy="44" r="24" fill="#f4f7ec" stroke={outline} strokeWidth="1.5" />
          <path d="M44 25 Q52 14 58 23 Q63 13 69 24 Q58 19 44 25 Z" fill="#7fae5a" />
          <ellipse cx="56" cy="55" rx="12.5" ry="9.5" fill="#ffffff" />
          <ellipse cx="56" cy="50" rx="5.5" ry="3.8" fill="#1f2937" />
          <path d="M51 58 Q56 72 63 58 Q56 62 51 58 Z" fill="#f472b6" stroke={outline} />
          <circle cx="46" cy="42" r="3.2" fill="#111827" />
          <circle cx="66" cy="42" r="3.2" fill="#111827" />
          <circle cx="47.2" cy="40.8" r="1.1" fill="#ffffff" />
          <circle cx="67.2" cy="40.8" r="1.1" fill="#ffffff" />
          <path d="M40 64 Q56 73 72 64 L72 70 Q56 79 40 70 Z" fill="#92400e" />
          <circle cx="56" cy="73" r="4.5" fill="#fbbf24" stroke={outline} />
        </g>
      );
    case "lion":
      return (
        <g className="mascot-bob">
          <g className="mascot-mane">
            {Array.from({ length: 12 }, (_, i) => {
              const angle = (i / 12) * Math.PI * 2;
              return (
                <circle
                  key={i}
                  cx={60 + Math.cos(angle) * 33}
                  cy={56 + Math.sin(angle) * 33}
                  r="12"
                  fill={i % 2 ? "#d97706" : "#b45309"}
                />
              );
            })}
            <circle cx="60" cy="56" r="35" fill="#c2620a" />
          </g>
          <circle cx="39" cy="33" r="9" fill="#d97706" stroke={outline} />
          <circle cx="81" cy="33" r="9" fill="#d97706" stroke={outline} />
          <circle cx="39" cy="33" r="4.5" fill="#f9a8d4" />
          <circle cx="81" cy="33" r="4.5" fill="#f9a8d4" />
          <circle cx="60" cy="58" r="25" fill="#f2c078" stroke={outline} strokeWidth="1.5" />
          <ellipse cx="60" cy="69" rx="13" ry="9" fill="#fde8c8" />
          <polygon points="53,63 67,63 60,70" fill="#9a3412" />
          <path d="M60 70 L60 74 M60 74 Q54 78 50 74 M60 74 Q66 78 70 74" fill="none" stroke="#7c2d12" strokeWidth="2" strokeLinecap="round" />
          <circle cx="50" cy="54" r="3.3" fill="#111827" />
          <circle cx="70" cy="54" r="3.3" fill="#111827" />
          <circle cx="51.2" cy="52.8" r="1.1" fill="#ffffff" />
          <circle cx="71.2" cy="52.8" r="1.1" fill="#ffffff" />
          <path d="M38 64 L28 61 M38 69 L28 70 M82 64 L92 61 M82 69 L92 70" stroke="#fff7ed" strokeWidth="1.8" strokeLinecap="round" />
          <ellipse cx="42" cy="103" rx="12" ry="7" fill="#f2c078" stroke={outline} />
          <ellipse cx="78" cy="103" rx="12" ry="7" fill="#f2c078" stroke={outline} />
          <path d="M38 99 L38 105 M46 99 L46 105 M74 99 L74 105 M82 99 L82 105" stroke="#b45309" strokeWidth="1.8" strokeLinecap="round" />
        </g>
      );
    case "vault":
      return (
        <g className="mascot-bob">
          <path d="M44 74 Q30 80 27 94" fill="none" stroke="#1e40af" strokeWidth="13" strokeLinecap="round" />
          <circle cx="27" cy="97" r="7.5" fill="#ffd9b3" stroke={outline} />
          <path d="M39 108 L43 73 Q60 65 77 73 L81 108 Z" fill="#1d4ed8" stroke={outline} />
          <path d="M52 69 L60 82 L68 69 L63 66 L60 72 L57 66 Z" fill="#facc15" />
          <line x1="60" y1="82" x2="60" y2="108" stroke="#facc15" strokeWidth="3" />
          <rect x="41" y="98" width="38" height="6" fill="#172554" />
          <rect x="55" y="98" width="10" height="6" fill="#facc15" />
          <g className="mascot-arm">
            <path d="M76 76 Q92 68 94 52" fill="none" stroke="#1d4ed8" strokeWidth="13" strokeLinecap="round" />
            <rect x="91" y="29" width="6.5" height="14" rx="3.2" fill="#ffd9b3" stroke={outline} />
            <circle cx="95" cy="46" r="8.5" fill="#ffd9b3" stroke={outline} />
            <path d="M89 42 Q95 46 101 42" fill="none" stroke={outline} strokeWidth="1.6" />
          </g>
          <circle cx="60" cy="44" r="24" fill="#ffd9b3" stroke={outline} strokeWidth="1.5" />
          <path d="M36 43 Q33 17 60 17 Q85 17 84 41 Q73 28 57 30 Q43 32 36 43 Z" fill="#facc15" stroke={outline} />
          <circle cx="77" cy="29" r="6" fill="#facc15" />
          <path d="M43 46 Q48 42 53 46" fill="none" stroke="#111827" strokeWidth="2.6" strokeLinecap="round" />
          <circle cx="69" cy="45" r="3" fill="#111827" />
          <path d="M47 54 Q60 67 73 54 Q60 60 47 54 Z" fill="#ffffff" stroke={outline} />
          <circle cx="43" cy="55" r="4" fill="#fda4af" opacity="0.8" />
          <circle cx="77" cy="55" r="4" fill="#fda4af" opacity="0.8" />
        </g>
      );
    case "agent":
      return (
        <g className="mascot-sway">
          <path d="M43 76 Q30 82 25 90" fill="none" stroke="#111827" strokeWidth="13" strokeLinecap="round" />
          <rect x="4" y="84" width="22" height="6.5" rx="3" fill="#d4af37" stroke={outline} />
          <rect x="19" y="90" width="5.5" height="11" rx="2" fill="#b45309" transform="rotate(14 22 95)" />
          <circle cx="25" cy="92" r="7" fill="#f2c9a0" stroke={outline} />
          <path d="M38 108 L42 74 Q60 66 78 74 L82 108 Z" fill="#111827" stroke={outline} />
          <polygon points="51,71 69,71 60,94" fill="#f8fafc" />
          <polygon points="60,75 48,69 48,81" fill="#b91c1c" />
          <polygon points="60,75 72,69 72,81" fill="#991b1b" />
          <circle cx="60" cy="75" r="3.2" fill="#7f1d1d" />
          <polygon points="70,88 79,86 78,93 71,94" fill="#fbbf24" />
          <g className="mascot-arm">
            <path d="M77 76 Q93 68 95 52" fill="none" stroke="#111827" strokeWidth="13" strokeLinecap="round" />
            <circle cx="96" cy="45" r="8" fill="#f2c9a0" stroke={outline} />
            <path d="M90 39 L88 31 M96 38 L96 29 M102 39 L105 31" stroke="#f2c9a0" strokeWidth="4.5" strokeLinecap="round" />
          </g>
          <circle cx="60" cy="44" r="23.5" fill="#f2c9a0" stroke={outline} strokeWidth="1.5" />
          <path d="M37 41 Q39 18 60 18 Q81 18 83 41 Q71 29 54 30 Q43 31 37 41 Z" fill="#1f2937" />
          <rect x="39" y="41" width="18" height="12" rx="4.5" fill="#030712" />
          <rect x="63" y="41" width="18" height="12" rx="4.5" fill="#030712" />
          <line x1="57" y1="45" x2="63" y2="45" stroke="#030712" strokeWidth="3" />
          <path d="M43 50 L50 43 M67 50 L74 43" stroke="#ffffff" strokeWidth="2.2" opacity="0.55" strokeLinecap="round" />
          <path d="M51 63 Q61 68 70 61" fill="none" stroke="#7c2d12" strokeWidth="2.6" strokeLinecap="round" />
        </g>
      );
    case "ghost":
      return (
        <>
          <g className="mascot-float">
            <ellipse cx="29" cy="66" rx="9" ry="14" fill="#e2e8f0" transform="rotate(28 29 66)" />
            <ellipse cx="91" cy="66" rx="9" ry="14" fill="#e2e8f0" transform="rotate(-28 91 66)" />
            <path d="M34 104 L34 53 Q34 23 60 23 Q86 23 86 53 L86 104 L74 94 L63 104 L52 94 L42 104 Z" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="2" />
            <path d="M50 27 Q56 15 63 25 Q58 21 50 27 Z" fill="#e2e8f0" />
            <ellipse cx="50" cy="52" rx="4" ry="6.5" fill="#111827" />
            <ellipse cx="70" cy="52" rx="4" ry="6.5" fill="#111827" />
            <ellipse cx="60" cy="65" rx="4.5" ry="5.5" fill="#334155" />
            <circle cx="42" cy="62" r="4.5" fill="#fda4af" opacity="0.85" />
            <circle cx="78" cy="62" r="4.5" fill="#fda4af" opacity="0.85" />
          </g>
          <MascotSparkle x={20} y={30} color="#bae6fd" />
          <MascotSparkle x={100} y={38} delay="0.6s" color="#bae6fd" />
        </>
      );
    case "knight":
      return (
        <g className="mascot-bob">
          <path d="M60 24 Q78 6 96 12 Q82 20 76 32 Q68 24 60 24 Z" fill="#dc2626" stroke={outline} />
          <path d="M42 78 Q30 84 28 94" fill="none" stroke="#94a3b8" strokeWidth="12" strokeLinecap="round" />
          <path d="M40 108 L44 72 L76 72 L80 108 Z" fill="#94a3b8" stroke={outline} />
          <path d="M52 80 L68 80 L68 92 Q60 99 52 92 Z" fill="#fbbf24" stroke={outline} />
          <path d="M17 64 L43 64 L43 88 Q43 102 30 108 Q17 102 17 88 Z" fill="#b91c1c" stroke="#fbbf24" strokeWidth="3.5" />
          <path d="M30 68 L30 102 M21 80 L39 80" stroke="#f8fafc" strokeWidth="5" />
          <g className="mascot-arm">
            <path d="M77 78 Q90 74 94 64" fill="none" stroke="#94a3b8" strokeWidth="12" strokeLinecap="round" />
            <polygon points="96,62 112,24 105,22 90,58" fill="#e2e8f0" stroke={outline} />
            <rect x="86" y="58" width="16" height="5" rx="2.5" fill="#fbbf24" transform="rotate(-38 94 60)" />
            <circle cx="94" cy="64" r="6.5" fill="#cbd5e1" stroke={outline} />
          </g>
          <path d="M36 60 Q36 25 60 25 Q84 25 84 60 L84 68 L36 68 Z" fill="#cbd5e1" stroke="#64748b" strokeWidth="2" />
          <rect x="43" y="49" width="34" height="9" rx="4.5" fill="#111827" />
          <path d="M50 51 L50 56 M60 51 L60 56 M70 51 L70 56" stroke="#475569" strokeWidth="2.4" />
          <rect x="57" y="58" width="6" height="10" fill="#94a3b8" />
          <circle cx="60" cy="33" r="4" fill="#fbbf24" stroke={outline} />
        </g>
      );
    case "car":
      return (
        <>
          <path d="M4 58 L20 58 M2 72 L18 72 M6 86 L18 86" stroke="#ffffff" strokeWidth="3.5" strokeLinecap="round" opacity="0.65" />
          <g className="mascot-bob">
            <rect x="8" y="44" width="22" height="6" rx="3" fill="#1f2937" transform="rotate(-12 19 47)" />
            <path d="M12 86 L15 67 Q16 59 30 57 L45 41 Q49 36 59 36 L76 36 Q87 36 93 50 L104 58 Q112 62 110 86 L99 86 A13 13 0 0 0 73 86 L49 86 A13 13 0 0 0 23 86 Z" fill="#dc2626" stroke={outline} strokeWidth="1.5" />
            <path d="M48 54 L57 42 L66 42 L66 54 Z M71 42 L77 42 Q84 42 88 54 L71 54 Z" fill="#bae6fd" stroke={outline} />
            <path d="M16 70 L108 70" stroke="#fbbf24" strokeWidth="5" />
            <circle cx="103" cy="63" r="4.5" fill="#fde68a" stroke={outline} />
            <circle cx="36" cy="86" r="13.5" fill="#111827" stroke={outline} />
            <circle cx="86" cy="86" r="13.5" fill="#111827" stroke={outline} />
            <g className="mascot-wheel">
              <circle cx="36" cy="86" r="6.5" fill="#e5e7eb" />
              <path d="M36 80 L36 92 M30 86 L42 86" stroke="#6b7280" strokeWidth="2.4" />
            </g>
            <g className="mascot-wheel">
              <circle cx="86" cy="86" r="6.5" fill="#e5e7eb" />
              <path d="M86 80 L86 92 M80 86 L92 86" stroke="#6b7280" strokeWidth="2.4" />
            </g>
          </g>
        </>
      );
    case "rocket":
      return (
        <>
          <g className="mascot-float">
            <g className="mascot-flame">
              <path d="M50 90 Q60 118 70 90 Q60 97 50 90 Z" fill="#f97316" />
              <path d="M55 91 Q60 106 65 91 Q60 95 55 91 Z" fill="#fde047" />
            </g>
            <path d="M44 68 Q28 78 27 96 L45 88 Z" fill="#dc2626" stroke={outline} />
            <path d="M76 68 Q92 78 93 96 L75 88 Z" fill="#dc2626" stroke={outline} />
            <path d="M60 8 Q81 33 79 80 L41 80 Q39 33 60 8 Z" fill="#f1f5f9" stroke={outline} strokeWidth="1.5" />
            <path d="M60 8 Q70 20 75 34 L45 34 Q50 20 60 8 Z" fill="#dc2626" />
            <circle cx="60" cy="52" r="11.5" fill="#38bdf8" stroke="#64748b" strokeWidth="3.5" />
            <circle cx="56" cy="48" r="3.5" fill="#e0f2fe" />
            <rect x="41" y="80" width="38" height="8" rx="3" fill="#94a3b8" stroke={outline} />
          </g>
          <MascotSparkle x={20} y={28} color="#bae6fd" />
          <MascotSparkle x={101} y={44} delay="0.5s" />
          <MascotSparkle x={94} y={14} delay="1s" color="#fda4af" />
        </>
      );
    default:
      return (
        <>
          <g className="mascot-bob">
            <ellipse cx="44" cy="104" rx="10" ry="5.5" fill="#312e81" />
            <ellipse cx="76" cy="104" rx="10" ry="5.5" fill="#312e81" />
            <path
              d="M30 44 Q14 44 12 64 L16 90 Q18 103 31 99 L45 86 L75 86 L89 99 Q102 103 104 90 L108 64 Q106 44 90 44 Z"
              fill="#6d28d9"
              stroke={outline}
              strokeWidth="1.5"
            />
            <path d="M30 52 Q60 43 90 52" fill="none" stroke="#c4b5fd" strokeWidth="4" strokeLinecap="round" opacity="0.8" />
            <path d="M33 60 L33 78 M24 69 L42 69" stroke="#1e1b4b" strokeWidth="7" strokeLinecap="round" />
            <circle cx="84" cy="61" r="5" fill="#facc15" stroke={outline} />
            <circle cx="94" cy="70" r="5" fill="#22d3ee" stroke={outline} />
            <circle cx="84" cy="79" r="5" fill="#fb7185" stroke={outline} />
            <circle cx="74" cy="70" r="5" fill="#a3e635" stroke={outline} />
            <circle cx="53" cy="64" r="5.5" fill="#ffffff" />
            <circle cx="67" cy="64" r="5.5" fill="#ffffff" />
            <circle cx="54.5" cy="65" r="2.6" fill="#111827" />
            <circle cx="68.5" cy="65" r="2.6" fill="#111827" />
            <path d="M53 76 Q60 82 67 76" fill="none" stroke="#ffffff" strokeWidth="2.8" strokeLinecap="round" />
          </g>
          <MascotSparkle x={18} y={28} />
          <MascotSparkle x={102} y={26} delay="0.6s" color="#f9a8d4" />
        </>
      );
  }
}

type MascotSpec = NonNullable<Game["mascotSpec"]>;

/**
 * Reserva em SVG do bonequinho sob medida (quando o WebGL falha) e
 * prévia dele no formulário: chibi nas cores que a IA escolheu pro
 * personagem daquele jogo, com chapéu/cabelo/item simplificados.
 */
function MascotSpecArt({ spec }: { spec: MascotSpec }) {
  const outline = "rgb(0 0 0 / 0.28)";
  if (spec.cutoutDataUrl) {
    return (
      <g className="mascot-float">
        <image
          href={spec.cutoutDataUrl}
          x="16"
          y="14"
          width="88"
          height="88"
          preserveAspectRatio="xMidYMid meet"
        />
        <MascotSparkle x={18} y={24} color={spec.accentColor} />
        <MascotSparkle x={102} y={24} delay="0.6s" color={spec.bodyColor} />
      </g>
    );
  }
  const eyes = (
    <>
      <circle cx="50" cy="46" r="3.2" fill="#111827" />
      <circle cx="70" cy="46" r="3.2" fill="#111827" />
      <circle cx="51.2" cy="44.8" r="1.1" fill="#ffffff" />
      <circle cx="71.2" cy="44.8" r="1.1" fill="#ffffff" />
    </>
  );
  if (spec.archetype === "veiculo") {
    return (
      <g className="mascot-bob">
        <path d="M18 84 L26 62 Q60 52 94 62 L102 84 L96 94 L24 94 Z" fill={spec.bodyColor} stroke={outline} strokeWidth="1.5" />
        <path d="M38 62 Q44 44 60 44 Q76 44 82 62 Z" fill="#bae6fd" stroke={outline} />
        <rect x="22" y="80" width="76" height="8" fill={spec.accentColor} />
        <circle cx="36" cy="96" r="11" fill="#111827" stroke={outline} />
        <circle cx="84" cy="96" r="11" fill="#111827" stroke={outline} />
        <circle cx="36" cy="96" r="5" fill="#e5e7eb" />
        <circle cx="84" cy="96" r="5" fill="#e5e7eb" />
        {eyes}
      </g>
    );
  }
  if (spec.archetype === "objeto") {
    const c1 = spec.bodyColor;
    const c2 = spec.accentColor;
    const c3 = spec.secondaryColor || spec.skinColor || "#fde68a";
    const shape = spec.objectShape || "cristal";
    return (
      <g className="mascot-float">
        {shape === "fogueira" ? (
          <>
            <ellipse cx="60" cy="96" rx="30" ry="10" fill="#6b7280" stroke={outline} />
            <path d="M60 28 Q84 62 76 92 Q60 100 44 92 Q36 62 60 28 Z" fill={c1} stroke={outline} />
            <path d="M60 48 Q72 68 68 88 Q60 94 52 88 Q48 68 60 48 Z" fill={c2} />
            <rect x="57" y="14" width="6" height="68" rx="2" fill="#cbd5e1" stroke={outline} transform="rotate(-10 60 48)" />
            <rect x="44" y="34" width="26" height="6" rx="2" fill="#94a3b8" stroke={outline} transform="rotate(-10 57 37)" />
          </>
        ) : shape === "espada-pedestal" ? (
          <>
            <polygon points="34,102 42,74 78,74 86,102" fill="#64748b" stroke={outline} />
            <rect x="55" y="16" width="10" height="62" rx="2" fill="#e2e8f0" stroke={outline} />
            <rect x="40" y="36" width="40" height="8" rx="3" fill={c1} stroke={outline} />
            <circle cx="60" cy="40" r="5" fill={c2} />
          </>
        ) : shape === "esfera" ? (
          <>
            <circle cx="60" cy="60" r="32" fill={c1} stroke={outline} strokeWidth="1.5" />
            <path d="M28 60 A32 32 0 0 0 92 60 Z" fill={c2} stroke={outline} />
            <rect x="27" y="55" width="66" height="10" fill="#111827" />
            <circle cx="60" cy="60" r="10" fill="#111827" />
            <circle cx="60" cy="60" r="6" fill={c3} />
          </>
        ) : shape === "cubo" ? (
          <>
            <rect x="30" y="30" width="60" height="60" rx="8" fill={c1} stroke={outline} strokeWidth="1.5" />
            <rect x="30" y="54" width="60" height="12" fill={c2} />
            <rect x="54" y="30" width="12" height="60" fill={c2} />
            <circle cx="60" cy="60" r="10" fill={c3} stroke={outline} />
          </>
        ) : shape === "pocao" ? (
          <>
            <rect x="50" y="16" width="20" height="14" rx="3" fill="#b45309" stroke={outline} />
            <rect x="48" y="28" width="24" height="16" rx="3" fill="#cbd5e1" stroke={outline} />
            <circle cx="60" cy="70" r="28" fill={c1} stroke="#e0f2fe" strokeWidth="4" />
            <rect x="44" y="64" width="32" height="12" rx="4" fill={c2} />
          </>
        ) : shape === "bau" ? (
          <>
            <rect x="26" y="48" width="68" height="44" rx="6" fill={c1} stroke={outline} />
            <path d="M26 52 Q60 24 94 52 Z" fill={c1} stroke={outline} />
            <rect x="26" y="50" width="68" height="8" fill={c2} />
            <rect x="52" y="48" width="16" height="18" rx="3" fill={c2} stroke={outline} />
          </>
        ) : shape === "estrela" ? (
          <polygon
            points="60,16 71,44 100,46 77,65 85,94 60,78 35,94 43,65 20,46 49,44"
            fill={c1}
            stroke={outline}
            strokeWidth="1.5"
          />
        ) : shape === "planta" ? (
          <>
            <polygon points="44,98 48,74 72,74 76,98" fill={c3} stroke={outline} />
            <rect x="56" y="48" width="8" height="30" fill={c1} />
            <ellipse cx="42" cy="62" rx="14" ry="7" fill={c1} transform="rotate(-25 42 62)" />
            <ellipse cx="78" cy="62" rx="14" ry="7" fill={c1} transform="rotate(25 78 62)" />
            <ellipse cx="60" cy="40" rx="24" ry="18" fill={c2} stroke={outline} />
            <circle cx="50" cy="36" r="5" fill="#ffffff" />
            <circle cx="70" cy="40" r="4" fill="#ffffff" />
          </>
        ) : shape === "nave" ? (
          <>
            <polygon points="60,14 78,76 42,76" fill={c1} stroke={outline} />
            <polygon points="44,54 22,80 44,74" fill={c2} stroke={outline} />
            <polygon points="76,54 98,80 76,74" fill={c2} stroke={outline} />
            <circle cx="60" cy="46" r="9" fill="#7dd3fc" stroke={outline} />
            <polygon points="52,78 68,78 60,104" fill="#f97316" />
          </>
        ) : shape === "emblema-octogono" ? (
          <>
            {Array.from({ length: 8 }).map((_, i) => {
              const a1 = (i * Math.PI) / 4 - Math.PI / 8;
              const a2 = ((i + 1) * Math.PI) / 4 - Math.PI / 8;
              const r = 38;
              const x1 = 60 + Math.cos(a1) * r;
              const y1 = 60 + Math.sin(a1) * r;
              const x2 = 60 + Math.cos(a2) * r;
              const y2 = 60 + Math.sin(a2) * r;
              return (
                <polygon
                  key={i}
                  points={`60,60 ${x1.toFixed(1)},${y1.toFixed(1)} ${x2.toFixed(1)},${y2.toFixed(1)}`}
                  fill={i % 2 === 0 ? c1 : c2}
                  stroke="#111827"
                  strokeWidth="1.6"
                />
              );
            })}
            <circle cx="60" cy="60" r="6" fill="#111827" />
          </>
        ) : shape === "triforce" ? (
          <>
            <polygon points="60,18 78,52 42,52" fill={c1} stroke={outline} strokeWidth="1.5" />
            <polygon points="41,54 59,88 23,88" fill={c1} stroke={outline} strokeWidth="1.5" />
            <polygon points="79,54 97,88 61,88" fill={c1} stroke={outline} strokeWidth="1.5" />
          </>
        ) : shape === "coracao" ? (
          <path
            d="M60 94 C26 70 20 44 36 30 C48 20 58 28 60 36 C62 28 72 20 84 30 C100 44 94 70 60 94 Z"
            fill={c1}
            stroke={outline}
            strokeWidth="1.5"
          />
        ) : shape === "escudo" ? (
          <>
            <path
              d="M28 24 L92 24 L92 60 Q92 86 60 100 Q28 86 28 60 Z"
              fill={c1}
              stroke={c2}
              strokeWidth="4"
            />
            <polygon points="60,36 74,56 60,76 46,56" fill={c3} stroke={outline} />
          </>
        ) : shape === "livro" ? (
          <>
            <polygon points="20,44 60,54 60,92 20,82" fill={c1} stroke={outline} />
            <polygon points="100,44 60,54 60,92 100,82" fill={c1} stroke={outline} />
            <polygon points="25,40 60,50 60,84 25,74" fill="#fef3c7" stroke={outline} />
            <polygon points="95,40 60,50 60,84 95,74" fill="#fef3c7" stroke={outline} />
            <polygon points="60,14 70,28 60,42 50,28" fill={c2} stroke={outline} />
          </>
        ) : (
          <>
            <polygon points="60,14 82,48 68,94 52,94 38,48" fill={c1} stroke={outline} strokeWidth="1.5" />
            <polygon points="60,14 82,48 60,58 38,48" fill={c2} opacity="0.65" />
          </>
        )}
        {spec.cuteFace === true && (
          <>
            <circle cx="51" cy="56" r="3" fill="#111827" />
            <circle cx="69" cy="56" r="3" fill="#111827" />
            <circle cx="44" cy="63" r="4" fill="#fda4af" opacity="0.85" />
            <circle cx="76" cy="63" r="4" fill="#fda4af" opacity="0.85" />
          </>
        )}
        <MascotSparkle x={20} y={26} color={c3} />
        <MascotSparkle x={100} y={24} delay="0.6s" color={c2} />
      </g>
    );
  }
  if (spec.archetype === "fantasma") {
    return (
      <g className="mascot-float">
        <path
          d="M34 104 L34 52 Q34 22 60 22 Q86 22 86 52 L86 104 L74 92 L62 104 L50 92 L40 104 Z"
          fill={spec.bodyColor}
          stroke={outline}
          strokeWidth="1.5"
        />
        {eyes}
        <circle cx="60" cy="60" r="5" fill={spec.accentColor} />
        <MascotSparkle x={20} y={30} color={spec.accentColor} />
        <MascotSparkle x={100} y={26} delay="0.6s" color={spec.accentColor} />
      </g>
    );
  }
  if (
    spec.archetype === "animal" ||
    spec.archetype === "criatura" ||
    spec.archetype === "monstro"
  ) {
    return (
      <g className="mascot-bob">
        <polygon points="40,28 30,4 50,18" fill={spec.bodyColor} stroke={outline} />
        <polygon points="80,28 90,4 70,18" fill={spec.bodyColor} stroke={outline} />
        <ellipse cx="60" cy="90" rx="27" ry="20" fill={spec.bodyColor} stroke={outline} />
        <ellipse cx="60" cy="94" rx="15" ry="14" fill={spec.skinColor} />
        <circle cx="60" cy="50" r="27" fill={spec.bodyColor} stroke={outline} strokeWidth="1.5" />
        <ellipse cx="60" cy="60" rx="15" ry="10" fill={spec.skinColor} />
        <circle cx="60" cy="54" r="4.5" fill={spec.accentColor} stroke={outline} />
        {eyes}
      </g>
    );
  }
  const hat =
    spec.hat === "chapeu-mago" ? (
      <>
        <polygon points="60,2 84,40 36,40" fill={spec.bodyColor} stroke={outline} />
        <ellipse cx="60" cy="42" rx="36" ry="8" fill={spec.accentColor} stroke={outline} />
      </>
    ) : spec.hat === "coroa" ? (
      <polygon points="38,34 38,16 50,28 60,12 70,28 82,16 82,34" fill="#facc15" stroke={outline} />
    ) : spec.hat === "chifres" || spec.hat === "orelhas" ? (
      <>
        <polygon points="40,30 32,8 50,22" fill={spec.accentColor} stroke={outline} />
        <polygon points="80,30 88,8 70,22" fill={spec.accentColor} stroke={outline} />
      </>
    ) : spec.hat === "antena" ? (
      <>
        <line x1="60" y1="24" x2="60" y2="10" stroke="#64748b" strokeWidth="4" />
        <circle cx="60" cy="8" r="5" fill={spec.accentColor} stroke={outline} />
      </>
    ) : spec.hat !== "nenhum" ? (
      <>
        <ellipse cx="60" cy="34" rx="35" ry="9" fill={spec.accentColor} stroke={outline} />
        <path d="M40 34 Q44 14 60 14 Q76 14 80 34 Z" fill={spec.accentColor} stroke={outline} />
      </>
    ) : null;
  const prop =
    spec.prop === "espada" || spec.prop === "katana" ? (
      <polygon points="92,52 112,14 106,12 86,46" fill="#e2e8f0" stroke={outline} />
    ) : spec.prop === "arma" ? (
      <rect x="92" y="44" width="22" height="7" rx="3" fill="#374151" stroke={outline} />
    ) : spec.prop === "cajado" || spec.prop === "lanterna" ? (
      <>
        <line x1="98" y1="104" x2="98" y2="26" stroke="#92400e" strokeWidth="5" strokeLinecap="round" />
        <circle cx="98" cy="20" r="8" fill={spec.accentColor} stroke={outline} />
      </>
    ) : spec.prop === "escudo" ? (
      <path d="M88 52 L112 52 L112 78 Q112 94 100 100 Q88 94 88 78 Z" fill={spec.accentColor} stroke={outline} />
    ) : spec.prop === "bola" ? (
      <circle cx="98" cy="96" r="13" fill="#ffffff" stroke={outline} />
    ) : null;
  return (
    <g className="mascot-bob">
      {spec.accessory === "capa" && (
        <path d="M36 66 L22 108 L98 108 L84 66 Q60 56 36 66 Z" fill={spec.accentColor} stroke={outline} />
      )}
      <path d="M42 78 Q28 84 24 96" fill="none" stroke={spec.bodyColor} strokeWidth="13" strokeLinecap="round" />
      <path d="M78 78 Q92 72 95 58" fill="none" stroke={spec.bodyColor} strokeWidth="13" strokeLinecap="round" />
      <circle cx="24" cy="99" r="7.5" fill={spec.skinColor} stroke={outline} />
      <circle cx="96" cy="52" r="7.5" fill={spec.skinColor} stroke={outline} />
      <path d="M38 108 L43 72 Q60 64 77 72 L82 108 Z" fill={spec.bodyColor} stroke={outline} />
      <rect x="41" y="96" width="38" height="12" fill={spec.accentColor} />
      <circle cx="60" cy="44" r="24" fill={spec.skinColor} stroke={outline} strokeWidth="1.5" />
      {(spec.hairStyle === "curto" || spec.hairStyle === "longo" || spec.hairStyle === "espetado") && (
        <path d="M36 42 Q38 18 60 18 Q82 18 84 42 Q72 29 55 30 Q43 31 36 42 Z" fill={spec.hairColor} stroke={outline} />
      )}
      {spec.hairStyle === "coque" && (
        <circle cx="60" cy="17" r="8" fill={spec.hairColor} stroke={outline} />
      )}
      {eyes}
      {hat}
      {prop}
    </g>
  );
}

// Jogos já pedidos pra IA nesta sessão: não repetir a geração em loop
// ao passar pelas setas (o guardado no registro assume depois).
const mascotGenerationTried = new Set<number>();

function GameMascot({ game }: { game: Game }) {
  const kind = mascotKindOf(game);
  // A criação sob medida da Gemini IA tem sempre prioridade (seja
  // personagem ou elemento icônico); a biblioteca fixa / tema fica
  // como reserva enquanto a IA não gera ou caso ela falhe.
  const spec = game.mascotSpec;
  const label = spec
    ? { short: spec.name, full: spec.description || spec.name }
    : MASCOT_LABELS[kind];
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const queryClient = useQueryClient();
  // Se o 3D não rodar no aparelho, o bonequinho em SVG assume.
  const [fallback, setFallback] = useState(false);

  // Jogo já cadastrado e ainda sem criação sob medida da IA: pede pra
  // Gemini criar uma vez, guarda no registro no Supabase e o card
  // troca sozinho quando chegar. Falha não trava nada.
  useEffect(() => {
    if (game.mascotSpec) return;
    if (mascotGenerationTried.has(game.id)) return;
    mascotGenerationTried.add(game.id);
    let cancelled = false;
    api
      .gerarBonequinho({ id: game.id })
      .then((result) => {
        if (!cancelled && result.mascot) {
          void queryClient.invalidateQueries({ queryKey: ["games"] });
        }
      })
      .catch(() => {
        // Sem rede/IA agora: a biblioteca/tema fica e tenta de novo outro dia.
      });
    return () => {
      cancelled = true;
    };
  }, [game.id, game.mascotSpec, queryClient]);

  useEffect(() => {
    if (fallback) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    let stop: (() => void) | null = null;
    try {
      stop = spec
        ? startMascotSpec3D(canvas, spec, () => setFallback(true))
        : startMascot3D(canvas, kind, () => setFallback(true));
    } catch {
      stop = null;
    }
    if (!stop) {
      setFallback(true);
      return;
    }
    return stop;
    // A descrição guardada identifica o modelo; trocar de jogo remonta
    // o card inteiro (key), então basta nome+cores pra recriar.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    kind,
    fallback,
    spec?.name,
    spec?.bodyColor,
    spec?.accentColor,
    spec?.secondaryColor,
    spec?.archetype,
    spec?.objectShape,
    spec?.expression,
    spec?.cuteFace,
    spec?.cutoutDataUrl,
    spec?.customParts?.length,
  ]);

  return (
    <figure
      role="img"
      aria-label={`Bonequinho do jogo: ${label.full}`}
      className="pointer-events-none w-full"
    >
      {fallback ? (
        <svg viewBox="0 0 120 120" className="block w-full" aria-hidden focusable="false">
          <ellipse className="mascot-shadow" cx="60" cy="109" rx="32" ry="6.5" fill="#000000" opacity="0.3" />
          {spec ? <MascotSpecArt spec={spec} /> : <MascotArt kind={kind} />}
        </svg>
      ) : (
        <canvas
          ref={canvasRef}
          aria-hidden
          className="block aspect-square w-full"
        />
      )}
      <figcaption
        aria-hidden
        className="mx-auto -mt-1 w-fit max-w-full truncate rounded-full bg-black/45 px-2 py-0.5 text-center text-[10px] leading-tight font-bold text-white ring-1 ring-white/25"
      >
        {label.short}
      </figcaption>
    </figure>
  );
}

function DetailSheet({
  game,
  position,
  total,
  prevTitle,
  nextTitle,
  direction,
  onPrev,
  onNext,
  onClose,
  onEdit,
  onDelete,
  deleting,
  readOnly = false,
}: {
  game: Game;
  /** Posição na navegação anterior/próximo (1-based) e total. */
  position: number;
  total: number;
  prevTitle?: string;
  nextTitle?: string;
  /** Sentido da última troca (-1, 0 ou 1), pra animação de entrada. */
  direction: number;
  onPrev?: () => void;
  onNext?: () => void;
  onClose: () => void;
  onEdit: () => void;
  onDelete: () => void;
  deleting: boolean;
  readOnly?: boolean;
}) {
  const [confirming, setConfirming] = useState(false);
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const swipeRef = useRef<{ pointerId: number; x: number; y: number } | null>(
    null,
  );

  // Trocou de jogo pelas setas/deslizar: volta pro topo da ficha e
  // desfaz uma confirmação de remoção que estivesse aberta. A
  // caixinha 3D e o tocador remontam pelo key={game.id} (giro
  // automático e música tema do novo jogo, respeitando o mudo).
  useEffect(() => {
    setConfirming(false);
    wrapRef.current
      ?.closest('[role="dialog"]')
      ?.scrollTo({ top: 0, behavior: "auto" });
  }, [game.id]);

  // Setas do teclado também passam de jogo (menos quando o foco tá
  // na caixinha 3D, onde as setas giram a caixa, ou num campo).
  useEffect(() => {
    if (!onPrev && !onNext) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
      const target = event.target as HTMLElement | null;
      if (
        target?.closest(
          ".box3d-scene, input, select, textarea, [contenteditable]",
        )
      ) {
        return;
      }
      if (event.key === "ArrowLeft") onPrev?.();
      else onNext?.();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onPrev, onNext]);

  // Deslizar pro lado troca de jogo — fora da caixinha (arrastar
  // nela gira a caixa) e fora de botões/campos. Só conta deslize
  // bem horizontal, pra não brigar com a rolagem da ficha.
  function swipeStart(event: ReactPointerEvent<HTMLDivElement>) {
    const target = event.target as HTMLElement;
    if (
      target.closest("button, a, input, select, textarea, iframe, .box3d-scene")
    ) {
      swipeRef.current = null;
      return;
    }
    swipeRef.current = {
      pointerId: event.pointerId,
      x: event.clientX,
      y: event.clientY,
    };
  }

  function swipeEnd(event: ReactPointerEvent<HTMLDivElement>) {
    const start = swipeRef.current;
    swipeRef.current = null;
    if (!start || start.pointerId !== event.pointerId) return;
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    if (Math.abs(dx) < 56 || Math.abs(dx) < Math.abs(dy) * 1.6) return;
    if (dx < 0) onNext?.();
    else onPrev?.();
  }
  const s = sectionOf(game.section);
  // Cenário temático do card 3D: imagem diferente da capa e da
  // contracapa (cena do próprio jogo) atrás da caixinha girando.
  const art = themeArtOf(game);
  const ArtIcon = art.Icon;
  const backdrop = backdropSrc(game);
  const hue = placeholderHue(game);
  const rows: Array<[string, React.ReactNode]> = [
    [s.dateLabel, fmtDate(game.finishedOn)],
    ["Horas de jogo", fmtHoursFull(game.hoursSeconds)],
    ["Plataforma", game.platform ?? "Não registrada"],
    ["Nota", <Stars key="stars" rating={game.rating} size={19} />],
    ["Gênero", game.genre ?? "Não registrado"],
    ["Desenvolvedora", game.developer ?? "Não registrada"],
    ["Lançamento", fmtDate(game.releaseOn)],
  ];
  if (game.section === "rezerados") {
    rows.push([
      "Número do rezeramento",
      game.replayNumber != null ? `${game.replayNumber}ª vez` : "Não registrado",
    ]);
  }
  if (game.section === "platinados") {
    rows.push([
      "Total de platinas",
      game.platinumTotal != null ? String(game.platinumTotal) : "Não registrado",
    ]);
  }

  return (
    <Sheet title={`Ficha de ${game.title}`} onClose={onClose}>
      <div
        ref={wrapRef}
        onPointerDown={swipeStart}
        onPointerUp={swipeEnd}
        onPointerCancel={() => {
          swipeRef.current = null;
        }}
      >
      <div className="relative overflow-hidden px-5 pt-6 pb-8 text-white">
        {/* Arte temática do jogo como cenário da caixinha 3D: cena
            do próprio jogo (nunca capa/contracapa repetida), véu só
            no topo/base pra título e ficha continuarem legíveis,
            brilho atrás da caixa. Sem desfoque, leve no celular. */}
        <div
          aria-hidden
          className="absolute inset-0"
          style={{
            background: `linear-gradient(160deg, hsl(${hue} 65% 26%), hsl(${(hue + 50) % 360} 70% 12%))`,
          }}
        />
        {backdrop && (
          <img
            key={game.id}
            src={backdrop}
            alt=""
            aria-hidden
            draggable={false}
            className="card-backdrop-in absolute inset-0 h-full w-full object-cover"
          />
        )}
        <div aria-hidden className="absolute inset-0" style={{ background: art.wash }} />
        <div aria-hidden className="absolute inset-0" style={{ background: art.glow }} />
        <ArtIcon
          aria-hidden
          size={190}
          className={`absolute top-24 -right-8 rotate-12 ${backdrop ? "opacity-[0.07]" : "opacity-[0.13]"}`}
          style={{ color: art.accent }}
        />
        <ArtIcon
          aria-hidden
          size={92}
          className={`absolute bottom-20 -left-6 -rotate-12 ${backdrop ? "opacity-[0.05]" : "opacity-[0.1]"}`}
          style={{ color: art.accent }}
        />
        <div
          aria-hidden
          className="absolute inset-x-0 bottom-0 h-7"
          style={{
            background: "linear-gradient(to bottom, transparent, var(--surface))",
          }}
        />
        <button
          type="button"
          onClick={onClose}
          aria-label="Fechar ficha"
          className="absolute top-4 right-4 z-30 flex h-10 w-10 items-center justify-center rounded-full bg-[var(--surface)] text-[var(--text)] shadow ring-1 ring-[var(--border)]"
        >
          <X size={19} />
        </button>

        {/* Setas pra passar de jogo sem fechar o card (loop nas
            pontas). Ficam nas laterais, na altura da caixinha. */}
        {onPrev && (
          <button
            type="button"
            onClick={onPrev}
            aria-label={`Jogo anterior${prevTitle ? `: ${prevTitle}` : ""}`}
            className="absolute top-[52%] left-2 z-30 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-black/45 text-white shadow-lg ring-1 ring-white/35 transition active:scale-90"
          >
            <ChevronLeft size={26} />
          </button>
        )}
        {onNext && (
          <button
            type="button"
            onClick={onNext}
            aria-label={`Próximo jogo${nextTitle ? `: ${nextTitle}` : ""}`}
            className="absolute top-[52%] right-2 z-30 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-black/45 text-white shadow-lg ring-1 ring-white/35 transition active:scale-90"
          >
            <ChevronRight size={26} />
          </button>
        )}

        {/* Bonequinho temático do jogo, se mexendo no canto do
            card, na frente da arte de fundo e ao lado da caixinha,
            sem cobrir os botões. */}
        <div className="absolute right-1.5 bottom-32 z-20 w-[96px] sm:right-3 sm:bottom-36 sm:w-[112px]">
          <SafeBoundary fallback={null}>
            <GameMascot key={game.id} game={game} />
          </SafeBoundary>
        </div>

        <div
          key={game.id}
          className={
            direction > 0
              ? "card-slide-next"
              : direction < 0
                ? "card-slide-prev"
                : undefined
          }
        >
        <div className="relative z-10 pr-10 text-center">
          <span
            className="inline-block rounded-full px-2.5 py-0.5 text-xs font-extrabold tracking-wide text-[#141a38] uppercase"
            style={{ backgroundColor: s.color }}
          >
            {s.label}
          </span>
          <h2
            className="font-[family-name:var(--font-display)] mt-2 text-2xl leading-tight font-extrabold"
            style={{ textShadow: "0 2px 12px rgb(0 0 0 / 0.65)" }}
          >
            {game.title}
          </h2>
          <div className="mt-1.5 flex justify-center">
            <Stars rating={game.rating} size={20} />
          </div>
          <p
            className="mt-1.5 flex flex-wrap items-center justify-center gap-x-3 gap-y-0.5 text-sm font-medium text-white/85"
            style={{ textShadow: "0 1px 8px rgb(0 0 0 / 0.7)" }}
          >
            <span className="inline-flex items-center gap-1.5">
              <CalendarDays size={15} /> {s.dateLabel.toLowerCase()}{" "}
              {fmtDate(game.finishedOn)}
            </span>
            {game.hoursSeconds != null && (
              <span className="inline-flex items-center gap-1.5">
                <Clock3 size={15} /> {fmtHoursFull(game.hoursSeconds)} de jogo
              </span>
            )}
          </p>
          {total > 1 && (
            <p
              className="mt-1 text-xs font-bold text-white/75"
              style={{ textShadow: "0 1px 8px rgb(0 0 0 / 0.7)" }}
              aria-live="polite"
            >
              Jogo {position} de {total} em {s.label} · setas ou desliza
            </p>
          )}
        </div>
        <div className="relative z-10 mt-2">
          <SafeBoundary
            fallback={
              <div className="cover-case mx-auto aspect-[3/4] w-52">
                <CoverArt game={game} />
              </div>
            }
          >
            <Cover3D key={game.id} game={game} />
          </SafeBoundary>
        </div>
        </div>
      </div>

      <SafeBoundary fallback={null}>
        <ThemePlayer key={game.id} game={game} />
      </SafeBoundary>

      <dl className="px-5 pb-2">
        {rows.map(([label, value]) => (
          <div
            key={label}
            className="flex items-center justify-between gap-4 border-b border-[var(--border)]/60 py-3 last:border-0"
          >
            <dt className="text-sm font-medium text-[var(--dim)]">{label}</dt>
            <dd className="text-right font-semibold">{value}</dd>
          </div>
        ))}
      </dl>

      {!readOnly ? (
      <div className="flex gap-2 px-5 pt-2 pb-6">
        <button
          type="button"
          onClick={onEdit}
          className="inline-flex flex-1 items-center justify-center gap-2 rounded-2xl bg-[var(--surface-2)] px-4 py-3 font-bold"
        >
          <Pencil size={17} /> Editar
        </button>
        {confirming ? (
          <>
            <button
              type="button"
              onClick={onDelete}
              disabled={deleting}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-2xl bg-red-600 px-4 py-3 font-bold text-white disabled:opacity-60"
            >
              <Trash2 size={17} /> {deleting ? "Removendo…" : "Remover mesmo"}
            </button>
            <button
              type="button"
              onClick={() => setConfirming(false)}
              className="rounded-2xl bg-[var(--surface-2)] px-4 py-3 font-bold"
            >
              Voltar
            </button>
          </>
        ) : (
          <button
            type="button"
            onClick={() => setConfirming(true)}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-2xl bg-[var(--surface-2)] px-4 py-3 font-bold text-red-500"
          >
            <Trash2 size={17} /> Remover
          </button>
        )}
      </div>
      ) : (
        <div className="px-5 pt-2 pb-6 text-center text-xs font-semibold text-[var(--dim)]">
          Visualizando a coleção de um amigo (somente leitura)
        </div>
      )}
      </div>
    </Sheet>
  );
}

/** Prévia rápida da caixinha no formato escolhido, dentro do formulário. */
function BoxPreview({
  spec,
  title,
  game,
  coverSrcOverride,
}: {
  spec: BoxFormatSpec;
  title: string;
  game: Game | null;
  // Capa escolhida agora no formulário (busca ou link manual): a prévia
  // da caixinha já mostra ela, em vez da genérica com o título.
  coverSrcOverride?: string | null;
}) {
  const [overrideFailed, setOverrideFailed] = useState(false);
  useEffect(() => setOverrideFailed(false), [coverSrcOverride]);
  const height = 118;
  const width = Math.round(height * spec.aspect);
  const spineWidth = Math.max(7, Math.round(spec.depth / 2.4));
  const sectionSpine = !spec.spineBg && !spec.spineClass;
  return (
    <div
      aria-hidden
      className="flex shrink-0 items-stretch justify-center"
      style={{ width: width + spineWidth, height }}
    >
      <div
        className={`flex items-center justify-center overflow-hidden ${spec.spineClass ?? ""}`}
        style={{
          width: spineWidth,
          background: spec.spineClass
            ? undefined
            : sectionSpine
              ? "linear-gradient(180deg, #ffb627, #1b2450 130%)"
              : spec.spineBg,
          borderRadius: "3px 0 0 3px",
          boxShadow: "inset -3px 0 5px rgb(0 0 0 / 0.35)",
        }}
      >
        <span
          className="max-h-[92%] truncate text-[8px] font-extrabold tracking-wide whitespace-nowrap [writing-mode:vertical-rl]"
          style={{ color: spec.spineText }}
        >
          {title}
        </span>
      </div>
      <div
        className="cover-case overflow-hidden"
        style={{ width, height, borderRadius: spec.radius }}
      >
        <BoxFace spec={spec}>
          {coverSrcOverride && !overrideFailed ? (
            <img
              src={coverSrcOverride}
              alt=""
              className="h-full w-full object-cover"
              draggable={false}
              referrerPolicy="no-referrer"
              onError={() => setOverrideFailed(true)}
            />
          ) : game && coverSrc(game) ? (
            <CoverArt game={game} />
          ) : (
            <div
              className="flex h-full w-full items-center justify-center p-2 text-center"
              style={{
                background: "linear-gradient(160deg, hsl(222 70% 38%), hsl(272 75% 20%))",
              }}
            >
              <span className="text-[11px] leading-tight font-bold text-white">
                {title}
              </span>
            </div>
          )}
        </BoxFace>
      </div>
    </div>
  );
}

/**
 * Miniatura das opções da busca: quando o servidor consegue, a imagem
 * vem servida pelo próprio app; na cópia publicada, onde ele não baixa
 * de fora, a prévia é a URL externa reduzida (busca pelo navegador).
 * Se a prévia falhar, tenta a imagem original; só depois mostra um
 * fundo com ícone em vez do ícone de imagem quebrada.
 */
function ArtOptionImage({
  src,
  fallbackSrc,
  alt,
  className,
}: {
  src: string;
  fallbackSrc?: string;
  alt: string;
  className: string;
}) {
  const [attempt, setAttempt] = useState(0);
  useEffect(() => setAttempt(0), [src, fallbackSrc]);
  const currentSrc = attempt === 0 ? src : fallbackSrc;
  if (!currentSrc) {
    return (
      <span
        role="img"
        aria-label={alt}
        className={`${className} flex items-center justify-center bg-[var(--bg)] text-[var(--dim)]`}
      >
        <Gamepad2 size={26} aria-hidden />
      </span>
    );
  }
  return (
    <img
      src={currentSrc}
      alt={alt}
      loading="lazy"
      referrerPolicy="no-referrer"
      onError={() => setAttempt((a) => a + 1)}
      className={className}
    />
  );
}

/**
 * Prévia imediata do link manual colado: assim que o Lucas cola o link
 * da capa/contracapa/fundo, a imagem aparece aqui com o recado de que
 * ela vale ao salvar — antes colar o link não mostrava nada e parecia
 * que não tinha acontecido nada (relato de 28/12/2026). Se o link não
 * carregar, avisa na hora, do lado do campo.
 */
function ManualArtPreview({
  url,
  label,
}: {
  url: string;
  label: string;
}) {
  const trimmed = url.trim();
  const [status, setStatus] = useState<"loading" | "ok" | "error">("loading");
  useEffect(() => {
    setStatus("loading");
  }, [trimmed]);
  if (!trimmed) return null;
  if (!isPublicHttpUrl(trimmed)) {
    return (
      <p role="alert" className="mt-2 text-sm font-medium text-red-500">
        Esse link da {label} não parece válido — precisa ser o link direto
        da imagem, começando com http ou https.
      </p>
    );
  }
  // Prévia direto do link colado, sem serviço externo no meio (a
  // publicação do espaço travou com um proxy de imagem de terceiros).
  const src = trimmed;
  return (
    <div className="mt-2.5 flex items-center gap-3 rounded-2xl bg-[var(--surface-2)] p-3" aria-live="polite">
      {status !== "error" ? (
        <img
          src={src}
          alt={`Prévia da ${label} do link colado`}
          className="h-24 w-[72px] shrink-0 rounded-lg object-cover shadow"
          referrerPolicy="no-referrer"
          onLoad={() => setStatus("ok")}
          onError={() => setStatus("error")}
        />
      ) : (
        <span
          role="img"
          aria-label={`Não consegui carregar a ${label} desse link`}
          className="flex h-24 w-[72px] shrink-0 items-center justify-center rounded-lg bg-[var(--bg)] text-[var(--dim)]"
        >
          <Gamepad2 size={26} aria-hidden />
        </span>
      )}
      <p className="min-w-0 text-sm">
        {status === "ok" ? (
          <>
            <strong>É essa {label} que vai valer.</strong>{" "}
            <span className="text-[var(--dim)]">
              Ao salvar, a imagem fica guardada no app — não depende mais
              desse link.
            </span>
          </>
        ) : status === "error" ? (
          <span className="font-medium text-red-500">
            Não consegui carregar a imagem desse link aqui. Confere se é
            o link direto da imagem (não o da página) ou cola outro — ao
            salvar, o app ainda tenta baixar e avisa se não conseguir.
          </span>
        ) : (
          <span className="text-[var(--dim)]">Carregando a prévia da {label}…</span>
        )}
      </p>
    </div>
  );
}

/** Prévia 3D ao vivo (WebGL com fallback SVG) usada dentro do formulário. */
function Mascot3DPreview({
  spec,
  fallbackKind,
}: {
  spec: MascotSpec | null;
  fallbackKind: MascotKind;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [svgFallback, setSvgFallback] = useState(false);

  useEffect(() => {
    setSvgFallback(false);
  }, [
    spec?.name,
    spec?.archetype,
    spec?.objectShape,
    spec?.bodyColor,
    spec?.accentColor,
    spec?.expression,
    spec?.cuteFace,
    spec?.cutoutDataUrl,
    spec?.customParts?.length,
    fallbackKind,
  ]);

  useEffect(() => {
    if (svgFallback) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    let stop: (() => void) | null = null;
    try {
      stop = spec
        ? startMascotSpec3D(canvas, spec, () => setSvgFallback(true))
        : startMascot3D(canvas, fallbackKind, () => setSvgFallback(true));
    } catch {
      stop = null;
    }
    if (!stop) {
      setSvgFallback(true);
      return;
    }
    return stop;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    svgFallback,
    fallbackKind,
    spec?.name,
    spec?.archetype,
    spec?.objectShape,
    spec?.bodyColor,
    spec?.accentColor,
    spec?.secondaryColor,
    spec?.expression,
    spec?.cuteFace,
    spec?.cutoutDataUrl,
    spec?.customParts?.length,
  ]);

  if (svgFallback) {
    return (
      <svg viewBox="0 0 120 120" className="h-24 w-24 shrink-0" aria-hidden focusable="false">
        <ellipse className="mascot-shadow" cx="60" cy="109" rx="32" ry="6.5" fill="#000000" opacity="0.25" />
        {spec ? <MascotSpecArt spec={spec} /> : <MascotArt kind={fallbackKind} />}
      </svg>
    );
  }
  return (
    <canvas
      ref={canvasRef}
      aria-hidden
      className="block h-24 w-24 shrink-0"
    />
  );
}

function GameForm({
  game,
  games,
  defaultSection,
  onClose,
  onSaved,
}: {
  game: Game | null;
  games: Game[];
  defaultSection: SectionKey;
  onClose: () => void;
  onSaved: (msg: string) => void;
}) {
  const [section, setSection] = useState<SectionKey>(game?.section ?? defaultSection);
  const [title, setTitle] = useState(game?.title ?? "");
  const [finishedOn, setFinishedOn] = useState(game?.finishedOn ?? "");
  const [hours, setHours] = useState(
    game?.hoursSeconds != null ? fmtHoursFull(game.hoursSeconds) : "",
  );
  const [platform, setPlatform] = useState(game?.platform ?? "");
  const [rating, setRating] = useState<number | null>(game?.rating ?? null);
  const [genre, setGenre] = useState(game?.genre ?? "");
  const [developer, setDeveloper] = useState(game?.developer ?? "");
  const [releaseOn, setReleaseOn] = useState(game?.releaseOn ?? "");
  const [replayNumber, setReplayNumber] = useState(
    game?.replayNumber != null ? String(game.replayNumber) : "",
  );
  const [platinumTotal, setPlatinumTotal] = useState(
    game?.platinumTotal != null ? String(game.platinumTotal) : "",
  );
  const [coverUrl, setCoverUrl] = useState("");
  const [coverBackUrl, setCoverBackUrl] = useState("");
  const [coverBackFile, setCoverBackFile] = useState<{
    base64: string;
    previewUrl: string;
    fileName: string;
  } | null>(null);
  const coverBackFileInputRef = useRef<HTMLInputElement | null>(null);
  const [backdropUrl, setBackdropUrl] = useState("");
  const [themeUrl, setThemeUrl] = useState(game?.themeUrl ?? "");
  const themeManualRef = useRef(Boolean(game?.themeUrl));
  const [themeBusy, setThemeBusy] = useState(false);
  const [themeNote, setThemeNote] = useState("");
  const [themeError, setThemeError] = useState("");
  // "" = automático pela plataforma; senão, formato escolhido na mão.
  const [boxFormat, setBoxFormat] = useState<string>(game?.boxFormat ?? "");
  const [titleError, setTitleError] = useState("");
  const [hoursError, setHoursError] = useState("");
  const [saveError, setSaveError] = useState("");
  // Jogo novo já guardado mas com alguma arte faltando: o formulário
  // fica aberto pra corrigir o link e salvar de novo como edição do
  // mesmo registro, sem duplicar o jogo na coleção.
  const [savedId, setSavedId] = useState<number | null>(null);
  // Baixando a imagem escolhida aqui no navegador antes de salvar.
  const [preparingArt, setPreparingArt] = useState(false);
  // Erro de download de cada link manual, mostrado do lado do campo.
  const [manualErrors, setManualErrors] = useState<{
    front: string;
    back: string;
    backdrop: string;
  }>({ front: "", back: "", backdrop: "" });
  // Busca mais recente: resultado atrasado de busca antiga não entra.
  const searchTokenRef = useRef(0);
  // Busca automática de capa: opções encontradas, escolha do Lucas e
  // sugestões de dados (gênero, desenvolvedora, lançamento, tema).
  type ArtSearch = ApiResponse<typeof api, "buscarArteJogo">;
  const [artSearch, setArtSearch] = useState<ArtSearch | null>(null);
  const [artStatus, setArtStatus] = useState<"idle" | "loading" | "error">("idle");
  const [selectedArtId, setSelectedArtId] = useState<string | null>(null);
  const [selectedBackCoverId, setSelectedBackCoverId] = useState<string | null>(null);
  const [backCoverExplicit, setBackCoverExplicit] = useState(false);
  const [selectedBackdropId, setSelectedBackdropId] = useState<string | null>(null);
  const [backdropExplicit, setBackdropExplicit] = useState(false);
  // Ano escolhido numa alternativa ("é qual deles?") quando o título é
  // ambíguo: guia a busca sem inventar uma data exata de lançamento.
  const [searchYearOverride, setSearchYearOverride] = useState<number | null>(null);
  const [searchedKey, setSearchedKey] = useState("");
  const [suggestionNote, setSuggestionNote] = useState("");
  // Bonequinho / elemento 3D personalizado (via texto e/ou foto de referência).
  const [customMascot, setCustomMascot] = useState<Game["mascotSpec"]>(
    game?.mascotSpec ?? null,
  );
  const [mascotEdited, setMascotEdited] = useState(false);
  const [mascotPrompt, setMascotPrompt] = useState("");
  const [mascotRef, setMascotRef] = useState<{
    base64: string;
    previewUrl: string;
    cutoutDataUrl: string;
    fileName: string;
  } | null>(null);
  const [photoMode, setPhotoMode] = useState<"cutout" | "stylized">("cutout");
  const [mascotLinkInput, setMascotLinkInput] = useState("");
  const [mascotLinkBusy, setMascotLinkBusy] = useState(false);
  const [mascotWebBusy, setMascotWebBusy] = useState(false);
  const [mascotWebResults, setMascotWebResults] = useState<
    ApiResponse<typeof api, "buscarImagensMascote">["results"]
  >([]);
  const [mascotWebSubject, setMascotWebSubject] = useState<string | null>(null);
  const [mascotBusy, setMascotBusy] = useState(false);
  const [mascotError, setMascotError] = useState("");
  const mascotFileInputRef = useRef<HTMLInputElement | null>(null);
  // A foto foi escolha do Lucas (botão de buscar ou toque numa opção) ou
  // a busca automática marcou sozinha ao sair do título? Só a automática
  // pode ser trocada pela arte real que esse jogo já tem na coleção.
  const [artExplicit, setArtExplicit] = useState(false);
  const selectedArt =
    artSearch?.results.find((r) => r.id === selectedArtId) ?? null;
  const selectedBackdrop =
    artSearch?.backdrops.find((b) => b.id === selectedBackdropId) ?? null;
  const selectedBackCover =
    artSearch?.backCovers.find((b) => b.id === selectedBackCoverId) ?? null;
  // Ano que identifica o jogo: o do lançamento preenchido ou o da
  // alternativa tocada (God of War 2005 x 2018).
  const releaseYear = releaseOn
    ? Number(releaseOn.slice(0, 4)) || null
    : searchYearOverride;
  const searchKeyNow = `${title.trim()}|${platform.trim()}|${releaseYear ?? ""}`;

  // Esse mesmo jogo já tá na coleção com arte real (embutida ou
  // contracapa guardada)? Ao salvar, o app reaproveita capa e
  // contracapa reais dele — foi o caso do Planet Zoo em Infinitos.
  const knownMatch =
    title.trim().length >= 2
      ? games.find(
          (other) =>
            other.id !== game?.id &&
            (other.coverKey || other.coverBackUrl || other.backdropUrl) &&
            titleMatchKey(other.title) === titleMatchKey(title) &&
            !(game?.coverKey && game.coverKey === other.coverKey),
        )
      : undefined;

  // Mudou título ou plataforma depois da busca: as opções encontradas são
  // de outro jogo, então limpa pra não salvar capa errada sem querer.
  function invalidateArt(nextTitle: string, nextPlatform: string) {
    if (
      searchedKey &&
      searchedKey !== `${nextTitle.trim()}|${nextPlatform.trim()}|${releaseYear ?? ""}`
    ) {
      setArtSearch(null);
      setSelectedArtId(null);
      setSelectedBackCoverId(null);
      setBackCoverExplicit(false);
      setSelectedBackdropId(null);
      setBackdropExplicit(false);
      setSuggestionNote("");
      setSearchedKey("");
      setArtExplicit(false);
    }
  }

  async function searchArt(
    explicitSearch: boolean,
    override?: { platform?: string; year?: number | null },
  ) {
    const name = title.trim();
    if (name.length < 2) {
      setTitleError("Escreve o nome do jogo pra eu buscar a capa.");
      document.getElementById("game-title")?.focus();
      return;
    }
    const usePlatform = override?.platform ?? platform;
    const useYear =
      override && "year" in override ? (override.year ?? null) : releaseYear;
    const token = ++searchTokenRef.current;
    const isCurrent = () => searchTokenRef.current === token;
    setTitleError("");
    setArtStatus("loading");
    setSuggestionNote("");
    setArtExplicit(explicitSearch);
    setBackCoverExplicit(explicitSearch);
    setBackdropExplicit(explicitSearch);
    setSearchedKey(`${name}|${usePlatform.trim()}|${useYear ?? ""}`);

    // A busca roda dos dois lados ao mesmo tempo e junta o resultado:
    // - navegador: catálogo embutido + Libretro/Wikipedia/App Store
    //   direto daqui (é o que funciona na cópia publicada pelo link,
    //   onde o servidor não baixa imagem de fora);
    // - servidor: identificação com IA, Steam, tema e bonequinho.
    // Quem responder com capa aparece; a outra só completa.
    const applyResult = (result: ArtSearch, keepSelection: boolean) => {
      if (!isCurrent()) return;
      setArtSearch(result);
      // Já deixa a melhor opção escolhida; ele troca com um toque.
      // Na junção dos dois lados, a escolha que já tá na tela fica.
      setSelectedArtId((prev) =>
        keepSelection && prev && result.results.some((r) => r.id === prev)
          ? prev
          : (result.results[0]?.id ?? null),
      );
      setSelectedBackCoverId((prev) =>
        keepSelection && prev && result.backCovers.some((b) => b.id === prev)
          ? prev
          : (result.backCovers[0]?.id ?? null),
      );
      setSelectedBackdropId((prev) =>
        keepSelection && prev && result.backdrops.some((b) => b.id === prev)
          ? prev
          : (result.backdrops[0]?.id ?? null),
      );
      // Preenche a música tema automaticamente se a IA encontrou e o
      // usuário ainda não colocou um link próprio.
      if (result.suggestion.themeUrl && !themeManualRef.current) {
        const foundUrl = result.suggestion.themeUrl;
        const foundTitle = result.suggestion.themeTitle;
        setThemeUrl((prev) => {
          if (prev.trim()) return prev;
          setThemeNote(
            foundTitle
              ? `Música tema encontrada pela IA: ${foundTitle}`
              : "Música tema encontrada pela IA automaticamente!",
          );
          setThemeError("");
          return foundUrl;
        });
      }
    };
    const mergeSearch = (
      server: ArtSearch | null,
      client: ClientArtSearch | null,
    ): ArtSearch => {
      const dedupe = <T,>(items: T[], urlOf: (item: T) => string): T[] => {
        const seen = new Set<string>();
        return items.filter((item) => {
          const url = urlOf(item);
          if (seen.has(url)) return false;
          seen.add(url);
          return true;
        });
      };
      const results = dedupe(
        [...(server?.results ?? []), ...(client?.results ?? [])],
        (r) => r.frontUrl,
      ).slice(0, 8);
      // Contracapa do catálogo pode vir dos dois lados com URLs
      // diferentes (a do navegador é a arte embutida no app): mesmo
      // rótulo+fonte é a mesma opção, não mostra duplicada.
      const backCovers = dedupe(
        [...(client?.backCovers ?? []), ...(server?.backCovers ?? [])],
        (b) => `${b.label}|${b.source}`,
      ).slice(0, 4);
      const backdrops = dedupe(
        [...(server?.backdrops ?? []), ...(client?.backdrops ?? [])],
        (b) => b.url,
      ).slice(0, 4);
      return {
        results,
        backCovers,
        backdrops,
        suggestion: {
          platform: server?.suggestion.platform ?? null,
          genre: server?.suggestion.genre ?? client?.suggestion.genre ?? null,
          developer:
            server?.suggestion.developer ?? client?.suggestion.developer ?? null,
          releaseOn:
            server?.suggestion.releaseOn ?? client?.suggestion.releaseOn ?? null,
          themeTitle: server?.suggestion.themeTitle ?? null,
          themeUrl: server?.suggestion.themeUrl ?? null,
        },
        identified: server?.identified ?? client?.identified ?? null,
        alternatives: server?.alternatives ?? [],
        mascot: server?.mascot ?? null,
        message:
          results.length === 0
            ? (server?.message ??
              "Não achei uma capa confiável pra esse jogo. Confere o nome, a plataforma e o ano de lançamento, tenta de novo ou cola o link da imagem aqui embaixo — sem capa, o app desenha uma capinha com o título e cria a contracapa.")
            : null,
      };
    };

    const clientPromise = searchArtClient({
      title: name,
      platform: usePlatform.trim() || null,
      releaseYear: useYear,
    }).catch(() => null);
    // Título + plataforma + ano de lançamento identificam o jogo:
    // é o que separa o God of War de 2005 do de 2018.
    const serverPromise = api
      .buscarArteJogo({
        title: name,
        platform: usePlatform.trim() || null,
        releaseYear: useYear,
        genre: genre.trim() || null,
        developer: developer.trim() || null,
      })
      .catch(() => null);

    // A busca do navegador costuma responder primeiro: mostra ela já,
    // sem esperar o servidor (que na cópia publicada demora e volta
    // sem capa). Depois junta o que o servidor trouxer.
    const client = await clientPromise;
    if (!isCurrent()) return;
    if (client && client.results.length > 0) {
      applyResult(mergeSearch(null, client), false);
      setArtStatus("idle");
    }
    const server = await serverPromise;
    if (!isCurrent()) return;
    if (!server && !client) {
      setArtStatus("error");
      return;
    }
    applyResult(mergeSearch(server, client), Boolean(client?.results.length));
    setArtStatus("idle");
  }

  // Tocou numa alternativa ("é qual deles?"): plataforma e ano dela
  // passam a identificar o jogo e a busca refaz com os dois.
  function chooseAlternative(alt: { platform: string; year: number }) {
    setPlatform(alt.platform);
    setSearchYearOverride(alt.year);
    void searchArt(true, { platform: alt.platform, year: alt.year });
  }

  async function handleFindThemeWithAi() {
    if (themeBusy) return;
    const cleanTitle = title.trim();
    if (!cleanTitle) {
      setThemeError("Escreve o nome do jogo primeiro pra IA achar a música tema.");
      return;
    }
    setThemeError("");
    setThemeNote("");
    setThemeBusy(true);
    try {
      const res = await api.buscarTemaJogo({
        save: false,
        force: true,
        title: cleanTitle,
        platform: platform.trim() || null,
        releaseYear,
      });
      if (!res.themeUrl) {
        setThemeError(
          res.message ?? "Não achei a música tema agora. Tenta colar um link do YouTube.",
        );
        return;
      }
      setThemeUrl(res.themeUrl);
      themeManualRef.current = true;
      setThemeNote(
        res.themeTitle
          ? `Música tema encontrada pela IA: ${res.themeTitle}`
          : "Música tema encontrada pela IA!",
      );
    } catch {
      setThemeError("Não consegui buscar a música tema agora. Tenta de novo.");
    } finally {
      setThemeBusy(false);
    }
  }

  function applySuggestion() {
    const s = artSearch?.suggestion;
    if (!s) return;
    const filled: string[] = [];
    if (s.platform && !platform.trim()) {
      setPlatform(s.platform);
      filled.push("plataforma");
    }
    if (s.genre && !genre.trim()) {
      setGenre(s.genre);
      filled.push("gênero");
    }
    if (s.developer && !developer.trim()) {
      setDeveloper(s.developer);
      filled.push("desenvolvedora");
    }
    if (s.releaseOn && !releaseOn) {
      setReleaseOn(s.releaseOn);
      filled.push("lançamento");
    }
    if (s.themeUrl && !themeUrl.trim()) {
      setThemeUrl(s.themeUrl);
      filled.push("música tema");
    }
    setSuggestionNote(
      filled.length > 0
        ? `Preenchi ${filled.join(", ")} pra ti — confere e ajusta se precisar. Não mexi no que tu já tinha preenchido.`
        : "Esses campos já estavam preenchidos, então não mexi em nada.",
    );
  }

  const activeMascotSpec: Game["mascotSpec"] = mascotEdited
    ? customMascot
    : artSearch && searchedKey === searchKeyNow && artSearch.mascot
      ? artSearch.mascot
      : game && title.trim() === game.title
        ? customMascot
        : customMascot;

  function applyCutoutMascotPreview(
    prepared: { base64: string; previewUrl: string; cutoutDataUrl: string },
    label: string,
  ) {
    const cleanLabel =
      (mascotWebSubject || mascotPrompt.trim() || label || title.trim() || "Modelo 3D")
        .replace(/\.[a-z0-9]{2,5}$/i, "")
        .slice(0, 60);
    setMascotRef({ ...prepared, fileName: label });
    setPhotoMode("cutout");
    setCustomMascot((prev) => ({
      name: cleanLabel,
      description: `Modelo 3D recortado da imagem escolhida (${label.slice(0, 80)}).`,
      archetype: prev?.archetype ?? "objeto",
      bodyColor: prev?.bodyColor ?? "#3b82f6",
      accentColor: prev?.accentColor ?? "#f59e0b",
      secondaryColor: prev?.secondaryColor ?? "#ffffff",
      skinColor: prev?.skinColor ?? "#f2c9a0",
      hairColor: prev?.hairColor ?? "#1f2937",
      hairStyle: prev?.hairStyle ?? "nenhum",
      hat: prev?.hat ?? "nenhum",
      outfit: prev?.outfit ?? "casual",
      prop: prev?.prop ?? "nenhum",
      accessory: prev?.accessory ?? "nenhum",
      animation: "girando",
      objectShape: prev?.objectShape ?? "disco",
      expression: prev?.expression ?? "feliz",
      cuteFace: false,
      cutoutDataUrl: prepared.cutoutDataUrl,
      customParts: prev?.customParts ?? null,
    }));
    setMascotEdited(true);
  }

  async function handleCoverBackFilePick(file: File | null) {
    if (!file) return;
    setManualErrors((prev) => ({ ...prev, back: "" }));
    try {
      const prepared = await fileToArtJpeg(file, 1000);
      setCoverBackFile({ ...prepared, fileName: file.name });
      setCoverBackUrl("");
    } catch (err) {
      setManualErrors((prev) => ({
        ...prev,
        back:
          err instanceof Error
            ? err.message
            : "Não consegui ler essa imagem do dispositivo.",
      }));
    }
  }

  async function handleMascotPhotoPick(file: File | null) {
    if (!file) return;
    setMascotError("");
    try {
      const prepared = await fileToReferenceJpeg(file, 640);
      applyCutoutMascotPreview(prepared, file.name);
    } catch (err) {
      setMascotError(
        err instanceof Error ? err.message : "Não consegui ler essa imagem.",
      );
    }
  }

  async function handleMascotUrlPick(url: string, label?: string) {
    const trimmed = url.trim();
    if (!trimmed) {
      setMascotError("Cola o link da imagem primeiro.");
      return;
    }
    if (mascotLinkBusy) return;
    setMascotError("");
    setMascotLinkBusy(true);
    try {
      const prepared = await urlToReferenceJpeg(
        trimmed,
        (targetUrl) => api.baixarImagemExterna(targetUrl),
        640,
      );
      const fallbackLabel =
        label?.trim() ||
        (() => {
          try {
            const parts = new URL(trimmed).pathname.split("/").filter(Boolean);
            return decodeURIComponent(parts[parts.length - 1] ?? "Imagem da web");
          } catch {
            return "Imagem da web";
          }
        })();
      applyCutoutMascotPreview(prepared, fallbackLabel);
      setMascotLinkInput("");
    } catch (err) {
      setMascotError(
        err instanceof Error ? err.message : "Não consegui carregar a imagem desse link.",
      );
    } finally {
      setMascotLinkBusy(false);
    }
  }

  async function handleSearchMascotWebImages() {
    if (mascotWebBusy) return;
    const cleanQuery = mascotPrompt.trim() || title.trim();
    if (!cleanQuery) {
      setMascotError(
        "Escreve o personagem, item ou logo no campo acima (ou o nome do jogo) pra procurar na internet.",
      );
      return;
    }
    setMascotError("");
    setMascotWebBusy(true);
    try {
      const res = await api.buscarImagensMascote({
        query: cleanQuery,
        title: title.trim() || null,
        platform: platform.trim() || null,
        releaseYear,
      });
      setMascotWebResults(res.results);
      setMascotWebSubject(res.subjectName);
      if (res.message) setMascotError(res.message);
    } catch {
      setMascotError("Não consegui procurar fotos na internet agora. Tenta de novo ou cola um link direto.");
    } finally {
      setMascotWebBusy(false);
    }
  }

  function switchPhotoMode(next: "cutout" | "stylized") {
    setPhotoMode(next);
    if (mascotEdited && customMascot && mascotRef) {
      setCustomMascot({
        ...customMascot,
        cutoutDataUrl: next === "cutout" ? mascotRef.cutoutDataUrl : null,
      });
    }
  }

  async function handleGenerateCustomMascot() {
    if (mascotBusy) return;
    const cleanPrompt = mascotPrompt.trim();
    const cleanTitle = title.trim();
    if (!cleanTitle && !cleanPrompt && !mascotRef) {
      setMascotError(
        "Escreve o nome do jogo, descreve o que tu quer gerar ou envia uma foto de referência.",
      );
      return;
    }
    setMascotError("");
    setMascotBusy(true);
    try {
      const result = await api.gerarBonequinho({
        save: false,
        force: true,
        title: cleanTitle || undefined,
        platform: platform.trim() || null,
        releaseYear,
        genre: genre.trim() || null,
        developer: developer.trim() || null,
        customPrompt: cleanPrompt || null,
        referenceImageBase64: mascotRef?.base64 ?? null,
        referenceImageMime: mascotRef ? "image/jpeg" : null,
      });
      if (!result.mascot) {
        setMascotError(
          result.message ??
            "Não consegui gerar o modelo 3D agora. Tenta de novo em alguns segundos.",
        );
        return;
      }
      const nextMascot: Game["mascotSpec"] =
        mascotRef && photoMode === "cutout"
          ? {
              ...result.mascot,
              cutoutDataUrl: mascotRef.cutoutDataUrl,
            }
          : {
              ...result.mascot,
              cutoutDataUrl: null,
            };
      setCustomMascot(nextMascot);
      setMascotEdited(true);
    } catch {
      setMascotError("Não consegui falar com a Gemini IA agora. Tenta de novo.");
    } finally {
      setMascotBusy(false);
    }
  }

  const save = useMutation({
    mutationFn: async (payload: {
      section: SectionKey;
      title: string;
      finishedOn: string | null;
      hoursSeconds: number | null;
      platform: string | null;
      rating: number | null;
      genre: string | null;
      developer: string | null;
      releaseOn: string | null;
      replayNumber: number | null;
      platinumTotal: number | null;
      coverUrl: string | null;
      coverBackUrl: string | null;
      coverChoice: "manual" | "search" | "auto" | null;
      coverBackChoice: "manual" | "search" | "auto" | null;
      coverPreviewKey: string | null;
      coverBackPreviewKey: string | null;
      backdropPreviewKey: string | null;
      coverImageData: string | null;
      coverBackImageData: string | null;
      backdropImageData: string | null;
      backdropUrl: string | null;
      backdropChoice: "manual" | "search" | "auto" | null;
      boxFormat: Game["boxFormat"];
      themeUrl: string | null;
      mascotSpec: Game["mascotSpec"];
    }) => {
      const editingId = game?.id ?? savedId;
      if (editingId != null) {
        const result = await api.updateGame({ id: editingId, ...payload });
        return { id: editingId, ...result };
      }
      return await api.addGame(payload);
    },
    onSuccess: (result) => {
      const base = game || savedId ? "Jogo atualizado!" : "Jogo guardado na coleção!";
      const reused = result.reusedArt
        ? " Reaproveitei a capa, a contracapa e a arte de fundo que esse jogo já tinha na tua coleção."
        : "";
      if (result.coverError) {
        // O jogo salvou, mas alguma arte não: fica no formulário com o
        // aviso na tela (antes fechava e a capa simplesmente não
        // aparecia, sem o Lucas saber o motivo). Salvar de novo edita
        // o mesmo registro.
        setSavedId(result.id);
        setSaveError(
          `${base} Mas ó: ${result.coverError} Confere o link ou escolhe outra opção na busca e salva de novo — o jogo não duplica.`,
        );
        return;
      }
      onSaved(`${base}${reused}`);
    },
    onError: () => setSaveError("Não consegui salvar agora. Tenta de novo."),
  });

  const s = sectionOf(section);
  // Prévia ao vivo do que foi entendido no campo de horas.
  const hoursPreview = parseHours(hours);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (preparingArt || save.isPending) return;
    if (!title.trim()) {
      setTitleError("Escreve o nome do jogo pra guardar ele.");
      return;
    }
    setTitleError("");
    const parsedHours = parseHours(hours);
    if (parsedHours === "invalid") {
      setHoursError(
        "Não entendi as horas. Pode ser 23:08:14, 23h08, 230814 (horas, minutos e segundos juntinhos) ou só o número de horas — ou deixa em branco.",
      );
      document.getElementById("game-hours")?.focus();
      return;
    }
    setHoursError("");
    setSaveError("");
    setManualErrors({ front: "", back: "", backdrop: "" });

    // A imagem escolhida é baixada aqui no navegador e os bytes vão
    // junto no salvar: na cópia publicada o servidor não baixa de fora
    // (era o link manual que "não acontecia nada"). Se o navegador não
    // conseguir ler a imagem (fonte que bloqueia), o salvar segue só
    // com a URL e o servidor do próprio app tenta baixar; se ele
    // também não conseguir, a mensagem de salvo avisa qual arte faltou
    // — sem serviço externo de imagem no meio (travava a publicação).
    const frontUrl = coverUrl.trim() || selectedArt?.frontUrl || null;
    const backUrl = coverBackFile
      ? null
      : coverBackUrl.trim() || selectedBackCover?.url || selectedArt?.backUrl || null;
    const bgUrl = backdropUrl.trim() || selectedBackdrop?.url || null;
    // Arte que a busca marcou sozinha e o jogo já tem na coleção: o
    // servidor reaproveita a guardada, não precisa baixar de novo.
    const frontWillUse =
      Boolean(coverUrl.trim()) || (Boolean(selectedArt) && (artExplicit || !knownMatch));
    const backWillUse =
      !coverBackFile &&
      (Boolean(coverBackUrl.trim()) ||
        (Boolean(selectedBackCover) && (backCoverExplicit || !knownMatch)) ||
        (Boolean(selectedArt?.backUrl) && (artExplicit || !knownMatch)));
    const backdropWillUse =
      Boolean(backdropUrl.trim()) ||
      (Boolean(selectedBackdrop) && (backdropExplicit || !knownMatch));
    let coverImageData: string | null = null;
    let coverBackImageData: string | null = coverBackFile?.base64 ?? null;
    let backdropImageData: string | null = null;
    const downloads: Array<{
      kind: "front" | "back" | "backdrop";
      label: string;
      manual: boolean;
      run: () => Promise<string>;
    }> = [];
    if (frontUrl && frontWillUse) {
      downloads.push({
        kind: "front",
        label: "capa",
        manual: Boolean(coverUrl.trim()),
        run: () => downloadArtImage(frontUrl, 900),
      });
    }
    if (backUrl && backWillUse) {
      downloads.push({
        kind: "back",
        label: "contracapa",
        manual: Boolean(coverBackUrl.trim()),
        run: () => downloadArtImage(backUrl, 900),
      });
    }
    if (bgUrl && backdropWillUse) {
      downloads.push({
        kind: "backdrop",
        label: "arte de fundo",
        manual: Boolean(backdropUrl.trim()),
        run: () => downloadArtImage(bgUrl, 1100),
      });
    }
    if (downloads.length > 0) {
      setPreparingArt(true);
      const settled = await Promise.allSettled(downloads.map((d) => d.run()));
      setPreparingArt(false);
      // O que o navegador baixou vai em bytes; o que ele não conseguiu
      // ler vai só pela URL pro servidor tentar (ver comentário acima).
      settled.forEach((result, i) => {
        const download = downloads[i];
        if (!download) return;
        if (result.status !== "fulfilled") {
          // Link colado na mão que o navegador não conseguiu baixar:
          // avisa do lado do campo (o servidor ainda tenta pela URL;
          // se ele também não conseguir, o formulário fica aberto).
          if (download.manual) {
            setManualErrors((prev) => ({
              ...prev,
              [download.kind]:
                "Não consegui baixar a imagem desse link aqui no celular. Vou tentar pelo servidor ao salvar — se não der, cola o link direto da imagem (terminando em .jpg ou .png).",
            }));
          }
          return;
        }
        if (download.kind === "front") coverImageData = result.value;
        if (download.kind === "back") coverBackImageData = result.value;
        if (download.kind === "backdrop") backdropImageData = result.value;
      });
    }

    save.mutate({
      section,
      title: title.trim(),
      finishedOn: finishedOn || null,
      hoursSeconds: parsedHours,
      platform: platform.trim() || null,
      rating,
      genre: genre.trim() || null,
      developer: developer.trim() || null,
      releaseOn: releaseOn || null,
      replayNumber:
        section === "rezerados" && replayNumber ? Number(replayNumber) : null,
      platinumTotal:
        section === "platinados" && platinumTotal !== ""
          ? Number(platinumTotal)
          : null,
      // Link colado na mão tem prioridade; senão vai a capa da busca.
      // Os bytes já baixados aqui no navegador vão junto (coverImageData)
      // pro servidor guardar dentro do app.
      coverUrl: frontUrl,
      coverBackUrl: backUrl,
      coverImageData,
      coverBackImageData,
      backdropImageData,
      // Origem da foto: só a que a busca marcou sozinha ("auto") pode
      // ser trocada pela arte real já conhecida desse jogo.
      coverChoice: coverUrl.trim()
        ? "manual"
        : selectedArt
          ? artExplicit
            ? "search"
            : "auto"
          : null,
      coverBackChoice:
        coverBackFile || coverBackUrl.trim()
          ? "manual"
          : selectedBackCover
            ? backCoverExplicit
              ? "search"
              : "auto"
            : selectedArt?.backUrl
              ? artExplicit
                ? "search"
              : "auto"
            : null,
      coverPreviewKey: coverUrl.trim() ? null : (selectedArt?.previewKey ?? null),
      coverBackPreviewKey: coverBackUrl.trim()
        ? null
        : (selectedBackCover?.previewKey ??
          selectedArt?.backPreviewKey ??
          null),
      backdropPreviewKey: backdropUrl.trim()
        ? null
        : (selectedBackdrop?.previewKey ?? null),
      backdropUrl: bgUrl,
      backdropChoice: backdropUrl.trim()
        ? "manual"
        : selectedBackdrop
          ? backdropExplicit
            ? "search"
            : "auto"
          : null,
      boxFormat: boxFormat ? (boxFormat as BoxFormatKey) : null,
      themeUrl: themeUrl.trim() || null,
      // Bonequinho/elemento 3D sob medida: se o Lucas gerou na área
      // personalizada (foto/texto), vale sempre ele; senão vale o da
      // busca automática ou o já guardado no registro.
      mascotSpec: mascotEdited
        ? customMascot
        : artSearch && searchedKey === searchKeyNow
          ? artSearch.mascot
          : game && title.trim() === game.title
            ? game.mascotSpec
            : null,
    });
  }

  const inputCls =
    "w-full rounded-2xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5 text-base outline-none placeholder:text-[var(--dim)] focus:border-[var(--accent)]";
  const labelCls = "mb-1.5 block text-sm font-semibold text-[var(--dim)]";

  return (
    <Sheet title={game ? `Editar ${game.title}` : "Adicionar jogo"} onClose={onClose}>
      <form onSubmit={submit} className="px-5 pt-6 pb-6" noValidate>
        <div className="flex items-start justify-between gap-3">
          <h2 className="font-[family-name:var(--font-display)] text-2xl font-extrabold">
            {game ? "Editar jogo" : "Adicionar jogo"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar formulário"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--surface-2)]"
          >
            <X size={19} />
          </button>
        </div>

        <div className="mt-4 grid grid-cols-4 gap-1.5" role="group" aria-label="Seção do jogo">
          {SECTIONS.map((opt) => (
            <button
              key={opt.key}
              type="button"
              onClick={() => setSection(opt.key)}
              aria-pressed={section === opt.key}
              className={`rounded-xl px-1 py-2 text-sm font-bold transition ${
                section === opt.key
                  ? "text-[#141a38] shadow"
                  : "bg-[var(--surface-2)] text-[var(--dim)]"
              }`}
              style={section === opt.key ? { backgroundColor: opt.color } : undefined}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <div className="mt-5 space-y-4">
          <div>
            <label htmlFor="game-title" className={labelCls}>
              Título do jogo *
            </label>
            <input
              maxLength={160}
              id="game-title"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                invalidateArt(e.target.value, platform);
              }}
              onBlur={() => {
                // Jogo novo: já vai atrás da capa ao sair do título.
                if (
                  !game &&
                  title.trim().length >= 3 &&
                  searchedKey !== searchKeyNow &&
                  artStatus !== "loading"
                ) {
                  void searchArt(false);
                }
              }}
              placeholder="Ex.: Chrono Trigger"
              className={inputCls}
            />
            {titleError && (
              <p role="alert" className="mt-1.5 text-sm font-medium text-red-500">
                {titleError}
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="game-date" className={labelCls}>
                {s.dateLabel}
              </label>
              <input
                id="game-date"
                type="date"
                value={finishedOn}
                onChange={(e) => setFinishedOn(e.target.value)}
                className={inputCls}
              />
            </div>
            <div>
              <label htmlFor="game-hours" className={labelCls}>
                Horas de jogo
              </label>
              <input
                id="game-hours"
                value={hours}
                onChange={(e) => {
                  setHours(e.target.value);
                  setHoursError("");
                }}
                onBlur={() => {
                  // Normaliza pra HH:MM:SS ao sair do campo, pra conferir.
                  if (hoursPreview != null && hoursPreview !== "invalid") {
                    setHours(fmtHoursFull(hoursPreview));
                  }
                }}
                placeholder="23:08:14 ou 230814"
                inputMode="text"
                autoComplete="off"
                autoCapitalize="off"
                spellCheck={false}
                aria-invalid={hoursPreview === "invalid" || undefined}
                aria-describedby="game-hours-hint"
                className={inputCls}
              />
            </div>
          </div>
          <div id="game-hours-hint" className="-mt-2" aria-live="polite">
            {hoursError ? (
              <p role="alert" className="text-sm font-medium text-red-500">
                {hoursError}
              </p>
            ) : hours.trim() && hoursPreview != null && hoursPreview !== "invalid" ? (
              <p className="text-sm font-semibold text-emerald-600 dark:text-emerald-400">
                Entendi: {fmtHoursFull(hoursPreview)} de jogo
              </p>
            ) : hours.trim() ? (
              <p className="text-sm font-medium text-amber-600 dark:text-amber-400">
                Não entendi esse formato. Pode ser 23:08:14, 23h08, 230814 ou
                só o número de horas.
              </p>
            ) : (
              <p className="text-xs text-[var(--dim)]">
                Pode digitar 23:08:14, 23h08, 230814 ou só o número de horas.
              </p>
            )}
          </div>

          <div>
            <span className={labelCls}>Nota</span>
            <div className="flex items-center gap-1" role="group" aria-label="Nota em estrelas">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setRating(rating === n ? null : n)}
                  aria-label={`Nota ${n} de 5`}
                  aria-pressed={rating === n}
                  className="flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--surface-2)]"
                >
                  <Star
                    size={24}
                    className={
                      rating != null && n <= rating
                        ? "fill-[var(--star)] text-[var(--star)]"
                        : "text-[var(--dim)] opacity-50"
                    }
                  />
                </button>
              ))}
              <span className="ml-2 text-sm text-[var(--dim)]">
                {rating != null ? `${rating} de 5` : "Sem nota"}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="game-platform" className={labelCls}>
                Plataforma
              </label>
              <input
                maxLength={60}
                id="game-platform"
                value={platform}
                onChange={(e) => {
                  setPlatform(e.target.value);
                  invalidateArt(title, e.target.value);
                }}
                placeholder="PC, PS3, Mega Drive, Switch…"
                list="platform-suggestions"
                className={inputCls}
              />
              <datalist id="platform-suggestions">
                {[
                  "PC",
                  "PS1",
                  "PS2",
                  "PS3",
                  "PS4",
                  "PS5",
                  "Xbox clássico",
                  "Xbox 360",
                  "Xbox One",
                  "Xbox Series",
                  "NES",
                  "SNES",
                  "Nintendo 64",
                  "GameCube",
                  "Wii",
                  "Wii U",
                  "Switch",
                  "Game Boy",
                  "GBA",
                  "DS",
                  "3DS",
                  "Master System",
                  "Mega Drive",
                  "Saturn",
                  "Dreamcast",
                  "Atari 2600",
                  "Celular",
                ].map((p) => (
                  <option key={p} value={p} />
                ))}
              </datalist>
            </div>
            <div>
              <label htmlFor="game-genre" className={labelCls}>
                Gênero
              </label>
              <input
                maxLength={80}
                id="game-genre"
                value={genre}
                onChange={(e) => setGenre(e.target.value)}
                placeholder="RPG, Terror…"
                className={inputCls}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="game-developer" className={labelCls}>
                Desenvolvedora
              </label>
              <input
                maxLength={120}
                id="game-developer"
                value={developer}
                onChange={(e) => setDeveloper(e.target.value)}
                placeholder="Quem fez o jogo"
                className={inputCls}
              />
            </div>
            <div>
              <label htmlFor="game-release" className={labelCls}>
                Lançamento
              </label>
              <input
                id="game-release"
                type="date"
                value={releaseOn}
                onChange={(e) => {
                  setReleaseOn(e.target.value);
                  setSearchYearOverride(null);
                }}
                onBlur={() => {
                  // Preencheu ou mudou a data de lançamento: busca com IA
                  // usando título + data, mesmo sem plataforma preenchida.
                  if (
                    title.trim().length >= 3 &&
                    searchedKey !== searchKeyNow &&
                    artStatus !== "loading"
                  ) {
                    void searchArt(true);
                  }
                }}
                className={inputCls}
              />
              <p className="mt-1.5 text-xs text-[var(--dim)]">
                O ano ajuda a identificar o jogo certo — tipo God of War
                de 2005 (clássico) x 2018 (novo).
              </p>
            </div>
          </div>

          {section === "rezerados" && (
            <div>
              <label htmlFor="game-replay" className={labelCls}>
                Número do rezeramento
              </label>
              <input
                type="number"
                min={1}
                max={999}
                id="game-replay"
                value={replayNumber}
                onChange={(e) => setReplayNumber(e.target.value)}
                placeholder="2 = segunda vez zerado"
                className={inputCls}
              />
            </div>
          )}

          {section === "platinados" && (
            <div>
              <label htmlFor="game-platinum" className={labelCls}>
                Total de platinas
              </label>
              <input
                type="number"
                min={0}
                max={9999}
                id="game-platinum"
                value={platinumTotal}
                onChange={(e) => setPlatinumTotal(e.target.value)}
                placeholder="Quantas platinas tu tem no total"
                className={inputCls}
              />
            </div>
          )}

          <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface-2)] p-4">
            <span className={labelCls}>Foto do jogo</span>
            <p className="text-sm text-[var(--dim)]">
              Não precisa caçar imagem: com o título, a plataforma e o
              ano de lançamento, o app identifica qual jogo é e vai atrás
              de capa, contracapa e arte de fundo sozinho — tu só escolhe.
            </p>
            {knownMatch && (
              <p className="mt-3 rounded-2xl bg-[var(--bg)] p-3 text-sm font-medium">
                Esse jogo já tem arte real na tua coleção (em{" "}
                {sectionOf(knownMatch.section).label}) — ao salvar,
                reaproveito a capa, a contracapa e a arte de fundo do
                card dele aqui também. Se tu escolher outra foto ou
                colar um link, vale a tua escolha.
              </p>
            )}
            <button
              type="button"
              onClick={() => void searchArt(true)}
              disabled={artStatus === "loading"}
              className="mt-3 flex w-full items-center justify-center gap-2 rounded-2xl px-5 py-3 text-base font-extrabold text-[#141a38] shadow-md transition active:scale-[0.99] disabled:opacity-60"
              style={{ backgroundColor: s.color }}
            >
              <Search size={19} />
              {artStatus === "loading"
                ? "Procurando a capa…"
                : artSearch
                  ? "Buscar capa de novo"
                  : "Buscar capa automaticamente"}
            </button>
            <div aria-live="polite">
              {artStatus === "error" && (
                <p role="alert" className="mt-3 text-sm font-medium text-red-500">
                  A busca tropeçou agora. Confere a conexão e tenta de novo —
                  ou cola o link da imagem aqui embaixo.
                </p>
              )}
              {artSearch?.message && (
                <p className="mt-3 text-sm font-medium text-amber-600 dark:text-amber-400">
                  {artSearch.message}
                </p>
              )}
              {artSearch?.identified && (
                <div className="mt-3 rounded-2xl bg-[var(--bg)] p-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm">
                      Entendi que é:{" "}
                      <strong>
                        {artSearch.identified.title}
                        {artSearch.identified.platform
                          ? ` — ${artSearch.identified.platform}`
                          : ""}
                        {artSearch.identified.year
                          ? ` · ${artSearch.identified.year}`
                          : ""}
                      </strong>
                      {artSearch.identified.character
                        ? ` · bonequinho: ${artSearch.identified.character}`
                        : ""}
                    </p>
                    {artSearch.identified.source === "ia" && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[var(--accent)]/15 px-2 py-0.5 text-[11px] font-bold text-[var(--accent)]">
                        <Sparkles size={12} /> Gemini IA
                      </span>
                    )}
                  </div>
                  {artSearch.identified.note && (
                    <p className="mt-1 text-xs text-[var(--dim)]">
                      {artSearch.identified.note}
                    </p>
                  )}
                </div>
              )}
              {artSearch && artSearch.alternatives.length > 0 && (
                <div className="mt-3">
                  <p className="text-sm font-semibold">
                    Esse nome tem mais de um jogo — é qual deles?
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {artSearch.alternatives.map((alt) => (
                      <button
                        key={`${alt.title}|${alt.platform}|${alt.year}`}
                        type="button"
                        onClick={() => chooseAlternative(alt)}
                        disabled={artStatus === "loading"}
                        className="rounded-full bg-[var(--bg)] px-3.5 py-2 text-sm font-bold ring-1 ring-[var(--border)] transition active:scale-[0.98] disabled:opacity-60"
                      >
                        {alt.label}
                      </button>
                    ))}
                  </div>
                  <p className="mt-1.5 text-xs text-[var(--dim)]">
                    Toca no certo que eu busco capa, contracapa, fundo e
                    bonequinho dele. Preencher o ano de lançamento também
                    resolve.
                  </p>
                </div>
              )}
              {artSearch && artSearch.results.length > 0 && (
                <>
                  <p className="mt-3 text-sm font-semibold">
                    Achei {artSearch.results.length}{" "}
                    {artSearch.results.length === 1 ? "opção" : "opções"} —
                    toca na que tu quer usar:
                  </p>
                  <div className="mt-2 grid grid-cols-4 gap-2">
                    {artSearch.results.map((result) => (
                      <button
                        key={result.id}
                        type="button"
                        onClick={() => {
                          setArtExplicit(true);
                          setSelectedArtId(
                            selectedArtId === result.id ? null : result.id,
                          );
                        }}
                        aria-pressed={selectedArtId === result.id}
                        aria-label={`Usar capa: ${result.label}`}
                        className={`overflow-hidden rounded-xl text-left transition ${
                          selectedArtId === result.id
                            ? "ring-4 ring-[var(--accent)]"
                            : "opacity-80 ring-1 ring-[var(--border)]"
                        }`}
                      >
                        <ArtOptionImage
                          src={result.previewUrl}
                          fallbackSrc={result.frontUrl}
                          alt={`Capa: ${result.label}`}
                          className="aspect-[3/4] w-full object-cover"
                        />
                        <span className="block px-1.5 py-1 text-[11px] leading-tight font-semibold">
                          {result.label}
                          {result.backUrl ? " · com contracapa" : ""}
                        </span>
                      </button>
                    ))}
                  </div>
                  <p className="mt-2 text-sm text-[var(--dim)]">
                    {selectedArt && knownMatch && !artExplicit && !coverUrl.trim()
                      ? "A busca achou essa opção, mas esse jogo já tem arte real na coleção — ao salvar, vale a capa e a contracapa dele. Toca numa opção se quiser usar ela no lugar."
                      : selectedArt
                        ? `Vai usar: ${selectedArt.label}. Ao salvar, a imagem fica guardada no app. Toca de novo nela pra não usar foto automática.`
                        : "Nenhuma foto automática escolhida — vale o link manual aqui embaixo, ou a capinha desenhada."}
                  </p>
                </>
              )}
              {artSearch && (
                <>
                  <p className="mt-4 text-sm font-semibold">
                    Contracapa — o verso da caixinha 3D. Toca na que tu
                    quer usar:
                  </p>
                  {artSearch.backCovers.length > 0 ? (
                    <>
                      <div className="mt-2 grid grid-cols-4 gap-2">
                        {artSearch.backCovers.map((back) => (
                          <button
                            key={back.id}
                            type="button"
                            onClick={() => {
                              setBackCoverExplicit(true);
                              setSelectedBackCoverId(
                                selectedBackCoverId === back.id ? null : back.id,
                              );
                            }}
                            aria-pressed={selectedBackCoverId === back.id}
                            aria-label={`Usar contracapa: ${back.label}`}
                            className={`overflow-hidden rounded-xl text-left transition ${
                              selectedBackCoverId === back.id
                                ? "ring-4 ring-[var(--accent)]"
                                : "opacity-80 ring-1 ring-[var(--border)]"
                            }`}
                          >
                            <ArtOptionImage
                              src={back.previewUrl}
                              fallbackSrc={back.url}
                              alt={`Contracapa: ${back.label}`}
                              className="aspect-[3/4] w-full object-cover"
                            />
                            <span className="block px-1.5 py-1 text-[11px] leading-tight font-semibold">
                              {back.label}
                            </span>
                          </button>
                        ))}
                      </div>
                      <p className="mt-2 text-sm text-[var(--dim)]">
                        {selectedBackCover
                          ? `Verso da caixinha: ${selectedBackCover.label}. Ao salvar, a imagem fica guardada no app. Toca de novo nela pra não usar.`
                          : knownMatch?.coverKey && BACK_COVERS[knownMatch.coverKey]
                            ? "Esse jogo já tem contracapa real na coleção — ao salvar, ela é reaproveitada aqui também."
                            : "Nenhuma contracapa automática escolhida — vale o link manual aqui embaixo, ou a contracapa criada pelo app."}
                      </p>
                    </>
                  ) : (
                    <p className="mt-2 text-sm text-[var(--dim)]">
                      {knownMatch?.coverKey && BACK_COVERS[knownMatch.coverKey]
                        ? "Esse jogo já tem contracapa real na coleção — ao salvar, ela é reaproveitada aqui também."
                        : game?.coverBackUrl ||
                            (game?.coverKey && BACK_COVERS[game.coverKey])
                          ? "Esse jogo já tem contracapa real — ela continua valendo. Se quiser trocar, cola um link aqui embaixo."
                          : "Não achei uma contracapa real confiável desse jogo. Sem problema: o app cria uma contracapa com a arte e a ficha dele como reserva — ou cola um link aqui embaixo."}
                    </p>
                  )}
                </>
              )}
              {artSearch && artSearch.backdrops.length > 0 && (
                <>
                  <p className="mt-4 text-sm font-semibold">
                    Arte de fundo do card 3D — cenário do jogo, diferente
                    da capa. Toca na que tu quer atrás da caixinha:
                  </p>
                  <div className="mt-2 grid grid-cols-4 gap-2">
                    {artSearch.backdrops.map((backdrop) => (
                      <button
                        key={backdrop.id}
                        type="button"
                        onClick={() => {
                          setBackdropExplicit(true);
                          setSelectedBackdropId(
                            selectedBackdropId === backdrop.id ? null : backdrop.id,
                          );
                        }}
                        aria-pressed={selectedBackdropId === backdrop.id}
                        aria-label={`Usar arte de fundo: ${backdrop.label}`}
                        className={`overflow-hidden rounded-xl text-left transition ${
                          selectedBackdropId === backdrop.id
                            ? "ring-4 ring-[var(--accent)]"
                            : "opacity-80 ring-1 ring-[var(--border)]"
                        }`}
                      >
                        <ArtOptionImage
                          src={backdrop.previewUrl}
                          fallbackSrc={backdrop.url}
                          alt={`Arte de fundo: ${backdrop.label}`}
                          className="aspect-[4/3] w-full object-cover"
                        />
                        <span className="block px-1.5 py-1 text-[11px] leading-tight font-semibold">
                          {backdrop.label}
                        </span>
                      </button>
                    ))}
                  </div>
                  <p className="mt-2 text-sm text-[var(--dim)]">
                    {selectedBackdrop
                      ? `Fundo do card: ${selectedBackdrop.label}. Ao salvar, a imagem fica guardada no app. Toca de novo nela pra não usar.`
                      : "Sem arte de fundo automática — o card usa o cenário de cores do gênero, ou o link manual aqui embaixo."}
                  </p>
                </>
              )}
              {artSearch &&
                (artSearch.suggestion.platform ||
                  artSearch.suggestion.genre ||
                  artSearch.suggestion.developer ||
                  artSearch.suggestion.releaseOn ||
                  artSearch.suggestion.themeUrl) && (
                  <div className="mt-3 rounded-2xl bg-[var(--bg)] p-3">
                    <p className="text-sm font-semibold">
                      Também achei dados desse jogo:
                    </p>
                    <ul className="mt-1 space-y-0.5 text-sm text-[var(--dim)]">
                      {artSearch.suggestion.platform && (
                        <li>Plataforma: {artSearch.suggestion.platform}</li>
                      )}
                      {artSearch.suggestion.genre && (
                        <li>Gênero: {artSearch.suggestion.genre}</li>
                      )}
                      {artSearch.suggestion.developer && (
                        <li>Desenvolvedora: {artSearch.suggestion.developer}</li>
                      )}
                      {artSearch.suggestion.releaseOn && (
                        <li>
                          Lançamento: {fmtDate(artSearch.suggestion.releaseOn)}
                        </li>
                      )}
                      {artSearch.suggestion.themeUrl && (
                        <li>
                          Música tema:{" "}
                          {artSearch.suggestion.themeTitle ?? "vídeo no YouTube"}
                        </li>
                      )}
                    </ul>
                    <p className="mt-1 text-xs text-[var(--dim)]">
                      Confere antes de usar: o lançamento pode ser o da versão
                      atual do jogo, não o original.
                    </p>
                    <button
                      type="button"
                      onClick={applySuggestion}
                      className="mt-2 rounded-xl bg-[var(--surface-2)] px-4 py-2 text-sm font-bold"
                    >
                      Preencher o que estiver vazio
                    </button>
                    {suggestionNote && (
                      <p className="mt-2 text-sm font-medium text-emerald-600 dark:text-emerald-400">
                        {suggestionNote}
                      </p>
                    )}
                  </div>
                )}
              {artSearch &&
                (() => {
                  const aiMascot = artSearch.mascot;
                  const kind = mascotKindOf({
                    title,
                    genre: genre || artSearch.suggestion.genre,
                    developer: developer || artSearch.suggestion.developer,
                    coverKey: knownMatch?.coverKey ?? game?.coverKey ?? null,
                  } as Game);
                  const library = LIBRARY_MASCOT_KINDS.has(kind);
                  if (!aiMascot && !library) return null;
                  const isElement =
                    aiMascot &&
                    (aiMascot.archetype === "objeto" ||
                      aiMascot.archetype === "veiculo");
                  return (
                    <div className="mt-3 flex items-center gap-3 rounded-2xl bg-[var(--bg)] p-3">
                      <svg
                        viewBox="0 0 120 120"
                        className="h-16 w-16 shrink-0"
                        aria-hidden
                        focusable="false"
                      >
                        {aiMascot ? (
                          <MascotSpecArt spec={aiMascot} />
                        ) : (
                          <MascotArt kind={kind} />
                        )}
                      </svg>
                      <div className="min-w-0 text-sm">
                        <p className="font-semibold">
                          {isElement
                            ? "Elemento 3D do card: "
                            : "Bonequinho do card: "}
                          {aiMascot ? aiMascot.name : MASCOT_LABELS[kind].short}
                        </p>
                        <p className="text-[var(--dim)]">
                          {aiMascot
                            ? `${aiMascot.description} Criado pela Gemini IA em 3D animado no canto do card — fica guardado com o jogo.`
                            : `${MASCOT_LABELS[kind].full}, em 3D animado no canto do card (reserva da biblioteca).`}
                        </p>
                      </div>
                    </div>
                  );
                })()}
            </div>
          </div>

          <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface-2)] p-4">
            <div className="flex items-center justify-between gap-2">
              <span className={labelCls}>Bonequinho ou elemento 3D (Gemini IA)</span>
              <span className="mb-1.5 inline-flex items-center gap-1 rounded-full bg-[var(--accent)]/15 px-2 py-0.5 text-[11px] font-bold text-[var(--accent)]">
                <Sparkles size={12} /> Foto ou texto
              </span>
            </div>
            <p className="text-sm text-[var(--dim)]">
              A IA já gera automaticamente pelo nome e ano do jogo, mas se
              quiser personalizar, digita o que tu quer (personagem ou item
              famoso) e/ou manda uma foto de referência pra ela se basear.
            </p>

            {/* Prévia 3D ao vivo do modelo atual/gerado */}
            <div className="mt-3 flex items-center gap-3 rounded-2xl bg-[var(--bg)] p-3">
              <div className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-gradient-to-br from-[#1b2450] via-[#232c63] to-[#3b2a6e] shadow-inner">
                <SafeBoundary fallback={null}>
                  <Mascot3DPreview
                    spec={activeMascotSpec}
                    fallbackKind={mascotKindOf({
                      title,
                      genre: genre || artSearch?.suggestion.genre || null,
                      developer: developer || artSearch?.suggestion.developer || null,
                      coverKey: knownMatch?.coverKey ?? game?.coverKey ?? null,
                    } as Game)}
                  />
                </SafeBoundary>
              </div>
              <div className="min-w-0 flex-1 text-sm">
                <p className="font-bold">
                  {activeMascotSpec
                    ? `${
                        activeMascotSpec.archetype === "objeto" ||
                        activeMascotSpec.archetype === "veiculo"
                          ? "Elemento 3D: "
                          : "Bonequinho 3D: "
                      }${activeMascotSpec.name}`
                    : "Prévia automática"}
                </p>
                <p className="mt-0.5 text-xs leading-relaxed text-[var(--dim)]">
                  {activeMascotSpec
                    ? activeMascotSpec.description
                    : "Sem modelo personalizado ainda — gera abaixo com texto ou foto, ou usa o automático da busca."}
                </p>
              </div>
            </div>

            <div className="mt-3 space-y-3">
              <div>
                <label htmlFor="mascot-custom-prompt" className="mb-1 block text-xs font-semibold text-[var(--dim)]">
                  O que você quer procurar ou gerar? (opcional)
                </label>
                <input
                  id="mascot-custom-prompt"
                  value={mascotPrompt}
                  onChange={(e) => setMascotPrompt(e.target.value)}
                  maxLength={350}
                  placeholder="Ex.: Chris Redfield Resident Evil 1 PS1, logo Umbrella, Pokébola…"
                  className={inputCls}
                />
                <button
                  type="button"
                  onClick={() => void handleSearchMascotWebImages()}
                  disabled={mascotWebBusy || mascotLinkBusy}
                  className="mt-2 flex w-full items-center justify-center gap-2 rounded-2xl border border-[var(--border)] bg-[var(--bg)] px-4 py-2 text-xs font-bold text-[var(--text)] transition hover:border-[var(--accent)] disabled:opacity-60"
                >
                  <Globe size={15} />
                  {mascotWebBusy
                    ? "Procurando fotos na internet…"
                    : "Buscar foto na internet pelo texto acima"}
                </button>
              </div>

              {mascotWebResults.length > 0 && (
                <div className="rounded-2xl bg-[var(--bg)] p-2.5 ring-1 ring-[var(--border)]">
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[var(--dim)]">
                      {mascotWebSubject
                        ? `Fotos encontradas: ${mascotWebSubject}`
                        : "Fotos encontradas na internet"}{" "}
                      (toca numa pra virar 3D)
                    </span>
                    <button
                      type="button"
                      onClick={() => setMascotWebResults([])}
                      className="text-xs font-semibold text-[var(--dim)] hover:text-[var(--text)]"
                    >
                      Fechar
                    </button>
                  </div>
                  <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                    {mascotWebResults.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        disabled={mascotLinkBusy}
                        onClick={() => void handleMascotUrlPick(item.url, item.label)}
                        title={item.label}
                        className="group flex flex-col overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface-2)] text-left transition hover:border-[var(--accent)] disabled:opacity-60"
                      >
                        <div className="flex aspect-square w-full items-center justify-center overflow-hidden bg-black/20 p-1">
                          <img
                            src={item.previewUrl}
                            alt={item.label}
                            loading="lazy"
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-contain transition group-hover:scale-105"
                          />
                        </div>
                        <span className="truncate px-1.5 py-1 text-[10px] font-semibold text-[var(--dim)]">
                          {item.source}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <span className="mb-1 block text-xs font-semibold text-[var(--dim)]">
                  Foto de referência: envie do PC/celular ou cole o link da imagem
                </span>
                <input
                  ref={mascotFileInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0] ?? null;
                    void handleMascotPhotoPick(file);
                    e.target.value = "";
                  }}
                />
                {mascotRef ? (
                  <div className="space-y-2 rounded-2xl bg-[var(--bg)] p-2.5 ring-1 ring-[var(--border)]">
                    <div className="flex items-center gap-3">
                      <img
                        src={
                          photoMode === "cutout"
                            ? mascotRef.cutoutDataUrl
                            : mascotRef.previewUrl
                        }
                        alt="Foto de referência enviada"
                        className="h-14 w-14 shrink-0 rounded-xl bg-[var(--surface-2)] object-contain p-1 shadow"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold">{mascotRef.fileName}</p>
                        <p className="text-xs text-[var(--dim)]">
                          {photoMode === "cutout"
                            ? "Fundo removido automaticamente: peça 3D fiel girando!"
                            : "A IA vai criar um bonequinho/forma estilizada inspirada na foto."}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setMascotRef(null)}
                        aria-label="Remover foto de referência"
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--surface-2)] text-[var(--dim)]"
                      >
                        <X size={16} />
                      </button>
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        onClick={() => switchPhotoMode("cutout")}
                        className={`rounded-xl px-2.5 py-1.5 text-xs font-bold transition ${
                          photoMode === "cutout"
                            ? "bg-[var(--accent)] text-[var(--on-accent)] shadow-sm"
                            : "bg-[var(--surface-2)] text-[var(--dim)]"
                        }`}
                      >
                        3D fiel à foto
                      </button>
                      <button
                        type="button"
                        onClick={() => switchPhotoMode("stylized")}
                        className={`rounded-xl px-2.5 py-1.5 text-xs font-bold transition ${
                          photoMode === "stylized"
                            ? "bg-[var(--accent)] text-[var(--on-accent)] shadow-sm"
                            : "bg-[var(--surface-2)] text-[var(--dim)]"
                        }`}
                      >
                        Estilizado pela IA
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => mascotFileInputRef.current?.click()}
                    className="flex w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-[var(--border)] bg-[var(--bg)] px-4 py-2.5 text-sm font-bold text-[var(--text)] transition hover:border-[var(--accent)]"
                  >
                    <ImagePlus size={18} /> Enviar foto do PC ou celular
                  </button>
                )}

                <div className="mt-2 flex gap-2">
                  <input
                    type="url"
                    value={mascotLinkInput}
                    onChange={(e) => setMascotLinkInput(e.target.value)}
                    placeholder="Ou cola o link (URL) da imagem aqui…"
                    className={`${inputCls} min-w-0 flex-1`}
                  />
                  <button
                    type="button"
                    disabled={mascotLinkBusy || !mascotLinkInput.trim()}
                    onClick={() => void handleMascotUrlPick(mascotLinkInput)}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-2xl border border-[var(--border)] bg-[var(--bg)] px-3.5 text-xs font-bold text-[var(--text)] transition hover:border-[var(--accent)] disabled:opacity-50"
                  >
                    <Link2 size={15} />
                    {mascotLinkBusy ? "Carregando…" : "Usar link"}
                  </button>
                </div>
              </div>

              {mascotError && (
                <p role="alert" className="text-sm font-medium text-red-500">
                  {mascotError}
                </p>
              )}

              <button
                type="button"
                onClick={() => void handleGenerateCustomMascot()}
                disabled={mascotBusy}
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[var(--accent)] px-4 py-3 text-sm font-extrabold text-[var(--on-accent)] shadow transition active:scale-[0.99] disabled:opacity-60"
              >
                <Sparkles size={17} />
                {mascotBusy
                  ? "Criando modelo 3D com Gemini IA…"
                  : activeMascotSpec
                    ? "Gerar outro modelo 3D com Gemini IA"
                    : "Gerar modelo 3D com Gemini IA"}
              </button>
            </div>
          </div>

          <div>
            <label htmlFor="game-cover" className={labelCls}>
              Link da capa (alternativa manual)
            </label>
            <input
              maxLength={2000}
              id="game-cover"
              value={coverUrl}
              onChange={(e) => {
                setCoverUrl(e.target.value);
                setManualErrors((prev) => ({ ...prev, front: "" }));
              }}
              placeholder="Cola o link da imagem da capinha"
              inputMode="url"
              className={inputCls}
            />
            <p className="mt-1.5 text-sm text-[var(--dim)]">
              {selectedArt
                ? "Se colar um link aqui, ele vale no lugar da capa automática."
                : game
                  ? "Deixa em branco pra manter a capa atual."
                  : "Sem foto automática nem link, o jogo ganha uma capinha desenhada com o título."}
            </p>
            <ManualArtPreview url={coverUrl} label="capa" />
            {manualErrors.front && (
              <p role="alert" className="mt-2 text-sm font-medium text-red-500">
                {manualErrors.front}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="game-cover-back" className={labelCls}>
              Contracapa — link ou foto do dispositivo (opcional)
            </label>
            <input
              maxLength={2000}
              id="game-cover-back"
              value={coverBackUrl}
              onChange={(e) => {
                setCoverBackUrl(e.target.value);
                if (e.target.value.trim()) setCoverBackFile(null);
                setManualErrors((prev) => ({ ...prev, back: "" }));
              }}
              placeholder="Cola o link da imagem do verso da caixinha"
              inputMode="url"
              className={inputCls}
            />
            <input
              ref={coverBackFileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0] ?? null;
                void handleCoverBackFilePick(file);
                e.target.value = "";
              }}
            />
            {coverBackFile ? (
              <div className="mt-2.5 flex items-center gap-3 rounded-2xl bg-[var(--surface-2)] p-2.5 ring-1 ring-[var(--border)]">
                <img
                  src={coverBackFile.previewUrl}
                  alt="Prévia da contracapa escolhida"
                  className="h-20 w-16 shrink-0 rounded-xl object-cover shadow"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">{coverBackFile.fileName}</p>
                  <p className="text-xs text-[var(--dim)]">
                    Foto pronta pra salvar no verso da caixinha 3D.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setCoverBackFile(null)}
                  aria-label="Remover foto da contracapa"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--bg)] text-[var(--dim)]"
                >
                  <X size={16} />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => coverBackFileInputRef.current?.click()}
                className="mt-2 flex w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-[var(--border)] bg-[var(--surface-2)] px-4 py-2.5 text-sm font-bold text-[var(--text)] transition hover:border-[var(--accent)]"
              >
                <ImagePlus size={18} /> Enviar foto do PC ou celular
              </button>
            )}
            <p className="mt-1.5 text-sm text-[var(--dim)]">
              {selectedBackCover
                ? "Se colar um link ou enviar foto aqui, ela vale no lugar da contracapa automática."
                : game
                  ? "Deixa em branco pra manter a contracapa atual. É ela que aparece atrás da caixa 3D."
                  : "É a imagem que aparece atrás da caixa 3D. Sem link nem foto, se esse jogo já tiver contracapa real na coleção ela é reaproveitada; senão o app cria uma contracapa com a arte e a ficha do jogo."}
            </p>
            <ManualArtPreview url={coverBackUrl} label="contracapa" />
            {manualErrors.back && (
              <p role="alert" className="mt-2 text-sm font-medium text-red-500">
                {manualErrors.back}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="game-backdrop" className={labelCls}>
              Link da arte de fundo do card (opcional)
            </label>
            <input
              maxLength={2000}
              id="game-backdrop"
              value={backdropUrl}
              onChange={(e) => {
                setBackdropUrl(e.target.value);
                setManualErrors((prev) => ({ ...prev, backdrop: "" }));
              }}
              placeholder="Cola o link de um cenário/cena do jogo"
              inputMode="url"
              className={inputCls}
            />
            <p className="mt-1.5 text-sm text-[var(--dim)]">
              É a imagem temática atrás da caixinha 3D, diferente da capa
              e da contracapa. {selectedBackdrop
                ? "Se colar um link aqui, ele vale no lugar da arte automática."
                : game
                  ? "Deixa em branco pra manter a arte atual."
                  : "Sem arte automática nem link, o card usa o cenário de cores do gênero."}
            </p>
            <ManualArtPreview url={backdropUrl} label="arte de fundo" />
            {manualErrors.backdrop && (
              <p role="alert" className="mt-2 text-sm font-medium text-red-500">
                {manualErrors.backdrop}
              </p>
            )}
          </div>

          <div>
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="game-theme" className={labelCls}>
                Música tema (automática pela IA ou link manual)
              </label>
            </div>
            <input
              maxLength={2000}
              id="game-theme"
              value={themeUrl}
              onChange={(e) => {
                setThemeUrl(e.target.value);
                themeManualRef.current = Boolean(e.target.value.trim());
                setThemeNote("");
                setThemeError("");
              }}
              placeholder="Link de áudio (.mp3) ou do YouTube"
              inputMode="url"
              className={inputCls}
            />
            <button
              type="button"
              onClick={() => void handleFindThemeWithAi()}
              disabled={themeBusy || !title.trim()}
              className="mt-2 flex w-full items-center justify-center gap-2 rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] px-4 py-2 text-xs font-bold text-[var(--text)] transition hover:border-[var(--accent)] disabled:opacity-50"
            >
              <Music size={15} />
              {themeBusy
                ? "Buscando música tema com Gemini IA…"
                : themeUrl.trim()
                  ? "Buscar outra música tema com Gemini IA"
                  : "Buscar música tema com Gemini IA"}
            </button>
            {themeNote && (
              <p className="mt-1.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                {themeNote}
              </p>
            )}
            {themeError && (
              <p role="alert" className="mt-1.5 text-xs font-medium text-red-500">
                {themeError}
              </p>
            )}
            <p className="mt-1.5 text-sm text-[var(--dim)]">
              {(game?.coverKey && THEMES[game.coverKey]) ||
              (knownMatch?.coverKey && THEMES[knownMatch.coverKey])
                ? "Esse jogo já tem tema embutido tocando na ficha. Cola um link aqui só se quiser trocar a música; apagando o link, volta o tema embutido."
                : "A IA já busca a música tema automaticamente pelo nome e ano do jogo (e tu pode trocar quando quiser)."}
            </p>
          </div>

          <div>
            <label htmlFor="game-box-format" className={labelCls}>
              Formato da caixinha
            </label>
            <div className="flex items-center gap-4">
              <div className="min-w-0 flex-1">
                <select
                  id="game-box-format"
                  value={boxFormat}
                  onChange={(e) => setBoxFormat(e.target.value)}
                  className={inputCls}
                >
                  <option value="">
                    Automático pela plataforma ({detectBoxFormat(platform || null).label})
                  </option>
                  {BOX_FORMATS.map((f) => (
                    <option key={f.key} value={f.key}>
                      {f.label}
                    </option>
                  ))}
                </select>
                <p className="mt-1.5 text-sm text-[var(--dim)]">
                  A caixinha 3D imita a caixa original da plataforma: Nintendo,
                  Mega Drive, Atari e por aí vai. Se quiser outro formato,
                  escolhe aqui.
                </p>
              </div>
              <BoxPreview
                spec={boxFormat ? boxFormatSpec(boxFormat as BoxFormatKey) : detectBoxFormat(platform || null)}
                title={title.trim() || "Nome do jogo"}
                game={game}
                coverSrcOverride={
                  coverUrl.trim() && isPublicHttpUrl(coverUrl.trim())
                    ? coverUrl.trim()
                    : (selectedArt?.previewUrl ?? null)
                }
              />
            </div>
          </div>
        </div>

        {saveError && (
          <p role="alert" className="mt-4 text-sm font-medium text-red-500">
            {saveError}
          </p>
        )}

        <button
          type="submit"
          disabled={save.isPending || preparingArt}
          className="mt-6 w-full rounded-2xl px-5 py-3.5 text-base font-extrabold text-[#141a38] shadow-md transition active:scale-[0.99] disabled:opacity-60"
          style={{ backgroundColor: s.color }}
        >
          {preparingArt
            ? "Baixando a imagem escolhida…"
            : save.isPending
              ? "Guardando…"
              : game || savedId
                ? "Salvar alterações"
                : `Guardar em ${s.label}`}
        </button>
      </form>
    </Sheet>
  );
}
