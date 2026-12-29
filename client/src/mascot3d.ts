/**
 * Bonequinhos 3D do card (pedido do Lucas em 28/12/2026): modelos
 * low-poly montados por código, renderizados em WebGL puro no
 * próprio app — sem biblioteca 3D pesada, pra rodar leve no Galaxy
 * A20s junto com a caixinha girando, a arte de fundo e a música.
 *
 * Visual: cel shading (cores chapadas, sombra em faixas, contorno
 * escuro por casca invertida) com um toque de PS1 (poucos polígonos,
 * sombreamento facetado e leve "snap" de vértices). Cada bonequinho
 * tem animação própria (flutuar, acenar, bater asas, abanar o rabo,
 * rodas girando...). O desenho é limitado a ~30 quadros/s e para
 * quando a ficha fecha; quem pediu menos movimento no aparelho vê
 * uma pose parada. Se o WebGL não estiver disponível ou falhar,
 * startMascot3D devolve null / chama onFail e o app volta pro
 * bonequinho desenhado em SVG — nunca tela preta.
 */

type Vec3 = [number, number, number];

interface Transform {
  p?: Vec3;
  r?: Vec3;
  s?: Vec3;
}

interface Part {
  geo: Geometry;
  p: Vec3;
  r: Vec3;
  s: Vec3;
  /** Largura do contorno (0 = sem contorno). */
  outline: number;
  /** Cor chapada sem luz (sombra no chão, brilhos). */
  flat: boolean;
  alpha: number;
  /** Não acompanha o movimento do bonequinho inteiro (sombra no chão). */
  fixed: boolean;
  /** Animação da parte: devolve deslocamentos sobre a pose base. */
  anim?: (t: number) => Transform;
}

interface Model {
  parts: Part[];
  /** Animação do bonequinho inteiro (pulo, balanço, giro...). */
  root?: (t: number) => Transform;
  /** Distância da câmera (modelos mais largos ficam mais longe). */
  dist?: number;
  /** Altura do centro do modelo que a câmera mira. */
  targetY?: number;
}

interface Geometry {
  pos: Float32Array;
  norm: Float32Array;
  smooth: Float32Array;
  col: Float32Array;
  count: number;
}

/* ---------------- matemática mínima (matrizes 4x4) ---------------- */

function matIdentity(): number[] {
  return [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
}

function matMul(a: number[], b: number[]): number[] {
  const out = new Array<number>(16).fill(0);
  for (let c = 0; c < 4; c++) {
    for (let r = 0; r < 4; r++) {
      let sum = 0;
      for (let k = 0; k < 4; k++) {
        sum += (a[k * 4 + r] ?? 0) * (b[c * 4 + k] ?? 0);
      }
      out[c * 4 + r] = sum;
    }
  }
  return out;
}

function matCompose(p: Vec3, r: Vec3, s: Vec3): number[] {
  const [cx, sx] = [Math.cos(r[0]), Math.sin(r[0])];
  const [cy, sy] = [Math.cos(r[1]), Math.sin(r[1])];
  const [cz, sz] = [Math.cos(r[2]), Math.sin(r[2])];
  const rx = [1, 0, 0, 0, 0, cx, sx, 0, 0, -sx, cx, 0, 0, 0, 0, 1];
  const ry = [cy, 0, -sy, 0, 0, 1, 0, 0, sy, 0, cy, 0, 0, 0, 0, 1];
  const rz = [cz, sz, 0, 0, -sz, cz, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
  const sc = [s[0], 0, 0, 0, 0, s[1], 0, 0, 0, 0, s[2], 0, 0, 0, 0, 1];
  const tr = matIdentity();
  tr[12] = p[0];
  tr[13] = p[1];
  tr[14] = p[2];
  return matMul(tr, matMul(ry, matMul(rx, matMul(rz, sc))));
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

/** Matriz de normais (inversa transposta do bloco 3x3, via cofatores). */
function normalMatrix(m: number[]): number[] {
  const a = m[0] ?? 1, b = m[4] ?? 0, c = m[8] ?? 0;
  const d = m[1] ?? 0, e = m[5] ?? 1, f = m[9] ?? 0;
  const g = m[2] ?? 0, h = m[6] ?? 0, i = m[10] ?? 1;
  const A = e * i - f * h;
  const B = -(d * i - f * g);
  const C = d * h - e * g;
  const det = a * A + b * B + c * C || 1;
  // Cofatores transpostos = inversa transposta (a menos do determinante,
  // que some na normalização no shader).
  return [
    A / det, -(b * i - c * h) / det, (b * f - c * e) / det,
    B / det, (a * i - c * g) / det, -(a * f - c * d) / det,
    C / det, -(a * h - b * g) / det, (a * e - b * d) / det,
  ];
}

function normalize(v: Vec3): Vec3 {
  const len = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / len, v[1] / len, v[2] / len];
}

function hexColor(hex: string): Vec3 {
  const n = parseInt(hex.replace("#", ""), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

/* ---------------- construção de geometria low-poly ---------------- */

class Builder {
  private pos: number[] = [];
  private norm: number[] = [];
  private smooth: number[] = [];
  private col: number[] = [];
  private faceIndex = 0;
  /** Variação leve de cor por face (charme de vértice colorido de PS1). */
  jitter = 0;

  tri(a: Vec3, b: Vec3, c: Vec3, color: Vec3, sa?: Vec3, sb?: Vec3, sc?: Vec3) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
    const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    const n = normalize([uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx]);
    let shade = 1;
    if (this.jitter > 0) {
      const hash = Math.sin(this.faceIndex * 127.1) * 43758.5453;
      shade = 1 + ((hash - Math.floor(hash)) - 0.5) * 2 * this.jitter;
    }
    this.faceIndex++;
    const verts: Array<[Vec3, Vec3]> = [
      [a, sa ?? n],
      [b, sb ?? n],
      [c, sc ?? n],
    ];
    for (const [v, s] of verts) {
      this.pos.push(v[0], v[1], v[2]);
      this.norm.push(n[0], n[1], n[2]);
      const sn = normalize(s);
      this.smooth.push(sn[0], sn[1], sn[2]);
      this.col.push(
        Math.min(1, color[0] * shade),
        Math.min(1, color[1] * shade),
        Math.min(1, color[2] * shade),
      );
    }
  }

  quad(a: Vec3, b: Vec3, c: Vec3, d: Vec3, color: Vec3, sa?: Vec3, sb?: Vec3, sc?: Vec3, sd?: Vec3) {
    this.tri(a, b, c, color, sa, sb, sc);
    this.tri(a, c, d, color, sa, sc, sd);
  }

  build(): Geometry {
    return {
      pos: new Float32Array(this.pos),
      norm: new Float32Array(this.norm),
      smooth: new Float32Array(this.smooth),
      col: new Float32Array(this.col),
      count: this.pos.length / 3,
    };
  }
}

/** Aplica posição/rotação/escala a um ponto (pra assar na geometria). */
function xform(v: Vec3, t: Transform): Vec3 {
  const s = t.s ?? [1, 1, 1];
  const r = t.r ?? [0, 0, 0];
  const p = t.p ?? [0, 0, 0];
  let [x, y, z] = [v[0] * s[0], v[1] * s[1], v[2] * s[2]];
  // Rz, depois Rx, depois Ry (mesma ordem do matCompose).
  let c = Math.cos(r[2]), sn = Math.sin(r[2]);
  [x, y] = [x * c - y * sn, x * sn + y * c];
  c = Math.cos(r[0]); sn = Math.sin(r[0]);
  [y, z] = [y * c - z * sn, y * sn + z * c];
  c = Math.cos(r[1]); sn = Math.sin(r[1]);
  [x, z] = [x * c + z * sn, -x * sn + z * c];
  return [x + p[0], y + p[1], z + p[2]];
}

function xformDir(v: Vec3, t: Transform): Vec3 {
  const origin = xform([0, 0, 0], { r: t.r, s: t.s });
  const tip = xform(v, { r: t.r, s: t.s });
  return normalize([tip[0] - origin[0], tip[1] - origin[1], tip[2] - origin[2]]);
}

function addBox(b: Builder, color: string, w: number, h: number, d: number, t: Transform = {}) {
  const col = hexColor(color);
  const x = w / 2, y = h / 2, z = d / 2;
  const corner = (sx: number, sy: number, sz: number): Vec3 =>
    xform([sx * x, sy * y, sz * z], t);
  const sdir = (sx: number, sy: number, sz: number): Vec3 =>
    xformDir([sx, sy, sz], t);
  // frente (+z), trás (-z), direita (+x), esquerda (-x), topo (+y), base (-y)
  b.quad(corner(-1, -1, 1), corner(1, -1, 1), corner(1, 1, 1), corner(-1, 1, 1), col,
    sdir(-1, -1, 1), sdir(1, -1, 1), sdir(1, 1, 1), sdir(-1, 1, 1));
  b.quad(corner(1, -1, -1), corner(-1, -1, -1), corner(-1, 1, -1), corner(1, 1, -1), col,
    sdir(1, -1, -1), sdir(-1, -1, -1), sdir(-1, 1, -1), sdir(1, 1, -1));
  b.quad(corner(1, -1, 1), corner(1, -1, -1), corner(1, 1, -1), corner(1, 1, 1), col,
    sdir(1, -1, 1), sdir(1, -1, -1), sdir(1, 1, -1), sdir(1, 1, 1));
  b.quad(corner(-1, -1, -1), corner(-1, -1, 1), corner(-1, 1, 1), corner(-1, 1, -1), col,
    sdir(-1, -1, -1), sdir(-1, -1, 1), sdir(-1, 1, 1), sdir(-1, 1, -1));
  b.quad(corner(-1, 1, 1), corner(1, 1, 1), corner(1, 1, -1), corner(-1, 1, -1), col,
    sdir(-1, 1, 1), sdir(1, 1, 1), sdir(1, 1, -1), sdir(-1, 1, -1));
  b.quad(corner(-1, -1, -1), corner(1, -1, -1), corner(1, -1, 1), corner(-1, -1, 1), col,
    sdir(-1, -1, -1), sdir(1, -1, -1), sdir(1, -1, 1), sdir(-1, -1, 1));
}

function addSphere(b: Builder, color: string, t: Transform = {}, wSeg = 9, hSeg = 7) {
  const col = hexColor(color);
  const point = (theta: number, phi: number): Vec3 =>
    xform(
      [Math.sin(phi) * Math.cos(theta), Math.cos(phi), Math.sin(phi) * Math.sin(theta)],
      t,
    );
  const dir = (theta: number, phi: number): Vec3 =>
    xformDir(
      [Math.sin(phi) * Math.cos(theta), Math.cos(phi), Math.sin(phi) * Math.sin(theta)],
      t,
    );
  for (let j = 0; j < hSeg; j++) {
    const phi0 = (j / hSeg) * Math.PI;
    const phi1 = ((j + 1) / hSeg) * Math.PI;
    for (let i = 0; i < wSeg; i++) {
      const th0 = (i / wSeg) * Math.PI * 2;
      const th1 = ((i + 1) / wSeg) * Math.PI * 2;
      b.quad(
        point(th0, phi0), point(th1, phi0), point(th1, phi1), point(th0, phi1), col,
        dir(th0, phi0), dir(th1, phi0), dir(th1, phi1), dir(th0, phi1),
      );
    }
  }
}

function addCylinder(
  b: Builder, color: string, rTop: number, rBottom: number, h: number,
  t: Transform = {}, seg = 9,
) {
  const col = hexColor(color);
  const y = h / 2;
  const ring = (r: number, yy: number, theta: number): Vec3 =>
    xform([Math.cos(theta) * r, yy, Math.sin(theta) * r], t);
  const sideDir = (theta: number): Vec3 =>
    xformDir([Math.cos(theta), (rBottom - rTop) / Math.max(h, 0.001), Math.sin(theta)], t);
  for (let i = 0; i < seg; i++) {
    const th0 = (i / seg) * Math.PI * 2;
    const th1 = ((i + 1) / seg) * Math.PI * 2;
    b.quad(
      ring(rBottom, -y, th0), ring(rTop, y, th0), ring(rTop, y, th1), ring(rBottom, -y, th1), col,
      sideDir(th0), sideDir(th0), sideDir(th1), sideDir(th1),
    );
    const topC = xform([0, y, 0], t);
    const botC = xform([0, -y, 0], t);
    const up = xformDir([0, 1, 0], t);
    const down = xformDir([0, -1, 0], t);
    if (rTop > 0.01) b.tri(topC, ring(rTop, y, th1), ring(rTop, y, th0), col, up, up, up);
    if (rBottom > 0.01) b.tri(botC, ring(rBottom, -y, th0), ring(rBottom, -y, th1), col, down, down, down);
  }
}

function addCone(b: Builder, color: string, r: number, h: number, t: Transform = {}, seg = 8) {
  addCylinder(b, color, 0.001, r, h, t, seg);
}

/** Cristal/gema: octaedro alongado com facetas. */
function addGem(b: Builder, color: string, t: Transform = {}) {
  const col = hexColor(color);
  const top = xform([0, 1, 0], t);
  const bot = xform([0, -1, 0], t);
  const ring: Vec3[] = [
    xform([1, 0, 0], t), xform([0, 0, 1], t),
    xform([-1, 0, 0], t), xform([0, 0, -1], t),
  ];
  const sTop = xformDir([0, 1, 0], t);
  const sBot = xformDir([0, -1, 0], t);
  const sRing: Vec3[] = [
    xformDir([1, 0, 0], t), xformDir([0, 0, 1], t),
    xformDir([-1, 0, 0], t), xformDir([0, 0, -1], t),
  ];
  for (let i = 0; i < 4; i++) {
    const a = ring[i] as Vec3;
    const c = ring[(i + 1) % 4] as Vec3;
    const sa = sRing[i] as Vec3;
    const sc = sRing[(i + 1) % 4] as Vec3;
    b.tri(c, a, top, col, sc, sa, sTop);
    b.tri(a, c, bot, col, sa, sc, sBot);
  }
}

function addTorus(b: Builder, color: string, radius: number, tube: number, t: Transform = {}, seg = 12, tubeSeg = 6) {
  const col = hexColor(color);
  const point = (u: number, v: number): Vec3 => {
    const cx = Math.cos(u) * radius;
    const cz = Math.sin(u) * radius;
    return xform(
      [cx + Math.cos(u) * Math.cos(v) * tube, Math.sin(v) * tube, cz + Math.sin(u) * Math.cos(v) * tube],
      t,
    );
  };
  const dir = (u: number, v: number): Vec3 =>
    xformDir([Math.cos(u) * Math.cos(v), Math.sin(v), Math.sin(u) * Math.cos(v)], t);
  for (let i = 0; i < seg; i++) {
    const u0 = (i / seg) * Math.PI * 2;
    const u1 = ((i + 1) / seg) * Math.PI * 2;
    for (let j = 0; j < tubeSeg; j++) {
      const v0 = (j / tubeSeg) * Math.PI * 2;
      const v1 = ((j + 1) / tubeSeg) * Math.PI * 2;
      b.quad(
        point(u0, v0), point(u0, v1), point(u1, v1), point(u1, v0), col,
        dir(u0, v0), dir(u0, v1), dir(u1, v1), dir(u1, v0),
      );
    }
  }
}

/** Disco achatado (sombra no chão). */
function addDisc(b: Builder, color: string, t: Transform = {}, seg = 14) {
  const col = hexColor(color);
  const center = xform([0, 0, 0], t);
  const up = xformDir([0, 1, 0], t);
  for (let i = 0; i < seg; i++) {
    const th0 = (i / seg) * Math.PI * 2;
    const th1 = ((i + 1) / seg) * Math.PI * 2;
    b.tri(
      center,
      xform([Math.cos(th1), 0, Math.sin(th1)], t),
      xform([Math.cos(th0), 0, Math.sin(th0)], t),
      col, up, up, up,
    );
  }
}

/* ---------------- atalhos pra montar as partes ---------------- */

interface PartOpts {
  anim?: (t: number) => Transform;
  outline?: number;
  flat?: boolean;
  alpha?: number;
  jitter?: number;
  fixed?: boolean;
}

function makePart(build: (b: Builder) => void, t: Transform, opts: PartOpts = {}): Part {
  const b = new Builder();
  b.jitter = opts.jitter ?? 0;
  build(b);
  return {
    geo: b.build(),
    p: t.p ?? [0, 0, 0],
    r: t.r ?? [0, 0, 0],
    s: t.s ?? [1, 1, 1],
    outline: opts.outline ?? 0.028,
    flat: opts.flat ?? false,
    alpha: opts.alpha ?? 1,
    fixed: opts.fixed ?? false,
    anim: opts.anim,
  };
}

const box = (color: string, w: number, h: number, d: number, t: Transform = {}, opts?: PartOpts) =>
  makePart((b) => addBox(b, color, w, h, d), t, opts);

const ball = (color: string, rx: number, ry: number, rz: number, t: Transform = {}, opts?: PartOpts) =>
  makePart((b) => addSphere(b, color), { ...t, s: [rx, ry, rz] }, opts);

const cyl = (color: string, rTop: number, rBottom: number, h: number, t: Transform = {}, opts?: PartOpts, seg = 9) =>
  makePart((b) => addCylinder(b, color, rTop, rBottom, h, {}, seg), t, opts);

const cone = (color: string, r: number, h: number, t: Transform = {}, opts?: PartOpts, seg = 8) =>
  makePart((b) => addCone(b, color, r, h, {}, seg), t, opts);

const gem = (color: string, rx: number, ry: number, rz: number, t: Transform = {}, opts?: PartOpts) =>
  makePart((b) => addGem(b, color), { ...t, s: [rx, ry, rz] }, { jitter: 0.1, ...opts });

/** Sombra elíptica no chão, encolhendo quando o bonequinho sobe. */
function groundShadow(radius: number, y = -1.12, bobAmp = 0.07, speed = 2.6): Part {
  return makePart(
    (b) => addDisc(b, "#000000"),
    { p: [0, y, 0], s: [radius, 1, radius * 0.42] },
    {
      outline: 0,
      flat: true,
      alpha: 0.3,
      fixed: true,
      anim: (t) => {
        const k = 1 - Math.max(0, Math.sin(t * speed)) * (bobAmp * 2.2);
        return { s: [k, 1, k] };
      },
    },
  );
}

/** Olhos redondos com brilho, na frente da cabeça (z+). */
function eyes(
  x: number, y: number, z: number, r = 0.055, color = "#111827", spacing?: number,
): Part[] {
  const dx = spacing ?? x;
  return [
    ball(color, r, r * 1.25, r * 0.6, { p: [-dx, y, z] }, { outline: 0 }),
    ball(color, r, r * 1.25, r * 0.6, { p: [dx, y, z] }, { outline: 0 }),
    ball("#ffffff", r * 0.38, r * 0.38, r * 0.3, { p: [-dx + r * 0.35, y + r * 0.45, z + r * 0.45] }, { outline: 0, flat: true }),
    ball("#ffffff", r * 0.38, r * 0.38, r * 0.3, { p: [dx + r * 0.35, y + r * 0.45, z + r * 0.45] }, { outline: 0, flat: true }),
  ];
}

/** Bochechas rosadas achatadas. */
function cheeks(x: number, y: number, z: number, r = 0.085): Part[] {
  return [
    ball("#fda4af", r, r * 0.65, r * 0.35, { p: [-x, y, z] }, { outline: 0, alpha: 0.85 }),
    ball("#fda4af", r, r * 0.65, r * 0.35, { p: [x, y, z] }, { outline: 0, alpha: 0.85 }),
  ];
}

const bob = (amp: number, speed: number, sway = 0.05) => (t: number): Transform => ({
  p: [0, Math.abs(Math.sin(t * speed)) * amp, 0],
  r: [0, Math.sin(t * 0.9) * 0.32, Math.sin(t * speed) * sway],
});

const floaty = (amp: number, speed: number, spin = 0) => (t: number): Transform => ({
  p: [0, Math.sin(t * speed) * amp, 0],
  r: [Math.sin(t * 0.8) * 0.06, spin ? t * spin : Math.sin(t * 0.9) * 0.35, Math.sin(t * 1.1) * 0.05],
});

/* ---------------- peças compartilhadas dos bonequinhos ---------------- */

function legs(pants: string, shoe: string): Part[] {
  return [
    cyl(pants, 0.14, 0.15, 0.44, { p: [-0.18, -0.84, 0] }),
    cyl(pants, 0.14, 0.15, 0.44, { p: [0.18, -0.84, 0] }),
    ball(shoe, 0.17, 0.1, 0.24, { p: [-0.18, -1.07, 0.06] }),
    ball(shoe, 0.17, 0.1, 0.24, { p: [0.18, -1.07, 0.06] }),
  ];
}

function torso(color: string): Part {
  return cyl(color, 0.35, 0.44, 0.82, { p: [0, -0.3, 0] }, { jitter: 0.03 }, 10);
}

function armDown(sleeve: string, skin: string, side: 1 | -1): Part {
  return makePart(
    (b) => {
      addCylinder(b, sleeve, 0.13, 0.15, 0.52, { p: [0, -0.24, 0] });
      addSphere(b, skin, { p: [0, -0.56, 0], s: [0.15, 0.16, 0.15] });
    },
    { p: [side * 0.44, 0.06, 0], r: [0, 0, side * 0.3] },
    { anim: (t) => ({ r: [Math.sin(t * 2.6 + side) * 0.14, 0, 0] }) },
  );
}

/** Braço levantado acenando (ou com joinha, no Vault Boy). */
function armWave(sleeve: string, skin: string, side: 1 | -1, thumb = false): Part {
  return makePart(
    (b) => {
      addCylinder(b, sleeve, 0.15, 0.13, 0.52, { p: [0, 0.24, 0] });
      addSphere(b, skin, { p: [0, 0.58, 0], s: [0.16, 0.17, 0.15] });
      if (thumb) {
        addCylinder(b, skin, 0.055, 0.06, 0.24, { p: [side * 0.1, 0.78, 0], r: [0, 0, side * -0.25] });
      } else {
        for (const dx of [-0.09, 0, 0.09]) {
          addCylinder(b, skin, 0.04, 0.045, 0.17, { p: [dx, 0.78, 0], r: [0, 0, dx * -1.6] });
        }
      }
    },
    { p: [side * 0.44, 0.08, 0], r: [0, 0, side * -0.55] },
    { anim: (t) => ({ r: [0, 0, Math.sin(t * 6.5) * 0.38] }) },
  );
}

function sparkles(color = "#fde68a", radius = 0.78, height = 0.35): Part[] {
  return [0, 1, 2].map((i) =>
    gem(color, 0.055, 0.13, 0.055, { p: [radius, height, 0] }, {
      outline: 0,
      flat: true,
      anim: (t) => {
        const a = t * 1.4 + (i * Math.PI * 2) / 3;
        return {
          p: [Math.cos(a) * radius - radius, Math.sin(t * 2.2 + i * 2.1) * 0.22, Math.sin(a) * radius * 0.55],
          r: [0, t * 3 + i, 0],
        };
      },
    }),
  );
}

/* ---------------- os modelos, um por bonequinho ---------------- */


/* ---- bonequinhos de franquia (pedido do Lucas em 28/12/2026) ----
 * O God Of War 1 dele ganhou um "Cavaleiro" genérico de aventura e ele
 * pediu o Kratos. Agora as franquias famosas têm personagem próprio
 * (Kratos, Mario, Sonic, Link, Pikachu...) e o genérico por gênero é só
 * a última reserva. Modelos montados com as mesmas peças low-poly. */

interface HeroOpts {
  skin: string;
  top: string;
  bottom: string;
  shoe: string;
  hair?: string;
  arms?: "wave" | "down" | "none";
  blush?: boolean;
}

/** Chibi humanoide base: pernas, tronco, braços, cabeça, cabelo e olhos. */
function heroParts(o: HeroOpts): Part[] {
  const parts: Part[] = [
    groundShadow(0.6),
    ...legs(o.bottom, o.shoe),
    torso(o.top),
  ];
  if (o.arms !== "none") {
    parts.push(armDown(o.top, o.skin, -1));
    parts.push(
      o.arms === "down" ? armDown(o.top, o.skin, 1) : armWave(o.top, o.skin, 1),
    );
  }
  parts.push(
    ball(o.skin, 0.11, 0.13, 0.09, { p: [-0.45, 0.52, 0] }),
    ball(o.skin, 0.11, 0.13, 0.09, { p: [0.45, 0.52, 0] }),
    ball(o.skin, 0.45, 0.44, 0.42, { p: [0, 0.52, 0] }),
  );
  if (o.hair) {
    parts.push(ball(o.hair, 0.46, 0.29, 0.43, { p: [0, 0.82, -0.05] }));
  }
  parts.push(...eyes(0.17, 0.56, 0.4, 0.052));
  parts.push(
    box("#7c2d12", 0.16, 0.04, 0.03, { p: [0, 0.34, 0.42], r: [0, 0, 0.1] }, { outline: 0 }),
  );
  if (o.blush) parts.push(...cheeks(0.32, 0.42, 0.35, 0.07));
  return parts;
}

/** Braço segurando espada/lâmina pra cima, balançando. */
function swordArm(sleeve: string, skin: string, side: 1 | -1, blade = "#e2e8f0"): Part {
  return makePart(
    (b) => {
      addCylinder(b, sleeve, 0.14, 0.12, 0.52, { p: [0, 0.24, 0] });
      addSphere(b, skin, { p: [0, 0.56, 0], s: [0.15, 0.15, 0.15] });
      addCylinder(b, "#92400e", 0.045, 0.045, 0.22, { p: [0, 0.68, 0] });
      addBox(b, "#fbbf24", 0.3, 0.06, 0.09, { p: [0, 0.8, 0] });
      addBox(b, blade, 0.1, 0.62, 0.035, { p: [0, 1.14, 0] });
      addCone(b, blade, 0.07, 0.2, { p: [0, 1.54, 0], s: [1, 1, 0.35] });
    },
    { p: [side * 0.44, 0.08, 0], r: [0, 0, side * -0.45] },
    { anim: (t) => ({ r: [0, 0, Math.sin(t * 3.2) * 0.2] }) },
  );
}

/** Braço com pistolinha apontada pra frente/lado. */
function gunArm(sleeve: string, skin: string, side: 1 | -1, gun = "#374151"): Part {
  return makePart(
    (b) => {
      addCylinder(b, sleeve, 0.13, 0.15, 0.52, { p: [0, -0.24, 0] });
      addSphere(b, skin, { p: [0, -0.56, 0.04], s: [0.15, 0.15, 0.15] });
      addBox(b, gun, 0.34, 0.09, 0.07, { p: [side * 0.16, -0.52, 0.1] });
      addBox(b, "#111827", 0.08, 0.18, 0.07, { p: [0, -0.64, 0.1], r: [0, 0, side * -0.25] });
    },
    { p: [side * 0.44, 0.06, 0], r: [0, 0, side * 0.3] },
    { anim: (t) => ({ r: [Math.sin(t * 2.8 + side) * 0.12, 0, 0] }) },
  );
}


/** Modelo humanoide pronto a partir do chibi base + acessórios. */
function heroModel(
  o: HeroOpts,
  extras: Part[] = [],
  root: (t: number) => Transform = bob(0.055, 3.8, 0.05),
): Model {
  return { dist: 4.95, root, parts: [...heroParts(o), ...extras] };
}

/** Cabelo espetado (Goku, Cloud, Sora, Crono, Naruto...). */
function spikyHair(color: string, height = 0.5): Part[] {
  return [
    cone(color, 0.16, height, { p: [0, 1.12, -0.02], r: [0, 0, 0.08] }),
    cone(color, 0.14, height * 0.9, { p: [-0.24, 1.04, 0], r: [0, 0, 0.5] }),
    cone(color, 0.14, height * 0.9, { p: [0.24, 1.04, 0], r: [0, 0, -0.5] }),
    cone(color, 0.12, height * 0.75, { p: [-0.38, 0.9, -0.04], r: [0, 0, 0.85] }),
    cone(color, 0.12, height * 0.75, { p: [0.38, 0.9, -0.04], r: [0, 0, -0.85] }),
    cone(color, 0.12, height * 0.8, { p: [0, 1.06, -0.3], r: [-0.55, 0, 0] }),
  ];
}

/** Cabelo longo caindo dos lados (Alucard, Geralt, Wander...). */
function longHair(color: string): Part[] {
  return [
    box(color, 0.2, 0.72, 0.34, { p: [-0.46, 0.48, -0.05], r: [0, 0, 0.08] }),
    box(color, 0.2, 0.72, 0.34, { p: [0.46, 0.48, -0.05], r: [0, 0, -0.08] }),
    box(color, 0.72, 0.8, 0.2, { p: [0, 0.5, -0.34] }),
  ];
}

/** Capa atrás do corpo, balançando de leve. */
function capePart(color: string): Part {
  return box(color, 0.86, 1.25, 0.09, { p: [0, -0.32, -0.4], r: [0.14, 0, 0] }, {
    anim: (t) => ({ r: [Math.sin(t * 2.6) * 0.07, 0, Math.sin(t * 1.9) * 0.04] }),
  });
}

/** Chapéu de aba larga (cowboy, pirata, mago com cone por cima). */
function wideHat(color: string, crown = 0.3): Part[] {
  return [
    cyl(color, 0.58, 0.62, 0.07, { p: [0, 0.88, 0.02], r: [0.06, 0, 0] }, {}, 12),
    cyl(color, 0.3, 0.36, crown, { p: [0, 0.88 + crown / 2, 0] }, {}, 10),
  ];
}

const MODELS: Record<string, () => Model> = {
  crystal: () => ({
    dist: 4.8,
    targetY: -0.05,
    root: floaty(0.09, 1.9),
    parts: [
      groundShadow(0.64, -1.14, 0.09, 1.9),
      ball("#3730a3", 0.56, 0.24, 0.46, { p: [0, -0.98, 0] }, { jitter: 0.08 }),
      ball("#4338ca", 0.3, 0.18, 0.28, { p: [-0.42, -1.02, 0.14] }, { jitter: 0.08 }),
      ball("#312e81", 0.34, 0.2, 0.3, { p: [0.44, -1.0, -0.08] }, { jitter: 0.08 }),
      gem("#818cf8", 0.17, 0.42, 0.17, { p: [-0.5, -0.52, 0.05], r: [0, 0, 0.38] }),
      gem("#a5b4fc", 0.14, 0.34, 0.14, { p: [0.52, -0.58, 0.1], r: [0, 0, -0.42] }),
      gem("#7dd3fc", 0.1, 0.24, 0.1, { p: [0.3, -0.72, 0.34], r: [0.3, 0, -0.2] }),
      gem("#38bdf8", 0.35, 0.82, 0.35, { p: [0, 0.08, 0] }, {
        outline: 0.02,
        anim: (t) => ({ r: [0, t * 0.85, 0] }),
      }),
      gem("#e0f2fe", 0.13, 0.3, 0.13, { p: [0, 0.42, 0.2] }, {
        outline: 0,
        flat: true,
        alpha: 0.75,
        anim: (t) => ({ r: [0, t * 0.85, 0] }),
      }),
      ...sparkles("#fde68a", 0.82, 0.45),
    ],
  }),

  zombie: () => ({
    dist: 4.85,
    root: (t) => ({
      p: [0, Math.abs(Math.sin(t * 1.7)) * 0.035, 0],
      r: [0.06, Math.sin(t * 0.8) * 0.34, Math.sin(t * 1.7) * 0.075],
    }),
    parts: [
      groundShadow(0.6),
      ...legs("#365314", "#1a2e05"),
      torso("#4d7c0f"),
      box("#65a30d", 0.2, 0.24, 0.04, { p: [-0.16, -0.42, 0.4], r: [0, 0, 0.18] }, { outline: 0.015 }),
      box("#365314", 0.3, 0.14, 0.05, { p: [0, 0.08, 0.34], r: [0.35, 0, 0] }, { outline: 0.015 }),
      // Braços esticados pra frente, balançando desencontrados.
      ...([1, -1] as const).map((side) =>
        makePart(
          (b) => {
            addCylinder(b, "#65a30d", 0.13, 0.15, 0.55, { p: [0, 0, 0.26], r: [Math.PI / 2, 0, 0] });
            addSphere(b, "#84cc16", { p: [0, -0.02, 0.6], s: [0.16, 0.15, 0.16] });
            for (const dx of [-0.09, 0, 0.09]) {
              addCylinder(b, "#84cc16", 0.04, 0.045, 0.16, { p: [dx, -0.04, 0.76], r: [Math.PI / 2 + 0.35, 0, dx * -2] });
            }
          },
          { p: [side * 0.42, 0.0, 0.08], r: [0, side * -0.22, side * 0.12] },
          { anim: (t) => ({ r: [Math.sin(t * 1.7 + side * 1.6) * 0.16, 0, Math.sin(t * 1.3 + side) * 0.08] }) },
        ),
      ),
      ball("#8fbf6f", 0.13, 0.15, 0.1, { p: [-0.47, 0.5, 0] }),
      ball("#8fbf6f", 0.13, 0.15, 0.1, { p: [0.47, 0.5, 0] }),
      ball("#9ccb7a", 0.47, 0.45, 0.43, { p: [0, 0.52, 0] }, { jitter: 0.04 }),
      ball("#1a2e05", 0.48, 0.3, 0.44, { p: [0, 0.8, -0.05] }),
      cone("#1a2e05", 0.11, 0.3, { p: [-0.24, 1.0, 0], r: [0, 0, 0.45] }),
      cone("#1a2e05", 0.12, 0.36, { p: [0.02, 1.05, -0.04], r: [0, 0, -0.12] }),
      cone("#1a2e05", 0.1, 0.28, { p: [0.27, 0.98, 0.02], r: [0, 0, -0.5] }),
      ball("#f8fafc", 0.1, 0.11, 0.06, { p: [-0.18, 0.58, 0.39] }, { outline: 0.012 }),
      ball("#f8fafc", 0.085, 0.095, 0.055, { p: [0.19, 0.56, 0.39] }, { outline: 0.012 }),
      ball("#111827", 0.04, 0.045, 0.03, { p: [-0.15, 0.55, 0.45] }, { outline: 0 }),
      ball("#b91c1c", 0.035, 0.04, 0.03, { p: [0.16, 0.53, 0.45] }, { outline: 0 }),
      box("#1a2e05", 0.2, 0.045, 0.03, { p: [-0.18, 0.74, 0.42], r: [0, 0, -0.28] }, { outline: 0 }),
      box("#1a2e05", 0.2, 0.045, 0.03, { p: [0.19, 0.72, 0.42], r: [0, 0, 0.28] }, { outline: 0 }),
      box("#1a2e05", 0.34, 0.06, 0.04, { p: [0, 0.3, 0.42] }, { outline: 0 }),
      cone("#f8fafc", 0.045, 0.11, { p: [-0.11, 0.25, 0.43], r: [Math.PI, 0, 0] }, { outline: 0.01 }),
      cone("#f8fafc", 0.045, 0.11, { p: [0.02, 0.25, 0.44], r: [Math.PI, 0, 0] }, { outline: 0.01 }),
      cone("#f8fafc", 0.04, 0.09, { p: [0.13, 0.26, 0.42], r: [Math.PI, 0, 0] }, { outline: 0.01 }),
      // Erva verde do Resident Evil no chão, ao lado.
      cone("#22c55e", 0.09, 0.34, { p: [0.64, -0.96, 0.22], r: [0, 0, -0.35] }),
      cone("#16a34a", 0.08, 0.3, { p: [0.74, -0.98, 0.14], r: [0.2, 0, -0.7] }),
      cone("#4ade80", 0.07, 0.26, { p: [0.56, -0.99, 0.3], r: [-0.2, 0, 0.15] }),
    ],
  }),

  eagle: () => ({
    dist: 5.05,
    targetY: -0.05,
    root: (t) => ({
      p: [0, Math.sin(t * 7) * 0.045 + 0.05, 0],
      r: [0.08, Math.sin(t * 0.9) * 0.36, Math.sin(t * 1.8) * 0.05],
    }),
    parts: [
      groundShadow(0.58, -1.14, 0.05, 7),
      // Cauda branca em leque.
      box("#f5f0e6", 0.52, 0.4, 0.08, { p: [0, -0.68, -0.22], r: [0.55, 0, 0] }),
      box("#e7dfcd", 0.14, 0.42, 0.09, { p: [-0.2, -0.7, -0.24], r: [0.55, 0, 0.3] }),
      box("#e7dfcd", 0.14, 0.42, 0.09, { p: [0.2, -0.7, -0.24], r: [0.55, 0, -0.3] }),
      // Asas em camadas de penas, batendo.
      ...([1, -1] as const).map((side) =>
        makePart(
          (b) => {
            addBox(b, "#7c4a21", 0.82, 0.25, 0.37, { p: [side * 0.44, 0.18, -0.04], r: [0, side * -0.18, side * 0.42] });
            addBox(b, "#8a5a2b", 0.72, 0.22, 0.33, { p: [side * 0.48, 0.0, 0.02], r: [0, side * -0.12, side * 0.18] });
            addBox(b, "#5b3413", 0.56, 0.19, 0.29, { p: [side * 0.46, -0.17, 0.06], r: [0, side * -0.08, side * -0.05] });
            addBox(b, "#a9743f", 0.42, 0.21, 0.29, { p: [side * 0.24, 0.08, 0.08], r: [0, 0, side * 0.3] });
          },
          { p: [side * 0.28, 0.12, 0] },
          { anim: (t) => ({ r: [0, 0, side * Math.sin(t * 7) * 0.5] }) },
        ),
      ),
      ball("#8a5a2b", 0.37, 0.49, 0.35, { p: [0, -0.18, 0] }, { jitter: 0.04 }),
      ball("#a9743f", 0.28, 0.39, 0.2, { p: [0, -0.26, 0.18] }),
      ball("#f8f4ea", 0.31, 0.3, 0.29, { p: [0, 0.46, 0.04] }),
      cone("#f59e0b", 0.14, 0.36, { p: [0, 0.4, 0.34], r: [1.95, 0, 0] }),
      ...eyes(0.14, 0.56, 0.27, 0.05),
      box("#7c4a21", 0.16, 0.04, 0.03, { p: [-0.14, 0.68, 0.28], r: [0, 0, -0.4] }, { outline: 0 }),
      box("#7c4a21", 0.16, 0.04, 0.03, { p: [0.14, 0.68, 0.28], r: [0, 0, 0.4] }, { outline: 0 }),
      cone("#f59e0b", 0.09, 0.22, { p: [-0.15, -0.82, 0.08], r: [Math.PI - 0.4, 0, 0.25] }),
      cone("#f59e0b", 0.09, 0.22, { p: [0.15, -0.82, 0.08], r: [Math.PI - 0.4, 0, -0.25] }),
    ],
  }),

  dog: () => ({
    dist: 4.85,
    root: bob(0.05, 5, 0.04),
    parts: [
      groundShadow(0.62, -1.14, 0.05, 5),
      // Rabo abanando (pivô na base).
      makePart(
        (b) => {
          addCylinder(b, "#d9e8c9", 0.09, 0.12, 0.5, { p: [0.14, 0.2, -0.06], r: [0.35, 0, -0.65] });
          addSphere(b, "#7fae5a", { p: [0.32, 0.42, -0.14], s: [0.13, 0.15, 0.13] });
        },
        { p: [0.4, -0.42, -0.28] },
        { anim: (t) => ({ r: [0, Math.sin(t * 9) * 0.55, Math.sin(t * 9) * 0.12] }) },
      ),
      ball("#eef3e4", 0.45, 0.42, 0.42, { p: [0, -0.48, -0.04] }, { jitter: 0.03 }),
      ball("#ffffff", 0.32, 0.3, 0.22, { p: [0, -0.52, 0.24] }),
      cyl("#e2ecd2", 0.12, 0.13, 0.42, { p: [-0.21, -0.88, 0.16] }),
      cyl("#e2ecd2", 0.12, 0.13, 0.42, { p: [0.21, -0.88, 0.16] }),
      ball("#ffffff", 0.16, 0.09, 0.22, { p: [-0.21, -1.09, 0.22] }),
      ball("#ffffff", 0.16, 0.09, 0.22, { p: [0.21, -1.09, 0.22] }),
      ball("#e2ecd2", 0.18, 0.12, 0.26, { p: [-0.46, -1.04, 0.05] }),
      ball("#e2ecd2", 0.18, 0.12, 0.26, { p: [0.46, -1.04, 0.05] }),
      // Orelhas caídas balançando.
      ...([1, -1] as const).map((side) =>
        makePart(
          (b) => addSphere(b, "#7fae5a", { p: [side * 0.06, -0.24, 0], s: [0.16, 0.36, 0.09] }),
          { p: [side * 0.36, 0.7, 0] },
          { anim: (t) => ({ r: [0, 0, side * Math.sin(t * 5 + 0.6) * 0.16] }) },
        ),
      ),
      ball("#f4f7ec", 0.45, 0.42, 0.41, { p: [0, 0.42, 0] }),
      cone("#7fae5a", 0.09, 0.24, { p: [-0.1, 0.86, 0], r: [0, 0, 0.4] }),
      cone("#7fae5a", 0.1, 0.28, { p: [0.08, 0.88, 0], r: [0, 0, -0.3] }),
      ball("#ffffff", 0.25, 0.18, 0.2, { p: [0, 0.27, 0.33] }),
      ball("#1f2937", 0.095, 0.075, 0.07, { p: [0, 0.37, 0.5] }, { outline: 0.012 }),
      box("#f472b6", 0.14, 0.22, 0.045, { p: [0, 0.1, 0.44], r: [0.3, 0, 0] }, {
        outline: 0.015,
        anim: (t) => ({ s: [1, 1 + Math.sin(t * 5) * 0.12, 1] }),
      }),
      ...eyes(0.19, 0.54, 0.37, 0.055),
      ...cheeks(0.32, 0.36, 0.34, 0.075),
      makePart(
        (b) => addTorus(b, "#92400e", 0.31, 0.06),
        { p: [0, 0.06, 0.02], r: [Math.PI / 2 - 0.25, 0, 0] },
      ),
      ball("#fbbf24", 0.075, 0.075, 0.04, { p: [0, -0.1, 0.36] }, { outline: 0.012 }),
    ],
  }),

  lion: () => ({
    dist: 4.95,
    root: bob(0.045, 2.6, 0.055),
    parts: [
      groundShadow(0.68, -1.14, 0.045, 2.6),
      makePart(
        (b) => {
          addCylinder(b, "#d97706", 0.06, 0.08, 0.55, { p: [0.16, 0.14, -0.05], r: [0.3, 0, -0.8] });
          addSphere(b, "#92400e", { p: [0.38, 0.34, -0.12], s: [0.13, 0.16, 0.13] });
        },
        { p: [0.42, -0.78, -0.3] },
        { anim: (t) => ({ r: [0, Math.sin(t * 3.2) * 0.4, 0] }) },
      ),
      ball("#f2c078", 0.44, 0.38, 0.4, { p: [0, -0.74, -0.05] }),
      ball("#f2c078", 0.19, 0.12, 0.3, { p: [-0.26, -1.04, 0.26] }),
      ball("#f2c078", 0.19, 0.12, 0.3, { p: [0.26, -1.04, 0.26] }),
      // Juba: anel de esferas low-poly pulsando de leve.
      ball("#c2620a", 0.58, 0.58, 0.32, { p: [0, 0.36, -0.14] }, { jitter: 0.05 }),
      ...Array.from({ length: 12 }, (_, i) => {
        const a = (i / 12) * Math.PI * 2;
        return ball(
          i % 2 ? "#d97706" : "#b45309",
          0.22, 0.22, 0.2,
          { p: [Math.cos(a) * 0.54, 0.36 + Math.sin(a) * 0.54, -0.02] },
          { anim: (t) => { const k = 1 + Math.sin(t * 2.6 + i * 0.7) * 0.05; return { s: [k, k, k] }; } },
        );
      }),
      ball("#d97706", 0.14, 0.14, 0.09, { p: [-0.36, 0.76, 0.08] }),
      ball("#d97706", 0.14, 0.14, 0.09, { p: [0.36, 0.76, 0.08] }),
      ball("#f9a8d4", 0.075, 0.075, 0.04, { p: [-0.36, 0.76, 0.16] }, { outline: 0 }),
      ball("#f9a8d4", 0.075, 0.075, 0.04, { p: [0.36, 0.76, 0.16] }, { outline: 0 }),
      ball("#f2c078", 0.43, 0.41, 0.39, { p: [0, 0.36, 0.02] }),
      ball("#fde8c8", 0.25, 0.17, 0.17, { p: [0, 0.19, 0.34] }),
      ball("#9a3412", 0.095, 0.065, 0.055, { p: [0, 0.31, 0.48] }, { outline: 0.012 }),
      box("#7c2d12", 0.035, 0.1, 0.03, { p: [0, 0.19, 0.5] }, { outline: 0 }),
      box("#7c2d12", 0.13, 0.035, 0.03, { p: [-0.07, 0.13, 0.49], r: [0, 0, 0.35] }, { outline: 0 }),
      box("#7c2d12", 0.13, 0.035, 0.03, { p: [0.07, 0.13, 0.49], r: [0, 0, -0.35] }, { outline: 0 }),
      ...eyes(0.18, 0.47, 0.38, 0.055),
      ...cheeks(0.33, 0.3, 0.34, 0.07),
      ...([1, -1] as const).flatMap((side) => [
        box("#fff7ed", 0.2, 0.018, 0.018, { p: [side * 0.42, 0.26, 0.36], r: [0, side * 0.5, side * 0.12] }, { outline: 0, flat: true }),
        box("#fff7ed", 0.2, 0.018, 0.018, { p: [side * 0.42, 0.19, 0.36], r: [0, side * 0.5, side * -0.1] }, { outline: 0, flat: true }),
      ]),
    ],
  }),

  vault: () => ({
    dist: 4.85,
    root: bob(0.06, 4.2, 0.05),
    parts: [
      groundShadow(0.6, -1.14, 0.06, 4.2),
      ...legs("#1e40af", "#78350f"),
      torso("#1d4ed8"),
      box("#facc15", 0.07, 0.72, 0.04, { p: [0, -0.32, 0.42] }, { outline: 0.012 }),
      cone("#facc15", 0.13, 0.3, { p: [-0.15, 0.1, 0.3], r: [0.5, 0, 2.6] }),
      cone("#facc15", 0.13, 0.3, { p: [0.15, 0.1, 0.3], r: [0.5, 0, -2.6] }),
      box("#172554", 0.78, 0.13, 0.78, { p: [0, -0.66, 0] }, { outline: 0.015 }),
      box("#facc15", 0.18, 0.13, 0.05, { p: [0, -0.66, 0.4] }, { outline: 0.012 }),
      armDown("#1d4ed8", "#ffd9b3", -1),
      armWave("#1d4ed8", "#ffd9b3", 1, true),
      ball("#ffd9b3", 0.46, 0.44, 0.42, { p: [0, 0.52, 0] }),
      ball("#facc15", 0.47, 0.3, 0.44, { p: [0, 0.82, -0.06] }),
      ball("#fde047", 0.2, 0.16, 0.2, { p: [0.2, 0.92, 0.18] }),
      // Piscadinha + sorriso largo do Vault Boy.
      box("#111827", 0.16, 0.04, 0.03, { p: [-0.18, 0.56, 0.42], r: [0, 0, -0.18] }, { outline: 0 }),
      ball("#111827", 0.055, 0.07, 0.035, { p: [0.19, 0.57, 0.41] }, { outline: 0 }),
      ball("#ffffff", 0.03, 0.03, 0.02, { p: [0.21, 0.6, 0.44] }, { outline: 0, flat: true }),
      box("#ffffff", 0.36, 0.14, 0.05, { p: [0, 0.3, 0.41], r: [0.12, 0, -0.05] }, { outline: 0.018 }),
      box("#e5e7eb", 0.035, 0.13, 0.055, { p: [-0.09, 0.3, 0.42], r: [0.12, 0, -0.05] }, { outline: 0 }),
      box("#e5e7eb", 0.035, 0.13, 0.055, { p: [0.03, 0.3, 0.42], r: [0.12, 0, -0.05] }, { outline: 0 }),
      ...cheeks(0.33, 0.4, 0.35),
    ],
  }),

  agent: () => ({
    dist: 4.85,
    root: (t) => ({
      p: [0, Math.abs(Math.sin(t * 2.4)) * 0.04, 0],
      r: [0, Math.sin(t * 0.85) * 0.34, Math.sin(t * 2.4) * 0.045],
    }),
    parts: [
      groundShadow(0.6),
      ...legs("#1f2937", "#030712"),
      torso("#1f2937"),
      box("#f8fafc", 0.32, 0.58, 0.05, { p: [0, -0.24, 0.4], r: [-0.06, 0, 0] }, { outline: 0.012 }),
      box("#1f2937", 0.16, 0.5, 0.05, { p: [-0.24, -0.2, 0.39], r: [0, 0, 0.22] }, { outline: 0.01 }),
      box("#1f2937", 0.16, 0.5, 0.05, { p: [0.24, -0.2, 0.39], r: [0, 0, -0.22] }, { outline: 0.01 }),
      cone("#b91c1c", 0.09, 0.2, { p: [-0.12, 0.12, 0.42], r: [0, 0, Math.PI / 2] }),
      cone("#991b1b", 0.09, 0.2, { p: [0.12, 0.12, 0.42], r: [0, 0, -Math.PI / 2] }),
      ball("#7f1d1d", 0.055, 0.055, 0.045, { p: [0, 0.12, 0.44] }, { outline: 0.01 }),
      box("#fbbf24", 0.13, 0.1, 0.04, { p: [0.28, -0.38, 0.4], r: [0, 0, -0.15] }, { outline: 0.01 }),
      // Braço esquerdo segurando a pistolinha dourada.
      makePart(
        (b) => {
          addCylinder(b, "#1f2937", 0.13, 0.15, 0.52, { p: [0, -0.24, 0] });
          addSphere(b, "#f2c9a0", { p: [0, -0.56, 0.04], s: [0.15, 0.15, 0.15] });
          addBox(b, "#d4af37", 0.34, 0.09, 0.07, { p: [-0.16, -0.52, 0.1] });
          addBox(b, "#b45309", 0.08, 0.18, 0.07, { p: [0.0, -0.64, 0.1], r: [0, 0, 0.25] });
          addCylinder(b, "#f59e0b", 0.035, 0.035, 0.1, { p: [-0.36, -0.52, 0.1], r: [0, 0, Math.PI / 2] });
        },
        { p: [-0.44, 0.06, 0], r: [0, 0, -0.3] },
        { anim: (t) => ({ r: [Math.sin(t * 2.4) * 0.1, 0, 0] }) },
      ),
      armWave("#1f2937", "#f2c9a0", 1),
      ball("#f2c9a0", 0.45, 0.44, 0.42, { p: [0, 0.52, 0] }),
      ball("#374151", 0.46, 0.29, 0.43, { p: [0, 0.82, -0.05] }),
      box("#030712", 0.27, 0.17, 0.07, { p: [-0.18, 0.57, 0.4] }, { outline: 0.012 }),
      box("#030712", 0.27, 0.17, 0.07, { p: [0.18, 0.57, 0.4] }, { outline: 0.012 }),
      box("#030712", 0.12, 0.045, 0.05, { p: [0, 0.6, 0.41] }, { outline: 0 }),
      box("#ffffff", 0.14, 0.035, 0.02, { p: [-0.2, 0.6, 0.44], r: [0, 0, -0.6] }, { outline: 0, flat: true, alpha: 0.65 }),
      box("#ffffff", 0.14, 0.035, 0.02, { p: [0.16, 0.6, 0.44], r: [0, 0, -0.6] }, { outline: 0, flat: true, alpha: 0.65 }),
      box("#7c2d12", 0.2, 0.04, 0.03, { p: [0.05, 0.3, 0.42], r: [0, 0, 0.18] }, { outline: 0 }),
    ],
  }),


  /* Kratos: careca pálido, marca vermelha, barba e Lâminas do Caos. */
  kratos: () => ({
    dist: 5.05,
    root: (t) => ({
      p: [0, Math.abs(Math.sin(t * 3.6)) * 0.05, 0],
      r: [0.04, Math.sin(t * 0.9) * 0.3, Math.sin(t * 3.6) * 0.04],
    }),
    parts: [
      groundShadow(0.66, -1.14, 0.05, 3.6),
      ...legs("#44403c", "#292524"),
      // Saia de couro e cinto.
      cyl("#7c2d12", 0.42, 0.56, 0.42, { p: [0, -0.62, 0] }, { jitter: 0.05 }, 10),
      box("#292524", 0.84, 0.14, 0.84, { p: [0, -0.44, 0] }, { outline: 0.015 }),
      ball("#d6d3d1", 0.16, 0.16, 0.06, { p: [0, -0.44, 0.42] }, { outline: 0.012 }),
      // Tronco musculoso pálido com a marca vermelha atravessando.
      cyl("#e7e5e4", 0.4, 0.46, 0.78, { p: [0, -0.08, 0] }, { jitter: 0.03 }, 10),
      box("#dc2626", 0.16, 0.86, 0.06, { p: [0.08, -0.06, 0.4], r: [0, 0, 0.55] }, { outline: 0.012 }),
      box("#991b1b", 0.34, 0.12, 0.05, { p: [-0.24, 0.24, 0.36], r: [0, 0, -0.3] }, { outline: 0.01 }),
      // Braços musculosos com correntes e Lâminas do Caos em chamas.
      ...([1, -1] as const).map((side) =>
        makePart(
          (b) => {
            addSphere(b, "#e7e5e4", { p: [0, 0.06, 0], s: [0.2, 0.2, 0.2] });
            addCylinder(b, "#e7e5e4", 0.16, 0.14, 0.56, { p: [side * 0.1, -0.26, 0], r: [0, 0, side * 0.35] });
            if (side === 1) {
              addBox(b, "#dc2626", 0.14, 0.4, 0.05, { p: [side * 0.2, -0.22, 0.14], r: [0, 0, side * 0.35] });
            }
            // Correntes enroladas no antebraço.
            for (let i = 0; i < 3; i++) {
              addTorus(b, "#57534e", 0.17, 0.035, {
                p: [side * (0.16 + i * 0.05), -0.42 - i * 0.09, 0],
                r: [Math.PI / 2, 0, side * 0.35],
              }, 10, 5);
            }
            addSphere(b, "#e7e5e4", { p: [side * 0.26, -0.66, 0.02], s: [0.16, 0.16, 0.16] });
            // Lâmina curva dentada com chama.
            addBox(b, "#a8a29e", 0.16, 0.62, 0.05, { p: [side * 0.34, -1.0, 0.05], r: [0, 0, side * 0.5] });
            addCone(b, "#d6d3d1", 0.11, 0.34, { p: [side * 0.5, -1.32, 0.05], r: [Math.PI, 0, side * -0.4], s: [1, 1, 0.4] });
            addCone(b, "#f97316", 0.13, 0.4, { p: [side * 0.3, -0.92, 0.12], r: [Math.PI, 0, side * 0.3], s: [1, 1, 0.5] });
            addCone(b, "#fde047", 0.08, 0.28, { p: [side * 0.36, -1.05, 0.14], r: [Math.PI, 0, side * 0.2], s: [1, 1, 0.5] });
          },
          { p: [side * 0.46, 0.22, 0] },
          {
            anim: (t) => ({
              r: [Math.sin(t * 3.6 + (side > 0 ? 0 : Math.PI)) * 0.28, 0, side * Math.sin(t * 1.8) * 0.08],
            }),
          },
        ),
      ),
      // Cabeça careca pálida, marca vermelha, barba e olhar bravo.
      ball("#e7e5e4", 0.12, 0.14, 0.09, { p: [-0.45, 0.62, 0] }),
      ball("#e7e5e4", 0.12, 0.14, 0.09, { p: [0.45, 0.62, 0] }),
      ball("#f5f5f4", 0.44, 0.46, 0.42, { p: [0, 0.64, 0] }, { jitter: 0.02 }),
      box("#dc2626", 0.13, 0.42, 0.05, { p: [-0.17, 0.84, 0.37], r: [0.55, 0, 0.16] }, { outline: 0.008 }),
      box("#dc2626", 0.13, 0.3, 0.05, { p: [-0.26, 0.58, 0.37], r: [0, 0, 0.08] }, { outline: 0.008 }),
      cone("#44403c", 0.27, 0.48, { p: [0, 0.3, 0.22], r: [Math.PI - 0.2, 0, 0], s: [1, 1, 0.58] }),
      box("#44403c", 0.26, 0.07, 0.05, { p: [0, 0.48, 0.42] }, { outline: 0.008 }),
      box("#111827", 0.2, 0.05, 0.03, { p: [-0.17, 0.78, 0.42], r: [0, 0, -0.45] }, { outline: 0 }),
      box("#111827", 0.2, 0.05, 0.03, { p: [0.17, 0.78, 0.42], r: [0, 0, 0.45] }, { outline: 0 }),
      ball("#111827", 0.045, 0.055, 0.03, { p: [-0.16, 0.69, 0.42] }, { outline: 0 }),
      ball("#111827", 0.045, 0.055, 0.03, { p: [0.16, 0.69, 0.42] }, { outline: 0 }),
      ...sparkles("#fb923c", 0.9, 0.5),
    ],
  }),

  mario: () => ({
    dist: 4.85,
    root: bob(0.09, 5.2, 0.05),
    parts: [
      ...heroParts({ skin: "#ffd9b3", top: "#dc2626", bottom: "#1d4ed8", shoe: "#7c2d12", blush: true }),
      // Macacão azul por cima da camisa vermelha.
      box("#1d4ed8", 0.56, 0.62, 0.08, { p: [0, -0.42, 0.38] }, { outline: 0.012 }),
      box("#1d4ed8", 0.14, 0.4, 0.07, { p: [-0.2, -0.02, 0.38] }, { outline: 0.01 }),
      box("#1d4ed8", 0.14, 0.4, 0.07, { p: [0.2, -0.02, 0.38] }, { outline: 0.01 }),
      ball("#facc15", 0.06, 0.06, 0.04, { p: [-0.2, -0.16, 0.44] }, { outline: 0.01 }),
      ball("#facc15", 0.06, 0.06, 0.04, { p: [0.2, -0.16, 0.44] }, { outline: 0.01 }),
      ball("#f2c9a0", 0.11, 0.09, 0.09, { p: [0, 0.48, 0.44] }, { outline: 0.012 }),
      box("#4a2c14", 0.36, 0.09, 0.06, { p: [0, 0.38, 0.43], r: [0, 0, 0.06] }, { outline: 0.01 }),
      ball("#6b3410", 0.13, 0.2, 0.1, { p: [-0.42, 0.62, 0.05] }),
      ball("#6b3410", 0.13, 0.2, 0.1, { p: [0.42, 0.62, 0.05] }),
      // Boné vermelho com círculo branco.
      ball("#dc2626", 0.47, 0.3, 0.44, { p: [0, 0.84, -0.03] }),
      cyl("#dc2626", 0.34, 0.38, 0.07, { p: [0, 0.76, 0.42], r: [0.25, 0, 0], s: [1.15, 1, 0.75] }),
      ball("#ffffff", 0.13, 0.13, 0.05, { p: [0, 0.88, 0.4] }, { outline: 0.012 }),
      box("#dc2626", 0.05, 0.14, 0.03, { p: [-0.05, 0.88, 0.45] }, { outline: 0 }),
      box("#dc2626", 0.05, 0.14, 0.03, { p: [0.05, 0.88, 0.45] }, { outline: 0 }),
    ],
  }),

  sonic: () => ({
    dist: 4.95,
    root: (t) => ({
      p: [0, Math.abs(Math.sin(t * 7)) * 0.07, 0],
      r: [0.08, Math.sin(t * 0.9) * 0.3, Math.sin(t * 7) * 0.04],
    }),
    parts: [
      groundShadow(0.62, -1.14, 0.07, 7),
      // Espinhos azuis pra trás.
      cone("#1d4ed8", 0.2, 0.85, { p: [0, 0.78, -0.48], r: [1.25, 0, 0] }),
      cone("#2563eb", 0.18, 0.8, { p: [-0.34, 0.58, -0.42], r: [1.15, 0, 0.45] }),
      cone("#2563eb", 0.18, 0.8, { p: [0.34, 0.58, -0.42], r: [1.15, 0, -0.45] }),
      cone("#1d4ed8", 0.16, 0.7, { p: [-0.4, 0.3, -0.36], r: [1.35, 0, 0.7] }),
      cone("#1d4ed8", 0.16, 0.7, { p: [0.4, 0.3, -0.36], r: [1.35, 0, -0.7] }),
      cyl("#f2c9a0", 0.11, 0.12, 0.42, { p: [-0.18, -0.84, 0] }),
      cyl("#f2c9a0", 0.11, 0.12, 0.42, { p: [0.18, -0.84, 0] }),
      ball("#dc2626", 0.2, 0.12, 0.34, { p: [-0.18, -1.07, 0.1] }),
      ball("#dc2626", 0.2, 0.12, 0.34, { p: [0.18, -1.07, 0.1] }),
      box("#ffffff", 0.34, 0.07, 0.12, { p: [-0.18, -1.0, 0.2] }, { outline: 0.01 }),
      box("#ffffff", 0.34, 0.07, 0.12, { p: [0.18, -1.0, 0.2] }, { outline: 0.01 }),
      ball("#2563eb", 0.42, 0.44, 0.38, { p: [0, -0.34, 0] }),
      ball("#fde8c8", 0.28, 0.34, 0.18, { p: [0, -0.36, 0.24] }),
      armDown("#f2c9a0", "#ffffff", -1),
      armWave("#f2c9a0", "#ffffff", 1),
      cone("#2563eb", 0.13, 0.34, { p: [-0.3, 0.92, 0], r: [0, 0, 0.3] }),
      cone("#2563eb", 0.13, 0.34, { p: [0.3, 0.92, 0], r: [0, 0, -0.3] }),
      cone("#fda4af", 0.07, 0.2, { p: [-0.3, 0.9, 0.07], r: [0, 0, 0.3] }, { outline: 0.01 }),
      cone("#fda4af", 0.07, 0.2, { p: [0.3, 0.9, 0.07], r: [0, 0, -0.3] }, { outline: 0.01 }),
      ball("#2563eb", 0.46, 0.44, 0.42, { p: [0, 0.52, 0] }),
      ball("#fde8c8", 0.3, 0.2, 0.22, { p: [0, 0.38, 0.3] }),
      ball("#111827", 0.08, 0.06, 0.07, { p: [0, 0.48, 0.5] }, { outline: 0.01 }),
      ball("#ffffff", 0.15, 0.2, 0.07, { p: [-0.14, 0.62, 0.38] }, { outline: 0.01 }),
      ball("#ffffff", 0.15, 0.2, 0.07, { p: [0.14, 0.62, 0.38] }, { outline: 0.01 }),
      ball("#16a34a", 0.055, 0.09, 0.04, { p: [-0.13, 0.6, 0.45] }, { outline: 0 }),
      ball("#16a34a", 0.055, 0.09, 0.04, { p: [0.15, 0.6, 0.45] }, { outline: 0 }),
      // Anel dourado girando ao lado.
      makePart((b) => addTorus(b, "#facc15", 0.24, 0.07), { p: [0.78, 0.35, 0.15] }, {
        anim: (t) => ({ r: [0, t * 3.4, 0], p: [0, Math.sin(t * 3) * 0.08, 0] }),
      }),
    ],
  }),

  link: () => ({
    dist: 4.95,
    root: bob(0.055, 3.8, 0.045),
    parts: [
      ...heroParts({ skin: "#ffd9b3", top: "#16a34a", bottom: "#d6c7a8", shoe: "#7c2d12", hair: "#facc15", arms: "none", blush: true }),
      box("#92400e", 0.8, 0.13, 0.8, { p: [0, -0.62, 0] }, { outline: 0.015 }),
      ball("#fbbf24", 0.09, 0.09, 0.05, { p: [0, -0.62, 0.41] }, { outline: 0.01 }),
      cone("#ffd9b3", 0.09, 0.34, { p: [-0.56, 0.58, 0], r: [0, 0, 1.25] }),
      cone("#ffd9b3", 0.09, 0.34, { p: [0.56, 0.58, 0], r: [0, 0, -1.25] }),
      ball("#fde047", 0.13, 0.3, 0.12, { p: [-0.42, 0.5, 0.12] }),
      ball("#fde047", 0.13, 0.3, 0.12, { p: [0.42, 0.5, 0.12] }),
      // Gorro verde caído pra trás.
      ball("#16a34a", 0.47, 0.28, 0.44, { p: [0, 0.84, -0.03] }),
      cone("#15803d", 0.24, 0.85, { p: [0.12, 0.82, -0.5], r: [1.5, 0, -0.35] }, {
        anim: (t) => ({ r: [Math.sin(t * 3.8) * 0.1, 0, 0] }),
      }),
      // Escudo azul no braço esquerdo, espada no direito.
      makePart(
        (b) => {
          addCylinder(b, "#16a34a", 0.13, 0.15, 0.5, { p: [0, -0.24, 0] });
          addBox(b, "#cbd5e1", 0.56, 0.72, 0.07, { p: [-0.22, -0.42, 0.16], r: [0, 0.4, 0] });
          addBox(b, "#1d4ed8", 0.48, 0.64, 0.09, { p: [-0.22, -0.42, 0.18], r: [0, 0.4, 0] });
          addCone(b, "#facc15", 0.13, 0.3, { p: [-0.3, -0.3, 0.26], r: [0, 0.4, Math.PI], s: [1, 1, 0.4] });
        },
        { p: [-0.44, 0.06, 0], r: [0, 0, -0.25] },
        { anim: (t) => ({ r: [Math.sin(t * 3.8) * 0.08, 0, 0] }) },
      ),
      swordArm("#16a34a", "#ffd9b3", 1, "#bae6fd"),
    ],
  }),

  pikachu: () => ({
    dist: 4.85,
    root: bob(0.08, 5.6, 0.06),
    parts: [
      groundShadow(0.6, -1.14, 0.08, 5.6),
      // Rabo em raio.
      makePart(
        (b) => {
          addBox(b, "#92400e", 0.22, 0.16, 0.08, { p: [0.05, 0.02, 0], r: [0, 0, 0.5] });
          addBox(b, "#facc15", 0.2, 0.5, 0.08, { p: [0.24, 0.28, 0], r: [0, 0, -0.45] });
          addBox(b, "#facc15", 0.42, 0.2, 0.08, { p: [0.42, 0.52, 0], r: [0, 0, 0.25] });
          addBox(b, "#facc15", 0.2, 0.55, 0.08, { p: [0.58, 0.82, 0], r: [0, 0, -0.3] });
        },
        { p: [0.36, -0.72, -0.28] },
        { anim: (t) => ({ r: [0, Math.sin(t * 5.6) * 0.22, 0] }) },
      ),
      ball("#fde047", 0.46, 0.5, 0.42, { p: [0, -0.42, 0] }),
      ball("#fef9c3", 0.3, 0.36, 0.2, { p: [0, -0.48, 0.26] }),
      ball("#facc15", 0.2, 0.1, 0.3, { p: [-0.26, -1.06, 0.18] }),
      ball("#facc15", 0.2, 0.1, 0.3, { p: [0.26, -1.06, 0.18] }),
      ...([1, -1] as const).map((side) =>
        makePart(
          (b) => addSphere(b, "#fde047", { p: [side * 0.1, -0.12, 0.06], s: [0.13, 0.24, 0.12] }),
          { p: [side * 0.42, -0.28, 0.1], r: [0, 0, side * 0.55] },
          { anim: (t) => ({ r: [0, 0, side * Math.sin(t * 5.6 + side) * 0.3] }) },
        ),
      ),
      // Orelhas longas de ponta preta.
      ...([1, -1] as const).map((side) =>
        makePart(
          (b) => {
            addCone(b, "#fde047", 0.15, 0.78, { p: [side * 0.14, 0.32, 0], r: [0, 0, side * -0.42] });
            addCone(b, "#111827", 0.095, 0.34, { p: [side * 0.3, 0.66, 0], r: [0, 0, side * -0.42] });
          },
          { p: [side * 0.3, 0.62, 0] },
          { anim: (t) => ({ r: [0, 0, side * Math.sin(t * 5.6 + 0.5) * 0.12] }) },
        ),
      ),
      ball("#fde047", 0.48, 0.45, 0.43, { p: [0, 0.42, 0] }),
      ball("#ef4444", 0.13, 0.13, 0.06, { p: [-0.38, 0.32, 0.34] }, { outline: 0.012 }),
      ball("#ef4444", 0.13, 0.13, 0.06, { p: [0.38, 0.32, 0.34] }, { outline: 0.012 }),
      ...eyes(0.19, 0.54, 0.4, 0.06),
      ball("#111827", 0.035, 0.03, 0.03, { p: [0, 0.44, 0.45] }, { outline: 0 }),
      box("#92400e", 0.16, 0.04, 0.03, { p: [0, 0.34, 0.44], r: [0, 0, 0.12] }, { outline: 0 }),
      ...sparkles("#fde047", 0.88, 0.55),
    ],
  }),

  kirby: () => ({
    dist: 4.8,
    root: floaty(0.1, 2.6),
    parts: [
      groundShadow(0.58, -1.14, 0.1, 2.6),
      ball("#e11d48", 0.24, 0.13, 0.34, { p: [-0.34, -0.92, 0.12] }),
      ball("#e11d48", 0.24, 0.13, 0.34, { p: [0.34, -0.92, 0.12] }),
      ...([1, -1] as const).map((side) =>
        makePart(
          (b) => addSphere(b, "#f9a8d4", { p: [side * 0.12, 0.08, 0], s: [0.16, 0.26, 0.15] }),
          { p: [side * 0.52, -0.05, 0], r: [0, 0, side * 0.7] },
          { anim: (t) => ({ r: [0, 0, side * Math.sin(t * 4.4 + side) * 0.35] }) },
        ),
      ),
      ball("#fbcfe8", 0.58, 0.56, 0.52, { p: [0, -0.12, 0] }, { jitter: 0.02 }),
      ball("#1e3a8a", 0.07, 0.14, 0.045, { p: [-0.19, 0.02, 0.5] }, { outline: 0 }),
      ball("#1e3a8a", 0.07, 0.14, 0.045, { p: [0.19, 0.02, 0.5] }, { outline: 0 }),
      ball("#ffffff", 0.035, 0.06, 0.025, { p: [-0.19, 0.09, 0.54] }, { outline: 0, flat: true }),
      ball("#ffffff", 0.035, 0.06, 0.025, { p: [0.19, 0.09, 0.54] }, { outline: 0, flat: true }),
      ball("#9d174d", 0.09, 0.11, 0.05, { p: [0, -0.22, 0.5] }, { outline: 0.01 }),
      ball("#fb7185", 0.11, 0.07, 0.04, { p: [-0.38, -0.14, 0.44] }, { outline: 0 }),
      ball("#fb7185", 0.11, 0.07, 0.04, { p: [0.38, -0.14, 0.44] }, { outline: 0 }),
      ...sparkles("#f9a8d4", 0.85, 0.45),
    ],
  }),

  megaman: () => ({
    dist: 4.9,
    root: bob(0.06, 4.4, 0.045),
    parts: [
      ...heroParts({ skin: "#ffd9b3", top: "#2563eb", bottom: "#1d4ed8", shoe: "#38bdf8", arms: "none" }),
      ball("#7dd3fc", 0.3, 0.34, 0.16, { p: [0, -0.34, 0.32] }),
      armDown("#2563eb", "#38bdf8", -1),
      // Canhão no braço direito.
      makePart(
        (b) => {
          addCylinder(b, "#2563eb", 0.15, 0.17, 0.44, { p: [0.06, -0.2, 0], r: [0, 0, -0.3] });
          addCylinder(b, "#38bdf8", 0.2, 0.23, 0.5, { p: [0.24, -0.52, 0.05], r: [0, 0, -0.9] });
          addCylinder(b, "#0c4a6e", 0.13, 0.13, 0.08, { p: [0.46, -0.68, 0.05], r: [0, 0, -0.9] });
          addSphere(b, "#bae6fd", { p: [0.5, -0.7, 0.05], s: [0.09, 0.09, 0.09] });
        },
        { p: [0.44, 0.08, 0] },
        { anim: (t) => ({ r: [Math.sin(t * 4.4) * 0.1, 0, 0] }) },
      ),
      // Capacete azul com faixa clara.
      ball("#2563eb", 0.48, 0.42, 0.45, { p: [0, 0.66, -0.06] }),
      box("#7dd3fc", 0.2, 0.34, 0.08, { p: [0, 0.78, 0.36], r: [0.3, 0, 0] }, { outline: 0.012 }),
      cyl("#38bdf8", 0.13, 0.13, 0.08, { p: [-0.46, 0.56, 0], r: [0, 0, Math.PI / 2] }),
      cyl("#38bdf8", 0.13, 0.13, 0.08, { p: [0.46, 0.56, 0], r: [0, 0, Math.PI / 2] }),
    ],
  }),

  samus: () => ({
    dist: 4.95,
    root: bob(0.05, 3.6, 0.04),
    parts: [
      groundShadow(0.62, -1.14, 0.05, 3.6),
      ...legs("#b91c1c", "#7f1d1d"),
      torso("#ea580c"),
      ball("#facc15", 0.34, 0.36, 0.2, { p: [0, -0.26, 0.24] }),
      ball("#ea580c", 0.24, 0.24, 0.24, { p: [-0.5, 0.16, 0] }),
      ball("#ea580c", 0.24, 0.24, 0.24, { p: [0.5, 0.16, 0] }),
      armDown("#ea580c", "#facc15", -1),
      makePart(
        (b) => {
          addCylinder(b, "#ea580c", 0.15, 0.17, 0.46, { p: [0.06, -0.22, 0], r: [0, 0, -0.3] });
          addCylinder(b, "#16a34a", 0.19, 0.22, 0.52, { p: [0.26, -0.54, 0.05], r: [0, 0, -0.9] });
          addSphere(b, "#bbf7d0", { p: [0.5, -0.7, 0.05], s: [0.1, 0.1, 0.1] });
        },
        { p: [0.5, 0.1, 0] },
        { anim: (t) => ({ r: [Math.sin(t * 3.6) * 0.1, 0, 0] }) },
      ),
      ball("#ea580c", 0.47, 0.46, 0.44, { p: [0, 0.54, 0] }, { jitter: 0.03 }),
      box("#14532d", 0.52, 0.2, 0.08, { p: [0, 0.6, 0.38] }, { outline: 0.012 }),
      box("#4ade80", 0.44, 0.11, 0.04, { p: [0, 0.6, 0.43] }, { outline: 0, flat: true }),
      box("#facc15", 0.14, 0.3, 0.06, { p: [0, 0.9, 0.3], r: [0.4, 0, 0] }, { outline: 0.01 }),
    ],
  }),

  crash: () => ({
    dist: 4.95,
    root: bob(0.09, 6, 0.07),
    parts: [
      ...heroParts({ skin: "#f97316", top: "#f97316", bottom: "#2563eb", shoe: "#dc2626", arms: "down" }),
      ball("#fde8c8", 0.3, 0.34, 0.18, { p: [0, -0.36, 0.28] }),
      cone("#f97316", 0.13, 0.4, { p: [-0.38, 0.88, 0], r: [0, 0, 0.4] }),
      cone("#f97316", 0.13, 0.4, { p: [0.38, 0.88, 0], r: [0, 0, -0.4] }),
      cone("#dc2626", 0.1, 0.42, { p: [0, 1.02, 0], r: [0, 0, 0.15] }),
      cone("#ea580c", 0.09, 0.34, { p: [-0.16, 0.96, 0], r: [0, 0, 0.5] }),
      cone("#ea580c", 0.09, 0.34, { p: [0.16, 0.96, 0], r: [0, 0, -0.5] }),
      ball("#fde8c8", 0.3, 0.2, 0.22, { p: [0, 0.38, 0.3] }),
      ball("#dc2626", 0.09, 0.08, 0.08, { p: [0, 0.5, 0.5] }, { outline: 0.01 }),
      box("#ffffff", 0.34, 0.13, 0.05, { p: [0, 0.28, 0.47] }, { outline: 0.015 }),
      ball("#16a34a", 0.055, 0.08, 0.04, { p: [-0.16, 0.62, 0.42] }, { outline: 0 }),
      ball("#16a34a", 0.055, 0.08, 0.04, { p: [0.16, 0.62, 0.42] }, { outline: 0 }),
    ],
  }),

  spyro: () => ({
    dist: 5.0,
    root: floaty(0.08, 3),
    parts: [
      groundShadow(0.62, -1.14, 0.08, 3),
      makePart(
        (b) => {
          addCylinder(b, "#7c3aed", 0.07, 0.12, 0.6, { p: [0.2, 0.1, -0.1], r: [0.5, 0, -0.9] });
          addCone(b, "#f59e0b", 0.1, 0.24, { p: [0.48, 0.3, -0.2], r: [0, 0, -1.2] });
        },
        { p: [0.34, -0.66, -0.3] },
        { anim: (t) => ({ r: [0, Math.sin(t * 4) * 0.4, 0] }) },
      ),
      ...([1, -1] as const).map((side) =>
        makePart(
          (b) => {
            addBox(b, "#f59e0b", 0.62, 0.34, 0.06, { p: [side * 0.34, 0.16, -0.08], r: [0, side * -0.35, side * 0.5] });
            addBox(b, "#fbbf24", 0.5, 0.26, 0.06, { p: [side * 0.38, -0.04, -0.04], r: [0, side * -0.3, side * 0.15] });
          },
          { p: [side * 0.3, -0.1, -0.18] },
          { anim: (t) => ({ r: [0, 0, side * Math.sin(t * 6.5) * 0.45] }) },
        ),
      ),
      ball("#8b5cf6", 0.44, 0.46, 0.4, { p: [0, -0.44, 0] }),
      ball("#fde8c8", 0.28, 0.36, 0.18, { p: [0, -0.48, 0.26] }),
      ball("#7c3aed", 0.19, 0.11, 0.3, { p: [-0.26, -1.04, 0.16] }),
      ball("#7c3aed", 0.19, 0.11, 0.3, { p: [0.26, -1.04, 0.16] }),
      cone("#f59e0b", 0.11, 0.44, { p: [-0.3, 0.92, -0.08], r: [0.5, 0, 0.45] }),
      cone("#f59e0b", 0.11, 0.44, { p: [0.3, 0.92, -0.08], r: [0.5, 0, -0.45] }),
      ball("#8b5cf6", 0.46, 0.43, 0.42, { p: [0, 0.44, 0] }),
      ball("#a78bfa", 0.3, 0.2, 0.24, { p: [0, 0.3, 0.3] }),
      ball("#7c3aed", 0.07, 0.06, 0.06, { p: [-0.1, 0.38, 0.52] }, { outline: 0.01 }),
      ball("#7c3aed", 0.07, 0.06, 0.06, { p: [0.1, 0.38, 0.52] }, { outline: 0.01 }),
      cone("#ffffff", 0.045, 0.12, { p: [-0.12, 0.18, 0.48], r: [Math.PI, 0, 0] }, { outline: 0.01 }),
      cone("#ffffff", 0.045, 0.12, { p: [0.12, 0.18, 0.48], r: [Math.PI, 0, 0] }, { outline: 0.01 }),
      ...eyes(0.18, 0.56, 0.4, 0.055),
      ...cheeks(0.34, 0.38, 0.36, 0.07),
    ],
  }),

  pacman: () => ({
    dist: 4.85,
    root: (t) => ({
      p: [Math.sin(t * 2.2) * 0.08, Math.abs(Math.sin(t * 5)) * 0.05, 0],
      r: [0, Math.sin(t * 2.2) * 0.35, 0],
    }),
    parts: [
      groundShadow(0.6, -1.14, 0.05, 5),
      ball("#facc15", 0.62, 0.6, 0.56, { p: [0, -0.1, 0] }, { jitter: 0.02 }),
      // Boca aberta (cunha escura na frente) abrindo e fechando.
      makePart(
        (b) => addCone(b, "#422006", 0.34, 0.62, { p: [0.2, 0, 0.28], r: [0, 0, -Math.PI / 2], s: [1, 1, 0.72] }),
        { p: [0.18, -0.1, 0.18] },
        { anim: (t) => ({ s: [1, 0.55 + Math.abs(Math.sin(t * 6)) * 0.65, 1] }) },
      ),
      ball("#111827", 0.06, 0.09, 0.045, { p: [-0.18, 0.28, 0.52] }, { outline: 0 }),
      ball("#ffffff", 0.028, 0.04, 0.025, { p: [-0.16, 0.33, 0.56] }, { outline: 0, flat: true }),
      ...[0, 1, 2].map((i) =>
        ball("#fef3c7", 0.07, 0.07, 0.07, { p: [0.82 + i * 0.02, -0.1, 0.3 - i * 0.05] }, {
          outline: 0.01,
          flat: true,
          anim: (t) => ({ p: [Math.sin(t * 5 + i * 1.4) * 0.05 - i * 0.16, 0, 0], s: [1, 1, 1] }),
        }),
      ),
    ],
  }),

  creeper: () => ({
    dist: 4.9,
    root: bob(0.045, 3.2, 0.035),
    parts: [
      groundShadow(0.58, -1.14, 0.045, 3.2),
      box("#16a34a", 0.22, 0.34, 0.3, { p: [-0.2, -0.98, 0.14] }, { jitter: 0.08 }),
      box("#15803d", 0.22, 0.34, 0.3, { p: [0.2, -0.98, 0.14] }, { jitter: 0.08 }),
      box("#15803d", 0.22, 0.34, 0.3, { p: [-0.2, -0.98, -0.2] }, { jitter: 0.08 }),
      box("#16a34a", 0.22, 0.34, 0.3, { p: [0.2, -0.98, -0.2] }, { jitter: 0.08 }),
      box("#22c55e", 0.56, 0.78, 0.36, { p: [0, -0.44, 0] }, { jitter: 0.09 }),
      box("#4ade80", 0.78, 0.78, 0.78, { p: [0, 0.42, 0] }, { jitter: 0.09 }),
      box("#052e16", 0.17, 0.17, 0.05, { p: [-0.19, 0.56, 0.4] }, { outline: 0 }),
      box("#052e16", 0.17, 0.17, 0.05, { p: [0.19, 0.56, 0.4] }, { outline: 0 }),
      box("#052e16", 0.17, 0.24, 0.05, { p: [0, 0.34, 0.4] }, { outline: 0 }),
      box("#052e16", 0.15, 0.26, 0.05, { p: [-0.16, 0.14, 0.4] }, { outline: 0 }),
      box("#052e16", 0.15, 0.26, 0.05, { p: [0.16, 0.14, 0.4] }, { outline: 0 }),
    ],
  }),

  ryu: () => ({
    dist: 4.9,
    root: bob(0.06, 4.6, 0.04),
    parts: [
      ...heroParts({ skin: "#f2c9a0", top: "#f8fafc", bottom: "#f1f5f9", shoe: "#f2c9a0", hair: "#111827", arms: "none" }),
      box("#111827", 0.8, 0.14, 0.8, { p: [0, -0.62, 0] }, { outline: 0.015 }),
      box("#e2e8f0", 0.16, 0.5, 0.06, { p: [-0.14, -0.24, 0.4], r: [0, 0, 0.35] }, { outline: 0.01 }),
      box("#e2e8f0", 0.16, 0.5, 0.06, { p: [0.14, -0.24, 0.4], r: [0, 0, -0.35] }, { outline: 0.01 }),
      // Punhos de luta e faixa vermelha voando.
      ...([1, -1] as const).map((side) =>
        makePart(
          (b) => {
            addCylinder(b, "#f8fafc", 0.16, 0.14, 0.44, { p: [side * 0.08, -0.18, 0.08], r: [0.7, 0, side * 0.4] });
            addSphere(b, "#f2c9a0", { p: [side * 0.2, -0.34, 0.34], s: [0.17, 0.17, 0.17] });
            addBox(b, "#dc2626", 0.2, 0.12, 0.2, { p: [side * 0.16, -0.3, 0.26] });
          },
          { p: [side * 0.44, 0.08, 0] },
          { anim: (t) => ({ p: [0, Math.sin(t * 4.6 + side * 1.7) * 0.07, Math.max(0, Math.sin(t * 2.3 + side)) * 0.12] }) },
        ),
      ),
      cyl("#dc2626", 0.47, 0.47, 0.16, { p: [0, 0.76, 0] }, {}, 10),
      box("#dc2626", 0.12, 0.5, 0.05, { p: [0.52, 0.55, -0.1], r: [0.3, 0, -0.35] }, {
        outline: 0.01,
        anim: (t) => ({ r: [Math.sin(t * 4.6) * 0.18, 0, Math.sin(t * 3.4) * 0.12] }),
      }),
      box("#b91c1c", 0.12, 0.42, 0.05, { p: [0.58, 0.48, -0.18], r: [0.5, 0, -0.55] }, {
        outline: 0.01,
        anim: (t) => ({ r: [Math.sin(t * 4.6 + 0.7) * 0.2, 0, 0] }),
      }),
      box("#111827", 0.18, 0.045, 0.03, { p: [-0.17, 0.66, 0.42], r: [0, 0, -0.35] }, { outline: 0 }),
      box("#111827", 0.18, 0.045, 0.03, { p: [0.17, 0.66, 0.42], r: [0, 0, 0.35] }, { outline: 0 }),
    ],
  }),

  scorpion: () => ({
    dist: 4.95,
    root: bob(0.055, 3.8, 0.04),
    parts: [
      ...heroParts({ skin: "#f2c9a0", top: "#111827", bottom: "#111827", shoe: "#030712", arms: "down" }),
      box("#facc15", 0.6, 0.68, 0.08, { p: [0, -0.34, 0.38] }, { outline: 0.012 }),
      box("#111827", 0.18, 0.6, 0.09, { p: [0, -0.34, 0.39] }, { outline: 0.01 }),
      // Capuz e máscara amarela, olhos brancos.
      ball("#111827", 0.48, 0.47, 0.45, { p: [0, 0.56, -0.04] }),
      ball("#facc15", 0.4, 0.34, 0.2, { p: [0, 0.42, 0.28] }),
      box("#111827", 0.56, 0.18, 0.08, { p: [0, 0.66, 0.38] }, { outline: 0.01 }),
      ball("#ffffff", 0.055, 0.045, 0.03, { p: [-0.16, 0.66, 0.44] }, { outline: 0, flat: true }),
      ball("#ffffff", 0.055, 0.045, 0.03, { p: [0.16, 0.66, 0.44] }, { outline: 0, flat: true }),
      // Kunai com corrente na mão.
      makePart(
        (b) => {
          addCylinder(b, "#57534e", 0.035, 0.035, 0.5, { p: [0.18, -0.2, 0.1], r: [0.4, 0, -0.7] });
          addCone(b, "#d6d3d1", 0.09, 0.34, { p: [0.42, -0.36, 0.2], r: [0.4, 0, -2.2], s: [1, 1, 0.45] });
          addTorus(b, "#78716c", 0.11, 0.03, { p: [0.02, -0.02, 0.02] }, 9, 5);
        },
        { p: [0.62, -0.42, 0.18] },
        { anim: (t) => ({ r: [0, 0, Math.sin(t * 3.8) * 0.22] }) },
      ),
      ...sparkles("#fb923c", 0.88, 0.45),
    ],
  }),

  geralt: () => ({
    dist: 4.95,
    root: bob(0.045, 3, 0.035),
    parts: [
      ...heroParts({ skin: "#f2c9a0", top: "#44403c", bottom: "#292524", shoe: "#1c1917", hair: "#e7e5e4" }),
      // Espada nas costas e cabelo/barba brancos.
      box("#a8a29e", 0.09, 0.95, 0.04, { p: [0.3, 0.42, -0.42], r: [0, 0, -0.5] }, { outline: 0.012 }),
      box("#92400e", 0.07, 0.3, 0.07, { p: [0.52, 0.82, -0.42], r: [0, 0, -0.5] }, { outline: 0.01 }),
      ball("#e7e5e4", 0.14, 0.42, 0.14, { p: [-0.44, 0.42, -0.02] }),
      ball("#e7e5e4", 0.14, 0.42, 0.14, { p: [0.44, 0.42, -0.02] }),
      cone("#d6d3d1", 0.26, 0.44, { p: [0, 0.3, 0.26], r: [Math.PI - 0.2, 0, 0], s: [1, 1, 0.7] }),
      box("#78716c", 0.5, 0.1, 0.06, { p: [0, -0.3, 0.41], r: [0, 0, 0.5] }, { outline: 0.01 }),
      ball("#d6d3d1", 0.09, 0.11, 0.05, { p: [0, -0.12, 0.43] }, { outline: 0.01 }),
      ball("#f59e0b", 0.04, 0.055, 0.03, { p: [-0.17, 0.56, 0.42] }, { outline: 0 }),
      ball("#f59e0b", 0.04, 0.055, 0.03, { p: [0.17, 0.56, 0.42] }, { outline: 0 }),
    ],
  }),

  lara: () => ({
    dist: 4.9,
    root: bob(0.06, 4.2, 0.045),
    parts: [
      ...heroParts({ skin: "#f2c9a0", top: "#0f766e", bottom: "#f2c9a0", shoe: "#7c2d12", hair: "#4a2c14", arms: "none", blush: true }),
      cyl("#78716c", 0.44, 0.5, 0.34, { p: [0, -0.66, 0] }, {}, 10),
      box("#92400e", 0.82, 0.12, 0.82, { p: [0, -0.52, 0] }, { outline: 0.012 }),
      gunArm("#0f766e", "#f2c9a0", -1),
      gunArm("#0f766e", "#f2c9a0", 1),
      // Rabo de cavalo balançando.
      makePart(
        (b) => {
          addSphere(b, "#4a2c14", { p: [0.05, -0.2, -0.08], s: [0.16, 0.34, 0.16] });
          addSphere(b, "#5b3413", { p: [0.12, -0.52, -0.14], s: [0.13, 0.26, 0.13] });
        },
        { p: [0, 0.92, -0.34] },
        { anim: (t) => ({ r: [Math.sin(t * 4.2) * 0.16, 0, Math.sin(t * 3.1) * 0.12] }) },
      ),
      ball("#4a2c14", 0.14, 0.3, 0.12, { p: [-0.42, 0.52, 0.08] }),
      ball("#4a2c14", 0.14, 0.3, 0.12, { p: [0.42, 0.52, 0.08] }),
    ],
  }),

  chief: () => ({
    dist: 4.95,
    root: bob(0.045, 3.2, 0.035),
    parts: [
      groundShadow(0.64, -1.14, 0.045, 3.2),
      ...legs("#365314", "#1a2e05"),
      torso("#4d7c0f"),
      ball("#65a30d", 0.36, 0.38, 0.22, { p: [0, -0.28, 0.22] }),
      ball("#4d7c0f", 0.25, 0.25, 0.25, { p: [-0.52, 0.14, 0] }),
      ball("#4d7c0f", 0.25, 0.25, 0.25, { p: [0.52, 0.14, 0] }),
      armDown("#4d7c0f", "#365314", -1),
      gunArm("#4d7c0f", "#365314", 1, "#1f2937"),
      ball("#4d7c0f", 0.47, 0.46, 0.44, { p: [0, 0.54, 0] }, { jitter: 0.03 }),
      box("#365314", 0.56, 0.24, 0.1, { p: [0, 0.62, 0.36] }, { outline: 0.012 }),
      box("#f59e0b", 0.48, 0.15, 0.05, { p: [0, 0.62, 0.42] }, { outline: 0.01, flat: true }),
      box("#365314", 0.3, 0.12, 0.08, { p: [0, 0.34, 0.4] }, { outline: 0.01 }),
    ],
  }),

  dante: () => ({
    dist: 4.95,
    root: bob(0.055, 3.8, 0.04),
    parts: [
      ...heroParts({ skin: "#ffd9b3", top: "#991b1b", bottom: "#111827", shoe: "#030712", hair: "#e7e5e4", arms: "none" }),
      // Sobretudo vermelho aberto e espada nas costas.
      box("#b91c1c", 0.24, 0.95, 0.07, { p: [-0.34, -0.5, 0.3], r: [0.1, 0, 0.14] }, { outline: 0.012 }),
      box("#b91c1c", 0.24, 0.95, 0.07, { p: [0.34, -0.5, 0.3], r: [0.1, 0, -0.14] }, { outline: 0.012 }),
      box("#a8a29e", 0.11, 1.0, 0.04, { p: [-0.3, 0.46, -0.42], r: [0, 0, 0.48] }, { outline: 0.012 }),
      gunArm("#991b1b", "#ffd9b3", -1, "#d6d3d1"),
      gunArm("#991b1b", "#ffd9b3", 1, "#111827"),
      ball("#e7e5e4", 0.15, 0.34, 0.13, { p: [-0.43, 0.5, 0.08] }),
      ball("#e7e5e4", 0.15, 0.34, 0.13, { p: [0.43, 0.5, 0.08] }),
      cone("#f5f5f4", 0.12, 0.34, { p: [-0.12, 0.78, 0.34], r: [0.7, 0, 0.3] }),
      cone("#f5f5f4", 0.12, 0.36, { p: [0.14, 0.76, 0.34], r: [0.7, 0, -0.35] }),
    ],
  }),

  slime: () => ({
    dist: 4.8,
    root: (t) => ({
      p: [0, Math.abs(Math.sin(t * 4.8)) * 0.09, 0],
      r: [0, Math.sin(t * 0.9) * 0.32, 0],
      s: [1 + Math.sin(t * 4.8) * 0.06, 1 - Math.sin(t * 4.8) * 0.07, 1],
    }),
    parts: [
      groundShadow(0.6, -1.14, 0.09, 4.8),
      cone("#38bdf8", 0.58, 1.15, { p: [0, -0.42, 0] }, { jitter: 0.03 }, 11),
      ball("#7dd3fc", 0.3, 0.22, 0.2, { p: [0, -0.62, 0.34] }),
      cone("#38bdf8", 0.09, 0.34, { p: [0, 0.28, 0], r: [0, 0, 0.25] }),
      ...eyes(0.19, -0.38, 0.44, 0.06),
      box("#075985", 0.24, 0.05, 0.04, { p: [0, -0.58, 0.48], r: [0, 0, 0.08] }, { outline: 0 }),
      ...cheeks(0.36, -0.52, 0.38, 0.08),
      ...sparkles("#bae6fd", 0.85, 0.35),
    ],
  }),

  ghost: () => ({
    dist: 4.8,
    root: floaty(0.11, 2.2),
    parts: [
      groundShadow(0.55, -1.14, 0.11, 2.2),
      ...([1, -1] as const).map((side) =>
        makePart(
          (b) => addSphere(b, "#e2e8f0", { p: [side * 0.12, 0.05, 0], s: [0.15, 0.24, 0.13] }),
          { p: [side * 0.46, 0.05, 0], r: [0, 0, side * 0.5] },
          { anim: (t) => ({ r: [0, 0, side * Math.sin(t * 3.4 + side) * 0.35] }) },
        ),
      ),
      cyl("#f1f5f9", 0.45, 0.52, 0.8, { p: [0, -0.42, 0] }, { jitter: 0.02 }, 10),
      ball("#f8fafc", 0.47, 0.5, 0.43, { p: [0, 0.28, 0] }),
      ...Array.from({ length: 6 }, (_, i) => {
        const a = (i / 6) * Math.PI * 2;
        return cone("#f1f5f9", 0.15, 0.32, {
          p: [Math.cos(a) * 0.4, -0.92, Math.sin(a) * 0.4],
          r: [Math.PI, 0, 0],
        }, {
          anim: (t) => ({ p: [0, Math.sin(t * 3.4 + i * 1.1) * 0.045, 0] }),
        });
      }),
      cone("#e2e8f0", 0.1, 0.26, { p: [0.08, 0.82, 0], r: [0, 0, -0.45] }),
      ball("#111827", 0.065, 0.1, 0.04, { p: [-0.17, 0.36, 0.4] }, { outline: 0 }),
      ball("#111827", 0.065, 0.1, 0.04, { p: [0.17, 0.36, 0.4] }, { outline: 0 }),
      ball("#ffffff", 0.025, 0.035, 0.02, { p: [-0.15, 0.41, 0.43] }, { outline: 0, flat: true }),
      ball("#ffffff", 0.025, 0.035, 0.02, { p: [0.19, 0.41, 0.43] }, { outline: 0, flat: true }),
      ball("#334155", 0.07, 0.09, 0.04, { p: [0, 0.14, 0.42] }, { outline: 0 }),
      ...cheeks(0.32, 0.2, 0.35),
      ...sparkles("#bae6fd", 0.8, 0.55),
    ],
  }),

  knight: () => ({
    dist: 4.95,
    root: bob(0.05, 3.4, 0.04),
    parts: [
      groundShadow(0.62, -1.14, 0.05, 3.4),
      ...legs("#64748b", "#475569"),
      torso("#94a3b8"),
      ball("#cbd5e1", 0.34, 0.38, 0.2, { p: [0, -0.28, 0.24] }),
      box("#fbbf24", 0.2, 0.26, 0.05, { p: [0, -0.3, 0.43] }, { outline: 0.012 }),
      box("#92400e", 0.8, 0.12, 0.8, { p: [0, -0.66, 0] }, { outline: 0.015 }),
      // Escudo no braço esquerdo.
      makePart(
        (b) => {
          addCylinder(b, "#64748b", 0.13, 0.15, 0.5, { p: [0, -0.24, 0] });
          addBox(b, "#fbbf24", 0.56, 0.72, 0.07, { p: [-0.22, -0.42, 0.16], r: [0, 0.4, 0] });
          addBox(b, "#b91c1c", 0.48, 0.64, 0.09, { p: [-0.22, -0.42, 0.18], r: [0, 0.4, 0] });
          addBox(b, "#f8fafc", 0.13, 0.5, 0.04, { p: [-0.3, -0.42, 0.26], r: [0, 0.4, 0] });
          addBox(b, "#f8fafc", 0.36, 0.13, 0.04, { p: [-0.3, -0.34, 0.26], r: [0, 0.4, 0] });
        },
        { p: [-0.44, 0.06, 0], r: [0, 0, -0.25] },
        { anim: (t) => ({ r: [Math.sin(t * 3.4) * 0.08, 0, 0] }) },
      ),
      // Braço direito erguendo a espada.
      makePart(
        (b) => {
          addCylinder(b, "#94a3b8", 0.15, 0.13, 0.52, { p: [0, 0.24, 0] });
          addSphere(b, "#cbd5e1", { p: [0, 0.56, 0], s: [0.15, 0.15, 0.15] });
          addCylinder(b, "#92400e", 0.045, 0.045, 0.22, { p: [0, 0.68, 0] });
          addBox(b, "#fbbf24", 0.3, 0.06, 0.09, { p: [0, 0.8, 0] });
          addBox(b, "#e2e8f0", 0.1, 0.62, 0.035, { p: [0, 1.14, 0] });
          addCone(b, "#f1f5f9", 0.07, 0.2, { p: [0, 1.54, 0], s: [1, 1, 0.35] });
        },
        { p: [0.44, 0.08, 0], r: [0, 0, -0.5] },
        { anim: (t) => ({ r: [0, 0, Math.sin(t * 3.4) * 0.22] }) },
      ),
      ball("#cbd5e1", 0.47, 0.49, 0.44, { p: [0, 0.52, 0] }, { jitter: 0.03 }),
      cyl("#94a3b8", 0.47, 0.48, 0.22, { p: [0, 0.24, 0] }, {}, 10),
      box("#111827", 0.52, 0.14, 0.07, { p: [0, 0.58, 0.4] }, { outline: 0.012 }),
      ...[-0.16, 0, 0.16].map((dx) =>
        box("#475569", 0.045, 0.12, 0.03, { p: [dx, 0.58, 0.44] }, { outline: 0 }),
      ),
      box("#94a3b8", 0.09, 0.24, 0.05, { p: [0, 0.4, 0.44] }, { outline: 0.01 }),
      ball("#fbbf24", 0.07, 0.07, 0.05, { p: [0, 0.82, 0.36] }, { outline: 0.01 }),
      // Penacho vermelho balançando.
      ...[0, 1, 2, 3].map((i) =>
        ball("#dc2626", 0.13, 0.2, 0.07, {
          p: [0, 1.02 - i * 0.05, 0.26 - i * 0.19],
          r: [0.5 + i * 0.25, 0, 0],
        }, {
          anim: (t) => ({ p: [Math.sin(t * 3.4 + i * 0.8) * 0.03, 0, 0] }),
        }),
      ),
    ],
  }),

  car: () => ({
    dist: 5.15,
    targetY: -0.35,
    root: (t) => ({
      p: [0, Math.abs(Math.sin(t * 6)) * 0.035, 0],
      r: [0, -0.58 + Math.sin(t * 0.9) * 0.3, Math.sin(t * 6) * 0.02],
    }),
    parts: [
      groundShadow(0.85, -1.16, 0.035, 6),
      box("#dc2626", 1.6, 0.44, 0.8, { p: [0, -0.6, 0] }, { jitter: 0.03 }),
      box("#b91c1c", 0.5, 0.3, 0.78, { p: [0.72, -0.52, 0], r: [0, 0, -0.18] }),
      box("#dc2626", 0.88, 0.42, 0.72, { p: [-0.08, -0.2, 0] }),
      box("#bae6fd", 0.7, 0.3, 0.74, { p: [-0.08, -0.18, 0] }, { outline: 0.015 }),
      box("#dc2626", 0.1, 0.44, 0.74, { p: [-0.08, -0.19, 0] }, { outline: 0.01 }),
      box("#fbbf24", 1.62, 0.1, 0.82, { p: [0, -0.72, 0] }, { outline: 0.012 }),
      box("#1f2937", 0.34, 0.07, 0.86, { p: [-0.88, -0.22, 0], r: [0, 0, 0.16] }),
      box("#1f2937", 0.08, 0.24, 0.1, { p: [-0.8, -0.38, -0.28] }),
      box("#1f2937", 0.08, 0.24, 0.1, { p: [-0.8, -0.38, 0.28] }),
      ball("#fde68a", 0.09, 0.09, 0.09, { p: [0.86, -0.52, -0.26] }, { outline: 0.012, flat: true }),
      ball("#fde68a", 0.09, 0.09, 0.09, { p: [0.86, -0.52, 0.26] }, { outline: 0.012, flat: true }),
      box("#111827", 0.06, 0.16, 0.4, { p: [0.88, -0.66, 0] }, { outline: 0.01 }),
      cyl("#9ca3af", 0.06, 0.06, 0.22, { p: [-0.88, -0.78, 0.24], r: [0, 0, Math.PI / 2] }),
      // Rodas girando (pneu + calota + raios na mesma peça).
      ...([0.52, -0.52] as const).flatMap((x) =>
        ([0.38, -0.38] as const).map((z) =>
          makePart(
            (b) => {
              addCylinder(b, "#111827", 0.25, 0.25, 0.17, { r: [Math.PI / 2, 0, 0] }, 10);
              addCylinder(b, "#e5e7eb", 0.12, 0.12, 0.19, { r: [Math.PI / 2, 0, 0] }, 8);
              addBox(b, "#6b7280", 0.4, 0.07, 0.2);
              addBox(b, "#6b7280", 0.07, 0.4, 0.2);
            },
            { p: [x, -0.92, z] },
            { anim: (t) => ({ r: [0, 0, -t * 7] }) },
          ),
        ),
      ),
      // Linhas de velocidade atrás.
      ...[0, 1, 2].map((i) =>
        box("#ffffff", 0.34, 0.045, 0.045, { p: [-1.25, -0.35 - i * 0.22, 0.2 - i * 0.18] }, {
          outline: 0,
          flat: true,
          alpha: 0.55,
          anim: (t) => ({ p: [Math.sin(t * 9 + i * 2.2) * 0.09, 0, 0] }),
        }),
      ),
    ],
  }),

  rocket: () => ({
    dist: 4.95,
    root: (t) => ({
      p: [0, Math.sin(t * 2.6) * 0.1, 0],
      r: [Math.sin(t * 1.7) * 0.05, Math.sin(t * 0.9) * 0.38, Math.sin(t * 2.1) * 0.08],
    }),
    parts: [
      groundShadow(0.55, -1.16, 0.1, 2.6),
      // Chama tremulando.
      makePart(
        (b) => {
          addCone(b, "#f97316", 0.24, 0.55, { p: [0, -0.26, 0], r: [Math.PI, 0, 0] });
          addCone(b, "#fde047", 0.14, 0.4, { p: [0, -0.18, 0], r: [Math.PI, 0, 0] });
        },
        { p: [0, -0.72, 0] },
        {
          outline: 0.015,
          anim: (t) => ({
            s: [1 + Math.sin(t * 17) * 0.14, 1 + Math.sin(t * 13) * 0.22, 1 + Math.cos(t * 15) * 0.14],
          }),
        },
      ),
      cone("#dc2626", 0.2, 0.55, { p: [-0.44, -0.52, 0], r: [0, 0, 0.55], s: [1, 1, 0.4] }),
      cone("#dc2626", 0.2, 0.55, { p: [0.44, -0.52, 0], r: [0, 0, -0.55], s: [1, 1, 0.4] }),
      cone("#b91c1c", 0.2, 0.55, { p: [0, -0.52, -0.42], r: [-0.55, 0, 0], s: [0.4, 1, 1] }),
      cyl("#f1f5f9", 0.34, 0.38, 1.0, { p: [0, -0.08, 0] }, { jitter: 0.03 }, 10),
      cyl("#dc2626", 0.385, 0.395, 0.16, { p: [0, -0.48, 0] }, {}, 10),
      cone("#dc2626", 0.34, 0.58, { p: [0, 0.7, 0] }, {}, 10),
      cyl("#64748b", 0.2, 0.2, 0.1, { p: [0, 0.16, 0.32], r: [Math.PI / 2, 0, 0] }),
      cyl("#38bdf8", 0.155, 0.155, 0.12, { p: [0, 0.16, 0.33], r: [Math.PI / 2, 0, 0] }, { outline: 0.012 }),
      ball("#e0f2fe", 0.055, 0.055, 0.03, { p: [-0.06, 0.23, 0.4] }, { outline: 0, flat: true }),
      ...eyes(0.13, -0.22, 0.35, 0.045),
      box("#334155", 0.16, 0.04, 0.03, { p: [0, -0.36, 0.38], r: [0, 0, 0.1] }, { outline: 0 }),
      ...sparkles("#bae6fd", 0.85, 0.6),
    ],
  }),

  gamepad: () => ({
    dist: 4.95,
    targetY: -0.15,
    root: (t) => ({
      p: [0, Math.abs(Math.sin(t * 4.6)) * 0.07, 0],
      r: [0, Math.sin(t * 0.9) * 0.34, Math.sin(t * 4.6) * 0.05],
      s: [1, 1 + Math.sin(t * 4.6) * 0.035, 1],
    }),
    parts: [
      groundShadow(0.7, -1.14, 0.07, 4.6),
      ball("#312e81", 0.17, 0.1, 0.24, { p: [-0.32, -1.06, 0.05] }, {
        anim: (t) => ({ p: [0, Math.max(0, Math.sin(t * 4.6)) * 0.06, 0] }),
      }),
      ball("#312e81", 0.17, 0.1, 0.24, { p: [0.32, -1.06, 0.05] }, {
        anim: (t) => ({ p: [0, Math.max(0, -Math.sin(t * 4.6)) * 0.06, 0] }),
      }),
      box("#6d28d9", 0.42, 0.72, 0.4, { p: [-0.68, -0.58, 0], r: [0, 0, 0.5] }),
      box("#6d28d9", 0.42, 0.72, 0.4, { p: [0.68, -0.58, 0], r: [0, 0, -0.5] }),
      box("#7c3aed", 1.42, 0.78, 0.44, { p: [0, -0.22, 0] }, { jitter: 0.03 }),
      box("#c4b5fd", 1.2, 0.12, 0.46, { p: [0, 0.14, 0] }, { outline: 0.015 }),
      // Direcional em cruz.
      box("#1e1b4b", 0.34, 0.12, 0.06, { p: [-0.45, -0.28, 0.24] }, { outline: 0.012 }),
      box("#1e1b4b", 0.12, 0.34, 0.06, { p: [-0.45, -0.28, 0.24] }, { outline: 0.012 }),
      // Botões coloridos.
      ball("#facc15", 0.075, 0.075, 0.05, { p: [0.48, -0.1, 0.24] }, { outline: 0.012 }),
      ball("#22d3ee", 0.075, 0.075, 0.05, { p: [0.63, -0.25, 0.24] }, { outline: 0.012 }),
      ball("#fb7185", 0.075, 0.075, 0.05, { p: [0.48, -0.4, 0.24] }, { outline: 0.012 }),
      ball("#a3e635", 0.075, 0.075, 0.05, { p: [0.33, -0.25, 0.24] }, { outline: 0.012 }),
      ball("#ffffff", 0.09, 0.1, 0.05, { p: [-0.12, -0.12, 0.23] }, { outline: 0.012 }),
      ball("#ffffff", 0.09, 0.1, 0.05, { p: [0.12, -0.12, 0.23] }, { outline: 0.012 }),
      ball("#111827", 0.045, 0.055, 0.03, { p: [-0.1, -0.13, 0.28] }, { outline: 0 }),
      ball("#111827", 0.045, 0.055, 0.03, { p: [0.14, -0.13, 0.28] }, { outline: 0 }),
      box("#ffffff", 0.18, 0.04, 0.03, { p: [0, -0.32, 0.24], r: [0, 0, 0.12] }, { outline: 0 }),
      ...cheeks(0.26, -0.26, 0.22, 0.065),
      ...sparkles("#f9a8d4", 0.92, 0.5),
    ],
  }),
  /* Samanosuke (Onimusha): samurai de armadura vermelha com katana e
   * a manopla dourada dos Oni — pedido do Lucas em 28/12/2026. */
  samanosuke: () =>
    heroModel(
      { skin: "#f2c9a0", top: "#991b1b", bottom: "#1f2937", shoe: "#111827", hair: "#111827", arms: "none" },
      [
        armDown("#1f2937", "#f2c9a0", -1),
        swordArm("#991b1b", "#f2c9a0", 1, "#e2e8f0"),
        // Ombreiras laranja-avermelhadas da armadura.
        box("#c2410c", 0.42, 0.3, 0.5, { p: [-0.52, 0.18, 0], r: [0, 0, 0.35] }),
        box("#c2410c", 0.42, 0.3, 0.5, { p: [0.52, 0.18, 0], r: [0, 0, -0.35] }),
        box("#ea580c", 0.4, 0.22, 0.48, { p: [-0.6, -0.05, 0], r: [0, 0, 0.3] }),
        box("#ea580c", 0.4, 0.22, 0.48, { p: [0.6, -0.05, 0], r: [0, 0, -0.3] }),
        // Peitoral com faixa dourada e cinto.
        box("#7f1d1d", 0.62, 0.55, 0.1, { p: [0, -0.22, 0.38] }, { outline: 0.012 }),
        box("#d4af37", 0.64, 0.13, 0.11, { p: [0, -0.02, 0.39] }, { outline: 0.012 }),
        box("#374151", 0.8, 0.14, 0.8, { p: [0, -0.62, 0] }, { outline: 0.015 }),
        // Manopla dourada dos Oni na mão esquerda, brilhando.
        ball("#d4af37", 0.2, 0.22, 0.2, { p: [-0.66, -0.52, 0.08] }),
        gem("#f59e0b", 0.09, 0.14, 0.09, { p: [-0.66, -0.42, 0.24] }, { outline: 0, flat: true }),
        // Topete/coque e mechas do Samanosuke.
        cone("#111827", 0.11, 0.34, { p: [0, 1.06, -0.12], r: [-0.5, 0, 0] }),
        box("#111827", 0.14, 0.44, 0.1, { p: [-0.4, 0.62, 0.3], r: [0, 0, 0.12] }),
        box("#111827", 0.14, 0.44, 0.1, { p: [0.4, 0.62, 0.3], r: [0, 0, -0.12] }),
        box("#111827", 0.2, 0.045, 0.03, { p: [-0.17, 0.7, 0.42], r: [0, 0, -0.35] }, { outline: 0 }),
        box("#111827", 0.2, 0.045, 0.03, { p: [0.17, 0.7, 0.42], r: [0, 0, 0.35] }, { outline: 0 }),
        ...sparkles("#f59e0b", 0.88, 0.4),
      ],
      (t) => ({
        p: [0, Math.abs(Math.sin(t * 3.2)) * 0.045, 0],
        r: [0.03, Math.sin(t * 0.9) * 0.3, Math.sin(t * 3.2) * 0.04],
      }),
    ),

  snake: () =>
    heroModel(
      { skin: "#f2c9a0", top: "#1f2937", bottom: "#111827", shoe: "#030712", hair: "#4a2c14", arms: "none" },
      [
        armDown("#1f2937", "#f2c9a0", -1),
        gunArm("#1f2937", "#f2c9a0", 1),
        box("#365314", 0.5, 0.4, 0.09, { p: [0, -0.26, 0.4] }, { outline: 0.012 }),
        // Bandana com as pontas balançando atrás.
        cyl("#64748b", 0.47, 0.47, 0.13, { p: [0, 0.82, 0] }, {}, 11),
        box("#64748b", 0.1, 0.42, 0.04, { p: [-0.42, 0.55, -0.28], r: [0.3, 0, 0.25] }, {
          anim: (t) => ({ r: [Math.sin(t * 3.4) * 0.18, 0, 0] }),
        }),
        box("#475569", 0.1, 0.36, 0.04, { p: [-0.3, 0.58, -0.36], r: [0.35, 0, 0.1] }, {
          anim: (t) => ({ r: [Math.sin(t * 3.4 + 1) * 0.18, 0, 0] }),
        }),
        ...longHair("#4a2c14"),
        cone("#4a2c14", 0.2, 0.3, { p: [0, 0.24, 0.3], r: [Math.PI - 0.25, 0, 0], s: [1, 1, 0.55] }),
      ],
    ),

  wander: () =>
    heroModel(
      { skin: "#f2c9a0", top: "#d6c7a8", bottom: "#78716c", shoe: "#57534e", hair: "#7c2d12", arms: "none" },
      [
        armDown("#d6c7a8", "#f2c9a0", -1),
        swordArm("#d6c7a8", "#f2c9a0", 1),
        box("#0f766e", 0.56, 0.5, 0.09, { p: [0, -0.28, 0.4] }, { outline: 0.012 }),
        box("#92400e", 0.78, 0.13, 0.78, { p: [0, -0.62, 0] }, { outline: 0.015 }),
        ...longHair("#7c2d12"),
        cyl("#f8fafc", 0.47, 0.47, 0.1, { p: [0, 0.84, 0] }, {}, 11),
        ...sparkles("#a7f3d0", 0.85, 0.5),
      ],
    ),

  sora: () =>
    heroModel(
      { skin: "#ffd9b3", top: "#1f2937", bottom: "#dc2626", shoe: "#facc15", arms: "none", blush: true },
      [
        armDown("#1f2937", "#ffd9b3", -1),
        // Keyblade dourada com os dentes da chave.
        makePart(
          (b) => {
            addCylinder(b, "#1f2937", 0.14, 0.12, 0.52, { p: [0, 0.24, 0] });
            addSphere(b, "#ffd9b3", { p: [0, 0.56, 0], s: [0.15, 0.15, 0.15] });
            addTorus(b, "#d4af37", 0.16, 0.045, { p: [0, 0.72, 0] }, 10, 6);
            addCylinder(b, "#c0c8d4", 0.05, 0.05, 0.85, { p: [0, 1.15, 0] });
            addBox(b, "#d4af37", 0.24, 0.1, 0.07, { p: [0.13, 1.5, 0] });
            addBox(b, "#d4af37", 0.1, 0.2, 0.07, { p: [0.2, 1.36, 0] });
            addSphere(b, "#38bdf8", { p: [-0.18, 0.5, 0.06], s: [0.07, 0.1, 0.07] });
          },
          { p: [0.44, 0.08, 0], r: [0, 0, -0.45] },
          { anim: (t) => ({ r: [0, 0, Math.sin(t * 3.6) * 0.22] }) },
        ),
        ...spikyHair("#6b3410", 0.55),
        ball("#c0c8d4", 0.09, 0.11, 0.05, { p: [0, -0.08, 0.44] }, { outline: 0.012 }),
      ],
      bob(0.08, 4.6, 0.05),
    ),

  cloud: () =>
    heroModel(
      { skin: "#ffd9b3", top: "#1f2937", bottom: "#111827", shoe: "#030712", arms: "none" },
      [
        armDown("#1f2937", "#ffd9b3", -1),
        // Espada larga gigante.
        makePart(
          (b) => {
            addCylinder(b, "#1f2937", 0.14, 0.12, 0.52, { p: [0, 0.24, 0] });
            addSphere(b, "#ffd9b3", { p: [0, 0.56, 0], s: [0.15, 0.15, 0.15] });
            addCylinder(b, "#92400e", 0.045, 0.045, 0.24, { p: [0, 0.68, 0] });
            addBox(b, "#9ca3af", 0.26, 0.95, 0.05, { p: [0, 1.28, 0] });
            addCone(b, "#d1d5db", 0.16, 0.3, { p: [0, 1.9, 0], s: [1, 1, 0.3] });
            addSphere(b, "#22c55e", { p: [0, 0.92, 0.05], s: [0.05, 0.05, 0.03] });
          },
          { p: [0.44, 0.08, 0], r: [0, 0, -0.4] },
          { anim: (t) => ({ r: [0, 0, Math.sin(t * 3) * 0.16] }) },
        ),
        ...spikyHair("#facc15", 0.52),
        ball("#6b7280", 0.24, 0.18, 0.24, { p: [-0.5, 0.16, 0] }),
        box("#6b7280", 0.5, 0.12, 0.09, { p: [0, -0.2, 0.4], r: [0, 0, 0.5] }, { outline: 0.012 }),
      ],
    ),

  crono: () =>
    heroModel(
      { skin: "#ffd9b3", top: "#0f766e", bottom: "#d6c7a8", shoe: "#92400e", arms: "none", blush: true },
      [
        armDown("#0f766e", "#ffd9b3", -1),
        swordArm("#0f766e", "#ffd9b3", 1),
        ...spikyHair("#dc2626", 0.6),
        cyl("#f8fafc", 0.47, 0.47, 0.11, { p: [0, 0.8, 0] }, {}, 11),
        box("#92400e", 0.78, 0.13, 0.78, { p: [0, -0.62, 0] }, { outline: 0.015 }),
      ],
      bob(0.08, 4.4, 0.05),
    ),

  alucard: () =>
    heroModel(
      { skin: "#f5f0e6", top: "#111827", bottom: "#1f2937", shoe: "#030712", hair: "#e7e5e4", arms: "none" },
      [
        capePart("#7f1d1d"),
        armDown("#111827", "#f5f0e6", -1),
        swordArm("#111827", "#f5f0e6", 1),
        ...longHair("#e7e5e4"),
        box("#d4af37", 0.4, 0.12, 0.09, { p: [0, -0.05, 0.42] }, { outline: 0.012 }),
        cone("#ffffff", 0.04, 0.12, { p: [-0.08, 0.26, 0.42], r: [Math.PI, 0, 0] }, { outline: 0.01 }),
        cone("#ffffff", 0.04, 0.12, { p: [0.08, 0.26, 0.42], r: [Math.PI, 0, 0] }, { outline: 0.01 }),
      ],
      floaty(0.06, 2.2),
    ),

  agumon: () => ({
    dist: 4.9,
    root: bob(0.07, 4.6, 0.05),
    parts: [
      groundShadow(0.62, -1.14, 0.07, 4.6),
      cone("#f97316", 0.16, 0.7, { p: [0.42, -0.62, -0.34], r: [0.7, 0, -0.9] }),
      ball("#fb923c", 0.44, 0.46, 0.4, { p: [0, -0.52, 0] }, { jitter: 0.03 }),
      ball("#fde8c8", 0.3, 0.36, 0.2, { p: [0, -0.56, 0.26] }),
      cyl("#fb923c", 0.15, 0.17, 0.4, { p: [-0.24, -0.9, 0.05] }),
      cyl("#fb923c", 0.15, 0.17, 0.4, { p: [0.24, -0.9, 0.05] }),
      ...([1, -1] as const).flatMap((side) =>
        [-0.09, 0, 0.09].map((dx) =>
          cone("#ffffff", 0.05, 0.2, {
            p: [side * 0.24 + dx, -1.08, 0.24],
            r: [Math.PI / 2 + 0.5, 0, dx * -2],
          }, { outline: 0.01 }),
        ),
      ),
      ...([1, -1] as const).map((side) =>
        makePart(
          (b) => {
            addCylinder(b, "#fb923c", 0.12, 0.14, 0.46, { p: [0, -0.2, 0] });
            for (const dx of [-0.08, 0, 0.08]) {
              addCone(b, "#ffffff", 0.045, 0.22, { p: [dx, -0.55, 0.05], r: [Math.PI + 0.3, 0, dx * -2] });
            }
          },
          { p: [side * 0.46, -0.18, 0.05], r: [0, 0, side * 0.35] },
          { anim: (t) => ({ r: [Math.sin(t * 4.6 + side) * 0.3, 0, 0] }) },
        ),
      ),
      ball("#fb923c", 0.5, 0.46, 0.44, { p: [0, 0.42, 0] }, { jitter: 0.03 }),
      ball("#fdba74", 0.34, 0.22, 0.3, { p: [0, 0.28, 0.3] }),
      ball("#f97316", 0.07, 0.05, 0.05, { p: [-0.1, 0.4, 0.55] }, { outline: 0.01 }),
      ball("#f97316", 0.07, 0.05, 0.05, { p: [0.1, 0.4, 0.55] }, { outline: 0.01 }),
      cone("#ffffff", 0.045, 0.14, { p: [-0.16, 0.16, 0.52], r: [Math.PI, 0, 0] }, { outline: 0.01 }),
      cone("#ffffff", 0.045, 0.14, { p: [0.16, 0.16, 0.52], r: [Math.PI, 0, 0] }, { outline: 0.01 }),
      ball("#ffffff", 0.13, 0.17, 0.07, { p: [-0.2, 0.58, 0.4] }, { outline: 0.012 }),
      ball("#ffffff", 0.13, 0.17, 0.07, { p: [0.2, 0.58, 0.4] }, { outline: 0.012 }),
      ball("#16a34a", 0.06, 0.09, 0.04, { p: [-0.19, 0.56, 0.47] }, { outline: 0 }),
      ball("#16a34a", 0.06, 0.09, 0.04, { p: [0.21, 0.56, 0.47] }, { outline: 0 }),
      cone("#fb923c", 0.13, 0.34, { p: [-0.34, 0.82, -0.05], r: [0, 0, 0.55] }),
      cone("#fb923c", 0.13, 0.34, { p: [0.34, 0.82, -0.05], r: [0, 0, -0.55] }),
      ...sparkles("#fdba74", 0.85, 0.55),
    ],
  }),

  goku: () =>
    heroModel(
      { skin: "#ffd9b3", top: "#f97316", bottom: "#ea580c", shoe: "#1d4ed8", arms: "wave", blush: true },
      [
        ...spikyHair("#111827", 0.68),
        box("#1d4ed8", 0.8, 0.16, 0.8, { p: [0, -0.6, 0] }, { outline: 0.015 }),
        box("#1d4ed8", 0.3, 0.1, 0.09, { p: [0, -0.18, 0.42], r: [0, 0, 0.6] }, { outline: 0.012 }),
        ball("#38bdf8", 0.14, 0.14, 0.14, { p: [-0.72, 0.28, 0.25] }, {
          outline: 0.01,
          flat: true,
          alpha: 0.9,
          anim: (t) => ({ s: [1 + Math.sin(t * 6) * 0.18, 1 + Math.sin(t * 6) * 0.18, 1] }),
        }),
        ...sparkles("#7dd3fc", 0.9, 0.5),
      ],
      bob(0.09, 4.8, 0.05),
    ),

  luffy: () =>
    heroModel(
      { skin: "#f2c9a0", top: "#dc2626", bottom: "#1d4ed8", shoe: "#d6c7a8", hair: "#111827", arms: "wave", blush: true },
      [
        ...wideHat("#e7c46a", 0.24),
        cyl("#dc2626", 0.37, 0.38, 0.09, { p: [0, 0.97, 0] }, {}, 11),
        box("#f2c9a0", 0.34, 0.5, 0.09, { p: [0, -0.28, 0.4] }, { outline: 0.01 }),
        box("#7c2d12", 0.16, 0.035, 0.03, { p: [-0.2, 0.42, 0.43], r: [0, 0, 0.5] }, { outline: 0 }),
        box("#7c2d12", 0.16, 0.035, 0.03, { p: [-0.2, 0.42, 0.43], r: [0, 0, -0.5] }, { outline: 0 }),
      ],
      bob(0.1, 5.2, 0.06),
    ),

  naruto: () =>
    heroModel(
      { skin: "#ffd9b3", top: "#f97316", bottom: "#ea580c", shoe: "#1d4ed8", arms: "wave", blush: true },
      [
        ...spikyHair("#facc15", 0.5),
        cyl("#1d4ed8", 0.47, 0.47, 0.14, { p: [0, 0.8, 0] }, {}, 11),
        box("#c0c8d4", 0.34, 0.15, 0.05, { p: [0, 0.8, 0.44] }, { outline: 0.012 }),
        box("#1d4ed8", 0.5, 0.12, 0.09, { p: [0, -0.02, 0.42] }, { outline: 0.012 }),
        ...([1, -1] as const).flatMap((side) =>
          [-0.05, 0.03].map((dy) =>
            box("#92400e", 0.16, 0.025, 0.02, {
              p: [side * 0.3, 0.4 + dy, 0.42],
              r: [0, side * 0.4, side * 0.15],
            }, { outline: 0 }),
          ),
        ),
      ],
      bob(0.09, 5, 0.05),
    ),

  batman: () =>
    heroModel(
      { skin: "#f2c9a0", top: "#4b5563", bottom: "#374151", shoe: "#111827", arms: "none" },
      [
        capePart("#111827"),
        armDown("#374151", "#111827", -1),
        armWave("#374151", "#111827", 1),
        ball("#111827", 0.47, 0.42, 0.44, { p: [0, 0.66, -0.02] }),
        cone("#111827", 0.11, 0.42, { p: [-0.28, 1.08, -0.02], r: [0, 0, 0.14] }),
        cone("#111827", 0.11, 0.42, { p: [0.28, 1.08, -0.02], r: [0, 0, -0.14] }),
        ball("#ffffff", 0.09, 0.05, 0.04, { p: [-0.17, 0.62, 0.42], r: [0, 0, -0.25] }, { outline: 0, flat: true }),
        ball("#ffffff", 0.09, 0.05, 0.04, { p: [0.17, 0.62, 0.42], r: [0, 0, 0.25] }, { outline: 0, flat: true }),
        ball("#facc15", 0.2, 0.13, 0.06, { p: [0, -0.12, 0.43] }, { outline: 0.012 }),
        ball("#111827", 0.13, 0.07, 0.04, { p: [0, -0.12, 0.47] }, { outline: 0 }),
        box("#facc15", 0.8, 0.14, 0.8, { p: [0, -0.62, 0] }, { outline: 0.015 }),
      ],
      (t) => ({
        p: [0, Math.abs(Math.sin(t * 2.8)) * 0.04, 0],
        r: [0.04, Math.sin(t * 0.9) * 0.32, Math.sin(t * 2.8) * 0.04],
      }),
    ),

  spiderman: () =>
    heroModel(
      { skin: "#dc2626", top: "#dc2626", bottom: "#1d4ed8", shoe: "#b91c1c", arms: "none" },
      [
        armDown("#dc2626", "#dc2626", -1),
        armWave("#dc2626", "#dc2626", 1),
        ball("#ffffff", 0.13, 0.17, 0.06, { p: [-0.18, 0.58, 0.4], r: [0, 0, -0.3] }, { outline: 0.015 }),
        ball("#ffffff", 0.13, 0.17, 0.06, { p: [0.18, 0.58, 0.4], r: [0, 0, 0.3] }, { outline: 0.015 }),
        ball("#111827", 0.09, 0.12, 0.05, { p: [0, -0.18, 0.43] }, { outline: 0 }),
        ...([1, -1] as const).flatMap((side) =>
          [0, 1, 2].map((i) =>
            box("#111827", 0.22, 0.03, 0.03, {
              p: [side * 0.2, -0.1 - i * 0.09, 0.42],
              r: [0, 0, side * (0.5 - i * 0.35)],
            }, { outline: 0 }),
          ),
        ),
        box("#1d4ed8", 0.62, 0.4, 0.09, { p: [0, -0.52, 0.38] }, { outline: 0.012 }),
      ],
      bob(0.09, 5, 0.06),
    ),

  vader: () =>
    heroModel(
      { skin: "#111827", top: "#111827", bottom: "#030712", shoe: "#030712", arms: "none" },
      [
        capePart("#030712"),
        armDown("#111827", "#111827", -1),
        swordArm("#111827", "#111827", 1, "#ef4444"),
        ball("#111827", 0.52, 0.44, 0.48, { p: [0, 0.68, -0.04] }),
        cyl("#111827", 0.52, 0.62, 0.3, { p: [0, 0.42, -0.04] }, {}, 11),
        box("#1f2937", 0.4, 0.34, 0.1, { p: [0, 0.44, 0.4] }, { outline: 0.012 }),
        ball("#ef4444", 0.045, 0.045, 0.03, { p: [-0.17, 0.62, 0.44] }, { outline: 0, flat: true }),
        ball("#ef4444", 0.045, 0.045, 0.03, { p: [0.17, 0.62, 0.44] }, { outline: 0, flat: true }),
        box("#374151", 0.44, 0.36, 0.09, { p: [0, -0.26, 0.42] }, { outline: 0.012 }),
        ball("#ef4444", 0.05, 0.05, 0.04, { p: [-0.12, -0.18, 0.47] }, { outline: 0, flat: true }),
        ball("#22c55e", 0.05, 0.05, 0.04, { p: [0.12, -0.18, 0.47] }, { outline: 0, flat: true }),
        box("#c0c8d4", 0.3, 0.08, 0.05, { p: [0, -0.36, 0.47] }, { outline: 0.01 }),
      ],
      (t) => ({
        p: [0, Math.abs(Math.sin(t * 2.2)) * 0.03, 0],
        r: [0.03, Math.sin(t * 0.8) * 0.3, Math.sin(t * 2.2) * 0.03],
      }),
    ),

  sans: () =>
    heroModel(
      { skin: "#f8fafc", top: "#38bdf8", bottom: "#111827", shoe: "#f9a8d4", arms: "down" },
      [
        box("#f8fafc", 0.44, 0.55, 0.09, { p: [0, -0.3, 0.4] }, { outline: 0.012 }),
        ball("#111827", 0.1, 0.12, 0.05, { p: [-0.18, 0.58, 0.4] }, { outline: 0 }),
        ball("#111827", 0.1, 0.12, 0.05, { p: [0.18, 0.58, 0.4] }, { outline: 0 }),
        ball("#ffffff", 0.04, 0.05, 0.03, { p: [-0.18, 0.58, 0.45] }, { outline: 0, flat: true }),
        ball("#38bdf8", 0.055, 0.07, 0.03, { p: [0.18, 0.58, 0.45] }, {
          outline: 0,
          flat: true,
          anim: (t) => ({ s: [1 + Math.sin(t * 5) * 0.25, 1 + Math.sin(t * 5) * 0.25, 1] }),
        }),
        box("#111827", 0.4, 0.05, 0.04, { p: [0, 0.34, 0.43], r: [0, 0, 0.08] }, { outline: 0 }),
        ...[-0.14, -0.05, 0.05, 0.14].map((dx) =>
          box("#cbd5e1", 0.03, 0.09, 0.03, { p: [dx, 0.32, 0.44] }, { outline: 0 }),
        ),
      ],
      (t) => ({
        p: [0, Math.abs(Math.sin(t * 2.4)) * 0.04, 0],
        r: [0, Math.sin(t * 0.8) * 0.28, Math.sin(t * 2.4) * 0.05],
      }),
    ),

  hollowknight: () => ({
    dist: 4.9,
    root: bob(0.06, 3.6, 0.04),
    parts: [
      groundShadow(0.58, -1.14, 0.06, 3.6),
      cone("#1f2937", 0.52, 1.15, { p: [0, -0.5, 0] }, { jitter: 0.03 }, 10),
      ball("#111827", 0.3, 0.3, 0.2, { p: [0, -0.62, 0.3] }),
      swordArm("#1f2937", "#f8fafc", 1, "#e2e8f0"),
      ball("#f8fafc", 0.44, 0.5, 0.4, { p: [0, 0.48, 0] }),
      cone("#f8fafc", 0.13, 0.62, { p: [-0.34, 1.0, -0.04], r: [0, 0, 0.42] }),
      cone("#f8fafc", 0.13, 0.62, { p: [0.34, 1.0, -0.04], r: [0, 0, -0.42] }),
      ball("#030712", 0.09, 0.16, 0.05, { p: [-0.17, 0.5, 0.38] }, { outline: 0 }),
      ball("#030712", 0.09, 0.16, 0.05, { p: [0.17, 0.5, 0.38] }, { outline: 0 }),
      ...sparkles("#e2e8f0", 0.82, 0.45),
    ],
  }),

  cuphead: () =>
    heroModel(
      { skin: "#f8fafc", top: "#111827", bottom: "#dc2626", shoe: "#92400e", arms: "wave", blush: true },
      [
        cyl("#f8fafc", 0.44, 0.38, 0.62, { p: [0, 0.62, 0] }, {}, 11),
        cyl("#e2e8f0", 0.46, 0.46, 0.08, { p: [0, 0.94, 0] }, {}, 11),
        cyl("#92400e", 0.38, 0.38, 0.04, { p: [0, 0.97, 0] }, { outline: 0.01 }, 11),
        makePart(
          (b) => addTorus(b, "#f8fafc", 0.2, 0.06, { p: [0, 0, 0], r: [0, Math.PI / 2, 0] }, 10, 6),
          { p: [0.52, 0.62, 0] },
        ),
        cyl("#dc2626", 0.05, 0.05, 0.42, { p: [0.16, 1.18, 0], r: [0, 0, -0.35] }),
        cyl("#ffffff", 0.055, 0.055, 0.16, { p: [0.24, 1.3, 0], r: [0, 0, -0.35] }, { outline: 0.01 }),
        ball("#f2c9a0", 0.1, 0.08, 0.09, { p: [0, 0.56, 0.44] }, { outline: 0.012 }),
      ],
      bob(0.09, 5.4, 0.06),
    ),

  rayman: () => ({
    dist: 4.95,
    root: bob(0.08, 4.2, 0.05),
    parts: [
      groundShadow(0.6, -1.14, 0.08, 4.2),
      ball("#6d28d9", 0.42, 0.46, 0.38, { p: [0, -0.36, 0] }),
      ball("#ffffff", 0.2, 0.24, 0.12, { p: [0, -0.32, 0.32] }, { outline: 0.012 }),
      ball("#dc2626", 0.3, 0.14, 0.3, { p: [0, 0.08, 0.05], r: [0.4, 0, 0] }),
      // Mãos e pés flutuando, sem braços nem pernas.
      ...([1, -1] as const).map((side) =>
        ball("#ffffff", 0.17, 0.19, 0.16, { p: [side * 0.72, -0.2, 0.08] }, {
          anim: (t) => ({
            p: [0, Math.sin(t * 4.2 + side * 1.8) * 0.12, 0],
            r: [0, 0, side * Math.sin(t * 4.2) * 0.4],
          }),
        }),
      ),
      ...([1, -1] as const).map((side) =>
        ball("#facc15", 0.2, 0.12, 0.34, { p: [side * 0.3, -1.02, 0.1] }, {
          anim: (t) => ({ p: [0, Math.max(0, Math.sin(t * 4.2 + side * 2)) * 0.14, 0] }),
        }),
      ),
      ball("#ffd9b3", 0.45, 0.43, 0.41, { p: [0, 0.52, 0] }),
      cone("#facc15", 0.16, 0.55, { p: [0, 0.98, 0.05], r: [0.5, 0, 0.25] }),
      cone("#facc15", 0.13, 0.45, { p: [-0.2, 0.92, 0], r: [0.3, 0, 0.6] }),
      cone("#facc15", 0.13, 0.45, { p: [0.2, 0.92, 0], r: [0.3, 0, -0.6] }),
      ball("#f2c9a0", 0.14, 0.11, 0.14, { p: [0, 0.44, 0.46] }, { outline: 0.012 }),
      ...eyes(0.17, 0.62, 0.39, 0.055),
      box("#7c2d12", 0.24, 0.05, 0.04, { p: [0, 0.3, 0.43], r: [0, 0, 0.1] }, { outline: 0 }),
      ...cheeks(0.32, 0.42, 0.34, 0.07),
    ],
  }),

  ratchet: () =>
    heroModel(
      { skin: "#f59e0b", top: "#92400e", bottom: "#374151", shoe: "#111827", arms: "none", blush: true },
      [
        armDown("#92400e", "#f59e0b", -1),
        swordArm("#92400e", "#f59e0b", 1, "#9ca3af"),
        cone("#f59e0b", 0.14, 0.78, { p: [-0.34, 1.05, -0.05], r: [0, 0, 0.38] }),
        cone("#f59e0b", 0.14, 0.78, { p: [0.34, 1.05, -0.05], r: [0, 0, -0.38] }),
        cone("#92400e", 0.1, 0.3, { p: [-0.46, 1.24, -0.05], r: [0, 0, 0.38] }, { outline: 0.01 }),
        cone("#92400e", 0.1, 0.3, { p: [0.46, 1.24, -0.05], r: [0, 0, -0.38] }, { outline: 0.01 }),
        ball("#fde8c8", 0.26, 0.18, 0.22, { p: [0, 0.36, 0.32] }),
        ball("#7c2d12", 0.08, 0.06, 0.06, { p: [0, 0.44, 0.5] }, { outline: 0.01 }),
        cone("#f59e0b", 0.14, 0.7, { p: [0.48, -0.7, -0.34], r: [0.6, 0, -0.9] }),
      ],
      bob(0.08, 4.6, 0.05),
    ),

  sly: () =>
    heroModel(
      { skin: "#9ca3af", top: "#1d4ed8", bottom: "#1e3a8a", shoe: "#111827", arms: "none" },
      [
        armDown("#1d4ed8", "#9ca3af", -1),
        // Bengala com gancho dourado.
        makePart(
          (b) => {
            addCylinder(b, "#1d4ed8", 0.14, 0.12, 0.52, { p: [0, 0.24, 0] });
            addSphere(b, "#9ca3af", { p: [0, 0.56, 0], s: [0.15, 0.15, 0.15] });
            addCylinder(b, "#92400e", 0.04, 0.04, 1.0, { p: [0, 1.05, 0] });
            addTorus(b, "#d4af37", 0.17, 0.05, { p: [0.14, 1.58, 0] }, 10, 6);
          },
          { p: [0.44, 0.08, 0], r: [0, 0, -0.4] },
          { anim: (t) => ({ r: [0, 0, Math.sin(t * 3.4) * 0.2] }) },
        ),
        cone("#9ca3af", 0.14, 0.36, { p: [-0.3, 0.92, 0], r: [0, 0, 0.3] }),
        cone("#9ca3af", 0.14, 0.36, { p: [0.3, 0.92, 0], r: [0, 0, -0.3] }),
        ball("#f8fafc", 0.28, 0.2, 0.24, { p: [0, 0.36, 0.3] }),
        ball("#111827", 0.08, 0.06, 0.06, { p: [0, 0.44, 0.52] }, { outline: 0.01 }),
        box("#111827", 0.62, 0.2, 0.08, { p: [0, 0.6, 0.4] }, { outline: 0.012 }),
        ball("#ffffff", 0.08, 0.07, 0.04, { p: [-0.17, 0.6, 0.45] }, { outline: 0, flat: true }),
        ball("#ffffff", 0.08, 0.07, 0.04, { p: [0.17, 0.6, 0.45] }, { outline: 0, flat: true }),
        ball("#1d4ed8", 0.44, 0.24, 0.42, { p: [0, 0.86, -0.03] }),
        cyl("#1d4ed8", 0.3, 0.34, 0.07, { p: [0, 0.8, 0.4], r: [0.2, 0, 0], s: [1.1, 1, 0.7] }),
        cone("#9ca3af", 0.15, 0.75, { p: [0.5, -0.62, -0.32], r: [0.6, 0, -1] }),
        cyl("#374151", 0.16, 0.18, 0.18, { p: [0.68, -0.42, -0.42], r: [0.6, 0, -1] }, { outline: 0.01 }),
      ],
      bob(0.08, 4.4, 0.05),
    ),

  jak: () =>
    heroModel(
      { skin: "#ffd9b3", top: "#1d4ed8", bottom: "#d6c7a8", shoe: "#92400e", arms: "wave", blush: true },
      [
        ...spikyHair("#facc15", 0.5),
        cone("#ffd9b3", 0.1, 0.5, { p: [-0.52, 0.62, 0], r: [0, 0, 1.25] }),
        cone("#ffd9b3", 0.1, 0.5, { p: [0.52, 0.62, 0], r: [0, 0, -1.25] }),
        box("#92400e", 0.5, 0.14, 0.08, { p: [0, 0.88, 0.38] }, { outline: 0.012 }),
        cyl("#38bdf8", 0.11, 0.11, 0.07, { p: [-0.14, 0.88, 0.43], r: [Math.PI / 2, 0, 0] }, { outline: 0.012 }),
        cyl("#38bdf8", 0.11, 0.11, 0.07, { p: [0.14, 0.88, 0.43], r: [Math.PI / 2, 0, 0] }, { outline: 0.012 }),
        ball("#f97316", 0.16, 0.18, 0.16, { p: [0.58, 0.42, 0.15] }, {
          anim: (t) => ({ p: [0, Math.sin(t * 4.4) * 0.1, 0] }),
        }),
        cone("#f97316", 0.1, 0.3, { p: [0.5, 0.66, 0.12], r: [0, 0, 0.4] }),
        cone("#f97316", 0.1, 0.3, { p: [0.66, 0.66, 0.12], r: [0, 0, -0.4] }),
      ],
      bob(0.08, 4.6, 0.05),
    ),

  banjo: () =>
    heroModel(
      { skin: "#92400e", top: "#92400e", bottom: "#facc15", shoe: "#78350f", arms: "wave", blush: true },
      [
        box("#1d4ed8", 0.62, 0.78, 0.34, { p: [0, -0.3, -0.42] }),
        ball("#dc2626", 0.18, 0.2, 0.18, { p: [0.24, 0.22, -0.42] }, {
          anim: (t) => ({ p: [0, Math.sin(t * 4.4) * 0.07, 0] }),
        }),
        cone("#dc2626", 0.09, 0.28, { p: [0.14, 0.44, -0.42], r: [0, 0, 0.4] }),
        cone("#dc2626", 0.09, 0.28, { p: [0.34, 0.44, -0.42], r: [0, 0, -0.4] }),
        ball("#92400e", 0.15, 0.15, 0.09, { p: [-0.34, 0.88, 0] }),
        ball("#92400e", 0.15, 0.15, 0.09, { p: [0.34, 0.88, 0] }),
        ball("#fde8c8", 0.28, 0.2, 0.24, { p: [0, 0.36, 0.32] }),
        ball("#111827", 0.09, 0.07, 0.07, { p: [0, 0.46, 0.52] }, { outline: 0.01 }),
        cone("#ffffff", 0.06, 0.18, { p: [0, -0.02, 0.44], r: [Math.PI, 0, 0] }, { outline: 0.01 }),
        ball("#fde8c8", 0.3, 0.36, 0.18, { p: [0, -0.4, 0.3] }),
      ],
      bob(0.08, 4.4, 0.05),
    ),

  doomguy: () =>
    heroModel(
      { skin: "#4d7c0f", top: "#4d7c0f", bottom: "#365314", shoe: "#1a2e05", arms: "none" },
      [
        armDown("#4d7c0f", "#4d7c0f", -1),
        gunArm("#4d7c0f", "#4d7c0f", 1, "#111827"),
        ball("#4d7c0f", 0.48, 0.46, 0.44, { p: [0, 0.56, 0] }),
        box("#111827", 0.56, 0.2, 0.1, { p: [0, 0.62, 0.4] }, { outline: 0.012 }),
        box("#a3e635", 0.48, 0.07, 0.05, { p: [0, 0.62, 0.46] }, { outline: 0, flat: true }),
        box("#365314", 0.62, 0.5, 0.1, { p: [0, -0.26, 0.4] }, { outline: 0.012 }),
        ball("#a3e635", 0.08, 0.08, 0.05, { p: [0, -0.18, 0.47] }, { outline: 0, flat: true }),
        ball("#65a30d", 0.24, 0.2, 0.24, { p: [-0.52, 0.14, 0] }),
        ball("#65a30d", 0.24, 0.2, 0.24, { p: [0.52, 0.14, 0] }),
      ],
      bob(0.06, 3.8, 0.04),
    ),

  prince: () =>
    heroModel(
      { skin: "#c98a5a", top: "#f5f0e6", bottom: "#e7dfcd", shoe: "#92400e", hair: "#111827", arms: "none" },
      [
        armDown("#f5f0e6", "#c98a5a", -1),
        swordArm("#f5f0e6", "#c98a5a", 1, "#d4af37"),
        box("#dc2626", 0.8, 0.18, 0.8, { p: [0, -0.58, 0] }, { outline: 0.015 }),
        box("#d4af37", 0.34, 0.12, 0.09, { p: [0, -0.1, 0.42], r: [0, 0, 0.55] }, { outline: 0.012 }),
        ball("#38bdf8", 0.12, 0.12, 0.12, { p: [-0.7, 0.34, 0.2] }, {
          outline: 0.01,
          flat: true,
          alpha: 0.85,
          anim: (t) => ({ p: [0, Math.sin(t * 3.2) * 0.1, 0] }),
        }),
        ...sparkles("#bae6fd", 0.88, 0.5),
      ],
      bob(0.07, 4.2, 0.05),
    ),

  /* ---- temáticos: montados pelo tema/época do jogo ---- */
  samurai: () =>
    heroModel(
      { skin: "#f2c9a0", top: "#1e3a8a", bottom: "#111827", shoe: "#030712", hair: "#111827", arms: "none" },
      [
        armDown("#1e3a8a", "#f2c9a0", -1),
        swordArm("#1e3a8a", "#f2c9a0", 1),
        box("#172554", 0.42, 0.28, 0.5, { p: [-0.52, 0.18, 0], r: [0, 0, 0.35] }),
        box("#172554", 0.42, 0.28, 0.5, { p: [0.52, 0.18, 0], r: [0, 0, -0.35] }),
        box("#f8fafc", 0.5, 0.12, 0.09, { p: [0, -0.14, 0.42], r: [0, 0, 0.6] }, { outline: 0.012 }),
        cone("#111827", 0.11, 0.34, { p: [0, 1.06, -0.12], r: [-0.5, 0, 0] }),
      ],
    ),

  ninja: () =>
    heroModel(
      { skin: "#f2c9a0", top: "#111827", bottom: "#030712", shoe: "#030712", arms: "none" },
      [
        armDown("#111827", "#f2c9a0", -1),
        swordArm("#111827", "#f2c9a0", 1),
        ball("#111827", 0.47, 0.44, 0.43, { p: [0, 0.58, -0.02] }),
        box("#f2c9a0", 0.56, 0.2, 0.08, { p: [0, 0.6, 0.4] }, { outline: 0.01 }),
        ball("#111827", 0.05, 0.06, 0.03, { p: [-0.17, 0.62, 0.45] }, { outline: 0 }),
        ball("#111827", 0.05, 0.06, 0.03, { p: [0.17, 0.62, 0.45] }, { outline: 0 }),
        cyl("#dc2626", 0.48, 0.48, 0.12, { p: [0, 0.84, 0] }, {}, 11),
        box("#dc2626", 0.1, 0.4, 0.04, { p: [0.44, 0.58, -0.26], r: [0.3, 0, -0.25] }, {
          anim: (t) => ({ r: [Math.sin(t * 4) * 0.2, 0, 0] }),
        }),
      ],
      bob(0.08, 4.8, 0.05),
    ),

  pirate: () =>
    heroModel(
      { skin: "#f2c9a0", top: "#7c2d12", bottom: "#292524", shoe: "#111827", hair: "#4a2c14", arms: "none" },
      [
        armDown("#7c2d12", "#f2c9a0", -1),
        swordArm("#7c2d12", "#f2c9a0", 1),
        ...wideHat("#111827", 0.34),
        ball("#f8fafc", 0.11, 0.11, 0.05, { p: [0, 1.02, 0.34] }, { outline: 0.012 }),
        ball("#111827", 0.09, 0.09, 0.05, { p: [0.19, 0.58, 0.42] }, { outline: 0.012 }),
        box("#111827", 0.5, 0.05, 0.04, { p: [0.05, 0.72, 0.42], r: [0, 0, -0.4] }, { outline: 0 }),
        cone("#4a2c14", 0.24, 0.42, { p: [0, 0.22, 0.3], r: [Math.PI - 0.25, 0, 0], s: [1, 1, 0.55] }),
        ball("#facc15", 0.06, 0.08, 0.04, { p: [-0.47, 0.38, 0.05] }, { outline: 0.01 }),
        box("#d4af37", 0.8, 0.14, 0.8, { p: [0, -0.6, 0] }, { outline: 0.015 }),
      ],
      (t) => ({
        p: [0, Math.abs(Math.sin(t * 3.4)) * 0.05, 0],
        r: [0, Math.sin(t * 0.9) * 0.32, Math.sin(t * 3.4) * 0.07],
      }),
    ),

  cowboy: () =>
    heroModel(
      { skin: "#f2c9a0", top: "#0ea5e9", bottom: "#1d4ed8", shoe: "#7c2d12", hair: "#4a2c14", arms: "none" },
      [
        armDown("#0ea5e9", "#f2c9a0", -1),
        gunArm("#0ea5e9", "#f2c9a0", 1),
        ...wideHat("#92400e", 0.36),
        box("#b45309", 0.56, 0.55, 0.09, { p: [0, -0.28, 0.4] }, { outline: 0.012 }),
        ball("#facc15", 0.09, 0.09, 0.05, { p: [-0.18, -0.14, 0.46] }, { outline: 0.012 }),
        box("#dc2626", 0.34, 0.16, 0.08, { p: [0, 0.08, 0.42], r: [0.3, 0, 0] }, { outline: 0.012 }),
        box("#7c2d12", 0.8, 0.14, 0.8, { p: [0, -0.62, 0] }, { outline: 0.015 }),
      ],
    ),

  soldier: () =>
    heroModel(
      { skin: "#f2c9a0", top: "#4d7c0f", bottom: "#365314", shoe: "#1a2e05", arms: "none" },
      [
        armDown("#4d7c0f", "#f2c9a0", -1),
        gunArm("#4d7c0f", "#f2c9a0", 1, "#111827"),
        ball("#365314", 0.5, 0.34, 0.47, { p: [0, 0.78, -0.02] }),
        cyl("#365314", 0.52, 0.54, 0.1, { p: [0, 0.66, 0] }, {}, 11),
        box("#365314", 0.56, 0.62, 0.3, { p: [0, -0.32, -0.44] }),
        box("#65a30d", 0.5, 0.36, 0.09, { p: [0, -0.3, 0.42] }, { outline: 0.012 }),
        box("#1a2e05", 0.8, 0.13, 0.8, { p: [0, -0.64, 0] }, { outline: 0.015 }),
      ],
    ),

  gangster: () =>
    heroModel(
      { skin: "#f2c9a0", top: "#111827", bottom: "#030712", shoe: "#030712", hair: "#111827", arms: "none" },
      [
        armDown("#111827", "#f2c9a0", -1),
        gunArm("#111827", "#f2c9a0", 1),
        ...wideHat("#1f2937", 0.3),
        box("#f8fafc", 0.34, 0.55, 0.09, { p: [0, -0.26, 0.4] }, { outline: 0.012 }),
        box("#dc2626", 0.11, 0.48, 0.05, { p: [0, -0.28, 0.46] }, { outline: 0.01 }),
        box("#030712", 0.62, 0.12, 0.08, { p: [0, 0.56, 0.42] }, { outline: 0.012 }),
      ],
    ),

  mage: () =>
    heroModel(
      { skin: "#ffd9b3", top: "#6d28d9", bottom: "#4c1d95", shoe: "#312e81", arms: "none" },
      [
        armDown("#6d28d9", "#ffd9b3", -1),
        // Cajado com gema brilhando.
        makePart(
          (b) => {
            addCylinder(b, "#6d28d9", 0.14, 0.12, 0.52, { p: [0, 0.24, 0] });
            addSphere(b, "#ffd9b3", { p: [0, 0.56, 0], s: [0.15, 0.15, 0.15] });
            addCylinder(b, "#92400e", 0.045, 0.05, 1.25, { p: [0, 1.05, 0] });
            addGem(b, "#38bdf8", { p: [0, 1.78, 0], s: [0.16, 0.24, 0.16] });
          },
          { p: [0.44, 0.08, 0], r: [0, 0, -0.35] },
          { anim: (t) => ({ r: [0, 0, Math.sin(t * 2.8) * 0.14] }) },
        ),
        ...wideHat("#4c1d95", 0.12),
        cone("#6d28d9", 0.34, 0.78, { p: [0.06, 1.32, -0.02], r: [0, 0, -0.22] }),
        ball("#facc15", 0.07, 0.07, 0.05, { p: [-0.2, 1.06, 0.3] }, { outline: 0.01, flat: true }),
        ball("#facc15", 0.06, 0.06, 0.05, { p: [0.24, 1.22, 0.26] }, { outline: 0.01, flat: true }),
        cone("#e7e5e4", 0.26, 0.62, { p: [0, 0.14, 0.3], r: [Math.PI - 0.2, 0, 0], s: [1, 1, 0.55] }),
        ...sparkles("#c4b5fd", 0.88, 0.6),
      ],
      floaty(0.06, 2.2),
    ),

  vampire: () =>
    heroModel(
      { skin: "#f5f0e6", top: "#111827", bottom: "#030712", shoe: "#030712", hair: "#111827", arms: "wave" },
      [
        capePart("#7f1d1d"),
        box("#f8fafc", 0.36, 0.55, 0.09, { p: [0, -0.26, 0.4] }, { outline: 0.012 }),
        ball("#dc2626", 0.08, 0.08, 0.05, { p: [0, 0.04, 0.46] }, { outline: 0.01, flat: true }),
        cone("#111827", 0.14, 0.34, { p: [0, 0.82, 0.34], r: [Math.PI, 0, 0] }),
        ball("#dc2626", 0.05, 0.06, 0.03, { p: [-0.17, 0.58, 0.42] }, { outline: 0, flat: true }),
        ball("#dc2626", 0.05, 0.06, 0.03, { p: [0.17, 0.58, 0.42] }, { outline: 0, flat: true }),
        cone("#ffffff", 0.045, 0.16, { p: [-0.09, 0.24, 0.43], r: [Math.PI, 0, 0] }, { outline: 0.01 }),
        cone("#ffffff", 0.045, 0.16, { p: [0.09, 0.24, 0.43], r: [Math.PI, 0, 0] }, { outline: 0.01 }),
      ],
      floaty(0.07, 2.4),
    ),

  viking: () =>
    heroModel(
      { skin: "#f2c9a0", top: "#7c2d12", bottom: "#57534e", shoe: "#292524", arms: "none" },
      [
        armDown("#7c2d12", "#f2c9a0", -1),
        // Machado erguido.
        makePart(
          (b) => {
            addCylinder(b, "#7c2d12", 0.14, 0.12, 0.52, { p: [0, 0.24, 0] });
            addSphere(b, "#f2c9a0", { p: [0, 0.56, 0], s: [0.15, 0.15, 0.15] });
            addCylinder(b, "#92400e", 0.045, 0.045, 0.85, { p: [0, 1.0, 0] });
            addBox(b, "#9ca3af", 0.42, 0.4, 0.06, { p: [0.2, 1.32, 0], r: [0, 0, -0.25] });
            addCone(b, "#d1d5db", 0.2, 0.34, { p: [0.42, 1.24, 0], r: [0, 0, -1.9], s: [1, 1, 0.3] });
          },
          { p: [0.44, 0.08, 0], r: [0, 0, -0.45] },
          { anim: (t) => ({ r: [0, 0, Math.sin(t * 3.4) * 0.2] }) },
        ),
        ball("#6b7280", 0.49, 0.34, 0.46, { p: [0, 0.8, -0.02] }),
        cone("#f5f0e6", 0.11, 0.46, { p: [-0.52, 0.92, 0], r: [0, 0, 1.15] }),
        cone("#f5f0e6", 0.11, 0.46, { p: [0.52, 0.92, 0], r: [0, 0, -1.15] }),
        cone("#ea580c", 0.3, 0.58, { p: [0, 0.14, 0.3], r: [Math.PI - 0.2, 0, 0], s: [1, 1, 0.55] }),
        box("#57534e", 0.58, 0.44, 0.09, { p: [0, -0.3, 0.4] }, { outline: 0.012 }),
      ],
    ),

  astronaut: () =>
    heroModel(
      { skin: "#ffd9b3", top: "#f1f5f9", bottom: "#e2e8f0", shoe: "#64748b", hair: "#4a2c14", arms: "wave", blush: true },
      [
        box("#cbd5e1", 0.62, 0.78, 0.34, { p: [0, -0.3, -0.44] }),
        ball("#7dd3fc", 0.56, 0.56, 0.54, { p: [0, 0.56, 0.02] }, {
          outline: 0.012,
          alpha: 0.32,
          flat: true,
        }),
        box("#dc2626", 0.44, 0.3, 0.09, { p: [0, -0.26, 0.42] }, { outline: 0.012 }),
        ball("#22c55e", 0.05, 0.05, 0.04, { p: [-0.12, -0.2, 0.48] }, { outline: 0, flat: true }),
        ball("#facc15", 0.05, 0.05, 0.04, { p: [0.12, -0.2, 0.48] }, { outline: 0, flat: true }),
        box("#2563eb", 0.8, 0.12, 0.8, { p: [0, -0.62, 0] }, { outline: 0.015 }),
        ...sparkles("#bae6fd", 0.9, 0.6),
      ],
      floaty(0.1, 1.9),
    ),

  robot: () => ({
    dist: 4.9,
    root: bob(0.05, 3.6, 0.04),
    parts: [
      groundShadow(0.6, -1.14, 0.05, 3.6),
      cyl("#64748b", 0.15, 0.17, 0.44, { p: [-0.2, -0.86, 0] }),
      cyl("#64748b", 0.15, 0.17, 0.44, { p: [0.2, -0.86, 0] }),
      box("#374151", 0.34, 0.16, 0.48, { p: [-0.2, -1.1, 0.06] }),
      box("#374151", 0.34, 0.16, 0.48, { p: [0.2, -1.1, 0.06] }),
      box("#94a3b8", 0.86, 0.82, 0.62, { p: [0, -0.3, 0] }, { jitter: 0.02 }),
      box("#38bdf8", 0.5, 0.42, 0.07, { p: [0, -0.28, 0.33] }, { outline: 0.012, flat: true, alpha: 0.92 }),
      ball("#facc15", 0.07, 0.07, 0.05, { p: [-0.14, -0.2, 0.38] }, { outline: 0, flat: true }),
      ball("#fb7185", 0.07, 0.07, 0.05, { p: [0.14, -0.2, 0.38] }, { outline: 0, flat: true }),
      ...([1, -1] as const).map((side) =>
        makePart(
          (b) => {
            addCylinder(b, "#64748b", 0.12, 0.14, 0.52, { p: [0, -0.24, 0] });
            addBox(b, "#94a3b8", 0.26, 0.24, 0.26, { p: [0, -0.6, 0] });
          },
          { p: [side * 0.56, 0.02, 0], r: [0, 0, side * 0.3] },
          { anim: (t) => ({ r: [Math.sin(t * 3.6 + side) * 0.22, 0, 0] }) },
        ),
      ),
      box("#cbd5e1", 0.84, 0.72, 0.7, { p: [0, 0.52, 0] }, { jitter: 0.02 }),
      box("#0f172a", 0.66, 0.4, 0.07, { p: [0, 0.56, 0.36] }, { outline: 0.012 }),
      ball("#38bdf8", 0.09, 0.11, 0.05, { p: [-0.18, 0.6, 0.41] }, { outline: 0, flat: true }),
      ball("#38bdf8", 0.09, 0.11, 0.05, { p: [0.18, 0.6, 0.41] }, { outline: 0, flat: true }),
      box("#38bdf8", 0.3, 0.05, 0.04, { p: [0, 0.38, 0.41] }, { outline: 0, flat: true }),
      cyl("#64748b", 0.035, 0.035, 0.34, { p: [0, 1.04, 0] }),
      ball("#fb7185", 0.1, 0.1, 0.1, { p: [0, 1.26, 0] }, {
        outline: 0.01,
        flat: true,
        anim: (t) => ({ s: [1 + Math.sin(t * 6) * 0.2, 1 + Math.sin(t * 6) * 0.2, 1] }),
      }),
      cyl("#94a3b8", 0.13, 0.13, 0.12, { p: [-0.48, 0.52, 0], r: [0, 0, Math.PI / 2] }),
      cyl("#94a3b8", 0.13, 0.13, 0.12, { p: [0.48, 0.52, 0], r: [0, 0, Math.PI / 2] }),
    ],
  }),

  dinosaur: () => ({
    dist: 5.0,
    root: bob(0.06, 4, 0.05),
    parts: [
      groundShadow(0.66, -1.14, 0.06, 4),
      cone("#16a34a", 0.2, 0.9, { p: [0.48, -0.58, -0.36], r: [0.7, 0, -1] }),
      ball("#22c55e", 0.46, 0.5, 0.42, { p: [0, -0.5, 0] }, { jitter: 0.03 }),
      ball("#fef9c3", 0.31, 0.38, 0.2, { p: [0, -0.54, 0.27] }),
      cyl("#22c55e", 0.16, 0.18, 0.42, { p: [-0.24, -0.92, 0.05] }),
      cyl("#22c55e", 0.16, 0.18, 0.42, { p: [0.24, -0.92, 0.05] }),
      ball("#16a34a", 0.2, 0.1, 0.3, { p: [-0.24, -1.1, 0.14] }),
      ball("#16a34a", 0.2, 0.1, 0.3, { p: [0.24, -1.1, 0.14] }),
      ...([1, -1] as const).map((side) =>
        makePart(
          (b) => {
            addCylinder(b, "#22c55e", 0.11, 0.13, 0.4, { p: [0, -0.18, 0.04], r: [0.5, 0, 0] });
            addSphere(b, "#4ade80", { p: [0, -0.38, 0.16], s: [0.13, 0.13, 0.13] });
          },
          { p: [side * 0.42, -0.24, 0.18], r: [0, 0, side * 0.3] },
          { anim: (t) => ({ r: [Math.sin(t * 4 + side) * 0.28, 0, 0] }) },
        ),
      ),
      ...[0, 1, 2].map((i) =>
        cone("#facc15", 0.11, 0.3, { p: [0, 0.02 - i * 0.34, -0.4 + i * 0.04], r: [-0.5, 0, 0] }),
      ),
      ball("#22c55e", 0.48, 0.44, 0.43, { p: [0, 0.44, 0.02] }, { jitter: 0.03 }),
      ball("#4ade80", 0.33, 0.23, 0.3, { p: [0, 0.3, 0.32] }),
      ball("#16a34a", 0.06, 0.05, 0.05, { p: [-0.1, 0.42, 0.56] }, { outline: 0.01 }),
      ball("#16a34a", 0.06, 0.05, 0.05, { p: [0.1, 0.42, 0.56] }, { outline: 0.01 }),
      cone("#ffffff", 0.045, 0.15, { p: [-0.15, 0.17, 0.54], r: [Math.PI, 0, 0] }, { outline: 0.01 }),
      cone("#ffffff", 0.045, 0.15, { p: [0.15, 0.17, 0.54], r: [Math.PI, 0, 0] }, { outline: 0.01 }),
      ...eyes(0.19, 0.6, 0.4, 0.06),
      ...cheeks(0.34, 0.42, 0.36, 0.075),
    ],
  }),

  dragon: () => ({
    dist: 5.05,
    root: floaty(0.08, 2.6),
    parts: [
      groundShadow(0.62, -1.14, 0.08, 2.6),
      cone("#7c3aed", 0.18, 0.85, { p: [0.46, -0.6, -0.34], r: [0.7, 0, -1] }),
      cone("#f59e0b", 0.12, 0.3, { p: [0.78, -0.4, -0.5], r: [0.7, 0, -1] }),
      // Asas batendo.
      ...([1, -1] as const).map((side) =>
        makePart(
          (b) => {
            addBox(b, "#a78bfa", 0.78, 0.5, 0.07, { p: [side * 0.42, 0.22, -0.1], r: [0, side * -0.25, side * 0.45] });
            addBox(b, "#8b5cf6", 0.6, 0.38, 0.07, { p: [side * 0.44, -0.08, -0.06], r: [0, side * -0.2, side * 0.1] });
          },
          { p: [side * 0.3, 0.05, -0.18] },
          { anim: (t) => ({ r: [0, 0, side * Math.sin(t * 6.5) * 0.45] }) },
        ),
      ),
      ball("#8b5cf6", 0.44, 0.48, 0.4, { p: [0, -0.5, 0] }, { jitter: 0.03 }),
      ball("#fde8c8", 0.29, 0.37, 0.2, { p: [0, -0.54, 0.26] }),
      cyl("#8b5cf6", 0.15, 0.17, 0.4, { p: [-0.24, -0.92, 0.05] }),
      cyl("#8b5cf6", 0.15, 0.17, 0.4, { p: [0.24, -0.92, 0.05] }),
      ball("#7c3aed", 0.19, 0.1, 0.28, { p: [-0.24, -1.1, 0.14] }),
      ball("#7c3aed", 0.19, 0.1, 0.28, { p: [0.24, -1.1, 0.14] }),
      armDown("#8b5cf6", "#a78bfa", -1),
      armWave("#8b5cf6", "#a78bfa", 1),
      ball("#8b5cf6", 0.47, 0.44, 0.42, { p: [0, 0.44, 0.02] }, { jitter: 0.03 }),
      ball("#a78bfa", 0.31, 0.22, 0.28, { p: [0, 0.3, 0.32] }),
      ball("#7c3aed", 0.06, 0.05, 0.05, { p: [-0.1, 0.42, 0.55] }, { outline: 0.01 }),
      ball("#7c3aed", 0.06, 0.05, 0.05, { p: [0.1, 0.42, 0.55] }, { outline: 0.01 }),
      cone("#f59e0b", 0.11, 0.42, { p: [-0.3, 0.86, -0.06], r: [0, 0, 0.45] }),
      cone("#f59e0b", 0.11, 0.42, { p: [0.3, 0.86, -0.06], r: [0, 0, -0.45] }),
      cone("#ffffff", 0.045, 0.15, { p: [-0.14, 0.17, 0.53], r: [Math.PI, 0, 0] }, { outline: 0.01 }),
      cone("#ffffff", 0.045, 0.15, { p: [0.14, 0.17, 0.53], r: [Math.PI, 0, 0] }, { outline: 0.01 }),
      ...eyes(0.19, 0.6, 0.4, 0.06),
      ...cheeks(0.34, 0.42, 0.36, 0.075),
      // Foginho saindo do focinho.
      cone("#f97316", 0.11, 0.36, { p: [0, 0.28, 0.72], r: [Math.PI / 2 + 0.25, 0, 0] }, {
        outline: 0.01,
        flat: true,
        alpha: 0.9,
        anim: (t) => ({ s: [1 + Math.sin(t * 11) * 0.25, 1 + Math.sin(t * 9) * 0.3, 1] }),
      }),
    ],
  }),

  fighter: () =>
    heroModel(
      { skin: "#f2c9a0", top: "#f8fafc", bottom: "#f1f5f9", shoe: "#c98a5a", hair: "#111827", arms: "none" },
      [
        armDown("#f8fafc", "#f2c9a0", -1),
        armWave("#f8fafc", "#f2c9a0", 1),
        cyl("#dc2626", 0.47, 0.47, 0.13, { p: [0, 0.82, 0] }, {}, 11),
        box("#dc2626", 0.1, 0.42, 0.04, { p: [0.44, 0.56, -0.26], r: [0.3, 0, -0.25] }, {
          anim: (t) => ({ r: [Math.sin(t * 4.4) * 0.22, 0, 0] }),
        }),
        box("#111827", 0.8, 0.13, 0.8, { p: [0, -0.62, 0] }, { outline: 0.015 }),
        box("#e2e8f0", 0.5, 0.12, 0.09, { p: [0, -0.16, 0.42], r: [0, 0, 0.6] }, { outline: 0.012 }),
        ball("#38bdf8", 0.15, 0.15, 0.15, { p: [-0.74, 0.3, 0.25] }, {
          outline: 0.01,
          flat: true,
          alpha: 0.9,
          anim: (t) => ({ s: [1 + Math.sin(t * 7) * 0.2, 1 + Math.sin(t * 7) * 0.2, 1] }),
        }),
      ],
      bob(0.07, 4.6, 0.05),
    ),

  footballer: () =>
    heroModel(
      { skin: "#c98a5a", top: "#facc15", bottom: "#1d4ed8", shoe: "#111827", hair: "#111827", arms: "wave", blush: true },
      [
        box("#16a34a", 0.56, 0.16, 0.09, { p: [0, -0.08, 0.42] }, { outline: 0.012 }),
        ball("#ffffff", 0.24, 0.24, 0.24, { p: [0.52, -0.92, 0.3] }, {
          anim: (t) => ({
            p: [Math.sin(t * 3.4) * 0.08, Math.abs(Math.sin(t * 3.4)) * 0.16, 0],
            r: [0, 0, -t * 2.2],
          }),
        }),
        ball("#111827", 0.09, 0.09, 0.06, { p: [0.52, -0.86, 0.5] }, { outline: 0.01 }),
        ball("#111827", 0.07, 0.07, 0.05, { p: [0.38, -1.0, 0.46] }, { outline: 0.01 }),
        ball("#111827", 0.07, 0.07, 0.05, { p: [0.66, -1.0, 0.46] }, { outline: 0.01 }),
      ],
      bob(0.08, 4.8, 0.05),
    ),

  skater: () =>
    heroModel(
      { skin: "#ffd9b3", top: "#dc2626", bottom: "#1d4ed8", shoe: "#f8fafc", hair: "#4a2c14", arms: "wave", blush: true },
      [
        ball("#111827", 0.46, 0.27, 0.43, { p: [0, 0.86, -0.04] }),
        cyl("#111827", 0.3, 0.34, 0.07, { p: [0, 0.82, -0.44], r: [-0.2, 0, 0], s: [1.1, 1, 0.75] }),
        box("#f59e0b", 1.05, 0.07, 0.36, { p: [0, -1.14, 0.08], r: [0, 0.35, 0] }, {
          anim: (t) => ({ r: [0, 0, Math.sin(t * 3.8) * 0.1] }),
        }),
        cyl("#f8fafc", 0.07, 0.07, 0.08, { p: [-0.34, -1.2, 0.2], r: [Math.PI / 2, 0, 0] }),
        cyl("#f8fafc", 0.07, 0.07, 0.08, { p: [0.34, -1.2, -0.04], r: [Math.PI / 2, 0, 0] }),
      ],
      (t) => ({
        p: [0, Math.abs(Math.sin(t * 3.8)) * 0.07, 0],
        r: [0, Math.sin(t * 0.9) * 0.34, Math.sin(t * 3.8) * 0.06],
      }),
    ),

};


/* ---------------- bonequinho sob medida (gerado pela IA) ----------------
 * A IA do app identifica o jogo e descreve o personagem/elemento dele
 * (nome, cores, cabelo, chapéu, roupa, item, acessório, animação);
 * aqui o modelo low-poly é montado a partir dessa descrição. É o
 * caminho principal pra jogo fora da biblioteca de personagens. */

export interface CustomPrimitive3D {
  shape: "box" | "sphere" | "cylinder" | "cone" | "gem" | "torus";
  color: string;
  p: [number, number, number];
  s: [number, number, number];
  r?: [number, number, number];
}

export interface MascotSpec3D {
  name: string;
  description: string;
  archetype: string;
  bodyColor: string;
  accentColor: string;
  secondaryColor?: string | null;
  skinColor: string;
  hairColor: string;
  hairStyle: string;
  hat: string;
  outfit: string;
  prop: string;
  accessory: string;
  animation: string;
  /** Quando archetype = "objeto", qual elemento icônico 3D montar. */
  objectShape?: string | null;
  /** Expressão facial nos bonequinhos: feliz, determinado, fofo, misterioso. */
  expression?: string | null;
  /** Nos objetos/elementos: true = rostinho fofo (ex.: Junimo/cogumelo); false = objeto limpo. */
  cuteFace?: boolean | null;
  /** PNG transparente recortado da foto enviada, renderizado em extrusão 3D real no WebGL! */
  cutoutDataUrl?: string | null;
  /** Peças geométricas livres compostas pela IA (até 16 primitivas 3D). */
  customParts?: CustomPrimitive3D[] | null;
}

function specRoot(spec: MascotSpec3D): (t: number) => Transform {
  switch (spec.animation) {
    case "flutuando":
      return floaty(0.1, 2.1);
    case "balancando":
      return (t) => ({
        p: [0, Math.abs(Math.sin(t * 2.2)) * 0.04, 0],
        r: [0, Math.sin(t * 0.85) * 0.34, Math.sin(t * 2.2) * 0.09],
      });
    case "girando":
      return (t) => ({
        p: [0, Math.abs(Math.sin(t * 3.4)) * 0.06, 0],
        r: [0, t * 1.5, Math.sin(t * 3.4) * 0.04],
      });
    case "acenando":
      return bob(0.07, 4.4, 0.05);
    default:
      return bob(0.085, 4.8, 0.055);
  }
}

function specPropArm(spec: MascotSpec3D): Part {
  const sleeve = spec.bodyColor;
  const skin = spec.skinColor;
  if (spec.prop === "arma") return gunArm(sleeve, skin, 1);
  if (spec.prop === "escudo") {
    return makePart(
      (b) => {
        addCylinder(b, sleeve, 0.14, 0.12, 0.52, { p: [0, -0.24, 0] });
        addBox(b, spec.accentColor, 0.56, 0.72, 0.08, { p: [0.2, -0.44, 0.16], r: [0, -0.35, 0] });
        addBox(b, "#f8fafc", 0.14, 0.52, 0.05, { p: [0.28, -0.44, 0.24], r: [0, -0.35, 0] });
      },
      { p: [0.44, 0.06, 0], r: [0, 0, 0.25] },
      { anim: (t) => ({ r: [Math.sin(t * 3.4) * 0.1, 0, 0] }) },
    );
  }
  if (spec.prop === "cajado" || spec.prop === "lanterna") {
    return makePart(
      (b) => {
        addCylinder(b, sleeve, 0.14, 0.12, 0.52, { p: [0, 0.24, 0] });
        addSphere(b, skin, { p: [0, 0.56, 0], s: [0.15, 0.15, 0.15] });
        addCylinder(b, "#92400e", 0.045, 0.05, 1.2, { p: [0, 1.02, 0] });
        if (spec.prop === "cajado") {
          addGem(b, spec.accentColor, { p: [0, 1.74, 0], s: [0.16, 0.24, 0.16] });
        } else {
          addBox(b, "#374151", 0.24, 0.3, 0.24, { p: [0, 1.68, 0] });
          addSphere(b, "#fde047", { p: [0, 1.68, 0.06], s: [0.09, 0.11, 0.09] });
        }
      },
      { p: [0.44, 0.08, 0], r: [0, 0, -0.35] },
      { anim: (t) => ({ r: [0, 0, Math.sin(t * 2.8) * 0.14] }) },
    );
  }
  if (spec.prop === "machado" || spec.prop === "martelo") {
    return makePart(
      (b) => {
        addCylinder(b, sleeve, 0.14, 0.12, 0.52, { p: [0, 0.24, 0] });
        addSphere(b, skin, { p: [0, 0.56, 0], s: [0.15, 0.15, 0.15] });
        addCylinder(b, "#92400e", 0.045, 0.045, 0.85, { p: [0, 1.0, 0] });
        if (spec.prop === "machado") {
          addBox(b, "#9ca3af", 0.42, 0.4, 0.06, { p: [0.2, 1.32, 0], r: [0, 0, -0.25] });
        } else {
          addBox(b, "#6b7280", 0.52, 0.3, 0.3, { p: [0, 1.42, 0] });
        }
      },
      { p: [0.44, 0.08, 0], r: [0, 0, -0.45] },
      { anim: (t) => ({ r: [0, 0, Math.sin(t * 3.4) * 0.2] }) },
    );
  }
  if (spec.prop === "arco") {
    return makePart(
      (b) => {
        addCylinder(b, sleeve, 0.14, 0.12, 0.52, { p: [0, 0.24, 0] });
        addSphere(b, skin, { p: [0, 0.56, 0], s: [0.15, 0.15, 0.15] });
        addTorus(b, "#92400e", 0.52, 0.04, { p: [0.1, 0.95, 0], r: [0, 0, -0.5] }, 12, 5);
        addCylinder(b, "#e2e8f0", 0.02, 0.02, 0.8, { p: [0.05, 0.95, 0.02], r: [0, 0, 1.15] });
      },
      { p: [0.44, 0.08, 0], r: [0, 0, -0.4] },
      { anim: (t) => ({ r: [0, 0, Math.sin(t * 3.2) * 0.16] }) },
    );
  }
  if (
    spec.prop === "espada" ||
    spec.prop === "katana" ||
    spec.prop === "chave" ||
    spec.prop === "gema"
  ) {
    return swordArm(
      sleeve,
      skin,
      1,
      spec.prop === "chave" || spec.prop === "gema" ? spec.accentColor : "#e2e8f0",
    );
  }
  if (spec.animation === "acenando") return armWave(sleeve, skin, 1);
  return armDown(sleeve, skin, 1);
}

function specHatParts(spec: MascotSpec3D): Part[] {
  switch (spec.hat) {
    case "bone":
      return [
        ball(spec.accentColor, 0.47, 0.28, 0.44, { p: [0, 0.84, -0.03] }),
        cyl(spec.accentColor, 0.32, 0.36, 0.07, { p: [0, 0.76, 0.42], r: [0.25, 0, 0], s: [1.15, 1, 0.75] }),
      ];
    case "capacete":
      return [
        ball(spec.accentColor, 0.5, 0.38, 0.47, { p: [0, 0.78, -0.02] }),
        cyl(spec.accentColor, 0.52, 0.54, 0.1, { p: [0, 0.66, 0] }, {}, 11),
      ];
    case "capacete-samurai":
      return [
        ball(spec.accentColor, 0.5, 0.36, 0.47, { p: [0, 0.8, -0.02] }),
        cone("#d4af37", 0.09, 0.5, { p: [-0.2, 1.14, 0.18], r: [0.2, 0, 0.45] }),
        cone("#d4af37", 0.09, 0.5, { p: [0.2, 1.14, 0.18], r: [0.2, 0, -0.45] }),
        box(spec.bodyColor, 0.7, 0.34, 0.08, { p: [0, 0.52, -0.42], r: [0.25, 0, 0] }),
      ];
    case "chapeu-pirata":
    case "chapeu-cowboy":
      return wideHat(spec.accentColor, 0.34);
    case "coroa":
      return [
        cyl("#facc15", 0.34, 0.38, 0.2, { p: [0, 0.94, 0] }, {}, 10),
        ...[0, 1, 2, 3, 4].map((i) => {
          const a = (i / 5) * Math.PI * 2;
          return cone("#facc15", 0.09, 0.26, {
            p: [Math.cos(a) * 0.32, 1.14, Math.sin(a) * 0.32],
          });
        }),
        ball(spec.accentColor, 0.07, 0.07, 0.05, { p: [0, 0.94, 0.38] }, { outline: 0.01, flat: true }),
      ];
    case "capuz":
      return [
        ball(spec.bodyColor, 0.52, 0.5, 0.48, { p: [0, 0.62, -0.1] }),
        cone(spec.bodyColor, 0.2, 0.44, { p: [0, 1.08, -0.24], r: [-0.6, 0, 0] }),
      ];
    case "chapeu-mago":
      return [
        ...wideHat(spec.bodyColor, 0.12),
        cone(spec.bodyColor, 0.34, 0.8, { p: [0.06, 1.34, -0.02], r: [0, 0, -0.22] }),
        ball("#facc15", 0.07, 0.07, 0.05, { p: [-0.18, 1.08, 0.3] }, { outline: 0.01, flat: true }),
      ];
    case "chifres":
      return [
        cone(spec.accentColor, 0.11, 0.46, { p: [-0.36, 0.94, -0.02], r: [0, 0, 0.5] }),
        cone(spec.accentColor, 0.11, 0.46, { p: [0.36, 0.94, -0.02], r: [0, 0, -0.5] }),
      ];
    case "orelhas":
      return [
        cone(spec.bodyColor, 0.15, 0.42, { p: [-0.32, 0.94, 0], r: [0, 0, 0.32] }),
        cone(spec.bodyColor, 0.15, 0.42, { p: [0.32, 0.94, 0], r: [0, 0, -0.32] }),
        cone("#f9a8d4", 0.08, 0.26, { p: [-0.32, 0.92, 0.07], r: [0, 0, 0.32] }, { outline: 0.01 }),
        cone("#f9a8d4", 0.08, 0.26, { p: [0.32, 0.92, 0.07], r: [0, 0, -0.32] }, { outline: 0.01 }),
      ];
    case "antena":
      return [
        cyl("#64748b", 0.035, 0.035, 0.36, { p: [0, 1.06, 0] }),
        ball(spec.accentColor, 0.1, 0.1, 0.1, { p: [0, 1.3, 0] }, {
          outline: 0.01,
          flat: true,
          anim: (t) => ({ s: [1 + Math.sin(t * 6) * 0.2, 1 + Math.sin(t * 6) * 0.2, 1] }),
        }),
      ];
    case "faixa":
      return [
        cyl(spec.accentColor, 0.47, 0.47, 0.14, { p: [0, 0.82, 0] }, {}, 11),
        box(spec.accentColor, 0.1, 0.42, 0.04, { p: [0.44, 0.56, -0.26], r: [0.3, 0, -0.25] }, {
          anim: (t) => ({ r: [Math.sin(t * 4.2) * 0.22, 0, 0] }),
        }),
      ];
    default:
      return [];
  }
}

function specHairParts(spec: MascotSpec3D): Part[] {
  if (spec.hat !== "nenhum" && spec.hat !== "faixa" && spec.hat !== "coroa") {
    return spec.hairStyle === "longo" ? longHair(spec.hairColor) : [];
  }
  switch (spec.hairStyle) {
    case "espetado":
      return spikyHair(spec.hairColor, 0.55);
    case "longo":
      return longHair(spec.hairColor);
    case "moicano":
      return [box(spec.hairColor, 0.14, 0.52, 0.72, { p: [0, 1.02, -0.02] })];
    case "coque":
      return [ball(spec.hairColor, 0.2, 0.2, 0.2, { p: [0, 1.04, -0.18] })];
    case "rabo-de-cavalo":
      return [
        makePart(
          (b) => addCylinder(b, spec.hairColor, 0.11, 0.16, 0.72, { p: [0, -0.3, -0.06], r: [0.25, 0, 0] }),
          { p: [0.18, 0.92, -0.36] },
          { anim: (t) => ({ r: [Math.sin(t * 3.8) * 0.18, 0, Math.sin(t * 3.8) * 0.1] }) },
        ),
      ];
    default:
      return [];
  }
}

function specAccessoryParts(spec: MascotSpec3D): Part[] {
  switch (spec.accessory) {
    case "capa":
      return [capePart(spec.accentColor)];
    case "asas":
      return ([1, -1] as const).map((side) =>
        makePart(
          (b) => {
            addBox(b, spec.accentColor, 0.72, 0.46, 0.07, { p: [side * 0.4, 0.2, -0.08], r: [0, side * -0.25, side * 0.45] });
            addBox(b, spec.bodyColor, 0.54, 0.34, 0.07, { p: [side * 0.42, -0.08, -0.04], r: [0, side * -0.2, side * 0.1] });
          },
          { p: [side * 0.3, 0.05, -0.2] },
          { anim: (t) => ({ r: [0, 0, side * Math.sin(t * 6.5) * 0.45] }) },
        ),
      );
    case "rabo":
      return [
        makePart(
          (b) => {
            addCylinder(b, spec.bodyColor, 0.08, 0.12, 0.62, { p: [0.18, 0.12, -0.06], r: [0.35, 0, -0.85] });
            addSphere(b, spec.accentColor, { p: [0.42, 0.34, -0.14], s: [0.13, 0.15, 0.13] });
          },
          { p: [0.38, -0.66, -0.3] },
          { anim: (t) => ({ r: [0, Math.sin(t * 6) * 0.5, 0] }) },
        ),
      ];
    case "cachecol":
      return [
        makePart((b) => addTorus(b, spec.accentColor, 0.34, 0.11), {
          p: [0, 0.14, 0.02],
          r: [Math.PI / 2 - 0.2, 0, 0],
        }),
        box(spec.accentColor, 0.2, 0.52, 0.07, { p: [0.3, -0.24, 0.36], r: [0.12, 0, -0.14] }, {
          anim: (t) => ({ r: [Math.sin(t * 3.6) * 0.14, 0, 0] }),
        }),
      ];
    case "oculos":
      return [
        box("#030712", 0.62, 0.17, 0.08, { p: [0, 0.58, 0.42] }, { outline: 0.012 }),
        box("#ffffff", 0.16, 0.035, 0.02, { p: [-0.18, 0.62, 0.47], r: [0, 0, -0.6] }, { outline: 0, flat: true, alpha: 0.65 }),
        box("#ffffff", 0.16, 0.035, 0.02, { p: [0.16, 0.62, 0.47], r: [0, 0, -0.6] }, { outline: 0, flat: true, alpha: 0.65 }),
      ];
    case "tapa-olho":
      return [
        ball("#111827", 0.11, 0.11, 0.06, { p: [0.18, 0.58, 0.42] }, { outline: 0.012 }),
        box("#111827", 0.56, 0.05, 0.04, { p: [0, 0.72, 0.42], r: [0, 0, -0.45] }, { outline: 0 }),
      ];
    case "barba":
      return [
        cone(spec.hairColor, 0.28, 0.56, { p: [0, 0.16, 0.3], r: [Math.PI - 0.2, 0, 0], s: [1, 1, 0.55] }),
      ];
    case "mascara":
      return [
        box(spec.accentColor, 0.64, 0.24, 0.08, { p: [0, 0.6, 0.41] }, { outline: 0.012 }),
        ball("#ffffff", 0.08, 0.07, 0.04, { p: [-0.17, 0.6, 0.46] }, { outline: 0, flat: true }),
        ball("#ffffff", 0.08, 0.07, 0.04, { p: [0.17, 0.6, 0.46] }, { outline: 0, flat: true }),
      ];
    case "brilho":
      return sparkles(spec.accentColor, 0.88, 0.55);
    default:
      return [];
  }
}

function specOutfitParts(spec: MascotSpec3D): Part[] {
  switch (spec.outfit) {
    case "armadura":
      return [
        box(spec.accentColor, 0.62, 0.56, 0.1, { p: [0, -0.24, 0.38] }, { outline: 0.012 }),
        ball(spec.accentColor, 0.23, 0.19, 0.23, { p: [-0.52, 0.14, 0] }),
        ball(spec.accentColor, 0.23, 0.19, 0.23, { p: [0.52, 0.14, 0] }),
        box("#374151", 0.8, 0.14, 0.8, { p: [0, -0.62, 0] }, { outline: 0.015 }),
      ];
    case "terno":
      return [
        box("#f8fafc", 0.34, 0.56, 0.09, { p: [0, -0.26, 0.4] }, { outline: 0.012 }),
        box(spec.accentColor, 0.11, 0.46, 0.05, { p: [0, -0.28, 0.46] }, { outline: 0.01 }),
      ];
    case "kimono":
      return [
        box(spec.accentColor, 0.56, 0.13, 0.09, { p: [0, -0.12, 0.42], r: [0, 0, 0.6] }, { outline: 0.012 }),
        box(spec.accentColor, 0.56, 0.13, 0.09, { p: [0, -0.12, 0.43], r: [0, 0, -0.6] }, { outline: 0.012 }),
        box(spec.accentColor, 0.8, 0.16, 0.8, { p: [0, -0.6, 0] }, { outline: 0.015 }),
      ];
    case "uniforme":
      return [
        box(spec.accentColor, 0.5, 0.14, 0.09, { p: [0, -0.06, 0.42] }, { outline: 0.012 }),
        box("#374151", 0.8, 0.13, 0.8, { p: [0, -0.62, 0] }, { outline: 0.015 }),
        ball("#facc15", 0.07, 0.07, 0.05, { p: [-0.18, -0.24, 0.46] }, { outline: 0.01 }),
      ];
    case "roupa-espacial":
      return [
        box("#cbd5e1", 0.62, 0.78, 0.34, { p: [0, -0.3, -0.44] }),
        box(spec.accentColor, 0.44, 0.3, 0.09, { p: [0, -0.26, 0.42] }, { outline: 0.012 }),
        ball("#7dd3fc", 0.56, 0.56, 0.54, { p: [0, 0.56, 0.02] }, {
          outline: 0.012,
          alpha: 0.3,
          flat: true,
        }),
      ];
    case "corrida":
      return [
        box(spec.accentColor, 0.62, 0.18, 0.09, { p: [0, -0.1, 0.42] }, { outline: 0.012 }),
        box("#f8fafc", 0.62, 0.12, 0.09, { p: [0, -0.34, 0.42] }, { outline: 0.012 }),
      ];
    case "capa":
      return [capePart(spec.accentColor)];
    case "tunica":
      return [
        box(spec.accentColor, 0.8, 0.14, 0.8, { p: [0, -0.6, 0] }, { outline: 0.015 }),
        ball(spec.accentColor, 0.09, 0.11, 0.05, { p: [0, -0.14, 0.45] }, { outline: 0.012 }),
      ];
    default:
      return [
        box(spec.accentColor, 0.56, 0.16, 0.09, { p: [0, -0.14, 0.42] }, { outline: 0.012 }),
      ];
  }
}

function specPropExtra(spec: MascotSpec3D): Part[] {
  if (spec.prop === "bola") {
    return [
      ball("#ffffff", 0.24, 0.24, 0.24, { p: [0.54, -0.92, 0.3] }, {
        anim: (t) => ({
          p: [Math.sin(t * 3.4) * 0.08, Math.abs(Math.sin(t * 3.4)) * 0.16, 0],
          r: [0, 0, -t * 2.2],
        }),
      }),
      ball(spec.accentColor, 0.1, 0.1, 0.06, { p: [0.54, -0.84, 0.5] }, { outline: 0.01 }),
    ];
  }
  if (spec.prop === "skate") {
    return [
      box(spec.accentColor, 1.05, 0.07, 0.36, { p: [0, -1.14, 0.08], r: [0, 0.35, 0] }, {
        anim: (t) => ({ r: [0, 0, Math.sin(t * 3.8) * 0.1] }),
      }),
      cyl("#f8fafc", 0.07, 0.07, 0.08, { p: [-0.34, -1.2, 0.2], r: [Math.PI / 2, 0, 0] }),
      cyl("#f8fafc", 0.07, 0.07, 0.08, { p: [0.34, -1.2, -0.04], r: [Math.PI / 2, 0, 0] }),
    ];
  }
  if (spec.prop === "gema") return sparkles(spec.accentColor, 0.9, 0.55);
  return [];
}

function specExpressionParts(spec: MascotSpec3D, headY = 0.56, faceZ = 0.43): Part[] {
  const expr = spec.expression ?? "feliz";
  const parts: Part[] = [];
  if (expr === "determinado") {
    parts.push(
      box("#111827", 0.16, 0.045, 0.03, { p: [-0.17, headY + 0.14, faceZ], r: [0, 0, -0.25] }, { outline: 0 }),
      box("#111827", 0.16, 0.045, 0.03, { p: [0.17, headY + 0.14, faceZ], r: [0, 0, 0.25] }, { outline: 0 }),
      box("#7c2d12", 0.14, 0.035, 0.03, { p: [0, headY - 0.15, faceZ] }, { outline: 0 }),
    );
  } else if (expr === "misterioso") {
    parts.push(
      ball(spec.accentColor, 0.06, 0.06, 0.03, { p: [-0.16, headY + 0.02, faceZ + 0.01] }, { outline: 0, flat: true }),
      ball(spec.accentColor, 0.06, 0.06, 0.03, { p: [0.16, headY + 0.02, faceZ + 0.01] }, { outline: 0, flat: true }),
    );
  } else if (expr === "fofo") {
    parts.push(
      ball("#fb7185", 0.09, 0.065, 0.03, { p: [-0.28, headY - 0.07, faceZ - 0.04] }, { outline: 0, alpha: 0.85 }),
      ball("#fb7185", 0.09, 0.065, 0.03, { p: [0.28, headY - 0.07, faceZ - 0.04] }, { outline: 0, alpha: 0.85 }),
      ball("#9f1239", 0.065, 0.055, 0.03, { p: [0, headY - 0.14, faceZ] }, { outline: 0 }),
    );
  } else {
    // feliz: sorrisinho simpático
    parts.push(
      box("#7c2d12", 0.11, 0.032, 0.03, { p: [-0.045, headY - 0.15, faceZ], r: [0, 0, -0.22] }, { outline: 0 }),
      box("#7c2d12", 0.11, 0.032, 0.03, { p: [0.045, headY - 0.15, faceZ], r: [0, 0, 0.22] }, { outline: 0 }),
    );
  }
  return parts;
}

/**
 * 14 elementos/objetos icônicos 3D low-poly cel-shading pra jogos onde
 * um objeto, relíquia, item ou símbolo famoso representa melhor o jogo.
 */
function specObjectModel(spec: MascotSpec3D): Model {
  const c1 = spec.bodyColor;
  const c2 = spec.accentColor;
  const c3 = spec.secondaryColor || spec.skinColor || "#fde68a";
  const shape = spec.objectShape || "cristal";
  const face = spec.cuteFace === true
    ? [
        ...eyes(0.16, 0.08, 0.44, 0.055),
        ...cheeks(0.3, -0.04, 0.4, 0.075),
        ball("#7c2d12", 0.05, 0.04, 0.03, { p: [0, -0.08, 0.45] }, { outline: 0 }),
      ]
    : [];
  const spinFloat = (t: number): Transform => ({
    p: [0, Math.sin(t * 2.3) * 0.11, 0],
    r: [Math.sin(t * 1.1) * 0.08, t * 0.7, Math.sin(t * 1.4) * 0.05],
  });

  switch (shape) {
    case "esfera":
      return {
        dist: 4.7,
        root: spinFloat,
        parts: [
          groundShadow(0.6, -1.14, 0.11, 2.3),
          // Metade superior, metade inferior e faixa central (tipo Pokébola / orbe)
          ball(c1, 0.62, 0.62, 0.62, { p: [0, 0.04, 0] }, { jitter: 0.02 }),
          cyl("#111827", 0.65, 0.65, 0.14, { p: [0, 0.04, 0] }, { outline: 0.015 }, 14),
          ball(c2, 0.61, 0.34, 0.61, { p: [0, -0.24, 0] }, { outline: 0.018 }),
          cyl("#111827", 0.22, 0.22, 0.1, { p: [0, 0.04, 0.59], r: [Math.PI / 2, 0, 0] }, { outline: 0.012 }, 12),
          ball(c3, 0.13, 0.13, 0.08, { p: [0, 0.04, 0.65] }, {
            outline: 0.01,
            flat: true,
            anim: (t) => ({ s: [1 + Math.sin(t * 4) * 0.12, 1 + Math.sin(t * 4) * 0.12, 1] }),
          }),
          ...face,
          ...sparkles(c3, 0.88, 0.55),
        ],
      };

    case "cubo":
      return {
        dist: 4.85,
        root: (t) => ({
          p: [0, Math.sin(t * 2.2) * 0.1, 0],
          r: [0.22 + Math.sin(t * 1.2) * 0.08, t * 0.65, Math.sin(t * 1.5) * 0.06],
        }),
        parts: [
          groundShadow(0.62, -1.14, 0.1, 2.2),
          box(c1, 1.04, 1.04, 1.04, { p: [0, 0.02, 0] }, { jitter: 0.03 }),
          // Faixas e cantoneiras estilizadas (Companion Cube / Bloco / Caixa)
          box(c2, 1.1, 0.2, 1.1, { p: [0, 0.02, 0] }, { outline: 0.015 }),
          box(c2, 0.2, 1.1, 1.1, { p: [0, 0.02, 0] }, { outline: 0.015 }),
          box(c2, 1.1, 1.1, 0.2, { p: [0, 0.02, 0] }, { outline: 0.015 }),
          ball(c3, 0.2, 0.2, 0.08, { p: [0, 0.02, 0.55] }, { outline: 0.012, flat: true }),
          ball(c3, 0.2, 0.2, 0.08, { p: [0, 0.02, -0.55] }, { outline: 0.012, flat: true }),
          ball(c3, 0.08, 0.2, 0.2, { p: [0.55, 0.02, 0] }, { outline: 0.012, flat: true }),
          ball(c3, 0.08, 0.2, 0.2, { p: [-0.55, 0.02, 0] }, { outline: 0.012, flat: true }),
          ...face,
          ...sparkles(c3, 0.92, 0.55),
        ],
      };

    case "pocao":
      return {
        dist: 4.85,
        root: floaty(0.09, 2.2),
        parts: [
          groundShadow(0.58, -1.14, 0.09, 2.2),
          // Líquido brilhante dentro do frasco
          ball(c1, 0.52, 0.48, 0.52, { p: [0, -0.3, 0] }, { jitter: 0.03 }),
          // Casca de vidro translúcida
          ball("#e0f2fe", 0.6, 0.56, 0.6, { p: [0, -0.26, 0] }, { outline: 0.02, alpha: 0.32, flat: true }),
          // Pescoço e boca do frasco
          cyl("#cbd5e1", 0.19, 0.22, 0.42, { p: [0, 0.4, 0] }, { outline: 0.018 }, 10),
          makePart((b) => addTorus(b, c2, 0.24, 0.07), { p: [0, 0.6, 0], r: [Math.PI / 2, 0, 0] }),
          // Rolha de cortiça
          cyl("#b45309", 0.16, 0.13, 0.26, { p: [0, 0.78, 0] }, {}, 9),
          // Faixa/etiqueta decorativa
          box(c2, 0.42, 0.22, 0.08, { p: [0, -0.28, 0.58] }, { outline: 0.012 }),
          // Bolhinhas mágicas subindo
          ball(c3, 0.08, 0.08, 0.08, { p: [-0.14, 0.02, 0.2] }, {
            outline: 0,
            flat: true,
            anim: (t) => ({ p: [0, ((t * 0.45) % 0.55) - 0.2, 0] }),
          }),
          ball(c3, 0.06, 0.06, 0.06, { p: [0.16, -0.1, 0.18] }, {
            outline: 0,
            flat: true,
            anim: (t) => ({ p: [0, (((t + 0.5) * 0.45) % 0.55) - 0.2, 0] }),
          }),
          ...face,
          ...sparkles(c3, 0.88, 0.45),
        ],
      };

    case "bau":
      return {
        dist: 5.0,
        root: (t) => ({
          p: [0, Math.abs(Math.sin(t * 2.8)) * 0.06, 0],
          r: [0.06, Math.sin(t * 0.9) * 0.32, Math.sin(t * 2.8) * 0.04],
        }),
        parts: [
          groundShadow(0.75, -1.14, 0.06, 2.8),
          // Base de madeira/corpo
          box(c1, 1.25, 0.68, 0.82, { p: [0, -0.58, 0] }, { jitter: 0.03 }),
          // Faixas metálicas
          box(c2, 1.3, 0.12, 0.86, { p: [0, -0.84, 0] }, { outline: 0.015 }),
          box(c2, 0.14, 0.72, 0.86, { p: [-0.46, -0.58, 0] }, { outline: 0.015 }),
          box(c2, 0.14, 0.72, 0.86, { p: [0.46, -0.58, 0] }, { outline: 0.015 }),
          // Tampa arqueada animada abrindo um pouquinho
          makePart(
            (b) => {
              addCylinder(b, c1, 0.41, 0.41, 1.25, { p: [0, 0.04, 0.36], r: [0, 0, Math.PI / 2] }, 10);
              addCylinder(b, c2, 0.44, 0.44, 0.14, { p: [-0.46, 0.04, 0.36], r: [0, 0, Math.PI / 2] }, 10);
              addCylinder(b, c2, 0.44, 0.44, 0.14, { p: [0.46, 0.04, 0.36], r: [0, 0, Math.PI / 2] }, 10);
              addBox(b, c2, 0.24, 0.26, 0.12, { p: [0, -0.08, 0.78] });
            },
            { p: [0, -0.22, -0.36] },
            { anim: (t) => ({ r: [-0.14 - Math.max(0, Math.sin(t * 2.2)) * 0.22, 0, 0] }) },
          ),
          // Luz dourada saindo do tesouro
          gem(c3, 0.22, 0.3, 0.22, { p: [0, -0.1, 0.06] }, {
            outline: 0.012,
            flat: true,
            anim: (t) => ({ p: [0, Math.sin(t * 3.5) * 0.08, 0], r: [0, t * 2, 0] }),
          }),
          ...sparkles(c3, 0.9, 0.4),
        ],
      };

    case "fogueira":
      return {
        dist: 5.0,
        root: (t) => ({ p: [0, 0, 0], r: [0, Math.sin(t * 0.7) * 0.28, 0] }),
        parts: [
          groundShadow(0.8, -1.14, 0.02, 2),
          // Pedrinhas em círculo
          ...Array.from({ length: 7 }, (_, i) => {
            const a = (i / 7) * Math.PI * 2;
            return ball("#6b7280", 0.22, 0.15, 0.2, {
              p: [Math.cos(a) * 0.62, -0.96, Math.sin(a) * 0.56],
            });
          }),
          // Lenha cruzada
          cyl("#78350f", 0.09, 0.1, 1.15, { p: [0, -0.88, 0], r: [0, 0.5, Math.PI / 2 - 0.18] }),
          cyl("#5c2808", 0.09, 0.1, 1.15, { p: [0, -0.88, 0], r: [0, -0.6, Math.PI / 2 + 0.18] }),
          // Chamas animadas em camadas
          cone(c1, 0.44, 0.95, { p: [0, -0.38, 0] }, {
            outline: 0.016,
            flat: true,
            anim: (t) => ({
              s: [1 + Math.sin(t * 9) * 0.08, 1 + Math.cos(t * 11) * 0.14, 1],
              r: [0, t * 0.8, Math.sin(t * 7) * 0.08],
            }),
          }),
          cone(c2, 0.26, 0.65, { p: [0.04, -0.44, 0.05] }, {
            outline: 0,
            flat: true,
            anim: (t) => ({
              s: [1 + Math.cos(t * 10) * 0.1, 1 + Math.sin(t * 12) * 0.16, 1],
            }),
          }),
          // Espada cravada no meio (estilo Bonfire!)
          makePart(
            (b) => {
              addBox(b, "#cbd5e1", 0.12, 1.35, 0.05, { p: [0, 0.22, 0] });
              addBox(b, "#94a3b8", 0.48, 0.09, 0.1, { p: [0, 0.68, 0] });
              addCylinder(b, "#475569", 0.05, 0.05, 0.36, { p: [0, 0.9, 0] });
              addSphere(b, c3, { p: [0, 1.1, 0], s: [0.09, 0.09, 0.09] });
            },
            { p: [0, -0.1, 0], r: [0.08, 0.2, -0.14] },
          ),
          ...sparkles(c2, 0.78, 0.6),
        ],
      };

    case "espada-pedestal":
      return {
        dist: 5.1,
        root: (t) => ({ p: [0, 0, 0], r: [0, Math.sin(t * 0.8) * 0.35, 0] }),
        parts: [
          groundShadow(0.75, -1.14, 0.02, 2),
          // Pedestal de pedra
          cyl("#64748b", 0.54, 0.72, 0.56, { p: [0, -0.84, 0] }, { jitter: 0.04 }, 7),
          cyl("#94a3b8", 0.46, 0.52, 0.14, { p: [0, -0.52, 0] }, { jitter: 0.03 }, 7),
          // Espada lendária brilhante
          makePart(
            (b) => {
              addBox(b, "#e2e8f0", 0.16, 1.35, 0.06, { p: [0, 0.14, 0] });
              addBox(b, c1, 0.72, 0.14, 0.12, { p: [0, 0.54, 0] });
              addGem(b, c2, { p: [0, 0.54, 0.08], s: [0.11, 0.14, 0.07] });
              addCylinder(b, c1, 0.065, 0.065, 0.42, { p: [0, 0.82, 0] });
              addSphere(b, c2, { p: [0, 1.08, 0], s: [0.12, 0.12, 0.12] });
            },
            { p: [0, 0.02, 0], r: [0, 0, -0.06] },
            { anim: (t) => ({ p: [0, Math.sin(t * 2.2) * 0.04, 0] }) },
          ),
          ...sparkles(c2, 0.88, 0.65),
        ],
      };

    case "estrela":
      return {
        dist: 4.85,
        root: spinFloat,
        parts: [
          groundShadow(0.56, -1.14, 0.11, 2.3),
          ball(c1, 0.42, 0.42, 0.32, { p: [0, 0.04, 0] }, { jitter: 0.03 }),
          ...[0, 1, 2, 3, 4].map((i) => {
            const a = (i / 5) * Math.PI * 2;
            return cone(c1, 0.26, 0.62, {
              p: [Math.sin(a) * 0.52, 0.04 + Math.cos(a) * 0.52, 0],
              r: [0, 0, -a],
            });
          }),
          ball(c2, 0.18, 0.18, 0.36, { p: [0, 0.04, 0] }, { outline: 0.012, flat: true }),
          ...face,
          ...sparkles(c3, 0.95, 0.6),
        ],
      };

    case "trofeu":
      return {
        dist: 4.95,
        root: (t) => ({
          p: [0, Math.sin(t * 2.2) * 0.07, 0],
          r: [0, t * 0.85, Math.sin(t * 2.2) * 0.04],
        }),
        parts: [
          groundShadow(0.6, -1.14, 0.07, 2.2),
          // Base
          box("#1e293b", 0.72, 0.28, 0.72, { p: [0, -0.92, 0] }),
          box(c2, 0.42, 0.12, 0.06, { p: [0, -0.92, 0.37] }, { outline: 0.01, flat: true }),
          // Haste + taça
          cyl(c1, 0.14, 0.22, 0.42, { p: [0, -0.58, 0] }, {}, 10),
          cyl(c1, 0.52, 0.22, 0.78, { p: [0, 0.02, 0] }, { jitter: 0.03 }, 12),
          // Alças laterais
          makePart((b) => addTorus(b, c1, 0.24, 0.06), { p: [-0.46, 0.08, 0] }),
          makePart((b) => addTorus(b, c1, 0.24, 0.06), { p: [0.46, 0.08, 0] }),
          // Gema no centro
          gem(c2, 0.15, 0.2, 0.1, { p: [0, 0.06, 0.42] }, { outline: 0.012, flat: true }),
          ...sparkles(c3, 0.92, 0.55),
        ],
      };

    case "planta":
      return {
        dist: 4.85,
        root: (t) => ({
          p: [0, Math.abs(Math.sin(t * 2.8)) * 0.05, 0],
          r: [0, Math.sin(t * 0.85) * 0.28, Math.sin(t * 2.8) * 0.08],
        }),
        parts: [
          groundShadow(0.62, -1.14, 0.05, 2.8),
          // Vaso / caule fofo
          cyl(c3, 0.34, 0.24, 0.48, { p: [0, -0.78, 0] }, {}, 10),
          cyl(c1, 0.1, 0.12, 0.72, { p: [0, -0.22, 0] }, {}, 8),
          // Folhas e broto/cogumelo
          ball(c1, 0.42, 0.16, 0.26, { p: [-0.36, -0.14, 0.05], r: [0, 0, 0.45] }),
          ball(c1, 0.42, 0.16, 0.26, { p: [0.36, -0.14, 0.05], r: [0, 0, -0.45] }),
          ball(c2, 0.5, 0.36, 0.48, { p: [0, 0.36, 0] }, { jitter: 0.03 }),
          ball("#ffffff", 0.12, 0.12, 0.08, { p: [-0.22, 0.46, 0.38] }, { outline: 0.01 }),
          ball("#ffffff", 0.1, 0.1, 0.08, { p: [0.24, 0.42, 0.38] }, { outline: 0.01 }),
          ball("#ffffff", 0.13, 0.1, 0.12, { p: [0, 0.68, 0.1] }, { outline: 0.01 }),
          ...face,
          ...sparkles(c3, 0.86, 0.55),
        ],
      };

    case "nave":
      return {
        dist: 5.1,
        root: (t) => ({
          p: [0, Math.sin(t * 2.8) * 0.1, 0],
          r: [0.18 + Math.sin(t * 1.4) * 0.06, -0.45 + Math.sin(t * 0.9) * 0.32, Math.sin(t * 2.2) * 0.12],
        }),
        parts: [
          groundShadow(0.68, -1.16, 0.1, 2.8),
          // Fuselagem principal
          cone(c1, 0.42, 1.4, { p: [0, 0.12, 0] }, { jitter: 0.03 }, 10),
          cyl(c1, 0.42, 0.34, 0.42, { p: [0, -0.68, 0] }, {}, 10),
          // Cabine de vidro brilhante
          ball("#7dd3fc", 0.22, 0.28, 0.22, { p: [0, 0.1, 0.28] }, { outline: 0.015 }),
          // Asas laterais
          box(c2, 1.55, 0.08, 0.52, { p: [0, -0.46, -0.06], r: [0.1, 0, 0] }),
          box(c2, 0.09, 0.52, 0.46, { p: [0, -0.42, -0.36], r: [-0.25, 0, 0] }),
          // Chama animada do propulsor
          cone("#f97316", 0.24, 0.58, { p: [0, -1.12, 0], r: [Math.PI, 0, 0] }, {
            outline: 0,
            flat: true,
            anim: (t) => ({ s: [1, 0.8 + Math.sin(t * 14) * 0.28, 1] }),
          }),
          cone("#fde047", 0.14, 0.36, { p: [0, -1.04, 0], r: [Math.PI, 0, 0] }, {
            outline: 0,
            flat: true,
          }),
          ...sparkles(c3, 0.92, 0.5),
        ],
      };

    case "caveira":
      return {
        dist: 4.85,
        root: floaty(0.11, 2.1),
        parts: [
          groundShadow(0.56, -1.14, 0.11, 2.1),
          ball(c1, 0.56, 0.52, 0.52, { p: [0, 0.18, 0] }, { jitter: 0.02 }),
          box(c1, 0.62, 0.36, 0.44, { p: [0, -0.32, 0.08] }),
          // Olhos escuros com brilho místico
          ball("#111827", 0.15, 0.17, 0.08, { p: [-0.2, 0.18, 0.46] }, { outline: 0 }),
          ball("#111827", 0.15, 0.17, 0.08, { p: [0.2, 0.18, 0.46] }, { outline: 0 }),
          ball(c2, 0.065, 0.065, 0.05, { p: [-0.2, 0.18, 0.53] }, {
            outline: 0,
            flat: true,
            anim: (t) => ({ s: [1 + Math.sin(t * 4) * 0.2, 1 + Math.sin(t * 4) * 0.2, 1] }),
          }),
          ball(c2, 0.065, 0.065, 0.05, { p: [0.2, 0.18, 0.53] }, {
            outline: 0,
            flat: true,
            anim: (t) => ({ s: [1 + Math.sin(t * 4) * 0.2, 1 + Math.sin(t * 4) * 0.2, 1] }),
          }),
          cone("#111827", 0.07, 0.14, { p: [0, -0.02, 0.5] }, { outline: 0 }),
          box("#111827", 0.06, 0.18, 0.04, { p: [-0.14, -0.38, 0.31] }, { outline: 0 }),
          box("#111827", 0.06, 0.18, 0.04, { p: [0, -0.38, 0.31] }, { outline: 0 }),
          box("#111827", 0.06, 0.18, 0.04, { p: [0.14, -0.38, 0.31] }, { outline: 0 }),
          ...sparkles(c2, 0.88, 0.55),
        ],
      };

    case "livro":
      return {
        dist: 4.95,
        root: floaty(0.1, 2.0),
        parts: [
          groundShadow(0.66, -1.14, 0.1, 2.0),
          // Capa esquerda e direita abertas em V suave
          box(c1, 0.72, 0.08, 0.92, { p: [-0.36, -0.18, 0], r: [0.22, 0, -0.3] }),
          box(c1, 0.72, 0.08, 0.92, { p: [0.36, -0.18, 0], r: [0.22, 0, 0.3] }),
          // Páginas creme
          box("#fef3c7", 0.64, 0.12, 0.82, { p: [-0.32, -0.08, 0], r: [0.22, 0, -0.26] }, { outline: 0.015 }),
          box("#fef3c7", 0.64, 0.12, 0.82, { p: [0.32, -0.08, 0], r: [0.22, 0, 0.26] }, { outline: 0.015 }),
          // Lombada dourada
          cyl(c2, 0.09, 0.09, 0.94, { p: [0, -0.3, 0], r: [Math.PI / 2 + 0.22, 0, 0] }),
          // Runa / gema mágica flutuando acima das páginas
          gem(c2, 0.18, 0.28, 0.18, { p: [0, 0.42, 0.08] }, {
            outline: 0.015,
            flat: true,
            anim: (t) => ({ p: [0, Math.sin(t * 3.2) * 0.08, 0], r: [0, t * 2.2, 0] }),
          }),
          ...sparkles(c3, 0.9, 0.5),
        ],
      };

    case "emblema-octogono": {
      // Emblema octogonal em 8 gomos alternados 3D (estilo Umbrella Corp!)
      const wedges = Array.from({ length: 8 }, (_, i) => {
        const a0 = (i / 8) * Math.PI * 2 - Math.PI / 8;
        const a1 = ((i + 1) / 8) * Math.PI * 2 - Math.PI / 8;
        const r = 0.72;
        const th = 0.16;
        const col = hexColor(i % 2 === 0 ? c1 : c2);
        return makePart(
          (b) => {
            const p0f: Vec3 = [0, 0, th];
            const p1f: Vec3 = [Math.cos(a0) * r, Math.sin(a0) * r, th];
            const p2f: Vec3 = [Math.cos(a1) * r, Math.sin(a1) * r, th];
            const p0b: Vec3 = [0, 0, -th];
            const p1b: Vec3 = [Math.cos(a0) * r, Math.sin(a0) * r, -th];
            const p2b: Vec3 = [Math.cos(a1) * r, Math.sin(a1) * r, -th];
            b.tri(p0f, p1f, p2f, col);
            b.tri(p0b, p2b, p1b, col);
            b.quad(p1f, p1b, p2b, p2f, col);
          },
          { p: [0, 0.06, 0] },
          { outline: 0.014 },
        );
      });
      return {
        dist: 4.75,
        root: spinFloat,
        parts: [
          groundShadow(0.62, -1.14, 0.11, 2.3),
          ...wedges,
          cyl("#111827", 0.14, 0.14, 0.35, { p: [0, 0.06, 0], r: [Math.PI / 2, 0, 0] }, { outline: 0.01 }, 8),
          ...sparkles(c1, 0.92, 0.58),
        ],
      };
    }

    case "triforce": {
      const triPrism = (px: number, py: number) =>
        cyl(c1, 0.36, 0.36, 0.18, { p: [px, py, 0], r: [Math.PI / 2, 0, Math.PI / 6] }, { jitter: 0.04 }, 3);
      return {
        dist: 4.9,
        root: spinFloat,
        parts: [
          groundShadow(0.62, -1.14, 0.11, 2.3),
          triPrism(0, 0.38),
          triPrism(-0.34, -0.22),
          triPrism(0.34, -0.22),
          ...sparkles(c2, 0.95, 0.62),
        ],
      };
    }

    case "coracao":
      return {
        dist: 4.75,
        root: spinFloat,
        parts: [
          groundShadow(0.56, -1.14, 0.11, 2.3),
          ball(c1, 0.36, 0.36, 0.28, { p: [-0.26, 0.24, 0] }),
          ball(c1, 0.36, 0.36, 0.28, { p: [0.26, 0.24, 0] }),
          cone(c1, 0.58, 0.82, { p: [0, -0.26, 0], r: [Math.PI, 0, 0], s: [1, 1, 0.5] }, {}, 10),
          ball(c2, 0.12, 0.16, 0.08, { p: [-0.3, 0.36, 0.24], r: [0, 0, 0.4] }, { outline: 0, flat: true, alpha: 0.85 }),
          ...face,
          ...sparkles(c3, 0.9, 0.55),
        ],
      };

    case "escudo":
      return {
        dist: 4.85,
        root: spinFloat,
        parts: [
          groundShadow(0.6, -1.14, 0.11, 2.3),
          box(c1, 0.96, 0.78, 0.2, { p: [0, 0.16, 0] }, { jitter: 0.03 }),
          cone(c1, 0.68, 0.64, { p: [0, -0.54, 0], r: [Math.PI, Math.PI / 4, 0], s: [1, 1, 0.26] }, {}, 4),
          box(c2, 1.04, 0.14, 0.24, { p: [0, 0.56, 0] }, { outline: 0.015 }),
          box(c2, 0.18, 0.88, 0.24, { p: [0, 0.04, 0.02] }, { outline: 0.012 }),
          box(c2, 0.82, 0.18, 0.24, { p: [0, 0.18, 0.02] }, { outline: 0.012 }),
          gem(c3, 0.14, 0.18, 0.1, { p: [0, 0.18, 0.16] }, { outline: 0.01, flat: true }),
          ...sparkles(c3, 0.92, 0.55),
        ],
      };

    case "disco":
      return {
        dist: 4.85,
        root: spinFloat,
        parts: [
          groundShadow(0.6, -1.14, 0.11, 2.3),
          makePart((b) => addTorus(b, c1, 0.56, 0.14), { p: [0, 0.04, 0] }),
          cyl(c2, 0.44, 0.44, 0.1, { p: [0, 0.04, 0], r: [Math.PI / 2, 0, 0] }, { outline: 0.014, alpha: 0.85, flat: true }, 14),
          gem(c3, 0.18, 0.24, 0.14, { p: [0, 0.04, 0.08] }, { outline: 0.012, flat: true }),
          ...face,
          ...sparkles(c3, 0.94, 0.58),
        ],
      };

    default:
      // Cristal facetado elegante (com ou sem rostinho fofo)
      return {
        dist: 4.85,
        root: floaty(0.11, 2.1),
        parts: [
          groundShadow(0.6, -1.14, 0.11, 2.1),
          gem(c1, 0.44, 0.78, 0.44, { p: [0, 0.04, 0] }, {
            outline: 0.02,
            anim: (t) => ({ r: [0, t * 0.85, 0] }),
          }),
          gem(c2, 0.18, 0.34, 0.18, { p: [-0.54, -0.36, 0.08], r: [0, 0, 0.4] }, {
            anim: (t) => ({ p: [0, Math.sin(t * 3 + 1) * 0.06, 0] }),
          }),
          gem(c2, 0.15, 0.28, 0.15, { p: [0.54, -0.44, 0.1], r: [0, 0, -0.42] }, {
            anim: (t) => ({ p: [0, Math.sin(t * 3 + 2.5) * 0.06, 0] }),
          }),
          cyl(c3, 0.38, 0.24, 0.16, { p: [0, -0.9, 0] }, {}, 8),
          ...face,
          ...sparkles(c2, 0.88, 0.55),
        ],
      };
  }
}

function clampNum(n: number, min: number, max: number): number {
  return Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : 0;
}

function modelFromCustomParts(spec: MascotSpec3D): Model {
  const parts: Part[] = [groundShadow(0.65, -1.14, 0.08, 2.4)];
  for (const item of (spec.customParts ?? []).slice(0, 18)) {
    const col = /^#[0-9a-fA-F]{6}$/.test(item.color) ? item.color : spec.bodyColor;
    const p: Vec3 = [
      clampNum(item.p[0], -1.2, 1.2),
      clampNum(item.p[1], -1.0, 1.2),
      clampNum(item.p[2], -1.0, 1.0),
    ];
    const s: Vec3 = [
      clampNum(item.s[0], 0.05, 1.8),
      clampNum(item.s[1], 0.05, 1.8),
      clampNum(item.s[2], 0.05, 1.8),
    ];
    const r: Vec3 = item.r
      ? [
          clampNum(item.r[0], -6.3, 6.3),
          clampNum(item.r[1], -6.3, 6.3),
          clampNum(item.r[2], -6.3, 6.3),
        ]
      : [0, 0, 0];
    switch (item.shape) {
      case "sphere":
        parts.push(ball(col, s[0] * 0.5, s[1] * 0.5, s[2] * 0.5, { p, r }));
        break;
      case "cylinder":
        parts.push(cyl(col, s[0] * 0.5, s[2] * 0.5, s[1], { p, r }));
        break;
      case "cone":
        parts.push(cone(col, s[0] * 0.5, s[1], { p, r }));
        break;
      case "gem":
        parts.push(gem(col, s[0] * 0.5, s[1] * 0.5, s[2] * 0.5, { p, r }));
        break;
      case "torus":
        parts.push(
          makePart((b) => addTorus(b, col, s[0] * 0.45, Math.max(0.04, s[1] * 0.18)), { p, r }),
        );
        break;
      default:
        parts.push(box(col, s[0], s[1], s[2], { p, r }));
        break;
    }
  }
  parts.push(...sparkles(spec.accentColor, 0.92, 0.55));
  return {
    dist: 5.0,
    root: specRoot(spec),
    parts,
  };
}

function modelFromSpec(spec: MascotSpec3D): Model {
  if (spec.customParts && spec.customParts.length >= 2) {
    return modelFromCustomParts(spec);
  }
  const root = specRoot(spec);
  if (spec.archetype === "objeto") {
    return specObjectModel(spec);
  }
  if (spec.archetype === "veiculo") {
    const trim = spec.secondaryColor || "#f8fafc";
    return {
      dist: 5.15,
      targetY: -0.35,
      root: (t) => ({
        p: [0, Math.abs(Math.sin(t * 6)) * 0.035, 0],
        r: [0, -0.58 + Math.sin(t * 0.9) * 0.3, Math.sin(t * 6) * 0.02],
      }),
      parts: [
        groundShadow(0.85, -1.16, 0.035, 6),
        box(spec.bodyColor, 1.62, 0.44, 0.82, { p: [0, -0.6, 0] }, { jitter: 0.03 }),
        box(spec.accentColor, 0.52, 0.3, 0.8, { p: [0.72, -0.52, 0], r: [0, 0, -0.18] }),
        box(spec.bodyColor, 0.9, 0.44, 0.74, { p: [-0.08, -0.18, 0] }),
        box("#bae6fd", 0.72, 0.32, 0.76, { p: [-0.08, -0.16, 0] }, { outline: 0.015 }),
        box(trim, 1.64, 0.09, 0.84, { p: [0, -0.72, 0] }, { outline: 0.012 }),
        box("#1f2937", 0.34, 0.07, 0.88, { p: [-0.88, -0.2, 0], r: [0, 0, 0.16] }),
        ball("#fde68a", 0.09, 0.09, 0.09, { p: [0.86, -0.52, -0.26] }, { outline: 0.012, flat: true }),
        ball("#fde68a", 0.09, 0.09, 0.09, { p: [0.86, -0.52, 0.26] }, { outline: 0.012, flat: true }),
        ball("#ef4444", 0.08, 0.08, 0.08, { p: [-0.84, -0.54, -0.26] }, { outline: 0.01, flat: true }),
        ball("#ef4444", 0.08, 0.08, 0.08, { p: [-0.84, -0.54, 0.26] }, { outline: 0.01, flat: true }),
        ...([0.52, -0.52] as const).flatMap((x) =>
          ([0.38, -0.38] as const).map((z) =>
            makePart(
              (b) => {
                addCylinder(b, "#111827", 0.25, 0.25, 0.17, { r: [Math.PI / 2, 0, 0] }, 10);
                addCylinder(b, "#e5e7eb", 0.12, 0.12, 0.19, { r: [Math.PI / 2, 0, 0] }, 8);
                addBox(b, "#6b7280", 0.4, 0.07, 0.2);
                addBox(b, "#6b7280", 0.07, 0.4, 0.2);
              },
              { p: [x, -0.92, z] },
              { anim: (t) => ({ r: [0, 0, -t * 7] }) },
            ),
          ),
        ),
        ...(spec.cuteFace === true ? eyes(0.14, -0.18, 0.41, 0.05) : []),
      ],
    };
  }
  if (spec.archetype === "robo") {
    const trim = spec.secondaryColor || "#38bdf8";
    return {
      dist: 4.9,
      root,
      parts: [
        groundShadow(0.6, -1.14, 0.05, 3.6),
        cyl("#64748b", 0.15, 0.17, 0.44, { p: [-0.2, -0.86, 0] }),
        cyl("#64748b", 0.15, 0.17, 0.44, { p: [0.2, -0.86, 0] }),
        box("#374151", 0.34, 0.16, 0.48, { p: [-0.2, -1.1, 0.06] }),
        box("#374151", 0.34, 0.16, 0.48, { p: [0.2, -1.1, 0.06] }),
        box(spec.bodyColor, 0.86, 0.82, 0.62, { p: [0, -0.3, 0] }, { jitter: 0.02 }),
        box(spec.accentColor, 0.5, 0.42, 0.07, { p: [0, -0.28, 0.33] }, { outline: 0.012, flat: true, alpha: 0.92 }),
        ball(trim, 0.11, 0.11, 0.06, { p: [0, -0.28, 0.38] }, { outline: 0, flat: true }),
        // Mochila/reator traseiro
        box("#475569", 0.56, 0.56, 0.24, { p: [0, -0.28, -0.4] }),
        armDown(spec.bodyColor, spec.accentColor, -1),
        specPropArm(spec),
        box(spec.bodyColor, 0.86, 0.74, 0.72, { p: [0, 0.52, 0] }, { jitter: 0.02 }),
        box("#0f172a", 0.68, 0.42, 0.07, { p: [0, 0.56, 0.37] }, { outline: 0.012 }),
        ball(trim, 0.095, 0.115, 0.05, { p: [-0.18, 0.6, 0.42] }, { outline: 0, flat: true }),
        ball(trim, 0.095, 0.115, 0.05, { p: [0.18, 0.6, 0.42] }, { outline: 0, flat: true }),
        box(trim, 0.26, 0.045, 0.04, { p: [0, 0.4, 0.42] }, { outline: 0, flat: true }),
        ...specHatParts(spec),
        ...specAccessoryParts(spec),
      ],
    };
  }
  if (spec.archetype === "fantasma") {
    return {
      dist: 4.85,
      root: floaty(0.11, 2.2),
      parts: [
        groundShadow(0.55, -1.14, 0.11, 2.2),
        ...([1, -1] as const).map((side) =>
          makePart(
            (b) => addSphere(b, spec.bodyColor, { p: [side * 0.12, 0.05, 0], s: [0.15, 0.24, 0.13] }),
            { p: [side * 0.46, 0.05, 0], r: [0, 0, side * 0.5] },
            { anim: (t) => ({ r: [0, 0, side * Math.sin(t * 3.4 + side) * 0.35] }) },
          ),
        ),
        cyl(spec.bodyColor, 0.45, 0.52, 0.8, { p: [0, -0.42, 0] }, { jitter: 0.02 }, 10),
        ball(spec.bodyColor, 0.48, 0.5, 0.44, { p: [0, 0.28, 0] }),
        ...Array.from({ length: 6 }, (_, i) => {
          const a = (i / 6) * Math.PI * 2;
          return cone(spec.bodyColor, 0.15, 0.32, {
            p: [Math.cos(a) * 0.4, -0.92, Math.sin(a) * 0.4],
            r: [Math.PI, 0, 0],
          }, {
            anim: (t) => ({ p: [0, Math.sin(t * 3.4 + i * 1.1) * 0.045, 0] }),
          });
        }),
        ball("#111827", 0.068, 0.105, 0.04, { p: [-0.17, 0.36, 0.41] }, { outline: 0 }),
        ball("#111827", 0.068, 0.105, 0.04, { p: [0.17, 0.36, 0.41] }, { outline: 0 }),
        ball("#ffffff", 0.026, 0.026, 0.02, { p: [-0.15, 0.4, 0.45] }, { outline: 0, flat: true }),
        ball("#ffffff", 0.026, 0.026, 0.02, { p: [0.19, 0.4, 0.45] }, { outline: 0, flat: true }),
        ball(spec.accentColor, 0.07, 0.09, 0.04, { p: [0, 0.14, 0.42] }, { outline: 0 }),
        ...cheeks(0.32, 0.2, 0.36),
        ...specHatParts(spec),
        ...sparkles(spec.accentColor, 0.82, 0.55),
      ],
    };
  }
  if (spec.archetype === "animal" || spec.archetype === "criatura" || spec.archetype === "monstro") {
    const monster = spec.archetype === "monstro";
    const defaultEars =
      spec.hat === "nenhum" && !monster
        ? [
            cone(spec.bodyColor, 0.15, 0.38, { p: [-0.3, 0.86, 0], r: [0, 0, 0.32] }),
            cone(spec.bodyColor, 0.15, 0.38, { p: [0.3, 0.86, 0], r: [0, 0, -0.32] }),
            cone("#f9a8d4", 0.08, 0.22, { p: [-0.3, 0.84, 0.07], r: [0, 0, 0.32] }, { outline: 0.01 }),
            cone("#f9a8d4", 0.08, 0.22, { p: [0.3, 0.84, 0.07], r: [0, 0, -0.32] }, { outline: 0.01 }),
          ]
        : [];
    return {
      dist: 5.0,
      root,
      parts: [
        groundShadow(0.66, -1.14, 0.06, 4),
        // Rabinho animado abanando
        makePart(
          (b) => addCone(b, spec.bodyColor, 0.16, 0.72, { p: [0.12, 0.1, -0.1], r: [0.7, 0, -0.9] }),
          { p: [0.34, -0.62, -0.32] },
          { anim: (t) => ({ r: [0, Math.sin(t * 6.5) * 0.42, 0] }) },
        ),
        ball(spec.bodyColor, 0.47, 0.51, 0.43, { p: [0, -0.5, 0] }, { jitter: 0.03 }),
        ball(spec.skinColor, 0.31, 0.38, 0.2, { p: [0, -0.54, 0.28] }),
        cyl(spec.bodyColor, 0.16, 0.18, 0.42, { p: [-0.24, -0.92, 0.05] }),
        cyl(spec.bodyColor, 0.16, 0.18, 0.42, { p: [0.24, -0.92, 0.05] }),
        ball(spec.accentColor, 0.2, 0.1, 0.3, { p: [-0.24, -1.1, 0.14] }),
        ball(spec.accentColor, 0.2, 0.1, 0.3, { p: [0.24, -1.1, 0.14] }),
        armDown(spec.bodyColor, spec.skinColor, -1),
        specPropArm(spec),
        ball(spec.bodyColor, 0.5, 0.46, 0.44, { p: [0, 0.46, 0.02] }, { jitter: 0.03 }),
        ball(spec.skinColor, 0.32, 0.23, 0.29, { p: [0, 0.31, 0.33] }),
        ball(spec.accentColor, 0.08, 0.06, 0.06, { p: [0, 0.42, 0.57] }, { outline: 0.01 }),
        ...(monster
          ? [
              cone("#ffffff", 0.05, 0.18, { p: [-0.15, 0.17, 0.54], r: [Math.PI, 0, 0] }, { outline: 0.01 }),
              cone("#ffffff", 0.05, 0.18, { p: [0.15, 0.17, 0.54], r: [Math.PI, 0, 0] }, { outline: 0.01 }),
              cone(spec.accentColor, 0.11, 0.42, { p: [-0.32, 0.88, -0.04], r: [0, 0, 0.45] }),
              cone(spec.accentColor, 0.11, 0.42, { p: [0.32, 0.88, -0.04], r: [0, 0, -0.45] }),
            ]
          : defaultEars),
        ...eyes(0.19, 0.61, 0.41, 0.062),
        ...cheeks(0.35, 0.43, 0.37, 0.08),
        ...specHatParts(spec),
        ...specAccessoryParts(spec),
        ...specPropExtra(spec),
      ],
    };
  }
  // Humanoide: chibi base bem fofo com expressão, cor secundária, roupa, cabelo, chapéu, item e acessório.
  const shoeColor = spec.secondaryColor || "#292524";
  return heroModel(
    {
      skin: spec.skinColor,
      top: spec.bodyColor,
      bottom: spec.accentColor,
      shoe: shoeColor,
      hair:
        spec.hairStyle === "curto" && spec.hat === "nenhum"
          ? spec.hairColor
          : undefined,
      arms: "none",
      blush: true,
    },
    [
      armDown(spec.bodyColor, spec.skinColor, -1),
      specPropArm(spec),
      ...specOutfitParts(spec),
      ...specExpressionParts(spec, 0.56, 0.43),
      ...specHairParts(spec),
      ...specHatParts(spec),
      ...specAccessoryParts(spec),
      ...specPropExtra(spec),
    ],
    root,
  );
}

/* ---------------- renderizador WebGL (cel shading + contorno) ---------------- */

const VERT = `
attribute vec3 aPos;
attribute vec3 aNorm;
attribute vec3 aSmooth;
attribute vec3 aCol;
uniform mat4 uModel;
uniform mat4 uViewProj;
uniform mat3 uNormalMat;
uniform float uOutline;
varying vec3 vCol;
varying vec3 vNorm;
varying vec3 vWorld;
void main() {
  vec3 p = aPos + aSmooth * uOutline;
  vec4 world = uModel * vec4(p, 1.0);
  vWorld = world.xyz;
  vNorm = normalize(uNormalMat * aNorm);
  vCol = aCol;
  vec4 clip = uViewProj * world;
  // Toque de PS1: vértices "grudam" numa grade leve, como no console.
  float grid = 150.0;
  clip.xy = floor(clip.xy / clip.w * grid) / grid * clip.w;
  gl_Position = clip;
}
`;

const FRAG = `
precision mediump float;
varying vec3 vCol;
varying vec3 vNorm;
varying vec3 vWorld;
uniform vec3 uCam;
uniform float uAlpha;
uniform float uFlat;
uniform float uOutlinePass;
void main() {
  if (uOutlinePass > 0.5) {
    gl_FragColor = vec4(vec3(0.07, 0.06, 0.11), uAlpha);
    return;
  }
  if (uFlat > 0.5) {
    gl_FragColor = vec4(vCol, uAlpha);
    return;
  }
  vec3 N = normalize(vNorm);
  vec3 L = normalize(vec3(0.45, 0.78, 0.62));
  float diff = dot(N, L) * 0.5 + 0.5;
  // Sombra em faixas do cel shading (com borda levemente suavizada).
  float band = 0.55
    + 0.23 * smoothstep(0.35, 0.42, diff)
    + 0.19 * smoothstep(0.60, 0.67, diff)
    + 0.13 * smoothstep(0.83, 0.90, diff);
  float hemi = 0.92 + 0.14 * (N.y * 0.5 + 0.5);
  vec3 col = vCol * band * hemi;
  // Brilho de contorno (rim light) pra destacar do fundo do card.
  vec3 V = normalize(uCam - vWorld);
  float rim = pow(1.0 - max(dot(N, V), 0.0), 3.0);
  col += rim * 0.2 * vec3(0.85, 0.9, 1.0);
  gl_FragColor = vec4(col, uAlpha);
}
`;

function compileShader(gl: WebGLRenderingContext, type: number, src: string): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, src);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

interface GlPart {
  part: Part;
  buffers: WebGLBuffer[];
}

/**
 * Liga o bonequinho 3D no canvas. Devolve a função de desligar, ou
 * null se o aparelho não tiver WebGL (aí o app usa o desenho em SVG).
 * Se algo falhar no meio, chama onFail pra trocar pro SVG.
 */
export function startMascot3D(
  canvas: HTMLCanvasElement,
  kind: string,
  onFail: () => void,
): (() => void) | null {
  const buildModel = MODELS[kind] ?? MODELS.gamepad;
  if (!buildModel) return null;
  let model: Model;
  try {
    model = buildModel();
  } catch {
    return null;
  }
  return startModel3D(canvas, model, onFail);
}

/** Bonequinho ou elemento 3D sob medida (inclusive extrusão 3D real da foto enviada!). */
export function startMascotSpec3D(
  canvas: HTMLCanvasElement,
  spec: MascotSpec3D,
  onFail: () => void,
): (() => void) | null {
  if (spec.cutoutDataUrl && spec.cutoutDataUrl.startsWith("data:image/")) {
    return startCutout3D(canvas, spec, onFail);
  }
  let model: Model;
  try {
    model = modelFromSpec(spec);
  } catch {
    return null;
  }
  return startModel3D(canvas, model, onFail);
}

/* ---------------- extrusão 3D real a partir da foto recortada ----------------
 * Transforma QUALQUER foto recortada (logo da Umbrella, item, símbolo ou
 * personagem) em um objeto 3D volumoso real no WebGL: frente e verso com a
 * textura fiel da foto + paredes laterais 3D seguindo o contorno exato do
 * recorte + iluminação cel-shading + sombra no chão + animação girando/flutuando. */

const TEX_VERT = `
attribute vec3 aPos;
attribute vec2 aUv;
uniform mat4 uModel;
uniform mat4 uViewProj;
varying vec2 vUv;
void main() {
  vUv = aUv;
  vec4 clip = uViewProj * uModel * vec4(aPos, 1.0);
  gl_Position = clip;
}
`;

const TEX_FRAG = `
precision mediump float;
varying vec2 vUv;
uniform sampler2D uTex;
uniform float uLight;
void main() {
  vec4 tex = texture2D(uTex, vUv);
  if (tex.a < 0.42) discard;
  gl_FragColor = vec4(tex.rgb * uLight, 1.0);
}
`;

function startCutout3D(
  canvas: HTMLCanvasElement,
  spec: MascotSpec3D,
  onFail: () => void,
): (() => void) | null {
  let gl: WebGLRenderingContext | null = null;
  try {
    gl = canvas.getContext("webgl", {
      alpha: true,
      antialias: true,
      depth: true,
      stencil: false,
      powerPreference: "low-power",
    }) as WebGLRenderingContext | null;
  } catch {
    gl = null;
  }
  if (!gl) return null;

  const vert = compileShader(gl, gl.VERTEX_SHADER, VERT);
  const frag = compileShader(gl, gl.FRAGMENT_SHADER, FRAG);
  const texVert = compileShader(gl, gl.VERTEX_SHADER, TEX_VERT);
  const texFrag = compileShader(gl, gl.FRAGMENT_SHADER, TEX_FRAG);
  if (!vert || !frag || !texVert || !texFrag) return null;

  const solidProg = gl.createProgram();
  const texProg = gl.createProgram();
  if (!solidProg || !texProg) return null;

  gl.attachShader(solidProg, vert);
  gl.attachShader(solidProg, frag);
  gl.linkProgram(solidProg);
  gl.attachShader(texProg, texVert);
  gl.attachShader(texProg, texFrag);
  gl.linkProgram(texProg);
  if (
    !gl.getProgramParameter(solidProg, gl.LINK_STATUS) ||
    !gl.getProgramParameter(texProg, gl.LINK_STATUS)
  ) {
    return null;
  }

  const cssSize = canvas.clientWidth || 96;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const size = Math.max(96, Math.min(256, Math.round(cssSize * dpr)));
  canvas.width = size;
  canvas.height = size;
  gl.viewport(0, 0, size, size);

  const camPos: Vec3 = [0, 0.4, 4.7];
  const view = matMul(
    matCompose([0, 0, 0], [0.08, 0, 0], [1, 1, 1]),
    matCompose([-camPos[0], -camPos[1], -camPos[2]], [0, 0, 0], [1, 1, 1]),
  );
  const proj = matPerspective(0.62, 1, 0.1, 30);
  const viewProj = matMul(proj, view);

  gl.enable(gl.DEPTH_TEST);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
  gl.clearColor(0, 0, 0, 0);

  let disposed = false;
  let raf = 0;
  const buffersToDelete: WebGLBuffer[] = [];
  let texture: WebGLTexture | null = null;

  const cleanup = () => {
    if (disposed) return;
    disposed = true;
    cancelAnimationFrame(raf);
    canvas.removeEventListener("webglcontextlost", onContextLost);
    for (const b of buffersToDelete) gl.deleteBuffer(b);
    if (texture) gl.deleteTexture(texture);
    gl.deleteProgram(solidProg);
    gl.deleteProgram(texProg);
    gl.deleteShader(vert);
    gl.deleteShader(frag);
    gl.deleteShader(texVert);
    gl.deleteShader(texFrag);
    gl.getExtension("WEBGL_lose_context")?.loseContext();
  };

  const onContextLost = () => {
    if (disposed) return;
    cleanup();
    onFail();
  };
  canvas.addEventListener("webglcontextlost", onContextLost);

  const img = new Image();
  img.onerror = () => {
    if (!disposed) {
      cleanup();
      onFail();
    }
  };
  img.onload = () => {
    if (disposed || !gl) return;
    try {
      // 1. Textura nítida da frente e verso
      texture = gl.createTexture();
      if (!texture) throw new Error("tex");
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);

      // 2. Gera paredes laterais 3D seguindo o contorno real da imagem recortada
      const grid = 56;
      const sample = document.createElement("canvas");
      sample.width = grid;
      sample.height = grid;
      const sctx = sample.getContext("2d", { willReadFrequently: true });
      if (!sctx) throw new Error("ctx");
      sctx.clearRect(0, 0, grid, grid);
      sctx.drawImage(img, 0, 0, grid, grid);
      const px = sctx.getImageData(0, 0, grid, grid).data;

      const opaque = (x: number, y: number) =>
        x >= 0 && y >= 0 && x < grid && y < grid && (px[(y * grid + x) * 4 + 3] ?? 0) > 110;

      const sideBuilder = new Builder();
      const halfSpan = 0.88;
      const cell = (halfSpan * 2) / grid;
      const halfZ = 0.14;
      const centerY = 0.06;

      for (let y = 0; y < grid; y++) {
        for (let x = 0; x < grid; x++) {
          if (!opaque(x, y)) continue;
          const idx = (y * grid + x) * 4;
          // Escurece levemente a lateral para dar profundidade 3D nítida
          const col: Vec3 = [
            ((px[idx] ?? 200) / 255) * 0.76,
            ((px[idx + 1] ?? 200) / 255) * 0.76,
            ((px[idx + 2] ?? 200) / 255) * 0.76,
          ];
          const x0 = -halfSpan + x * cell;
          const x1 = x0 + cell;
          const y1 = centerY + halfSpan - y * cell;
          const y0 = y1 - cell;

          if (!opaque(x - 1, y)) {
            sideBuilder.quad([x0, y0, -halfZ], [x0, y0, halfZ], [x0, y1, halfZ], [x0, y1, -halfZ], col);
          }
          if (!opaque(x + 1, y)) {
            sideBuilder.quad([x1, y0, halfZ], [x1, y0, -halfZ], [x1, y1, -halfZ], [x1, y1, halfZ], col);
          }
          if (!opaque(x, y - 1)) {
            sideBuilder.quad([x0, y1, halfZ], [x1, y1, halfZ], [x1, y1, -halfZ], [x0, y1, -halfZ], col);
          }
          if (!opaque(x, y + 1)) {
            sideBuilder.quad([x0, y0, -halfZ], [x1, y0, -halfZ], [x1, y0, halfZ], [x0, y0, halfZ], col);
          }
        }
      }

      const sideGeo = sideBuilder.build();
      const shadowPart = groundShadow(0.66, -1.08, 0.08, 2.2);

      const makeBuf = (arr: Float32Array) => {
        const b = gl!.createBuffer();
        if (!b) throw new Error("buf");
        gl!.bindBuffer(gl!.ARRAY_BUFFER, b);
        gl!.bufferData(gl!.ARRAY_BUFFER, arr, gl!.STATIC_DRAW);
        buffersToDelete.push(b);
        return b;
      };

      const sideBufs = [
        makeBuf(sideGeo.pos),
        makeBuf(sideGeo.norm),
        makeBuf(sideGeo.smooth),
        makeBuf(sideGeo.col),
      ];
      const shadowBufs = [
        makeBuf(shadowPart.geo.pos),
        makeBuf(shadowPart.geo.norm),
        makeBuf(shadowPart.geo.smooth),
        makeBuf(shadowPart.geo.col),
      ];

      // Quads de frente (+halfZ) e verso (-halfZ) com UV da textura
      const frontPos = makeBuf(new Float32Array([
        -halfSpan, centerY - halfSpan, halfZ,
         halfSpan, centerY - halfSpan, halfZ,
         halfSpan, centerY + halfSpan, halfZ,
        -halfSpan, centerY - halfSpan, halfZ,
         halfSpan, centerY + halfSpan, halfZ,
        -halfSpan, centerY + halfSpan, halfZ,
      ]));
      const frontUv = makeBuf(new Float32Array([
        0, 1, 1, 1, 1, 0,
        0, 1, 1, 0, 0, 0,
      ]));
      const backPos = makeBuf(new Float32Array([
         halfSpan, centerY - halfSpan, -halfZ,
        -halfSpan, centerY - halfSpan, -halfZ,
        -halfSpan, centerY + halfSpan, -halfZ,
         halfSpan, centerY - halfSpan, -halfZ,
        -halfSpan, centerY + halfSpan, -halfZ,
         halfSpan, centerY + halfSpan, -halfZ,
      ]));
      const backUv = makeBuf(new Float32Array([
        0, 1, 1, 1, 1, 0,
        0, 1, 1, 0, 0, 0,
      ]));

      const sAtt = {
        pos: gl.getAttribLocation(solidProg, "aPos"),
        norm: gl.getAttribLocation(solidProg, "aNorm"),
        smooth: gl.getAttribLocation(solidProg, "aSmooth"),
        col: gl.getAttribLocation(solidProg, "aCol"),
      };
      const sUni = {
        model: gl.getUniformLocation(solidProg, "uModel"),
        viewProj: gl.getUniformLocation(solidProg, "uViewProj"),
        normalMat: gl.getUniformLocation(solidProg, "uNormalMat"),
        outline: gl.getUniformLocation(solidProg, "uOutline"),
        cam: gl.getUniformLocation(solidProg, "uCam"),
        alpha: gl.getUniformLocation(solidProg, "uAlpha"),
        flat: gl.getUniformLocation(solidProg, "uFlat"),
        outlinePass: gl.getUniformLocation(solidProg, "uOutlinePass"),
      };
      const tAtt = {
        pos: gl.getAttribLocation(texProg, "aPos"),
        uv: gl.getAttribLocation(texProg, "aUv"),
      };
      const tUni = {
        model: gl.getUniformLocation(texProg, "uModel"),
        viewProj: gl.getUniformLocation(texProg, "uViewProj"),
        tex: gl.getUniformLocation(texProg, "uTex"),
        light: gl.getUniformLocation(texProg, "uLight"),
      };

      const bindSolid = (bufs: WebGLBuffer[]) => {
        [sAtt.pos, sAtt.norm, sAtt.smooth, sAtt.col].forEach((loc, i) => {
          if (loc < 0) return;
          gl!.bindBuffer(gl!.ARRAY_BUFFER, bufs[i] ?? null);
          gl!.enableVertexAttribArray(loc);
          gl!.vertexAttribPointer(loc, 3, gl!.FLOAT, false, 0, 0);
        });
      };

      const draw = (t: number) => {
        if (!gl) return;
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

        const spinSpeed = spec.animation === "girando" || spec.archetype === "objeto" ? 1.05 : 0;
        const rotY = spinSpeed ? t * spinSpeed : Math.sin(t * 1.1) * 0.55;
        const bobY = Math.sin(t * 2.2) * 0.09;
        const tiltZ = Math.sin(t * 1.5) * 0.05;
        const rootMat = matCompose([0, bobY, 0], [0.06, rotY, tiltZ], [1, 1, 1]);

        // Sombra no chão
        gl.useProgram(solidProg);
        gl.uniformMatrix4fv(sUni.viewProj, false, viewProj);
        gl.uniform3f(sUni.cam, camPos[0], camPos[1], camPos[2]);
        const shAnim = shadowPart.anim?.(t) ?? {};
        const shMat = matCompose(
          shadowPart.p,
          shadowPart.r,
          [
            shadowPart.s[0] * (shAnim.s?.[0] ?? 1),
            shadowPart.s[1],
            shadowPart.s[2] * (shAnim.s?.[2] ?? 1),
          ],
        );
        gl.depthMask(false);
        gl.disable(gl.CULL_FACE);
        gl.uniformMatrix4fv(sUni.model, false, shMat);
        gl.uniformMatrix3fv(sUni.normalMat, false, normalMatrix(shMat));
        gl.uniform1f(sUni.alpha, 0.3);
        gl.uniform1f(sUni.flat, 1);
        gl.uniform1f(sUni.outlinePass, 0);
        gl.uniform1f(sUni.outline, 0);
        bindSolid(shadowBufs);
        gl.drawArrays(gl.TRIANGLES, 0, shadowPart.geo.count);
        gl.depthMask(true);

        // Paredes laterais 3D extrudadas
        if (sideGeo.count > 0) {
          gl.enable(gl.CULL_FACE);
          gl.cullFace(gl.BACK);
          gl.uniformMatrix4fv(sUni.model, false, rootMat);
          gl.uniformMatrix3fv(sUni.normalMat, false, normalMatrix(rootMat));
          gl.uniform1f(sUni.alpha, 1);
          gl.uniform1f(sUni.flat, 0);
          gl.uniform1f(sUni.outlinePass, 0);
          gl.uniform1f(sUni.outline, 0);
          bindSolid(sideBufs);
          gl.drawArrays(gl.TRIANGLES, 0, sideGeo.count);
        }

        // Frente e verso com a textura da foto
        gl.useProgram(texProg);
        gl.uniformMatrix4fv(tUni.viewProj, false, viewProj);
        gl.uniformMatrix4fv(tUni.model, false, rootMat);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.uniform1i(tUni.tex, 0);
        gl.enable(gl.CULL_FACE);
        gl.cullFace(gl.BACK);

        // Iluminação sutil dependendo do ângulo de giro
        const frontLight = 0.88 + 0.14 * Math.abs(Math.cos(rotY));
        gl.uniform1f(tUni.light, frontLight);
        gl.bindBuffer(gl.ARRAY_BUFFER, frontPos);
        gl.enableVertexAttribArray(tAtt.pos);
        gl.vertexAttribPointer(tAtt.pos, 3, gl.FLOAT, false, 0, 0);
        gl.bindBuffer(gl.ARRAY_BUFFER, frontUv);
        gl.enableVertexAttribArray(tAtt.uv);
        gl.vertexAttribPointer(tAtt.uv, 2, gl.FLOAT, false, 0, 0);
        gl.drawArrays(gl.TRIANGLES, 0, 6);

        gl.uniform1f(tUni.light, frontLight * 0.94);
        gl.bindBuffer(gl.ARRAY_BUFFER, backPos);
        gl.enableVertexAttribArray(tAtt.pos);
        gl.vertexAttribPointer(tAtt.pos, 3, gl.FLOAT, false, 0, 0);
        gl.bindBuffer(gl.ARRAY_BUFFER, backUv);
        gl.enableVertexAttribArray(tAtt.uv);
        gl.vertexAttribPointer(tAtt.uv, 2, gl.FLOAT, false, 0, 0);
        gl.drawArrays(gl.TRIANGLES, 0, 6);
      };

      const reducedMotion =
        typeof window !== "undefined" &&
        window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
      if (reducedMotion) {
        draw(0.45);
        return;
      }
      draw(0.35);
      let elapsed = 0.35;
      let last = performance.now();
      let lastDraw = 0;
      const loop = (now: number) => {
        if (disposed) return;
        raf = requestAnimationFrame(loop);
        const dt = Math.min((now - last) / 1000, 0.1);
        last = now;
        elapsed += dt;
        if (now - lastDraw < 33) return;
        lastDraw = now;
        try {
          draw(elapsed);
        } catch {
          cleanup();
          onFail();
        }
      };
      raf = requestAnimationFrame(loop);
    } catch {
      cleanup();
      onFail();
    }
  };
  img.src = spec.cutoutDataUrl!;
  return cleanup;
}

function startModel3D(
  canvas: HTMLCanvasElement,
  model: Model,
  onFail: () => void,
): (() => void) | null {

  let gl: WebGLRenderingContext | null = null;
  try {
    gl = canvas.getContext("webgl", {
      alpha: true,
      antialias: true,
      depth: true,
      stencil: false,
      powerPreference: "low-power",
    }) as WebGLRenderingContext | null;
  } catch {
    gl = null;
  }
  if (!gl) return null;

  const vert = compileShader(gl, gl.VERTEX_SHADER, VERT);
  const frag = compileShader(gl, gl.FRAGMENT_SHADER, FRAG);
  if (!vert || !frag) return null;
  const program = gl.createProgram();
  if (!program) return null;
  gl.attachShader(program, vert);
  gl.attachShader(program, frag);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);

  const attribs = {
    pos: gl.getAttribLocation(program, "aPos"),
    norm: gl.getAttribLocation(program, "aNorm"),
    smooth: gl.getAttribLocation(program, "aSmooth"),
    col: gl.getAttribLocation(program, "aCol"),
  };
  const uniforms = {
    model: gl.getUniformLocation(program, "uModel"),
    viewProj: gl.getUniformLocation(program, "uViewProj"),
    normalMat: gl.getUniformLocation(program, "uNormalMat"),
    outline: gl.getUniformLocation(program, "uOutline"),
    cam: gl.getUniformLocation(program, "uCam"),
    alpha: gl.getUniformLocation(program, "uAlpha"),
    flat: gl.getUniformLocation(program, "uFlat"),
    outlinePass: gl.getUniformLocation(program, "uOutlinePass"),
  };

  const glParts: GlPart[] = [];
  for (const part of model.parts) {
    const buffers: WebGLBuffer[] = [];
    for (const data of [part.geo.pos, part.geo.norm, part.geo.smooth, part.geo.col]) {
      const buf = gl.createBuffer();
      if (!buf) return null;
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
      buffers.push(buf);
    }
    glParts.push({ part, buffers });
  }

  // Resolução contida: nítido no celular sem pesar (máx. 240px).
  const cssSize = canvas.clientWidth || 96;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const size = Math.max(96, Math.min(240, Math.round(cssSize * dpr)));
  canvas.width = size;
  canvas.height = size;
  gl.viewport(0, 0, size, size);

  const dist = model.dist ?? 5.4;
  const targetY = model.targetY ?? 0;
  const camPos: Vec3 = [0, targetY + 0.55, dist];
  const view = matMul(
    matCompose([0, 0, 0], [0.1, 0, 0], [1, 1, 1]),
    matCompose([-camPos[0], -camPos[1], -camPos[2]], [0, 0, 0], [1, 1, 1]),
  );
  const proj = matPerspective(0.62, 1, 0.1, 30);
  const viewProj = matMul(proj, view);

  gl.enable(gl.DEPTH_TEST);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
  gl.clearColor(0, 0, 0, 0);

  const bindPart = (gp: GlPart) => {
    const locations = [attribs.pos, attribs.norm, attribs.smooth, attribs.col];
    locations.forEach((loc, i) => {
      if (loc < 0) return;
      gl.bindBuffer(gl.ARRAY_BUFFER, gp.buffers[i] ?? null);
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, 3, gl.FLOAT, false, 0, 0);
    });
  };

  const drawPart = (gp: GlPart, rootMat: number[], t: number) => {
    const { part } = gp;
    const anim = part.anim?.(t) ?? {};
    const p: Vec3 = [
      part.p[0] + (anim.p?.[0] ?? 0),
      part.p[1] + (anim.p?.[1] ?? 0),
      part.p[2] + (anim.p?.[2] ?? 0),
    ];
    const r: Vec3 = [
      part.r[0] + (anim.r?.[0] ?? 0),
      part.r[1] + (anim.r?.[1] ?? 0),
      part.r[2] + (anim.r?.[2] ?? 0),
    ];
    const s: Vec3 = [
      part.s[0] * (anim.s?.[0] ?? 1),
      part.s[1] * (anim.s?.[1] ?? 1),
      part.s[2] * (anim.s?.[2] ?? 1),
    ];
    const local = matCompose(p, r, s);
    const modelMat = part.fixed ? local : matMul(rootMat, local);
    gl.uniformMatrix4fv(uniforms.model, false, modelMat);
    gl.uniformMatrix3fv(uniforms.normalMat, false, normalMatrix(modelMat));
    gl.uniform1f(uniforms.alpha, part.alpha);
    gl.uniform1f(uniforms.flat, part.flat ? 1 : 0);
    bindPart(gp);

    const avgScale = (Math.abs(s[0]) + Math.abs(s[1]) + Math.abs(s[2])) / 3 || 1;
    if (part.outline > 0) {
      // Contorno: casca invertida expandida ao longo da normal suave.
      gl.enable(gl.CULL_FACE);
      gl.cullFace(gl.FRONT);
      gl.uniform1f(uniforms.outlinePass, 1);
      gl.uniform1f(uniforms.outline, part.outline / avgScale);
      gl.drawArrays(gl.TRIANGLES, 0, part.geo.count);
    }
    if (part.flat && part.alpha < 1) {
      gl.disable(gl.CULL_FACE);
    } else {
      gl.enable(gl.CULL_FACE);
      gl.cullFace(gl.BACK);
    }
    gl.uniform1f(uniforms.outlinePass, 0);
    gl.uniform1f(uniforms.outline, 0);
    gl.drawArrays(gl.TRIANGLES, 0, part.geo.count);
  };

  const draw = (t: number) => {
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniformMatrix4fv(uniforms.viewProj, false, viewProj);
    gl.uniform3f(uniforms.cam, camPos[0], camPos[1], camPos[2]);
    const rootAnim = model.root?.(t) ?? {};
    const rootMat = matCompose(
      rootAnim.p ?? [0, 0, 0],
      rootAnim.r ?? [0, 0, 0],
      rootAnim.s ?? [1, 1, 1],
    );
    // Sombra primeiro, depois opacos, por fim transparentes.
    const shadows = glParts.filter((gp) => gp.part.fixed);
    const opaque = glParts.filter((gp) => !gp.part.fixed && gp.part.alpha >= 1);
    const translucent = glParts.filter((gp) => !gp.part.fixed && gp.part.alpha < 1);
    gl.depthMask(false);
    for (const gp of shadows) drawPart(gp, rootMat, t);
    gl.depthMask(true);
    for (const gp of opaque) drawPart(gp, rootMat, t);
    gl.depthMask(false);
    for (const gp of translucent) drawPart(gp, rootMat, t);
    gl.depthMask(true);
  };

  let disposed = false;
  let raf = 0;
  const cleanup = () => {
    if (disposed) return;
    disposed = true;
    cancelAnimationFrame(raf);
    canvas.removeEventListener("webglcontextlost", onContextLost);
    for (const gp of glParts) {
      for (const buf of gp.buffers) gl.deleteBuffer(buf);
    }
    gl.deleteProgram(program);
    gl.deleteShader(vert);
    gl.deleteShader(frag);
    // Libera o contexto na hora: passar por vários jogos seguidos não
    // pode estourar o limite de contextos WebGL do navegador.
    gl.getExtension("WEBGL_lose_context")?.loseContext();
  };
  const onContextLost = () => {
    if (disposed) return;
    cleanup();
    onFail();
  };
  canvas.addEventListener("webglcontextlost", onContextLost);

  const reducedMotion =
    typeof window !== "undefined" &&
    window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

  try {
    if (reducedMotion) {
      // Pose parada, sem animação.
      draw(1.1);
      return cleanup;
    }
    // Primeiro quadro já, pra não piscar vazio ao abrir a ficha.
    draw(0.35);
  } catch {
    cleanup();
    return null;
  }

  let elapsed = 0.35;
  let last = performance.now();
  let lastDraw = 0;
  const loop = (now: number) => {
    if (disposed) return;
    raf = requestAnimationFrame(loop);
    const delta = Math.min((now - last) / 1000, 0.1);
    last = now;
    elapsed += delta;
    // ~30 quadros/s: charme retrô e bateria agradecem.
    if (now - lastDraw < 33) return;
    lastDraw = now;
    try {
      draw(elapsed);
    } catch {
      cleanup();
      onFail();
    }
  };
  raf = requestAnimationFrame(loop);
  return cleanup;
}
