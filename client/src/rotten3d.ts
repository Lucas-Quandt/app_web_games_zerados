/**
 * Motor WebGL 3D leve para jogos avaliados com 1 estrela nas prateleiras:
 * renderiza 4 vermes 3D articulados (esferas segmentadas com luz especular
 * úmida, olhinhos e buraquinho de saída nas bordas da capinha), bolhas de
 * cheiro ruim verde subindo em 3D e 3 mosquinhas 3D orbitando por cima.
 *
 * Projetado pra rodar super leve (uma única esfera unitária no VBO, pausa
 * fora da tela via IntersectionObserver, ~30fps, canvas novo por montagem
 * imune ao React StrictMode) e sem nunca alterar a caixinha 3D embaixo.
 */

type Vec3 = [number, number, number];

function matPerspective(fovy: number, aspect: number, near: number, far: number): Float32Array {
  const f = 1 / Math.tan(fovy / 2);
  const nf = 1 / (near - far);
  return new Float32Array([
    f / aspect, 0, 0, 0,
    0, f, 0, 0,
    0, 0, (far + near) * nf, -1,
    0, 0, 2 * far * near * nf, 0,
  ]);
}

function buildUnitSphere(latBands = 10, lonBands = 14): Float32Array {
  const verts: number[] = [];
  const pt = (lat: number, lon: number): Vec3 => {
    const theta = (lat / latBands) * Math.PI;
    const phi = (lon / lonBands) * Math.PI * 2;
    const sinT = Math.sin(theta);
    return [sinT * Math.cos(phi), Math.cos(theta), sinT * Math.sin(phi)];
  };
  for (let lat = 0; lat < latBands; lat++) {
    for (let lon = 0; lon < lonBands; lon++) {
      const a = pt(lat, lon);
      const b = pt(lat + 1, lon);
      const c = pt(lat + 1, lon + 1);
      const d = pt(lat, lon + 1);
      // Para esfera unitária centrada na origem, posição == normal!
      verts.push(...a, ...b, ...c, ...a, ...c, ...d);
    }
  }
  return new Float32Array(verts);
}

const VERT_SRC = `
attribute vec3 aPos;

uniform mat4 uProj;
uniform vec3 uCenter;
uniform vec3 uScale;
uniform vec3 uCam;

varying vec3 vNorm;
varying vec3 vWorldPos;

void main() {
  vec3 world = uCenter + aPos * uScale;
  vWorldPos = world;
  vNorm = normalize(aPos / max(uScale, vec3(0.001)));
  vec3 viewPos = world - uCam;
  gl_Position = uProj * vec4(viewPos, 1.0);
}
`;

const FRAG_SRC = `
precision mediump float;

uniform vec3 uColor;
uniform vec3 uCam;
uniform float uGloss;
uniform float uAlpha;

varying vec3 vNorm;
varying vec3 vWorldPos;

void main() {
  vec3 N = normalize(vNorm);
  vec3 V = normalize(uCam - vWorldPos);
  vec3 L1 = normalize(vec3(0.55, 0.78, 0.82));
  vec3 L2 = normalize(vec3(-0.6, -0.7, 0.45));

  float ndl1 = max(dot(N, L1), 0.0);
  float ndl2 = max(dot(N, L2), 0.0);

  // Luz principal + leve reflexo esverdeado tóxico vindo de baixo
  vec3 diffuse = uColor * (0.36 + ndl1 * 0.64) + vec3(0.18, 0.34, 0.04) * ndl2 * (0.45 + 0.3 * uGloss);

  vec3 H = normalize(L1 + V);
  float spec = pow(max(dot(N, H), 0.0), mix(14.0, 46.0, uGloss)) * mix(0.16, 0.68, uGloss);
  float fres = pow(1.0 - max(dot(N, V), 0.0), 2.5);

  vec3 rimCol = uAlpha < 0.95 ? vec3(0.78, 1.0, 0.42) : vec3(0.95, 0.86, 0.88);
  vec3 color = diffuse + vec3(spec) + rimCol * fres * mix(0.18, 0.55, uGloss);

  float alpha = uAlpha < 0.95 ? clamp(uAlpha * (0.55 + fres * 0.85), 0.0, 0.92) : 1.0;
  gl_FragColor = vec4(clamp(color, 0.0, 1.0), alpha);
}
`;

interface WormDef {
  base: Vec3;
  dir: Vec3;
  arch: Vec3;
  length: number;
  radius: number;
  phase: number;
  speed: number;
  /** Semente de variação na cor rosa/bege do verme. */
  hueShift: number;
}

const WORMS: WormDef[] = [
  // Verme 1: saindo da borda superior direita da capinha
  {
    base: [0.58, 0.62, 0.08],
    dir: [0.46, 0.16, 0.42],
    arch: [0.06, 0.18, 0.16],
    length: 0.58,
    radius: 0.068,
    phase: 0.0,
    speed: 2.8,
    hueShift: 0,
  },
  // Verme 2: saindo da lateral esquerda (lombada)
  {
    base: [-0.66, 0.08, 0.06],
    dir: [-0.46, -0.06, 0.44],
    arch: [-0.04, 0.17, 0.14],
    length: 0.54,
    radius: 0.064,
    phase: 1.7,
    speed: 3.1,
    hueShift: 0.08,
  },
  // Verme 3: roendo o canto inferior direito
  {
    base: [0.56, -0.66, 0.1],
    dir: [0.44, -0.14, 0.44],
    arch: [0.05, 0.16, 0.15],
    length: 0.56,
    radius: 0.066,
    phase: 3.1,
    speed: 2.6,
    hueShift: -0.05,
  },
  // Verme 4: espiando no canto superior esquerdo
  {
    base: [-0.56, 0.72, 0.08],
    dir: [-0.38, 0.2, 0.42],
    arch: [-0.04, 0.16, 0.14],
    length: 0.48,
    radius: 0.058,
    phase: 4.4,
    speed: 3.3,
    hueShift: 0.04,
  },
];

interface BubbleDef {
  x0: number;
  yStart: number;
  z0: number;
  radius: number;
  speed: number;
  phase: number;
  sway: number;
}

const STINK_BUBBLES: BubbleDef[] = [
  { x0: -0.36, yStart: 0.55, z0: 0.16, radius: 0.085, speed: 0.42, phase: 0.0, sway: 0.12 },
  { x0: -0.08, yStart: 0.62, z0: 0.24, radius: 0.105, speed: 0.38, phase: 0.35, sway: 0.1 },
  { x0: 0.22, yStart: 0.52, z0: 0.18, radius: 0.09, speed: 0.46, phase: 0.72, sway: 0.14 },
  { x0: 0.46, yStart: 0.44, z0: 0.22, radius: 0.075, speed: 0.44, phase: 0.18, sway: 0.11 },
  { x0: -0.52, yStart: 0.34, z0: 0.2, radius: 0.072, speed: 0.4, phase: 0.56, sway: 0.1 },
  { x0: 0.08, yStart: 0.7, z0: 0.14, radius: 0.095, speed: 0.36, phase: 0.88, sway: 0.13 },
  { x0: -0.22, yStart: 0.66, z0: 0.26, radius: 0.068, speed: 0.5, phase: 0.48, sway: 0.09 },
  { x0: 0.34, yStart: 0.64, z0: 0.28, radius: 0.08, speed: 0.41, phase: 0.12, sway: 0.12 },
];

export function startRottenWorms3D(
  container: HTMLElement,
  opts: { seed?: number; onFail?: () => void } = {},
): (() => void) | null {
  const canvas = document.createElement("canvas");
  canvas.className = "pointer-events-none h-full w-full";
  canvas.setAttribute("aria-hidden", "true");
  container.replaceChildren(canvas);

  const attrs: WebGLContextAttributes = {
    alpha: true,
    antialias: true,
    premultipliedAlpha: false,
    powerPreference: "low-power",
  };
  const gl =
    (canvas.getContext("webgl", attrs) as WebGLRenderingContext | null) ??
    (canvas.getContext("experimental-webgl", attrs) as WebGLRenderingContext | null) ??
    (canvas.getContext("webgl2", attrs) as WebGLRenderingContext | null);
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

  const sphere = buildUnitSphere(9, 12);
  const vertCount = sphere.length / 3;
  const vbo = gl.createBuffer();
  if (!vbo) {
    canvas.remove();
    return null;
  }
  gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
  gl.bufferData(gl.ARRAY_BUFFER, sphere, gl.STATIC_DRAW);

  const locPos = gl.getAttribLocation(program, "aPos");
  gl.enableVertexAttribArray(locPos);
  gl.vertexAttribPointer(locPos, 3, gl.FLOAT, false, 0, 0);

  const uProj = gl.getUniformLocation(program, "uProj");
  const uCenter = gl.getUniformLocation(program, "uCenter");
  const uScale = gl.getUniformLocation(program, "uScale");
  const uCam = gl.getUniformLocation(program, "uCam");
  const uColor = gl.getUniformLocation(program, "uColor");
  const uGloss = gl.getUniformLocation(program, "uGloss");
  const uAlpha = gl.getUniformLocation(program, "uAlpha");

  const cssW = container.clientWidth || 200;
  const cssH = container.clientHeight || 250;
  const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
  canvas.width = Math.max(160, Math.min(340, Math.round(cssW * dpr)));
  canvas.height = Math.max(200, Math.min(420, Math.round(cssH * dpr)));
  gl.viewport(0, 0, canvas.width, canvas.height);

  const aspect = canvas.width / canvas.height;
  const proj = matPerspective(0.62, aspect, 0.1, 18);
  const cam: Vec3 = [0, 0.04, 4.15];

  gl.uniformMatrix4fv(uProj, false, proj);
  gl.uniform3f(uCam, cam[0], cam[1], cam[2]);
  gl.enable(gl.DEPTH_TEST);
  gl.enable(gl.CULL_FACE);
  gl.cullFace(gl.BACK);
  gl.clearColor(0, 0, 0, 0);

  const drawBall = (
    cx: number,
    cy: number,
    cz: number,
    sx: number,
    sy: number,
    sz: number,
    r: number,
    g: number,
    b: number,
    gloss = 0.65,
    alpha = 1,
  ) => {
    gl.uniform3f(uCenter, cx, cy, cz);
    gl.uniform3f(uScale, sx, sy, sz);
    gl.uniform3f(uColor, r, g, b);
    gl.uniform1f(uGloss, gloss);
    gl.uniform1f(uAlpha, alpha);
    gl.drawArrays(gl.TRIANGLES, 0, vertCount);
  };

  const seedOffset = ((opts.seed ?? 1) % 17) * 0.63;

  const drawFrame = (t: number) => {
    const time = t + seedOffset;
    gl.depthMask(true);
    gl.disable(gl.BLEND);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    // Passe 1: Objetos opacos (buraquinhos + 4 vermes 3D articulados + corpo das mosquinhas)
    for (const w of WORMS) {
      // Buraquinho escuro na borda da capinha de onde o verme sai
      drawBall(
        w.base[0],
        w.base[1],
        w.base[2] - 0.03,
        w.radius * 1.45,
        w.radius * 1.25,
        w.radius * 0.6,
        0.07,
        0.1,
        0.04,
        0.12,
        1,
      );

      const segs = 11;
      let headX = w.base[0];
      let headY = w.base[1];
      let headZ = w.base[2];
      let prevX = w.base[0];
      let prevY = w.base[1];
      let prevZ = w.base[2];

      // O verme estica e recolhe levemente enquanto se contorce em 3D!
      const stretch = 0.88 + 0.16 * Math.sin(time * (w.speed * 0.72) + w.phase);

      for (let i = 0; i < segs; i++) {
        const s = (i + 0.5) / segs; // 0 = base na capinha, 1 = cabeça
        const wave1 = Math.sin(time * w.speed - s * 4.2 + w.phase) * 0.075 * s;
        const wave2 = Math.cos(time * (w.speed * 0.85) - s * 3.4 + w.phase) * 0.065 * s;
        const archSin = Math.sin(s * Math.PI);

        const px = w.base[0] + w.dir[0] * s * w.length * stretch + w.arch[0] * archSin + wave2;
        const py = w.base[1] + w.dir[1] * s * w.length * stretch + w.arch[1] * archSin + wave1;
        const pz = w.base[2] + w.dir[2] * s * w.length * stretch + w.arch[2] * archSin + wave2 * 0.8;

        // Perfil gordinho com anéis segmentados (clitelo/anéis característicos)
        const taper = i === segs - 1 ? 1.04 : 0.76 + 0.34 * Math.sin(s * Math.PI * 0.92);
        const ringPulse = i % 2 === 0 ? 1.06 : 0.93;
        const rad = w.radius * taper * ringPulse;

        const ringLight = i % 2 === 0 ? 0.05 : -0.04;
        const cr = Math.min(1, 0.92 + ringLight + w.hueShift * 0.4);
        const cg = Math.min(1, 0.52 + ringLight - w.hueShift * 0.3);
        const cb = Math.min(1, 0.63 + ringLight);

        drawBall(px, py, pz, rad, rad * 0.94, rad, cr, cg, cb, 0.88, 1);

        if (i === segs - 2) {
          prevX = px;
          prevY = py;
          prevZ = pz;
        }
        if (i === segs - 1) {
          headX = px;
          headY = py;
          headZ = pz;
        }
      }

      // Olhinhos 3D brilhantes + boquinha mordendo na cabeça do verme!
      const dx = headX - prevX;
      const dy = headY - prevY;
      const dz = headZ - prevZ;
      const len = Math.hypot(dx, dy, dz) || 1;
      const fx = dx / len;
      const fy = dy / len;
      const fz = dz / len;
      // Vetor lateral aproximado
      const sx = -fz;
      const sz = fx;
      const sLen = Math.hypot(sx, sz) || 1;
      const rx = sx / sLen;
      const rz = sz / sLen;

      const hr = w.radius * 1.04;
      for (const side of [-1, 1]) {
        const ex = headX + fx * hr * 0.55 + rx * side * hr * 0.48;
        const ey = headY + fy * hr * 0.55 + hr * 0.34;
        const ez = headZ + fz * hr * 0.55 + rz * side * hr * 0.48;
        // Esclera branca + pupila preta em 3D
        drawBall(ex, ey, ez, hr * 0.28, hr * 0.3, hr * 0.28, 0.98, 0.98, 0.96, 0.9, 1);
        drawBall(
          ex + fx * hr * 0.14,
          ey,
          ez + fz * hr * 0.18 + 0.012,
          hr * 0.16,
          hr * 0.18,
          hr * 0.16,
          0.07,
          0.04,
          0.06,
          0.95,
          1,
        );
      }
      // Boquinha abrindo/fechando (roendo!)
      const chomp = 0.6 + 0.4 * Math.abs(Math.sin(time * 5.2 + w.phase));
      drawBall(
        headX + fx * hr * 0.78,
        headY + fy * hr * 0.78 - hr * 0.2,
        headZ + fz * hr * 0.78 + 0.01,
        hr * 0.24,
        hr * 0.18 * chomp,
        hr * 0.2,
        0.22,
        0.05,
        0.1,
        0.3,
        1,
      );
    }

    // 3 mosquinhas 3D orbitando em figura-8 acima da capinha
    const flies: Array<{ cx: number; cy: number; cz: number; ax: number; ay: number; az: number; speed: number; phase: number }> = [
      { cx: -0.26, cy: 0.96, cz: 0.38, ax: 0.24, ay: 0.11, az: 0.22, speed: 2.3, phase: 0.2 },
      { cx: 0.3, cy: 0.88, cz: 0.44, ax: 0.22, ay: 0.13, az: 0.2, speed: 2.7, phase: 2.1 },
      { cx: 0.04, cy: 1.06, cz: 0.3, ax: 0.28, ay: 0.09, az: 0.24, speed: 2.0, phase: 4.3 },
    ];
    for (const f of flies) {
      const a = time * f.speed + f.phase;
      const fx = f.cx + Math.sin(a) * f.ax;
      const fy = f.cy + Math.sin(a * 2) * f.ay;
      const fz = f.cz + Math.cos(a) * f.az;
      // Corpo preto brilhante + olhinhos vermelhos
      drawBall(fx, fy, fz, 0.036, 0.026, 0.032, 0.1, 0.13, 0.08, 0.85, 1);
      drawBall(fx + 0.026, fy + 0.005, fz + 0.012, 0.015, 0.015, 0.015, 0.86, 0.15, 0.15, 0.9, 1);
    }

    // Passe 2: Objetos translúcidos (bolhas 3D de cheiro ruim + asas batendo das mosquinhas)
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.depthMask(false);

    // Asas batendo rápido nas 3 mosquinhas
    for (const f of flies) {
      const a = time * f.speed + f.phase;
      const fx = f.cx + Math.sin(a) * f.ax;
      const fy = f.cy + Math.sin(a * 2) * f.ay;
      const fz = f.cz + Math.cos(a) * f.az;
      const flap = Math.sin(time * 36 + f.phase) * 0.018;
      drawBall(fx - 0.024, fy + 0.025 + flap, fz, 0.032, 0.012, 0.02, 0.88, 0.98, 0.82, 0.9, 0.65);
      drawBall(fx + 0.012, fy + 0.025 - flap, fz, 0.032, 0.012, 0.02, 0.88, 0.98, 0.82, 0.9, 0.65);
    }

    // Bolhas/nuvens verdes tóxicas subindo em 3D
    for (const b of STINK_BUBBLES) {
      const cycle = (time * b.speed + b.phase) % 1;
      const bx = b.x0 + Math.sin(cycle * Math.PI * 2 + b.phase * 6) * b.sway;
      const by = b.yStart + cycle * 0.72;
      const bz = b.z0 + Math.cos(cycle * Math.PI * 2 + b.phase * 4) * 0.08;
      const rad = b.radius * (0.55 + cycle * 0.72);
      const fade = Math.sin(cycle * Math.PI); // nasce suave e some no topo
      if (fade > 0.04) {
        drawBall(bx, by, bz, rad, rad * 0.92, rad, 0.64, 0.9, 0.2, 0.85, fade * 0.56);
      }
    }

    gl.depthMask(true);
    gl.disable(gl.BLEND);
  };

  let disposed = false;
  let visible = true;
  let raf = 0;

  const reducedMotion =
    typeof window !== "undefined" &&
    window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

  const observer =
    typeof IntersectionObserver !== "undefined"
      ? new IntersectionObserver(
          (entries) => {
            visible = entries[0]?.isIntersecting ?? true;
          },
          { rootMargin: "120px" },
        )
      : null;
  observer?.observe(container);

  const cleanup = () => {
    if (disposed) return;
    disposed = true;
    cancelAnimationFrame(raf);
    observer?.disconnect();
    canvas.removeEventListener("webglcontextlost", onLost);
    gl.deleteBuffer(vbo);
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

  try {
    drawFrame(0.6);
  } catch {
    cleanup();
    return null;
  }

  if (reducedMotion) return cleanup;

  let elapsed = 0.6;
  let last = performance.now();
  let lastDraw = 0;
  const loop = (now: number) => {
    if (disposed) return;
    raf = requestAnimationFrame(loop);
    const dt = Math.min((now - last) / 1000, 0.08);
    last = now;
    if (!visible) return;
    elapsed += dt;
    if (now - lastDraw < 33) return;
    lastDraw = now;
    try {
      drawFrame(elapsed);
    } catch {
      cleanup();
      opts.onFail?.();
    }
  };
  raf = requestAnimationFrame(loop);
  return cleanup;
}
