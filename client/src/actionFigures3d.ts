import * as THREE from "three";
import agumonSourceImg from "./assets/action-figure-fixed.png";
import { buildGiftBox3D } from "./roomFurniture3d";
import type { ActionFigureItem } from "./roomShelfStore";

/**
 * Remove fundo sólido (branco, preto ou cor uniforme nas bordas) via flood-fill,
 * alinha os pés exatamente na base inferior do canvas (pra encostar firme no pedestal!)
 * e devolve um canvas transparente em alta definição (512×512) pronto pra extrusão 3D!
 */
export function createAlignedCutoutCanvas(
  img: HTMLImageElement,
  targetSize = 1024,
): { canvas: HTMLCanvasElement; aspect: number } {
  const workMax = 384;
  const srcW = Math.max(1, img.naturalWidth || img.width);
  const srcH = Math.max(1, img.naturalHeight || img.height);
  const sc = Math.min(1, workMax / Math.max(srcW, srcH));
  const w = Math.max(24, Math.round(srcW * sc));
  const h = Math.max(24, Math.round(srcH * sc));

  const work = document.createElement("canvas");
  work.width = w;
  work.height = h;
  const wctx = work.getContext("2d", { willReadFrequently: true })!;
  wctx.clearRect(0, 0, w, h);
  wctx.drawImage(img, 0, 0, w, h);

  const imgData = wctx.getImageData(0, 0, w, h);
  const data = imgData.data;

  // Verifica transparência ou cor uniforme nas bordas
  let borderTrans = 0;
  let borderTotal = 0;
  let bgR = 0;
  let bgG = 0;
  let bgB = 0;
  let bgCount = 0;

  const sampleBorder = (x: number, y: number) => {
    const idx = (y * w + x) * 4;
    borderTotal++;
    if ((data[idx + 3] ?? 255) < 180) {
      borderTrans++;
    } else {
      bgR += data[idx] ?? 0;
      bgG += data[idx + 1] ?? 0;
      bgB += data[idx + 2] ?? 0;
      bgCount++;
    }
  };

  for (let x = 0; x < w; x++) {
    sampleBorder(x, 0);
    sampleBorder(x, h - 1);
  }
  for (let y = 1; y < h - 1; y++) {
    sampleBorder(0, y);
    sampleBorder(w - 1, y);
  }

  const alreadyTransparent = borderTrans / Math.max(1, borderTotal) > 0.25;
  if (!alreadyTransparent && bgCount > 0) {
    const avgR = bgR / bgCount;
    const avgG = bgG / bgCount;
    const avgB = bgB / bgCount;
    let uniform = 0;
    const checkU = (x: number, y: number) => {
      const idx = (y * w + x) * 4;
      const d =
        Math.abs((data[idx] ?? 0) - avgR) +
        Math.abs((data[idx + 1] ?? 0) - avgG) +
        Math.abs((data[idx + 2] ?? 0) - avgB);
      if (d < 95) uniform++;
    };
    for (let x = 0; x < w; x++) {
      checkU(x, 0);
      checkU(x, h - 1);
    }
    for (let y = 1; y < h - 1; y++) {
      checkU(0, y);
      checkU(w - 1, y);
    }

    if (uniform / Math.max(1, borderTotal) > 0.5) {
      const visited = new Uint8Array(w * h);
      const queue = new Int32Array(w * h);
      let qHead = 0;
      let qTail = 0;

      const isBg = (p: number) => {
        const idx = p * 4;
        if ((data[idx + 3] ?? 255) < 40) return true;
        const dr = (data[idx] ?? 0) - avgR;
        const dg = (data[idx + 1] ?? 0) - avgG;
        const db = (data[idx + 2] ?? 0) - avgB;
        return dr * dr + dg * dg + db * db <= 44 * 44 * 3;
      };

      const enqueue = (x: number, y: number) => {
        const p = y * w + x;
        if (visited[p] || !isBg(p)) return;
        visited[p] = 1;
        queue[qTail++] = p;
      };

      for (let x = 0; x < w; x++) {
        enqueue(x, 0);
        enqueue(x, h - 1);
      }
      for (let y = 1; y < h - 1; y++) {
        enqueue(0, y);
        enqueue(w - 1, y);
      }

      while (qHead < qTail) {
        const p = queue[qHead++]!;
        const x = p % w;
        const y = (p - x) / w;
        data[p * 4 + 3] = 0;
        if (x > 0) enqueue(x - 1, y);
        if (x + 1 < w) enqueue(x + 1, y);
        if (y > 0) enqueue(x, y - 1);
        if (y + 1 < h) enqueue(x, y + 1);
      }

      // Remove halo branco/suave de 1px ao redor do recorte pra bordas super limpas
      const alphaCopy = new Uint8Array(w * h);
      for (let i = 0; i < w * h; i++) alphaCopy[i] = data[i * 4 + 3] ?? 0;
      for (let y = 1; y < h - 1; y++) {
        for (let x = 1; x < w - 1; x++) {
          const p = y * w + x;
          if ((alphaCopy[p] ?? 0) === 0) continue;
          const touchesTrans =
            (alphaCopy[p - 1] ?? 255) === 0 ||
            (alphaCopy[p + 1] ?? 255) === 0 ||
            (alphaCopy[p - w] ?? 255) === 0 ||
            (alphaCopy[p + w] ?? 255) === 0;
          if (touchesTrans) {
            const idx = p * 4;
            const dr = (data[idx] ?? 0) - avgR;
            const dg = (data[idx + 1] ?? 0) - avgG;
            const db = (data[idx + 2] ?? 0) - avgB;
            if (dr * dr + dg * dg + db * db <= 68 * 68 * 3) {
              data[idx + 3] = 0;
            }
          }
        }
      }

      wctx.putImageData(imgData, 0, 0);
    }
  }

  // Encontra o bounding box da figura recortada
  let minX = w;
  let minY = h;
  let maxX = -1;
  let maxY = -1;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if ((data[(y * w + x) * 4 + 3] ?? 0) > 60) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX < minX || maxY < minY) {
    minX = 0;
    minY = 0;
    maxX = w - 1;
    maxY = h - 1;
  }

  const cropW = maxX - minX + 1;
  const cropH = maxY - minY + 1;
  const aspect = Math.max(0.45, Math.min(1.65, cropW / cropH));

  const out = document.createElement("canvas");
  out.width = targetSize;
  out.height = targetSize;
  const octx = out.getContext("2d", { willReadFrequently: true })!;
  octx.imageSmoothingEnabled = true;
  octx.imageSmoothingQuality = "high";
  octx.clearRect(0, 0, targetSize, targetSize);

  const padX = Math.round(targetSize * 0.035);
  const padTop = Math.round(targetSize * 0.035);
  const innerW = targetSize - padX * 2;
  const innerH = targetSize - padTop - 4;
  const fit = Math.min(innerW / cropW, innerH / cropH);
  const drawW = Math.max(1, Math.round(cropW * fit));
  const drawH = Math.max(1, Math.round(cropH * fit));
  const dx = Math.round((targetSize - drawW) / 2);
  const dy = targetSize - 4 - drawH;

  const srcMinX = (minX / w) * srcW;
  const srcMinY = (minY / h) * srcH;
  const srcCropW = Math.max(1, (cropW / w) * srcW);
  const srcCropH = Math.max(1, (cropH / h) * srcH);
  const isLowRes = Math.max(srcCropW, srcCropH) < 580;

  if (isLowRes) {
    const midW = Math.max(1, Math.round(Math.sqrt(srcCropW * drawW)));
    const midH = Math.max(1, Math.round(Math.sqrt(srcCropH * drawH)));
    const mid = document.createElement("canvas");
    mid.width = midW;
    mid.height = midH;
    const mctx = mid.getContext("2d")!;
    mctx.imageSmoothingEnabled = true;
    mctx.imageSmoothingQuality = "high";
    mctx.drawImage(img, srcMinX, srcMinY, srcCropW, srcCropH, 0, 0, midW, midH);
    octx.drawImage(mid, 0, 0, midW, midH, dx, dy, drawW, drawH);
  } else {
    octx.drawImage(img, srcMinX, srcMinY, srcCropW, srcCropH, dx, dy, drawW, drawH);
  }

  if (!alreadyTransparent) {
    const maskCanvas = document.createElement("canvas");
    maskCanvas.width = targetSize;
    maskCanvas.height = targetSize;
    const mctx = maskCanvas.getContext("2d")!;
    mctx.imageSmoothingEnabled = true;
    mctx.imageSmoothingQuality = "high";
    mctx.drawImage(work, minX, minY, cropW, cropH, dx, dy, drawW, drawH);
    octx.globalCompositeOperation = "destination-in";
    octx.drawImage(maskCanvas, 0, 0);
    octx.globalCompositeOperation = "source-over";
  }

  // Realce HD automático (corrige automaticamente qualquer imagem de Action Figure que esteja em baixa resolução!)
  if (isLowRes) {
    const hd = octx.getImageData(0, 0, targetSize, targetSize);
    const sp = hd.data;
    const dp = new Uint8ClampedArray(sp);
    for (let y = 1; y < targetSize - 1; y++) {
      const row = y * targetSize;
      for (let x = 1; x < targetSize - 1; x++) {
        const i = (row + x) * 4;
        if ((sp[i + 3] ?? 0) < 40) continue;
        const up = ((y - 1) * targetSize + x) * 4;
        const dn = ((y + 1) * targetSize + x) * 4;
        const lt = i - 4;
        const rt = i + 4;
        if (
          (sp[up + 3] ?? 0) > 160 &&
          (sp[dn + 3] ?? 0) > 160 &&
          (sp[lt + 3] ?? 0) > 160 &&
          (sp[rt + 3] ?? 0) > 160
        ) {
          for (let c = 0; c < 3; c++) {
            const cen = sp[i + c] ?? 0;
            const avg =
              ((sp[up + c] ?? cen) +
                (sp[dn + c] ?? cen) +
                (sp[lt + c] ?? cen) +
                (sp[rt + c] ?? cen)) *
              0.25;
            const v = cen + (cen - avg) * 0.58;
            dp[i + c] = Math.max(0, Math.min(255, Math.round((v - 128) * 1.07 + 128)));
          }
        }
      }
    }
    hd.data.set(dp);
    octx.putImageData(hd, 0, 0);
  }

  return { canvas: out, aspect };
}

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

  ctx.fillStyle = accentHex || "#f59e0b";
  for (const sx of [28, 484]) {
    ctx.beginPath();
    ctx.arc(sx, 64, 7, 0, Math.PI * 2);
    ctx.fill();
  }

  const label = (text || "FIGURE").toUpperCase().trim().slice(0, 64);
  ctx.fillStyle = "#fde68a";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  const maxW = 418;
  let fz = 54;
  ctx.font = `900 ${fz}px "Segoe UI", system-ui, sans-serif`;
  while (ctx.measureText(label).width > maxW && fz > 22) {
    fz -= 2;
    ctx.font = `900 ${fz}px "Segoe UI", system-ui, sans-serif`;
  }

  if (ctx.measureText(label).width <= maxW) {
    ctx.fillText(label, 256, 66, maxW);
  } else {
    // Se o nome for bem longo, quebra em 2 linhas equilibradas e ajusta a fonte pra sempre caber 100% nítido!
    const words = label.split(/\s+/).filter(Boolean);
    let line1 = label;
    let line2 = "";
    if (words.length >= 2) {
      let bestSplit = 1;
      let bestDiff = Infinity;
      for (let i = 1; i < words.length; i++) {
        const a = words.slice(0, i).join(" ");
        const b = words.slice(i).join(" ");
        const diff = Math.abs(a.length - b.length);
        if (diff < bestDiff) {
          bestDiff = diff;
          bestSplit = i;
        }
      }
      line1 = words.slice(0, bestSplit).join(" ");
      line2 = words.slice(bestSplit).join(" ");
    } else {
      const mid = Math.ceil(label.length / 2);
      line1 = label.slice(0, mid);
      line2 = label.slice(mid);
    }
    let fz2 = 34;
    ctx.font = `900 ${fz2}px "Segoe UI", system-ui, sans-serif`;
    while (
      (ctx.measureText(line1).width > maxW || ctx.measureText(line2).width > maxW) &&
      fz2 > 14
    ) {
      fz2 -= 1;
      ctx.font = `900 ${fz2}px "Segoe UI", system-ui, sans-serif`;
    }
    const gap = Math.max(16, fz2 * 0.62);
    ctx.fillText(line1, 256, 64 - gap, maxW);
    ctx.fillText(line2, 256, 66 + gap, maxW);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function formatGiftDateBr(raw?: string | null): string {
  const d = raw ? new Date(raw) : new Date();
  if (Number.isNaN(d.getTime())) return (raw ?? "").slice(0, 10);
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const yyyy = String(d.getFullYear());
  return `${dd}/${mm}/${yyyy}`;
}

/** Cria a medalha metálica gravada EMBAIXO do pedestal (exclusiva para Action Figures recebidos de presente!). */
function createGiftUndersideEngravingTexture(figure: ActionFigureItem): THREE.CanvasTexture {
  const S = 512;
  const c = document.createElement("canvas");
  c.width = S;
  c.height = S;
  const ctx = c.getContext("2d")!;

  // Disco de latão/bronze dourado bem nítido e iluminado pra leitura perfeita embaixo do pedestal!
  const grad = ctx.createRadialGradient(S * 0.42, S * 0.36, 20, S / 2, S / 2, S * 0.52);
  grad.addColorStop(0, "#6b4f23");
  grad.addColorStop(0.58, "#3f2e15");
  grad.addColorStop(1, "#241a0c");
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(S / 2, S / 2, S / 2, 0, Math.PI * 2);
  ctx.fill();

  // Ranhuras sutis de metal escovado circular
  ctx.strokeStyle = "rgba(253, 224, 71, 0.14)";
  ctx.lineWidth = 1.6;
  for (let r = 36; r < S * 0.46; r += 10) {
    ctx.beginPath();
    ctx.arc(S / 2, S / 2, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Moldura dupla dourada gravada
  ctx.strokeStyle = "#fbbf24";
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(S / 2, S / 2, S * 0.455, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = "rgba(254, 240, 138, 0.75)";
  ctx.lineWidth = 3;
  ctx.setLineDash([9, 6]);
  ctx.beginPath();
  ctx.arc(S / 2, S / 2, S * 0.415, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  // Ícone e título da dedicatória
  ctx.font = "700 50px 'Segoe UI Emoji', 'Apple Color Emoji', sans-serif";
  ctx.fillText("🎁", S / 2, 124);

  ctx.fillStyle = "#fde047";
  ctx.font = '900 25px "Segoe UI", system-ui, sans-serif';
  ctx.fillText("PRESENTE ESPECIAL DE", S / 2, 182);

  // Nome / @usuario de quem presenteou
  const displayName = (figure.giftedByName || "").trim();
  const handle = figure.giftedBy ? `@${figure.giftedBy.replace(/^@+/, "")}` : "@amigo";
  const mainLine = displayName ? displayName.slice(0, 18) : handle.slice(0, 18);

  let fz = 44;
  ctx.font = `900 ${fz}px "Segoe UI", system-ui, sans-serif`;
  while (ctx.measureText(mainLine).width > 345 && fz > 24) {
    fz -= 2;
    ctx.font = `900 ${fz}px "Segoe UI", system-ui, sans-serif`;
  }
  ctx.fillStyle = "#ffffff";
  ctx.fillText(mainLine, S / 2, 246);

  if (displayName && handle) {
    ctx.fillStyle = "#fde047";
    ctx.font = '800 27px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(handle.slice(0, 22), S / 2, 294);
  }

  // Linha divisória gravada
  ctx.strokeStyle = "rgba(253, 224, 71, 0.72)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(S * 0.24, 334);
  ctx.lineTo(S * 0.76, 334);
  ctx.stroke();

  // Data em que foi enviado
  const dateStr = formatGiftDateBr(figure.giftedAt);
  ctx.fillStyle = "#fef08a";
  ctx.font = '800 22px "Segoe UI", system-ui, sans-serif';
  ctx.fillText("ENVIADO EM", S / 2, 366);
  ctx.fillStyle = "#ffffff";
  ctx.font = '900 34px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(dateStr, S / 2, 408);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function addCollectorBase(
  root: THREE.Group,
  figure: ActionFigureItem,
  disposables: Array<{ dispose: () => void }>,
): number {
  const baseH = 0.022;
  const baseR = 0.1;

  const baseGeo = new THREE.CylinderGeometry(baseR * 0.92, baseR, baseH, 36);
  const baseMat = new THREE.MeshStandardMaterial({
    color: figure.baseColor || "#141720",
    roughness: 0.28,
    metalness: 0.42,
  });
  const baseMesh = new THREE.Mesh(baseGeo, baseMat);
  baseMesh.position.y = baseH / 2;
  baseMesh.castShadow = true;
  baseMesh.receiveShadow = true;
  root.add(baseMesh);

  // Degrau superior sutil estilo estatueta Bandai / First 4 Figures
  const stepGeo = new THREE.CylinderGeometry(baseR * 0.78, baseR * 0.84, 0.008, 36);
  const stepMat = new THREE.MeshStandardMaterial({
    color: 0x1e2230,
    roughness: 0.22,
    metalness: 0.5,
  });
  const stepMesh = new THREE.Mesh(stepGeo, stepMat);
  stepMesh.position.y = baseH + 0.004;
  stepMesh.receiveShadow = true;
  root.add(stepMesh);

  // Aro metálico luminoso na borda do pedestal
  const ringGeo = new THREE.TorusGeometry(baseR * 0.93, 0.0034, 10, 40);
  ringGeo.rotateX(Math.PI / 2);
  const ringMat = new THREE.MeshStandardMaterial({
    color: figure.accentColor || "#f59e0b",
    emissive: new THREE.Color(figure.accentColor || "#f59e0b"),
    emissiveIntensity: 0.42,
    roughness: 0.24,
    metalness: 0.72,
  });
  const ringMesh = new THREE.Mesh(ringGeo, ringMat);
  ringMesh.position.y = baseH - 0.001;
  root.add(ringMesh);

  // Plaquinha frontal de colecionador
  const plaqueTex = createPlaqueTexture(figure.plaqueText || figure.name, figure.accentColor);
  const plaqueGeo = new THREE.BoxGeometry(0.096, 0.02, 0.005);
  const plaqueFrontMat = new THREE.MeshStandardMaterial({
    map: plaqueTex,
    roughness: 0.28,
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

  // Gravação exclusiva EMBAIXO do pedestal para Action Figures recebidos de presente (nome de quem deu + data!)
  // MeshBasicMaterial garante leitura perfeita e brilhante mesmo quando a luz do quarto está atrás!
  if (figure.isGift) {
    const underTex = createGiftUndersideEngravingTexture(figure);
    const underGeo = new THREE.CircleGeometry(baseR * 0.94, 40);
    const underMat = new THREE.MeshBasicMaterial({
      map: underTex,
      side: THREE.DoubleSide,
    });
    const underMesh = new THREE.Mesh(underGeo, underMat);
    underMesh.rotation.x = Math.PI / 2;
    underMesh.position.set(0, -0.0022, 0);
    root.add(underMesh);
    disposables.push(underTex, underGeo, underMat);
  }

  disposables.push(
    baseGeo,
    baseMat,
    stepGeo,
    stepMat,
    ringGeo,
    ringMat,
    plaqueTex,
    plaqueGeo,
    plaqueFrontMat,
    plaqueSideMat,
  );
  return baseH + 0.008;
}

/**
 * Extrusão 3D real da silhueta da imagem (exatamente no estilo dos bonequinhos 3D dos cards!):
 * - Gera as paredes laterais 3D seguindo cada contorno colorido da imagem (profundidade sólida!)
 * - Aplica a arte HD na frente e no verso espelhado com iluminação PBR real e sombra!
 */
function populateExtrudedCutout3D(
  holder: THREE.Group,
  cutoutCanvas: HTMLCanvasElement,
  figureId: string,
  baseTopY: number,
  maxAniso: number,
  disposables: Array<{ dispose: () => void }>,
) {
  while (holder.children.length > 0) {
    holder.remove(holder.children[0]!);
  }

  const figSize = 0.245; // Altura total ~24.5cm virtuais em cima do pedestal!
  const halfSpan = figSize / 2;
  const halfZ = 0.0085; // Relevo 3D fino e elegante (~1.7cm, sem blocos grossos em efeitos translúcidos!)

  // 1. Amostra a grade fina (120×120) pra extrudar as paredes laterais 3D super lisas seguindo a silhueta!
  const grid = 120;
  const sampleCanvas = document.createElement("canvas");
  sampleCanvas.width = grid;
  sampleCanvas.height = grid;
  const sctx = sampleCanvas.getContext("2d", { willReadFrequently: true })!;
  sctx.clearRect(0, 0, grid, grid);
  sctx.drawImage(cutoutCanvas, 0, 0, grid, grid);
  const px = sctx.getImageData(0, 0, grid, grid).data;

  const opaque = (x: number, y: number) =>
    x >= 0 && y >= 0 && x < grid && y < grid && (px[(y * grid + x) * 4 + 3] ?? 0) > 155;

  const positions: number[] = [];
  const normals: number[] = [];
  const colors: number[] = [];

  const pushQuad = (
    a: [number, number, number],
    b: [number, number, number],
    c: [number, number, number],
    d: [number, number, number],
    n: [number, number, number],
    col: [number, number, number],
  ) => {
    const verts = [a, b, c, a, c, d];
    for (const v of verts) {
      positions.push(v[0], v[1], v[2]);
      normals.push(n[0], n[1], n[2]);
      colors.push(col[0], col[1], col[2]);
    }
  };

  const cell = figSize / grid;
  const centerY = baseTopY + halfSpan - 0.002;

  const sampleInwardColor = (x: number, y: number, ix: number, iy: number): [number, number, number] => {
    const sx = opaque(x + ix, y + iy) ? x + ix : x;
    const sy = opaque(x + ix, y + iy) ? y + iy : y;
    const idx = (sy * grid + sx) * 4;
    // Escurece sutilmente a lateral pro relevo 3D ter volume limpo sem manchas brancas de borda
    return [
      Math.pow(((px[idx] ?? 180) / 255) * 0.72, 2.2),
      Math.pow(((px[idx + 1] ?? 180) / 255) * 0.72, 2.2),
      Math.pow(((px[idx + 2] ?? 180) / 255) * 0.72, 2.2),
    ];
  };

  for (let y = 0; y < grid; y++) {
    for (let x = 0; x < grid; x++) {
      if (!opaque(x, y)) continue;
      const x0 = -halfSpan + x * cell;
      const x1 = x0 + cell;
      const y1 = centerY + halfSpan - y * cell;
      const y0 = y1 - cell;

      if (!opaque(x - 1, y)) {
        pushQuad([x0, y0, -halfZ], [x0, y0, halfZ], [x0, y1, halfZ], [x0, y1, -halfZ], [-1, 0, 0], sampleInwardColor(x, y, 1, 0));
      }
      if (!opaque(x + 1, y)) {
        pushQuad([x1, y0, halfZ], [x1, y0, -halfZ], [x1, y1, -halfZ], [x1, y1, halfZ], [1, 0, 0], sampleInwardColor(x, y, -1, 0));
      }
      if (!opaque(x, y - 1)) {
        pushQuad([x0, y1, halfZ], [x1, y1, halfZ], [x1, y1, -halfZ], [x0, y1, -halfZ], [0, 1, 0], sampleInwardColor(x, y, 0, 1));
      }
      if (!opaque(x, y + 1)) {
        pushQuad([x0, y0, -halfZ], [x1, y0, -halfZ], [x1, y0, halfZ], [x0, y0, halfZ], [0, -1, 0], sampleInwardColor(x, y, 0, -1));
      }
    }
  }

  if (positions.length > 0) {
    const sideGeo = new THREE.BufferGeometry();
    sideGeo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    sideGeo.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
    sideGeo.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
    const sideMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.34,
      metalness: 0.08,
    });
    const sideMesh = new THREE.Mesh(sideGeo, sideMat);
    sideMesh.castShadow = true;
    sideMesh.receiveShadow = true;
    sideMesh.userData.actionFigureId = figureId;
    holder.add(sideMesh);
    disposables.push(sideGeo, sideMat);
  }

  // 2. Textura HD da frente + verso espelhado (com alphaTest limpo!)
  const frontTex = new THREE.CanvasTexture(cutoutCanvas);
  frontTex.colorSpace = THREE.SRGBColorSpace;
  frontTex.anisotropy = Math.max(1, Math.min(16, maxAniso));
  frontTex.minFilter = THREE.LinearMipmapLinearFilter;
  frontTex.magFilter = THREE.LinearFilter;

  const frontGeo = new THREE.PlaneGeometry(figSize, figSize);
  const frontMat = new THREE.MeshStandardMaterial({
    map: frontTex,
    alphaTest: 0.45,
    transparent: false,
    roughness: 0.3,
    metalness: 0.04,
  });
  const frontMesh = new THREE.Mesh(frontGeo, frontMat);
  frontMesh.position.set(0, centerY, halfZ + 0.0005);
  frontMesh.castShadow = true;
  frontMesh.receiveShadow = true;
  frontMesh.userData.actionFigureId = figureId;
  holder.add(frontMesh);

  // Verso com a mesma imagem espelhada horizontalmente pra fechar o volume 3D perfeito!
  const backCanvas = document.createElement("canvas");
  backCanvas.width = cutoutCanvas.width;
  backCanvas.height = cutoutCanvas.height;
  const bctx = backCanvas.getContext("2d")!;
  bctx.translate(backCanvas.width, 0);
  bctx.scale(-1, 1);
  bctx.drawImage(cutoutCanvas, 0, 0);
  const backTex = new THREE.CanvasTexture(backCanvas);
  backTex.colorSpace = THREE.SRGBColorSpace;
  backTex.anisotropy = Math.max(1, Math.min(16, maxAniso));

  const backGeo = new THREE.PlaneGeometry(figSize, figSize);
  const backMat = new THREE.MeshStandardMaterial({
    map: backTex,
    alphaTest: 0.45,
    transparent: false,
    roughness: 0.36,
    metalness: 0.04,
  });
  const backMesh = new THREE.Mesh(backGeo, backMat);
  backMesh.position.set(0, centerY, -halfZ - 0.0005);
  backMesh.rotation.y = Math.PI;
  backMesh.castShadow = true;
  backMesh.receiveShadow = true;
  backMesh.userData.actionFigureId = figureId;
  holder.add(backMesh);

  disposables.push(frontTex, frontGeo, frontMat, backTex, backGeo, backMat);
}

/** Constrói um Action Figure 3D em extrusão real a partir da imagem (Agumon oficial ou qualquer imagem escolhida!). */
export function buildActionFigureGroup(
  figure: ActionFigureItem,
  disposables: Array<{ dispose: () => void }>,
  maxAniso = 8,
): THREE.Group {
  const root = new THREE.Group();
  root.position.set(figure.x, figure.y, figure.z);
  root.rotation.y = figure.rotY;
  const sc = Math.max(0.55, Math.min(2.2, figure.scale || 1));
  root.scale.setScalar(sc);

  // Se foi criado com o Passe Mensal Exclusivo de Presente: nasce EMBRULHADO numa caixa de presente 3D!
  // O criador NÃO consegue desembrulhar — precisa enviar pra um amigo!
  if (figure.wrappedForGift) {
    const gift = buildGiftBox3D(
      figure.giftBoxColor || "#db2777",
      figure.giftRibbonColor || "#fbbf24",
    );
    gift.root.scale.setScalar(0.76);
    gift.glowRing.visible = false;
    root.add(gift.root);

    // Etiqueta frontal elegante na caixa ("🎁 PRESENTE — ENVIAR P/ AMIGO")
    const tagCanvas = document.createElement("canvas");
    tagCanvas.width = 512;
    tagCanvas.height = 220;
    const tctx = tagCanvas.getContext("2d")!;
    tctx.fillStyle = "#141624";
    tctx.beginPath();
    tctx.roundRect(10, 10, 492, 200, 26);
    tctx.fill();
    tctx.strokeStyle = figure.giftRibbonColor || "#fbbf24";
    tctx.lineWidth = 10;
    tctx.stroke();
    tctx.fillStyle = "#fde68a";
    tctx.font = "900 44px 'Segoe UI', system-ui, sans-serif";
    tctx.textAlign = "center";
    tctx.fillText("🎁 PRESENTE", 256, 84);
    tctx.fillStyle = "#f8fafc";
    tctx.font = "800 32px 'Segoe UI', system-ui, sans-serif";
    tctx.fillText((figure.plaqueText || figure.name || "FIGURE").slice(0, 18).toUpperCase(), 256, 134);
    tctx.fillStyle = "#f472b6";
    tctx.font = "700 24px 'Segoe UI', system-ui, sans-serif";
    tctx.fillText("ENVIAR PARA UM AMIGO", 256, 178);

    const tagTex = new THREE.CanvasTexture(tagCanvas);
    tagTex.colorSpace = THREE.SRGBColorSpace;
    tagTex.anisotropy = Math.min(4, maxAniso);
    const tagGeo = new THREE.PlaneGeometry(0.165, 0.072);
    const tagMat = new THREE.MeshBasicMaterial({ map: tagTex });
    const tagMesh = new THREE.Mesh(tagGeo, tagMat);
    tagMesh.position.set(0, 0.095, 0.112);
    root.add(tagMesh);
    disposables.push(tagTex, tagGeo, tagMat);

    root.traverse((obj) => {
      obj.userData.actionFigureId = figure.id;
      if (obj instanceof THREE.Mesh) {
        disposables.push(obj.geometry);
        if (Array.isArray(obj.material)) obj.material.forEach((m) => disposables.push(m));
        else if (obj.material) disposables.push(obj.material);
      }
    });
    return root;
  }

  const baseTopY = addCollectorBase(root, figure, disposables);

  const cutoutHolder = new THREE.Group();
  root.add(cutoutHolder);

  // Placeholder discreto enquanto a imagem carrega (evita piscar vazio)
  const placeholderGeo = new THREE.BoxGeometry(0.11, 0.2, 0.024);
  const placeholderMat = new THREE.MeshStandardMaterial({
    color: figure.accentColor || "#f59e0b",
    roughness: 0.4,
    transparent: true,
    opacity: 0.45,
  });
  const placeholder = new THREE.Mesh(placeholderGeo, placeholderMat);
  placeholder.position.y = baseTopY + 0.1;
  placeholder.userData.actionFigureId = figure.id;
  cutoutHolder.add(placeholder);
  disposables.push(placeholderGeo, placeholderMat);

  const src =
    figure.imageUrl && figure.imageUrl.trim()
      ? figure.imageUrl.trim()
      : agumonSourceImg;

  const img = new Image();
  if (!src.startsWith("data:") && !src.startsWith("/") && !src.startsWith(".")) {
    img.crossOrigin = "anonymous";
  }
  img.onload = () => {
    try {
      const { canvas } = createAlignedCutoutCanvas(img, 1024);
      populateExtrudedCutout3D(
        cutoutHolder,
        canvas,
        figure.id,
        baseTopY,
        maxAniso,
        disposables,
      );
    } catch {
      // mantém placeholder se falhar CORS
    }
  };
  img.src = src;

  root.traverse((obj) => {
    obj.userData.actionFigureId = figure.id;
  });

  return root;
}

export { agumonSourceImg };
