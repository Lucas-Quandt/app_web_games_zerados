import * as THREE from "three";
import type { ActionFigureItem, ActionFigurePart3D } from "./roomShelfStore";

function createPlaqueTexture(text: string, accentHex: string): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext("2d")!;

  ctx.fillStyle = "#161412";
  ctx.fillRect(0, 0, 512, 128);
  ctx.strokeStyle = accentHex || "#f59e0b";
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, 496, 112);

  // Parafusinhos metálicos nos cantos
  ctx.fillStyle = accentHex || "#f59e0b";
  for (const sx of [28, 484]) {
    ctx.beginPath();
    ctx.arc(sx, 64, 7, 0, Math.PI * 2);
    ctx.fill();
  }

  const label = (text || "FIGURE").toUpperCase().trim().slice(0, 20);
  let fz = 56;
  ctx.font = `900 ${fz}px "Segoe UI", system-ui, sans-serif`;
  while (ctx.measureText(label).width > 400 && fz > 24) {
    fz -= 2;
    ctx.font = `900 ${fz}px "Segoe UI", system-ui, sans-serif`;
  }
  ctx.fillStyle = "#fde68a";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, 256, 66);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function addCollectorBase(
  root: THREE.Group,
  figure: ActionFigureItem,
  disposables: Array<{ dispose: () => void }>,
): number {
  const baseH = 0.018;
  const baseR = 0.088;

  const baseGeo = new THREE.CylinderGeometry(baseR * 0.94, baseR, baseH, 32);
  const baseMat = new THREE.MeshStandardMaterial({
    color: figure.baseColor || "#141720",
    roughness: 0.32,
    metalness: 0.35,
  });
  const baseMesh = new THREE.Mesh(baseGeo, baseMat);
  baseMesh.position.y = baseH / 2;
  baseMesh.castShadow = true;
  baseMesh.receiveShadow = true;
  root.add(baseMesh);

  // Aro de destaque metálico/luminoso na base
  const ringGeo = new THREE.TorusGeometry(baseR * 0.95, 0.0032, 10, 36);
  ringGeo.rotateX(Math.PI / 2);
  const ringMat = new THREE.MeshStandardMaterial({
    color: figure.accentColor || "#f59e0b",
    emissive: new THREE.Color(figure.accentColor || "#f59e0b"),
    emissiveIntensity: 0.35,
    roughness: 0.25,
    metalness: 0.7,
  });
  const ringMesh = new THREE.Mesh(ringGeo, ringMat);
  ringMesh.position.y = baseH - 0.002;
  root.add(ringMesh);

  // Plaquinha frontal de colecionador
  const plaqueTex = createPlaqueTexture(figure.plaqueText || figure.name, figure.accentColor);
  const plaqueGeo = new THREE.BoxGeometry(0.086, 0.018, 0.005);
  const plaqueFrontMat = new THREE.MeshStandardMaterial({
    map: plaqueTex,
    roughness: 0.3,
    metalness: 0.45,
  });
  const plaqueSideMat = new THREE.MeshStandardMaterial({
    color: 0x1b1918,
    roughness: 0.4,
    metalness: 0.5,
  });
  const plaque = new THREE.Mesh(plaqueGeo, [
    plaqueSideMat,
    plaqueSideMat,
    plaqueSideMat,
    plaqueSideMat,
    plaqueFrontMat,
    plaqueSideMat,
  ]);
  plaque.position.set(0, baseH * 0.52, baseR - 0.002);
  plaque.rotation.x = -0.22;
  root.add(plaque);

  disposables.push(baseGeo, baseMat, ringGeo, ringMat, plaqueTex, plaqueGeo, plaqueFrontMat, plaqueSideMat);
  return baseH;
}

/**
 * Escultura 3D realista de colecionador do Agumon (Digimon) em PVC/resina acetinada,
 * com focinho T-Rex, olhos verdes expressivos com brilho, garras brancas afiadas,
 * cauda segmentada e base colecionável com plaquinha "AGUMON"!
 */
function buildAgumonSculpt(
  baseTopY: number,
  disposables: Array<{ dispose: () => void }>,
): THREE.Group {
  const g = new THREE.Group();
  g.position.y = baseTopY;

  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xf79b1e,
    roughness: 0.38,
    metalness: 0.05,
  });
  const skinDarkMat = new THREE.MeshStandardMaterial({
    color: 0xe07e0e,
    roughness: 0.42,
    metalness: 0.05,
  });
  const bellyMat = new THREE.MeshStandardMaterial({
    color: 0xffbc49,
    roughness: 0.42,
    metalness: 0.03,
  });
  const clawMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.18,
    metalness: 0.12,
  });
  const scleraMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.15,
    metalness: 0.05,
  });
  const irisMat = new THREE.MeshStandardMaterial({
    color: 0x16a34a,
    emissive: 0x0b5e28,
    emissiveIntensity: 0.32,
    roughness: 0.12,
    metalness: 0.1,
  });
  const pupilMat = new THREE.MeshStandardMaterial({
    color: 0x080a0d,
    roughness: 0.1,
  });
  const nostrilMat = new THREE.MeshStandardMaterial({
    color: 0x5c2a06,
    roughness: 0.7,
  });
  disposables.push(
    skinMat,
    skinDarkMat,
    bellyMat,
    clawMat,
    scleraMat,
    irisMat,
    pupilMat,
    nostrilMat,
  );

  const addMesh = (
    geo: THREE.BufferGeometry,
    mat: THREE.Material,
    pos: [number, number, number],
    scale: [number, number, number] = [1, 1, 1],
    rot: [number, number, number] = [0, 0, 0],
    parent: THREE.Object3D = g,
  ) => {
    disposables.push(geo);
    const m = new THREE.Mesh(geo, mat);
    m.position.set(pos[0], pos[1], pos[2]);
    m.scale.set(scale[0], scale[1], scale[2]);
    m.rotation.set(rot[0], rot[1], rot[2]);
    m.castShadow = true;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  };

  // --- PERNAS MUSCULOSAS E PÉS COM 3 GARRAS CADA ---
  for (const side of [-1, 1]) {
    // Coxa robusta inclinada
    addMesh(
      new THREE.SphereGeometry(0.032, 20, 16),
      skinMat,
      [side * 0.036, 0.068, -0.002],
      [0.88, 1.15, 1.05],
      [0.14, 0, side * -0.1],
    );
    // Canela / tornozelo
    addMesh(
      new THREE.CylinderGeometry(0.017, 0.02, 0.044, 16),
      skinMat,
      [side * 0.039, 0.034, 0.006],
      [1, 1, 1],
      [0.08, 0, 0],
    );
    // Pé firme na base
    addMesh(
      new THREE.SphereGeometry(0.025, 18, 14),
      skinMat,
      [side * 0.04, 0.014, 0.022],
      [1.08, 0.56, 1.38],
      [0, side * 0.14, 0],
    );
    // 3 garras brancas afiadas no pé
    for (const cIdx of [-1, 0, 1]) {
      addMesh(
        new THREE.ConeGeometry(0.0062, 0.022, 10),
        clawMat,
        [side * 0.04 + cIdx * 0.013, 0.01, 0.052 - Math.abs(cIdx) * 0.005],
        [1, 1, 1],
        [Math.PI / 2.25, 0, -cIdx * 0.16],
      );
    }
  }

  // --- TRONCO & BARRIGA DE DINOSSAURO ---
  addMesh(
    new THREE.SphereGeometry(0.054, 24, 20),
    skinMat,
    [0, 0.108, -0.004],
    [0.98, 1.18, 0.94],
    [0.1, 0, 0],
  );
  // Peito/barriga levemente mais clara
  addMesh(
    new THREE.SphereGeometry(0.044, 20, 16),
    bellyMat,
    [0, 0.102, 0.022],
    [0.88, 1.08, 0.72],
    [0.08, 0, 0],
  );
  // Pescoço curto musculoso
  addMesh(
    new THREE.CylinderGeometry(0.026, 0.032, 0.034, 18),
    skinMat,
    [0, 0.162, 0.008],
    [1, 1, 1],
    [0.16, 0, 0],
  );

  // --- CAUDA CÔNICA SEGMENTADA (silhueta clássica do Agumon!) ---
  addMesh(
    new THREE.SphereGeometry(0.032, 18, 14),
    skinMat,
    [0, 0.068, -0.048],
    [0.88, 0.85, 1.25],
    [-0.22, 0, 0],
  );
  addMesh(
    new THREE.SphereGeometry(0.024, 16, 12),
    skinMat,
    [0, 0.058, -0.082],
    [0.85, 0.82, 1.3],
    [-0.12, 0, 0],
  );
  addMesh(
    new THREE.ConeGeometry(0.019, 0.062, 16),
    skinDarkMat,
    [0, 0.056, -0.122],
    [0.92, 1, 0.92],
    [-Math.PI / 2 + 0.16, 0, 0],
  );

  // --- BRAÇOS FORTES EM POSE DE AÇÃO + 3 GARRAS LONGAS POR MÃO ---
  for (const side of [-1, 1]) {
    const arm = new THREE.Group();
    arm.position.set(side * 0.047, 0.138, 0.008);
    arm.rotation.set(-0.22, side * 0.16, side * -0.34);
    g.add(arm);

    // Ombro integrado
    addMesh(new THREE.SphereGeometry(0.017, 14, 12), skinMat, [0, 0, 0], [0.95, 1.05, 0.95], [0, 0, 0], arm);
    // Antebraço musculoso de dinossauro (mais comprido, estilo Agumon!)
    addMesh(
      new THREE.CapsuleGeometry(0.013, 0.036, 8, 14),
      skinMat,
      [side * 0.008, -0.025, 0.022],
      [1, 1, 1],
      [0.78, 0, side * -0.18],
      arm,
    );
    // Mão grande de Agumon
    addMesh(
      new THREE.SphereGeometry(0.0185, 16, 14),
      skinMat,
      [side * 0.013, -0.039, 0.044],
      [1.05, 0.85, 1.15],
      [0, 0, 0],
      arm,
    );
    // 3 garras brancas bem definidas e afiadas por mão
    for (const cIdx of [-1, 0, 1]) {
      addMesh(
        new THREE.ConeGeometry(0.0048, 0.024, 10),
        clawMat,
        [side * 0.013 + cIdx * 0.01, -0.041 + (cIdx === 0 ? 0.003 : 0), 0.064],
        [1, 1, 1],
        [Math.PI / 2.08, 0, -cIdx * 0.22],
        arm,
      );
    }
  }

  // --- CABEÇA ICÔNICA T-REX DO AGUMON (OLHOS VERDES BEM VISÍVEIS DE FRENTE E 3/4!) ---
  const head = new THREE.Group();
  head.position.set(0, 0.206, 0.015);
  head.rotation.set(0.05, 0.04, 0);
  g.add(head);

  // Crânio principal arredondado
  addMesh(
    new THREE.SphereGeometry(0.043, 24, 20),
    skinMat,
    [0, 0.008, -0.004],
    [1.02, 1.0, 1.04],
    [0, 0, 0],
    head,
  );
  // Focinho T-Rex mais alongado e levemente mais estreito pra deixar os olhos brilhando acima!
  addMesh(
    new THREE.SphereGeometry(0.033, 24, 18),
    skinMat,
    [0, -0.005, 0.038],
    [1.04, 0.68, 1.24],
    [0.05, 0, 0],
    head,
  );
  // Mandíbula inferior encaixada sob o focinho
  addMesh(
    new THREE.SphereGeometry(0.028, 20, 14),
    skinDarkMat,
    [0, -0.022, 0.032],
    [0.98, 0.44, 1.12],
    [0.04, 0, 0],
    head,
  );
  // 2 narinas discretas na ponta superior do focinho + presinhas laterais
  for (const side of [-1, 1]) {
    addMesh(
      new THREE.SphereGeometry(0.0034, 10, 8),
      nostrilMat,
      [side * 0.011, 0.007, 0.074],
      [0.85, 0.6, 0.45],
      [0, side * 0.25, 0],
      head,
    );
    addMesh(
      new THREE.ConeGeometry(0.0028, 0.0085, 8),
      clawMat,
      [side * 0.02, -0.017, 0.054],
      [1, 1, 1],
      [Math.PI, 0, 0],
      head,
    );
  }

  // OLHOS VERDE-ESMERALDA GRANDES, EXPRESSIVOS E VOLTADOS PRA FRENTE (+Z)!
  for (const side of [-1, 1]) {
    // Arcada supraorbital (acima dos olhos, dando o olhar corajoso e determinado do Agumon!)
    addMesh(
      new THREE.SphereGeometry(0.0155, 16, 12),
      skinMat,
      [side * 0.022, 0.036, 0.023],
      [1.05, 0.46, 1.05],
      [0.2, side * 0.22, side * 0.26],
      head,
    );
    // Esclera branca bem visível de frente
    addMesh(
      new THREE.SphereGeometry(0.0155, 20, 16),
      scleraMat,
      [side * 0.0235, 0.02, 0.027],
      [0.78, 1.08, 0.72],
      [0, side * 0.24, 0],
      head,
    );
    // Íris verde-esmeralda vibrante estilo anime Digimon!
    addMesh(
      new THREE.SphereGeometry(0.0115, 18, 14),
      irisMat,
      [side * 0.025, 0.0195, 0.0335],
      [0.72, 0.98, 0.55],
      [0, side * 0.24, 0],
      head,
    );
    // Pupila preta nítida
    addMesh(
      new THREE.SphereGeometry(0.0068, 14, 12),
      pupilMat,
      [side * 0.0258, 0.0195, 0.0372],
      [0.62, 0.92, 0.42],
      [0, side * 0.24, 0],
      head,
    );
    // Brilho especular duplo (catchlight de estatueta colecionável!)
    addMesh(
      new THREE.SphereGeometry(0.0032, 10, 8),
      scleraMat,
      [side * 0.023, 0.0245, 0.0392],
      [0.8, 0.85, 0.5],
      [0, 0, 0],
      head,
    );
  }

  return g;
}

/** Constrói qualquer Action Figure 3D personalizado a partir das peças esculpidas pela Gemini IA! */
function buildCustomPartsSculpt(
  parts: ActionFigurePart3D[],
  baseTopY: number,
  disposables: Array<{ dispose: () => void }>,
): THREE.Group {
  const g = new THREE.Group();
  g.position.y = baseTopY;
  const UNIT_H = 0.245;

  for (const part of parts) {
    const [sx, sy, sz] = part.s;
    let geo: THREE.BufferGeometry;
    switch (part.shape) {
      case "box":
        geo = new THREE.BoxGeometry(sx * UNIT_H, sy * UNIT_H, sz * UNIT_H);
        break;
      case "cylinder":
        geo = new THREE.CylinderGeometry(
          (sx * UNIT_H) / 2,
          (sz * UNIT_H) / 2,
          sy * UNIT_H,
          18,
        );
        break;
      case "cone":
        geo = new THREE.ConeGeometry((sx * UNIT_H) / 2, sy * UNIT_H, 16);
        break;
      case "torus":
        geo = new THREE.TorusGeometry((sx * UNIT_H) / 2, Math.max(0.003, (sy * UNIT_H) / 4), 10, 24);
        break;
      case "capsule": {
        const r = Math.max(0.004, (Math.min(sx, sz) * UNIT_H) / 2);
        const len = Math.max(0.004, sy * UNIT_H - r * 2);
        geo = new THREE.CapsuleGeometry(r, len, 8, 14);
        break;
      }
      case "sphere":
      default:
        geo = new THREE.SphereGeometry(0.5 * UNIT_H, 18, 14);
        geo.scale(sx, sy, sz);
        break;
    }

    const mat = new THREE.MeshStandardMaterial({
      color: part.color || "#f59e0b",
      roughness: part.roughness ?? 0.38,
      metalness: part.metalness ?? 0.12,
      emissive: part.emissive ? new THREE.Color(part.emissive) : new THREE.Color(0x000000),
      emissiveIntensity: part.emissive ? 0.65 : 0,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(part.p[0] * UNIT_H, part.p[1] * UNIT_H, part.p[2] * UNIT_H);
    if (part.r) {
      mesh.rotation.set(part.r[0], part.r[1], part.r[2]);
    }
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    g.add(mesh);
    disposables.push(geo, mat);
  }

  return g;
}

export function buildActionFigureGroup(
  figure: ActionFigureItem,
  disposables: Array<{ dispose: () => void }>,
): THREE.Group {
  const root = new THREE.Group();
  root.position.set(figure.x, figure.y, figure.z);
  root.rotation.y = figure.rotY;
  const sc = Math.max(0.55, Math.min(2.2, figure.scale || 1));
  root.scale.setScalar(sc);

  const baseTopY = addCollectorBase(root, figure, disposables);

  if (figure.preset === "agumon" || !figure.parts || figure.parts.length === 0) {
    root.add(buildAgumonSculpt(baseTopY, disposables));
  } else {
    root.add(buildCustomPartsSculpt(figure.parts, baseTopY, disposables));
  }

  // Marca todos os meshes filhos com o ID do action figure pra raycast / hover verde / drag!
  root.traverse((obj) => {
    obj.userData.actionFigureId = figure.id;
  });

  return root;
}
