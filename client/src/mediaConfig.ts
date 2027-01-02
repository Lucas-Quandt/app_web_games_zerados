// Detecção inteligente de carcaças coloridas/translúcidas reais por jogo,
// busca de rótulo real de cartucho/disco na internet e persistência local
// de personalizações da mídia física 3D.

import { api } from "./api";
import { fetchGifAsDataUrl, isGifUrlOrData } from "./animatedGif3d";
import { downloadArtImage, fileToArtJpeg, isPublicHttpUrl } from "./artClient";
import type { BoxFormatKey } from "./supabaseApi";

export interface ShellAppearance {
  color: string;
  translucent: boolean;
  label: string;
  /** Somente Game Boy Color sem chanfro (cartucho transparente/arredondado no topo). */
  gbcClearMold?: boolean;
  /** Acabamento metálico (ex.: Zelda dourado, Pokémon Gold/Silver). */
  metallic?: boolean;
}

export interface MediaOverride {
  shellColor?: string | null;
  translucent?: boolean | null;
  metallic?: boolean | null;
  labelDataUrl?: string | null;
  /** Quando true, usa a imagem inteira do rótulo sem desenhar faixa sintética por cima. */
  labelFullBleed?: boolean;
}

export interface MediaLabelCandidate {
  id: string;
  label: string;
  source: string;
  url: string;
  previewUrl: string;
}

export interface ShellColorPreset {
  id: string;
  label: string;
  color: string;
  translucent: boolean;
  metallic?: boolean;
}

export const SHELL_COLOR_PRESETS: ShellColorPreset[] = [
  { id: "auto", label: "Automático do jogo", color: "", translucent: false },
  { id: "gba-leafgreen", label: "Verde translúcido (LeafGreen)", color: "#08b836", translucent: true },
  { id: "gba-firered", label: "Vermelho translúcido (FireRed)", color: "#d92027", translucent: true },
  { id: "gba-emerald", label: "Esmeralda translúcido (Emerald)", color: "#059669", translucent: true },
  { id: "gba-sapphire", label: "Azul translúcido (Sapphire)", color: "#1d4ed8", translucent: true },
  { id: "gbc-clear", label: "Cristal transparente (GBC)", color: "#cfd8e3", translucent: true },
  { id: "gbc-crystal", label: "Azul gelo translúcido (Crystal)", color: "#5cb8e4", translucent: true },
  { id: "gbc-pink", label: "Rosa translúcido", color: "#ec4899", translucent: true },
  { id: "gold", label: "Dourado metálico (Zelda/Gold)", color: "#d4a42a", translucent: false, metallic: true },
  { id: "silver", label: "Prata metálico (Silver)", color: "#b6bec9", translucent: false, metallic: true },
  { id: "yellow", label: "Amarelo (DK64 / Yellow)", color: "#eab308", translucent: false },
  { id: "red", label: "Vermelho sólido", color: "#cc1f26", translucent: false },
  { id: "blue", label: "Azul sólido", color: "#1d4ed8", translucent: false },
  { id: "green", label: "Verde sólido", color: "#16a34a", translucent: false },
  { id: "black", label: "Preto fosco", color: "#1d2028", translucent: false },
  { id: "gray", label: "Cinza clássico", color: "#9da1ac", translucent: false },
  { id: "white", label: "Branco", color: "#eef1f7", translucent: false },
];

function norm(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

/**
 * Identifica automaticamente a cor e transparência autênticas do cartucho/cartão
 * real com base no nome do jogo e no console (ex.: Pokémon LeafGreen verde
 * translúcido, FireRed vermelho translúcido, Zelda N64 dourado, GBC cristal...).
 */
export function detectDefaultShellAppearance(
  title: string,
  format: BoxFormatKey,
): ShellAppearance {
  const t = ` ${norm(title)} `;
  const has = (...terms: string[]) => terms.some((w) => t.includes(` ${w} `) || t.includes(w));

  if (format === "gba") {
    if (has("leafgreen", "leaf green")) {
      return { color: "#09b838", translucent: true, label: "Verde translúcido original (LeafGreen)" };
    }
    if (has("firered", "fire red")) {
      return { color: "#dc2424", translucent: true, label: "Vermelho translúcido original (FireRed)" };
    }
    if (has("emerald", "esmeralda")) {
      return { color: "#049c52", translucent: true, label: "Verde esmeralda translúcido (Emerald)" };
    }
    if (has("ruby", "rubi")) {
      return { color: "#be1234", translucent: true, label: "Vermelho rubi translúcido (Ruby)" };
    }
    if (has("sapphire", "safira")) {
      return { color: "#1748c6", translucent: true, label: "Azul safira translúcido (Sapphire)" };
    }
    if (has("boktai")) {
      return { color: "#9ea8b8", translucent: true, label: "Fumê translúcido com sensor solar" };
    }
    return { color: "#3b3f4a", translucent: false, label: "Cinza grafite padrão GBA" };
  }

  if (format === "gbc") {
    if (has("crystal", "cristal")) {
      return { color: "#67bce6", translucent: true, gbcClearMold: true, label: "Azul gelo translúcido (Crystal)" };
    }
    if (has("gold", "ouro") && has("pokemon")) {
      return { color: "#cfa12e", translucent: false, metallic: true, label: "Dourado metálico (Pokémon Gold)" };
    }
    if (has("silver", "prata") && has("pokemon")) {
      return { color: "#b6c0ce", translucent: false, metallic: true, label: "Prata metálico (Pokémon Silver)" };
    }
    if (has("kirby tilt")) {
      return { color: "#ec4899", translucent: true, gbcClearMold: true, label: "Rosa translúcido original" };
    }
    if (has("donkey kong country")) {
      return { color: "#19b83e", translucent: false, label: "Verde vibrante GBC" };
    }
    if (has("link s awakening", "links awakening", "pokemon pinball", "pokemon trading card", "wario land")) {
      return { color: "#22252e", translucent: false, label: "Preto dual-mode GBC/GB" };
    }
    return { color: "#ced8e2", translucent: true, gbcClearMold: true, label: "Cristal translúcido GBC (placa visível)" };
  }

  if (format === "game-boy") {
    if (has("pokemon red", "pokemon vermelho")) {
      return { color: "#cc2229", translucent: false, label: "Vermelho original (Pokémon Red)" };
    }
    if (has("pokemon blue", "pokemon azul")) {
      return { color: "#1d4ed8", translucent: false, label: "Azul original (Pokémon Blue)" };
    }
    if (has("pokemon yellow", "pokemon amarelo", "donkey kong land")) {
      return { color: "#eab308", translucent: false, label: "Amarelo original" };
    }
    if (has("pokemon green", "pokemon verde")) {
      return { color: "#189444", translucent: false, label: "Verde original (Pokémon Green)" };
    }
    return { color: "#8c909d", translucent: false, label: "Cinza clássico Game Boy" };
  }

  if (format === "n64") {
    if (has("ocarina of time", "majora s mask", "majoras mask", "pokemon stadium 2")) {
      return { color: "#cca028", translucent: false, metallic: true, label: "Dourado edição especial N64" };
    }
    if (has("donkey kong 64", "dk64", "tony hawk s pro skater 2")) {
      return { color: "#eab308", translucent: false, label: "Amarelo banana original N64" };
    }
    if (has("spider man", "spiderman", "all star baseball 2001")) {
      return { color: "#c81e24", translucent: false, label: "Vermelho original N64" };
    }
    if (has("tony hawk", "hydro thunder", "world is not enough", "007")) {
      return { color: "#1d4ed8", translucent: false, label: "Azul cobalto original N64" };
    }
    if (has("turok 2", "turok rage", "wwf no mercy", "aidyn")) {
      return { color: "#1c1f26", translucent: false, label: "Preto original N64" };
    }
    if (has("army men", "rayman 2", "battletanx")) {
      return { color: "#2d6e35", translucent: false, label: "Verde original N64" };
    }
    return { color: "#8d929e", translucent: false, label: "Cinza padrão Nintendo 64" };
  }

  if (format === "snes") {
    if (has("doom", "maximum carnage")) {
      return { color: "#c41e26", translucent: false, label: "Vermelho edição especial SNES" };
    }
    if (has("killer instinct")) {
      return { color: "#1a1d24", translucent: false, label: "Preto edição especial SNES" };
    }
    return { color: "#a5a8b2", translucent: false, label: "Cinza clássico Super Nintendo" };
  }

  if (format === "nes") {
    if (has("zelda")) {
      return { color: "#d4a42a", translucent: false, metallic: true, label: "Dourado clássico NES (Zelda)" };
    }
    return { color: "#a9adb8", translucent: false, label: "Cinza padrão NES" };
  }

  if (format === "ds") {
    if (has("heartgold", "soulsilver", "heart gold", "soul silver", "pokemon black", "pokemon white")) {
      return { color: "#15171d", translucent: false, label: "Preto infravermelho NTR-031" };
    }
    return { color: "#363a45", translucent: false, label: "Cinza-escuro padrão DS (NTR-005)" };
  }

  if (format === "3ds") {
    return { color: "#eef1f7", translucent: false, label: "Branco padrão Nintendo 3DS" };
  }

  if (format === "switch-2") {
    return { color: "#e60012", translucent: false, label: "Vermelho exclusivo Switch 2" };
  }

  if (format === "switch") {
    return { color: "#22252e", translucent: false, label: "Preto fosco Nintendo Switch" };
  }

  if (format === "mega-drive") {
    return { color: "#181a21", translucent: false, label: "Preto brilhante Mega Drive" };
  }

  if (format === "master-system" || format === "atari-2600" || format === "ps-vita") {
    return { color: "#181a22", translucent: false, label: "Preto clássico" };
  }

  if (format === "psp") {
    return { color: "#eef2f6", translucent: true, label: "Casca UMD branca translúcida" };
  }

  return { color: "#cbd5e1", translucent: false, label: "Mídia óptica padrão" };
}

/* ---------------- Persistência local de personalização ---------------- */

const STORAGE_PREFIX = "mjz.physicalMedia.v1.";

export function loadMediaOverride(gameId: number): MediaOverride | null {
  try {
    const raw = window.localStorage.getItem(`${STORAGE_PREFIX}${gameId}`);
    if (!raw) return null;
    return JSON.parse(raw) as MediaOverride;
  } catch {
    return null;
  }
}

export function saveMediaOverride(gameId: number, override: MediaOverride | null): void {
  try {
    const key = `${STORAGE_PREFIX}${gameId}`;
    if (
      !override ||
      (!override.shellColor &&
        override.translucent == null &&
        override.metallic == null &&
        !override.labelDataUrl)
    ) {
      window.localStorage.removeItem(key);
      return;
    }
    window.localStorage.setItem(key, JSON.stringify(override));
  } catch {
    // Quota ou modo privado — ignora silenciosamente.
  }
}

/* ---------------- Busca de arte real de cartucho / disco na internet ---------------- */

function formatSearchKeyword(format: BoxFormatKey): { consoleName: string; mediaWord: string } {
  switch (format) {
    case "snes": return { consoleName: "SNES Super Nintendo", mediaWord: "cartridge" };
    case "nes": return { consoleName: "NES", mediaWord: "cartridge" };
    case "n64": return { consoleName: "Nintendo 64 N64", mediaWord: "cartridge" };
    case "gba": return { consoleName: "Game Boy Advance GBA", mediaWord: "cartridge" };
    case "gbc": return { consoleName: "Game Boy Color GBC", mediaWord: "cartridge" };
    case "game-boy": return { consoleName: "Game Boy", mediaWord: "cartridge" };
    case "ds": return { consoleName: "Nintendo DS", mediaWord: "cartridge" };
    case "3ds": return { consoleName: "Nintendo 3DS", mediaWord: "cartridge" };
    case "switch": return { consoleName: "Nintendo Switch", mediaWord: "cartridge" };
    case "switch-2": return { consoleName: "Nintendo Switch 2", mediaWord: "cartridge" };
    case "mega-drive": return { consoleName: "Sega Genesis Mega Drive", mediaWord: "cartridge" };
    case "master-system": return { consoleName: "Master System", mediaWord: "cartridge" };
    case "atari-2600": return { consoleName: "Atari 2600", mediaWord: "cartridge" };
    case "ps-vita": return { consoleName: "PS Vita", mediaWord: "cartridge" };
    case "psp": return { consoleName: "PSP", mediaWord: "UMD disc" };
    case "gamecube": return { consoleName: "GameCube", mediaWord: "disc" };
    case "ps1": return { consoleName: "PlayStation PS1", mediaWord: "disc CD" };
    case "ps2": return { consoleName: "PlayStation 2 PS2", mediaWord: "disc DVD" };
    case "ps3": return { consoleName: "PS3", mediaWord: "disc" };
    case "ps4": return { consoleName: "PS4", mediaWord: "disc" };
    case "ps5": return { consoleName: "PS5", mediaWord: "disc" };
    case "xbox-classico": return { consoleName: "Xbox", mediaWord: "disc" };
    case "xbox-360": return { consoleName: "Xbox 360", mediaWord: "disc" };
    case "xbox-one": return { consoleName: "Xbox One", mediaWord: "disc" };
    case "xbox-series": return { consoleName: "Xbox Series X", mediaWord: "disc" };
    case "wii": return { consoleName: "Nintendo Wii", mediaWord: "disc" };
    case "wii-u": return { consoleName: "Wii U", mediaWord: "disc" };
    case "saturn": return { consoleName: "Sega Saturn", mediaWord: "disc" };
    case "dreamcast": return { consoleName: "Dreamcast", mediaWord: "disc" };
    default: return { consoleName: "", mediaWord: "logo art" };
  }
}

async function searchWikimediaMediaLabels(
  query: string,
): Promise<MediaLabelCandidate[]> {
  try {
    const url =
      `https://commons.wikimedia.org/w/api.php?action=query&generator=search` +
      `&gsrnamespace=6&gsrsearch=${encodeURIComponent(query)}&gsrlimit=6` +
      `&prop=imageinfo&iiprop=url|mime&iiurlwidth=640&format=json&origin=*`;
    const res = await fetch(url);
    if (!res.ok) return [];
    const data = (await res.json()) as {
      query?: {
        pages?: Record<
          string,
          {
            pageid: number;
            title: string;
            imageinfo?: Array<{ url?: string; thumburl?: string; mime?: string }>;
          }
        >;
      };
    };
    const pages = Object.values(data.query?.pages ?? {});
    const out: MediaLabelCandidate[] = [];
    for (const p of pages) {
      const info = p.imageinfo?.[0];
      const imgUrl = info?.thumburl ?? info?.url;
      if (!imgUrl || !info?.mime?.startsWith("image/")) continue;
      if (info.mime === "image/svg+xml") continue;
      const cleanTitle = p.title.replace(/^File:/i, "").replace(/\.[^.]+$/, "");
      out.push({
        id: `commons-${p.pageid}`,
        label: cleanTitle.slice(0, 60),
        source: "Wikimedia Commons",
        url: imgUrl,
        previewUrl: imgUrl,
      });
    }
    return out;
  } catch {
    return [];
  }
}

/**
 * Procura na internet artes reais do rótulo do cartucho / estampa do disco / logo
 * do jogo (que muitas vezes diferem da capa da caixinha!).
 */
export async function searchPhysicalLabelImages(args: {
  title: string;
  format: BoxFormatKey;
  platform?: string | null;
  releaseYear?: number | null;
  customQuery?: string | null;
}): Promise<MediaLabelCandidate[]> {
  const { consoleName, mediaWord } = formatSearchKeyword(args.format);
  const query =
    args.customQuery?.trim() ||
    `${args.title} ${consoleName} ${mediaWord} label`.trim();

  const [aiSearch, commons] = await Promise.all([
    api
      .buscarImagensMascote({
        query,
        title: args.title,
        platform: args.platform ?? consoleName,
        releaseYear: args.releaseYear ?? null,
      })
      .catch(() => ({ results: [], subjectName: null, message: null })),
    searchWikimediaMediaLabels(`${args.title} ${mediaWord}`),
  ]);

  const seen = new Set<string>();
  const merged: MediaLabelCandidate[] = [];
  for (const item of aiSearch.results) {
    if (!item.url || seen.has(item.url)) continue;
    seen.add(item.url);
    merged.push({
      id: item.id,
      label: item.label,
      source: item.source,
      url: item.url,
      previewUrl: item.previewUrl,
    });
  }
  for (const item of commons) {
    if (seen.has(item.url)) continue;
    seen.add(item.url);
    merged.push(item);
  }
  return merged.slice(0, 10);
}

/**
 * Converte uma URL pública (com fallback via proxy da Edge Function se CORS
 * bloquear) em Data URL JPEG pronta para texturizar o WebGL sem erro de CORS.
 */
export async function importLabelFromUrl(url: string): Promise<string | null> {
  const trimmed = url.trim();
  if (!isPublicHttpUrl(trimmed)) return null;
  if (isGifUrlOrData(trimmed)) {
    const gifData = await fetchGifAsDataUrl(trimmed, (u) => api.baixarImagemExterna(u));
    if (gifData) return gifData;
  }
  try {
    const base64 = await downloadArtImage(trimmed, 512);
    return `data:image/jpeg;base64,${base64}`;
  } catch {
    // Fallback via proxy da Edge Function caso o site bloqueie CORS.
  }
  try {
    const blob = await api.baixarImagemExterna(trimmed);
    if (!blob) return null;
    const file = new File([blob], blob.type === "image/gif" ? "label.gif" : "label.png", {
      type: blob.type || "image/png",
    });
    const converted = await fileToArtJpeg(file, 512);
    return converted.previewUrl;
  } catch {
    return null;
  }
}

export async function importLabelFromFile(file: File): Promise<string | null> {
  try {
    const converted = await fileToArtJpeg(file, 512);
    return converted.previewUrl;
  } catch {
    return null;
  }
}
