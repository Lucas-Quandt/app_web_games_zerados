// Reprodutor de GIFs animados em tempo real para texturas 3D (Three.js / CanvasTexture)!
// - Usa WebCodecs ImageDecoder nativo (Chrome/Edge/Android/Opera) quando disponível
// - Fallback puro em TypeScript para decodificação GIF87a/GIF89a (LZW + transparência + disposal)
// - Imagens estáticas (JPG/PNG/WebP) continuam usando new Image() sem nenhum custo extra!

export interface DecodedGifFrame {
  canvas: HTMLCanvasElement;
  delayMs: number;
}

export type DrawableImageSource = HTMLImageElement | HTMLCanvasElement;

export function isGifUrlOrData(url: string | null | undefined): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  if (/^data:image\/gif\b/i.test(trimmed)) return true;
  if (/\.gif(?:[?#]|$)/i.test(trimmed)) return true;
  // Alguns CDNs de GIF (Giphy, Tenor) usam /giphy.gif ou fmt=gif
  if (/[?&](?:fm|format|ext)=gif\b/i.test(trimmed)) return true;
  if (/^https?:\/\/[^/]*(?:giphy\.com|tenor\.com)\//i.test(trimmed)) return true;
  return false;
}

export function isGifFile(file: File | null | undefined): boolean {
  if (!file) return false;
  return file.type === "image/gif" || /\.gif$/i.test(file.name);
}

export function fileToRawGifDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    if (file.size > 4_800_000) {
      reject(new Error("Esse GIF é maior que 4,8 MB. Escolha um GIF um pouco mais leve!"));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") resolve(reader.result);
      else reject(new Error("Falha ao ler GIF."));
    };
    reader.onerror = () => reject(new Error("Falha ao ler GIF."));
    reader.readAsDataURL(file);
  });
}

export function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") resolve(reader.result);
      else reject(new Error("Falha ao ler blob."));
    };
    reader.onerror = () => reject(new Error("Falha ao ler blob."));
    reader.readAsDataURL(blob);
  });
}

export function bytesLookLikeGif(bytes: Uint8Array): boolean {
  return (
    bytes.length >= 6 &&
    bytes[0] === 0x47 && // G
    bytes[1] === 0x49 && // I
    bytes[2] === 0x46 && // F
    bytes[3] === 0x38 && // 8
    (bytes[4] === 0x37 || bytes[4] === 0x39) && // 7 or 9
    bytes[5] === 0x61 // a
  );
}

/** Baixa um GIF externo preservando TODOS os quadros da animação em data:image/gif;base64,... */
export async function fetchGifAsDataUrl(
  url: string,
  proxyFetch?: (targetUrl: string) => Promise<Blob | null>,
): Promise<string | null> {
  const trimmed = url.trim();
  if (/^data:image\/gif\b/i.test(trimmed)) return trimmed;
  let blob: Blob | null = null;
  try {
    const res = await fetch(trimmed, { mode: "cors" });
    if (res.ok) {
      const b = await res.blob();
      if (b.size > 0 && b.size <= 4_800_000) blob = b;
    }
  } catch {
    // CORS bloqueado -> usa proxy autenticado
  }
  if (!blob && proxyFetch) {
    try {
      const b = await proxyFetch(trimmed);
      if (b && b.size > 0 && b.size <= 4_800_000) blob = b;
    } catch {
      // ignora
    }
  }
  if (!blob) return null;
  const buf = new Uint8Array(await blob.arrayBuffer());
  if (!bytesLookLikeGif(buf)) return null;
  const gifBlob = new Blob([buf], { type: "image/gif" });
  return await blobToDataUrl(gifBlob);
}

/* ---------------- Decodificador GIF via WebCodecs ImageDecoder ---------------- */

interface NativeImageDecoder {
  completed: Promise<void>;
  tracks: {
    ready: Promise<void>;
    selectedTrack: { frameCount: number } | null;
  };
  decode: (opts: { frameIndex: number }) => Promise<{
    image: CanvasImageSource & {
      displayWidth?: number;
      displayHeight?: number;
      codedWidth?: number;
      codedHeight?: number;
      duration?: number | null;
      close?: () => void;
    };
  }>;
  close: () => void;
}

async function decodeGifWithImageDecoder(
  bytes: Uint8Array,
  maxFrames = 90,
  maxDim = 512,
): Promise<DecodedGifFrame[] | null> {
  const DecoderCtor = (
    globalThis as unknown as {
      ImageDecoder?: new (init: { data: BufferSource; type: string }) => NativeImageDecoder;
    }
  ).ImageDecoder;
  if (!DecoderCtor) return null;

  let decoder: NativeImageDecoder | null = null;
  try {
    const copy = new Uint8Array(bytes.byteLength);
    copy.set(bytes);
    decoder = new DecoderCtor({ data: copy, type: "image/gif" });
    await decoder.tracks.ready;
    const total = decoder.tracks.selectedTrack?.frameCount ?? 1;
    if (total <= 1) return null;

    const step = total > maxFrames ? Math.ceil(total / maxFrames) : 1;
    const out: DecodedGifFrame[] = [];
    for (let i = 0; i < total; i += step) {
      const { image } = await decoder.decode({ frameIndex: i });
      const rawW = image.displayWidth || image.codedWidth || 256;
      const rawH = image.displayHeight || image.codedHeight || 256;
      const scale = Math.min(1, maxDim / Math.max(rawW, rawH));
      const w = Math.max(1, Math.round(rawW * scale));
      const h = Math.max(1, Math.round(rawH * scale));
      const c = document.createElement("canvas");
      c.width = w;
      c.height = h;
      const ctx = c.getContext("2d");
      if (ctx) {
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = "high";
        ctx.drawImage(image, 0, 0, w, h);
      }
      const durMicros = typeof image.duration === "number" && image.duration > 0 ? image.duration : 90_000;
      const delayMs = Math.max(25, Math.min(2000, Math.round((durMicros / 1000) * step)));
      image.close?.();
      out.push({ canvas: c, delayMs });
    }
    return out.length > 1 ? out : null;
  } catch {
    return null;
  } finally {
    try {
      decoder?.close();
    } catch {
      // ignora
    }
  }
}

/* ---------------- Fallback puro TypeScript: decodificador GIF87a / GIF89a (LZW) ---------------- */

function lzwDecode(minCodeSize: number, data: Uint8Array, pixelCount: number): Uint8Array {
  const clearCode = 1 << minCodeSize;
  const eoiCode = clearCode + 1;
  let codeSize = minCodeSize + 1;
  let nextCode = eoiCode + 1;
  let codeMask = (1 << codeSize) - 1;

  const prefix = new Int32Array(4096);
  const suffix = new Uint8Array(4096);
  const stack = new Uint8Array(4096);
  const out = new Uint8Array(pixelCount);

  for (let i = 0; i < clearCode; i++) {
    prefix[i] = -1;
    suffix[i] = i;
  }

  let bitBuf = 0;
  let bitCount = 0;
  let bytePos = 0;
  let outPos = 0;
  let prevCode = -1;
  let firstChar = 0;

  const readCode = (): number => {
    while (bitCount < codeSize && bytePos < data.length) {
      bitBuf |= (data[bytePos++] ?? 0) << bitCount;
      bitCount += 8;
    }
    if (bitCount < codeSize) return eoiCode;
    const code = bitBuf & codeMask;
    bitBuf >>= codeSize;
    bitCount -= codeSize;
    return code;
  };

  while (outPos < pixelCount) {
    const code = readCode();
    if (code === eoiCode) break;
    if (code === clearCode) {
      codeSize = minCodeSize + 1;
      nextCode = eoiCode + 1;
      codeMask = (1 << codeSize) - 1;
      prevCode = -1;
      continue;
    }

    let inCode = code;
    let stackTop = 0;

    if (code >= nextCode) {
      if (prevCode === -1) break;
      stack[stackTop++] = firstChar;
      inCode = prevCode;
    }

    while (inCode >= clearCode && stackTop < 4095) {
      stack[stackTop++] = suffix[inCode] ?? 0;
      inCode = prefix[inCode] ?? -1;
      if (inCode < 0) break;
    }
    if (inCode >= 0 && inCode < clearCode) {
      firstChar = suffix[inCode] ?? 0;
      stack[stackTop++] = firstChar;
    }

    while (stackTop > 0 && outPos < pixelCount) {
      out[outPos++] = stack[--stackTop] ?? 0;
    }

    if (prevCode !== -1 && nextCode < 4096) {
      prefix[nextCode] = prevCode;
      suffix[nextCode] = firstChar;
      nextCode++;
      if (nextCode > codeMask && codeSize < 12) {
        codeSize++;
        codeMask = (1 << codeSize) - 1;
      }
    }
    prevCode = code;
  }

  return out;
}

function decodeGifPureJs(bytes: Uint8Array, maxFrames = 72, maxDim = 480): DecodedGifFrame[] | null {
  if (!bytesLookLikeGif(bytes) || bytes.length < 14) return null;
  const width = (bytes[6] ?? 0) | ((bytes[7] ?? 0) << 8);
  const height = (bytes[8] ?? 0) | ((bytes[9] ?? 0) << 8);
  if (width < 1 || height < 1 || width > 4096 || height > 4096) return null;

  const packed = bytes[10] ?? 0;
  const hasGct = (packed & 0x80) !== 0;
  const gctSize = hasGct ? 3 * (1 << ((packed & 0x07) + 1)) : 0;

  let pos = 13;
  const gct = hasGct ? bytes.subarray(pos, pos + gctSize) : null;
  pos += gctSize;

  const compCanvas = document.createElement("canvas");
  compCanvas.width = width;
  compCanvas.height = height;
  const compCtx = compCanvas.getContext("2d");
  if (!compCtx) return null;

  const scale = Math.min(1, maxDim / Math.max(width, height));
  const outW = Math.max(1, Math.round(width * scale));
  const outH = Math.max(1, Math.round(height * scale));

  let delayMs = 90;
  let disposal = 0;
  let transparentIdx = -1;
  let prevSnapshot: ImageData | null = null;
  const frames: DecodedGifFrame[] = [];

  const skipSubBlocks = () => {
    while (pos < bytes.length) {
      const sz = bytes[pos++] ?? 0;
      if (sz === 0) break;
      pos += sz;
    }
  };

  while (pos < bytes.length && frames.length < maxFrames) {
    const intro = bytes[pos++] ?? 0;
    if (intro === 0x3b) break; // Trailer
    if (intro === 0x21) {
      const label = bytes[pos++] ?? 0;
      if (label === 0xf9 && pos + 5 < bytes.length) {
        const blockSize = bytes[pos++] ?? 0;
        const gcePacked = bytes[pos] ?? 0;
        disposal = (gcePacked >> 2) & 0x07;
        const hasTrans = (gcePacked & 0x01) !== 0;
        const delayCs = (bytes[pos + 1] ?? 0) | ((bytes[pos + 2] ?? 0) << 8);
        delayMs = delayCs <= 1 ? 90 : Math.max(25, Math.min(2000, delayCs * 10));
        transparentIdx = hasTrans ? (bytes[pos + 3] ?? -1) : -1;
        pos += blockSize;
        if (bytes[pos] === 0) pos++;
      } else {
        skipSubBlocks();
      }
      continue;
    }
    if (intro !== 0x2c || pos + 9 >= bytes.length) break;

    const fx = (bytes[pos] ?? 0) | ((bytes[pos + 1] ?? 0) << 8);
    const fy = (bytes[pos + 2] ?? 0) | ((bytes[pos + 3] ?? 0) << 8);
    const fw = (bytes[pos + 4] ?? 0) | ((bytes[pos + 5] ?? 0) << 8);
    const fh = (bytes[pos + 6] ?? 0) | ((bytes[pos + 7] ?? 0) << 8);
    const fPacked = bytes[pos + 8] ?? 0;
    pos += 9;

    const hasLct = (fPacked & 0x80) !== 0;
    const interlaced = (fPacked & 0x40) !== 0;
    const lctSize = hasLct ? 3 * (1 << ((fPacked & 0x07) + 1)) : 0;
    const ct = hasLct ? bytes.subarray(pos, pos + lctSize) : gct;
    pos += lctSize;

    const minCodeSize = bytes[pos++] ?? 2;
    const chunks: Uint8Array[] = [];
    let totalLen = 0;
    while (pos < bytes.length) {
      const sz = bytes[pos++] ?? 0;
      if (sz === 0) break;
      const slice = bytes.subarray(pos, Math.min(bytes.length, pos + sz));
      chunks.push(slice);
      totalLen += slice.length;
      pos += sz;
    }

    if (!ct || fw <= 0 || fh <= 0 || minCodeSize > 11) continue;

    const lzwData = new Uint8Array(totalLen);
    let offset = 0;
    for (const c of chunks) {
      lzwData.set(c, offset);
      offset += c.length;
    }

    const indices = lzwDecode(minCodeSize, lzwData, fw * fh);
    if (disposal === 3) {
      prevSnapshot = compCtx.getImageData(0, 0, width, height);
    }

    const patchCanvas = document.createElement("canvas");
    patchCanvas.width = fw;
    patchCanvas.height = fh;
    const patchCtx = patchCanvas.getContext("2d");
    if (patchCtx) {
      const imgData = patchCtx.createImageData(fw, fh);
      const rgba = imgData.data;

      const writeRow = (srcRow: number, dstRow: number) => {
        const srcBase = srcRow * fw;
        const dstBase = dstRow * fw * 4;
        for (let x = 0; x < fw; x++) {
          const ci = indices[srcBase + x] ?? 0;
          if (ci === transparentIdx) continue;
          const p = dstBase + x * 4;
          rgba[p] = ct[ci * 3] ?? 0;
          rgba[p + 1] = ct[ci * 3 + 1] ?? 0;
          rgba[p + 2] = ct[ci * 3 + 2] ?? 0;
          rgba[p + 3] = 255;
        }
      };

      if (!interlaced) {
        for (let y = 0; y < fh; y++) writeRow(y, y);
      } else {
        const starts = [0, 4, 2, 1];
        const steps = [8, 8, 4, 2];
        let srcY = 0;
        for (let pass = 0; pass < 4; pass++) {
          for (let y = starts[pass]!; y < fh && srcY < fh; y += steps[pass]!) {
            writeRow(srcY++, y);
          }
        }
      }
      patchCtx.putImageData(imgData, 0, 0);
      compCtx.drawImage(patchCanvas, fx, fy);
    }

    const frameCanvas = document.createElement("canvas");
    frameCanvas.width = outW;
    frameCanvas.height = outH;
    const fctx = frameCanvas.getContext("2d");
    if (fctx) {
      fctx.imageSmoothingEnabled = true;
      fctx.imageSmoothingQuality = "high";
      fctx.drawImage(compCanvas, 0, 0, outW, outH);
    }
    frames.push({ canvas: frameCanvas, delayMs });

    if (disposal === 2) {
      compCtx.clearRect(fx, fy, fw, fh);
    } else if (disposal === 3 && prevSnapshot) {
      compCtx.putImageData(prevSnapshot, 0, 0);
      prevSnapshot = null;
    }

    delayMs = 90;
    disposal = 0;
    transparentIdx = -1;
  }

  return frames.length > 1 ? frames : null;
}

/* ---------------- Cache compartilhado + Motor de Tick para Three.js ---------------- */

const decodedGifCache = new Map<string, Promise<DecodedGifFrame[] | null>>();
const MAX_CACHED_GIFS = 24;

async function fetchUrlBytes(url: string): Promise<Uint8Array | null> {
  if (url.startsWith("data:")) {
    const idx = url.indexOf(",");
    if (idx < 0) return null;
    const b64 = url.slice(idx + 1);
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return bytes;
  }
  try {
    const res = await fetch(url, { mode: "cors" });
    if (!res.ok) return null;
    return new Uint8Array(await res.arrayBuffer());
  } catch {
    return null;
  }
}

async function decodeGifFromUrl(url: string): Promise<DecodedGifFrame[] | null> {
  const bytes = await fetchUrlBytes(url);
  if (!bytes || !bytesLookLikeGif(bytes)) return null;
  const nativeFrames = await decodeGifWithImageDecoder(bytes);
  if (nativeFrames && nativeFrames.length > 1) return nativeFrames;
  return decodeGifPureJs(bytes);
}

function getCachedGifFrames(url: string): Promise<DecodedGifFrame[] | null> {
  const existing = decodedGifCache.get(url);
  if (existing) return existing;
  if (decodedGifCache.size >= MAX_CACHED_GIFS) {
    const oldestKey = decodedGifCache.keys().next().value;
    if (oldestKey) decodedGifCache.delete(oldestKey);
  }
  const p = decodeGifFromUrl(url).catch(() => null);
  decodedGifCache.set(url, p);
  return p;
}

interface ActiveGifPlayer {
  id: number;
  ownerKey?: string;
  frames: DecodedGifFrame[];
  frameIdx: number;
  elapsedMs: number;
  onFrame: (source: DrawableImageSource) => void;
  cancelled: boolean;
}

let nextPlayerId = 1;
const activePlayers = new Map<number, ActiveGifPlayer>();
const ownerKeyToPlayerId = new Map<string, number>();

export function cancelAnimatedGifOwner(ownerKey: string) {
  const id = ownerKeyToPlayerId.get(ownerKey);
  if (id != null) {
    const p = activePlayers.get(id);
    if (p) p.cancelled = true;
    activePlayers.delete(id);
    ownerKeyToPlayerId.delete(ownerKey);
  }
}

export function cancelAnimatedGifPrefix(prefix: string) {
  for (const [key, id] of [...ownerKeyToPlayerId.entries()]) {
    if (key.startsWith(prefix)) {
      const p = activePlayers.get(id);
      if (p) p.cancelled = true;
      activePlayers.delete(id);
      ownerKeyToPlayerId.delete(key);
    }
  }
}

export function clearAllAnimatedGifs() {
  for (const p of activePlayers.values()) p.cancelled = true;
  activePlayers.clear();
  ownerKeyToPlayerId.clear();
}

/** Avança todos os GIFs animados ativos no Quarto 3D (chamar 1x por frame no animate()!). */
export function tickAllAnimatedGifs(dtMs: number) {
  if (activePlayers.size === 0) return;
  const clampedDt = Math.min(200, Math.max(0, dtMs));
  for (const p of activePlayers.values()) {
    if (p.cancelled || p.frames.length < 2) continue;
    p.elapsedMs += clampedDt;
    const cur = p.frames[p.frameIdx]!;
    if (p.elapsedMs >= cur.delayMs) {
      p.elapsedMs = p.elapsedMs % Math.max(25, cur.delayMs);
      p.frameIdx = (p.frameIdx + 1) % p.frames.length;
      try {
        p.onFrame(p.frames[p.frameIdx]!.canvas);
      } catch {
        // ignora erro transitório de canvas
      }
    }
  }
}

/**
 * Carrega uma imagem estática OU um GIF animado e invoca `onFrame` a cada quadro!
 * Para imagens comuns (JPG/PNG/WebP), dispara `onFrame(img)` 1 única vez sem overhead.
 */
export function loadImageOrAnimatedGif(
  url: string,
  onFrame: (source: DrawableImageSource) => void,
  options: {
    ownerKey?: string;
    onError?: () => void;
  } = {},
): () => void {
  const { ownerKey, onError } = options;
  if (ownerKey) cancelAnimatedGifOwner(ownerKey);

  let cancelled = false;
  let registeredId: number | null = null;

  const loadStaticFallback = () => {
    if (cancelled) return;
    const img = new Image();
    if (!url.startsWith("data:")) img.crossOrigin = "anonymous";
    img.onload = () => {
      if (cancelled) return;
      try {
        onFrame(img);
      } catch {
        // ignora
      }
    };
    img.onerror = () => {
      if (cancelled) return;
      onError?.();
    };
    img.src = url;
  };

  if (isGifUrlOrData(url)) {
    void getCachedGifFrames(url).then((frames) => {
      if (cancelled) return;
      if (!frames || frames.length < 2) {
        loadStaticFallback();
        return;
      }
      const id = nextPlayerId++;
      registeredId = id;
      const player: ActiveGifPlayer = {
        id,
        ownerKey,
        frames,
        frameIdx: 0,
        elapsedMs: 0,
        onFrame,
        cancelled: false,
      };
      if (ownerKey) {
        cancelAnimatedGifOwner(ownerKey);
        ownerKeyToPlayerId.set(ownerKey, id);
      }
      activePlayers.set(id, player);
      try {
        onFrame(frames[0]!.canvas);
      } catch {
        // ignora
      }
    });
  } else {
    loadStaticFallback();
  }

  return () => {
    cancelled = true;
    if (registeredId != null) {
      const p = activePlayers.get(registeredId);
      if (p) p.cancelled = true;
      activePlayers.delete(registeredId);
      if (ownerKey && ownerKeyToPlayerId.get(ownerKey) === registeredId) {
        ownerKeyToPlayerId.delete(ownerKey);
      }
    }
  };
}
