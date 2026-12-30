/**
 * Motor WebGL 3D para jogos avaliados com 1 estrela nas prateleiras:
 * renderiza 4 vermes 3D gordinhos e articulados (corpo contínuo de 16
 * segmentos com contorno 3D de casca invertida, brilho especular úmido,
 * olhinhos 3D expressivos e boquinha mordendo as bordas da capinha),
 * nuvens volumétricas 3D de cheiro ruim verde subindo e 3 mosquinhas 3D
 * orbitando em profundidade — sem nunca alterar a caixinha 3D embaixo.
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

function buildUnitSphere(latBands = 11, lonBands = 16): Float32Array {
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
uniform float uOutlinePass;

varying vec3 vNorm;
varying vec3 vWorldPos;

void main() {
  if (uOutlinePass > 0.5) {
    gl_FragColor = vec4(uColor, 1.0);
    return;
  }

  vec3 N = normalize(vNorm);
  vec3 V = normalize(uCam - vWorldPos);
  vec3 L1 = normalize(vec3(0.45, 0.82, 0.88));
  vec3 L2 = normalize(vec3(-0.65, -0.65, 0.5));

  float ndl1 = max(dot(N, L1), 0.0);
  float ndl2 = max(dot(N, L2), 0.0);

  // Sombreamento 3D rico (mix de volume suave + destaque cartoon + reflexo tóxico)
  float band = mix(ndl1, smoothstep(0.18, 0.72, ndl1), 0.42);
  vec3 diffuse = uColor * (0.38 + band * 0.66) + vec3(0.16, 0.34, 0.04) * ndl2 * (0.38 + 0.32 * uGloss);

  vec3 H = normalize(L1 + V);
  float spec = pow(max(dot(N, H), 0.0), mix(16.0, 42.0, uGloss)) * mix(0.2, 0.78, uGloss);
  float fres = pow(1.0 - max(dot(N, V), 0.0), 2.3);

  vec3 rimCol = uAlpha < 0.95 ? vec3(0.84, 1.0, 0.48) : vec3(1.0, 0.88, 0.92);
  vec3 color = diffuse + vec3(spec) + rimCol * fres * mix(0.22, 0.58, uGloss);

  float alpha = uAlpha < 0.95 ? clamp(uAlpha * (0.58 + fres * 0.78), 0.0, 0.92) : 1.0;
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
  hueShift: number;
}

const WORMS: WormDef[] = [
  // Verme 1: gordinho saindo do canto superior direito e curvando pra frente em 3D!
  {
    base: [0.52, 0.58, 0.06],
    dir: [0.36, 0.14, 0.62],
    arch: [0.08, 0.24, 0.24],
    length: 0.78,
    radius: 0.112,
    phase: 0.0,
    speed: 2.7,
    hueShift: 0.0,
  },
  // Verme 2: saindo da lateral esquerda / lombada pra fora em direção à câmera
  {
    base: [-0.62, 0.06, 0.04],
    dir: [-0.36, -0.08, 0.64],
    arch: [-0.06, 0.22, 0.22],
    length: 0.74,
    radius: 0.106,
    phase: 1.75,
    speed: 3.0,
    hueShift: 0.08,
  },
  // Verme 3: roendo o canto inferior direito da capinha
  {
    base: [0.48, -0.62, 0.08],
    dir: [0.38, -0.1, 0.64],
    arch: [0.08, 0.22, 0.22],
    length: 0.76,
    radius: 0.108,
    phase: 3.1,
    speed: 2.5,
    hueShift: -0.06,
  },
  // Verme 4: espiando por cima do canto superior esquerdo
  {
    base: [-0.48, 0.68, 0.06],
    dir: [-0.32, 0.18, 0.58],
    arch: [-0.05, 0.2, 0.2],
    length: 0.64,
    radius: 0.094,
    phase: 4.5,
    speed: 3.2,
    hueShift: 0.04,
  },
];

interface CloudDef {
  x0: number;
  yStart: number;
  z0: number;
  radius: number;
  speed: number;
  phase: number;
  sway: number;
}

const STINK_CLOUDS: CloudDef[] = [
  { x0: -0.34, yStart: 0.48, z0: 0.22, radius: 0.135, speed: 0.36, phase: 0.0, sway: 0.14 },
  { x0: 0.02, yStart: 0.56, z0: 0.32, radius: 0.155, speed: 0.32, phase: 0.32, sway: 0.12 },
  { x0: 0.34, yStart: 0.46, z0: 0.24, radius: 0.14, speed: 0.38, phase: 0.66, sway: 0.14 },
  { x0: -0.16, yStart: 0.64, z0: 0.28, radius: 0.125, speed: 0.42, phase: 0.16, sway: 0.11 },
  { x0: 0.18, yStart: 0.6, z0: 0.34, radius: 0.13, speed: 0.35, phase: 0.82, sway: 0.13 },
  { x0: -0.46, yStart: 0.3, z0: 0.24, radius: 0.11, speed: 0.4, phase: 0.5, sway: 0.1 },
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

  const sphere = buildUnitSphere(10, 14);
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
  const uOutlinePass = gl.getUniformLocation(program, "uOutlinePass");

  const cssW = container.clientWidth || 220;
  const cssH = container.clientHeight || 275;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.max(200, Math.min(400, Math.round(cssW * dpr)));
  canvas.height = Math.max(240, Math.min(480, Math.round(cssH * dpr)));
  gl.viewport(0, 0, canvas.width, canvas.height);

  const aspect = canvas.width / canvas.height;
  const proj = matPerspective(0.62, aspect, 0.1, 18);
  const cam: Vec3 = [0, 0.04, 3.85];

  gl.uniformMatrix4fv(uProj, false, proj);
  gl.uniform3f(uCam, cam[0], cam[1], cam[2]);
  gl.enable(gl.DEPTH_TEST);
  gl.enable(gl.CULL_FACE);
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
    gloss = 0.72,
    alpha = 1,
    outlineWidth = 0,
  ) => {
    if (outlineWidth > 0 && alpha >= 0.99) {
      // Contorno 3D por casca invertida (igual aos bonequinhos 3D do card!)
      gl.cullFace(gl.FRONT);
      gl.uniform1f(uOutlinePass, 1);
      gl.uniform3f(uCenter, cx, cy, cz);
      gl.uniform3f(uScale, sx + outlineWidth, sy + outlineWidth, sz + outlineWidth);
      gl.uniform3f(uColor, 0.16, 0.05, 0.09);
      gl.uniform1f(uAlpha, 1);
      gl.drawArrays(gl.TRIANGLES, 0, vertCount);
    }
    gl.cullFace(gl.BACK);
    gl.uniform1f(uOutlinePass, 0);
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

    // Passe 1: Objetos opacos 3D com contorno escuro (buraquinhos + 4 vermes + mosquinhas)
    for (const w of WORMS) {
      // Cratera escura mordida na borda da capinha de onde o verme emerge
      drawBall(
        w.base[0],
        w.base[1],
        w.base[2] - 0.04,
        w.radius * 1.45,
        w.radius * 1.25,
        w.radius * 0.55,
        0.05,
        0.08,
        0.03,
        0.1,
        1,
        0.012,
      );

      const segs = 16;
      let headX = w.base[0];
      let headY = w.base[1];
      let headZ = w.base[2];
      let prevX = w.base[0];
      let prevY = w.base[1];
      let prevZ = w.base[2];

      const stretch = 0.88 + 0.16 * Math.sin(time * (w.speed * 0.72) + w.phase);

      for (let i = 0; i < segs; i++) {
        const s = (i + 0.45) / segs;
        const wave1 = Math.sin(time * w.speed - s * 4.5 + w.phase) * 0.095 * s;
        const wave2 = Math.cos(time * (w.speed * 0.82) - s * 3.6 + w.phase) * 0.085 * s;
        const archSin = Math.sin(s * Math.PI);

        const px = w.base[0] + w.dir[0] * s * w.length * stretch + w.arch[0] * archSin + wave2;
        const py = w.base[1] + w.dir[1] * s * w.length * stretch + w.arch[1] * archSin + wave1;
        const pz = w.base[2] + w.dir[2] * s * w.length * stretch + w.arch[2] * archSin + wave2 * 0.8;

        // Corpo gordinho e contínuo com anéis sutis e cabeça levemente maior
        const taper = i === segs - 1 ? 1.18 : 0.8 + 0.28 * Math.sin(s * Math.PI * 0.92);
        const ringPulse = i % 2 === 0 ? 1.04 : 0.96;
        const rad = w.radius * taper * ringPulse;

        // Faixa clara (clitelo) perto da cabeça como minhoca real!
        const isBand = i === segs - 4 || i === segs - 5;
        const ringLight = isBand ? 0.1 : i % 2 === 0 ? 0.04 : -0.05;
        const cr = Math.min(1, 0.96 + ringLight + w.hueShift * 0.35);
        const cg = Math.min(1, 0.56 + ringLight - w.hueShift * 0.25);
        const cb = Math.min(1, 0.67 + ringLight);

        drawBall(px, py, pz, rad, rad * 0.95, rad, cr, cg, cb, 0.9, 1, 0.015);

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

      // Olhinhos 3D grandes e expressivos + boquinha roendo!
      const dx = headX - prevX;
      const dy = headY - prevY;
      const dz = headZ - prevZ;
      const len = Math.hypot(dx, dy, dz) || 1;
      const fx = dx / len;
      const fy = dy / len;
      const fz = dz / len;
      const sx = -fz;
      const sz = fx;
      const sLen = Math.hypot(sx, sz) || 1;
      const rx = sx / sLen;
      const rz = sz / sLen;

      const hr = w.radius * 1.18;
      for (const side of [-1, 1]) {
        const ex = headX + fx * hr * 0.52 + rx * side * hr * 0.46;
        const ey = headY + fy * hr * 0.48 + hr * 0.38;
        const ez = headZ + fz * hr * 0.58 + rz * side * hr * 0.46 + 0.02;
        drawBall(ex, ey, ez, hr * 0.34, hr * 0.36, hr * 0.32, 0.99, 0.99, 0.97, 0.95, 1, 0.009);
        drawBall(
          ex + fx * hr * 0.16,
          ey,
          ez + fz * hr * 0.2 + 0.022,
          hr * 0.19,
          hr * 0.21,
          hr * 0.18,
          0.06,
          0.03,
          0.05,
          0.95,
          1,
          0,
        );
      }
      // Boquinha mordendo
      const chomp = 0.55 + 0.45 * Math.abs(Math.sin(time * 5.4 + w.phase));
      drawBall(
        headX + fx * hr * 0.78,
        headY + fy * hr * 0.72 - hr * 0.22,
        headZ + fz * hr * 0.8 + 0.02,
        hr * 0.3,
        hr * 0.22 * chomp,
        hr * 0.22,
        0.24,
        0.04,
        0.09,
        0.3,
        1,
        0,
      );
    }

    // 3 mosquinhas 3D maiores e mais nítidas orbitando acima da capinha
    const flies = [
      { cx: -0.28, cy: 0.9, cz: 0.52, ax: 0.28, ay: 0.12, az: 0.26, speed: 2.3, phase: 0.2 },
      { cx: 0.32, cy: 0.84, cz: 0.56, ax: 0.24, ay: 0.14, az: 0.24, speed: 2.7, phase: 2.1 },
      { cx: 0.02, cy: 1.02, cz: 0.42, ax: 0.32, ay: 0.1, az: 0.26, speed: 2.0, phase: 4.3 },
    ];
    for (const f of flies) {
      const a = time * f.speed + f.phase;
      const fx = f.cx + Math.sin(a) * f.ax;
      const fy = f.cy + Math.sin(a * 2) * f.ay;
      const fz = f.cz + Math.cos(a) * f.az;
      drawBall(fx, fy, fz, 0.055, 0.04, 0.048, 0.11, 0.14, 0.09, 0.9, 1, 0.008);
      drawBall(fx + 0.038, fy + 0.008, fz + 0.018, 0.024, 0.024, 0.024, 0.9, 0.14, 0.14, 0.95, 1, 0);
    }

    // Passe 2: Translúcidos 3D (asas batendo + nuvens volumétricas verdes de cheiro ruim!)
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.depthMask(false);

    for (const f of flies) {
      const a = time * f.speed + f.phase;
      const fx = f.cx + Math.sin(a) * f.ax;
      const fy = f.cy + Math.sin(a * 2) * f.ay;
      const fz = f.cz + Math.cos(a) * f.az;
      const flap = Math.sin(time * 38 + f.phase) * 0.026;
      drawBall(fx - 0.036, fy + 0.036 + flap, fz, 0.048, 0.018, 0.03, 0.92, 1.0, 0.88, 0.95, 0.72, 0);
      drawBall(fx + 0.018, fy + 0.036 - flap, fz, 0.048, 0.018, 0.03, 0.92, 1.0, 0.88, 0.95, 0.72, 0);
    }

    // Nuvens 3D de cheiro ruim (aglomerados de 3 bolhas subindo em espiral!)
    for (const c of STINK_CLOUDS) {
      const cycle = (time * c.speed + c.phase) % 1;
      const bx = c.x0 + Math.sin(cycle * Math.PI * 2 + c.phase * 6) * c.sway;
      const by = c.yStart + cycle * 0.76;
      const bz = c.z0 + Math.cos(cycle * Math.PI * 2 + c.phase * 4) * 0.1;
      const rad = c.radius * (0.58 + cycle * 0.68);
      const fade = Math.sin(cycle * Math.PI);
      if (fade > 0.04) {
        const a = fade * 0.52;
        drawBall(bx, by, bz, rad, rad * 0.88, rad, 0.62, 0.92, 0.14, 0.85, a, 0);
        drawBall(bx - rad * 0.55, by - rad * 0.18, bz + 0.02, rad * 0.72, rad * 0.68, rad * 0.72, 0.74, 0.96, 0.28, 0.85, a * 0.85, 0);
        drawBall(bx + rad * 0.52, by - rad * 0.12, bz - 0.02, rad * 0.68, rad * 0.65, rad * 0.68, 0.54, 0.84, 0.12, 0.85, a * 0.85, 0);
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
