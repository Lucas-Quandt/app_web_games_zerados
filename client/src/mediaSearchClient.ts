// Busca inteligente de capas, contracapas, cenários de fundo (backdrops),
// trilha sonora/abertura, ficha técnica e CONTAGEM EXATA DE EPISÓDIOS/TEMPORADAS
// para Filmes, Animes, Séries e Doramas!
// Usa fontes públicas rápidas com CORS (Jikan MyAnimeList, TVMaze, iTunes Movies/TV/Music,
// Wikipedia PT/EN) + busca de imagens do Google via Edge Function já existente.

import { api } from "./api";
import type { ArtResult, ArtSearchResponse, BackdropResult, MediaType } from "./supabaseApi";

function dedupeBy<T>(list: T[], keyOf: (item: T) => string): T[] {
  const seen = new Set<string>();
  const out: T[] = [];
  for (const item of list) {
    const k = keyOf(item);
    if (!k || seen.has(k)) continue;
    seen.add(k);
    out.push(item);
  }
  return out;
}

function isoDateOnly(raw?: string | null): string | null {
  if (!raw) return null;
  const m = raw.match(/^(\d{4}-\d{2}-\d{2})/);
  return m ? m[1]! : null;
}

function normStr(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

/** Limpa sufixos que o usuário costuma digitar em português ("clássico", "1ª temporada", etc.). */
function cleanQueryTitle(raw: string): { query: string; wantsClassic: boolean } {
  const wantsClassic = /\bcl[aá]ssic[oa]\b/i.test(raw);
  const query = raw
    .replace(/\bcl[aá]ssic[oa]\b/gi, "")
    .replace(/\b(anime|s[eé]rie|dorama|filme)\b/gi, "")
    .replace(/\s+/g, " ")
    .trim();
  return { query: query || raw.trim(), wantsClassic };
}

function translateGenrePt(raw?: string | null): string | null {
  if (!raw) return null;
  const map: Record<string, string> = {
    shounen: "Shonen",
    shonen: "Shonen",
    seinen: "Seinen",
    shoujo: "Shojo",
    shojo: "Shojo",
    josei: "Josei",
    kids: "Kodomo",
    kodomo: "Kodomo",
    isekai: "Isekai",
    mecha: "Mecha",
    action: "Ação",
    "action & adventure": "Ação e Aventura",
    adventure: "Aventura",
    animation: "Animação",
    comedy: "Comédia",
    crime: "Crime / Policial",
    documentary: "Documentário",
    drama: "Drama",
    family: "Família",
    fantasy: "Fantasia",
    horror: "Terror",
    mystery: "Mistério",
    romance: "Romance",
    "sci-fi": "Ficção Científica",
    "sci-fi & fantasy": "Ficção Científica",
    "science fiction": "Ficção Científica",
    "slice of life": "Slice of Life (Cotidiano)",
    sports: "Esportes",
    supernatural: "Terror / Sobrenatural",
    suspense: "Suspense / Thriller",
    thriller: "Suspense / Thriller",
    war: "Guerra",
    western: "Faroeste",
    medical: "Médica",
    legal: "Jurídico",
    historical: "Histórico (Sageuk)",
  };
  const key = raw.trim().toLowerCase();
  return map[key] ?? raw.trim();
}

async function fetchJsonSafe<T>(url: string, timeoutMs = 7000): Promise<T | null> {
  const ctrl = new AbortController();
  const timer = window.setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: ctrl.signal });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  } finally {
    window.clearTimeout(timer);
  }
}

interface JikanAnimeEntry {
  mal_id: number;
  title?: string;
  title_english?: string | null;
  type?: string | null;
  episodes?: number | null;
  year?: number | null;
  aired?: { from?: string | null };
  images?: { jpg?: { large_image_url?: string; image_url?: string } };
  studios?: Array<{ name: string }>;
  demographics?: Array<{ name: string }>;
  genres?: Array<{ name: string }>;
}

function pickBestJikanAnime(
  list: JikanAnimeEntry[],
  rawTitle: string,
  releaseYear: number | null,
): JikanAnimeEntry | null {
  if (!list.length) return null;
  const { query, wantsClassic } = cleanQueryTitle(rawTitle);
  const target = normStr(query);

  let best = list[0]!;
  let bestScore = -1e9;

  for (const item of list) {
    let score = 0;
    const tMain = normStr(item.title ?? "");
    const tEng = normStr(item.title_english ?? "");

    if (tMain === target || tEng === target) score += 120;
    else if (tMain.startsWith(target) || tEng.startsWith(target)) score += 50;
    else if (tMain.includes(target) || tEng.includes(target)) score += 25;

    // Prefere série de TV (não filme/OVA curto) quando o usuário está cadastrando Anime
    if (item.type === "TV") score += 45;
    else if (item.type === "ONA") score += 20;
    else if (item.type === "Movie" || item.type === "Special" || item.type === "OVA") score -= 35;

    // Se o usuário NÃO digitou "shippuden" / "boruto" / "z" / "super", penaliza continuações extras quando há match exato
    if (tMain.length > target.length + 3 && !target.includes("shippuden") && tMain.includes("shippuden")) {
      score -= 60;
    }
    if (wantsClassic) {
      const y = item.year ?? (item.aired?.from ? Number(item.aired.from.slice(0, 4)) : 9999);
      score += Math.max(0, 2030 - y); // favorece a versão original mais antiga!
    }
    if (releaseYear) {
      const y = item.year ?? (item.aired?.from ? Number(item.aired.from.slice(0, 4)) : null);
      if (y === releaseYear) score += 90;
      else if (y && Math.abs(y - releaseYear) <= 1) score += 40;
    }
    if (item.episodes && item.episodes > 0) score += 10;

    if (score > bestScore) {
      bestScore = score;
      best = item;
    }
  }
  return best;
}

/** Para animes ainda em exibição (episodes === null no Jikan, ex.: One Piece), conta o total real pela paginação de episódios do MAL! */
async function resolveJikanEpisodes(item: JikanAnimeEntry): Promise<number | null> {
  if (item.episodes != null && item.episodes > 0) return item.episodes;
  const page1 = await fetchJsonSafe<{
    pagination?: { last_visible_page?: number };
    data?: Array<{ mal_id?: number }>;
  }>(`https://api.jikan.moe/v4/anime/${item.mal_id}/episodes?page=1`, 5500);
  const lastPage = page1?.pagination?.last_visible_page ?? 0;
  if (lastPage <= 0) return null;
  if (lastPage === 1) return page1?.data?.length ?? null;
  const lastRes = await fetchJsonSafe<{ data?: Array<{ mal_id?: number }> }>(
    `https://api.jikan.moe/v4/anime/${item.mal_id}/episodes?page=${lastPage}`,
    5500,
  );
  const lastCount = lastRes?.data?.length ?? 50;
  return (lastPage - 1) * 100 + lastCount;
}

interface TvMazeSearchEntry {
  score?: number;
  show?: {
    id: number;
    name?: string;
    premiered?: string | null;
    genres?: string[];
    language?: string | null;
    network?: { name?: string; country?: { name?: string; code?: string } } | null;
    webChannel?: { name?: string; country?: { name?: string; code?: string } } | null;
    image?: { original?: string; medium?: string } | null;
  };
}

function pickBestTvMazeShow(
  list: TvMazeSearchEntry[],
  rawTitle: string,
  mediaType: "series" | "doramas",
  releaseYear: number | null,
): NonNullable<TvMazeSearchEntry["show"]> | null {
  const shows = list.map((e) => e.show).filter((s): s is NonNullable<TvMazeSearchEntry["show"]> => Boolean(s));
  if (!shows.length) return null;
  const target = normStr(cleanQueryTitle(rawTitle).query);
  let best = shows[0]!;
  let bestScore = -1e9;
  for (const sh of shows) {
    let score = 0;
    const nm = normStr(sh.name ?? "");
    if (nm === target) score += 100;
    else if (nm.startsWith(target)) score += 45;
    else if (nm.includes(target)) score += 20;

    if (mediaType === "doramas") {
      const code = (sh.network?.country?.code ?? sh.webChannel?.country?.code ?? "").toUpperCase();
      const lang = (sh.language ?? "").toLowerCase();
      if (["KR", "JP", "CN", "TW", "TH"].includes(code) || ["korean", "japanese", "chinese"].includes(lang)) {
        score += 55;
      }
    }
    if (releaseYear && sh.premiered) {
      const y = Number(sh.premiered.slice(0, 4));
      if (y === releaseYear) score += 80;
    }
    if (sh.image?.original || sh.image?.medium) score += 10;

    if (score > bestScore) {
      bestScore = score;
      best = sh;
    }
  }
  return best;
}

/** Tenta traduzir título PT-BR (ex.: "Pousando no Amor", "Round 6") pro título inglês via Wikipedia PT -> EN e extrai episódios se disponível! */
async function lookupWikipediaFallback(
  title: string,
  mediaType: "animes" | "series" | "doramas",
): Promise<{ enTitle: string | null; episodes: number | null; seasons: number | null }> {
  const hint =
    mediaType === "doramas" ? "série dorama" : mediaType === "animes" ? "anime" : "série";
  const search = await fetchJsonSafe<{
    query?: { search?: Array<{ pageid: number; title: string }> };
  }>(
    `https://pt.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(
      `${title} ${hint}`,
    )}&srlimit=3&format=json&origin=*`,
    5000,
  );
  const hit = search?.query?.search?.[0];
  if (!hit) return { enTitle: null, episodes: null, seasons: null };

  const details = await fetchJsonSafe<{
    query?: {
      pages?: Record<
        string,
        {
          extract?: string;
          langlinks?: Array<{ lang: string; "*": string }>;
        }
      >;
    };
  }>(
    `https://pt.wikipedia.org/w/api.php?action=query&pageids=${hit.pageid}&prop=extracts|langlinks&exintro=1&explaintext=1&lllang=en&format=json&origin=*`,
    5000,
  );
  const page = details?.query?.pages?.[String(hit.pageid)];
  const enTitle =
    page?.langlinks?.find((l) => l.lang === "en")?.["*"]?.replace(/\s*\([^)]*\)\s*$/, "") ?? null;
  const text = page?.extract ?? "";
  const epMatch = text.match(/\b(\d{1,4})\s+epis[óo]dios?\b/i);
  const seaMatch = text.match(/\b(\d{1,2})\s+temporadas?\b/i);
  return {
    enTitle,
    episodes: epMatch ? Number(epMatch[1]) : null,
    seasons: seaMatch ? Number(seaMatch[1]) : null,
  };
}

/** Pesquisa rápida e dedicada do total real de episódios e temporadas (usada tanto na busca automática quanto no Salvar!). */
export async function lookupEpisodeStats(args: {
  mediaType: "animes" | "series" | "doramas";
  title: string;
  releaseYear: number | null;
}): Promise<{ totalEpisodes: number | null; totalSeasons: number | null }> {
  const raw = args.title.trim();
  if (raw.length < 2) return { totalEpisodes: null, totalSeasons: null };
  const { query } = cleanQueryTitle(raw);

  if (args.mediaType === "animes") {
    const jikan = await fetchJsonSafe<{ data?: JikanAnimeEntry[] }>(
      `https://api.jikan.moe/v4/anime?q=${encodeURIComponent(query)}&limit=8`,
      6500,
    );
    const best = pickBestJikanAnime(jikan?.data ?? [], raw, args.releaseYear);
    if (best) {
      const eps = await resolveJikanEpisodes(best);
      if (eps && eps > 0) {
        return { totalEpisodes: eps, totalSeasons: null };
      }
    }
    const wiki = await lookupWikipediaFallback(query, "animes");
    return { totalEpisodes: wiki.episodes, totalSeasons: wiki.seasons };
  }

  // Séries e Doramas: TVMaze direto + fallback Wikipedia PT->EN para títulos traduzidos (ex.: "Pousando no Amor", "Round 6")
  let tvList = await fetchJsonSafe<TvMazeSearchEntry[]>(
    `https://api.tvmaze.com/search/shows?q=${encodeURIComponent(query)}`,
    6000,
  );
  let bestShow = pickBestTvMazeShow(tvList ?? [], raw, args.mediaType, args.releaseYear);
  let wikiFallback: { enTitle: string | null; episodes: number | null; seasons: number | null } | null =
    null;

  if (!bestShow) {
    wikiFallback = await lookupWikipediaFallback(query, args.mediaType);
    if (wikiFallback.enTitle) {
      tvList = await fetchJsonSafe<TvMazeSearchEntry[]>(
        `https://api.tvmaze.com/search/shows?q=${encodeURIComponent(wikiFallback.enTitle)}`,
        6000,
      );
      bestShow = pickBestTvMazeShow(
        tvList ?? [],
        wikiFallback.enTitle,
        args.mediaType,
        args.releaseYear,
      );
    }
  }

  if (bestShow) {
    const [epsArr, seasonsArr] = await Promise.all([
      fetchJsonSafe<Array<{ id: number }>>(
        `https://api.tvmaze.com/shows/${bestShow.id}/episodes`,
        6000,
      ),
      fetchJsonSafe<Array<{ id: number }>>(
        `https://api.tvmaze.com/shows/${bestShow.id}/seasons`,
        6000,
      ),
    ]);
    const epCount = Array.isArray(epsArr) && epsArr.length > 0 ? epsArr.length : null;
    const seaCount = Array.isArray(seasonsArr) && seasonsArr.length > 0 ? seasonsArr.length : null;
    if (epCount || seaCount) {
      return {
        totalEpisodes: epCount ?? wikiFallback?.episodes ?? null,
        totalSeasons: seaCount ?? wikiFallback?.seasons ?? null,
      };
    }
  }

  if (!wikiFallback) {
    wikiFallback = await lookupWikipediaFallback(query, args.mediaType);
  }
  return {
    totalEpisodes: wikiFallback.episodes,
    totalSeasons: wikiFallback.seasons,
  };
}

async function searchItunesTheme(
  title: string,
  mediaType: MediaType,
): Promise<{ title: string; url: string } | null> {
  const hint =
    mediaType === "animes"
      ? "opening theme"
      : mediaType === "doramas"
        ? "ost"
        : mediaType === "livros"
          ? "soundtrack theme ambient"
          : "soundtrack theme";
  const data = await fetchJsonSafe<{
    results?: Array<{
      trackName?: string;
      artistName?: string;
      previewUrl?: string;
    }>;
  }>(
    `https://itunes.apple.com/search?term=${encodeURIComponent(`${title} ${hint}`)}&media=music&limit=5`,
    5500,
  );
  const hit = data?.results?.find((r) => r.previewUrl && /^https:\/\//i.test(r.previewUrl));
  if (!hit?.previewUrl) return null;
  return {
    title: [hit.trackName, hit.artistName].filter(Boolean).join(" — ") || title,
    url: hit.previewUrl,
  };
}

export async function searchVisualMediaArt(args: {
  mediaType: Exclude<MediaType, "games">;
  title: string;
  releaseYear: number | null;
  platformHint?: string | null;
  issueNumber?: string | null;
}): Promise<ArtSearchResponse> {
  const rawName = args.title.trim();
  const { query: cleanName } = cleanQueryTitle(rawName);
  const yearSuffix = args.releaseYear ? ` ${args.releaseYear}` : "";

  const results: ArtResult[] = [];
  const backCovers: BackdropResult[] = [];
  const backdrops: BackdropResult[] = [];

  let suggestedGenre: string | null = null;
  let suggestedCreator: string | null = null;
  let suggestedReleaseOn: string | null = null;
  let suggestedPlatform: string | null = null;
  let suggestedEpisodes: number | null = null;
  let suggestedSeasons: number | null = null;
  let suggestedPages: number | null = null;
  let suggestedExcerpt: string | null = null;
  let identifiedTitle: string | null = null;
  let identifiedYear: number | null = args.releaseYear;

  const pHint = normStr(args.platformHint ?? "");
  const isMangaHint = pHint.includes("manga") || pHint.includes("manhwa");
  const isHqHint =
    pHint.includes("hq") ||
    pHint.includes("comic") ||
    pHint.includes("quadrinho") ||
    pHint.includes("gibi");

  // Busca dedicada para LIVROS, MANGÁS e HQs (Google Books + Jikan Manga + Google Imagens com Volume/Edição exata + trilha!)
  if (args.mediaType === "livros") {
    const cleanIssue = (args.issueNumber ?? "").trim().replace(/^#+/, "");
    const issueQueryPart = cleanIssue
      ? isHqHint
        ? ` #${cleanIssue}`
        : ` volume ${cleanIssue}`
      : "";
    const queryKind = isMangaHint
      ? cleanIssue
        ? `manga volume ${cleanIssue} cover capa`
        : "manga volume capa"
      : isHqHint
        ? cleanIssue
          ? `#${cleanIssue} comic book cover hq capa`
          : "hq comic book cover capa"
        : "livro manga hq capa";
    const [gBooks, jikanManga, gCovers, gBacks, gScenes, themeHit] = await Promise.all([
      fetchJsonSafe<{
        items?: Array<{
          id: string;
          volumeInfo?: {
            title?: string;
            authors?: string[];
            publishedDate?: string;
            description?: string;
            pageCount?: number;
            categories?: string[];
            imageLinks?: { thumbnail?: string; smallThumbnail?: string };
          };
        }>;
      }>(
        `https://www.googleapis.com/books/v1/volumes?q=${encodeURIComponent(
          `${cleanName}${issueQueryPart}`,
        )}&maxResults=6`,
        6500,
      ),
      fetchJsonSafe<{
        data?: Array<{
          mal_id: number;
          title?: string;
          title_english?: string | null;
          chapters?: number | null;
          volumes?: number | null;
          synopsis?: string | null;
          published?: { from?: string | null };
          images?: { jpg?: { large_image_url?: string; image_url?: string } };
          authors?: Array<{ name: string }>;
          demographics?: Array<{ name: string }>;
          genres?: Array<{ name: string }>;
        }>;
      }>(`https://api.jikan.moe/v4/manga?q=${encodeURIComponent(cleanName)}&limit=5`, 6000),
      api
        .buscarImagensGoogle(`${rawName}${yearSuffix} ${queryKind}`, false)
        .catch(() => ({ results: [], message: null })),
      api
        .buscarImagensGoogle(
          `${rawName}${issueQueryPart}${yearSuffix} back cover contracapa`,
          false,
        )
        .catch(() => ({ results: [], message: null })),
      api
        .buscarImagensGoogle(`${rawName}${yearSuffix} art illustration wallpaper cena`, false)
        .catch(() => ({ results: [], message: null })),
      searchItunesTheme(cleanName, "livros").catch(() => null),
    ]);

    // Quando o usuário informou um Volume específico (ex.: One Piece Vol. 64) ou Edição de HQ (ex.: Batman Absoluto #1),
    // prioriza as capas exatas dessa edição do Google Imagens no topo dos resultados!
    if (cleanIssue) {
      for (const [idx, g] of (gCovers.results ?? []).slice(0, 6).entries()) {
        if (!g.url) continue;
        results.push({
          id: `gissue-${idx}`,
          label: isHqHint
            ? `${rawName} #${cleanIssue} (Capa ${idx + 1})`
            : `${rawName} Vol. ${cleanIssue} (Capa ${idx + 1})`,
          source: g.source || "Google",
          frontUrl: g.url,
          backUrl: null,
          previewUrl: g.url,
          previewKey: `gissue:${idx}`,
          backPreviewUrl: null,
          backPreviewKey: null,
        });
      }
    }

    const mangaHit = jikanManga?.data?.find((m) => {
      const t = normStr(m.title ?? "");
      const te = normStr(m.title_english ?? "");
      const qn = normStr(cleanName);
      return t === qn || te === qn || t.startsWith(qn) || te.startsWith(qn);
    });

    if ((isMangaHint || (!isHqHint && mangaHit)) && mangaHit) {
      identifiedTitle = mangaHit.title ?? null;
      suggestedCreator = mangaHit.authors?.[0]?.name ?? null;
      const demo = translateGenrePt(mangaHit.demographics?.[0]?.name);
      suggestedGenre = demo
        ? demo.startsWith("Mangá")
          ? demo
          : `Mangá ${demo}`
        : translateGenrePt(mangaHit.genres?.[0]?.name);
      suggestedReleaseOn = isoDateOnly(mangaHit.published?.from);
      suggestedPlatform = "Mangá";
      if (mangaHit.volumes && mangaHit.volumes > 0) {
        suggestedPages = mangaHit.volumes * 192; // média fiel ~192 págs por volume tankōbon
      } else if (mangaHit.chapters && mangaHit.chapters > 0) {
        suggestedPages = mangaHit.chapters * 19;
      }
      if (mangaHit.synopsis) {
        suggestedExcerpt = mangaHit.synopsis.replace(/\[Written by MAL Rewrite\]/gi, "").trim();
      }
      for (const item of (jikanManga?.data ?? []).slice(0, 4)) {
        const img = item.images?.jpg?.large_image_url || item.images?.jpg?.image_url;
        if (!img) continue;
        results.push({
          id: `jikan-m-${item.mal_id}`,
          label: `${item.title ?? rawName} (Mangá)`,
          source: "MyAnimeList",
          frontUrl: img,
          backUrl: null,
          previewUrl: img,
          previewKey: `jikan-m:${item.mal_id}`,
          backPreviewUrl: null,
          backPreviewKey: null,
        });
      }
    }

    if (gBooks?.items?.length) {
      const first = gBooks.items[0]?.volumeInfo;
      if (first) {
        identifiedTitle = identifiedTitle ?? first.title ?? null;
        suggestedCreator = suggestedCreator ?? first.authors?.[0] ?? null;
        suggestedGenre = suggestedGenre ?? translateGenrePt(first.categories?.[0]);
        suggestedReleaseOn = suggestedReleaseOn ?? isoDateOnly(first.publishedDate);
        if (!suggestedPages && first.pageCount && first.pageCount > 0) {
          suggestedPages = first.pageCount;
        }
        if (!suggestedExcerpt && first.description) {
          suggestedExcerpt = first.description.replace(/<[^>]+>/g, "").trim();
        }
        suggestedPlatform = suggestedPlatform ?? (isHqHint ? "HQ" : "Livro");
      }
      for (const item of gBooks.items.slice(0, 4)) {
        const rawThumb =
          item.volumeInfo?.imageLinks?.thumbnail || item.volumeInfo?.imageLinks?.smallThumbnail;
        if (!rawThumb) continue;
        const hd = rawThumb.replace(/^http:\/\//i, "https://").replace(/zoom=\d/i, "zoom=2");
        results.push({
          id: `gbook-${item.id}`,
          label: `${item.volumeInfo?.title ?? rawName} (Google Books)`,
          source: "Google Books",
          frontUrl: hd,
          backUrl: null,
          previewUrl: hd,
          previewKey: `gbook:${item.id}`,
          backPreviewUrl: null,
          backPreviewKey: null,
        });
      }
    }

    for (const [idx, g] of (gCovers.results ?? []).slice(0, 6).entries()) {
      if (!g.url) continue;
      results.push({
        id: `gposter-${idx}`,
        label: g.label || `Capa ${idx + 1}`,
        source: g.source || "Google",
        frontUrl: g.url,
        backUrl: null,
        previewUrl: g.url,
        previewKey: `gposter:${idx}`,
        backPreviewUrl: null,
        backPreviewKey: null,
      });
    }
    for (const [idx, b] of (gBacks.results ?? []).slice(0, 4).entries()) {
      if (!b.url) continue;
      backCovers.push({
        id: `gback-${idx}`,
        label: b.label || `Contracapa ${idx + 1}`,
        source: b.source || "Google",
        url: b.url,
        previewUrl: b.url,
        previewKey: `gback:${idx}`,
      });
    }
    for (const [idx, sc] of (gScenes.results ?? []).slice(0, 4).entries()) {
      if (!sc.url) continue;
      backdrops.push({
        id: `gscene-${idx}`,
        label: sc.label || `Arte ${idx + 1}`,
        source: sc.source || "Google",
        url: sc.url,
        previewUrl: sc.url,
        previewKey: `gscene:${idx}`,
      });
    }

    const cleanResults = dedupeBy(results, (r) => r.frontUrl).slice(0, 8);
    const cleanBacks = dedupeBy(backCovers, (b) => b.url).slice(0, 4);
    const cleanBackdrops = dedupeBy(backdrops, (b) => b.url).slice(0, 4);

    return {
      results: cleanResults,
      backCovers: cleanBacks,
      backdrops: cleanBackdrops,
      suggestion: {
        platform: suggestedPlatform,
        genre: suggestedGenre,
        developer: suggestedCreator,
        releaseOn: suggestedReleaseOn,
        themeTitle: themeHit?.title ?? null,
        themeUrl: themeHit?.url ?? null,
        totalPages: suggestedPages,
        readingExcerpt: suggestedExcerpt,
      },
      identified: identifiedTitle
        ? {
            title: identifiedTitle,
            platform: suggestedPlatform,
            year: suggestedReleaseOn ? Number(suggestedReleaseOn.slice(0, 4)) || null : null,
            character: null,
            note: suggestedPages
              ? `${suggestedPages} páginas identificadas automaticamente!`
              : "Identificado automaticamente!",
            source: "dados",
          }
        : null,
      alternatives: [],
      mascot: null,
      message:
        cleanResults.length === 0
          ? "Não achei capa automática agora. Cola o link da capa aqui embaixo!"
          : null,
    };
  }

  const nicheKeyword =
    args.mediaType === "filmes"
      ? "filme movie"
      : args.mediaType === "animes"
        ? "anime"
        : args.mediaType === "doramas"
          ? "dorama kdrama"
          : "série tv series";

  const [
    jikanData,
    tvMazeData,
    itunesVideoData,
    googlePosterRes,
    googleBackRes,
    googleSceneRes,
    themeHit,
  ] = await Promise.all([
    args.mediaType === "animes"
      ? fetchJsonSafe<{ data?: JikanAnimeEntry[] }>(
          `https://api.jikan.moe/v4/anime?q=${encodeURIComponent(cleanName)}&limit=8`,
        )
      : Promise.resolve(null),

    args.mediaType === "series" || args.mediaType === "doramas"
      ? fetchJsonSafe<TvMazeSearchEntry[]>(
          `https://api.tvmaze.com/search/shows?q=${encodeURIComponent(cleanName)}`,
        )
      : Promise.resolve(null),

    fetchJsonSafe<{
      results?: Array<{
        trackId?: number;
        collectionId?: number;
        trackName?: string;
        collectionName?: string;
        artistName?: string;
        primaryGenreName?: string;
        releaseDate?: string;
        artworkUrl100?: string;
      }>;
    }>(
      `https://itunes.apple.com/search?term=${encodeURIComponent(`${cleanName}${yearSuffix}`)}&media=${
        args.mediaType === "filmes" ? "movie&entity=movie" : "tvShow&entity=tvSeason"
      }&country=BR&limit=6`,
    ),

    api
      .buscarImagensGoogle(`${rawName}${yearSuffix} ${nicheKeyword} poster capa oficial`, false)
      .catch(() => ({ results: [], message: null })),

    api
      .buscarImagensGoogle(`${rawName}${yearSuffix} ${nicheKeyword} dvd blu-ray back cover`, false)
      .catch(() => ({ results: [], message: null })),

    api
      .buscarImagensGoogle(`${rawName}${yearSuffix} ${nicheKeyword} scene wallpaper 4k`, false)
      .catch(() => ({ results: [], message: null })),

    searchItunesTheme(cleanName, args.mediaType).catch(() => null),
  ]);

  // Processa Jikan (Animes) + busca a contagem EXATA de episódios!
  if (jikanData?.data?.length) {
    const best = pickBestJikanAnime(jikanData.data, rawName, args.releaseYear);
    if (best) {
      identifiedTitle = best.title ?? identifiedTitle;
      suggestedCreator = best.studios?.[0]?.name ?? suggestedCreator;
      // Prefere demografia (Shonen, Seinen, Shojo, Josei) antes de gênero genérico!
      suggestedGenre =
        translateGenrePt(best.demographics?.[0]?.name) ??
        translateGenrePt(best.genres?.[0]?.name) ??
        suggestedGenre;
      suggestedReleaseOn = isoDateOnly(best.aired?.from) ?? suggestedReleaseOn;
      if (best.year) identifiedYear = best.year;
      suggestedPlatform = suggestedPlatform ?? "Blu-ray / Crunchyroll";
      suggestedEpisodes = await resolveJikanEpisodes(best);
    }

    const ordered = best
      ? [best, ...jikanData.data.filter((x) => x.mal_id !== best.mal_id)]
      : jikanData.data;

    for (const item of ordered.slice(0, 4)) {
      const img = item.images?.jpg?.large_image_url || item.images?.jpg?.image_url;
      if (!img) continue;
      results.push({
        id: `jikan-${item.mal_id}`,
        label: item.title
          ? `${item.title}${item.episodes ? ` (${item.episodes} eps)` : ""} · MAL`
          : "Pôster Anime",
        source: "MyAnimeList",
        frontUrl: img,
        backUrl: null,
        previewUrl: img,
        previewKey: `jikan:${item.mal_id}`,
        backPreviewUrl: null,
        backPreviewKey: null,
      });
    }
  }

  // Processa TVMaze (Séries & Doramas) + busca total EXATO de episódios e temporadas!
  if (args.mediaType === "series" || args.mediaType === "doramas") {
    let bestShow = pickBestTvMazeShow(
      tvMazeData ?? [],
      rawName,
      args.mediaType,
      args.releaseYear,
    );
    let wikiFallback: { enTitle: string | null; episodes: number | null; seasons: number | null } | null =
      null;

    if (!bestShow) {
      wikiFallback = await lookupWikipediaFallback(cleanName, args.mediaType);
      if (wikiFallback.enTitle) {
        const altTv = await fetchJsonSafe<TvMazeSearchEntry[]>(
          `https://api.tvmaze.com/search/shows?q=${encodeURIComponent(wikiFallback.enTitle)}`,
          5500,
        );
        bestShow = pickBestTvMazeShow(
          altTv ?? [],
          wikiFallback.enTitle,
          args.mediaType,
          args.releaseYear,
        );
      }
    }

    if (bestShow) {
      identifiedTitle = bestShow.name ?? identifiedTitle;
      suggestedCreator =
        bestShow.network?.name || bestShow.webChannel?.name || suggestedCreator;
      suggestedGenre = translateGenrePt(bestShow.genres?.[0]) ?? suggestedGenre;
      suggestedReleaseOn = isoDateOnly(bestShow.premiered) ?? suggestedReleaseOn;
      if (suggestedReleaseOn) {
        identifiedYear = Number(suggestedReleaseOn.slice(0, 4)) || identifiedYear;
      }
      suggestedPlatform =
        bestShow.webChannel?.name ||
        (bestShow.network?.country?.name
          ? `${bestShow.network.name} (${bestShow.network.country.name})`
          : bestShow.network?.name) ||
        suggestedPlatform;

      const [epsArr, seasonsArr] = await Promise.all([
        fetchJsonSafe<Array<{ id: number }>>(
          `https://api.tvmaze.com/shows/${bestShow.id}/episodes`,
          5500,
        ),
        fetchJsonSafe<Array<{ id: number }>>(
          `https://api.tvmaze.com/shows/${bestShow.id}/seasons`,
          5500,
        ),
      ]);
      suggestedEpisodes =
        Array.isArray(epsArr) && epsArr.length > 0
          ? epsArr.length
          : (wikiFallback?.episodes ?? null);
      suggestedSeasons =
        Array.isArray(seasonsArr) && seasonsArr.length > 0
          ? seasonsArr.length
          : (wikiFallback?.seasons ?? null);

      const bestImg = bestShow.image?.original || bestShow.image?.medium;
      if (bestImg) {
        results.push({
          id: `tvmaze-${bestShow.id}`,
          label: `${bestShow.name ?? rawName}${suggestedEpisodes ? ` (${suggestedEpisodes} eps)` : ""} · TVMaze`,
          source: "TVMaze",
          frontUrl: bestImg,
          backUrl: null,
          previewUrl: bestImg,
          previewKey: `tvmaze:${bestShow.id}`,
          backPreviewUrl: null,
          backPreviewKey: null,
        });
      }
    } else if (wikiFallback) {
      suggestedEpisodes = wikiFallback.episodes;
      suggestedSeasons = wikiFallback.seasons;
    }

    for (const entry of (tvMazeData ?? []).slice(0, 4)) {
      const show = entry.show;
      const img = show?.image?.original || show?.image?.medium;
      if (!show || !img || (bestShow && show.id === bestShow.id)) continue;
      results.push({
        id: `tvmaze-${show.id}`,
        label: show.name ? `${show.name} (TVMaze)` : "Pôster Série",
        source: "TVMaze",
        frontUrl: img,
        backUrl: null,
        previewUrl: img,
        previewKey: `tvmaze:${show.id}`,
        backPreviewUrl: null,
        backPreviewKey: null,
      });
    }
  }

  // Processa iTunes (Filmes + fallback Séries/Animes/Doramas)
  if (itunesVideoData?.results?.length) {
    const first = itunesVideoData.results[0]!;
    identifiedTitle = identifiedTitle ?? first.trackName ?? first.collectionName ?? null;
    suggestedCreator = suggestedCreator ?? first.artistName ?? null;
    suggestedGenre = suggestedGenre ?? translateGenrePt(first.primaryGenreName);
    suggestedReleaseOn = suggestedReleaseOn ?? isoDateOnly(first.releaseDate);
    if (!identifiedYear && suggestedReleaseOn) {
      identifiedYear = Number(suggestedReleaseOn.slice(0, 4)) || null;
    }
    if (!suggestedPlatform && args.mediaType === "filmes") {
      suggestedPlatform = "Blu-ray";
    }
    for (const item of itunesVideoData.results.slice(0, 4)) {
      const raw = item.artworkUrl100;
      if (!raw) continue;
      const hd = raw.replace(/100x100bb/i, "1000x1000bb");
      const titleLabel = item.trackName || item.collectionName || rawName;
      results.push({
        id: `itunes-${item.trackId ?? item.collectionId ?? Math.random().toString(36).slice(2)}`,
        label: `${titleLabel} (Oficial HD)`,
        source: "Apple TV / iTunes",
        frontUrl: hd,
        backUrl: null,
        previewUrl: hd,
        previewKey: `itunes:${hd}`,
        backPreviewUrl: null,
        backPreviewKey: null,
      });
    }
  }

  // Pôsteres do Google Imagens
  for (const [idx, g] of (googlePosterRes.results ?? []).slice(0, 6).entries()) {
    if (!g.url) continue;
    results.push({
      id: `gposter-${idx}`,
      label: g.label || `Pôster ${idx + 1}`,
      source: g.source || "Google",
      frontUrl: g.url,
      backUrl: null,
      previewUrl: g.url,
      previewKey: `gposter:${idx}`,
      backPreviewUrl: null,
      backPreviewKey: null,
    });
  }

  // Contracapas (verso DVD / Blu-ray) do Google Imagens
  for (const [idx, b] of (googleBackRes.results ?? []).slice(0, 5).entries()) {
    if (!b.url) continue;
    backCovers.push({
      id: `gback-${idx}`,
      label: b.label || `Contracapa ${idx + 1}`,
      source: b.source || "Google",
      url: b.url,
      previewUrl: b.url,
      previewKey: `gback:${idx}`,
    });
  }

  // Cenários / Cenas de fundo (backdrops) do Google Imagens
  for (const [idx, sc] of (googleSceneRes.results ?? []).slice(0, 5).entries()) {
    if (!sc.url) continue;
    backdrops.push({
      id: `gscene-${idx}`,
      label: sc.label || `Cena ${idx + 1}`,
      source: sc.source || "Google",
      url: sc.url,
      previewUrl: sc.url,
      previewKey: `gscene:${idx}`,
    });
  }

  const cleanResults = dedupeBy(results, (r) => r.frontUrl).slice(0, 8);
  const cleanBacks = dedupeBy(backCovers, (b) => b.url).slice(0, 4);
  const cleanBackdrops = dedupeBy(backdrops, (b) => b.url).slice(0, 4);

  return {
    results: cleanResults,
    backCovers: cleanBacks,
    backdrops: cleanBackdrops,
    suggestion: {
      platform: suggestedPlatform,
      genre: suggestedGenre,
      developer: suggestedCreator,
      releaseOn: suggestedReleaseOn,
      themeTitle: themeHit?.title ?? null,
      themeUrl: themeHit?.url ?? null,
      totalEpisodes: suggestedEpisodes,
      totalSeasons: suggestedSeasons,
    },
    identified: identifiedTitle
      ? {
          title: identifiedTitle,
          platform: suggestedPlatform,
          year: identifiedYear,
          character: null,
          note: suggestedEpisodes
            ? `${suggestedEpisodes} episódios identificados automaticamente!`
            : `Identificado automaticamente (${nicheKeyword})`,
          source: "dados",
        }
      : null,
    alternatives: [],
    mascot: null,
    message:
      cleanResults.length === 0
        ? "Não achei um pôster automático agora. Confere o nome ou cola o link da capa aqui embaixo!"
        : null,
  };
}

/** Pesquisa rápida do total de páginas e trecho/sinopse de um Livro, Mangá ou HQ (usada no Salvar se ainda não preenchido!). */
export async function lookupPageStats(args: {
  title: string;
  format: "livro" | "manga" | "hq";
}): Promise<{ totalPages: number | null; readingExcerpt: string | null }> {
  const clean = cleanQueryTitle(args.title).query;
  if (clean.length < 2) return { totalPages: null, readingExcerpt: null };

  if (args.format === "manga") {
    const jikan = await fetchJsonSafe<{
      data?: Array<{
        title?: string;
        chapters?: number | null;
        volumes?: number | null;
        synopsis?: string | null;
      }>;
    }>(`https://api.jikan.moe/v4/manga?q=${encodeURIComponent(clean)}&limit=4`, 5500);
    const hit = jikan?.data?.[0];
    if (hit) {
      const pages =
        hit.volumes && hit.volumes > 0
          ? hit.volumes * 192
          : hit.chapters && hit.chapters > 0
            ? hit.chapters * 19
            : null;
      const excerpt = hit.synopsis
        ? hit.synopsis.replace(/\[Written by MAL Rewrite\]/gi, "").trim()
        : null;
      if (pages || excerpt) return { totalPages: pages, readingExcerpt: excerpt };
    }
  }

  const gBooks = await fetchJsonSafe<{
    items?: Array<{
      volumeInfo?: { pageCount?: number; description?: string };
    }>;
  }>(
    `https://www.googleapis.com/books/v1/volumes?q=${encodeURIComponent(clean)}&maxResults=4`,
    5500,
  );
  const info = gBooks?.items?.[0]?.volumeInfo;
  if (info && (info.pageCount || info.description)) {
    return {
      totalPages: info.pageCount && info.pageCount > 0 ? info.pageCount : null,
      readingExcerpt: info.description
        ? info.description.replace(/<[^>]+>/g, "").trim()
        : null,
    };
  }
  return { totalPages: null, readingExcerpt: null };
}

export interface ReadingInteriorContent {
  kind: "livro" | "manga" | "hq";
  /** Páginas de texto (para Livro) */
  textPages: string[];
  /** Cenas / páginas ilustradas reais (para Mangá e HQ) */
  sceneUrls: string[];
}

const interiorCache = new Map<string, ReadingInteriorContent>();

function splitIntoBookPages(raw: string, title: string, author: string | null): string[] {
  const cleaned = raw.replace(/\s+/g, " ").trim();
  const base =
    cleaned.length >= 90
      ? cleaned
      : `${title}${author ? `, de ${author},` : ""} atravessa páginas marcantes que ficam guardadas na memória de quem lê. Cada capítulo revela detalhes, encontros e reviravoltas que constroem esse universo linha por linha — agora imortalizado na sua estante 3D para reler e revisitar sempre que quiser.`;
  const words = base.split(" ");
  const pages: string[] = [];
  let buf = "";
  for (const w of words) {
    if ((buf + " " + w).trim().length > 260 && buf.length > 0) {
      pages.push(buf.trim());
      buf = w;
    } else {
      buf = buf ? `${buf} ${w}` : w;
    }
  }
  if (buf.trim()) pages.push(buf.trim());
  if (pages.length < 2) {
    pages.push(
      `Edição registrada na sua coleção pessoal. Gire o livro ou vire as páginas para relembrar a atmosfera desta leitura inesquecível.`,
    );
  }
  return pages.slice(0, 6);
}

/** Busca conteúdo real pro interior do Livro (texto), Mangá (cenas em quadros) ou HQ (páginas coloridas)! */
export async function fetchReadingInteriorContent(args: {
  format: "livro" | "manga" | "hq";
  title: string;
  author?: string | null;
  savedExcerpt?: string | null;
}): Promise<ReadingInteriorContent> {
  const cacheKey = `${args.format}:${normStr(args.title)}`;
  const cached = interiorCache.get(cacheKey);
  if (cached) return cached;

  if (args.format === "manga" || args.format === "hq") {
    const q =
      args.format === "manga"
        ? `${args.title} manga page panel scene`
        : `${args.title} comic book interior page panel`;
    const res = await api
      .buscarImagensGoogle(q, false)
      .catch(() => ({ results: [], message: null }));
    const sceneUrls = dedupeBy(res.results ?? [], (r) => r.url)
      .map((r) => r.url)
      .filter((u) => /^https?:\/\//i.test(u))
      .slice(0, 6);
    const out: ReadingInteriorContent = {
      kind: args.format,
      textPages: [],
      sceneUrls,
    };
    interiorCache.set(cacheKey, out);
    return out;
  }

  // Livro: usa trecho salvo ou busca texto/sinopse real em português na Wikipedia / Google Books!
  let text = args.savedExcerpt?.trim() || "";
  if (text.length < 80) {
    const [wikiSearch, gBooks] = await Promise.all([
      fetchJsonSafe<{ query?: { search?: Array<{ pageid: number }> } }>(
        `https://pt.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(
          `${args.title} livro`,
        )}&srlimit=1&format=json&origin=*`,
        4500,
      ),
      fetchJsonSafe<{ items?: Array<{ volumeInfo?: { description?: string } }> }>(
        `https://www.googleapis.com/books/v1/volumes?q=${encodeURIComponent(args.title)}&langRestrict=pt&maxResults=3`,
        4500,
      ),
    ]);
    const gDesc = gBooks?.items?.find((i) => i.volumeInfo?.description)?.volumeInfo?.description;
    if (gDesc && gDesc.length > text.length) {
      text = gDesc.replace(/<[^>]+>/g, "").trim();
    }
    const pageId = wikiSearch?.query?.search?.[0]?.pageid;
    if (text.length < 120 && pageId) {
      const details = await fetchJsonSafe<{
        query?: { pages?: Record<string, { extract?: string }> };
      }>(
        `https://pt.wikipedia.org/w/api.php?action=query&pageids=${pageId}&prop=extracts&exintro=1&explaintext=1&format=json&origin=*`,
        4500,
      );
      const ext = details?.query?.pages?.[String(pageId)]?.extract?.trim();
      if (ext && ext.length > text.length) text = ext;
    }
  }

  const out: ReadingInteriorContent = {
    kind: "livro",
    textPages: splitIntoBookPages(text, args.title, args.author ?? null),
    sceneUrls: [],
  };
  interiorCache.set(cacheKey, out);
  return out;
}
