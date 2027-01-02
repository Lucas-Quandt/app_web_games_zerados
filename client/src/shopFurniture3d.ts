// Modelos 3D arredondados e realistas dos Móveis da Lojinha:
// - Sofá Gamer fofinho estilo futon/plataforma com almofadas estampadas
// - Frigobar escovado grafite/inox arredondado estilo Midea
// - Planta tropical exuberante em vaso cerâmico verde-esmeralda brilhante
// - Fliperama Arcade clássico laranja e preto com CRT, 2 controles e ficheiro metálico
// + Gerador de fotos reais 3D em estúdio (offscreen WebGL) pra vitrine da Lojinha!

import * as THREE from "three";
import type { ShopFurnitureKind } from "./roomShelfStore";

/** Cria uma geometria de almofada/colchão bem fofinha, arredondada e com leve abaulamento orgânico! */
function createPlushCushionGeo(
  w: number,
  h: number,
  d: number,
  puffiness = 0.22,
  tuftsX = 0,
  tuftsZ = 0,
): THREE.BufferGeometry {
  const geo = new THREE.BoxGeometry(w, h, d, 18, 8, 14);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const nx = x / (w / 2);
    const ny = y / (h / 2);
    const nz = z / (d / 2);

    // Arredonda suavemente quinas e bordas (efeito superellipsoid / almofada fofinha!)
    const r2 = nx * nx + nz * nz;
    const edgeRound = Math.max(0, 1 - Math.pow(Math.min(1, r2), 2.2) * 0.16);
    const crown = Math.cos(nx * Math.PI * 0.46) * Math.cos(nz * Math.PI * 0.46);
    let dy = ny * (h / 2) * (0.86 + crown * puffiness);

    // Furinhos sutis de matelassê / capitonê se solicitado
    if (tuftsX > 0 && tuftsZ > 0 && ny > 0.2) {
      const tx = Math.sin(nx * Math.PI * tuftsX) * Math.sin(nz * Math.PI * tuftsZ);
      dy += tx * h * 0.045;
    }

    const taper = 1 - Math.pow(Math.abs(ny), 2.6) * 0.09;
    pos.setXYZ(i, x * taper * edgeRound, dy, z * taper * edgeRound);
  }
  geo.computeVertexNormals();
  return geo;
}

/** Cria textura de tecido tramado / estampado geométrico para almofadas do sofá! */
function createPillowPatternTexture(
  pattern: "linen-grey" | "blue-plus" | "bw-cubes" | "dark-dots" | "chevron",
): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext("2d")!;

  if (pattern === "linen-grey") {
    ctx.fillStyle = "#c9ccd1";
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = "rgba(70,74,84,0.08)";
    ctx.lineWidth = 1;
    for (let i = 0; i < 256; i += 4) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, 256);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(256, i);
      ctx.stroke();
    }
  } else if (pattern === "blue-plus") {
    ctx.fillStyle = "#1d63b8";
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = "#f1f5f9";
    for (let y = 24; y < 256; y += 64) {
      for (let x = 24; x < 256; x += 64) {
        const ox = ((y / 64) % 2) * 32;
        ctx.fillRect((x + ox) % 256 - 16, y - 5, 32, 10);
        ctx.fillRect((x + ox) % 256 - 5, y - 16, 10, 32);
      }
    }
  } else if (pattern === "bw-cubes") {
    ctx.fillStyle = "#eceff4";
    ctx.fillRect(0, 0, 256, 256);
    for (let row = 0; row < 6; row++) {
      for (let col = 0; col < 6; col++) {
        const cx = col * 48 + (row % 2) * 24;
        const cy = row * 44;
        ctx.fillStyle = "#1f242d";
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + 22, cy + 12);
        ctx.lineTo(cx + 22, cy + 34);
        ctx.lineTo(cx, cy + 22);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = "#94a3b8";
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx - 22, cy + 12);
        ctx.lineTo(cx - 22, cy + 34);
        ctx.lineTo(cx, cy + 22);
        ctx.closePath();
        ctx.fill();
      }
    }
  } else if (pattern === "dark-dots") {
    ctx.fillStyle = "#181a20";
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = "#e2e8f0";
    for (let y = 16; y < 256; y += 32) {
      for (let x = 16; x < 256; x += 32) {
        ctx.beginPath();
        ctx.moveTo(x, y - 6);
        ctx.lineTo(x + 6, y);
        ctx.lineTo(x, y + 6);
        ctx.lineTo(x - 6, y);
        ctx.closePath();
        ctx.fill();
      }
    }
  } else {
    ctx.fillStyle = "#d8dce3";
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = "#334155";
    ctx.lineWidth = 10;
    for (let y = -16; y < 280; y += 44) {
      ctx.beginPath();
      for (let x = 0; x <= 256; x += 32) {
        const py = y + ((x / 32) % 2 === 0 ? 0 : 18);
        if (x === 0) ctx.moveTo(x, py);
        else ctx.lineTo(x, py);
      }
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

/** Cria textura realista de folha tropical verde rajada (Dieffenbachia / planta de vaso). */
function createTropicalLeafTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 512;
  const ctx = c.getContext("2d")!;

  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, "#3b7a1f");
  grad.addColorStop(0.45, "#4c8e26");
  grad.addColorStop(1, "#275814");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 512);

  // Rajados claro-amarelados naturais ao longo da nervura central
  ctx.fillStyle = "rgba(182, 224, 96, 0.34)";
  for (let i = 0; i < 16; i++) {
    const y = 60 + i * 26;
    ctx.beginPath();
    ctx.ellipse(128 + (i % 2 === 0 ? -24 : 24), y, 42, 11, (i % 2 === 0 ? -0.35 : 0.35), 0, Math.PI * 2);
    ctx.fill();
  }

  // Nervura central e veias laterais
  ctx.strokeStyle = "#b7e16d";
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(128, 510);
  ctx.lineTo(128, 22);
  ctx.stroke();

  ctx.strokeStyle = "rgba(185, 228, 108, 0.55)";
  ctx.lineWidth = 2.5;
  for (let y = 70; y < 470; y += 34) {
    ctx.beginPath();
    ctx.moveTo(128, y);
    ctx.quadraticCurveTo(75, y - 16, 18, y - 34);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(128, y);
    ctx.quadraticCurveTo(181, y - 16, 238, y - 34);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Cria uma folha tropical curva 3D realista (ponta afilada + arqueamento gracioso!). */
function createCurvedLeafGeo(length: number, maxWidth: number): THREE.BufferGeometry {
  const segsLen = 10;
  const segsW = 4;
  const geo = new THREE.PlaneGeometry(maxWidth, length, segsW, segsLen);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const rawX = pos.getX(i); // -maxWidth/2 .. +maxWidth/2
    const rawY = pos.getY(i); // -length/2 .. +length/2
    const t = (rawY + length / 2) / length; // 0 = base, 1 = ponta
    const nx = rawX / (maxWidth / 2); // -1 .. +1

    // Contorno orgânico de folha (estreita na base, larga no meio, pontuda no ápice)
    const widthProfile = Math.sin(Math.pow(t, 0.72) * Math.PI);
    const x = rawX * widthProfile;

    // Arqueamento natural pra fora e levemente pra baixo na ponta + dobra em V suave na nervura
    const archZ = Math.pow(t, 1.55) * length * 0.42;
    const droopY = t * length * (1 - 0.28 * t * t);
    const vFold = Math.abs(nx) * maxWidth * 0.1 * widthProfile;

    pos.setXYZ(i, x, droopY, archZ - vFold);
  }
  geo.computeVertexNormals();
  return geo;
}

/** Cria textura luminosa da testeira (marquee) "ARCADE" estilo retrô clássico! */
function createArcadeMarqueeTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext("2d")!;

  const grad = ctx.createRadialGradient(256, 64, 14, 256, 64, 270);
  grad.addColorStop(0, "#ffe45e");
  grad.addColorStop(0.45, "#ea580c");
  grad.addColorStop(1, "#7c1d06");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 128);

  // Raios retrô ao fundo
  ctx.save();
  ctx.translate(256, 64);
  ctx.fillStyle = "rgba(255, 240, 140, 0.16)";
  for (let i = 0; i < 14; i++) {
    ctx.rotate((Math.PI * 2) / 14);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-14, -260);
    ctx.lineTo(14, -260);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  ctx.font = "900 72px 'Courier New', monospace";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.lineWidth = 8;
  ctx.strokeStyle = "#3b0a02";
  ctx.strokeText("ARCADE", 256, 68);
  ctx.fillStyle = "#fef08a";
  ctx.fillText("ARCADE", 256, 66);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Cria textura da tela CRT acesa com visual retrô suave de arcade! */
function createArcadeCrtTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 192;
  const ctx = c.getContext("2d")!;

  const grad = ctx.createRadialGradient(128, 96, 12, 128, 96, 160);
  grad.addColorStop(0, "#1e293b");
  grad.addColorStop(0.65, "#0f172a");
  grad.addColorStop(1, "#05070d");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 192);

  // Linhas sutis CRT + texto INSERT COIN brilhando
  ctx.fillStyle = "rgba(56, 189, 248, 0.08)";
  for (let y = 0; y < 192; y += 4) ctx.fillRect(0, y, 256, 1.5);

  ctx.fillStyle = "#fbbf24";
  ctx.font = "900 18px 'Courier New', monospace";
  ctx.textAlign = "center";
  ctx.fillText("HIGH SCORE 99990", 128, 42);

  ctx.fillStyle = "#38bdf8";
  ctx.fillRect(42, 74, 18, 12);
  ctx.fillRect(88, 74, 18, 12);
  ctx.fillRect(148, 74, 18, 12);
  ctx.fillRect(194, 74, 18, 12);
  ctx.fillStyle = "#f43f5e";
  ctx.fillRect(120, 126, 16, 14);
  ctx.fillStyle = "#fef08a";
  ctx.fillRect(126, 102, 4, 14);

  ctx.fillStyle = "#e2e8f0";
  ctx.font = "700 14px 'Courier New', monospace";
  ctx.fillText("1P  INSERT COIN", 128, 164);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Cria textura escovada de metal grafite para a porta do Frigobar estilo Midea! */
function createBrushedGraphiteTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 512;
  const ctx = c.getContext("2d")!;

  const grad = ctx.createLinearGradient(0, 0, 256, 512);
  grad.addColorStop(0, "#4b515c");
  grad.addColorStop(0.35, "#6b7280");
  grad.addColorStop(0.65, "#3f444e");
  grad.addColorStop(1, "#2a2e36");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 512);

  ctx.fillStyle = "rgba(255,255,255,0.035)";
  for (let y = 0; y < 512; y += 2) {
    ctx.fillRect(0, y, 256, 1);
  }

  // Logo discreto metálico centralizado no alto da porta
  ctx.fillStyle = "rgba(226, 232, 240, 0.72)";
  ctx.font = "italic 700 16px 'Segoe UI', system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("Midea", 128, 56);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Constrói qualquer móvel da Lojinha em 3D arredondado e realista (origem no chão y=0, frente +Z)! */
export function buildShopFurniture3D(
  kind: ShopFurnitureKind,
  aniso = 4,
): { group: THREE.Group; disposables: Array<{ dispose: () => void }> } {
  const group = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];

  const track = <T extends { dispose: () => void }>(d: T): T => {
    disposables.push(d);
    return d;
  };
  const addMesh = (
    geo: THREE.BufferGeometry,
    mat: THREE.Material,
    pos: [number, number, number],
    rot?: [number, number, number],
    scale?: [number, number, number],
  ) => {
    track(geo);
    const m = new THREE.Mesh(geo, mat);
    m.position.set(pos[0], pos[1], pos[2]);
    if (rot) m.rotation.set(rot[0], rot[1], rot[2]);
    if (scale) m.scale.set(scale[0], scale[1], scale[2]);
    m.castShadow = true;
    m.receiveShadow = true;
    group.add(m);
    return m;
  };

  if (kind === "sofa-gamer") {
    // SOFÁ PLATAFORMA FOFINHO COM ALMOFADAS ESTAMPADAS (fiel à referência enviada!)
    const woodBaseMat = track(
      new THREE.MeshStandardMaterial({ color: 0x251a14, roughness: 0.48, metalness: 0.08 }),
    );
    const linenTex = track(createPillowPatternTexture("linen-grey"));
    linenTex.anisotropy = aniso;
    const linenMat = track(
      new THREE.MeshStandardMaterial({ map: linenTex, roughness: 0.92, metalness: 0.0 }),
    );
    const pipingMat = track(
      new THREE.MeshStandardMaterial({ color: 0x9aa0aa, roughness: 0.88 }),
    );

    // Base de madeira escura estilo plataforma moderna (arredondada!)
    addMesh(new THREE.BoxGeometry(1.78, 0.14, 0.92), woodBaseMat, [0, 0.07, 0]);
    for (const [fx, fz] of [
      [-0.82, -0.38],
      [0.82, -0.38],
      [-0.82, 0.38],
      [0.82, 0.38],
    ] as const) {
      addMesh(new THREE.CylinderGeometry(0.025, 0.02, 0.04, 10), woodBaseMat, [fx, 0.02, fz]);
    }

    // Colchão/assento bem gordinho, fofinho e macio com leve capitonê!
    const seatGeo = createPlushCushionGeo(1.68, 0.25, 0.84, 0.24, 3, 2);
    addMesh(seatGeo, linenMat, [0, 0.255, 0.015]);

    // 3 almofadões fofinhos encostados atrás com debrum arredondado
    for (const bx of [-0.54, 0, 0.54]) {
      const backGeo = createPlushCushionGeo(0.54, 0.48, 0.19, 0.28);
      addMesh(backGeo, linenMat, [bx, 0.56, -0.29], [-0.15, 0, 0]);
      // Debrum suave no topo da almofada
      addMesh(
        new THREE.CapsuleGeometry(0.01, 0.46, 4, 8),
        pipingMat,
        [bx, 0.785, -0.32],
        [0, 0, Math.PI / 2],
      );
    }

    // 4 almofadas decorativas fofinhas inclinadas com estampas variadas (azul, geométrica, poá, chevron!)
    const throwSpecs: Array<{
      pat: "bw-cubes" | "blue-plus" | "dark-dots" | "chevron";
      pos: [number, number, number];
      rot: [number, number, number];
    }> = [
      { pat: "bw-cubes", pos: [-0.5, 0.51, -0.1], rot: [-0.28, 0.22, 0.08] },
      { pat: "blue-plus", pos: [-0.16, 0.49, -0.05], rot: [-0.32, -0.14, -0.06] },
      { pat: "dark-dots", pos: [0.18, 0.51, -0.11], rot: [-0.24, 0.16, 0.05] },
      { pat: "chevron", pos: [0.52, 0.5, -0.08], rot: [-0.29, -0.22, -0.07] },
    ];
    for (const ts of throwSpecs) {
      const pTex = track(createPillowPatternTexture(ts.pat));
      pTex.anisotropy = aniso;
      const pMat = track(new THREE.MeshStandardMaterial({ map: pTex, roughness: 0.9 }));
      const pGeo = createPlushCushionGeo(0.36, 0.34, 0.14, 0.36);
      addMesh(pGeo, pMat, ts.pos, ts.rot);
    }
  } else if (kind === "minifridge") {
    // FRIGOBAR MODERNO ARREDONDADO ESTILO MIDEA GRAFITE ESCOVADO!
    const bodyMat = track(
      new THREE.MeshStandardMaterial({ color: 0x1e2128, roughness: 0.42, metalness: 0.45 }),
    );
    const topCapMat = track(
      new THREE.MeshStandardMaterial({ color: 0x14161b, roughness: 0.52, metalness: 0.22 }),
    );
    const doorTex = track(createBrushedGraphiteTexture());
    doorTex.anisotropy = aniso;
    const doorMat = track(
      new THREE.MeshStandardMaterial({
        map: doorTex,
        roughness: 0.26,
        metalness: 0.78,
      }),
    );

    // Pés emborrachados baixinhos
    for (const [fx, fz] of [
      [-0.2, -0.18],
      [0.2, -0.18],
      [-0.2, 0.18],
      [0.2, 0.18],
    ] as const) {
      addMesh(new THREE.CylinderGeometry(0.022, 0.024, 0.03, 12), topCapMat, [fx, 0.015, fz]);
    }

    // Gabinete principal com cantos suavizados
    const bodyShape = new THREE.Shape();
    const bw = 0.47;
    const bd = 0.43;
    const br = 0.025;
    bodyShape.moveTo(-bw / 2 + br, -bd / 2);
    bodyShape.lineTo(bw / 2 - br, -bd / 2);
    bodyShape.quadraticCurveTo(bw / 2, -bd / 2, bw / 2, -bd / 2 + br);
    bodyShape.lineTo(bw / 2, bd / 2 - br);
    bodyShape.quadraticCurveTo(bw / 2, bd / 2, bw / 2 - br, bd / 2);
    bodyShape.lineTo(-bw / 2 + br, bd / 2);
    bodyShape.quadraticCurveTo(-bw / 2, bd / 2, -bw / 2, bd / 2 - br);
    bodyShape.lineTo(-bw / 2, -bd / 2 + br);
    bodyShape.quadraticCurveTo(-bw / 2, -bd / 2, -bw / 2 + br, -bd / 2);
    const bodyGeo = new THREE.ExtrudeGeometry(bodyShape, {
      depth: 0.82,
      bevelEnabled: true,
      bevelSize: 0.008,
      bevelThickness: 0.008,
      bevelSegments: 3,
    });
    bodyGeo.rotateX(-Math.PI / 2);
    addMesh(bodyGeo, bodyMat, [0, 0.03, -0.02]);

    // Porta frontal levemente abaulada (curva sutil igual geladeira moderna!) com acabamento grafite inox
    const doorGeo = new THREE.BoxGeometry(0.475, 0.81, 0.042, 12, 4, 2);
    const dPos = doorGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < dPos.count; i++) {
      const dx = dPos.getX(i);
      const dz = dPos.getZ(i);
      if (dz > 0) {
        const nx = dx / (0.475 / 2);
        const curve = Math.cos(nx * Math.PI * 0.45) * 0.016;
        dPos.setZ(i, dz + curve);
      }
    }
    doorGeo.computeVertexNormals();
    addMesh(doorGeo, doorMat, [0, 0.435, 0.218]);

    // Tampa superior preta fosca + rebaixo de puxador embutido no topo da porta
    addMesh(new THREE.BoxGeometry(0.48, 0.026, 0.455), topCapMat, [0, 0.855, 0.005]);
    addMesh(new THREE.BoxGeometry(0.18, 0.018, 0.025), topCapMat, [0, 0.835, 0.238]);
    // Dobradiça superior discreta no canto direito
    addMesh(new THREE.BoxGeometry(0.038, 0.016, 0.04), topCapMat, [0.21, 0.862, 0.215]);
  } else if (kind === "plant-monstera") {
    // PLANTA TROPICAL EXUBERANTE EM VASO CERÂMICO VERDE-ESMERALDA BRILHANTE!
    const potMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x0b5d36,
        roughness: 0.16,
        metalness: 0.12,
      }),
    );
    const soilMat = track(
      new THREE.MeshStandardMaterial({ color: 0x261a12, roughness: 0.96 }),
    );
    const stemMat = track(
      new THREE.MeshStandardMaterial({ color: 0x3b6e1c, roughness: 0.62 }),
    );
    const leafTex = track(createTropicalLeafTexture());
    leafTex.anisotropy = aniso;
    const leafMat = track(
      new THREE.MeshStandardMaterial({
        map: leafTex,
        roughness: 0.36,
        metalness: 0.04,
        side: THREE.DoubleSide,
      }),
    );

    // Vaso alto afunilado com perfil curvado realista (LatheGeometry!)
    const potPoints = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.125, 0.0),
      new THREE.Vector2(0.135, 0.025),
      new THREE.Vector2(0.155, 0.14),
      new THREE.Vector2(0.185, 0.32),
      new THREE.Vector2(0.205, 0.48),
      new THREE.Vector2(0.212, 0.525),
      new THREE.Vector2(0.195, 0.532),
      new THREE.Vector2(0.182, 0.51),
      new THREE.Vector2(0.17, 0.46),
    ];
    addMesh(new THREE.LatheGeometry(potPoints, 28), potMat, [0, 0, 0]);
    // Terra escura dentro do vaso
    addMesh(new THREE.CylinderGeometry(0.175, 0.16, 0.03, 20), soilMat, [0, 0.47, 0]);

    // 3 camadas exuberantes de folhas arqueadas (24 folhas no total!)
    const tiers: Array<{ count: number; len: number; w: number; yBase: number; tilt: number; spread: number }> = [
      { count: 9, len: 0.44, w: 0.21, yBase: 0.5, tilt: 0.72, spread: 0.07 },
      { count: 9, len: 0.48, w: 0.22, yBase: 0.55, tilt: 0.45, spread: 0.045 },
      { count: 6, len: 0.42, w: 0.18, yBase: 0.6, tilt: 0.22, spread: 0.02 },
    ];
    tiers.forEach((tier, tIdx) => {
      for (let i = 0; i < tier.count; i++) {
        const ang = (i / tier.count) * Math.PI * 2 + tIdx * 0.45;
        const leafHolder = new THREE.Group();
        leafHolder.position.set(
          Math.cos(ang) * tier.spread,
          tier.yBase,
          Math.sin(ang) * tier.spread,
        );
        leafHolder.rotation.y = -ang + Math.PI / 2;
        leafHolder.rotation.x = tier.tilt + ((i % 3) - 1) * 0.07;

        const stemGeo = track(new THREE.CylinderGeometry(0.007, 0.011, 0.16, 6));
        const stem = new THREE.Mesh(stemGeo, stemMat);
        stem.position.set(0, 0.07, 0);
        leafHolder.add(stem);

        const leafGeo = track(createCurvedLeafGeo(tier.len, tier.w));
        const leaf = new THREE.Mesh(leafGeo, leafMat);
        leaf.position.set(0, 0.13, 0);
        leaf.castShadow = true;
        leaf.receiveShadow = true;
        leafHolder.add(leaf);

        group.add(leafHolder);
      }
    });
  } else if (kind === "arcade-mini") {
    // FLIPERAMA ARCADE CLÁSSICO LARANJA E PRETO (silhueta esculpida + CRT + 2 controles + ficheiro!)
    const orangeWoodMat = track(
      new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.42, metalness: 0.08 }),
    );
    const blackTrimMat = track(
      new THREE.MeshStandardMaterial({ color: 0x111318, roughness: 0.46, metalness: 0.22 }),
    );
    const silverCoinMat = track(
      new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.26, metalness: 0.82 }),
    );
    const marqueeTex = track(createArcadeMarqueeTexture());
    marqueeTex.anisotropy = aniso;
    const marqueeMat = track(
      new THREE.MeshStandardMaterial({
        map: marqueeTex,
        emissiveMap: marqueeTex,
        emissive: new THREE.Color(0xffffff),
        emissiveIntensity: 0.82,
        roughness: 0.22,
      }),
    );
    const crtTex = track(createArcadeCrtTexture());
    crtTex.anisotropy = aniso;
    const crtMat = track(
      new THREE.MeshStandardMaterial({
        map: crtTex,
        emissiveMap: crtTex,
        emissive: new THREE.Color(0xffffff),
        emissiveIntensity: 0.65,
        roughness: 0.14,
        metalness: 0.18,
      }),
    );

    // Silhueta lateral real de fliperama clássico (2 painéis laterais + T-molding preto!)
    const sideProfile = new THREE.Shape();
    sideProfile.moveTo(-0.34, 0); // base traseira
    sideProfile.lineTo(0.24, 0); // base frontal
    sideProfile.lineTo(0.24, 0.78); // frente inferior
    sideProfile.lineTo(0.36, 0.88); // bico da mesa de controles
    sideProfile.lineTo(0.34, 0.96); // topo da mesa de controles
    sideProfile.lineTo(0.16, 1.05); // base recuada do CRT
    sideProfile.lineTo(0.1, 1.44); // topo do CRT
    sideProfile.lineTo(0.3, 1.49); // aba do marquee
    sideProfile.lineTo(0.28, 1.66); // topo frontal do marquee
    sideProfile.lineTo(-0.34, 1.64); // topo traseiro
    sideProfile.closePath();

    const cabW = 0.66;
    const sideThick = 0.036;
    for (const sx of [-1, 1]) {
      const sGeo = new THREE.ExtrudeGeometry(sideProfile, {
        depth: sideThick,
        bevelEnabled: true,
        bevelSize: 0.005,
        bevelThickness: 0.005,
        bevelSegments: 2,
      });
      sGeo.rotateY(-Math.PI / 2);
      addMesh(sGeo, orangeWoodMat, [sx * (cabW / 2) + (sx < 0 ? sideThick : 0), 0, 0]);
    }

    // Corpo interno + painel traseiro + frente inferior laranja com moldura preta e ficheiro metálico!
    addMesh(new THREE.BoxGeometry(cabW - 0.04, 1.62, 0.04), orangeWoodMat, [0, 0.81, -0.32]);
    addMesh(new THREE.BoxGeometry(cabW - 0.04, 0.04, 0.62), blackTrimMat, [0, 1.63, -0.02]);
    addMesh(new THREE.BoxGeometry(cabW - 0.04, 0.8, 0.04), orangeWoodMat, [0, 0.4, 0.22]);
    addMesh(new THREE.BoxGeometry(0.46, 0.56, 0.02), blackTrimMat, [0, 0.42, 0.242]);
    // Ficheiro metálico duplo (coin door!)
    addMesh(new THREE.BoxGeometry(0.24, 0.2, 0.025), silverCoinMat, [0, 0.54, 0.256]);
    for (const cx of [-0.048, 0.048]) {
      addMesh(new THREE.BoxGeometry(0.022, 0.048, 0.014), blackTrimMat, [cx, 0.56, 0.27]);
    }
    addMesh(new THREE.BoxGeometry(0.05, 0.032, 0.014), blackTrimMat, [0, 0.48, 0.27]);

    // Testeira luminosa "ARCADE" (marquee)
    addMesh(new THREE.BoxGeometry(cabW - 0.02, 0.17, 0.05), blackTrimMat, [0, 1.565, 0.275], [-0.08, 0, 0]);
    addMesh(new THREE.PlaneGeometry(cabW - 0.06, 0.145), marqueeMat, [0, 1.565, 0.303], [-0.08, 0, 0]);

    // Moldura recuada preta + Tela CRT curva acesa!
    addMesh(new THREE.BoxGeometry(cabW - 0.05, 0.46, 0.06), blackTrimMat, [0, 1.24, 0.12], [-0.16, 0, 0]);
    const crtGeo = new THREE.PlaneGeometry(0.48, 0.36, 8, 6);
    const cPos = crtGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < cPos.count; i++) {
      const cx = cPos.getX(i) / 0.24;
      const cy = cPos.getY(i) / 0.18;
      const bulge = Math.max(0, 1 - (cx * cx + cy * cy) * 0.45) * 0.024;
      cPos.setZ(i, bulge);
    }
    crtGeo.computeVertexNormals();
    addMesh(crtGeo, crtMat, [0, 1.24, 0.155], [-0.16, 0, 0]);

    // Mesa de controles inclinada (2 jogadores: 2 manches + 12 botões coloridos!)
    addMesh(new THREE.BoxGeometry(cabW - 0.04, 0.08, 0.28), blackTrimMat, [0, 0.94, 0.24], [0.22, 0, 0]);
    const redBtnMat = track(new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.25 }));
    const blueBtnMat = track(new THREE.MeshStandardMaterial({ color: 0x3b82f6, roughness: 0.25 }));
    const yelBtnMat = track(new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.25 }));
    const stickMat = track(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.2, metalness: 0.6 }));

    for (const px of [-0.16, 0.12]) {
      // Manche (base + haste + bolinha no topo)
      addMesh(new THREE.CylinderGeometry(0.008, 0.008, 0.075, 10), stickMat, [px - 0.06, 1.0, 0.26], [0.22, 0, 0]);
      addMesh(new THREE.SphereGeometry(0.02, 12, 10), blackTrimMat, [px - 0.06, 1.04, 0.27]);
      // Botão start amarelo
      addMesh(new THREE.CylinderGeometry(0.013, 0.014, 0.016, 12), yelBtnMat, [px + 0.02, 1.002, 0.2], [0.22, 0, 0]);
      // 6 botões arcade (fileira azul + fileira vermelha)
      for (let b = 0; b < 3; b++) {
        addMesh(
          new THREE.CylinderGeometry(0.013, 0.014, 0.016, 12),
          blueBtnMat,
          [px + 0.015 + b * 0.036, 0.988, 0.25],
          [0.22, 0, 0],
        );
        addMesh(
          new THREE.CylinderGeometry(0.013, 0.014, 0.016, 12),
          redBtnMat,
          [px + 0.02 + b * 0.036, 0.98, 0.285],
          [0.22, 0, 0],
        );
      }
    }
  }

  return { group, disposables };
}

let cachedShopPhotos: Record<ShopFurnitureKind, string> | null = null;

/** Gera fotos reais de estúdio 3D dos móveis da lojinha (renderizadas do próprio modelo 3D real!). */
export function renderShopFurniturePhotoUrls(): Record<ShopFurnitureKind, string> {
  if (cachedShopPhotos) return cachedShopPhotos;

  const kinds: ShopFurnitureKind[] = ["sofa-gamer", "minifridge", "plant-monstera", "arcade-mini"];
  const result = {} as Record<ShopFurnitureKind, string>;

  try {
    const w = 320;
    const h = 240;
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    renderer.setSize(w, h);
    renderer.setPixelRatio(1);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;

    const camera = new THREE.PerspectiveCamera(34, w / h, 0.1, 20);

    for (const kind of kinds) {
      const scene = new THREE.Scene();
      const hemi = new THREE.HemisphereLight(0xfff8eb, 0x262c40, 1.35);
      const key = new THREE.DirectionalLight(0xffffff, 1.55);
      key.position.set(2.4, 3.6, 3.2);
      const rim = new THREE.DirectionalLight(0x93c5fd, 0.75);
      rim.position.set(-2.5, 2.2, -1.8);
      scene.add(hemi, key, rim);

      const { group, disposables } = buildShopFurniture3D(kind, 4);
      scene.add(group);

      // Centraliza e enquadra cada móvel perfeitamente em 3/4 de estúdio!
      const box = new THREE.Box3().setFromObject(group);
      const center = box.getCenter(new THREE.Vector3());
      const size = box.getSize(new THREE.Vector3());
      const maxDim = Math.max(size.x, size.y, size.z, 0.5);
      const dist = maxDim * 1.95;

      const angleY = kind === "sofa-gamer" ? 0.52 : kind === "arcade-mini" ? -0.48 : 0.45;
      camera.position.set(
        center.x + Math.sin(angleY) * dist,
        center.y + size.y * 0.34,
        center.z + Math.cos(angleY) * dist,
      );
      camera.lookAt(center.x, center.y - size.y * 0.04, center.z);
      renderer.render(scene, camera);
      result[kind] = renderer.domElement.toDataURL("image/png");

      for (const d of disposables) d.dispose();
    }

    renderer.dispose();
  } catch {
    for (const kind of kinds) result[kind] = "";
  }

  cachedShopPhotos = result;
  return result;
}
