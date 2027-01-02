// Camada de dados 100% online via Supabase (Postgres + Storage + Edge Functions).
// Todos os dados e imagens do usuário ficam salvos na nuvem com Row Level Security
// (RLS), acessíveis e editáveis em qualquer dispositivo autenticado.

import type { RoomState } from "./roomShelfStore";
import { supabase } from "./supabase";

export type SectionKey = "zerados" | "rezerados" | "platinados" | "infinitos";

export type MediaType = "games" | "filmes" | "animes" | "series" | "doramas" | "livros";

export type BoxFormatKey =
  | "padrao"
  | "ps1"
  | "ps2"
  | "ps3"
  | "ps4"
  | "ps5"
  | "psp"
  | "ps-vita"
  | "xbox-classico"
  | "xbox-360"
  | "xbox-one"
  | "xbox-series"
  | "nes"
  | "snes"
  | "n64"
  | "gamecube"
  | "wii"
  | "wii-u"
  | "switch"
  | "switch-2"
  | "game-boy"
  | "gbc"
  | "gba"
  | "ds"
  | "3ds"
  | "master-system"
  | "mega-drive"
  | "saturn"
  | "dreamcast"
  | "atari-2600"
  | "pc"
  | "celular"
  | "bluray"
  | "dvd"
  | "uhd4k"
  | "boxset"
  | "vhs"
  | "livro"
  | "manga"
  | "hq";

const LEGACY_DB_BOX_FORMATS = new Set<string>([
  "padrao",
  "ps1",
  "ps2",
  "ps3",
  "ps4",
  "ps5",
  "xbox-classico",
  "xbox-360",
  "xbox-one",
  "nes",
  "snes",
  "n64",
  "gamecube",
  "wii",
  "wii-u",
  "switch",
  "game-boy",
  "gba",
  "ds",
  "3ds",
  "master-system",
  "mega-drive",
  "saturn",
  "dreamcast",
  "atari-2600",
  "pc",
  "celular",
]);

function splitBoxFormatForDb(format: BoxFormatKey | null): {
  box_format: string | null;
  media_box_format: string | null;
} {
  if (!format) return { box_format: null, media_box_format: null };
  if (LEGACY_DB_BOX_FORMATS.has(format)) {
    return { box_format: format, media_box_format: null };
  }
  return { box_format: null, media_box_format: format };
}

function normalizeRowMediaType(raw?: string | null): MediaType {
  if (
    raw === "filmes" ||
    raw === "animes" ||
    raw === "series" ||
    raw === "doramas" ||
    raw === "livros"
  ) {
    return raw;
  }
  return "games";
}

export interface CustomPrimitive3D {
  shape: "box" | "sphere" | "cylinder" | "cone" | "gem" | "torus";
  color: string;
  p: [number, number, number];
  s: [number, number, number];
  r?: [number, number, number];
}

export interface MascotSpec {
  name: string;
  description: string;
  archetype:
    | "humanoide"
    | "animal"
    | "robo"
    | "fantasma"
    | "veiculo"
    | "criatura"
    | "objeto"
    | "monstro";
  bodyColor: string;
  accentColor: string;
  secondaryColor?: string | null;
  skinColor: string;
  hairColor: string;
  hairStyle:
    | "nenhum"
    | "curto"
    | "longo"
    | "espetado"
    | "moicano"
    | "coque"
    | "careca"
    | "rabo-de-cavalo";
  hat:
    | "nenhum"
    | "bone"
    | "capacete"
    | "capacete-samurai"
    | "chapeu-pirata"
    | "chapeu-cowboy"
    | "coroa"
    | "capuz"
    | "chapeu-mago"
    | "chifres"
    | "orelhas"
    | "antena"
    | "faixa";
  outfit:
    | "armadura"
    | "terno"
    | "tunica"
    | "casual"
    | "uniforme"
    | "roupa-espacial"
    | "corrida"
    | "kimono"
    | "capa";
  prop:
    | "nenhum"
    | "espada"
    | "katana"
    | "arma"
    | "cajado"
    | "escudo"
    | "machado"
    | "arco"
    | "martelo"
    | "chave"
    | "gema"
    | "bola"
    | "skate"
    | "lanterna";
  accessory:
    | "nenhum"
    | "capa"
    | "asas"
    | "rabo"
    | "cachecol"
    | "oculos"
    | "tapa-olho"
    | "barba"
    | "mascara"
    | "brilho";
  animation: "pulando" | "flutuando" | "balancando" | "girando" | "acenando";
  objectShape?:
    | "cristal"
    | "esfera"
    | "cubo"
    | "pocao"
    | "bau"
    | "fogueira"
    | "espada-pedestal"
    | "estrela"
    | "trofeu"
    | "planta"
    | "nave"
    | "caveira"
    | "livro"
    | "disco"
    | "emblema-octogono"
    | "triforce"
    | "coracao"
    | "escudo"
    | null;
  expression?: "feliz" | "determinado" | "fofo" | "misterioso" | null;
  cuteFace?: boolean | null;
  cutoutDataUrl?: string | null;
  customParts?: CustomPrimitive3D[] | null;
}

export interface Game {
  id: number;
  mediaType: MediaType;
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
  watchedInCinema: boolean;
  seasonsWatched: string | null;
  totalEpisodes: number | null;
  totalSeasons: number | null;
  totalPages: number | null;
  readingExcerpt: string | null;
  issueNumber: string | null;
  coverKey: string | null;
  coverUrl: string | null;
  coverBackUrl: string | null;
  backdropUrl: string | null;
  boxFormat: BoxFormatKey | null;
  themeUrl: string | null;
  mascotSpec: MascotSpec | null;
}

export interface GameInput {
  mediaType?: MediaType;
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
  watchedInCinema?: boolean;
  seasonsWatched?: string | null;
  totalEpisodes?: number | null;
  totalSeasons?: number | null;
  totalPages?: number | null;
  readingExcerpt?: string | null;
  issueNumber?: string | null;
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
  boxFormat: BoxFormatKey | null;
  mascotSpec: MascotSpec | null;
  themeUrl: string | null;
}

export interface ArtResult {
  id: string;
  label: string;
  source: string;
  frontUrl: string;
  backUrl: string | null;
  previewUrl: string;
  previewKey: string;
  backPreviewUrl: string | null;
  backPreviewKey: string | null;
}

export interface BackdropResult {
  id: string;
  label: string;
  source: string;
  url: string;
  previewUrl: string;
  previewKey: string;
}

export interface MascotImageResult {
  id: string;
  label: string;
  source: string;
  url: string;
  previewUrl: string;
}

export interface ArtSearchResponse {
  results: ArtResult[];
  backCovers: BackdropResult[];
  backdrops: BackdropResult[];
  suggestion: {
    platform?: string | null;
    genre: string | null;
    developer: string | null;
    releaseOn: string | null;
    themeTitle: string | null;
    themeUrl: string | null;
    totalEpisodes?: number | null;
    totalSeasons?: number | null;
    totalPages?: number | null;
    readingExcerpt?: string | null;
  };
  identified: {
    title: string;
    platform: string | null;
    year: number | null;
    character: string | null;
    note: string;
    source: "catalogo" | "ia" | "dados";
  } | null;
  alternatives: Array<{
    title: string;
    platform: string;
    year: number;
    label: string;
  }>;
  mascot: MascotSpec | null;
  message: string | null;
}

interface GameRow {
  id: number;
  user_id: string;
  media_type?: string | null;
  section: SectionKey;
  title: string;
  finished_on: string | null;
  hours_seconds: number | null;
  platform: string | null;
  rating: number | null;
  genre: string | null;
  developer: string | null;
  release_on: string | null;
  replay_number: number | null;
  platinum_total: number | null;
  watched_in_cinema?: boolean | null;
  seasons_watched?: string | null;
  total_episodes?: number | null;
  total_seasons?: number | null;
  total_pages?: number | null;
  reading_excerpt?: string | null;
  issue_number?: string | null;
  cover_key: string | null;
  cover_blob_key: string | null;
  cover_back_blob_key: string | null;
  backdrop_blob_key: string | null;
  box_format: BoxFormatKey | null;
  media_box_format?: BoxFormatKey | null;
  theme_url: string | null;
  mascot_spec: MascotSpec | null;
}

export type AvatarGender = "masculino" | "feminino" | "neutro";
export type AvatarSpecies =
  | "human"
  | "cat"
  | "dog"
  | "fox"
  | "alien"
  | "robot"
  | "bear"
  | "frog";
export type AvatarHairStyle =
  | "curto"
  | "arrepiado"
  | "franja"
  | "longo"
  | "coque"
  | "cacheado"
  | "rabo"
  | "careca";

export type PantsStyle = "calca" | "bermuda";

export interface SavedShirtItem {
  id: string;
  name: string;
  shirtColor: string;
  shirtDesign: string;
  imageBlobKey?: string | null;
  imageUrl?: string | null;
  isGift?: boolean;
  giftedBy?: string | null;
  giftedByName?: string | null;
  giftedAt?: string | null;
}

export interface SavedBottomItem {
  id: string;
  name: string;
  style: PantsStyle;
  color: string;
  design: string;
  imageBlobKey?: string | null;
  imageUrl?: string | null;
  isGift?: boolean;
  giftedBy?: string | null;
  giftedByName?: string | null;
  giftedAt?: string | null;
}

export interface ClothingGiftItem {
  id: string;
  senderUserId: string;
  recipientUserId: string;
  itemKind: "shirt" | "calca" | "bermuda";
  itemName: string;
  color: string;
  design: string;
  imageBlobKey: string | null;
  imageUrl: string | null;
  boxColor: string;
  ribbonColor: string;
  note: string | null;
  claimedAt: string | null;
  createdAt: string;
  senderProfile: UserProfile;
}

export interface UserProfile {
  userId: string;
  username: string;
  displayName: string;
  avatarUrl: string | null;
  avatarBlobKey: string | null;
  avatarColor: string;
  shirtColor: string;
  shirtDesign: string;
  shirtImageUrl: string | null;
  pantsStyle: PantsStyle;
  pantsColor: string;
  pantsDesign: string;
  pantsImageUrl: string | null;
  skinTone: string;
  gender: AvatarGender;
  species: AvatarSpecies;
  hairStyle: AvatarHairStyle;
  hairColor: string;
  savedShirts: SavedShirtItem[];
  savedBottoms: SavedBottomItem[];
  lastSeenAt?: string | null;
  lastRoomAt?: string | null;
}

export interface FriendEntry {
  friendshipId: string;
  status: "pending" | "accepted";
  direction: "friend" | "incoming" | "outgoing";
  profile: UserProfile;
  createdAt: string;
}

export interface RoomInviteEntry {
  id: string;
  hostUserId: string;
  guestUserId: string;
  message: string | null;
  createdAt: string;
  expiresAt: string;
  hostProfile: UserProfile;
}

export interface ActionFigureGift {
  id: string;
  senderUserId: string;
  recipientUserId: string;
  figureName: string;
  plaqueText: string;
  imageUrl: string | null;
  accentColor: string;
  boxColor: string;
  ribbonColor: string;
  note: string | null;
  openedAt: string | null;
  createdAt: string;
  senderProfile: UserProfile;
}

interface ActionFigureGiftRow {
  id: string;
  sender_user_id: string;
  recipient_user_id: string;
  figure_name: string;
  plaque_text: string;
  image_blob_key: string | null;
  image_url: string | null;
  accent_color: string | null;
  box_color: string | null;
  ribbon_color: string | null;
  note: string | null;
  opened_at: string | null;
  created_at: string;
}

interface ProfileRow {
  user_id: string;
  username: string;
  display_name: string;
  avatar_blob_key: string | null;
  avatar_color: string | null;
  shirt_color?: string | null;
  shirt_design?: string | null;
  shirt_custom_blob_key?: string | null;
  pants_style?: string | null;
  pants_color?: string | null;
  pants_design?: string | null;
  pants_custom_blob_key?: string | null;
  avatar_skin_tone?: string | null;
  avatar_gender?: string | null;
  avatar_hair_style?: string | null;
  avatar_hair_color?: string | null;
  saved_shirts?: SavedShirtItem[] | null;
  saved_bottoms?: SavedBottomItem[] | null;
  last_seen_at?: string | null;
  last_room_at?: string | null;
}

interface ClothingGiftRow {
  id: string;
  sender_user_id: string;
  recipient_user_id: string;
  item_kind: "shirt" | "calca" | "bermuda";
  item_name: string;
  color: string;
  design: string;
  image_blob_key: string | null;
  box_color?: string | null;
  ribbon_color?: string | null;
  note: string | null;
  claimed_at: string | null;
  created_at: string;
}

const PROFILE_SELECT_COLS =
  "user_id, username, display_name, avatar_blob_key, avatar_color, shirt_color, shirt_design, shirt_custom_blob_key, pants_style, pants_color, pants_design, pants_custom_blob_key, avatar_skin_tone, avatar_gender, avatar_hair_style, avatar_hair_color, saved_shirts, saved_bottoms, last_seen_at, last_room_at";

interface FriendshipRow {
  id: string;
  requester_id: string;
  addressee_id: string;
  status: "pending" | "accepted";
  created_at: string;
}

interface RoomInviteRow {
  id: string;
  host_user_id: string;
  guest_user_id: string;
  message: string | null;
  created_at: string;
  expires_at: string;
}

export const AVATAR_COLORS = [
  "#38bdf8",
  "#a855f7",
  "#f59e0b",
  "#34d399",
  "#fb7185",
  "#60a5fa",
  "#f97316",
  "#e879f9",
];

export const AVATAR_SKIN_TONES: Array<{ label: string; color: string }> = [
  { label: "Bem clara", color: "#fde2ce" },
  { label: "Clara", color: "#f3c6a5" },
  { label: "Média clara", color: "#e3ad84" },
  { label: "Parda", color: "#c98b5b" },
  { label: "Morena", color: "#a4643c" },
  { label: "Escura", color: "#784426" },
  { label: "Retinta", color: "#4e2a17" },
];

export const AVATAR_GENDERS: Array<{ key: AvatarGender; label: string; icon: string }> = [
  { key: "masculino", label: "Masculino", icon: "👦" },
  { key: "feminino", label: "Feminino", icon: "👧" },
  { key: "neutro", label: "Neutro", icon: "🧑" },
];

export const AVATAR_SPECIES: Array<{
  key: AvatarSpecies;
  label: string;
  icon: string;
  defaultTone: string;
}> = [
  { key: "human", label: "Humano", icon: "🧑", defaultTone: "#f3c6a5" },
  { key: "cat", label: "Gato", icon: "🐱", defaultTone: "#f59e0b" },
  { key: "dog", label: "Cachorro", icon: "🐶", defaultTone: "#c28552" },
  { key: "fox", label: "Raposa", icon: "🦊", defaultTone: "#ea580c" },
  { key: "alien", label: "ET / Alien", icon: "👽", defaultTone: "#4ade80" },
  { key: "robot", label: "Robô", icon: "🤖", defaultTone: "#94a3b8" },
  { key: "bear", label: "Urso", icon: "🐻", defaultTone: "#854d27" },
  { key: "frog", label: "Sapo", icon: "🐸", defaultTone: "#22c55e" },
];

export const AVATAR_HAIR_STYLES: Array<{ key: AvatarHairStyle; label: string }> = [
  { key: "curto", label: "Curto" },
  { key: "arrepiado", label: "Arrepiado" },
  { key: "franja", label: "Franja" },
  { key: "longo", label: "Longo" },
  { key: "coque", label: "Coque" },
  { key: "cacheado", label: "Cacheado" },
  { key: "rabo", label: "Rabo de cavalo" },
  { key: "careca", label: "Careca" },
];

export const AVATAR_HAIR_COLORS: Array<{ label: string; color: string }> = [
  { label: "Preto", color: "#1c1917" },
  { label: "Castanho escuro", color: "#452718" },
  { label: "Castanho claro", color: "#7c4a25" },
  { label: "Loiro", color: "#d6a447" },
  { label: "Ruivo", color: "#b5441c" },
  { label: "Platinado", color: "#e2e8f0" },
  { label: "Azul", color: "#2563eb" },
  { label: "Roxo", color: "#7c3aed" },
  { label: "Rosa", color: "#ec4899" },
  { label: "Vermelho", color: "#dc2626" },
];

function normalizeGender(val?: string | null): AvatarGender {
  if (val === "feminino" || val === "neutro" || val === "masculino") return val;
  return "masculino";
}

function normalizeSpecies(val?: string | null): AvatarSpecies {
  if (
    val === "human" ||
    val === "cat" ||
    val === "dog" ||
    val === "fox" ||
    val === "alien" ||
    val === "robot" ||
    val === "bear" ||
    val === "frog"
  ) {
    return val;
  }
  return "human";
}

function decodeHairAndSpecies(raw?: string | null): {
  hairStyle: AvatarHairStyle;
  species: AvatarSpecies;
} {
  if (!raw) return { hairStyle: "curto", species: "human" };
  const [hPart, sPart] = raw.split("|");
  return {
    hairStyle: normalizeHairStyle(hPart),
    species: normalizeSpecies(sPart),
  };
}

function encodeHairAndSpecies(hairStyle: AvatarHairStyle, species: AvatarSpecies): string {
  return species === "human" ? hairStyle : `${hairStyle}|${species}`;
}

function normalizeHairStyle(val?: string | null): AvatarHairStyle {
  if (
    val === "curto" ||
    val === "arrepiado" ||
    val === "franja" ||
    val === "longo" ||
    val === "coque" ||
    val === "cacheado" ||
    val === "rabo" ||
    val === "careca"
  ) {
    return val;
  }
  return "curto";
}

function sanitizeUsername(raw: string): string {
  const cleaned = raw
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9_.-]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 20);
  return cleaned.length >= 3 ? cleaned : `gamer_${Math.random().toString(36).slice(2, 6)}`;
}

async function hydrateProfiles(rows: ProfileRow[]): Promise<Map<string, UserProfile>> {
  const keys: string[] = [];
  for (const r of rows) {
    if (r.avatar_blob_key) keys.push(r.avatar_blob_key);
    if (r.shirt_custom_blob_key) keys.push(r.shirt_custom_blob_key);
    if (r.pants_custom_blob_key) keys.push(r.pants_custom_blob_key);
    if (Array.isArray(r.saved_shirts)) {
      for (const s of r.saved_shirts) {
        if (s?.imageBlobKey) keys.push(s.imageBlobKey);
      }
    }
    if (Array.isArray(r.saved_bottoms)) {
      for (const b of r.saved_bottoms) {
        if (b?.imageBlobKey) keys.push(b.imageBlobKey);
      }
    }
  }
  const signed = await signStorageKeys(keys);
  const map = new Map<string, UserProfile>();
  for (const r of rows) {
    const savedShirts: SavedShirtItem[] = Array.isArray(r.saved_shirts)
      ? r.saved_shirts
          .filter((s) => s && typeof s.id === "string")
          .map((s) => ({
            id: s.id,
            name: s.name || "Minha Camisa",
            shirtColor: s.shirtColor || "#38bdf8",
            shirtDesign: s.shirtDesign || "gamepad",
            imageBlobKey: s.imageBlobKey ?? null,
            imageUrl: s.imageBlobKey
              ? (signed.get(s.imageBlobKey) ?? s.imageUrl ?? null)
              : (s.imageUrl ?? null),
            isGift: Boolean(s.isGift),
            giftedBy: s.giftedBy ?? null,
            giftedByName: s.giftedByName ?? null,
            giftedAt: s.giftedAt ?? null,
          }))
      : [];
    const savedBottoms: SavedBottomItem[] = Array.isArray(r.saved_bottoms)
      ? r.saved_bottoms
          .filter((b) => b && typeof b.id === "string")
          .map((b) => ({
            id: b.id,
            name: b.name || (b.style === "bermuda" ? "Minha Bermuda" : "Minha Calça"),
            style: b.style === "bermuda" ? "bermuda" : "calca",
            color: b.color || "#1e293b",
            design: b.design || "none",
            imageBlobKey: b.imageBlobKey ?? null,
            imageUrl: b.imageBlobKey
              ? (signed.get(b.imageBlobKey) ?? b.imageUrl ?? null)
              : (b.imageUrl ?? null),
            isGift: Boolean(b.isGift),
            giftedBy: b.giftedBy ?? null,
            giftedByName: b.giftedByName ?? null,
            giftedAt: b.giftedAt ?? null,
          }))
      : [];
    map.set(r.user_id, {
      userId: r.user_id,
      username: r.username,
      displayName: r.display_name,
      avatarBlobKey: r.avatar_blob_key,
      avatarUrl: r.avatar_blob_key ? (signed.get(r.avatar_blob_key) ?? null) : null,
      avatarColor: r.avatar_color || "#38bdf8",
      shirtColor: r.shirt_color || r.avatar_color || "#38bdf8",
      shirtDesign: r.shirt_design || "gamepad",
      shirtImageUrl: r.shirt_custom_blob_key ? (signed.get(r.shirt_custom_blob_key) ?? null) : null,
      pantsStyle: r.pants_style === "bermuda" ? "bermuda" : "calca",
      pantsColor: r.pants_color || "#1e293b",
      pantsDesign: r.pants_design || "none",
      pantsImageUrl: r.pants_custom_blob_key ? (signed.get(r.pants_custom_blob_key) ?? null) : null,
      skinTone: r.avatar_skin_tone || "#f3c6a5",
      gender: normalizeGender(r.avatar_gender),
      species: decodeHairAndSpecies(r.avatar_hair_style).species,
      hairStyle: decodeHairAndSpecies(r.avatar_hair_style).hairStyle,
      hairColor: r.avatar_hair_color || "#1c1917",
      savedShirts,
      savedBottoms,
      lastSeenAt: r.last_seen_at ?? null,
      lastRoomAt: r.last_room_at ?? null,
    });
  }
  return map;
}

const STORAGE_BUCKET = "game-art";
const STORAGE_CACHE_CONTROL = "31536000"; // 1 ano (arquivos com hash/timestamp são imutáveis!)

// CDNs oficiais verificadas com Access-Control-Allow-Origin: * (funcionam direto no 2D e 3D sem gastar Egress nem Storage!)
const DIRECT_CORS_ART_HOSTS = new Set([
  "image.tmdb.org",
  "cdn.cloudflare.steamstatic.com",
  "shared.fastly.steamstatic.com",
  "shared.akamai.steamstatic.com",
  "media.rawg.io",
  "images.igdb.com",
  "upload.wikimedia.org",
]);

function isDirectExternalArtUrl(url: string | null | undefined): boolean {
  if (!url) return false;
  try {
    const u = new URL(url.trim());
    if (u.protocol !== "https:") return false;
    return DIRECT_CORS_ART_HOSTS.has(u.hostname.toLowerCase());
  } catch {
    return false;
  }
}

function isExternalHttpUrl(value: string | null | undefined): boolean {
  return typeof value === "string" && /^https?:\/\//i.test(value.trim());
}

const BUILTIN_ART_TITLES: Record<string, string[]> = {
  ff1: ["Final Fantasy 1", "Final Fantasy I", "Final Fantasy"],
  re1: ["Resident Evil 1", "Resident Evil I", "Resident Evil"],
  "ac-origins": ["Assassin's Creed Origins"],
  tales: ["Tales of Symphonia", "Tales of Symphonia Chronicles"],
  "planet-zoo": ["Planet Zoo"],
  fallout3: ["Fallout 3"],
  "007": ["007 First Light"],
  "god-of-war-1": ["God of War 1", "God of War I", "God of War"],
  onimusha: ["Onimusha", "Onimusha Warlords"],
};

const EDITION_PHRASES = [
  "game of the year edition",
  "game of the year",
  "definitive edition",
  "complete edition",
  "console edition",
  "deluxe edition",
  "ultimate edition",
  "gold edition",
  "special edition",
  "anniversary edition",
  "enhanced edition",
  "collector s edition",
  "goty edition",
  "goty",
  "edition",
];

const ROMAN_NUMERALS: Record<string, string> = {
  i: "1", ii: "2", iii: "3", iv: "4", v: "5", vi: "6", vii: "7",
  viii: "8", ix: "9", x: "10", xi: "11", xii: "12", xiii: "13",
  xiv: "14", xv: "15", xvi: "16",
};

function normalizeText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[®™©]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function titleMatchKey(title: string): string {
  let key = ` ${normalizeText(title)} `;
  for (const phrase of EDITION_PHRASES) {
    key = key.replaceAll(` ${phrase} `, " ");
  }
  const tokens = key
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((token) => ROMAN_NUMERALS[token] ?? token);
  if (tokens[0] === "the") tokens.shift();
  if (tokens.length > 2 && tokens[tokens.length - 1] === "1") tokens.pop();
  return tokens.join(" ");
}

function sameGameTitle(a: string, b: string): boolean {
  const ka = titleMatchKey(a);
  const kb = titleMatchKey(b);
  if (!ka || !kb) return false;
  if (ka === kb || ka.replaceAll(" ", "") === kb.replaceAll(" ", "")) return true;
  const tokensA = new Set(ka.split(" "));
  const tokensB = new Set(kb.split(" "));
  let common = 0;
  for (const token of tokensA) if (tokensB.has(token)) common++;
  return common / (tokensA.size + tokensB.size - common) >= 0.8;
}

function builtinArtKeyFor(
  title: string,
  platform?: string | null,
  releaseYear?: number | null,
): string | null {
  const key = titleMatchKey(title);
  for (const [coverKey, titles] of Object.entries(BUILTIN_ART_TITLES)) {
    if (!titles.some((alias) => titleMatchKey(alias) === key)) continue;
    if (coverKey === "god-of-war-1") {
      if (releaseYear != null && releaseYear >= 2018) return null;
      const hasNumber = /\b(1|i)\s*$/i.test(title.trim());
      const p = normalizeText(platform ?? "");
      const classicPlatform = /\bps2\b|playstation 2|\bps3\b|playstation 3/.test(p);
      const classicYear = releaseYear != null && releaseYear <= 2013;
      if (!hasNumber && !classicPlatform && !classicYear) return null;
    }
    if (coverKey === "onimusha") {
      if (releaseYear != null && releaseYear >= 2024) return null;
    }
    return coverKey;
  }
  return null;
}

function clean(value: string | null): string | null {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
}

async function requireUserId(): Promise<string> {
  // Lê sessão em memória primeiro (0 chamadas de rede; evita milhares de GET /auth/v1/user!)
  const { data: sessionData } = await supabase.auth.getSession();
  if (sessionData.session?.user?.id) {
    return sessionData.session.user.id;
  }
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) {
    throw new Error("Tua sessão expirou. Entra novamente pra continuar.");
  }
  return data.user.id;
}

function decodeBase64Image(
  data: string,
): { bytes: Uint8Array; contentType: string; ext: string } | null {
  try {
    const base64 = data.replace(/^data:image\/[a-z+]+;base64,/i, "").trim();
    const binary = atob(base64);
    if (binary.length === 0 || binary.length > 5_000_000) return null;
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    const isJpeg = bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
    const isPng =
      bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47;
    const isGif = bytes[0] === 0x47 && bytes[1] === 0x49 && bytes[2] === 0x46;
    const isWebp =
      bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 &&
      bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50;
    const contentType = isJpeg
      ? "image/jpeg"
      : isPng
        ? "image/png"
        : isGif
          ? "image/gif"
          : isWebp
            ? "image/webp"
            : null;
    if (!contentType) return null;
    const ext = contentType === "image/jpeg" ? "jpg" : contentType.slice("image/".length);
    return { bytes, contentType, ext };
  } catch {
    return null;
  }
}

type StorageImagePreset = "cover" | "backdrop" | "room" | "sticker" | "avatar";

const IMAGE_PRESET_CONFIG: Record<StorageImagePreset, { maxDim: number; quality: number }> = {
  cover: { maxDim: 1000, quality: 0.86 },
  backdrop: { maxDim: 1600, quality: 0.86 },
  room: { maxDim: 1600, quality: 0.86 },
  sticker: { maxDim: 1024, quality: 0.88 },
  avatar: { maxDim: 512, quality: 0.86 },
};

/** Converte e redimensiona imagens no navegador pra WebP nítido de alta qualidade (preservando transparência e GIFs!) */
async function optimizeImageForStorage(
  decoded: { bytes: Uint8Array; contentType: string; ext: string },
  preset: StorageImagePreset,
): Promise<{ bytes: Uint8Array; contentType: string; ext: string }> {
  // Mantém GIFs animados intactos e evita retrabalho em WebPs já super leves
  if (decoded.contentType === "image/gif") return decoded;
  if (decoded.contentType === "image/webp" && decoded.bytes.byteLength <= 90_000) {
    return decoded;
  }
  if (typeof document === "undefined" || typeof URL === "undefined") {
    return decoded;
  }

  const { maxDim, quality } = IMAGE_PRESET_CONFIG[preset];
  const blobUrl = URL.createObjectURL(
    new Blob([decoded.bytes.buffer.slice(decoded.bytes.byteOffset, decoded.bytes.byteOffset + decoded.bytes.byteLength) as ArrayBuffer], {
      type: decoded.contentType,
    }),
  );
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("decode failed"));
      el.src = blobUrl;
    });
    const srcW = img.naturalWidth || img.width;
    const srcH = img.naturalHeight || img.height;
    if (srcW < 2 || srcH < 2) return decoded;

    const scale = Math.min(1, maxDim / Math.max(srcW, srcH));
    const dstW = Math.max(1, Math.round(srcW * scale));
    const dstH = Math.max(1, Math.round(srcH * scale));

    const canvas = document.createElement("canvas");
    canvas.width = dstW;
    canvas.height = dstH;
    const ctx = canvas.getContext("2d");
    if (!ctx) return decoded;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, 0, 0, dstW, dstH);

    const webpBlob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((b) => resolve(b), "image/webp", quality),
    );
    if (!webpBlob || webpBlob.type !== "image/webp") return decoded;

    const outBytes = new Uint8Array(await webpBlob.arrayBuffer());
    // Só substitui se realmente reduziu o tamanho (ou se precisou redimensionar uma imagem gigante)
    if (outBytes.byteLength > 0 && (outBytes.byteLength < decoded.bytes.byteLength || scale < 0.95)) {
      return { bytes: outBytes, contentType: "image/webp", ext: "webp" };
    }
    return decoded;
  } catch {
    return decoded;
  } finally {
    URL.revokeObjectURL(blobUrl);
  }
}

async function uploadArtToStorage(
  userId: string,
  gameId: number,
  kind: "front" | "back" | "backdrop",
  url: string,
  previewKey: string | null,
  imageData: string | null,
): Promise<{ key: string | null; error: string | null }> {
  const label =
    kind === "back" ? "contracapa" : kind === "backdrop" ? "arte de fundo" : "capa";

  // Se for uma chave já salva no próprio bucket desse usuário (reaproveitamento)
  const cleanPreview = previewKey?.trim();
  if (cleanPreview && (cleanPreview.startsWith(`${userId}/`) || isDirectExternalArtUrl(cleanPreview))) {
    return { key: cleanPreview, error: null };
  }

  // Se veio de uma CDN oficial com CORS aberto (TMDB, Steam, RAWG, IGDB, Wikimedia) e não é upload local,
  // salva direto o link externo no banco -> ZERO gasto de Storage e ZERO Egress no Supabase!
  const cleanUrl = url?.trim();
  if (!imageData && cleanUrl && isDirectExternalArtUrl(cleanUrl)) {
    return { key: cleanUrl, error: null };
  }

  let decoded = imageData ? decodeBase64Image(imageData) : null;

  // Se o navegador não conseguiu ler os bytes (CORS), pede pra Edge Function baixar.
  if (!decoded && cleanUrl) {
    const { data, error } = await supabase.functions.invoke<{
      base64?: string;
      contentType?: string;
      ext?: string;
      error?: string;
    }>("game-art-search", {
      body: { op: "fetch_image", url: cleanUrl },
    });
    if (!error && data?.base64) {
      decoded = decodeBase64Image(data.base64);
    }
  }

  if (!decoded) {
    return { key: null, error: `Não consegui baixar/guardar essa ${label}.` };
  }

  const optimized = await optimizeImageForStorage(
    decoded,
    kind === "backdrop" ? "backdrop" : "cover",
  );

  const path = `${userId}/${gameId}-${kind}-${Date.now()}.${optimized.ext}`;
  const { error: uploadError } = await supabase.storage
    .from(STORAGE_BUCKET)
    .upload(path, optimized.bytes, {
      contentType: optimized.contentType,
      cacheControl: STORAGE_CACHE_CONTROL,
      upsert: true,
    });

  if (uploadError) {
    return { key: null, error: `Não consegui guardar essa ${label} na nuvem.` };
  }
  return { key: path, error: null };
}

interface KnownArt {
  coverKey: string | null;
  frontBlobKey: string | null;
  backBlobKey: string | null;
  backdropBlobKey: string | null;
}

async function findKnownArt(
  title: string,
  excludeId?: number,
  platform?: string | null,
  releaseYear?: number | null,
): Promise<KnownArt | null> {
  const userId = await requireUserId();
  const { data } = await supabase
    .from("games")
    .select(
      "id, title, cover_key, cover_blob_key, cover_back_blob_key, backdrop_blob_key",
    )
    .eq("user_id", userId)
    .order("id", { ascending: true });
  const rows = (data ?? []) as Array<
    Pick<
      GameRow,
      | "id"
      | "title"
      | "cover_key"
      | "cover_blob_key"
      | "cover_back_blob_key"
      | "backdrop_blob_key"
    >
  >;
  const candidates = rows.filter(
    (row) =>
      row.id !== excludeId &&
      sameGameTitle(row.title, title) &&
      (row.cover_key ||
        row.cover_blob_key ||
        row.cover_back_blob_key ||
        row.backdrop_blob_key),
  );
  const builtinKey = builtinArtKeyFor(title, platform, releaseYear);
  if (builtinKey) {
    const preferred = candidates.find((row) => row.cover_key === builtinKey);
    return {
      coverKey: builtinKey,
      frontBlobKey: preferred?.cover_blob_key ?? null,
      backBlobKey: preferred?.cover_back_blob_key ?? null,
      backdropBlobKey: preferred?.backdrop_blob_key ?? null,
    };
  }
  if (candidates.length === 0) return null;
  const completeness = (row: (typeof candidates)[number]) =>
    (row.cover_key ? 2 : 0) +
    (row.cover_blob_key ? 1 : 0) +
    (row.cover_back_blob_key ? 2 : 0) +
    (row.backdrop_blob_key ? 1 : 0);
  const best = [...candidates].sort(
    (a, b) => completeness(b) - completeness(a) || a.id - b.id,
  )[0];
  if (!best) return null;
  return {
    coverKey: best.cover_key,
    frontBlobKey: best.cover_blob_key,
    backBlobKey: best.cover_back_blob_key,
    backdropBlobKey: best.backdrop_blob_key,
  };
}

async function signStorageKeys(keys: string[]): Promise<Map<string, string>> {
  // Bucket público com Cache-Control longo -> URL fixa e imutável (0 chamadas de rede + cache real no navegador e CDN!)
  const unique = [...new Set(keys.filter(Boolean))];
  const map = new Map<string, string>();
  for (const key of unique) {
    if (isExternalHttpUrl(key) || key.startsWith("data:")) {
      map.set(key, key);
      continue;
    }
    const { data } = supabase.storage.from(STORAGE_BUCKET).getPublicUrl(key);
    if (data?.publicUrl) {
      map.set(key, data.publicUrl);
    }
  }
  return map;
}

const ROOM_STORAGE_PREFIX = "storage:";
const uploadedRoomKeys = new Set<string>();
const signedRoomUrlToKey = new Map<string, string>();

function fastBytesHash(bytes: Uint8Array): string {
  let h1 = 0x811c9dc5;
  let h2 = 0x01000193;
  for (let i = 0; i < bytes.length; i++) {
    const b = bytes[i]!;
    h1 = Math.imul(h1 ^ b, 0x01000193) >>> 0;
    h2 = Math.imul(h2 ^ ((b + i) & 255), 0x85ebca6b) >>> 0;
  }
  return `${h1.toString(16).padStart(8, "0")}${h2.toString(16).padStart(8, "0")}-${bytes.length}`;
}

function extractStorageKeyFromUrl(url: string): string | null {
  if (url.startsWith(ROOM_STORAGE_PREFIX)) {
    return url.slice(ROOM_STORAGE_PREFIX.length);
  }
  const cached = signedRoomUrlToKey.get(url);
  if (cached) return cached;
  const match = url.match(/\/storage\/v1\/object\/(?:public|sign)\/game-art\/([^?]+)/);
  if (match?.[1]) {
    try {
      return decodeURIComponent(match[1]);
    } catch {
      return match[1];
    }
  }
  return null;
}

async function prepareRoomAssetForCloud(
  userId: string,
  value: string | null | undefined,
  preset: StorageImagePreset = "room",
): Promise<string | null> {
  if (!value) return null;
  const trimmed = value.trim();
  if (!trimmed) return null;

  const existingKey = extractStorageKeyFromUrl(trimmed);
  if (existingKey && existingKey.startsWith(`${userId}/`)) {
    return `${ROOM_STORAGE_PREFIX}${existingKey}`;
  }

  if (trimmed.startsWith("data:image/")) {
    const decoded = decodeBase64Image(trimmed);
    if (!decoded) return null;
    const optimized = await optimizeImageForStorage(decoded, preset);
    const path = `${userId}/room/${fastBytesHash(optimized.bytes)}.${optimized.ext}`;
    if (!uploadedRoomKeys.has(path)) {
      const { error } = await supabase.storage
        .from(STORAGE_BUCKET)
        .upload(path, optimized.bytes, {
          contentType: optimized.contentType,
          cacheControl: STORAGE_CACHE_CONTROL,
          upsert: true,
        });
      if (!error) {
        uploadedRoomKeys.add(path);
      } else {
        // Se falhar upload pontual e for imagem leve (< 120KB), mantém inline pra não perder
        return trimmed.length <= 160_000 ? trimmed : null;
      }
    }
    return `${ROOM_STORAGE_PREFIX}${path}`;
  }

  return trimmed;
}

async function dehydrateRoomForCloud(
  userId: string,
  state: RoomState,
): Promise<Record<string, unknown>> {
  const pcWallpaperUrl = await prepareRoomAssetForCloud(userId, state.pcWallpaperUrl, "room");
  const roomWallCustomUrl = await prepareRoomAssetForCloud(userId, state.roomWallCustomUrl, "room");
  const roomFloorCustomUrl = await prepareRoomAssetForCloud(userId, state.roomFloorCustomUrl ?? null, "room");
  const corridorFloorCustomUrl = await prepareRoomAssetForCloud(userId, state.corridorFloorCustomUrl ?? null, "room");
  const cinemaFloorCustomUrl = await prepareRoomAssetForCloud(userId, state.cinemaFloorCustomUrl ?? null, "room");
  const rugImageUrl = await prepareRoomAssetForCloud(userId, state.rugImageUrl ?? null, "room");
  const bedBlanketImageUrl = await prepareRoomAssetForCloud(
    userId,
    state.bedBlanketImageUrl ?? null,
    "room",
  );

  let perWallStyles: RoomState["perWallStyles"] = state.perWallStyles;
  if (state.perWallStyles && typeof state.perWallStyles === "object") {
    const entries = await Promise.all(
      Object.entries(state.perWallStyles).map(async ([k, ov]) => {
        if (!ov) return [k, ov] as const;
        return [
          k,
          {
            ...ov,
            customUrl: await prepareRoomAssetForCloud(userId, ov.customUrl ?? null, "room"),
          },
        ] as const;
      }),
    );
    perWallStyles = Object.fromEntries(entries) as RoomState["perWallStyles"];
  }

  const wallPosters = await Promise.all(
    state.wallPosters.map(async (p) => ({
      ...p,
      imageUrl: await prepareRoomAssetForCloud(userId, p.imageUrl, "room"),
    })),
  );

  const shelfStickers = await Promise.all(
    (state.shelfStickers ?? []).map(async (s) => ({
      ...s,
      imageUrl: await prepareRoomAssetForCloud(userId, s.imageUrl, "sticker"),
    })),
  );

  const actionFigures = await Promise.all(
    state.actionFigures.map(async (f) => ({
      ...f,
      imageUrl: await prepareRoomAssetForCloud(userId, f.imageUrl, "sticker"),
    })),
  );

  const wishlist = await Promise.all(
    state.wishlist.map(async (w) => ({
      ...w,
      coverUrl: await prepareRoomAssetForCloud(userId, w.coverUrl, "cover"),
      backCoverUrl: await prepareRoomAssetForCloud(userId, w.backCoverUrl, "cover"),
      discArtUrls: w.discArtUrls?.length
        ? (
            await Promise.all(
              w.discArtUrls.map((u) => prepareRoomAssetForCloud(userId, u, "cover")),
            )
          ).filter((u): u is string => Boolean(u))
        : undefined,
    })),
  );

  return {
    ...state,
    pcWallpaperUrl,
    roomWallCustomUrl,
    perWallStyles,
    roomFloorCustomUrl,
    corridorFloorCustomUrl,
    cinemaFloorCustomUrl,
    rugImageUrl,
    bedBlanketImageUrl,
    wallPosters,
    shelfStickers,
    actionFigures,
    wishlist,
  };
}

async function hydrateRoomFromCloud(
  rawState: Partial<RoomState>,
): Promise<Partial<RoomState>> {
  const keysToSign: string[] = [];
  const collect = (val: string | null | undefined) => {
    if (typeof val === "string" && val.startsWith(ROOM_STORAGE_PREFIX)) {
      keysToSign.push(val.slice(ROOM_STORAGE_PREFIX.length));
    }
  };

  collect(rawState.pcWallpaperUrl);
  collect(rawState.roomWallCustomUrl);
  collect(rawState.roomFloorCustomUrl);
  collect(rawState.corridorFloorCustomUrl);
  collect(rawState.cinemaFloorCustomUrl);
  collect(rawState.rugImageUrl);
  collect(rawState.bedBlanketImageUrl);
  if (rawState.perWallStyles && typeof rawState.perWallStyles === "object") {
    for (const ov of Object.values(rawState.perWallStyles)) collect(ov?.customUrl);
  }
  for (const p of rawState.wallPosters ?? []) collect(p.imageUrl);
  for (const s of rawState.shelfStickers ?? []) collect(s.imageUrl);
  for (const f of rawState.actionFigures ?? []) collect(f.imageUrl);
  for (const w of rawState.wishlist ?? []) {
    collect(w.coverUrl);
    collect(w.backCoverUrl);
    for (const u of w.discArtUrls ?? []) collect(u);
  }

  const signed = await signStorageKeys(keysToSign);
  const resolveUrl = (val: string | null | undefined): string | null => {
    if (!val) return null;
    if (val.startsWith(ROOM_STORAGE_PREFIX)) {
      const key = val.slice(ROOM_STORAGE_PREFIX.length);
      const url = signed.get(key) ?? null;
      if (url) {
        signedRoomUrlToKey.set(url, key);
        uploadedRoomKeys.add(key);
      }
      return url;
    }
    return val;
  };

  const hydratedPerWallStyles =
    rawState.perWallStyles && typeof rawState.perWallStyles === "object"
      ? (Object.fromEntries(
          Object.entries(rawState.perWallStyles).map(([k, ov]) => [
            k,
            ov ? { ...ov, customUrl: resolveUrl(ov.customUrl) } : ov,
          ]),
        ) as RoomState["perWallStyles"])
      : rawState.perWallStyles;

  return {
    ...rawState,
    pcWallpaperUrl: resolveUrl(rawState.pcWallpaperUrl),
    roomWallCustomUrl: resolveUrl(rawState.roomWallCustomUrl),
    perWallStyles: hydratedPerWallStyles,
    roomFloorCustomUrl: resolveUrl(rawState.roomFloorCustomUrl),
    corridorFloorCustomUrl: resolveUrl(rawState.corridorFloorCustomUrl),
    cinemaFloorCustomUrl: resolveUrl(rawState.cinemaFloorCustomUrl),
    rugImageUrl: resolveUrl(rawState.rugImageUrl),
    bedBlanketImageUrl: resolveUrl(rawState.bedBlanketImageUrl),
    wallPosters: (rawState.wallPosters ?? []).map((p) => ({
      ...p,
      imageUrl: resolveUrl(p.imageUrl),
    })),
    shelfStickers: (rawState.shelfStickers ?? []).map((s) => ({
      ...s,
      imageUrl: resolveUrl(s.imageUrl),
    })),
    actionFigures: (rawState.actionFigures ?? []).map((f) => ({
      ...f,
      imageUrl: resolveUrl(f.imageUrl),
    })),
    wishlist: (rawState.wishlist ?? []).map((w) => ({
      ...w,
      coverUrl: resolveUrl(w.coverUrl),
      backCoverUrl: resolveUrl(w.backCoverUrl),
      discArtUrls: w.discArtUrls?.length
        ? w.discArtUrls.map((u) => resolveUrl(u)).filter((u): u is string => Boolean(u))
        : undefined,
    })),
  };
}

export const supabaseApi = {
  async listGames(args: { userId?: string } = {}): Promise<{ games: Game[] }> {
    const targetUserId = args.userId || (await requireUserId());
    const { data, error } = await supabase
      .from("games")
      .select("*")
      .eq("user_id", targetUserId)
      .order("id", { ascending: true });
    if (error) throw new Error(error.message);
    const rows = (data ?? []) as GameRow[];
    const keys: string[] = [];
    for (const r of rows) {
      if (r.cover_blob_key) keys.push(r.cover_blob_key);
      if (r.cover_back_blob_key) keys.push(r.cover_back_blob_key);
      if (r.backdrop_blob_key) keys.push(r.backdrop_blob_key);
    }
    const signed = await signStorageKeys(keys);
    return {
      games: rows.map((row) => ({
        id: Number(row.id),
        mediaType: normalizeRowMediaType(row.media_type),
        section: row.section,
        title: row.title,
        finishedOn: row.finished_on,
        hoursSeconds: row.hours_seconds,
        platform: row.platform,
        rating: row.rating,
        genre: row.genre,
        developer: row.developer,
        releaseOn: row.release_on,
        replayNumber: row.replay_number,
        platinumTotal: row.platinum_total,
        watchedInCinema: Boolean(row.watched_in_cinema),
        seasonsWatched: row.seasons_watched ?? null,
        totalEpisodes: row.total_episodes != null ? Number(row.total_episodes) : null,
        totalSeasons: row.total_seasons != null ? Number(row.total_seasons) : null,
        totalPages: row.total_pages != null ? Number(row.total_pages) : null,
        readingExcerpt: row.reading_excerpt ?? null,
        issueNumber: row.issue_number ?? null,
        coverKey: row.cover_key,
        coverUrl: row.cover_blob_key ? (signed.get(row.cover_blob_key) ?? null) : null,
        coverBackUrl: row.cover_back_blob_key
          ? (signed.get(row.cover_back_blob_key) ?? null)
          : null,
        backdropUrl: row.backdrop_blob_key
          ? (signed.get(row.backdrop_blob_key) ?? null)
          : null,
        boxFormat: (row.media_box_format || row.box_format || null) as BoxFormatKey | null,
        themeUrl: row.theme_url,
        mascotSpec: row.mascot_spec,
      })),
    };
  },

  async buscarArteJogo(args: {
    title: string;
    platform: string | null;
    releaseYear: number | null;
    genre: string | null;
    developer: string | null;
  }): Promise<ArtSearchResponse> {
    const [{ data, error }, known] = await Promise.all([
      supabase.functions.invoke<ArtSearchResponse>("game-art-search", {
        body: { op: "search", ...args },
      }),
      findKnownArt(args.title, undefined, args.platform, args.releaseYear),
    ]);

    const base: ArtSearchResponse =
      !error && data
        ? data
        : {
            results: [],
            backCovers: [],
            backdrops: [],
            suggestion: {
              platform: null,
              genre: null,
              developer: null,
              releaseOn: null,
              themeTitle: null,
              themeUrl: null,
            },
            identified: null,
            alternatives: [],
            mascot: null,
            message: null,
          };

    if (known?.backBlobKey) {
      const signed = await signStorageKeys([known.backBlobKey]);
      const url = signed.get(known.backBlobKey);
      if (url) {
        base.backCovers = [
          {
            id: "colecao-contracapa",
            label: "Contracapa já guardada na tua coleção",
            source: "coleção",
            url,
            previewUrl: url,
            previewKey: known.backBlobKey,
          },
          ...base.backCovers,
        ];
      }
    }
    return base;
  },

  async gerarBonequinho(args: {
    id?: number;
    force?: boolean;
    save?: boolean;
    title?: string;
    platform?: string | null;
    releaseYear?: number | null;
    genre?: string | null;
    developer?: string | null;
    customPrompt?: string | null;
    referenceImageBase64?: string | null;
    referenceImageMime?: string | null;
  }): Promise<{ mascot: MascotSpec | null; message: string | null }> {
    const { data, error } = await supabase.functions.invoke<{
      mascot: MascotSpec | null;
      message: string | null;
    }>("game-art-search", {
      body: { op: "generate_mascot", ...args },
    });
    if (error || !data) {
      return {
        mascot: null,
        message: "Não consegui falar com a Gemini IA agora. Tenta de novo.",
      };
    }
    return data;
  },

  async buscarImagensMascote(args: {
    query: string;
    title?: string | null;
    platform?: string | null;
    releaseYear?: number | null;
  }): Promise<{
    results: MascotImageResult[];
    subjectName: string | null;
    message: string | null;
  }> {
    const { data, error } = await supabase.functions.invoke<{
      results: MascotImageResult[];
      subjectName: string | null;
      message: string | null;
    }>("game-art-search", {
      body: { op: "search_mascot_images", ...args },
    });
    if (error || !data) {
      return {
        results: [],
        subjectName: null,
        message: "Não consegui procurar imagens na internet agora. Tenta de novo ou cola um link direto.",
      };
    }
    return data;
  },

  async buscarTemaJogo(args: {
    id?: number;
    force?: boolean;
    save?: boolean;
    title?: string;
    platform?: string | null;
    releaseYear?: number | null;
  }): Promise<{
    themeUrl: string | null;
    themeTitle: string | null;
    message: string | null;
  }> {
    const { data, error } = await supabase.functions.invoke<{
      themeUrl: string | null;
      themeTitle: string | null;
      message: string | null;
    }>("game-art-search", {
      body: { op: "find_theme", ...args },
    });
    if (error || !data) {
      return {
        themeUrl: null,
        themeTitle: null,
        message: "Não consegui procurar a música tema agora. Tenta de novo ou cola o link manualmente.",
      };
    }
    return data;
  },

  async baixarImagemExterna(url: string): Promise<Blob | null> {
    const { data, error } = await supabase.functions.invoke<{
      base64?: string;
      contentType?: string;
    }>("game-art-search", {
      body: { op: "fetch_image", url },
    });
    if (error || !data?.base64) return null;
    const bin = atob(data.base64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new Blob([bytes], { type: data.contentType ?? "image/png" });
  },

  async gerarPosterIA(args: {
    prompt: string;
    style: "realista" | "desenho" | "original";
    aspect?: "portrait" | "landscape";
  }): Promise<{
    imageDataUrl: string | null;
    model: string | null;
    message: string | null;
  }> {
    const { data, error } = await supabase.functions.invoke<{
      imageDataUrl: string | null;
      model: string | null;
      message: string | null;
    }>("room-ai", {
      body: { op: "generate_poster_image", ...args },
    });
    if (error || !data) {
      return {
        imageDataUrl: null,
        model: null,
        message: "Não consegui falar com a IA geradora de pôster agora. Tenta novamente!",
      };
    }
    return data;
  },

  async buscarImagensGoogle(
    query: string,
    transparentBias = false,
  ): Promise<{
    results: Array<{ label: string; url: string; source: string }>;
    message: string | null;
  }> {
    const { data, error } = await supabase.functions.invoke<{
      results: Array<{ label: string; url: string; source: string }>;
      message: string | null;
    }>("room-ai", {
      body: { op: "search_google_images", query, transparentBias },
    });
    if (error || !data) {
      return {
        results: [],
        message: "Não consegui buscar imagens agora. Usa o botão 'Abrir Google Imagens'!",
      };
    }
    return data;
  },

  async gerarActionFigureIA(args: {
    prompt: string;
    referenceImageBase64?: string | null;
    referenceImageMime?: string | null;
  }): Promise<{
    figure: {
      name: string;
      plaqueText: string;
      baseColor: string;
      accentColor: string;
      parts: Array<{
        shape: "sphere" | "box" | "cylinder" | "cone" | "torus" | "capsule";
        color: string;
        p: [number, number, number];
        s: [number, number, number];
        r?: [number, number, number];
        roughness?: number;
        metalness?: number;
        emissive?: string | null;
      }>;
    } | null;
    message: string | null;
  }> {
    const { data, error } = await supabase.functions.invoke<{
      figure: {
        name: string;
        plaqueText: string;
        baseColor: string;
        accentColor: string;
        parts: Array<{
          shape: "sphere" | "box" | "cylinder" | "cone" | "torus" | "capsule";
          color: string;
          p: [number, number, number];
          s: [number, number, number];
          r?: [number, number, number];
          roughness?: number;
          metalness?: number;
          emissive?: string | null;
        }>;
      } | null;
      message: string | null;
    }>("room-ai", {
      body: { op: "generate_action_figure", ...args },
    });
    if (error || !data) {
      return {
        figure: null,
        message: "Não consegui falar com a IA pra criar o Action Figure agora. Tenta novamente!",
      };
    }
    return data;
  },

  async addGame(
    args: GameInput,
  ): Promise<{ id: number; coverError: string | null; reusedArt: boolean }> {
    const userId = await requireUserId();
    const releaseYear = args.releaseOn ? Number(args.releaseOn.slice(0, 4)) : null;
    const known = await findKnownArt(args.title, undefined, args.platform, releaseYear);
    const explicitFront = args.coverChoice === "manual" || args.coverChoice === "search";
    const explicitBack =
      args.coverBackChoice === "manual" || args.coverBackChoice === "search";
    const explicitBackdrop =
      args.backdropChoice === "manual" || args.backdropChoice === "search";

    const dbFormats = splitBoxFormatForDb(args.boxFormat);
    const { data: inserted, error: insertError } = await supabase
      .from("games")
      .insert({
        user_id: userId,
        media_type: args.mediaType ?? "games",
        section: args.section,
        title: args.title.trim(),
        finished_on: args.finishedOn,
        hours_seconds: args.hoursSeconds,
        platform: clean(args.platform),
        rating: args.rating,
        genre: clean(args.genre),
        developer: clean(args.developer),
        release_on: args.releaseOn,
        replay_number: args.replayNumber,
        platinum_total: args.platinumTotal,
        watched_in_cinema: Boolean(args.watchedInCinema),
        seasons_watched: clean(args.seasonsWatched ?? null),
        total_episodes:
          args.totalEpisodes != null && args.totalEpisodes > 0
            ? Math.round(args.totalEpisodes)
            : null,
        total_seasons:
          args.totalSeasons != null && args.totalSeasons > 0
            ? Math.round(args.totalSeasons)
            : null,
        total_pages:
          args.totalPages != null && args.totalPages > 0
            ? Math.round(args.totalPages)
            : null,
        reading_excerpt: args.readingExcerpt?.trim().slice(0, 2400) || null,
        issue_number: clean(args.issueNumber ?? null),
        cover_key: known?.coverKey ?? null,
        box_format: dbFormats.box_format,
        media_box_format: dbFormats.media_box_format,
        theme_url: clean(args.themeUrl),
        mascot_spec: args.mascotSpec,
      })
      .select("id")
      .single();

    if (insertError || !inserted) {
      throw new Error(insertError?.message ?? "Não consegui salvar o jogo.");
    }
    const gameId = Number(inserted.id);

    let coverError: string | null = null;
    let reusedArt = false;
    let coverBlobKey: string | null = null;
    let coverBackBlobKey: string | null = null;
    let backdropBlobKey: string | null = null;

    const url = clean(args.coverUrl);
    if (url && explicitFront) {
      const cover = await uploadArtToStorage(
        userId,
        gameId,
        "front",
        url,
        args.coverPreviewKey,
        args.coverImageData,
      );
      coverError = cover.error;
      coverBlobKey = cover.key;
    } else if (known?.frontBlobKey) {
      coverBlobKey = known.frontBlobKey;
      reusedArt = true;
    } else if (known?.coverKey) {
      reusedArt = true;
    } else if (url) {
      const cover = await uploadArtToStorage(
        userId,
        gameId,
        "front",
        url,
        args.coverPreviewKey,
        args.coverImageData,
      );
      coverError = cover.error;
      coverBlobKey = cover.key;
    }

    const backUrl = clean(args.coverBackUrl);
    if ((backUrl || args.coverBackImageData) && explicitBack) {
      const back = await uploadArtToStorage(
        userId,
        gameId,
        "back",
        backUrl ?? "",
        args.coverBackPreviewKey,
        args.coverBackImageData,
      );
      coverError = coverError ?? back.error;
      coverBackBlobKey = back.key;
    } else if (known?.backBlobKey) {
      coverBackBlobKey = known.backBlobKey;
      reusedArt = true;
    } else if (known?.coverKey) {
      reusedArt = true;
    } else if (backUrl) {
      const back = await uploadArtToStorage(
        userId,
        gameId,
        "back",
        backUrl,
        args.coverBackPreviewKey,
        args.coverBackImageData,
      );
      coverError = coverError ?? back.error;
      coverBackBlobKey = back.key;
    }

    const backdropUrl = clean(args.backdropUrl);
    if (backdropUrl && explicitBackdrop) {
      const art = await uploadArtToStorage(
        userId,
        gameId,
        "backdrop",
        backdropUrl,
        args.backdropPreviewKey,
        args.backdropImageData,
      );
      coverError = coverError ?? art.error;
      backdropBlobKey = art.key;
    } else if (known?.backdropBlobKey) {
      backdropBlobKey = known.backdropBlobKey;
      reusedArt = true;
    } else if (backdropUrl) {
      const art = await uploadArtToStorage(
        userId,
        gameId,
        "backdrop",
        backdropUrl,
        args.backdropPreviewKey,
        args.backdropImageData,
      );
      coverError = coverError ?? art.error;
      backdropBlobKey = art.key;
    }

    if (coverBlobKey || coverBackBlobKey || backdropBlobKey) {
      await supabase
        .from("games")
        .update({
          cover_blob_key: coverBlobKey,
          cover_back_blob_key: coverBackBlobKey,
          backdrop_blob_key: backdropBlobKey,
        })
        .eq("id", gameId);
    }

    return { id: gameId, coverError, reusedArt };
  },

  async updateGame(
    args: { id: number } & GameInput,
  ): Promise<{ ok: boolean; coverError: string | null; reusedArt: boolean }> {
    const userId = await requireUserId();
    const { data: existing, error: findErr } = await supabase
      .from("games")
      .select("*")
      .eq("id", args.id)
      .single();
    if (findErr || !existing) {
      throw new Error("Esse jogo não está mais na coleção.");
    }
    const row = existing as GameRow;
    const releaseYear = args.releaseOn ? Number(args.releaseOn.slice(0, 4)) : null;
    const known = await findKnownArt(args.title, args.id, args.platform, releaseYear);
    const explicitFront = args.coverChoice === "manual" || args.coverChoice === "search";
    const explicitBack =
      args.coverBackChoice === "manual" || args.coverBackChoice === "search";
    const explicitBackdrop =
      args.backdropChoice === "manual" || args.backdropChoice === "search";
    const titleChanged = titleMatchKey(args.title) !== titleMatchKey(row.title);

    let coverError: string | null = null;
    let reusedArt = false;
    let coverBlobKey = row.cover_blob_key;
    let coverKey = row.cover_key;
    let coverBackBlobKey = row.cover_back_blob_key;
    let backdropBlobKey = row.backdrop_blob_key;

    const url = clean(args.coverUrl);
    if (url && explicitFront) {
      const cover = await uploadArtToStorage(
        userId,
        args.id,
        "front",
        url,
        args.coverPreviewKey,
        args.coverImageData,
      );
      coverError = cover.error;
      if (cover.key) {
        coverBlobKey = cover.key;
        coverKey = known?.coverKey ?? null;
      }
    } else if (url && !known && !coverBlobKey && !coverKey) {
      const cover = await uploadArtToStorage(
        userId,
        args.id,
        "front",
        url,
        args.coverPreviewKey,
        args.coverImageData,
      );
      coverError = cover.error;
      if (cover.key) coverBlobKey = cover.key;
    }

    const backUrl = clean(args.coverBackUrl);
    const hasExplicitBack = Boolean((backUrl || args.coverBackImageData) && explicitBack);
    if (hasExplicitBack) {
      const back = await uploadArtToStorage(
        userId,
        args.id,
        "back",
        backUrl ?? "",
        args.coverBackPreviewKey,
        args.coverBackImageData,
      );
      coverError = coverError ?? back.error;
      if (back.key) coverBackBlobKey = back.key;
    }

    const backdropUrl = clean(args.backdropUrl);
    if (backdropUrl && explicitBackdrop) {
      const art = await uploadArtToStorage(
        userId,
        args.id,
        "backdrop",
        backdropUrl,
        args.backdropPreviewKey,
        args.backdropImageData,
      );
      coverError = coverError ?? art.error;
      if (art.key) backdropBlobKey = art.key;
    } else if (backdropUrl && !known && !backdropBlobKey && !coverKey) {
      const art = await uploadArtToStorage(
        userId,
        args.id,
        "backdrop",
        backdropUrl,
        args.backdropPreviewKey,
        args.backdropImageData,
      );
      coverError = coverError ?? art.error;
      if (art.key) backdropBlobKey = art.key;
    }

    if (known) {
      if (titleChanged) {
        coverKey = known.coverKey;
        if (!(url && explicitFront)) coverBlobKey = known.frontBlobKey;
        if (!hasExplicitBack) coverBackBlobKey = known.backBlobKey;
        if (!(backdropUrl && explicitBackdrop)) backdropBlobKey = known.backdropBlobKey;
        reusedArt = true;
      } else {
        if (known.coverKey && !coverKey) {
          coverKey = known.coverKey;
          reusedArt = true;
        }
        if (!coverBlobKey && known.frontBlobKey && !(url && explicitFront)) {
          coverBlobKey = known.frontBlobKey;
          reusedArt = true;
        }
        if (!coverBackBlobKey && known.backBlobKey && !hasExplicitBack) {
          coverBackBlobKey = known.backBlobKey;
          reusedArt = true;
        }
        if (
          !backdropBlobKey &&
          known.backdropBlobKey &&
          !(backdropUrl && explicitBackdrop)
        ) {
          backdropBlobKey = known.backdropBlobKey;
          reusedArt = true;
        }
      }
    }

    const mascotSpec = args.mascotSpec ?? (titleChanged ? null : row.mascot_spec);

    const dbFormats = splitBoxFormatForDb(args.boxFormat);
    const { error: updateErr } = await supabase
      .from("games")
      .update({
        media_type: args.mediaType ?? normalizeRowMediaType(row.media_type),
        section: args.section,
        title: args.title.trim(),
        finished_on: args.finishedOn,
        hours_seconds: args.hoursSeconds,
        platform: clean(args.platform),
        rating: args.rating,
        genre: clean(args.genre),
        developer: clean(args.developer),
        release_on: args.releaseOn,
        replay_number: args.replayNumber,
        platinum_total: args.platinumTotal,
        watched_in_cinema:
          args.watchedInCinema !== undefined
            ? Boolean(args.watchedInCinema)
            : Boolean(row.watched_in_cinema),
        seasons_watched:
          args.seasonsWatched !== undefined
            ? clean(args.seasonsWatched)
            : (row.seasons_watched ?? null),
        total_episodes:
          args.totalEpisodes !== undefined
            ? args.totalEpisodes != null && args.totalEpisodes > 0
              ? Math.round(args.totalEpisodes)
              : null
            : (row.total_episodes ?? null),
        total_seasons:
          args.totalSeasons !== undefined
            ? args.totalSeasons != null && args.totalSeasons > 0
              ? Math.round(args.totalSeasons)
              : null
            : (row.total_seasons ?? null),
        total_pages:
          args.totalPages !== undefined
            ? args.totalPages != null && args.totalPages > 0
              ? Math.round(args.totalPages)
              : null
            : (row.total_pages ?? null),
        reading_excerpt:
          args.readingExcerpt !== undefined
            ? args.readingExcerpt?.trim().slice(0, 2400) || null
            : (row.reading_excerpt ?? null),
        issue_number:
          args.issueNumber !== undefined
            ? clean(args.issueNumber)
            : (row.issue_number ?? null),
        cover_key: coverKey,
        cover_blob_key: coverBlobKey,
        cover_back_blob_key: coverBackBlobKey,
        backdrop_blob_key: backdropBlobKey,
        box_format: dbFormats.box_format,
        media_box_format: dbFormats.media_box_format,
        theme_url: clean(args.themeUrl),
        mascot_spec: mascotSpec,
      })
      .eq("id", args.id);

    if (updateErr) throw new Error(updateErr.message);
    return { ok: true, coverError, reusedArt };
  },

  async deleteGame(args: { id: number }): Promise<{ ok: boolean }> {
    const { data: row } = await supabase
      .from("games")
      .select("cover_blob_key, cover_back_blob_key, backdrop_blob_key")
      .eq("id", args.id)
      .maybeSingle();

    const { error: delErr } = await supabase
      .from("games")
      .delete()
      .eq("id", args.id);
    if (delErr) throw new Error(delErr.message);

    const keys = [
      row?.cover_blob_key,
      row?.cover_back_blob_key,
      row?.backdrop_blob_key,
    ].filter((k): k is string => Boolean(k));

    if (keys.length > 0) {
      const userId = await requireUserId();
      const { data: remaining } = await supabase
        .from("games")
        .select("cover_blob_key, cover_back_blob_key, backdrop_blob_key")
        .eq("user_id", userId);
      const inUse = new Set<string>();
      for (const r of remaining ?? []) {
        if (r.cover_blob_key) inUse.add(r.cover_blob_key);
        if (r.cover_back_blob_key) inUse.add(r.cover_back_blob_key);
        if (r.backdrop_blob_key) inUse.add(r.backdrop_blob_key);
      }
      const orphan = [...new Set(keys)].filter((k) => !inUse.has(k) && !isExternalHttpUrl(k));
      if (orphan.length > 0) {
        await supabase.storage.from(STORAGE_BUCKET).remove(orphan);
      }
    }
    return { ok: true };
  },

  async loadUserRoom(targetUserId?: string): Promise<{
    state: Partial<RoomState> | null;
    updatedAt: string | null;
  }> {
    const userId = targetUserId || (await requireUserId());
    const { data, error } = await supabase
      .from("user_rooms")
      .select("state, updated_at")
      .eq("user_id", userId)
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!data?.state || typeof data.state !== "object") {
      return { state: null, updatedAt: null };
    }
    const raw = data.state as Partial<RoomState>;
    if (!Array.isArray(raw.placements)) {
      return { state: null, updatedAt: data.updated_at ?? null };
    }
    const hydrated = await hydrateRoomFromCloud(raw);
    return { state: hydrated, updatedAt: data.updated_at ?? null };
  },

  async saveUserRoom(
    state: RoomState,
  ): Promise<{ ok: boolean; updatedAt: string | null }> {
    const userId = await requireUserId();
    const cloudState = await dehydrateRoomForCloud(userId, state);
    const nowIso = new Date().toISOString();
    const { error } = await supabase.from("user_rooms").upsert(
      {
        user_id: userId,
        state: cloudState,
        updated_at: nowIso,
      },
      { onConflict: "user_id" },
    );
    if (error) throw new Error(error.message);
    return { ok: true, updatedAt: nowIso };
  },

  /* ---------------- Perfil, Amigos e Convites do Quarto 3D ---------------- */

  async getCurrentUserId(): Promise<string> {
    return await requireUserId();
  },

  async getMyProfile(): Promise<UserProfile> {
    const { data: userRes, error: authErr } = await supabase.auth.getUser();
    const user = userRes.user;
    if (authErr || !user) throw new Error("Faça login para acessar seu perfil.");

    const { data: existing, error } = await supabase
      .from("profiles")
      .select(PROFILE_SELECT_COLS)
      .eq("user_id", user.id)
      .maybeSingle();
    if (error) throw new Error(error.message);

    if (existing) {
      const map = await hydrateProfiles([existing as ProfileRow]);
      return map.get(user.id)!;
    }

    // Cria perfil inicial automático baseado no e-mail pra toda conta já ter @usuario editável!
    const emailPrefix = (user.email ?? "jogador").split("@")[0] ?? "jogador";
    const baseUsername = sanitizeUsername(emailPrefix);
    const displayName =
      emailPrefix
        .replace(/[._-]+/g, " ")
        .trim()
        .replace(/\b\w/g, (m) => m.toUpperCase())
        .slice(0, 32) || "Jogador";
    const randomColor =
      AVATAR_COLORS[Math.floor(Math.random() * AVATAR_COLORS.length)] ?? "#38bdf8";

    let created: ProfileRow | null = null;
    for (let attempt = 0; attempt < 4; attempt++) {
      const candidate =
        attempt === 0
          ? baseUsername
          : `${baseUsername.slice(0, 18)}_${Math.floor(100 + Math.random() * 900)}`;
      const { data: ins, error: insErr } = await supabase
        .from("profiles")
        .insert({
          user_id: user.id,
          username: candidate,
          display_name: displayName,
          avatar_color: randomColor,
          shirt_color: randomColor,
          shirt_design: "gamepad",
        })
        .select(PROFILE_SELECT_COLS)
        .single();
      if (!insErr && ins) {
        created = ins as ProfileRow;
        break;
      }
      if (insErr && !insErr.message.toLowerCase().includes("duplicate")) {
        throw new Error(insErr.message);
      }
    }
    if (!created) throw new Error("Não consegui criar seu perfil inicial agora.");
    const map = await hydrateProfiles([created]);
    return map.get(user.id)!;
  },

  async updateMyProfile(args: {
    username: string;
    displayName: string;
    avatarColor?: string;
    avatarImageData?: string | null;
    removeAvatar?: boolean;
    skinTone?: string;
    gender?: AvatarGender;
    species?: AvatarSpecies;
    hairStyle?: AvatarHairStyle;
    hairColor?: string;
  }): Promise<UserProfile> {
    const userId = await requireUserId();
    const cleanUser = args.username.trim().replace(/^@+/, "");
    if (!/^[a-zA-Z0-9_.-]{3,24}$/.test(cleanUser)) {
      throw new Error("Nome de usuário deve ter 3 a 24 caracteres (letras, números, . _ -).");
    }
    const cleanDisplay = args.displayName.trim().slice(0, 40);
    if (!cleanDisplay) {
      throw new Error("Informe um nome de perfil.");
    }

    const { data: currRow } = await supabase
      .from("profiles")
      .select("avatar_blob_key, avatar_color, avatar_skin_tone, avatar_gender, avatar_hair_style, avatar_hair_color")
      .eq("user_id", userId)
      .maybeSingle();

    let avatarBlobKey: string | null = (currRow?.avatar_blob_key as string | null) ?? null;

    if (args.removeAvatar) {
      if (avatarBlobKey) {
        await supabase.storage.from(STORAGE_BUCKET).remove([avatarBlobKey]);
      }
      avatarBlobKey = null;
    } else if (args.avatarImageData) {
      const decoded = decodeBase64Image(args.avatarImageData);
      if (!decoded) throw new Error("Imagem de avatar inválida.");
      const optimized = await optimizeImageForStorage(decoded, "avatar");
      const storagePath = `${userId}/avatar/profile-${Date.now().toString(36)}.${optimized.ext}`;
      const { error: upErr } = await supabase.storage
        .from(STORAGE_BUCKET)
        .upload(storagePath, optimized.bytes, {
          contentType: optimized.contentType,
          cacheControl: STORAGE_CACHE_CONTROL,
          upsert: true,
        });
      if (upErr) throw new Error(`Falha ao enviar foto do perfil: ${upErr.message}`);
      if (avatarBlobKey && avatarBlobKey !== storagePath) {
        await supabase.storage.from(STORAGE_BUCKET).remove([avatarBlobKey]);
      }
      avatarBlobKey = storagePath;
    }

    const { data, error } = await supabase
      .from("profiles")
      .upsert(
        {
          user_id: userId,
          username: cleanUser,
          display_name: cleanDisplay,
          avatar_blob_key: avatarBlobKey,
          avatar_color: args.avatarColor || (currRow?.avatar_color as string) || "#38bdf8",
          avatar_skin_tone: args.skinTone || (currRow?.avatar_skin_tone as string) || "#f3c6a5",
          avatar_gender: args.gender || (currRow?.avatar_gender as string) || "masculino",
          avatar_hair_style: encodeHairAndSpecies(
            args.hairStyle || decodeHairAndSpecies(currRow?.avatar_hair_style as string).hairStyle,
            args.species || decodeHairAndSpecies(currRow?.avatar_hair_style as string).species,
          ),
          avatar_hair_color: args.hairColor || (currRow?.avatar_hair_color as string) || "#1c1917",
          updated_at: new Date().toISOString(),
        },
        { onConflict: "user_id" },
      )
      .select(PROFILE_SELECT_COLS)
      .single();

    if (error) {
      if (error.message.toLowerCase().includes("duplicate") || error.code === "23505") {
        throw new Error(`O @${cleanUser} já está em uso por outra conta. Tente outro!`);
      }
      throw new Error(error.message);
    }
    const map = await hydrateProfiles([data as ProfileRow]);
    return map.get(userId)!;
  },

  async updateMyWardrobe(args: {
    shirtColor: string;
    shirtDesign: string;
    customDrawingDataUrl?: string | null;
    existingBlobKey?: string | null;
    clearCustomDrawing?: boolean;
    saveToRackName?: string | null;
    deleteSavedShirtId?: string | null;
  }): Promise<UserProfile> {
    const userId = await requireUserId();
    const { data: currRow } = await supabase
      .from("profiles")
      .select("shirt_custom_blob_key, saved_shirts")
      .eq("user_id", userId)
      .maybeSingle();

    let savedList: SavedShirtItem[] = Array.isArray(currRow?.saved_shirts)
      ? (currRow.saved_shirts as SavedShirtItem[])
      : [];

    if (args.deleteSavedShirtId) {
      const removed = savedList.find((s) => s.id === args.deleteSavedShirtId) ?? null;
      savedList = savedList.filter((s) => s.id !== args.deleteSavedShirtId);
      const updatePatch: Record<string, unknown> = {
        saved_shirts: savedList,
        updated_at: new Date().toISOString(),
      };
      // Se estava vestindo exatamente a camisa removida/presenteada, troca automaticamente pra outra camisa salva (ou padrão)!
      if (removed) {
        const { data: wornRow } = await supabase
          .from("profiles")
          .select("shirt_color, shirt_design, shirt_custom_blob_key")
          .eq("user_id", userId)
          .maybeSingle();
        const sameColor =
          ((wornRow?.shirt_color as string | null) ?? "").toLowerCase() ===
          removed.shirtColor.toLowerCase();
        const sameDesign = (wornRow?.shirt_design as string | null) === removed.shirtDesign;
        const sameBlob =
          ((wornRow?.shirt_custom_blob_key as string | null) ?? null) ===
          (removed.imageBlobKey ?? null);
        if (sameColor && sameDesign && sameBlob) {
          const fallback = savedList[0] ?? null;
          updatePatch.shirt_color = fallback?.shirtColor ?? "#38bdf8";
          updatePatch.shirt_design = fallback
            ? fallback.imageBlobKey
              ? "custom"
              : fallback.shirtDesign
            : "gamepad";
          updatePatch.shirt_custom_blob_key = fallback?.imageBlobKey ?? null;
        }
      }
      const { data, error } = await supabase
        .from("profiles")
        .update(updatePatch)
        .eq("user_id", userId)
        .select(PROFILE_SELECT_COLS)
        .single();
      if (error) throw new Error(error.message);
      const map = await hydrateProfiles([data as ProfileRow]);
      return map.get(userId)!;
    }

    let shirtBlobKey: string | null =
      args.existingBlobKey !== undefined
        ? args.existingBlobKey
        : ((currRow?.shirt_custom_blob_key as string | null) ?? null);

    if (args.clearCustomDrawing) {
      shirtBlobKey = null;
    } else if (args.customDrawingDataUrl) {
      const raw = args.customDrawingDataUrl.trim();
      let decoded = raw.startsWith("data:image/") ? decodeBase64Image(raw) : null;
      // Se veio de uma URL do Google Imagens, baixa via Edge Function pra salvar em HD no bucket!
      if (!decoded && /^https?:\/\//i.test(raw)) {
        const { data: fData, error: fErr } = await supabase.functions.invoke<{
          base64?: string;
        }>("game-art-search", { body: { op: "fetch_image", url: raw } });
        if (!fErr && fData?.base64) {
          decoded = decodeBase64Image(fData.base64);
        }
      }
      if (decoded) {
        const optimized = await optimizeImageForStorage(decoded, "sticker");
        const storagePath = `${userId}/avatar/shirt-${fastBytesHash(optimized.bytes)}.${optimized.ext}`;
        const { error: upErr } = await supabase.storage
          .from(STORAGE_BUCKET)
          .upload(storagePath, optimized.bytes, {
            contentType: optimized.contentType,
            cacheControl: STORAGE_CACHE_CONTROL,
            upsert: true,
          });
        if (upErr) throw new Error(`Falha ao salvar estampa da camisa: ${upErr.message}`);
        shirtBlobKey = storagePath;
      }
    }

    if (args.saveToRackName) {
      const newEntry: SavedShirtItem = {
        id: `sh-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
        name: args.saveToRackName.trim().slice(0, 24) || "Minha Camisa",
        shirtColor: args.shirtColor || "#38bdf8",
        shirtDesign: shirtBlobKey ? "custom" : args.shirtDesign || "gamepad",
        imageBlobKey: shirtBlobKey,
        imageUrl: null,
      };
      // Evita duplicata idêntica e mantém até 18 camisas salvas no guarda-roupas!
      savedList = [
        newEntry,
        ...savedList.filter(
          (s) =>
            !(
              s.shirtColor.toLowerCase() === newEntry.shirtColor.toLowerCase() &&
              s.shirtDesign === newEntry.shirtDesign &&
              (s.imageBlobKey ?? null) === (newEntry.imageBlobKey ?? null)
            ),
        ),
      ].slice(0, 18);
    }

    const { data, error } = await supabase
      .from("profiles")
      .update({
        shirt_color: args.shirtColor || "#38bdf8",
        shirt_design: shirtBlobKey ? "custom" : args.shirtDesign || "gamepad",
        shirt_custom_blob_key: shirtBlobKey,
        saved_shirts: savedList,
        updated_at: new Date().toISOString(),
      })
      .eq("user_id", userId)
      .select(PROFILE_SELECT_COLS)
      .single();

    if (error) throw new Error(error.message);
    const map = await hydrateProfiles([data as ProfileRow]);
    return map.get(userId)!;
  },

  async updateMyBottoms(args: {
    pantsStyle: PantsStyle;
    pantsColor: string;
    pantsDesign: string;
    customDrawingDataUrl?: string | null;
    existingBlobKey?: string | null;
    clearCustomDrawing?: boolean;
    saveToRackName?: string | null;
    deleteSavedBottomId?: string | null;
  }): Promise<UserProfile> {
    const userId = await requireUserId();
    const { data: currRow } = await supabase
      .from("profiles")
      .select("pants_custom_blob_key, saved_bottoms")
      .eq("user_id", userId)
      .maybeSingle();

    let savedList: SavedBottomItem[] = Array.isArray(currRow?.saved_bottoms)
      ? (currRow.saved_bottoms as SavedBottomItem[])
      : [];

    if (args.deleteSavedBottomId) {
      const removed = savedList.find((b) => b.id === args.deleteSavedBottomId) ?? null;
      savedList = savedList.filter((b) => b.id !== args.deleteSavedBottomId);
      const updatePatch: Record<string, unknown> = {
        saved_bottoms: savedList,
        updated_at: new Date().toISOString(),
      };
      if (removed) {
        const { data: wornRow } = await supabase
          .from("profiles")
          .select("pants_style, pants_color, pants_design, pants_custom_blob_key")
          .eq("user_id", userId)
          .maybeSingle();
        const sameStyle = ((wornRow?.pants_style as string | null) ?? "calca") === removed.style;
        const sameColor =
          ((wornRow?.pants_color as string | null) ?? "").toLowerCase() ===
          removed.color.toLowerCase();
        const sameDesign = (wornRow?.pants_design as string | null) === removed.design;
        const sameBlob =
          ((wornRow?.pants_custom_blob_key as string | null) ?? null) ===
          (removed.imageBlobKey ?? null);
        if (sameStyle && sameColor && sameDesign && sameBlob) {
          const fallback = savedList[0] ?? null;
          updatePatch.pants_style = fallback?.style ?? "calca";
          updatePatch.pants_color = fallback?.color ?? "#1e293b";
          updatePatch.pants_design = fallback
            ? fallback.imageBlobKey
              ? "custom"
              : fallback.design
            : "none";
          updatePatch.pants_custom_blob_key = fallback?.imageBlobKey ?? null;
        }
      }
      const { data, error } = await supabase
        .from("profiles")
        .update(updatePatch)
        .eq("user_id", userId)
        .select(PROFILE_SELECT_COLS)
        .single();
      if (error) throw new Error(error.message);
      const map = await hydrateProfiles([data as ProfileRow]);
      return map.get(userId)!;
    }

    let bottomBlobKey: string | null =
      args.existingBlobKey !== undefined
        ? args.existingBlobKey
        : ((currRow?.pants_custom_blob_key as string | null) ?? null);

    if (args.clearCustomDrawing) {
      bottomBlobKey = null;
    } else if (args.customDrawingDataUrl) {
      const raw = args.customDrawingDataUrl.trim();
      let decoded = raw.startsWith("data:image/") ? decodeBase64Image(raw) : null;
      if (!decoded && /^https?:\/\//i.test(raw)) {
        const { data: fData, error: fErr } = await supabase.functions.invoke<{ base64?: string }>(
          "game-art-search",
          { body: { op: "fetch_image", url: raw } },
        );
        if (!fErr && fData?.base64) decoded = decodeBase64Image(fData.base64);
      }
      if (decoded) {
        const optimized = await optimizeImageForStorage(decoded, "sticker");
        const storagePath = `${userId}/avatar/bottom-${fastBytesHash(optimized.bytes)}.${optimized.ext}`;
        const { error: upErr } = await supabase.storage
          .from(STORAGE_BUCKET)
          .upload(storagePath, optimized.bytes, {
            contentType: optimized.contentType,
            cacheControl: STORAGE_CACHE_CONTROL,
            upsert: true,
          });
        if (upErr) throw new Error(`Falha ao salvar estampa da peça: ${upErr.message}`);
        bottomBlobKey = storagePath;
      }
    }

    if (args.saveToRackName) {
      const newEntry: SavedBottomItem = {
        id: `bt-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
        name: args.saveToRackName.trim().slice(0, 24) || (args.pantsStyle === "bermuda" ? "Minha Bermuda" : "Minha Calça"),
        style: args.pantsStyle === "bermuda" ? "bermuda" : "calca",
        color: args.pantsColor || "#1e293b",
        design: bottomBlobKey ? "custom" : args.pantsDesign || "none",
        imageBlobKey: bottomBlobKey,
        imageUrl: null,
      };
      savedList = [
        newEntry,
        ...savedList.filter(
          (b) =>
            !(
              !b.isGift &&
              b.style === newEntry.style &&
              b.color.toLowerCase() === newEntry.color.toLowerCase() &&
              b.design === newEntry.design &&
              (b.imageBlobKey ?? null) === (newEntry.imageBlobKey ?? null)
            ),
        ),
      ].slice(0, 18);
    }

    const { data, error } = await supabase
      .from("profiles")
      .update({
        pants_style: args.pantsStyle === "bermuda" ? "bermuda" : "calca",
        pants_color: args.pantsColor || "#1e293b",
        pants_design: bottomBlobKey ? "custom" : args.pantsDesign || "none",
        pants_custom_blob_key: bottomBlobKey,
        saved_bottoms: savedList,
        updated_at: new Date().toISOString(),
      })
      .eq("user_id", userId)
      .select(PROFILE_SELECT_COLS)
      .single();

    if (error) throw new Error(error.message);
    const map = await hydrateProfiles([data as ProfileRow]);
    return map.get(userId)!;
  },

  async sendClothingGift(args: {
    recipientUserId: string;
    itemKind: "shirt" | "calca" | "bermuda";
    itemName: string;
    color: string;
    design: string;
    customDrawingDataUrl?: string | null;
    existingBlobKey?: string | null;
    boxColor?: string;
    ribbonColor?: string;
    note?: string;
  }): Promise<{ ok: boolean }> {
    const userId = await requireUserId();
    if (args.recipientUserId === userId) {
      throw new Error("Escolha um amigo pra receber a roupa de presente!");
    }

    let blobKey: string | null = args.existingBlobKey ?? null;
    if (!blobKey && args.customDrawingDataUrl) {
      const raw = args.customDrawingDataUrl.trim();
      const extracted = extractStorageKeyFromUrl(raw);
      if (extracted) {
        blobKey = extracted;
      } else {
        let decoded = raw.startsWith("data:image/") ? decodeBase64Image(raw) : null;
        if (!decoded && /^https?:\/\//i.test(raw)) {
          const { data: fData, error: fErr } = await supabase.functions.invoke<{ base64?: string }>(
            "game-art-search",
            { body: { op: "fetch_image", url: raw } },
          );
          if (!fErr && fData?.base64) decoded = decodeBase64Image(fData.base64);
        }
        if (!decoded) {
          throw new Error("Não consegui carregar essa imagem da estampa. Escolha outra imagem ou foto!");
        }
        const optimized = await optimizeImageForStorage(decoded, "sticker");
        const storagePath = `${userId}/avatar/cloth-gift-${fastBytesHash(optimized.bytes)}.${optimized.ext}`;
        const { error: upErr } = await supabase.storage
          .from(STORAGE_BUCKET)
          .upload(storagePath, optimized.bytes, {
            contentType: optimized.contentType,
            cacheControl: STORAGE_CACHE_CONTROL,
            upsert: true,
          });
        if (upErr) throw new Error(`Falha ao enviar estampa do presente: ${upErr.message}`);
        blobKey = storagePath;
      }
    }

    const { error } = await supabase.from("clothing_gifts").insert({
      sender_user_id: userId,
      recipient_user_id: args.recipientUserId,
      item_kind: args.itemKind,
      item_name:
        args.itemName.trim().slice(0, 28) ||
        (args.itemKind === "shirt"
          ? "Camisa Presente"
          : args.itemKind === "bermuda"
            ? "Bermuda Presente"
            : "Calça Presente"),
      color: args.color || "#38bdf8",
      design: blobKey ? "custom" : args.design || "none",
      image_blob_key: blobKey,
      box_color: args.boxColor || "#dc2626",
      ribbon_color: args.ribbonColor || "#fbbf24",
      note: args.note?.trim().slice(0, 120) || null,
    });
    if (error) throw new Error(error.message);
    return { ok: true };
  },

  async listUnclaimedClothingGifts(): Promise<ClothingGiftItem[]> {
    const userId = await requireUserId();
    const { data, error } = await supabase
      .from("clothing_gifts")
      .select(
        "id, sender_user_id, recipient_user_id, item_kind, item_name, color, design, image_blob_key, box_color, ribbon_color, note, claimed_at, created_at",
      )
      .eq("recipient_user_id", userId)
      .is("claimed_at", null)
      .order("created_at", { ascending: true })
      .limit(20);
    if (error) throw new Error(error.message);

    const rows = (data ?? []) as ClothingGiftRow[];
    if (rows.length === 0) return [];

    const senderIds = [...new Set(rows.map((r) => r.sender_user_id))];
    const blobKeys = rows.map((r) => r.image_blob_key).filter((k): k is string => Boolean(k));
    const [{ data: profs }, signedImgs] = await Promise.all([
      supabase.from("profiles").select(PROFILE_SELECT_COLS).in("user_id", senderIds),
      signStorageKeys(blobKeys),
    ]);
    const profileMap = await hydrateProfiles((profs ?? []) as ProfileRow[]);

    return rows.map((r) => ({
      id: r.id,
      senderUserId: r.sender_user_id,
      recipientUserId: r.recipient_user_id,
      itemKind: r.item_kind,
      itemName: r.item_name,
      color: r.color,
      design: r.design,
      imageBlobKey: r.image_blob_key,
      imageUrl: r.image_blob_key ? (signedImgs.get(r.image_blob_key) ?? null) : null,
      boxColor: r.box_color || "#dc2626",
      ribbonColor: r.ribbon_color || "#fbbf24",
      note: r.note,
      claimedAt: r.claimed_at,
      createdAt: r.created_at,
      senderProfile: profileMap.get(r.sender_user_id) ?? {
        userId: r.sender_user_id,
        username: "amigo",
        displayName: "Amigo",
        avatarUrl: null,
        avatarBlobKey: null,
        avatarColor: "#38bdf8",
        shirtColor: "#38bdf8",
        shirtDesign: "gamepad",
        shirtImageUrl: null,
        pantsStyle: "calca",
        pantsColor: "#1e293b",
        pantsDesign: "none",
        pantsImageUrl: null,
        skinTone: "#f3c6a5",
        gender: "masculino",
        species: "human",
        hairStyle: "curto",
        hairColor: "#1c1917",
        savedShirts: [],
        savedBottoms: [],
      },
    }));
  },

  async claimClothingGift(gift: ClothingGiftItem, wearNow = false): Promise<UserProfile> {
    const userId = await requireUserId();
    await supabase
      .from("clothing_gifts")
      .update({ claimed_at: new Date().toISOString() })
      .eq("id", gift.id);

    const { data: currRow } = await supabase
      .from("profiles")
      .select("saved_shirts, saved_bottoms")
      .eq("user_id", userId)
      .maybeSingle();

    if (gift.itemKind === "shirt") {
      const currShirts: SavedShirtItem[] = Array.isArray(currRow?.saved_shirts)
        ? (currRow.saved_shirts as SavedShirtItem[])
        : [];
      const added: SavedShirtItem = {
        id: `gift-sh-${gift.id.slice(0, 8)}`,
        name: gift.itemName,
        shirtColor: gift.color,
        shirtDesign: gift.imageBlobKey ? "custom" : gift.design,
        imageBlobKey: gift.imageBlobKey,
        imageUrl: null,
        isGift: true,
        giftedBy: gift.senderProfile.username,
        giftedByName: gift.senderProfile.displayName,
        giftedAt: gift.createdAt,
      };
      const nextShirts = [added, ...currShirts.filter((s) => s.id !== added.id)].slice(0, 24);
      const patch: Record<string, unknown> = {
        saved_shirts: nextShirts,
        updated_at: new Date().toISOString(),
      };
      if (wearNow) {
        patch.shirt_color = added.shirtColor;
        patch.shirt_design = added.shirtDesign;
        patch.shirt_custom_blob_key = added.imageBlobKey ?? null;
      }
      const { data, error } = await supabase
        .from("profiles")
        .update(patch)
        .eq("user_id", userId)
        .select(PROFILE_SELECT_COLS)
        .single();
      if (error) throw new Error(error.message);
      const map = await hydrateProfiles([data as ProfileRow]);
      return map.get(userId)!;
    }

    const currBottoms: SavedBottomItem[] = Array.isArray(currRow?.saved_bottoms)
      ? (currRow.saved_bottoms as SavedBottomItem[])
      : [];
    const addedBottom: SavedBottomItem = {
      id: `gift-bt-${gift.id.slice(0, 8)}`,
      name: gift.itemName,
      style: gift.itemKind === "bermuda" ? "bermuda" : "calca",
      color: gift.color,
      design: gift.imageBlobKey ? "custom" : gift.design,
      imageBlobKey: gift.imageBlobKey,
      imageUrl: null,
      isGift: true,
      giftedBy: gift.senderProfile.username,
      giftedByName: gift.senderProfile.displayName,
      giftedAt: gift.createdAt,
    };
    const nextBottoms = [addedBottom, ...currBottoms.filter((b) => b.id !== addedBottom.id)].slice(0, 24);
    const patch: Record<string, unknown> = {
      saved_bottoms: nextBottoms,
      updated_at: new Date().toISOString(),
    };
    if (wearNow) {
      patch.pants_style = addedBottom.style;
      patch.pants_color = addedBottom.color;
      patch.pants_design = addedBottom.design;
      patch.pants_custom_blob_key = addedBottom.imageBlobKey ?? null;
    }
    const { data, error } = await supabase
      .from("profiles")
      .update(patch)
      .eq("user_id", userId)
      .select(PROFILE_SELECT_COLS)
      .single();
    if (error) throw new Error(error.message);
    const map = await hydrateProfiles([data as ProfileRow]);
    return map.get(userId)!;
  },

  async searchProfiles(query: string): Promise<UserProfile[]> {
    const userId = await requireUserId();
    const q = query.trim().replace(/^@+/, "");
    if (q.length < 2) return [];
    const safe = q.replace(/[%_]/g, "");
    const { data, error } = await supabase
      .from("profiles")
      .select(PROFILE_SELECT_COLS)
      .neq("user_id", userId)
      .or(`username.ilike.%${safe}%,display_name.ilike.%${safe}%`)
      .order("username", { ascending: true })
      .limit(16);
    if (error) throw new Error(error.message);
    const rows = (data ?? []) as ProfileRow[];
    const map = await hydrateProfiles(rows);
    return rows.map((r) => map.get(r.user_id)!).filter(Boolean);
  },

  async listFriends(): Promise<{
    friends: FriendEntry[];
    incoming: FriendEntry[];
    outgoing: FriendEntry[];
  }> {
    const userId = await requireUserId();
    const { data, error } = await supabase
      .from("friendships")
      .select("id, requester_id, addressee_id, status, created_at")
      .or(`requester_id.eq.${userId},addressee_id.eq.${userId}`)
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);

    const rows = (data ?? []) as FriendshipRow[];
    const otherIds = [
      ...new Set(rows.map((r) => (r.requester_id === userId ? r.addressee_id : r.requester_id))),
    ];
    let profileMap = new Map<string, UserProfile>();
    if (otherIds.length > 0) {
      const { data: profs } = await supabase
        .from("profiles")
        .select(PROFILE_SELECT_COLS)
        .in("user_id", otherIds);
      profileMap = await hydrateProfiles((profs ?? []) as ProfileRow[]);
    }

    const friends: FriendEntry[] = [];
    const incoming: FriendEntry[] = [];
    const outgoing: FriendEntry[] = [];

    for (const r of rows) {
      const otherId = r.requester_id === userId ? r.addressee_id : r.requester_id;
      const profile = profileMap.get(otherId) ?? {
        userId: otherId,
        username: "jogador",
        displayName: "Jogador",
        avatarUrl: null,
        avatarBlobKey: null,
        avatarColor: "#38bdf8",
        shirtColor: "#38bdf8",
        shirtDesign: "gamepad",
        shirtImageUrl: null,
        pantsStyle: "calca",
        pantsColor: "#1e293b",
        pantsDesign: "none",
        pantsImageUrl: null,
        skinTone: "#f3c6a5",
        gender: "masculino",
        species: "human",
        hairStyle: "curto",
        hairColor: "#1c1917",
        savedShirts: [],
        savedBottoms: [],
      };
      if (r.status === "accepted") {
        friends.push({
          friendshipId: r.id,
          status: "accepted",
          direction: "friend",
          profile,
          createdAt: r.created_at,
        });
      } else if (r.addressee_id === userId) {
        incoming.push({
          friendshipId: r.id,
          status: "pending",
          direction: "incoming",
          profile,
          createdAt: r.created_at,
        });
      } else {
        outgoing.push({
          friendshipId: r.id,
          status: "pending",
          direction: "outgoing",
          profile,
          createdAt: r.created_at,
        });
      }
    }

    return { friends, incoming, outgoing };
  },

  async sendFriendRequest(targetUserId: string): Promise<{ ok: boolean }> {
    const userId = await requireUserId();
    if (targetUserId === userId) throw new Error("Você não pode adicionar a si mesmo.");
    const { error } = await supabase.from("friendships").insert({
      requester_id: userId,
      addressee_id: targetUserId,
      status: "pending",
    });
    if (error) {
      if (error.code === "23505" || error.message.toLowerCase().includes("duplicate")) {
        throw new Error("Já existe um pedido ou amizade com esse jogador.");
      }
      throw new Error(error.message);
    }
    // Notifica por e-mail o usuário que recebeu a solicitação de amizade (não bloqueia a UI!)
    void supabase.functions
      .invoke("notify-friend-room", {
        body: { type: "friend_request", targetUserId },
      })
      .catch(() => {});
    return { ok: true };
  },

  async acceptFriendRequest(friendshipId: string): Promise<{ ok: boolean }> {
    const { error } = await supabase
      .from("friendships")
      .update({ status: "accepted", updated_at: new Date().toISOString() })
      .eq("id", friendshipId);
    if (error) throw new Error(error.message);
    return { ok: true };
  },

  async removeFriendship(friendshipId: string): Promise<{ ok: boolean }> {
    const { error } = await supabase.from("friendships").delete().eq("id", friendshipId);
    if (error) throw new Error(error.message);
    return { ok: true };
  },

  async sendRoomInvite(guestUserId: string, message?: string): Promise<{ ok: boolean }> {
    const userId = await requireUserId();
    // Remove convite antigo igual pra não acumular duplicado
    await supabase
      .from("room_invites")
      .delete()
      .eq("host_user_id", userId)
      .eq("guest_user_id", guestUserId);
    const { error } = await supabase.from("room_invites").insert({
      host_user_id: userId,
      guest_user_id: guestUserId,
      message: message?.trim().slice(0, 120) || "Bora visitar meu Quarto 3D!",
    });
    if (error) throw new Error(error.message);
    return { ok: true };
  },

  async notifyFriendsEnteredMyRoom(): Promise<{
    sent: number;
    friendsCount: number;
    emailConfigured: boolean;
  }> {
    try {
      const { data, error } = await supabase.functions.invoke<{
        sent?: number;
        friendsCount?: number;
        emailConfigured?: boolean;
      }>("notify-friend-room", { body: {} });
      if (error || !data) return { sent: 0, friendsCount: 0, emailConfigured: false };
      return {
        sent: data.sent ?? 0,
        friendsCount: data.friendsCount ?? 0,
        emailConfigured: Boolean(data.emailConfigured),
      };
    } catch {
      return { sent: 0, friendsCount: 0, emailConfigured: false };
    }
  },

  async listIncomingRoomInvites(): Promise<RoomInviteEntry[]> {
    const userId = await requireUserId();
    const nowIso = new Date().toISOString();
    const { data, error } = await supabase
      .from("room_invites")
      .select("id, host_user_id, guest_user_id, message, created_at, expires_at")
      .eq("guest_user_id", userId)
      .gt("expires_at", nowIso)
      .order("created_at", { ascending: false })
      .limit(12);
    if (error) throw new Error(error.message);

    const rows = (data ?? []) as RoomInviteRow[];
    if (rows.length === 0) return [];
    const hostIds = [...new Set(rows.map((r) => r.host_user_id))];
    const { data: profs } = await supabase
      .from("profiles")
      .select(PROFILE_SELECT_COLS)
      .in("user_id", hostIds);
    const profileMap = await hydrateProfiles((profs ?? []) as ProfileRow[]);

    return rows.map((r) => ({
      id: r.id,
      hostUserId: r.host_user_id,
      guestUserId: r.guest_user_id,
      message: r.message,
      createdAt: r.created_at,
      expiresAt: r.expires_at,
      hostProfile: profileMap.get(r.host_user_id) ?? {
        userId: r.host_user_id,
        username: "amigo",
        displayName: "Amigo",
        avatarUrl: null,
        avatarBlobKey: null,
        avatarColor: "#38bdf8",
        shirtColor: "#38bdf8",
        shirtDesign: "gamepad",
        shirtImageUrl: null,
        pantsStyle: "calca",
        pantsColor: "#1e293b",
        pantsDesign: "none",
        pantsImageUrl: null,
        skinTone: "#f3c6a5",
        gender: "masculino",
        species: "human",
        hairStyle: "curto",
        hairColor: "#1c1917",
        savedShirts: [],
        savedBottoms: [],
      },
    }));
  },

  async dismissRoomInvite(inviteId: string): Promise<{ ok: boolean }> {
    const { error } = await supabase.from("room_invites").delete().eq("id", inviteId);
    if (error) throw new Error(error.message);
    return { ok: true };
  },

  /* ---------------- Presentes de Action Figure (atrás da porta!) ---------------- */

  async sendActionFigureGift(args: {
    recipientUserId: string;
    figureName: string;
    plaqueText: string;
    imageDataOrUrl: string | null;
    accentColor: string;
    boxColor: string;
    ribbonColor: string;
    note?: string;
  }): Promise<{ ok: boolean }> {
    const userId = await requireUserId();
    if (args.recipientUserId === userId) {
      throw new Error("Escolha um amigo pra receber o presente!");
    }

    let imageBlobKey: string | null = null;
    let imageUrl: string | null = null;
    const rawImg = args.imageDataOrUrl?.trim() || null;

    if (rawImg) {
      const existingKey = extractStorageKeyFromUrl(rawImg);
      if (existingKey && existingKey.startsWith(`${userId}/`)) {
        imageBlobKey = existingKey;
      } else if (rawImg.startsWith("data:image/")) {
        const decoded = decodeBase64Image(rawImg);
        if (decoded) {
          const optimized = await optimizeImageForStorage(decoded, "sticker");
          const path = `${userId}/gift/${fastBytesHash(optimized.bytes)}.${optimized.ext}`;
          const { error: upErr } = await supabase.storage
            .from(STORAGE_BUCKET)
            .upload(path, optimized.bytes, {
              contentType: optimized.contentType,
              cacheControl: STORAGE_CACHE_CONTROL,
              upsert: true,
            });
          if (!upErr) {
            imageBlobKey = path;
          } else {
            imageUrl = rawImg.length <= 160_000 ? rawImg : null;
          }
        }
      } else {
        imageUrl = rawImg;
      }
    }

    const { error } = await supabase.from("action_figure_gifts").insert({
      sender_user_id: userId,
      recipient_user_id: args.recipientUserId,
      figure_name: args.figureName.trim().slice(0, 48) || "Action Figure",
      plaque_text: args.plaqueText.trim().toUpperCase().slice(0, 18) || "PRESENTE",
      image_blob_key: imageBlobKey,
      image_url: imageUrl,
      accent_color: args.accentColor || "#f59e0b",
      box_color: args.boxColor || "#dc2626",
      ribbon_color: args.ribbonColor || "#fbbf24",
      note: args.note?.trim().slice(0, 140) || null,
    });
    if (error) throw new Error(error.message);
    return { ok: true };
  },

  async listUnopenedGifts(): Promise<ActionFigureGift[]> {
    const userId = await requireUserId();
    const { data, error } = await supabase
      .from("action_figure_gifts")
      .select(
        "id, sender_user_id, recipient_user_id, figure_name, plaque_text, image_blob_key, image_url, accent_color, box_color, ribbon_color, note, opened_at, created_at",
      )
      .eq("recipient_user_id", userId)
      .is("opened_at", null)
      .order("created_at", { ascending: true })
      .limit(20);
    if (error) throw new Error(error.message);

    const rows = (data ?? []) as ActionFigureGiftRow[];
    if (rows.length === 0) return [];

    const senderIds = [...new Set(rows.map((r) => r.sender_user_id))];
    const blobKeys = rows
      .map((r) => r.image_blob_key)
      .filter((k): k is string => Boolean(k));

    const [{ data: profs }, signedImgs] = await Promise.all([
      supabase
        .from("profiles")
        .select(PROFILE_SELECT_COLS)
        .in("user_id", senderIds),
      signStorageKeys(blobKeys),
    ]);
    const profileMap = await hydrateProfiles((profs ?? []) as ProfileRow[]);

    return rows.map((r) => ({
      id: r.id,
      senderUserId: r.sender_user_id,
      recipientUserId: r.recipient_user_id,
      figureName: r.figure_name,
      plaqueText: r.plaque_text,
      imageUrl: r.image_blob_key
        ? (signedImgs.get(r.image_blob_key) ?? r.image_url)
        : r.image_url,
      accentColor: r.accent_color || "#f59e0b",
      boxColor: r.box_color || "#dc2626",
      ribbonColor: r.ribbon_color || "#fbbf24",
      note: r.note,
      openedAt: r.opened_at,
      createdAt: r.created_at,
      senderProfile: profileMap.get(r.sender_user_id) ?? {
        userId: r.sender_user_id,
        username: "amigo",
        displayName: "Amigo",
        avatarUrl: null,
        avatarBlobKey: null,
        avatarColor: "#38bdf8",
        shirtColor: "#38bdf8",
        shirtDesign: "gamepad",
        shirtImageUrl: null,
        pantsStyle: "calca",
        pantsColor: "#1e293b",
        pantsDesign: "none",
        pantsImageUrl: null,
        skinTone: "#f3c6a5",
        gender: "masculino",
        species: "human",
        hairStyle: "curto",
        hairColor: "#1c1917",
        savedShirts: [],
        savedBottoms: [],
      },
    }));
  },

  async markGiftOpened(giftId: string): Promise<{ ok: boolean }> {
    const { error } = await supabase
      .from("action_figure_gifts")
      .update({ opened_at: new Date().toISOString() })
      .eq("id", giftId);
    if (error) throw new Error(error.message);
    return { ok: true };
  },

  /** Exclusivo da conta do Criador (lucasquandt10@gmail.com): envia moedinhas 🪙 pra qualquer usuário! */
  async creatorGrantCoins(args: {
    targetUserId: string;
    amount: number;
    note?: string;
  }): Promise<{ ok: boolean; amount: number; totalGranted: number }> {
    const { data, error } = await supabase.functions.invoke<{
      ok?: boolean;
      amount?: number;
      totalGranted?: number;
      error?: string;
    }>("creator-coins", {
      body: {
        targetUserId: args.targetUserId,
        amount: Math.floor(args.amount),
        note: args.note?.trim() || undefined,
      },
    });
    if (error) {
      throw new Error(error.message || "Falha ao enviar moedinhas.");
    }
    if (!data?.ok) {
      throw new Error(data?.error || "Não foi possível enviar moedinhas.");
    }
    return {
      ok: true,
      amount: data.amount ?? Math.floor(args.amount),
      totalGranted: data.totalGranted ?? 0,
    };
  },

  /** Exclui definitivamente a própria conta no Supabase Auth (libera o e-mail para novo cadastro). */
  async deleteMyAccount(): Promise<{ ok: boolean }> {
    const { data, error } = await supabase.functions.invoke<{
      ok?: boolean;
      error?: string;
    }>("delete-account", {
      body: { confirm: true },
    });
    if (error) {
      throw new Error(error.message || "Falha ao excluir a conta.");
    }
    if (!data?.ok) {
      throw new Error(data?.error || "Não foi possível excluir a conta.");
    }
    try {
      await supabase.auth.signOut();
    } catch {
      // Usuário já foi removido no Auth; ignora erro local de signOut.
    }
    return { ok: true };
  },

  /** Atualiza no perfil quando o usuário esteve online pela última vez e quando entrou no próprio Quarto 3D. */
  async touchMyActivity(opts?: { insideRoom?: boolean }): Promise<void> {
    const userId = await requireUserId();
    const nowIso = new Date().toISOString();
    const patch: { last_seen_at: string; last_room_at?: string } = {
      last_seen_at: nowIso,
    };
    if (opts?.insideRoom) {
      patch.last_room_at = nowIso;
    }
    await supabase.from("profiles").update(patch).eq("user_id", userId);
  },
};
