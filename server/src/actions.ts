// Ações da coleção de jogos do Lucas (zerados, rezerados, platinados, infinitos).

import { defineAction, z, type ActionsModule, type Ctx } from "../../local-sdk/server";
import { asc, eq, or } from "drizzle-orm";
import * as schema from "./schema";

const sectionSchema = z.enum(["zerados", "rezerados", "platinados", "infinitos"]);
// Formato físico da caixinha 3D; nulo = automático pela plataforma.
const boxFormatSchema = z
  .enum([
    "padrao",
    "ps1",
    "ps2",
    "ps3",
    "ps4",
    "ps5",
    "xbox-classico",
    "xbox-360",
    "xbox-one",
    "nes",
    "snes",
    "n64",
    "gamecube",
    "wii",
    "wii-u",
    "switch",
    "game-boy",
    "gba",
    "ds",
    "3ds",
    "master-system",
    "mega-drive",
    "saturn",
    "dreamcast",
    "atari-2600",
    "pc",
    "celular",
  ])
  .nullable();
const isoDay = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Use uma data válida.")
  .nullable();

// Bonequinho 3D sob medida (pedido do Lucas em 28/12/2026): a IA do app
// identifica o jogo (título + plataforma + ano de lançamento) e descreve
// o personagem/elemento icônico dele nestes campos; o cliente monta o
// modelo low-poly cel-shading a partir da descrição e ela fica guardada
// no registro, sem regenerar a cada abertura do card.
const hexColor = z.string().regex(/^#[0-9a-fA-F]{6}$/);
const mascotSpecSchema = z.object({
  name: z.string().trim().min(1).max(60),
  description: z.string().trim().max(200),
  archetype: z.enum([
    "humanoide",
    "animal",
    "robo",
    "fantasma",
    "veiculo",
    "criatura",
    "objeto",
    "monstro",
  ]),
  bodyColor: hexColor,
  accentColor: hexColor,
  skinColor: hexColor,
  hairColor: hexColor,
  hairStyle: z.enum([
    "nenhum",
    "curto",
    "longo",
    "espetado",
    "moicano",
    "coque",
    "careca",
    "rabo-de-cavalo",
  ]),
  hat: z.enum([
    "nenhum",
    "bone",
    "capacete",
    "capacete-samurai",
    "chapeu-pirata",
    "chapeu-cowboy",
    "coroa",
    "capuz",
    "chapeu-mago",
    "chifres",
    "orelhas",
    "antena",
    "faixa",
  ]),
  outfit: z.enum([
    "armadura",
    "terno",
    "tunica",
    "casual",
    "uniforme",
    "roupa-espacial",
    "corrida",
    "kimono",
    "capa",
  ]),
  prop: z.enum([
    "nenhum",
    "espada",
    "katana",
    "arma",
    "cajado",
    "escudo",
    "machado",
    "arco",
    "martelo",
    "chave",
    "gema",
    "bola",
    "skate",
    "lanterna",
  ]),
  accessory: z.enum([
    "nenhum",
    "capa",
    "asas",
    "rabo",
    "cachecol",
    "oculos",
    "tapa-olho",
    "barba",
    "mascara",
    "brilho",
  ]),
  animation: z.enum(["pulando", "flutuando", "balancando", "girando", "acenando"]),
});
type MascotSpec = z.infer<typeof mascotSpecSchema>;

function parseMascotSpec(value: string | null): MascotSpec | null {
  if (!value) return null;
  try {
    const parsed = mascotSpecSchema.safeParse(JSON.parse(value));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

const gameInput = {
  section: sectionSchema,
  title: z.string().trim().min(1, "Escreve o nome do jogo.").max(160),
  finishedOn: isoDay,
  hoursSeconds: z.number().int().min(0).max(100_000_000).nullable(),
  platform: z.string().trim().max(60).nullable(),
  rating: z.number().int().min(1).max(5).nullable(),
  genre: z.string().trim().max(80).nullable(),
  developer: z.string().trim().max(120).nullable(),
  releaseOn: isoDay,
  replayNumber: z.number().int().min(1).max(999).nullable(),
  platinumTotal: z.number().int().min(0).max(9999).nullable(),
  coverUrl: z.string().trim().max(2000).nullable(),
  coverBackUrl: z.string().trim().max(2000).nullable(),
  // De onde veio a foto: link colado na mão, opção da busca que o Lucas
  // escolheu, ou opção que a busca automática deixou marcada sozinha.
  // Só a automática pode ser trocada pela arte real já conhecida do jogo.
  coverChoice: z.enum(["manual", "search", "auto"]).nullable(),
  coverBackChoice: z.enum(["manual", "search", "auto"]).nullable(),
  // Miniatura já baixada e guardada pelo servidor na busca: ao salvar, a
  // mesma imagem guardada vira a capa/contracapa/fundo, sem baixar de novo
  // (e sem depender da URL externa, que o celular do Lucas não exibia).
  coverPreviewKey: z.string().trim().max(200).nullable(),
  coverBackPreviewKey: z.string().trim().max(200).nullable(),
  backdropPreviewKey: z.string().trim().max(200).nullable(),
  // Bytes da imagem já baixados e reduzidos pelo navegador do Lucas
  // (base64, JPEG): na cópia publicada pelo link o servidor não baixa
  // imagem de fora, então quem baixa é o celular e o servidor só guarda.
  coverImageData: z.string().max(3_000_000).nullable(),
  coverBackImageData: z.string().max(3_000_000).nullable(),
  backdropImageData: z.string().max(3_000_000).nullable(),
  // Arte temática de fundo do card 3D: imagem diferente da capa e da
  // contracapa (cenário/screenshot do jogo), da busca ou de link manual.
  backdropUrl: z.string().trim().max(2000).nullable(),
  backdropChoice: z.enum(["manual", "search", "auto"]).nullable(),
  boxFormat: boxFormatSchema,
  // Bonequinho sob medida que a busca/IA já gerou pra esse jogo; nulo =
  // o servidor gera ao salvar (jogo fora da biblioteca de personagens).
  mascotSpec: mascotSpecSchema.nullable(),
  themeUrl: z
    .string()
    .trim()
    .max(2000)
    .refine(
      (v) => v === "" || /^https?:\/\//i.test(v),
      "O link da música precisa começar com http ou https.",
    )
    .nullable(),
};

const gameOut = z.object({
  id: z.number(),
  section: sectionSchema,
  title: z.string(),
  finishedOn: z.string().nullable(),
  hoursSeconds: z.number().nullable(),
  platform: z.string().nullable(),
  rating: z.number().nullable(),
  genre: z.string().nullable(),
  developer: z.string().nullable(),
  releaseOn: z.string().nullable(),
  replayNumber: z.number().nullable(),
  platinumTotal: z.number().nullable(),
  coverKey: z.string().nullable(),
  coverUrl: z.string().nullable(),
  coverBackUrl: z.string().nullable(),
  backdropUrl: z.string().nullable(),
  boxFormat: boxFormatSchema,
  themeUrl: z.string().nullable(),
  mascotSpec: mascotSpecSchema.nullable(),
});

type GameRow = typeof schema.games.$inferSelect;

async function toOut(ctx: Ctx, row: GameRow): Promise<z.infer<typeof gameOut>> {
  return {
    id: row.id,
    section: row.section,
    title: row.title,
    finishedOn: row.finishedOn,
    hoursSeconds: row.hoursSeconds,
    platform: row.platform,
    rating: row.rating,
    genre: row.genre,
    developer: row.developer,
    releaseOn: row.releaseOn,
    replayNumber: row.replayNumber,
    platinumTotal: row.platinumTotal,
    coverKey: row.coverKey,
    coverUrl: row.coverBlobKey ? await ctx.blobs.getUrl(row.coverBlobKey) : null,
    coverBackUrl: row.coverBackBlobKey
      ? await ctx.blobs.getUrl(row.coverBackBlobKey)
      : null,
    backdropUrl: row.backdropBlobKey
      ? await ctx.blobs.getUrl(row.backdropBlobKey)
      : null,
    boxFormat: (row.boxFormat as z.infer<typeof boxFormatSchema>) ?? null,
    themeUrl: row.themeUrl,
    mascotSpec: parseMascotSpec(row.mascotSpec),
  };
}

interface FetchedImage {
  bytes: ArrayBuffer;
  type: string;
  ext: string;
}

// Baixa uma imagem e confere o conteúdo de verdade (assinatura do arquivo),
// não só o cabeçalho: link que devolve HTML/erro não vira capa quebrada.
async function fetchImageBytes(
  url: string,
  maxBytes = 10 * 1024 * 1024,
  timeoutMs = 20_000,
): Promise<FetchedImage | null> {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return null;
  }
  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return null;
  try {
    const res = await fetch(parsed.toString(), {
      headers: {
        "User-Agent": "Mozilla/5.0",
        Accept: "image/png,image/jpeg,image/gif,image/webp,image/*;q=0.5",
      },
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!res.ok) return null;
    const bytes = await res.arrayBuffer();
    if (bytes.byteLength === 0 || bytes.byteLength > maxBytes) return null;
    const head = new Uint8Array(bytes.slice(0, 16));
    const isJpeg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
    const isPng =
      head[0] === 0x89 && head[1] === 0x50 && head[2] === 0x4e && head[3] === 0x47;
    const isGif = head[0] === 0x47 && head[1] === 0x49 && head[2] === 0x46;
    const isWebp =
      head[0] === 0x52 && head[1] === 0x49 && head[2] === 0x46 && head[3] === 0x46 &&
      head[8] === 0x57 && head[9] === 0x45 && head[10] === 0x42 && head[11] === 0x50;
    if (isJpeg) return { bytes, type: "image/jpeg", ext: "jpg" };
    if (isPng) return { bytes, type: "image/png", ext: "png" };
    if (isGif) return { bytes, type: "image/gif", ext: "gif" };
    if (isWebp) return { bytes, type: "image/webp", ext: "webp" };
    return null;
  } catch {
    return null;
  }
}

// Miniatura da busca: o servidor baixa e confere a imagem e devolve os
// bytes embutidos na resposta (data URI), pro formulário exibir sem
// depender da URL externa — que no Galaxy A20s do Lucas só mostrava o
// ícone de imagem quebrada (relato com print em 28/12/2026). A prévia
// NÃO fica guardada no app: antes ela ia pra blob e nunca era apagada,
// então uma busca qualquer (ex.: capa de jogo adulto que o Lucas só
// pesquisou, sem cadastrar) ficava morando na coleção e travava a
// publicação/compartilhamento do espaço na verificação de imagem
// (28/12/2026). Ao salvar, o servidor baixa a arte escolhida de novo
// pela URL e guarda só ela, como capa do jogo. Opção cuja imagem não
// baixa/conferiu nem entra na lista.
async function previewImage(
  _ctx: Ctx,
  url: string | string[],
): Promise<{ key: string; previewUrl: string } | null> {
  try {
    // Tenta a miniatura e, se ela falhar, a imagem original (e vice-versa):
    // uma fonte só tropeçando não pode fazer a capa sumir das opções.
    // Sem serviço externo de imagem no meio: um proxy de terceiros aqui
    // travou a publicação do espaço ("armazenamento externo não
    // compatível", 28/12/2026). Imagem grande demais pra embutir na
    // resposta (caixa do Libretro tem ~500 KB) não vira data URI: o
    // formulário exibe a URL direta da fonte, que carrega sem CORS.
    let image: FetchedImage | null = null;
    for (const candidateUrl of Array.isArray(url) ? url : [url]) {
      image = await fetchImageBytes(candidateUrl, 2 * 1024 * 1024, 10_000);
      if (image) break;
    }
    if (!image || image.bytes.byteLength > 450 * 1024) return null;
    const bytes = new Uint8Array(image.bytes);
    let binary = "";
    const chunk = 0x8000;
    for (let i = 0; i < bytes.length; i += chunk) {
      binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
    }
    return {
      key: "",
      previewUrl: `data:${image.type};base64,${btoa(binary)}`,
    };
  } catch {
    return null;
  }
}

// Limpeza das prévias antigas: apaga blobs "previews/" que nenhum jogo
// usa como capa/contracapa/fundo. Eram miniaturas de buscas passadas
// guardadas pra sempre (ver acima) e travavam a publicação do espaço.
// Prévia que virou arte de um jogo cadastrado é mantida. Roda ao listar
// a coleção; depois da primeira limpeza a lista vem vazia e custa nada.
async function limparPreviewsOrfas(ctx: Ctx, rows: GameRow[]): Promise<void> {
  try {
    const previews = await ctx.blobs.list("previews/");
    if (previews.length === 0) return;
    const emUso = new Set<string>();
    for (const row of rows) {
      if (row.coverBlobKey) emUso.add(row.coverBlobKey);
      if (row.coverBackBlobKey) emUso.add(row.coverBackBlobKey);
      if (row.backdropBlobKey) emUso.add(row.backdropBlobKey);
    }
    await Promise.all(
      previews
        .filter((preview) => !emUso.has(preview.key))
        .map((preview) => ctx.blobs.delete(preview.key).catch(() => undefined)),
    );
  } catch {
    // Limpeza é manutenção: se falhar, a coleção abre do mesmo jeito.
  }
}

// Chave de miniatura vinda do formulário só vale se for uma prévia que o
// próprio servidor guardou (prefixo + imagem conferida no blob).
async function validPreviewKey(
  ctx: Ctx,
  key: string | null,
): Promise<string | null> {
  const cleanKey = key?.trim();
  // Prévia da busca ou arte já guardada de outro registro do mesmo jogo
  // (contracapa reaproveitada das opções do formulário).
  if (
    !cleanKey ||
    (!cleanKey.startsWith("previews/") && !cleanKey.startsWith("covers/"))
  ) {
    return null;
  }
  const head = await ctx.blobs.head(cleanKey).catch(() => null);
  return head && head.contentType.startsWith("image/") ? cleanKey : null;
}

// Baixa a capa que o Lucas colou e guarda os bytes no próprio app.
// Devolve a chave do blob, ou null com o motivo em `error`.
async function fetchCover(
  ctx: Ctx,
  gameId: number,
  url: string,
  kind: "front" | "back" | "backdrop" = "front",
): Promise<{ key: string | null; error: string | null }> {
  const label =
    kind === "back" ? "contracapa" : kind === "backdrop" ? "arte de fundo" : "capa";
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return { key: null, error: `Esse link da ${label} não parece válido.` };
  }
  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    return {
      key: null,
      error: `O link da ${label} precisa começar com http ou https.`,
    };
  }
  // Mesmo arquivo do GitHub pelo espelho público, se a fonte direta
  // tropeçar (o navegador usa o mesmo espelho: raw.githubusercontent
  // não libera a leitura dos bytes, só a exibição).
  const candidates = [parsed.toString()];
  const parts = parsed.pathname.split("/").filter(Boolean);
  if (parsed.hostname === "raw.githubusercontent.com" && parts.length >= 4) {
    const [owner, repo, branch, ...rest] = parts;
    candidates.push(
      `https://cdn.jsdelivr.net/gh/${owner}/${repo}@${branch}/${rest.join("/")}`,
    );
  }
  let image: FetchedImage | null = null;
  for (const candidate of candidates) {
    image = await fetchImageBytes(candidate);
    if (image) break;
  }
  if (!image) return { key: null, error: `Não consegui baixar essa ${label}.` };
  try {
    const key = `covers/${gameId}-${kind}-${Date.now()}.${image.ext}`;
    await ctx.blobs.put(key, image.bytes, { contentType: image.type });
    return { key, error: null };
  } catch {
    return { key: null, error: `Não consegui baixar essa ${label}.` };
  }
}

// Guarda os bytes que o navegador já baixou e reduziu (base64). É o
// caminho principal desde 28/12/2026: na cópia publicada pelo link, o
// servidor não conseguia baixar a capa de fora — a busca voltava sem
// capa e o link manual não aplicava nada — enquanto o celular do Lucas
// alcança as fontes normalmente. Confere a assinatura do arquivo igual
// ao download do servidor: base64 que não é imagem não vira capa.
async function storeArtData(
  ctx: Ctx,
  gameId: number,
  data: string,
  kind: "front" | "back" | "backdrop",
): Promise<{ key: string | null; error: string | null }> {
  const label =
    kind === "back" ? "contracapa" : kind === "backdrop" ? "arte de fundo" : "capa";
  try {
    const base64 = data.replace(/^data:image\/[a-z+]+;base64,/i, "").trim();
    const binary = atob(base64);
    if (binary.length === 0 || binary.length > 2_500_000) {
      return { key: null, error: `Não consegui guardar essa ${label}.` };
    }
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    const isJpeg = bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
    const isPng =
      bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47;
    const isGif = bytes[0] === 0x47 && bytes[1] === 0x49 && bytes[2] === 0x46;
    const isWebp =
      bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 &&
      bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50;
    const type = isJpeg
      ? "image/jpeg"
      : isPng
        ? "image/png"
        : isGif
          ? "image/gif"
          : isWebp
            ? "image/webp"
            : null;
    if (!type) return { key: null, error: `Não consegui guardar essa ${label}.` };
    const ext = type === "image/jpeg" ? "jpg" : type.slice("image/".length);
    const key = `covers/${gameId}-${kind}-${Date.now()}.${ext}`;
    await ctx.blobs.put(key, bytes, { contentType: type });
    return { key, error: null };
  } catch {
    return { key: null, error: `Não consegui guardar essa ${label}.` };
  }
}

// Guarda a arte escolhida: bytes baixados pelo navegador têm prioridade;
// senão reaproveita a miniatura que o servidor já baixou e conferiu;
// senão baixa do link informado (caminho antigo, reserva).
async function storeArt(
  ctx: Ctx,
  gameId: number,
  url: string,
  kind: "front" | "back" | "backdrop",
  previewKey: string | null,
  imageData?: string | null,
): Promise<{ key: string | null; error: string | null }> {
  if (imageData) return storeArtData(ctx, gameId, imageData, kind);
  const preview = await validPreviewKey(ctx, previewKey);
  if (preview) return { key: preview, error: null };
  return fetchCover(ctx, gameId, url, kind);
}

function clean(value: string | null): string | null {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
}

// ---------------------------------------------------------------------------
// Arte real já conhecida do jogo (correção pedida pelo Lucas em 28/12/2026):
// ele adicionou o Planet Zoo de novo em Infinitos e o registro novo ficou
// com a contracapa criada pelo app, enquanto o Planet Zoo de Zerados tem a
// contracapa física real embutida. Agora, ao adicionar ou editar um jogo com
// título igual (ou muito parecido) ao de um jogo que já tem capa/contracapa
// real — embutida nos 7 originais ou guardada em blob na coleção — o app
// reaproveita a mesma arte, em qualquer seção. A contracapa criada continua
// só como reserva, quando não há arte real conhecida nem link manual.
// Escolha explícita do Lucas (link colado ou foto da busca que ele tocou)
// sempre vale; só a foto que a busca automática marcou sozinha é trocada.
// ---------------------------------------------------------------------------

// Títulos dos 7 jogos com arte embutida no app (frente, contracapa real,
// música tema e arte do card, mapeados por cover_key no cliente).
const BUILTIN_ART_TITLES: Record<string, string[]> = {
  ff1: ["Final Fantasy 1", "Final Fantasy I", "Final Fantasy"],
  re1: ["Resident Evil 1", "Resident Evil I", "Resident Evil"],
  "ac-origins": ["Assassin's Creed Origins"],
  tales: ["Tales of Symphonia", "Tales of Symphonia Chronicles"],
  "planet-zoo": ["Planet Zoo"],
  fallout3: ["Fallout 3"],
  "007": ["007 First Light"],
  // Clássico de PS2 (2005) com capa/contracapa reais, cenário da Grécia
  // antiga e tema embutidos — correção do registro do Lucas em 28/12/2026.
  "god-of-war-1": ["God of War 1", "God of War I", "God of War"],
  // Clássico de PS2 (2001) com capa/contracapa reais e cenário do
  // Samanosuke embutidos — correção do registro do Lucas em 28/12/2026.
  onimusha: ["Onimusha", "Onimusha Warlords"],
};

const EDITION_PHRASES = [
  "game of the year edition",
  "game of the year",
  "definitive edition",
  "complete edition",
  "console edition",
  "deluxe edition",
  "ultimate edition",
  "gold edition",
  "special edition",
  "anniversary edition",
  "enhanced edition",
  "collector s edition",
  "goty edition",
  "goty",
  "edition",
];

const ROMAN_NUMERALS: Record<string, string> = {
  i: "1", ii: "2", iii: "3", iv: "4", v: "5", vi: "6", vii: "7",
  viii: "8", ix: "9", x: "10", xi: "11", xii: "12", xiii: "13",
  xiv: "14", xv: "15", xvi: "16",
};

// Chave de comparação de título: sem acento/caixa/pontuação, sem sufixo de
// edição ("Planet Zoo Console Edition" = "Planet Zoo") e com algarismo
// romano virando número ("Final Fantasy I" = "Final Fantasy 1").
function titleMatchKey(title: string): string {
  let key = ` ${normalizeText(title)} `;
  for (const phrase of EDITION_PHRASES) {
    key = key.replaceAll(` ${phrase} `, " ");
  }
  const tokens = key
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((token) => ROMAN_NUMERALS[token] ?? token);
  if (tokens[0] === "the") tokens.shift();
  // "God of War 1" é o primeiro God of War: o "1" final não separa o jogo
  // do título sem número (vale pra Final Fantasy 1, Resident Evil 1 etc.).
  if (tokens.length > 2 && tokens[tokens.length - 1] === "1") tokens.pop();
  return tokens.join(" ");
}

// Mesmo jogo? Igual depois da limpeza, ou quase igual palavra a palavra.
// Conservador de propósito: "Assassin's Creed" não casa com "Assassin's
// Creed Origins", nem "Super Mario World" com "Super Mario World 2".
function sameGameTitle(a: string, b: string): boolean {
  const ka = titleMatchKey(a);
  const kb = titleMatchKey(b);
  if (!ka || !kb) return false;
  // Sem espaço também casa: "Leaf Green" digitado é o "LeafGreen" oficial.
  if (ka === kb || ka.replaceAll(" ", "") === kb.replaceAll(" ", "")) return true;
  const tokensA = new Set(ka.split(" "));
  const tokensB = new Set(kb.split(" "));
  let common = 0;
  for (const token of tokensA) if (tokensB.has(token)) common++;
  return common / (tokensA.size + tokensB.size - common) >= 0.8;
}

function builtinArtKeyFor(
  title: string,
  platform?: string | null,
  releaseYear?: number | null,
): string | null {
  const key = titleMatchKey(title);
  for (const [coverKey, titles] of Object.entries(BUILTIN_ART_TITLES)) {
    if (!titles.some((alias) => titleMatchKey(alias) === key)) continue;
    if (coverKey === "god-of-war-1") {
      // "God of War" sem número também é o jogo de 2018: a arte clássica
      // só vale com o "1" no título, plataforma da era do PS2/PS3 ou ano
      // de lançamento da era clássica (pedido do Lucas: o ano filtra).
      if (releaseYear != null && releaseYear >= 2018) return null;
      const hasNumber = /\b(1|i)\s*$/i.test(title.trim());
      const p = normalizeText(platform ?? "");
      const classicPlatform = /\bps2\b|playstation 2|\bps3\b|playstation 3/.test(p);
      const classicYear = releaseYear != null && releaseYear <= 2013;
      if (!hasNumber && !classicPlatform && !classicYear) return null;
    }
    if (coverKey === "onimusha") {
      // Onimusha: Way of the Sword é outro jogo (2026); o Warlords
      // original é o de 2001 (relançado em 2019, mesma arte vale).
      if (releaseYear != null && releaseYear >= 2024) return null;
    }
    return coverKey;
  }
  return null;
}

interface KnownArt {
  coverKey: string | null;
  frontBlobKey: string | null;
  backBlobKey: string | null;
  backdropBlobKey: string | null;
}

// Arte real já conhecida desse título: a embutida dos 7 originais ou a
// guardada em outro registro da coleção (qualquer seção). Blob é
// compartilhado pela mesma chave entre os registros do mesmo jogo; a
// exclusão confere referências antes de apagar (ver deleteGame).
async function findKnownArt(
  ctx: Ctx,
  title: string,
  excludeId?: number,
  platform?: string | null,
  releaseYear?: number | null,
): Promise<KnownArt | null> {
  const rows = await ctx
    .db<typeof schema>()
    .select()
    .from(schema.games)
    .orderBy(asc(schema.games.id));
  const candidates = rows.filter(
    (row) =>
      row.id !== excludeId &&
      sameGameTitle(row.title, title) &&
      (row.coverKey || row.coverBlobKey || row.coverBackBlobKey || row.backdropBlobKey),
  );
  const builtinKey = builtinArtKeyFor(title, platform, releaseYear);
  if (builtinKey) {
    // Registro da coleção com essa arte embutida pode ter frente/verso
    // próprios por cima dela; reaproveita os dois. Sem ele, vale a
    // arte embutida pura (mesmo que o original tenha sido removido).
    const preferred = candidates.find((row) => row.coverKey === builtinKey);
    return {
      coverKey: builtinKey,
      frontBlobKey: preferred?.coverBlobKey ?? null,
      backBlobKey: preferred?.coverBackBlobKey ?? null,
      backdropBlobKey: preferred?.backdropBlobKey ?? null,
    };
  }
  if (candidates.length === 0) return null;
  const completeness = (row: GameRow) =>
    (row.coverKey ? 2 : 0) +
    (row.coverBlobKey ? 1 : 0) +
    (row.coverBackBlobKey ? 2 : 0) +
    (row.backdropBlobKey ? 1 : 0);
  const best = [...candidates].sort(
    (a, b) => completeness(b) - completeness(a) || a.id - b.id,
  )[0];
  if (!best) return null;
  return {
    coverKey: best.coverKey,
    frontBlobKey: best.coverBlobKey,
    backBlobKey: best.coverBackBlobKey,
    backdropBlobKey: best.backdropBlobKey,
  };
}

// ---------------------------------------------------------------------------
// Busca automática de arte do jogo (pedido do Lucas: o próprio app vai atrás
// da foto, sem ele precisar colar link). Fontes públicas e estáveis, testadas
// em 27/12/2026:
// - Libretro Thumbnails (GitHub): caixa original dos consoles retrô, pelo
//   nome do jogo na pasta do sistema da plataforma informada.
// - Steam (loja): capinha vertical + gênero/desenvolvedora/lançamento.
// - Wikipedia (pt/en): imagem principal do artigo do jogo.
// - App Store (iTunes Search): ícone/arte de jogo de celular.
// - YouTube: sugestão de música tema (link editável no formulário).
// A busca só devolve opções; a imagem escolhida é baixada e guardada no app
// pelo mesmo caminho do link manual (fetchCover), sem depender do link.
// ---------------------------------------------------------------------------

const artResult = z.object({
  id: z.string(),
  label: z.string(),
  source: z.string(),
  frontUrl: z.string(),
  backUrl: z.string().nullable(),
  // Miniatura servida pelo próprio app (blob), pra exibir no celular sem
  // depender da URL externa; previewKey reaproveita a imagem ao salvar.
  previewUrl: z.string(),
  previewKey: z.string(),
  backPreviewUrl: z.string().nullable(),
  backPreviewKey: z.string().nullable(),
});
type ArtResult = z.infer<typeof artResult>;
// Candidato antes de baixar/conferir a miniatura no servidor.
type ArtCandidate = Omit<
  ArtResult,
  "previewUrl" | "previewKey" | "backPreviewUrl" | "backPreviewKey"
> & { previewSourceUrl?: string; year?: number | null };

// Arte temática de fundo do card: cenário/screenshot do jogo, imagem
// diferente da capa e da contracapa (pedido do Lucas em 28/12/2026).
const backdropResult = z.object({
  id: z.string(),
  label: z.string(),
  source: z.string(),
  url: z.string(),
  previewUrl: z.string(),
  previewKey: z.string(),
});
type BackdropResult = z.infer<typeof backdropResult>;
type BackdropCandidate = Omit<BackdropResult, "previewUrl" | "previewKey"> & {
  previewSourceUrl?: string;
};

const artSuggestion = z.object({
  genre: z.string().nullable(),
  developer: z.string().nullable(),
  releaseOn: z.string().nullable(),
  themeTitle: z.string().nullable(),
  themeUrl: z.string().nullable(),
});
type ArtSuggestion = z.infer<typeof artSuggestion>;

// ---------------------------------------------------------------------------
// Identificação do jogo (pedido do Lucas em 28/12/2026): a "IA por trás"
// lê título + plataforma + ano de lançamento pra saber exatamente de qual
// jogo ele tá falando — "God of War" com PS2 ou lançamento 2005 é o
// clássico; 2018 é o novo. Três camadas, da mais certa pra mais aberta:
// 1. Catálogo de jogos conhecidos abaixo (inclui os ambíguos de mesmo
//    nome em eras diferentes e contracapas reais verificadas).
// 2. IA (ctx.inference) identificando o jogo e descrevendo o bonequinho
//    sob medida dele — caminho principal fora do catálogo/biblioteca.
// 3. Busca nas fontes (Libretro/Steam/Wikipedia/App Store) filtrada pela
//    plataforma e pelo ano identificados.
// O formulário mostra qual jogo foi entendido pra ele conferir; se houver
// ambiguidade sem ano/plataforma, mostra as opções por ano/era pra tocar.
// ---------------------------------------------------------------------------

interface CatalogGame {
  aliases: string[];
  title: string;
  platform: string;
  year: number;
  genre: string;
  developer: string;
  character: string;
  // Capa real verificada do jogo conhecido: entra como primeira opção da
  // busca, pra título+plataforma+ano exatos nunca caírem em "não achei"
  // só porque Libretro/Wikipedia não têm ou falharam (Fallout 3 PS3 2008
  // não tem caixa no Libretro — relato do Lucas em 28/12/2026).
  frontCover?: { label: string; url: string; source: string; previewUrl?: string };
  backCover?: { label: string; url: string; source: string; previewUrl?: string };
}

const GAME_CATALOG: CatalogGame[] = [
  { aliases: ["God of War", "God of War 1"], title: "God of War", platform: "PS2", year: 2005, genre: "Ação/Aventura", developer: "Santa Monica Studio", character: "Kratos", frontCover: { label: "Caixa de PS2 (USA)", url: "https://raw.githubusercontent.com/libretro-thumbnails/Sony_-_PlayStation_2/master/Named_Boxarts/God%20of%20War%20(USA).png", source: "caixa física" }, backCover: { label: "Verso PS2 (USA)", url: "https://i.ebayimg.com/images/g/ziYAAOSwKHxj2uNL/s-l1200.jpg", source: "caixa física" } },
  { aliases: ["God of War"], title: "God of War", platform: "PS4", year: 2018, genre: "Ação/Aventura", developer: "Santa Monica Studio", character: "Kratos" },
  { aliases: ["God of War Ragnarök", "God of War Ragnarok"], title: "God of War Ragnarök", platform: "PS5", year: 2022, genre: "Ação/Aventura", developer: "Santa Monica Studio", character: "Kratos" },
  { aliases: ["Onimusha", "Onimusha Warlords"], title: "Onimusha: Warlords", platform: "PS2", year: 2001, genre: "Ação/Aventura", developer: "Capcom", character: "Samanosuke Akechi", frontCover: { label: "Caixa de PS2 (USA)", url: "https://raw.githubusercontent.com/libretro-thumbnails/Sony_-_PlayStation_2/master/Named_Boxarts/Onimusha%20-%20Warlords%20(USA).png", source: "caixa física" }, backCover: { label: "Verso PS2 (USA)", url: "https://www.blueroms.ws/static/game/3122/imgs/covers/cover2.jpg", source: "caixa física" } },
  { aliases: ["Onimusha 2", "Onimusha 2 Samurai's Destiny"], title: "Onimusha 2: Samurai's Destiny", platform: "PS2", year: 2002, genre: "Ação/Aventura", developer: "Capcom", character: "Jubei Yagyu" },
  { aliases: ["Onimusha 3", "Onimusha 3 Demon Siege"], title: "Onimusha 3: Demon Siege", platform: "PS2", year: 2004, genre: "Ação/Aventura", developer: "Capcom", character: "Samanosuke Akechi" },
  { aliases: ["Tomb Raider"], title: "Tomb Raider", platform: "PS1", year: 1996, genre: "Ação/Aventura", developer: "Core Design", character: "Lara Croft" },
  { aliases: ["Tomb Raider"], title: "Tomb Raider", platform: "PS3", year: 2013, genre: "Ação/Aventura", developer: "Crystal Dynamics", character: "Lara Croft" },
  { aliases: ["Doom"], title: "Doom", platform: "PC", year: 1993, genre: "Tiro", developer: "id Software", character: "Doomguy" },
  { aliases: ["Doom"], title: "Doom", platform: "PS4", year: 2016, genre: "Tiro", developer: "id Software", character: "Doom Slayer" },
  { aliases: ["Prince of Persia"], title: "Prince of Persia", platform: "PC", year: 1989, genre: "Plataforma", developer: "Brøderbund", character: "O Príncipe" },
  { aliases: ["Prince of Persia The Sands of Time"], title: "Prince of Persia: The Sands of Time", platform: "PS2", year: 2003, genre: "Ação/Aventura", developer: "Ubisoft Montreal", character: "O Príncipe" },
  { aliases: ["Prince of Persia"], title: "Prince of Persia", platform: "PS3", year: 2008, genre: "Ação/Aventura", developer: "Ubisoft Montreal", character: "O Príncipe" },
  { aliases: ["Alone in the Dark"], title: "Alone in the Dark", platform: "PC", year: 1992, genre: "Terror", developer: "Infogrames", character: "Edward Carnby" },
  { aliases: ["Alone in the Dark"], title: "Alone in the Dark", platform: "PS3", year: 2008, genre: "Terror", developer: "Eden Games", character: "Edward Carnby" },
  { aliases: ["Prey"], title: "Prey", platform: "Xbox 360", year: 2006, genre: "Tiro", developer: "Human Head Studios", character: "Tommy" },
  { aliases: ["Prey"], title: "Prey", platform: "PS4", year: 2017, genre: "Tiro", developer: "Arkane Studios", character: "Morgan Yu" },
  { aliases: ["Resident Evil", "Resident Evil 1"], title: "Resident Evil", platform: "PS1", year: 1996, genre: "Terror", developer: "Capcom", character: "Jill Valentine", frontCover: { label: "Caixa de PS1 (PAL)", url: "https://secondhand-gaming.de/cdn/shop/files/Sony_PS1_Spiel_Resident_Evil.jpg?v=1792649843&width=1200", source: "caixa física" }, backCover: { label: "Verso PS1 (USA)", url: "https://psxdatacenter.com/images/hires/U/R/SLUS-00170/SLUS-00170-B-ALL.jpg", source: "caixa física" } },
  { aliases: ["Resident Evil 2"], title: "Resident Evil 2", platform: "PS1", year: 1998, genre: "Terror", developer: "Capcom", character: "Leon S. Kennedy" },
  { aliases: ["Resident Evil 4"], title: "Resident Evil 4", platform: "PS2", year: 2005, genre: "Terror", developer: "Capcom", character: "Leon S. Kennedy" },
  { aliases: ["Final Fantasy", "Final Fantasy 1"], title: "Final Fantasy", platform: "NES", year: 1987, genre: "J-RPG", developer: "Square", character: "Guerreiro da Luz", frontCover: { label: "Caixa de PS1 (Japão)", url: "https://psxdatacenter.com/images/hires/J/F/SLPS-03430/SLPS-03430-F-ALL.jpg", source: "caixa física" }, backCover: { label: "Verso PS1 (Japão)", url: "https://psxdatacenter.com/images/hires/J/F/SLPS-03430/SLPS-03430-B-ALL.jpg", source: "caixa física" } },
  { aliases: ["Final Fantasy VII", "Final Fantasy 7"], title: "Final Fantasy VII", platform: "PS1", year: 1997, genre: "J-RPG", developer: "Square", character: "Cloud Strife" },
  { aliases: ["Final Fantasy X", "Final Fantasy 10"], title: "Final Fantasy X", platform: "PS2", year: 2001, genre: "J-RPG", developer: "Square", character: "Tidus" },
  { aliases: ["Chrono Trigger"], title: "Chrono Trigger", platform: "SNES", year: 1995, genre: "J-RPG", developer: "Square", character: "Crono" },
  { aliases: ["Super Mario World"], title: "Super Mario World", platform: "SNES", year: 1990, genre: "Plataforma", developer: "Nintendo", character: "Mario" },
  { aliases: ["Sonic the Hedgehog 2", "Sonic 2"], title: "Sonic the Hedgehog 2", platform: "Mega Drive", year: 1992, genre: "Plataforma", developer: "Sega", character: "Sonic" },
  { aliases: ["The Legend of Zelda Ocarina of Time", "Zelda Ocarina of Time"], title: "The Legend of Zelda: Ocarina of Time", platform: "Nintendo 64", year: 1998, genre: "Aventura", developer: "Nintendo", character: "Link" },
  { aliases: ["The Legend of Zelda Breath of the Wild", "Zelda Breath of the Wild"], title: "The Legend of Zelda: Breath of the Wild", platform: "Switch", year: 2017, genre: "Aventura", developer: "Nintendo", character: "Link" },
  { aliases: ["Pokemon Red", "Pokémon Red"], title: "Pokémon Red", platform: "Game Boy", year: 1996, genre: "RPG", developer: "Game Freak", character: "Pikachu" },
  // Pokémon de GBA: o arquivo da caixa no Libretro é No-Intro
  // ("Pokemon - LeafGreen Version (USA, Europe).png") e o Lucas digita
  // "Pokémon Leaf Green" — sem catalogar, a busca caía em "não achei capa
  // confiável" mesmo com título+plataforma+ano exatos (28/12/2026).
  // URLs conferidas com HEAD (200, image/png) e a contracapa do LeafGreen
  // conferida visualmente (scan limpo da caixa americana).
  { aliases: ["Pokemon Leaf Green", "Pokémon Leaf Green", "Pokemon LeafGreen", "Pokémon LeafGreen", "Pokemon LeafGreen Version"], title: "Pokémon LeafGreen", platform: "GBA", year: 2004, genre: "RPG", developer: "Game Freak", character: "Venusaur", frontCover: { label: "Caixa de GBA (USA, Europe)", url: "https://raw.githubusercontent.com/libretro-thumbnails/Nintendo_-_Game_Boy_Advance/master/Named_Boxarts/Pokemon%20-%20LeafGreen%20Version%20(USA%2C%20Europe).png", source: "caixa física" }, backCover: { label: "Verso GBA (USA)", url: "https://www.icollecteverything.com/images/videogame/main/120/1205648_2.jpg", source: "caixa física" } },
  { aliases: ["Pokemon Fire Red", "Pokémon Fire Red", "Pokemon FireRed", "Pokémon FireRed", "Pokemon FireRed Version"], title: "Pokémon FireRed", platform: "GBA", year: 2004, genre: "RPG", developer: "Game Freak", character: "Charizard", frontCover: { label: "Caixa de GBA (USA, Europe)", url: "https://raw.githubusercontent.com/libretro-thumbnails/Nintendo_-_Game_Boy_Advance/master/Named_Boxarts/Pokemon%20-%20FireRed%20Version%20(USA%2C%20Europe).png", source: "caixa física" } },
  { aliases: ["Pokemon Emerald", "Pokémon Emerald", "Pokemon Emerald Version"], title: "Pokémon Emerald", platform: "GBA", year: 2004, genre: "RPG", developer: "Game Freak", character: "Rayquaza", frontCover: { label: "Caixa de GBA (USA, Europe)", url: "https://raw.githubusercontent.com/libretro-thumbnails/Nintendo_-_Game_Boy_Advance/master/Named_Boxarts/Pokemon%20-%20Emerald%20Version%20(USA%2C%20Europe).png", source: "caixa física" } },
  { aliases: ["Pokemon Ruby", "Pokémon Ruby", "Pokemon Ruby Version"], title: "Pokémon Ruby", platform: "GBA", year: 2002, genre: "RPG", developer: "Game Freak", character: "Groudon", frontCover: { label: "Caixa de GBA (USA, Europe)", url: "https://raw.githubusercontent.com/libretro-thumbnails/Nintendo_-_Game_Boy_Advance/master/Named_Boxarts/Pokemon%20-%20Ruby%20Version%20(USA%2C%20Europe).png", source: "caixa física" } },
  { aliases: ["Pokemon Sapphire", "Pokémon Sapphire", "Pokemon Sapphire Version"], title: "Pokémon Sapphire", platform: "GBA", year: 2002, genre: "RPG", developer: "Game Freak", character: "Kyogre", frontCover: { label: "Caixa de GBA (USA, Europe)", url: "https://raw.githubusercontent.com/libretro-thumbnails/Nintendo_-_Game_Boy_Advance/master/Named_Boxarts/Pokemon%20-%20Sapphire%20Version%20(USA%2C%20Europe).png", source: "caixa física" } },
  { aliases: ["Metal Gear Solid"], title: "Metal Gear Solid", platform: "PS1", year: 1998, genre: "Furtivo", developer: "Konami", character: "Solid Snake" },
  { aliases: ["Castlevania Symphony of the Night"], title: "Castlevania: Symphony of the Night", platform: "PS1", year: 1997, genre: "Ação/RPG", developer: "Konami", character: "Alucard" },
  { aliases: ["Devil May Cry"], title: "Devil May Cry", platform: "PS2", year: 2001, genre: "Ação", developer: "Capcom", character: "Dante" },
  { aliases: ["Kingdom Hearts"], title: "Kingdom Hearts", platform: "PS2", year: 2002, genre: "RPG de ação", developer: "Square", character: "Sora" },
  { aliases: ["Shadow of the Colossus"], title: "Shadow of the Colossus", platform: "PS2", year: 2005, genre: "Aventura", developer: "Team Ico", character: "Wander" },
  { aliases: ["Grand Theft Auto San Andreas", "GTA San Andreas"], title: "Grand Theft Auto: San Andreas", platform: "PS2", year: 2004, genre: "Ação/Aventura", developer: "Rockstar North", character: "CJ" },
  { aliases: ["Grand Theft Auto V", "GTA V", "GTA 5"], title: "Grand Theft Auto V", platform: "PS3", year: 2013, genre: "Ação/Aventura", developer: "Rockstar North", character: "Michael, Franklin e Trevor" },
  { aliases: ["Red Dead Redemption"], title: "Red Dead Redemption", platform: "PS3", year: 2010, genre: "Ação/Aventura", developer: "Rockstar San Diego", character: "John Marston" },
  { aliases: ["Red Dead Redemption 2"], title: "Red Dead Redemption 2", platform: "PS4", year: 2018, genre: "Ação/Aventura", developer: "Rockstar Games", character: "Arthur Morgan" },
  { aliases: ["The Witcher 3", "The Witcher 3 Wild Hunt"], title: "The Witcher 3: Wild Hunt", platform: "PS4", year: 2015, genre: "RPG", developer: "CD Projekt Red", character: "Geralt de Rívia" },
  { aliases: ["Dark Souls"], title: "Dark Souls", platform: "PS3", year: 2011, genre: "RPG de ação", developer: "FromSoftware", character: "Chosen Undead" },
  { aliases: ["Elden Ring"], title: "Elden Ring", platform: "PS5", year: 2022, genre: "RPG de ação", developer: "FromSoftware", character: "Tarnished" },
  { aliases: ["Bloodborne"], title: "Bloodborne", platform: "PS4", year: 2015, genre: "RPG de ação", developer: "FromSoftware", character: "Hunter" },
  { aliases: ["Sekiro", "Sekiro Shadows Die Twice"], title: "Sekiro: Shadows Die Twice", platform: "PS4", year: 2019, genre: "Ação/Aventura", developer: "FromSoftware", character: "Wolf" },
  { aliases: ["Ghost of Tsushima"], title: "Ghost of Tsushima", platform: "PS4", year: 2020, genre: "Ação/Aventura", developer: "Sucker Punch", character: "Jin Sakai" },
  { aliases: ["Hollow Knight"], title: "Hollow Knight", platform: "PC", year: 2017, genre: "Metroidvania", developer: "Team Cherry", character: "The Knight" },
  { aliases: ["Undertale"], title: "Undertale", platform: "PC", year: 2015, genre: "RPG", developer: "Toby Fox", character: "Sans" },
  { aliases: ["Cuphead"], title: "Cuphead", platform: "PC", year: 2017, genre: "Plataforma/Tiro", developer: "Studio MDHR", character: "Cuphead" },
  { aliases: ["Celeste"], title: "Celeste", platform: "PC", year: 2018, genre: "Plataforma", developer: "Maddy Makes Games", character: "Madeline" },
  { aliases: ["Digimon World"], title: "Digimon World", platform: "PS1", year: 1999, genre: "RPG", developer: "Bandai", character: "Agumon" },
  { aliases: ["Minecraft"], title: "Minecraft", platform: "PC", year: 2011, genre: "Sandbox", developer: "Mojang", character: "Creeper" },
  { aliases: ["Assassin's Creed Origins"], title: "Assassin's Creed Origins", platform: "Xbox One", year: 2017, genre: "RPG", developer: "Ubisoft Montreal", character: "Bayek", frontCover: { label: "Capa de Xbox One", url: "https://cdn.awsli.com.br/2500x2500/53/53761/produto/19075342/27269371ac.jpg", source: "caixa física" }, backCover: { label: "Verso Xbox One", url: "https://m.media-amazon.com/images/I/A1KP3lC0rUL.jpg", source: "caixa física" } },
  { aliases: ["Fallout 3"], title: "Fallout 3", platform: "PS3", year: 2008, genre: "RPG", developer: "Bethesda", character: "Vault Boy", frontCover: { label: "Caixa de PS3", url: "https://www.gamebuy.ru/sites/default/files/files/fallout-3-ps3_playstation-3_cover_0.jpg", source: "caixa física" }, backCover: { label: "Verso PS3 (Game of the Year)", url: "https://m.media-amazon.com/images/I/9158LoOopTL.jpg", source: "caixa física", previewUrl: "https://m.media-amazon.com/images/I/9158LoOopTL._SL500_.jpg" } },
  { aliases: ["Tales of Symphonia"], title: "Tales of Symphonia", platform: "PS3", year: 2003, genre: "J-RPG", developer: "Bandai Namco", character: "Noishe", frontCover: { label: "Caixa de PS3 (Chronicles)", url: "https://cdn11.bigcommerce.com/s-kzjsut/images/stencil/1280x1280/products/2817/14296/91Y97bRtLRL._SL1500___19576.1614965971.jpg?c=2?imbypass=on", source: "caixa física" } },
  { aliases: ["Planet Zoo"], title: "Planet Zoo", platform: "PC", year: 2019, genre: "Gerenciamento", developer: "Frontier", character: "Leão", frontCover: { label: "Capa do Planet Zoo", url: "https://upload.wikimedia.org/wikipedia/pt/a/aa/Planet_Zoo_capa_digital.jpg", source: "capa oficial" } },
  { aliases: ["007 First Light"], title: "007 First Light", platform: "PC", year: 2026, genre: "Ação/Aventura", developer: "IO Interactive", character: "James Bond", frontCover: { label: "Capa do 007 First Light", url: "https://upload.wikimedia.org/wikipedia/pt/2/2b/007_First_Light_%282026%29_cover.jpg", source: "capa oficial" }, backCover: { label: "Verso PS5", url: "https://static.loombard.pl/library/2026/8/31/12/md_qsePakLJ1TMb6xOU1dLTL6pVn3X2A6hgMbpTqirt.webp/gra-na-ps5-007-first-light-ean-gtin-884095225308", source: "caixa física" } },
];

interface CatalogMatch {
  variant: CatalogGame | null;
  alternatives: CatalogGame[];
  conflict: string | null;
}

// Casa o título com o catálogo e desempata pela plataforma e pelo ano:
// "God of War" + PS2/2005 = clássico; + 2018 = novo; sem nenhum dos
// dois, devolve as alternativas pra ele tocar na certa.
function catalogIdentify(
  title: string,
  platform: string | null,
  releaseYear: number | null,
): CatalogMatch {
  const key = titleMatchKey(title);
  const matches = GAME_CATALOG.filter((game) =>
    game.aliases.some(
      (alias) =>
        titleMatchKey(alias) === key ||
        // "Leaf Green" digitado casa com o alias "LeafGreen" oficial.
        titleMatchKey(alias).replaceAll(" ", "") === key.replaceAll(" ", ""),
    ),
  );
  if (matches.length === 0) return { variant: null, alternatives: [], conflict: null };
  if (matches.length === 1) return { variant: matches[0] ?? null, alternatives: [], conflict: null };
  const systemLabel = libretroSystem(platform)?.label ?? null;
  const scored = matches.map((game) => {
    let score = 0;
    if (releaseYear != null) {
      const diff = Math.abs(game.year - releaseYear);
      if (diff <= 1) score += 4;
      else if (diff <= 3) score += 1;
      else score -= 4;
    }
    if (systemLabel) {
      if (game.platform === systemLabel) score += 3;
      else if (
        // PS2 joga o clássico; PS4/PS5 jogam o novo (retrocompatível).
        (systemLabel === "PS5" && game.platform === "PS4") ||
        (systemLabel === "PS4" && game.year >= 2013)
      ) {
        score += 1;
      } else {
        score -= 3;
      }
    }
    return { game, score };
  });
  scored.sort((a, b) => b.score - a.score);
  const best = scored[0];
  const second = scored[1];
  if (best && second && best.score > second.score && best.score > 0) {
    const conflict =
      releaseYear != null &&
      systemLabel != null &&
      best.game.platform !== systemLabel &&
      Math.abs(best.game.year - releaseYear) <= 1
        ? `O ano ${releaseYear} é do jogo de ${best.game.platform} — confere a plataforma, porque na era do ${systemLabel} esse título é outro jogo.`
        : null;
    return { variant: best.game, alternatives: [], conflict };
  }
  return { variant: null, alternatives: matches, conflict: null };
}

// Franquias com bonequinho próprio na biblioteca do cliente (espelho de
// mascotKindOf no App): pra esses, a IA não precisa gerar um sob medida.
const LIBRARY_MASCOT_PATTERNS: RegExp[] = [
  /god of war|kratos/, /onimusha|samanosuke/, /\bmario\b|luigi|donkey kong|yoshi|wario/,
  /sonic/, /zelda|\blink\b|hyrule/, /pokemon|pikachu/, /kirby/, /mega ?man|rockman/,
  /metroid|samus/, /crash bandicoot|\bcrash\b/, /spyro/, /pac ?man/, /minecraft|creeper/,
  /street fighter|\bryu\b/, /mortal kombat|scorpion|sub zero/, /witcher|geralt/,
  /tomb raider|lara croft/, /\bhalo\b|master chief/, /devil may cry|\bdante\b/,
  /dragon quest/, /resident evil/, /assassin/, /fallout/, /007|james bond/,
  /planet zoo|\bzoo\b/, /final fantasy/, /tales of/, /metal gear|solid snake/,
  /castlevania|alucard/, /kingdom hearts/, /shadow of the colossus/,
  /chrono trigger/, /digimon|agumon/, /dragon ball|goku/, /naruto/, /one piece|luffy/,
  /batman/, /spider ?man|homem aranha/, /star wars|darth vader/, /undertale|sans/,
  /hollow knight/, /cuphead/, /rayman/, /ratchet/, /sly cooper/, /jak and daxter/,
  /banjo/, /\bdoom\b/, /prince of persia/,
];

function hasLibraryMascot(title: string): boolean {
  const normalized = normalizeText(title);
  return LIBRARY_MASCOT_PATTERNS.some((pattern) => pattern.test(normalized));
}

const aiIdentificationSchema = z.object({
  canonicalTitle: z.string().trim().min(1).max(160),
  platform: z.string().trim().max(60).nullable(),
  releaseYear: z.number().int().min(1950).max(2100).nullable(),
  genre: z.string().trim().max(80).nullable(),
  developer: z.string().trim().max(120).nullable(),
  character: z.string().trim().max(80).nullable(),
  confidence: z.enum(["alta", "media", "baixa"]),
  note: z.string().trim().max(280),
  mascot: mascotSpecSchema,
});
type AiIdentification = z.infer<typeof aiIdentificationSchema>;

// A IA lê título + plataforma + ano e devolve qual jogo é esse e como é
// o bonequinho dele. Falhou ou demorou: devolve null e o app cai pro
// catálogo/biblioteca/genérico por tema — nunca bonequinho nada a ver.
async function identifyWithAi(
  ctx: Ctx,
  input: {
    title: string;
    platform: string | null;
    releaseYear: number | null;
    genre: string | null;
    developer: string | null;
  },
): Promise<AiIdentification | null> {
  const prompt = [
    "Você identifica videogames para um aplicativo pessoal de coleção de jogos zerados, em português brasileiro.",
    `Jogo cadastrado: título "${input.title}"` +
      (input.platform ? `, plataforma "${input.platform}"` : ", plataforma não informada") +
      (input.releaseYear
        ? `, ano de lançamento informado ${input.releaseYear}`
        : ", ano de lançamento não informado") +
      (input.genre ? `, gênero "${input.genre}"` : "") +
      (input.developer ? `, desenvolvedora "${input.developer}"` : "") +
      ".",
    "Identifique exatamente qual jogo é esse. A plataforma e o ano de lançamento informados são a verdade e desempatam títulos iguais de eras diferentes (ex.: God of War de PS2/2005 é o clássico; God of War de 2018 é o novo). Se o título for ambíguo e não houver plataforma nem ano, escolha o mais famoso, marque a confiança como media ou baixa e explique na nota quais são as outras possibilidades e que informar o ano ou a plataforma resolve.",
    "canonicalTitle: nome oficial completo do jogo. platform: plataforma original dele. releaseYear: ano do lançamento original. genre e developer: do jogo identificado. character: protagonista ou elemento mais icônico dele. note: uma frase curta em português explicando como você identificou (citando plataforma/ano quando eles desempataram).",
    "mascot: descrição de um bonequinho chibi 3D low-poly cel-shading desse personagem/elemento, pra montar por código. name é o nome do personagem (ou um nome temático em português se o jogo for desconhecido). Cores fiéis ao personagem em hexadecimal. hat, outfit, prop e accessory devem ser os itens mais reconhecíveis dele (ex.: Onimusha = Samanosuke, samurai de armadura vermelha com katana: archetype humanoide, outfit armadura ou kimono, prop katana, cabelo preto espetado). Se o jogo for desconhecido ou inventado, crie um bonequinho pelo tema que o título e o gênero entregam (pirata, cowboy, robô, vampiro, soldado, mago, samurai, carrinho de corrida...), sem inventar um personagem famoso que não é dele.",
  ].join("\n\n");
  try {
    return await ctx.inference.complete(prompt, {
      schema: aiIdentificationSchema,
      timeout_secs: 30,
    });
  } catch {
    return null;
  }
}

function normalizeText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[®™©]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

// Quanto o nome encontrado combina com o título digitado (0 a 1).
function titleScore(title: string, candidate: string): number {
  const a = normalizeText(title);
  const b = normalizeText(candidate);
  if (!a || !b) return 0;
  if (a === b) return 1;
  if (b.includes(a) || a.includes(b)) return 0.85;
  const tokensA = new Set(a.split(" "));
  const tokensB = new Set(b.split(" "));
  let common = 0;
  for (const t of tokensA) if (tokensB.has(t)) common++;
  return common / Math.max(tokensA.size, tokensB.size);
}

async function fetchJson<T>(url: string, timeoutMs = 12_000): Promise<T | null> {
  try {
    const res = await fetch(url, {
      headers: { "User-Agent": "Mozilla/5.0", Accept: "application/json" },
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

async function imageExists(url: string): Promise<boolean> {
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const res = await fetch(url, {
        method: "HEAD",
        headers: { "User-Agent": "Mozilla/5.0" },
        signal: AbortSignal.timeout(10_000),
      });
      const type = res.headers.get("content-type") ?? "";
      if (res.ok && type.startsWith("image/")) return true;
      // Host que recusa HEAD (403/405) pode servir a imagem no GET normal:
      // confere sem baixar o arquivo inteiro.
      if (res.status === 403 || res.status === 405 || res.status === 501) {
        const get = await fetch(url, {
          headers: { "User-Agent": "Mozilla/5.0", Range: "bytes=0-1023" },
          signal: AbortSignal.timeout(10_000),
        }).catch(() => null);
        const getType = get?.headers.get("content-type") ?? "";
        await get?.body?.cancel().catch(() => undefined);
        return Boolean(get?.ok && getType.startsWith("image/"));
      }
      if (res.status < 500) return false;
      // 5xx passageiro (já visto no GitHub): tenta mais uma vez.
    } catch {
      if (attempt === 1) return false;
    }
  }
  return false;
}

// Plataforma digitada -> pasta do sistema no Libretro Thumbnails.
function libretroSystem(platform: string | null): { repo: string; label: string } | null {
  if (!platform) return null;
  const p = ` ${normalizeText(platform)} `;
  const has = (...words: string[]) => words.some((w) => p.includes(w));
  if (has(" ps5", "playstation 5")) return { repo: "Sony_-_PlayStation_5", label: "PS5" };
  if (has(" ps4", "playstation 4")) return { repo: "Sony_-_PlayStation_4", label: "PS4" };
  if (has(" ps3", "playstation 3")) return { repo: "Sony_-_PlayStation_3", label: "PS3" };
  if (has(" ps2", "playstation 2")) return { repo: "Sony_-_PlayStation_2", label: "PS2" };
  if (has(" psp", "playstation portable")) return { repo: "Sony_-_PlayStation_Portable", label: "PSP" };
  if (has(" ps1", "psx", "playstation 1", " playstation ")) return { repo: "Sony_-_PlayStation", label: "PS1" };
  if (has("xbox 360")) return { repo: "Microsoft_-_Xbox_360", label: "Xbox 360" };
  if (has("xbox one", "xbox series")) return { repo: "Microsoft_-_Xbox_One", label: "Xbox One" };
  if (has("xbox")) return { repo: "Microsoft_-_Xbox", label: "Xbox clássico" };
  if (has("wii u")) return { repo: "Nintendo_-_Wii_U", label: "Wii U" };
  if (has(" wii")) return { repo: "Nintendo_-_Wii", label: "Wii" };
  if (has("switch")) return { repo: "Nintendo_-_Nintendo_Switch", label: "Switch" };
  if (has("gamecube", "game cube")) return { repo: "Nintendo_-_GameCube", label: "GameCube" };
  if (has("nintendo 64", " n64")) return { repo: "Nintendo_-_Nintendo_64", label: "Nintendo 64" };
  if (has("snes", "super nintendo", "super famicom"))
    return { repo: "Nintendo_-_Super_Nintendo_Entertainment_System", label: "SNES" };
  if (has(" nes", "nintendinho", "famicom"))
    return { repo: "Nintendo_-_Nintendo_Entertainment_System", label: "NES" };
  if (has("3ds")) return { repo: "Nintendo_-_Nintendo_3DS", label: "3DS" };
  if (has("game boy advance", " gba")) return { repo: "Nintendo_-_Game_Boy_Advance", label: "GBA" };
  if (has("game boy", "gameboy")) return { repo: "Nintendo_-_Game_Boy", label: "Game Boy" };
  if (has(" ds", "nintendo ds")) return { repo: "Nintendo_-_Nintendo_DS", label: "DS" };
  if (has("mega drive", "megadrive", "genesis")) return { repo: "Sega_-_Mega_Drive_-_Genesis", label: "Mega Drive" };
  if (has("master system")) return { repo: "Sega_-_Master_System_-_Mark_III", label: "Master System" };
  if (has("saturn")) return { repo: "Sega_-_Saturn", label: "Saturn" };
  if (has("dreamcast")) return { repo: "Sega_-_Dreamcast", label: "Dreamcast" };
  if (has("atari 2600", "atari")) return { repo: "Atari_-_2600", label: "Atari 2600" };
  return null;
}

// Nome do arquivo no Libretro: ":" vira " -", "&" e outros símbolos viram
// "_" e acento sai ("Pokémon" digitado é o arquivo "Pokemon - ..." — sem
// tirar o acento, a caixa do LeafGreen nunca era achada, 28/12/2026).
function libretroName(title: string): string {
  return title
    .trim()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[®™©]/g, "")
    .replace(/\s*:\s*/g, " - ")
    .replace(/[&*/<>?\\|"]/g, "_")
    .replace(/\s+/g, " ")
    .trim();
}

// Variantes do nome do arquivo no Libretro (No-Intro): "God of War" tem o
// "of" minúsculo, "Sonic The Hedgehog 2" tem o "The" maiúsculo, e o
// primeiro jogo da série costuma estar sem o "1" ("God Of War 1" do Lucas
// é o arquivo "God of War (USA).png" do PS2 — sem essas variantes a busca
// não achava a caixa e caía no God of War de 2018 da Steam).
// Também as formas No-Intro de franquia: "Pokémon Leaf Green" digitado é
// o arquivo "Pokemon - LeafGreen Version" (travessão depois da franquia,
// nome composto junto e sufixo "Version"), e "The Legend of Zelda Ocarina
// of Time" é "Legend of Zelda, The - Ocarina of Time". Variante errada só
// custa um 404 no HEAD; a certa salva a busca de jogo famoso.
function libretroNameVariants(title: string): string[] {
  const base = libretroName(title);
  const smallLower = (name: string) =>
    name.replace(/\b(the|of|and|a|an|in|on|to)\b/gi, (w, _g, offset) =>
      offset === 0 ? w : w.toLowerCase(),
    );
  const smallUpper = (name: string) =>
    name.replace(/\b(the|of|and)\b/gi, (w) =>
      w.charAt(0).toUpperCase() + w.slice(1).toLowerCase(),
    );
  const words = base.split(" ").filter(Boolean);
  // Ordem = prioridade: a lista é cortada no fim, então a forma No-Intro
  // mais provável tem que vir cedo (a do Zelda caía fora do corte).
  const noIntro: string[] = [];
  if (words.length >= 2) {
    // "The Legend of Zelda Ocarina of Time" -> "Legend of Zelda, The - Ocarina of Time".
    if (/^the\s+/i.test(base)) {
      const rest = words.slice(1).filter((w) => w !== "-");
      for (let split = 2; split < rest.length; split++) {
        noIntro.push(
          `${rest.slice(0, split).join(" ")}, The - ${rest.slice(split).join(" ")}`,
        );
      }
      noIntro.push(rest.join(" "));
    }
    // Nome composto junto: "Leaf Green" -> "LeafGreen", "Fire Red" -> "FireRed".
    // O par final é o mais provável (é o do Pokémon); os outros vêm depois.
    const joinAt = (i: number) => {
      const a = words[i] ?? "";
      const b = words[i + 1] ?? "";
      return [...words.slice(0, i), a + b.charAt(0).toUpperCase() + b.slice(1), ...words.slice(i + 2)].join(" ");
    };
    const joinedLast = joinAt(words.length - 2);
    const joinedOthers: string[] = [];
    for (let i = 0; i < words.length - 2; i++) joinedOthers.push(joinAt(i));
    // Travessão depois da franquia: "Pokemon - Leaf Green".
    const dashedOf = (name: string) => {
      const w = name.split(" ");
      const out: string[] = [];
      for (let split = 1; split < Math.min(w.length, 4); split++) {
        out.push(`${w.slice(0, split).join(" ")} - ${w.slice(split).join(" ")}`);
      }
      return out;
    };
    // Combinações (a do Pokémon é travessão + junto + "Version").
    noIntro.push(joinedLast, `${joinedLast} Version`);
    for (const d of dashedOf(joinedLast)) noIntro.push(d, `${d} Version`);
    for (const d of dashedOf(base)) noIntro.push(d, `${d} Version`);
    noIntro.push(`${base} Version`);
    // Sem o sufixo que ele pode ter digitado e o arquivo não ter (ou o contrário).
    noIntro.push(base.replace(/\s+(Version|Edition)$/i, ""));
    for (const j of joinedOthers) {
      noIntro.push(j, `${j} Version`);
      for (const d of dashedOf(j)) noIntro.push(d, `${d} Version`);
    }
  }
  const variants = new Set<string>();
  const add = (name: string) => {
    const clean = name.replace(/\s+/g, " ").trim();
    if (clean) variants.add(clean);
  };
  add(base);
  add(smallLower(base));
  add(smallUpper(base));
  for (const name of noIntro) {
    add(name);
    add(smallLower(name));
  }
  // Sem o número do primeiro jogo e com romano<->arábico no fim.
  for (const name of [...variants]) {
    add(name.replace(/\s+(1|I)$/i, ""));
    add(
      name.replace(/\s+(\d+)$/, (_m, n: string) => {
        const roman = Object.entries(ROMAN_NUMERALS).find(([, v]) => v === n)?.[0];
        return roman ? ` ${roman.toUpperCase()}` : ` ${n}`;
      }),
    );
    add(
      name.replace(/\s+(I|II|III|IV|V|VI|VII|VIII|IX|X)$/i, (m) => {
        const num = ROMAN_NUMERALS[m.trim().toLowerCase()];
        return num ? ` ${num}` : m;
      }),
    );
  }
  return [...variants].slice(0, 40);
}

// Regiões No-Intro, da mais provável pra menos — inclui as combinadas
// ("USA, Europe" é a do Pokémon LeafGreen; sem ela, nem o nome certo
// achava a caixa). A busca confere em levas e para na primeira que acerta,
// pra não disparar centenas de HEADs à toa.
const LIBRETRO_REGIONS = [
  "USA",
  "USA, Europe",
  "World",
  "Europe",
  "Japan",
  "Brazil",
  "USA, Australia",
  "Europe, Australia",
  "",
];

async function searchLibretroKind(
  title: string,
  platform: string | null,
  kind: "Named_Boxarts" | "Named_Snaps",
): Promise<Array<{ region: string; url: string }>> {
  const system = libretroSystem(platform);
  if (!system) return [];
  const names = libretroNameVariants(title);
  const check = async (
    checkNames: string[],
    regions: string[],
  ): Promise<Array<{ name: string; region: string; url: string }>> => {
    const candidates = checkNames.flatMap((name) =>
      regions.map((region) => ({
        name,
        region,
        file: region ? `${name} (${region}).png` : `${name}.png`,
      })),
    );
    const found = await Promise.all(
      candidates.map(async ({ name, region, file }) => {
        const url = `https://raw.githubusercontent.com/libretro-thumbnails/${system.repo}/master/${kind}/${encodeURIComponent(file)}`;
        return (await imageExists(url)) ? { name, region, url } : null;
      }),
    );
    return found.filter(
      (f): f is { name: string; region: string; url: string } => f != null,
    );
  };
  const firstTier = LIBRETRO_REGIONS.slice(0, 3);
  const restTier = LIBRETRO_REGIONS.slice(3);
  let hits = await check(names, firstTier);
  if (hits.length === 0) {
    hits = await check(names, restTier);
  } else {
    // Já achou o nome certo: completa com as outras regiões dele pra
    // oferecer opção, sem conferir todas as variantes de novo.
    const foundNames = [...new Set(hits.map((h) => h.name))];
    hits = [...hits, ...(await check(foundNames, restTier))];
  }
  const seenRegions = new Set<string>();
  return hits
    .sort(
      (a, b) =>
        LIBRETRO_REGIONS.indexOf(a.region) - LIBRETRO_REGIONS.indexOf(b.region) ||
        names.indexOf(a.name) - names.indexOf(b.name),
    )
    .filter((f) => {
      if (seenRegions.has(f.region)) return false;
      seenRegions.add(f.region);
      return true;
    })
    .map(({ region, url }) => ({ region, url }));
}

async function searchLibretro(title: string, platform: string | null): Promise<ArtCandidate[]> {
  const system = libretroSystem(platform);
  if (!system) return [];
  const found = await searchLibretroKind(title, platform, "Named_Boxarts");
  return found.slice(0, 3).map((f) => ({
    id: `libretro-${f.region || "plain"}`,
    label: `Caixa de ${system.label}${f.region ? ` (${f.region})` : ""}`,
    source: "Libretro",
    frontUrl: f.url,
    backUrl: null,
  }));
}

// Screenshot de gameplay no Libretro (Named_Snaps): arte de fundo pros
// jogos de console, diferente da caixa.
async function searchLibretroSnaps(
  title: string,
  platform: string | null,
): Promise<BackdropCandidate[]> {
  const system = libretroSystem(platform);
  if (!system) return [];
  const found = await searchLibretroKind(title, platform, "Named_Snaps");
  return found.slice(0, 2).map((f) => ({
    id: `libretro-snap-${f.region || "plain"}`,
    label: `Cena do jogo (${system.label}${f.region ? ` ${f.region}` : ""})`,
    source: "Libretro",
    url: f.url,
  }));
}

const PT_MONTHS: Record<string, string> = {
  jan: "01", fev: "02", mar: "03", abr: "04", mai: "05", jun: "06",
  jul: "07", ago: "08", set: "09", out: "10", nov: "11", dez: "12",
};

// "27 fev. 2019" -> "2019-02-27"; sem dia exato, não sugere nada.
function parseSteamDate(value: string | undefined): string | null {
  if (!value) return null;
  const m = value.toLowerCase().match(/(\d{1,2})\s+([a-z]{3})\.?\s+(?:de\s+)?(\d{4})/);
  if (!m) return null;
  const [, day = "", mon = "", year = ""] = m;
  const month = PT_MONTHS[mon];
  if (!month) return null;
  return `${year}-${month}-${day.padStart(2, "0")}`;
}

async function searchSteam(
  title: string,
  releaseYear: number | null = null,
): Promise<{
  results: ArtCandidate[];
  backdrops: BackdropCandidate[];
  suggestion: Partial<ArtSuggestion>;
}> {
  const search = await fetchJson<{
    items?: Array<{ id: number; name: string; type?: string }>;
  }>(
    `https://store.steampowered.com/api/storesearch/?term=${encodeURIComponent(title)}&l=portuguese&cc=BR`,
  );
  const items = (search?.items ?? [])
    .filter(
      (item) =>
        item.type === "app" &&
        // Só o jogo pedido (ou edição dele): sequência/DLC/upgrade de outro
        // título não entra — "God of War" não pode trazer o Ragnarök.
        titleScore(title, item.name) >= 0.85 &&
        !/(soundtrack|trilha sonora|original score|upgrade|dlc|demo|season pass)/i.test(item.name),
    )
    .sort((a, b) => titleScore(title, b.name) - titleScore(title, a.name))
    .slice(0, 3);
  // Achou o jogo exato (ou edição dele)? Sequência com nome parecido
  // (Hades II, God of War Ragnarök) sai da lista.
  const exactItems = items.filter((item) => {
    const candidate = normalizeText(item.name);
    const wanted = normalizeText(title);
    return (
      candidate === wanted ||
      candidate.startsWith(`${wanted} edition`) ||
      candidate.startsWith(`${wanted} definitive`) ||
      candidate.startsWith(`${wanted} complete`) ||
      candidate.startsWith(`${wanted} remastered`)
    );
  });
  const steamItems = exactItems.length > 0 ? exactItems : items;
  const results: ArtCandidate[] = [];
  const backdrops: BackdropCandidate[] = [];
  let suggestion: Partial<ArtSuggestion> = {};
  for (const item of steamItems) {
    // Detalhes de cada opção pra saber o ano dela: a opção é rotulada
    // com o ano e, com ano informado, a mais próxima da era vem primeiro
    // (a data da Steam pode ser a do port, ex.: God of War 2018 saiu na
    // Steam em 2022 — por isso ordena, mas não exclui).
    const details = await fetchJson<
      Record<
        string,
        {
          success?: boolean;
          data?: {
            genres?: Array<{ description?: string }>;
            developers?: string[];
            release_date?: { date?: string };
            background_raw?: string;
            screenshots?: Array<{ path_full?: string; path_thumbnail?: string }>;
          };
        }
      >
    >(
      `https://store.steampowered.com/api/appdetails?appids=${item.id}&l=portuguese&cc=BR`,
    );
    const data = details?.[String(item.id)]?.data;
    const yearText = data?.release_date?.date?.match(/(\d{4})/)?.[1];
    const itemYear = yearText ? Number(yearText) : null;
    const portrait = `https://cdn.cloudflare.steamstatic.com/steam/apps/${item.id}/library_600x900.jpg`;
    const header = `https://cdn.cloudflare.steamstatic.com/steam/apps/${item.id}/header.jpg`;
    const frontUrl = (await imageExists(portrait))
      ? portrait
      : (await imageExists(header))
        ? header
        : null;
    if (frontUrl) {
      results.push({
        id: `steam-${item.id}`,
        label: `${item.name} (Steam${itemYear ? ` · ${itemYear}` : ""})`,
        source: "Steam",
        frontUrl,
        backUrl: null,
        year: itemYear,
      });
    }
    // Arte de fundo e dados do jogo exato, pra não trazer cena/dado de outro.
    const itemKey = normalizeText(item.name);
    const wantedKey = normalizeText(title);
    const sameGameEdition =
      itemKey === wantedKey ||
      (itemKey.startsWith(`${wantedKey} `) &&
        /(edition|complete|definitive|remastered|game of the year|goty)/.test(itemKey));
    if (backdrops.length === 0 && sameGameEdition) {
      if (data) {
        suggestion = {
          genre: data.genres?.[0]?.description ?? null,
          developer: data.developers?.[0] ?? null,
          releaseOn: parseSteamDate(data.release_date?.date),
        };
        // Fundo da página da loja e capturas: cenário do jogo, bem
        // diferente da capinha. O link fica guardado no app ao salvar.
        if (data.background_raw) {
          backdrops.push({
            id: `steam-bg-${item.id}`,
            label: `Cenário de ${item.name} (Steam)`,
            source: "Steam",
            url: data.background_raw,
            // Miniatura leve: o fundo em tamanho cheio pesava a resposta.
            previewSourceUrl: header,
          });
        }
        for (const [i, shot] of (data.screenshots ?? []).slice(0, 3).entries()) {
          if (shot.path_full) {
            backdrops.push({
              id: `steam-shot-${item.id}-${i}`,
              label: `Cena de ${item.name} (Steam)`,
              source: "Steam",
              url: shot.path_full,
              previewSourceUrl: shot.path_thumbnail ?? shot.path_full,
            });
          }
        }
      }
    }
  }
  if (releaseYear != null) {
    results.sort(
      (a, b) =>
        Math.abs((a.year ?? releaseYear) - releaseYear) -
        Math.abs((b.year ?? releaseYear) - releaseYear),
    );
  }
  return { results, backdrops, suggestion };
}

// Ano final aproximado de cada plataforma, pra não trazer o jogo errado de
// outra era (God of War de PS2 é o de 2005, não o de 2018).
function platformEraMax(platform: string | null): number | null {
  const system = libretroSystem(platform);
  if (!system) return null;
  const eras: Record<string, number> = {
    PS1: 2006, PS2: 2013, PS3: 2017, PS4: 2030, PS5: 2035, PSP: 2014,
    "Xbox clássico": 2009, "Xbox 360": 2016, "Xbox One": 2030,
    NES: 1995, SNES: 2003, "Nintendo 64": 2002, GameCube: 2007,
    Wii: 2013, "Wii U": 2017, Switch: 2030, "Game Boy": 2003,
    GBA: 2008, DS: 2014, "3DS": 2020, "Mega Drive": 1997,
    "Master System": 1992, Saturn: 2000, Dreamcast: 2002, "Atari 2600": 1992,
  };
  return eras[system.label] ?? null;
}

async function searchWikipedia(
  title: string,
  platform: string | null,
  releaseYear: number | null = null,
): Promise<ArtCandidate[]> {
  const results: ArtCandidate[] = [];
  const eraMax = platformEraMax(platform);
  const baseTitle = title.replace(/\s+(1|I)$/i, "").trim();
  const queries = [
    `${baseTitle} ${platform ?? ""} ${releaseYear ?? ""} jogo`,
    `${baseTitle} jogo`,
    baseTitle,
  ].filter((q, i, all) => all.indexOf(q) === i);
  for (const lang of ["pt", "en"]) {
   for (const query of queries) {
    const data = await fetchJson<{
      query?: {
        pages?: Record<
          string,
          {
            title?: string;
            index?: number;
            original?: { source?: string; width?: number; height?: number };
            thumbnail?: { source?: string };
          }
        >;
      };
    }>(
      `https://${lang}.wikipedia.org/w/api.php?action=query&format=json&generator=search` +
        `&gsrsearch=${encodeURIComponent(query)}&gsrlimit=6&gsrnamespace=0` +
        `&prop=pageimages&piprop=thumbnail|original&pithumbsize=480`,
    );
    const pages = Object.values(data?.query?.pages ?? {})
      .filter((page) => {
        if (!page.title || !page.original?.source) return false;
        if (/^(lista|anexo|list of)/i.test(page.title)) return false;
        // O artigo tem que ser do jogo (começa com o título), não de um
        // personagem ou da franquia — nada de capa do Kratos do Ragnarök.
        const pageKey = normalizeText(page.title.replace(/\([^)]*\)/g, ""));
        const titleKey = normalizeText(baseTitle);
        // Artigo do jogo exato (ou edição dele): sequência com nome
        // parecido não entra — "Hades" não pode trazer o Hades II.
        const rest = pageKey.startsWith(`${titleKey} `)
          ? pageKey.slice(titleKey.length + 1)
          : null;
        if (
          pageKey !== titleKey &&
          !(
            rest &&
            /^(edition|remastered|complete|definitive|game of the year|goty)\b/.test(rest)
          )
        ) {
          return false;
        }
        // Ano no título do artigo fora da era da plataforma = outro jogo.
        const year = page.title.match(/\((?:[^)]*?)(\d{4})\)/)?.[1];
        if (year && eraMax && Number(year) > eraMax) return false;
        // Ano de lançamento informado filtra o artigo da era certa:
        // "God of War (jogo eletrônico de 2018)" sai quando o ano é 2005.
        if (year && releaseYear != null && Math.abs(Number(year) - releaseYear) > 2) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        // Com ano informado, o artigo do ano exato vem primeiro.
        const yearOf = (page: { title?: string }) =>
          Number(page.title?.match(/\((?:[^)]*?)(\d{4})\)/)?.[1] ?? NaN);
        if (releaseYear != null) {
          const diffA = Math.abs(yearOf(a) - releaseYear);
          const diffB = Math.abs(yearOf(b) - releaseYear);
          if (!Number.isNaN(diffA) && !Number.isNaN(diffB) && diffA !== diffB) {
            return diffA - diffB;
          }
        }
        return (a.index ?? 99) - (b.index ?? 99);
      });
    const best = pages[0];
    if (best?.title && best.original?.source) {
      // Tira os parâmetros de rastreio que a API cola na URL da imagem.
      const frontUrl = best.original.source.split("?")[0] ?? best.original.source;
      if (!results.some((r) => r.frontUrl === frontUrl)) {
        const bestYear = best.title.match(/\((?:[^)]*?)(\d{4})\)/)?.[1];
        results.push({
          id: `wikipedia-${lang}`,
          label: `${best.title} (Wikipedia)`,
          source: "Wikipedia",
          frontUrl,
          backUrl: null,
          previewSourceUrl: best.thumbnail?.source ?? frontUrl,
          year: bestYear ? Number(bestYear) : null,
        });
        break;
      }
    }
   }
    if (results.length >= 2) break;
  }
  return results;
}

async function searchAppStore(
  title: string,
  platform: string | null,
): Promise<{
  results: ArtCandidate[];
  backdrops: BackdropCandidate[];
  suggestion: Partial<ArtSuggestion>;
}> {
  const p = normalizeText(platform ?? "");
  if (platform && !/(celular|android|ios|iphone|mobile)/.test(p)) {
    return { results: [], backdrops: [], suggestion: {} };
  }
  const data = await fetchJson<{
    results?: Array<{
      trackName?: string;
      artistName?: string;
      primaryGenreName?: string;
      releaseDate?: string;
      artworkUrl512?: string;
      artworkUrl100?: string;
      screenshotUrls?: string[];
    }>;
  }>(
    `https://itunes.apple.com/search?term=${encodeURIComponent(title)}&media=software&limit=5&country=BR`,
  );
  const items = (data?.results ?? [])
    .filter((item) => item.trackName && titleScore(title, item.trackName) >= 0.6)
    .slice(0, 2);
  const results: ArtCandidate[] = items
    .map((item, i): ArtCandidate | null => {
      const art = item.artworkUrl512 ?? item.artworkUrl100;
      if (!art || !item.trackName) return null;
      return {
        id: `appstore-${i}`,
        label: `${item.trackName} (celular)`,
        source: "App Store",
        frontUrl: art.replace(/\/\d+x\d+bb\.(jpg|png)$/, "/512x512bb.jpg"),
        backUrl: null,
      };
    })
    .filter((r): r is ArtCandidate => r != null);
  const first =
    items[0]?.trackName && titleScore(title, items[0].trackName) >= 0.85
      ? items[0]
      : undefined;
  const suggestion: Partial<ArtSuggestion> = first
    ? {
        genre: first.primaryGenreName ?? null,
        developer: first.artistName ?? null,
        releaseOn: first.releaseDate ? first.releaseDate.slice(0, 10) : null,
      }
    : {};
  const backdrops: BackdropCandidate[] = (first?.screenshotUrls ?? [])
    .slice(0, 3)
    .map((url, i) => ({
      id: `appstore-shot-${i}`,
      label: `Cena de ${first?.trackName ?? title} (celular)`,
      source: "App Store",
      url,
    }));
  return { results, backdrops, suggestion };
}

// Sugestão de música tema: primeiro vídeo do YouTube que combina com o jogo
// e parece ser tema/trilha. É só sugestão — o link fica editável no form.
async function searchTheme(
  title: string,
  platform: string | null,
  releaseYear: number | null = null,
): Promise<{ themeTitle: string | null; themeUrl: string | null }> {
  try {
    const query = encodeURIComponent(
      `${title} ${platform ?? ""} ${releaseYear ?? ""} main theme ost`,
    );
    const res = await fetch(`https://www.youtube.com/results?search_query=${query}`, {
      headers: { "User-Agent": "Mozilla/5.0", "Accept-Language": "pt-BR" },
      signal: AbortSignal.timeout(12_000),
    });
    if (!res.ok) return { themeTitle: null, themeUrl: null };
    const html = await res.text();
    const pattern =
      /"videoRenderer":\{"videoId":"([\w-]{6,})"[\s\S]{0,600}?"title":\{"runs":\[\{"text":"([^"]+)"/g;
    const seen = new Set<string>();
    let fallback: { themeTitle: string; themeUrl: string } | null = null;
    for (const match of html.matchAll(pattern)) {
      const [, videoId = "", rawTitle = ""] = match;
      if (!videoId || seen.has(videoId)) continue;
      seen.add(videoId);
      let videoTitle = rawTitle;
      try {
        videoTitle = JSON.parse(`"${rawTitle.replace(/"/g, '\\"')}"`) as string;
      } catch {
        // mantém o título como veio
      }
      if (titleScore(title, videoTitle) < 0.35) continue;
      const candidate = {
        themeTitle: videoTitle.slice(0, 120),
        themeUrl: `https://www.youtube.com/watch?v=${videoId}`,
      };
      if (/(theme|ost|soundtrack|tema|trilha|main title|opening)/i.test(videoTitle)) {
        return candidate;
      }
      fallback ??= candidate;
      if (seen.size >= 8) break;
    }
    return fallback ?? { themeTitle: null, themeUrl: null };
  } catch {
    return { themeTitle: null, themeUrl: null };
  }
}

export const Actions = {
  listGames: defineAction({
    description: "Lista todos os jogos da coleção do Lucas, nas quatro seções.",
    request: z.object({}),
    response: z.object({ games: z.array(gameOut) }),
    async handler(ctx) {
      const rows = await ctx
        .db<typeof schema>()
        .select()
        .from(schema.games)
        .orderBy(asc(schema.games.id));
      await limparPreviewsOrfas(ctx, rows);
      return { games: await Promise.all(rows.map((row) => toOut(ctx, row))) };
    },
  }),

  buscarArteJogo: defineAction({
    description:
      "Identifica o jogo pelo título, plataforma e ano de lançamento (catálogo + IA), procura capa, contracapa real e arte temática de fundo do card, sugere gênero, desenvolvedora, lançamento e música tema, e gera o bonequinho sob medida do jogo.",
    request: z.object({
      title: z.string().trim().min(2, "Escreve o nome do jogo pra buscar a capa.").max(160),
      platform: z.string().trim().max(60).nullable(),
      // Ano de lançamento informado: filtra a era certa do jogo (pedido
      // do Lucas — "God of War" 2005 é o clássico, 2018 é o novo).
      releaseYear: z.number().int().min(1950).max(2100).nullable(),
      genre: z.string().trim().max(80).nullable(),
      developer: z.string().trim().max(120).nullable(),
    }),
    response: z.object({
      results: z.array(artResult),
      // Contracapas reais encontradas, pra escolher com um toque igual
      // à capa e à arte de fundo (pedido do Lucas em 28/12/2026).
      backCovers: z.array(backdropResult),
      backdrops: z.array(backdropResult),
      suggestion: artSuggestion,
      // Qual jogo o app entendeu que é, pra ele conferir no formulário.
      identified: z
        .object({
          title: z.string(),
          platform: z.string().nullable(),
          year: z.number().nullable(),
          character: z.string().nullable(),
          note: z.string(),
          source: z.enum(["catalogo", "ia", "dados"]),
        })
        .nullable(),
      // Título ambíguo sem ano/plataforma: opções por ano/era pra tocar.
      alternatives: z.array(
        z.object({
          title: z.string(),
          platform: z.string(),
          year: z.number(),
          label: z.string(),
        }),
      ),
      // Bonequinho sob medida gerado pela IA (fora da biblioteca).
      mascot: mascotSpecSchema.nullable(),
      message: z.string().nullable(),
    }),
    async handler(ctx, args) {
      const catalog = catalogIdentify(args.title, args.platform, args.releaseYear);
      const catalogYear = catalog.variant?.year ?? null;
      // Ano que filtra as fontes: o informado manda; senão o do catálogo.
      const filterYear = args.releaseYear ?? catalogYear;
      const consoleSystem = libretroSystem(args.platform);
      const eraMax = platformEraMax(args.platform);
      // Ano fora da era da plataforma (God of War PS2 com ano 2018): a
      // caixa do console antigo seria do outro jogo, então ela sai e a
      // busca moderna (Steam/Wikipedia) entra.
      const yearOutsideEra =
        args.releaseYear != null && eraMax != null && args.releaseYear > eraMax;
      const useConsoleBox = consoleSystem != null && !yearOutsideEra;
      // IA identifica e desenha o bonequinho em paralelo com as buscas.
      // Jogo com personagem na biblioteca não precisa gerar sob medida,
      // mas a identificação ainda ajuda quando o catálogo não conhece.
      const needsAi = !hasLibraryMascot(args.title) || !catalog.variant;
      let [ai, libretro, libretroSnaps, steam, wikipedia, appStore, theme] =
        await Promise.all([
          needsAi
            ? identifyWithAi(ctx, {
                title: args.title,
                platform: args.platform,
                releaseYear: args.releaseYear,
                genre: args.genre,
                developer: args.developer,
              })
            : Promise.resolve<AiIdentification | null>(null),
          useConsoleBox
            ? searchLibretro(args.title, args.platform)
            : Promise.resolve<ArtCandidate[]>([]),
          useConsoleBox
            ? searchLibretroSnaps(args.title, args.platform)
            : Promise.resolve<BackdropCandidate[]>([]),
          // Plataforma de console informada: a Steam (loja de PC) não entra,
          // pra não trazer o jogo errado de outra era — foi o God of War de
          // 2018/Ragnarök aparecendo pro God Of War 1 de PS2 do Lucas.
          // Com ano fora da era do console, ela volta a entrar.
          useConsoleBox
            ? Promise.resolve<{
                results: ArtCandidate[];
                backdrops: BackdropCandidate[];
                suggestion: Partial<ArtSuggestion>;
              }>({ results: [], backdrops: [], suggestion: {} })
            : searchSteam(args.title, filterYear),
          searchWikipedia(args.title, args.platform, filterYear),
          searchAppStore(args.title, args.platform),
          searchTheme(
            catalog.variant?.title ?? args.title,
            args.platform,
            filterYear,
          ),
        ]);
      // Ano identificado pela IA também filtra opção de outra era que
      // tenha escapado (artigo da Wikipedia com ano no título).
      const identifiedYear = filterYear ?? ai?.releaseYear ?? null;
      const wikipediaFiltered =
        identifiedYear != null && filterYear == null
          ? wikipedia.filter(
              (r) => r.year == null || Math.abs(r.year - identifiedYear) <= 2,
            )
          : wikipedia;
      // Capa real verificada do jogo conhecido (catálogo) vem primeiro:
      // título+plataforma+ano exatos não podem cair em "não achei" porque
      // o Libretro não tem a caixa daquele console (Fallout 3 de PS3).
      const catalogFront: ArtCandidate[] = catalog.variant?.frontCover
        ? [
            {
              id: "catalogo-capa",
              label: catalog.variant.frontCover.label,
              source: catalog.variant.frontCover.source,
              frontUrl: catalog.variant.frontCover.url,
              backUrl: null,
              previewSourceUrl: catalog.variant.frontCover.previewUrl,
              year: catalog.variant.year,
            },
          ]
        : [];
      // Com console, vale a caixa dele; a Wikipedia só entra se a caixa do
      // console não for achada. Sem console, a Steam vem primeiro.
      const seen = new Set<string>();
      let ordered = useConsoleBox
        ? [...catalogFront, ...libretro, ...(libretro.length > 0 ? [] : wikipediaFiltered)]
        : [...catalogFront, ...steam.results, ...libretro, ...wikipediaFiltered, ...appStore.results];
      // Segunda passada pelo nome oficial identificado (IA/catálogo): o
      // Lucas digita "Pokémon Leaf Green" e o jogo é "Pokémon LeafGreen" —
      // a IA já sabia, mas a busca só usava o nome digitado e voltava sem
      // capa (28/12/2026, na cópia publicada e no original). Se a primeira
      // passada não achou capa (ou não achou cena do console), tenta de
      // novo com o nome canônico antes de desistir.
      const canonicalTitle = ai?.canonicalTitle ?? catalog.variant?.title ?? null;
      if (
        canonicalTitle &&
        canonicalTitle.trim().toLowerCase() !== args.title.trim().toLowerCase() &&
        (ordered.length === 0 || (useConsoleBox && libretroSnaps.length === 0))
      ) {
        const [retryLibretro, retrySnaps, retryWikipedia, retrySteam] =
          await Promise.all([
            useConsoleBox && ordered.length === 0
              ? searchLibretro(canonicalTitle, args.platform)
              : Promise.resolve<ArtCandidate[]>([]),
            useConsoleBox && libretroSnaps.length === 0
              ? searchLibretroSnaps(canonicalTitle, args.platform)
              : Promise.resolve<BackdropCandidate[]>([]),
            ordered.length === 0
              ? searchWikipedia(canonicalTitle, args.platform, filterYear)
              : Promise.resolve<ArtCandidate[]>([]),
            !useConsoleBox && ordered.length === 0
              ? searchSteam(canonicalTitle, filterYear)
              : Promise.resolve<{
                  results: ArtCandidate[];
                  backdrops: BackdropCandidate[];
                  suggestion: Partial<ArtSuggestion>;
                }>({ results: [], backdrops: [], suggestion: {} }),
          ]);
        if (ordered.length === 0) {
          ordered = useConsoleBox
            ? [...retryLibretro, ...(retryLibretro.length > 0 ? [] : retryWikipedia)]
            : [...retrySteam.results, ...retryWikipedia];
          if (!steam.suggestion.genre && retrySteam.suggestion.genre) {
            steam = { ...steam, suggestion: retrySteam.suggestion, backdrops: retrySteam.backdrops };
          }
        }
        if (libretroSnaps.length === 0 && retrySnaps.length > 0) {
          libretroSnaps = retrySnaps;
        }
      }
      // Reserva da Steam pra jogo de console: se nenhuma fonte achou capa
      // (ou não há cena do console pro fundo), a edição do MESMO jogo na
      // Steam entra — só com ano compatível com o informado/identificado,
      // pra nunca trazer o jogo de outra era (God of War 2018 pro de PS2).
      let steamFallbackBackdrops: BackdropCandidate[] = [];
      if (useConsoleBox && (ordered.length === 0 || libretroSnaps.length === 0)) {
        const fallback = await searchSteam(
          catalog.variant?.title ?? args.title,
          filterYear,
        );
        const compatible = fallback.results.filter(
          (r) =>
            filterYear == null ||
            r.year == null ||
            Math.abs(r.year - filterYear) <= 3,
        );
        if (compatible.length > 0) {
          if (ordered.length === 0) ordered = compatible;
          if (libretroSnaps.length === 0) {
            steamFallbackBackdrops = fallback.backdrops;
          }
          if (!steam.suggestion.genre && !steam.suggestion.developer) {
            steam = { ...steam, suggestion: fallback.suggestion };
          }
        }
      }
      const candidates = ordered
        .filter((r) => {
          if (seen.has(r.frontUrl)) return false;
          seen.add(r.frontUrl);
          return true;
        })
        .slice(0, 8);
      const suggestion: ArtSuggestion = {
        genre:
          steam.suggestion.genre ??
          appStore.suggestion.genre ??
          catalog.variant?.genre ??
          ai?.genre ??
          null,
        developer:
          steam.suggestion.developer ??
          appStore.suggestion.developer ??
          catalog.variant?.developer ??
          ai?.developer ??
          null,
        releaseOn: steam.suggestion.releaseOn ?? appStore.suggestion.releaseOn ?? null,
        themeTitle: theme.themeTitle,
        themeUrl: theme.themeUrl,
      };
      // Arte de fundo: com console, a cena dele; senão, cenário/capturas da
      // Steam (ou do celular). Nunca é a capa nem cena de outro jogo.
      const backdropSeen = new Set<string>();
      const backdropCandidates = (
        useConsoleBox
          ? [...libretroSnaps, ...steamFallbackBackdrops]
          : [...steam.backdrops, ...libretroSnaps, ...appStore.backdrops]
      )
        .filter((b) => {
          if (backdropSeen.has(b.url)) return false;
          backdropSeen.add(b.url);
          return true;
        })
        .slice(0, 4);
      // Contracapas reais: a do catálogo (verificada), a que vier junto
      // de alguma opção de capa e a que esse mesmo jogo já tem guardada
      // na coleção. Sem nenhuma, o formulário avisa e a criada pelo app
      // continua como reserva.
      const backCoverCandidates: BackdropCandidate[] = [];
      if (catalog.variant?.backCover) {
        backCoverCandidates.push({
          id: "catalogo-contracapa",
          label: catalog.variant.backCover.label,
          source: catalog.variant.backCover.source,
          url: catalog.variant.backCover.url,
          previewSourceUrl: catalog.variant.backCover.previewUrl,
        });
      }
      for (const candidate of candidates) {
        if (candidate.backUrl) {
          backCoverCandidates.push({
            id: `contracapa-${candidate.id}`,
            label: `Verso: ${candidate.label}`,
            source: candidate.source,
            url: candidate.backUrl,
          });
        }
      }
      const known = await findKnownArt(
        ctx,
        args.title,
        undefined,
        args.platform,
        args.releaseYear,
      );
      const knownBackPreview =
        known?.backBlobKey != null
          ? {
              id: "colecao-contracapa",
              label: "Contracapa já guardada na tua coleção",
              source: "coleção",
              url: await ctx.blobs.getUrl(known.backBlobKey),
              previewUrl: await ctx.blobs.getUrl(known.backBlobKey),
              previewKey: known.backBlobKey,
            }
          : null;
      const backSeen = new Set<string>();
      const backCandidates = backCoverCandidates
        .filter((b) => {
          if (backSeen.has(b.url)) return false;
          backSeen.add(b.url);
          return true;
        })
        .slice(0, 4);
      // Baixa e confere cada miniatura no servidor e serve pelo próprio
      // app. Se o servidor não conseguir baixar (na cópia publicada pelo
      // link ele não baixa imagem de fora — foi o Pokémon LeafGreen
      // voltando sem capa em 28/12/2026) ou a imagem for grande demais
      // pra embutir, a opção NÃO some: a prévia vai pela URL direta da
      // fonte e o formulário exibe/baixa pelo navegador, que alcança a
      // fonte — sem proxy de imagem de terceiros (travava a publicação).
      const externalPreview = (url: string) => url;
      const previewOptions = async (
        list: BackdropCandidate[],
      ): Promise<BackdropResult[]> =>
        Promise.all(
          list.map(async (candidate): Promise<BackdropResult> => {
            const preview = await previewImage(ctx, [
              ...(candidate.previewSourceUrl ? [candidate.previewSourceUrl] : []),
              candidate.url,
            ]);
            return {
              id: candidate.id,
              label: candidate.label,
              source: candidate.source,
              url: candidate.url,
              previewUrl:
                preview?.previewUrl ??
                externalPreview(candidate.previewSourceUrl ?? candidate.url),
              previewKey: preview?.key ?? "",
            };
          }),
        );
      const [results, backdrops, backCoversFound] = await Promise.all([
        Promise.all(
          candidates.map(async (candidate): Promise<ArtResult> => {
            const preview = await previewImage(ctx, [
              ...(candidate.previewSourceUrl ? [candidate.previewSourceUrl] : []),
              candidate.frontUrl,
            ]);
            const backPreview = candidate.backUrl
              ? await previewImage(ctx, candidate.backUrl)
              : null;
            return {
              id: candidate.id,
              label: candidate.label,
              source: candidate.source,
              frontUrl: candidate.frontUrl,
              backUrl: candidate.backUrl,
              previewUrl:
                preview?.previewUrl ??
                externalPreview(candidate.previewSourceUrl ?? candidate.frontUrl),
              previewKey: preview?.key ?? "",
              backPreviewUrl:
                backPreview?.previewUrl ??
                (candidate.backUrl ? externalPreview(candidate.backUrl) : null),
              backPreviewKey: backPreview?.key ?? null,
            };
          }),
        ),
        previewOptions(backdropCandidates),
        previewOptions(backCandidates),
      ]);
      const backCovers = knownBackPreview
        ? [knownBackPreview, ...backCoversFound]
        : backCoversFound;
      // Qual jogo foi entendido: catálogo manda, depois a IA, depois os
      // dados que ele mesmo informou.
      const identified = catalog.variant
        ? {
            title: catalog.variant.title,
            platform: args.platform ?? catalog.variant.platform,
            year: args.releaseYear ?? catalog.variant.year,
            character: catalog.variant.character,
            note:
              catalog.conflict ??
              (args.releaseYear != null || args.platform
                ? `Identifiquei ${args.releaseYear != null ? `pelo ano ${args.releaseYear}` : ""}${args.releaseYear != null && args.platform ? " e pela " : ""}${args.platform ? `plataforma ${args.platform}` : ""}: é o jogo de ${catalog.variant.year} — personagem: ${catalog.variant.character}.`
                : `É o jogo de ${catalog.variant.year} (${catalog.variant.platform}), do ${catalog.variant.character}.`),
            source: "catalogo" as const,
          }
        : ai
          ? {
              title: ai.canonicalTitle,
              platform: args.platform ?? ai.platform,
              year: args.releaseYear ?? ai.releaseYear,
              character: ai.character,
              note: ai.note,
              source: "ia" as const,
            }
          : args.platform || args.releaseYear
            ? {
                title: args.title,
                platform: args.platform,
                year: args.releaseYear,
                character: null,
                note: "Busquei cruzando o título com a plataforma e o ano que tu informou.",
                source: "dados" as const,
              }
            : null;
      return {
        results,
        backCovers,
        backdrops,
        suggestion,
        identified,
        alternatives: catalog.alternatives.map((game) => ({
          title: game.title,
          platform: game.platform,
          year: game.year,
          label: `${game.title} — ${game.platform} · ${game.year} (${game.character})`,
        })),
        mascot: hasLibraryMascot(args.title) ? null : (ai?.mascot ?? null),
        message:
          results.length === 0
            ? "Não achei uma capa confiável pra esse jogo. Confere o nome, a plataforma e o ano de lançamento, tenta de novo ou cola o link da imagem aqui embaixo — sem capa, o app desenha uma capinha com o título e cria a contracapa."
            : null,
      };
    },
  }),

  gerarBonequinho: defineAction({
    description:
      "Gera e guarda o bonequinho 3D sob medida de um jogo da coleção que ainda não tem um, identificando o jogo pelo título, plataforma e ano.",
    request: z.object({ id: z.number().int().positive() }),
    response: z.object({
      mascot: mascotSpecSchema.nullable(),
      message: z.string().nullable(),
    }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const [row] = await db
        .select()
        .from(schema.games)
        .where(eq(schema.games.id, args.id))
        .limit(1);
      if (!row) return { mascot: null, message: "Esse jogo não está mais na coleção." };
      const existing = parseMascotSpec(row.mascotSpec);
      if (existing) return { mascot: existing, message: null };
      if (hasLibraryMascot(row.title) || row.coverKey) {
        return { mascot: null, message: null };
      }
      const ai = await identifyWithAi(ctx, {
        title: row.title,
        platform: row.platform,
        releaseYear: row.releaseOn ? Number(row.releaseOn.slice(0, 4)) : null,
        genre: row.genre,
        developer: row.developer,
      });
      if (!ai) {
        return {
          mascot: null,
          message: "Não consegui criar o bonequinho agora; ele tenta de novo depois.",
        };
      }
      await db
        .update(schema.games)
        .set({ mascotSpec: JSON.stringify(ai.mascot), updatedAt: new Date() })
        .where(eq(schema.games.id, args.id));
      ctx.invalidateQueries();
      return { mascot: ai.mascot, message: null };
    },
  }),

  seedColecao: defineAction({
    description:
      "Importa uma única vez os jogos reais da planilha do Lucas, só se a coleção estiver vazia.",
    request: z.object({}),
    response: z.object({ seeded: z.number() }),
    async handler(ctx) {
      const db = ctx.db<typeof schema>();
      const existing = await db.select({ id: schema.games.id }).from(schema.games).limit(1);
      if (existing.length > 0) return { seeded: 0 };
      // Registros exatos da planilha "Backlog Games Zerados" (lida em 27/12/2026).
      const seed: Array<typeof schema.games.$inferInsert> = [
        {
          section: "zerados",
          title: "Final Fantasy 1",
          finishedOn: "2023-04-01",
          hoursSeconds: null,
          platform: "Celular",
          rating: 4,
          genre: "J-RPG",
          developer: "SquareEnix",
          releaseOn: "1987-12-18",
          coverKey: "ff1",
          // Zerado no celular, mas a capa é a do PS1: caixa jewel case.
          boxFormat: "ps1",
        },
        {
          section: "zerados",
          title: "Resident Evil 1",
          finishedOn: "2025-01-04",
          hoursSeconds: 14 * 3600 + 12 * 60,
          platform: "PS1",
          rating: 3,
          genre: "Terror",
          developer: "Capcom",
          releaseOn: "1997-09-25",
          coverKey: "re1",
        },
        {
          section: "zerados",
          title: "Assassin's Creed Origins",
          finishedOn: "2025-07-06",
          hoursSeconds: 90 * 3600 + 14 * 60 + 56,
          platform: "XBOX",
          rating: 4,
          genre: "RPG",
          developer: "Ubisoft",
          releaseOn: "2017-10-26",
          coverKey: "ac-origins",
        },
        {
          section: "zerados",
          title: "Tales of Symphonia",
          finishedOn: "2026-01-31",
          hoursSeconds: 69 * 3600 + 53 * 60 + 3,
          platform: "PS3",
          rating: 4,
          genre: "J-RPG",
          developer: "Bandai Namco",
          releaseOn: "2003-08-29",
          coverKey: "tales",
        },
        {
          section: "zerados",
          title: "Planet Zoo",
          finishedOn: "2026-06-10",
          hoursSeconds: null,
          platform: "PC",
          rating: 5,
          genre: "Gerenciamento",
          developer: "Frontier",
          releaseOn: "2019-11-05",
          coverKey: "planet-zoo",
        },
        {
          section: "zerados",
          title: "Fallout 3",
          finishedOn: "2026-07-28",
          hoursSeconds: 70 * 3600 + 56 * 60 + 33,
          platform: "PS3",
          rating: 3,
          genre: "RPG",
          developer: "Bethesda",
          releaseOn: "2008-10-28",
          coverKey: "fallout3",
        },
        {
          section: "zerados",
          title: "007 First Light",
          finishedOn: "2026-12-06",
          hoursSeconds: null,
          platform: "PC",
          rating: 4,
          genre: "Ação/Aventura",
          developer: "IO Interactive",
          releaseOn: "2026-05-27",
          coverKey: "007",
        },
      ];
      await db.insert(schema.games).values(seed);
      ctx.invalidateQueries();
      return { seeded: seed.length };
    },
  }),

  addGame: defineAction({
    description: "Adiciona um jogo novo à coleção, na seção escolhida.",
    request: z.object(gameInput),
    response: z.object({
      id: z.number(),
      coverError: z.string().nullable(),
      reusedArt: z.boolean(),
    }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      // Mesmo jogo já com arte real na coleção (ou um dos 7 embutidos)?
      // Reaproveita capa e contracapa reais em vez de buscar/criar outra.
      const releaseYear = args.releaseOn
        ? Number(args.releaseOn.slice(0, 4))
        : null;
      const known = await findKnownArt(
        ctx,
        args.title,
        undefined,
        args.platform,
        releaseYear,
      );
      // Bonequinho sob medida: o que a busca já gerou vale; sem ele e
      // fora da biblioteca de personagens, a IA cria agora e fica
      // guardado no registro. Falhou: cai pra biblioteca/tema no card
      // e tenta de novo ao abrir a ficha (gerarBonequinho).
      let mascotSpec = args.mascotSpec;
      if (!mascotSpec && !hasLibraryMascot(args.title) && !known?.coverKey) {
        const ai = await identifyWithAi(ctx, {
          title: args.title,
          platform: args.platform,
          releaseYear,
          genre: args.genre,
          developer: args.developer,
        });
        mascotSpec = ai?.mascot ?? null;
      }
      const explicitFront =
        args.coverChoice === "manual" || args.coverChoice === "search";
      const explicitBack =
        args.coverBackChoice === "manual" || args.coverBackChoice === "search";
      const explicitBackdrop =
        args.backdropChoice === "manual" || args.backdropChoice === "search";
      const [inserted] = await db
        .insert(schema.games)
        .values({
          section: args.section,
          title: args.title,
          finishedOn: args.finishedOn,
          hoursSeconds: args.hoursSeconds,
          platform: clean(args.platform),
          rating: args.rating,
          genre: clean(args.genre),
          developer: clean(args.developer),
          releaseOn: args.releaseOn,
          replayNumber: args.replayNumber,
          platinumTotal: args.platinumTotal,
          // A chave embutida também traz música tema e arte do card.
          coverKey: known?.coverKey ?? null,
          boxFormat: args.boxFormat,
          themeUrl: clean(args.themeUrl),
          mascotSpec: mascotSpec ? JSON.stringify(mascotSpec) : null,
        })
        .returning();
      if (!inserted) throw new Error("Não consegui salvar o jogo. Tenta de novo.");
      let coverError: string | null = null;
      let reusedArt = false;
      let coverBlobKey: string | null = null;
      let coverBackBlobKey: string | null = null;
      let backdropBlobKey: string | null = null;
      const url = clean(args.coverUrl);
      if (url && explicitFront) {
        const cover = await storeArt(ctx, inserted.id, url, "front", args.coverPreviewKey, args.coverImageData);
        coverError = cover.error;
        coverBlobKey = cover.key;
      } else if (known?.frontBlobKey) {
        coverBlobKey = known.frontBlobKey;
        reusedArt = true;
      } else if (known?.coverKey) {
        reusedArt = true;
      } else if (url) {
        const cover = await storeArt(ctx, inserted.id, url, "front", args.coverPreviewKey, args.coverImageData);
        coverError = cover.error;
        coverBlobKey = cover.key;
      }
      const backUrl = clean(args.coverBackUrl);
      if (backUrl && explicitBack) {
        const back = await storeArt(ctx, inserted.id, backUrl, "back", args.coverBackPreviewKey, args.coverBackImageData);
        coverError = coverError ?? back.error;
        coverBackBlobKey = back.key;
      } else if (known?.backBlobKey) {
        coverBackBlobKey = known.backBlobKey;
        reusedArt = true;
      } else if (known?.coverKey) {
        reusedArt = true;
      } else if (backUrl) {
        const back = await storeArt(ctx, inserted.id, backUrl, "back", args.coverBackPreviewKey, args.coverBackImageData);
        coverError = coverError ?? back.error;
        coverBackBlobKey = back.key;
      }
      // Arte de fundo do card: escolha do Lucas vale; senão reaproveita
      // a do mesmo jogo na coleção (ou a embutida, via coverKey).
      const backdropUrl = clean(args.backdropUrl);
      if (backdropUrl && explicitBackdrop) {
        const art = await storeArt(ctx, inserted.id, backdropUrl, "backdrop", args.backdropPreviewKey, args.backdropImageData);
        coverError = coverError ?? art.error;
        backdropBlobKey = art.key;
      } else if (known?.backdropBlobKey) {
        backdropBlobKey = known.backdropBlobKey;
        reusedArt = true;
      } else if (backdropUrl) {
        const art = await storeArt(ctx, inserted.id, backdropUrl, "backdrop", args.backdropPreviewKey, args.backdropImageData);
        coverError = coverError ?? art.error;
        backdropBlobKey = art.key;
      }
      if (coverBlobKey || coverBackBlobKey || backdropBlobKey) {
        await db
          .update(schema.games)
          .set({ coverBlobKey, coverBackBlobKey, backdropBlobKey, updatedAt: new Date() })
          .where(eq(schema.games.id, inserted.id));
      }
      ctx.invalidateQueries();
      return { id: inserted.id, coverError, reusedArt };
    },
  }),

  updateGame: defineAction({
    description: "Edita os dados de um jogo da coleção.",
    request: z.object({ id: z.number().int().positive(), ...gameInput }),
    response: z.object({
      ok: z.boolean(),
      coverError: z.string().nullable(),
      reusedArt: z.boolean(),
    }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const [row] = await db
        .select()
        .from(schema.games)
        .where(eq(schema.games.id, args.id))
        .limit(1);
      if (!row) throw new Error("Esse jogo não está mais na coleção.");
      // Arte real já conhecida desse título (outro registro ou embutida),
      // pra completar o que falta — ex.: o Planet Zoo de Infinitos ganha
      // a contracapa real do Planet Zoo de Zerados ao ser editado.
      const releaseYear = args.releaseOn
        ? Number(args.releaseOn.slice(0, 4))
        : null;
      const known = await findKnownArt(
        ctx,
        args.title,
        args.id,
        args.platform,
        releaseYear,
      );
      const explicitFront =
        args.coverChoice === "manual" || args.coverChoice === "search";
      const explicitBack =
        args.coverBackChoice === "manual" || args.coverBackChoice === "search";
      const explicitBackdrop =
        args.backdropChoice === "manual" || args.backdropChoice === "search";
      const titleChanged = titleMatchKey(args.title) !== titleMatchKey(row.title);
      let coverError: string | null = null;
      let reusedArt = false;
      let coverBlobKey = row.coverBlobKey;
      let coverKey = row.coverKey;
      let coverBackBlobKey = row.coverBackBlobKey;
      let backdropBlobKey = row.backdropBlobKey;
      const url = clean(args.coverUrl);
      if (url && explicitFront) {
        const cover = await storeArt(ctx, args.id, url, "front", args.coverPreviewKey, args.coverImageData);
        coverError = cover.error;
        if (cover.key) {
          coverBlobKey = cover.key;
          // Frente nova escolhida na mão: a chave embutida só fica se o
          // título continua sendo o jogo dela (contracapa/tema reais).
          coverKey = known?.coverKey ?? null;
        }
      } else if (url && !known && !coverBlobKey && !coverKey) {
        const cover = await storeArt(ctx, args.id, url, "front", args.coverPreviewKey, args.coverImageData);
        coverError = cover.error;
        if (cover.key) coverBlobKey = cover.key;
      }
      const backUrl = clean(args.coverBackUrl);
      if (backUrl && explicitBack) {
        const back = await storeArt(ctx, args.id, backUrl, "back", args.coverBackPreviewKey, args.coverBackImageData);
        coverError = coverError ?? back.error;
        if (back.key) {
          coverBackBlobKey = back.key;
        }
      }
      const backdropUrl = clean(args.backdropUrl);
      if (backdropUrl && explicitBackdrop) {
        const art = await storeArt(ctx, args.id, backdropUrl, "backdrop", args.backdropPreviewKey, args.backdropImageData);
        coverError = coverError ?? art.error;
        if (art.key) backdropBlobKey = art.key;
      } else if (backdropUrl && !known && !backdropBlobKey && !coverKey) {
        const art = await storeArt(ctx, args.id, backdropUrl, "backdrop", args.backdropPreviewKey, args.backdropImageData);
        coverError = coverError ?? art.error;
        if (art.key) backdropBlobKey = art.key;
      }
      if (known) {
        if (titleChanged) {
          // Virou outro jogo conhecido: a arte acompanha o título novo,
          // menos o lado que o Lucas acabou de escolher na mão.
          coverKey = known.coverKey;
          if (!(url && explicitFront)) coverBlobKey = known.frontBlobKey;
          if (!(backUrl && explicitBack)) coverBackBlobKey = known.backBlobKey;
          if (!(backdropUrl && explicitBackdrop))
            backdropBlobKey = known.backdropBlobKey;
          reusedArt = true;
        } else {
          // Mesmo jogo: completa só o que falta, sem mexer no que já tem.
          if (known.coverKey && !coverKey) {
            coverKey = known.coverKey;
            reusedArt = true;
          }
          if (!coverBlobKey && known.frontBlobKey && !(url && explicitFront)) {
            coverBlobKey = known.frontBlobKey;
            reusedArt = true;
          }
          if (!coverBackBlobKey && known.backBlobKey && !(backUrl && explicitBack)) {
            coverBackBlobKey = known.backBlobKey;
            reusedArt = true;
          }
          if (
            !backdropBlobKey &&
            known.backdropBlobKey &&
            !(backdropUrl && explicitBackdrop)
          ) {
            backdropBlobKey = known.backdropBlobKey;
            reusedArt = true;
          }
        }
      }
      // Bonequinho sob medida: o da busca vale; título trocado sem
      // busca gera um novo pro jogo novo (ou limpa, se ele tem
      // personagem na biblioteca); mesmo título mantém o guardado.
      let mascotSpec = args.mascotSpec
        ? JSON.stringify(args.mascotSpec)
        : row.mascotSpec;
      if (!args.mascotSpec && titleChanged) {
        mascotSpec = null;
        if (!hasLibraryMascot(args.title) && !known?.coverKey) {
          const ai = await identifyWithAi(ctx, {
            title: args.title,
            platform: args.platform,
            releaseYear,
            genre: args.genre,
            developer: args.developer,
          });
          mascotSpec = ai ? JSON.stringify(ai.mascot) : null;
        }
      }
      await db
        .update(schema.games)
        .set({
          section: args.section,
          title: args.title,
          finishedOn: args.finishedOn,
          hoursSeconds: args.hoursSeconds,
          platform: clean(args.platform),
          rating: args.rating,
          genre: clean(args.genre),
          developer: clean(args.developer),
          releaseOn: args.releaseOn,
          replayNumber: args.replayNumber,
          platinumTotal: args.platinumTotal,
          coverKey,
          coverBlobKey,
          coverBackBlobKey,
          backdropBlobKey,
          boxFormat: args.boxFormat,
          themeUrl: clean(args.themeUrl),
          mascotSpec,
          updatedAt: new Date(),
        })
        .where(eq(schema.games.id, args.id));
      ctx.invalidateQueries();
      return { ok: true, coverError, reusedArt };
    },
  }),

  deleteGame: defineAction({
    description: "Remove um jogo da coleção.",
    request: z.object({ id: z.number().int().positive() }),
    response: z.object({ ok: z.boolean() }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const [row] = await db
        .select()
        .from(schema.games)
        .where(eq(schema.games.id, args.id))
        .limit(1);
      await db.delete(schema.games).where(eq(schema.games.id, args.id));
      // A mesma arte pode estar compartilhada com outro registro do mesmo
      // jogo (reaproveitamento): só apaga o blob se ninguém mais usa.
      const blobKeys = new Set(
        [row?.coverBlobKey, row?.coverBackBlobKey, row?.backdropBlobKey].filter(
          (key): key is string => Boolean(key),
        ),
      );
      for (const key of blobKeys) {
        const refs = await db
          .select({ id: schema.games.id })
          .from(schema.games)
          .where(
            or(
              eq(schema.games.coverBlobKey, key),
              eq(schema.games.coverBackBlobKey, key),
              eq(schema.games.backdropBlobKey, key),
            ),
          )
          .limit(1);
        if (refs.length === 0) {
          await ctx.blobs.delete(key).catch(() => undefined);
        }
      }
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),
} satisfies ActionsModule;
