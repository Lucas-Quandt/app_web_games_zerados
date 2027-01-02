/**
 * Motor WebGL 3D de mídias físicas reais por console (do Atari 2600 até
 * PS5, Xbox Series X|S e Nintendo Switch 2).
 *
 * Recursos:
 * - Geometria fiel frente e verso baseada em cartuchos e discos reais
 *   (SNES com 5 frisos + 2 parafusos frontais + etiqueta traseira, GBA com
 *   aba curva + parafuso central + MODEL NO. AGB-002, Game Boy / GBC com
 *   chanfro ou topo translúcido + placa verde e bateria internas, DS/3DS com
 *   17 pinos dourados e placa verde, Mega Drive com sulco traseiro e SEGA
 *   CAUTION, Switch 1 preto, Switch 2 vermelho, PS1 CD preto espelhado,
 *   PS2 DVD índigo, GameCube Mini-DVD 8cm, PSP UMD...).
 * - Suporte a carcaças coloridas, metálicas e translúcidas (dois passes
 *   WebGL com PCB interna + chips + bateria redonda prateada visíveis!).
 * - Textura dupla (rótulo frontal + verso detalhado do console) e suporte
 *   a arte real do cartucho/disco separada da capa da caixinha.
 * - Canvas dedicado por montagem (imune ao React StrictMode no Edge/Chrome).
 */

import * as THREE from "three";
import { detectDefaultShellAppearance } from "./mediaConfig";
import type { BoxFormatKey } from "./supabaseApi";

export interface PhysicalMediaInfo {
  label: string;
  subtitle: string;
  kind: "disc" | "cartridge" | "card" | "umd" | "chip";
  trayBg: string;
  trayAccent: string;
}

export interface PhysicalMediaRenderOptions {
  format: BoxFormatKey;
  title: string;
  coverUrl?: string | null;
  /** Arte real do rótulo do cartucho/disco (se o usuário escolheu/subiu uma). */
  customLabelUrl?: string | null;
  /** Quando true, preenche o rótulo inteiro com a arte real sem faixa sintética por cima. */
  labelFullBleed?: boolean;
  /** Cor customizada da carcaça (se omitida, detecta automaticamente pelo jogo/console). */
  shellColor?: string | null;
  /** Plástico translúcido mostrando placa interna (se omitido, detecta automaticamente). */
  translucent?: boolean | null;
  /** Acabamento metálico (ex.: Zelda dourado, Pokémon Gold/Silver). */
  metallic?: boolean | null;
  onFail?: () => void;
}

export function physicalMediaInfo(format: BoxFormatKey): PhysicalMediaInfo {
  switch (format) {
    case "ps1":
      return {
        label: "CD preto · PlayStation 1",
        subtitle: "Disco preto espelhado no verso + rótulo oficial",
        kind: "disc",
        trayBg: "#1b1d24",
        trayAccent: "#94a3b8",
      };
    case "ps2":
      return {
        label: "DVD · PlayStation 2",
        subtitle: "Verso azul-violeta iridescente + rótulo PS2",
        kind: "disc",
        trayBg: "#11131a",
        trayAccent: "#3b82f6",
      };
    case "ps3":
      return {
        label: "Blu-ray · PlayStation 3",
        subtitle: "Disco Blu-ray prateado + faixa PS3",
        kind: "disc",
        trayBg: "#191b22",
        trayAccent: "#cbd5e1",
      };
    case "ps4":
      return {
        label: "Blu-ray · PlayStation 4",
        subtitle: "Disco Blu-ray azulado + rótulo PS4",
        kind: "disc",
        trayBg: "#0a2a6b",
        trayAccent: "#38bdf8",
      };
    case "ps5":
      return {
        label: "Ultra HD Blu-ray · PlayStation 5",
        subtitle: "Disco Blu-ray 4K + faixa branca/azul PS5",
        kind: "disc",
        trayBg: "#0c2d73",
        trayAccent: "#60a5fa",
      };
    case "psp":
      return {
        label: "UMD · PlayStation Portable",
        subtitle: "Casca branca translúcida com mini-disco interno",
        kind: "umd",
        trayBg: "#14161e",
        trayAccent: "#e2e8f0",
      };
    case "ps-vita":
      return {
        label: "PS Vita Card · PlayStation Vita",
        subtitle: "Mini cartão preto com contatos dourados atrás",
        kind: "card",
        trayBg: "#073485",
        trayAccent: "#60a5fa",
      };
    case "xbox-classico":
      return {
        label: "DVD · Xbox Clássico",
        subtitle: "Disco com anel verde clássico + rótulo",
        kind: "disc",
        trayBg: "#0d4a11",
        trayAccent: "#4ade80",
      };
    case "xbox-360":
      return {
        label: "DVD · Xbox 360",
        subtitle: "Disco com aro verde-limão + rótulo",
        kind: "disc",
        trayBg: "#2e6b12",
        trayAccent: "#84cc16",
      };
    case "xbox-one":
      return {
        label: "Blu-ray · Xbox One",
        subtitle: "Disco Blu-ray Xbox + rótulo do jogo",
        kind: "disc",
        trayBg: "#0e5a12",
        trayAccent: "#22c55e",
      };
    case "xbox-series":
      return {
        label: "Blu-ray · Xbox Series X|S",
        subtitle: "Disco Blu-ray Series X|S + rótulo",
        kind: "disc",
        trayBg: "#0c4f10",
        trayAccent: "#4ade80",
      };
    case "nes":
      return {
        label: "Cartucho · NES / Nintendinho",
        subtitle: "Cartucho alto com ranhuras laterais, etiqueta traseira e pinos",
        kind: "cartridge",
        trayBg: "#1a1c22",
        trayAccent: "#94a3b8",
      };
    case "snes":
      return {
        label: "Cartucho · Super Nintendo",
        subtitle: "Abas com 5 frisos, 2 parafusos frontais, rótulo dobrado e verso Nintendo",
        kind: "cartridge",
        trayBg: "#2e2948",
        trayAccent: "#a78bfa",
      };
    case "n64":
      return {
        label: "Cartucho · Nintendo 64",
        subtitle: "Topo arqueado, etiqueta traseira cinza e pinos dourados",
        kind: "cartridge",
        trayBg: "#27272f",
        trayAccent: "#ef4444",
      };
    case "gamecube":
      return {
        label: "Mini-DVD 8cm · GameCube",
        subtitle: "Mini-disco compacto exclusivo do GameCube",
        kind: "disc",
        trayBg: "#242142",
        trayAccent: "#8b5cf6",
      };
    case "wii":
      return {
        label: "Optical Disc · Nintendo Wii",
        subtitle: "Disco branco/prata clássico do Wii",
        kind: "disc",
        trayBg: "#e5e7eb",
        trayAccent: "#38bdf8",
      };
    case "wii-u":
      return {
        label: "Optical Disc · Wii U",
        subtitle: "Disco de borda arredondada + faixa azul Wii U",
        kind: "disc",
        trayBg: "#007ea6",
        trayAccent: "#38bdf8",
      };
    case "switch":
      return {
        label: "Game Card · Nintendo Switch",
        subtitle: "Cartão preto fosco com pinos dourados atrás",
        kind: "card",
        trayBg: "#1c1d24",
        trayAccent: "#e60012",
      };
    case "switch-2":
      return {
        label: "Game Card vermelho · Nintendo Switch 2",
        subtitle: "Novo cartão vermelho exclusivo do Switch 2",
        kind: "card",
        trayBg: "#7f0612",
        trayAccent: "#ff2a3c",
      };
    case "game-boy":
      return {
        label: "Cartucho · Game Boy",
        subtitle: "Chanfro superior direito, 5 frisos, oval GAME BOY e verso com parafuso",
        kind: "cartridge",
        trayBg: "#393d4a",
        trayAccent: "#94a3b8",
      };
    case "gbc":
      return {
        label: "Cartucho · Game Boy Color",
        subtitle: "Carcaça translúcida ou colorida com placa interna e bateria visíveis",
        kind: "cartridge",
        trayBg: "#2e2454",
        trayAccent: "#a78bfa",
      };
    case "gba":
      return {
        label: "Cartucho · Game Boy Advance",
        subtitle: "Aba superior curva, rótulo largo, MODEL NO. AGB-002 e cores especiais",
        kind: "cartridge",
        trayBg: "#282252",
        trayAccent: "#818cf8",
      };
    case "ds":
      return {
        label: "Game Card · Nintendo DS",
        subtitle: "Cartão NTR com 17 contatos dourados e placa verde no verso",
        kind: "card",
        trayBg: "#1a1b22",
        trayAccent: "#94a3b8",
      };
    case "3ds":
      return {
        label: "Game Card · Nintendo 3DS",
        subtitle: "Cartão branco com orelhinha lateral e contatos dourados",
        kind: "card",
        trayBg: "#e5e7eb",
        trayAccent: "#ef4444",
      };
    case "master-system":
      return {
        label: "Cartucho · Master System",
        subtitle: "Cartucho preto Sega com faixa quadriculada vermelha",
        kind: "cartridge",
        trayBg: "#16171d",
        trayAccent: "#ef4444",
      };
    case "mega-drive":
      return {
        label: "Cartucho · Mega Drive",
        subtitle: "Carcaça preta arqueada + verso SEGA MADE IN JAPAN e CAUTION",
        kind: "cartridge",
        trayBg: "#131419",
        trayAccent: "#ef4444",
      };
    case "saturn":
      return {
        label: "CD-ROM · Sega Saturn",
        subtitle: "Disco CD-ROM Saturn + rótulo do jogo",
        kind: "disc",
        trayBg: "#12131c",
        trayAccent: "#3b82f6",
      };
    case "dreamcast":
      return {
        label: "GD-ROM · Dreamcast",
        subtitle: "Disco branco com detalhe espiral laranja",
        kind: "disc",
        trayBg: "#e2e6ef",
        trayAccent: "#f97316",
      };
    case "atari-2600":
      return {
        label: "Cartucho · Atari 2600",
        subtitle: "Cartucho preto clássico anos 80 com frisos laterais",
        kind: "cartridge",
        trayBg: "#17171c",
        trayAccent: "#f59e0b",
      };
    case "pc":
      return {
        label: "DVD-ROM · PC",
        subtitle: "Disco físico de PC com rótulo do jogo",
        kind: "disc",
        trayBg: "#151f3d",
        trayAccent: "#38bdf8",
      };
    case "celular":
      return {
        label: "Game Chip · Celular",
        subtitle: "Cartão digital com contatos dourados",
        kind: "chip",
        trayBg: "#151d38",
        trayAccent: "#2dd4bf",
      };
    case "bluray":
      return {
        label: "Blu-ray Disc · Cinema HD",
        subtitle: "Disco Blu-ray azul cobalto iridescente com arte do título",
        kind: "disc",
        trayBg: "#0a2a6b",
        trayAccent: "#38bdf8",
      };
    case "dvd":
      return {
        label: "DVD Video",
        subtitle: "Disco DVD prateado/dourado clássico com rótulo",
        kind: "disc",
        trayBg: "#14161c",
        trayAccent: "#fbbf24",
      };
    case "uhd4k":
      return {
        label: "4K Ultra HD Blu-ray",
        subtitle: "Disco 4K UHD escuro com reflexo prismático",
        kind: "disc",
        trayBg: "#0a0b10",
        trayAccent: "#e2e8f0",
      };
    case "boxset":
      return {
        label: "Blu-ray · Edição Colecionador",
        subtitle: "Disco especial de Box de Temporada / Colecionador",
        kind: "disc",
        trayBg: "#1d1838",
        trayAccent: "#fbbf24",
      };
    case "vhs":
      return {
        label: "Fita VHS Hi-Fi",
        subtitle: "Cassete VHS retrô com janelinhas e etiqueta frontal",
        kind: "cartridge",
        trayBg: "#1c1917",
        trayAccent: "#f59e0b",
      };
    case "livro":
      return {
        label: "Livro físico · Páginas internas",
        subtitle: "Folhas em papel creme com texto literário ao abrir",
        kind: "card",
        trayBg: "#2c1e16",
        trayAccent: "#f59e0b",
      };
    case "manga":
      return {
        label: "Mangá · Quadros internos",
        subtitle: "Páginas de mangá em preto e branco com cenas reais",
        kind: "card",
        trayBg: "#181a24",
        trayAccent: "#f472b6",
      };
    case "hq":
      return {
        label: "Revista HQ · Páginas coloridas",
        subtitle: "Quadros coloridos da revista em quadrinhos",
        kind: "card",
        trayBg: "#2a1215",
        trayAccent: "#ef4444",
      };
    default:
      return {
        label: "Disco da coleção",
        subtitle: "Mídia física 3D com a arte do título",
        kind: "disc",
        trayBg: "#171f42",
        trayAccent: "#ffb627",
      };
  }
}

/* ---------------- Matemática 3D ---------------- */

type Vec3 = [number, number, number];
type Vec2 = [number, number];

function hexRgb(hex: string): Vec3 {
  const clean = hex.replace("#", "").trim();
  const full = clean.length === 3 ? clean.replace(/(.)/g, "$1$1") : clean;
  const n = parseInt(full, 16);
  if (Number.isNaN(n)) return [0.6, 0.62, 0.68];
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

function shadeHex(hex: string, factor: number): string {
  const [r, g, b] = hexRgb(hex);
  const clampByte = (v: number) => Math.max(0, Math.min(255, Math.round(v * 255)));
  const toH = (v: number) => clampByte(v).toString(16).padStart(2, "0");
  return `#${toH(r * factor)}${toH(g * factor)}${toH(b * factor)}`;
}

function matMul(a: number[], b: number[]): number[] {
  const out = new Array<number>(16).fill(0);
  for (let c = 0; c < 4; c++) {
    for (let r = 0; r < 4; r++) {
      let s = 0;
      for (let k = 0; k < 4; k++) s += (a[k * 4 + r] ?? 0) * (b[c * 4 + k] ?? 0);
      out[c * 4 + r] = s;
    }
  }
  return out;
}

function matRotateXYZ(rx: number, ry: number, rz: number): number[] {
  const [cx, sx] = [Math.cos(rx), Math.sin(rx)];
  const [cy, sy] = [Math.cos(ry), Math.sin(ry)];
  const [cz, sz] = [Math.cos(rz), Math.sin(rz)];
  const mX = [1, 0, 0, 0, 0, cx, sx, 0, 0, -sx, cx, 0, 0, 0, 0, 1];
  const mY = [cy, 0, -sy, 0, 0, 1, 0, 0, sy, 0, cy, 0, 0, 0, 0, 1];
  const mZ = [cz, sz, 0, 0, -sz, cz, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
  return matMul(mY, matMul(mX, mZ));
}

function matTranslate(x: number, y: number, z: number): number[] {
  return [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1];
}

function matPerspective(fovy: number, aspect: number, near: number, far: number): number[] {
  const f = 1 / Math.tan(fovy / 2);
  const nf = 1 / (near - far);
  return [
    f / aspect, 0, 0, 0,
    0, f, 0, 0,
    0, 0, (far + near) * nf, -1,
    0, 0, 2 * far * near * nf, 0,
  ];
}

function normalMat3(m: number[]): number[] {
  return [
    m[0] ?? 1, m[1] ?? 0, m[2] ?? 0,
    m[4] ?? 0, m[5] ?? 1, m[6] ?? 0,
    m[8] ?? 0, m[9] ?? 0, m[10] ?? 1,
  ];
}

function crossNorm(a: Vec3, b: Vec3, c: Vec3): Vec3 {
  const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
  const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
  const nx = uy * vz - uz * vy;
  const ny = uz * vx - ux * vz;
  const nz = ux * vy - uy * vx;
  const len = Math.hypot(nx, ny, nz) || 1;
  return [nx / len, ny / len, nz / len];
}

/* ---------------- Construtor de malhas 3D (opaco + translúcido + 2 texturas) ---------------- */

// Intercalado: pos(3) + norm(3) + uv(2) + col(4: rgba) + mat(2: texMode, finish) = 14 floats
const FLOATS_PER_VERT = 14;

class MeshBuilder {
  private opaque: number[] = [];
  private translucent: number[] = [];

  private target(alpha: number): number[] {
    return alpha < 0.99 ? this.translucent : this.opaque;
  }

  pushTri(
    a: Vec3,
    b: Vec3,
    c: Vec3,
    uvA: Vec2,
    uvB: Vec2,
    uvC: Vec2,
    rgb: Vec3,
    texMode: number,
    finish: number,
    alpha = 1,
    forcedNorm?: Vec3,
  ) {
    const n = forcedNorm ?? crossNorm(a, b, c);
    const dst = this.target(alpha);
    const pushV = (p: Vec3, uv: Vec2) => {
      dst.push(
        p[0], p[1], p[2],
        n[0], n[1], n[2],
        uv[0], uv[1],
        rgb[0], rgb[1], rgb[2], alpha,
        texMode, finish,
      );
    };
    pushV(a, uvA);
    pushV(b, uvB);
    pushV(c, uvC);
  }

  pushQuad(
    p0: Vec3,
    p1: Vec3,
    p2: Vec3,
    p3: Vec3,
    rgb: Vec3,
    texMode = 0,
    finish = 0.28,
    uv0: Vec2 = [0, 1],
    uv1: Vec2 = [1, 1],
    uv2: Vec2 = [1, 0],
    uv3: Vec2 = [0, 0],
    alpha = 1,
    forcedNorm?: Vec3,
  ) {
    this.pushTri(p0, p1, p2, uv0, uv1, uv2, rgb, texMode, finish, alpha, forcedNorm);
    this.pushTri(p0, p2, p3, uv0, uv2, uv3, rgb, texMode, finish, alpha, forcedNorm);
  }

  addBox(
    cx: number,
    cy: number,
    cz: number,
    w: number,
    h: number,
    d: number,
    colorHex: string,
    finish = 0.28,
    alpha = 1,
  ) {
    const rgb = hexRgb(colorHex);
    const x0 = cx - w / 2, x1 = cx + w / 2;
    const y0 = cy - h / 2, y1 = cy + h / 2;
    const z0 = cz - d / 2, z1 = cz + d / 2;
    this.pushQuad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], rgb, 0, finish, [0, 1], [1, 1], [1, 0], [0, 0], alpha);
    this.pushQuad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], rgb, 0, finish, [0, 1], [1, 1], [1, 0], [0, 0], alpha);
    this.pushQuad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], rgb, 0, finish, [0, 1], [1, 1], [1, 0], [0, 0], alpha);
    this.pushQuad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], rgb, 0, finish, [0, 1], [1, 1], [1, 0], [0, 0], alpha);
    this.pushQuad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], rgb, 0, finish, [0, 1], [1, 1], [1, 0], [0, 0], alpha);
    this.pushQuad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], rgb, 0, finish, [0, 1], [1, 1], [1, 0], [0, 0], alpha);
  }

  /** Cilindro alinhado ao eixo Z (parafusos metálicos, bateria redonda interna, furos). */
  addDiskZ(
    cx: number,
    cy: number,
    cz: number,
    radius: number,
    depth: number,
    colorHex: string,
    finish = 1.0,
    segments = 16,
    alpha = 1,
  ) {
    const rgb = hexRgb(colorHex);
    const zF = cz + depth / 2;
    const zB = cz - depth / 2;
    for (let i = 0; i < segments; i++) {
      const a0 = (i / segments) * Math.PI * 2;
      const a1 = ((i + 1) / segments) * Math.PI * 2;
      const x0 = cx + Math.cos(a0) * radius, y0 = cy + Math.sin(a0) * radius;
      const x1 = cx + Math.cos(a1) * radius, y1 = cy + Math.sin(a1) * radius;
      this.pushTri([cx, cy, zF], [x0, y0, zF], [x1, y1, zF], [0, 0], [0, 0], [0, 0], rgb, 0, finish, alpha, [0, 0, 1]);
      this.pushTri([cx, cy, zB], [x1, y1, zB], [x0, y0, zB], [0, 0], [0, 0], [0, 0], rgb, 0, finish, alpha, [0, 0, -1]);
      this.pushQuad([x0, y0, zB], [x1, y1, zB], [x1, y1, zF], [x0, y0, zF], rgb, 0, finish, [0, 1], [1, 1], [1, 0], [0, 0], alpha);
    }
  }

  /** Parafuso realista (poço escuro + cabeça metálica + fenda cruzada). */
  addScrew(cx: number, cy: number, z: number, facingBack: boolean, radius = 0.048) {
    const dir = facingBack ? -1 : 1;
    this.addDiskZ(cx, cy, z + dir * 0.002, radius * 1.25, 0.012, "#1c202a", 0.2, 14);
    this.addDiskZ(cx, cy, z + dir * 0.007, radius * 0.92, 0.012, "#cbd5e1", 1.35, 14);
    this.addBox(cx, cy, z + dir * 0.014, radius * 1.1, radius * 0.22, 0.006, "#475569", 0.3);
    this.addBox(cx, cy, z + dir * 0.014, radius * 0.22, radius * 1.1, 0.006, "#475569", 0.3);
  }

  /** Triângulo em relevo (setinha ▼ embaixo do rótulo em GBA, Game Boy, DS). */
  addDownTriangle(cx: number, cy: number, z: number, w: number, h: number, colorHex: string, alpha = 1) {
    const rgb = hexRgb(colorHex);
    const zF = z + 0.008;
    const a: Vec3 = [cx - w / 2, cy + h / 2, zF];
    const b: Vec3 = [cx, cy - h / 2, zF];
    const c: Vec3 = [cx + w / 2, cy + h / 2, zF];
    this.pushTri(a, b, c, [0, 0], [0, 0], [0, 0], rgb, 0, 0.35, alpha, [0, 0, 1]);
  }

  /** Adesivo texturizado na frente (+Z) usando uFrontTex (texMode=1). */
  addStickerFront(
    cx: number,
    cy: number,
    z: number,
    w: number,
    h: number,
    finish = 1.15,
    u0 = 0,
    v0 = 0,
    u1 = 1,
    v1 = 1,
  ) {
    const x0 = cx - w / 2, x1 = cx + w / 2;
    const y0 = cy - h / 2, y1 = cy + h / 2;
    this.pushQuad(
      [x0, y0, z],
      [x1, y0, z],
      [x1, y1, z],
      [x0, y1, z],
      [1, 1, 1],
      1,
      finish,
      [u0, v1],
      [u1, v1],
      [u1, v0],
      [u0, v0],
      1,
      [0, 0, 1],
    );
  }

  /** Adesivo dobrado no topo (+Y) usando uFrontTex (texMode=1). */
  addStickerTop(
    cx: number,
    y: number,
    cz: number,
    w: number,
    d: number,
    finish = 1.1,
    u0 = 0,
    v0 = 0,
    u1 = 1,
    v1 = 0.14,
  ) {
    const x0 = cx - w / 2, x1 = cx + w / 2;
    const z0 = cz - d / 2, z1 = cz + d / 2;
    this.pushQuad(
      [x0, y, z1],
      [x1, y, z1],
      [x1, y, z0],
      [x0, y, z0],
      [1, 1, 1],
      1,
      finish,
      [u0, v1],
      [u1, v1],
      [u1, v0],
      [u0, v0],
      1,
      [0, 1, 0],
    );
  }

  /** Painel traseiro detalhado (-Z) usando uBackTex (texMode=2). */
  addBackDetailPanel(
    cx: number,
    cy: number,
    z: number,
    w: number,
    h: number,
    finish = 0.42,
    u0 = 0,
    v0 = 0,
    u1 = 1,
    v1 = 1,
  ) {
    const x0 = cx - w / 2, x1 = cx + w / 2;
    const y0 = cy - h / 2, y1 = cy + h / 2;
    // Olhando o verso (-Z), x1 fica à esquerda e x0 à direita!
    this.pushQuad(
      [x1, y0, z],
      [x0, y0, z],
      [x0, y1, z],
      [x1, y1, z],
      [1, 1, 1],
      2,
      finish,
      [u0, v1],
      [u1, v1],
      [u1, v0],
      [u0, v0],
      1,
      [0, 0, -1],
    );
  }

  /** Extruda polígono 2D (sentido anti-horário) ao longo de Z entre zBack e zFront. */
  addExtrudedProfile(
    pts: Vec2[],
    zFront: number,
    zBack: number,
    colorHex: string,
    finish = 0.28,
    center: Vec2 = [0, 0],
    alpha = 1,
  ) {
    const rgb = hexRgb(colorHex);
    const n = pts.length;
    if (n < 3) return;
    for (let i = 0; i < n; i++) {
      const a = pts[i]!;
      const b = pts[(i + 1) % n]!;
      this.pushTri(
        [center[0], center[1], zFront],
        [a[0], a[1], zFront],
        [b[0], b[1], zFront],
        [0, 0], [0, 0], [0, 0],
        rgb,
        0,
        finish,
        alpha,
        [0, 0, 1],
      );
      this.pushTri(
        [center[0], center[1], zBack],
        [b[0], b[1], zBack],
        [a[0], a[1], zBack],
        [0, 0], [0, 0], [0, 0],
        rgb,
        0,
        finish,
        alpha,
        [0, 0, -1],
      );
      this.pushQuad(
        [a[0], a[1], zBack],
        [b[0], b[1], zBack],
        [b[0], b[1], zFront],
        [a[0], a[1], zFront],
        rgb,
        0,
        finish,
        [0, 1], [1, 1], [1, 0], [0, 0],
        alpha,
      );
    }
  }

  /** Placa eletrônica verde interna + chips + bateria redonda (visível em cartuchos translúcidos!). */
  addInternalPcb(w: number, h: number, yCenter: number, withBattery: boolean) {
    // Placa PCB verde escura
    this.addBox(0, yCenter, 0, w, h, 0.032, "#156e3a", 0.45, 1);
    // Trilhas douradas finas na placa
    this.addBox(-w * 0.25, yCenter - h * 0.12, 0.018, w * 0.34, 0.025, 0.008, "#d4a938", 1.1, 1);
    this.addBox(w * 0.22, yCenter - h * 0.2, 0.018, w * 0.28, 0.025, 0.008, "#d4a938", 1.1, 1);
    // Chip ROM preto retangular (frente e verso)
    this.addBox(-w * 0.14, yCenter - h * 0.06, 0.028, w * 0.42, h * 0.34, 0.03, "#14161c", 0.32, 1);
    this.addBox(w * 0.12, yCenter - h * 0.18, -0.024, w * 0.34, h * 0.26, 0.022, "#181b22", 0.32, 1);
    // Segundo chip menor (SRAM / Mapper)
    this.addBox(w * 0.24, yCenter - h * 0.14, 0.025, w * 0.22, h * 0.22, 0.024, "#1e222c", 0.35, 1);
    // Bateria redonda prateada (CR2025 / CR1616) com abinha metálica no canto superior direito!
    if (withBattery) {
      const bx = w * 0.2;
      const by = yCenter + h * 0.24;
      const br = Math.min(w, h) * 0.22;
      this.addDiskZ(bx, by, 0.028, br, 0.03, "#dce2ec", 1.65, 20, 1);
      this.addBox(bx, by + br * 0.72, 0.044, br * 0.65, br * 0.28, 0.01, "#eab308", 1.2, 1);
    }
  }

  /** Fileira de contatos dourados (base do cartucho ou verso de Game Card). */
  addGoldPins(
    cx: number,
    cy: number,
    cz: number,
    totalW: number,
    h: number,
    d: number,
    count: number,
    backDividerColor?: string,
  ) {
    const step = totalW / count;
    const pinW = step * 0.62;
    const startX = cx - totalW / 2 + step / 2;
    for (let i = 0; i < count; i++) {
      const px = startX + i * step;
      this.addBox(px, cy, cz, pinW, h, d, "#e5b83b", 1.35, 1);
      if (backDividerColor && i < count - 1) {
        this.addBox(px + step / 2, cy, cz - d * 0.42, step * 0.26, h * 1.08, d * 1.25, backDividerColor, 0.24, 1);
      }
    }
  }

  /** Disco óptico 3D vazado (furo central real + aro acrílico + frente com rótulo + verso reflexivo). */
  addOpticalDisc(opts: {
    outerR: number;
    labelInnerR: number;
    holeR: number;
    thickness: number;
    edgeHex: string;
    hubHex: string;
    backHex: string;
    backFinish: number;
    zOffset?: number;
    segments?: number;
  }) {
    const {
      outerR,
      labelInnerR,
      holeR,
      thickness,
      edgeHex,
      hubHex,
      backHex,
      backFinish,
      zOffset = 0,
      segments = 44,
    } = opts;
    const zF = zOffset + thickness / 2;
    const zB = zOffset - thickness / 2;
    const edgeRgb = hexRgb(edgeHex);
    const hubRgb = hexRgb(hubHex);
    const backRgb = hexRgb(backHex);

    const uvOf = (x: number, y: number): Vec2 => [
      0.5 + x / (outerR * 2),
      0.5 - y / (outerR * 2),
    ];

    for (let i = 0; i < segments; i++) {
      const a0 = (i / segments) * Math.PI * 2;
      const a1 = ((i + 1) / segments) * Math.PI * 2;
      const [c0, s0] = [Math.cos(a0), Math.sin(a0)];
      const [c1, s1] = [Math.cos(a1), Math.sin(a1)];

      const ox0 = c0 * outerR, oy0 = s0 * outerR;
      const ox1 = c1 * outerR, oy1 = s1 * outerR;
      const lx0 = c0 * labelInnerR, ly0 = s0 * labelInnerR;
      const lx1 = c1 * labelInnerR, ly1 = s1 * labelInnerR;
      const hx0 = c0 * holeR, hy0 = s0 * holeR;
      const hx1 = c1 * holeR, hy1 = s1 * holeR;

      this.pushQuad(
        [lx0, ly0, zF],
        [ox0, oy0, zF],
        [ox1, oy1, zF],
        [lx1, ly1, zF],
        [1, 1, 1],
        1,
        1.15,
        uvOf(lx0, ly0),
        uvOf(ox0, oy0),
        uvOf(ox1, oy1),
        uvOf(lx1, ly1),
        1,
        [0, 0, 1],
      );
      this.pushQuad(
        [hx0, hy0, zF],
        [lx0, ly0, zF],
        [lx1, ly1, zF],
        [hx1, hy1, zF],
        hubRgb,
        0,
        1.2,
        [0, 0], [0, 0], [0, 0], [0, 0],
        1,
        [0, 0, 1],
      );

      this.pushQuad(
        [ox0, oy0, zB],
        [lx0, ly0, zB],
        [lx1, ly1, zB],
        [ox1, oy1, zB],
        backRgb,
        0,
        backFinish,
        [0, 0], [0, 0], [0, 0], [0, 0],
        1,
        [0, 0, -1],
      );
      this.pushQuad(
        [lx0, ly0, zB],
        [hx0, hy0, zB],
        [hx1, hy1, zB],
        [lx1, ly1, zB],
        hubRgb,
        0,
        1.0,
        [0, 0], [0, 0], [0, 0], [0, 0],
        1,
        [0, 0, -1],
      );

      this.pushQuad([ox0, oy0, zB], [ox1, oy1, zB], [ox1, oy1, zF], [ox0, oy0, zF], edgeRgb, 0, 1.0);
      this.pushQuad([hx1, hy1, zB], [hx0, hy0, zB], [hx0, hy0, zF], [hx1, hy1, zF], hubRgb, 0, 0.9);
    }
  }

  build(): { opaque: Float32Array; translucent: Float32Array } {
    return {
      opaque: new Float32Array(this.opaque),
      translucent: new Float32Array(this.translucent),
    };
  }
}

/* ---------------- Construtores ultra-fiéis (frente & verso) ---------------- */

interface ShellParams {
  color: string;
  translucent: boolean;
  metallic: boolean;
  gbcClearMold?: boolean;
}

/**
 * Super Nintendo (SNES — baseado fielmente nas fotos reais frente e verso):
 * - Frente: bloco central elevado, abas laterais com 5 frisos horizontais profundos,
 *   rebaixo central inferior, 2 parafusos metálicos nos cantos inferiores,
 *   etiqueta frontal brilhante + dobra superior (end-label).
 * - Verso: ranhuras finas, selo oval Nintendo PAT. PEND. MADE IN JAPAN,
 *   etiqueta traseira cinza-escura de avisos + 2 furos de parafuso nos cantos.
 */
function buildSnesCart(m: MeshBuilder, sp: ShellParams) {
  const shell = sp.color;
  const dark = shadeHex(shell, 0.68);
  const groove = shadeHex(shell, 0.52);
  const fin = sp.metallic ? 1.45 : sp.translucent ? 1.2 : 0.28;
  const alpha = sp.translucent ? 0.56 : 1;

  if (sp.translucent) {
    m.addInternalPcb(1.42, 0.78, -0.06, true);
  }

  // Corpo principal largo (abas laterais)
  m.addBox(0, 0.0, 0, 1.88, 1.16, 0.24, shell, fin, alpha);
  // Torre central mais saliente na frente (assinatura do SNES americano!)
  m.addBox(0, 0.01, 0.028, 1.18, 1.18, 0.24, shell, fin, alpha);
  // Rebaixo central inferior da trava (na frente)
  m.addBox(0, -0.34, 0.138, 1.0, 0.42, 0.032, dark, 0.22, alpha);
  // Rampa/chanfro sutil no centro do rebaixo inferior (como na foto do Street Fighter II!)
  m.addBox(0, -0.36, 0.146, 0.34, 0.36, 0.016, shadeHex(shell, 0.76), 0.24, alpha);

  // 5 frisos horizontais profundos nas abas esquerda e direita (frente!)
  for (let i = 0; i < 5; i++) {
    const y = 0.42 - i * 0.185;
    m.addBox(-0.765, y, 0.123, 0.34, 0.022, 0.018, groove, 0.2, alpha);
    m.addBox(0.765, y, 0.123, 0.34, 0.022, 0.018, groove, 0.2, alpha);
  }
  // 2 parafusos metálicos nos cantos inferiores da FRENTE (idêntico à foto 1!)
  m.addScrew(-0.77, -0.46, 0.12, false, 0.046);
  m.addScrew(0.77, -0.46, 0.12, false, 0.046);

  // Adesivo frontal na metade superior da torre central + dobra no topo!
  m.addStickerFront(0, 0.255, 0.153, 1.08, 0.57, 1.2, 0, 0.14, 1, 1);
  m.addStickerTop(0, 0.604, 0.032, 1.08, 0.19, 1.15, 0, 0, 1, 0.15);

  // Verso detalhado (foto 2!): painel central com ranhuras, oval Nintendo e etiqueta escura!
  m.addBackDetailPanel(0, 0.0, -0.125, 1.84, 1.12, 0.36);
  // 5 ranhurinhas nas bordas superiores traseiras
  for (let i = 0; i < 5; i++) {
    const y = 0.49 - i * 0.052;
    m.addBox(-0.92, y, -0.11, 0.06, 0.02, 0.03, groove, 0.2, alpha);
    m.addBox(0.92, y, -0.11, 0.06, 0.02, 0.03, groove, 0.2, alpha);
  }
  // 2 furos de parafuso nos cantos inferiores do verso
  m.addScrew(-0.77, -0.46, -0.122, true, 0.044);
  m.addScrew(0.77, -0.46, -0.122, true, 0.044);

  // Base com fenda aberta, PCB verde e 18 pinos dourados
  m.addBox(0, -0.575, 0, 1.46, 0.06, 0.16, "#181c24", 0.2);
  m.addBox(0, -0.585, 0, 1.26, 0.075, 0.046, "#15803d", 0.35);
  m.addGoldPins(0, -0.592, 0, 1.18, 0.068, 0.058, 18);
}

/**
 * Game Boy Advance (GBA — baseado fielmente nas 3 fotos reais, incluindo
 * Pokémon LeafGreen verde translúcido e Super Mario Advance 4 grafite!):
 * - Frente: aba superior curva mais larga, arco em relevo + "GAME BOY ADVANCE",
 *   rótulo horizontal com cantos arredondados, setinha ▼ embaixo.
 * - Verso: parafuso único central no topo, bloco "Nintendo / MODEL NO. AGB-002",
 *   covinha circular central, recortes laterais inferiores.
 * - Quando translúcido: PCB verde + chips pretos + bateria redonda prateada!
 */
function buildGbaCart(m: MeshBuilder, sp: ShellParams) {
  const shell = sp.color;
  const dark = shadeHex(shell, 0.68);
  const fin = sp.metallic ? 1.45 : sp.translucent ? 1.35 : 0.32;
  const alpha = sp.translucent ? 0.52 : 1;

  if (sp.translucent) {
    m.addInternalPcb(1.36, 0.72, -0.02, true);
  }

  // Silhueta autêntica do GBA: corpo compacto + aba superior curva que salta pras laterais!
  const pts: Vec2[] = [
    [-0.78, -0.48],
    [0.78, -0.48],
    [0.78, 0.24],
    [0.87, 0.26],
    [0.87, 0.43],
  ];
  const archSteps = 14;
  for (let i = 0; i <= archSteps; i++) {
    const angle = (i / archSteps) * Math.PI;
    pts.push([Math.cos(angle) * 0.87, 0.43 + Math.sin(angle) * 0.09]);
  }
  pts.push([-0.87, 0.26], [-0.78, 0.24]);
  m.addExtrudedProfile(pts, 0.095, -0.095, shell, fin, [0, 0], alpha);

  // Friso superior em relevo onde fica "GAME BOY ADVANCE"
  m.addBox(0, 0.38, 0.099, 1.34, 0.125, 0.014, dark, 0.3, alpha);
  // Moldura rebaixada do rótulo horizontal
  m.addBox(0, -0.04, 0.097, 1.36, 0.66, 0.01, dark, 0.24, alpha);
  // Rótulo frontal real (opaco!)
  m.addStickerFront(0, -0.04, 0.105, 1.3, 0.61, 1.2);
  // Setinha triangular ▼ embaixo do rótulo (exatamente como nas fotos 3 e 5!)
  m.addDownTriangle(0, -0.415, 0.096, 0.24, 0.06, dark, alpha);

  // Verso detalhado (foto 4!): MODEL NO. AGB-002, covinha circular, bordas
  if (!sp.translucent) {
    m.addBackDetailPanel(0, 0.0, -0.099, 1.54, 0.94, 0.34);
  } else {
    // No translúcido, o texto traseiro fica mais sutil só no bloco central
    m.addBackDetailPanel(0, 0.06, -0.099, 0.82, 0.42, 0.38, 0.24, 0.2, 0.76, 0.68);
  }
  // Parafuso único metálico no TOPO central do verso (idêntico à foto 4!)
  m.addScrew(0, 0.385, -0.096, true, 0.048);

  // Abertura inferior + PCB verde + pinos dourados
  m.addBox(0, -0.48, 0, 1.38, 0.055, 0.12, "#14171f", 0.2);
  m.addBox(0, -0.49, 0, 1.26, 0.065, 0.036, "#15803d", 0.35);
  m.addGoldPins(0, -0.495, 0, 1.2, 0.055, 0.046, 16);
}

/**
 * Game Boy (DMG) e Game Boy Color (GBC — baseado fielmente nas 3 fotos reais):
 * - DMG / Dual-mode: chanfro característico no canto superior direito, oval
 *   "Nintendo GAME BOY TM", 5 frisos horizontais em cada lado, rótulo quadrado,
 *   setinha ▼ embaixo; verso com 2 trilhos verticais, "MADE IN JAPAN", covinha
 *   e parafuso abaixo do centro!
 * - GBC Transparente/Translúcido (ex.: Tomb Raider / Pokémon Crystal): topo
 *   arredondado sem chanfro + placa PCB verde + chips + bateria redonda prateada!
 */
function buildGameBoyCart(m: MeshBuilder, sp: ShellParams) {
  const shell = sp.color;
  const dark = shadeHex(shell, 0.72);
  const groove = shadeHex(shell, 0.56);
  const fin = sp.metallic ? 1.55 : sp.translucent ? 1.4 : 0.28;
  const alpha = sp.translucent ? 0.46 : 1;

  if (sp.translucent) {
    m.addInternalPcb(1.16, 1.24, -0.06, true);
  }

  let pts: Vec2[];
  if (sp.gbcClearMold) {
    // Cartucho GBC-only (transparente/cristal): topo levemente abaulado SEM chanfro!
    pts = [
      [-0.68, -0.78],
      [0.68, -0.78],
      [0.68, 0.68],
    ];
    for (let i = 0; i <= 10; i++) {
      const a = (i / 10) * Math.PI;
      pts.push([Math.cos(a) * 0.68, 0.68 + Math.sin(a) * 0.12]);
    }
  } else {
    // Cartucho clássico Game Boy com chanfro no canto superior direito (foto 6!)
    pts = [
      [-0.68, -0.78],
      [0.68, -0.78],
      [0.68, 0.59],
      [0.54, 0.59],
      [0.54, 0.78],
      [-0.68, 0.78],
    ];
  }
  m.addExtrudedProfile(pts, 0.108, -0.108, shell, fin, [0, 0], alpha);

  // 5 frisos horizontais nos dois lados do cabeçalho (foto 6!)
  for (let i = 0; i < 5; i++) {
    const y = 0.62 - i * 0.048;
    m.addBox(-0.56, y, 0.112, 0.22, 0.018, 0.014, groove, 0.22, alpha);
    m.addBox(0.56, y, 0.112, 0.22, 0.018, 0.014, groove, 0.22, alpha);
  }
  // Cabeçalho oval "Nintendo GAME BOY"
  m.addBox(0, 0.525, 0.112, 0.88, 0.22, 0.014, dark, 0.26, alpha);

  // Rótulo frontal quadrado rebaixado (opaco!)
  m.addBox(0, -0.14, 0.11, 1.04, 0.9, 0.01, dark, 0.24, alpha);
  m.addStickerFront(0, -0.14, 0.118, 0.98, 0.84, 1.2);
  // Setinha triangular ▼ embaixo do rótulo (foto 6!)
  m.addDownTriangle(0, -0.68, 0.11, 0.22, 0.095, dark, alpha);

  // Verso detalhado (foto 7!): 2 trilhos verticais + MADE IN JAPAN + parafuso abaixo do centro!
  m.addBox(-0.36, 0.08, -0.112, 0.06, 1.24, 0.012, dark, 0.24, alpha);
  m.addBox(0.36, 0.08, -0.112, 0.06, 1.24, 0.012, dark, 0.24, alpha);
  if (!sp.translucent) {
    m.addBackDetailPanel(0, 0.0, -0.113, 1.26, 1.46, 0.34);
  }
  m.addScrew(0, -0.32, -0.11, true, 0.056);

  // Abertura inferior + PCB verde + pinos dourados
  m.addBox(0, -0.775, 0, 1.16, 0.05, 0.12, "#181c24", 0.2);
  m.addBox(0, -0.785, 0, 1.04, 0.06, 0.036, "#15803d", 0.35);
  m.addGoldPins(0, -0.79, 0, 0.98, 0.055, 0.048, 16);
}

/**
 * Nintendo DS & 3DS (baseado fielmente nas fotos reais de Pokémon HeartGold frente e verso):
 * - DS: cartão escuro NTR com recorte lateral, rótulo central e ▼ embaixo;
 *   verso com Nintendo / NTR-005 PAT. PEND., placa verde visível com marcações
 *   e 17 pinos dourados separados por divisórias plásticas finas!
 * - 3DS: cartão branco com a inconfundível orelhinha superior direita!
 */
function buildDsCart(m: MeshBuilder, is3ds: boolean, sp: ShellParams) {
  const shell = sp.color;
  const divider = is3ds ? "#cfd5e2" : shadeHex(shell, 0.65);
  const fin = sp.metallic ? 1.35 : 0.38;

  const pts: Vec2[] = is3ds
    ? [
        [-0.64, -0.7],
        [0.48, -0.7],
        [0.64, -0.54],
        [0.64, 0.44],
        [0.84, 0.44],
        [0.84, 0.7],
        [-0.64, 0.7],
      ]
    : [
        [-0.66, -0.7],
        [0.5, -0.7],
        [0.66, -0.54],
        [0.66, 0.7],
        [-0.66, 0.7],
      ];
  m.addExtrudedProfile(pts, 0.058, -0.058, shell, fin, [0, 0], 1);

  // Rótulo frontal com cantos limpos + setinha embaixo
  m.addStickerFront(0, 0.05, 0.063, 1.08, 1.06, 1.2);
  m.addDownTriangle(0, -0.59, 0.06, 0.16, 0.065, divider, 1);

  // Verso superior: selo Nintendo + NTR-005 / CTR-005 PAT. PEND. (foto 9!)
  m.addBackDetailPanel(0, 0.24, -0.062, 1.18, 0.72, 0.38);

  // Verso inferior: placa verde PCB + 17 pinos dourados verticais com divisórias (idêntico à foto 9!)
  m.addBox(0, -0.38, -0.06, 1.12, 0.46, 0.012, "#135c32", 0.4);
  // Faixinha superior verde da PCB acima dos pinos dourados
  m.addBox(0, -0.18, -0.063, 1.08, 0.08, 0.008, "#1b7842", 0.45);
  m.addGoldPins(0, -0.41, -0.066, 1.04, 0.38, 0.014, 15, divider);
}

/**
 * Mega Drive / Genesis (baseado fielmente nas fotos reais frente e verso):
 * - Frente: carcaça preta brilhante com topo arqueado suave, recorte lateral
 *   esquerdo e rótulo largo dobrando no topo.
 * - Verso: sulco horizontal tipo "pílula" no terço superior, bloco central
 *   SEGA / MADE IN JAPAN ladeado por 2 parafusos fundos, e o grande painel
 *   Patents / CAUTION em relevo na metade inferior!
 */
function buildMegaDriveCart(m: MeshBuilder, sp: ShellParams) {
  const shell = sp.color;
  const dark = shadeHex(shell, 0.65);
  const fin = sp.metallic ? 1.45 : 0.44;
  const alpha = sp.translucent ? 0.54 : 1;

  if (sp.translucent) {
    m.addInternalPcb(1.26, 0.84, -0.04, false);
  }

  const pts: Vec2[] = [
    [-0.7, -0.66],
    [0.7, -0.66],
    [0.7, -0.4],
    [0.82, -0.32],
    [0.82, 0.36],
  ];
  const archSteps = 14;
  for (let i = 0; i <= archSteps; i++) {
    const angle = (i / archSteps) * Math.PI;
    pts.push([Math.cos(angle) * 0.82, 0.36 + Math.sin(angle) * 0.22]);
  }
  // Encaixe lateral esquerdo clássico do Mega Drive (foto 11!)
  pts.push([-0.82, -0.14], [-0.77, -0.16], [-0.77, -0.26], [-0.82, -0.28], [-0.82, -0.32], [-0.7, -0.4]);
  m.addExtrudedProfile(pts, 0.135, -0.135, shell, fin, [0, 0], alpha);

  // Adesivo frontal + dobra no topo
  m.addStickerFront(0, 0.06, 0.142, 1.24, 0.88, 1.22, 0, 0.12, 1, 1);
  m.addStickerTop(0, 0.578, 0, 1.14, 0.18, 1.15, 0, 0, 1, 0.14);

  // Verso fiel à foto 12: sulco horizontal superior + SEGA MADE IN JAPAN + 2 parafusos + CAUTION!
  m.addBox(0, 0.32, -0.136, 1.26, 0.14, 0.018, dark, 0.22, alpha);
  m.addBackDetailPanel(0, -0.05, -0.14, 1.54, 1.1, 0.42);
  m.addScrew(-0.56, 0.02, -0.136, true, 0.048);
  m.addScrew(0.56, 0.02, -0.136, true, 0.048);

  // Base aberta com PCB e pinos dourados
  m.addBox(0, -0.66, 0, 1.26, 0.06, 0.16, "#0b0d12", 0.2);
  m.addBox(0, -0.67, 0, 1.12, 0.065, 0.042, "#15803d", 0.35);
  m.addGoldPins(0, -0.678, 0, 1.06, 0.065, 0.054, 18);
}

function buildN64Cart(m: MeshBuilder, sp: ShellParams) {
  const shell = sp.color;
  const dark = shadeHex(shell, 0.7);
  const fin = sp.metallic ? 1.55 : sp.translucent ? 1.3 : 0.3;
  const alpha = sp.translucent ? 0.54 : 1;

  if (sp.translucent) {
    m.addInternalPcb(1.26, 0.82, -0.06, false);
  }

  const pts: Vec2[] = [
    [-0.72, -0.64],
    [0.72, -0.64],
    [0.72, -0.36],
    [0.86, -0.26],
    [0.86, 0.26],
  ];
  const archSteps = 14;
  for (let i = 0; i <= archSteps; i++) {
    const angle = (i / archSteps) * Math.PI;
    pts.push([Math.cos(angle) * 0.86, 0.26 + Math.sin(angle) * 0.38]);
  }
  pts.push([-0.86, -0.26], [-0.72, -0.36]);
  m.addExtrudedProfile(pts, 0.145, -0.145, shell, fin, [0, 0], alpha);

  m.addBox(0, 0.02, 0.147, 1.24, 0.8, 0.014, dark, 0.24, alpha);
  m.addStickerFront(0, 0.02, 0.156, 1.16, 0.72, 1.2);
  m.addBackDetailPanel(0, 0.02, -0.149, 1.36, 0.96, 0.34);
  m.addScrew(-0.62, -0.42, -0.146, true, 0.045);
  m.addScrew(0.62, -0.42, -0.146, true, 0.045);

  m.addBox(0, -0.64, 0, 1.28, 0.06, 0.18, "#1e222a", 0.2);
  m.addBox(0, -0.655, 0, 1.08, 0.07, 0.048, "#15803d", 0.35);
  m.addGoldPins(0, -0.665, 0, 1.02, 0.065, 0.058, 18);
}

function buildNesCart(m: MeshBuilder, sp: ShellParams) {
  const shell = sp.color;
  const groove = shadeHex(shell, 0.65);
  const fin = sp.metallic ? 1.65 : 0.28;
  const alpha = sp.translucent ? 0.56 : 1;

  if (sp.translucent) {
    m.addInternalPcb(1.14, 1.18, -0.08, true);
  }

  m.addBox(0, 0.06, 0, 1.46, 1.62, 0.24, shell, fin, alpha);
  m.addBox(0, -0.82, 0, 1.22, 0.16, 0.22, shell, fin, alpha);
  m.addBox(-0.5, 0.06, 0.122, 0.34, 1.56, 0.012, shadeHex(shell, 0.85), 0.24, alpha);
  for (let i = 0; i < 6; i++) {
    m.addBox(-0.5, 0.72 - i * 0.095, 0.13, 0.3, 0.032, 0.014, groove, 0.2, alpha);
  }
  m.addStickerFront(0.18, 0.1, 0.128, 0.88, 1.38, 1.2, 0, 0.12, 1, 1);
  m.addStickerTop(0.18, 0.874, 0.02, 0.88, 0.18, 1.12, 0, 0, 1, 0.13);
  m.addBackDetailPanel(0, 0.08, -0.124, 1.32, 1.44, 0.34);
  m.addScrew(0, 0.72, -0.122, true, 0.044);
  m.addScrew(-0.52, -0.58, -0.122, true, 0.044);
  m.addScrew(0.52, -0.58, -0.122, true, 0.044);

  m.addBox(0, -0.89, 0, 1.08, 0.06, 0.14, "#1e293b", 0.2);
  m.addGoldPins(0, -0.9, 0, 0.98, 0.06, 0.055, 18);
}

function buildMasterSystemCart(m: MeshBuilder, sp: ShellParams) {
  const shell = sp.color;
  const groove = shadeHex(shell, 1.6);
  m.addBox(0, 0.02, 0, 1.56, 1.16, 0.24, shell, 0.36);
  for (let i = 0; i < 3; i++) {
    m.addBox(0, 0.54 - i * 0.055, 0.122, 1.44, 0.022, 0.014, groove, 0.26);
  }
  m.addStickerFront(0, -0.02, 0.126, 1.32, 0.78, 1.2);
  m.addBackDetailPanel(0, 0.02, -0.125, 1.42, 1.02, 0.36);
  m.addScrew(-0.54, -0.36, -0.122, true, 0.044);
  m.addScrew(0.54, -0.36, -0.122, true, 0.044);
  m.addGoldPins(0, -0.58, 0, 1.22, 0.06, 0.055, 16);
}

function buildAtari2600Cart(m: MeshBuilder, sp: ShellParams) {
  const shell = sp.color;
  m.addBox(0, 0, 0, 1.34, 1.54, 0.26, shell, 0.34);
  for (let i = 0; i < 7; i++) {
    const y = 0.56 - i * 0.18;
    m.addBox(-0.675, y, 0, 0.03, 0.06, 0.2, "#2a2d38", 0.28);
    m.addBox(0.675, y, 0, 0.03, 0.06, 0.2, "#2a2d38", 0.28);
  }
  m.addStickerFront(0, 0.04, 0.136, 1.12, 1.24, 1.2, 0, 0.12, 1, 1);
  m.addStickerTop(0, 0.774, 0, 1.12, 0.2, 1.12, 0, 0, 1, 0.14);
  m.addBackDetailPanel(0, 0, -0.134, 1.2, 1.38, 0.34);
  m.addBox(0, -0.77, 0, 1.14, 0.05, 0.16, "#0b0c10", 0.2);
  m.addGoldPins(0, -0.78, 0, 0.96, 0.055, 0.05, 12);
}

function buildSwitchCart(m: MeshBuilder, isSwitch2: boolean, sp: ShellParams) {
  const shell = sp.color;
  const divider = shadeHex(shell, 0.72);
  const pts: Vec2[] = [
    [-0.5, -0.78],
    [0.5, -0.78],
    [0.5, 0.64],
    [0.36, 0.78],
    [-0.5, 0.78],
  ];
  m.addExtrudedProfile(pts, 0.055, -0.055, shell, isSwitch2 ? 0.52 : 0.36, [0, 0], 1);
  m.addStickerFront(0, -0.04, 0.06, 0.84, 1.24, 1.22);
  m.addBox(-0.08, 0.68, 0.058, 0.56, 0.04, 0.012, divider, 0.25);
  m.addBackDetailPanel(0, 0.26, -0.059, 0.88, 0.78, 0.36);
  m.addBox(0, -0.44, -0.058, 0.84, 0.46, 0.012, "#14532d", 0.38);
  m.addGoldPins(0, -0.44, -0.064, 0.78, 0.42, 0.014, 9, divider);
}

function buildVitaCart(m: MeshBuilder, sp: ShellParams) {
  const shell = sp.color;
  const pts: Vec2[] = [
    [-0.48, -0.68],
    [0.48, -0.68],
    [0.48, 0.56],
    [0.36, 0.68],
    [-0.36, 0.68],
    [-0.48, 0.56],
  ];
  m.addExtrudedProfile(pts, 0.048, -0.048, shell, 0.36, [0, 0], 1);
  m.addStickerFront(0, -0.02, 0.053, 0.8, 1.06, 1.2);
  m.addBackDetailPanel(0, 0.2, -0.052, 0.82, 0.66, 0.36);
  m.addBox(0, -0.38, -0.051, 0.76, 0.38, 0.01, "#14532d", 0.35);
  m.addGoldPins(0, -0.38, -0.057, 0.7, 0.34, 0.012, 8, "#0f1117");
}

function buildPspUmd(m: MeshBuilder) {
  const pts: Vec2[] = [];
  const steps = 28;
  for (let i = 0; i <= steps; i++) {
    const a = -0.22 * Math.PI + (i / steps) * 1.44 * Math.PI;
    pts.push([Math.cos(a) * 0.94, Math.sin(a) * 0.92]);
  }
  pts.push([-0.74, -0.78], [0.74, -0.78]);
  m.addExtrudedProfile(pts, 0.075, -0.075, "#f1f5f9", 0.6, [0, 0], 0.78);
  m.addBox(0, 0.86, 0, 0.56, 0.06, 0.16, "#cbd5e1", 0.85);
  m.addOpticalDisc({
    outerR: 0.74,
    labelInnerR: 0.24,
    holeR: 0.13,
    thickness: 0.03,
    edgeHex: "#cbd5e1",
    hubHex: "#e2e8f0",
    backHex: "#cbd5e1",
    backFinish: 2.0,
    zOffset: 0.04,
    segments: 36,
  });
  m.addBox(0, 0.02, -0.08, 0.62, 0.92, 0.01, "#dbeafe", 2.0);
  m.addBox(0, -0.64, -0.08, 1.1, 0.14, 0.012, "#cbd5e1", 0.45);
}

function buildMobileChip(m: MeshBuilder) {
  const pts: Vec2[] = [
    [-0.56, -0.78],
    [0.56, -0.78],
    [0.56, 0.64],
    [0.42, 0.78],
    [-0.56, 0.78],
  ];
  m.addExtrudedProfile(pts, 0.055, -0.055, "#1e293b", 0.7, [0, 0], 1);
  m.addStickerFront(0, -0.02, 0.062, 0.94, 1.28, 1.25);
  m.addGoldPins(0, -0.2, -0.062, 0.76, 0.62, 0.012, 6, "#0f172a");
}

function buildMeshForFormat(
  format: BoxFormatKey,
  sp: ShellParams,
): { opaque: Float32Array; translucent: Float32Array; dist: number } {
  const m = new MeshBuilder();
  let dist = 3.4;

  switch (format) {
    case "snes":
      buildSnesCart(m, sp);
      dist = 3.5;
      break;
    case "n64":
      buildN64Cart(m, sp);
      dist = 3.35;
      break;
    case "nes":
      buildNesCart(m, sp);
      dist = 3.65;
      break;
    case "mega-drive":
      buildMegaDriveCart(m, sp);
      dist = 3.35;
      break;
    case "master-system":
      buildMasterSystemCart(m, sp);
      dist = 3.35;
      break;
    case "atari-2600":
      buildAtari2600Cart(m, sp);
      dist = 3.55;
      break;
    case "game-boy":
    case "gbc":
      buildGameBoyCart(m, sp);
      dist = 3.3;
      break;
    case "gba":
      buildGbaCart(m, sp);
      dist = 3.2;
      break;
    case "ds":
      buildDsCart(m, false, sp);
      dist = 3.05;
      break;
    case "3ds":
      buildDsCart(m, true, sp);
      dist = 3.15;
      break;
    case "switch":
      buildSwitchCart(m, false, sp);
      dist = 3.15;
      break;
    case "switch-2":
      buildSwitchCart(m, true, sp);
      dist = 3.15;
      break;
    case "ps-vita":
      buildVitaCart(m, sp);
      dist = 2.95;
      break;
    case "psp":
      buildPspUmd(m);
      dist = 3.45;
      break;
    case "celular":
      buildMobileChip(m);
      dist = 3.15;
      break;
    case "ps1":
      m.addOpticalDisc({
        outerR: 0.96,
        labelInnerR: 0.34,
        holeR: 0.14,
        thickness: 0.042,
        edgeHex: "#1e222b",
        hubHex: "#11131a",
        backHex: "#0b0d14",
        backFinish: 2.4,
      });
      dist = 3.45;
      break;
    case "ps2":
      m.addOpticalDisc({
        outerR: 0.96,
        labelInnerR: 0.34,
        holeR: 0.14,
        thickness: 0.042,
        edgeHex: "#3b82f6",
        hubHex: "#cbd5e1",
        backHex: "#382c78",
        backFinish: 2.0,
      });
      dist = 3.45;
      break;
    case "gamecube":
      m.addOpticalDisc({
        outerR: 0.74,
        labelInnerR: 0.28,
        holeR: 0.13,
        thickness: 0.042,
        edgeHex: "#6d28d9",
        hubHex: "#cbd5e1",
        backHex: "#c9c4eb",
        backFinish: 2.0,
      });
      dist = 3.25;
      break;
    case "ps3":
    case "ps4":
    case "ps5":
      m.addOpticalDisc({
        outerR: 0.96,
        labelInnerR: 0.34,
        holeR: 0.14,
        thickness: 0.042,
        edgeHex: format === "ps5" ? "#f8fafc" : "#0652c5",
        hubHex: "#cbd5e1",
        backHex: "#b8d4ef",
        backFinish: 2.0,
      });
      dist = 3.45;
      break;
    case "xbox-classico":
    case "xbox-360":
    case "xbox-one":
    case "xbox-series":
      m.addOpticalDisc({
        outerR: 0.96,
        labelInnerR: 0.34,
        holeR: 0.14,
        thickness: 0.042,
        edgeHex: "#16a34a",
        hubHex: "#d1fae5",
        backHex: "#bdd8ca",
        backFinish: 2.0,
      });
      dist = 3.45;
      break;
    case "bluray":
      m.addOpticalDisc({
        outerR: 0.96,
        labelInnerR: 0.34,
        holeR: 0.14,
        thickness: 0.042,
        edgeHex: "#0b4ec2",
        hubHex: "#bae6fd",
        backHex: "#a8cef5",
        backFinish: 2.0,
      });
      dist = 3.45;
      break;
    case "uhd4k":
      m.addOpticalDisc({
        outerR: 0.96,
        labelInnerR: 0.34,
        holeR: 0.14,
        thickness: 0.042,
        edgeHex: "#1e293b",
        hubHex: "#e2e8f0",
        backHex: "#94a3b8",
        backFinish: 2.0,
      });
      dist = 3.45;
      break;
    case "dvd":
    case "boxset":
      m.addOpticalDisc({
        outerR: 0.96,
        labelInnerR: 0.34,
        holeR: 0.14,
        thickness: 0.042,
        edgeHex: format === "boxset" ? "#f59e0b" : "#cbd5e1",
        hubHex: "#fef3c7",
        backHex: "#d8c8e8",
        backFinish: 2.0,
      });
      dist = 3.45;
      break;
    case "vhs":
      buildNesCart(m, sp);
      dist = 3.65;
      break;
    default:
      m.addOpticalDisc({
        outerR: 0.96,
        labelInnerR: 0.34,
        holeR: 0.14,
        thickness: 0.042,
        edgeHex: format === "dreamcast" ? "#f97316" : "#94a3b8",
        hubHex: "#e2e8f0",
        backHex: "#d4dce8",
        backFinish: 2.0,
      });
      dist = 3.45;
      break;
  }

  return { ...m.build(), dist };
}

/* ---------------- Textura frontal do rótulo (real ou adaptada) ---------------- */

function consoleBadgeFor(format: BoxFormatKey): {
  text: string;
  barBg: string;
  barFg: string;
} {
  const map: Partial<Record<BoxFormatKey, { text: string; barBg: string; barFg: string }>> = {
    ps1: { text: "PlayStation", barBg: "#0f1117", barFg: "#ffffff" },
    ps2: { text: "PlayStation 2", barBg: "#0c1438", barFg: "#60a5fa" },
    ps3: { text: "PS3 · Blu-ray", barBg: "#15171e", barFg: "#ffffff" },
    ps4: { text: "PS4", barBg: "#0652c5", barFg: "#ffffff" },
    ps5: { text: "PS5", barBg: "#f8fafc", barFg: "#0f172a" },
    psp: { text: "PSP · UMD", barBg: "#111827", barFg: "#f8fafc" },
    "ps-vita": { text: "PS Vita", barBg: "#0652c5", barFg: "#ffffff" },
    "xbox-classico": { text: "XBOX", barBg: "#0e5a12", barFg: "#ffffff" },
    "xbox-360": { text: "XBOX 360", barBg: "#58a618", barFg: "#ffffff" },
    "xbox-one": { text: "XBOX ONE", barBg: "#107c10", barFg: "#ffffff" },
    "xbox-series": { text: "XBOX SERIES X", barBg: "#0e5a12", barFg: "#ffffff" },
    nes: { text: "Nintendo", barBg: "#111111", barFg: "#ffffff" },
    snes: { text: "SUPER NINTENDO", barBg: "#111218", barFg: "#ef4444" },
    n64: { text: "NINTENDO 64", barBg: "#111827", barFg: "#facc15" },
    gamecube: { text: "GAMECUBE", barBg: "#2b215a", barFg: "#ffffff" },
    bluray: { text: "Blu-ray Disc", barBg: "#0b4ec2", barFg: "#ffffff" },
    dvd: { text: "DVD VIDEO", barBg: "#14161c", barFg: "#fbbf24" },
    uhd4k: { text: "4K ULTRA HD", barBg: "#090a0f", barFg: "#f8fafc" },
    boxset: { text: "COLLECTOR BOX", barBg: "#1d1838", barFg: "#fbbf24" },
    vhs: { text: "VHS Hi-Fi", barBg: "#1c1917", barFg: "#f59e0b" },
    wii: { text: "Wii", barBg: "#f8fafc", barFg: "#64748b" },
    "wii-u": { text: "Wii U", barBg: "#009ac7", barFg: "#ffffff" },
    switch: { text: "NINTENDO SWITCH", barBg: "#e60012", barFg: "#ffffff" },
    "switch-2": { text: "NINTENDO SWITCH 2", barBg: "#e60012", barFg: "#ffffff" },
    "game-boy": { text: "GAME BOY", barBg: "#f8fafc", barFg: "#991b1b" },
    gbc: { text: "GAME BOY COLOR", barBg: "#f8fafc", barFg: "#4c1d95" },
    gba: { text: "GAME BOY ADVANCE", barBg: "#111827", barFg: "#facc15" },
    ds: { text: "NINTENDO DS", barBg: "#ffffff", barFg: "#111827" },
    "3ds": { text: "NINTENDO 3DS", barBg: "#ffffff", barFg: "#d40000" },
    "master-system": { text: "MASTER SYSTEM", barBg: "#f8fafc", barFg: "#d5001c" },
    "mega-drive": { text: "MEGA DRIVE", barBg: "#11131a", barFg: "#e2e8f0" },
    saturn: { text: "SEGA SATURN", barBg: "#0f172a", barFg: "#60a5fa" },
    dreamcast: { text: "Dreamcast", barBg: "#ffffff", barFg: "#ea580c" },
    "atari-2600": { text: "ATARI 2600", barBg: "#111111", barFg: "#f59e0b" },
    pc: { text: "PC DVD-ROM", barBg: "#1d2a52", barFg: "#ffffff" },
    celular: { text: "MOBILE", barBg: "#0f766e", barFg: "#ffffff" },
  };
  return map[format] ?? { text: "COLEÇÃO", barBg: "#1e293b", barFg: "#ffb627" };
}

function drawFrontLabelCanvas(
  canvas: HTMLCanvasElement,
  format: BoxFormatKey,
  title: string,
  img: HTMLImageElement | null,
  fullBleed: boolean,
) {
  const S = 512;
  canvas.width = S;
  canvas.height = S;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const badge = consoleBadgeFor(format);
  const info = physicalMediaInfo(format);

  const grad = ctx.createLinearGradient(0, 0, S, S);
  grad.addColorStop(0, "#1d2858");
  grad.addColorStop(1, "#0d1226");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, S, S);

  if (img && img.naturalWidth > 0) {
    const iw = img.naturalWidth;
    const ih = img.naturalHeight;
    const scale = Math.max(S / iw, S / ih);
    const dw = iw * scale;
    const dh = ih * scale;
    ctx.drawImage(img, (S - dw) / 2, (S - dh) / 2, dw, dh);
  } else {
    ctx.fillStyle = "#ffffff";
    ctx.font = "800 42px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const words = title.split(/\s+/).slice(0, 6);
    const lines: string[] = [];
    let curr = "";
    for (const w of words) {
      if ((curr + " " + w).trim().length > 15 && curr) {
        lines.push(curr);
        curr = w;
      } else {
        curr = (curr + " " + w).trim();
      }
    }
    if (curr) lines.push(curr);
    lines.slice(0, 3).forEach((line, idx) => {
      ctx.fillText(line, S / 2, S * 0.48 + (idx - (lines.length - 1) / 2) * 52);
    });
  }

  // Se o usuário escolheu a foto real do rótulo do cartucho/disco, respeita
  // a arte sem cobrir com faixa sintética (só mantém o aro do furo nos discos).
  if (fullBleed && img) {
    if (info.kind === "disc" || info.kind === "umd") {
      ctx.strokeStyle = "rgba(255,255,255,0.45)";
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(S / 2, S / 2, S * 0.185, 0, Math.PI * 2);
      ctx.stroke();
    }
    return;
  }

  if (info.kind === "disc" || info.kind === "umd") {
    ctx.fillStyle = badge.barBg;
    ctx.globalAlpha = 0.92;
    ctx.fillRect(0, S * 0.74, S, S * 0.26);
    ctx.globalAlpha = 1;
    ctx.fillStyle = badge.barFg;
    ctx.font = "800 32px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(badge.text, S / 2, S * 0.855);

    ctx.strokeStyle = "rgba(255,255,255,0.45)";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(S / 2, S / 2, S * 0.185, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = badge.barBg;
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.arc(S / 2, S / 2, S * 0.49, 0, Math.PI * 2);
    ctx.stroke();
    return;
  }

  // Molduras autênticas inspiradas nas fotos reais de cada cartucho!
  if (format === "ds" || format === "3ds") {
    // Faixa branca superior "NINTENDO DS" + código embaixo (como no HeartGold!)
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, S, 76);
    ctx.fillStyle = format === "3ds" ? "#d40000" : "#111827";
    ctx.font = "900 34px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(badge.text, S / 2, 40);

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, S - 54, S, 54);
    ctx.fillStyle = "#1f2937";
    ctx.font = "700 22px monospace";
    ctx.fillText(format === "3ds" ? "CTR-USA" : "NTR-USA", S / 2, S - 26);
  } else if (format === "mega-drive") {
    // Faixa inferior quadriculada clássica + placa prateada MEGA DRIVE (foto 11!)
    ctx.fillStyle = "#0e1017";
    ctx.fillRect(0, S - 104, S, 104);
    ctx.strokeStyle = "rgba(255,255,255,0.18)";
    ctx.lineWidth = 2;
    for (let x = 0; x < S; x += 26) {
      ctx.beginPath();
      ctx.moveTo(x, S - 104);
      ctx.lineTo(x, S);
      ctx.stroke();
    }
    for (let y = S - 104; y < S; y += 26) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(S, y);
      ctx.stroke();
    }
    ctx.fillStyle = "#e2e8f0";
    ctx.fillRect(62, S - 78, S - 124, 52);
    ctx.fillStyle = "#0f172a";
    ctx.font = "900 32px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("MEGA DRIVE", S / 2, S - 51);
  } else if (format === "snes") {
    // Tarja superior (dobra no topo) + selinho vermelho SNES no canto direito (foto 1!)
    ctx.fillStyle = "#111218";
    ctx.fillRect(0, 0, S, 76);
    ctx.fillStyle = "#f8fafc";
    ctx.font = "800 26px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(title.toUpperCase().slice(0, 26), S / 2, 38);

    ctx.fillStyle = "rgba(15,17,24,0.88)";
    ctx.fillRect(S - 196, S - 64, 192, 60);
    ctx.fillStyle = "#dc2626";
    ctx.fillRect(S - 196, S - 18, 192, 14);
    ctx.fillStyle = "#f8fafc";
    ctx.font = "800 18px system-ui, sans-serif";
    ctx.fillText("SUPER NINTENDO", S - 100, S - 38);
  } else if (format === "gba") {
    // Selo ESRB + Seal of Quality sutil nos cantos como nos cartuchos GBA reais (fotos 3 e 5!)
    ctx.fillStyle = "rgba(255,255,255,0.92)";
    ctx.fillRect(22, S - 92, 54, 70);
    ctx.fillStyle = "#0f172a";
    ctx.font = "900 36px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("E", 49, S - 52);

    ctx.fillStyle = "#d4a42a";
    ctx.beginPath();
    ctx.ellipse(S - 74, S - 62, 46, 30, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.ellipse(S - 74, S - 62, 36, 22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#854d0e";
    ctx.font = "800 12px system-ui, sans-serif";
    ctx.fillText("Nintendo", S - 74, S - 62);
  } else {
    const barH = format === "switch-2" ? 88 : 72;
    ctx.fillStyle = badge.barBg;
    ctx.fillRect(0, 0, S, barH);
    ctx.fillStyle = badge.barFg;
    ctx.font = "900 30px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(badge.text, S / 2, barH / 2 + 2);

    if (format === "atari-2600") {
      const rainbow = ["#e33", "#f80", "#fc0", "#3a3", "#27c", "#73c"];
      rainbow.forEach((c, i) => {
        ctx.fillStyle = c;
        ctx.fillRect((S / 6) * i, barH, S / 6 + 1, 14);
      });
    }
  }

  ctx.strokeStyle = "rgba(255,255,255,0.18)";
  ctx.lineWidth = 6;
  ctx.strokeRect(3, 3, S - 6, S - 6);
}

/* ---------------- Textura detalhada do VERSO de cada console ---------------- */

function drawBackDetailCanvas(
  canvas: HTMLCanvasElement,
  format: BoxFormatKey,
  shellHex: string,
) {
  const S = 512;
  canvas.width = S;
  canvas.height = S;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const base = shellHex;
  const darker = shadeHex(base, 0.72);
  const lighter = shadeHex(base, 1.15);
  const darkText = shadeHex(base, 0.42);

  ctx.fillStyle = base;
  ctx.fillRect(0, 0, S, S);

  if (format === "snes") {
    // Ranhuras horizontais finas do centro traseiro (foto 2!)
    ctx.fillStyle = shadeHex(base, 0.9);
    for (let y = 18; y < S - 18; y += 9) {
      ctx.fillRect(88, y, S - 176, 3);
    }
    // Linhas divisórias verticais das abas
    ctx.fillStyle = darker;
    ctx.fillRect(84, 0, 5, S);
    ctx.fillRect(S - 89, 0, 5, S);
    // Placa oval elevada "Nintendo PAT. PEND. MADE IN JAPAN"
    ctx.fillStyle = base;
    ctx.strokeStyle = darker;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.roundRect(142, 62, 228, 92, 18);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = lighter;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(190, 78, 132, 34, 17);
    ctx.stroke();
    ctx.fillStyle = darkText;
    ctx.font = "900 22px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("Nintendo", S / 2, 96);
    ctx.font = "700 13px system-ui, sans-serif";
    ctx.fillText("PAT. PEND.  MADE IN JAPAN", S / 2, 132);

    // Etiqueta traseira cinza-escura de avisos (idêntica à foto 2!)
    ctx.fillStyle = "#484a50";
    ctx.beginPath();
    ctx.roundRect(108, 286, 296, 172, 12);
    ctx.fill();
    ctx.strokeStyle = "#2f3136";
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.fillStyle = "#e2e5ec";
    ctx.font = "800 15px system-ui, sans-serif";
    ctx.textAlign = "left";
    ctx.fillText("SUPER NINTENDO", 130, 314);
    ctx.font = "700 12px system-ui, sans-serif";
    ctx.fillStyle = "#cbd5e1";
    ctx.fillText("MODEL NO. SNS-006", 268, 314);
    ctx.fillStyle = "#d4d8e0";
    ctx.font = "600 11px system-ui, sans-serif";
    const lines = [
      "• Do not store in extreme temperatures or humidity.",
      "• Do not touch the edge connector terminals.",
      "• Keep cartridge clean and inside dust sleeve.",
      "• Turn POWER OFF before inserting or removing.",
    ];
    lines.forEach((l, i) => ctx.fillText(l, 128, 346 + i * 24));
    ctx.fillStyle = "#94a3b8";
    ctx.font = "700 11px monospace";
    ctx.fillText("SNS-USA / CAN · NINTENDO CO., LTD.", 128, 444);
    return;
  }

  if (format === "gba") {
    // Bloco rebaixado "Nintendo / MODEL NO. AGB-002 / PAT. PEND. MADE IN JAPAN" (foto 4!)
    ctx.strokeStyle = darker;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.roundRect(142, 120, 228, 146, 14);
    ctx.stroke();
    ctx.strokeStyle = lighter;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(190, 140, 132, 34, 17);
    ctx.stroke();
    ctx.fillStyle = lighter;
    ctx.font = "900 22px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("Nintendo", S / 2, 158);
    ctx.font = "800 18px system-ui, sans-serif";
    ctx.fillText("MODEL NO. AGB-002", S / 2, 206);
    ctx.font = "700 13px system-ui, sans-serif";
    ctx.fillText("PAT. PEND. MADE IN JAPAN", S / 2, 240);

    // Covinha circular característica no centro (foto 4!)
    ctx.fillStyle = darker;
    ctx.beginPath();
    ctx.arc(S / 2, 316, 28, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = lighter;
    ctx.beginPath();
    ctx.arc(S / 2 - 4, 312, 8, 0, Math.PI * 2);
    ctx.fill();

    // Linha horizontal inferior
    ctx.fillStyle = darker;
    ctx.fillRect(0, 392, S, 5);
    return;
  }

  if (format === "game-boy" || format === "gbc") {
    // "MADE IN JAPAN / PAT. PEND." no topo + covinha central + faixa inferior (foto 7!)
    ctx.strokeStyle = darker;
    ctx.lineWidth = 4;
    ctx.strokeRect(164, 38, 184, 36);
    ctx.fillStyle = lighter;
    ctx.font = "800 18px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("MADE IN JAPAN", S / 2, 57);
    ctx.font = "700 15px system-ui, sans-serif";
    ctx.fillText("PAT. PEND.", S / 2, 96);

    ctx.fillStyle = darker;
    ctx.beginPath();
    ctx.arc(S / 2, 248, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = darker;
    ctx.fillRect(0, 412, S, 8);
    return;
  }

  if (format === "ds" || format === "3ds") {
    const isLight = format === "3ds";
    const ink = isLight ? "#94a3b8" : "#64748b";
    ctx.strokeStyle = ink;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.roundRect(148, 118, 216, 62, 31);
    ctx.stroke();
    ctx.fillStyle = ink;
    ctx.font = "900 36px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("Nintendo", S / 2, 150);
    ctx.font = "800 28px monospace";
    ctx.fillText(format === "3ds" ? "CTR-005  PAT. PEND." : "NTR-005  PAT. PEND.", S / 2, 250);
    return;
  }

  if (format === "mega-drive") {
    // SEGA / MADE IN JAPAN + painel CAUTION (idêntico à foto 12!)
    ctx.strokeStyle = "#383d4a";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.roundRect(178, 134, 156, 86, 10);
    ctx.stroke();
    ctx.fillStyle = "#6c7385";
    ctx.font = "900 38px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("SEGA", S / 2, 168);
    ctx.font = "700 13px system-ui, sans-serif";
    ctx.fillText("MADE IN JAPAN", S / 2, 200);

    // Painel brilhante inferior Patents / CAUTION
    ctx.fillStyle = "#0e1016";
    ctx.beginPath();
    ctx.roundRect(72, 252, 368, 212, 10);
    ctx.fill();
    ctx.strokeStyle = "#353a46";
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.fillStyle = "#8a92a6";
    ctx.textAlign = "left";
    ctx.font = "700 15px system-ui, sans-serif";
    ctx.fillText("CAUTION", 256, 286);
    ctx.font = "600 12px system-ui, sans-serif";
    ctx.fillText("Patents: U.S. Nos. 4,442,486", 92, 286);
    ctx.fillText("4,454,594 / Europe 80244", 92, 312);
    ctx.fillText("Canada 1,183,276 / Japan", 92, 338);
    ctx.fillText("Avoid exposing cartridge to", 256, 316);
    ctx.fillText("extreme temperatures.", 256, 336);
    ctx.fillText("Do not immerse in water.", 256, 368);
    ctx.fillText("Store in protective case.", 256, 400);
    return;
  }

  // Outros cartuchos (N64, NES, Switch 1/2, Master System, Atari, Vita)
  ctx.fillStyle = darker;
  ctx.beginPath();
  ctx.roundRect(80, 110, S - 160, S - 220, 16);
  ctx.fill();
  ctx.fillStyle = lighter;
  ctx.font = "800 22px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const backTitle =
    format === "switch-2"
      ? "NINTENDO SWITCH 2"
      : format === "switch"
        ? "NINTENDO SWITCH"
        : format === "n64"
          ? "NINTENDO 64"
          : format === "nes"
            ? "Nintendo"
            : format === "ps-vita"
              ? "PlayStation Vita"
              : "OFFICIAL CARTRIDGE";
  ctx.fillText(backTitle, S / 2, 186);
  ctx.font = "700 15px monospace";
  const code =
    format === "switch-2"
      ? "MODEL BEE-008 · PAT. PEND."
      : format === "switch"
        ? "MODEL HAC-008 · PAT. PEND."
        : format === "n64"
          ? "NUS-006 · MADE IN JAPAN"
          : format === "nes"
            ? "NES-001 · PAT. PEND."
            : "MADE IN JAPAN · PAT. PEND.";
  ctx.fillText(code, S / 2, 236);
  ctx.font = "600 13px system-ui, sans-serif";
  ctx.fillText("CAUTION · DO NOT TOUCH CONTACTS", S / 2, 300);
}

/* ---------------- Shaders WebGL (2 texturas + translúcido + disco óptico) ---------------- */

const VERT_SRC = `
attribute vec3 aPos;
attribute vec3 aNorm;
attribute vec2 aUv;
attribute vec4 aCol;
attribute vec2 aMat;

uniform mat4 uModel;
uniform mat4 uViewProj;
uniform mat3 uNormalMat;

varying vec3 vNorm;
varying vec3 vWorldPos;
varying vec2 vUv;
varying vec4 vCol;
varying vec2 vMat;

void main() {
  vec4 world = uModel * vec4(aPos, 1.0);
  vWorldPos = world.xyz;
  vNorm = normalize(uNormalMat * aNorm);
  vUv = aUv;
  vCol = aCol;
  vMat = aMat;
  gl_Position = uViewProj * world;
}
`;

const FRAG_SRC = `
precision mediump float;

uniform sampler2D uFrontTex;
uniform sampler2D uBackTex;
uniform vec3 uCam;

varying vec3 vNorm;
varying vec3 vWorldPos;
varying vec2 vUv;
varying vec4 vCol;
varying vec2 vMat;

void main() {
  vec3 N = normalize(vNorm);
  if (!gl_FrontFacing) N = -N;
  vec3 V = normalize(uCam - vWorldPos);
  vec3 L1 = normalize(vec3(0.55, 0.72, 0.85));
  vec3 L2 = normalize(vec3(-0.6, -0.3, 0.55));

  float texMode = vMat.x;
  float finish = vMat.y;

  vec3 base = vCol.rgb;
  if (texMode > 1.5) {
    base = texture2D(uBackTex, vUv).rgb;
  } else if (texMode > 0.5) {
    base = texture2D(uFrontTex, vUv).rgb;
  }

  float ndl1 = max(dot(N, L1), 0.0);
  float ndl2 = max(dot(N, L2), 0.0);
  float diff = 0.46 + ndl1 * 0.54 + ndl2 * 0.18;

  vec3 H = normalize(L1 + V);
  float specPow = finish > 1.8 ? 52.0 : (finish > 1.1 ? 34.0 : 14.0);
  float specAmt = finish > 1.8 ? 0.68 : (finish > 1.1 ? 0.42 : 0.14);
  float spec = pow(max(dot(N, H), 0.0), specPow) * specAmt;

  float fres = pow(1.0 - max(dot(N, V), 0.0), 2.6);
  vec3 color = base * diff + vec3(spec);
  float alpha = vCol.a;

  if (alpha < 0.98) {
    // Plástico translúcido brilhante (LeafGreen, FireRed, GBC Clear, Crystal)
    color = mix(base * (0.62 + ndl1 * 0.55), base * 1.25 + vec3(0.32), fres * 0.65) + vec3(spec * 1.45);
    alpha = clamp(alpha + fres * 0.34, 0.32, 0.94);
  } else if (finish > 1.85 && finish < 2.2) {
    // Iridescência arco-íris no verso de CD/DVD/Blu-ray
    float angle = atan(vWorldPos.y, vWorldPos.x) * 2.0 + dot(N, V) * 5.2;
    vec3 rainbow = 0.5 + 0.5 * cos(angle + vec3(0.0, 2.1, 4.2));
    color = mix(color, rainbow * (0.65 + ndl1 * 0.45), 0.28 + fres * 0.22);
    color += vec3(0.28) * pow(max(dot(N, H), 0.0), 36.0);
  } else if (finish >= 2.2) {
    // Verso preto espelhado do PS1
    color = base * (0.35 + ndl1 * 0.35) + vec3(0.45, 0.48, 0.58) * (spec * 1.15 + fres * 0.35);
  } else {
    color += vec3(0.14, 0.18, 0.28) * fres;
  }

  gl_FragColor = vec4(clamp(color, 0.0, 1.0), alpha);
}
`;

export function startPhysicalMedia3D(
  container: HTMLElement,
  opts: PhysicalMediaRenderOptions,
): (() => void) | null {
  // Cria um canvas NOVO a cada montagem (imune ao StrictMode do React no Edge/Chrome!)
  const canvas = document.createElement("canvas");
  canvas.className = "h-full w-full cursor-grab touch-none active:cursor-grabbing";
  canvas.setAttribute(
    "aria-label",
    `Mídia física 3D de ${opts.title}. Arrasta pra girar 360 graus.`,
  );
  container.replaceChildren(canvas);

  const ctxAttrs: WebGLContextAttributes = {
    alpha: true,
    antialias: true,
    premultipliedAlpha: false,
    powerPreference: "default",
  };
  const gl =
    (canvas.getContext("webgl", ctxAttrs) as WebGLRenderingContext | null) ??
    (canvas.getContext("experimental-webgl", ctxAttrs) as WebGLRenderingContext | null) ??
    (canvas.getContext("webgl2", ctxAttrs) as WebGLRenderingContext | null);

  if (!gl) {
    canvas.remove();
    return null;
  }

  const compile = (type: number, src: string) => {
    const sh = gl.createShader(type);
    if (!sh) return null;
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      gl.deleteShader(sh);
      return null;
    }
    return sh;
  };

  const vert = compile(gl.VERTEX_SHADER, VERT_SRC);
  const frag = compile(gl.FRAGMENT_SHADER, FRAG_SRC);
  if (!vert || !frag) {
    canvas.remove();
    return null;
  }
  const program = gl.createProgram();
  if (!program) {
    canvas.remove();
    return null;
  }
  gl.attachShader(program, vert);
  gl.attachShader(program, frag);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    canvas.remove();
    return null;
  }
  gl.useProgram(program);

  const defaults = detectDefaultShellAppearance(opts.title, opts.format);
  const shellParams: ShellParams = {
    color: opts.shellColor || defaults.color,
    translucent: opts.translucent ?? defaults.translucent,
    metallic: opts.metallic ?? Boolean(defaults.metallic),
    gbcClearMold:
      opts.format === "gbc" &&
      (opts.translucent ?? defaults.translucent) &&
      (defaults.gbcClearMold ?? true),
  };

  const { opaque, translucent, dist } = buildMeshForFormat(opts.format, shellParams);
  const opaqueCount = opaque.length / FLOATS_PER_VERT;
  const translucentCount = translucent.length / FLOATS_PER_VERT;

  const vboOpaque = gl.createBuffer();
  const vboTranslucent = translucentCount > 0 ? gl.createBuffer() : null;
  if (!vboOpaque) {
    canvas.remove();
    return null;
  }
  gl.bindBuffer(gl.ARRAY_BUFFER, vboOpaque);
  gl.bufferData(gl.ARRAY_BUFFER, opaque, gl.STATIC_DRAW);
  if (vboTranslucent) {
    gl.bindBuffer(gl.ARRAY_BUFFER, vboTranslucent);
    gl.bufferData(gl.ARRAY_BUFFER, translucent, gl.STATIC_DRAW);
  }

  const stride = FLOATS_PER_VERT * 4;
  const locPos = gl.getAttribLocation(program, "aPos");
  const locNorm = gl.getAttribLocation(program, "aNorm");
  const locUv = gl.getAttribLocation(program, "aUv");
  const locCol = gl.getAttribLocation(program, "aCol");
  const locMat = gl.getAttribLocation(program, "aMat");

  const bindBufferAttribs = (buf: WebGLBuffer) => {
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    if (locPos >= 0) {
      gl.enableVertexAttribArray(locPos);
      gl.vertexAttribPointer(locPos, 3, gl.FLOAT, false, stride, 0);
    }
    if (locNorm >= 0) {
      gl.enableVertexAttribArray(locNorm);
      gl.vertexAttribPointer(locNorm, 3, gl.FLOAT, false, stride, 3 * 4);
    }
    if (locUv >= 0) {
      gl.enableVertexAttribArray(locUv);
      gl.vertexAttribPointer(locUv, 2, gl.FLOAT, false, stride, 6 * 4);
    }
    if (locCol >= 0) {
      gl.enableVertexAttribArray(locCol);
      gl.vertexAttribPointer(locCol, 4, gl.FLOAT, false, stride, 8 * 4);
    }
    if (locMat >= 0) {
      gl.enableVertexAttribArray(locMat);
      gl.vertexAttribPointer(locMat, 2, gl.FLOAT, false, stride, 12 * 4);
    }
  };

  const uModel = gl.getUniformLocation(program, "uModel");
  const uViewProj = gl.getUniformLocation(program, "uViewProj");
  const uNormalMat = gl.getUniformLocation(program, "uNormalMat");
  const uCam = gl.getUniformLocation(program, "uCam");
  const uFrontTex = gl.getUniformLocation(program, "uFrontTex");
  const uBackTex = gl.getUniformLocation(program, "uBackTex");

  const frontCanvas = document.createElement("canvas");
  const backCanvas = document.createElement("canvas");
  drawFrontLabelCanvas(frontCanvas, opts.format, opts.title, null, false);
  drawBackDetailCanvas(backCanvas, opts.format, shellParams.color);

  const frontTex = gl.createTexture();
  const backTex = gl.createTexture();
  if (!frontTex || !backTex) {
    canvas.remove();
    return null;
  }

  const uploadTexture = (unit: number, tex: WebGLTexture, src: HTMLCanvasElement) => {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
  };

  uploadTexture(0, frontTex, frontCanvas);
  uploadTexture(1, backTex, backCanvas);
  gl.uniform1i(uFrontTex, 0);
  gl.uniform1i(uBackTex, 1);

  let disposed = false;

  const activeLabelSrc = opts.customLabelUrl || opts.coverUrl || null;
  const fullBleed = Boolean(opts.customLabelUrl && (opts.labelFullBleed ?? true));
  if (activeLabelSrc) {
    const img = new Image();
    if (!activeLabelSrc.startsWith("data:")) img.crossOrigin = "anonymous";
    img.onload = () => {
      if (disposed) return;
      try {
        drawFrontLabelCanvas(frontCanvas, opts.format, opts.title, img, fullBleed);
        uploadTexture(0, frontTex, frontCanvas);
      } catch {
        // CORS bloqueou leitura — mantém rótulo estilizado com título.
      }
    };
    img.src = activeLabelSrc;
  }

  const cssW = container.clientWidth || 256;
  const cssH = container.clientHeight || 256;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.max(200, Math.min(512, Math.round(cssW * dpr)));
  canvas.height = Math.max(200, Math.min(512, Math.round(cssH * dpr)));
  gl.viewport(0, 0, canvas.width, canvas.height);

  const camPos: Vec3 = [0, 0.14, dist];
  const view = matTranslate(-camPos[0], -camPos[1], -camPos[2]);
  const proj = matPerspective(0.62, canvas.width / canvas.height, 0.1, 20);
  const viewProj = matMul(proj, view);

  gl.enable(gl.DEPTH_TEST);
  gl.enable(gl.CULL_FACE);
  gl.clearColor(0, 0, 0, 0);

  let rotX = 0.14;
  let rotY = -0.35;
  let velX = 0;
  let velY = 0;
  let dragging = false;
  let pointerId = -1;
  let lastX = 0;
  let lastY = 0;
  let autoSpin =
    typeof window === "undefined" ||
    !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let resumeTimer: number | null = null;

  const onDown = (e: PointerEvent) => {
    e.stopPropagation();
    dragging = true;
    pointerId = e.pointerId;
    lastX = e.clientX;
    lastY = e.clientY;
    velX = 0;
    velY = 0;
    autoSpin = false;
    if (resumeTimer != null) window.clearTimeout(resumeTimer);
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch {
      // ignora
    }
  };
  const onMove = (e: PointerEvent) => {
    if (!dragging || e.pointerId !== pointerId) return;
    e.stopPropagation();
    const dx = e.clientX - lastX;
    const dy = e.clientY - lastY;
    lastX = e.clientX;
    lastY = e.clientY;
    const dY = dx * 0.012;
    const dX = dy * 0.01;
    rotY += dY;
    rotX = Math.max(-1.25, Math.min(1.25, rotX + dX));
    velY = velY * 0.5 + dY * 0.5;
    velX = velX * 0.5 + dX * 0.5;
  };
  const onUp = (e: PointerEvent) => {
    if (!dragging || e.pointerId !== pointerId) return;
    e.stopPropagation();
    dragging = false;
    pointerId = -1;
    if (resumeTimer != null) window.clearTimeout(resumeTimer);
    resumeTimer = window.setTimeout(() => {
      if (
        !disposed &&
        !window.matchMedia("(prefers-reduced-motion: reduce)").matches
      ) {
        autoSpin = true;
      }
    }, 2600);
  };

  canvas.addEventListener("pointerdown", onDown);
  canvas.addEventListener("pointermove", onMove);
  canvas.addEventListener("pointerup", onUp);
  canvas.addEventListener("pointercancel", onUp);

  let elapsed = 0;
  let lastNow = performance.now();
  let raf = 0;

  const draw = () => {
    gl.depthMask(true);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const bobY = Math.sin(elapsed * 2.1) * 0.04;
    const model = matMul(matTranslate(0, bobY, 0), matRotateXYZ(rotX, rotY, 0));
    gl.uniformMatrix4fv(uModel, false, model);
    gl.uniformMatrix4fv(uViewProj, false, viewProj);
    gl.uniformMatrix3fv(uNormalMat, false, normalMat3(model));
    gl.uniform3f(uCam, camPos[0], camPos[1], camPos[2]);

    // Passe 1: Geometria opaca (PCB interna, bateria, pinos dourados, rótulo, parafusos, carcaça opaca)
    gl.disable(gl.BLEND);
    gl.depthMask(true);
    gl.enable(gl.CULL_FACE);
    gl.cullFace(gl.BACK);
    bindBufferAttribs(vboOpaque);
    gl.drawArrays(gl.TRIANGLES, 0, opaqueCount);

    // Passe 2: Carcaça plástica translúcida (paredes internas -> paredes externas)
    if (vboTranslucent && translucentCount > 0) {
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.depthMask(false);
      bindBufferAttribs(vboTranslucent);
      gl.cullFace(gl.FRONT);
      gl.drawArrays(gl.TRIANGLES, 0, translucentCount);
      gl.cullFace(gl.BACK);
      gl.drawArrays(gl.TRIANGLES, 0, translucentCount);
      gl.depthMask(true);
      gl.disable(gl.BLEND);
    }
  };

  const cleanup = () => {
    if (disposed) return;
    disposed = true;
    cancelAnimationFrame(raf);
    if (resumeTimer != null) window.clearTimeout(resumeTimer);
    canvas.removeEventListener("pointerdown", onDown);
    canvas.removeEventListener("pointermove", onMove);
    canvas.removeEventListener("pointerup", onUp);
    canvas.removeEventListener("pointercancel", onUp);
    canvas.removeEventListener("webglcontextlost", onLost);
    gl.deleteBuffer(vboOpaque);
    if (vboTranslucent) gl.deleteBuffer(vboTranslucent);
    gl.deleteTexture(frontTex);
    gl.deleteTexture(backTex);
    gl.deleteProgram(program);
    gl.deleteShader(vert);
    gl.deleteShader(frag);
    canvas.remove();
    gl.getExtension("WEBGL_lose_context")?.loseContext();
  };

  const onLost = () => {
    if (disposed) return;
    cleanup();
    opts.onFail?.();
  };
  canvas.addEventListener("webglcontextlost", onLost);

  draw();

  const loop = (now: number) => {
    if (disposed) return;
    raf = requestAnimationFrame(loop);
    const dt = Math.min((now - lastNow) / 1000, 0.08);
    lastNow = now;
    elapsed += dt;
    if (!dragging) {
      if (autoSpin) {
        rotY += dt * 0.85;
        rotX += (0.14 - rotX) * Math.min(1, dt * 2.5);
      } else {
        rotY += velY;
        rotX = Math.max(-1.25, Math.min(1.25, rotX + velX));
        velY *= 0.93;
        velX *= 0.93;
      }
    }
    try {
      draw();
    } catch {
      cleanup();
      opts.onFail?.();
    }
  };
  raf = requestAnimationFrame(loop);
  return cleanup;
}

const THREE_MEDIA_VERT = `
attribute vec4 aCol;
attribute vec2 aMat;
varying vec3 vNorm;
varying vec3 vWorldPos;
varying vec2 vUv;
varying vec4 vCol;
varying vec2 vMat;
void main() {
  vec4 world = modelMatrix * vec4(position, 1.0);
  vWorldPos = world.xyz;
  vNorm = normalize(mat3(modelMatrix) * normal);
  vUv = uv;
  vCol = aCol;
  vMat = aMat;
  gl_Position = projectionMatrix * viewMatrix * world;
}
`;

const THREE_MEDIA_FRAG = `
precision mediump float;
uniform sampler2D uFrontTex;
uniform sampler2D uBackTex;
varying vec3 vNorm;
varying vec3 vWorldPos;
varying vec2 vUv;
varying vec4 vCol;
varying vec2 vMat;
void main() {
  vec3 N = normalize(vNorm);
  if (!gl_FrontFacing) N = -N;
  vec3 V = normalize(cameraPosition - vWorldPos);
  vec3 L1 = normalize(vec3(0.55, 0.72, 0.85));
  vec3 L2 = normalize(vec3(-0.6, -0.3, 0.55));
  float texMode = vMat.x;
  float finish = vMat.y;
  vec3 base = vCol.rgb;
  if (texMode > 1.5) {
    base = texture2D(uBackTex, vec2(vUv.x, 1.0 - vUv.y)).rgb;
  } else if (texMode > 0.5) {
    base = texture2D(uFrontTex, vec2(vUv.x, 1.0 - vUv.y)).rgb;
  }
  float ndl1 = max(dot(N, L1), 0.0);
  float ndl2 = max(dot(N, L2), 0.0);
  float diff = 0.48 + ndl1 * 0.52 + ndl2 * 0.18;
  vec3 H = normalize(L1 + V);
  float specPow = finish > 1.8 ? 52.0 : (finish > 1.1 ? 34.0 : 14.0);
  float specAmt = finish > 1.8 ? 0.68 : (finish > 1.1 ? 0.42 : 0.14);
  float spec = pow(max(dot(N, H), 0.0), specPow) * specAmt;
  float fres = pow(1.0 - max(dot(N, V), 0.0), 2.6);
  vec3 color = base * diff + vec3(spec);
  float alpha = vCol.a;
  if (alpha < 0.98) {
    color = mix(base * (0.62 + ndl1 * 0.55), base * 1.25 + vec3(0.32), fres * 0.65) + vec3(spec * 1.45);
    alpha = clamp(alpha + fres * 0.34, 0.34, 0.94);
  } else if (finish > 1.85 && finish < 2.2) {
    float angle = atan(vWorldPos.y, vWorldPos.x) * 2.0 + dot(N, V) * 5.2;
    vec3 rainbow = 0.5 + 0.5 * cos(angle + vec3(0.0, 2.1, 4.2));
    color = mix(color, rainbow * (0.65 + ndl1 * 0.45), 0.28 + fres * 0.22);
    color += vec3(0.28) * pow(max(dot(N, H), 0.0), 36.0);
  } else if (finish >= 2.2) {
    color = base * (0.35 + ndl1 * 0.35) + vec3(0.45, 0.48, 0.58) * (spec * 1.15 + fres * 0.35);
  } else {
    color += vec3(0.12, 0.16, 0.24) * fres;
  }
  gl_FragColor = vec4(clamp(color, 0.0, 1.0), alpha);
}
`;

/**
 * Constrói um THREE.Group com a MESMA geometria 3D exata (vértice por vértice!) usada no Grid
 * para cartuchos, fitas, Game Cards, UMDs e discos (SNES, N64, GBA, GBC, Mega Drive, Switch, PS1/PS2/Blu-ray...).
 */
export function buildThreePhysicalMediaGroup(opts: {
  format: BoxFormatKey;
  title: string;
  targetMaxDim: number;
  frontTexOverride?: THREE.Texture | null;
  coverUrl?: string | null;
  customLabelUrl?: string | null;
  labelFullBleed?: boolean;
  shellColor?: string | null;
  translucent?: boolean | null;
  metallic?: boolean | null;
  maxAniso?: number;
}): { group: THREE.Group; disposables: Array<{ dispose: () => void }> } {
  const disposables: Array<{ dispose: () => void }> = [];
  const defaults = detectDefaultShellAppearance(opts.title, opts.format);
  const shellParams: ShellParams = {
    color: opts.shellColor || defaults.color,
    translucent: opts.translucent ?? defaults.translucent,
    metallic: opts.metallic ?? Boolean(defaults.metallic),
    gbcClearMold:
      opts.format === "gbc" &&
      (opts.translucent ?? defaults.translucent) &&
      (defaults.gbcClearMold ?? true),
  };

  const { opaque, translucent } = buildMeshForFormat(opts.format, shellParams);

  const backCanvas = document.createElement("canvas");
  drawBackDetailCanvas(backCanvas, opts.format, shellParams.color);
  const backTex = new THREE.CanvasTexture(backCanvas);
  backTex.colorSpace = THREE.SRGBColorSpace;
  backTex.anisotropy = opts.maxAniso ?? 4;
  backTex.needsUpdate = true;
  disposables.push(backTex);

  let frontTex: THREE.Texture;
  if (opts.frontTexOverride) {
    frontTex = opts.frontTexOverride;
  } else {
    const frontCanvas = document.createElement("canvas");
    drawFrontLabelCanvas(frontCanvas, opts.format, opts.title, null, Boolean(opts.labelFullBleed));
    const cTex = new THREE.CanvasTexture(frontCanvas);
    cTex.colorSpace = THREE.SRGBColorSpace;
    cTex.anisotropy = opts.maxAniso ?? 4;
    cTex.needsUpdate = true;
    disposables.push(cTex);
    frontTex = cTex;

    const artUrl = opts.customLabelUrl || opts.coverUrl || null;
    if (artUrl) {
      const img = new Image();
      if (!artUrl.startsWith("data:")) img.crossOrigin = "anonymous";
      img.onload = () => {
        try {
          drawFrontLabelCanvas(
            frontCanvas,
            opts.format,
            opts.title,
            img,
            Boolean(opts.customLabelUrl ? (opts.labelFullBleed ?? true) : false),
          );
          cTex.needsUpdate = true;
        } catch {
          // mantém fallback
        }
      };
      img.src = artUrl;
    }
  }

  const makeBufferGeo = (arr: Float32Array): THREE.BufferGeometry => {
    const count = Math.floor(arr.length / FLOATS_PER_VERT);
    const pos = new Float32Array(count * 3);
    const norm = new Float32Array(count * 3);
    const uv = new Float32Array(count * 2);
    const col = new Float32Array(count * 4);
    const mat = new Float32Array(count * 2);
    for (let i = 0; i < count; i++) {
      const o = i * FLOATS_PER_VERT;
      pos[i * 3] = arr[o]!;
      pos[i * 3 + 1] = arr[o + 1]!;
      pos[i * 3 + 2] = arr[o + 2]!;
      norm[i * 3] = arr[o + 3]!;
      norm[i * 3 + 1] = arr[o + 4]!;
      norm[i * 3 + 2] = arr[o + 5]!;
      uv[i * 2] = arr[o + 6]!;
      uv[i * 2 + 1] = arr[o + 7]!;
      col[i * 4] = arr[o + 8]!;
      col[i * 4 + 1] = arr[o + 9]!;
      col[i * 4 + 2] = arr[o + 10]!;
      col[i * 4 + 3] = arr[o + 11]!;
      mat[i * 2] = arr[o + 12]!;
      mat[i * 2 + 1] = arr[o + 13]!;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    geo.setAttribute("normal", new THREE.BufferAttribute(norm, 3));
    geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
    geo.setAttribute("aCol", new THREE.BufferAttribute(col, 4));
    geo.setAttribute("aMat", new THREE.BufferAttribute(mat, 2));
    geo.computeBoundingBox();
    return geo;
  };

  // Grupo externo mantém scale = 1 para que animações externas (ex.: slot.group.scale.setScalar(1))
  // NUNCA sobrescrevam a escala física correta em metros do disco/cartucho!
  const outerGroup = new THREE.Group();
  const innerGroup = new THREE.Group();
  const box = new THREE.Box3();

  if (opaque.length >= FLOATS_PER_VERT * 3) {
    const geo = makeBufferGeo(opaque);
    const mat = new THREE.ShaderMaterial({
      vertexShader: THREE_MEDIA_VERT,
      fragmentShader: THREE_MEDIA_FRAG,
      uniforms: {
        uFrontTex: { value: frontTex },
        uBackTex: { value: backTex },
      },
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(geo, mat);
    innerGroup.add(mesh);
    disposables.push(geo, mat);
    if (geo.boundingBox) box.union(geo.boundingBox);
  }

  if (translucent.length >= FLOATS_PER_VERT * 3) {
    const geo = makeBufferGeo(translucent);
    const mat = new THREE.ShaderMaterial({
      vertexShader: THREE_MEDIA_VERT,
      fragmentShader: THREE_MEDIA_FRAG,
      uniforms: {
        uFrontTex: { value: frontTex },
        uBackTex: { value: backTex },
      },
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.renderOrder = 2;
    innerGroup.add(mesh);
    disposables.push(geo, mat);
    if (geo.boundingBox) box.union(geo.boundingBox);
  }

  const size = new THREE.Vector3();
  box.getSize(size);
  const maxXY = Math.max(0.01, size.x, size.y);
  const sc = opts.targetMaxDim / maxXY;
  innerGroup.scale.setScalar(sc);
  outerGroup.add(innerGroup);

  return { group: outerGroup, disposables };
}
