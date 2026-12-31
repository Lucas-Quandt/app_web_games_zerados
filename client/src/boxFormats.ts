// Formatos físicos reais das caixinhas por console (proporção, espessura,
// lombada, moldura e faixa), compartilhados entre as prateleiras principais,
// o Dashboard e o Meu Quarto 3D.

import type { BoxFormatKey, MediaType } from "./supabaseApi";

export interface BoxBand {
  bg?: string;
  className?: string;
  text: string;
  color: string;
  height: string;
  align?: "center" | "left";
  italic?: boolean;
}

export interface BoxFormatSpec {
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
  /** True para Livro, Mangá e Revista HQ — renderiza bordas com folhinhas fechadas e abre mostrando páginas reais por dentro! */
  isPrintMedia?: "livro" | "manga" | "hq";
  /** Cor base das folhinhas fechadas (creme pra livro, papel jornal pra mangá, branco brilhante pra HQ). */
  pageColor?: string;
}

export const BOX_FORMATS: BoxFormatSpec[] = [
  { key: "padrao", label: "Padrão da coleção", aspect: 0.75, depth: 30, radius: 12, spineText: "#ffffff", edge: "#1b2450" },
  { key: "ps1", label: "PlayStation 1 (jewel case)", aspect: 1.08, depth: 18, radius: 4, spineBg: "#e8ecf4", spineText: "#1a1a2e", edge: "#cfd6e4", frame: "#dfe5ef", framePad: 1.6, faceClass: "box-jewel-edge" },
  { key: "ps2", label: "PlayStation 2", aspect: 0.71, depth: 26, radius: 8, spineBg: "#f2f4f8", spineText: "#111111", edge: "#1e4cc4", frame: "#2255d6", framePad: 1.4, band: { bg: "#111111", text: "PlayStation 2", color: "#ffffff", height: "9%" } },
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
  // Mídias físicas de Cinema, Animes, Séries e Doramas!
  { key: "bluray", label: "Blu-ray Disc", aspect: 0.78, depth: 20, radius: 9, spineBg: "#0b4ec2", spineText: "#ffffff", edge: "#093a94", frame: "#0c56d6", framePad: 1.8, band: { bg: "#0b4ec2", text: "Blu-ray Disc", color: "#ffffff", height: "10%" } },
  { key: "dvd", label: "DVD Video", aspect: 0.71, depth: 26, radius: 7, spineBg: "#14161c", spineText: "#fde68a", edge: "#1c2029", frame: "#171a22", framePad: 1.4, band: { bg: "#12141a", text: "DVD VIDEO", color: "#f5c542", height: "9%" } },
  { key: "uhd4k", label: "4K Ultra HD", aspect: 0.78, depth: 20, radius: 9, spineBg: "#090a0f", spineText: "#e2e8f0", edge: "#151821", frame: "#11131a", framePad: 1.8, band: { bg: "#090a0f", text: "4K ULTRA HD", color: "#f8fafc", height: "10%" } },
  { key: "boxset", label: "Box Colecionador / Temporada", aspect: 0.73, depth: 42, radius: 5, spineBg: "#1d1838", spineText: "#fde68a", edge: "#2a2252", frame: "#2b2254", framePad: 1.8, faceClass: "box-cardboard", band: { bg: "#1a1433", text: "COLLECTOR BOX", color: "#fbbf24", height: "9%" } },
  { key: "vhs", label: "Fita VHS Retrô", aspect: 0.58, depth: 42, radius: 4, spineBg: "#1c1917", spineText: "#fde68a", edge: "#292524", frame: "#272320", framePad: 1.6, faceClass: "box-cardboard", band: { bg: "#1c1917", text: "VHS Hi-Fi", color: "#f59e0b", height: "10%" } },
  // Modelos físicos 3D de Livros, Mangás e Revistas HQ (com folhinhas fechadas na lateral, topo e base!)
  { key: "livro", label: "Livro (Capa Dura / Brochura)", aspect: 0.66, depth: 38, radius: 4, spineBg: "#2c1e16", spineText: "#fde68a", edge: "#3b281e", faceClass: "box-cardboard", isPrintMedia: "livro", pageColor: "#f3ead6" },
  { key: "manga", label: "Mangá (Volume Tankōbon)", aspect: 0.68, depth: 18, radius: 3, spineBg: "#1b1e29", spineText: "#ffffff", edge: "#252938", isPrintMedia: "manga", pageColor: "#eee8dc" },
  { key: "hq", label: "Revista HQ / Quadrinhos", aspect: 0.65, depth: 10, radius: 2, spineBg: "#b91c1c", spineText: "#ffffff", edge: "#7f1d1d", isPrintMedia: "hq", pageColor: "#f5f7fb" },
];

export function boxFormatSpec(key: BoxFormatKey): BoxFormatSpec {
  return BOX_FORMATS.find((f) => f.key === key) ?? BOX_FORMATS[0]!;
}

/** Detecta o formato da caixa pelo texto livre da plataforma ou pelo nicho (Filmes/Animes/Séries/Doramas/Livros). */
export function detectBoxFormat(
  platform: string | null,
  mediaType?: MediaType | null,
): BoxFormatSpec {
  // Animes, Séries e Doramas sempre usam o modelo Blu-ray (independente de Crunchyroll, Netflix, Viki, etc.)!
  if (mediaType === "animes" || mediaType === "series" || mediaType === "doramas") {
    return boxFormatSpec("bluray");
  }
  const text = ` ${(platform ?? "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()} `;
  const rules: Array<[RegExp, BoxFormatKey]> = [
    [/ manga | tankobon | manhwa | manhua | light novel /, "manga"],
    [/ hq | quadrinho | quadrinhos | comic | comics | gibi | graphic novel | marvel | dc /, "hq"],
    [/ livro | book | capa dura | brochura | kindle | romance | literatura /, "livro"],
    [/ 4k | uhd | ultra hd | imax /, "uhd4k"],
    [/ blu ?ray | bluray | bd /, "bluray"],
    [/ vhs | fita /, "vhs"],
    [/ box | colecionador | temporada | season /, "boxset"],
    [/ dvd /, "dvd"],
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
  if (mediaType === "filmes") return boxFormatSpec("bluray");
  if (mediaType === "livros") return boxFormatSpec("livro");
  return boxFormatSpec("padrao");
}

/**
 * Dimensões físicas reais em metros virtuais (escala ~1mm = 0.00182m) de cada
 * plataforma na estante 3D — assim PS1 jewel case, PS2 DVD, PS3/PS4/PS5 Blu-ray,
 * Switch/Switch 2, SNES horizontal, GBA quadrado e PC caixa grande respeitam
 * fielmente suas alturas, larguras e espessuras reais lado a lado!
 */
export function realCaseDimensions3D(
  spec: BoxFormatSpec,
  discCount = 1,
): {
  w: number;
  h: number;
  d: number;
} {
  // Referência real (em mm):
  // PS1/Dreamcast jewel 1 CD: 142w x 125h x 10.5d | PS1 multi-CD (2..4 CDs): 142w x 125h x 24d!
  // PS2 DVD 1 disco: 135w x 190h x 15d | PS2 2 discos: 135w x 190h x 17d!
  // PS3/PS4/PS5/XOne/Series/WiiU Blu-ray: 135w x 170h x 14d
  // Switch / Switch 2: 105w x 170h x 11d
  // PSP: 104w x 176h x 14d | PS Vita: 104w x 135h x 11d
  // DS / 3DS: 125w x 135h x 15d
  // GB / GBC / GBA: 127w x 127h x 24d
  // SNES (horizontal!): 178w x 126h x 34d
  // N64 / NES / Atari: 128w x 178h x 32d
  // Mega Drive / Master System: 128w x 175h x 24d
  // PC caixa grande: 162w x 212h x 42d
  switch (spec.key) {
    case "ps1":
      return { w: 0.258, h: 0.228, d: discCount >= 2 ? 0.044 : 0.022 };
    case "dreamcast":
      return { w: 0.258, h: 0.228, d: discCount >= 2 ? 0.044 : 0.024 };
    case "ps2":
      return { w: 0.246, h: 0.346, d: discCount >= 2 ? 0.036 : 0.031 };
    case "xbox-classico":
    case "xbox-360":
    case "gamecube":
    case "wii":
      return { w: 0.246, h: 0.346, d: 0.032 };
    case "ps3":
    case "ps4":
    case "ps5":
    case "xbox-one":
    case "xbox-series":
    case "wii-u":
    case "pc":
      return { w: 0.246, h: 0.31, d: 0.03 };
    case "switch":
    case "switch-2":
      return { w: 0.192, h: 0.31, d: 0.024 };
    case "psp":
      return { w: 0.19, h: 0.32, d: 0.028 };
    case "ps-vita":
      return { w: 0.19, h: 0.246, d: 0.024 };
    case "ds":
    case "3ds":
      return { w: 0.226, h: 0.246, d: 0.03 };
    case "game-boy":
    case "gbc":
    case "gba":
      return { w: 0.232, h: 0.232, d: 0.046 };
    case "snes":
      return { w: 0.324, h: 0.23, d: 0.058 };
    case "n64":
    case "nes":
    case "atari-2600":
      return { w: 0.234, h: 0.324, d: 0.056 };
    case "mega-drive":
    case "master-system":
      return { w: 0.232, h: 0.318, d: 0.044 };
    case "saturn":
      return { w: 0.196, h: 0.348, d: 0.038 };
    case "celular":
      return { w: 0.165, h: 0.295, d: 0.02 };
    case "bluray":
    case "uhd4k":
      return { w: 0.246, h: 0.31, d: 0.026 };
    case "dvd":
      return { w: 0.246, h: 0.346, d: 0.031 };
    case "boxset":
      return { w: 0.25, h: 0.346, d: 0.052 };
    case "vhs":
      return { w: 0.195, h: 0.348, d: 0.048 };
    case "livro":
      return { w: 0.22, h: 0.335, d: 0.05 };
    case "manga":
      return { w: 0.195, h: 0.285, d: 0.022 };
    case "hq":
      return { w: 0.242, h: 0.365, d: 0.015 };
    default:
      return { w: 0.246, h: 0.328, d: 0.034 };
  }
}
