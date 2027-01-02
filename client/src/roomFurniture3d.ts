// Modelos 3D detalhados e arredondados para o Quarto 3D:
// 1. Cadeira Gamer Rise Mode (azul denim + preto, costuras losangos, almofadas RISE, apoio de pés retrátil, base 5 rodinhas)
// 2. Mouse gamer ergonômico arredondado + teclado mecânico RGB + mousepad arredondado
// 3. Livro 3D interativo ("Guia do Quarto 3D") com abertura real da capa, páginas virando em 3D e ilustrações completas!

import * as THREE from "three";
import {
  cancelAnimatedGifOwner,
  loadImageOrAnimatedGif,
  type DrawableImageSource,
} from "./animatedGif3d";
import {
  STICKER_PRESETS,
  type BedBlanketStyleKey,
  type BedsideMusicState,
  type RoomFloorStyleKey,
  type RoomWallStyleKey,
  type RugStyleKey,
  type ShelfSticker,
} from "./roomShelfStore";

function configureTex(tex: THREE.CanvasTexture, aniso: number) {
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.max(1, aniso);
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = true;
  tex.needsUpdate = true;
}

/* ==========================================================================
   1. CADEIRA GAMER RISE MODE (AZUL + PRETO, ARREDONDADA E REALISTA)
   ========================================================================== */

function drawQuiltedBackCanvas(c: HTMLCanvasElement, baseHex: string) {
  c.width = 512;
  c.height = 768;
  const ctx = c.getContext("2d")!;

  const baseCol = new THREE.Color(/^#[0-9a-f]{3,8}$/i.test(baseHex) ? baseHex : "#22498a");
  const lightCol = baseCol.clone().lerp(new THREE.Color(0xffffff), 0.14);
  const darkCol = baseCol.clone().multiplyScalar(0.72);
  const baseGrad = ctx.createLinearGradient(0, 0, 512, 768);
  baseGrad.addColorStop(0, `#${lightCol.getHexString()}`);
  baseGrad.addColorStop(0.5, `#${baseCol.getHexString()}`);
  baseGrad.addColorStop(1, `#${darkCol.getHexString()}`);
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, 512, 768);

  // Micro-trama de tecido denim
  ctx.fillStyle = "rgba(255,255,255,0.035)";
  for (let y = 0; y < 768; y += 3) {
    ctx.fillRect(0, y, 512, 1);
  }
  ctx.fillStyle = "rgba(0,0,0,0.06)";
  for (let x = 0; x < 512; x += 4) {
    ctx.fillRect(x, 0, 1, 768);
  }

  // Costura matelassê em losangos no centro do encosto
  ctx.save();
  ctx.beginPath();
  ctx.rect(86, 220, 340, 340);
  ctx.clip();
  ctx.strokeStyle = "rgba(9, 20, 44, 0.5)";
  ctx.lineWidth = 3.2;
  const step = 44;
  for (let i = -400; i < 900; i += step) {
    ctx.beginPath();
    ctx.moveTo(i, 210);
    ctx.lineTo(i + 360, 570);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(i + 360, 210);
    ctx.lineTo(i, 570);
    ctx.stroke();
  }
  ctx.strokeStyle = "rgba(255, 255, 255, 0.14)";
  ctx.lineWidth = 1.4;
  for (let i = -400; i < 900; i += step) {
    ctx.beginPath();
    ctx.moveTo(i + 2, 210);
    ctx.lineTo(i + 362, 570);
    ctx.stroke();
  }
  ctx.restore();

  // Bordas pretas laterais (friso lateral)
  ctx.fillStyle = "#16181f";
  ctx.fillRect(0, 0, 44, 768);
  ctx.fillRect(468, 0, 44, 768);

  // Faixa preta central vertical com o texto "RISE"
  const stripX = 216;
  const stripW = 80;
  ctx.fillStyle = "#171921";
  ctx.beginPath();
  ctx.roundRect(stripX, 110, stripW, 250, [0, 0, 18, 18]);
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.12)";
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.save();
  ctx.translate(256, 255);
  ctx.rotate(-Math.PI / 2);
  ctx.fillStyle = "#f4f6fb";
  ctx.font = "800 38px 'Segoe UI', system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("RISE", 0, 0);
  ctx.restore();

  // Costuras laterais sutis
  ctx.strokeStyle = "rgba(12, 22, 46, 0.45)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(86, 40);
  ctx.lineTo(86, 720);
  ctx.moveTo(426, 40);
  ctx.lineTo(426, 720);
  ctx.stroke();
}

function createBlueQuiltedBackTexture(aniso: number, baseHex = "#22498a"): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  drawQuiltedBackCanvas(c, baseHex);
  const tex = new THREE.CanvasTexture(c);
  configureTex(tex, aniso);
  return tex;
}

function drawChairSeatCanvas(c: HTMLCanvasElement, baseHex: string) {
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext("2d")!;

  const baseCol = new THREE.Color(/^#[0-9a-f]{3,8}$/i.test(baseHex) ? baseHex : "#22498a");
  const lightCol = baseCol.clone().lerp(new THREE.Color(0xffffff), 0.12);
  const darkCol = baseCol.clone().multiplyScalar(0.75);
  const g = ctx.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0, `#${darkCol.getHexString()}`);
  g.addColorStop(0.5, `#${lightCol.getHexString()}`);
  g.addColorStop(1, `#${darkCol.getHexString()}`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 512);

  // Micro-trama de tecido
  ctx.fillStyle = "rgba(255,255,255,0.035)";
  for (let y = 0; y < 512; y += 3) ctx.fillRect(0, y, 512, 1);
  ctx.fillStyle = "rgba(0,0,0,0.06)";
  for (let x = 0; x < 512; x += 4) ctx.fillRect(x, 0, 1, 512);

  ctx.fillStyle = "#171921";
  ctx.fillRect(216, 0, 80, 512);
  ctx.strokeStyle = "rgba(12,22,46,0.45)";
  ctx.lineWidth = 3;
  ctx.strokeRect(46, 26, 420, 460);
}

function createBlueSeatTexture(aniso: number, baseHex = "#22498a"): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  drawChairSeatCanvas(c, baseHex);
  const tex = new THREE.CanvasTexture(c);
  configureTex(tex, aniso);
  return tex;
}

function createNeckPillowTexture(aniso: number): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 320;
  const ctx = c.getContext("2d")!;

  const g = ctx.createRadialGradient(256, 150, 30, 256, 160, 290);
  g.addColorStop(0, "#232630");
  g.addColorStop(1, "#12141a");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 320);

  // Micro-trama de tecido preto
  ctx.fillStyle = "rgba(255,255,255,0.025)";
  for (let y = 0; y < 320; y += 3) ctx.fillRect(0, y, 512, 1);

  // Logo chama branca estilizada da Rise Mode no centro da almofada de pescoço
  ctx.save();
  ctx.translate(256, 160);
  ctx.fillStyle = "#f5f7fb";
  ctx.beginPath();
  ctx.moveTo(-4, -74);
  ctx.bezierCurveTo(22, -40, 42, -8, 36, 30);
  ctx.bezierCurveTo(30, 62, 2, 76, -24, 62);
  ctx.bezierCurveTo(-48, 48, -50, 14, -34, -10);
  ctx.bezierCurveTo(-30, 14, -18, 28, -4, 30);
  ctx.bezierCurveTo(10, 24, 14, 0, 2, -24);
  ctx.bezierCurveTo(-6, -42, -10, -58, -4, -74);
  ctx.closePath();
  ctx.fill();

  // Recorte interno da chama
  ctx.fillStyle = "#191c24";
  ctx.beginPath();
  ctx.moveTo(-6, -2);
  ctx.bezierCurveTo(10, 12, 16, 34, 4, 48);
  ctx.bezierCurveTo(-8, 54, -22, 44, -20, 26);
  ctx.bezierCurveTo(-18, 14, -12, 6, -6, -2);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  configureTex(tex, aniso);
  return tex;
}

function createLumbarPillowTexture(aniso: number): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext("2d")!;

  const g = ctx.createRadialGradient(256, 128, 24, 256, 128, 280);
  g.addColorStop(0, "#242731");
  g.addColorStop(1, "#13151c");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 256);

  ctx.fillStyle = "rgba(255,255,255,0.025)";
  for (let y = 0; y < 256; y += 3) ctx.fillRect(0, y, 512, 1);

  // Texto "RISE" estilizado branco centralizado (igual à almofada lombar da foto!)
  ctx.fillStyle = "#f4f6fb";
  ctx.font = "800 84px 'Segoe UI', system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("RISE", 256, 132);

  const tex = new THREE.CanvasTexture(c);
  configureTex(tex, aniso);
  return tex;
}

function createRoundedRectShape(w: number, h: number, r: number): THREE.Shape {
  const s = new THREE.Shape();
  const hw = w / 2;
  const hh = h / 2;
  const cr = Math.min(r, hw * 0.9, hh * 0.9);
  s.moveTo(-hw + cr, -hh);
  s.lineTo(hw - cr, -hh);
  s.quadraticCurveTo(hw, -hh, hw, -hh + cr);
  s.lineTo(hw, hh - cr);
  s.quadraticCurveTo(hw, hh, hw - cr, hh);
  s.lineTo(-hw + cr, hh);
  s.quadraticCurveTo(-hw, hh, -hw, hh - cr);
  s.lineTo(-hw, -hh + cr);
  s.quadraticCurveTo(-hw, -hh, -hw + cr, -hh);
  return s;
}

/** Constrói a Cadeira Gamer Rise Mode 3D arredondada (frente apontando para +Z). */
export function buildRiseGamingChair3D(aniso = 4): THREE.Group {
  const group = new THREE.Group();

  const blueTex = createBlueQuiltedBackTexture(aniso);
  const seatTex = createBlueSeatTexture(aniso);
  const neckTex = createNeckPillowTexture(aniso);
  const lumbarTex = createLumbarPillowTexture(aniso);

  const blueFabricMat = new THREE.MeshStandardMaterial({
    color: 0x22498a,
    roughness: 0.88,
    metalness: 0.04,
  });
  const blueBackFrontMat = new THREE.MeshStandardMaterial({
    map: blueTex,
    roughness: 0.86,
    metalness: 0.04,
  });
  const blueSeatTopMat = new THREE.MeshStandardMaterial({
    map: seatTex,
    roughness: 0.86,
    metalness: 0.04,
  });
  const blackFabricMat = new THREE.MeshStandardMaterial({
    color: 0x181a22,
    roughness: 0.88,
    metalness: 0.05,
  });
  const blackPlasticMat = new THREE.MeshStandardMaterial({
    color: 0x1b1d24,
    roughness: 0.42,
    metalness: 0.28,
  });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xd8dee9,
    roughness: 0.2,
    metalness: 0.92,
  });

  // 1. Base estrela com 5 braços curvos e 5 rodinhas duplas arredondadas
  const baseHub = new THREE.Mesh(
    new THREE.CylinderGeometry(0.052, 0.06, 0.065, 22),
    blackPlasticMat,
  );
  baseHub.position.y = 0.095;
  baseHub.castShadow = true;
  group.add(baseHub);

  const casterWheelGeo = new THREE.CylinderGeometry(0.025, 0.025, 0.016, 18);
  casterWheelGeo.rotateZ(Math.PI / 2);
  const casterHoodGeo = new THREE.SphereGeometry(0.028, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.58);

  for (let i = 0; i < 5; i++) {
    const ang = (i / 5) * Math.PI * 2 + Math.PI / 5;
    const armGroup = new THREE.Group();
    armGroup.rotation.y = ang;

    // Braço arqueado suave (curva real de cadeira gamer!)
    const legCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.105, 0.04),
      new THREE.Vector3(0, 0.092, 0.17),
      new THREE.Vector3(0, 0.068, 0.305),
    ]);
    const legGeo = new THREE.TubeGeometry(legCurve, 14, 0.022, 10, false);
    legGeo.scale(1.05, 0.72, 1);
    const legMesh = new THREE.Mesh(legGeo, blackPlasticMat);
    legMesh.castShadow = true;
    armGroup.add(legMesh);

    // Pino metálico + rodinha dupla arredondada
    const stem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.008, 0.008, 0.036, 10),
      chromeMat,
    );
    stem.position.set(0, 0.048, 0.302);
    armGroup.add(stem);

    const hood = new THREE.Mesh(casterHoodGeo, blackPlasticMat);
    hood.position.set(0, 0.027, 0.302);
    armGroup.add(hood);

    for (const sx of [-0.012, 0.012]) {
      const wheel = new THREE.Mesh(casterWheelGeo, blackPlasticMat);
      wheel.position.set(sx, 0.025, 0.302);
      wheel.castShadow = true;
      armGroup.add(wheel);
    }

    group.add(armGroup);
  }

  // 2. Pistão hidráulico central + capa telescópica + mecanismo basculante
  const pistonLower = new THREE.Mesh(
    new THREE.CylinderGeometry(0.032, 0.038, 0.16, 20),
    blackPlasticMat,
  );
  pistonLower.position.y = 0.195;
  pistonLower.castShadow = true;
  group.add(pistonLower);

  const pistonUpper = new THREE.Mesh(
    new THREE.CylinderGeometry(0.026, 0.031, 0.14, 20),
    blackPlasticMat,
  );
  pistonUpper.position.y = 0.33;
  group.add(pistonUpper);

  const mechBox = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 0.055, 0.22),
    blackPlasticMat,
  );
  mechBox.position.set(0, 0.415, -0.01);
  group.add(mechBox);

  // Duas alavancas inclinadas sob o assento (altura + reclinação, igual à foto!)
  for (const [lx, lz, rz] of [
    [-0.14, -0.01, -0.58],
    [-0.11, -0.075, -0.52],
  ] as const) {
    const rod = new THREE.Mesh(
      new THREE.CylinderGeometry(0.005, 0.005, 0.13, 8),
      chromeMat,
    );
    rod.position.set(lx, 0.37, lz);
    rod.rotation.z = rz;
    group.add(rod);

    const paddle = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.012, 0.042, 6, 10),
      blackPlasticMat,
    );
    paddle.position.set(lx - 0.045, 0.335, lz);
    paddle.rotation.z = rz;
    group.add(paddle);
  }

  // 3. Apoio de pés retrátil azul sob a frente do assento (detalhe idêntico à foto!)
  for (const rx of [-0.12, 0.12]) {
    const rail = new THREE.Mesh(
      new THREE.CylinderGeometry(0.007, 0.007, 0.34, 10),
      chromeMat,
    );
    rail.rotation.x = Math.PI / 2;
    rail.position.set(rx, 0.405, 0.08);
    group.add(rail);
  }
  const footBar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.007, 0.007, 0.26, 10),
    chromeMat,
  );
  footBar.rotation.z = Math.PI / 2;
  footBar.position.set(0, 0.405, 0.245);
  group.add(footBar);

  const footrestShape = createRoundedRectShape(0.32, 0.17, 0.04);
  const footrestGeo = new THREE.ExtrudeGeometry(footrestShape, {
    depth: 0.042,
    bevelEnabled: true,
    bevelSize: 0.014,
    bevelThickness: 0.014,
    bevelSegments: 4,
  });
  footrestGeo.rotateX(Math.PI / 2);
  const footrestMesh = new THREE.Mesh(footrestGeo, blueFabricMat);
  footrestMesh.position.set(0, 0.39, 0.13);
  footrestMesh.castShadow = true;
  group.add(footrestMesh);

  // 4. Assento acolchoado arredondado com abas laterais esportivas
  const seatShape = createRoundedRectShape(0.49, 0.47, 0.09);
  const seatGeo = new THREE.ExtrudeGeometry(seatShape, {
    depth: 0.068,
    bevelEnabled: true,
    bevelSize: 0.024,
    bevelThickness: 0.022,
    bevelSegments: 5,
  });
  seatGeo.rotateX(Math.PI / 2);
  const seatMesh = new THREE.Mesh(seatGeo, blueFabricMat);
  seatMesh.position.set(0, 0.505, 0.02);
  seatMesh.castShadow = true;
  seatMesh.receiveShadow = true;
  group.add(seatMesh);

  // Superfície superior texturizada com a faixa preta central do assento
  const seatTopPad = new THREE.Mesh(
    new THREE.PlaneGeometry(0.45, 0.43),
    blueSeatTopMat,
  );
  seatTopPad.rotation.x = -Math.PI / 2;
  seatTopPad.position.set(0, 0.529, 0.02);
  group.add(seatTopPad);

  // Abas laterais arredondadas do assento (bolsters)
  for (const sx of [-1, 1]) {
    const bolster = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.048, 0.34, 8, 14),
      blueFabricMat,
    );
    bolster.rotation.x = Math.PI / 2;
    bolster.rotation.z = sx * 0.14;
    bolster.position.set(sx * 0.235, 0.51, 0.015);
    bolster.castShadow = true;
    group.add(bolster);
  }

  // 5. Encosto anatômico esportivo com silhueta curva (ombros largos + cintura estreita!)
  const backGroup = new THREE.Group();
  backGroup.position.set(0, 0.51, -0.2);
  backGroup.rotation.x = -0.14; // Leve inclinação confortável pra trás

  const backOutline = new THREE.Shape();
  backOutline.moveTo(-0.21, 0.0);
  backOutline.quadraticCurveTo(-0.25, 0.18, -0.22, 0.38);
  backOutline.quadraticCurveTo(-0.265, 0.51, -0.25, 0.61); // Ombro esquerdo
  backOutline.quadraticCurveTo(-0.21, 0.71, -0.13, 0.755);
  backOutline.quadraticCurveTo(0, 0.79, 0.13, 0.755); // Topo arredondado
  backOutline.quadraticCurveTo(0.21, 0.71, 0.25, 0.61); // Ombro direito
  backOutline.quadraticCurveTo(0.265, 0.51, 0.22, 0.38);
  backOutline.quadraticCurveTo(0.25, 0.18, 0.21, 0.0);
  backOutline.closePath();

  const backGeo = new THREE.ExtrudeGeometry(backOutline, {
    depth: 0.068,
    bevelEnabled: true,
    bevelSize: 0.026,
    bevelThickness: 0.024,
    bevelSegments: 5,
  });
  backGeo.translate(0, 0, -0.034);
  const backCore = new THREE.Mesh(backGeo, blueFabricMat);
  backCore.castShadow = true;
  backCore.receiveShadow = true;
  backGroup.add(backCore);

  // Face frontal texturizada com losangos matelassê + faixa "RISE" vertical!
  const backFaceShape = new THREE.Shape();
  backFaceShape.moveTo(-0.2, 0.02);
  backFaceShape.quadraticCurveTo(-0.235, 0.18, -0.205, 0.38);
  backFaceShape.quadraticCurveTo(-0.245, 0.51, -0.232, 0.6);
  backFaceShape.quadraticCurveTo(-0.195, 0.695, -0.12, 0.735);
  backFaceShape.quadraticCurveTo(0, 0.768, 0.12, 0.735);
  backFaceShape.quadraticCurveTo(0.195, 0.695, 0.232, 0.6);
  backFaceShape.quadraticCurveTo(0.245, 0.51, 0.205, 0.38);
  backFaceShape.quadraticCurveTo(0.235, 0.18, 0.2, 0.02);
  backFaceShape.closePath();
  const backFaceGeo = new THREE.ShapeGeometry(backFaceShape, 20);
  // Normaliza UVs de 0..1 pra textura encaixar certinho na silhueta
  const posAttr = backFaceGeo.attributes.position;
  if (posAttr) {
    const uvArr = new Float32Array(posAttr.count * 2);
    for (let i = 0; i < posAttr.count; i++) {
      const px = posAttr.getX(i);
      const py = posAttr.getY(i);
      uvArr[i * 2] = (px + 0.25) / 0.5;
      uvArr[i * 2 + 1] = py / 0.78;
    }
    backFaceGeo.setAttribute("uv", new THREE.BufferAttribute(uvArr, 2));
  }
  const backFace = new THREE.Mesh(backFaceGeo, blueBackFrontMat);
  backFace.position.z = 0.059;
  backGroup.add(backFace);

  // Abas laterais curvas do encosto (bolsters esportivos que abraçam as costas)
  for (const sx of [-1, 1]) {
    const wingCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sx * 0.22, 0.06, 0.04),
      new THREE.Vector3(sx * 0.23, 0.28, 0.05),
      new THREE.Vector3(sx * 0.255, 0.54, 0.055),
      new THREE.Vector3(sx * 0.18, 0.7, 0.03),
    ]);
    const wingGeo = new THREE.TubeGeometry(wingCurve, 18, 0.042, 12, false);
    const wing = new THREE.Mesh(wingGeo, blueFabricMat);
    wing.castShadow = true;
    backGroup.add(wing);

    // Friso preto externo na borda das asas
    const trimCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sx * 0.245, 0.06, 0.015),
      new THREE.Vector3(sx * 0.255, 0.28, 0.02),
      new THREE.Vector3(sx * 0.28, 0.54, 0.025),
      new THREE.Vector3(sx * 0.2, 0.71, 0.008),
    ]);
    const trim = new THREE.Mesh(
      new THREE.TubeGeometry(trimCurve, 16, 0.015, 8, false),
      blackFabricMat,
    );
    backGroup.add(trim);
  }

  // 6. Almofada de pescoço preta arredondada com logo chama branca da Rise Mode!
  const neckGeo = new THREE.SphereGeometry(0.14, 22, 16);
  neckGeo.scale(1.12, 0.74, 0.44);
  const neckPillow = new THREE.Mesh(neckGeo, blackFabricMat);
  neckPillow.position.set(0, 0.665, 0.095);
  neckPillow.castShadow = true;
  backGroup.add(neckPillow);

  const neckLogoPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(0.24, 0.15),
    new THREE.MeshStandardMaterial({
      map: neckTex,
      roughness: 0.85,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    }),
  );
  neckLogoPlane.position.set(0, 0.665, 0.158);
  backGroup.add(neckLogoPlane);

  // Elásticos pretos prendendo a almofada no topo do encosto
  for (const sx of [-0.14, 0.14]) {
    const strap = new THREE.Mesh(
      new THREE.BoxGeometry(0.018, 0.026, 0.13),
      blackFabricMat,
    );
    strap.position.set(sx, 0.665, 0.03);
    backGroup.add(strap);
  }

  // 7. Almofada lombar preta arredondada com "RISE" branco!
  const lumbarShape = createRoundedRectShape(0.32, 0.18, 0.055);
  const lumbarGeo = new THREE.ExtrudeGeometry(lumbarShape, {
    depth: 0.045,
    bevelEnabled: true,
    bevelSize: 0.022,
    bevelThickness: 0.024,
    bevelSegments: 5,
  });
  const lumbarPillow = new THREE.Mesh(lumbarGeo, blackFabricMat);
  lumbarPillow.position.set(0, 0.195, 0.068);
  lumbarPillow.castShadow = true;
  backGroup.add(lumbarPillow);

  const lumbarLogoPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(0.29, 0.145),
    new THREE.MeshStandardMaterial({
      map: lumbarTex,
      roughness: 0.85,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    }),
  );
  lumbarLogoPlane.position.set(0, 0.195, 0.139);
  backGroup.add(lumbarLogoPlane);

  group.add(backGroup);

  // 8. Braços ergonômicos curvos com almofada azul arredondada no topo (idênticos à foto!)
  for (const sx of [-1, 1]) {
    const armCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sx * 0.255, 0.48, 0.02),
      new THREE.Vector3(sx * 0.305, 0.56, 0.08),
      new THREE.Vector3(sx * 0.31, 0.695, 0.05),
      new THREE.Vector3(sx * 0.305, 0.695, -0.14),
      new THREE.Vector3(sx * 0.245, 0.635, -0.22),
    ]);
    const armTube = new THREE.Mesh(
      new THREE.TubeGeometry(armCurve, 22, 0.02, 10, false),
      blackPlasticMat,
    );
    armTube.castShadow = true;
    group.add(armTube);

    // Pino articulado redondo na curva do braço (detalhe da foto!)
    const pivot = new THREE.Mesh(
      new THREE.CylinderGeometry(0.028, 0.028, 0.036, 16),
      blackPlasticMat,
    );
    pivot.rotation.z = Math.PI / 2;
    pivot.position.set(sx * 0.31, 0.63, 0.065);
    group.add(pivot);

    // Almofada azul arredondada apoiando o antebraço
    const armPad = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.032, 0.22, 8, 14),
      blueFabricMat,
    );
    armPad.rotation.x = Math.PI / 2;
    armPad.scale.set(1.05, 0.68, 1);
    armPad.position.set(sx * 0.31, 0.722, -0.045);
    armPad.castShadow = true;
    group.add(armPad);
  }

  // Permite trocar a cor da Cadeira Gamer em tempo real!
  group.userData.setChairColor = (hex: string) => {
    const clean = /^#[0-9a-f]{3,8}$/i.test(hex) ? hex : "#22498a";
    blueFabricMat.color.set(clean);
    drawQuiltedBackCanvas(blueTex.image as HTMLCanvasElement, clean);
    blueTex.needsUpdate = true;
    drawChairSeatCanvas(seatTex.image as HTMLCanvasElement, clean);
    seatTex.needsUpdate = true;
  };

  return group;
}

/* ==========================================================================
   2. MOUSE GAMER ARREDONDADO + TECLADO MECÂNICO RGB + MOUSEPAD ARREDONDADO
   ========================================================================== */

function createKeyboardTexture(aniso: number): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 192;
  const ctx = c.getContext("2d")!;

  ctx.fillStyle = "#151822";
  ctx.fillRect(0, 0, 512, 192);

  // Backlight RGB suave por trás das teclas
  const rgb = ctx.createLinearGradient(0, 0, 512, 0);
  rgb.addColorStop(0, "rgba(56, 189, 248, 0.65)");
  rgb.addColorStop(0.5, "rgba(168, 85, 247, 0.65)");
  rgb.addColorStop(1, "rgba(34, 211, 238, 0.65)");
  ctx.fillStyle = rgb;
  ctx.fillRect(14, 14, 484, 164);

  // Fileiras de teclas mecânicas escuras com destaque WASD
  const rows = 5;
  const cols = 15;
  const padX = 18;
  const padY = 18;
  const cellW = (512 - padX * 2) / cols;
  const cellH = (192 - padY * 2) / rows;
  for (let r = 0; r < rows; r++) {
    for (let col = 0; col < cols; col++) {
      if (r === 4 && col >= 4 && col <= 9) {
        if (col === 4) {
          // Barra de espaço
          ctx.fillStyle = "#1e2330";
          ctx.beginPath();
          ctx.roundRect(padX + col * cellW + 2, padY + r * cellH + 2, cellW * 6 - 4, cellH - 4, 4);
          ctx.fill();
        }
        continue;
      }
      const isWasd = (r === 1 && col === 2) || (r === 2 && (col === 1 || col === 2 || col === 3));
      ctx.fillStyle = isWasd ? "#233c5c" : "#1b1f2b";
      ctx.beginPath();
      ctx.roundRect(padX + col * cellW + 2, padY + r * cellH + 2, cellW - 4, cellH - 4, 4);
      ctx.fill();
      // Mini legenda luminosa no centro da tecla
      ctx.fillStyle = isWasd ? "#38bdf8" : "rgba(210, 230, 255, 0.45)";
      ctx.fillRect(padX + col * cellW + cellW * 0.36, padY + r * cellH + cellH * 0.42, cellW * 0.28, 3);
    }
  }

  const tex = new THREE.CanvasTexture(c);
  configureTex(tex, aniso);
  return tex;
}

/** Constrói Mousepad arredondado + Teclado Mecânico + Mouse Gamer 3D arredondado (espaço local da mesa). */
export function buildRoundedDeskPeripherals3D(aniso = 4): THREE.Group {
  const group = new THREE.Group();

  // 1. Mousepad arredondado com borda costurada
  const padShape = createRoundedRectShape(0.32, 0.86, 0.032);
  const padGeo = new THREE.ExtrudeGeometry(padShape, {
    depth: 0.005,
    bevelEnabled: true,
    bevelSize: 0.002,
    bevelThickness: 0.002,
    bevelSegments: 3,
  });
  padGeo.rotateX(Math.PI / 2);
  const pad = new THREE.Mesh(
    padGeo,
    new THREE.MeshStandardMaterial({ color: 0x131620, roughness: 0.92, metalness: 0.05 }),
  );
  pad.position.set(-0.14, 0.789, -0.11);
  pad.receiveShadow = true;
  group.add(pad);

  // 2. Teclado mecânico gamer arredondado + faixa RGB embaixo
  const kbGroup = new THREE.Group();
  kbGroup.position.set(-0.14, 0.793, -0.2);

  const kbShape = createRoundedRectShape(0.148, 0.43, 0.014);
  const kbBodyGeo = new THREE.ExtrudeGeometry(kbShape, {
    depth: 0.015,
    bevelEnabled: true,
    bevelSize: 0.004,
    bevelThickness: 0.004,
    bevelSegments: 3,
  });
  kbBodyGeo.rotateX(Math.PI / 2);
  const kbBody = new THREE.Mesh(
    kbBodyGeo,
    new THREE.MeshStandardMaterial({ color: 0x1a1e29, roughness: 0.42, metalness: 0.45 }),
  );
  kbBody.position.y = 0.018;
  kbBody.castShadow = true;
  kbGroup.add(kbBody);

  // Top face com teclas mecânicas + backlight RGB
  const kbTex = createKeyboardTexture(aniso);
  const kbTop = new THREE.Mesh(
    new THREE.PlaneGeometry(0.415, 0.136),
    new THREE.MeshStandardMaterial({
      map: kbTex,
      emissive: 0xffffff,
      emissiveMap: kbTex,
      emissiveIntensity: 0.55,
      roughness: 0.55,
    }),
  );
  kbTop.rotation.x = -Math.PI / 2;
  kbTop.rotation.z = -Math.PI / 2;
  kbTop.position.y = 0.0235;
  kbGroup.add(kbTop);

  // Filete RGB inferior do teclado
  const kbGlow = new THREE.Mesh(
    new THREE.BoxGeometry(0.15, 0.004, 0.43),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8 }),
  );
  kbGlow.position.y = 0.003;
  kbGroup.add(kbGlow);
  group.add(kbGroup);

  // 3. MOUSE GAMER ERGONÔMICO ARREDONDADO (esculpido igual um mouse real!)
  const mouseGroup = new THREE.Group();
  mouseGroup.position.set(-0.14, 0.79, 0.16);
  // Orientado apontando pro monitor (+X local da mesa)
  mouseGroup.rotation.y = Math.PI / 2;

  // Casco ergonômico arredondado (meia esfera esculpida em formato de gota/palma!)
  const shellGeo = new THREE.SphereGeometry(0.056, 26, 18, 0, Math.PI * 2, 0, Math.PI * 0.52);
  const sPos = shellGeo.attributes.position;
  if (sPos) {
    for (let i = 0; i < sPos.count; i++) {
      let vx = sPos.getX(i);
      let vy = sPos.getY(i);
      let vz = sPos.getZ(i);
      // Estica no comprimento (Z), afina largura (X) e achata a altura (Y)
      vx *= 0.64;
      vz *= 1.12;
      vy *= 0.62;
      // Parte frontal (+Z) desce mais suave e afunila levemente; traseira (-Z) é mais arredondada pra palma
      if (vz > 0) {
        vy *= 1 - (vz / 0.075) * 0.32;
        vx *= 1 - (vz / 0.095) * 0.12;
      } else {
        vx *= 1 + Math.sin(Math.min(1, Math.abs(vz) / 0.062) * Math.PI) * 0.06;
      }
      // Cintura anatômica suave nas laterais (grip do polegar!)
      const waist = Math.exp(-Math.pow((vz - 0.006) / 0.025, 2));
      vx *= 1 - waist * 0.08;
      sPos.setXYZ(i, vx, vy, vz);
    }
  }
  shellGeo.computeVertexNormals();

  const mouseShellMat = new THREE.MeshStandardMaterial({
    color: 0x1b1f2b,
    roughness: 0.32,
    metalness: 0.25,
  });
  const mouseShell = new THREE.Mesh(shellGeo, mouseShellMat);
  mouseShell.position.y = 0.005;
  mouseShell.castShadow = true;
  mouseGroup.add(mouseShell);

  // Base arredondada inferior + faixa RGB neon contornando a base do mouse
  const baseRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.036, 0.0032, 10, 28),
    new THREE.MeshBasicMaterial({ color: 0xa855f7 }),
  );
  baseRing.rotation.x = Math.PI / 2;
  baseRing.scale.set(0.92, 1.62, 1);
  baseRing.position.set(0, 0.004, -0.002);
  mouseGroup.add(baseRing);

  // Rodinha de scroll luminosa entre os botões esquerdo e direito
  const scrollWheel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0095, 0.0095, 0.007, 16),
    new THREE.MeshStandardMaterial({
      color: 0x11131a,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.9,
      roughness: 0.3,
    }),
  );
  scrollWheel.rotation.z = Math.PI / 2;
  scrollWheel.position.set(0, 0.026, 0.032);
  mouseGroup.add(scrollWheel);

  // Vinco sutil separando os cliques esquerdo/direito + logo RGB na traseira da palma
  const clickSeam = new THREE.Mesh(
    new THREE.BoxGeometry(0.0018, 0.003, 0.036),
    new THREE.MeshBasicMaterial({ color: 0x0b0d12 }),
  );
  clickSeam.position.set(0, 0.0265, 0.038);
  mouseGroup.add(clickSeam);

  const palmLogo = new THREE.Mesh(
    new THREE.CircleGeometry(0.0075, 16),
    new THREE.MeshBasicMaterial({ color: 0xa855f7 }),
  );
  palmLogo.rotation.x = -Math.PI / 2 - 0.25;
  palmLogo.position.set(0, 0.0335, -0.025);
  mouseGroup.add(palmLogo);

  // Dois botõezinhos laterais arredondados de polegar
  for (const bz of [0.004, 0.022]) {
    const sideBtn = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.0025, 0.008, 4, 8),
      new THREE.MeshStandardMaterial({ color: 0x343a4c, roughness: 0.35, metalness: 0.4 }),
    );
    sideBtn.rotation.x = Math.PI / 2;
    sideBtn.position.set(0.031, 0.017, bz);
    mouseGroup.add(sideBtn);
  }

  group.add(mouseGroup);
  return group;
}

/* ==========================================================================
   3. LIVRO 3D INTERATIVO ("GUIA DO QUARTO 3D") COM PÁGINAS ILUSTRADAS!
   ========================================================================== */

export const GUIDE_BOOK_SPREAD_COUNT = 8;

interface BookPageContent {
  pageNum: number;
  badge: string;
  title: string;
  accent: string;
  artKind:
    | "move"
    | "cases"
    | "open-case"
    | "shelves"
    | "posters"
    | "figures"
    | "pc-light"
    | "music-rug"
    | "furniture"
    | "wardrobe-decor"
    | "friends-gifts"
    | "chat-voice"
    | "cinema-hall"
    | "cinema-screen"
    | "cloud"
    | "shortcuts";
  highlights: Array<{ icon: string; heading: string; desc: string }>;
  footerTip: string;
}

const GUIDE_SPREADS: Array<[BookPageContent, BookPageContent]> = [
  [
    {
      pageNum: 1,
      badge: "CAPÍTULO 1 · EXPLORAÇÃO",
      title: "Andar pelo Quarto e Corredor",
      accent: "#f59e0b",
      artKind: "move",
      highlights: [
        { icon: "⌨", heading: "No PC: W A S D + E / Q", desc: "Ande pelo Quarto, saia pela porta pro Corredor e vá até o Cinema 3D!" },
        { icon: "🖱", heading: "Arraste o fundo pra olhar 360°", desc: "Gire a visão pra qualquer parede, teto, mesa, corredor ou telão." },
        { icon: "📱", heading: "No Celular: 2 Joysticks + Pinça", desc: "Esquerdo anda, direito gira 360° e pinça com 2 dedos aproxima." },
      ],
      footerTip: "Dica: passe o mouse nos objetos pra ver o brilho verde editável!",
    },
    {
      pageNum: 2,
      badge: "CAPÍTULO 2 · 6 COLEÇÕES",
      title: "Games, Filmes, Animes & Livros",
      accent: "#38bdf8",
      artKind: "cases",
      highlights: [
        { icon: "➕", heading: "“+ Guardar” · ✓ Guardado em Verde", desc: "Veja na hora o que já está no quarto e organize tudo nas estantes!" },
        { icon: "🎯", heading: "Quero Zerar, Assistir e Ler!", desc: "Adicione desejos de Games, Filmes/Animes/Séries/Doramas e Livros/HQs." },
        { icon: "📚", heading: "Pilha Automática na Mesa do PC", desc: "Cada título novo cadastrado já chega empilhado na mesa do PC!" },
      ],
      footerTip: "Se tirar um item do quarto, ele continua salvo normalmente nas suas abas!",
    },
  ],
  [
    {
      pageNum: 3,
      badge: "CAPÍTULO 3 · MÍDIA FÍSICA 3D",
      title: "Abrir Caixas, Mangás e HQs",
      accent: "#a855f7",
      artKind: "open-case",
      highlights: [
        { icon: "💿", heading: "CDs, Fitas e Multi-Discos (IA)", desc: "Abra jogos pra puxar cartuchos reais ou CDs/DVDs fininhos (1 a 4 discos)!" },
        { icon: "📖", heading: "Livros, Mangás e HQs Abertos!", desc: "Abra pra ver páginas de livro, cenas reais de mangá e páginas de HQ!" },
        { icon: "✋", heading: "Carregue na Mão & Física Real", desc: "Carregue caixinhas pro PC ou prateleiras avulsas e vire a lombada!" },
      ],
      footerTip: "As caixinhas têm física real: não atravessam paredes nem entram uma na outra!",
    },
    {
      pageNum: 4,
      badge: "CAPÍTULO 4 · ESTANTES",
      title: "Plaquinhas, LED e Adesivos",
      accent: "#10b981",
      artKind: "shelves",
      highlights: [
        { icon: "🏷", heading: "Plaquinhas & Divisórias Livres", desc: "Clique na frente da tábua pra escrever ou em cima pra pôr divisórias." },
        { icon: "💡", heading: "Cor e LED Próprio por Estante", desc: "Deixe uma estante lilás e outra amarela, estique ou crie novas estantes!" },
        { icon: "✨", heading: "Adesivos do Google em Tudo", desc: "Cole e arraste adesivos na estante, mesa, cadeira, armário ou paredes!" },
      ],
      footerTip: "Use Q e E pra girar novas estantes antes de clicar no chão!",
    },
  ],
  [
    {
      pageNum: 5,
      badge: "CAPÍTULO 5 · PAREDES & CORREDOR",
      title: "Pôsteres Esticáveis & Papel de Parede",
      accent: "#ec4899",
      artKind: "posters",
      highlights: [
        { icon: "↔", heading: "Estique Quadros em HD sem Distorcer", desc: "Puxe o cantinho verde do quadro na parede ou use Largura/Altura!" },
        { icon: "✨", heading: "Google HD, Pollinations IA & Corredor", desc: "Pendure quadros no quarto, atrás da porta e nas 4 paredes do Corredor!" },
        { icon: "🎨", heading: "Botão “Parede” · Papel & Cor Lisa", desc: "Escolha 12 estilos pré-prontos, qualquer cor lisa ou busque no Google HD!" },
      ],
      footerTip: "Imagens de baixa qualidade do Google são melhoradas pra HD pela IA!",
    },
    {
      pageNum: 6,
      badge: "CAPÍTULO 6 · COLECIONÁVEIS",
      title: "Action Figures 3D & Presentes",
      accent: "#f97316",
      artKind: "figures",
      highlights: [
        { icon: "🗿", heading: "Crie Qualquer Personagem em HD", desc: "Busque na web, suba foto ou cole link — recorte 3D automático!" },
        { icon: "🎁", heading: "Embrulhe e Dê de Presente!", desc: "Envie pra um amigo: chega numa caixa brilhante atrás da porta dele!" },
        { icon: "🏅", heading: "Gravação Especial no Pedestal", desc: "Presentes vêm com nome do amigo e data gravados embaixo da base!" },
      ],
      footerTip: "Action Figures recebidos de presente preservam o tamanho original dado!",
    },
  ],
  [
    {
      pageNum: 7,
      badge: "CAPÍTULO 7 · PC GAMER & LUZ",
      title: "Monitor com YouTube e Hora Real",
      accent: "#06b6d4",
      artKind: "pc-light",
      highlights: [
        { icon: "▶", heading: "YouTube ao Vivo no Monitor 3D!", desc: "Clique no monitor → aba YouTube: rode vídeos com som, volume e pause!" },
        { icon: "🖥", heading: "Papel de Parede via Google + Brilho", desc: "Busque direto no Google, mude o brilho neon e veja a hora real!" },
        { icon: "💡", heading: "Botão “Luz” no Topo do Quarto", desc: "Regule a iluminação geral do quarto e a intensidade das fitas LED." },
      ],
      footerTip: "Use o botão “🖱 Interagir” pra clicar direto dentro do vídeo no monitor!",
    },
    {
      pageNum: 8,
      badge: "CAPÍTULO 8 · MÚSICA & TAPETE",
      title: "Celular Spotify/Deezer & Tapete",
      accent: "#22c55e",
      artKind: "music-rug",
      highlights: [
        { icon: "📱", heading: "Celular em Pé ao Lado do Abajur", desc: "Clique no celular no criado-mudo pra conectar Spotify ou Deezer!" },
        { icon: "🎵", heading: "Ouça Junto com Seus Amigos!", desc: "A música fica no mini-player enquanto vocês andam pelo quarto!" },
        { icon: "🧶", heading: "Tapete Fofinho Movível & Google", desc: "Clique no tapete pra mover ou pôr qualquer imagem mantendo textura peluda!" },
      ],
      footerTip: "Qualquer imagem escolhida pro tapete ganha pelinhos, costura e franjinhas!",
    },
  ],
  [
    {
      pageNum: 9,
      badge: "CAPÍTULO 9 · MÓVEIS & ARMÁRIO",
      title: "Mova Móveis & Estilo do Armário",
      accent: "#84cc16",
      artKind: "furniture",
      highlights: [
        { icon: "🛏", heading: "Todos os Móveis São Livres!", desc: "Clique na Cama, Mesa, Cadeira, Criado-mudo, Tapete, Espelho ou Armário." },
        { icon: "🎨", heading: "Mude a Cor e Estilo do Armário!", desc: "No Guarda-roupas → aba “🎨 Armário” pra ver o móvel mudando ao vivo!" },
        { icon: "🧲", heading: "Itens da Mesa Acompanham Junto", desc: "Monitor, Livro Guia, Celular no criado-mudo e Figures se movem juntos!" },
      ],
      footerTip: "Use Q e E pra girar qualquer móvel antes de clicar no chão!",
    },
    {
      pageNum: 10,
      badge: "CAPÍTULO 10 · MODA & AVATAR",
      title: "Guarda-Roupas 3D & Espelho Real",
      accent: "#ec4899",
      artKind: "wardrobe-decor",
      highlights: [
        { icon: "👕", heading: "Camisas, Calças e Bermudas!", desc: "Crie peças com estampas, Google, desenho ou foto — última roupa sempre salva!" },
        { icon: "🎁", heading: "Presenteie Roupas pros Amigos", desc: "A roupa sai do seu armário e chega na caixa atrás da porta do amigo!" },
        { icon: "🪞", heading: "Espelho 3D & Criador de Avatar", desc: "Veja seu reflexo real no Espelho e edite pele, gênero e cabelo no Perfil!" },
      ],
      footerTip: "Roupas recebidas de presente são exclusivas e não podem ser editadas!",
    },
  ],
  [
    {
      pageNum: 11,
      badge: "CAPÍTULO 11 · AMIGOS & ONLINE",
      title: "Visitas, Campainha & Privacidade",
      accent: "#f43f5e",
      artKind: "friends-gifts",
      highlights: [
        { icon: "🟢", heading: "Amigos Online & Alerta no Quarto", desc: "Veja quem está online no app ou no Quarto 3D e receba aviso ao vivo!" },
        { icon: "🔒", heading: "Quarto 3D Exclusivo pra Amigos", desc: "Não-amigos só veem seu perfil/coleção — a porta fica trancada pra eles!" },
        { icon: "🔔", heading: "Campainha & Ajuda nas Caixinhas", desc: "Clique no amigo no quarto pra autorizar mover caixinhas durante a visita!" },
      ],
      footerTip: "Assim que o amigo sai do quarto, a permissão de mexer bloqueia sozinha!",
    },
    {
      pageNum: 12,
      badge: "CAPÍTULO 12 · VOZ & CHAT 3D",
      title: "Chatbox, Balãozinho & Call 3D",
      accent: "#6366f1",
      artKind: "chat-voice",
      highlights: [
        { icon: "💬", heading: "Chatbox + Balãozinho na Cabeça!", desc: "Use “💬 Chat” no topo: suas falas aparecem num balão 3D acima do avatar!" },
        { icon: "🎙", heading: "Call de Voz por Proximidade 3D", desc: "Clique em “🎙 Call 3D” pra conversar — quem chega perto fica mais alto!" },
        { icon: "🎧", heading: "Áudio Espacial Esquerda / Direita", desc: "O som acompanha a posição real dos bonequinhos no Quarto e no Cinema!" },
      ],
      footerTip: "Um anel verde pulsa no bonequinho de quem estiver falando na Call 3D!",
    },
  ],
  [
    {
      pageNum: 13,
      badge: "CAPÍTULO 13 · SEGUNDO CÔMODO",
      title: "Corredor & Sala de Cinema 3D",
      accent: "#e11d48",
      artKind: "cinema-hall",
      highlights: [
        { icon: "🚪", heading: "Saia pela Porta ou Use “Cinema 3D”", desc: "Chegue perto da porta do quarto pra sair no corredor até a porta vizinha!" },
        { icon: "🖼", heading: "Decore o Corredor com Quadros!", desc: "Todas as 4 paredes do corredor aceitam pôsteres e quadros em HD!" },
        { icon: "💺", heading: "18 Poltronas Vermelhas Sentáveis", desc: "Clique em qualquer poltrona pra sentar ao lado dos amigos — WASD levanta!" },
      ],
      footerTip: "Os bonequinhos sentam de verdade nas poltronas olhando pro Telão!",
    },
    {
      pageNum: 14,
      badge: "CAPÍTULO 14 · TELÃO GIGANTE",
      title: "Filmes, YouTube & Transmitir Tela",
      accent: "#f59e0b",
      artKind: "cinema-screen",
      highlights: [
        { icon: "▶", heading: "YouTube Sincronizado no Telão", desc: "Clique no Telão gigante pra rodar filmes, animes ou lives pra todos juntos!" },
        { icon: "🖥", heading: "Transmitir Sua Tela (Netflix/PC)!", desc: "Compartilhe qualquer aba com áudio ao vivo pro Telão 3D dos amigos!" },
        { icon: "💡", heading: "MP4 + Luzes de Cinema Automáticas", desc: "As luzes abaixam quando a sessão começa (ou use Apagar/Acender luzes)!" },
      ],
      footerTip: "Marque “Compartilhar áudio da guia” ao transmitir Netflix ou Crunchyroll!",
    },
  ],
  [
    {
      pageNum: 15,
      badge: "CAPÍTULO 15 · NUVEM & CELULAR",
      title: "Salvo na Conta em Todo Lugar",
      accent: "#38bdf8",
      artKind: "cloud",
      highlights: [
        { icon: "☁", heading: "Sincronização Automática na Conta", desc: "Quarto, paredes, tapete, armário, pôsteres e figures salvam na nuvem!" },
        { icon: "🚀", heading: "Qualidade Adaptativa no Celular", desc: "O motor 3D ajusta a qualidade sozinho conforme a potência do aparelho." },
        { icon: "⛶", heading: "Modo Tela Cheia Completo", desc: "Expanda pro Fullscreen com todos os menus, Chat, Call 3D e Cinema!" },
      ],
      footerTip: "O selo “Salvo na conta” confirma que tudo está sincronizado na nuvem!",
    },
    {
      pageNum: 16,
      badge: "CAPÍTULO 16 · RESUMO DE OURO",
      title: "Domine Seu Espaço 3D!",
      accent: "#eab308",
      artKind: "shortcuts",
      highlights: [
        { icon: "🟢", heading: "Brilho Verde = Local Editável!", desc: "Sempre que algo destacar em verde ao passar o mouse, dá pra clicar!" },
        { icon: "🎯", heading: "Botão “Tutorial” Guiado ao Vivo", desc: "Tour interativo de 16 etapas levando a câmera até cada recurso do quarto!" },
        { icon: "🎬", heading: "Quarto + Cinema + Voz com Amigos", desc: "Colecione seus 6 nichos, ouça música, converse e veja filmes juntos!" },
      ],
      footerTip: "Clique neste Livro Guia na mesa sempre que quiser revisar qualquer dica!",
    },
  ],
];

function drawPageIllustration(
  ctx: CanvasRenderingContext2D,
  kind: BookPageContent["artKind"],
  accent: string,
  x: number,
  y: number,
  w: number,
  h: number,
) {
  ctx.save();
  // Moldura ilustrada em fundo escuro elegante pra destacar os ícones/diagramas
  const bg = ctx.createLinearGradient(x, y, x + w, y + h);
  bg.addColorStop(0, "#141a2e");
  bg.addColorStop(1, "#1e2742");
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 24);
  ctx.fill();
  ctx.strokeStyle = accent;
  ctx.lineWidth = 4;
  ctx.stroke();

  const cx = x + w / 2;
  const cy = y + h / 2;

  if (kind === "move") {
    // Teclas WASD desenhadas + ícone de mouse/joystick
    const keys = [
      { k: "W", kx: cx - 180, ky: cy - 42 },
      { k: "A", kx: cx - 238, ky: cy + 16 },
      { k: "S", kx: cx - 180, ky: cy + 16 },
      { k: "D", kx: cx - 122, ky: cy + 16 },
      { k: "Q", kx: cx - 238, ky: cy - 42 },
      { k: "E", kx: cx - 122, ky: cy - 42 },
    ];
    for (const item of keys) {
      ctx.fillStyle = item.k === "Q" || item.k === "E" ? "#263354" : "#2f3d63";
      ctx.beginPath();
      ctx.roundRect(item.kx - 24, item.ky - 24, 48, 48, 10);
      ctx.fill();
      ctx.strokeStyle = accent;
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.fillStyle = "#fff";
      ctx.font = "800 24px 'Segoe UI', sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(item.k, item.kx, item.ky + 1);
    }
    // 2 joysticks mobile à direita
    for (const [jx, lbl] of [
      [cx + 80, "ANDAR"],
      [cx + 210, "360°"],
    ] as const) {
      ctx.strokeStyle = "rgba(255,255,255,0.35)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(jx, cy - 4, 44, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.arc(jx + 10, cy - 10, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#dbeafe";
      ctx.font = "700 16px 'Segoe UI', sans-serif";
      ctx.fillText(lbl, jx, cy + 62);
    }
  } else if (kind === "cases") {
    // Prateleira com caixinhas em 4 poses: lombada, inclinada, vitrine e pilha deitada!
    ctx.fillStyle = "#5c3921";
    ctx.fillRect(x + 40, y + h - 42, w - 80, 16);
    const colors = ["#2563eb", "#10b981", "#f59e0b", "#ef4444"];
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = colors[i]!;
      ctx.beginPath();
      ctx.roundRect(x + 70 + i * 26, y + 66, 20, 114, 4);
      ctx.fill();
    }
    // Caixinha vitrine frontal
    ctx.fillStyle = "#38bdf8";
    ctx.beginPath();
    ctx.roundRect(cx - 50, y + 54, 92, 126, 8);
    ctx.fill();
    ctx.fillStyle = "#0f172a";
    ctx.fillRect(cx - 42, y + 66, 76, 82);
    ctx.fillStyle = "#fde68a";
    ctx.font = "800 18px 'Segoe UI', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("3D", cx - 4, y + 114);
    // Pilha de caixinhas deitadas
    for (let s = 0; s < 3; s++) {
      ctx.fillStyle = s % 2 === 0 ? "#a855f7" : "#ec4899";
      ctx.beginPath();
      ctx.roundRect(cx + 95, y + h - 68 - s * 26, 120, 22, 5);
      ctx.fill();
    }
  } else if (kind === "open-case") {
    // Caixinha aberta com CD brilhante à direita e cartucho retrô ao lado
    ctx.fillStyle = "#1d4ed8";
    ctx.beginPath();
    ctx.roundRect(cx - 170, y + 36, 130, 152, 10);
    ctx.roundRect(cx - 32, y + 36, 130, 152, 10);
    ctx.fill();
    ctx.strokeStyle = "#93c5fd";
    ctx.lineWidth = 3;
    ctx.stroke();
    // CD brilhante
    const cdG = ctx.createRadialGradient(cx + 33, cy, 8, cx + 33, cy, 52);
    cdG.addColorStop(0, "#ffffff");
    cdG.addColorStop(0.3, "#38bdf8");
    cdG.addColorStop(0.7, "#c084fc");
    cdG.addColorStop(1, "#e2e8f0");
    ctx.fillStyle = cdG;
    ctx.beginPath();
    ctx.arc(cx + 33, cy, 50, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#1e293b";
    ctx.beginPath();
    ctx.arc(cx + 33, cy, 12, 0, Math.PI * 2);
    ctx.fill();
    // Cartucho
    ctx.fillStyle = "#94a3b8";
    ctx.beginPath();
    ctx.roundRect(cx + 128, y + 66, 98, 96, 10);
    ctx.fill();
    ctx.fillStyle = "#f59e0b";
    ctx.fillRect(cx + 142, y + 84, 70, 56);
  } else if (kind === "shelves") {
    // Estante com plaquinha dourada + divisória + setas de esticar!
    ctx.strokeStyle = "#8c5a34";
    ctx.lineWidth = 10;
    ctx.strokeRect(cx - 150, y + 34, 300, 154);
    ctx.fillStyle = "#8c5a34";
    ctx.fillRect(cx - 150, y + 108, 300, 12);
    // Plaquinha dourada
    ctx.fillStyle = "#f59e0b";
    ctx.beginPath();
    ctx.roundRect(cx - 72, y + 103, 144, 24, 6);
    ctx.fill();
    ctx.fillStyle = "#1e1b4b";
    ctx.font = "800 15px 'Segoe UI', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("JOGOS DE PS2", cx, y + 120);
    // Divisória
    ctx.fillStyle = "#34d399";
    ctx.fillRect(cx + 38, y + 40, 10, 68);
    // Setas de esticar nas laterais
    ctx.fillStyle = "#34d399";
    ctx.font = "800 34px 'Segoe UI', sans-serif";
    ctx.fillText("◀", cx - 186, cy + 8);
    ctx.fillText("▶", cx + 186, cy + 8);
  } else if (kind === "posters") {
    // Quadro iluminado na parede + porta com pôster atrás!
    ctx.fillStyle = "#ec4899";
    ctx.fillRect(cx - 145, y + 32, 130, 8);
    ctx.fillStyle = "#1f2937";
    ctx.strokeStyle = "#f472b6";
    ctx.lineWidth = 6;
    ctx.fillRect(cx - 150, y + 48, 140, 138);
    ctx.strokeRect(cx - 150, y + 48, 140, 138);
    ctx.fillStyle = "#fde047";
    ctx.font = "800 22px 'Segoe UI', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("✨ IA HD", cx - 80, y + 122);
    // Porta com pôster
    ctx.fillStyle = "#5b3720";
    ctx.fillRect(cx + 56, y + 32, 112, 162);
    ctx.fillStyle = "#38bdf8";
    ctx.fillRect(cx + 76, y + 54, 72, 92);
    ctx.fillStyle = "#fbbf24";
    ctx.beginPath();
    ctx.arc(cx + 150, y + 116, 6, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === "figures") {
    // Pedestal iluminado com estatueta estilizada e anel 360°
    ctx.strokeStyle = "rgba(249, 115, 22, 0.55)";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(cx, y + h - 42, 110, 26, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = "#1e293b";
    ctx.beginPath();
    ctx.ellipse(cx, y + h - 48, 72, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#f59e0b";
    ctx.lineWidth = 4;
    ctx.stroke();
    // Silhueta bonequinho HD
    ctx.fillStyle = "#fb923c";
    ctx.beginPath();
    ctx.arc(cx, y + 76, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.roundRect(cx - 28, y + 106, 56, 58, 18);
    ctx.fill();
    ctx.fillStyle = "#fff";
    ctx.font = "800 18px 'Segoe UI', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("HD 360°", cx, y + 82);
  } else if (kind === "pc-light") {
    // Monitor brilhante com relógio + controle de luz
    const screenG = ctx.createLinearGradient(cx - 140, y + 40, cx + 80, y + 150);
    screenG.addColorStop(0, "#0ea5e9");
    screenG.addColorStop(1, "#7c3aed");
    ctx.fillStyle = screenG;
    ctx.beginPath();
    ctx.roundRect(cx - 165, y + 40, 210, 120, 12);
    ctx.fill();
    ctx.strokeStyle = "#e2e8f0";
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.fillStyle = "#fff";
    ctx.font = "800 22px 'Segoe UI', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("18:45", cx - 60, y + 108);
    // Sol / brilho à direita
    ctx.fillStyle = "#fde047";
    ctx.beginPath();
    ctx.arc(cx + 135, cy, 34, 0, Math.PI * 2);
    ctx.fill();
    for (let a = 0; a < 8; a++) {
      const ang = (a / 8) * Math.PI * 2;
      ctx.strokeStyle = "#fde047";
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(cx + 135 + Math.cos(ang) * 44, cy + Math.sin(ang) * 44);
      ctx.lineTo(cx + 135 + Math.cos(ang) * 58, cy + Math.sin(ang) * 58);
      ctx.stroke();
    }
  } else if (kind === "furniture") {
    // Planta baixa estilizada com Cama, Mesa, Cadeira e setas verdes de mover!
    ctx.strokeStyle = "rgba(132, 204, 22, 0.5)";
    ctx.lineWidth = 3;
    ctx.strokeRect(x + 48, y + 26, w - 96, h - 52);
    // Cama
    ctx.fillStyle = "#3b82f6";
    ctx.beginPath();
    ctx.roundRect(x + 70, y + 48, 92, 118, 10);
    ctx.fill();
    // Mesa + Cadeira
    ctx.fillStyle = "#854d0e";
    ctx.beginPath();
    ctx.roundRect(x + w - 160, y + 48, 72, 118, 8);
    ctx.fill();
    ctx.fillStyle = "#2563eb";
    ctx.beginPath();
    ctx.arc(x + w - 200, cy, 26, 0, Math.PI * 2);
    ctx.fill();
    // Setas verdes no centro
    ctx.fillStyle = "#84cc16";
    ctx.font = "800 32px 'Segoe UI', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("✥ Q/E", cx - 10, cy + 10);
  } else if (kind === "cloud") {
    // Nuvem brilhante conectando PC e celular
    ctx.fillStyle = "#818cf8";
    ctx.beginPath();
    ctx.arc(cx - 34, cy - 10, 34, 0, Math.PI * 2);
    ctx.arc(cx + 6, cy - 26, 44, 0, Math.PI * 2);
    ctx.arc(cx + 52, cy - 8, 30, 0, Math.PI * 2);
    ctx.fillRect(cx - 34, cy - 12, 86, 36);
    ctx.fill();
    ctx.fillStyle = "#fff";
    ctx.font = "800 22px 'Segoe UI', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("✓ SALVO NA CONTA", cx + 6, y + h - 30);
  } else if (kind === "friends-gifts") {
    // Porta aberta + Caixa de Presente com laço + Campainha!
    ctx.fillStyle = "#5b3720";
    ctx.fillRect(cx - 190, y + 32, 92, 156);
    ctx.fillStyle = "#fef08a";
    ctx.font = "800 32px 'Segoe UI Emoji', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("🔔", cx - 144, y + 115);
    // Caixa de presente vermelha com laço dourado
    ctx.fillStyle = "#dc2626";
    ctx.beginPath();
    ctx.roundRect(cx - 46, y + 72, 108, 104, 12);
    ctx.fill();
    ctx.fillStyle = "#fbbf24";
    ctx.fillRect(cx - 4, y + 72, 24, 104);
    ctx.fillRect(cx - 46, y + 112, 108, 22);
    ctx.font = "800 40px 'Segoe UI Emoji', sans-serif";
    ctx.fillText("🎀", cx + 8, y + 66);
    // Amigo acenando à direita
    ctx.fillStyle = "#38bdf8";
    ctx.beginPath();
    ctx.arc(cx + 148, y + 84, 28, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.roundRect(cx + 116, y + 116, 64, 62, 18);
    ctx.fill();
  } else if (kind === "wardrobe-decor") {
    // Camisa gamer customizada + adesivos + prateleira flutuante
    ctx.fillStyle = "#ec4899";
    ctx.beginPath();
    ctx.roundRect(cx - 175, y + 48, 110, 124, 18);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.font = "800 42px 'Segoe UI Emoji', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("🎮", cx - 120, y + 114);
    // Adesivo redondo
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(cx + 15, y + 108, 44, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#6d28d9";
    ctx.beginPath();
    ctx.arc(cx + 15, y + 108, 37, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillText("⭐", cx + 15, y + 114);
    // Prateleira avulsa + parede
    ctx.fillStyle = "#a16207";
    ctx.fillRect(cx + 96, y + 124, 126, 16);
    ctx.fillStyle = "#38bdf8";
    ctx.fillRect(cx + 100, y + 140, 118, 6);
  } else if (kind === "music-rug") {
    // Smartphone no dock (Spotify/Deezer) + Tapete fofinho com franjinhas!
    ctx.fillStyle = "#111827";
    ctx.beginPath();
    ctx.roundRect(cx - 210, y + 32, 92, 158, 16);
    ctx.fill();
    ctx.strokeStyle = "#1db954";
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.fillStyle = "#1db954";
    ctx.font = "900 34px 'Segoe UI Emoji', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("♫", cx - 164, y + 108);
    ctx.fillStyle = "#c084fc";
    ctx.font = "800 18px 'Segoe UI', sans-serif";
    ctx.fillText("SPOTIFY / DEEZER", cx - 164, y + 158);
    // Tapete felpudo à direita
    ctx.fillStyle = "#4c1d95";
    ctx.beginPath();
    ctx.roundRect(cx - 48, y + 54, 240, 118, 22);
    ctx.fill();
    ctx.strokeStyle = "#e9d5ff";
    ctx.lineWidth = 4;
    ctx.setLineDash([8, 6]);
    ctx.strokeRect(cx - 34, y + 68, 212, 90);
    ctx.setLineDash([]);
    ctx.fillStyle = "#fef08a";
    ctx.font = "800 22px 'Segoe UI', sans-serif";
    ctx.fillText("TAPETE FOFINHO 3D", cx + 72, y + 120);
  } else if (kind === "chat-voice") {
    // Balãozinho de fala + microfone com ondas de proximidade 3D!
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.roundRect(cx - 235, y + 40, 220, 96, 22);
    ctx.fill();
    ctx.strokeStyle = "#6366f1";
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.fillStyle = "#0f172a";
    ctx.font = "800 24px 'Segoe UI', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("Bora pro Cinema?", cx - 125, y + 96);
    // Microfone + ondas 3D verdes à direita
    for (let r = 1; r <= 3; r++) {
      ctx.strokeStyle = `rgba(52, 211, 153, ${0.85 - r * 0.22})`;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(cx + 125, y + 112, 26 + r * 22, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = "#10b981";
    ctx.beginPath();
    ctx.arc(cx + 125, y + 112, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#052013";
    ctx.font = "900 32px 'Segoe UI Emoji', sans-serif";
    ctx.fillText("🎙", cx + 125, y + 124);
  } else if (kind === "cinema-hall") {
    // Letreiro Neon SALA DE CINEMA + 3 fileiras de poltronas vermelhas!
    ctx.fillStyle = "#2b0a18";
    ctx.beginPath();
    ctx.roundRect(cx - 190, y + 26, 380, 56, 16);
    ctx.fill();
    ctx.strokeStyle = "#f43f5e";
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.fillStyle = "#ffffff";
    ctx.font = "900 26px 'Segoe UI Emoji', 'Segoe UI', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("🎬 SALA DE CINEMA 3D", cx, y + 62);
    for (let row = 0; row < 2; row++) {
      for (let col = 0; col < 6; col++) {
        ctx.fillStyle = row === 0 ? "#be123c" : "#9f1239";
        ctx.beginPath();
        ctx.roundRect(cx - 175 + col * 60, y + 106 + row * 48, 44, 34, 8);
        ctx.fill();
      }
    }
  } else if (kind === "cinema-screen") {
    // Telão Gigante iluminado com cortinas vermelhas laterais e botão Play!
    ctx.fillStyle = "#881337";
    ctx.fillRect(cx - 260, y + 26, 56, 172);
    ctx.fillRect(cx + 204, y + 26, 56, 172);
    const scr = ctx.createLinearGradient(cx - 196, y + 32, cx + 196, y + 190);
    scr.addColorStop(0, "#1e1b4b");
    scr.addColorStop(1, "#0f172a");
    ctx.fillStyle = scr;
    ctx.fillRect(cx - 196, y + 32, 392, 160);
    ctx.strokeStyle = "#fbbf24";
    ctx.lineWidth = 4;
    ctx.strokeRect(cx - 196, y + 32, 392, 160);
    ctx.fillStyle = "#f43f5e";
    ctx.beginPath();
    ctx.arc(cx, y + 112, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.font = "900 30px 'Segoe UI', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("▶", cx + 3, y + 123);
  } else {
    // Shortcuts / Destaque verde
    ctx.strokeStyle = "#22c55e";
    ctx.lineWidth = 6;
    ctx.fillStyle = "rgba(34, 197, 94, 0.16)";
    ctx.beginPath();
    ctx.roundRect(cx - 170, y + 44, 340, 128, 18);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#86efac";
    ctx.font = "800 28px 'Segoe UI', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("● BRILHO VERDE = CLIQUE!", cx, cy + 10);
  }

  ctx.restore();
}

function drawBookPageCanvas(canvas: HTMLCanvasElement, page: BookPageContent, isLeft: boolean) {
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext("2d")!;

  // Papel creme editorial aconchegante com leve sombra na lombada
  const paperG = ctx.createLinearGradient(0, 0, 1024, 0);
  if (isLeft) {
    paperG.addColorStop(0, "#f5efe2");
    paperG.addColorStop(0.88, "#fbf8f1");
    paperG.addColorStop(1, "#dfd5c3");
  } else {
    paperG.addColorStop(0, "#dfd5c3");
    paperG.addColorStop(0.12, "#fbf8f1");
    paperG.addColorStop(1, "#f5efe2");
  }
  ctx.fillStyle = paperG;
  ctx.fillRect(0, 0, 1024, 1024);

  // Moldura fina editorial
  ctx.strokeStyle = "rgba(120, 95, 62, 0.28)";
  ctx.lineWidth = 3;
  ctx.strokeRect(46, 46, 932, 932);

  // Badge superior colorido
  ctx.fillStyle = page.accent;
  ctx.beginPath();
  ctx.roundRect(76, 76, 430, 42, 21);
  ctx.fill();
  ctx.fillStyle = "#0f172a";
  ctx.font = "800 22px 'Segoe UI', system-ui, sans-serif";
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText(page.badge, 100, 98);

  // Número da página no canto superior oposto
  ctx.fillStyle = "#7c6a52";
  ctx.font = "700 26px 'Segoe UI', system-ui, sans-serif";
  ctx.textAlign = "right";
  ctx.fillText(`Pág. ${page.pageNum} / ${GUIDE_BOOK_SPREAD_COUNT * 2}`, 946, 98);

  // Título principal
  ctx.fillStyle = "#181d30";
  ctx.font = "900 46px 'Segoe UI', system-ui, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText(page.title, 76, 174);

  // Ilustração visual grande da página!
  drawPageIllustration(ctx, page.artKind, page.accent, 76, 214, 872, 224);

  // 3 cartões visuais super claros (ícone + título + 1 linha direta)
  let cy = 472;
  for (const h of page.highlights) {
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.roundRect(76, cy, 872, 128, 18);
    ctx.fill();
    ctx.strokeStyle = "rgba(24, 29, 48, 0.12)";
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Ícone à esquerda
    ctx.fillStyle = page.accent + "26";
    ctx.beginPath();
    ctx.roundRect(96, cy + 20, 88, 88, 16);
    ctx.fill();
    ctx.fillStyle = "#181d30";
    ctx.font = "700 42px 'Segoe UI Emoji', 'Segoe UI', sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(h.icon, 140, cy + 66);

    // Texto limpo e bem legível
    ctx.textAlign = "left";
    ctx.fillStyle = "#141a32";
    ctx.font = "800 30px 'Segoe UI', system-ui, sans-serif";
    ctx.fillText(h.heading, 206, cy + 48);

    ctx.fillStyle = "#475569";
    ctx.font = "600 24px 'Segoe UI', system-ui, sans-serif";
    ctx.fillText(h.desc, 206, cy + 92);

    cy += 146;
  }

  // Rodapé com dica dourada
  ctx.fillStyle = "#fef3c7";
  ctx.beginPath();
  ctx.roundRect(76, 912, 872, 50, 14);
  ctx.fill();
  ctx.fillStyle = "#92400e";
  ctx.font = "700 22px 'Segoe UI', system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(page.footerTip, 512, 938);
}

function createBookCoverTexture(aniso: number): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 700;
  const ctx = c.getContext("2d")!;

  // Capa dura couro azul-noite com detalhes dourados!
  const g = ctx.createLinearGradient(0, 0, 512, 700);
  g.addColorStop(0, "#172554");
  g.addColorStop(0.5, "#1e1b4b");
  g.addColorStop(1, "#0f172a");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 700);

  // Moldura dupla dourada
  ctx.strokeStyle = "#f59e0b";
  ctx.lineWidth = 6;
  ctx.strokeRect(28, 28, 456, 644);
  ctx.strokeStyle = "rgba(251, 191, 36, 0.45)";
  ctx.lineWidth = 2;
  ctx.strokeRect(42, 42, 428, 616);

  // Medalhão central dourado
  ctx.fillStyle = "rgba(245, 158, 11, 0.16)";
  ctx.beginPath();
  ctx.arc(256, 250, 92, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#fbbf24";
  ctx.lineWidth = 5;
  ctx.stroke();

  ctx.fillStyle = "#fde68a";
  ctx.font = "800 72px 'Segoe UI Emoji', sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("🎮", 256, 254);

  // Título em ouro
  ctx.fillStyle = "#fde68a";
  ctx.font = "900 44px 'Segoe UI', system-ui, sans-serif";
  ctx.fillText("GUIA DO", 256, 412);
  ctx.fillStyle = "#ffffff";
  ctx.font = "900 48px 'Segoe UI', system-ui, sans-serif";
  ctx.fillText("QUARTO 3D", 256, 468);

  ctx.fillStyle = "#cbd5e1";
  ctx.font = "600 22px 'Segoe UI', system-ui, sans-serif";
  ctx.fillText("Manual Completo Ilustrado", 256, 535);
  ctx.fillStyle = "#fbbf24";
  ctx.font = "700 20px 'Segoe UI', system-ui, sans-serif";
  ctx.fillText("Clique pra abrir e ler!", 256, 612);

  const tex = new THREE.CanvasTexture(c);
  configureTex(tex, aniso);
  return tex;
}

export interface GuideBook3DHandle {
  root: THREE.Group;
  hitMeshes: THREE.Object3D[];
  setOpenProgress: (open01: number) => void;
  setSpread: (spreadIndex: number) => void;
  triggerPageFlip: (dir: 1 | -1) => void;
  tick: (dt: number) => void;
  dispose: () => void;
}

/** Constrói o Livro Guia 3D articulado (capa que abre em 3D + páginas ilustradas + animação de virar folha!). */
export function buildInteractiveGuideBook3D(aniso = 4): GuideBook3DHandle {
  const root = new THREE.Group();
  const pageW = 0.21;
  const pageH = 0.285;
  const coverThick = 0.008;
  const blockThick = 0.015;

  const coverTex = createBookCoverTexture(aniso);
  const leatherMat = new THREE.MeshStandardMaterial({
    color: 0x162044,
    roughness: 0.55,
    metalness: 0.18,
  });
  const frontCoverFaceMat = new THREE.MeshStandardMaterial({
    map: coverTex,
    roughness: 0.45,
    metalness: 0.16,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    roughness: 0.28,
    metalness: 0.78,
  });
  const paperEdgeMat = new THREE.MeshStandardMaterial({
    color: 0xefe7d6,
    roughness: 0.88,
  });

  // Canvases das páginas esquerda e direita
  const leftCanvas = document.createElement("canvas");
  const rightCanvas = document.createElement("canvas");
  drawBookPageCanvas(leftCanvas, GUIDE_SPREADS[0]![0], true);
  drawBookPageCanvas(rightCanvas, GUIDE_SPREADS[0]![1], false);

  const leftTex = new THREE.CanvasTexture(leftCanvas);
  const rightTex = new THREE.CanvasTexture(rightCanvas);
  configureTex(leftTex, aniso);
  configureTex(rightTex, aniso);

  const leftPageMat = new THREE.MeshStandardMaterial({
    map: leftTex,
    roughness: 0.84,
    metalness: 0.02,
  });
  const rightPageMat = new THREE.MeshStandardMaterial({
    map: rightTex,
    roughness: 0.84,
    metalness: 0.02,
  });

  // Tudo articulado a partir da lombada em x = 0!
  // Quando fechado: capa traseira em y = 0, páginas acima, capa frontal em cima (y = blockThick*2 + coverThick).
  const spineGroup = new THREE.Group();
  root.add(spineGroup);

  // Lombada arredondada dourada/azul
  const spine = new THREE.Mesh(
    new THREE.BoxGeometry(0.014, blockThick * 2 + coverThick * 2, pageH + 0.012),
    leatherMat,
  );
  spine.position.set(-0.005, blockThick + coverThick, 0);
  spine.castShadow = true;
  spineGroup.add(spine);

  for (const rz of [-0.09, 0, 0.09]) {
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.017, 0.006, 0.008), goldMat);
    rib.position.set(-0.005, blockThick + coverThick, rz);
    spineGroup.add(rib);
  }

  // Metade DIREITA (base fixa: capa traseira + bloco direito de páginas + página direita ilustrada)
  const rightHalf = new THREE.Group();
  spineGroup.add(rightHalf);

  const backCover = new THREE.Mesh(
    new THREE.BoxGeometry(pageW + 0.012, coverThick, pageH + 0.012),
    leatherMat,
  );
  backCover.position.set((pageW + 0.012) / 2, coverThick / 2, 0);
  backCover.castShadow = true;
  backCover.receiveShadow = true;
  rightHalf.add(backCover);

  const rightBlock = new THREE.Mesh(
    new THREE.BoxGeometry(pageW, blockThick, pageH),
    paperEdgeMat,
  );
  rightBlock.position.set(pageW / 2 + 0.002, coverThick + blockThick / 2, 0);
  rightBlock.castShadow = true;
  rightHalf.add(rightBlock);

  const rightPagePlane = new THREE.Mesh(new THREE.PlaneGeometry(pageW - 0.006, pageH - 0.006), rightPageMat);
  rightPagePlane.rotation.x = -Math.PI / 2;
  rightPagePlane.position.set(pageW / 2 + 0.002, coverThick + blockThick + 0.001, 0);
  rightHalf.add(rightPagePlane);

  // Marca-páginas de fita dourada saindo pela borda inferior!
  const ribbon = new THREE.Mesh(
    new THREE.BoxGeometry(0.016, 0.002, 0.052),
    goldMat,
  );
  ribbon.position.set(pageW * 0.65, coverThick + blockThick + 0.001, pageH / 2 + 0.02);
  rightHalf.add(ribbon);

  // Metade ESQUERDA articulada (gira em torno da lombada em z = eixo Z!)
  const frontPivot = new THREE.Group();
  frontPivot.position.set(0, coverThick + blockThick, 0);
  spineGroup.add(frontPivot);

  const leftBlock = new THREE.Mesh(
    new THREE.BoxGeometry(pageW, blockThick, pageH),
    paperEdgeMat,
  );
  leftBlock.position.set(pageW / 2 + 0.002, blockThick / 2, 0);
  leftBlock.castShadow = true;
  frontPivot.add(leftBlock);

  // Página esquerda ilustrada (normal local -Y; quando frontPivot gira ~180° em Z, fica virada pra cima (+Y) e legível da esquerda pra direita!)
  const leftPagePlane = new THREE.Mesh(new THREE.PlaneGeometry(pageW - 0.006, pageH - 0.006), leftPageMat);
  leftPagePlane.rotation.set(Math.PI / 2, 0, Math.PI);
  leftPagePlane.position.set(pageW / 2 + 0.002, -0.001, 0);
  frontPivot.add(leftPagePlane);

  const frontCover = new THREE.Mesh(
    new THREE.BoxGeometry(pageW + 0.012, coverThick, pageH + 0.012),
    [
      leatherMat,
      leatherMat,
      frontCoverFaceMat, // Topo (+Y) = arte dourada da capa!
      leatherMat,
      leatherMat,
      leatherMat,
    ],
  );
  frontCover.position.set((pageW + 0.012) / 2, blockThick + coverThick / 2, 0);
  frontCover.castShadow = true;
  frontPivot.add(frontCover);

  // Folha animada que vira em 3D quando troca de página!
  const flipPivot = new THREE.Group();
  flipPivot.position.set(0, coverThick + blockThick + 0.0025, 0);
  flipPivot.visible = false;
  spineGroup.add(flipPivot);

  const flipSheet = new THREE.Mesh(
    new THREE.BoxGeometry(pageW - 0.006, 0.0018, pageH - 0.008),
    paperEdgeMat,
  );
  flipSheet.position.set((pageW - 0.006) / 2, 0, 0);
  flipPivot.add(flipSheet);

  // Tag userData pra raycasting fácil!
  const hitMeshes: THREE.Object3D[] = [backCover, frontCover, rightBlock, leftBlock, spine];
  for (const m of hitMeshes) {
    m.userData.guideBook = true;
  }

  let flipActive = false;
  let flipDir: 1 | -1 = 1;
  let flipT = 0;

  return {
    root,
    hitMeshes,
    setOpenProgress(open01: number) {
      const t = Math.max(0, Math.min(1, open01));
      // 0 = fechado em cima, 1 = aberto quase 180° (172°) como livro real!
      frontPivot.rotation.z = t * (Math.PI * 0.96);
      // Quando aberto, centraliza a lombada no meio pro usuário ler as duas páginas centralizadas!
      spineGroup.position.x = -pageW * 0.5 * (1 - t);
    },
    setSpread(spreadIndex: number) {
      const clamped = Math.max(0, Math.min(GUIDE_SPREADS.length - 1, spreadIndex));
      const [left, right] = GUIDE_SPREADS[clamped]!;
      drawBookPageCanvas(leftCanvas, left, true);
      drawBookPageCanvas(rightCanvas, right, false);
      leftTex.needsUpdate = true;
      rightTex.needsUpdate = true;
    },
    triggerPageFlip(dir: 1 | -1) {
      flipActive = true;
      flipDir = dir;
      flipT = 0;
      flipPivot.visible = true;
    },
    tick(dt: number) {
      if (!flipActive) return;
      flipT = Math.min(1, flipT + dt * 3.2);
      const ease = 0.5 - 0.5 * Math.cos(flipT * Math.PI);
      const angle = flipDir === 1 ? ease * Math.PI * 0.95 : (1 - ease) * Math.PI * 0.95;
      flipPivot.rotation.z = angle;
      flipPivot.position.y = coverThick + blockThick + 0.0025 + Math.sin(flipT * Math.PI) * 0.018;
      if (flipT >= 1) {
        flipActive = false;
        flipPivot.visible = false;
      }
    },
    dispose() {
      coverTex.dispose();
      leftTex.dispose();
      rightTex.dispose();
      root.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry?.dispose();
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          for (const m of mats) m?.dispose();
        }
      });
    },
  };
}


/* ==========================================================================
   4. TRAVESSEIROS REALISTAS FOFINHOS (NADA QUADRADO!)
   ========================================================================== */

function createPillowFabricTexture(aniso: number): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext("2d")!;

  const g = ctx.createRadialGradient(128, 128, 18, 128, 128, 165);
  g.addColorStop(0, "#f5f7fc");
  g.addColorStop(0.75, "#e2e6f0");
  g.addColorStop(1, "#cfd5e4");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);

  // Micro-trama macia de algodão + vincos suaves
  ctx.fillStyle = "rgba(120, 130, 160, 0.05)";
  for (let y = 0; y < 256; y += 3) ctx.fillRect(0, y, 256, 1);
  for (let x = 0; x < 256; x += 4) ctx.fillRect(x, 0, 1, 256);

  const tex = new THREE.CanvasTexture(c);
  configureTex(tex, aniso);
  return tex;
}

/** Constrói um travesseiro 3D realmente fofo, arredondado, com centro estufado e pontinhas macias! */
export function buildPlushPillow3D(aniso = 4): THREE.Group {
  const group = new THREE.Group();
  const w = 0.64;
  const d = 0.38;
  const h = 0.16;

  // Esculpe uma caixa subdividida (24×10×18) num formato verdadeiro de travesseiro estufado!
  const geo = new THREE.BoxGeometry(w, h, d, 24, 10, 18);
  const pos = geo.attributes.position;
  if (pos) {
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const nx = x / (w / 2); // -1 .. 1
      const ny = y / (h / 2); // -1 .. 1
      const nz = z / (d / 2); // -1 .. 1

      // Perfil estufado no centro e afinando suavemente nas bordas costuradas (coseno suave!)
      const edgeX = Math.cos(Math.min(1, Math.abs(nx)) * Math.PI * 0.48);
      const edgeZ = Math.cos(Math.min(1, Math.abs(nz)) * Math.PI * 0.48);
      const puff = Math.pow(Math.max(0.06, edgeX * edgeZ), 0.72);

      // Leve afundadinha natural bem no centro + abas das pontas levemente abertas
      const centerDip = 1 - 0.1 * Math.exp(-(nx * nx * 2.2 + nz * nz * 2.5));
      const newY = ny * (h * 0.56) * puff * centerDip;

      // Bordas laterais arredondadas pra dentro e cantinhos macios de travesseiro real
      const cornerFlare = 1 + 0.045 * Math.pow(Math.abs(nx * nz), 1.6);
      const newX = x * (0.94 + 0.06 * Math.cos(nz * Math.PI * 0.45)) * cornerFlare;
      const newZ = z * (0.94 + 0.06 * Math.cos(nx * Math.PI * 0.45)) * cornerFlare;

      // Micro-ondulação orgânica de tecido
      const wrinkle = Math.sin(nx * 5.2 + nz * 3.1) * 0.004 * puff;
      pos.setXYZ(i, newX, newY + wrinkle, newZ);
    }
    geo.computeVertexNormals();
  }

  const fabricTex = createPillowFabricTexture(aniso);
  const pillowMat = new THREE.MeshStandardMaterial({
    map: fabricTex,
    roughness: 0.92,
    metalness: 0.01,
  });
  const mesh = new THREE.Mesh(geo, pillowMat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);

  // Vivo/costura fina ao redor da borda do travesseiro
  const seamCurve = new THREE.CatmullRomCurve3(
    [
      new THREE.Vector3(-w * 0.49, 0, -d * 0.46),
      new THREE.Vector3(0, 0.003, -d * 0.48),
      new THREE.Vector3(w * 0.49, 0, -d * 0.46),
      new THREE.Vector3(w * 0.5, 0.002, 0),
      new THREE.Vector3(w * 0.49, 0, d * 0.46),
      new THREE.Vector3(0, 0.003, d * 0.48),
      new THREE.Vector3(-w * 0.49, 0, d * 0.46),
      new THREE.Vector3(-w * 0.5, 0.002, 0),
    ],
    true,
  );
  const seam = new THREE.Mesh(
    new THREE.TubeGeometry(seamCurve, 44, 0.0055, 6, true),
    new THREE.MeshStandardMaterial({ color: 0xcbd3e4, roughness: 0.9 }),
  );
  group.add(seam);

  return group;
}

/* ==========================================================================
   5. TAPETE FOFINHO PELUDINHO DE VERDADE (COM TEXTURA SHAG + FRANJAS!)
   ========================================================================== */

function createPlushRugTextures(aniso: number): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext("2d")!;

  const b = document.createElement("canvas");
  b.width = 512;
  b.height = 512;
  const bctx = b.getContext("2d")!;

  // Base aconchegante roxo/índigo profundo com degradê macio
  const g = ctx.createRadialGradient(256, 256, 30, 256, 256, 340);
  g.addColorStop(0, "#31284a");
  g.addColorStop(0.75, "#261f3b");
  g.addColorStop(1, "#1e1830");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 512);

  bctx.fillStyle = "#808080";
  bctx.fillRect(0, 0, 512, 512);

  // Milhares de tufinhos/fibras macias de tapete peludo (shag) com brilho e relevo!
  let seed = 4219;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < 9500; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    const len = 3 + rand() * 7;
    const ang = (rand() - 0.5) * 1.4;
    const lum = rand();
    ctx.strokeStyle =
      lum > 0.65
        ? `rgba(116, 98, 168, ${0.14 + rand() * 0.22})`
        : lum > 0.3
          ? `rgba(56, 44, 86, ${0.22 + rand() * 0.26})`
          : `rgba(18, 14, 30, ${0.25 + rand() * 0.25})`;
    ctx.lineWidth = 1.2 + rand() * 1.6;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    ctx.stroke();

    const bv = Math.round(90 + lum * 155);
    bctx.fillStyle = `rgb(${bv},${bv},${bv})`;
    bctx.fillRect(x, y, 2.5, 2.5);
  }

  // Padrão geométrico discreto tecido no tapete (losangos suaves de tapete aconchegante!)
  ctx.strokeStyle = "rgba(186, 164, 232, 0.18)";
  ctx.lineWidth = 4;
  ctx.setLineDash([7, 5]);
  ctx.strokeRect(26, 26, 460, 460);
  ctx.strokeStyle = "rgba(186, 164, 232, 0.12)";
  ctx.lineWidth = 2.5;
  for (let y = 64; y <= 448; y += 96) {
    for (let x = 64; x <= 448; x += 96) {
      ctx.beginPath();
      ctx.moveTo(x, y - 34);
      ctx.lineTo(x + 34, y);
      ctx.lineTo(x, y + 34);
      ctx.lineTo(x - 34, y);
      ctx.closePath();
      ctx.stroke();
    }
  }
  ctx.setLineDash([]);

  const map = new THREE.CanvasTexture(c);
  configureTex(map, aniso);
  const bumpMap = new THREE.CanvasTexture(b);
  bumpMap.anisotropy = Math.max(1, aniso);
  bumpMap.needsUpdate = true;
  return { map, bumpMap };
}

export interface PlushRug3DHandle {
  root: THREE.Group;
  hitMesh: THREE.Mesh;
  resizeVisuals: THREE.Mesh[];
  resizeHitMesh: THREE.Mesh;
  updateAppearance: (style: RugStyleKey, color: string | null, imageUrl: string | null) => void;
  dispose: () => void;
}

/** Aplica efeito realista de fibras/pelinhos macios + costura bordada sobre QUALQUER desenho ou foto de tapete! */
function applyPlushCarpetFibersOverlay(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  hasArtwork: boolean,
) {
  let seed = 4219;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  // Trama de milhares de pelinhos macios (shag/tufted) por cima do desenho pra manter aspecto 100% tapete fofinho!
  const fiberCount = hasArtwork ? 9000 : 10500;
  for (let i = 0; i < fiberCount; i++) {
    const x = rand() * W;
    const y = rand() * H;
    const len = 4 + rand() * 8;
    const ang = (rand() - 0.5) * 1.6;
    const lum = rand();
    if (lum > 0.62) {
      ctx.strokeStyle = `rgba(255, 255, 255, ${hasArtwork ? 0.065 + rand() * 0.085 : 0.09 + rand() * 0.14})`;
    } else if (lum < 0.36) {
      ctx.strokeStyle = `rgba(10, 8, 18, ${hasArtwork ? 0.085 + rand() * 0.105 : 0.14 + rand() * 0.16})`;
    } else {
      ctx.strokeStyle = `rgba(190, 180, 210, ${hasArtwork ? 0.04 + rand() * 0.05 : 0.07 + rand() * 0.09})`;
    }
    ctx.lineWidth = 1.4 + rand() * 1.8;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    ctx.stroke();
  }

  // Sombra acolchoada nas bordas arredondadas + costura de acabamento de tapete de verdade!
  const edgeShade = ctx.createRadialGradient(W / 2, H / 2, W * 0.34, W / 2, H / 2, W * 0.62);
  edgeShade.addColorStop(0, "rgba(0,0,0,0)");
  edgeShade.addColorStop(1, "rgba(0,0,0,0.28)");
  ctx.fillStyle = edgeShade;
  ctx.fillRect(0, 0, W, H);

  ctx.save();
  ctx.strokeStyle = "rgba(255, 255, 255, 0.24)";
  ctx.lineWidth = 5;
  ctx.setLineDash([10, 7]);
  ctx.strokeRect(24, 24, W - 48, H - 48);
  ctx.restore();
}

function imgSize(src: DrawableImageSource | null): { w: number; h: number } {
  if (!src) return { w: 0, h: 0 };
  if (src instanceof HTMLImageElement) {
    return { w: src.naturalWidth || src.width, h: src.naturalHeight || src.height };
  }
  return { w: src.width, h: src.height };
}

function drawPlushRugPatternCanvas(
  canvas: HTMLCanvasElement,
  style: RugStyleKey,
  solidColor: string,
  customImg: DrawableImageSource | null,
): number {
  const W = 768;
  const H = 768;
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";

  const customSz = imgSize(customImg);
  if (style === "custom" && customImg && customSz.w > 0) {
    // Desenha a foto da internet cobrindo o tapete sem distorcer e mistura fibras fofinhas de carpete!
    const sc = Math.max(W / customSz.w, H / customSz.h);
    const dw = customSz.w * sc;
    const dh = customSz.h * sc;
    ctx.drawImage(customImg, (W - dw) / 2, (H - dh) / 2, dw, dh);
    // Suaviza levemente o brilho de foto lisa para parecer tinta tecida em algodão/lã felpuda
    ctx.fillStyle = "rgba(28, 22, 34, 0.08)";
    ctx.fillRect(0, 0, W, H);
    applyPlushCarpetFibersOverlay(ctx, W, H, true);
    // Amostra a cor média pra tingir as franjinhas laterais combinando com a imagem!
    try {
      const px = ctx.getImageData(W * 0.12, H * 0.5, 1, 1).data;
      const r = Math.min(255, Math.round((px[0] ?? 180) * 0.78 + 45));
      const g = Math.min(255, Math.round((px[1] ?? 170) * 0.78 + 45));
      const b = Math.min(255, Math.round((px[2] ?? 200) * 0.78 + 45));
      return (r << 16) | (g << 8) | b;
    } catch {
      return 0xd6cfc8;
    }
  }

  let fringeHex = 0xbcb0d8;

  if (style === "solid-color") {
    const base = /^#[0-9a-f]{3,8}$/i.test(solidColor) ? solidColor : "#31284a";
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, W, H);
    applyPlushCarpetFibersOverlay(ctx, W, H, false);
    const col = new THREE.Color(base).lerp(new THREE.Color(0xffffff), 0.35);
    fringeHex = col.getHex();
  } else if (style === "persian-wine") {
    const g = ctx.createRadialGradient(W / 2, H / 2, 40, W / 2, H / 2, W * 0.62);
    g.addColorStop(0, "#751f32");
    g.addColorStop(0.75, "#541524");
    g.addColorStop(1, "#380d18");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    // Moldura ornamental persa em ouro e creme
    ctx.strokeStyle = "#eab308";
    ctx.lineWidth = 14;
    ctx.strokeRect(52, 52, W - 104, H - 104);
    ctx.strokeStyle = "#f8e7b8";
    ctx.lineWidth = 4;
    ctx.strokeRect(76, 76, W - 152, H - 152);
    // Medalhão central persa
    ctx.fillStyle = "#1c2842";
    ctx.beginPath();
    ctx.moveTo(W / 2, H * 0.22);
    ctx.lineTo(W * 0.74, H / 2);
    ctx.lineTo(W / 2, H * 0.78);
    ctx.lineTo(W * 0.26, H / 2);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#eab308";
    ctx.lineWidth = 8;
    ctx.stroke();
    ctx.fillStyle = "#d97706";
    ctx.beginPath();
    ctx.arc(W / 2, H / 2, 62, 0, Math.PI * 2);
    ctx.fill();
    applyPlushCarpetFibersOverlay(ctx, W, H, false);
    fringeHex = 0xe8d5a8;
  } else if (style === "cream-cloud") {
    const g = ctx.createRadialGradient(W / 2, H / 2, 50, W / 2, H / 2, W * 0.65);
    g.addColorStop(0, "#efeae0");
    g.addColorStop(1, "#d8d0c0");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = "rgba(156, 140, 118, 0.26)";
    ctx.lineWidth = 4;
    for (let y = 96; y < H - 64; y += 120) {
      for (let x = 96; x < W - 64; x += 120) {
        ctx.beginPath();
        ctx.moveTo(x, y - 42);
        ctx.lineTo(x + 42, y);
        ctx.lineTo(x, y + 42);
        ctx.lineTo(x - 42, y);
        ctx.closePath();
        ctx.stroke();
      }
    }
    applyPlushCarpetFibersOverlay(ctx, W, H, false);
    fringeHex = 0xe7dfd1;
  } else if (style === "gamer-grid") {
    ctx.fillStyle = "#10172a";
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = "rgba(34, 211, 238, 0.35)";
    ctx.lineWidth = 4;
    for (let i = 64; i < W; i += 64) {
      ctx.beginPath();
      ctx.moveTo(i, 40);
      ctx.lineTo(i, H - 40);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(40, i);
      ctx.lineTo(W - 40, i);
      ctx.stroke();
    }
    ctx.strokeStyle = "#a855f7";
    ctx.lineWidth = 10;
    ctx.strokeRect(42, 42, W - 84, H - 84);
    applyPlushCarpetFibersOverlay(ctx, W, H, false);
    fringeHex = 0x67e8f9;
  } else if (style === "forest-moss") {
    const g = ctx.createRadialGradient(W / 2, H / 2, 40, W / 2, H / 2, W * 0.65);
    g.addColorStop(0, "#244d3b");
    g.addColorStop(1, "#163025");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = "rgba(134, 239, 172, 0.22)";
    ctx.lineWidth = 6;
    ctx.strokeRect(56, 56, W - 112, H - 112);
    applyPlushCarpetFibersOverlay(ctx, W, H, false);
    fringeHex = 0x9fc9b4;
  } else if (style === "retro-check") {
    const cells = 8;
    const cw = W / cells;
    for (let r = 0; r < cells; r++) {
      for (let col = 0; col < cells; col++) {
        ctx.fillStyle = (r + col) % 2 === 0 ? "#2d2542" : "#e5a63a";
        ctx.fillRect(col * cw, r * cw, cw, cw);
      }
    }
    applyPlushCarpetFibersOverlay(ctx, W, H, false);
    fringeHex = 0xf2d29b;
  } else if (style === "galaxy-shag") {
    const g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, "#120c2c");
    g.addColorStop(0.5, "#2b164e");
    g.addColorStop(1, "#0f1e3a");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    const neb = ctx.createRadialGradient(W * 0.42, H * 0.48, 20, W * 0.42, H * 0.48, 260);
    neb.addColorStop(0, "rgba(236, 72, 153, 0.45)");
    neb.addColorStop(0.5, "rgba(56, 189, 248, 0.24)");
    neb.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = neb;
    ctx.fillRect(0, 0, W, H);
    let s = 777;
    const r = () => {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
    for (let i = 0; i < 160; i++) {
      ctx.fillStyle = `rgba(255,255,255,${0.35 + r() * 0.65})`;
      ctx.beginPath();
      ctx.arc(r() * W, r() * H, 1.5 + r() * 2.8, 0, Math.PI * 2);
      ctx.fill();
    }
    applyPlushCarpetFibersOverlay(ctx, W, H, false);
    fringeHex = 0xc4b5fd;
  } else {
    // plush-purple padrão
    const g = ctx.createRadialGradient(W / 2, H / 2, 40, W / 2, H / 2, W * 0.68);
    g.addColorStop(0, "#31284a");
    g.addColorStop(0.75, "#261f3b");
    g.addColorStop(1, "#1e1830");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = "rgba(186, 164, 232, 0.16)";
    ctx.lineWidth = 3.5;
    for (let y = 96; y <= H - 96; y += 128) {
      for (let x = 96; x <= W - 96; x += 128) {
        ctx.beginPath();
        ctx.moveTo(x, y - 48);
        ctx.lineTo(x + 48, y);
        ctx.lineTo(x, y + 48);
        ctx.lineTo(x - 48, y);
        ctx.closePath();
        ctx.stroke();
      }
    }
    applyPlushCarpetFibersOverlay(ctx, W, H, false);
    fringeHex = 0xbcb0d8;
  }

  return fringeHex;
}

/** Constrói um tapete 3D fofinho arredondado personalizável (padrões, cores ou imagem do Google com textura peluda real!) */
export function buildPlushShagRug3D(aniso = 4): PlushRug3DHandle {
  const group = new THREE.Group();
  const w = 3.55;
  const d = 2.35;

  const { bumpMap } = createPlushRugTextures(aniso);
  const rugCanvas = document.createElement("canvas");
  drawPlushRugPatternCanvas(rugCanvas, "plush-purple", "#31284a", null);
  const rugTex = new THREE.CanvasTexture(rugCanvas);
  configureTex(rugTex, aniso);

  const rugMat = new THREE.MeshStandardMaterial({
    map: rugTex,
    bumpMap,
    bumpScale: 0.026,
    roughness: 0.98,
    metalness: 0.0,
  });

  // Corpo arredondado com borda gordinha/fofinha (bevel generoso!)
  const rugShape = createRoundedRectShape(w, d, 0.22);
  const rugGeo = new THREE.ExtrudeGeometry(rugShape, {
    depth: 0.018,
    bevelEnabled: true,
    bevelSize: 0.032,
    bevelThickness: 0.018,
    bevelSegments: 5,
  });
  rugGeo.rotateX(Math.PI / 2);
  const pAttr = rugGeo.attributes.position;
  const uAttr = rugGeo.attributes.uv;
  if (pAttr && uAttr) {
    for (let i = 0; i < pAttr.count; i++) {
      const px = pAttr.getX(i);
      const pz = pAttr.getZ(i);
      uAttr.setXY(i, (px + w / 2) / w, (pz + d / 2) / d);
    }
    uAttr.needsUpdate = true;
  }

  const rugMesh = new THREE.Mesh(rugGeo, rugMat);
  rugMesh.position.y = 0.024;
  rugMesh.receiveShadow = true;
  group.add(rugMesh);

  // Franjinhas/tassels fofinhas nas duas pontas laterais do tapete!
  const fringeMat = new THREE.MeshStandardMaterial({ color: 0xbcb0d8, roughness: 0.95 });
  const fringeGeo = new THREE.CapsuleGeometry(0.008, 0.085, 4, 6);
  fringeGeo.rotateZ(Math.PI / 2);
  const count = 22;
  for (const sx of [-1, 1]) {
    for (let i = 0; i < count; i++) {
      const t = (i / (count - 1)) * 2 - 1;
      const fz = t * (d * 0.41);
      const f = new THREE.Mesh(fringeGeo, fringeMat);
      f.position.set(sx * (w / 2 + 0.065), 0.01, fz);
      f.rotation.y = Math.sin(i * 1.9) * 0.14;
      group.add(f);
    }
  }

  // Cantoneira L em VERDE NEON CHAMATIVO pra esticar/aumentar o tapete (pisca ao chegar perto com o mouse!)
  const rugResizeMat = new THREE.MeshBasicMaterial({
    color: 0x22ff66,
    transparent: true,
    opacity: 0,
  });
  const armLen = 0.24;
  const armTh = 0.036;
  const rcx = w / 2 - 0.04;
  const rcz = d / 2 - 0.04;
  const hBarGeo = new THREE.BoxGeometry(armLen, 0.012, armTh);
  const hBar = new THREE.Mesh(hBarGeo, rugResizeMat);
  hBar.visible = false;
  hBar.position.set(rcx - armLen / 2, 0.056, rcz);
  hBar.userData.rugResizeHandle = true;
  group.add(hBar);

  const vBarGeo = new THREE.BoxGeometry(armTh, 0.012, armLen);
  const vBar = new THREE.Mesh(vBarGeo, rugResizeMat);
  vBar.visible = false;
  vBar.position.set(rcx, 0.056, rcz - armLen / 2);
  vBar.userData.rugResizeHandle = true;
  group.add(vBar);

  const rHitGeo = new THREE.BoxGeometry(0.42, 0.09, 0.42);
  const rHitMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false });
  const resizeHitMesh = new THREE.Mesh(rHitGeo, rHitMat);
  resizeHitMesh.position.set(rcx - 0.12, 0.05, rcz - 0.12);
  resizeHitMesh.userData.rugResizeHandle = true;
  group.add(resizeHitMesh);

  let activeReq = 0;
  const updateAppearance = (
    style: RugStyleKey,
    color: string | null,
    imageUrl: string | null,
  ) => {
    const reqId = ++activeReq;
    cancelAnimatedGifOwner("room-rug");
    if (style === "custom" && imageUrl) {
      loadImageOrAnimatedGif(
        imageUrl,
        (src) => {
          if (reqId !== activeReq) return;
          const fringeHex = drawPlushRugPatternCanvas(rugCanvas, "custom", color || "#31284a", src);
          fringeMat.color.setHex(fringeHex);
          rugTex.needsUpdate = true;
          rugMat.needsUpdate = true;
        },
        {
          ownerKey: "room-rug",
          onError: () => {
            if (reqId !== activeReq) return;
            const fringeHex = drawPlushRugPatternCanvas(rugCanvas, "plush-purple", color || "#31284a", null);
            fringeMat.color.setHex(fringeHex);
            rugTex.needsUpdate = true;
          },
        },
      );
      return;
    }
    const fringeHex = drawPlushRugPatternCanvas(rugCanvas, style, color || "#31284a", null);
    fringeMat.color.setHex(fringeHex);
    rugTex.needsUpdate = true;
    rugMat.needsUpdate = true;
  };

  return {
    root: group,
    hitMesh: rugMesh,
    resizeVisuals: [hBar, vBar],
    resizeHitMesh,
    updateAppearance,
    dispose: () => {
      rugTex.dispose();
      bumpMap.dispose();
      rugMat.dispose();
      rugGeo.dispose();
      fringeMat.dispose();
      fringeGeo.dispose();
      rugResizeMat.dispose();
      hBarGeo.dispose();
      vBarGeo.dispose();
      rHitGeo.dispose();
      rHitMat.dispose();
    },
  };
}

/* ==========================================================================
   5B. EDREDOM / LENÇOL FOFINHO 3D DA CAMA (ESCALONADO, ARREDONDADO E EDITÁVEL!)
   ========================================================================== */

export interface PlushComforter3DHandle {
  root: THREE.Group;
  updateAppearance: (
    style: BedBlanketStyleKey,
    color: string | null,
    imageUrl: string | null,
  ) => void;
  dispose: () => void;
}

function drawComforterCanvas(
  canvas: HTMLCanvasElement,
  style: BedBlanketStyleKey,
  solidColor: string,
  customImg: DrawableImageSource | null,
) {
  const W = 768;
  const H = 768;
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";

  const customSz = imgSize(customImg);
  if (style === "custom" && customImg && customSz.w > 0) {
    const sc = Math.max(W / customSz.w, H / customSz.h);
    const dw = customSz.w * sc;
    const dh = customSz.h * sc;
    ctx.drawImage(customImg, (W - dw) / 2, (H - dh) / 2, dw, dh);
  } else if (style === "minimal-cream") {
    const g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, "#f2ece1");
    g.addColorStop(1, "#ddd3c2");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  } else if (style === "galaxy") {
    const g = ctx.createRadialGradient(W * 0.45, H * 0.4, 40, W * 0.5, H * 0.5, W * 0.72);
    g.addColorStop(0, "#4c1d95");
    g.addColorStop(0.45, "#1e1b4b");
    g.addColorStop(1, "#090d1f");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 240; i++) {
      const sx = ((i * 733) % W);
      const sy = ((i * 419) % H);
      const r = 1 + (i % 3);
      ctx.fillStyle = i % 7 === 0 ? "#fde047" : i % 5 === 0 ? "#7dd3fc" : "rgba(255,255,255,0.8)";
      ctx.beginPath();
      ctx.arc(sx, sy, r, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (style === "pastel-clouds") {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#93c5fd");
    g.addColorStop(0.55, "#c4b5fd");
    g.addColorStop(1, "#fbcfe8");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "rgba(255,255,255,0.68)";
    for (let i = 0; i < 12; i++) {
      const cx = 80 + ((i * 197) % (W - 140));
      const cy = 90 + ((i * 139) % (H - 160));
      ctx.beginPath();
      ctx.arc(cx, cy, 44, 0, Math.PI * 2);
      ctx.arc(cx + 38, cy - 8, 36, 0, Math.PI * 2);
      ctx.arc(cx - 34, cy + 4, 32, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (style === "checkered") {
    ctx.fillStyle = "#4c1d2e";
    ctx.fillRect(0, 0, W, H);
    const sz = 96;
    for (let y = 0; y < H; y += sz) {
      for (let x = 0; x < W; x += sz) {
        if (((x / sz) + (y / sz)) % 2 === 0) {
          ctx.fillStyle = "#7c2d45";
          ctx.fillRect(x, y, sz, sz);
        }
      }
    }
    ctx.strokeStyle = "rgba(253, 230, 138, 0.28)";
    ctx.lineWidth = 4;
    for (let i = 0; i < W; i += sz) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, H);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(W, i);
      ctx.stroke();
    }
  } else if (style === "gamer-rgb") {
    ctx.fillStyle = "#111424";
    ctx.fillRect(0, 0, W, H);
    const grad = ctx.createLinearGradient(0, 0, W, H);
    grad.addColorStop(0, "rgba(56,189,248,0.45)");
    grad.addColorStop(0.5, "rgba(168,85,247,0.45)");
    grad.addColorStop(1, "rgba(244,63,94,0.45)");
    ctx.strokeStyle = grad;
    ctx.lineWidth = 10;
    for (let i = -W; i < W * 2; i += 88) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + H * 0.65, H);
      ctx.stroke();
    }
  } else if (style === "solid-color") {
    ctx.fillStyle = /^#[0-9a-f]{3,8}$/i.test(solidColor) ? solidColor : "#38bdf8";
    ctx.fillRect(0, 0, W, H);
  } else {
    // navy-plush padrão aconchegante
    const g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, "#23325c");
    g.addColorStop(0.5, "#1d294a");
    g.addColorStop(1, "#16203b");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  }

  // Costura matelassê fofinha (quadradinhos de edredom de pluma com leve sombra!)
  const cell = 128;
  ctx.strokeStyle = "rgba(0, 0, 0, 0.14)";
  ctx.lineWidth = 4;
  for (let x = cell; x < W; x += cell) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, H);
    ctx.stroke();
  }
  for (let y = cell; y < H; y += cell) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
    ctx.stroke();
  }
  ctx.strokeStyle = "rgba(255, 255, 255, 0.08)";
  ctx.lineWidth = 2;
  for (let x = cell; x < W; x += cell) {
    ctx.beginPath();
    ctx.moveTo(x + 3, 0);
    ctx.lineTo(x + 3, H);
    ctx.stroke();
  }
  for (let y = cell; y < H; y += cell) {
    ctx.beginPath();
    ctx.moveTo(0, y + 3);
    ctx.lineTo(W, y + 3);
    ctx.stroke();
  }
}

export function buildPlushComforter3D(aniso = 4): PlushComforter3DHandle {
  const group = new THREE.Group();

  const canvas = document.createElement("canvas");
  drawComforterCanvas(canvas, "navy-plush", "#1e294a", null);
  const tex = new THREE.CanvasTexture(canvas);
  configureTex(tex, aniso);

  // Mapa de relevo fofinho de tecido acolchoado
  const bumpCanvas = document.createElement("canvas");
  bumpCanvas.width = 256;
  bumpCanvas.height = 256;
  const bctx = bumpCanvas.getContext("2d")!;
  bctx.fillStyle = "#b0b0b0";
  bctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 64) {
    for (let x = 0; x < 256; x += 64) {
      const rg = bctx.createRadialGradient(x + 32, y + 32, 4, x + 32, y + 32, 34);
      rg.addColorStop(0, "#ffffff");
      rg.addColorStop(0.85, "#a0a0a0");
      rg.addColorStop(1, "#505050");
      bctx.fillStyle = rg;
      bctx.fillRect(x, y, 64, 64);
    }
  }
  const bumpTex = new THREE.CanvasTexture(bumpCanvas);
  bumpTex.wrapS = THREE.RepeatWrapping;
  bumpTex.wrapT = THREE.RepeatWrapping;
  bumpTex.repeat.set(3, 3);
  bumpTex.needsUpdate = true;

  const duvetMat = new THREE.MeshStandardMaterial({
    map: tex,
    bumpMap: bumpTex,
    bumpScale: 0.022,
    roughness: 0.92,
    metalness: 0.0,
  });

  // Geometria esculpida de EDREDOM FOFINHO (arredondado, estufadinho com gomos e caimento suave nas laterais!)
  const w = 1.66;
  const h = 0.25;
  const d = 1.58;
  const duvetGeo = new THREE.BoxGeometry(w, h, d, 26, 8, 24);
  const pos = duvetGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const nx = x / (w / 2); // -1 .. 1
    const ny = y / (h / 2); // -1 .. 1
    const nz = z / (d / 2); // -1 .. 1

    // Arredondamento macio nas quinas + estufado natural de edredom de plumas no topo!
    const edgeFalloff = Math.cos(nx * Math.PI * 0.44) * Math.cos(nz * Math.PI * 0.44);
    const quiltPuff =
      Math.abs(Math.sin(nx * Math.PI * 2.5)) * Math.abs(Math.sin(nz * Math.PI * 2.5)) * 0.028;
    const organicWave = Math.sin(nx * 3.1 + nz * 2.2) * 0.008;

    let outY = y;
    if (ny > 0) {
      outY = y * (0.68 + edgeFalloff * 0.46) + quiltPuff + organicWave;
    } else {
      // Caimento suave cobrindo as laterais do colchão
      outY = y * (0.95 + (1 - edgeFalloff) * 0.14);
    }

    const roundCorner = 1 - Math.pow(Math.min(1, nx * nx * nz * nz), 1.8) * 0.08;
    const softPinch = 1 - Math.pow(Math.abs(ny), 2.5) * 0.07;
    pos.setXYZ(i, x * roundCorner * softPinch, outY, z * roundCorner * softPinch);
  }
  duvetGeo.computeVertexNormals();

  const duvetMesh = new THREE.Mesh(duvetGeo, duvetMat);
  duvetMesh.position.set(0, 0.49, -0.3);
  duvetMesh.castShadow = true;
  duvetMesh.receiveShadow = true;
  group.add(duvetMesh);

  // Dobra fofinha do lençol na parte superior (perto dos travesseiros!)
  const cuffGeo = new THREE.BoxGeometry(1.64, 0.12, 0.24, 18, 6, 8);
  const cPos = cuffGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < cPos.count; i++) {
    const cx = cPos.getX(i);
    const cy = cPos.getY(i);
    const cz = cPos.getZ(i);
    const cnx = cx / 0.82;
    const cnz = cz / 0.12;
    const puff = Math.cos(cnx * Math.PI * 0.45) * Math.cos(cnz * Math.PI * 0.45);
    cPos.setXYZ(i, cx * (1 - Math.pow(Math.abs(cy / 0.06), 2.2) * 0.08), cy * (0.75 + puff * 0.4), cz);
  }
  cuffGeo.computeVertexNormals();
  const cuffMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.94 });
  const cuffMesh = new THREE.Mesh(cuffGeo, cuffMat);
  cuffMesh.position.set(0, 0.56, 0.43);
  cuffMesh.castShadow = true;
  cuffMesh.receiveShadow = true;
  group.add(cuffMesh);

  let reqSeq = 0;
  const updateAppearance = (
    style: BedBlanketStyleKey,
    color: string | null,
    imageUrl: string | null,
  ) => {
    const reqId = ++reqSeq;
    cancelAnimatedGifOwner("room-bed-blanket");
    if (style === "custom" && imageUrl) {
      loadImageOrAnimatedGif(
        imageUrl,
        (src) => {
          if (reqId !== reqSeq) return;
          drawComforterCanvas(canvas, "custom", color || "#1e294a", src);
          tex.needsUpdate = true;
        },
        {
          ownerKey: "room-bed-blanket",
          onError: () => {
            if (reqId !== reqSeq) return;
            drawComforterCanvas(canvas, "navy-plush", color || "#1e294a", null);
            tex.needsUpdate = true;
          },
        },
      );
      return;
    }
    drawComforterCanvas(canvas, style, color || "#1e294a", null);
    tex.needsUpdate = true;
  };

  return {
    root: group,
    updateAppearance,
    dispose: () => {
      tex.dispose();
      bumpTex.dispose();
      duvetMat.dispose();
      duvetGeo.dispose();
      cuffGeo.dispose();
      cuffMat.dispose();
    },
  };
}

/* ==========================================================================
   6. PAPÉIS DE PAREDE DO QUARTO 3D (7 ESTILOS PROCEDURAIS EM ALTA NITIDEZ!)
   ========================================================================== */

export function createRoomWallTexture(
  style: RoomWallStyleKey,
  aniso = 4,
  solidColor = "#1b1c26",
): { tex: THREE.CanvasTexture; tint: number } {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext("2d")!;

  if (style === "solid-color") {
    // Tinta de parede lisa com textura fosca sutil e realista
    ctx.fillStyle = /^#[0-9a-f]{3,8}$/i.test(solidColor) ? solidColor : "#1b1c26";
    ctx.fillRect(0, 0, 512, 512);
    let seed = 4219;
    const rnd = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    for (let i = 0; i < 900; i++) {
      const x = rnd() * 512;
      const y = rnd() * 512;
      const lum = rnd() > 0.5 ? 255 : 0;
      ctx.fillStyle = `rgba(${lum},${lum},${lum},0.018)`;
      ctx.fillRect(x, y, 2 + rnd() * 4, 2 + rnd() * 4);
    }
  } else if (style === "brick-dark") {
    ctx.fillStyle = "#181316";
    ctx.fillRect(0, 0, 512, 512);
    const rows = 12;
    const cols = 6;
    const bh = 512 / rows;
    const bw = 512 / cols;
    for (let r = 0; r < rows; r++) {
      const off = (r % 2) * (bw / 2);
      for (let col = -1; col <= cols; col++) {
        const shade = ((r * 7 + col * 13) & 7) * 4;
        ctx.fillStyle = `rgb(${44 + shade}, ${31 + Math.round(shade * 0.7)}, ${33 + Math.round(shade * 0.7)})`;
        ctx.beginPath();
        ctx.roundRect(col * bw + off + 3, r * bh + 3, bw - 6, bh - 6, 4);
        ctx.fill();
      }
    }
  } else if (style === "brick-white") {
    ctx.fillStyle = "#c9c4ba";
    ctx.fillRect(0, 0, 512, 512);
    const rows = 12;
    const cols = 6;
    const bh = 512 / rows;
    const bw = 512 / cols;
    for (let r = 0; r < rows; r++) {
      const off = (r % 2) * (bw / 2);
      for (let col = -1; col <= cols; col++) {
        const shade = ((r * 11 + col * 7) & 7) * 2;
        ctx.fillStyle = `rgb(${232 - shade}, ${229 - shade}, ${223 - shade})`;
        ctx.beginPath();
        ctx.roundRect(col * bw + off + 3, r * bh + 3, bw - 6, bh - 6, 4);
        ctx.fill();
      }
    }
  } else if (style === "marble-dark") {
    ctx.fillStyle = "#121318";
    ctx.fillRect(0, 0, 512, 512);
    let seed = 8821;
    const rnd = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    for (let i = 0; i < 90; i++) {
      ctx.fillStyle = `rgba(255,255,255,${0.01 + rnd() * 0.02})`;
      ctx.beginPath();
      ctx.arc(rnd() * 512, rnd() * 512, 24 + rnd() * 70, 0, Math.PI * 2);
      ctx.fill();
    }
    for (let v = 0; v < 12; v++) {
      ctx.strokeStyle = v % 3 === 0 ? "rgba(218, 178, 76, 0.28)" : "rgba(220, 226, 240, 0.14)";
      ctx.lineWidth = v % 3 === 0 ? 1.8 : 1.1;
      ctx.beginPath();
      let x = rnd() * 512;
      let y = 0;
      ctx.moveTo(x, y);
      for (let s = 0; s < 14; s++) {
        x += (rnd() - 0.35) * 62;
        y += 512 / 14;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  } else if (style === "striped-retro") {
    const stripes = 12;
    const sw = 512 / stripes;
    for (let i = 0; i < stripes; i++) {
      ctx.fillStyle = i % 2 === 0 ? "#1a2235" : "#222e47";
      ctx.fillRect(i * sw, 0, sw, 512);
      ctx.fillStyle = "rgba(255,255,255,0.035)";
      ctx.fillRect(i * sw, 0, 2, 512);
    }
  } else if (style === "geometric-gold") {
    ctx.fillStyle = "#162030";
    ctx.fillRect(0, 0, 512, 512);
    ctx.strokeStyle = "rgba(234, 179, 8, 0.32)";
    ctx.lineWidth = 2;
    const step = 64;
    for (let y = 0; y <= 512; y += step) {
      for (let x = 0; x <= 512; x += step) {
        ctx.beginPath();
        ctx.moveTo(x, y - step / 2);
        ctx.lineTo(x + step / 2, y);
        ctx.lineTo(x, y + step / 2);
        ctx.lineTo(x - step / 2, y);
        ctx.closePath();
        ctx.stroke();
        ctx.strokeStyle = "rgba(234, 179, 8, 0.14)";
        ctx.beginPath();
        ctx.arc(x, y, step * 0.22, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = "rgba(234, 179, 8, 0.32)";
      }
    }
  } else if (style === "pixel-arcade") {
    ctx.fillStyle = "#120d26";
    ctx.fillRect(0, 0, 512, 512);
    ctx.strokeStyle = "rgba(139, 92, 246, 0.14)";
    ctx.lineWidth = 1;
    for (let p = 0; p < 512; p += 32) {
      ctx.beginPath();
      ctx.moveTo(p, 0);
      ctx.lineTo(p, 512);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, p);
      ctx.lineTo(512, p);
      ctx.stroke();
    }
    const colors = ["#ec4899", "#22d3ee", "#fbbf24", "#a855f7"];
    let seed = 31337;
    const rnd = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    for (let i = 0; i < 42; i++) {
      const gx = Math.floor(rnd() * 16) * 32 + 8;
      const gy = Math.floor(rnd() * 16) * 32 + 8;
      ctx.fillStyle = colors[i % colors.length]!;
      ctx.globalAlpha = 0.22 + rnd() * 0.25;
      ctx.fillRect(gx, gy, 16, 16);
    }
    ctx.globalAlpha = 1;
  } else if (style === "wood-slats") {
    // Painel ripado acústico moderno (tiras de madeira sobre feltro escuro!)
    ctx.fillStyle = "#141114";
    ctx.fillRect(0, 0, 512, 512);
    const slats = 16;
    const step = 512 / slats;
    for (let i = 0; i < slats; i++) {
      const g = ctx.createLinearGradient(i * step, 0, i * step + step * 0.65, 0);
      g.addColorStop(0, "#4b2e1b");
      g.addColorStop(0.5, "#674025");
      g.addColorStop(1, "#3d2414");
      ctx.fillStyle = g;
      ctx.fillRect(i * step + 3, 0, step * 0.64, 512);
      ctx.fillStyle = "rgba(0,0,0,0.12)";
      for (let y = 0; y < 512; y += 22) {
        ctx.fillRect(i * step + 3, y + (i % 5) * 4, step * 0.64, 1);
      }
    }
  } else if (style === "hex-cyber") {
    ctx.fillStyle = "#101626";
    ctx.fillRect(0, 0, 512, 512);
    const r = 34;
    const dx = r * 1.5;
    const dy = r * Math.sqrt(3);
    for (let row = -1; row < 12; row++) {
      for (let col = -1; col < 12; col++) {
        const cx = col * dx;
        const cy = row * dy + (col % 2 === 0 ? 0 : dy / 2);
        ctx.beginPath();
        for (let k = 0; k < 6; k++) {
          const a = (k * Math.PI) / 3;
          const px = cx + Math.cos(a) * (r - 2);
          const py = cy + Math.sin(a) * (r - 2);
          if (k === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fillStyle = (row + col) % 3 === 0 ? "#162138" : "#121a2e";
        ctx.fill();
        ctx.strokeStyle = (row * 3 + col) % 7 === 0 ? "rgba(34, 211, 238, 0.35)" : "rgba(148, 163, 184, 0.14)";
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    }
  } else if (style === "starry-night") {
    const g = ctx.createLinearGradient(0, 0, 0, 512);
    g.addColorStop(0, "#0a0e24");
    g.addColorStop(0.55, "#141838");
    g.addColorStop(1, "#1e1a3a");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 512);
    let seed = 9187;
    const rnd = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    for (let i = 0; i < 180; i++) {
      const sx = rnd() * 512;
      const sy = rnd() * 512;
      const sr = 0.7 + rnd() * 1.9;
      ctx.fillStyle = `rgba(224, 235, 255, ${0.25 + rnd() * 0.7})`;
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (style === "concrete-loft") {
    ctx.fillStyle = "#343944";
    ctx.fillRect(0, 0, 512, 512);
    let seed = 7331;
    const rnd = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    for (let i = 0; i < 240; i++) {
      const cx = rnd() * 512;
      const cy = rnd() * 512;
      const rad = 18 + rnd() * 56;
      const lum = rnd() > 0.5 ? 255 : 0;
      ctx.fillStyle = `rgba(${lum},${lum},${lum},0.035)`;
      ctx.beginPath();
      ctx.arc(cx, cy, rad, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = "rgba(0,0,0,0.14)";
    ctx.lineWidth = 2;
    ctx.strokeRect(0, 0, 512, 256);
    ctx.strokeRect(0, 256, 256, 256);
  } else if (style === "cream-cozy") {
    ctx.fillStyle = "#dcd6ca";
    ctx.fillRect(0, 0, 512, 512);
    ctx.fillStyle = "rgba(130, 118, 98, 0.045)";
    for (let y = 0; y < 512; y += 6) ctx.fillRect(0, y, 512, 2);
  } else {
    // dark-slate (padrão gamer aconchegante)
    ctx.fillStyle = "#171422";
    ctx.fillRect(0, 0, 512, 512);
    ctx.fillStyle = "rgba(255,255,255,0.015)";
    for (let y = 0; y < 512; y += 8) ctx.fillRect(0, y, 512, 1);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(style === "starry-night" ? 2 : 3.5, style === "starry-night" ? 1.5 : 2);
  configureTex(tex, aniso);
  return { tex, tint: 0xffffff };
}

/* ==========================================================================
   7. CAIXA DE PRESENTE 3D COM LAÇO (PARA ACTION FIGURES DE AMIGOS ATRÁS DA PORTA!)
   ========================================================================== */

export function buildGiftBox3D(
  boxColor = "#dc2626",
  ribbonColor = "#fbbf24",
): { root: THREE.Group; lidPivot: THREE.Group; glowRing: THREE.Mesh } {
  const root = new THREE.Group();
  const boxMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(boxColor),
    roughness: 0.45,
    metalness: 0.08,
  });
  const ribbonMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(ribbonColor),
    roughness: 0.25,
    metalness: 0.45,
    emissive: new THREE.Color(ribbonColor),
    emissiveIntensity: 0.18,
  });

  // Base da caixa (0.28 × 0.24 × 0.28m)
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.24, 0.28), boxMat);
  base.position.y = 0.12;
  base.castShadow = true;
  base.receiveShadow = true;
  root.add(base);

  // Fitas verticais cruzadas na base
  const rib1 = new THREE.Mesh(new THREE.BoxGeometry(0.286, 0.242, 0.042), ribbonMat);
  rib1.position.y = 0.12;
  const rib2 = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.242, 0.286), ribbonMat);
  rib2.position.y = 0.12;
  root.add(rib1, rib2);

  // Tampa articulada com laço 3D no topo
  const lidPivot = new THREE.Group();
  lidPivot.position.set(0, 0.24, -0.14);
  root.add(lidPivot);

  const lid = new THREE.Mesh(new THREE.BoxGeometry(0.305, 0.055, 0.305), boxMat);
  lid.position.set(0, 0.02, 0.14);
  lid.castShadow = true;
  lidPivot.add(lid);

  const lRib1 = new THREE.Mesh(new THREE.BoxGeometry(0.312, 0.06, 0.044), ribbonMat);
  lRib1.position.set(0, 0.02, 0.14);
  const lRib2 = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.06, 0.312), ribbonMat);
  lRib2.position.set(0, 0.02, 0.14);
  lidPivot.add(lRib1, lRib2);

  // Laço fofinho no topo da tampa (4 alças + nó central!)
  const knot = new THREE.Mesh(new THREE.SphereGeometry(0.026, 12, 10), ribbonMat);
  knot.position.set(0, 0.06, 0.14);
  lidPivot.add(knot);
  for (let i = 0; i < 4; i++) {
    const ang = (i * Math.PI) / 2 + Math.PI / 4;
    const loop = new THREE.Mesh(new THREE.TorusGeometry(0.042, 0.011, 8, 16), ribbonMat);
    loop.position.set(Math.cos(ang) * 0.036, 0.072, 0.14 + Math.sin(ang) * 0.036);
    loop.rotation.y = -ang;
    loop.rotation.x = 0.5;
    lidPivot.add(loop);
  }

  // Anel luminoso dourado no chão chamando atenção pro presente!
  const glowRingGeo = new THREE.RingGeometry(0.22, 0.27, 32);
  glowRingGeo.rotateX(-Math.PI / 2);
  const glowRing = new THREE.Mesh(
    glowRingGeo,
    new THREE.MeshBasicMaterial({
      color: new THREE.Color(ribbonColor),
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide,
    }),
  );
  glowRing.position.y = 0.008;
  root.add(glowRing);

  return { root, lidPivot, glowRing };
}

/* ==========================================================================
   8. ADESIVOS (STICKERS) PERSONALIZADOS PRA COLAR NA ESTANTE!
   ========================================================================== */

export function createStickerCanvasTexture(
  sticker: Pick<ShelfSticker, "preset" | "label" | "imageUrl">,
  aniso = 4,
): { tex: THREE.CanvasTexture; refreshWithImage: (img: DrawableImageSource) => void } {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext("2d")!;

  const drawPreset = () => {
    ctx.clearRect(0, 0, 256, 256);
    const p =
      STICKER_PRESETS.find((x) => x.key === sticker.preset) ?? STICKER_PRESETS[0]!;
    // Borda branca de vinil (visual autêntico de adesivo colado!)
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(128, 128, 118, 0, Math.PI * 2);
    ctx.fill();

    // Miolo colorido vibrante
    const g = ctx.createRadialGradient(105, 92, 16, 128, 128, 112);
    g.addColorStop(0, p.accent);
    g.addColorStop(1, p.bg);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(128, 128, 106, 0, Math.PI * 2);
    ctx.fill();

    // Emoji central
    ctx.font = "700 84px 'Segoe UI Emoji', 'Apple Color Emoji', sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(p.emoji, 128, 108);

    // Texto na faixa inferior
    ctx.fillStyle = "#ffffff";
    ctx.font = "900 24px 'Segoe UI', system-ui, sans-serif";
    ctx.fillText((sticker.label || p.label).toUpperCase().slice(0, 12), 128, 186);
  };

  drawPreset();
  const tex = new THREE.CanvasTexture(c);
  configureTex(tex, aniso);

  return {
    tex,
    refreshWithImage(img: DrawableImageSource) {
      ctx.clearRect(0, 0, 256, 256);
      // Borda branca suave estilo adesivo die-cut
      ctx.save();
      ctx.shadowColor = "#ffffff";
      ctx.shadowBlur = 0;
      const sz = imgSize(img);
      const scale = Math.min(220 / Math.max(1, sz.w), 220 / Math.max(1, sz.h));
      const dw = sz.w * scale;
      const dh = sz.h * scale;
      const dx = (256 - dw) / 2;
      const dy = (256 - dh) / 2;
      // Halo branco de borda de vinil ao redor da imagem recortada
      for (const [ox, oy] of [
        [-5, 0], [5, 0], [0, -5], [0, 5],
        [-4, -4], [4, -4], [-4, 4], [4, 4],
      ] as const) {
        ctx.drawImage(img, dx + ox, dy + oy, dw, dh);
      }
      ctx.globalCompositeOperation = "source-in";
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, 256, 256);
      ctx.globalCompositeOperation = "source-over";
      ctx.drawImage(img, dx, dy, dw, dh);
      ctx.restore();
      tex.needsUpdate = true;
    },
  };
}


/* ==========================================================================
   9. GUARDA-ROUPAS 3D COMPACTO + ESTAMPAS DE CAMISAS DO AVATAR!
   ========================================================================== */

export const SHIRT_DESIGNS: Array<{ key: string; label: string; emoji: string }> = [
  { key: "gamepad", label: "Controle", emoji: "🎮" },
  { key: "star", label: "Estrela", emoji: "⭐" },
  { key: "skull", label: "Caveira", emoji: "💀" },
  { key: "heart", label: "Coração", emoji: "❤️" },
  { key: "bolt", label: "Raio", emoji: "⚡" },
  { key: "crown", label: "Coroa", emoji: "👑" },
  { key: "fire", label: "Fogo", emoji: "🔥" },
  { key: "sword", label: "Espada", emoji: "⚔️" },
  { key: "trophy", label: "Platina", emoji: "🏆" },
  { key: "none", label: "Lisa", emoji: "✨" },
];

export const BOTTOM_DESIGNS: Array<{ key: string; label: string; emoji: string }> = [
  { key: "none", label: "Lisa", emoji: "✨" },
  { key: "jeans", label: "Jeans", emoji: "👖" },
  { key: "stripes", label: "Listras", emoji: "🏃" },
  { key: "camo", label: "Camuflada", emoji: "🪖" },
  { key: "cargo", label: "Cargo", emoji: "🎒" },
  { key: "neon", label: "Cyber Neon", emoji: "⚡" },
  { key: "stars", label: "Estrelas", emoji: "⭐" },
  { key: "checker", label: "Xadrez", emoji: "🏁" },
];

/** Gera textura de tecido realista pra Calça ou Bermuda do bonequinho 3D! */
export function drawBottomFabricToCanvas(
  canvas: HTMLCanvasElement,
  color: string,
  design: string,
  customImg: HTMLImageElement | null,
) {
  const W = 512;
  const H = 512;
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = color || "#1e293b";
  ctx.fillRect(0, 0, W, H);

  // Micro-trama de tecido + sombreamento natural
  ctx.fillStyle = "rgba(255,255,255,0.035)";
  for (let y = 0; y < H; y += 5) ctx.fillRect(0, y, W, 1);
  const vShade = ctx.createLinearGradient(0, 0, 0, H);
  vShade.addColorStop(0, "rgba(0,0,0,0.16)");
  vShade.addColorStop(0.5, "rgba(255,255,255,0.04)");
  vShade.addColorStop(1, "rgba(0,0,0,0.22)");
  ctx.fillStyle = vShade;
  ctx.fillRect(0, 0, W, H);

  if (customImg && customImg.naturalWidth > 0) {
    // Estampa centralizada na frente/lateral da perna
    const sc = Math.min(200 / customImg.naturalWidth, 200 / customImg.naturalHeight);
    const dw = customImg.naturalWidth * sc;
    const dh = customImg.naturalHeight * sc;
    ctx.drawImage(customImg, W * 0.5 - dw / 2, H * 0.45 - dh / 2, dw, dh);
    return;
  }

  if (design === "jeans") {
    ctx.strokeStyle = "rgba(255,255,255,0.08)";
    ctx.lineWidth = 2;
    for (let i = -H; i < W + H; i += 9) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + H * 0.4, H);
      ctx.stroke();
    }
    ctx.strokeStyle = "#d97706";
    ctx.lineWidth = 3;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.moveTo(W * 0.25, 0);
    ctx.lineTo(W * 0.25, H);
    ctx.moveTo(W * 0.75, 0);
    ctx.lineTo(W * 0.75, H);
    ctx.stroke();
    ctx.setLineDash([]);
  } else if (design === "stripes") {
    ctx.fillStyle = "rgba(255,255,255,0.88)";
    for (const sx of [W * 0.24, W * 0.76]) {
      ctx.fillRect(sx - 18, 0, 10, H);
      ctx.fillRect(sx + 4, 0, 10, H);
    }
  } else if (design === "camo") {
    const blobs = [
      { x: 90, y: 100, r: 70, c: "rgba(34, 62, 34, 0.55)" },
      { x: 260, y: 180, r: 85, c: "rgba(72, 62, 42, 0.52)" },
      { x: 420, y: 110, r: 74, c: "rgba(20, 32, 22, 0.58)" },
      { x: 160, y: 340, r: 82, c: "rgba(20, 32, 22, 0.55)" },
      { x: 360, y: 370, r: 78, c: "rgba(52, 82, 48, 0.52)" },
    ];
    for (const b of blobs) {
      ctx.fillStyle = b.c;
      ctx.beginPath();
      ctx.ellipse(b.x, b.y, b.r, b.r * 0.65, 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (design === "cargo") {
    for (const sx of [W * 0.25, W * 0.75]) {
      ctx.fillStyle = "rgba(0,0,0,0.22)";
      ctx.beginPath();
      ctx.roundRect(sx - 44, H * 0.34, 88, 108, 10);
      ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,0.2)";
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.fillStyle = "rgba(255,255,255,0.16)";
      ctx.fillRect(sx - 44, H * 0.34, 88, 26);
    }
  } else if (design === "neon") {
    ctx.strokeStyle = "#22d3ee";
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(W * 0.25, 0);
    ctx.lineTo(W * 0.25, H);
    ctx.moveTo(W * 0.75, 0);
    ctx.lineTo(W * 0.75, H);
    ctx.stroke();
    ctx.strokeStyle = "#f472b6";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, H - 36);
    ctx.lineTo(W, H - 36);
    ctx.stroke();
  } else if (design === "stars") {
    ctx.font = "700 44px 'Segoe UI Emoji', sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (const [sx, sy] of [
      [128, 128],
      [384, 128],
      [256, 256],
      [128, 384],
      [384, 384],
    ] as const) {
      ctx.fillText("⭐", sx, sy);
    }
  } else if (design === "checker") {
    const cell = 64;
    for (let y = 0; y < H; y += cell) {
      for (let x = 0; x < W; x += cell) {
        if (((x / cell + y / cell) | 0) % 2 === 0) {
          ctx.fillStyle = "rgba(255,255,255,0.18)";
          ctx.fillRect(x, y, cell, cell);
        }
      }
    }
  }
}

/**
 * Gera uma textura cilíndrica realista de camiseta de algodão 360° (frente centralizada em u=0.5 / -Z!)
 * com trama sutil de tecido, gola sombreada, costuras laterais, barra inferior e estampa integrada sem quadrado feio!
 */
export function drawShirtPrintToCanvas(
  canvas: HTMLCanvasElement,
  shirtColor: string,
  design: string,
  customImg: HTMLImageElement | null,
) {
  const W = 1024;
  const H = 512;
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;

  const baseCol = shirtColor || "#38bdf8";
  ctx.fillStyle = baseCol;
  ctx.fillRect(0, 0, W, H);

  // Micro-trama realista de algodão + dobras sutis verticais de tecido
  ctx.fillStyle = "rgba(255,255,255,0.035)";
  for (let y = 0; y < H; y += 4) ctx.fillRect(0, y, W, 1);
  ctx.fillStyle = "rgba(0,0,0,0.04)";
  for (let x = 0; x < W; x += 6) ctx.fillRect(x, 0, 1, H);

  // Sombreamento anatômico suave (iluminação no peito + sombra debaixo das axilas e na barra)
  const vShade = ctx.createLinearGradient(0, 0, 0, H);
  vShade.addColorStop(0, "rgba(0,0,0,0.16)");
  vShade.addColorStop(0.14, "rgba(255,255,255,0.09)");
  vShade.addColorStop(0.65, "rgba(0,0,0,0.02)");
  vShade.addColorStop(0.92, "rgba(0,0,0,0.14)");
  vShade.addColorStop(1, "rgba(0,0,0,0.28)");
  ctx.fillStyle = vShade;
  ctx.fillRect(0, 0, W, H);

  // Costuras laterais sutis em u = 0.25 e u = 0.75 (debaixo dos braços!)
  for (const sx of [W * 0.25, W * 0.75]) {
    const seamG = ctx.createLinearGradient(sx - 28, 0, sx + 28, 0);
    seamG.addColorStop(0, "rgba(0,0,0,0)");
    seamG.addColorStop(0.5, "rgba(0,0,0,0.14)");
    seamG.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = seamG;
    ctx.fillRect(sx - 28, 0, 56, H);
  }

  // Costura dupla da barra inferior da camiseta
  ctx.strokeStyle = "rgba(0,0,0,0.22)";
  ctx.lineWidth = 2.5;
  ctx.setLineDash([8, 5]);
  ctx.beginPath();
  ctx.moveTo(0, H - 24);
  ctx.lineTo(W, H - 24);
  ctx.moveTo(0, H - 16);
  ctx.lineTo(W, H - 16);
  ctx.stroke();
  ctx.setLineDash([]);

  // Decote frontal sutil centralizado em u = 0.5 (x = 512)
  ctx.fillStyle = "rgba(0,0,0,0.18)";
  ctx.beginPath();
  ctx.ellipse(W * 0.5, 6, 78, 30, 0, 0, Math.PI * 2);
  ctx.fill();

  // Estampa centralizada no peito (x = W * 0.5, y = H * 0.44) integrada direto no tecido!
  const cx = W * 0.5;
  const cy = H * 0.44;
  if (customImg && customImg.naturalWidth > 0) {
    const maxW = 220;
    const maxH = 220;
    const sc = Math.min(maxW / customImg.naturalWidth, maxH / customImg.naturalHeight);
    const dw = customImg.naturalWidth * sc;
    const dh = customImg.naturalHeight * sc;
    ctx.save();
    // Recorte arredondado elegante se for foto retangular
    ctx.beginPath();
    ctx.roundRect(cx - dw / 2, cy - dh / 2, dw, dh, 14);
    ctx.clip();
    ctx.drawImage(customImg, cx - dw / 2, cy - dh / 2, dw, dh);
    ctx.restore();
    return;
  }

  if (design === "none") return;

  const found = SHIRT_DESIGNS.find((d) => d.key === design) ?? SHIRT_DESIGNS[0]!;
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.35)";
  ctx.shadowBlur = 10;
  ctx.shadowOffsetY = 4;
  ctx.font = "700 132px 'Segoe UI Emoji', 'Apple Color Emoji', sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(found.emoji, cx, cy + 6);
  ctx.restore();
}

/** Constrói um Espelho 3D de corpo inteiro com moldura de madeira, LED suave e superfície espelhada real! */
export function buildMirror3D(
  woodMatH: THREE.Material,
  woodMatV: THREE.Material,
): { root: THREE.Group; glassMesh: THREE.Mesh; glassMat: THREE.MeshBasicMaterial } {
  const root = new THREE.Group();
  const mirrorW = 0.72;
  const mirrorH = 1.62;
  const frameT = 0.055;
  const frameD = 0.06;
  const baseY = 0.14;

  // Moldura de madeira (4 barras + fundo fechado!)
  const topBar = new THREE.Mesh(
    new THREE.BoxGeometry(mirrorW + frameT * 2, frameT, frameD),
    woodMatH,
  );
  topBar.position.set(0, baseY + mirrorH + frameT / 2, 0);
  topBar.castShadow = true;
  root.add(topBar);

  const botBar = new THREE.Mesh(
    new THREE.BoxGeometry(mirrorW + frameT * 2, frameT, frameD),
    woodMatH,
  );
  botBar.position.set(0, baseY - frameT / 2, 0);
  botBar.castShadow = true;
  root.add(botBar);

  for (const sx of [-1, 1]) {
    const side = new THREE.Mesh(new THREE.BoxGeometry(frameT, mirrorH, frameD), woodMatV);
    side.position.set(sx * (mirrorW / 2 + frameT / 2), baseY + mirrorH / 2, 0);
    side.castShadow = true;
    root.add(side);
  }

  // Fundo escuro + pezinhos de apoio
  const backPanel = new THREE.Mesh(
    new THREE.BoxGeometry(mirrorW + frameT, mirrorH + frameT, 0.02),
    new THREE.MeshStandardMaterial({ color: 0x181622, roughness: 0.8 }),
  );
  backPanel.position.set(0, baseY + mirrorH / 2, -frameD / 2 + 0.008);
  root.add(backPanel);

  const standMat = new THREE.MeshStandardMaterial({
    color: 0x1c1e28,
    roughness: 0.35,
    metalness: 0.65,
  });
  for (const sx of [-0.32, 0.32]) {
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.04, 0.22), standMat);
    foot.position.set(sx, 0.02, 0.02);
    foot.castShadow = true;
    root.add(foot);
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.14, 0.04), standMat);
    post.position.set(sx, 0.08, 0);
    root.add(post);
  }

  // LED discreto branco quente nas bordas internas da moldura (visual de espelho camarim gamer!)
  const ledMat = new THREE.MeshBasicMaterial({ color: 0xfff3d6 });
  for (const sx of [-1, 1]) {
    const ledV = new THREE.Mesh(new THREE.BoxGeometry(0.009, mirrorH - 0.04, 0.01), ledMat);
    ledV.position.set(sx * (mirrorW / 2 - 0.008), baseY + mirrorH / 2, frameD / 2 - 0.004);
    root.add(ledV);
  }
  const ledTop = new THREE.Mesh(new THREE.BoxGeometry(mirrorW - 0.04, 0.009, 0.01), ledMat);
  ledTop.position.set(0, baseY + mirrorH - 0.008, frameD / 2 - 0.004);
  root.add(ledTop);

  // Superfície refletora (+Z local, onde a câmera de reflexo renderiza em tempo real!)
  const glassMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
  });
  const glassMesh = new THREE.Mesh(new THREE.PlaneGeometry(mirrorW, mirrorH), glassMat);
  glassMesh.position.set(0, baseY + mirrorH / 2, frameD / 2 - 0.008);
  glassMesh.userData.mirrorGlass = true;
  root.add(glassMesh);

  return { root, glassMesh, glassMat };
}

/** Constrói um pequeno Guarda-Roupas 3D personalizável (cor e estilo!) com duas portas e puxadores! */
export function buildWardrobe3D(woodMatH: THREE.Material, woodMatV: THREE.Material): THREE.Group {
  const group = new THREE.Group();
  const w = 0.92;
  const h = 1.84;
  const d = 0.48;

  // Corpo principal do guarda-roupas
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), woodMatV);
  body.position.set(0, h / 2, 0);
  body.castShadow = true;
  body.receiveShadow = true;
  body.userData.wardrobePart = "body";
  group.add(body);

  // Rodapé + cornija superior elegantes
  const basePlinth = new THREE.Mesh(new THREE.BoxGeometry(w + 0.03, 0.08, d + 0.03), woodMatH);
  basePlinth.position.set(0, 0.04, 0.01);
  basePlinth.userData.wardrobePart = "trim";
  group.add(basePlinth);

  const topCrown = new THREE.Mesh(new THREE.BoxGeometry(w + 0.05, 0.06, d + 0.05), woodMatH);
  topCrown.position.set(0, h + 0.02, 0.01);
  topCrown.castShadow = true;
  topCrown.userData.wardrobePart = "trim";
  group.add(topCrown);

  // Duas portas com moldura em relevo na frente (+Z)
  const doorPanelMat = new THREE.MeshStandardMaterial({
    color: 0x2c180e,
    roughness: 0.48,
    metalness: 0.06,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xe6bf68,
    roughness: 0.25,
    metalness: 0.85,
  });
  for (const sx of [-1, 1]) {
    const door = new THREE.Mesh(new THREE.BoxGeometry(w / 2 - 0.035, h - 0.2, 0.022), doorPanelMat);
    door.position.set(sx * (w / 4), h / 2 + 0.02, d / 2 + 0.01);
    door.castShadow = true;
    door.userData.wardrobePart = "door";
    group.add(door);

    // Puxador vertical
    const handle = new THREE.Mesh(new THREE.CapsuleGeometry(0.008, 0.14, 4, 8), brassMat);
    handle.position.set(sx * 0.048, h * 0.52, d / 2 + 0.034);
    handle.userData.wardrobePart = "handle";
    group.add(handle);
  }

  // Plaquinha discreta com ícone de camisa no topo pra indicar que é clicável!
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 96;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "rgba(18, 16, 28, 0.88)";
  ctx.beginPath();
  ctx.roundRect(8, 8, 240, 80, 18);
  ctx.fill();
  ctx.strokeStyle = "#f59e0b";
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.fillStyle = "#fde68a";
  ctx.font = "800 28px 'Segoe UI Emoji', 'Segoe UI', sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("👕 ROUPAS", 128, 50);
  const badgeTex = new THREE.CanvasTexture(c);
  badgeTex.colorSpace = THREE.SRGBColorSpace;
  const badge = new THREE.Mesh(
    new THREE.PlaneGeometry(0.36, 0.135),
    new THREE.MeshBasicMaterial({ map: badgeTex, transparent: true }),
  );
  badge.position.set(0, h - 0.18, d / 2 + 0.028);
  group.add(badge);

  return group;
}

export interface BedsidePhone3DHandle {
  root: THREE.Group;
  hitMesh: THREE.Mesh;
  highlightMesh: THREE.Mesh;
  updateScreen: (music: BedsideMusicState | null) => void;
  dispose: () => void;
}

/**
 * Smartphone 3D em pé num suporte/dock inclinado no criado-mudo ao lado do abajur!
 * Tela acesa interativa para Spotify & Deezer.
 */
export function buildBedsidePhone3D(maxAniso = 4): BedsidePhone3DHandle {
  const root = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];

  // Base do dock carregador
  const dockMat = new THREE.MeshStandardMaterial({
    color: 0x1b1d26,
    roughness: 0.35,
    metalness: 0.65,
  });
  const dockBaseGeo = new THREE.CylinderGeometry(0.044, 0.05, 0.014, 24);
  const dockBase = new THREE.Mesh(dockBaseGeo, dockMat);
  dockBase.position.set(0, 0.007, 0);
  dockBase.castShadow = true;
  dockBase.receiveShadow = true;
  dockBase.userData.bedsidePhone = true;
  root.add(dockBase);

  const dockBackGeo = new THREE.BoxGeometry(0.046, 0.085, 0.01);
  const dockBack = new THREE.Mesh(dockBackGeo, dockMat);
  dockBack.position.set(0, 0.048, -0.018);
  dockBack.rotation.x = -0.24;
  dockBack.userData.bedsidePhone = true;
  root.add(dockBack);

  const dockLipGeo = new THREE.BoxGeometry(0.056, 0.012, 0.018);
  const dockLip = new THREE.Mesh(dockLipGeo, dockMat);
  dockLip.position.set(0, 0.016, 0.015);
  dockLip.userData.bedsidePhone = true;
  root.add(dockLip);

  // Grupo inclinado do smartphone em pé
  const phonePivot = new THREE.Group();
  phonePivot.position.set(0, 0.098, 0.002);
  phonePivot.rotation.x = -0.24;
  root.add(phonePivot);

  const bodyGeo = new THREE.BoxGeometry(0.084, 0.168, 0.01);
  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0x12141c,
    roughness: 0.25,
    metalness: 0.82,
  });
  const body = new THREE.Mesh(bodyGeo, bodyMat);
  body.castShadow = true;
  body.userData.bedsidePhone = true;
  phonePivot.add(body);

  // Módulo de câmeras na traseira
  const camIslandGeo = new THREE.BoxGeometry(0.032, 0.036, 0.004);
  const camIsland = new THREE.Mesh(camIslandGeo, dockMat);
  camIsland.position.set(0.018, 0.054, -0.006);
  camIsland.userData.bedsidePhone = true;
  phonePivot.add(camIsland);

  // Tela emissiva acesa
  const screenCanvas = document.createElement("canvas");
  screenCanvas.width = 256;
  screenCanvas.height = 512;
  const screenTex = new THREE.CanvasTexture(screenCanvas);
  screenTex.colorSpace = THREE.SRGBColorSpace;
  screenTex.anisotropy = Math.min(4, maxAniso);

  const screenGeo = new THREE.PlaneGeometry(0.075, 0.156);
  const screenMat = new THREE.MeshStandardMaterial({
    map: screenTex,
    emissive: new THREE.Color(0xffffff),
    emissiveMap: screenTex,
    emissiveIntensity: 0.82,
    roughness: 0.12,
    metalness: 0.08,
  });
  const screen = new THREE.Mesh(screenGeo, screenMat);
  screen.position.set(0, 0, 0.0056);
  screen.userData.bedsidePhone = true;
  phonePivot.add(screen);

  // Hitbox generosa invisível pra facilitar clique no celular no PC e no celular
  const hitGeo = new THREE.BoxGeometry(0.13, 0.21, 0.11);
  const hitMat = new THREE.MeshBasicMaterial({ visible: false });
  const hitMesh = new THREE.Mesh(hitGeo, hitMat);
  hitMesh.position.set(0, 0.105, 0);
  hitMesh.userData.bedsidePhone = true;
  root.add(hitMesh);

  // Borda de destaque verde ao passar o mouse
  const hlGeo = new THREE.PlaneGeometry(0.095, 0.178);
  const hlMat = new THREE.MeshBasicMaterial({
    color: 0x34d399,
    transparent: true,
    opacity: 0.42,
    side: THREE.DoubleSide,
  });
  const highlightMesh = new THREE.Mesh(hlGeo, hlMat);
  highlightMesh.position.set(0, 0, 0.0068);
  highlightMesh.visible = false;
  phonePivot.add(highlightMesh);

  disposables.push(
    dockMat,
    dockBaseGeo,
    dockBackGeo,
    dockLipGeo,
    bodyGeo,
    bodyMat,
    camIslandGeo,
    screenTex,
    screenGeo,
    screenMat,
    hitGeo,
    hitMat,
    hlGeo,
    hlMat,
  );

  const updateScreen = (music: BedsideMusicState | null) => {
    const ctx = screenCanvas.getContext("2d")!;
    const W = screenCanvas.width;
    const H = screenCanvas.height;
    const isSpotify = music?.provider === "spotify";
    const isDeezer = music?.provider === "deezer";
    const isYtMusic = music?.provider === "ytmusic";
    const playing = Boolean(music?.playing);

    const g = ctx.createLinearGradient(0, 0, 0, H);
    if (isSpotify) {
      g.addColorStop(0, "#0b2e1b");
      g.addColorStop(0.55, "#0d1b16");
      g.addColorStop(1, "#090d14");
    } else if (isDeezer) {
      g.addColorStop(0, "#2d124a");
      g.addColorStop(0.55, "#19102e");
      g.addColorStop(1, "#090b14");
    } else if (isYtMusic) {
      g.addColorStop(0, "#420b14");
      g.addColorStop(0.55, "#240a12");
      g.addColorStop(1, "#090b14");
    } else {
      g.addColorStop(0, "#141d38");
      g.addColorStop(0.6, "#111322");
      g.addColorStop(1, "#090b14");
    }
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    // Ilha dinâmica superior
    ctx.fillStyle = "#050608";
    ctx.beginPath();
    ctx.roundRect(W / 2 - 34, 14, 68, 16, 8);
    ctx.fill();

    // Horário atual
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, "0");
    const mm = String(now.getMinutes()).padStart(2, "0");
    ctx.fillStyle = "#ffffff";
    ctx.font = "800 44px 'Segoe UI', system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(`${hh}:${mm}`, W / 2, 92);

    // Badge do app de música
    const accent = isSpotify ? "#1db954" : isDeezer ? "#a855f7" : isYtMusic ? "#ff0033" : "#38bdf8";
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.roundRect(38, 128, W - 76, 36, 18);
    ctx.fill();
    ctx.fillStyle = isSpotify ? "#04160b" : "#ffffff";
    ctx.font = "900 18px 'Segoe UI', system-ui, sans-serif";
    ctx.fillText(
      isSpotify ? "● SPOTIFY" : isDeezer ? "● DEEZER" : isYtMusic ? "● YT MUSIC" : "♫ MÚSICA",
      W / 2,
      152,
    );

    // Disco / capa estilizada no centro
    ctx.save();
    ctx.translate(W / 2, 266);
    ctx.fillStyle = "rgba(255,255,255,0.08)";
    ctx.beginPath();
    ctx.arc(0, 0, 68, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = accent;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(0, 0, 60, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = "#ffffff";
    ctx.font = "900 46px 'Segoe UI Emoji', sans-serif";
    ctx.textBaseline = "middle";
    ctx.fillText(playing ? "♫" : "▶", 0, 4);
    ctx.restore();
    ctx.textBaseline = "alphabetic";

    // Barras de equalizador
    const barHeights = playing ? [22, 42, 30, 50, 34, 46, 24] : [10, 14, 10, 16, 12, 14, 10];
    barHeights.forEach((bh, idx) => {
      const bx = 56 + idx * 22;
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.roundRect(bx, 398 - bh, 12, bh, 6);
      ctx.fill();
    });

    // Título da música ou dica
    ctx.fillStyle = "#f8fafc";
    ctx.font = "700 18px 'Segoe UI', system-ui, sans-serif";
    const label = (music?.title || (music ? "Playlist conectada" : "Toque para ouvir")).slice(0, 22);
    ctx.fillText(label, W / 2, 438);
    ctx.fillStyle = "rgba(255,255,255,0.62)";
    ctx.font = "600 14px 'Segoe UI', system-ui, sans-serif";
    ctx.fillText(playing ? "Tocando no quarto" : "Clique no celular", W / 2, 468);

    screenTex.needsUpdate = true;
  };

  updateScreen(null);

  return {
    root,
    hitMesh,
    highlightMesh,
    updateScreen,
    dispose: () => {
      for (const d of disposables) d.dispose();
    },
  };
}

/* ==========================================================================
   11. PLACA / BOTÃO 3D ARRASTÁVEL DE METAS & MOEDINHAS (COLÁVEL EM QUALQUER SUPERFÍCIE!)
   ========================================================================== */

export interface GoalsPlaque3DHandle {
  root: THREE.Group;
  hitMesh: THREE.Mesh;
  highlightMesh: THREE.Mesh;
  updateCoins: (balance: number, isCreator: boolean) => void;
  dispose: () => void;
}

export function buildGoalsPlaque3D(maxAniso = 4): GoalsPlaque3DHandle {
  const disposables: Array<{ dispose: () => void }> = [];
  const root = new THREE.Group();
  root.userData.goalsPlaque = true;

  const W = 0.38;
  const H = 0.23;
  const D = 0.018;

  // Moldura dourada metálica 3D com fundo escuro elegante
  const frameGeo = new THREE.BoxGeometry(W + 0.022, H + 0.022, D);
  const frameMat = new THREE.MeshStandardMaterial({
    color: 0xd4a017,
    roughness: 0.26,
    metalness: 0.78,
    emissive: 0x784800,
    emissiveIntensity: 0.22,
  });
  const frame = new THREE.Mesh(frameGeo, frameMat);
  frame.position.z = D / 2;
  frame.castShadow = true;
  frame.receiveShadow = true;
  frame.userData.goalsPlaque = true;
  root.add(frame);

  // Tela emissiva frontal com o saldo ao vivo de Moedinhas 🪙
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 310;
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAniso);

  const faceGeo = new THREE.PlaneGeometry(W, H);
  const faceMat = new THREE.MeshStandardMaterial({
    map: tex,
    emissive: new THREE.Color(0xffffff),
    emissiveMap: tex,
    emissiveIntensity: 0.75,
    roughness: 0.22,
    metalness: 0.12,
  });
  const face = new THREE.Mesh(faceGeo, faceMat);
  face.position.z = D + 0.0012;
  face.userData.goalsPlaque = true;
  root.add(face);

  // Hitbox levemente maior pra facilitar clique e arraste em qualquer ângulo
  const hitGeo = new THREE.BoxGeometry(W + 0.06, H + 0.06, D + 0.04);
  const hitMat = new THREE.MeshBasicMaterial({ visible: false });
  const hitMesh = new THREE.Mesh(hitGeo, hitMat);
  hitMesh.position.z = D / 2 + 0.01;
  hitMesh.userData.goalsPlaque = true;
  root.add(hitMesh);

  // Contorno de destaque verde ao passar o mouse
  const hlGeo = new THREE.PlaneGeometry(W + 0.045, H + 0.045);
  const hlMat = new THREE.MeshBasicMaterial({
    color: 0x34d399,
    transparent: true,
    opacity: 0.42,
    side: THREE.DoubleSide,
  });
  const highlightMesh = new THREE.Mesh(hlGeo, hlMat);
  highlightMesh.position.z = D + 0.003;
  highlightMesh.visible = false;
  root.add(highlightMesh);

  disposables.push(
    frameGeo,
    frameMat,
    tex,
    faceGeo,
    faceMat,
    hitGeo,
    hitMat,
    hlGeo,
    hlMat,
  );

  const updateCoins = (balance: number, isCreator: boolean) => {
    const ctx = canvas.getContext("2d")!;
    const cw = canvas.width;
    const ch = canvas.height;
    const grad = ctx.createLinearGradient(0, 0, cw, ch);
    grad.addColorStop(0, "#121629");
    grad.addColorStop(0.55, "#1b1633");
    grad.addColorStop(1, "#0f172a");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, cw, ch);

    // Borda interna dourada
    ctx.strokeStyle = isCreator ? "#f59e0b" : "#fbbf24";
    ctx.lineWidth = 6;
    ctx.strokeRect(12, 12, cw - 24, ch - 24);

    // Faixa superior
    ctx.fillStyle = isCreator ? "rgba(245,158,11,0.22)" : "rgba(251,191,36,0.16)";
    ctx.fillRect(15, 15, cw - 30, 58);

    ctx.textAlign = "center";
    ctx.fillStyle = "#fde68a";
    ctx.font = "900 28px 'Segoe UI', system-ui, sans-serif";
    ctx.fillText(isCreator ? "★ METAS & CRIADOR ★" : "★ METAS & LOJA ★", cw / 2, 54);

    // Desenho vetorial dourado da Moedinha (nunca falha por falta de fonte emoji!)
    const drawGoldenCoin = (cx: number, cy: number, r: number) => {
      ctx.save();
      const rimGrad = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
      rimGrad.addColorStop(0, "#fef08a");
      rimGrad.addColorStop(0.5, "#f59e0b");
      rimGrad.addColorStop(1, "#b45309");
      ctx.fillStyle = rimGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = "#78350f";
      ctx.stroke();

      const faceGrad = ctx.createRadialGradient(cx - r * 0.25, cy - r * 0.25, 2, cx, cy, r * 0.8);
      faceGrad.addColorStop(0, "#fef9c3");
      faceGrad.addColorStop(0.6, "#fbbf24");
      faceGrad.addColorStop(1, "#d97706");
      ctx.fillStyle = faceGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, r * 0.74, 0, Math.PI * 2);
      ctx.fill();

      // Estrela central em alto relevo
      ctx.fillStyle = "#fffbeb";
      ctx.strokeStyle = "#b45309";
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const ang = (i * Math.PI) / 5 - Math.PI / 2;
        const rad = i % 2 === 0 ? r * 0.42 : r * 0.19;
        const sx = cx + Math.cos(ang) * rad;
        const sy = cy + Math.sin(ang) * rad;
        if (i === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    };

    // Saldo grande de moedinhas com a moedinha dourada desenhada ao lado
    ctx.fillStyle = "#ffffff";
    ctx.font = "900 68px 'Segoe UI', system-ui, sans-serif";
    if (isCreator) {
      drawGoldenCoin(102, 146, 30);
      ctx.fillText("LIVRE", cw / 2 + 28, 168);
    } else {
      const numStr = String(balance);
      const textW = ctx.measureText(numStr).width;
      const totalW = 64 + 16 + textW;
      const startX = (cw - totalW) / 2;
      drawGoldenCoin(startX + 32, 146, 30);
      ctx.textAlign = "left";
      ctx.fillText(numStr, startX + 76, 168);
      ctx.textAlign = "center";
    }

    // Legenda de uso
    ctx.fillStyle = "#94a3b8";
    ctx.font = "700 22px 'Segoe UI', system-ui, sans-serif";
    ctx.fillText(
      isCreator
        ? "Tudo desbloqueado · Enviar moedas"
        : balance === 1
          ? "1 moedinha disponível"
          : `${balance} moedinhas disponíveis`,
      cw / 2,
      222,
    );

    // Dica inferior
    ctx.fillStyle = "#34d399";
    ctx.font = "800 19px 'Segoe UI', system-ui, sans-serif";
    ctx.fillText("Clique pra abrir · Arraste pra mover", cw / 2, 272);

    tex.needsUpdate = true;
  };

  updateCoins(0, false);

  return {
    root,
    hitMesh,
    highlightMesh,
    updateCoins,
    dispose: () => {
      for (const d of disposables) d.dispose();
    },
  };
}

/* ==========================================================================
   12. TEXTURAS PROCEDURAIS HD PARA O CHÃO DO QUARTO 3D (100% LIVRE!)
   ========================================================================== */

export function createRoomFloorTexture(
  style: RoomFloorStyleKey,
  aniso = 4,
  solidColor = "#2b1b11",
): { tex: THREE.CanvasTexture; roughness: number } {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext("2d")!;
  let roughness = 0.56;

  if (style === "solid-color") {
    ctx.fillStyle = solidColor || "#2b1b11";
    ctx.fillRect(0, 0, 512, 512);
    // Textura sutil fosca pra não ficar chapado
    for (let i = 0; i < 1600; i++) {
      ctx.fillStyle = i % 2 === 0 ? "rgba(255,255,255,0.025)" : "rgba(0,0,0,0.035)";
      ctx.fillRect((i * 73) % 512, (i * 137) % 512, 3, 3);
    }
    roughness = 0.65;
  } else if (style === "wood-oak") {
    ctx.fillStyle = "#b08252";
    ctx.fillRect(0, 0, 512, 512);
    const plankH = 64;
    for (let row = 0; row < 8; row++) {
      const y = row * plankH;
      const shade = (row % 3) * 8 - 8;
      ctx.fillStyle = `rgb(${176 + shade}, ${130 + shade}, ${82 + shade})`;
      ctx.fillRect(0, y, 512, plankH - 2);
      ctx.fillStyle = "rgba(60,34,12,0.28)";
      ctx.fillRect(0, y + plankH - 2, 512, 2);
      const jointX = ((row * 193) % 380) + 60;
      ctx.fillRect(jointX, y, 2, plankH);
      for (let g = 0; g < 18; g++) {
        ctx.fillStyle = g % 2 === 0 ? "rgba(90,52,18,0.09)" : "rgba(255,236,200,0.08)";
        ctx.fillRect(0, y + ((g * 19) % (plankH - 4)), 512, 2);
      }
    }
    roughness = 0.52;
  } else if (style === "marble-black" || style === "marble-white") {
    const dark = style === "marble-black";
    ctx.fillStyle = dark ? "#14161c" : "#eae8e3";
    ctx.fillRect(0, 0, 512, 512);
    // Rejunte sutil de porcelanato grande 2x2
    ctx.strokeStyle = dark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.1)";
    ctx.lineWidth = 3;
    ctx.strokeRect(1.5, 1.5, 253, 253);
    ctx.strokeRect(257.5, 1.5, 253, 253);
    ctx.strokeRect(1.5, 257.5, 253, 253);
    ctx.strokeRect(257.5, 257.5, 253, 253);
    // Veios elegantes de mármore
    for (let v = 0; v < 14; v++) {
      ctx.strokeStyle = dark
        ? v % 3 === 0
          ? "rgba(212,175,55,0.22)"
          : "rgba(255,255,255,0.08)"
        : "rgba(110,108,104,0.16)";
      ctx.lineWidth = 1.5 + (v % 3);
      ctx.beginPath();
      let vx = (v * 97) % 512;
      let vy = (v * 53) % 512;
      ctx.moveTo(vx, vy);
      for (let s = 0; s < 6; s++) {
        vx += 52 + ((v * 23 + s * 17) % 35);
        vy += ((s % 2 === 0 ? 1 : -1) * (18 + ((v * 13) % 24)));
        ctx.lineTo(vx % 512, (vy + 512) % 512);
      }
      ctx.stroke();
    }
    roughness = 0.24;
  } else if (style === "checker-retro") {
    const tile = 64;
    for (let r = 0; r < 8; r++) {
      for (let col = 0; col < 8; col++) {
        ctx.fillStyle = (r + col) % 2 === 0 ? "#181a24" : "#e5e7eb";
        ctx.fillRect(col * tile, r * tile, tile, tile);
      }
    }
    roughness = 0.34;
  } else if (style === "carpet-gamer") {
    ctx.fillStyle = "#1a142e";
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 4000; i++) {
      ctx.fillStyle =
        i % 5 === 0
          ? "rgba(139,92,246,0.18)"
          : i % 2 === 0
            ? "rgba(255,255,255,0.04)"
            : "rgba(0,0,0,0.16)";
      ctx.fillRect((i * 59) % 512, (i * 101) % 512, 3, 2);
    }
    // Linhas sutis geométricas cyber
    ctx.strokeStyle = "rgba(124,58,237,0.22)";
    ctx.lineWidth = 2;
    for (let p = 0; p < 512; p += 128) {
      ctx.beginPath();
      ctx.moveTo(p, 0);
      ctx.lineTo(p, 512);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, p);
      ctx.lineTo(512, p);
      ctx.stroke();
    }
    roughness = 0.88;
  } else if (style === "concrete-loft") {
    ctx.fillStyle = "#3f4450";
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 3200; i++) {
      const a = (i % 7) * 0.015;
      ctx.fillStyle = i % 2 === 0 ? `rgba(255,255,255,${a})` : `rgba(10,12,18,${a + 0.03})`;
      ctx.fillRect((i * 83) % 512, (i * 149) % 512, 8, 8);
    }
    ctx.strokeStyle = "rgba(0,0,0,0.22)";
    ctx.lineWidth = 2;
    ctx.strokeRect(1, 1, 510, 510);
    roughness = 0.72;
  } else if (style === "tatami-zen") {
    ctx.fillStyle = "#b7a978";
    ctx.fillRect(0, 0, 512, 512);
    // Trama fina de junco do tatame
    for (let y = 0; y < 512; y += 4) {
      ctx.fillStyle = y % 8 === 0 ? "rgba(90,78,42,0.18)" : "rgba(255,248,210,0.12)";
      ctx.fillRect(0, y, 512, 2);
    }
    // Bordas escuras tradicionais (heri)
    ctx.fillStyle = "#2b3a29";
    ctx.fillRect(0, 0, 512, 14);
    ctx.fillRect(0, 250, 512, 14);
    ctx.fillRect(0, 0, 14, 512);
    ctx.fillRect(250, 0, 14, 250);
    roughness = 0.78;
  } else if (style === "grass-pixel") {
    const px = 32;
    const greens = ["#2e6f2e", "#388032", "#449438", "#276128", "#4fa63e"];
    for (let r = 0; r < 16; r++) {
      for (let col = 0; col < 16; col++) {
        ctx.fillStyle = greens[(r * 7 + col * 13) % greens.length]!;
        ctx.fillRect(col * px, r * px, px, px);
      }
    }
    roughness = 0.85;
  } else {
    // wood-dark (Madeira escura corrida clássica)
    ctx.fillStyle = "#2c1c12";
    ctx.fillRect(0, 0, 512, 512);
    const plankH = 64;
    for (let row = 0; row < 8; row++) {
      const y = row * plankH;
      const shade = (row % 3) * 5 - 5;
      ctx.fillStyle = `rgb(${46 + shade}, ${29 + shade}, ${19 + shade})`;
      ctx.fillRect(0, y, 512, plankH - 2);
      ctx.fillStyle = "rgba(8,4,2,0.55)";
      ctx.fillRect(0, y + plankH - 2, 512, 2);
      const jointX = ((row * 197) % 390) + 55;
      ctx.fillRect(jointX, y, 2, plankH);
      for (let g = 0; g < 16; g++) {
        ctx.fillStyle = g % 2 === 0 ? "rgba(0,0,0,0.12)" : "rgba(180,120,70,0.06)";
        ctx.fillRect(0, y + ((g * 21) % (plankH - 4)), 512, 2);
      }
    }
    roughness = 0.56;
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(5.5, 4.2);
  configureTex(tex, aniso);
  return { tex, roughness };
}
