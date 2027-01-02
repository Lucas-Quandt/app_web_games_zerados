// Corredor 3D + Quarto do Cinema 3D intimista vizinho ao Quarto!
// - Sai pela porta do quarto (Z = 6.20) para um corredor estiloso (Z = 6.20..8.45)
// - Porta dupla vizinha com letreiro neon "🎬 QUARTO DO CINEMA" abre para um lounge intimista (Z = 8.45..16.68)
// - Telão gigante (7.4m x 3.45m) a ~6.25m do sofazão pra enxergar a tela inteira com conforto!
// - Um sofazão grande, arredondado e bem fofinho com 6 lugares pra você e seus amigos sentarem juntos!

import * as THREE from "three";
import type { RoomWallId } from "./roomShelfStore";

export const CORRIDOR_START_Z = 6.2;
export const CORRIDOR_END_Z = 8.45;
export const CORRIDOR_MID_Z = (CORRIDOR_START_Z + CORRIDOR_END_Z) / 2;
export const CORRIDOR_NORTH_FACE_Z = CORRIDOR_START_Z + 0.04;
export const CORRIDOR_SOUTH_FACE_Z = CORRIDOR_END_Z - 0.06;
export const CINEMA_END_Z = 16.68;
export const CINEMA_DOOR_X = 0.0;
export const CINEMA_DOOR_HALF_W = 0.82;
export const CINEMA_SCREEN_W = 7.4;
export const CINEMA_SCREEN_H = 3.45;
export const CINEMA_SCREEN_Z = 16.45;

export interface CinemaSeatSpec {
  id: string;
  label: string;
  x: number;
  floorY: number;
  eyeY: number;
  z: number;
  yaw: number; // Math.PI -> olhando pra +Z (telão!)
}

export interface CinemaComplex3DHandle {
  root: THREE.Group;
  cinemaScreenMesh: THREE.Mesh;
  cinemaDoorHitMeshes: THREE.Mesh[];
  corridorWallMeshes: Array<{ wall: RoomWallId; mesh: THREE.Mesh }>;
  corridorFloorMesh: THREE.Mesh;
  cinemaFloorMesh: THREE.Mesh;
  corridorFloorMat: THREE.MeshStandardMaterial;
  cinemaFloorMat: THREE.MeshStandardMaterial;
  corridorSwitchHitMesh: THREE.Mesh;
  corridorSwitchHighlight: THREE.Mesh;
  cinemaSwitchHitMesh: THREE.Mesh;
  cinemaSwitchHighlight: THREE.Mesh;
  elevatorHitMesh: THREE.Mesh;
  elevatorPanelHitMesh: THREE.Mesh;
  corridorDoorbellHitMesh: THREE.Mesh;
  seatHitMeshes: THREE.Mesh[];
  seats: Map<string, CinemaSeatSpec>;
  setDoorOpenAmount: (open01: number) => void;
  setElevatorOpenAmount: (open01: number) => void;
  setElevatorDisplayText: (text: string) => void;
  setDimmed: (dimmed: boolean) => void;
  setCorridorLight: (brightnessPct: number, colorHex?: string) => void;
  setCinemaLight: (brightnessPct: number, colorHex?: string) => void;
  setZoneLightMultipliers: (corridorMult: number, cinemaMult: number, elevatorLightOn: boolean) => void;
  setScreenVideoElement: (videoEl: HTMLVideoElement | null) => void;
  setScreenStandby: (title: string, subtitle: string) => void;
  dispose: () => void;
}

function makeNeonSignTexture(text: string, accent: string, bg: string): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.roundRect(6, 6, 500, 116, 22);
  ctx.fill();
  ctx.strokeStyle = accent;
  ctx.lineWidth = 6;
  ctx.stroke();

  ctx.save();
  ctx.shadowColor = accent;
  ctx.shadowBlur = 18;
  ctx.fillStyle = "#ffffff";
  ctx.font = "900 42px 'Segoe UI Emoji', 'Segoe UI', system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, 256, 66);
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function drawCinemaStandbyCanvas(
  canvas: HTMLCanvasElement,
  title: string,
  subtitle: string,
) {
  canvas.width = 1280;
  canvas.height = 600;
  const ctx = canvas.getContext("2d")!;
  const grad = ctx.createRadialGradient(640, 270, 40, 640, 300, 680);
  grad.addColorStop(0, "#1d1438");
  grad.addColorStop(0.55, "#0e0c1d");
  grad.addColorStop(1, "#05050a");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1280, 600);

  // Moldura sutil dourada de cinema
  ctx.strokeStyle = "rgba(251, 191, 36, 0.35)";
  ctx.lineWidth = 4;
  ctx.strokeRect(28, 28, 1224, 544);

  ctx.fillStyle = "#fbbf24";
  ctx.font = "900 28px 'Segoe UI', system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("🎬 QUARTO DO CINEMA", 640, 195);

  ctx.fillStyle = "#ffffff";
  ctx.font = "900 54px 'Segoe UI', system-ui, sans-serif";
  ctx.fillText(title.slice(0, 34), 640, 290);

  ctx.fillStyle = "rgba(226, 232, 240, 0.8)";
  ctx.font = "600 26px 'Segoe UI', system-ui, sans-serif";
  ctx.fillText(subtitle.slice(0, 64), 640, 360);

  ctx.fillStyle = "rgba(56, 189, 248, 0.88)";
  ctx.font = "700 22px 'Segoe UI', system-ui, sans-serif";
  ctx.fillText(
    "Clique no telão pra colocar YouTube, vídeo MP4 ou transmitir sua tela (Netflix, Crunchyroll...)",
    640,
    455,
  );
}

export function buildCinemaComplex3D(
  floorY: number,
  roomHalfW: number,
  woodMatH: THREE.Material,
  woodMatV: THREE.Material,
  isMobile = false,
): CinemaComplex3DHandle {
  const root = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];
  const cinemaDoorHitMeshes: THREE.Mesh[] = [];
  const corridorWallMeshes: Array<{ wall: RoomWallId; mesh: THREE.Mesh }> = [];
  const seatHitMeshes: THREE.Mesh[] = [];
  const seats = new Map<string, CinemaSeatSpec>();
  const houseLights: THREE.PointLight[] = [];

  const roomW = roomHalfW * 2;
  const corridorLen = CORRIDOR_END_Z - CORRIDOR_START_Z;
  const corridorMidZ = (CORRIDOR_START_Z + CORRIDOR_END_Z) / 2;
  const corridorH = 3.2;

  const cinemaLen = CINEMA_END_Z - CORRIDOR_END_Z;
  const cinemaMidZ = (CORRIDOR_END_Z + CINEMA_END_Z) / 2;
  const cinemaH = 3.65;

  // Materiais compartilhados
  const corridorWallMat = new THREE.MeshStandardMaterial({
    color: 0x181526,
    roughness: 0.82,
    metalness: 0.05,
  });
  const corridorFloorMat = new THREE.MeshStandardMaterial({
    color: 0x2a1420,
    roughness: 0.94,
  });
  const cinemaWallMat = new THREE.MeshStandardMaterial({
    color: 0x110c17,
    roughness: 0.88,
    metalness: 0.04,
  });
  const cinemaFloorMat = new THREE.MeshStandardMaterial({
    color: 0x190d14,
    roughness: 0.96,
  });
  const ceilingMat = new THREE.MeshStandardMaterial({
    color: 0x0b0912,
    roughness: 0.92,
  });
  const cinemaCeilingMat = new THREE.MeshStandardMaterial({
    color: 0x0b0912,
    roughness: 0.92,
  });
  const velvetRedMat = new THREE.MeshStandardMaterial({
    color: 0x991b2b,
    roughness: 0.86,
    metalness: 0.04,
  });
  const velvetDarkMat = new THREE.MeshStandardMaterial({
    color: 0x5c0f1a,
    roughness: 0.9,
  });
  const darkMetalMat = new THREE.MeshStandardMaterial({
    color: 0x1a1c26,
    roughness: 0.42,
    metalness: 0.62,
  });
  const goldTrimMat = new THREE.MeshStandardMaterial({
    color: 0xe6bf68,
    roughness: 0.28,
    metalness: 0.82,
  });
  const aisleLedMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b });
  const stageMat = new THREE.MeshStandardMaterial({ color: 0x1c141a, roughness: 0.78 });
  disposables.push(
    corridorWallMat,
    corridorFloorMat,
    cinemaWallMat,
    cinemaFloorMat,
    ceilingMat,
    cinemaCeilingMat,
    velvetRedMat,
    velvetDarkMat,
    darkMetalMat,
    goldTrimMat,
    aisleLedMat,
    stageMat,
  );

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposables.push(g);
    return g;
  };

  /* ======================== 1. CORREDOR VIZINHO (Z: 6.20 .. 8.45) ======================== */
  const corrFloor = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(roomW, corridorLen)),
    corridorFloorMat,
  );
  corrFloor.rotation.x = -Math.PI / 2;
  corrFloor.position.set(0, floorY + 0.002, corridorMidZ);
  corrFloor.receiveShadow = true;
  root.add(corrFloor);

  const corrCeil = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(roomW, corridorLen)),
    ceilingMat,
  );
  corrCeil.rotation.x = Math.PI / 2;
  corrCeil.position.set(0, floorY + corridorH, corridorMidZ);
  corrCeil.userData.roomWall = "ceiling-corridor" satisfies RoomWallId;
  root.add(corrCeil);
  corridorWallMeshes.push({ wall: "ceiling-corridor", mesh: corrCeil });

  // Paredes laterais do corredor:
  // - Direita: parede inteira editável
  // - Esquerda: recortada ao redor do vão da porta do Elevador pra você poder ENTRAR na cabine 3D!
  {
    const rightMesh = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(corridorLen, corridorH)),
      corridorWallMat,
    );
    rightMesh.rotation.y = -Math.PI / 2;
    rightMesh.position.set(roomHalfW, floorY + corridorH / 2, corridorMidZ);
    rightMesh.userData.roomWall = "corridor-right" satisfies RoomWallId;
    root.add(rightMesh);
    corridorWallMeshes.push({ wall: "corridor-right", mesh: rightMesh });

    const bbR = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.04, 0.14, corridorLen)), woodMatH);
    bbR.position.set(roomHalfW - 0.02, floorY + 0.07, corridorMidZ);
    root.add(bbR);

    // Helper de UV proporcional para paredes recortadas (papel de parede 100% contínuo sem encolher sobre portas/elevador!)
    const remapPlaneUv = (
      geo: THREE.PlaneGeometry,
      uMin: number,
      uMax: number,
      vMin: number,
      vMax: number,
    ) => {
      const uv = geo.attributes.uv as THREE.BufferAttribute;
      for (let i = 0; i < uv.count; i++) {
        const u = uv.getX(i);
        const v = uv.getY(i);
        uv.setXY(i, uMin + u * (uMax - uMin), vMin + v * (vMax - vMin));
      }
      uv.needsUpdate = true;
      return geo;
    };

    // Parede esquerda recortada no vão do elevador (largura 1.44m × altura 2.26m) com UV contínua!
    const elevHalfW = 0.72;
    const elevH = 2.26;
    const sideSegLen = Math.max(0.15, (corridorLen - elevHalfW * 2) / 2);
    for (const sz of [-1, 1]) {
      const zCenter = corridorMidZ + sz * (elevHalfW + sideSegLen / 2);
      const z0 = zCenter - sideSegLen / 2;
      const z1 = zCenter + sideSegLen / 2;
      const uMin = (CORRIDOR_END_Z - z1) / corridorLen;
      const uMax = (CORRIDOR_END_Z - z0) / corridorLen;
      const seg = new THREE.Mesh(
        trackGeo(remapPlaneUv(new THREE.PlaneGeometry(sideSegLen, corridorH), uMin, uMax, 0, 1)),
        corridorWallMat,
      );
      seg.rotation.y = Math.PI / 2;
      seg.position.set(-roomHalfW, floorY + corridorH / 2, zCenter);
      seg.userData.roomWall = "corridor-left" satisfies RoomWallId;
      root.add(seg);
      corridorWallMeshes.push({ wall: "corridor-left", mesh: seg });
    }
    const topSegH = Math.max(0.2, corridorH - elevH);
    const elevU0 = (CORRIDOR_END_Z - (corridorMidZ + elevHalfW)) / corridorLen;
    const elevU1 = (CORRIDOR_END_Z - (corridorMidZ - elevHalfW)) / corridorLen;
    const topSeg = new THREE.Mesh(
      trackGeo(
        remapPlaneUv(
          new THREE.PlaneGeometry(elevHalfW * 2, topSegH),
          elevU0,
          elevU1,
          elevH / corridorH,
          1,
        ),
      ),
      corridorWallMat,
    );
    topSeg.rotation.y = Math.PI / 2;
    topSeg.position.set(-roomHalfW, floorY + elevH + topSegH / 2, corridorMidZ);
    topSeg.userData.roomWall = "corridor-left" satisfies RoomWallId;
    root.add(topSeg);
    corridorWallMeshes.push({ wall: "corridor-left", mesh: topSeg });
  }

  // Parede sólida do lado do corredor voltada para o Quarto (fecha completamente a vista, deixando só o vão da porta em X=2.55 com UV contínua!)
  const remapNorthUv = (
    geo: THREE.PlaneGeometry,
    x0: number,
    x1: number,
    y0: number,
    y1: number,
  ) => {
    const uMin = (x0 - -roomHalfW) / roomW;
    const uMax = (x1 - -roomHalfW) / roomW;
    const vMin = (y0 - floorY) / corridorH;
    const vMax = (y1 - floorY) / corridorH;
    const uv = geo.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, uMin + uv.getX(i) * (uMax - uMin), vMin + uv.getY(i) * (vMax - vMin));
    }
    uv.needsUpdate = true;
    return geo;
  };
  const bedDoorX = 2.55;
  const bedDoorHalfW = 0.47;
  const bedDoorH = 2.16;
  const bedLeftW = Math.max(0.2, bedDoorX - bedDoorHalfW - -roomHalfW);
  const bedRightW = Math.max(0.2, roomHalfW - (bedDoorX + bedDoorHalfW));
  const bedTopH = Math.max(0.2, corridorH - bedDoorH);

  const corrNorthLeft = new THREE.Mesh(
    trackGeo(
      remapNorthUv(
        new THREE.PlaneGeometry(bedLeftW, corridorH),
        -roomHalfW,
        bedDoorX - bedDoorHalfW,
        floorY,
        floorY + corridorH,
      ),
    ),
    corridorWallMat,
  );
  corrNorthLeft.position.set(-roomHalfW + bedLeftW / 2, floorY + corridorH / 2, CORRIDOR_NORTH_FACE_Z);
  corrNorthLeft.userData.roomWall = "corridor-north" satisfies RoomWallId;
  root.add(corrNorthLeft);
  corridorWallMeshes.push({ wall: "corridor-north", mesh: corrNorthLeft });

  const corrNorthRight = new THREE.Mesh(
    trackGeo(
      remapNorthUv(
        new THREE.PlaneGeometry(bedRightW, corridorH),
        bedDoorX + bedDoorHalfW,
        roomHalfW,
        floorY,
        floorY + corridorH,
      ),
    ),
    corridorWallMat,
  );
  corrNorthRight.position.set(
    bedDoorX + bedDoorHalfW + bedRightW / 2,
    floorY + corridorH / 2,
    CORRIDOR_NORTH_FACE_Z,
  );
  corrNorthRight.userData.roomWall = "corridor-north" satisfies RoomWallId;
  root.add(corrNorthRight);
  corridorWallMeshes.push({ wall: "corridor-north", mesh: corrNorthRight });

  const corrNorthTop = new THREE.Mesh(
    trackGeo(
      remapNorthUv(
        new THREE.PlaneGeometry(bedDoorHalfW * 2, bedTopH),
        bedDoorX - bedDoorHalfW,
        bedDoorX + bedDoorHalfW,
        floorY + bedDoorH,
        floorY + corridorH,
      ),
    ),
    corridorWallMat,
  );
  corrNorthTop.position.set(
    bedDoorX,
    floorY + bedDoorH + bedTopH / 2,
    CORRIDOR_NORTH_FACE_Z,
  );
  corrNorthTop.userData.roomWall = "corridor-north" satisfies RoomWallId;
  root.add(corrNorthTop);
  corridorWallMeshes.push({ wall: "corridor-north", mesh: corrNorthTop });

  // Rodapé do lado do corredor na parede do quarto (recortado na porta!)
  const bbCNL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(bedLeftW, 0.14, 0.04)), woodMatH);
  bbCNL.position.set(-roomHalfW + bedLeftW / 2, floorY + 0.07, CORRIDOR_NORTH_FACE_Z + 0.02);
  root.add(bbCNL);
  const bbCNR = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(bedRightW, 0.14, 0.04)), woodMatH);
  bbCNR.position.set(
    bedDoorX + bedDoorHalfW + bedRightW / 2,
    floorY + 0.07,
    CORRIDOR_NORTH_FACE_Z + 0.02,
  );
  root.add(bbCNR);

  // Lado do corredor voltado para a parede do quarto (com placa "MEU QUARTO" em cima da porta!)
  const bedroomSignTex = makeNeonSignTexture("🛏️ MEU QUARTO", "#38bdf8", "#0c1428");
  const bedroomSignMat = new THREE.MeshBasicMaterial({ map: bedroomSignTex });
  disposables.push(bedroomSignTex, bedroomSignMat);
  const bedroomSign = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.15, 0.28)), bedroomSignMat);
  bedroomSign.position.set(2.55, floorY + 2.52, CORRIDOR_NORTH_FACE_Z + 0.02);
  root.add(bedroomSign);

  // Helper para construir um interruptor 3D elegante na parede (Corredor e Cinema!)
  const buildWallLightSwitch = (
    x: number,
    y: number,
    z: number,
    rotY: number,
  ): { hitMesh: THREE.Mesh; highlight: THREE.Mesh } => {
    const swGrp = new THREE.Group();
    swGrp.position.set(x, y, z);
    swGrp.rotation.y = rotY;

    const plateMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.3, metalness: 0.12 });
    const rockerMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.25, metalness: 0.18 });
    const ledDotMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
    const hlMat = new THREE.MeshBasicMaterial({
      color: 0x34d399,
      transparent: true,
      opacity: 0.4,
      side: THREE.DoubleSide,
    });
    const plateGeo = trackGeo(new THREE.BoxGeometry(0.1, 0.15, 0.018));
    const rockerGeo = trackGeo(new THREE.BoxGeometry(0.044, 0.072, 0.024));
    const dotGeo = trackGeo(new THREE.SphereGeometry(0.006, 8, 8));
    const hlGeo = trackGeo(new THREE.PlaneGeometry(0.16, 0.21));
    const hitGeo = trackGeo(new THREE.BoxGeometry(0.24, 0.28, 0.1));
    const hitMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false });
    disposables.push(plateMat, rockerMat, ledDotMat, hlMat, hitMat);

    const plate = new THREE.Mesh(plateGeo, plateMat);
    swGrp.add(plate);
    const rocker = new THREE.Mesh(rockerGeo, rockerMat);
    rocker.position.set(0, 0, 0.008);
    rocker.rotation.x = -0.14;
    swGrp.add(rocker);
    const dot = new THREE.Mesh(dotGeo, ledDotMat);
    dot.position.set(0, -0.052, 0.012);
    swGrp.add(dot);

    const highlight = new THREE.Mesh(hlGeo, hlMat);
    highlight.position.set(0, 0, 0.016);
    highlight.visible = false;
    swGrp.add(highlight);

    const hitMesh = new THREE.Mesh(hitGeo, hitMat);
    hitMesh.position.set(0, 0, 0.02);
    swGrp.add(hitMesh);

    root.add(swGrp);
    return { hitMesh, highlight };
  };

  // INTERRUPTOR 3D DO CORREDOR (ao lado esquerdo da porta do quarto, voltado para o corredor!)
  const corridorSwitch = buildWallLightSwitch(
    bedDoorX - bedDoorHalfW - 0.24,
    floorY + 1.28,
    CORRIDOR_NORTH_FACE_Z + 0.012,
    0,
  );

  // CAMPAINHA 3D AO LADO DIREITO DA PORTA DO QUARTO (no corredor!)
  const bellGrp = new THREE.Group();
  bellGrp.position.set(bedDoorX + bedDoorHalfW + 0.2, floorY + 1.32, CORRIDOR_NORTH_FACE_Z + 0.015);
  root.add(bellGrp);
  const bellBackMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.35, metalness: 0.6 });
  const bellBtnMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24 });
  const bellHitMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false });
  disposables.push(bellBackMat, bellBtnMat, bellHitMat);
  const bellPlate = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.09, 0.14, 0.022)), bellBackMat);
  bellGrp.add(bellPlate);
  const bellBtn = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.024, 0.024, 0.018, 16)), bellBtnMat);
  bellBtn.rotation.x = Math.PI / 2;
  bellBtn.position.set(0, 0, 0.014);
  bellGrp.add(bellBtn);
  const corridorDoorbellHitMesh = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.24, 0.28, 0.12)),
    bellHitMat,
  );
  corridorDoorbellHitMesh.position.set(0, 0, 0.03);
  bellGrp.add(corridorDoorbellHitMesh);

  // ELEVADOR 3D COMPLETO E ENTRÁVEL NO FINAL DO CORREDOR (portas deslizantes + cabine interna + painel de amigos!)
  const elevGrp = new THREE.Group();
  elevGrp.position.set(-roomHalfW, floorY, corridorMidZ);
  elevGrp.rotation.y = Math.PI / 2;
  root.add(elevGrp);

  const elevSteelFrameMat = new THREE.MeshStandardMaterial({
    color: 0x3b4252,
    roughness: 0.34,
    metalness: 0.78,
  });
  const elevDoorMetalMat = new THREE.MeshStandardMaterial({
    color: 0x9aa4b2,
    roughness: 0.26,
    metalness: 0.86,
  });
  const elevCabinWallMat = new THREE.MeshStandardMaterial({
    color: 0x475569,
    roughness: 0.32,
    metalness: 0.72,
  });
  const elevCabinFloorMat = new THREE.MeshStandardMaterial({
    color: 0x181920,
    roughness: 0.42,
    metalness: 0.22,
  });
  const elevSeamMat = new THREE.MeshStandardMaterial({ color: 0x0b0d12, roughness: 0.8 });
  const elevBtnGlowMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24 });
  const elevPanelGlowMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
  const elevCeilGlowMat = new THREE.MeshBasicMaterial({ color: 0xfef3c7 });
  const elevHitMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false });
  disposables.push(
    elevSteelFrameMat,
    elevDoorMetalMat,
    elevCabinWallMat,
    elevCabinFloorMat,
    elevSeamMat,
    elevBtnGlowMat,
    elevPanelGlowMat,
    elevCeilGlowMat,
    elevHitMat,
  );

  const elevW = 1.44;
  const elevH = 2.26;
  const cabW = 1.88;
  const cabD = 1.85;
  const cabH = 2.38;

  // Batente / moldura metálica chanfrada do elevador
  const eFrameL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.11, elevH + 0.08, 0.1)), elevSteelFrameMat);
  eFrameL.position.set(-elevW / 2 - 0.055, (elevH + 0.08) / 2, 0.02);
  elevGrp.add(eFrameL);
  const eFrameR = eFrameL.clone();
  eFrameR.position.x = elevW / 2 + 0.055;
  elevGrp.add(eFrameR);
  const eFrameTop = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(elevW + 0.22, 0.14, 0.1)),
    elevSteelFrameMat,
  );
  eFrameTop.position.set(0, elevH + 0.07, 0.02);
  elevGrp.add(eFrameTop);

  // CABINE INTERNA 3D DO ELEVADOR (local Z negativo = para dentro atrás da parede esquerda do corredor!)
  const cabFloor = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(cabW, cabD)), elevCabinFloorMat);
  cabFloor.rotation.x = -Math.PI / 2;
  cabFloor.position.set(0, 0.004, -cabD / 2);
  elevGrp.add(cabFloor);

  const cabCeil = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(cabW, cabD)), elevSteelFrameMat);
  cabCeil.rotation.x = Math.PI / 2;
  cabCeil.position.set(0, cabH, -cabD / 2);
  elevGrp.add(cabCeil);

  const cabCeilLightPanel = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.1, 0.02, 1.0)),
    elevCeilGlowMat,
  );
  cabCeilLightPanel.position.set(0, cabH - 0.015, -cabD / 2);
  elevGrp.add(cabCeilLightPanel);

  const cabLight = new THREE.PointLight(0xfff1d6, 0, 2.35, 1.85);
  cabLight.position.set(0, cabH - 0.25, -cabD / 2);
  elevGrp.add(cabLight);

  // Parede fundo + laterais da cabine + corrimão metálico no fundo
  const cabBack = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(cabW, cabH)), elevCabinWallMat);
  cabBack.position.set(0, cabH / 2, -cabD);
  elevGrp.add(cabBack);
  for (const sx of [-1, 1]) {
    const cabSide = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(cabD, cabH)), elevCabinWallMat);
    cabSide.rotation.y = sx < 0 ? Math.PI / 2 : -Math.PI / 2;
    cabSide.position.set(sx * (cabW / 2), cabH / 2, -cabD / 2);
    elevGrp.add(cabSide);
  }
  const handrail = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.018, 0.018, cabW - 0.28, 12)),
    elevDoorMetalMat,
  );
  handrail.rotation.z = Math.PI / 2;
  handrail.position.set(0, 0.96, -cabD + 0.07);
  elevGrp.add(handrail);

  // Painel iluminado de botões/amigos dentro do elevador (na parede direita interna!)
  const innerPanel = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.035, 0.62, 0.34)),
    elevSteelFrameMat,
  );
  innerPanel.position.set(cabW / 2 - 0.02, 1.28, -0.46);
  elevGrp.add(innerPanel);
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 2; col++) {
      const dot = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.015, 8, 8)),
        row % 2 === 0 ? elevBtnGlowMat : elevPanelGlowMat,
      );
      dot.position.set(cabW / 2 - 0.04, 1.44 - row * 0.1, -0.54 + col * 0.14);
      elevGrp.add(dot);
    }
  }
  const elevatorPanelHitMesh = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.22, 0.8, 0.55)),
    elevHitMat,
  );
  elevatorPanelHitMesh.position.set(cabW / 2 - 0.08, 1.28, -0.46);
  elevGrp.add(elevatorPanelHitMesh);

  // Duas folhas de aço escovado DESLIZANTES que abrem de verdade pros lados!
  const elevDoorLeft = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(elevW / 2 - 0.004, elevH, 0.035)),
    elevDoorMetalMat,
  );
  elevDoorLeft.position.set(-elevW / 4, elevH / 2, 0.005);
  elevGrp.add(elevDoorLeft);

  const elevDoorRight = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(elevW / 2 - 0.004, elevH, 0.035)),
    elevDoorMetalMat,
  );
  elevDoorRight.position.set(elevW / 4, elevH / 2, 0.005);
  elevGrp.add(elevDoorRight);

  // Soleira metálica no chão
  const eSill = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(elevW + 0.18, 0.02, 0.14)), elevSteelFrameMat);
  eSill.position.set(0, 0.01, 0.02);
  elevGrp.add(eSill);

  // Visor digital dinâmico de andar acima da porta do elevador
  const elevDispCanvas = document.createElement("canvas");
  elevDispCanvas.width = 256;
  elevDispCanvas.height = 96;
  const drawElevDisplay = (txt: string) => {
    const edCtx = elevDispCanvas.getContext("2d")!;
    edCtx.fillStyle = "#080b10";
    edCtx.fillRect(0, 0, 256, 96);
    edCtx.strokeStyle = "#475569";
    edCtx.lineWidth = 6;
    edCtx.strokeRect(4, 4, 248, 88);
    edCtx.fillStyle = "#f59e0b";
    edCtx.shadowColor = "#f59e0b";
    edCtx.shadowBlur = 14;
    edCtx.font = "900 44px 'Consolas', monospace";
    edCtx.textAlign = "center";
    edCtx.textBaseline = "middle";
    edCtx.fillText(txt.slice(0, 10), 128, 50, 230);
  };
  drawElevDisplay("T  ▲");
  const elevDispTex = new THREE.CanvasTexture(elevDispCanvas);
  elevDispTex.colorSpace = THREE.SRGBColorSpace;
  const elevDispMat = new THREE.MeshBasicMaterial({ map: elevDispTex });
  disposables.push(elevDispTex, elevDispMat);
  const elevDisp = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.46, 0.17)), elevDispMat);
  elevDisp.position.set(0, elevH + 0.25, 0.025);
  elevGrp.add(elevDisp);

  // Botoeira externa de chamada do elevador (painel inox + botões iluminados subir/descer)
  const callPanel = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.11, 0.24, 0.022)), elevSteelFrameMat);
  callPanel.position.set(elevW / 2 + 0.22, 1.24, 0.014);
  elevGrp.add(callPanel);
  for (const by of [1.28, 1.2]) {
    const btnRing = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.02, 0.02, 0.012, 16)), elevBtnGlowMat);
    btnRing.rotation.x = Math.PI / 2;
    btnRing.position.set(elevW / 2 + 0.22, by, 0.024);
    elevGrp.add(btnRing);
  }

  const elevatorHitMesh = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(elevW + 0.35, elevH + 0.2, 0.16)),
    elevHitMat,
  );
  elevatorHitMesh.position.set(0, elevH / 2, 0.05);
  elevatorHitMesh.userData.elevatorDoor = true;
  elevGrp.add(elevatorHitMesh);

  // Parede divisória entre Corredor e Sala de Cinema (Z = CORRIDOR_END_Z) com vão de porta dupla no centro!
  const doorH = 2.26;
  const leftSecW = Math.max(0.2, CINEMA_DOOR_X - CINEMA_DOOR_HALF_W - -roomHalfW);
  const rightSecW = Math.max(0.2, roomHalfW - (CINEMA_DOOR_X + CINEMA_DOOR_HALF_W));
  const dividerMat = corridorWallMat;

  const divLeft = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(leftSecW, corridorH, 0.12)),
    dividerMat,
  );
  divLeft.position.set(-roomHalfW + leftSecW / 2, floorY + corridorH / 2, CORRIDOR_END_Z);
  divLeft.userData.roomWall = "corridor-south" satisfies RoomWallId;
  root.add(divLeft);
  corridorWallMeshes.push({ wall: "corridor-south", mesh: divLeft });

  const divRight = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(rightSecW, corridorH, 0.12)),
    dividerMat,
  );
  divRight.position.set(roomHalfW - rightSecW / 2, floorY + corridorH / 2, CORRIDOR_END_Z);
  divRight.userData.roomWall = "corridor-south" satisfies RoomWallId;
  root.add(divRight);
  corridorWallMeshes.push({ wall: "corridor-south", mesh: divRight });

  const topHeaderH = Math.max(0.2, corridorH - doorH);
  const divTop = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(CINEMA_DOOR_HALF_W * 2, topHeaderH, 0.12)),
    dividerMat,
  );
  divTop.position.set(CINEMA_DOOR_X, floorY + doorH + topHeaderH / 2, CORRIDOR_END_Z);
  divTop.userData.roomWall = "corridor-south" satisfies RoomWallId;
  root.add(divTop);
  corridorWallMeshes.push({ wall: "corridor-south", mesh: divTop });

  // Letreiro Neon "🎬 QUARTO DO CINEMA" no corredor em cima da porta dupla!
  const cinemaSignTex = makeNeonSignTexture("🎬 QUARTO DO CINEMA", "#f43f5e", "#1a0914");
  const cinemaSignMat = new THREE.MeshBasicMaterial({ map: cinemaSignTex });
  disposables.push(cinemaSignTex, cinemaSignMat);
  const cinemaSign = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.75, 0.42)), cinemaSignMat);
  cinemaSign.rotation.y = Math.PI;
  cinemaSign.position.set(CINEMA_DOOR_X, floorY + 2.66, CORRIDOR_END_Z - 0.08);
  root.add(cinemaSign);

  // Batente dourado + Portas duplas articuladas do Cinema!
  const jambL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, doorH, 0.18)), woodMatV);
  jambL.position.set(CINEMA_DOOR_X - CINEMA_DOOR_HALF_W, floorY + doorH / 2, CORRIDOR_END_Z);
  root.add(jambL);
  const jambR = jambL.clone();
  jambR.position.x = CINEMA_DOOR_X + CINEMA_DOOR_HALF_W;
  root.add(jambR);
  const jambTop = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(CINEMA_DOOR_HALF_W * 2 + 0.12, 0.08, 0.18)),
    woodMatH,
  );
  jambTop.position.set(CINEMA_DOOR_X, floorY + doorH, CORRIDOR_END_Z);
  root.add(jambTop);

  const leafW = CINEMA_DOOR_HALF_W - 0.04;
  const cinemaDoorLeftPivot = new THREE.Group();
  cinemaDoorLeftPivot.position.set(CINEMA_DOOR_X - CINEMA_DOOR_HALF_W + 0.03, floorY, CORRIDOR_END_Z);
  root.add(cinemaDoorLeftPivot);

  const cinemaDoorRightPivot = new THREE.Group();
  cinemaDoorRightPivot.position.set(CINEMA_DOOR_X + CINEMA_DOOR_HALF_W - 0.03, floorY, CORRIDOR_END_Z);
  root.add(cinemaDoorRightPivot);

  const buildCinemaDoorLeaf = (side: -1 | 1, pivot: THREE.Group) => {
    const leaf = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(leafW, doorH - 0.04, 0.055)),
      velvetDarkMat,
    );
    leaf.position.set(side < 0 ? leafW / 2 : -leafW / 2, (doorH - 0.04) / 2, 0);
    leaf.userData.cinemaDoor = true;
    pivot.add(leaf);
    cinemaDoorHitMeshes.push(leaf);

    // Moldura dourada + puxador nas duas faces
    const trim = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(leafW - 0.14, doorH - 0.34, 0.068)),
      goldTrimMat,
    );
    trim.position.copy(leaf.position);
    trim.userData.cinemaDoor = true;
    pivot.add(trim);
    const innerPanel = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(leafW - 0.18, doorH - 0.38, 0.072)),
      velvetRedMat,
    );
    innerPanel.position.copy(leaf.position);
    innerPanel.userData.cinemaDoor = true;
    pivot.add(innerPanel);

    const handleX = side < 0 ? leafW - 0.1 : -(leafW - 0.1);
    for (const sz of [-0.045, 0.045]) {
      const h = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.012, 0.24, 4, 8)), goldTrimMat);
      h.position.set(handleX, 1.05, sz);
      h.userData.cinemaDoor = true;
      pivot.add(h);
    }
  };
  buildCinemaDoorLeaf(-1, cinemaDoorLeftPivot);
  buildCinemaDoorLeaf(1, cinemaDoorRightPivot);

  // Luzes independentes do corredor (distância contida pra NUNCA vazar pro quarto ou cinema!)
  const corridorLights: THREE.PointLight[] = [];
  const corrLight1 = new THREE.PointLight(0xffcf88, 1.65, 4.4, 1.65);
  corrLight1.position.set(1.6, floorY + 2.75, corridorMidZ);
  root.add(corrLight1);
  corridorLights.push(corrLight1);
  if (!isMobile) {
    const corrLight2 = new THREE.PointLight(0xffcf88, 1.35, 4.2, 1.65);
    corrLight2.position.set(-2.3, floorY + 2.75, corridorMidZ);
    root.add(corrLight2);
    corridorLights.push(corrLight2);
  }

  // INTERRUPTOR 3D DA SALA DE CINEMA (dentro do cinema, ao lado da porta dupla!)
  const cinemaSwitch = buildWallLightSwitch(
    CINEMA_DOOR_X - CINEMA_DOOR_HALF_W - 0.28,
    floorY + 1.28,
    CORRIDOR_END_Z + 0.075,
    0,
  );

  /* ======================== 2. QUARTO DO CINEMA INTIMISTA (Z: 8.45 .. 14.35) ======================== */
  const cinFloor = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(roomW, cinemaLen)),
    cinemaFloorMat,
  );
  cinFloor.rotation.x = -Math.PI / 2;
  cinFloor.position.set(0, floorY + 0.002, cinemaMidZ);
  cinFloor.receiveShadow = true;
  root.add(cinFloor);

  const cinCeil = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(roomW, cinemaLen)),
    cinemaCeilingMat,
  );
  cinCeil.rotation.x = Math.PI / 2;
  cinCeil.position.set(0, floorY + cinemaH, cinemaMidZ);
  cinCeil.userData.roomWall = "ceiling-cinema" satisfies RoomWallId;
  root.add(cinCeil);
  corridorWallMeshes.push({ wall: "ceiling-cinema", mesh: cinCeil });

  // Paredes limpas e intimistas do Quarto do Cinema (sem painéis/arandelas de teatro — todas editáveis!)
  for (const sx of [-1, 1]) {
    const cWallId: RoomWallId = sx < 0 ? "cinema-left" : "cinema-right";
    const sw = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(cinemaLen, cinemaH)),
      cinemaWallMat,
    );
    sw.rotation.y = sx < 0 ? Math.PI / 2 : -Math.PI / 2;
    sw.position.set(sx * roomHalfW, floorY + cinemaH / 2, cinemaMidZ);
    sw.userData.roomWall = cWallId;
    root.add(sw);
    corridorWallMeshes.push({ wall: cWallId, mesh: sw });

    // Rodapé de madeira acolhedor nas laterais
    const bb = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.04, 0.14, cinemaLen)), woodMatH);
    bb.position.set(sx * (roomHalfW - 0.02), floorY + 0.07, cinemaMidZ);
    root.add(bb);
  }

  // Face interna da parede da entrada do Quarto do Cinema (editável como "cinema-front"!)
  const cinFrontL = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(leftSecW, cinemaH)),
    cinemaWallMat,
  );
  cinFrontL.position.set(-roomHalfW + leftSecW / 2, floorY + cinemaH / 2, CORRIDOR_END_Z + 0.065);
  cinFrontL.userData.roomWall = "cinema-front" satisfies RoomWallId;
  root.add(cinFrontL);
  corridorWallMeshes.push({ wall: "cinema-front", mesh: cinFrontL });

  const cinFrontR = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(rightSecW, cinemaH)),
    cinemaWallMat,
  );
  cinFrontR.position.set(roomHalfW - rightSecW / 2, floorY + cinemaH / 2, CORRIDOR_END_Z + 0.065);
  cinFrontR.userData.roomWall = "cinema-front" satisfies RoomWallId;
  root.add(cinFrontR);
  corridorWallMeshes.push({ wall: "cinema-front", mesh: cinFrontR });

  const backWall = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(roomW, cinemaH)),
    cinemaWallMat,
  );
  backWall.rotation.y = Math.PI;
  backWall.position.set(0, floorY + cinemaH / 2, CINEMA_END_Z);
  backWall.userData.roomWall = "cinema-back" satisfies RoomWallId;
  root.add(backWall);
  corridorWallMeshes.push({ wall: "cinema-back", mesh: backWall });

  // Rack baixo aconchegante de madeira escura abaixo do telão (estilo home-theater intimista!)
  const mediaRack = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(6.4, 0.24, 0.56)),
    woodMatH,
  );
  mediaRack.position.set(0, floorY + 0.14, CINEMA_END_Z - 0.34);
  mediaRack.receiveShadow = true;
  root.add(mediaRack);

  // TELÃO GIGANTE (mesmo tamanho 7.4m x 3.45m, voltado para -Z!)
  const screenFrame = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(CINEMA_SCREEN_W + 0.22, CINEMA_SCREEN_H + 0.2, 0.1)),
    darkMetalMat,
  );
  screenFrame.position.set(0, floorY + 2.02, CINEMA_SCREEN_Z + 0.06);
  screenFrame.userData.cinemaScreen = true;
  root.add(screenFrame);

  const standbyCanvas = document.createElement("canvas");
  drawCinemaStandbyCanvas(
    standbyCanvas,
    "Pronto pra sessão!",
    "Sente no sofazão fofinho e dê o play com seus amigos",
  );
  const standbyTex = new THREE.CanvasTexture(standbyCanvas);
  standbyTex.colorSpace = THREE.SRGBColorSpace;
  disposables.push(standbyTex);

  const screenMat = new THREE.MeshStandardMaterial({
    map: standbyTex,
    emissive: new THREE.Color(0xffffff),
    emissiveMap: standbyTex,
    emissiveIntensity: 0.88,
    roughness: 0.28,
    metalness: 0.04,
  });
  disposables.push(screenMat);

  const cinemaScreenMesh = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(CINEMA_SCREEN_W, CINEMA_SCREEN_H)),
    screenMat,
  );
  cinemaScreenMesh.rotation.y = Math.PI; // voltado para -Z (sofá!)
  cinemaScreenMesh.position.set(0, floorY + 2.02, CINEMA_SCREEN_Z);
  cinemaScreenMesh.userData.cinemaScreen = true;
  root.add(cinemaScreenMesh);

  // Luz suave projetada pelo telão no sofazão (distância contida dentro do Quarto do Cinema!)
  const screenGlowLight = new THREE.PointLight(0x88b8ff, 1.15, 6.8, 1.55);
  screenGlowLight.position.set(0, floorY + 2.05, CINEMA_SCREEN_Z - 1.2);
  root.add(screenGlowLight);

  // Luzes de teto intimistas do Quarto do Cinema (distância contida pra nunca vazar pro corredor!)
  const housePos = isMobile
    ? [[0, 12.6]]
    : [
        [-2.0, 11.4],
        [2.0, 11.4],
        [0, 14.2],
      ];
  for (const [lx, lz] of housePos) {
    const hl = new THREE.PointLight(0xffe1b5, isMobile ? 1.85 : 1.35, 5.4, 1.6);
    hl.position.set(lx!, floorY + cinemaH - 0.25, lz!);
    root.add(hl);
    houseLights.push(hl);
  }

  /* ======================== 3. SOFAZÃO GRANDE FOFINHO E ARREDONDADO (6 LUGARES!) ======================== */
  const makePlushGeo = (w: number, h: number, d: number, puff = 0.28): THREE.BufferGeometry => {
    const g = new THREE.BoxGeometry(w, h, d, 16, 8, 12);
    const p = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i);
      const y = p.getY(i);
      const z = p.getZ(i);
      const nx = x / (w / 2);
      const ny = y / (h / 2);
      const nz = z / (d / 2);
      const crown = Math.cos(nx * Math.PI * 0.45) * Math.cos(nz * Math.PI * 0.45);
      const round = 1 - Math.pow(Math.min(1, nx * nx + nz * nz), 2.2) * 0.14;
      const taper = 1 - Math.pow(Math.abs(ny), 2.4) * 0.1;
      p.setXYZ(i, x * round * taper, y * (0.82 + crown * puff), z * round * taper);
    }
    g.computeVertexNormals();
    return trackGeo(g);
  };

  // Tapete macio acolhedor sob o sofazão
  const loungeRugMat = new THREE.MeshStandardMaterial({ color: 0x262234, roughness: 0.96 });
  disposables.push(loungeRugMat);
  const sofaZ = 10.05;
  const loungeRug = new THREE.Mesh(makePlushGeo(6.4, 0.035, 3.6, 0.12), loungeRugMat);
  loungeRug.position.set(0, floorY + 0.018, sofaZ + 1.15);
  loungeRug.receiveShadow = true;
  root.add(loungeRug);
  const sofaMainMat = new THREE.MeshStandardMaterial({ color: 0x474f63, roughness: 0.94, metalness: 0.0 });
  const sofaCushionMat = new THREE.MeshStandardMaterial({ color: 0x58627a, roughness: 0.94, metalness: 0.0 });
  const sofaBaseWoodMat = new THREE.MeshStandardMaterial({ color: 0x261912, roughness: 0.55 });
  disposables.push(sofaMainMat, sofaCushionMat, sofaBaseWoodMat);

  const sofaGroup = new THREE.Group();
  sofaGroup.position.set(0, floorY, sofaZ);
  root.add(sofaGroup);

  // Base arredondada de madeira escura + estrutura fofinha inferior
  const sofaDeck = new THREE.Mesh(makePlushGeo(5.6, 0.22, 1.38, 0.16), sofaBaseWoodMat);
  sofaDeck.position.set(0, 0.13, 0);
  sofaDeck.receiveShadow = true;
  sofaGroup.add(sofaDeck);

  // 4 almofadões gigantes e bem fofinhos de assento (lado a lado, nada quadrados!)
  const seatCushionGeo = makePlushGeo(1.26, 0.28, 1.2, 0.34);
  for (let i = 0; i < 4; i++) {
    const cx = -1.89 + i * 1.26;
    const sc = new THREE.Mesh(seatCushionGeo, sofaCushionMat);
    sc.position.set(cx, 0.34, 0.08);
    sc.castShadow = !isMobile;
    sc.receiveShadow = true;
    sofaGroup.add(sc);
  }

  // Encosto principal fofinho arredondado + 4 almofadões grandes nas costas!
  const sofaBackFrame = new THREE.Mesh(makePlushGeo(5.55, 0.68, 0.34, 0.24), sofaMainMat);
  sofaBackFrame.position.set(0, 0.58, -0.52);
  sofaBackFrame.castShadow = !isMobile;
  sofaGroup.add(sofaBackFrame);

  const backCushionGeo = makePlushGeo(1.24, 0.56, 0.28, 0.38);
  for (let i = 0; i < 4; i++) {
    const cx = -1.89 + i * 1.26;
    const bc = new THREE.Mesh(backCushionGeo, sofaCushionMat);
    bc.position.set(cx, 0.68, -0.34);
    bc.rotation.x = -0.14;
    bc.castShadow = !isMobile;
    bc.receiveShadow = true;
    sofaGroup.add(bc);
  }

  // 2 braços largos, gordinhos e arredondados nas pontas do sofazão (estilo cloud sofa!)
  const armPuffGeo = makePlushGeo(0.42, 0.54, 1.34, 0.32);
  for (const sx of [-1, 1]) {
    const arm = new THREE.Mesh(armPuffGeo, sofaMainMat);
    arm.position.set(sx * 2.66, 0.44, 0.0);
    arm.castShadow = !isMobile;
    arm.receiveShadow = true;
    sofaGroup.add(arm);
  }

  // 6 almofadinhas coloridas fofinhas jogadas no sofazão (dá clima super caseiro e acolhedor!)
  const pillowColors = [0x38bdf8, 0xfbbf24, 0xf472b6, 0xa78bfa, 0x34d399, 0xfb923c];
  const throwGeo = makePlushGeo(0.42, 0.38, 0.16, 0.42);
  pillowColors.forEach((colHex, idx) => {
    const pMat = new THREE.MeshStandardMaterial({ color: colHex, roughness: 0.92 });
    disposables.push(pMat);
    const pil = new THREE.Mesh(throwGeo, pMat);
    const px = -2.2 + idx * 0.88;
    pil.position.set(px, 0.64, -0.14 + (idx % 2) * 0.05);
    pil.rotation.set(-0.26, (idx % 2 === 0 ? 1 : -1) * 0.2, (idx % 2 === 0 ? 1 : -1) * 0.1);
    pil.castShadow = !isMobile;
    sofaGroup.add(pil);
  });

  // 6 lugares clicáveis ao longo do sofazão grande pra sentar lado a lado com os amigos!
  const sofaSeatXs = [-2.05, -1.23, -0.41, 0.41, 1.23, 2.05];
  const seatHitGeo = trackGeo(new THREE.BoxGeometry(0.82, 0.95, 1.25));
  const seatHitMat = new THREE.MeshBasicMaterial({ visible: false });
  disposables.push(seatHitMat);

  sofaSeatXs.forEach((sx, idx) => {
    const seatId = `Sofa${idx + 1}`;
    const hitMesh = new THREE.Mesh(seatHitGeo, seatHitMat);
    hitMesh.position.set(sx, floorY + 0.55, sofaZ + 0.08);
    hitMesh.userData.cinemaSeatId = seatId;
    root.add(hitMesh);
    seatHitMeshes.push(hitMesh);

    const seatZ = sofaZ + 0.14;
    const distToScreen = CINEMA_SCREEN_Z - seatZ;
    // Aponta suavemente pro centro do telão mesmo nos lugares das pontas, mantendo a tela 100% enquadrada!
    const aimYaw = Math.PI - Math.atan2(sx * 0.72, distToScreen);
    seats.set(seatId, {
      id: seatId,
      label: `Sofá · Lugar ${idx + 1}`,
      x: sx,
      floorY,
      eyeY: floorY + 1.24,
      z: seatZ,
      yaw: aimYaw,
    });
  });

  let activeVideoTex: THREE.VideoTexture | null = null;
  let cinemaDimmedState = false;
  let cinemaBasePct = 60;
  let cinemaColorHex = "#ffe1b5";
  let corridorBasePct = 68;
  let corridorColorHex = "#ffcf88";
  let corridorZoneMult = 0;
  let cinemaZoneMult = 0;
  let elevatorCabLightOn = false;

  const applyCorridorLightNow = () => {
    const t = Math.max(0, Math.min(100, corridorBasePct)) / 100;
    const col = new THREE.Color(corridorColorHex || "#ffcf88");
    corridorLights.forEach((l, idx) => {
      l.intensity = t * (idx === 0 ? 2.4 : 2.0) * corridorZoneMult;
      l.color.copy(col);
    });
    cabLight.intensity = elevatorCabLightOn ? 1.35 : 0;
  };

  const applyCinemaLightNow = () => {
    const t = Math.max(0, Math.min(100, cinemaBasePct)) / 100;
    const dimMult = cinemaDimmedState ? 0.22 : 1.0;
    const baseMax = isMobile ? 2.6 : 2.15;
    const intensity = t * baseMax * dimMult * cinemaZoneMult;
    const col = new THREE.Color(cinemaColorHex || "#ffe1b5");
    for (const l of houseLights) {
      l.intensity = intensity;
      l.color.copy(col);
    }
    const screenGlow = activeVideoTex || cinemaDimmedState ? 0.65 + t * 0.85 : t * 0.95;
    screenGlowLight.intensity = screenGlow * cinemaZoneMult;
  };

  return {
    root,
    cinemaScreenMesh,
    cinemaDoorHitMeshes,
    corridorWallMeshes,
    corridorFloorMesh: corrFloor,
    cinemaFloorMesh: cinFloor,
    corridorFloorMat,
    cinemaFloorMat,
    corridorSwitchHitMesh: corridorSwitch.hitMesh,
    corridorSwitchHighlight: corridorSwitch.highlight,
    cinemaSwitchHitMesh: cinemaSwitch.hitMesh,
    cinemaSwitchHighlight: cinemaSwitch.highlight,
    elevatorHitMesh,
    elevatorPanelHitMesh,
    corridorDoorbellHitMesh,
    seatHitMeshes,
    seats,
    setDoorOpenAmount(open01: number) {
      const a = Math.max(0, Math.min(1, open01)) * (Math.PI * 0.46);
      cinemaDoorLeftPivot.rotation.y = -a;
      cinemaDoorRightPivot.rotation.y = a;
    },
    setElevatorOpenAmount(open01: number) {
      const t = Math.max(0, Math.min(1, open01));
      const slide = t * (elevW * 0.48);
      elevDoorLeft.position.x = -elevW / 4 - slide;
      elevDoorRight.position.x = elevW / 4 + slide;
      elevatorHitMesh.visible = t < 0.35;
    },
    setElevatorDisplayText(text: string) {
      drawElevDisplay(text);
      elevDispTex.needsUpdate = true;
    },
    setDimmed(dimmed: boolean) {
      cinemaDimmedState = dimmed;
      applyCinemaLightNow();
    },
    setCorridorLight(brightnessPct: number, colorHex?: string) {
      corridorBasePct = brightnessPct;
      if (colorHex) corridorColorHex = colorHex;
      applyCorridorLightNow();
    },
    setCinemaLight(brightnessPct: number, colorHex?: string) {
      cinemaBasePct = brightnessPct;
      if (colorHex) cinemaColorHex = colorHex;
      applyCinemaLightNow();
    },
    setZoneLightMultipliers(corrMult: number, cinMult: number, elevLightOn: boolean) {
      corridorZoneMult = corrMult;
      cinemaZoneMult = cinMult;
      elevatorCabLightOn = elevLightOn;
      applyCorridorLightNow();
      applyCinemaLightNow();
    },
    setScreenVideoElement(videoEl: HTMLVideoElement | null) {
      if (activeVideoTex) {
        activeVideoTex.dispose();
        activeVideoTex = null;
      }
      if (videoEl) {
        const vt = new THREE.VideoTexture(videoEl);
        vt.colorSpace = THREE.SRGBColorSpace;
        vt.minFilter = THREE.LinearFilter;
        vt.magFilter = THREE.LinearFilter;
        activeVideoTex = vt;
        screenMat.map = vt;
        screenMat.emissiveMap = vt;
        screenMat.emissiveIntensity = 0.96;
        screenMat.needsUpdate = true;
      } else {
        screenMat.map = standbyTex;
        screenMat.emissiveMap = standbyTex;
        screenMat.emissiveIntensity = 0.88;
        screenMat.needsUpdate = true;
      }
    },
    setScreenStandby(title: string, subtitle: string) {
      drawCinemaStandbyCanvas(standbyCanvas, title, subtitle);
      standbyTex.needsUpdate = true;
    },
    dispose() {
      if (activeVideoTex) activeVideoTex.dispose();
      for (const d of disposables) d.dispose();
    },
  };
}
