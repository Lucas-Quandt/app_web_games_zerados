// Camada de dados 100% online via Supabase (Postgres + Storage + Edge Functions).
// Todos os dados e imagens do usuário ficam salvos na nuvem com Row Level Security
// (RLS), acessíveis e editáveis em qualquer dispositivo autenticado.

import type { RoomState } from "./roomShelfStore";
import { supabase } from "./supabase";

export type SectionKey = "zerados" | "rezerados" | "platinados" | "infinitos";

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
  | "celular";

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
  coverKey: string | null;
  coverUrl: string | null;
  coverBackUrl: string | null;
  backdropUrl: string | null;
  boxFormat: BoxFormatKey | null;
  themeUrl: string | null;
  mascotSpec: MascotSpec | null;
}

export interface GameInput {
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
  cover_key: string | null;
  cover_blob_key: string | null;
  cover_back_blob_key: string | null;
  backdrop_blob_key: string | null;
  box_format: BoxFormatKey | null;
  theme_url: string | null;
  mascot_spec: MascotSpec | null;
}

const STORAGE_BUCKET = "game-art";
const SIGNED_URL_TTL_SECONDS = 3600;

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
  if (cleanPreview && cleanPreview.startsWith(`${userId}/`)) {
    return { key: cleanPreview, error: null };
  }

  let decoded = imageData ? decodeBase64Image(imageData) : null;

  // Se o navegador não conseguiu ler os bytes (CORS), pede pra Edge Function baixar.
  if (!decoded && url) {
    const { data, error } = await supabase.functions.invoke<{
      base64?: string;
      contentType?: string;
      ext?: string;
      error?: string;
    }>("game-art-search", {
      body: { op: "fetch_image", url },
    });
    if (!error && data?.base64) {
      decoded = decodeBase64Image(data.base64);
    }
  }

  if (!decoded) {
    return { key: null, error: `Não consegui baixar/guardar essa ${label}.` };
  }

  const path = `${userId}/${gameId}-${kind}-${Date.now()}.${decoded.ext}`;
  const { error: uploadError } = await supabase.storage
    .from(STORAGE_BUCKET)
    .upload(path, decoded.bytes, {
      contentType: decoded.contentType,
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
  const { data } = await supabase
    .from("games")
    .select(
      "id, title, cover_key, cover_blob_key, cover_back_blob_key, backdrop_blob_key",
    )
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
  const unique = [...new Set(keys.filter(Boolean))];
  const map = new Map<string, string>();
  if (unique.length === 0) return map;
  const { data } = await supabase.storage
    .from(STORAGE_BUCKET)
    .createSignedUrls(unique, SIGNED_URL_TTL_SECONDS);
  for (const item of data ?? []) {
    if (item.path && item.signedUrl) {
      map.set(item.path, item.signedUrl);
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
  const match = url.match(/\/storage\/v1\/object\/sign\/game-art\/([^?]+)/);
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
    const path = `${userId}/room/${fastBytesHash(decoded.bytes)}.${decoded.ext}`;
    if (!uploadedRoomKeys.has(path)) {
      const { error } = await supabase.storage
        .from(STORAGE_BUCKET)
        .upload(path, decoded.bytes, {
          contentType: decoded.contentType,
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
  const pcWallpaperUrl = await prepareRoomAssetForCloud(userId, state.pcWallpaperUrl);

  const wallPosters = await Promise.all(
    state.wallPosters.map(async (p) => ({
      ...p,
      imageUrl: await prepareRoomAssetForCloud(userId, p.imageUrl),
    })),
  );

  const actionFigures = await Promise.all(
    state.actionFigures.map(async (f) => ({
      ...f,
      imageUrl: await prepareRoomAssetForCloud(userId, f.imageUrl),
    })),
  );

  const wishlist = await Promise.all(
    state.wishlist.map(async (w) => ({
      ...w,
      coverUrl: await prepareRoomAssetForCloud(userId, w.coverUrl),
      backCoverUrl: await prepareRoomAssetForCloud(userId, w.backCoverUrl),
      discArtUrls: w.discArtUrls?.length
        ? (
            await Promise.all(
              w.discArtUrls.map((u) => prepareRoomAssetForCloud(userId, u)),
            )
          ).filter((u): u is string => Boolean(u))
        : undefined,
    })),
  );

  return {
    ...state,
    pcWallpaperUrl,
    wallPosters,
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
  for (const p of rawState.wallPosters ?? []) collect(p.imageUrl);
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

  return {
    ...rawState,
    pcWallpaperUrl: resolveUrl(rawState.pcWallpaperUrl),
    wallPosters: (rawState.wallPosters ?? []).map((p) => ({
      ...p,
      imageUrl: resolveUrl(p.imageUrl),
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
  async listGames(_args: Record<string, never> = {}): Promise<{ games: Game[] }> {
    const { data, error } = await supabase
      .from("games")
      .select("*")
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
        coverKey: row.cover_key,
        coverUrl: row.cover_blob_key ? (signed.get(row.cover_blob_key) ?? null) : null,
        coverBackUrl: row.cover_back_blob_key
          ? (signed.get(row.cover_back_blob_key) ?? null)
          : null,
        backdropUrl: row.backdrop_blob_key
          ? (signed.get(row.backdrop_blob_key) ?? null)
          : null,
        boxFormat: row.box_format,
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

    const { data: inserted, error: insertError } = await supabase
      .from("games")
      .insert({
        user_id: userId,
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
        cover_key: known?.coverKey ?? null,
        box_format: args.boxFormat,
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

    const { error: updateErr } = await supabase
      .from("games")
      .update({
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
        cover_key: coverKey,
        cover_blob_key: coverBlobKey,
        cover_back_blob_key: coverBackBlobKey,
        backdrop_blob_key: backdropBlobKey,
        box_format: args.boxFormat,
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
      const { data: remaining } = await supabase
        .from("games")
        .select("cover_blob_key, cover_back_blob_key, backdrop_blob_key");
      const inUse = new Set<string>();
      for (const r of remaining ?? []) {
        if (r.cover_blob_key) inUse.add(r.cover_blob_key);
        if (r.cover_back_blob_key) inUse.add(r.cover_back_blob_key);
        if (r.backdrop_blob_key) inUse.add(r.backdrop_blob_key);
      }
      const orphan = [...new Set(keys)].filter((k) => !inUse.has(k));
      if (orphan.length > 0) {
        await supabase.storage.from(STORAGE_BUCKET).remove(orphan);
      }
    }
    return { ok: true };
  },

  async loadUserRoom(): Promise<{
    state: Partial<RoomState> | null;
    updatedAt: string | null;
  }> {
    const userId = await requireUserId();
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
};
