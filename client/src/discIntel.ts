// Inteligência de mídia física (PS1 / PS2 e outros consoles em disco):
// - Detecta automaticamente quantos CDs/DVDs o jogo físico original tinha
//   (ex.: PS1 1 CD fino vs 2/3/4 CDs caixa dupla; PS2 1 DVD vs 2 DVDs)
//   combinando catálogo conhecido + pesquisa online (Wikipedia) + Gemini IA.
// - Procura a imagem real da estampa do disco (CD/DVD) e contracapa real.
// - Gera contracapa estilo varejo realista com sinopse + ficha técnica se
//   nenhuma contracapa real existir na internet.

import { fetchGifAsDataUrl, isGifUrlOrData } from "./animatedGif3d";
import { api } from "./api";
import { downloadArtImage, isPublicHttpUrl, searchArtClient } from "./artClient";
import { searchPhysicalLabelImages } from "./mediaConfig";
import type { BoxFormatKey } from "./supabaseApi";

export interface DiscIntel {
  discCount: number;
  discLabels?: string[];
  discArtUrls?: string[];
  summary?: string | null;
  source: "catalogo" | "wikipedia" | "ia" | "manual";
  note: string;
}

interface KnownMultiDiscEntry {
  aliases: string[];
  formats: BoxFormatKey[];
  discCount: number;
  discLabels?: string[];
  note: string;
}

function norm(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[®™©:'".!?,-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Catálogo rápido dos jogos mais icônicos multi-disco de PS1 e PS2. */
const KNOWN_MULTI_DISC: KnownMultiDiscEntry[] = [
  // PS1 Multi-CD (caixinha dupla grossa!)
  { aliases: ["final fantasy vii", "final fantasy 7", "ff7", "ffvii"], formats: ["ps1"], discCount: 3, discLabels: ["Disc 1", "Disc 2", "Disc 3"], note: "Final Fantasy VII (PS1) original vem em 3 CDs (caixinha dupla)." },
  { aliases: ["final fantasy viii", "final fantasy 8", "ff8", "ffviii"], formats: ["ps1"], discCount: 4, discLabels: ["Disc 1", "Disc 2", "Disc 3", "Disc 4"], note: "Final Fantasy VIII (PS1) original vem em 4 CDs (caixinha dupla)." },
  { aliases: ["final fantasy ix", "final fantasy 9", "ff9", "ffix"], formats: ["ps1"], discCount: 4, discLabels: ["Disc 1", "Disc 2", "Disc 3", "Disc 4"], note: "Final Fantasy IX (PS1) original vem em 4 CDs (caixinha dupla)." },
  { aliases: ["gran turismo 2", "gt2"], formats: ["ps1"], discCount: 2, discLabels: ["Disc 1 · Arcade Mode", "Disc 2 · GT Mode"], note: "Gran Turismo 2 (PS1) vem em 2 CDs: Arcade Mode e GT Mode." },
  { aliases: ["metal gear solid", "mgs", "mgs1"], formats: ["ps1"], discCount: 2, discLabels: ["Disc 1", "Disc 2"], note: "Metal Gear Solid (PS1) original vem em 2 CDs (caixinha dupla)." },
  { aliases: ["resident evil 2", "re2", "biohazard 2"], formats: ["ps1"], discCount: 2, discLabels: ["Disc 1 · Leon", "Disc 2 · Claire"], note: "Resident Evil 2 (PS1) vem em 2 CDs: Leon e Claire." },
  { aliases: ["chrono cross"], formats: ["ps1"], discCount: 2, discLabels: ["Disc 1", "Disc 2"], note: "Chrono Cross (PS1) vem em 2 CDs (caixinha dupla)." },
  { aliases: ["parasite eve"], formats: ["ps1"], discCount: 2, discLabels: ["Disc 1", "Disc 2"], note: "Parasite Eve (PS1) vem em 2 CDs (caixinha dupla)." },
  { aliases: ["parasite eve 2", "parasite eve ii"], formats: ["ps1"], discCount: 2, discLabels: ["Disc 1", "Disc 2"], note: "Parasite Eve II (PS1) vem em 2 CDs (caixinha dupla)." },
  { aliases: ["xenogears"], formats: ["ps1"], discCount: 2, discLabels: ["Disc 1", "Disc 2"], note: "Xenogears (PS1) vem em 2 CDs (caixinha dupla)." },
  { aliases: ["the legend of dragoon", "legend of dragoon"], formats: ["ps1"], discCount: 4, discLabels: ["Disc 1", "Disc 2", "Disc 3", "Disc 4"], note: "The Legend of Dragoon (PS1) vem em 4 CDs (caixinha dupla)." },
  { aliases: ["driver 2"], formats: ["ps1"], discCount: 2, discLabels: ["Disc 1", "Disc 2"], note: "Driver 2 (PS1) vem em 2 CDs (caixinha dupla)." },
  { aliases: ["fear effect"], formats: ["ps1"], discCount: 4, discLabels: ["Disc 1", "Disc 2", "Disc 3", "Disc 4"], note: "Fear Effect (PS1) vem em 4 CDs (caixinha dupla)." },
  { aliases: ["fear effect 2", "fear effect 2 retro helix"], formats: ["ps1"], discCount: 4, discLabels: ["Disc 1", "Disc 2", "Disc 3", "Disc 4"], note: "Fear Effect 2 (PS1) vem em 4 CDs." },
  { aliases: ["koudelka"], formats: ["ps1"], discCount: 4, discLabels: ["Disc 1", "Disc 2", "Disc 3", "Disc 4"], note: "Koudelka (PS1) vem em 4 CDs." },
  { aliases: ["valkyrie profile"], formats: ["ps1"], discCount: 2, discLabels: ["Disc 1", "Disc 2"], note: "Valkyrie Profile (PS1) vem em 2 CDs." },
  { aliases: ["star ocean the second story", "star ocean 2"], formats: ["ps1"], discCount: 2, discLabels: ["Disc 1", "Disc 2"], note: "Star Ocean: The Second Story (PS1) vem em 2 CDs." },
  { aliases: ["oddworld abe s exoddus", "abes exoddus", "abe s exoddus"], formats: ["ps1"], discCount: 2, discLabels: ["Disc 1", "Disc 2"], note: "Oddworld: Abe's Exoddus (PS1) vem em 2 CDs." },
  { aliases: ["wild arms 2"], formats: ["ps1"], discCount: 2, discLabels: ["Disc 1", "Disc 2"], note: "Wild Arms 2 (PS1) vem em 2 CDs." },
  { aliases: ["syphon filter 2"], formats: ["ps1"], discCount: 2, discLabels: ["Disc 1", "Disc 2"], note: "Syphon Filter 2 (PS1) vem em 2 CDs." },
  { aliases: ["galerians"], formats: ["ps1"], discCount: 3, discLabels: ["Disc 1", "Disc 2", "Disc 3"], note: "Galerians (PS1) vem em 3 CDs." },
  { aliases: ["heart of darkness"], formats: ["ps1"], discCount: 2, discLabels: ["Disc 1", "Disc 2"], note: "Heart of Darkness (PS1) vem em 2 CDs." },
  { aliases: ["alone in the dark the new nightmare"], formats: ["ps1"], discCount: 2, discLabels: ["Disc 1 · Carnby", "Disc 2 · Aline"], note: "Alone in the Dark: The New Nightmare (PS1) vem em 2 CDs." },
  { aliases: ["dragon quest vii", "dragon warrior vii", "dragon quest 7"], formats: ["ps1"], discCount: 2, discLabels: ["Disc 1", "Disc 2"], note: "Dragon Quest VII (PS1) vem em 2 CDs." },
  { aliases: ["grandia"], formats: ["ps1"], discCount: 2, discLabels: ["Disc 1", "Disc 2"], note: "Grandia (PS1) vem em 2 CDs." },
  { aliases: ["lunar silver star story complete", "lunar silver star story"], formats: ["ps1"], discCount: 2, discLabels: ["Disc 1", "Disc 2"], note: "Lunar: Silver Star Story Complete (PS1) vem em 2 CDs." },
  { aliases: ["lunar 2 eternal blue complete", "lunar 2"], formats: ["ps1"], discCount: 3, discLabels: ["Disc 1", "Disc 2", "Disc 3"], note: "Lunar 2 (PS1) vem em 3 CDs." },
  { aliases: ["colony wars"], formats: ["ps1"], discCount: 2, discLabels: ["Disc 1", "Disc 2"], note: "Colony Wars (PS1) vem em 2 CDs." },
  { aliases: ["command conquer", "command and conquer", "command conquer red alert"], formats: ["ps1"], discCount: 2, discLabels: ["Disc 1 · GDI / Allied", "Disc 2 · Nod / Soviet"], note: "Command & Conquer (PS1) vem em 2 CDs." },
  { aliases: ["riven", "riven the sequel to myst"], formats: ["ps1"], discCount: 4, discLabels: ["Disc 1", "Disc 2", "Disc 3", "Disc 4"], note: "Riven (PS1) vem em edição multi-disco." },
  { aliases: ["resident evil", "resident evil 1", "resident evil director s cut"], formats: ["ps1"], discCount: 1, discLabels: ["Disc 1"], note: "Resident Evil (PS1) original vem em 1 CD (caixinha fina)." },
  { aliases: ["final fantasy", "final fantasy 1", "final fantasy origins"], formats: ["ps1"], discCount: 1, discLabels: ["Disc 1"], note: "Final Fantasy (PS1) vem em 1 CD (caixinha fina)." },
  { aliases: ["medievil"], formats: ["ps1"], discCount: 1, discLabels: ["Disc 1"], note: "MediEvil (PS1) vem em 1 CD (caixinha fina)." },
  { aliases: ["overboard"], formats: ["ps1"], discCount: 1, discLabels: ["Disc 1"], note: "Overboard! (PS1) vem em 1 CD (caixinha fina)." },

  // PS2 2-DVD (caixinha azul com 2 suportes de disco!)
  { aliases: ["god of war 2", "god of war ii"], formats: ["ps2"], discCount: 2, discLabels: ["Disc 1 · Game", "Disc 2 · Bonus DVD"], note: "God of War II (PS2) vem em edição com 2 DVDs (jogo + bônus)." },
  { aliases: ["devil may cry 2", "dmc2", "dmc 2"], formats: ["ps2"], discCount: 2, discLabels: ["Disc 1 · Dante", "Disc 2 · Lucia"], note: "Devil May Cry 2 (PS2) vem em 2 DVDs: Dante e Lucia." },
  { aliases: ["star ocean till the end of time", "star ocean 3"], formats: ["ps2"], discCount: 2, discLabels: ["Disc 1", "Disc 2"], note: "Star Ocean: Till the End of Time (PS2) vem em 2 DVDs." },
  { aliases: ["metal gear solid 3 subsistence", "mgs3 subsistence"], formats: ["ps2"], discCount: 2, discLabels: ["Disc 1 · Subsistence", "Disc 2 · Persistence"], note: "Metal Gear Solid 3: Subsistence (PS2) vem em 2 DVDs." },
  { aliases: ["shadow hearts covenant", "shadow hearts 2"], formats: ["ps2"], discCount: 2, discLabels: ["Disc 1", "Disc 2"], note: "Shadow Hearts: Covenant (PS2) vem em 2 DVDs." },
  { aliases: ["grandia 3", "grandia iii"], formats: ["ps2"], discCount: 2, discLabels: ["Disc 1", "Disc 2"], note: "Grandia III (PS2) vem em 2 DVDs." },
  { aliases: ["xenosaga episode ii", "xenosaga 2"], formats: ["ps2"], discCount: 2, discLabels: ["Disc 1", "Disc 2"], note: "Xenosaga Episode II (PS2) vem em 2 DVDs." },
  { aliases: ["xenosaga episode iii", "xenosaga 3"], formats: ["ps2"], discCount: 2, discLabels: ["Disc 1", "Disc 2"], note: "Xenosaga Episode III (PS2) vem em 2 DVDs." },
  { aliases: ["onimusha dawn of dreams", "onimusha 4"], formats: ["ps2"], discCount: 2, discLabels: ["Disc 1", "Disc 2"], note: "Onimusha: Dawn of Dreams (PS2) vem em 2 DVDs." },
  { aliases: ["kingdom hearts ii final mix", "kingdom hearts 2 final mix"], formats: ["ps2"], discCount: 2, discLabels: ["Disc 1 · KH II Final Mix", "Disc 2 · Re:Chain of Memories"], note: "Kingdom Hearts II Final Mix+ (PS2) vem em 2 DVDs." },
  { aliases: ["grand theft auto double pack", "gta double pack"], formats: ["ps2"], discCount: 2, discLabels: ["Disc 1 · GTA III", "Disc 2 · Vice City"], note: "GTA Double Pack (PS2) vem em 2 DVDs." },
  { aliases: ["grand theft auto san andreas", "gta san andreas"], formats: ["ps2"], discCount: 1, discLabels: ["DVD-ROM"], note: "GTA: San Andreas (PS2) vem em 1 DVD (caixinha azul padrão)." },
  { aliases: ["god of war", "god of war 1"], formats: ["ps2"], discCount: 1, discLabels: ["DVD-ROM"], note: "God of War (PS2) vem em 1 DVD (caixinha azul padrão)." },
];

export function matchKnownDiscCount(title: string, format: BoxFormatKey): DiscIntel | null {
  const key = norm(title);
  if (!key) return null;
  for (const entry of KNOWN_MULTI_DISC) {
    if (!entry.formats.includes(format)) continue;
    if (entry.aliases.some((a) => norm(a) === key)) {
      return {
        discCount: entry.discCount,
        discLabels: entry.discLabels,
        source: "catalogo",
        note: entry.note,
      };
    }
  }
  return null;
}

/* ---------------- Pesquisa online (Wikipedia) de nº de discos + sinopse ---------------- */

interface WikiGameInfo {
  discCount: number | null;
  summary: string | null;
  year: string | null;
}

async function queryWikipediaDiscAndSummary(
  title: string,
  platform: string | null,
  format: BoxFormatKey,
): Promise<WikiGameInfo> {
  const consoleHint =
    format === "ps1"
      ? "PlayStation"
      : format === "ps2"
        ? "PlayStation 2"
        : platform ?? "";
  const query = `${title} ${consoleHint} video game`.trim();

  try {
    const searchUrl =
      `https://en.wikipedia.org/w/api.php?action=query&format=json&origin=*` +
      `&list=search&srsearch=${encodeURIComponent(query)}&srlimit=3`;
    const sRes = await fetch(searchUrl, { signal: AbortSignal.timeout(7000) });
    if (!sRes.ok) return { discCount: null, summary: null, year: null };
    const sData = (await sRes.json()) as {
      query?: { search?: Array<{ title?: string }> };
    };
    const pageTitle = sData.query?.search?.[0]?.title;
    if (!pageTitle) return { discCount: null, summary: null, year: null };

    // Puxa resumo (intro) + wikitext da infobox pra detectar "2 CD-ROMs", "3 discs", "2 DVDs", etc.!
    const detailUrl =
      `https://en.wikipedia.org/w/api.php?action=query&format=json&origin=*` +
      `&titles=${encodeURIComponent(pageTitle)}&prop=extracts|revisions` +
      `&exintro=1&explaintext=1&rvprop=content&rvslots=main&rvsection=0`;
    const dRes = await fetch(detailUrl, { signal: AbortSignal.timeout(7500) });
    if (!dRes.ok) return { discCount: null, summary: null, year: null };
    const dData = (await dRes.json()) as {
      query?: {
        pages?: Record<
          string,
          {
            extract?: string;
            revisions?: Array<{ slots?: { main?: { "*"?: string } } }>;
          }
        >;
      };
    };
    const page = Object.values(dData.query?.pages ?? {})[0];
    const extract = page?.extract?.trim() || null;
    const wikitext = page?.revisions?.[0]?.slots?.main?.["*"] || "";
    const combined = `${wikitext}\n${extract ?? ""}`;

    // Detecta quantidade de discos (ex.: "3 CDs", "2 CD-ROM", "2 DVDs", "four discs", "two discs")
    let discCount: number | null = null;
    const wordMap: Record<string, number> = {
      two: 2,
      three: 3,
      four: 4,
      five: 4,
      dual: 2,
    };
    const numMatch = combined.match(
      /\b([2-4])\s*(?:×\s*)?(?:cd-?roms?|cds?|dvds?|discs?|disks?)\b/i,
    );
    if (numMatch) {
      discCount = Number(numMatch[1]);
    } else {
      const wordMatch = combined.match(
        /\b(two|three|four|dual)[-\s]+(?:cd-?roms?|cds?|dvds?|discs?|disks?)\b/i,
      );
      if (wordMatch) {
        discCount = wordMap[wordMatch[1]!.toLowerCase()] ?? null;
      } else if (
        format === "ps1" &&
        /\b(?:second disc|disc 2|multi-?disc|multiple discs)\b/i.test(combined)
      ) {
        discCount = 2;
      } else if (
        format === "ps2" &&
        /\b(?:two dvds|2 dvds|second dvd|bonus dvd|disc 2)\b/i.test(combined)
      ) {
        discCount = 2;
      }
    }

    const yearMatch = combined.match(/\b(19[89]\d|20[0-2]\d)\b/);
    return {
      discCount,
      summary: extract ? extract.split(/\n/)[0]?.slice(0, 340) ?? null : null,
      year: yearMatch?.[1] ?? null,
    };
  } catch {
    return { discCount: null, summary: null, year: null };
  }
}

/**
 * Pesquisa completa de mídia física do jogo (nº de CDs/DVDs + arte real do disco +
 * sinopse pra contracapa).
 */
export async function researchGameDiscIntel(args: {
  title: string;
  platform: string | null;
  format: BoxFormatKey;
  searchDiscArt?: boolean;
}): Promise<DiscIntel> {
  const { title, platform, format, searchDiscArt = true } = args;
  const known = matchKnownDiscCount(title, format);

  const [wiki, discImages] = await Promise.all([
    queryWikipediaDiscAndSummary(title, platform, format),
    searchDiscArt &&
    (format === "ps1" ||
      format === "ps2" ||
      format === "ps3" ||
      format === "ps4" ||
      format === "ps5" ||
      format === "dreamcast" ||
      format === "gamecube" ||
      format === "wii" ||
      format === "xbox-classico" ||
      format === "xbox-360" ||
      format === "xbox-one" ||
      format === "xbox-series")
      ? searchPhysicalLabelImages({
          title,
          format,
          platform,
          customQuery: `${title} ${format === "ps1" ? "PS1 PlayStation" : format === "ps2" ? "PS2 PlayStation 2" : platform ?? ""} disc label art`,
        }).catch(() => [])
      : Promise.resolve([]),
  ]);

  const maxDiscs = format === "ps2" ? 2 : 4;
  const detectedCount = known
    ? known.discCount
    : wiki.discCount
      ? Math.max(1, Math.min(maxDiscs, wiki.discCount))
      : 1;

  const discArtUrls = discImages
    .map((img) => img.url)
    .filter(Boolean)
    .slice(0, Math.max(2, detectedCount));

  if (known) {
    return {
      ...known,
      discArtUrls,
      summary: wiki.summary,
    };
  }

  const unitWord = format === "ps1" ? "CD" : format === "ps2" ? "DVD" : "disco";
  const note =
    detectedCount > 1
      ? `IA pesquisou e detectou ${detectedCount} ${unitWord}s pra “${title}” — caixinha multi-disco aplicada!`
      : `IA detectou edição padrão de 1 ${unitWord} pra “${title}”.`;

  return {
    discCount: detectedCount,
    discLabels: Array.from({ length: detectedCount }, (_, i) =>
      detectedCount > 1 ? `Disc ${i + 1} of ${detectedCount}` : `${unitWord.toUpperCase()}`,
    ),
    discArtUrls,
    summary: wiki.summary,
    source: wiki.discCount ? "wikipedia" : "ia",
    note,
  };
}

/** Pesquisa na internet imagens reais de contracapa (usando Gemini/web search da Edge Function). */
export async function searchBackCoverImages(args: {
  title: string;
  platform: string | null;
}): Promise<Array<{ label: string; url: string; source: string }>> {
  const query = `${args.title} ${args.platform ?? ""} back cover case contracapa`.trim();
  try {
    const res = await api.buscarImagensMascote({
      query,
      title: args.title,
      platform: args.platform,
    });
    return res.results.slice(0, 6).map((r) => ({
      label: r.label,
      url: r.url,
      source: r.source,
    }));
  } catch {
    return [];
  }
}

/* ---------------- Gerador de contracapa realista estilo varejo (IA fallback) ---------------- */

function wrapCanvasLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number,
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let curr = "";
  for (const w of words) {
    const test = curr ? `${curr} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && curr) {
      lines.push(curr);
      curr = w;
      if (lines.length >= maxLines - 1) break;
    } else {
      curr = test;
    }
  }
  if (curr && lines.length < maxLines) lines.push(curr);
  return lines;
}

/**
 * Cria uma contracapa de alta resolução no estilo oficial de caixa física
 * (com arte desfocada de fundo, vinheta da capa, sinopse pesquisada do jogo,
 * especificações técnicas do console, selo de classificação e código de barras!)
 * quando nenhuma foto real de contracapa for encontrada na internet.
 */
export async function generateRetailBackCoverDataUrl(args: {
  title: string;
  platform: string | null;
  format: BoxFormatKey;
  frontCoverUrl?: string | null;
  summary?: string | null;
  discCount?: number;
}): Promise<string> {
  const W = 720;
  const H = args.format === "ps1" || args.format === "dreamcast" ? 660 : 1020;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;

  // Paleta autêntica do console
  const isPs2 = args.format === "ps2";
  const isPs1 = args.format === "ps1";
  const accent = isPs2
    ? "#2563eb"
    : isPs1
      ? "#94a3b8"
      : args.format.startsWith("xbox")
        ? "#16a34a"
        : args.format.startsWith("switch")
          ? "#e60012"
          : "#ffb627";

  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, isPs2 ? "#0d1b3e" : "#111422");
  bg.addColorStop(0.55, "#0b0e18");
  bg.addColorStop(1, "#070910");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Carrega capa frontal se disponível pra usar como arte de fundo estilizada + quadros de tela!
  let frontImg: HTMLImageElement | null = null;
  if (args.frontCoverUrl) {
    frontImg = await new Promise<HTMLImageElement | null>((resolve) => {
      const img = new Image();
      if (!args.frontCoverUrl!.startsWith("data:")) img.crossOrigin = "anonymous";
      img.onload = () => resolve(img.naturalWidth > 0 ? img : null);
      img.onerror = () => resolve(null);
      img.src = args.frontCoverUrl!;
    });
  }

  if (frontImg) {
    ctx.save();
    ctx.globalAlpha = 0.22;
    const sc = Math.max(W / frontImg.naturalWidth, H / frontImg.naturalHeight);
    const dw = frontImg.naturalWidth * sc;
    const dh = frontImg.naturalHeight * sc;
    ctx.drawImage(frontImg, (W - dw) / 2, (H - dh) / 2, dw, dh);
    ctx.restore();

    // Vinheta escura pra manter o texto 100% legível
    const vignette = ctx.createLinearGradient(0, 0, 0, H);
    vignette.addColorStop(0, "rgba(8,10,18,0.72)");
    vignette.addColorStop(0.45, "rgba(8,10,18,0.62)");
    vignette.addColorStop(1, "rgba(6,8,14,0.92)");
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, W, H);
  }

  // Faixa superior do console
  ctx.fillStyle = isPs1 ? "#111318" : accent;
  ctx.fillRect(0, 0, W, 76);
  ctx.fillStyle = "#ffffff";
  ctx.font = '900 32px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText((args.platform || args.format).toUpperCase().slice(0, 22), 34, 39);

  if ((args.discCount ?? 1) > 1) {
    ctx.fillStyle = "#ffb627";
    ctx.font = '900 22px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = "right";
    ctx.fillText(`${args.discCount} DISCOS`, W - 34, 39);
  }

  // Título em destaque na contracapa
  ctx.textAlign = "left";
  ctx.fillStyle = "#ffffff";
  ctx.font = '900 44px "Segoe UI", system-ui, sans-serif';
  const titleLines = wrapCanvasLines(ctx, args.title, W - 72, 2);
  let cursorY = 128;
  for (const line of titleLines) {
    ctx.fillText(line, 36, cursorY);
    cursorY += 50;
  }

  // Linha divisória colorida
  ctx.fillStyle = accent;
  ctx.fillRect(36, cursorY - 12, 140, 5);
  cursorY += 22;

  // Miniaturas estilizadas (estilo "screenshots" de contracapa de loja!)
  if (frontImg && H >= 700) {
    const boxY = cursorY;
    const boxH = 190;
    const boxW = (W - 92) / 2;
    const crops: Array<[number, number]> = [
      [0.08, 0.12],
      [0.35, 0.42],
    ];
    crops.forEach(([sx, sy], i) => {
      const bx = 36 + i * (boxW + 20);
      ctx.save();
      ctx.beginPath();
      ctx.rect(bx, boxY, boxW, boxH);
      ctx.clip();
      ctx.drawImage(
        frontImg!,
        frontImg!.naturalWidth * sx,
        frontImg!.naturalHeight * sy,
        frontImg!.naturalWidth * 0.56,
        frontImg!.naturalHeight * 0.44,
        bx,
        boxY,
        boxW,
        boxH,
      );
      ctx.restore();
      ctx.strokeStyle = "rgba(255,255,255,0.45)";
      ctx.lineWidth = 3;
      ctx.strokeRect(bx, boxY, boxW, boxH);
    });
    cursorY += boxH + 34;
  }

  // Sinopse do jogo
  const synopsis =
    args.summary?.trim() ||
    `Viva a experiência completa de ${args.title}${args.platform ? ` no ${args.platform}` : ""}. Explore mundos memoráveis, enfrente desafios épicos e salve seu progresso nesta edição física de colecionador.`;
  ctx.fillStyle = "rgba(240,244,255,0.9)";
  ctx.font = '600 24px "Segoe UI", system-ui, sans-serif';
  const bodyLines = wrapCanvasLines(ctx, synopsis, W - 72, H >= 900 ? 7 : 4);
  for (const line of bodyLines) {
    ctx.fillText(line, 36, cursorY);
    cursorY += 34;
  }

  // Grade técnica inferior (Memory Card / DualShock / Jogadores) + Código de barras!
  const specY = H - 188;
  ctx.fillStyle = "rgba(255,255,255,0.08)";
  ctx.fillRect(36, specY, W - 72, 62);
  ctx.strokeStyle = "rgba(255,255,255,0.22)";
  ctx.lineWidth = 2;
  ctx.strokeRect(36, specY, W - 72, 62);

  const specs = isPs2
    ? ["1-2 JOGADORES", "MEMORY CARD 8MB", "DUALSHOCK 2", `${args.discCount ?? 1} DVD`]
    : isPs1
      ? ["1-2 JOGADORES", "MEMORY CARD 1 BLOCK", "VIBRATION", `${args.discCount ?? 1} CD`]
      : ["EDIÇÃO FÍSICA", "COLECIONADOR", (args.platform || "CONSOLE").toUpperCase().slice(0, 14)];

  const colW = (W - 72) / specs.length;
  ctx.textAlign = "center";
  ctx.fillStyle = "#e2e8f0";
  ctx.font = '800 17px "Segoe UI", system-ui, sans-serif';
  specs.forEach((s, i) => {
    if (i > 0) {
      ctx.fillStyle = "rgba(255,255,255,0.2)";
      ctx.fillRect(36 + i * colW, specY + 8, 2, 46);
    }
    ctx.fillStyle = "#e2e8f0";
    ctx.fillText(s, 36 + i * colW + colW / 2, specY + 32);
  });

  // Selo de classificação à esquerda
  const footY = H - 108;
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(36, footY, 68, 82);
  ctx.fillStyle = "#111111";
  ctx.fillRect(41, footY + 5, 58, 20);
  ctx.fillStyle = "#ffffff";
  ctx.font = '900 13px "Segoe UI", system-ui, sans-serif';
  ctx.fillText("CLASS.", 70, footY + 16);
  ctx.fillStyle = "#111111";
  ctx.font = '900 36px "Segoe UI", system-ui, sans-serif';
  ctx.fillText("T", 70, footY + 56);

  // Código de barras nítido à direita
  const bcX = W - 242;
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(bcX, footY, 206, 82);
  ctx.fillStyle = "#111111";
  let seed = 17;
  for (let i = 0; i < args.title.length; i++) seed = (seed * 33 + args.title.charCodeAt(i)) % 997;
  for (let x = bcX + 14; x < bcX + 192; x += 6) {
    const barW = ((x + seed) % 3 === 0 ? 4 : 2);
    ctx.fillRect(x, footY + 10, barW, 50);
  }
  ctx.font = '700 13px monospace';
  ctx.fillText(`7 11719 ${String(10000 + seed * 9).slice(0, 5)} 4`, bcX + 103, footY + 71);

  return canvas.toDataURL("image/jpeg", 0.88);
}

/* ---------------- Cache local de inteligência de discos por jogo ---------------- */

const DISC_CACHE_KEY = "mjz.discIntel.v1";

export function loadDiscIntelCache(): Record<string, DiscIntel> {
  try {
    const raw = window.localStorage.getItem(DISC_CACHE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Record<string, DiscIntel>;
  } catch {
    return {};
  }
}

export function saveDiscIntelEntry(cacheKey: string, intel: DiscIntel): void {
  try {
    const all = loadDiscIntelCache();
    all[cacheKey] = intel;
    window.localStorage.setItem(DISC_CACHE_KEY, JSON.stringify(all));
  } catch {
    // ignora quota
  }
}

export function discCacheKey(title: string, format: BoxFormatKey): string {
  return `${format}::${norm(title)}`;
}

/* ---------------- Busca ampliada de pôsteres/wallpapers + tratamento HD ---------------- */

export interface PosterCandidate {
  label: string;
  url: string;
  source: string;
}

async function searchWikimediaHighRes(query: string, limit = 8): Promise<PosterCandidate[]> {
  try {
    const url =
      `https://commons.wikimedia.org/w/api.php?action=query&generator=search` +
      `&gsrnamespace=6&gsrsearch=${encodeURIComponent(query)}&gsrlimit=${limit}` +
      `&prop=imageinfo&iiprop=url|mime|size&iiurlwidth=1280&format=json&origin=*`;
    const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
    if (!res.ok) return [];
    const data = (await res.json()) as {
      query?: {
        pages?: Record<
          string,
          {
            title?: string;
            imageinfo?: Array<{ url?: string; thumburl?: string; mime?: string; width?: number }>;
          }
        >;
      };
    };
    const out: PosterCandidate[] = [];
    for (const p of Object.values(data.query?.pages ?? {})) {
      const info = p.imageinfo?.[0];
      const imgUrl = info?.thumburl ?? info?.url;
      if (!imgUrl || !info?.mime?.startsWith("image/") || info.mime === "image/svg+xml") continue;
      if (info.width && info.width < 320) continue;
      out.push({
        label: (p.title ?? "Arte").replace(/^File:/i, "").replace(/\.[^.]+$/, "").slice(0, 50),
        url: imgUrl,
        source: "Wikimedia",
      });
    }
    return out;
  } catch {
    return [];
  }
}

/**
 * Busca ampla de pôsteres / wallpapers (até 24 opções!) combinando múltiplas
 * consultas na IA + busca de capas/fundos + Wikimedia Commons!
 */
export async function searchPosterImagesMany(
  query: string,
  kind: "poster" | "wallpaper" = "poster",
): Promise<PosterCandidate[]> {
  const q = query.trim();
  if (!q) return [];

  const subQueries =
    kind === "wallpaper"
      ? [
          `${q} 4k wallpaper ultrawide HD`,
          `${q} official game art wallpaper desktop`,
          `${q} fanart scenery high resolution`,
        ]
      : [
          `${q} official poster HD art`,
          `${q} key art promo artwork high resolution`,
          `${q} game wallpaper cover art`,
        ];

  const [r1, r2, r3, clientArt, wiki] = await Promise.all([
    api
      .buscarImagensMascote({ query: subQueries[0]!, title: q })
      .catch(() => ({ results: [] })),
    api
      .buscarImagensMascote({ query: subQueries[1]!, title: q })
      .catch(() => ({ results: [] })),
    api
      .buscarImagensMascote({ query: subQueries[2]!, title: q })
      .catch(() => ({ results: [] })),
    searchArtClient({ title: q, platform: null, releaseYear: null }).catch(() => null),
    searchWikimediaHighRes(`${q} ${kind === "wallpaper" ? "wallpaper" : "poster"}`, 6),
  ]);

  const seen = new Set<string>();
  const out: PosterCandidate[] = [];
  const pushUnique = (url: string | null | undefined, label: string, source: string) => {
    const clean = url?.trim();
    if (!clean || seen.has(clean)) return;
    seen.add(clean);
    out.push({ url: clean, label, source });
  };

  for (const batch of [r1.results, r2.results, r3.results]) {
    for (const item of batch ?? []) {
      pushUnique(item.url, item.label, item.source);
    }
  }
  for (const r of clientArt?.results ?? []) {
    pushUnique(r.frontUrl, r.label, r.source);
  }
  for (const b of clientArt?.backdrops ?? []) {
    pushUnique(b.url, b.label, b.source);
  }
  for (const w of wiki) {
    pushUnique(w.url, w.label, w.source);
  }

  return out.slice(0, 24);
}

/**
 * Carrega imagem externa (com fallback via proxy Edge Function se CORS bloquear),
 * faz upscaling HD (até 1440px) + tratamento de nitidez (Unsharp Mask) e
 * micro-contraste/vibrância pra pôsteres e papéis de parede ficarem super nítidos!
 */
export async function enhanceImageToHD(
  sourceUrlOrData: string,
  opts: { targetMaxDim?: number; sharpen?: number; cropBottomRatio?: number } = {},
): Promise<string> {
  const targetMax = opts.targetMaxDim ?? 1440;
  const sharpenAmt = opts.sharpen ?? 0.48;
  const cropBottom = Math.max(0, Math.min(0.2, opts.cropBottomRatio ?? 0));
  const trimmed = sourceUrlOrData.trim();
  if (!trimmed) return trimmed;

  // Se for GIF animado, NUNCA passa pelo canvas estático (senão congela no frame 1!) — preserva os quadros!
  if (isGifUrlOrData(trimmed)) {
    if (trimmed.startsWith("data:image/gif")) return trimmed;
    const gifData = await fetchGifAsDataUrl(trimmed, (u) => api.baixarImagemExterna(u));
    if (gifData) return gifData;
    return trimmed;
  }

  // 1. Garante Data URL legível em canvas (sem taint de CORS!)
  let safeSrc = trimmed;
  if (!trimmed.startsWith("data:") && isPublicHttpUrl(trimmed)) {
    try {
      const b64 = await downloadArtImage(trimmed, targetMax);
      safeSrc = `data:image/jpeg;base64,${b64}`;
    } catch {
      try {
        const blob = await api.baixarImagemExterna(trimmed);
        if (blob) {
          safeSrc = await new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(String(reader.result));
            reader.onerror = () => reject(new Error("read fail"));
            reader.readAsDataURL(blob);
          });
          if (safeSrc.startsWith("data:image/gif")) return safeSrc;
        }
      } catch {
        return trimmed;
      }
    }
  }

  // 2. Carrega a imagem em HTMLImageElement
  const img = await new Promise<HTMLImageElement | null>((resolve) => {
    const el = new Image();
    if (!safeSrc.startsWith("data:")) el.crossOrigin = "anonymous";
    el.onload = () => resolve(el.naturalWidth > 0 ? el : null);
    el.onerror = () => resolve(null);
    el.src = safeSrc;
  });
  if (!img) return safeSrc;

  // 3. Calcula dimensão HD alvo (com recorte inferior opcional pra remover marca d'água + upscale suave em 2 etapas!)
  const origW = img.naturalWidth;
  const origH = Math.max(1, Math.round(img.naturalHeight * (1 - cropBottom)));
  const maxOrig = Math.max(origW, origH);
  const desiredMax = Math.min(targetMax, Math.max(1080, maxOrig));
  const scale = desiredMax / maxOrig;
  const dstW = Math.max(1, Math.round(origW * scale));
  const dstH = Math.max(1, Math.round(origH * scale));

  let srcCanvas: HTMLCanvasElement | HTMLImageElement = img;
  let drawFullSource = cropBottom === 0;
  if (scale > 1.35 || cropBottom > 0) {
    const mid = document.createElement("canvas");
    const midScale = scale > 1.35 ? Math.sqrt(scale) : 1;
    mid.width = Math.max(1, Math.round(origW * midScale));
    mid.height = Math.max(1, Math.round(origH * midScale));
    const mctx = mid.getContext("2d")!;
    mctx.imageSmoothingEnabled = true;
    mctx.imageSmoothingQuality = "high";
    mctx.drawImage(img, 0, 0, origW, origH, 0, 0, mid.width, mid.height);
    srcCanvas = mid;
    drawFullSource = true;
  }

  const canvas = document.createElement("canvas");
  canvas.width = dstW;
  canvas.height = dstH;
  const ctx = canvas.getContext("2d")!;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  if (drawFullSource) {
    ctx.drawImage(srcCanvas, 0, 0, dstW, dstH);
  } else {
    ctx.drawImage(img, 0, 0, origW, origH, 0, 0, dstW, dstH);
  }

  // 4. Filtro de nitidez Unsharp Mask (kernel 3×3) + leve boost de contraste/cor HD!
  try {
    const imgData = ctx.getImageData(0, 0, dstW, dstH);
    const src = imgData.data;
    const out = new Uint8ClampedArray(src.length);
    const w4 = dstW * 4;

    for (let y = 0; y < dstH; y++) {
      const yPrev = y > 0 ? y - 1 : 0;
      const yNext = y < dstH - 1 ? y + 1 : dstH - 1;
      for (let x = 0; x < dstW; x++) {
        const xPrev = x > 0 ? x - 1 : 0;
        const xNext = x < dstW - 1 ? x + 1 : dstW - 1;
        const idx = y * w4 + x * 4;
        const iU = yPrev * w4 + x * 4;
        const iD = yNext * w4 + x * 4;
        const iL = y * w4 + xPrev * 4;
        const iR = y * w4 + xNext * 4;

        for (let c = 0; c < 3; c++) {
          const center = src[idx + c]!;
          const avg = (src[iU + c]! + src[iD + c]! + src[iL + c]! + src[iR + c]!) * 0.25;
          // Nitidez controlada (evita ruído excessivo em áreas lisas)
          const diff = center - avg;
          const sharp = Math.abs(diff) > 3 ? center + diff * sharpenAmt : center;
          // Leve S-curve de micro-contraste (1.06x) pra dar aparência de impressão HD
          const contrasted = (sharp - 128) * 1.06 + 128;
          out[idx + c] = contrasted < 0 ? 0 : contrasted > 255 ? 255 : contrasted;
        }
        out[idx + 3] = src[idx + 3]!;
      }
    }
    imgData.data.set(out);
    ctx.putImageData(imgData, 0, 0);
    return canvas.toDataURL("image/jpeg", 0.92);
  } catch {
    return safeSrc;
  }
}
