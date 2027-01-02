// Bonequinho 3D Gamer realista e personalizável para o Quarto 3D (amigos ao vivo + seu reflexo no Espelho 3D!):
// - Tom de pele, gênero, estilo e cor de cabelo em 3D esculpido!
// - Camiseta realista com gola canelada, mangas curtas, costura de algodão e estampa integrada direto no tecido!
// - Calça jeans/jogger com cinto + tênis estiloso + headset gamer + objetos 3D na mão!

import * as THREE from "three";
import { drawBottomFabricToCanvas, drawShirtPrintToCanvas } from "./roomFurniture3d";
import type { RemoteRoomPeer } from "./roomMultiplayer";

export interface RemoteAvatar3DHandle {
  userId: string;
  root: THREE.Group;
  updatePeer: (peer: RemoteRoomPeer) => void;
  setSpeechBubble: (text: string | null, durationMs?: number) => void;
  setSpeaking: (speaking: boolean) => void;
  tick: (dt: number, now: number) => void;
  dispose: () => void;
}

function drawSpeechBubbleCanvas(
  canvas: HTMLCanvasElement,
  text: string,
  accentColor: string,
) {
  canvas.width = 560;
  canvas.height = 230;
  const ctx = canvas.getContext("2d")!;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Quebra texto em até 3 linhas confortáveis
  ctx.font = "800 28px 'Segoe UI', system-ui, sans-serif";
  const words = text.trim().slice(0, 140).split(/\s+/);
  const lines: string[] = [];
  let curr = "";
  for (const w of words) {
    const cand = curr ? `${curr} ${w}` : w;
    if (ctx.measureText(cand).width > 470 && curr) {
      lines.push(curr);
      curr = w;
      if (lines.length === 2) break;
    } else {
      curr = cand;
    }
  }
  if (curr && lines.length < 3) lines.push(curr);
  if (lines.length === 0) return;

  const lineH = 38;
  const padX = 28;
  const padY = 20;
  const maxLineW = Math.max(...lines.map((l) => ctx.measureText(l).width), 120);
  const bw = Math.min(520, Math.max(180, maxLineW + padX * 2));
  const bh = lines.length * lineH + padY * 2;
  const bx = (canvas.width - bw) / 2;
  const by = Math.max(10, 190 - bh);

  // Sombra suave do balão
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.45)";
  ctx.shadowBlur = 14;
  ctx.shadowOffsetY = 6;
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.roundRect(bx, by, bw, bh, 26);
  ctx.fill();
  ctx.restore();

  // Borda colorida combinando com o jogador + pontinha apontando pra cabeça!
  ctx.strokeStyle = accentColor || "#38bdf8";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.roundRect(bx, by, bw, bh, 26);
  ctx.stroke();

  const tailY = by + bh;
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.moveTo(canvas.width / 2 - 18, tailY - 2);
  ctx.lineTo(canvas.width / 2, tailY + 24);
  ctx.lineTo(canvas.width / 2 + 18, tailY - 2);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = accentColor || "#38bdf8";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(canvas.width / 2 - 18, tailY);
  ctx.lineTo(canvas.width / 2, tailY + 24);
  ctx.lineTo(canvas.width / 2 + 18, tailY);
  ctx.stroke();

  // Texto escuro nítido dentro do balãozinho
  ctx.fillStyle = "#0f172a";
  ctx.font = "800 28px 'Segoe UI', system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  lines.forEach((line, idx) => {
    ctx.fillText(line, canvas.width / 2, by + padY + lineH * idx + lineH / 2);
  });
}

function drawNametagCanvas(
  canvas: HTMLCanvasElement,
  peer: Pick<RemoteRoomPeer, "displayName" | "username" | "avatarColor" | "activity" | "isHost">,
  avatarImg: HTMLImageElement | null,
) {
  canvas.width = 512;
  canvas.height = 176;
  const ctx = canvas.getContext("2d")!;
  ctx.clearRect(0, 0, 512, 176);

  const hasActivity = Boolean(peer.activity);
  const cardY = hasActivity ? 14 : 36;
  const cardH = hasActivity ? 146 : 106;

  ctx.fillStyle = "rgba(15, 19, 34, 0.9)";
  ctx.beginPath();
  ctx.roundRect(16, cardY, 480, cardH, 28);
  ctx.fill();
  ctx.strokeStyle = peer.isHost ? "#fbbf24" : peer.avatarColor || "#38bdf8";
  ctx.lineWidth = 4;
  ctx.stroke();

  const avX = 68;
  const avY = cardY + 53;
  const avR = 36;
  ctx.save();
  ctx.beginPath();
  ctx.arc(avX, avY, avR, 0, Math.PI * 2);
  ctx.closePath();
  ctx.clip();

  if (avatarImg && avatarImg.naturalWidth > 0) {
    const iw = avatarImg.naturalWidth;
    const ih = avatarImg.naturalHeight;
    const side = Math.min(iw, ih);
    const sx = (iw - side) / 2;
    const sy = (ih - side) / 2;
    ctx.drawImage(avatarImg, sx, sy, side, side, avX - avR, avY - avR, avR * 2, avR * 2);
  } else {
    const grad = ctx.createLinearGradient(avX - avR, avY - avR, avX + avR, avY + avR);
    grad.addColorStop(0, peer.avatarColor || "#38bdf8");
    grad.addColorStop(1, "#1e293b");
    ctx.fillStyle = grad;
    ctx.fillRect(avX - avR, avY - avR, avR * 2, avR * 2);
    ctx.fillStyle = "#ffffff";
    ctx.font = "900 32px 'Segoe UI', system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const init = (peer.displayName || peer.username || "G").trim().slice(0, 2).toUpperCase();
    ctx.fillText(init, avX, avY + 2);
  }
  ctx.restore();

  ctx.strokeStyle = peer.isHost ? "#fbbf24" : peer.avatarColor || "#38bdf8";
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.arc(avX, avY, avR + 1, 0, Math.PI * 2);
  ctx.stroke();

  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#ffffff";
  ctx.font = "800 28px 'Segoe UI', system-ui, sans-serif";
  ctx.fillText(peer.displayName.slice(0, 18), 120, cardY + 38);

  if (peer.isHost) {
    const pillX = 390;
    ctx.fillStyle = "#f59e0b";
    ctx.beginPath();
    ctx.roundRect(pillX, cardY + 22, 88, 28, 14);
    ctx.fill();
    ctx.fillStyle = "#141a38";
    ctx.font = "900 15px 'Segoe UI', system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("★ DONO", pillX + 44, cardY + 37);
  }

  ctx.textAlign = "left";
  ctx.fillStyle = "#94a3b8";
  ctx.font = "700 22px 'Segoe UI', system-ui, sans-serif";
  ctx.fillText(`@${peer.username.slice(0, 22)}`, 120, cardY + 72);

  if (peer.activity) {
    ctx.fillStyle = "rgba(56, 189, 248, 0.2)";
    ctx.beginPath();
    ctx.roundRect(32, cardY + 102, 448, 32, 16);
    ctx.fill();
    ctx.fillStyle = "#7dd3fc";
    ctx.font = "700 19px 'Segoe UI', system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(peer.activity.slice(0, 38), 256, cardY + 119);
  }
}

function shortestAngleDiff(current: number, target: number): number {
  let diff = (target - current) % (Math.PI * 2);
  if (diff > Math.PI) diff -= Math.PI * 2;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return diff;
}

/** Constrói a geometria de cabelo 3D escolhida pelo usuário! */
function populateHairGroup(
  hairGroup: THREE.Group,
  style: string,
  hairMat: THREE.Material,
  accentColor: THREE.Color,
  disposables: Array<{ dispose: () => void }>,
) {
  while (hairGroup.children.length > 0) {
    hairGroup.remove(hairGroup.children[0]!);
  }
  for (const d of disposables) d.dispose();
  disposables.length = 0;

  if (style === "careca") return;

  const addMesh = (geo: THREE.BufferGeometry, mat: THREE.Material, pos: [number, number, number], rot?: [number, number, number], scale?: [number, number, number]) => {
    disposables.push(geo);
    const m = new THREE.Mesh(geo, mat);
    m.position.set(pos[0], pos[1], pos[2]);
    if (rot) m.rotation.set(rot[0], rot[1], rot[2]);
    if (scale) m.scale.set(scale[0], scale[1], scale[2]);
    m.castShadow = true;
    hairGroup.add(m);
    return m;
  };

  // Base de cabelo cobrindo topo e nuca (bem posicionada pra não vazar no rosto nem atrás da cabeça!)
  addMesh(
    new THREE.SphereGeometry(0.166, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.52),
    hairMat,
    [0, 0.018, 0.006],
    [0.14, 0, 0],
  );

  if (style === "curto") {
    // Topete discreto e natural na testa
    addMesh(new THREE.SphereGeometry(0.085, 14, 10), hairMat, [-0.03, 0.115, -0.105], [0, 0, 0.18], [1.4, 0.65, 0.8]);
    addMesh(new THREE.SphereGeometry(0.065, 12, 10), hairMat, [0.065, 0.105, -0.098], [0, 0, -0.2], [1.1, 0.6, 0.75]);
  } else if (style === "arrepiado") {
    // Espetos estilosos gamer/anime no topo!
    const spikes: Array<[[number, number, number], [number, number, number], number]> = [
      [[0, 0.19, -0.04], [-0.35, 0, 0], 0.11],
      [[-0.075, 0.175, -0.055], [-0.25, 0, 0.42], 0.1],
      [[0.075, 0.175, -0.055], [-0.25, 0, -0.42], 0.1],
      [[0, 0.185, 0.05], [0.28, 0, 0], 0.105],
      [[-0.08, 0.16, 0.04], [0.2, 0, 0.45], 0.09],
      [[0.08, 0.16, 0.04], [0.2, 0, -0.45], 0.09],
    ];
    for (const [p, r, h] of spikes) {
      addMesh(new THREE.ConeGeometry(0.046, h, 8), hairMat, p, r);
    }
  } else if (style === "franja") {
    // Franja caída charmosa cobrindo a testa de lado
    addMesh(new THREE.CapsuleGeometry(0.042, 0.14, 6, 12), hairMat, [-0.015, 0.088, -0.132], [0.1, 0.18, 1.32]);
    addMesh(new THREE.CapsuleGeometry(0.035, 0.1, 6, 10), hairMat, [0.068, 0.078, -0.12], [0.15, -0.25, 1.1]);
    addMesh(new THREE.CapsuleGeometry(0.032, 0.11, 6, 10), hairMat, [-0.145, -0.02, -0.03], [0, 0, 0.1]);
    addMesh(new THREE.CapsuleGeometry(0.032, 0.11, 6, 10), hairMat, [0.145, -0.02, -0.03], [0, 0, -0.1]);
  } else if (style === "longo") {
    // Cabelo comprido caindo pelos ombros e costas + mechas laterais!
    addMesh(new THREE.CapsuleGeometry(0.145, 0.28, 8, 16), hairMat, [0, -0.13, 0.085], [0.12, 0, 0], [1.05, 1, 0.62]);
    addMesh(new THREE.CapsuleGeometry(0.045, 0.26, 6, 12), hairMat, [-0.145, -0.08, -0.01], [0, 0, 0.08]);
    addMesh(new THREE.CapsuleGeometry(0.045, 0.26, 6, 12), hairMat, [0.145, -0.08, -0.01], [0, 0, -0.08]);
    // Franjinha dividida suave
    addMesh(new THREE.SphereGeometry(0.065, 12, 10), hairMat, [-0.055, 0.105, -0.115], [0, 0, 0.3], [1.1, 0.65, 0.7]);
    addMesh(new THREE.SphereGeometry(0.065, 12, 10), hairMat, [0.055, 0.105, -0.115], [0, 0, -0.3], [1.1, 0.65, 0.7]);
  } else if (style === "coque") {
    // Coque alto estiloso com elástico colorido!
    addMesh(new THREE.SphereGeometry(0.075, 16, 14), hairMat, [0, 0.195, 0.055]);
    const bandMat = new THREE.MeshStandardMaterial({ color: accentColor, roughness: 0.4 });
    disposables.push(bandMat);
    addMesh(new THREE.TorusGeometry(0.054, 0.012, 8, 16), bandMat, [0, 0.152, 0.042], [Math.PI / 2 - 0.2, 0, 0]);
  } else if (style === "cacheado") {
    // Cachos volumosos e cheios ao redor da cabeça!
    const puffs: Array<[number, number, number, number]> = [
      [0, 0.165, -0.05, 0.068],
      [-0.085, 0.145, -0.06, 0.064],
      [0.085, 0.145, -0.06, 0.064],
      [-0.14, 0.08, 0.01, 0.064],
      [0.14, 0.08, 0.01, 0.064],
      [-0.145, -0.01, 0.04, 0.06],
      [0.145, -0.01, 0.04, 0.06],
      [0, 0.165, 0.07, 0.072],
      [-0.09, 0.12, 0.1, 0.065],
      [0.09, 0.12, 0.1, 0.065],
      [0, 0.04, 0.145, 0.068],
    ];
    for (const [px, py, pz, r] of puffs) {
      addMesh(new THREE.SphereGeometry(r, 12, 10), hairMat, [px, py, pz]);
    }
  } else if (style === "rabo") {
    // Rabo de cavalo atrás com elástico colorido!
    const bandMat = new THREE.MeshStandardMaterial({ color: accentColor, roughness: 0.4 });
    disposables.push(bandMat);
    addMesh(new THREE.TorusGeometry(0.042, 0.01, 8, 16), bandMat, [0, 0.07, 0.155], [0.4, 0, 0]);
    addMesh(new THREE.CapsuleGeometry(0.052, 0.22, 6, 12), hairMat, [0, -0.04, 0.225], [-0.32, 0, 0]);
  }
}

export function buildRemoteAvatar3D(
  peer: RemoteRoomPeer,
  floorY: number,
  options?: { hideNametag?: boolean; layer?: number },
): RemoteAvatar3DHandle {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const shirtColor = new THREE.Color(peer.shirtColor || peer.avatarColor || "#38bdf8");
  const mainColor = new THREE.Color(peer.avatarColor || "#38bdf8");
  const skinColor = new THREE.Color(peer.skinTone || "#f3c6a5");
  const hairColor = new THREE.Color(peer.hairColor || "#1c1917");

  const sleeveMat = new THREE.MeshStandardMaterial({
    color: shirtColor,
    roughness: 0.84,
    metalness: 0.02,
  });
  const collarMat = new THREE.MeshStandardMaterial({
    color: shirtColor.clone().multiplyScalar(0.86),
    roughness: 0.88,
    metalness: 0.02,
  });
  // Textura realista pra Calça ou Bermuda do bonequinho 3D!
  const pantsCanvas = document.createElement("canvas");
  let loadedPantsImg: HTMLImageElement | null = null;
  let lastPantsImgUrl: string | null = null;
  drawBottomFabricToCanvas(
    pantsCanvas,
    peer.pantsColor || "#1e293b",
    peer.pantsDesign || "none",
    null,
  );
  const pantsTex = new THREE.CanvasTexture(pantsCanvas);
  pantsTex.colorSpace = THREE.SRGBColorSpace;
  pantsTex.anisotropy = 4;
  const pantsMat = new THREE.MeshStandardMaterial({
    map: pantsTex,
    roughness: 0.84,
    metalness: 0.03,
  });
  const sockMat = new THREE.MeshStandardMaterial({
    color: 0xf1f5f9,
    roughness: 0.85,
  });

  const loadPantsImgIfNeeded = (url: string | null, col: string, design: string) => {
    if (url === lastPantsImgUrl) {
      drawBottomFabricToCanvas(pantsCanvas, col, design, loadedPantsImg);
      pantsTex.needsUpdate = true;
      return;
    }
    lastPantsImgUrl = url;
    if (!url) {
      loadedPantsImg = null;
      drawBottomFabricToCanvas(pantsCanvas, col, design, null);
      pantsTex.needsUpdate = true;
      return;
    }
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      loadedPantsImg = img;
      drawBottomFabricToCanvas(pantsCanvas, col, design, loadedPantsImg);
      pantsTex.needsUpdate = true;
    };
    img.src = url;
  };
  loadPantsImgIfNeeded(
    peer.pantsImageUrl ?? null,
    peer.pantsColor || "#1e293b",
    peer.pantsDesign || "none",
  );
  const beltMat = new THREE.MeshStandardMaterial({
    color: 0x111318,
    roughness: 0.5,
    metalness: 0.25,
  });
  const shoeUpperMat = new THREE.MeshStandardMaterial({
    color: 0x1f2937,
    roughness: 0.65,
    metalness: 0.08,
  });
  const shoeSoleMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.55,
    metalness: 0.05,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: skinColor,
    roughness: 0.7,
    metalness: 0.02,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: hairColor,
    roughness: 0.72,
    metalness: 0.06,
  });
  const headsetMat = new THREE.MeshStandardMaterial({
    color: 0x141722,
    roughness: 0.35,
    metalness: 0.45,
  });
  const glowMat = new THREE.MeshBasicMaterial({ color: mainColor });

  // Sombra / anel discreto no chão (oculto quando usado como reflexo no espelho)
  const footRingGeo = new THREE.RingGeometry(0.18, 0.22, 28);
  footRingGeo.rotateX(-Math.PI / 2);
  const footRing = new THREE.Mesh(
    footRingGeo,
    new THREE.MeshBasicMaterial({
      color: mainColor,
      transparent: true,
      opacity: options?.hideNametag ? 0 : 0.42,
      side: THREE.DoubleSide,
    }),
  );
  footRing.position.y = 0.008;
  root.add(footRing);

  // Quadril / calça jeans + cinto discreto
  const pelvis = new THREE.Mesh(new THREE.CylinderGeometry(0.146, 0.142, 0.1, 20), pantsMat);
  pelvis.scale.set(1.06, 1, 0.74);
  pelvis.position.y = 0.575;
  bodyGroup.add(pelvis);

  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.032, 20), beltMat);
  belt.scale.set(1.06, 1, 0.74);
  belt.position.y = 0.625;
  bodyGroup.add(belt);

  // Pernas articuladas (suporta Calça comprida OU Bermuda com canela à mostra + meia esportiva + tênis!)
  const longLegMeshes: THREE.Mesh[] = [];
  const shortUpperMeshes: THREE.Mesh[] = [];
  const shortSkinMeshes: THREE.Mesh[] = [];
  const shortSockMeshes: THREE.Mesh[] = [];

  const buildLeg = (sx: number) => {
    const pivot = new THREE.Group();
    pivot.position.set(sx * 0.088, 0.55, 0);

    // Calça comprida (cobre toda a perna até o tênis)
    const longLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.052, 0.44, 16), pantsMat);
    longLeg.position.y = -0.24;
    longLeg.castShadow = true;
    pivot.add(longLeg);
    longLegMeshes.push(longLeg);

    // Bermuda (parte de cima até o joelho + canela no tom de pele + meia branca!)
    const shortUpper = new THREE.Mesh(new THREE.CylinderGeometry(0.067, 0.064, 0.23, 16), pantsMat);
    shortUpper.position.y = -0.135;
    shortUpper.castShadow = true;
    pivot.add(shortUpper);
    shortUpperMeshes.push(shortUpper);

    const shinSkin = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.043, 0.19, 14), skinMat);
    shinSkin.position.y = -0.32;
    shinSkin.castShadow = true;
    pivot.add(shinSkin);
    shortSkinMeshes.push(shinSkin);

    const sock = new THREE.Mesh(new THREE.CylinderGeometry(0.047, 0.046, 0.07, 14), sockMat);
    sock.position.y = -0.43;
    pivot.add(sock);
    shortSockMeshes.push(sock);

    // Tênis moderno com cabedal escuro + solado branco
    const shoeTop = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.082, 6, 10), shoeUpperMat);
    shoeTop.rotation.x = Math.PI / 2;
    shoeTop.scale.set(1, 1, 0.78);
    shoeTop.position.set(0, -0.49, -0.028);
    pivot.add(shoeTop);

    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.104, 0.024, 0.178), shoeSoleMat);
    sole.position.set(0, -0.528, -0.028);
    pivot.add(sole);
    return pivot;
  };
  const leftLeg = buildLeg(-1);
  const rightLeg = buildLeg(1);
  bodyGroup.add(leftLeg, rightLeg);

  const applyPantsStyle = (style?: "calca" | "bermuda") => {
    const isShorts = style === "bermuda";
    for (const m of longLegMeshes) m.visible = !isShorts;
    for (const m of shortUpperMeshes) m.visible = isShorts;
    for (const m of shortSkinMeshes) m.visible = isShorts;
    for (const m of shortSockMeshes) m.visible = isShorts;
  };
  applyPantsStyle(peer.pantsStyle);

  // ===== CAMISETA 3D REALISTA COM TEXTURA CILÍNDRICA 360° (SEM QUADRADO FEIO NO PEITO!) =====
  const shirtCanvas = document.createElement("canvas");
  let loadedShirtImg: HTMLImageElement | null = null;
  let lastShirtImgUrl: string | null = null;
  drawShirtPrintToCanvas(
    shirtCanvas,
    peer.shirtColor || peer.avatarColor || "#38bdf8",
    peer.shirtDesign || "gamepad",
    null,
  );
  const shirtTex = new THREE.CanvasTexture(shirtCanvas);
  shirtTex.colorSpace = THREE.SRGBColorSpace;
  shirtTex.anisotropy = 4;
  shirtTex.minFilter = THREE.LinearMipmapLinearFilter;
  shirtTex.magFilter = THREE.LinearFilter;

  const shirtFabricMat = new THREE.MeshStandardMaterial({
    map: shirtTex,
    roughness: 0.86,
    metalness: 0.02,
  });

  // Tronco da camiseta esculpido (ombros naturais + cintura suave + caimento real!)
  const torsoGeo = new THREE.CylinderGeometry(0.168, 0.152, 0.41, 32, 10, false);
  const torsoPos = torsoGeo.attributes.position;
  if (torsoPos) {
    for (let i = 0; i < torsoPos.count; i++) {
      const x = torsoPos.getX(i);
      const y = torsoPos.getY(i); // -0.205 .. +0.205
      const z = torsoPos.getZ(i);
      const ny = (y + 0.205) / 0.41; // 0 (barra) .. 1 (ombro)
      // Leve curva nos ombros no topo e caimento natural na barra
      const topRound = ny > 0.84 ? 1 - Math.pow((ny - 0.84) / 0.16, 2) * 0.16 : 1;
      const chestPuff = 1 + Math.sin(ny * Math.PI) * 0.05;
      torsoPos.setXYZ(i, x * 1.12 * topRound * chestPuff, y, z * 0.74 * topRound * chestPuff);
    }
    torsoGeo.computeVertexNormals();
  }
  const torsoMesh = new THREE.Mesh(torsoGeo, shirtFabricMat);
  torsoMesh.position.y = 0.845;
  torsoMesh.castShadow = true;
  bodyGroup.add(torsoMesh);

  // Ombros macios + gola ribana arredondada da camiseta + pescoço no tom de pele!
  const shoulderCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.17, 22, 12, 0, Math.PI * 2, 0, Math.PI * 0.5),
    sleeveMat,
  );
  shoulderCap.scale.set(1.12, 0.32, 0.72);
  shoulderCap.position.y = 1.032;
  bodyGroup.add(shoulderCap);

  const collarRing = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.015, 10, 22), collarMat);
  collarRing.rotation.x = Math.PI / 2;
  collarRing.position.y = 1.068;
  bodyGroup.add(collarRing);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.058, 0.09, 16), skinMat);
  neck.position.y = 1.1;
  bodyGroup.add(neck);

  // Braços articulados com MANGA CURTA da camiseta + ANTEBRAÇO & MÃO no tom de pele!
  const buildArm = (sx: number) => {
    const pivot = new THREE.Group();
    pivot.position.set(sx * 0.222, 0.995, 0);

    // Ombro da manga
    const shoulderBall = new THREE.Mesh(new THREE.SphereGeometry(0.058, 14, 12), sleeveMat);
    shoulderBall.position.y = -0.01;
    pivot.add(shoulderBall);

    // Manga curta levemente aberta na boca (visual real de t-shirt!)
    const shortSleeve = new THREE.Mesh(
      new THREE.CylinderGeometry(0.055, 0.062, 0.165, 16),
      sleeveMat,
    );
    shortSleeve.position.y = -0.085;
    shortSleeve.rotation.z = sx * 0.06;
    shortSleeve.castShadow = true;
    pivot.add(shortSleeve);

    // Antebraço no tom de pele
    const forearm = new THREE.Mesh(
      new THREE.CylinderGeometry(0.044, 0.039, 0.21, 14),
      skinMat,
    );
    forearm.position.y = -0.255;
    forearm.castShadow = true;
    pivot.add(forearm);

    // Mãozinha arredondada no tom de pele
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.044, 12, 10), skinMat);
    hand.position.y = -0.375;
    pivot.add(hand);
    return pivot;
  };
  const leftArm = buildArm(-1);
  const rightArm = buildArm(1);
  bodyGroup.add(leftArm, rightArm);

  // Ajuste de silhueta conforme o gênero escolhido no perfil!
  const applyGenderSilhouette = (gender: RemoteRoomPeer["gender"]) => {
    if (gender === "feminino") {
      torsoMesh.scale.set(0.9, 0.98, 0.94);
      shoulderCap.scale.set(1.0, 0.3, 0.7);
      leftArm.position.x = -0.198;
      rightArm.position.x = 0.198;
      pelvis.scale.set(1.02, 1, 0.76);
      eyelashGroup.visible = true;
      blushGroup.visible = true;
    } else if (gender === "neutro") {
      torsoMesh.scale.set(0.96, 1, 0.96);
      shoulderCap.scale.set(1.06, 0.31, 0.71);
      leftArm.position.x = -0.21;
      rightArm.position.x = 0.21;
      pelvis.scale.set(1.04, 1, 0.74);
      eyelashGroup.visible = false;
      blushGroup.visible = false;
    } else {
      torsoMesh.scale.set(1.04, 1, 1);
      shoulderCap.scale.set(1.16, 0.33, 0.74);
      leftArm.position.x = -0.228;
      rightArm.position.x = 0.228;
      pelvis.scale.set(1.06, 1, 0.74);
      eyelashGroup.visible = false;
      blushGroup.visible = false;
    }
  };

  const loadShirtImgIfNeeded = (url: string | null, col: string, design: string) => {
    if (url === lastShirtImgUrl) {
      drawShirtPrintToCanvas(shirtCanvas, col, design, loadedShirtImg);
      shirtTex.needsUpdate = true;
      return;
    }
    lastShirtImgUrl = url;
    if (!url) {
      loadedShirtImg = null;
      drawShirtPrintToCanvas(shirtCanvas, col, design, null);
      shirtTex.needsUpdate = true;
      return;
    }
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      loadedShirtImg = img;
      drawShirtPrintToCanvas(shirtCanvas, col, design, loadedShirtImg);
      shirtTex.needsUpdate = true;
    };
    img.src = url;
  };
  loadShirtImgIfNeeded(
    peer.shirtImageUrl ?? null,
    peer.shirtColor || peer.avatarColor || "#38bdf8",
    peer.shirtDesign || "gamepad",
  );

  // Objeto 3D segurado na mão pelo amigo (bem entre as duas mãos estendidas pra frente!)
  const heldItemGroup = new THREE.Group();
  heldItemGroup.position.set(0, 0.87, -0.34);
  heldItemGroup.visible = false;
  bodyGroup.add(heldItemGroup);

  let currentHeldSig = "";
  let heldDisposables: Array<{ dispose: () => void }> = [];

  const clearHeldItem = () => {
    while (heldItemGroup.children.length > 0) {
      heldItemGroup.remove(heldItemGroup.children[0]!);
    }
    for (const d of heldDisposables) d.dispose();
    heldDisposables = [];
    heldItemGroup.visible = false;
    currentHeldSig = "";
  };

  const rebuildHeldItem = (held: RemoteRoomPeer["heldItem"]) => {
    if (!held) {
      if (currentHeldSig) clearHeldItem();
      return;
    }
    const sig = `${held.kind}|${held.title}|${held.imageUrl ?? ""}|${held.accentColor ?? ""}|${held.open ? 1 : 0}`;
    if (sig === currentHeldSig) return;
    clearHeldItem();
    currentHeldSig = sig;
    heldItemGroup.visible = true;

    if (held.kind === "case") {
      const caseW = 0.16;
      const caseH = 0.21;
      const caseD = 0.02;
      const spineMat = new THREE.MeshStandardMaterial({
        color: held.accentColor ? new THREE.Color(held.accentColor) : 0x1d4ed8,
        roughness: 0.4,
      });
      const coverMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        roughness: 0.42,
      });
      heldDisposables.push(spineMat, coverMat);

      if (held.imageUrl) {
        const img = new Image();
        img.crossOrigin = "anonymous";
        img.onload = () => {
          const t = new THREE.Texture(img);
          t.colorSpace = THREE.SRGBColorSpace;
          t.needsUpdate = true;
          coverMat.map = t;
          coverMat.needsUpdate = true;
          heldDisposables.push(t);
        };
        img.src = held.imageUrl;
      }

      if (held.open) {
        const leftHalf = new THREE.Mesh(new THREE.BoxGeometry(caseW, caseH, caseD * 0.55), [
          spineMat, spineMat, spineMat, spineMat, spineMat, coverMat,
        ]);
        leftHalf.position.set(-caseW * 0.48, 0, 0.02);
        leftHalf.rotation.y = 0.35;
        const rightHalf = new THREE.Mesh(new THREE.BoxGeometry(caseW, caseH, caseD * 0.55), spineMat);
        rightHalf.position.set(caseW * 0.48, 0, 0.02);
        rightHalf.rotation.y = -0.35;
        const disc = new THREE.Mesh(
          new THREE.CylinderGeometry(0.062, 0.062, 0.004, 20),
          new THREE.MeshStandardMaterial({ color: 0xbae6fd, roughness: 0.2, metalness: 0.85 }),
        );
        disc.rotation.x = Math.PI / 2;
        disc.position.set(caseW * 0.48, 0, 0.032);
        heldDisposables.push(leftHalf.geometry, rightHalf.geometry, disc.geometry, disc.material as THREE.Material);
        heldItemGroup.add(leftHalf, rightHalf, disc);
      } else {
        const box = new THREE.Mesh(new THREE.BoxGeometry(caseW, caseH, caseD), [
          spineMat, spineMat, spineMat, spineMat, coverMat, coverMat,
        ]);
        heldDisposables.push(box.geometry);
        heldItemGroup.add(box);
      }
    } else if (held.kind === "figure") {
      const baseGeo = new THREE.CylinderGeometry(0.075, 0.088, 0.025, 20);
      const baseMat = new THREE.MeshStandardMaterial({ color: 0x161925, roughness: 0.35, metalness: 0.4 });
      const ringGeo = new THREE.TorusGeometry(0.08, 0.007, 8, 22);
      ringGeo.rotateX(Math.PI / 2);
      const ringMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(held.accentColor || "#f59e0b") });
      const base = new THREE.Mesh(baseGeo, baseMat);
      base.position.y = -0.08;
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.position.y = -0.068;

      const figMat = new THREE.MeshStandardMaterial({
        color: held.imageUrl ? 0xffffff : new THREE.Color(held.accentColor || "#f59e0b"),
        transparent: true,
        alphaTest: 0.2,
        side: THREE.DoubleSide,
        roughness: 0.4,
      });
      const figPlane = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 0.18), figMat);
      figPlane.position.y = 0.02;
      heldDisposables.push(baseGeo, baseMat, ringGeo, ringMat, figPlane.geometry, figMat);
      heldItemGroup.add(base, ring, figPlane);

      if (held.imageUrl) {
        const img = new Image();
        img.crossOrigin = "anonymous";
        img.onload = () => {
          const t = new THREE.Texture(img);
          t.colorSpace = THREE.SRGBColorSpace;
          t.needsUpdate = true;
          figMat.map = t;
          figMat.needsUpdate = true;
          heldDisposables.push(t);
        };
        img.src = held.imageUrl;
      }
    } else {
      const pMat = new THREE.MeshStandardMaterial({ color: 0xfaf5e8, roughness: 0.85 });
      const cMat = new THREE.MeshStandardMaterial({ color: 0x172554, roughness: 0.5 });
      const lp = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.18, 0.012), [cMat, cMat, cMat, cMat, pMat, cMat]);
      lp.position.set(-0.068, 0, 0);
      lp.rotation.y = 0.28;
      const rp = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.18, 0.012), [cMat, cMat, cMat, cMat, pMat, cMat]);
      rp.position.set(0.068, 0, 0);
      rp.rotation.y = -0.28;
      heldDisposables.push(pMat, cMat, lp.geometry, rp.geometry);
      heldItemGroup.add(lp, rp);
    }
    if (options?.layer != null) {
      heldItemGroup.traverse((o) => o.layers.set(options.layer!));
    }
  };
  rebuildHeldItem(peer.heldItem);

  // ===== CABEÇA EXPRESSIVA + CABELO 3D PERSONALIZADO + HEADSET GAMER =====
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.27, 0);
  bodyGroup.add(headGroup);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 24, 20), skinMat);
  head.castShadow = true;
  headGroup.add(head);

  // Olhos expressivos com esclera branca + pupila nítida + brilho + sobrancelhas + narizinho + sorriso!
  const scleraMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });
  const eyeShineMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const eyelashGroup = new THREE.Group();
  const blushGroup = new THREE.Group();
  const blushMat = new THREE.MeshBasicMaterial({
    color: 0xf472b6,
    transparent: true,
    opacity: 0.34,
  });

  for (const ex of [-0.052, 0.052]) {
    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.025, 14, 12), scleraMat);
    sclera.scale.set(1.0, 1.05, 0.55);
    sclera.position.set(ex, 0.012, -0.149);
    headGroup.add(sclera);

    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.017, 12, 10), eyeMat);
    eye.scale.set(1.0, 1.05, 0.65);
    eye.position.set(ex, 0.012, -0.158);
    headGroup.add(eye);

    const shine = new THREE.Mesh(new THREE.SphereGeometry(0.0055, 8, 6), eyeShineMat);
    shine.position.set(ex - 0.005, 0.018, -0.166);
    headGroup.add(shine);

    // Sobrancelha limpa na cor do cabelo
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.009, 0.008), hairMat);
    brow.position.set(ex, 0.05, -0.152);
    brow.rotation.z = ex < 0 ? 0.07 : -0.07;
    headGroup.add(brow);

    // Cílios discretos (modo feminino)
    const lash = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.006, 0.006), eyeMat);
    lash.position.set(ex + (ex < 0 ? -0.018 : 0.018), 0.028, -0.156);
    lash.rotation.z = ex < 0 ? -0.32 : 0.32;
    eyelashGroup.add(lash);

    // Blush suave (modo feminino)
    const blush = new THREE.Mesh(new THREE.CircleGeometry(0.02, 12), blushMat);
    blush.rotation.y = Math.PI;
    blush.position.set(ex * 1.45, -0.022, -0.152);
    blushGroup.add(blush);
  }
  headGroup.add(eyelashGroup, blushGroup);

  // Sorriso sutil amigável bem encaixado na frente do rosto
  const smile = new THREE.Mesh(
    new THREE.TorusGeometry(0.024, 0.0048, 8, 16, Math.PI),
    new THREE.MeshBasicMaterial({ color: 0x7c2d12 }),
  );
  smile.position.set(0, -0.046, -0.156);
  smile.rotation.z = Math.PI;
  headGroup.add(smile);

  // Grupo de cabelo 3D reconstruível ao vivo!
  const hairGroup = new THREE.Group();
  headGroup.add(hairGroup);
  const hairDisposables: Array<{ dispose: () => void }> = [];
  populateHairGroup(hairGroup, peer.hairStyle || "curto", hairMat, mainColor, hairDisposables);

  // Grupo de traços de CRIATURA 3D (Gato, Cachorro, Raposa, ET/Alien, Robô, Urso, Sapo!)
  const creatureHeadGroup = new THREE.Group();
  headGroup.add(creatureHeadGroup);
  const creatureTailGroup = new THREE.Group();
  creatureTailGroup.position.set(0, 0.72, 0.14);
  bodyGroup.add(creatureTailGroup);
  const creatureDisposables: Array<{ dispose: () => void }> = [];

  const populateCreatureFeatures = (speciesRaw?: string | null) => {
    const sp = speciesRaw || "human";
    while (creatureHeadGroup.children.length > 0) {
      creatureHeadGroup.remove(creatureHeadGroup.children[0]!);
    }
    while (creatureTailGroup.children.length > 0) {
      creatureTailGroup.remove(creatureTailGroup.children[0]!);
    }
    for (const d of creatureDisposables) d.dispose();
    creatureDisposables.length = 0;

    hairGroup.visible = sp === "human";
    if (sp === "human") return;

    const addPart = (
      parent: THREE.Group,
      geo: THREE.BufferGeometry,
      mat: THREE.Material,
      pos: [number, number, number],
      rot: [number, number, number] = [0, 0, 0],
    ) => {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(pos[0], pos[1], pos[2]);
      m.rotation.set(rot[0], rot[1], rot[2]);
      m.castShadow = true;
      parent.add(m);
      creatureDisposables.push(geo, mat);
      return m;
    };

    const accentSkin = new THREE.MeshStandardMaterial({
      color: skinMat.color.clone().lerp(new THREE.Color(0xffffff), 0.35),
      roughness: 0.65,
    });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.25 });

    if (sp === "cat" || sp === "fox") {
      // Orelhas pontudas + interior rosado/branco + focinho + bigodes + cauda!
      const innerColor = sp === "fox" ? 0xfef3c7 : 0xf9a8d4;
      for (const sx of [-1, 1]) {
        addPart(
          creatureHeadGroup,
          new THREE.ConeGeometry(0.055, 0.14, 4),
          skinMat.clone(),
          [sx * 0.105, 0.165, -0.01],
          [0, 0, -sx * 0.28],
        );
        addPart(
          creatureHeadGroup,
          new THREE.ConeGeometry(0.032, 0.085, 4),
          new THREE.MeshStandardMaterial({ color: innerColor, roughness: 0.7 }),
          [sx * 0.102, 0.155, -0.025],
          [0, 0, -sx * 0.28],
        );
      }
      addPart(
        creatureHeadGroup,
        new THREE.SphereGeometry(sp === "fox" ? 0.048 : 0.036, 12, 10),
        accentSkin.clone(),
        [0, -0.035, -0.155],
      );
      addPart(
        creatureHeadGroup,
        new THREE.SphereGeometry(0.015, 10, 8),
        new THREE.MeshStandardMaterial({ color: sp === "fox" ? 0x111827 : 0xf472b6, roughness: 0.4 }),
        [0, -0.022, -0.188],
      );
      addPart(
        creatureTailGroup,
        new THREE.CylinderGeometry(sp === "fox" ? 0.042 : 0.022, 0.028, sp === "fox" ? 0.42 : 0.36, 10),
        skinMat.clone(),
        [0, 0.05, 0.16],
        [0.95, 0, 0],
      );
      if (sp === "fox") {
        addPart(
          creatureTailGroup,
          new THREE.SphereGeometry(0.046, 10, 8),
          new THREE.MeshStandardMaterial({ color: 0xfffbeb, roughness: 0.7 }),
          [0, 0.16, 0.32],
        );
      }
    } else if (sp === "dog") {
      // Orelhas caídas laterais + focinho + rabinho
      for (const sx of [-1, 1]) {
        addPart(
          creatureHeadGroup,
          new THREE.BoxGeometry(0.052, 0.17, 0.075),
          new THREE.MeshStandardMaterial({
            color: skinMat.color.clone().multiplyScalar(0.7),
            roughness: 0.75,
          }),
          [sx * 0.165, -0.01, -0.01],
          [0, 0, sx * 0.18],
        );
      }
      addPart(creatureHeadGroup, new THREE.BoxGeometry(0.095, 0.068, 0.085), accentSkin.clone(), [0, -0.04, -0.155]);
      addPart(creatureHeadGroup, new THREE.SphereGeometry(0.02, 10, 8), darkMat.clone(), [0, -0.02, -0.2]);
      addPart(creatureTailGroup, new THREE.CylinderGeometry(0.02, 0.028, 0.24, 10), skinMat.clone(), [0, 0.08, 0.11], [0.75, 0, 0]);
    } else if (sp === "alien") {
      // Antenas luminosas neon + olhos grandes brilhantes de ET!
      const glowOrb = new THREE.MeshBasicMaterial({ color: 0xa3e635 });
      for (const sx of [-1, 1]) {
        addPart(
          creatureHeadGroup,
          new THREE.CylinderGeometry(0.008, 0.012, 0.16, 8),
          skinMat.clone(),
          [sx * 0.075, 0.19, 0],
          [0, 0, -sx * 0.25],
        );
        addPart(
          creatureHeadGroup,
          new THREE.SphereGeometry(0.026, 12, 10),
          glowOrb.clone(),
          [sx * 0.1, 0.27, 0],
        );
        addPart(
          creatureHeadGroup,
          new THREE.SphereGeometry(0.046, 14, 12),
          new THREE.MeshStandardMaterial({ color: 0x05070d, roughness: 0.08, metalness: 0.4 }),
          [sx * 0.062, 0.01, -0.135],
        );
      }
    } else if (sp === "robot") {
      // Visor cyber brilhante + antena metálica + laterais
      addPart(
        creatureHeadGroup,
        new THREE.BoxGeometry(0.24, 0.078, 0.06),
        new THREE.MeshStandardMaterial({
          color: 0x0f172a,
          emissive: new THREE.Color(0x38bdf8),
          emissiveIntensity: 0.9,
          roughness: 0.15,
          metalness: 0.7,
        }),
        [0, 0.015, -0.145],
      );
      addPart(
        creatureHeadGroup,
        new THREE.CylinderGeometry(0.008, 0.012, 0.14, 8),
        new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.85, roughness: 0.25 }),
        [0, 0.2, 0],
      );
      addPart(
        creatureHeadGroup,
        new THREE.SphereGeometry(0.022, 10, 8),
        new THREE.MeshBasicMaterial({ color: 0x38bdf8 }),
        [0, 0.275, 0],
      );
    } else if (sp === "bear") {
      // Orelhas redondas + focinho fofo de urso
      for (const sx of [-1, 1]) {
        addPart(creatureHeadGroup, new THREE.SphereGeometry(0.058, 12, 10), skinMat.clone(), [sx * 0.125, 0.135, 0]);
        addPart(creatureHeadGroup, new THREE.SphereGeometry(0.032, 10, 8), accentSkin.clone(), [sx * 0.125, 0.135, -0.03]);
      }
      addPart(creatureHeadGroup, new THREE.SphereGeometry(0.056, 12, 10), accentSkin.clone(), [0, -0.04, -0.15]);
      addPart(creatureHeadGroup, new THREE.SphereGeometry(0.018, 10, 8), darkMat.clone(), [0, -0.02, -0.195]);
    } else if (sp === "frog") {
      // Olhões de sapo no topo da cabeça!
      for (const sx of [-1, 1]) {
        addPart(creatureHeadGroup, new THREE.SphereGeometry(0.062, 14, 12), skinMat.clone(), [sx * 0.088, 0.145, -0.045]);
        addPart(
          creatureHeadGroup,
          new THREE.SphereGeometry(0.036, 12, 10),
          new THREE.MeshBasicMaterial({ color: 0xffffff }),
          [sx * 0.088, 0.15, -0.085],
        );
        addPart(creatureHeadGroup, new THREE.SphereGeometry(0.02, 10, 8), darkMat.clone(), [sx * 0.088, 0.15, -0.112]);
      }
    }
    creatureDisposables.push(accentSkin, darkMat);
  };
  populateCreatureFeatures(peer.species);

  // Acessórios e peças extras de roupa em 3D (Regata, Moletom, Casaco, Sobretudo, Óculos, Boné, Chapéu!)
  const extrasBodyGroup = new THREE.Group();
  bodyGroup.add(extrasBodyGroup);
  const extrasHeadGroup = new THREE.Group();
  headGroup.add(extrasHeadGroup);
  const extrasLeftArmGroup = new THREE.Group();
  leftArm.add(extrasLeftArmGroup);
  const extrasRightArmGroup = new THREE.Group();
  rightArm.add(extrasRightArmGroup);
  const extrasDisposables: Array<{ dispose: () => void }> = [];

  const populateEquippedExtras = (
    extras?: RemoteRoomPeer["equippedExtras"],
    basePeer: RemoteRoomPeer = peer,
  ) => {
    for (const grp of [extrasBodyGroup, extrasHeadGroup, extrasLeftArmGroup, extrasRightArmGroup]) {
      while (grp.children.length > 0) grp.remove(grp.children[0]!);
    }
    for (const d of extrasDisposables) d.dispose();
    extrasDisposables.length = 0;

    const addE = (
      parent: THREE.Group,
      geo: THREE.BufferGeometry,
      mat: THREE.Material,
      pos: [number, number, number],
      rot?: [number, number, number],
    ) => {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(pos[0], pos[1], pos[2]);
      if (rot) m.rotation.set(rot[0], rot[1], rot[2]);
      parent.add(m);
      extrasDisposables.push(geo, mat);
    };

    const topKind = extras?.topKind ?? "camisa";
    const topCol = new THREE.Color(extras?.topColor || basePeer.shirtColor || "#38bdf8");
    const topMat = new THREE.MeshStandardMaterial({ color: topCol, roughness: 0.72, metalness: 0.06 });
    const trimMat = new THREE.MeshStandardMaterial({
      color: topCol.clone().multiplyScalar(0.7),
      roughness: 0.65,
    });
    extrasDisposables.push(topMat, trimMat);

    if (topKind === "regata") {
      // Regata: mangas da camiseta ficam no tom de pele para braços livres!
      sleeveMat.color.set(basePeer.skinTone || "#f3c6a5");
    } else if (topKind === "moletom") {
      // Moletom: mangas compridas + capuz repousando nas costas/ombros (SEM atravessar a cabeça!) + bolso canguru + cordões no peito!
      for (const armGrp of [extrasLeftArmGroup, extrasRightArmGroup]) {
        addE(armGrp, new THREE.CylinderGeometry(0.056, 0.05, 0.34, 12), topMat.clone(), [0, -0.25, 0]);
        addE(armGrp, new THREE.CylinderGeometry(0.052, 0.048, 0.05, 12), trimMat.clone(), [0, -0.43, 0]);
      }
      // Capuz dobrado aconchegante apoiado na nuca/ombros (abaixo da cabeça pra nunca bugar atrás da cabeça!)
      const hoodGeo = new THREE.SphereGeometry(0.125, 14, 10);
      hoodGeo.scale(1.12, 0.48, 0.64);
      addE(extrasBodyGroup, hoodGeo, topMat.clone(), [0, 1.09, 0.125]);
      // Bolso canguru + cordões curtos no peito (abaixo do queixo, nunca encostando na boca!)
      addE(extrasBodyGroup, new THREE.BoxGeometry(0.24, 0.12, 0.03), trimMat.clone(), [0, 0.87, -0.125]);
      for (const sx of [-0.042, 0.042]) {
        addE(
          extrasBodyGroup,
          new THREE.CylinderGeometry(0.0045, 0.0045, 0.095, 6),
          new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.5 }),
          [sx, 1.03, -0.124],
        );
      }
    } else if (topKind === "casaco") {
      // Casaco aberto com lapelas + mangas longas + detalhe zíper
      for (const armGrp of [extrasLeftArmGroup, extrasRightArmGroup]) {
        addE(armGrp, new THREE.CylinderGeometry(0.058, 0.052, 0.36, 12), topMat.clone(), [0, -0.25, 0]);
      }
      for (const sx of [-1, 1]) {
        addE(extrasBodyGroup, new THREE.BoxGeometry(0.13, 0.45, 0.245), topMat.clone(), [sx * 0.14, 1.0, 0.005]);
        addE(extrasBodyGroup, new THREE.BoxGeometry(0.045, 0.14, 0.04), trimMat.clone(), [sx * 0.09, 1.17, -0.115], [0, 0, sx * 0.22]);
      }
      addE(extrasBodyGroup, new THREE.BoxGeometry(0.38, 0.45, 0.06), topMat.clone(), [0, 1.0, 0.105]);
    } else if (topKind === "sobretudo") {
      // Sobretudo longo descendo até abaixo dos joelhos + gola alta + mangas compridas!
      for (const armGrp of [extrasLeftArmGroup, extrasRightArmGroup]) {
        addE(armGrp, new THREE.CylinderGeometry(0.058, 0.052, 0.37, 12), topMat.clone(), [0, -0.25, 0]);
      }
      for (const sx of [-1, 1]) {
        addE(extrasBodyGroup, new THREE.BoxGeometry(0.15, 0.88, 0.255), topMat.clone(), [sx * 0.135, 0.78, 0.008]);
        addE(extrasBodyGroup, new THREE.BoxGeometry(0.05, 0.18, 0.045), trimMat.clone(), [sx * 0.1, 1.18, -0.12], [0, 0, sx * 0.2]);
      }
      addE(extrasBodyGroup, new THREE.BoxGeometry(0.4, 0.88, 0.06), topMat.clone(), [0, 0.78, 0.115]);
      addE(extrasBodyGroup, new THREE.CylinderGeometry(0.14, 0.155, 0.08, 16), trimMat.clone(), [0, 1.24, 0.01]);
    }

    // ÓCULOS 3D (armação + lentes + hastes laterais)
    if (extras?.glasses) {
      const gFrameMat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(extras.glasses.color || "#0f172a"),
        roughness: 0.28,
        metalness: 0.55,
      });
      const isDarkLens = extras.glasses.design !== "grau";
      const gLensMat = new THREE.MeshStandardMaterial({
        color: isDarkLens ? 0x090d16 : 0xbae6fd,
        roughness: 0.08,
        metalness: isDarkLens ? 0.65 : 0.15,
        transparent: true,
        opacity: isDarkLens ? 0.88 : 0.38,
      });
      for (const sx of [-1, 1]) {
        addE(extrasHeadGroup, new THREE.BoxGeometry(0.088, 0.052, 0.014), gFrameMat.clone(), [sx * 0.058, 0.012, -0.162]);
        addE(extrasHeadGroup, new THREE.BoxGeometry(0.072, 0.038, 0.016), gLensMat.clone(), [sx * 0.058, 0.012, -0.165]);
        addE(extrasHeadGroup, new THREE.BoxGeometry(0.01, 0.012, 0.16), gFrameMat.clone(), [sx * 0.105, 0.016, -0.082]);
      }
      addE(extrasHeadGroup, new THREE.BoxGeometry(0.038, 0.012, 0.012), gFrameMat.clone(), [0, 0.018, -0.162]);
      extrasDisposables.push(gFrameMat, gLensMat);
    }

    // BONÉ OU CHAPÉU 3D no topo da cabeça!
    if (extras?.headwear) {
      const hwCol = new THREE.Color(extras.headwear.color || "#dc2626");
      const hwMat = new THREE.MeshStandardMaterial({ color: hwCol, roughness: 0.62, metalness: 0.08 });
      const hwBandMat = new THREE.MeshStandardMaterial({
        color: hwCol.clone().multiplyScalar(0.55),
        roughness: 0.5,
      });
      if (extras.headwear.kind === "bone") {
        // Copa arredondada + aba frontal curva do boné
        addE(
          extrasHeadGroup,
          new THREE.SphereGeometry(0.172, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.52),
          hwMat.clone(),
          [0, 0.055, 0],
        );
        addE(
          extrasHeadGroup,
          new THREE.BoxGeometry(0.22, 0.016, 0.17),
          hwBandMat.clone(),
          [0, 0.068, -0.18],
          [0.08, 0, 0],
        );
      } else {
        // Chapéu elegante com aba circular larga + copa + faixa
        addE(extrasHeadGroup, new THREE.CylinderGeometry(0.28, 0.29, 0.018, 24), hwMat.clone(), [0, 0.12, 0]);
        addE(extrasHeadGroup, new THREE.CylinderGeometry(0.135, 0.155, 0.15, 20), hwMat.clone(), [0, 0.195, 0]);
        addE(extrasHeadGroup, new THREE.CylinderGeometry(0.157, 0.158, 0.032, 20), hwBandMat.clone(), [0, 0.14, 0]);
      }
      extrasDisposables.push(hwMat, hwBandMat);
    }
  };
  populateEquippedExtras(peer.equippedExtras);

  // Headset gamer (arco bem encaixado por fora do cabelo + conchas luminosas!)
  const headband = new THREE.Mesh(
    new THREE.TorusGeometry(0.186, 0.014, 10, 26, Math.PI),
    headsetMat,
  );
  headband.position.y = 0.02;
  headGroup.add(headband);

  for (const ex of [-1, 1]) {
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.046, 0.028, 16), headsetMat);
    cup.rotation.z = Math.PI / 2;
    cup.position.set(ex * 0.178, 0.0, 0.0);
    headGroup.add(cup);

    const cupGlow = new THREE.Mesh(new THREE.TorusGeometry(0.033, 0.006, 8, 18), glowMat);
    cupGlow.rotation.y = Math.PI / 2;
    cupGlow.position.set(ex * 0.193, 0.0, 0.0);
    headGroup.add(cupGlow);
  }

  applyGenderSilhouette(peer.gender || "masculino");

  // Plaquinha flutuante em HD acima da cabeça (oculta quando usado no espelho local!)
  const tagCanvas = document.createElement("canvas");
  let loadedAvatarImg: HTMLImageElement | null = null;
  let lastAvatarUrl: string | null = null;
  let currentPeer: RemoteRoomPeer = { ...peer };

  drawNametagCanvas(tagCanvas, currentPeer, null);
  const tagTex = new THREE.CanvasTexture(tagCanvas);
  tagTex.colorSpace = THREE.SRGBColorSpace;
  tagTex.minFilter = THREE.LinearFilter;
  tagTex.magFilter = THREE.LinearFilter;

  const tagMat = new THREE.SpriteMaterial({
    map: tagTex,
    transparent: true,
    depthTest: true,
  });
  const tagSprite = new THREE.Sprite(tagMat);
  tagSprite.scale.set(0.86, 0.3, 1);
  tagSprite.position.set(0, 1.76, 0);
  tagSprite.visible = !options?.hideNametag;
  root.add(tagSprite);

  // Balãozinho de fala 3D em cima da cabeça quando o jogador manda mensagem no chat!
  const speechCanvas = document.createElement("canvas");
  speechCanvas.width = 560;
  speechCanvas.height = 230;
  const speechTex = new THREE.CanvasTexture(speechCanvas);
  speechTex.colorSpace = THREE.SRGBColorSpace;
  speechTex.minFilter = THREE.LinearFilter;
  speechTex.magFilter = THREE.LinearFilter;
  const speechMat = new THREE.SpriteMaterial({
    map: speechTex,
    transparent: true,
    depthTest: true,
  });
  const speechSprite = new THREE.Sprite(speechMat);
  speechSprite.scale.set(1.18, 0.48, 1);
  const speechBaseY = options?.hideNametag ? 1.88 : 2.12;
  speechSprite.position.set(0, speechBaseY, 0);
  speechSprite.visible = false;
  root.add(speechSprite);
  let speechExpiresAt = 0;

  // Anel verde pulsante quando o jogador está falando na call por proximidade 3D!
  const voiceRingMat = new THREE.MeshBasicMaterial({
    color: 0x34d399,
    transparent: true,
    opacity: 0.85,
    side: THREE.DoubleSide,
  });
  const voiceRing = new THREE.Mesh(new THREE.RingGeometry(0.32, 0.4, 32), voiceRingMat);
  voiceRing.rotation.x = -Math.PI / 2;
  voiceRing.position.y = 0.02;
  voiceRing.visible = false;
  root.add(voiceRing);
  let isSpeakingNow = false;

  const loadAvatarIfNeeded = (url: string | null) => {
    if (options?.hideNametag || url === lastAvatarUrl) return;
    lastAvatarUrl = url;
    if (!url) {
      loadedAvatarImg = null;
      drawNametagCanvas(tagCanvas, currentPeer, null);
      tagTex.needsUpdate = true;
      return;
    }
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      loadedAvatarImg = img;
      drawNametagCanvas(tagCanvas, currentPeer, loadedAvatarImg);
      tagTex.needsUpdate = true;
    };
    img.src = url;
  };
  loadAvatarIfNeeded(peer.avatarUrl);

  const applyLayerIfSet = () => {
    root.traverse((o) => {
      if (options?.layer != null) o.layers.set(options.layer!);
      if (!options?.hideNametag) o.userData.remotePeerUserId = peer.userId;
    });
  };
  applyLayerIfSet();

  const targetPos = new THREE.Vector3(peer.x, floorY, peer.z);
  let targetYaw = peer.yaw;
  let targetPitch = peer.pitch;
  let currentYaw = peer.yaw;
  let walkPhase = 0;

  root.position.copy(targetPos);
  bodyGroup.rotation.y = currentYaw;

  return {
    userId: peer.userId,
    root,
    updatePeer(next: RemoteRoomPeer) {
      const tagChanged =
        next.displayName !== currentPeer.displayName ||
        next.username !== currentPeer.username ||
        next.avatarColor !== currentPeer.avatarColor ||
        next.activity !== currentPeer.activity ||
        next.isHost !== currentPeer.isHost;

      const shirtChanged =
        next.shirtColor !== currentPeer.shirtColor ||
        next.shirtDesign !== currentPeer.shirtDesign ||
        next.shirtImageUrl !== currentPeer.shirtImageUrl;

      const pantsChanged =
        next.pantsStyle !== currentPeer.pantsStyle ||
        next.pantsColor !== currentPeer.pantsColor ||
        next.pantsDesign !== currentPeer.pantsDesign ||
        next.pantsImageUrl !== currentPeer.pantsImageUrl;

      const bodyChanged =
        next.skinTone !== currentPeer.skinTone ||
        next.gender !== currentPeer.gender ||
        next.species !== currentPeer.species ||
        next.hairStyle !== currentPeer.hairStyle ||
        next.hairColor !== currentPeer.hairColor;

      const hairStyleChanged = next.hairStyle !== currentPeer.hairStyle;
      const speciesChanged =
        next.species !== currentPeer.species || next.skinTone !== currentPeer.skinTone;
      const extrasChanged =
        JSON.stringify(next.equippedExtras ?? null) !==
        JSON.stringify(currentPeer.equippedExtras ?? null);

      currentPeer = { ...next };
      targetPos.set(next.x, floorY, next.z);
      targetYaw = next.yaw;
      targetPitch = Math.max(-0.55, Math.min(0.55, next.pitch));

      if (tagChanged) {
        const col = new THREE.Color(next.avatarColor || "#38bdf8");
        glowMat.color.copy(col);
        (footRing.material as THREE.MeshBasicMaterial).color.copy(col);
        if (!options?.hideNametag) {
          drawNametagCanvas(tagCanvas, currentPeer, loadedAvatarImg);
          tagTex.needsUpdate = true;
        }
      }
      if (shirtChanged || tagChanged || extrasChanged) {
        const scol = new THREE.Color(
          next.equippedExtras?.topColor || next.shirtColor || next.avatarColor || "#38bdf8",
        );
        sleeveMat.color.copy(
          next.equippedExtras?.topKind === "regata"
            ? new THREE.Color(next.skinTone || "#f3c6a5")
            : scol,
        );
        collarMat.color.copy(scol).multiplyScalar(0.86);
        loadShirtImgIfNeeded(
          next.equippedExtras?.topImageUrl ?? next.shirtImageUrl ?? null,
          next.equippedExtras?.topColor || next.shirtColor || next.avatarColor || "#38bdf8",
          next.equippedExtras?.topDesign || next.shirtDesign || "gamepad",
        );
      }
      if (extrasChanged || bodyChanged) {
        populateEquippedExtras(next.equippedExtras, next);
        applyLayerIfSet();
      }
      if (pantsChanged) {
        applyPantsStyle(next.pantsStyle);
        loadPantsImgIfNeeded(
          next.pantsImageUrl ?? null,
          next.pantsColor || "#1e293b",
          next.pantsDesign || "none",
        );
      }
      if (bodyChanged) {
        skinMat.color.set(next.skinTone || "#f3c6a5");
        hairMat.color.set(next.hairColor || "#1c1917");
        applyGenderSilhouette(next.gender || "masculino");
        if (hairStyleChanged) {
          populateHairGroup(
            hairGroup,
            next.hairStyle || "curto",
            hairMat,
            new THREE.Color(next.avatarColor || "#38bdf8"),
            hairDisposables,
          );
          applyLayerIfSet();
        }
        if (speciesChanged) {
          populateCreatureFeatures(next.species);
          applyLayerIfSet();
        }
      }
      loadAvatarIfNeeded(next.avatarUrl);
      rebuildHeldItem(next.heldItem);
    },
    setSpeechBubble(text: string | null, durationMs = 7200) {
      const clean = (text ?? "").trim();
      if (!clean) {
        speechExpiresAt = 0;
        speechSprite.visible = false;
        return;
      }
      drawSpeechBubbleCanvas(speechCanvas, clean, currentPeer.avatarColor || "#38bdf8");
      speechTex.needsUpdate = true;
      speechMat.opacity = 1;
      speechSprite.visible = true;
      speechExpiresAt = performance.now() + durationMs;
    },
    setSpeaking(speaking: boolean) {
      isSpeakingNow = speaking;
      voiceRing.visible = speaking;
    },
    tick(dt: number, now: number) {
      const posDamp = 1 - Math.exp(-dt * 12);
      const prevX = root.position.x;
      const prevZ = root.position.z;
      root.position.lerp(targetPos, posDamp);
      const speed = Math.hypot(root.position.x - prevX, root.position.z - prevZ) / Math.max(dt, 0.001);

      currentYaw += shortestAngleDiff(currentYaw, targetYaw) * (1 - Math.exp(-dt * 14));
      bodyGroup.rotation.y = currentYaw;
      headGroup.rotation.x += (targetPitch - headGroup.rotation.x) * (1 - Math.exp(-dt * 12));

      const moveAmt = Math.min(1, speed * 0.55);
      const isHolding = Boolean(currentPeer.heldItem || currentPeer.activity);
      // Em Three.js, braço apontando pra -Y girado em +X vai PRA FRENTE (-Z, direção da caixinha)!
      const holdArmX = 1.18;
      const holdArmInward = 0.24;

      const isSeated = Boolean(currentPeer.seated);
      if (isSeated) {
        // Pose sentada confortável na poltrona do cinema olhando pro telão!
        leftLeg.rotation.x += (-1.45 - leftLeg.rotation.x) * posDamp;
        rightLeg.rotation.x += (-1.45 - rightLeg.rotation.x) * posDamp;
        leftArm.rotation.x += (-0.42 - leftArm.rotation.x) * posDamp;
        rightArm.rotation.x += (-0.42 - rightArm.rotation.x) * posDamp;
        bodyGroup.position.y += (-0.28 - bodyGroup.position.y) * posDamp;
      } else if (moveAmt > 0.04) {
        walkPhase += dt * (7.5 + moveAmt * 4.5);
        const swing = Math.sin(walkPhase) * 0.55 * moveAmt;
        leftLeg.rotation.x = swing;
        rightLeg.rotation.x = -swing;
        const targetLX = isHolding ? holdArmX + Math.sin(walkPhase) * 0.06 : -swing * 0.65;
        const targetRX = isHolding ? holdArmX - Math.sin(walkPhase) * 0.06 : swing * 0.65;
        leftArm.rotation.x += (targetLX - leftArm.rotation.x) * posDamp;
        rightArm.rotation.x += (targetRX - rightArm.rotation.x) * posDamp;
        bodyGroup.position.y = Math.abs(Math.sin(walkPhase)) * 0.03 * moveAmt;
      } else {
        leftLeg.rotation.x *= 1 - posDamp;
        rightLeg.rotation.x *= 1 - posDamp;
        const targetArm = isHolding ? holdArmX : 0;
        leftArm.rotation.x += (targetArm - leftArm.rotation.x) * posDamp;
        rightArm.rotation.x += (targetArm - rightArm.rotation.x) * posDamp;
        bodyGroup.position.y = Math.sin(now * 0.0024) * 0.011;
      }

      if (isSpeakingNow) {
        const pulse = 1 + Math.sin(now * 0.014) * 0.14;
        voiceRing.scale.set(pulse, pulse, 1);
        voiceRingMat.opacity = 0.65 + Math.sin(now * 0.014) * 0.25;
      }

      // Aproxima levemente as mãos pra dentro pra segurar as laterais da caixinha / figure!
      const targetLZ = isHolding ? holdArmInward : 0;
      const targetRZ = isHolding ? -holdArmInward : 0;
      leftArm.rotation.z += (targetLZ - leftArm.rotation.z) * posDamp;
      rightArm.rotation.z += (targetRZ - rightArm.rotation.z) * posDamp;

      if (!options?.hideNametag) {
        tagSprite.position.y = 1.76 + Math.sin(now * 0.003) * 0.018;
      }
      if (speechExpiresAt > 0) {
        const rem = speechExpiresAt - now;
        if (rem <= 0) {
          speechExpiresAt = 0;
          speechSprite.visible = false;
        } else {
          speechSprite.visible = true;
          speechSprite.position.y = speechBaseY + Math.sin(now * 0.0045) * 0.022;
          speechMat.opacity = rem < 900 ? Math.max(0, rem / 900) : 1;
        }
      }
      if (heldItemGroup.visible) {
        heldItemGroup.rotation.y = Math.sin(now * 0.002) * 0.16;
        heldItemGroup.position.y = 0.87 + Math.sin(now * 0.0035) * 0.01;
      }
    },
    dispose() {
      clearHeldItem();
      for (const d of hairDisposables) d.dispose();
      shirtTex.dispose();
      pantsTex.dispose();
      tagTex.dispose();
      tagMat.dispose();
      speechTex.dispose();
      speechMat.dispose();
      voiceRingMat.dispose();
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
