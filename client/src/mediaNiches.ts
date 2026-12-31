// Configuração dos 5 nichos da coleção (Games, Filmes, Animes, Séries e Doramas),
// compartilhando a mesma conta, perfil, amigos e o mesmo Quarto 3D,
// mas cada nicho com seu próprio Dashboard, grades/abas, filtros e caixinhas 3D!

import type { BoxFormatKey, MediaType, SectionKey } from "./supabaseApi";

export interface NicheSectionConfig {
  key: SectionKey;
  label: string;
  shortLabel: string;
  color: string;
  dateLabel: string;
  emptyTitle: string;
  emptyText: string;
}

export interface NicheConfig {
  key: MediaType;
  label: string;
  emoji: string;
  tagline: string;
  headerGradient: string;
  accent: string;
  itemSingular: string;
  itemPlural: string;
  /** Ex.: "zerados", "assistidos", "assistidas" */
  donePlural: string;
  /** Ex.: "zerado", "assistido", "assistida" */
  doneSingular: string;
  /** Ex.: "rezeramento", "reassistida" */
  replayNoun: string;
  /** Ex.: "Zerados mais recentes", "Assistidos mais recentes" */
  recentSortLabel: string;
  /** Ex.: "Último zerado", "Último assistido", "Última assistida" */
  latestLabel: string;
  /** Ex.: "de jogo somadas", "de cinema/tela", "assistidas" */
  hoursHeroLabel: string;
  hoursFieldLabel: string;
  hoursFieldPlaceholder: string;
  hoursRankingTitle: string;
  platformLabel: string;
  platformPlaceholder: string;
  platformGroupTitle: string;
  creatorLabel: string;
  creatorPlaceholder: string;
  creatorFilterAll: string;
  addButtonLabel: string;
  searchPlaceholder: string;
  genrePlaceholder: string;
  defaultBoxFormat: BoxFormatKey;
  showsCinemaToggle: boolean;
  /** True para Animes, Séries e Doramas (usam Temporadas Assistidas + Ranking automático por Episódios!) */
  isEpisodic: boolean;
  /** True para Livros, Mangás e HQs (usam Páginas + modelos 3D de livro/mangá/HQ com folhinhas fechadas e abertura interna!) */
  isReading?: boolean;
  /** Gêneros prontos pra selecionar no formulário (com opção de digitar outro). */
  genrePresets: string[];
  sections: NicheSectionConfig[];
}

export const MEDIA_NICHES: NicheConfig[] = [
  {
    key: "games",
    label: "Games",
    emoji: "🎮",
    tagline: "Zerados, rezerados, platinados e infinitos",
    headerGradient: "from-[#1b2450] via-[#232c63] to-[#3b2a6e]",
    accent: "#ffb627",
    itemSingular: "jogo",
    itemPlural: "jogos",
    donePlural: "zerados",
    doneSingular: "zerado",
    replayNoun: "rezeramento",
    recentSortLabel: "Zerados mais recentes",
    latestLabel: "Último zerado",
    hoursHeroLabel: "de jogo somadas",
    hoursFieldLabel: "Horas de jogo",
    hoursFieldPlaceholder: "Ex.: 24h ou 12:30",
    hoursRankingTitle: "Mais horas pra zerar",
    platformLabel: "Plataforma",
    platformPlaceholder: "Ex.: PS2, PS5, PC, Switch, GBA…",
    platformGroupTitle: "Por plataforma",
    creatorLabel: "Desenvolvedora",
    creatorPlaceholder: "Ex.: Capcom, FromSoftware, Nintendo…",
    creatorFilterAll: "Todas as desenvolvedoras",
    addButtonLabel: "Adicionar jogo",
    searchPlaceholder: "Buscar jogo, gênero ou estúdio…",
    genrePlaceholder: "Ex.: RPG, Ação, Terror, Plataforma…",
    defaultBoxFormat: "padrao",
    showsCinemaToggle: false,
    isEpisodic: false,
    genrePresets: [],
    sections: [
      {
        key: "zerados",
        label: "Zerados",
        shortLabel: "Zerados",
        color: "#ffb627",
        dateLabel: "Zerado em",
        emptyTitle: "Nenhum jogo zerado ainda",
        emptyText: "Quando tu zerar o primeiro, ele entra aqui com a capinha e tudo.",
      },
      {
        key: "rezerados",
        label: "Rezerados",
        shortLabel: "Rezerados",
        color: "#22d3ee",
        dateLabel: "Rezerado em",
        emptyTitle: "Nenhum rezerado ainda",
        emptyText: "Zerou de novo aquele jogão? Registra aqui pra guardar a revanche.",
      },
      {
        key: "platinados",
        label: "Platinados",
        shortLabel: "Platinados",
        color: "#a78bfa",
        dateLabel: "Platina em",
        emptyTitle: "Nenhuma platina ainda",
        emptyText: "A primeira platina vai brilhar aqui, com troféu e tudo.",
      },
      {
        key: "infinitos",
        label: "Infinitos",
        shortLabel: "Infinitos",
        color: "#34d399",
        dateLabel: "Data",
        emptyTitle: "Nenhum infinito ainda",
        emptyText: "Aqueles jogos sem fim, que tu sempre volta a jogar, moram aqui.",
      },
    ],
  },
  {
    key: "filmes",
    label: "Filmes",
    emoji: "🎬",
    tagline: "Filmes assistidos, reassistidos e sessões de cinema",
    headerGradient: "from-[#2d1023] via-[#411631] to-[#5a1e28]",
    accent: "#fbbf24",
    itemSingular: "filme",
    itemPlural: "filmes",
    donePlural: "assistidos",
    doneSingular: "assistido",
    replayNoun: "reassistida",
    recentSortLabel: "Assistidos mais recentes",
    latestLabel: "Último filme assistido",
    hoursHeroLabel: "de filme assistidas",
    hoursFieldLabel: "Duração do filme",
    hoursFieldPlaceholder: "Ex.: 2:15 ou 1h 50m",
    hoursRankingTitle: "Filmes mais longos",
    platformLabel: "Onde assistiu / Mídia",
    platformPlaceholder: "Ex.: Cinema, Blu-ray, 4K UHD, DVD, Netflix…",
    platformGroupTitle: "Onde assistiu / Mídia",
    creatorLabel: "Diretor / Estúdio",
    creatorPlaceholder: "Ex.: Christopher Nolan, A24, Pixar…",
    creatorFilterAll: "Todos os diretores/estúdios",
    addButtonLabel: "Adicionar filme",
    searchPlaceholder: "Buscar filme, gênero ou diretor…",
    genrePlaceholder: "Ex.: Ficção Científica, Ação, Terror, Drama…",
    defaultBoxFormat: "bluray",
    showsCinemaToggle: true,
    isEpisodic: false,
    genrePresets: [
      "Ação",
      "Aventura",
      "Animação",
      "Comédia",
      "Crime / Policial",
      "Documentário",
      "Drama",
      "Fantasia",
      "Faroeste",
      "Ficção Científica",
      "Guerra",
      "Mistério",
      "Musical",
      "Romance",
      "Super-heróis",
      "Suspense / Thriller",
      "Terror",
    ],
    sections: [
      {
        key: "zerados",
        label: "Filmes Assistidos",
        shortLabel: "Assistidos",
        color: "#fbbf24",
        dateLabel: "Assistido em",
        emptyTitle: "Nenhum filme assistido ainda",
        emptyText: "Registre seu primeiro filme — com caixinha 3D, trilha e selo de cinema!",
      },
      {
        key: "rezerados",
        label: "Filmes Reassistidos",
        shortLabel: "Reassistidos",
        color: "#38bdf8",
        dateLabel: "Reassistido em",
        emptyTitle: "Nenhum filme reassistido ainda",
        emptyText: "Viu de novo aquele filmaço? Guarde aqui quantas vezes já assistiu!",
      },
    ],
  },
  {
    key: "animes",
    label: "Animes",
    emoji: "🍥",
    tagline: "Animes assistidos e reassistidos da sua estante otaku",
    headerGradient: "from-[#1e1248] via-[#311863] to-[#52195c]",
    accent: "#f472b6",
    itemSingular: "anime",
    itemPlural: "animes",
    donePlural: "assistidos",
    doneSingular: "assistido",
    replayNoun: "reassistida",
    recentSortLabel: "Assistidos mais recentes",
    latestLabel: "Último anime assistido",
    hoursHeroLabel: "episódios assistidos",
    hoursFieldLabel: "Temporadas assistidas",
    hoursFieldPlaceholder: "Ex.: 1, 2, 3 ou Todas",
    hoursRankingTitle: "Animes mais longos (episódios)",
    platformLabel: "Onde assistiu / Mídia",
    platformPlaceholder: "Ex.: Crunchyroll, Blu-ray, Box Colecionador, Netflix…",
    platformGroupTitle: "Onde assistiu / Mídia",
    creatorLabel: "Estúdio",
    creatorPlaceholder: "Ex.: MAPPA, Ufotable, Toei, Studio Ghibli…",
    creatorFilterAll: "Todos os estúdios",
    addButtonLabel: "Adicionar anime",
    searchPlaceholder: "Buscar anime, gênero ou estúdio…",
    genrePlaceholder: "Ex.: Shonen, Seinen, Fantasia, Isekai…",
    defaultBoxFormat: "bluray",
    showsCinemaToggle: false,
    isEpisodic: true,
    genrePresets: [
      "Shonen",
      "Seinen",
      "Shojo",
      "Josei",
      "Isekai",
      "Ação",
      "Aventura",
      "Fantasia",
      "Ficção Científica",
      "Mecha",
      "Slice of Life (Cotidiano)",
      "Romance",
      "Comédia",
      "Drama",
      "Suspense / Psicológico",
      "Terror / Sobrenatural",
      "Mistério",
      "Esportes",
      "Musical",
      "Kodomo",
    ],
    sections: [
      {
        key: "zerados",
        label: "Animes Assistidos",
        shortLabel: "Assistidos",
        color: "#f472b6",
        dateLabel: "Anime finalizado em",
        emptyTitle: "Nenhum anime assistido ainda",
        emptyText: "Adicione seus animes favoritos com box 3D, cenário e abertura!",
      },
      {
        key: "rezerados",
        label: "Animes Reassistidos",
        shortLabel: "Reassistidos",
        color: "#22d3ee",
        dateLabel: "Anime reassistido em",
        emptyTitle: "Nenhum anime reassistido ainda",
        emptyText: "Maratonou de novo aquele clássico? Registra aqui na estante!",
      },
    ],
  },
  {
    key: "series",
    label: "Séries",
    emoji: "📺",
    tagline: "Séries assistidas e reassistidas com box 3D de colecionador",
    headerGradient: "from-[#0d2438] via-[#133450] to-[#1b465e]",
    accent: "#22d3ee",
    itemSingular: "série",
    itemPlural: "séries",
    donePlural: "assistidas",
    doneSingular: "assistida",
    replayNoun: "reassistida",
    recentSortLabel: "Assistidas mais recentes",
    latestLabel: "Última série assistida",
    hoursHeroLabel: "episódios assistidos",
    hoursFieldLabel: "Temporadas assistidas",
    hoursFieldPlaceholder: "Ex.: 1, 2, 3 ou Todas",
    hoursRankingTitle: "Séries mais longas (episódios)",
    platformLabel: "Streaming / Mídia",
    platformPlaceholder: "Ex.: HBO Max, Netflix, Prime, Apple TV+, Box Blu-ray…",
    platformGroupTitle: "Streaming / Mídia",
    creatorLabel: "Criador / Produtora",
    creatorPlaceholder: "Ex.: HBO, Vince Gilligan, AMC, BBC…",
    creatorFilterAll: "Todas as produtoras",
    addButtonLabel: "Adicionar série",
    searchPlaceholder: "Buscar série, gênero ou produtora…",
    genrePlaceholder: "Ex.: Drama, Suspense, Ficção Científica, Comédia…",
    defaultBoxFormat: "bluray",
    showsCinemaToggle: false,
    isEpisodic: true,
    genrePresets: [
      "Drama",
      "Suspense / Thriller",
      "Ficção Científica",
      "Fantasia",
      "Ação e Aventura",
      "Comédia",
      "Sitcom",
      "Crime / Policial",
      "Mistério",
      "Terror",
      "Histórica / Época",
      "Romance",
      "Super-heróis",
      "Médica",
      "Documentário",
      "Animação Adulta",
    ],
    sections: [
      {
        key: "zerados",
        label: "Séries Assistidas",
        shortLabel: "Assistidas",
        color: "#22d3ee",
        dateLabel: "Série finalizada em",
        emptyTitle: "Nenhuma série assistida ainda",
        emptyText: "Registre suas séries finalizadas com caixinha box 3D e trilha!",
      },
      {
        key: "rezerados",
        label: "Séries Reassistidas",
        shortLabel: "Reassistidas",
        color: "#a78bfa",
        dateLabel: "Série reassistida em",
        emptyTitle: "Nenhuma série reassistida ainda",
        emptyText: "Reviu aquela série inesquecível do começo ao fim? Salve aqui!",
      },
    ],
  },
  {
    key: "doramas",
    label: "Doramas",
    emoji: "🌸",
    tagline: "Doramas assistidos e reassistidos com arte e trilha OST",
    headerGradient: "from-[#36132d] via-[#4d193e] to-[#65204b]",
    accent: "#fb7185",
    itemSingular: "dorama",
    itemPlural: "doramas",
    donePlural: "assistidos",
    doneSingular: "assistido",
    replayNoun: "reassistida",
    recentSortLabel: "Assistidos mais recentes",
    latestLabel: "Último dorama assistido",
    hoursHeroLabel: "episódios assistidos",
    hoursFieldLabel: "Temporadas assistidas",
    hoursFieldPlaceholder: "Ex.: 1, 2 ou Todas",
    hoursRankingTitle: "Doramas mais longos (episódios)",
    platformLabel: "Streaming / País",
    platformPlaceholder: "Ex.: Netflix, Viki, tvN (Coreia), Japão, DVD…",
    platformGroupTitle: "Streaming / País",
    creatorLabel: "Emissora / Diretor",
    creatorPlaceholder: "Ex.: tvN, Studio Dragon, JTBC, KBS…",
    creatorFilterAll: "Todas as emissoras/diretores",
    addButtonLabel: "Adicionar dorama",
    searchPlaceholder: "Buscar dorama, gênero ou emissora…",
    genrePlaceholder: "Ex.: Romance, Comédia Romântica, Fantasia, Melodrama…",
    defaultBoxFormat: "bluray",
    showsCinemaToggle: false,
    isEpisodic: true,
    genrePresets: [
      "Romance",
      "Comédia Romântica",
      "Melodrama / Drama",
      "Fantasia / Sobrenatural",
      "Suspense / Thriller",
      "Histórico (Sageuk)",
      "Ação",
      "Slice of Life (Cotidiano)",
      "Escolar / Juventude",
      "Médico",
      "Jurídico",
      "Mistério",
      "Vingança",
      "Ficção Científica",
      "BL / GL",
    ],
    sections: [
      {
        key: "zerados",
        label: "Doramas Assistidos",
        shortLabel: "Assistidos",
        color: "#fb7185",
        dateLabel: "Dorama finalizado em",
        emptyTitle: "Nenhum dorama assistido ainda",
        emptyText: "Adicione seus doramas favoritos com caixinha 3D, cena e OST!",
      },
      {
        key: "rezerados",
        label: "Doramas Reassistidos",
        shortLabel: "Reassistidos",
        color: "#fbbf24",
        dateLabel: "Dorama reassistido em",
        emptyTitle: "Nenhum dorama reassistido ainda",
        emptyText: "Reassistiu aquele dorama marcante? Guarde aqui na prateleira!",
      },
    ],
  },
  {
    key: "livros",
    label: "Livros & Mangás",
    emoji: "📚",
    tagline: "Livros, mangás e HQs em 3D com folhinhas e páginas abertas",
    headerGradient: "from-[#2b1d12] via-[#3e2918] to-[#52341c]",
    accent: "#f59e0b",
    itemSingular: "leitura",
    itemPlural: "leituras",
    donePlural: "lidos",
    doneSingular: "lido",
    replayNoun: "releitura",
    recentSortLabel: "Lidos mais recentes",
    latestLabel: "Última leitura",
    hoursHeroLabel: "páginas lidas",
    hoursFieldLabel: "Número de páginas",
    hoursFieldPlaceholder: "Ex.: 320 páginas (ou automático)",
    hoursRankingTitle: "Leituras mais longas (páginas)",
    platformLabel: "Formato (Livro, Mangá ou HQ)",
    platformPlaceholder: "Ex.: Livro, Mangá, HQ, Graphic Novel, Kindle…",
    platformGroupTitle: "Por formato",
    creatorLabel: "Autor / Mangaká / Editora",
    creatorPlaceholder: "Ex.: Tolkien, Eiichiro Oda, Alan Moore, Panini…",
    creatorFilterAll: "Todos os autores/editoras",
    addButtonLabel: "Adicionar livro/mangá",
    searchPlaceholder: "Buscar livro, mangá, HQ ou autor…",
    genrePlaceholder: "Ex.: Fantasia, Mangá Shonen, HQ Super-Heróis…",
    defaultBoxFormat: "livro",
    showsCinemaToggle: false,
    isEpisodic: false,
    isReading: true,
    genrePresets: [
      "Fantasia",
      "Ficção Científica",
      "Mangá Shonen",
      "Mangá Seinen",
      "Mangá Shojo",
      "Mangá Josei",
      "Mangá Isekai",
      "HQ Super-Heróis",
      "HQ Graphic Novel",
      "Aventura",
      "Terror / Suspense",
      "Mistério / Policial",
      "Romance",
      "Clássico da Literatura",
      "Drama",
      "História / Biografia",
      "Filosofia",
      "Comédia / Humor",
    ],
    sections: [
      {
        key: "zerados",
        label: "Lidos",
        shortLabel: "Lidos",
        color: "#f59e0b",
        dateLabel: "Finalizado em",
        emptyTitle: "Nenhum livro, mangá ou HQ lido ainda",
        emptyText: "Adicione seu primeiro livro, mangá ou HQ — em 3D com folhinhas e páginas por dentro!",
      },
      {
        key: "rezerados",
        label: "Relidos",
        shortLabel: "Relidos",
        color: "#38bdf8",
        dateLabel: "Relido em",
        emptyTitle: "Nenhuma releitura ainda",
        emptyText: "Releu aquele livro, mangá ou HQ inesquecível? Guarde aqui!",
      },
    ],
  },
];

export function nicheOf(mediaType?: MediaType | null): NicheConfig {
  return MEDIA_NICHES.find((n) => n.key === mediaType) ?? MEDIA_NICHES[0]!;
}

export function nicheSectionOf(mediaType: MediaType | null | undefined, section: SectionKey): NicheSectionConfig {
  const niche = nicheOf(mediaType);
  return niche.sections.find((s) => s.key === section) ?? niche.sections[0]!;
}

export function normalizeMediaType(value?: string | null): MediaType {
  if (
    value === "filmes" ||
    value === "animes" ||
    value === "series" ||
    value === "doramas" ||
    value === "livros" ||
    value === "games"
  ) {
    return value;
  }
  return "games";
}

export const VIDEO_BOX_FORMAT_KEYS: BoxFormatKey[] = [
  "bluray",
  "dvd",
  "uhd4k",
  "boxset",
  "vhs",
  "padrao",
];

export const READING_BOX_FORMAT_KEYS: BoxFormatKey[] = ["livro", "manga", "hq"];
