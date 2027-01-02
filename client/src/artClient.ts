// Busca e download de arte pelo próprio navegador (correção de
// 28/12/2026): na cópia publicada pelo link, a ação do servidor não
// conseguia baixar imagem de fora — a busca do Pokémon LeafGreen
// voltava "não achei capa" mesmo identificando o jogo, e colar o link
// manual da capa não aplicava nada. O navegador do celular alcança as
// fontes públicas normalmente, então a busca também roda aqui: catálogo
// de jogos conhecidos embutido, caixa/cena do Libretro Thumbnails com
// variantes de nome No-Intro, Wikipedia e App Store. Ao salvar, a
// imagem escolhida (da busca ou do link manual) é baixada e reduzida
// aqui e enviada pro servidor guardar os bytes no app — sem depender
// de o servidor conseguir baixar a URL.
//
// Sem proxy de imagem de terceiros: a correção anterior usava um
// serviço externo pra reduzir/liberar as imagens e a publicação do
// espaço travou com "armazenamento externo não compatível"
// (28/12/2026). Prévia é a URL direta da fonte (exibir imagem de outro
// site não precisa de CORS) e o download pra guardar é direto da
// fonte; se a fonte bloquear a leitura no navegador, o servidor do
// próprio app tenta baixar pela URL ao salvar.
import {
  blobToDataUrl,
  bytesLookLikeGif,
  fileToRawGifDataUrl,
  isGifFile,
  isGifUrlOrData,
} from "./animatedGif3d";
import leafGreenBackCover from "./assets/covers/pokemon-leafgreen-back.jpg";
import leafGreenFrontCover from "./assets/covers/pokemon-leafgreen.jpg";
import leafGreenBackdrop from "./assets/backdrops/pokemon-leafgreen.jpg";

export interface ClientArtResult {
  id: string;
  label: string;
  source: string;
  frontUrl: string;
  backUrl: string | null;
  previewUrl: string;
  previewKey: string;
  backPreviewUrl: string | null;
  backPreviewKey: string | null;
}

export interface ClientBackdropResult {
  id: string;
  label: string;
  source: string;
  url: string;
  previewUrl: string;
  previewKey: string;
}

export interface ClientArtSearch {
  results: ClientArtResult[];
  backCovers: ClientBackdropResult[];
  backdrops: ClientBackdropResult[];
  suggestion: {
    genre: string | null;
    developer: string | null;
    releaseOn: string | null;
    themeTitle: string | null;
    themeUrl: string | null;
  };
  identified: {
    title: string;
    platform: string | null;
    year: number | null;
    character: string | null;
    note: string;
    source: "catalogo" | "ia" | "dados";
  } | null;
}

const EMPTY_SUGGESTION = {
  genre: null,
  developer: null,
  releaseOn: null,
  themeTitle: null,
  themeUrl: null,
};

function normalizeText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[®™©]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function titleKey(value: string): string {
  return normalizeText(value).replace(/\s+1$/, "");
}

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

/** Link público http/https de verdade (nada de endereço local/interno). */
export function isPublicHttpUrl(value: string): boolean {
  let parsed: URL;
  try {
    parsed = new URL(value.trim());
  } catch {
    return false;
  }
  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return false;
  const host = parsed.hostname.toLowerCase();
  if (
    host === "localhost" ||
    host.endsWith(".local") ||
    host.endsWith(".internal") ||
    host === "::1"
  ) {
    return false;
  }
  const ipv4 = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (ipv4) {
    const [a = 0, b = 0] = ipv4.slice(1).map(Number);
    if (
      a === 10 ||
      a === 127 ||
      a === 0 ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      (a === 169 && b === 254)
    ) {
      return false;
    }
  }
  return true;
}

/** Prévia no formulário: a imagem direto da fonte, sem intermediário. */
function previewOf(url: string): string {
  return url;
}

/** A imagem carrega no navegador? (sem CORS: é só exibição). */
function imageLoads(url: string, timeoutMs = 9000): Promise<boolean> {
  return new Promise((resolve) => {
    const img = new Image();
    let done = false;
    const finish = (ok: boolean) => {
      if (done) return;
      done = true;
      window.clearTimeout(timer);
      resolve(ok);
    };
    const timer = window.setTimeout(() => finish(false), timeoutMs);
    img.onload = () => finish(img.naturalWidth > 0);
    img.onerror = () => finish(false);
    img.referrerPolicy = "no-referrer";
    img.src = url;
  });
}

// ---------------------------------------------------------------------------
// Catálogo embutido de capas/contracapas verificadas (espelho do catálogo
// do servidor): título + plataforma + ano exatos acham a caixa mesmo se
// nenhuma fonte responder — foi o caso do Pokémon LeafGreen de GBA.
// ---------------------------------------------------------------------------

interface CatalogArt {
  aliases: string[];
  title: string;
  platform: string;
  year: number;
  character: string;
  front?: { label: string; url: string };
  back?: { label: string; url: string };
  backdrop?: { label: string; url: string };
}

const CLIENT_CATALOG: CatalogArt[] = [
  { aliases: ["God of War", "God of War 1"], title: "God of War", platform: "PS2", year: 2005, character: "Kratos", front: { label: "Caixa de PS2 (USA)", url: "https://raw.githubusercontent.com/libretro-thumbnails/Sony_-_PlayStation_2/master/Named_Boxarts/God%20of%20War%20(USA).png" }, back: { label: "Verso PS2 (USA)", url: "https://i.ebayimg.com/images/g/ziYAAOSwKHxj2uNL/s-l1200.jpg" } },
  { aliases: ["Onimusha", "Onimusha Warlords"], title: "Onimusha: Warlords", platform: "PS2", year: 2001, character: "Samanosuke Akechi", front: { label: "Caixa de PS2 (USA)", url: "https://raw.githubusercontent.com/libretro-thumbnails/Sony_-_PlayStation_2/master/Named_Boxarts/Onimusha%20-%20Warlords%20(USA).png" }, back: { label: "Verso PS2 (USA)", url: "https://www.blueroms.ws/static/game/3122/imgs/covers/cover2.jpg" } },
  { aliases: ["Resident Evil", "Resident Evil 1"], title: "Resident Evil", platform: "PS1", year: 1996, character: "Jill Valentine", front: { label: "Caixa de PS1 (PAL)", url: "https://secondhand-gaming.de/cdn/shop/files/Sony_PS1_Spiel_Resident_Evil.jpg?v=1792649843&width=1200" }, back: { label: "Verso PS1 (USA)", url: "https://psxdatacenter.com/images/hires/U/R/SLUS-00170/SLUS-00170-B-ALL.jpg" } },
  { aliases: ["Final Fantasy", "Final Fantasy 1"], title: "Final Fantasy", platform: "NES", year: 1987, character: "Guerreiro da Luz", front: { label: "Caixa de PS1 (Japão)", url: "https://psxdatacenter.com/images/hires/J/F/SLPS-03430/SLPS-03430-F-ALL.jpg" }, back: { label: "Verso PS1 (Japão)", url: "https://psxdatacenter.com/images/hires/J/F/SLPS-03430/SLPS-03430-B-ALL.jpg" } },
  { aliases: ["Pokemon Leaf Green", "Pokémon Leaf Green", "Pokemon LeafGreen", "Pokémon LeafGreen", "Pokemon LeafGreen Version"], title: "Pokémon LeafGreen", platform: "GBA", year: 2004, character: "Venusaur", front: { label: "Caixa de GBA (USA, Europe)", url: leafGreenFrontCover }, back: { label: "Verso GBA (USA)", url: leafGreenBackCover }, backdrop: { label: "Cena do jogo (GBA)", url: leafGreenBackdrop } },
  { aliases: ["Pokemon Fire Red", "Pokémon Fire Red", "Pokemon FireRed", "Pokémon FireRed", "Pokemon FireRed Version"], title: "Pokémon FireRed", platform: "GBA", year: 2004, character: "Charizard", front: { label: "Caixa de GBA (USA, Europe)", url: "https://raw.githubusercontent.com/libretro-thumbnails/Nintendo_-_Game_Boy_Advance/master/Named_Boxarts/Pokemon%20-%20FireRed%20Version%20(USA%2C%20Europe).png" } },
  { aliases: ["Pokemon Emerald", "Pokémon Emerald", "Pokemon Emerald Version"], title: "Pokémon Emerald", platform: "GBA", year: 2004, character: "Rayquaza", front: { label: "Caixa de GBA (USA, Europe)", url: "https://raw.githubusercontent.com/libretro-thumbnails/Nintendo_-_Game_Boy_Advance/master/Named_Boxarts/Pokemon%20-%20Emerald%20Version%20(USA%2C%20Europe).png" } },
  { aliases: ["Pokemon Ruby", "Pokémon Ruby", "Pokemon Ruby Version"], title: "Pokémon Ruby", platform: "GBA", year: 2002, character: "Groudon", front: { label: "Caixa de GBA (USA, Europe)", url: "https://raw.githubusercontent.com/libretro-thumbnails/Nintendo_-_Game_Boy_Advance/master/Named_Boxarts/Pokemon%20-%20Ruby%20Version%20(USA%2C%20Europe).png" } },
  { aliases: ["Pokemon Sapphire", "Pokémon Sapphire", "Pokemon Sapphire Version"], title: "Pokémon Sapphire", platform: "GBA", year: 2002, character: "Kyogre", front: { label: "Caixa de GBA (USA, Europe)", url: "https://raw.githubusercontent.com/libretro-thumbnails/Nintendo_-_Game_Boy_Advance/master/Named_Boxarts/Pokemon%20-%20Sapphire%20Version%20(USA%2C%20Europe).png" } },
  { aliases: ["Assassin's Creed Origins"], title: "Assassin's Creed Origins", platform: "Xbox One", year: 2017, character: "Bayek", front: { label: "Capa de Xbox One", url: "https://cdn.awsli.com.br/2500x2500/53/53761/produto/19075342/27269371ac.jpg" }, back: { label: "Verso Xbox One", url: "https://m.media-amazon.com/images/I/A1KP3lC0rUL.jpg" } },
  { aliases: ["Fallout 3"], title: "Fallout 3", platform: "PS3", year: 2008, character: "Vault Boy", front: { label: "Caixa de PS3", url: "https://www.gamebuy.ru/sites/default/files/files/fallout-3-ps3_playstation-3_cover_0.jpg" }, back: { label: "Verso PS3 (Game of the Year)", url: "https://m.media-amazon.com/images/I/9158LoOopTL.jpg" } },
  { aliases: ["Tales of Symphonia"], title: "Tales of Symphonia", platform: "PS3", year: 2003, character: "Noishe", front: { label: "Caixa de PS3 (Chronicles)", url: "https://cdn11.bigcommerce.com/s-kzjsut/images/stencil/1280x1280/products/2817/14296/91Y97bRtLRL._SL1500___19576.1614965971.jpg?c=2?imbypass=on" } },
  { aliases: ["Planet Zoo"], title: "Planet Zoo", platform: "PC", year: 2019, character: "Leão", front: { label: "Capa do Planet Zoo", url: "https://upload.wikimedia.org/wikipedia/pt/a/aa/Planet_Zoo_capa_digital.jpg" } },
  { aliases: ["007 First Light"], title: "007 First Light", platform: "PC", year: 2026, character: "James Bond", front: { label: "Capa do 007 First Light", url: "https://upload.wikimedia.org/wikipedia/pt/2/2b/007_First_Light_%282026%29_cover.jpg" }, back: { label: "Verso PS5", url: "https://static.loombard.pl/library/2026/8/31/12/md_qsePakLJ1TMb6xOU1dLTL6pVn3X2A6hgMbpTqirt.webp/gra-na-ps5-007-first-light-ean-gtin-884095225308" } },
];

// Plataforma digitada -> pasta do sistema no Libretro Thumbnails
// (mesmo mapa do servidor).
function libretroSystem(
  platform: string | null,
): { repo: string; label: string } | null {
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

const ROMAN_NUMERALS: Record<string, string> = {
  i: "1", ii: "2", iii: "3", iv: "4", v: "5",
  vi: "6", vii: "7", viii: "8", ix: "9", x: "10",
};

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

// Variantes No-Intro do nome do arquivo (mesmas do servidor):
// "Pokémon Leaf Green" digitado é "Pokemon - LeafGreen Version".
function libretroNameVariants(title: string): string[] {
  const base = libretroName(title);
  const smallLower = (name: string) =>
    name.replace(/\b(the|of|and|a|an|in|on|to)\b/gi, (w, _g, offset: number) =>
      offset === 0 ? w : w.toLowerCase(),
    );
  const smallUpper = (name: string) =>
    name.replace(/\b(the|of|and)\b/gi, (w) =>
      w.charAt(0).toUpperCase() + w.slice(1).toLowerCase(),
    );
  const words = base.split(" ").filter(Boolean);
  const noIntro: string[] = [];
  if (words.length >= 2) {
    if (/^the\s+/i.test(base)) {
      const rest = words.slice(1).filter((w) => w !== "-");
      for (let split = 2; split < rest.length; split++) {
        noIntro.push(
          `${rest.slice(0, split).join(" ")}, The - ${rest.slice(split).join(" ")}`,
        );
      }
      noIntro.push(rest.join(" "));
    }
    const joinAt = (i: number) => {
      const a = words[i] ?? "";
      const b = words[i + 1] ?? "";
      return [
        ...words.slice(0, i),
        a + b.charAt(0).toUpperCase() + b.slice(1),
        ...words.slice(i + 2),
      ].join(" ");
    };
    const joinedLast = joinAt(words.length - 2);
    const joinedOthers: string[] = [];
    for (let i = 0; i < words.length - 2; i++) joinedOthers.push(joinAt(i));
    const dashedOf = (name: string) => {
      const w = name.split(" ");
      const out: string[] = [];
      for (let split = 1; split < Math.min(w.length, 4); split++) {
        out.push(`${w.slice(0, split).join(" ")} - ${w.slice(split).join(" ")}`);
      }
      return out;
    };
    noIntro.push(joinedLast, `${joinedLast} Version`);
    for (const d of dashedOf(joinedLast)) noIntro.push(d, `${d} Version`);
    for (const d of dashedOf(base)) noIntro.push(d, `${d} Version`);
    noIntro.push(`${base} Version`);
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
  // No celular, conferir variante demais pesa: as formas prováveis vêm
  // primeiro e o corte fica nas 20 primeiras.
  return [...variants].slice(0, 20);
}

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

interface LibretroHit {
  name: string;
  region: string;
  url: string;
}

async function probeLibretro(
  repo: string,
  kind: "Named_Boxarts" | "Named_Snaps",
  names: string[],
  regions: string[],
): Promise<LibretroHit[]> {
  const candidates = names.flatMap((name) =>
    regions.map((region) => ({
      name,
      region,
      url: `https://raw.githubusercontent.com/libretro-thumbnails/${repo}/master/${kind}/${encodeURIComponent(region ? `${name} (${region}).png` : `${name}.png`)}`,
    })),
  );
  const found = await Promise.all(
    candidates.map(async (candidate) =>
      (await imageLoads(candidate.url)) ? candidate : null,
    ),
  );
  return found.filter((f): f is LibretroHit => f != null);
}

async function searchLibretroKind(
  title: string,
  platform: string | null,
  kind: "Named_Boxarts" | "Named_Snaps",
  knownNames?: string[],
): Promise<LibretroHit[]> {
  const system = libretroSystem(platform);
  if (!system) return [];
  const names = knownNames?.length ? knownNames : libretroNameVariants(title);
  const firstTier = LIBRETRO_REGIONS.slice(0, 3);
  const restTier = LIBRETRO_REGIONS.slice(3);
  // Confere em levas de nomes e para na primeira leva que acerta, pra
  // não disparar dezenas de imagens à toa no celular.
  let hits: LibretroHit[] = [];
  for (let i = 0; i < names.length && hits.length === 0; i += 4) {
    hits = await probeLibretro(system.repo, kind, names.slice(i, i + 4), firstTier);
  }
  if (hits.length === 0) {
    for (let i = 0; i < names.length && hits.length === 0; i += 4) {
      hits = await probeLibretro(system.repo, kind, names.slice(i, i + 4), restTier);
    }
  } else {
    const foundNames = [...new Set(hits.map((h) => h.name))];
    hits = [...hits, ...(await probeLibretro(system.repo, kind, foundNames, restTier))];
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
    });
}

function catalogMatch(
  title: string,
  platform: string | null,
  releaseYear: number | null,
): CatalogArt | null {
  const key = titleKey(title);
  const systemLabel = libretroSystem(platform)?.label ?? null;
  const matches = CLIENT_CATALOG.filter((game) =>
    game.aliases.some(
      (alias) =>
        titleKey(alias) === key ||
        titleKey(alias).replaceAll(" ", "") === key.replaceAll(" ", ""),
    ),
  );
  for (const game of matches) {
    if (releaseYear != null && Math.abs(game.year - releaseYear) > 3) continue;
    // Plataforma de console diferente da do jogo catalogado = outro
    // jogo/era (God of War de PS4 não pega a caixa clássica de PS2).
    // Sem console reconhecido (PC, Celular, em branco), vale o catálogo.
    if (systemLabel && game.platform !== systemLabel) {
      const sameFamily =
        (systemLabel.startsWith("Xbox") && game.platform.startsWith("Xbox")) ||
        (systemLabel.startsWith("PS") && game.platform.startsWith("PS") && releaseYear != null);
      if (!sameFamily) continue;
    }
    return game;
  }
  return null;
}

async function searchWikipediaClient(
  title: string,
  platform: string | null,
  releaseYear: number | null,
): Promise<ClientArtResult[]> {
  const baseTitle = title.replace(/\s+(1|I)$/i, "").trim();
  const queries = [
    `${baseTitle} ${platform ?? ""} ${releaseYear ?? ""} jogo`.replace(/\s+/g, " ").trim(),
    `${baseTitle} jogo`,
    baseTitle,
  ].filter((q, i, all) => all.indexOf(q) === i);
  const results: ClientArtResult[] = [];
  for (const lang of ["pt", "en"]) {
    for (const query of queries) {
      try {
        const res = await fetch(
          `https://${lang}.wikipedia.org/w/api.php?action=query&format=json&origin=*&generator=search` +
            `&gsrsearch=${encodeURIComponent(query)}&gsrlimit=6&gsrnamespace=0` +
            `&prop=pageimages&piprop=thumbnail|original&pithumbsize=480`,
          { signal: AbortSignal.timeout(10_000) },
        );
        if (!res.ok) continue;
        const data = (await res.json()) as {
          query?: {
            pages?: Record<
              string,
              {
                title?: string;
                index?: number;
                original?: { source?: string };
                thumbnail?: { source?: string };
              }
            >;
          };
        };
        const pages = Object.values(data.query?.pages ?? {})
          .filter((page) => {
            if (!page.title || !page.original?.source) return false;
            if (/^(lista|anexo|list of)/i.test(page.title)) return false;
            const pageKey = normalizeText(page.title.replace(/\([^)]*\)/g, ""));
            const wantedKey = normalizeText(baseTitle);
            // Artigo do jogo exato (ou edição dele): sequência com nome
            // parecido não entra — "Hades" não pode trazer o Hades II.
            const rest = pageKey.startsWith(`${wantedKey} `)
              ? pageKey.slice(wantedKey.length + 1)
              : null;
            if (
              pageKey !== wantedKey &&
              !(
                rest &&
                /^(edition|remastered|complete|definitive|game of the year|goty)\b/.test(rest)
              )
            ) {
              return false;
            }
            const year = page.title.match(/\((?:[^)]*?)(\d{4})\)/)?.[1];
            if (year && releaseYear != null && Math.abs(Number(year) - releaseYear) > 2) {
              return false;
            }
            return true;
          })
          .sort((a, b) => (a.index ?? 99) - (b.index ?? 99));
        const best = pages[0];
        if (best?.title && best.original?.source) {
          const frontUrl = best.original.source.split("?")[0] ?? best.original.source;
          if (!results.some((r) => r.frontUrl === frontUrl)) {
            results.push({
              id: `wikipedia-${lang}-client`,
              label: `${best.title} (Wikipedia)`,
              source: "Wikipedia",
              frontUrl,
              backUrl: null,
              previewUrl: best.thumbnail?.source ?? previewOf(frontUrl),
              previewKey: "",
              backPreviewUrl: null,
              backPreviewKey: null,
            });
          }
          break;
        }
      } catch {
        // Fonte fora do ar: as outras seguram a busca.
      }
    }
    if (results.length >= 2) break;
  }
  return results;
}

async function searchAppStoreClient(
  title: string,
  platform: string | null,
): Promise<{
  results: ClientArtResult[];
  backdrops: ClientBackdropResult[];
  suggestion: ClientArtSearch["suggestion"];
}> {
  const p = normalizeText(platform ?? "");
  if (platform && !/(celular|android|ios|iphone|mobile)/.test(p)) {
    return { results: [], backdrops: [], suggestion: EMPTY_SUGGESTION };
  }
  try {
    const res = await fetch(
      `https://itunes.apple.com/search?term=${encodeURIComponent(title)}&media=software&limit=5&country=BR`,
      { signal: AbortSignal.timeout(10_000) },
    );
    if (!res.ok) return { results: [], backdrops: [], suggestion: EMPTY_SUGGESTION };
    const data = (await res.json()) as {
      results?: Array<{
        trackName?: string;
        artistName?: string;
        primaryGenreName?: string;
        releaseDate?: string;
        artworkUrl512?: string;
        artworkUrl100?: string;
        screenshotUrls?: string[];
      }>;
    };
    const items = (data.results ?? [])
      .filter((item) => item.trackName && titleScore(title, item.trackName) >= 0.6)
      .slice(0, 2);
    const results: ClientArtResult[] = items
      .map((item, i): ClientArtResult | null => {
        const art = item.artworkUrl512 ?? item.artworkUrl100;
        if (!art || !item.trackName) return null;
        const frontUrl = art.replace(/\/\d+x\d+bb\.(jpg|png)$/, "/512x512bb.jpg");
        return {
          id: `appstore-client-${i}`,
          label: `${item.trackName} (celular)`,
          source: "App Store",
          frontUrl,
          backUrl: null,
          previewUrl: previewOf(frontUrl),
          previewKey: "",
          backPreviewUrl: null,
          backPreviewKey: null,
        };
      })
      .filter((r): r is ClientArtResult => r != null);
    const first =
      items[0]?.trackName && titleScore(title, items[0].trackName) >= 0.85
        ? items[0]
        : undefined;
    return {
      results,
      backdrops: (first?.screenshotUrls ?? []).slice(0, 3).map((url, i) => ({
        id: `appstore-shot-client-${i}`,
        label: `Cena de ${first?.trackName ?? title} (celular)`,
        source: "App Store",
        url,
        previewUrl: previewOf(url),
        previewKey: "",
      })),
      suggestion: first
        ? {
            genre: first.primaryGenreName ?? null,
            developer: first.artistName ?? null,
            releaseOn: first.releaseDate ? first.releaseDate.slice(0, 10) : null,
            themeTitle: null,
            themeUrl: null,
          }
        : EMPTY_SUGGESTION,
    };
  } catch {
    return { results: [], backdrops: [], suggestion: EMPTY_SUGGESTION };
  }
}

/**
 * Busca de capa/contracapa/fundo direto do navegador. Roda em paralelo
 * com a busca do servidor e o formulário junta os dois resultados — na
 * cópia publicada, onde o servidor não baixa imagem de fora, é esta
 * busca que traz a capa.
 */
export async function searchArtClient(input: {
  title: string;
  platform: string | null;
  releaseYear: number | null;
}): Promise<ClientArtSearch> {
  const { title, platform, releaseYear } = input;
  const catalog = catalogMatch(title, platform, releaseYear);
  const system = libretroSystem(platform);
  const [catalogFrontOk, catalogBackOk, catalogBackdropOk, boxHits, wikipedia, appStore] =
    await Promise.all([
      catalog?.front ? imageLoads(previewOf(catalog.front.url)) : Promise.resolve(false),
      catalog?.back ? imageLoads(previewOf(catalog.back.url)) : Promise.resolve(false),
      catalog?.backdrop ? imageLoads(previewOf(catalog.backdrop.url)) : Promise.resolve(false),
      system
        ? searchLibretroKind(title, platform, "Named_Boxarts")
        : Promise.resolve<LibretroHit[]>([]),
      searchWikipediaClient(title, platform, releaseYear),
      searchAppStoreClient(title, platform),
    ]);
  const snapHits = system
    ? await searchLibretroKind(
        title,
        platform,
        "Named_Snaps",
        boxHits.length > 0 ? [...new Set(boxHits.map((h) => h.name))] : undefined,
      )
    : [];

  const results: ClientArtResult[] = [];
  if (catalog?.front && catalogFrontOk) {
    results.push({
      id: "catalogo-capa-client",
      label: catalog.front.label,
      source: "caixa física",
      frontUrl: catalog.front.url,
      backUrl: null,
      previewUrl: previewOf(catalog.front.url),
      previewKey: "",
      backPreviewUrl: null,
      backPreviewKey: null,
    });
  }
  for (const hit of boxHits.slice(0, 3)) {
    if (results.some((r) => r.frontUrl === hit.url)) continue;
    results.push({
      id: `libretro-client-${hit.region || "plain"}`,
      label: `Caixa de ${system?.label ?? "console"}${hit.region ? ` (${hit.region})` : ""}`,
      source: "Libretro",
      frontUrl: hit.url,
      backUrl: null,
      previewUrl: previewOf(hit.url),
      previewKey: "",
      backPreviewUrl: null,
      backPreviewKey: null,
    });
  }
  // Com console, a caixa dele manda; Wikipedia entra se ela não veio.
  // Sem console (PC/celular), Wikipedia e App Store são as fontes daqui.
  if (!system || boxHits.length === 0) {
    for (const result of wikipedia) {
      if (!results.some((r) => r.frontUrl === result.frontUrl)) results.push(result);
    }
  }
  for (const result of appStore.results) {
    if (!results.some((r) => r.frontUrl === result.frontUrl)) results.push(result);
  }

  const backCovers: ClientBackdropResult[] =
    catalog?.back && catalogBackOk
      ? [
          {
            id: "catalogo-contracapa-client",
            label: catalog.back.label,
            source: "caixa física",
            url: catalog.back.url,
            previewUrl: previewOf(catalog.back.url),
            previewKey: "",
          },
        ]
      : [];

  const backdrops: ClientBackdropResult[] = [
    ...(catalog?.backdrop && catalogBackdropOk
      ? [
          {
            id: "catalogo-fundo-client",
            label: catalog.backdrop.label,
            source: "caixa física",
            url: catalog.backdrop.url,
            previewUrl: previewOf(catalog.backdrop.url),
            previewKey: "",
          },
        ]
      : []),
    ...snapHits.slice(0, 2).map((hit) => ({
      id: `libretro-snap-client-${hit.region || "plain"}`,
      label: `Cena do jogo (${system?.label ?? "console"}${hit.region ? ` ${hit.region}` : ""})`,
      source: "Libretro",
      url: hit.url,
      previewUrl: previewOf(hit.url),
      previewKey: "",
    })),
    ...appStore.backdrops,
  ];

  return {
    results: results.slice(0, 8),
    backCovers,
    backdrops: backdrops.slice(0, 4),
    suggestion: appStore.suggestion,
    identified: catalog
      ? {
          title: catalog.title,
          platform: platform ?? catalog.platform,
          year: releaseYear ?? catalog.year,
          character: catalog.character,
          note:
            releaseYear != null || platform
              ? `Identifiquei ${releaseYear != null ? `pelo ano ${releaseYear}` : ""}${releaseYear != null && platform ? " e pela " : ""}${platform ? `plataforma ${platform}` : ""}: é o jogo de ${catalog.year} — personagem: ${catalog.character}.`
              : `É o jogo de ${catalog.year} (${catalog.platform}), do ${catalog.character}.`,
          source: "catalogo" as const,
        }
      : null,
  };
}

// ---------------------------------------------------------------------------
// Download da imagem escolhida pelo navegador, reduzida pra guardar no
// app, direto da fonte. Se a fonte bloquear a leitura no navegador
// (CORS/hotlink), quem tenta é o servidor do próprio app, pela URL,
// ao salvar — sem serviço externo no meio.
// ---------------------------------------------------------------------------

async function fetchImageBlob(url: string): Promise<Blob | null> {
  try {
    const res = await fetch(url, {
      mode: "cors",
      referrerPolicy: "no-referrer",
      signal: AbortSignal.timeout(20_000),
    });
    if (!res.ok) return null;
    const blob = await res.blob();
    if (blob.size === 0 || blob.size > 15 * 1024 * 1024) return null;
    if (blob.type && !blob.type.startsWith("image/")) return null;
    return blob;
  } catch {
    return null;
  }
}

async function blobToJpegBase64(
  blob: Blob,
  maxDimension: number,
): Promise<string> {
  const bitmap = await createImageBitmap(blob).catch(() => null);
  let width: number;
  let height: number;
  let source: CanvasImageSource;
  let objectUrl: string | null = null;
  if (bitmap) {
    width = bitmap.width;
    height = bitmap.height;
    source = bitmap;
  } else {
    objectUrl = URL.createObjectURL(blob);
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("imagem ilegível"));
      el.src = objectUrl as string;
    });
    width = img.naturalWidth;
    height = img.naturalHeight;
    source = img;
  }
  try {
    if (!width || !height) throw new Error("imagem sem tamanho");
    let scale = Math.min(1, maxDimension / Math.max(width, height));
    for (let attempt = 0; attempt < 3; attempt++) {
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(width * scale));
      canvas.height = Math.max(1, Math.round(height * scale));
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("canvas indisponível");
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
      const quality = attempt === 0 ? 0.86 : attempt === 1 ? 0.74 : 0.62;
      const jpeg = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, "image/jpeg", quality),
      );
      if (!jpeg) throw new Error("não consegui converter a imagem");
      if (jpeg.size <= 900 * 1024 || attempt === 2) {
        const bytes = new Uint8Array(await jpeg.arrayBuffer());
        let binary = "";
        const chunk = 0x8000;
        for (let i = 0; i < bytes.length; i += chunk) {
          binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
        }
        return btoa(binary);
      }
      scale *= 0.75;
    }
    throw new Error("imagem grande demais");
  } finally {
    bitmap?.close();
    if (objectUrl) URL.revokeObjectURL(objectUrl);
  }
}

// Espelhos públicos do mesmo arquivo do GitHub que liberam a leitura
// no navegador (CORS): o raw.githubusercontent.com exibe a imagem na
// prévia, mas não deixa o navegador baixar os bytes — era por isso que
// a capa e a arte de fundo do LeafGreen (caixa/cena do Libretro)
// apareciam na busca e sumiam ao salvar na cópia publicada, enquanto a
// contracapa embutida no app salvava normal (relato do Lucas em
// 28/12/2026). O espelho entrega os mesmos bytes do mesmo repositório.
function downloadCandidates(url: string): string[] {
  const candidates = [url];
  try {
    const parsed = new URL(url);
    const parts = parsed.pathname.split("/").filter(Boolean);
    if (parsed.hostname === "raw.githubusercontent.com" && parts.length >= 4) {
      const [owner, repo, branch, ...rest] = parts;
      const path = rest.join("/");
      candidates.push(
        `https://cdn.jsdelivr.net/gh/${owner}/${repo}@${branch}/${path}`,
        `https://cdn.statically.io/gh/${owner}/${repo}/${branch}/${path}`,
      );
    } else if (
      parsed.hostname === "github.com" &&
      parts.length >= 5 &&
      (parts[2] === "blob" || parts[2] === "raw")
    ) {
      const [owner, repo, , branch, ...rest] = parts;
      candidates.push(
        `https://cdn.jsdelivr.net/gh/${owner}/${repo}@${branch}/${rest.join("/")}`,
      );
    }
  } catch {
    // Link torto: só o original mesmo.
  }
  return candidates;
}

/**
 * Baixa a imagem do link (manual ou da busca) aqui no navegador e
 * devolve os bytes em base64 (JPEG reduzido) pro servidor guardar.
 * Lança erro com motivo legível se nenhum caminho baixar.
 */
export async function downloadArtImage(
  url: string,
  maxDimension = 900,
): Promise<string> {
  const trimmed = url.trim();
  // Arte embutida no app (ex.: capa/contracapa/fundo do LeafGreen) vem
  // como caminho da própria página ou data URI: baixa igual, sem CORS.
  const embedded =
    trimmed.startsWith("/") ||
    trimmed.startsWith("./") ||
    trimmed.startsWith("data:image/");
  if (!embedded && !isPublicHttpUrl(trimmed)) {
    throw new Error("esse link não parece um link público de imagem (http/https)");
  }
  for (const candidate of downloadCandidates(trimmed)) {
    const blob = await fetchImageBlob(candidate);
    if (!blob) continue;
    try {
      return await blobToJpegBase64(blob, maxDimension);
    } catch {
      // Baixou mas não é imagem de verdade: tenta o próximo caminho.
    }
  }
  throw new Error("não consegui baixar a imagem desse link");
}

/**
 * Converte qualquer Blob de imagem em:
 * - base64 JPEG reduzido (para a Gemini IA analisar);
 * - cutoutDataUrl PNG transparente com recorte automático de fundo
 *   sólido (para o motor WebGL extrudar a imagem em 3D real!).
 */
export async function blobToReferenceJpeg(
  blob: Blob,
  maxDimension = 640,
): Promise<{ base64: string; previewUrl: string; cutoutDataUrl: string }> {
  const [base64, cutoutDataUrl] = await Promise.all([
    blobToJpegBase64(blob, maxDimension),
    blobToCutoutPngDataUrl(blob, 160),
  ]);
  return {
    base64,
    previewUrl: `data:image/jpeg;base64,${base64}`,
    cutoutDataUrl,
  };
}

/**
 * Converte uma foto escolhida do dispositivo (File) para capa/contracapa/arte
 * otimizada em JPEG (base64) pronta pra salvar no Supabase Storage.
 */
export async function fileToArtJpeg(
  file: File,
  maxDimension = 1000,
): Promise<{ base64: string; previewUrl: string }> {
  if (!file.type.startsWith("image/")) {
    throw new Error("Escolhe um arquivo de imagem (JPG, PNG, WebP, GIF ou AVIF).");
  }
  if (isGifFile(file)) {
    const dataUrl = await fileToRawGifDataUrl(file);
    const base64 = dataUrl.replace(/^data:image\/gif;base64,/i, "");
    return { base64, previewUrl: dataUrl };
  }
  const base64 = await blobToJpegBase64(file, maxDimension);
  return {
    base64,
    previewUrl: `data:image/jpeg;base64,${base64}`,
  };
}

/**
 * Converte uma foto escolhida do dispositivo (File) para referência 3D.
 */
export async function fileToReferenceJpeg(
  file: File,
  maxDimension = 640,
): Promise<{ base64: string; previewUrl: string; cutoutDataUrl: string }> {
  if (!file.type.startsWith("image/")) {
    throw new Error("Escolhe um arquivo de imagem (JPG, PNG, WebP ou AVIF).");
  }
  return await blobToReferenceJpeg(file, maxDimension);
}

/**
 * Baixa uma imagem a partir de um link (URL) da internet — tenta primeiro
 * direto no navegador e, se o site bloquear CORS, usa o proxy autenticado
 * fornecido em `proxyFetch` — e devolve o recorte 3D pronto.
 */
export async function urlToReferenceJpeg(
  url: string,
  proxyFetch?: (targetUrl: string) => Promise<Blob | null>,
  maxDimension = 640,
): Promise<{ base64: string; previewUrl: string; cutoutDataUrl: string }> {
  const trimmed = url.trim();
  if (!trimmed.startsWith("data:image/") && !isPublicHttpUrl(trimmed)) {
    throw new Error("Cola um link público válido de imagem (começando com https:// ou http://).");
  }
  let blob: Blob | null = null;
  for (const candidate of downloadCandidates(trimmed)) {
    blob = await fetchImageBlob(candidate);
    if (blob) break;
  }
  if (!blob && proxyFetch) {
    blob = await proxyFetch(trimmed);
  }
  if (!blob) {
    throw new Error("Não consegui baixar a imagem desse link. Tenta outro link ou baixa e envia a foto.");
  }
  return await blobToReferenceJpeg(blob, maxDimension);
}

/**
 * Remove fundo sólido (branco, preto ou cor uniforme nas bordas) via
 * flood-fill a partir das 4 bordas, recorta pro bounding box do objeto
 * e devolve um PNG transparente quadrado (leve, ~8–25 KB) pronto para
 * extrusão 3D em WebGL.
 */
async function blobToCutoutPngDataUrl(
  blob: Blob,
  targetSize = 160,
): Promise<string> {
  const bitmap = await createImageBitmap(blob).catch(() => null);
  let width: number;
  let height: number;
  let source: CanvasImageSource;
  let objectUrl: string | null = null;
  if (bitmap) {
    width = bitmap.width;
    height = bitmap.height;
    source = bitmap;
  } else {
    objectUrl = URL.createObjectURL(blob);
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("imagem ilegível"));
      el.src = objectUrl as string;
    });
    width = img.naturalWidth;
    height = img.naturalHeight;
    source = img;
  }

  try {
    const workMax = 180;
    const scale = Math.min(1, workMax / Math.max(width, height));
    const w = Math.max(16, Math.round(width * scale));
    const h = Math.max(16, Math.round(height * scale));

    const work = document.createElement("canvas");
    work.width = w;
    work.height = h;
    const wctx = work.getContext("2d", { willReadFrequently: true });
    if (!wctx) throw new Error("canvas indisponível");
    wctx.clearRect(0, 0, w, h);
    wctx.drawImage(source, 0, 0, w, h);

    const imgData = wctx.getImageData(0, 0, w, h);
    const data = imgData.data;

    // Verifica se a imagem já possui transparência significativa nas bordas.
    let borderTransparent = 0;
    let borderTotal = 0;
    let bgR = 0;
    let bgG = 0;
    let bgB = 0;
    let bgCount = 0;
    const sampleBorder = (x: number, y: number) => {
      const idx = (y * w + x) * 4;
      borderTotal++;
      if ((data[idx + 3] ?? 255) < 180) {
        borderTransparent++;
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

    const alreadyTransparent = borderTransparent / Math.max(1, borderTotal) > 0.25;
    if (!alreadyTransparent && bgCount > 0) {
      const avgR = bgR / bgCount;
      const avgG = bgG / bgCount;
      const avgB = bgB / bgCount;
      // Confere se as bordas têm cor relativamente uniforme (fundo sólido).
      let uniform = 0;
      const checkUniform = (x: number, y: number) => {
        const idx = (y * w + x) * 4;
        const d =
          Math.abs((data[idx] ?? 0) - avgR) +
          Math.abs((data[idx + 1] ?? 0) - avgG) +
          Math.abs((data[idx + 2] ?? 0) - avgB);
        if (d < 95) uniform++;
      };
      for (let x = 0; x < w; x++) {
        checkUniform(x, 0);
        checkUniform(x, h - 1);
      }
      for (let y = 1; y < h - 1; y++) {
        checkUniform(0, y);
        checkUniform(w - 1, y);
      }

      if (uniform / Math.max(1, borderTotal) > 0.55) {
        // Flood-fill a partir de todos os pixels de borda parecidos com o fundo.
        const visited = new Uint8Array(w * h);
        const queue = new Int32Array(w * h);
        let qHead = 0;
        let qTail = 0;

        const isBg = (p: number) => {
          const idx = p * 4;
          const a = data[idx + 3] ?? 255;
          if (a < 40) return true;
          const dr = (data[idx] ?? 0) - avgR;
          const dg = (data[idx + 1] ?? 0) - avgG;
          const db = (data[idx + 2] ?? 0) - avgB;
          return dr * dr + dg * dg + db * db <= 42 * 42 * 3;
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
        wctx.putImageData(imgData, 0, 0);
      }
    }

    // Encontra o bounding box da figura recortada e centraliza em quadrado.
    let minX = w;
    let minY = h;
    let maxX = -1;
    let maxY = -1;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if ((data[(y * w + x) * 4 + 3] ?? 0) > 40) {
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
    const pad = Math.round(targetSize * 0.06);
    const inner = targetSize - pad * 2;
    const fit = Math.min(inner / cropW, inner / cropH);
    const drawW = Math.max(1, Math.round(cropW * fit));
    const drawH = Math.max(1, Math.round(cropH * fit));
    const dx = Math.round((targetSize - drawW) / 2);
    const dy = Math.round((targetSize - drawH) / 2);

    const out = document.createElement("canvas");
    out.width = targetSize;
    out.height = targetSize;
    const octx = out.getContext("2d");
    if (!octx) throw new Error("canvas indisponível");
    octx.clearRect(0, 0, targetSize, targetSize);
    octx.drawImage(work, minX, minY, cropW, cropH, dx, dy, drawW, drawH);
    return out.toDataURL("image/png");
  } finally {
    bitmap?.close();
    if (objectUrl) URL.revokeObjectURL(objectUrl);
  }
}

/**
 * Pipeline HD (1024×1024) exclusivo para Action Figures 3D do Quarto:
 * - Mantém a resolução original completa da imagem (nunca reduz pra 160px!)
 * - Se a imagem encontrada na web for pequena/baixa qualidade, faz upscale suave
 *   em 2 etapas + filtro Unsharp Mask de nitidez e realce de cor automaticamente!
 * - Recorta o fundo sólido com precisão (máscara 420px + anti-halo) e alinha os pés na base.
 */
async function blobToHdFigureCutoutPng(
  blob: Blob,
  targetSize = 1024,
): Promise<string> {
  const bitmap = await createImageBitmap(blob).catch(() => null);
  let width: number;
  let height: number;
  let source: CanvasImageSource;
  let objectUrl: string | null = null;
  if (bitmap) {
    width = bitmap.width;
    height = bitmap.height;
    source = bitmap;
  } else {
    objectUrl = URL.createObjectURL(blob);
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("imagem ilegível"));
      el.src = objectUrl as string;
    });
    width = img.naturalWidth;
    height = img.naturalHeight;
    source = img;
  }

  try {
    // 1. Máscara de recorte em alta precisão (420px)
    const workMax = 420;
    const sc = Math.min(1, workMax / Math.max(width, height));
    const w = Math.max(32, Math.round(width * sc));
    const h = Math.max(32, Math.round(height * sc));

    const work = document.createElement("canvas");
    work.width = w;
    work.height = h;
    const wctx = work.getContext("2d", { willReadFrequently: true });
    if (!wctx) throw new Error("canvas indisponível");
    wctx.clearRect(0, 0, w, h);
    wctx.drawImage(source, 0, 0, w, h);

    const imgData = wctx.getImageData(0, 0, w, h);
    const data = imgData.data;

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
      const checkUniform = (x: number, y: number) => {
        const idx = (y * w + x) * 4;
        const d =
          Math.abs((data[idx] ?? 0) - avgR) +
          Math.abs((data[idx + 1] ?? 0) - avgG) +
          Math.abs((data[idx + 2] ?? 0) - avgB);
        if (d < 95) uniform++;
      };
      for (let x = 0; x < w; x++) {
        checkUniform(x, 0);
        checkUniform(x, h - 1);
      }
      for (let y = 1; y < h - 1; y++) {
        checkUniform(0, y);
        checkUniform(w - 1, y);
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
        // Anti-halo 1px nas bordas
        const alphaCopy = new Uint8Array(w * h);
        for (let i = 0; i < w * h; i++) alphaCopy[i] = data[i * 4 + 3] ?? 0;
        for (let y = 1; y < h - 1; y++) {
          for (let x = 1; x < w - 1; x++) {
            const p = y * w + x;
            if ((alphaCopy[p] ?? 0) === 0) continue;
            if (
              (alphaCopy[p - 1] ?? 255) === 0 ||
              (alphaCopy[p + 1] ?? 255) === 0 ||
              (alphaCopy[p - w] ?? 255) === 0 ||
              (alphaCopy[p + w] ?? 255) === 0
            ) {
              const idx = p * 4;
              const dr = (data[idx] ?? 0) - avgR;
              const dg = (data[idx + 1] ?? 0) - avgG;
              const db = (data[idx + 2] ?? 0) - avgB;
              if (dr * dr + dg * dg + db * db <= 68 * 68 * 3) data[idx + 3] = 0;
            }
          }
        }
        wctx.putImageData(imgData, 0, 0);
      }
    }

    let minX = w;
    let minY = h;
    let maxX = -1;
    let maxY = -1;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if ((data[(y * w + x) * 4 + 3] ?? 0) > 55) {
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
    const padX = Math.round(targetSize * 0.035);
    const padTop = Math.round(targetSize * 0.035);
    const innerW = targetSize - padX * 2;
    const innerH = targetSize - padTop - 4;
    const fit = Math.min(innerW / cropW, innerH / cropH);
    const drawW = Math.max(1, Math.round(cropW * fit));
    const drawH = Math.max(1, Math.round(cropH * fit));
    const dx = Math.round((targetSize - drawW) / 2);
    const dy = targetSize - 4 - drawH;

    // 2. Desenha a imagem ORIGINAL em alta definição (com upscale suave em 2 etapas se era pequena!)
    const srcMinX = (minX / w) * width;
    const srcMinY = (minY / h) * height;
    const srcCropW = Math.max(1, (cropW / w) * width);
    const srcCropH = Math.max(1, (cropH / h) * height);
    const isLowRes = Math.max(srcCropW, srcCropH) < 620;

    const out = document.createElement("canvas");
    out.width = targetSize;
    out.height = targetSize;
    const octx = out.getContext("2d", { willReadFrequently: true });
    if (!octx) throw new Error("canvas indisponível");
    octx.imageSmoothingEnabled = true;
    octx.imageSmoothingQuality = "high";
    octx.clearRect(0, 0, targetSize, targetSize);

    if (isLowRes) {
      // Passo intermediário reduz serrilhado ao ampliar imagens pequenas
      const midW = Math.max(1, Math.round(Math.sqrt(srcCropW * drawW)));
      const midH = Math.max(1, Math.round(Math.sqrt(srcCropH * drawH)));
      const mid = document.createElement("canvas");
      mid.width = midW;
      mid.height = midH;
      const mctx = mid.getContext("2d")!;
      mctx.imageSmoothingEnabled = true;
      mctx.imageSmoothingQuality = "high";
      mctx.drawImage(source, srcMinX, srcMinY, srcCropW, srcCropH, 0, 0, midW, midH);
      octx.drawImage(mid, 0, 0, midW, midH, dx, dy, drawW, drawH);
    } else {
      octx.drawImage(source, srcMinX, srcMinY, srcCropW, srcCropH, dx, dy, drawW, drawH);
    }

    // Aplica a máscara de recorte limpa quando o fundo precisou ser removido
    if (!alreadyTransparent) {
      const mask = document.createElement("canvas");
      mask.width = targetSize;
      mask.height = targetSize;
      const mctx = mask.getContext("2d")!;
      mctx.imageSmoothingEnabled = true;
      mctx.imageSmoothingQuality = "high";
      mctx.drawImage(work, minX, minY, cropW, cropH, dx, dy, drawW, drawH);
      octx.globalCompositeOperation = "destination-in";
      octx.drawImage(mask, 0, 0);
      octx.globalCompositeOperation = "source-over";
    }

    // 3. Tratamento HD automático (Unsharp Mask 3×3 + realce de contraste/nitidez nos pixels opacos!)
    const hd = octx.getImageData(0, 0, targetSize, targetSize);
    const srcPx = hd.data;
    const dstPx = new Uint8ClampedArray(srcPx);
    const sharpAmt = isLowRes ? 0.62 : 0.34;
    const contrast = isLowRes ? 1.08 : 1.04;
    for (let y = 1; y < targetSize - 1; y++) {
      const row = y * targetSize;
      for (let x = 1; x < targetSize - 1; x++) {
        const i = (row + x) * 4;
        const a = srcPx[i + 3] ?? 0;
        if (a < 25) continue;
        // Só aplica nitidez quando vizinhos também são opacos (evita halo na borda transparente!)
        const up = ((y - 1) * targetSize + x) * 4;
        const dn = ((y + 1) * targetSize + x) * 4;
        const lt = i - 4;
        const rt = i + 4;
        const allOpaque =
          (srcPx[up + 3] ?? 0) > 160 &&
          (srcPx[dn + 3] ?? 0) > 160 &&
          (srcPx[lt + 3] ?? 0) > 160 &&
          (srcPx[rt + 3] ?? 0) > 160;
        for (let c = 0; c < 3; c++) {
          const center = srcPx[i + c] ?? 0;
          let val = center;
          if (allOpaque) {
            const avg =
              ((srcPx[up + c] ?? center) +
                (srcPx[dn + c] ?? center) +
                (srcPx[lt + c] ?? center) +
                (srcPx[rt + c] ?? center)) *
              0.25;
            val = center + (center - avg) * sharpAmt;
          }
          dstPx[i + c] = Math.max(0, Math.min(255, Math.round((val - 128) * contrast + 128)));
        }
      }
    }
    hd.data.set(dstPx);
    octx.putImageData(hd, 0, 0);

    return out.toDataURL("image/png");
  } finally {
    bitmap?.close();
    if (objectUrl) URL.revokeObjectURL(objectUrl);
  }
}

export async function fileToHdFigureCutout(file: File): Promise<string> {
  if (!file.type.startsWith("image/")) {
    throw new Error("Escolhe um arquivo de imagem (JPG, PNG, WebP, GIF ou AVIF).");
  }
  if (isGifFile(file)) {
    return await fileToRawGifDataUrl(file);
  }
  return await blobToHdFigureCutoutPng(file, 1024);
}

export async function urlToHdFigureCutout(
  url: string,
  proxyFetch?: (targetUrl: string) => Promise<Blob | null>,
): Promise<string> {
  const trimmed = url.trim();
  if (/^data:image\/gif\b/i.test(trimmed)) return trimmed;
  if (!trimmed.startsWith("data:image/") && !isPublicHttpUrl(trimmed)) {
    throw new Error("Cola um link público válido de imagem (https:// ou http://).");
  }
  let blob: Blob | null = null;
  for (const candidate of downloadCandidates(trimmed)) {
    blob = await fetchImageBlob(candidate);
    if (blob) break;
  }
  if (!blob && proxyFetch) {
    blob = await proxyFetch(trimmed);
  }
  if (!blob) {
    throw new Error("Não consegui baixar a imagem desse link. Tenta outra foto ou envia do PC/celular.");
  }
  const headerBytes = new Uint8Array(await blob.slice(0, 8).arrayBuffer());
  if (blob.type === "image/gif" || isGifUrlOrData(trimmed) || bytesLookLikeGif(headerBytes)) {
    const gifBlob = blob.type === "image/gif" ? blob : new Blob([await blob.arrayBuffer()], { type: "image/gif" });
    return await blobToDataUrl(gifBlob);
  }
  return await blobToHdFigureCutoutPng(blob, 1024);
}
