import {
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  ArrowDown,
  ArrowUp,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Cloud,
  CloudOff,
  Columns2,
  Compass,
  Disc3,
  ExternalLink,
  Eye,
  Frame,
  Gamepad2,
  Globe,
  Hand,
  HelpCircle,
  ImagePlus,
  Layers,
  Lightbulb,
  Maximize2,
  Minimize2,
  Minus,
  Monitor,
  Move,
  PackageOpen,
  Palette,
  Plus,
  RotateCcw,
  RotateCw,
  Search,
  Smartphone,
  Sparkles,
  Sun,
  Trash2,
  Type,
  Wand2,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { api } from "./api";
import {
  downloadArtImage,
  fileToArtJpeg,
  fileToHdFigureCutout,
  isPublicHttpUrl,
  searchArtClient,
  urlToHdFigureCutout,
} from "./artClient";
import { BOX_FORMATS, boxFormatSpec, detectBoxFormat } from "./boxFormats";
import {
  discCacheKey,
  enhanceImageToHD,
  generateRetailBackCoverDataUrl,
  loadDiscIntelCache,
  matchKnownDiscCount,
  researchGameDiscIntel,
  saveDiscIntelEntry,
  searchBackCoverImages,
  searchPosterImagesMany,
  type DiscIntel,
} from "./discIntel";
import { physicalMediaInfo } from "./media3d";
import { importLabelFromUrl } from "./mediaConfig";
import { GUIDE_BOOK_SPREAD_COUNT } from "./roomFurniture3d";
import {
  BOOKCASE_STYLES,
  BOOKCASE_W,
  checkBookcaseCollision,
  checkRoomItemCollision,
  createDefaultAgumonFigure,
  createDefaultFurnitureLayout,
  createUid,
  detectPosePreset,
  FURNITURE_SPECS,
  getBookcaseLabel,
  hasLocalRoomSaved,
  loadRoomState,
  MAX_BOOKCASE_COUNT,
  MAX_BOOKCASE_W,
  MAX_SHELF_COUNT,
  MIN_BOOKCASE_COUNT,
  MIN_BOOKCASE_W,
  MIN_SHELF_COUNT,
  nextPosePreset,
  normalizeRoomState,
  POSE_LABELS,
  POSTER_SIZES,
  presetToTransform,
  ROOM_LEDS,
  saveRoomState,
  type ActionFigureItem,
  type BookcaseStyleKey,
  type BookcaseUnit,
  type DividerStyle,
  type MobileQualityMode,
  type MovableFurnitureId,
  type PosterSizeKey,
  type RoomLedKey,
  type RoomPlacement,
  type RoomState,
  type RoomWallId,
  type ShelfDivider,
  type ShelfLabel,
  type ShelfLabelStyle,
  type ShelfPosePreset,
  type WallPoster,
  type WishlistGame,
} from "./roomShelfStore";
import {
  RoomThreeController,
  type RoomEditableHover,
  type RoomHoverInfo,
  type SceneItemData,
} from "./RoomThreeScene";
import type { BoxFormatKey, Game } from "./supabaseApi";

interface PendingNewItem {
  source: "collection" | "wishlist";
  gameId?: number;
  wishlistId?: string;
  title: string;
  preset: ShelfPosePreset;
}

interface ShelfDialogState {
  tab: "label" | "divider" | "bookcase" | "new-bookcase";
  bookcase: number;
  shelf: number;
  x: number;
  editingLabelId?: string;
  editingDividerId?: string;
}

interface PosterDialogState {
  wall: RoomWallId;
  u: number;
  y: number;
  editingPosterId?: string;
}

interface PlacingBookcaseState {
  mode: "new" | "move";
  movingId?: number;
  width: number;
  shelfCount: number;
  style: BookcaseStyleKey;
  rotY: number;
}

interface PendingFigureState {
  mode: "new" | "move";
  movingId?: string;
  figure: Omit<ActionFigureItem, "x" | "y" | "z" | "rotY">;
}

const WALL_NAMES: Record<RoomWallId, string> = {
  back: "Parede das estantes",
  front: "Parede oposta",
  left: "Parede esquerda",
  right: "Parede direita",
  door: "Atrás da porta do quarto",
};

type PosterAiStyle = "realista" | "desenho" | "original";

const POSTER_AI_STYLES: Array<{ key: PosterAiStyle; label: string; desc: string }> = [
  { key: "realista", label: "Arte Realista", desc: "Cinema 8K foto-realista" },
  { key: "desenho", label: "Arte de Desenho", desc: "Anime / animação vibrante" },
  { key: "original", label: "Arte Original", desc: "Ilustração de colecionador" },
];

const LABEL_STYLES: Array<{ key: ShelfLabelStyle; label: string; swatch: string }> = [
  { key: "gold", label: "Dourado", swatch: "#f5b83b" },
  { key: "white", label: "Branco", swatch: "#f4f6fb" },
  { key: "neon-cyan", label: "Neon Ciano", swatch: "#22d3ee" },
  { key: "neon-blue", label: "Neon Azul", swatch: "#3b82f6" },
  { key: "neon-rose", label: "Neon Rubi", swatch: "#fb7185" },
  { key: "wood", label: "Madeira", swatch: "#8b5a2b" },
];

const DIVIDER_STYLES: Array<{ key: DividerStyle; label: string }> = [
  { key: "wood", label: "Madeira escura" },
  { key: "acrylic", label: "Acrílico fumê" },
  { key: "metal", label: "Metal preto" },
];

function sectionBadge(section: Game["section"]): { label: string; color: string } {
  switch (section) {
    case "zerados":
      return { label: "Zerado", color: "#ffb627" };
    case "rezerados":
      return { label: "Rezerado", color: "#22d3ee" };
    case "platinados":
      return { label: "Platinado", color: "#a78bfa" };
    case "infinitos":
      return { label: "Infinito", color: "#34d399" };
  }
}

/**
 * Meu Quarto 3D (Three.js estilo BOXROOM) — estante de madeira escura com LED
 * real, posicionamento livre nas tábuas, empilhamento, abertura da caixinha e
 * retirada do cartucho/CD direto na mão em primeira pessoa!
 */
export function RoomShelf3D({
  games,
  coverOf,
  backCoverOf,
}: {
  games: Game[];
  coverOf: (game: Game) => string | undefined;
  backCoverOf: (game: Game) => string | undefined;
}) {
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const mountRef = useRef<HTMLDivElement | null>(null);
  const controllerRef = useRef<RoomThreeController | null>(null);

  const [room, setRoom] = useState<RoomState>(() => loadRoomState(games));
  const roomRef = useRef(room);
  roomRef.current = room;
  const gamesRef = useRef(games);
  gamesRef.current = games;
  const [cloudSyncStatus, setCloudSyncStatus] = useState<
    "loading" | "synced" | "saving" | "error"
  >("loading");
  const cloudHydratedRef = useRef(false);
  const skipNextCloudSaveRef = useRef(false);
  const cloudDirtyRef = useRef(false);
  const cloudSaveTimerRef = useRef<number | null>(null);

  const [isFullscreen, setIsFullscreen] = useState(false);
  const [fsLightingOpen, setFsLightingOpen] = useState(false);
  const [isTouchMobile, setIsTouchMobile] = useState<boolean>(() => {
    if (typeof window === "undefined") return false;
    const coarse = window.matchMedia?.("(pointer: coarse)")?.matches ?? false;
    return coarse || (navigator.maxTouchPoints > 0 && window.innerWidth <= 1024);
  });
  const [isPortrait, setIsPortrait] = useState<boolean>(() =>
    typeof window !== "undefined" ? window.innerHeight > window.innerWidth : false,
  );
  const [rotateHintDismissed, setRotateHintDismissed] = useState(false);
  const [liveMobileTier, setLiveMobileTier] = useState<"low" | "medium" | "high">("medium");
  const [joyKnob, setJoyKnob] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const joyOriginRef = useRef<{ pointerId: number; cx: number; cy: number } | null>(null);
  const [lookJoyKnob, setLookJoyKnob] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const lookJoyOriginRef = useRef<{ pointerId: number; cx: number; cy: number } | null>(null);
  const [editableHover, setEditableHover] = useState<RoomEditableHover | null>(null);
  // Tutorial Guiado ao Vivo (mostra na prática onde clicar no quarto 3D, sem textão!)
  const [tourStep, setTourStep] = useState<number | null>(null);
  const [tourBeaconPos, setTourBeaconPos] = useState<{
    x: number;
    y: number;
    visible: boolean;
  } | null>(null);

  // Livro Guia 3D interativo em cima da mesa do PC (abre em 3D com páginas ilustradas!)
  const [readingBook, setReadingBook] = useState(false);
  const [bookSpread, setBookSpread] = useState(0);

  // Móveis livres do quarto (Cama, Criado-mudo, Mesa do PC, Cadeira Gamer!)
  const [furnitureDialog, setFurnitureDialog] = useState<MovableFurnitureId | null>(null);
  const [placingFurniture, setPlacingFurniture] = useState<{
    id: MovableFurnitureId;
    rotY: number;
  } | null>(null);
  const [furnitureCollisionMsg, setFurnitureCollisionMsg] = useState<string | null>(null);
  const [webglError, setWebglError] = useState<string | null>(null);
  const [activeBookcase, setActiveBookcase] = useState<number>(0);
  const [activeFocus, setActiveFocus] = useState<"all" | number>("all");
  const [hoverInfo, setHoverInfo] = useState<RoomHoverInfo | null>(null);

  // Diálogo interativo ao clicar na prateleira (escrever, divisória, esticar estante, estilo ou nova estante!)
  const [shelfDialog, setShelfDialog] = useState<ShelfDialogState | null>(null);
  const [labelTextInput, setLabelTextInput] = useState("");
  const [labelStyleInput, setLabelStyleInput] = useState<ShelfLabelStyle>("gold");
  const [labelAlign, setLabelAlign] = useState<"click" | "left" | "center" | "right">("click");
  const [dividerStyleInput, setDividerStyleInput] = useState<DividerStyle>("wood");
  const [newBcStyle, setNewBcStyle] = useState<BookcaseStyleKey>("dark-walnut");
  const [newBcWidth, setNewBcWidth] = useState<number>(BOOKCASE_W);
  const [newBcShelves, setNewBcShelves] = useState<number>(4);
  const [placingBookcase, setPlacingBookcase] = useState<PlacingBookcaseState | null>(null);
  const placingBookcaseRef = useRef<PlacingBookcaseState | null>(null);
  placingBookcaseRef.current = placingBookcase;
  const [bookcaseCollisionMsg, setBookcaseCollisionMsg] = useState<string | null>(null);

  // Diálogo interativo ao clicar em qualquer parede ou atrás da porta (buscar, Google ou gerar com IA!)
  const [posterDialog, setPosterDialog] = useState<PosterDialogState | null>(null);
  const [posterMode, setPosterMode] = useState<"search" | "ai">("search");
  const [posterQuery, setPosterQuery] = useState("");
  const [posterAiPrompt, setPosterAiPrompt] = useState("");
  const [posterAiStyle, setPosterAiStyle] = useState<PosterAiStyle>("realista");
  const [posterGeneratingAi, setPosterGeneratingAi] = useState(false);
  const [posterAiEngine, setPosterAiEngine] = useState<"nano-banana" | "free" | null>(null);
  const [posterGoogleSearching, setPosterGoogleSearching] = useState(false);
  const [posterImageUrl, setPosterImageUrl] = useState("");
  const [posterSize, setPosterSize] = useState<PosterSizeKey>("medium");
  const [posterFramed, setPosterFramed] = useState(true);
  const [posterLit, setPosterLit] = useState(true);
  const [posterLightColor, setPosterLightColor] = useState("#ffb627");
  const [posterSearching, setPosterSearching] = useState(false);
  const [posterSavingHd, setPosterSavingHd] = useState(false);
  const [posterResults, setPosterResults] = useState<Array<{ label: string; url: string }>>([]);
  const [posterError, setPosterError] = useState<string | null>(null);
  const posterFileRef = useRef<HTMLInputElement | null>(null);

  // Diálogo interativo de Action Figures 3D (busca imagem na internet, recorta fundo e cria estatueta 3D no pedestal!)
  const [figureDialog, setFigureDialog] = useState<{
    tab: "create" | "edit";
    editingFigureId?: string;
  } | null>(null);
  const [figurePrompt, setFigurePrompt] = useState("");
  const [figurePlaqueInput, setFigurePlaqueInput] = useState("");
  const [figureAccentColor, setFigureAccentColor] = useState("#f59e0b");
  const [figureLinkInput, setFigureLinkInput] = useState("");
  const [figureCutoutUrl, setFigureCutoutUrl] = useState<string | null>(null);
  const [figureWebResults, setFigureWebResults] = useState<Array<{ label: string; url: string }>>([]);
  const [figureSearching, setFigureSearching] = useState(false);
  const [figureProcessingImg, setFigureProcessingImg] = useState(false);
  const [figureError, setFigureError] = useState<string | null>(null);
  const figureFileRef = useRef<HTMLInputElement | null>(null);
  const [pendingFigure, setPendingFigure] = useState<PendingFigureState | null>(null);
  const pendingFigureRef = useRef<PendingFigureState | null>(null);
  pendingFigureRef.current = pendingFigure;
  const [inspectingFigureId, setInspectingFigureId] = useState<string | null>(null);

  // Diálogo interativo ao clicar na tela do PC gamer (papel de parede + brilho de tela!)
  const [pcDialogOpen, setPcDialogOpen] = useState(false);
  const [pcQuery, setPcQuery] = useState("");
  const [pcDraftUrl, setPcDraftUrl] = useState("");
  const [pcDraftGlow, setPcDraftGlow] = useState("#38bdf8");
  const [pcDraftTaskbar, setPcDraftTaskbar] = useState(true);
  const [pcSearching, setPcSearching] = useState(false);
  const [pcSavingHd, setPcSavingHd] = useState(false);
  const [pcResults, setPcResults] = useState<Array<{ label: string; url: string }>>([]);
  const [pcError, setPcError] = useState<string | null>(null);
  const pcFileRef = useRef<HTMLInputElement | null>(null);

  // Estado do modo "Na mão em primeira pessoa" (direto dentro da cena Three.js!)
  const [inspectingUid, setInspectingUid] = useState<string | null>(null);
  const [handCaseOpen, setHandCaseOpen] = useState(false);
  const [handMediaPulled, setHandMediaPulled] = useState(false);
  const [handPulledDiscIndex, setHandPulledDiscIndex] = useState(0);

  // Cache de inteligência de múltiplos discos e arte real de CD/DVD por jogo
  const [discIntelMap, setDiscIntelMap] = useState<Record<string, DiscIntel>>(() =>
    loadDiscIntelCache(),
  );
  const researchedKeysRef = useRef<Set<string>>(new Set());

  // Item novo aguardando clique na tábua de madeira pra ser solto
  const [pendingNew, setPendingNew] = useState<PendingNewItem | null>(null);
  const pendingNewRef = useRef<PendingNewItem | null>(null);
  pendingNewRef.current = pendingNew;

  // Gaveta (Minha coleção + Quero zerar)
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerTab, setDrawerTab] = useState<"collection" | "wishlist">("collection");
  const [drawerQuery, setDrawerQuery] = useState("");
  const [roomToast, setRoomToast] = useState<string | null>(null);

  // Form "Quero zerar" (capa + contracapa + arte do disco + nº de discos via IA!)
  const [wishTitle, setWishTitle] = useState("");
  const [wishPlatform, setWishPlatform] = useState("");
  const [wishFormat, setWishFormat] = useState<BoxFormatKey | "auto">("auto");
  const [wishCoverUrl, setWishCoverUrl] = useState("");
  const [wishBackCoverUrl, setWishBackCoverUrl] = useState("");
  const [wishBackIsAi, setWishBackIsAi] = useState(false);
  const [wishDiscCount, setWishDiscCount] = useState<"auto" | 1 | 2 | 3 | 4>("auto");
  const [wishDetectedDiscCount, setWishDetectedDiscCount] = useState<number>(1);
  const [wishDiscLabels, setWishDiscLabels] = useState<string[]>([]);
  const [wishDiscArtUrl, setWishDiscArtUrl] = useState("");
  const [wishDiscNote, setWishDiscNote] = useState<string | null>(null);
  const [wishSummary, setWishSummary] = useState<string | null>(null);
  const [wishSearching, setWishSearching] = useState(false);
  const [wishGeneratingBack, setWishGeneratingBack] = useState(false);
  const [wishResults, setWishResults] = useState<Array<{ label: string; url: string }>>([]);
  const [wishBackResults, setWishBackResults] = useState<Array<{ label: string; url: string }>>([]);
  const [wishDiscResults, setWishDiscResults] = useState<Array<{ label: string; url: string }>>([]);
  const [wishError, setWishError] = useState<string | null>(null);
  const wishFileRef = useRef<HTMLInputElement | null>(null);
  const wishBackFileRef = useRef<HTMLInputElement | null>(null);
  const wishDiscFileRef = useRef<HTMLInputElement | null>(null);

  async function syncRoomToCloudNow() {
    if (cloudSaveTimerRef.current != null) {
      window.clearTimeout(cloudSaveTimerRef.current);
      cloudSaveTimerRef.current = null;
    }
    setCloudSyncStatus("saving");
    try {
      await api.saveUserRoom(roomRef.current);
      cloudDirtyRef.current = false;
      setCloudSyncStatus("synced");
    } catch {
      setCloudSyncStatus("error");
    }
  }

  // Carrega o Quarto 3D salvo na conta (Supabase) ao abrir em qualquer aparelho ou navegador!
  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const res = await api.loadUserRoom();
        if (cancelled) return;
        if (res.state) {
          const hydrated = normalizeRoomState(
            res.state,
            gamesRef.current,
            roomRef.current.mobileQuality,
          );
          skipNextCloudSaveRef.current = true;
          cloudHydratedRef.current = true;
          setRoom(hydrated);
          saveRoomState(hydrated);
          setCloudSyncStatus("synced");
        } else {
          // Primeira vez na nuvem: envia automaticamente o quarto atual desta conta pro Supabase!
          cloudHydratedRef.current = true;
          setCloudSyncStatus("saving");
          try {
            await api.saveUserRoom(roomRef.current);
            if (!cancelled) {
              cloudDirtyRef.current = false;
              setCloudSyncStatus("synced");
            }
          } catch {
            if (!cancelled) setCloudSyncStatus("error");
          }
        }
      } catch {
        if (!cancelled) {
          cloudHydratedRef.current = true;
          setCloudSyncStatus("error");
        }
      }
    })();

    const flushIfDirty = () => {
      if (cloudDirtyRef.current) {
        void api.saveUserRoom(roomRef.current).catch(() => {});
        cloudDirtyRef.current = false;
      }
    };
    const onVisibility = () => {
      if (document.visibilityState === "hidden") flushIfDirty();
    };
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pagehide", flushIfDirty);
    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", flushIfDirty);
      if (cloudSaveTimerRef.current != null) {
        window.clearTimeout(cloudSaveTimerRef.current);
        cloudSaveTimerRef.current = null;
      }
      flushIfDirty();
    };
  }, []);

  // Salva no cache local instantaneamente + sincroniza automaticamente na conta Supabase!
  useEffect(() => {
    saveRoomState(room);
    if (!cloudHydratedRef.current) return;
    if (skipNextCloudSaveRef.current) {
      skipNextCloudSaveRef.current = false;
      return;
    }
    cloudDirtyRef.current = true;
    setCloudSyncStatus("saving");
    if (cloudSaveTimerRef.current != null) {
      window.clearTimeout(cloudSaveTimerRef.current);
    }
    cloudSaveTimerRef.current = window.setTimeout(() => {
      cloudSaveTimerRef.current = null;
      void syncRoomToCloudNow();
    }, 900);
  }, [room]);

  useEffect(() => {
    if (games.length === 0) return;
    if (cloudHydratedRef.current) return;
    if (room.placements.length > 0 || room.wishlist.length > 0) return;
    if (hasLocalRoomSaved()) return;
    setRoom(loadRoomState(games));
  }, [games, room.placements.length, room.wishlist.length]);

  useEffect(() => {
    if (!roomToast) return;
    const t = window.setTimeout(() => setRoomToast(null), 2800);
    return () => window.clearTimeout(t);
  }, [roomToast]);

  const ledSpec = useMemo(
    () => ROOM_LEDS.find((l) => l.key === room.led) ?? ROOM_LEDS[0]!,
    [room.led],
  );

  const gameMap = useMemo(() => new Map(games.map((g) => [g.id, g])), [games]);
  const wishMap = useMemo(
    () => new Map(room.wishlist.map((w) => [w.id, w])),
    [room.wishlist],
  );

  const sceneItems: SceneItemData[] = useMemo(() => {
    const out: SceneItemData[] = [];
    for (const placement of room.placements) {
      if (placement.source === "collection" && placement.gameId != null) {
        const g = gameMap.get(placement.gameId);
        if (!g) continue;
        const spec = g.boxFormat ? boxFormatSpec(g.boxFormat) : detectBoxFormat(g.platform);
        const sb = sectionBadge(g.section);
        const key = discCacheKey(g.title, spec.key);
        const intel = discIntelMap[key] ?? matchKnownDiscCount(g.title, spec.key);
        out.push({
          uid: placement.uid,
          title: g.title,
          platform: g.platform,
          spec,
          coverUrl: coverOf(g) ?? null,
          backCoverUrl: backCoverOf(g) ?? null,
          badge: sb.label,
          badgeColor: sb.color,
          collectionGameId: g.id,
          discCount: intel?.discCount ?? 1,
          discLabels: intel?.discLabels,
          discArtUrls: intel?.discArtUrls,
          placement,
        });
      } else if (placement.source === "wishlist" && placement.wishlistId) {
        const w = wishMap.get(placement.wishlistId);
        if (!w) continue;
        const spec = boxFormatSpec(w.boxFormat);
        const key = discCacheKey(w.title, spec.key);
        const intel = discIntelMap[key] ?? matchKnownDiscCount(w.title, spec.key);
        out.push({
          uid: placement.uid,
          title: w.title,
          platform: w.platform || null,
          spec,
          coverUrl: w.coverUrl,
          backCoverUrl: w.backCoverUrl,
          badge: "Quero zerar",
          badgeColor: "#fb7185",
          discCount: w.discCount ?? intel?.discCount ?? 1,
          discLabels: w.discLabels ?? intel?.discLabels,
          discArtUrls: w.discArtUrls?.length ? w.discArtUrls : intel?.discArtUrls,
          placement,
        });
      }
    }
    return out;
  }, [room.placements, gameMap, wishMap, coverOf, backCoverOf, discIntelMap]);

  // Pesquisa automática em segundo plano pra jogos PS1/PS2 na estante (nº de discos + arte do disco!)
  useEffect(() => {
    const candidates = sceneItems.filter(
      (i) => i.spec.key === "ps1" || i.spec.key === "ps2",
    );
    for (const item of candidates) {
      const key = discCacheKey(item.title, item.spec.key);
      if (discIntelMap[key] || researchedKeysRef.current.has(key)) continue;
      researchedKeysRef.current.add(key);
      void researchGameDiscIntel({
        title: item.title,
        platform: item.platform,
        format: item.spec.key,
        searchDiscArt: true,
      }).then((intel) => {
        saveDiscIntelEntry(key, intel);
        setDiscIntelMap((prev) => ({ ...prev, [key]: intel }));
      });
    }
  }, [sceneItems, discIntelMap]);

  const inspectingItem = useMemo(
    () => sceneItems.find((i) => i.uid === inspectingUid) ?? null,
    [sceneItems, inspectingUid],
  );

  // Monta e mantém o motor Three.js
  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;
    let ctrl: RoomThreeController | null = null;
    try {
      ctrl = new RoomThreeController(mount, {
        onHover: (info) => setHoverInfo(info),
        onEditableHover: (info) => setEditableHover(info),
        onInspectStart: (uid) => {
          setInspectingUid(uid);
          setHandCaseOpen(false);
          setHandMediaPulled(false);
          setHoverInfo(null);
        },
        onPlacementCommit: (uid, next) => {
          setRoom((prev) => ({
            ...prev,
            placements: prev.placements.map((p) =>
              p.uid === uid ? { ...p, ...next } : p,
            ),
          }));
          setRoomToast(
            `Posição salva (${getBookcaseLabel(next.bookcase)} · P${next.shelf + 1})!`,
          );
        },
        onPlaceNewAt: ({ bookcase, shelf, x, z, stackLevel }) => {
          const item = pendingNewRef.current;
          if (!item) return;
          const tf = presetToTransform(item.preset);
          const created: RoomPlacement = {
            uid: createUid("box"),
            bookcase,
            shelf,
            x,
            z,
            rotY: tf.rotY,
            flat: tf.flat,
            stackLevel: tf.flat ? stackLevel : 0,
            source: item.source,
            gameId: item.gameId,
            wishlistId: item.wishlistId,
          };
          setRoom((prev) => ({ ...prev, placements: [...prev.placements, created] }));
          setPendingNew(null);
          setRoomToast(
            `“${item.title}” guardado (${getBookcaseLabel(bookcase)} · P${shelf + 1})!`,
          );
        },
        onPlaceBookcaseAt: ({ x, z, rotY }) => {
          const draft = placingBookcaseRef.current;
          if (!draft) return;
          if (draft.mode === "move" && draft.movingId != null) {
            const id = draft.movingId;
            setRoom((prev) => ({
              ...prev,
              bookcases: prev.bookcases.map((b) =>
                b.id === id ? { ...b, x, z, rotY } : b,
              ),
            }));
            setPlacingBookcase(null);
            setBookcaseCollisionMsg(null);
            setRoomToast("Estante reposicionada no quarto!");
            return;
          }
          const nextId =
            Math.max(-1, ...roomRef.current.bookcases.map((b) => b.id)) + 1;
          const created: BookcaseUnit = {
            id: nextId,
            x,
            z,
            rotY,
            width: draft.width,
            shelfCount: draft.shelfCount,
            style: draft.style,
          };
          setRoom((prev) => {
            const nextList = [...prev.bookcases, created];
            return {
              ...prev,
              bookcases: nextList,
              bookcaseCount: nextList.length,
            };
          });
          setActiveBookcase(nextId);
          setPlacingBookcase(null);
          setBookcaseCollisionMsg(null);
          setRoomToast("Nova estante colocada no quarto! Arraste jogos pra ela ou clique pra editar.");
        },
        onBookcaseCollisionFeedback: (reason) => setBookcaseCollisionMsg(reason),
        onActionFigureClick: (figureId) => {
          setHoverInfo(null);
          setShelfDialog(null);
          setPosterDialog(null);
          setPcDialogOpen(false);
          setInspectingUid(null);
          setInspectingFigureId(figureId);
        },
        onActionFigureMove: (figureId, nextPos) => {
          setRoom((prev) => ({
            ...prev,
            actionFigures: prev.actionFigures.map((f) =>
              f.id === figureId ? { ...f, ...nextPos } : f,
            ),
          }));
          setRoomToast("Action Figure 3D reposicionado!");
        },
        onPlaceFigureAt: ({ x, y, z, rotY }) => {
          const pend = pendingFigureRef.current;
          if (!pend) return;
          if (pend.mode === "move" && pend.movingId) {
            const id = pend.movingId;
            setRoom((prev) => ({
              ...prev,
              actionFigures: prev.actionFigures.map((f) =>
                f.id === id ? { ...f, x, y, z, rotY } : f,
              ),
            }));
            setPendingFigure(null);
            setRoomToast("Action Figure movido pra nova posição!");
            return;
          }
          const created: ActionFigureItem = {
            ...pend.figure,
            x,
            y,
            z,
            rotY,
          };
          setRoom((prev) => ({
            ...prev,
            actionFigures: [...prev.actionFigures, created],
          }));
          setPendingFigure(null);
          setRoomToast(`Action Figure “${created.name}” colocado no quarto! Arraste pra ajustar quando quiser.`);
        },
        onMediaPulledChange: (pulled, discIdx) => {
          setHandMediaPulled(pulled);
          setHandPulledDiscIndex(discIdx);
        },
        onShelfClick: ({ bookcase, shelf, x, surface }) => {
          setHoverInfo(null);
          setPosterDialog(null);
          setLabelTextInput("");
          setLabelStyleInput("gold");
          setLabelAlign("click");
          setDividerStyleInput("wood");
          setShelfDialog({
            tab: surface === "top" ? "divider" : "label",
            bookcase,
            shelf,
            x,
          });
        },
        onLabelClick: (labelId) => {
          const found = roomRef.current.shelfLabels.find((l) => l.id === labelId);
          if (!found) return;
          setHoverInfo(null);
          setPosterDialog(null);
          setLabelTextInput(found.text);
          setLabelStyleInput(found.style);
          setLabelAlign("click");
          setShelfDialog({
            tab: "label",
            bookcase: found.bookcase,
            shelf: found.shelf,
            x: found.x,
            editingLabelId: found.id,
          });
        },
        onDividerClick: (dividerId) => {
          const found = roomRef.current.shelfDividers.find((d) => d.id === dividerId);
          if (!found) return;
          setHoverInfo(null);
          setPosterDialog(null);
          setDividerStyleInput(found.style);
          setShelfDialog({
            tab: "divider",
            bookcase: found.bookcase,
            shelf: found.shelf,
            x: found.x,
            editingDividerId: found.id,
          });
        },
        onDividerMove: (dividerId, nextX) => {
          setRoom((prev) => ({
            ...prev,
            shelfDividers: prev.shelfDividers.map((d) =>
              d.id === dividerId ? { ...d, x: nextX } : d,
            ),
          }));
          setRoomToast("Divisória reposicionada na prateleira!");
        },
        onWallClick: ({ wall, u, y }) => {
          setHoverInfo(null);
          setShelfDialog(null);
          setFigureDialog(null);
          setPosterMode("search");
          setPosterQuery("");
          setPosterAiPrompt("");
          setPosterAiEngine(null);
          setPosterImageUrl("");
          setPosterSize(wall === "door" ? "small" : "medium");
          setPosterFramed(true);
          setPosterLit(true);
          setPosterLightColor(
            ROOM_LEDS.find((l) => l.key === roomRef.current.led)?.color ?? "#ffb627",
          );
          setPosterResults([]);
          setPosterError(null);
          setPosterDialog({ wall, u, y });
        },
        onPosterClick: (posterId) => {
          const found = roomRef.current.wallPosters.find((p) => p.id === posterId);
          if (!found) return;
          setHoverInfo(null);
          setShelfDialog(null);
          setFigureDialog(null);
          setPosterMode("search");
          setPosterQuery(found.title);
          setPosterAiPrompt("");
          setPosterAiEngine(null);
          setPosterImageUrl(found.imageUrl ?? "");
          setPosterSize(found.size);
          setPosterFramed(found.framed);
          setPosterLit(found.lit);
          setPosterLightColor(found.lightColor);
          setPosterResults([]);
          setPosterError(null);
          setPosterDialog({
            wall: found.wall,
            u: found.u,
            y: found.y,
            editingPosterId: found.id,
          });
        },
        onPosterMove: (posterId, nextPos) => {
          setRoom((prev) => ({
            ...prev,
            wallPosters: prev.wallPosters.map((p) =>
              p.id === posterId ? { ...p, ...nextPos } : p,
            ),
          }));
          setRoomToast("Pôster movido na parede!");
        },
        onPcScreenClick: () => {
          setHoverInfo(null);
          setShelfDialog(null);
          setPosterDialog(null);
          setFurnitureDialog(null);
          setPcDraftUrl(roomRef.current.pcWallpaperUrl ?? "");
          setPcDraftGlow(roomRef.current.pcGlowColor ?? "#38bdf8");
          setPcDraftTaskbar(roomRef.current.pcShowTaskbar ?? true);
          setPcQuery("");
          setPcResults([]);
          setPcError(null);
          setPcDialogOpen(true);
        },
        onGuideBookClick: () => {
          setHoverInfo(null);
          setShelfDialog(null);
          setPosterDialog(null);
          setFigureDialog(null);
          setFurnitureDialog(null);
          setPcDialogOpen(false);
          setInspectingUid(null);
          setInspectingFigureId(null);
          setTourStep(null);
          setBookSpread(0);
          setReadingBook(true);
        },
        onFurnitureClick: (fid) => {
          setHoverInfo(null);
          setShelfDialog(null);
          setPosterDialog(null);
          setFigureDialog(null);
          setPcDialogOpen(false);
          setFurnitureDialog(fid);
        },
        onPlaceFurnitureAt: ({ id, x, z, rotY }) => {
          setRoom((prev) => {
            const oldPos = prev.furniture[id];
            const nextFurniture = {
              ...prev.furniture,
              [id]: { x, z, rotY },
            };
            // Se mover a Mesa do PC ou Criado-mudo, Action Figures apoiados em cima acompanham junto!
            let nextFigures = prev.actionFigures;
            if ((id === "desk" || id === "nightstand") && oldPos) {
              const spec = FURNITURE_SPECS[id];
              const surfaceY = id === "desk" ? 0.725 : 0.48;
              const cosOld = Math.cos(-oldPos.rotY);
              const sinOld = Math.sin(-oldPos.rotY);
              const dRot = rotY - oldPos.rotY;
              const cosNew = Math.cos(rotY);
              const sinNew = Math.sin(rotY);
              nextFigures = prev.actionFigures.map((fig) => {
                if (Math.abs(fig.y - surfaceY) > 0.14) return fig;
                const rx = fig.x - oldPos.x;
                const rz = fig.z - oldPos.z;
                const lx = rx * cosOld - rz * sinOld;
                const lz = rx * sinOld + rz * cosOld;
                if (Math.abs(lx) <= spec.hw + 0.12 && Math.abs(lz) <= spec.hd + 0.12) {
                  const nx = x + (lx * cosNew + lz * sinNew);
                  const nz = z + (-lx * sinNew + lz * cosNew);
                  return { ...fig, x: nx, z: nz, rotY: fig.rotY + dRot };
                }
                return fig;
              });
            }
            return {
              ...prev,
              furniture: nextFurniture,
              actionFigures: nextFigures,
            };
          });
          setPlacingFurniture(null);
          setFurnitureCollisionMsg(null);
          setRoomToast(`${FURNITURE_SPECS[id].label} reposicionado(a) no quarto!`);
        },
        onFurnitureCollisionFeedback: (reason) => setFurnitureCollisionMsg(reason),
        onTourBeaconScreenPos: (pos) => setTourBeaconPos(pos),
        onQualityTierChange: (tier) => setLiveMobileTier(tier),
      });
      controllerRef.current = ctrl;
      setWebglError(null);
    } catch (err) {
      setWebglError(
        err instanceof Error ? err.message : "Não consegui iniciar o motor 3D WebGL.",
      );
    }
    return () => {
      controllerRef.current = null;
      ctrl?.dispose();
    };
  }, []);

  // Sincroniza estantes livres (posição, largura, prateleiras e estilo!)
  useEffect(() => {
    controllerRef.current?.setBookcases(room.bookcases);
  }, [room.bookcases]);

  // Sincroniza posições livres dos móveis do quarto (Cama, Criado-mudo, Mesa do PC, Cadeira Gamer!)
  useEffect(() => {
    controllerRef.current?.setFurnitureLayout(room.furniture);
  }, [room.furniture]);

  // Sincroniza modo movendo móvel do quarto no chão
  useEffect(() => {
    controllerRef.current?.setPlacingFurniture(placingFurniture);
  }, [placingFurniture]);

  // Sincroniza abertura em 3D do Livro Guia da mesa do PC!
  useEffect(() => {
    controllerRef.current?.setReadingGuideBook(readingBook);
    if (readingBook) {
      controllerRef.current?.setGuideBookSpread(bookSpread);
    }
  }, [readingBook]);

  // Atalhos de teclado ao ler o Livro Guia 3D (setas viram página, Esc fecha!)
  useEffect(() => {
    if (!readingBook) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setReadingBook(false);
      } else if (e.key === "ArrowRight") {
        setBookSpread((s) => {
          const next = Math.min(GUIDE_BOOK_SPREAD_COUNT - 1, s + 1);
          if (next !== s) controllerRef.current?.setGuideBookSpread(next, 1);
          return next;
        });
      } else if (e.key === "ArrowLeft") {
        setBookSpread((s) => {
          const next = Math.max(0, s - 1);
          if (next !== s) controllerRef.current?.setGuideBookSpread(next, -1);
          return next;
        });
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [readingBook]);

  // Sincroniza câmera + marcador 3D pulsante do Tutorial Guiado ao Vivo!
  useEffect(() => {
    const ctrl = controllerRef.current;
    if (!ctrl) return;
    if (tourStep == null) {
      ctrl.focusTourStep(null);
      return;
    }
    const anchors = ctrl.getTourWorldAnchors();
    if (tourStep === 0) {
      ctrl.focusTourStep({
        camPos: [anchors.caseWorld[0] * 0.65, Math.max(1.0, anchors.caseWorld[1] - 0.04), 1.65],
        lookAt: anchors.caseWorld,
        beaconWorld: anchors.caseWorld,
      });
    } else if (tourStep === 1) {
      ctrl.focusTourStep({
        camPos: [anchors.shelfPlankWorld[0], 1.18, 1.85],
        lookAt: anchors.shelfPlankWorld,
        beaconWorld: anchors.shelfPlankWorld,
      });
    } else if (tourStep === 2) {
      ctrl.focusTourStep({
        camPos: [-2.2, 1.5, 2.35],
        lookAt: anchors.wallWorld,
        beaconWorld: anchors.wallWorld,
      });
    } else if (tourStep === 3) {
      ctrl.focusTourStep({
        camPos: anchors.deskCamPos,
        lookAt: anchors.monitorWorld,
        beaconWorld: anchors.monitorWorld,
      });
    } else if (tourStep === 4) {
      ctrl.focusTourStep({
        camPos: [anchors.deskCamPos[0], 1.38, anchors.deskCamPos[2] + 0.35],
        lookAt: anchors.bookWorld,
        beaconWorld: anchors.bookWorld,
      });
    } else if (tourStep === 5) {
      ctrl.focusTourStep({
        camPos: anchors.chairCamPos,
        lookAt: anchors.chairWorld,
        beaconWorld: anchors.chairWorld,
      });
    } else {
      ctrl.focusTourStep({
        camPos: [0, 1.32, 3.25],
        lookAt: [0, 1.15, 0],
      });
    }
  }, [tourStep]);

  // Se durante o tour guiado a pessoa clicar no item pra testar na prática, encerra o banner do tour pra não atrapalhar!
  useEffect(() => {
    if (
      tourStep !== null &&
      (inspectingUid ||
        inspectingFigureId ||
        readingBook ||
        shelfDialog ||
        posterDialog ||
        pcDialogOpen ||
        furnitureDialog ||
        drawerOpen)
    ) {
      setTourStep(null);
    }
  }, [
    tourStep,
    inspectingUid,
    inspectingFigureId,
    readingBook,
    shelfDialog,
    posterDialog,
    pcDialogOpen,
    furnitureDialog,
    drawerOpen,
  ]);

  // Sincroniza Action Figures 3D (Agumon na mesa do PC + figures criados!)
  useEffect(() => {
    controllerRef.current?.syncActionFigures(room.actionFigures);
  }, [room.actionFigures]);

  // Sincroniza modo posicionando nova/movendo estante no chão do quarto
  useEffect(() => {
    controllerRef.current?.setPlacingBookcase(
      placingBookcase
        ? {
            id: placingBookcase.movingId,
            width: placingBookcase.width,
            shelfCount: placingBookcase.shelfCount,
            rotY: placingBookcase.rotY,
          }
        : null,
    );
  }, [placingBookcase]);

  // Sincroniza modo posicionando Action Figure em qualquer superfície do quarto
  useEffect(() => {
    controllerRef.current?.setPlacingFigure(Boolean(pendingFigure));
  }, [pendingFigure]);

  // Sincroniza modo "Action Figure na mão em 360°"
  useEffect(() => {
    controllerRef.current?.setFigureInspection(inspectingFigureId);
  }, [inspectingFigureId]);

  // Sincroniza itens 3D na cena Three.js
  useEffect(() => {
    controllerRef.current?.syncItems(sceneItems);
  }, [sceneItems]);

  // Sincroniza LED e níveis de iluminação do quarto
  useEffect(() => {
    controllerRef.current?.setLed(room.led, room.ledOn);
  }, [room.led, room.ledOn]);

  useEffect(() => {
    controllerRef.current?.setRoomLighting(room.roomBrightness, room.ledBrightness);
  }, [room.roomBrightness, room.ledBrightness]);

  // Sincroniza plaquinhas, divisórias e pôsteres 3D
  useEffect(() => {
    controllerRef.current?.syncShelfLabels(room.shelfLabels);
  }, [room.shelfLabels]);

  useEffect(() => {
    controllerRef.current?.syncShelfDividers(room.shelfDividers);
  }, [room.shelfDividers]);

  useEffect(() => {
    controllerRef.current?.syncWallPosters(room.wallPosters);
  }, [room.wallPosters]);

  useEffect(() => {
    controllerRef.current?.setPcScreen(
      room.pcWallpaperUrl,
      room.pcGlowColor,
      room.pcShowTaskbar,
    );
  }, [room.pcWallpaperUrl, room.pcGlowColor, room.pcShowTaskbar]);

  useEffect(() => {
    controllerRef.current?.setMobileQualityMode(room.mobileQuality);
  }, [room.mobileQuality]);

  // Acompanha entrada/saída de Tela Cheia nativa + orientação mobile (retrato/paisagem)
  useEffect(() => {
    const onFsChange = () => {
      const active = Boolean(document.fullscreenElement);
      setIsFullscreen(active);
      if (active) setRotateHintDismissed(false);
    };
    const onViewportChange = () => {
      const coarse = window.matchMedia?.("(pointer: coarse)")?.matches ?? false;
      setIsTouchMobile(coarse || (navigator.maxTouchPoints > 0 && window.innerWidth <= 1024));
      setIsPortrait(window.innerHeight > window.innerWidth);
    };
    document.addEventListener("fullscreenchange", onFsChange);
    window.addEventListener("resize", onViewportChange);
    window.addEventListener("orientationchange", onViewportChange);
    return () => {
      document.removeEventListener("fullscreenchange", onFsChange);
      window.removeEventListener("resize", onViewportChange);
      window.removeEventListener("orientationchange", onViewportChange);
    };
  }, []);

  async function handleToggleFullscreen() {
    const el = viewportRef.current;
    if (!el) return;
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else if (el.requestFullscreen) {
        setRotateHintDismissed(false);
        await el.requestFullscreen();
        if (isTouchMobile) {
          const ori = screen.orientation as { lock?: (mode: string) => Promise<void> } | undefined;
          ori?.lock?.("landscape").catch(() => {});
        }
      } else {
        setIsFullscreen((v) => {
          if (!v) setRotateHintDismissed(false);
          return !v;
        });
      }
    } catch {
      setIsFullscreen((v) => {
        if (!v) setRotateHintDismissed(false);
        return !v;
      });
    }
  }

  function handleJoystickDown(e: React.PointerEvent<HTMLDivElement>) {
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    const rect = e.currentTarget.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    joyOriginRef.current = { pointerId: e.pointerId, cx, cy };
    updateJoystickFromPoint(e.clientX, e.clientY, cx, cy);
  }

  function handleJoystickMove(e: React.PointerEvent<HTMLDivElement>) {
    e.stopPropagation();
    const origin = joyOriginRef.current;
    if (!origin || origin.pointerId !== e.pointerId) return;
    updateJoystickFromPoint(e.clientX, e.clientY, origin.cx, origin.cy);
  }

  function handleJoystickUp(e: React.PointerEvent<HTMLDivElement>) {
    e.stopPropagation();
    if (joyOriginRef.current && joyOriginRef.current.pointerId === e.pointerId) {
      joyOriginRef.current = null;
      setJoyKnob({ x: 0, y: 0 });
      controllerRef.current?.setVirtualMove(0, 0);
    }
  }

  function updateJoystickFromPoint(px: number, py: number, cx: number, cy: number) {
    const maxR = 34;
    let dx = px - cx;
    let dy = py - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    setJoyKnob({ x: dx, y: dy });
    controllerRef.current?.setVirtualMove(dx / maxR, -dy / maxR);
  }

  function handleLookJoystickDown(e: React.PointerEvent<HTMLDivElement>) {
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    const rect = e.currentTarget.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    lookJoyOriginRef.current = { pointerId: e.pointerId, cx, cy };
    updateLookJoystickFromPoint(e.clientX, e.clientY, cx, cy);
  }

  function handleLookJoystickMove(e: React.PointerEvent<HTMLDivElement>) {
    e.stopPropagation();
    const origin = lookJoyOriginRef.current;
    if (!origin || origin.pointerId !== e.pointerId) return;
    updateLookJoystickFromPoint(e.clientX, e.clientY, origin.cx, origin.cy);
  }

  function handleLookJoystickUp(e: React.PointerEvent<HTMLDivElement>) {
    e.stopPropagation();
    if (lookJoyOriginRef.current && lookJoyOriginRef.current.pointerId === e.pointerId) {
      lookJoyOriginRef.current = null;
      setLookJoyKnob({ x: 0, y: 0 });
      controllerRef.current?.setVirtualLook(0, 0);
    }
  }

  function updateLookJoystickFromPoint(px: number, py: number, cx: number, cy: number) {
    const maxR = 34;
    let dx = px - cx;
    let dy = py - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    setLookJoyKnob({ x: dx, y: dy });
    controllerRef.current?.setVirtualLook(dx / maxR, -dy / maxR);
  }

  function handleSaveShelfLabel() {
    if (!shelfDialog) return;
    const text = labelTextInput.trim();
    if (!text) return;
    const resolvedX =
      labelAlign === "left"
        ? -1.02
        : labelAlign === "center"
          ? 0
          : labelAlign === "right"
            ? 1.02
            : shelfDialog.x;

    if (shelfDialog.editingLabelId) {
      const id = shelfDialog.editingLabelId;
      setRoom((prev) => ({
        ...prev,
        shelfLabels: prev.shelfLabels.map((l) =>
          l.id === id ? { ...l, text, style: labelStyleInput, x: resolvedX } : l,
        ),
      }));
      setRoomToast(`Texto da prateleira atualizado: “${text}”`);
    } else {
      const created: ShelfLabel = {
        id: createUid("lbl"),
        bookcase: shelfDialog.bookcase,
        shelf: shelfDialog.shelf,
        x: resolvedX,
        text,
        style: labelStyleInput,
      };
      setRoom((prev) => ({ ...prev, shelfLabels: [...prev.shelfLabels, created] }));
      setRoomToast(`Plaquinha “${text}” colocada na P${shelfDialog.shelf + 1}!`);
    }
    setShelfDialog(null);
  }

  function handleDeleteShelfLabel() {
    if (!shelfDialog?.editingLabelId) return;
    const id = shelfDialog.editingLabelId;
    setRoom((prev) => ({
      ...prev,
      shelfLabels: prev.shelfLabels.filter((l) => l.id !== id),
    }));
    setShelfDialog(null);
    setRoomToast("Plaquinha removida da prateleira.");
  }

  function handleSaveShelfDivider() {
    if (!shelfDialog) return;
    if (shelfDialog.editingDividerId) {
      const id = shelfDialog.editingDividerId;
      setRoom((prev) => ({
        ...prev,
        shelfDividers: prev.shelfDividers.map((d) =>
          d.id === id ? { ...d, style: dividerStyleInput } : d,
        ),
      }));
      setRoomToast("Estilo da divisória atualizado!");
    } else {
      const created: ShelfDivider = {
        id: createUid("div"),
        bookcase: shelfDialog.bookcase,
        shelf: shelfDialog.shelf,
        x: shelfDialog.x,
        style: dividerStyleInput,
      };
      setRoom((prev) => ({ ...prev, shelfDividers: [...prev.shelfDividers, created] }));
      setRoomToast("Divisória colocada! Arraste ela pra ajustar a largura.");
    }
    setShelfDialog(null);
  }

  function handleDeleteShelfDivider() {
    if (!shelfDialog?.editingDividerId) return;
    const id = shelfDialog.editingDividerId;
    setRoom((prev) => ({
      ...prev,
      shelfDividers: prev.shelfDividers.filter((d) => d.id !== id),
    }));
    setShelfDialog(null);
    setRoomToast("Divisória removida da prateleira.");
  }

  async function handleSearchPosterArt() {
    const q = posterQuery.trim();
    if (!q) {
      setPosterError("Digita o que você quer no pôster primeiro (ex.: Shadow of the Colossus, Tales of Symphonia…).");
      return;
    }
    setPosterSearching(true);
    setPosterError(null);
    setPosterResults([]);
    try {
      const out = await searchPosterImagesMany(q, "poster");
      setPosterResults(out.map((r) => ({ label: r.label, url: r.url })));
      if (out[0]?.url && !posterImageUrl.trim()) {
        setPosterImageUrl(out[0].url);
      }
      if (out.length === 0) {
        setPosterError("Não achei foto exata — você pode salvar assim mesmo pra IA gerar a arte estilizada, ou subir uma foto!");
      }
    } catch {
      setPosterError("Não consegui buscar agora. Você pode subir uma foto, colar link ou gerar com o título!");
    } finally {
      setPosterSearching(false);
    }
  }

  async function handlePosterFileUpload(file: File | null) {
    if (!file) return;
    try {
      const res = await fileToArtJpeg(file, 1440);
      setPosterImageUrl(res.previewUrl);
      setPosterError(null);
    } catch {
      setPosterError("Não consegui ler essa imagem.");
    }
  }

  async function handleSaveWallPoster() {
    if (!posterDialog) return;
    const title = posterQuery.trim() || "Pôster Gamer";
    let finalImg: string | null = posterImageUrl.trim() || null;
    setPosterSavingHd(true);
    try {
      if (finalImg) {
        // Trata e melhora a imagem selecionada em HD (upscale suave + filtro de nitidez!)
        finalImg = await enhanceImageToHD(finalImg, { targetMaxDim: 1440, sharpen: 0.52 });
      }
    } finally {
      setPosterSavingHd(false);
    }

    if (posterDialog.editingPosterId) {
      const id = posterDialog.editingPosterId;
      setRoom((prev) => ({
        ...prev,
        wallPosters: prev.wallPosters.map((p) =>
          p.id === id
            ? {
                ...p,
                title,
                imageUrl: finalImg,
                size: posterSize,
                framed: posterFramed,
                lit: posterLit,
                lightColor: posterLightColor,
              }
            : p,
        ),
      }));
      setRoomToast(`Pôster “${title}” tratado em HD e atualizado!`);
    } else {
      const created: WallPoster = {
        id: createUid("pst"),
        wall: posterDialog.wall,
        u: posterDialog.u,
        y: posterDialog.y,
        title,
        imageUrl: finalImg,
        size: posterSize,
        framed: posterFramed,
        lit: posterLit,
        lightColor: posterLightColor,
      };
      setRoom((prev) => ({ ...prev, wallPosters: [...prev.wallPosters, created] }));
      setRoomToast(`Pôster “${title}” tratado em HD e pendurado! Arraste ele na parede se quiser mover.`);
    }
    setPosterDialog(null);
  }

  async function handleSearchPcWallpaper() {
    const q = pcQuery.trim();
    if (!q) {
      setPcError("Digita o tema do papel de parede (ex.: Cyberpunk, Final Fantasy, Zelda…).");
      return;
    }
    setPcSearching(true);
    setPcError(null);
    setPcResults([]);
    try {
      const out = await searchPosterImagesMany(q, "wallpaper");
      setPcResults(out.map((r) => ({ label: r.label, url: r.url })));
      if (out[0]?.url && !pcDraftUrl.trim()) setPcDraftUrl(out[0].url);
      if (out.length === 0) {
        setPcError("Não achei wallpapers com esse termo. Cola um link ou sobe uma imagem do PC!");
      }
    } catch {
      setPcError("Não consegui buscar agora. Sobe uma foto ou cola um link direto.");
    } finally {
      setPcSearching(false);
    }
  }

  async function handlePcFileUpload(file: File | null) {
    if (!file) return;
    try {
      const res = await fileToArtJpeg(file, 1440);
      setPcDraftUrl(res.previewUrl);
      setPcError(null);
    } catch {
      setPcError("Não consegui ler essa imagem.");
    }
  }

  async function handleSavePcWallpaper() {
    let finalImg: string | null = pcDraftUrl.trim() || null;
    setPcSavingHd(true);
    try {
      if (finalImg) {
        finalImg = await enhanceImageToHD(finalImg, { targetMaxDim: 1440, sharpen: 0.45 });
      }
    } finally {
      setPcSavingHd(false);
    }
    setRoom((prev) => ({
      ...prev,
      pcWallpaperUrl: finalImg,
      pcGlowColor: pcDraftGlow,
      pcShowTaskbar: pcDraftTaskbar,
    }));
    setPcDialogOpen(false);
    setRoomToast("Papel de parede HD aplicado na tela do PC!");
  }

  async function handleSearchPosterGoogle() {
    const q = posterQuery.trim();
    if (!q) {
      setPosterError("Digita o que você quer procurar no Google primeiro!");
      return;
    }
    setPosterGoogleSearching(true);
    setPosterError(null);
    setPosterResults([]);
    try {
      const [googleRes, localRes] = await Promise.all([
        api.buscarImagensGoogle(q),
        searchPosterImagesMany(q, "poster").catch(() => []),
      ]);
      const seen = new Set<string>();
      const merged: Array<{ label: string; url: string }> = [];
      for (const r of [...googleRes.results, ...localRes]) {
        if (!r.url || seen.has(r.url)) continue;
        seen.add(r.url);
        merged.push({ label: r.label, url: r.url });
      }
      setPosterResults(merged.slice(0, 24));
      if (merged[0]?.url && !posterImageUrl.trim()) {
        setPosterImageUrl(merged[0].url);
      }
      if (merged.length === 0) {
        setPosterError(
          googleRes.message ||
            "Nenhuma foto retornou direto. Clica em 'Abrir Google Imagens' abaixo pra copiar o link da foto que quiser!",
        );
      }
    } catch {
      setPosterError("Erro ao buscar na web. Usa o botão 'Abrir Google Imagens' abaixo!");
    } finally {
      setPosterGoogleSearching(false);
    }
  }

  async function handleGeneratePosterAI() {
    const prompt = posterAiPrompt.trim() || posterQuery.trim();
    if (prompt.length < 3) {
      setPosterError(
        "Descreve o pôster que você quer criar (ex.: Naruto dirigindo um Skyline pulando de uma ponte)!",
      );
      return;
    }
    setPosterGeneratingAi(true);
    setPosterError(null);
    setPosterAiEngine(null);
    try {
      const out = await api.gerarPosterIA({
        prompt,
        style: posterAiStyle,
        aspect: posterSize === "wide" ? "landscape" : "portrait",
      });
      if (out.imageDataUrl) {
        const isNanoBanana = Boolean(out.model && out.model.includes("gemini"));
        const isPollinations = Boolean(out.model && out.model.startsWith("pollinations"));
        const cleanedUrl = isPollinations
          ? await enhanceImageToHD(out.imageDataUrl, {
              targetMaxDim: 1440,
              sharpen: 0.52,
              cropBottomRatio: 0.075,
            })
          : out.imageDataUrl;
        setPosterImageUrl(cleanedUrl);
        setPosterAiEngine(isNanoBanana ? "nano-banana" : "free");
        if (!posterQuery.trim()) setPosterQuery(prompt.slice(0, 50));
        setRoomToast(
          isNanoBanana
            ? "Pôster exclusivo criado com Nano Banana (Gemini) em HD! Clica em Pendurar."
            : "Pôster criado em HD (sem marca d'água)! Clica em Pendurar na parede.",
        );
      } else {
        setPosterError(
          out.message ||
            "A IA não conseguiu gerar a imagem agora. Tenta novamente ou usa 'Procurar no Google'!",
        );
      }
    } catch {
      setPosterError("Não consegui gerar o pôster pela IA agora. Tenta novamente!");
    } finally {
      setPosterGeneratingAi(false);
    }
  }

  async function handleSearchFigureImages() {
    const q = figurePrompt.trim();
    if (q.length < 2) {
      setFigureError("Digita o nome do personagem ou objeto que você quer procurar (ex.: Agumon, Cloud Strife, Kratos, Pikachu...).");
      return;
    }
    setFigureSearching(true);
    setFigureError(null);
    setFigureWebResults([]);
    try {
      const [mascotRes, googleRes] = await Promise.all([
        api.buscarImagensMascote({ query: q }).catch(() => ({ results: [], subjectName: null, message: null })),
        api.buscarImagensGoogle(q, true).catch(() => ({ results: [], message: null })),
      ]);
      const seen = new Set<string>();
      const merged: Array<{ label: string; url: string }> = [];
      for (const r of [...mascotRes.results, ...googleRes.results]) {
        const u = r.url;
        if (!u || seen.has(u)) continue;
        seen.add(u);
        merged.push({ label: r.label, url: u });
      }
      setFigureWebResults(merged.slice(0, 18));
      if (!figurePlaqueInput.trim()) {
        setFigurePlaqueInput((mascotRes.subjectName || q).toUpperCase().slice(0, 18));
      }
      if (merged.length === 0) {
        setFigureError("Não achei fotos prontas agora. Você pode subir uma foto do PC/celular ou colar o link de uma imagem abaixo!");
      }
    } catch {
      setFigureError("Erro ao buscar imagens na internet. Sobe uma foto ou cola um link direto!");
    } finally {
      setFigureSearching(false);
    }
  }

  async function handlePickFigureWebImage(url: string) {
    setFigureProcessingImg(true);
    setFigureError(null);
    try {
      const hdCutout = await urlToHdFigureCutout(url, api.baixarImagemExterna);
      setFigureCutoutUrl(hdCutout);
      setFigureLinkInput("");
    } catch {
      // Fallback: usa a URL direta se CORS/proxy falhar (o motor 3D ainda amplia e aplica nitidez HD ao montar!)
      setFigureCutoutUrl(url);
    } finally {
      setFigureProcessingImg(false);
    }
  }

  async function handleFigureRefUpload(file: File | null) {
    if (!file) return;
    setFigureProcessingImg(true);
    setFigureError(null);
    try {
      const hdCutout = await fileToHdFigureCutout(file);
      setFigureCutoutUrl(hdCutout);
      if (!figurePrompt.trim()) {
        const cleanName = file.name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ").trim();
        if (cleanName) {
          setFigurePrompt(cleanName.slice(0, 40));
          if (!figurePlaqueInput.trim()) setFigurePlaqueInput(cleanName.toUpperCase().slice(0, 18));
        }
      }
    } catch {
      setFigureError("Não consegui ler essa imagem.");
    } finally {
      setFigureProcessingImg(false);
    }
  }

  async function handleFigureUrlImport() {
    const url = figureLinkInput.trim();
    if (!url) return;
    await handlePickFigureWebImage(url);
  }

  function handleConfirmCreateFigure() {
    if (!figureCutoutUrl) {
      setFigureError("Primeiro escolhe uma foto da busca na internet, envia do PC/celular ou cola um link!");
      return;
    }
    const name = figurePrompt.trim() || "Action Figure";
    const plaqueText = (figurePlaqueInput.trim() || name).toUpperCase().slice(0, 18);
    const createdBase: Omit<ActionFigureItem, "x" | "y" | "z" | "rotY"> = {
      id: createUid("fig"),
      name: name.slice(0, 48),
      plaqueText,
      preset: "custom",
      imageUrl: figureCutoutUrl,
      baseColor: "#141720",
      accentColor: figureAccentColor,
      scale: 1.0,
    };
    setFigureDialog(null);
    setFigurePrompt("");
    setFigurePlaqueInput("");
    setFigureLinkInput("");
    setFigureCutoutUrl(null);
    setFigureWebResults([]);
    setPendingFigure({ mode: "new", figure: createdBase });
    setRoomToast(
      `Action Figure 3D “${createdBase.name}” pronto! Clique na mesa do PC, prateleira, criado-mudo ou topo da estante pra colocar!`,
    );
  }

  function handleUpdateBookcase(
    bookcaseId: number,
    patch: Partial<Pick<BookcaseUnit, "width" | "shelfCount" | "style" | "rotY">>,
  ) {
    const curr = room.bookcases.find((b) => b.id === bookcaseId);
    if (!curr) return;
    const nextBc: BookcaseUnit = {
      ...curr,
      ...patch,
      width: Math.max(MIN_BOOKCASE_W, Math.min(MAX_BOOKCASE_W, patch.width ?? curr.width)),
      shelfCount: Math.max(
        MIN_SHELF_COUNT,
        Math.min(MAX_SHELF_COUNT, patch.shelfCount ?? curr.shelfCount),
      ),
    };
    if (patch.width != null || patch.rotY != null) {
      const check = checkBookcaseCollision(nextBc, room.bookcases, room.furniture);
      if (check.blocked) {
        setRoomToast(`Não dá pra esticar/girar mais aqui: ${check.reason ?? "encostando em outro móvel"}!`);
        return;
      }
    }
    setRoom((prev) => ({
      ...prev,
      bookcases: prev.bookcases.map((b) => (b.id === bookcaseId ? nextBc : b)),
      shelfCount: bookcaseId === prev.bookcases[0]?.id ? nextBc.shelfCount : prev.shelfCount,
      placements: prev.placements.map((p) =>
        (p.bookcase ?? 0) === bookcaseId && p.shelf >= nextBc.shelfCount
          ? { ...p, shelf: nextBc.shelfCount - 1 }
          : p,
      ),
    }));
  }

  function handleStartNewBookcasePlacement(
    style: BookcaseStyleKey = newBcStyle,
    width: number = newBcWidth,
    shelfCount: number = newBcShelves,
  ) {
    if (room.bookcases.length >= MAX_BOOKCASE_COUNT) {
      setRoomToast(`Limite de ${MAX_BOOKCASE_COUNT} estantes no quarto atingido!`);
      return;
    }
    setShelfDialog(null);
    setPosterDialog(null);
    setFigureDialog(null);
    setPendingNew(null);
    setPendingFigure(null);
    setPlacingBookcase({
      mode: "new",
      width,
      shelfCount,
      style,
      rotY: 0,
    });
    setRoomToast(
      "Mire em qualquer ponto livre do chão (inclusive no meio do quarto!) e clique pra colocar a nova estante. Use Q/E pra girar!",
    );
  }

  function handleStartMoveBookcase(bookcaseId: number) {
    const bc = room.bookcases.find((b) => b.id === bookcaseId);
    if (!bc) return;
    setShelfDialog(null);
    setPlacingBookcase({
      mode: "move",
      movingId: bc.id,
      width: bc.width,
      shelfCount: bc.shelfCount,
      style: bc.style,
      rotY: bc.rotY,
    });
    setRoomToast("Clique no novo lugar no chão (pode ser no meio do quarto!). Use Q/E pra girar!");
  }

  function handleRemoveBookcaseById(bookcaseId: number) {
    if (room.bookcases.length <= MIN_BOOKCASE_COUNT) {
      setRoomToast("O quarto precisa ter pelo menos 1 estante!");
      return;
    }
    const hasGames = room.placements.some((p) => (p.bookcase ?? 0) === bookcaseId);
    if (hasGames) {
      setRoomToast("Mova os jogos dessa estante antes de removê-la!");
      return;
    }
    setRoom((prev) => {
      const nextList = prev.bookcases.filter((b) => b.id !== bookcaseId);
      return {
        ...prev,
        bookcases: nextList,
        bookcaseCount: nextList.length,
        shelfLabels: prev.shelfLabels.filter((l) => l.bookcase !== bookcaseId),
        shelfDividers: prev.shelfDividers.filter((d) => d.bookcase !== bookcaseId),
      };
    });
    setShelfDialog(null);
    setActiveBookcase(room.bookcases[0]?.id ?? 0);
    setRoomToast("Estante removida do quarto.");
  }

  function handleDeleteWallPoster() {
    if (!posterDialog?.editingPosterId) return;
    const id = posterDialog.editingPosterId;
    setRoom((prev) => ({
      ...prev,
      wallPosters: prev.wallPosters.filter((p) => p.id !== id),
    }));
    setPosterDialog(null);
    setRoomToast("Pôster removido da parede.");
  }

  // Sincroniza modo posicionando novo jogo
  useEffect(() => {
    controllerRef.current?.setModes({
      placingNew: Boolean(pendingNew),
    });
  }, [pendingNew]);

  // Sincroniza modo "Na mão em primeira pessoa"
  useEffect(() => {
    controllerRef.current?.setInspection(inspectingUid);
  }, [inspectingUid]);

  function handleFocusShelf(target: "all" | number, bcOverride?: number) {
    const bc = bcOverride ?? activeBookcase;
    setActiveBookcase(bc);
    setActiveFocus(target);
    controllerRef.current?.focusShelf(target, bc);
  }

  function handleChangeShelfCount(delta: number) {
    const currBc =
      room.bookcases.find((b) => b.id === activeBookcase) ?? room.bookcases[0];
    if (!currBc) return;
    const next = Math.max(MIN_SHELF_COUNT, Math.min(MAX_SHELF_COUNT, currBc.shelfCount + delta));
    if (next === currBc.shelfCount) return;
    handleUpdateBookcase(currBc.id, { shelfCount: next });
    if (typeof activeFocus === "number" && activeFocus >= next) {
      setActiveFocus("all");
    }
    setRoomToast(
      delta > 0
        ? `Prateleira P${next} adicionada na ${getBookcaseLabel(currBc.id, room.bookcases)}!`
        : `${getBookcaseLabel(currBc.id, room.bookcases)} ajustada para ${next} prateleiras.`,
    );
  }

  function handleChangeBookcaseCount(delta: number) {
    if (delta > 0) {
      handleStartNewBookcasePlacement();
      return;
    }
    const lastBc = room.bookcases[room.bookcases.length - 1];
    if (lastBc) handleRemoveBookcaseById(lastBc.id);
  }

  function handleToggleHandCase() {
    const next = !handCaseOpen;
    setHandCaseOpen(next);
    if (!next) setHandMediaPulled(false);
    controllerRef.current?.setHandCaseOpen(next);
  }

  function handleToggleHandMedia(discIndex = 0) {
    const alreadySame = handMediaPulled && handPulledDiscIndex === discIndex;
    const next = !alreadySame;
    if (next && !handCaseOpen) setHandCaseOpen(true);
    setHandMediaPulled(next);
    setHandPulledDiscIndex(discIndex);
    controllerRef.current?.setHandMediaPulled(next, discIndex);
  }

  function handleSetInspectedDiscCount(nextCount: number) {
    if (!inspectingItem) return;
    const key = discCacheKey(inspectingItem.title, inspectingItem.spec.key);
    const curr = discIntelMap[key];
    const updated: DiscIntel = {
      discCount: nextCount,
      discLabels: Array.from({ length: nextCount }, (_, i) =>
        nextCount > 1 ? `Disc ${i + 1} of ${nextCount}` : inspectingItem.spec.key === "ps1" ? "COMPACT DISC" : "DVD-ROM",
      ),
      discArtUrls: curr?.discArtUrls ?? inspectingItem.discArtUrls,
      summary: curr?.summary ?? null,
      source: "manual",
      note: `Definido manualmente como ${nextCount} ${nextCount === 1 ? "disco" : "discos"}.`,
    };
    saveDiscIntelEntry(key, updated);
    setDiscIntelMap((prev) => ({ ...prev, [key]: updated }));
    if (inspectingItem.placement.source === "wishlist" && inspectingItem.placement.wishlistId) {
      const wid = inspectingItem.placement.wishlistId;
      setRoom((prev) => ({
        ...prev,
        wishlist: prev.wishlist.map((w) =>
          w.id === wid ? { ...w, discCount: nextCount, discLabels: updated.discLabels } : w,
        ),
      }));
    }
    setRoomToast(
      `Caixinha atualizada para ${nextCount} ${nextCount === 1 ? "disco" : "discos"}!`,
    );
  }

  function handleStartLiveTour() {
    handleCloseInspection();
    setInspectingFigureId(null);
    setReadingBook(false);
    setShelfDialog(null);
    setPosterDialog(null);
    setFigureDialog(null);
    setFurnitureDialog(null);
    setPcDialogOpen(false);
    setDrawerOpen(false);
    setPlacingBookcase(null);
    setPlacingFurniture(null);
    setPendingNew(null);
    setPendingFigure(null);
    setTourStep(0);
  }

  function handleBookPageTurn(dir: 1 | -1) {
    setBookSpread((curr) => {
      const next = Math.max(0, Math.min(GUIDE_BOOK_SPREAD_COUNT - 1, curr + dir));
      if (next !== curr) {
        controllerRef.current?.setGuideBookSpread(next, dir);
      }
      return next;
    });
  }

  function handleRotateFurnitureQuick(fid: MovableFurnitureId, deltaRad: number) {
    const curr = room.furniture[fid];
    const spec = FURNITURE_SPECS[fid];
    const nextRot = curr.rotY + deltaRad;
    const check = checkRoomItemCollision(
      {
        kind: "furniture",
        furnitureId: fid,
        x: curr.x,
        z: curr.z,
        rotY: nextRot,
        hw: spec.hw,
        hd: spec.hd,
      },
      room.bookcases,
      room.furniture,
    );
    if (check.blocked) {
      setRoomToast(`Não coube girar aqui (${check.reason ?? "encostou"}). Use “Mover pelo quarto” pra girar num espaço livre!`);
      return;
    }
    setRoom((prev) => {
      const oldPos = prev.furniture[fid];
      let nextFigures = prev.actionFigures;
      if (fid === "desk" || fid === "nightstand") {
        const surfaceY = fid === "desk" ? 0.725 : 0.48;
        const cosOld = Math.cos(-oldPos.rotY);
        const sinOld = Math.sin(-oldPos.rotY);
        const cosNew = Math.cos(nextRot);
        const sinNew = Math.sin(nextRot);
        nextFigures = prev.actionFigures.map((fig) => {
          if (Math.abs(fig.y - surfaceY) > 0.14) return fig;
          const rx = fig.x - oldPos.x;
          const rz = fig.z - oldPos.z;
          const lx = rx * cosOld - rz * sinOld;
          const lz = rx * sinOld + rz * cosOld;
          if (Math.abs(lx) <= spec.hw + 0.12 && Math.abs(lz) <= spec.hd + 0.12) {
            return {
              ...fig,
              x: oldPos.x + (lx * cosNew + lz * sinNew),
              z: oldPos.z + (-lx * sinNew + lz * cosNew),
              rotY: fig.rotY + deltaRad,
            };
          }
          return fig;
        });
      }
      return {
        ...prev,
        furniture: {
          ...prev.furniture,
          [fid]: { ...oldPos, rotY: nextRot },
        },
        actionFigures: nextFigures,
      };
    });
    setRoomToast(`${spec.label} girado(a)!`);
  }

  function handleResetFurniturePosition(fid: MovableFurnitureId) {
    const def = createDefaultFurnitureLayout()[fid];
    const spec = FURNITURE_SPECS[fid];
    const check = checkRoomItemCollision(
      {
        kind: "furniture",
        furnitureId: fid,
        x: def.x,
        z: def.z,
        rotY: def.rotY,
        hw: spec.hw,
        hd: spec.hd,
      },
      room.bookcases,
      room.furniture,
    );
    if (check.blocked) {
      setRoomToast(`O lugar original está ocupado (${check.reason ?? "outro móvel"}). Afaste antes!`);
      return;
    }
    setRoom((prev) => {
      const oldPos = prev.furniture[fid];
      let nextFigures = prev.actionFigures;
      if (fid === "desk" || fid === "nightstand") {
        const surfaceY = fid === "desk" ? 0.725 : 0.48;
        const cosOld = Math.cos(-oldPos.rotY);
        const sinOld = Math.sin(-oldPos.rotY);
        const dRot = def.rotY - oldPos.rotY;
        const cosNew = Math.cos(def.rotY);
        const sinNew = Math.sin(def.rotY);
        nextFigures = prev.actionFigures.map((fig) => {
          if (Math.abs(fig.y - surfaceY) > 0.14) return fig;
          const rx = fig.x - oldPos.x;
          const rz = fig.z - oldPos.z;
          const lx = rx * cosOld - rz * sinOld;
          const lz = rx * sinOld + rz * cosOld;
          if (Math.abs(lx) <= spec.hw + 0.12 && Math.abs(lz) <= spec.hd + 0.12) {
            return {
              ...fig,
              x: def.x + (lx * cosNew + lz * sinNew),
              z: def.z + (-lx * sinNew + lz * cosNew),
              rotY: fig.rotY + dRot,
            };
          }
          return fig;
        });
      }
      return {
        ...prev,
        furniture: { ...prev.furniture, [fid]: { ...def } },
        actionFigures: nextFigures,
      };
    });
    setFurnitureDialog(null);
    setRoomToast(`${spec.label} voltou pro lugar original!`);
  }

  function handleCloseInspection() {
    setHandCaseOpen(false);
    setHandMediaPulled(false);
    setInspectingUid(null);
  }

  function applyPosePresetToInspected(preset: ShelfPosePreset) {
    if (!inspectingUid) return;
    const tf = presetToTransform(preset);
    const safe = controllerRef.current?.resolvePoseForUid(
      inspectingUid,
      tf.rotY,
      tf.flat,
    );
    setRoom((prev) => ({
      ...prev,
      placements: prev.placements.map((p) =>
        p.uid === inspectingUid
          ? {
              ...p,
              rotY: tf.rotY,
              flat: tf.flat,
              x: safe ? safe.x : p.x,
              z: safe ? safe.z : p.z,
              stackLevel: safe ? safe.stackLevel : tf.flat ? p.stackLevel : 0,
            }
          : p,
      ),
    }));
    setRoomToast(`Pose na estante definida: ${POSE_LABELS[preset]}`);
  }

  function nudgeInspectedAngle(deltaRad: number) {
    if (!inspectingUid) return;
    const curr = room.placements.find((p) => p.uid === inspectingUid);
    if (!curr) return;
    const nextRot = curr.rotY + deltaRad;
    const safe = controllerRef.current?.resolvePoseForUid(
      inspectingUid,
      nextRot,
      curr.flat,
    );
    setRoom((prev) => ({
      ...prev,
      placements: prev.placements.map((p) =>
        p.uid === inspectingUid
          ? {
              ...p,
              rotY: nextRot,
              x: safe ? safe.x : p.x,
              z: safe ? safe.z : p.z,
            }
          : p,
      ),
    }));
  }

  function removeInspectedFromShelf() {
    if (!inspectingUid) return;
    const uid = inspectingUid;
    handleCloseInspection();
    setRoom((prev) => ({
      ...prev,
      placements: prev.placements.filter((p) => p.uid !== uid),
    }));
    setRoomToast("Caixinha retirada da estante (continua salva na coleção).");
  }

  async function handleSearchWishCover() {
    const title = wishTitle.trim();
    if (!title) {
      setWishError("Digita o nome do jogo primeiro.");
      return;
    }
    const platform = wishPlatform.trim() || null;
    const detected = detectBoxFormat(platform);
    const boxFormat: BoxFormatKey = wishFormat === "auto" ? detected.key : wishFormat;

    setWishSearching(true);
    setWishError(null);
    setWishResults([]);
    setWishBackResults([]);
    setWishDiscResults([]);
    setWishDiscNote(null);

    try {
      const [clientArt, serverArt, webBacks, discIntel] = await Promise.all([
        searchArtClient({ title, platform, releaseYear: null }),
        api
          .buscarArteJogo({
            title,
            platform,
            releaseYear: null,
            genre: null,
            developer: null,
          })
          .catch(() => null),
        searchBackCoverImages({ title, platform }),
        researchGameDiscIntel({
          title,
          platform,
          format: boxFormat,
          searchDiscArt: true,
        }),
      ]);

      // 1. Capas frontais (junta servidor + cliente sem duplicatas)
      const seenFront = new Set<string>();
      const frontList: Array<{ label: string; url: string }> = [];
      for (const r of [...(serverArt?.results ?? []), ...clientArt.results]) {
        if (!r.frontUrl || seenFront.has(r.frontUrl)) continue;
        seenFront.add(r.frontUrl);
        frontList.push({ label: r.label, url: r.frontUrl });
      }
      setWishResults(frontList.slice(0, 6));
      const pickedFront = wishCoverUrl.trim() || frontList[0]?.url || "";
      if (!wishCoverUrl.trim() && frontList[0]?.url) {
        setWishCoverUrl(frontList[0].url);
      }

      // 2. Contracapas reais (servidor + catálogo + busca web)
      const seenBack = new Set<string>();
      const backList: Array<{ label: string; url: string }> = [];
      for (const b of [
        ...(serverArt?.backCovers ?? []),
        ...clientArt.backCovers,
        ...webBacks,
      ]) {
        if (!b.url || seenBack.has(b.url)) continue;
        seenBack.add(b.url);
        backList.push({ label: b.label, url: b.url });
      }
      setWishBackResults(backList.slice(0, 6));

      // 3. Inteligência de discos (1 CD fino vs 2-4 CDs caixa dupla no PS1; 1 vs 2 DVDs no PS2!)
      setWishDetectedDiscCount(discIntel.discCount);
      setWishDiscLabels(discIntel.discLabels ?? []);
      setWishDiscNote(discIntel.note);
      setWishSummary(discIntel.summary ?? null);
      const discList = (discIntel.discArtUrls ?? []).map((url, idx) => ({
        label: `Arte do disco ${idx + 1}`,
        url,
      }));
      setWishDiscResults(discList);
      if (!wishDiscArtUrl.trim() && discList[0]?.url) {
        setWishDiscArtUrl(discList[0].url);
      }

      // 4. Se achou contracapa real, seleciona; senão a IA gera uma contracapa oficial automaticamente!
      if (!wishBackCoverUrl.trim()) {
        if (backList[0]?.url) {
          setWishBackCoverUrl(backList[0].url);
          setWishBackIsAi(false);
        } else {
          const generatedBack = await generateRetailBackCoverDataUrl({
            title,
            platform,
            format: boxFormat,
            frontCoverUrl: pickedFront || null,
            summary: discIntel.summary,
            discCount: wishDiscCount === "auto" ? discIntel.discCount : wishDiscCount,
          });
          setWishBackCoverUrl(generatedBack);
          setWishBackIsAi(true);
        }
      }

      if (frontList.length === 0) {
        setWishError("Não achei capa automática. Cola um link ou sobe uma foto do PC!");
      }
    } catch {
      setWishError("Não consegui buscar tudo agora. Cola um link ou envia fotos do dispositivo.");
    } finally {
      setWishSearching(false);
    }
  }

  async function handleGenerateAiBackCover() {
    const title = wishTitle.trim();
    if (!title) {
      setWishError("Digita o nome do jogo antes de gerar a contracapa.");
      return;
    }
    setWishGeneratingBack(true);
    try {
      const platform = wishPlatform.trim() || null;
      const detected = detectBoxFormat(platform);
      const boxFormat: BoxFormatKey = wishFormat === "auto" ? detected.key : wishFormat;
      const finalDiscs = wishDiscCount === "auto" ? wishDetectedDiscCount : wishDiscCount;
      const dataUrl = await generateRetailBackCoverDataUrl({
        title,
        platform,
        format: boxFormat,
        frontCoverUrl: wishCoverUrl.trim() || null,
        summary: wishSummary,
        discCount: finalDiscs,
      });
      setWishBackCoverUrl(dataUrl);
      setWishBackIsAi(true);
      setWishError(null);
    } finally {
      setWishGeneratingBack(false);
    }
  }

  async function handleCreateWishlistGame() {
    const title = wishTitle.trim();
    if (!title) {
      setWishError("Coloca o nome do jogo que você quer zerar.");
      return;
    }
    setWishError(null);
    const platform = wishPlatform.trim();
    const detected = detectBoxFormat(platform || null);
    const boxFormat: BoxFormatKey = wishFormat === "auto" ? detected.key : wishFormat;

    // Resolve quantidade de discos (manual ou pesquisada pela IA / catálogo)
    let resolvedDiscCount =
      wishDiscCount === "auto"
        ? matchKnownDiscCount(title, boxFormat)?.discCount ?? wishDetectedDiscCount
        : wishDiscCount;
    let resolvedDiscLabels = wishDiscLabels;
    if (wishDiscCount === "auto" && !wishDiscNote && (boxFormat === "ps1" || boxFormat === "ps2")) {
      const intel = await researchGameDiscIntel({
        title,
        platform: platform || null,
        format: boxFormat,
        searchDiscArt: false,
      });
      resolvedDiscCount = intel.discCount;
      if (intel.discLabels?.length) resolvedDiscLabels = intel.discLabels;
    }

    const toLocalDataUrl = async (url: string | null, maxDim = 640): Promise<string | null> => {
      if (!url) return null;
      const clean = url.trim();
      if (!clean) return null;
      if (clean.startsWith("data:")) return clean;
      if (!isPublicHttpUrl(clean)) return clean;
      try {
        const b64 = await downloadArtImage(clean, maxDim);
        return `data:image/jpeg;base64,${b64}`;
      } catch {
        const viaProxy = await importLabelFromUrl(clean);
        return viaProxy ?? clean;
      }
    };

    const finalCover = await toLocalDataUrl(wishCoverUrl, 680);
    let finalBack = await toLocalDataUrl(wishBackCoverUrl, 680);
    if (!finalBack) {
      // Nunca deixa a contracapa vazia: cria uma contracapa realista pela IA!
      finalBack = await generateRetailBackCoverDataUrl({
        title,
        platform: platform || null,
        format: boxFormat,
        frontCoverUrl: finalCover,
        summary: wishSummary,
        discCount: resolvedDiscCount,
      });
    }

    const finalDiscArt = await toLocalDataUrl(wishDiscArtUrl, 512);
    const discArtUrls = finalDiscArt ? [finalDiscArt] : undefined;

    const created: WishlistGame = {
      id: createUid("wish"),
      title,
      platform,
      boxFormat,
      coverUrl: finalCover,
      backCoverUrl: finalBack,
      discCount: resolvedDiscCount,
      discLabels: resolvedDiscLabels.length ? resolvedDiscLabels : undefined,
      discArtUrls,
      notes: "",
      createdAt: new Date().toISOString(),
    };
    setRoom((prev) => ({ ...prev, wishlist: [created, ...prev.wishlist] }));
    setWishTitle("");
    setWishPlatform("");
    setWishFormat("auto");
    setWishCoverUrl("");
    setWishBackCoverUrl("");
    setWishBackIsAi(false);
    setWishDiscCount("auto");
    setWishDetectedDiscCount(1);
    setWishDiscLabels([]);
    setWishDiscArtUrl("");
    setWishDiscNote(null);
    setWishSummary(null);
    setWishResults([]);
    setWishBackResults([]);
    setWishDiscResults([]);
    setDrawerOpen(false);
    setPendingNew({
      source: "wishlist",
      wishlistId: created.id,
      title: created.title,
      preset: "angled",
    });
    setRoomToast(
      `Clica em qualquer ponto da madeira pra colocar “${created.title}”${resolvedDiscCount > 1 ? ` (${resolvedDiscCount} discos)` : ""}!`,
    );
  }

  async function handleWishFileUpload(file: File | null, target: "front" | "back" | "disc" = "front") {
    if (!file) return;
    try {
      const res = await fileToArtJpeg(file, target === "disc" ? 512 : 680);
      if (target === "back") {
        setWishBackCoverUrl(res.previewUrl);
        setWishBackIsAi(false);
      } else if (target === "disc") {
        setWishDiscArtUrl(res.previewUrl);
      } else {
        setWishCoverUrl(res.previewUrl);
      }
      setWishError(null);
    } catch {
      setWishError("Não consegui ler essa imagem.");
    }
  }

  function deleteWishlistGame(id: string) {
    setRoom((prev) => ({
      ...prev,
      wishlist: prev.wishlist.filter((w) => w.id !== id),
      placements: prev.placements.filter((p) => p.wishlistId !== id),
    }));
  }

  const placedCollectionMap = useMemo(() => {
    const m = new Map<number, number>();
    for (const p of room.placements) {
      if (p.source === "collection" && p.gameId != null) m.set(p.gameId, p.shelf);
    }
    return m;
  }, [room.placements]);

  const placedWishlistMap = useMemo(() => {
    const m = new Map<string, number>();
    for (const p of room.placements) {
      if (p.source === "wishlist" && p.wishlistId) m.set(p.wishlistId, p.shelf);
    }
    return m;
  }, [room.placements]);

  const filteredCollection = useMemo(() => {
    const q = drawerQuery.trim().toLowerCase();
    return games.filter(
      (g) => !q || `${g.title} ${g.platform ?? ""} ${g.genre ?? ""}`.toLowerCase().includes(q),
    );
  }, [games, drawerQuery]);

  const filteredWishlist = useMemo(() => {
    const q = drawerQuery.trim().toLowerCase();
    return room.wishlist.filter(
      (w) => !q || `${w.title} ${w.platform}`.toLowerCase().includes(q),
    );
  }, [room.wishlist, drawerQuery]);

  const inspectingMediaInfo = inspectingItem
    ? physicalMediaInfo(inspectingItem.spec.key)
    : null;
  const inspectingMediaVerb =
    inspectingMediaInfo?.kind === "disc" || inspectingMediaInfo?.kind === "umd"
      ? "disco"
      : inspectingMediaInfo?.kind === "card"
        ? "cartão"
        : "cartucho";

  const activeBookcaseObj = useMemo(
    () => room.bookcases.find((b) => b.id === activeBookcase) ?? room.bookcases[0]!,
    [room.bookcases, activeBookcase],
  );
  const selectedFigure = useMemo(
    () =>
      figureDialog?.editingFigureId
        ? room.actionFigures.find((f) => f.id === figureDialog.editingFigureId) ?? null
        : null,
    [room.actionFigures, figureDialog],
  );
  const inspectingFigure = useMemo(
    () =>
      inspectingFigureId
        ? room.actionFigures.find((f) => f.id === inspectingFigureId) ?? null
        : null,
    [room.actionFigures, inspectingFigureId],
  );
  const shelfDialogBookcase = useMemo(
    () =>
      shelfDialog
        ? room.bookcases.find((b) => b.id === shelfDialog.bookcase) ?? room.bookcases[0]!
        : null,
    [room.bookcases, shelfDialog],
  );

  return (
    <div className="pt-3">
      {/* Cabeçalho */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-[family-name:var(--font-display)] flex items-center gap-2 text-2xl font-extrabold">
              <BookOpen size={24} style={{ color: ledSpec.color }} /> Meu Quarto 3D
            </h2>
            {cloudSyncStatus === "synced" ? (
              <span
                title="Seu Quarto 3D está salvo na sua conta e abre igual em qualquer dispositivo ou navegador"
                className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-bold text-emerald-300 ring-1 ring-emerald-400/35"
              >
                <Cloud size={12} /> Salvo na conta
              </span>
            ) : cloudSyncStatus === "saving" || cloudSyncStatus === "loading" ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-sky-500/15 px-2.5 py-0.5 text-[11px] font-bold text-sky-300 ring-1 ring-sky-400/35">
                <Cloud size={12} className="animate-pulse" />
                {cloudSyncStatus === "loading" ? "Carregando quarto..." : "Salvando na conta..."}
              </span>
            ) : (
              <button
                type="button"
                onClick={() => void syncRoomToCloudNow()}
                className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-bold text-amber-300 ring-1 ring-amber-400/40 hover:bg-amber-500/25"
              >
                <CloudOff size={12} /> Tentar sincronizar
              </button>
            )}
          </div>
          <p className="mt-0.5 text-sm text-[var(--dim)]">
            Estantes livres (com estilos e posicionamento até no meio do quarto), pôsteres por IA/Google (até atrás da porta!) e Action Figures 3D.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              handleCloseInspection();
              setPendingNew(null);
              window.localStorage.removeItem("mjz.room3d.boxroom.v3");
              setRoom((prev) => {
                const fresh = loadRoomState(games);
                return {
                  ...fresh,
                  wishlist: prev.wishlist,
                  led: prev.led,
                  ledOn: prev.ledOn,
                  bookcases: prev.bookcases,
                  bookcaseCount: prev.bookcases.length,
                  shelfCount: prev.bookcases[0]?.shelfCount ?? prev.shelfCount,
                  shelfLabels: prev.shelfLabels,
                  shelfDividers: prev.shelfDividers,
                  wallPosters: prev.wallPosters,
                  actionFigures: prev.actionFigures,
                  roomBrightness: prev.roomBrightness,
                  ledBrightness: prev.ledBrightness,
                  pcWallpaperUrl: prev.pcWallpaperUrl,
                  pcGlowColor: prev.pcGlowColor,
                  pcShowTaskbar: prev.pcShowTaskbar,
                  mobileQuality: prev.mobileQuality,
                };
              });
              setRoomToast("Estante reorganizada sem sobreposições!");
            }}
            className="inline-flex items-center gap-1.5 rounded-full bg-[var(--surface)] px-3 py-2 text-xs font-extrabold text-[var(--text)] ring-1 ring-[var(--border)] transition hover:ring-[var(--accent)]"
          >
            <Layers size={14} /> Reorganizar
          </button>

          <button
            type="button"
            onClick={() => {
              handleCloseInspection();
              setFigureError(null);
              setFigureDialog({ tab: "create" });
            }}
            className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 px-3 py-2 text-xs font-extrabold text-amber-300 ring-1 ring-amber-400/40 transition hover:bg-amber-500/25"
          >
            <Sparkles size={14} /> + Action Figure 3D
          </button>

          <button
            type="button"
            onClick={handleStartLiveTour}
            className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-3 py-2 text-xs font-extrabold text-emerald-300 ring-1 ring-emerald-400/40 transition hover:bg-emerald-500/25"
          >
            <HelpCircle size={14} /> Tutorial Guiado
          </button>

          <button
            type="button"
            onClick={() => void handleToggleFullscreen()}
            className="inline-flex items-center gap-1.5 rounded-full bg-[var(--surface)] px-3 py-2 text-xs font-extrabold text-[var(--text)] ring-1 ring-[var(--border)] transition hover:ring-[var(--accent)]"
          >
            {isFullscreen ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
            {isFullscreen ? "Sair" : "Tela cheia"}
          </button>

          <button
            type="button"
            onClick={() => {
              handleCloseInspection();
              setDrawerTab("collection");
              setDrawerOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent)] px-3.5 py-2 text-xs font-extrabold text-[var(--on-accent)] shadow-md sm:text-sm"
          >
            <Plus size={15} /> Guardar jogo / Quero zerar
          </button>
        </div>
      </div>

      {/* Barra de iluminação LED + expansão de estantes/prateleiras + câmera livre */}
      <div className="mt-3 space-y-2 rounded-2xl bg-[var(--surface)] px-3.5 py-2.5 ring-1 ring-[var(--border)]/50">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setRoom((r) => ({ ...r, ledOn: !r.ledOn }))}
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold transition ${
                room.ledOn
                  ? "bg-white/12 text-[var(--text)] ring-1 ring-white/25"
                  : "bg-[var(--surface-2)] text-[var(--dim)]"
              }`}
            >
              <Lightbulb size={14} style={{ color: room.ledOn ? ledSpec.color : undefined }} />
              LED {room.ledOn ? "ligado" : "desligado"}
            </button>
            <div className="flex items-center gap-1.5">
              {ROOM_LEDS.map((led) => (
                <button
                  key={led.key}
                  type="button"
                  title={`LED: ${led.label}`}
                  aria-label={`LED ${led.label}`}
                  onClick={() =>
                    setRoom((r) => ({ ...r, led: led.key as RoomLedKey, ledOn: true }))
                  }
                  className={`h-5 w-5 rounded-full transition ${
                    room.led === led.key && room.ledOn
                      ? "scale-115 ring-2 ring-white ring-offset-2 ring-offset-[var(--surface)]"
                      : "opacity-70 hover:opacity-100"
                  }`}
                  style={{
                    backgroundColor: led.color,
                    boxShadow:
                      room.led === led.key && room.ledOn ? `0 0 10px ${led.color}` : undefined,
                  }}
                />
              ))}
            </div>
          </div>

          {/* Regulagem de iluminação do quarto + intensidade do LED */}
          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex items-center gap-1.5 rounded-full bg-[var(--surface-2)] px-2.5 py-1 text-[11px] font-bold text-[var(--text)]">
              <Sun size={13} className="text-[#ffd166]" />
              <span className="text-[var(--dim)]">Luz quarto:</span>
              <input
                type="range"
                min={0}
                max={100}
                value={room.roomBrightness}
                onChange={(e) =>
                  setRoom((r) => ({ ...r, roomBrightness: Number(e.target.value) }))
                }
                className="h-1.5 w-20 cursor-pointer accent-[#ffb627]"
              />
              <span className="min-w-[2.1rem] text-right font-extrabold">
                {room.roomBrightness}%
              </span>
            </label>

            <label className="inline-flex items-center gap-1.5 rounded-full bg-[var(--surface-2)] px-2.5 py-1 text-[11px] font-bold text-[var(--text)]">
              <Lightbulb size={13} style={{ color: ledSpec.color }} />
              <span className="text-[var(--dim)]">Brilho LED:</span>
              <input
                type="range"
                min={0}
                max={100}
                value={room.ledBrightness}
                onChange={(e) =>
                  setRoom((r) => ({ ...r, ledBrightness: Number(e.target.value), ledOn: true }))
                }
                className="h-1.5 w-16 cursor-pointer accent-[#ffb627]"
              />
              <span className="min-w-[2.1rem] text-right font-extrabold">
                {room.ledBrightness}%
              </span>
            </label>

            {isTouchMobile && (
              <label className="inline-flex items-center gap-1.5 rounded-full bg-[var(--surface-2)] px-2.5 py-1 text-[11px] font-bold text-[var(--text)]">
                <span className="text-[var(--dim)]">Qualidade:</span>
                <select
                  value={room.mobileQuality}
                  onChange={(e) =>
                    setRoom((r) => ({
                      ...r,
                      mobileQuality: e.target.value as MobileQualityMode,
                    }))
                  }
                  className="bg-transparent text-[11px] font-extrabold text-[#ffd166] outline-none"
                >
                  <option value="auto" className="bg-[#15131f] text-white">
                    Auto ({liveMobileTier === "high" ? "Alto" : liveMobileTier === "low" ? "Leve" : "Médio"})
                  </option>
                  <option value="low" className="bg-[#15131f] text-white">
                    Leve
                  </option>
                  <option value="medium" className="bg-[#15131f] text-white">
                    Médio
                  </option>
                  <option value="high" className="bg-[#15131f] text-white">
                    Alto
                  </option>
                </select>
              </label>
            )}
          </div>

          {/* Expansão futura: adicionar/remover prateleiras e estantes no quarto! */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-1 rounded-full bg-[var(--surface-2)] px-2 py-1 text-xs font-bold text-[var(--text)]">
              <span className="px-1 text-[11px] text-[var(--dim)]">Prateleiras:</span>
              <button
                type="button"
                title="Remover prateleira"
                disabled={activeBookcaseObj.shelfCount <= MIN_SHELF_COUNT}
                onClick={() => handleChangeShelfCount(-1)}
                className="rounded-full bg-[var(--surface)] p-1 hover:text-[var(--accent)] disabled:opacity-35"
              >
                <Minus size={12} />
              </button>
              <span className="min-w-[1.2rem] text-center font-extrabold">
                {activeBookcaseObj.shelfCount}
              </span>
              <button
                type="button"
                title="Adicionar mais uma prateleira"
                disabled={activeBookcaseObj.shelfCount >= MAX_SHELF_COUNT}
                onClick={() => handleChangeShelfCount(1)}
                className="rounded-full bg-[var(--accent)] p-1 text-[var(--on-accent)] disabled:opacity-35"
              >
                <Plus size={12} />
              </button>
            </div>

            <div className="inline-flex items-center gap-1 rounded-full bg-[var(--surface-2)] px-2 py-1 text-xs font-bold text-[var(--text)]">
              <span className="px-1 text-[11px] text-[var(--dim)]">Estantes:</span>
              <button
                type="button"
                title="Remover última estante extra"
                disabled={room.bookcases.length <= MIN_BOOKCASE_COUNT}
                onClick={() => handleChangeBookcaseCount(-1)}
                className="rounded-full bg-[var(--surface)] p-1 hover:text-[var(--accent)] disabled:opacity-35"
              >
                <Minus size={12} />
              </button>
              <span className="min-w-[1.2rem] text-center font-extrabold">
                {room.bookcases.length}
              </span>
              <button
                type="button"
                title="Colocar nova estante em qualquer lugar do quarto (até no meio!)"
                disabled={room.bookcases.length >= MAX_BOOKCASE_COUNT}
                onClick={() => handleChangeBookcaseCount(1)}
                className="rounded-full bg-[var(--accent)] p-1 text-[var(--on-accent)] disabled:opacity-35"
              >
                <Plus size={12} />
              </button>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)]/40 pt-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {room.bookcases.length > 1 &&
              room.bookcases.map((bc, idx) => (
                <button
                  key={`bc-${bc.id}`}
                  type="button"
                  onClick={() => handleFocusShelf("all", bc.id)}
                  className={`rounded-full px-2.5 py-1 text-xs font-extrabold transition ${
                    activeBookcase === bc.id
                      ? "bg-white/18 text-[var(--text)] ring-1 ring-[var(--accent)]"
                      : "bg-[var(--surface-2)] text-[var(--dim)] hover:text-[var(--text)]"
                  }`}
                >
                  Estante {idx + 1}
                </button>
              ))}

            <button
              type="button"
              onClick={() => handleFocusShelf("all")}
              className={`rounded-full px-2.5 py-1 text-xs font-bold transition ${
                activeFocus === "all"
                  ? "bg-[var(--accent)] text-[var(--on-accent)]"
                  : "bg-[var(--surface-2)] text-[var(--dim)] hover:text-[var(--text)]"
              }`}
            >
              Estante toda
            </button>
            {Array.from({ length: activeBookcaseObj.shelfCount }, (_, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => handleFocusShelf(idx)}
                className={`rounded-full px-2.5 py-1 text-xs font-bold transition ${
                  activeFocus === idx
                    ? "bg-[var(--accent)] text-[var(--on-accent)]"
                    : "bg-[var(--surface-2)] text-[var(--dim)] hover:text-[var(--text)]"
                }`}
              >
                P{idx + 1}
              </button>
            ))}
            <button
              type="button"
              title="Olhar pra mesa do PC gamer e pro Action Figure do Agumon 3D"
              onClick={() => controllerRef.current?.focusPcDesk()}
              className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-1 text-xs font-extrabold text-amber-300 ring-1 ring-amber-400/35 hover:bg-amber-500/25"
            >
              <Monitor size={12} /> Ver PC / Agumon
            </button>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              title="Subir altura da câmera (tecla E ou Espaço)"
              aria-label="Subir câmera"
              onClick={() => controllerRef.current?.moveHeightStep(0.32)}
              className="inline-flex items-center gap-1 rounded-full bg-[var(--surface-2)] px-2.5 py-1 text-[11px] font-bold text-[var(--text)] hover:ring-1 hover:ring-[var(--accent)]"
            >
              <ArrowUp size={13} /> Subir
            </button>
            <button
              type="button"
              title="Descer altura da câmera (tecla Q ou Shift)"
              aria-label="Descer câmera"
              onClick={() => controllerRef.current?.moveHeightStep(-0.32)}
              className="inline-flex items-center gap-1 rounded-full bg-[var(--surface-2)] px-2.5 py-1 text-[11px] font-bold text-[var(--text)] hover:ring-1 hover:ring-[var(--accent)]"
            >
              <ArrowDown size={13} /> Descer
            </button>
            <button
              type="button"
              title="Andar pra frente"
              aria-label="Aproximar câmera"
              onClick={() => controllerRef.current?.zoomStep(-0.45)}
              className="ml-1 rounded-full bg-[var(--surface-2)] p-1.5 text-[var(--text)] hover:ring-1 hover:ring-[var(--accent)]"
            >
              <ZoomIn size={14} />
            </button>
            <button
              type="button"
              title="Andar pra trás"
              aria-label="Afastar câmera"
              onClick={() => controllerRef.current?.zoomStep(0.45)}
              className="rounded-full bg-[var(--surface-2)] p-1.5 text-[var(--text)] hover:ring-1 hover:ring-[var(--accent)]"
            >
              <ZoomOut size={14} />
            </button>
          </div>
        </div>
      </div>

      {/* Aviso quando o usuário está posicionando um jogo novo na estante */}
      {pendingNew && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-[#ffb627]/15 px-4 py-2.5 text-sm font-bold text-[#ffd166] ring-1 ring-[#ffb627]/50">
          <span className="flex items-center gap-2">
            <Hand size={16} />
            Clica em qualquer ponto de qualquer prateleira pra colocar “{pendingNew.title}” ({POSE_LABELS[pendingNew.preset]})!
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() =>
                setPendingNew((p) =>
                  p ? { ...p, preset: nextPosePreset(p.preset) } : null,
                )
              }
              className="rounded-full bg-[#ffb627] px-3 py-1 text-xs font-extrabold text-[#141a38]"
            >
              Pose: {POSE_LABELS[pendingNew.preset]}
            </button>
            <button
              type="button"
              onClick={() => setPendingNew(null)}
              className="rounded-full bg-white/10 px-2.5 py-1 text-xs font-bold text-white"
            >
              Cancelar
            </button>
          </div>
        </div>
      )}

      {/* VIEWPORT 3D THREE.JS (BOXROOM) — suporta Fullscreen completo com todos os menus dentro! */}
      <div
        ref={viewportRef}
        className={`relative overflow-hidden bg-[#0c090a] shadow-2xl ${
          isFullscreen
            ? "fixed inset-0 z-50 h-screen w-screen rounded-none border-0"
            : "mt-3 h-[580px] rounded-3xl border border-white/12 sm:h-[650px]"
        }`}
      >
        {webglError ? (
          <div className="flex h-full items-center justify-center p-6 text-center text-sm font-semibold text-white/80">
            {webglError}
          </div>
        ) : (
          <div ref={mountRef} className="h-full w-full" />
        )}

        {/* HUD topo esquerdo */}
        {!inspectingItem && !inspectingFigure && (
          <div className="pointer-events-none absolute top-3 left-3 z-20 flex max-w-[68%] items-center gap-1.5 rounded-full bg-black/65 px-3 py-1.5 text-[11px] font-bold text-white/90 ring-1 ring-white/15 backdrop-blur-sm">
            <Compass size={13} className="shrink-0" style={{ color: ledSpec.color }} />
            <span className="truncate">
              {isTouchMobile
                ? "Alavanca esq. anda · Alavanca dir. gira 360° e olha · Áreas verdes são editáveis!"
                : "WASD anda · Arraste fundo olha 360° · Passe o mouse nos locais com destaque verde pra editar"}
            </span>
          </div>
        )}

        {/* Controles rápidos topo direito (sempre acessíveis, inclusive em Tela Cheia!) */}
        {!inspectingItem && !inspectingFigure && (
          <div className="absolute top-3 right-3 z-20 flex items-center gap-1.5">
            <span className="pointer-events-none hidden rounded-full bg-black/60 px-3 py-1.5 text-[11px] font-bold text-white/85 ring-1 ring-white/15 backdrop-blur-sm sm:inline-block">
              {sceneItems.length} {sceneItems.length === 1 ? "jogo" : "jogos"}
            </span>
            {isFullscreen && (
              <>
                <button
                  type="button"
                  title="Criar novo Action Figure 3D"
                  onClick={() => {
                    setFigureError(null);
                    setFigureDialog({ tab: "create" });
                  }}
                  className="inline-flex items-center gap-1 rounded-full bg-amber-500/25 px-2.5 py-1.5 text-[11px] font-bold text-amber-200 ring-1 ring-amber-400/40 backdrop-blur-sm hover:bg-amber-500/35"
                >
                  <Sparkles size={13} /> Figure 3D
                </button>
                <button
                  type="button"
                  title="Iniciar tour guiado ao vivo mostrando onde clicar!"
                  onClick={handleStartLiveTour}
                  className="inline-flex items-center gap-1 rounded-full bg-emerald-500/25 px-2.5 py-1.5 text-[11px] font-bold text-emerald-200 ring-1 ring-emerald-400/40 backdrop-blur-sm hover:bg-emerald-500/35"
                >
                  <HelpCircle size={13} /> Tutorial
                </button>
                <button
                  type="button"
                  title="Ajustar iluminação do quarto"
                  onClick={() => setFsLightingOpen((v) => !v)}
                  className="inline-flex items-center gap-1 rounded-full bg-black/70 px-2.5 py-1.5 text-[11px] font-bold text-[#ffd166] ring-1 ring-white/20 backdrop-blur-sm hover:bg-black/85"
                >
                  <Sun size={13} /> Luz
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDrawerTab("collection");
                    setDrawerOpen(true);
                  }}
                  className="inline-flex items-center gap-1 rounded-full bg-[#ffb627] px-2.5 py-1.5 text-[11px] font-extrabold text-[#141a38] shadow"
                >
                  <Plus size={13} /> Guardar jogo
                </button>
              </>
            )}
            <button
              type="button"
              title={isFullscreen ? "Sair da tela cheia (Esc)" : "Expandir Quarto 3D em tela cheia"}
              onClick={() => void handleToggleFullscreen()}
              className="inline-flex items-center gap-1 rounded-full bg-black/70 px-2.5 py-1.5 text-[11px] font-bold text-white ring-1 ring-white/20 backdrop-blur-sm hover:bg-black/90"
            >
              {isFullscreen ? <Minimize2 size={13} /> : <Maximize2 size={13} />}
              <span className="hidden sm:inline">{isFullscreen ? "Sair" : "Tela cheia"}</span>
            </button>
          </div>
        )}

        {/* Painel rápido de iluminação dentro do modo Tela Cheia */}
        {isFullscreen && fsLightingOpen && !inspectingItem && (
          <div className="absolute top-13 right-3 z-30 w-64 space-y-2.5 rounded-2xl bg-[#120c09]/92 p-3.5 text-xs text-white shadow-2xl ring-1 ring-white/20 backdrop-blur-md">
            <div className="flex items-center justify-between">
              <span className="font-extrabold">Iluminação do quarto</span>
              <button
                type="button"
                onClick={() => setFsLightingOpen(false)}
                className="rounded-full p-1 text-white/60 hover:text-white"
              >
                <X size={14} />
              </button>
            </div>
            <label className="block space-y-1">
              <div className="flex justify-between text-[11px] text-white/75">
                <span>Luz ambiente do quarto</span>
                <span className="font-extrabold text-[#ffd166]">{room.roomBrightness}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={room.roomBrightness}
                onChange={(e) =>
                  setRoom((r) => ({ ...r, roomBrightness: Number(e.target.value) }))
                }
                className="w-full cursor-pointer accent-[#ffb627]"
              />
            </label>
            <label className="block space-y-1">
              <div className="flex justify-between text-[11px] text-white/75">
                <span>Brilho do LED da estante</span>
                <span className="font-extrabold text-[#ffd166]">{room.ledBrightness}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={room.ledBrightness}
                onChange={(e) =>
                  setRoom((r) => ({ ...r, ledBrightness: Number(e.target.value), ledOn: true }))
                }
                className="w-full cursor-pointer accent-[#ffb627]"
              />
            </label>
            <div className="flex items-center justify-between pt-1">
              <button
                type="button"
                onClick={() => setRoom((r) => ({ ...r, ledOn: !r.ledOn }))}
                className="rounded-full bg-white/12 px-2.5 py-1 text-[11px] font-bold"
              >
                LED {room.ledOn ? "ligado" : "desligado"}
              </button>
              <div className="flex items-center gap-1">
                {ROOM_LEDS.map((led) => (
                  <button
                    key={led.key}
                    type="button"
                    onClick={() =>
                      setRoom((r) => ({ ...r, led: led.key as RoomLedKey, ledOn: true }))
                    }
                    className={`h-4 w-4 rounded-full ${
                      room.led === led.key && room.ledOn ? "ring-2 ring-white" : "opacity-70"
                    }`}
                    style={{ backgroundColor: led.color }}
                  />
                ))}
              </div>
            </div>
            {isTouchMobile && (
              <div className="border-t border-white/10 pt-2">
                <p className="mb-1 text-[11px] text-white/75">
                  Desempenho 3D{" "}
                  {room.mobileQuality === "auto"
                    ? `(Auto: ${liveMobileTier === "high" ? "Alto" : liveMobileTier === "low" ? "Leve" : "Médio"})`
                    : ""}
                </p>
                <div className="grid grid-cols-4 gap-1">
                  {(
                    [
                      ["auto", "Auto"],
                      ["low", "Leve"],
                      ["medium", "Médio"],
                      ["high", "Alto"],
                    ] as const
                  ).map(([k, lbl]) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => setRoom((r) => ({ ...r, mobileQuality: k }))}
                      className={`rounded-lg py-1 text-[10px] font-extrabold ${
                        room.mobileQuality === k
                          ? "bg-[#ffb627] text-[#141a38]"
                          : "bg-white/10 text-white/75"
                      }`}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Aviso flutuante quando está posicionando uma NOVA ESTANTE (ou movendo uma estante) no chão do quarto! */}
        {placingBookcase && (
          <div className="absolute top-14 right-3 left-3 z-35 mx-auto flex max-w-xl flex-wrap items-center justify-between gap-2 rounded-2xl bg-[#120c09]/92 px-3.5 py-2.5 text-xs text-white shadow-2xl ring-1 ring-emerald-400/55 backdrop-blur-md">
            <div className="min-w-0 flex-1">
              <p className="font-extrabold text-emerald-300">
                {placingBookcase.mode === "move"
                  ? "Movendo estante · Clique em qualquer ponto livre do chão"
                  : "Nova estante · Clique em qualquer lugar do quarto (até no meio!)"}
              </p>
              {bookcaseCollisionMsg ? (
                <p className="mt-0.5 text-[11px] font-bold text-rose-400">
                  ⚠ {bookcaseCollisionMsg} — afaste um pouco ou gire!
                </p>
              ) : (
                <p className="mt-0.5 text-[11px] text-white/70">
                  Verde = espaço livre · Q/E gira a estante · clique no chão pra fixar!
                </p>
              )}
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => controllerRef.current?.rotatePlacingBookcase(-Math.PI / 4)}
                className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-bold hover:bg-white/25"
              >
                <RotateCcw size={12} /> -45°
              </button>
              <button
                type="button"
                onClick={() => controllerRef.current?.rotatePlacingBookcase(Math.PI / 4)}
                className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-bold hover:bg-white/25"
              >
                <RotateCw size={12} /> +45°
              </button>
              <button
                type="button"
                onClick={() => controllerRef.current?.rotatePlacingBookcase(Math.PI / 2)}
                className="rounded-full bg-[#ffb627] px-2.5 py-1 text-[11px] font-extrabold text-[#141a38]"
              >
                Girar 90°
              </button>
              <button
                type="button"
                onClick={() => {
                  setPlacingBookcase(null);
                  setBookcaseCollisionMsg(null);
                }}
                className="rounded-full bg-rose-500/25 px-2.5 py-1 text-[11px] font-bold text-rose-200"
              >
                Cancelar
              </button>
            </div>
          </div>
        )}

        {/* Aviso flutuante quando está posicionando um ACTION FIGURE 3D no quarto! */}
        {pendingFigure && (
          <div className="absolute top-14 right-3 left-3 z-35 mx-auto flex max-w-lg flex-wrap items-center justify-between gap-2 rounded-2xl bg-[#120c09]/92 px-3.5 py-2.5 text-xs text-white shadow-2xl ring-1 ring-amber-400/55 backdrop-blur-md">
            <div>
              <p className="font-extrabold text-amber-300">
                Colocando Action Figure 3D: “{pendingFigure.figure.name}”
              </p>
              <p className="text-[11px] text-white/75">
                Clique na mesa do PC, em qualquer prateleira, no criado-mudo ou no topo de uma estante!
              </p>
            </div>
            <button
              type="button"
              onClick={() => setPendingFigure(null)}
              className="rounded-full bg-white/15 px-3 py-1 text-[11px] font-bold"
            >
              Cancelar
            </button>
          </div>
        )}

        {/* Aviso flutuante quando está movendo um MÓVEL DO QUARTO (Cama, Mesa, Cadeira, Criado-mudo!) */}
        {placingFurniture && (
          <div className="absolute top-14 right-3 left-3 z-35 mx-auto flex max-w-xl flex-wrap items-center justify-between gap-2 rounded-2xl bg-[#120c09]/92 px-3.5 py-2.5 text-xs text-white shadow-2xl ring-1 ring-emerald-400/55 backdrop-blur-md">
            <div className="min-w-0 flex-1">
              <p className="font-extrabold text-emerald-300">
                Movendo {FURNITURE_SPECS[placingFurniture.id].label} · Clique no chão pra posicionar
              </p>
              {furnitureCollisionMsg ? (
                <p className="mt-0.5 text-[11px] font-bold text-rose-400">
                  ⚠ {furnitureCollisionMsg} — afaste um pouco ou gire!
                </p>
              ) : (
                <p className="mt-0.5 text-[11px] text-white/70">
                  Verde = espaço livre · Q/E gira · clique em qualquer ponto livre pra fixar!
                </p>
              )}
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => controllerRef.current?.rotatePlacingFurniture(-Math.PI / 4)}
                className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-bold hover:bg-white/25"
              >
                <RotateCcw size={12} /> -45°
              </button>
              <button
                type="button"
                onClick={() => controllerRef.current?.rotatePlacingFurniture(Math.PI / 4)}
                className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-bold hover:bg-white/25"
              >
                <RotateCw size={12} /> +45°
              </button>
              <button
                type="button"
                onClick={() => controllerRef.current?.rotatePlacingFurniture(Math.PI / 2)}
                className="rounded-full bg-[#ffb627] px-2.5 py-1 text-[11px] font-extrabold text-[#141a38]"
              >
                Girar 90°
              </button>
              <button
                type="button"
                onClick={() => {
                  setPlacingFurniture(null);
                  setFurnitureCollisionMsg(null);
                }}
                className="rounded-full bg-rose-500/25 px-2.5 py-1 text-[11px] font-bold text-rose-200"
              >
                Cancelar
              </button>
            </div>
          </div>
        )}

        {/* Menu rápido ao clicar num móvel do quarto (Cadeira Gamer, Mesa do PC, Cama, Criado-mudo!) */}
        {furnitureDialog && !placingFurniture && (
          <div className="absolute right-3 bottom-4 left-3 z-35 mx-auto flex max-w-lg flex-wrap items-center justify-between gap-2 rounded-2xl bg-[#14101c]/94 px-4 py-3 text-xs text-white shadow-2xl ring-1 ring-emerald-400/50 backdrop-blur-md">
            <div className="min-w-0">
              <p className="font-extrabold text-emerald-300">
                {FURNITURE_SPECS[furnitureDialog].label}
              </p>
              <p className="text-[11px] text-white/65">
                Mude de lugar pelo quarto ou gire livremente!
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  const id = furnitureDialog;
                  setFurnitureDialog(null);
                  setPlacingFurniture({ id, rotY: room.furniture[id].rotY });
                  setRoomToast(
                    `Clique em qualquer lugar livre do chão pra mover ${FURNITURE_SPECS[id].label}. Use Q/E pra girar!`,
                  );
                }}
                className="inline-flex items-center gap-1 rounded-full bg-[#ffb627] px-3 py-1.5 text-[11px] font-extrabold text-[#141a38]"
              >
                <Move size={13} /> Mover pelo quarto
              </button>
              <button
                type="button"
                onClick={() => handleRotateFurnitureQuick(furnitureDialog, Math.PI / 2)}
                className="inline-flex items-center gap-1 rounded-full bg-white/12 px-2.5 py-1.5 text-[11px] font-bold hover:bg-white/20"
              >
                <RotateCw size={12} /> Girar 90°
              </button>
              <button
                type="button"
                onClick={() => handleResetFurniturePosition(furnitureDialog)}
                className="rounded-full bg-white/10 px-2.5 py-1.5 text-[11px] font-bold text-white/80 hover:bg-white/20"
              >
                Resetar
              </button>
              <button
                type="button"
                onClick={() => setFurnitureDialog(null)}
                className="rounded-full bg-white/10 p-1.5 text-white/70 hover:text-white"
              >
                <X size={14} />
              </button>
            </div>
          </div>
        )}

        {/* CONTROLES DO LIVRO GUIA 3D ABERTO NA MÃO (páginas ilustradas virando em 3D!) */}
        {readingBook && (
          <>
            <div className="pointer-events-none absolute top-3 left-3 z-35 flex items-center gap-2 rounded-2xl bg-[#120c09]/88 px-3.5 py-2 text-xs text-white shadow-xl ring-1 ring-amber-400/45 backdrop-blur-md">
              <BookOpen size={16} className="text-[#ffb627]" />
              <div>
                <p className="font-extrabold text-[#fde68a]">Guia Ilustrado do Quarto 3D</p>
                <p className="text-[10.5px] text-white/70">
                  Arraste pra inclinar o livro · Use as setas ou botões abaixo pra virar as páginas
                </p>
              </div>
            </div>

            <div className="absolute right-3 bottom-4 left-3 z-35 mx-auto flex max-w-md items-center justify-between gap-2 rounded-full bg-[#120c09]/92 px-3 py-2 text-xs text-white shadow-2xl ring-1 ring-amber-400/50 backdrop-blur-md">
              <button
                type="button"
                disabled={bookSpread <= 0}
                onClick={() => handleBookPageTurn(-1)}
                className="inline-flex items-center gap-1 rounded-full bg-white/12 px-3 py-1.5 font-bold hover:bg-white/20 disabled:opacity-35"
              >
                <ChevronLeft size={14} /> Anterior
              </button>

              <span className="text-[11px] font-extrabold text-[#ffd166]">
                Págs. {bookSpread * 2 + 1}–{bookSpread * 2 + 2} de {GUIDE_BOOK_SPREAD_COUNT * 2}
              </span>

              <button
                type="button"
                disabled={bookSpread >= GUIDE_BOOK_SPREAD_COUNT - 1}
                onClick={() => handleBookPageTurn(1)}
                className="inline-flex items-center gap-1 rounded-full bg-[#ffb627] px-3 py-1.5 font-extrabold text-[#141a38] disabled:opacity-35"
              >
                Próxima <ChevronRight size={14} />
              </button>

              <button
                type="button"
                onClick={() => setReadingBook(false)}
                className="inline-flex items-center gap-1 rounded-full bg-rose-500/25 px-3 py-1.5 font-bold text-rose-200 hover:bg-rose-500/35"
              >
                <X size={13} /> Fechar
              </button>
            </div>
          </>
        )}

        {/* Tooltip verde seguindo o mouse/toque nos locais editáveis (parede, porta, prateleira, PC, Action Figures...) */}
        {editableHover &&
          !hoverInfo &&
          !inspectingItem &&
          !inspectingFigure &&
          !readingBook &&
          !pendingNew &&
          !placingBookcase &&
          !placingFurniture &&
          !furnitureDialog &&
          !pendingFigure &&
          !shelfDialog &&
          !posterDialog &&
          !figureDialog &&
          !pcDialogOpen &&
          tourStep === null &&
          !drawerOpen && (
            <div
              className="pointer-events-none absolute z-30 flex items-center gap-1.5 rounded-full bg-emerald-950/92 px-3 py-1 text-xs font-bold whitespace-nowrap text-emerald-200 shadow-xl ring-1 ring-emerald-400/60 backdrop-blur-sm"
              style={{
                left: Math.min(Math.max(12, editableHover.screenX + 14), 680),
                top: Math.max(46, editableHover.screenY - 34),
              }}
            >
              <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
              <span>{editableHover.label}</span>
            </div>
          )}

        {/* Tooltip flutuante seguindo o mouse ao mirar numa caixinha */}
        {hoverInfo && !inspectingItem && !pendingNew && (
          <div
            className="pointer-events-none absolute z-30 flex items-center gap-1.5 rounded-full bg-[#120c09]/95 px-3 py-1 text-xs font-bold whitespace-nowrap text-white shadow-xl ring-1 ring-white/20"
            style={{
              left: Math.min(Math.max(12, hoverInfo.screenX + 14), 680),
              top: Math.max(44, hoverInfo.screenY - 34),
            }}
          >
            <span
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: hoverInfo.badgeColor }}
            />
            <span>{hoverInfo.title}</span>
            {hoverInfo.platform && (
              <span className="text-white/60">· {hoverInfo.platform}</span>
            )}
            <span className="text-[#ffb627]">
              · arraste pra mover · clique pra pegar
            </span>
          </div>
        )}

        {/* HUD FLUTUANTE DO ACTION FIGURE 3D NA MÃO (gira 360° pra ver todos os detalhes!) */}
        {inspectingFigure && (
          <>
            <div className="absolute top-3 right-3 left-3 z-30 flex items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2 rounded-2xl bg-[#120c09]/88 px-3.5 py-2 text-white ring-1 ring-amber-400/35 backdrop-blur-md">
                <span className="shrink-0 rounded-full bg-amber-400 px-2 py-0.5 text-[10px] font-extrabold text-[#141a38] uppercase">
                  Action Figure 3D
                </span>
                <div className="min-w-0">
                  <p className="font-[family-name:var(--font-display)] truncate text-sm font-extrabold">
                    {inspectingFigure.name}
                  </p>
                  <p className="truncate text-[11px] text-white/70">
                    {inspectingFigure.preset === "agumon"
                      ? "Arrasta pra girar 360° · Exemplo: clique em + Criar Action Figure pra criar o personagem que quiser!"
                      : "Arrasta pra girar 360° e inspecionar todos os detalhes no pedestal"}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setInspectingFigureId(null)}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-white px-3.5 py-2 text-xs font-extrabold text-[#141a38] shadow-lg"
              >
                <X size={14} /> Devolver pro quarto
              </button>
            </div>

            <div className="absolute inset-x-3 bottom-3 z-30 mx-auto max-w-2xl space-y-2 rounded-2xl bg-[#120c09]/90 p-3 text-white shadow-2xl ring-1 ring-white/15 backdrop-blur-md">
              <div className="flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setInspectingFigureId(null);
                    setFigureError(null);
                    setFigureCutoutUrl(null);
                    setFigureWebResults([]);
                    setFigureDialog({ tab: "create" });
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#ffb627] px-4 py-2 text-xs font-extrabold text-[#141a38] shadow"
                >
                  <Sparkles size={14} /> + Criar outro Action Figure 3D
                </button>
                <button
                  type="button"
                  onClick={() => controllerRef.current?.resetFigureHandRotation()}
                  className="inline-flex items-center gap-1 rounded-full bg-white/12 px-3 py-2 text-xs font-bold text-white/90 ring-1 ring-white/20 hover:bg-white/20"
                >
                  <RotateCcw size={13} /> Centralizar
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const { x: _x, y: _y, z: _z, rotY: _r, ...rest } = inspectingFigure;
                    setInspectingFigureId(null);
                    setPendingFigure({
                      mode: "move",
                      movingId: inspectingFigure.id,
                      figure: rest,
                    });
                    setRoomToast(
                      "Clique na mesa do PC, prateleira, criado-mudo ou topo da estante pra mover o Action Figure!",
                    );
                  }}
                  className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-3 py-2 text-xs font-extrabold text-emerald-200 ring-1 ring-emerald-400/40 hover:bg-emerald-500/30"
                >
                  <Move size={13} /> Colocar em outro lugar
                </button>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-2">
                <label className="flex items-center gap-2 text-[11px] font-bold text-white/75">
                  <span>Tamanho no quarto:</span>
                  <input
                    type="range"
                    min={0.65}
                    max={1.85}
                    step={0.05}
                    value={inspectingFigure.scale || 1}
                    onChange={(e) => {
                      const sc = Number(e.target.value);
                      setRoom((prev) => ({
                        ...prev,
                        actionFigures: prev.actionFigures.map((f) =>
                          f.id === inspectingFigure.id ? { ...f, scale: sc } : f,
                        ),
                      }));
                    }}
                    className="h-1.5 w-28 cursor-pointer accent-[#ffb627]"
                  />
                  <span className="text-[#ffd166]">
                    {Math.round((inspectingFigure.scale || 1) * 100)}%
                  </span>
                </label>

                <button
                  type="button"
                  onClick={() => {
                    const id = inspectingFigure.id;
                    const name = inspectingFigure.name;
                    setInspectingFigureId(null);
                    setRoom((prev) => ({
                      ...prev,
                      actionFigures: prev.actionFigures.filter((f) => f.id !== id),
                    }));
                    setRoomToast(`Action Figure “${name}” removido do quarto.`);
                  }}
                  className="inline-flex items-center gap-1 rounded-full bg-rose-500/20 px-2.5 py-1 text-[11px] font-bold text-rose-200 ring-1 ring-rose-400/30 hover:bg-rose-500/35"
                >
                  <Trash2 size={12} /> Remover
                </button>
              </div>
            </div>
          </>
        )}

        {/* HUD FLUTUANTE DO MODO "NA MÃO EM PRIMEIRA PESSOA" (sobre a própria cena Three.js!) */}
        {inspectingItem && (
          <>
            <div className="absolute top-3 left-3 right-3 z-30 flex items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2 rounded-2xl bg-[#120c09]/85 px-3.5 py-2 text-white ring-1 ring-white/15 backdrop-blur-md">
                <span
                  className="shrink-0 rounded-full px-2 py-0.5 text-[10px] font-extrabold text-[#141a38] uppercase"
                  style={{ backgroundColor: inspectingItem.badgeColor }}
                >
                  {inspectingItem.badge}
                </span>
                <div className="min-w-0">
                  <p className="font-[family-name:var(--font-display)] truncate text-sm font-extrabold">
                    {inspectingItem.title}
                  </p>
                  <p className="truncate text-[11px] text-white/65">
                    {inspectingItem.platform ? `${inspectingItem.platform} · ` : ""}
                    {handMediaPulled
                      ? `Arrasta pra girar o ${inspectingMediaVerb} 3D (frente e verso)`
                      : handCaseOpen
                        ? `Caixinha aberta · clica no ${inspectingMediaVerb} ou no botão abaixo pra tirar`
                        : "Arrasta a caixinha pra girar 360° na mão"}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleCloseInspection}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-white px-3.5 py-2 text-xs font-extrabold text-[#141a38] shadow-lg"
              >
                <X size={14} /> Devolver pra estante
              </button>
            </div>

            <div className="absolute inset-x-3 bottom-3 z-30 mx-auto max-w-2xl space-y-2 rounded-2xl bg-[#120c09]/88 p-3 text-white shadow-2xl ring-1 ring-white/15 backdrop-blur-md">
              <div className="flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={handleToggleHandCase}
                  className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-extrabold transition sm:text-sm ${
                    handCaseOpen
                      ? "bg-white text-[#141a38]"
                      : "bg-[#ffb627] text-[#141a38] shadow"
                  }`}
                >
                  <PackageOpen size={15} />
                  {handCaseOpen ? "Fechar caixinha" : "Abrir caixinha"}
                </button>

                {handCaseOpen &&
                  ((inspectingItem.discCount ?? 1) >= 2 ? (
                    Array.from({ length: inspectingItem.discCount ?? 1 }, (_, dIdx) => {
                      const active = handMediaPulled && handPulledDiscIndex === dIdx;
                      return (
                        <button
                          key={`disc-${dIdx}`}
                          type="button"
                          onClick={() => handleToggleHandMedia(dIdx)}
                          className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-extrabold transition sm:text-sm ${
                            active
                              ? "bg-emerald-400 text-[#0c1a12]"
                              : "bg-white/15 text-white ring-1 ring-white/30 hover:bg-white/25"
                          }`}
                        >
                          <Disc3 size={14} />
                          {active ? `Guardar Disco ${dIdx + 1}` : `Tirar Disco ${dIdx + 1}`}
                        </button>
                      );
                    })
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleToggleHandMedia(0)}
                      className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-extrabold transition sm:text-sm ${
                        handMediaPulled
                          ? "bg-emerald-400 text-[#0c1a12]"
                          : "bg-white/15 text-white ring-1 ring-white/30 hover:bg-white/25"
                      }`}
                    >
                      <Disc3 size={15} />
                      {handMediaPulled
                        ? `Colocar ${inspectingMediaVerb} de volta`
                        : `Tirar ${inspectingMediaVerb} da caixinha`}
                    </button>
                  ))}

                {!handCaseOpen && (
                  <button
                    type="button"
                    onClick={() => controllerRef.current?.resetHandRotation()}
                    className="inline-flex items-center gap-1 rounded-full bg-white/12 px-3 py-2 text-xs font-bold text-white/90 ring-1 ring-white/20 hover:bg-white/20"
                  >
                    <RotateCcw size={13} /> Centralizar
                  </button>
                )}

                {(inspectingItem.spec.key === "ps1" || inspectingItem.spec.key === "ps2") && (
                  <div className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2 py-1 text-[11px] font-bold text-white/85 ring-1 ring-white/15">
                    <span className="px-1 text-white/60">
                      {inspectingItem.spec.key === "ps1" ? "CDs:" : "DVDs:"}
                    </span>
                    {(inspectingItem.spec.key === "ps1" ? [1, 2, 3, 4] : [1, 2]).map((n) => (
                      <button
                        key={`cnt-${n}`}
                        type="button"
                        onClick={() => handleSetInspectedDiscCount(n)}
                        className={`rounded-full px-2 py-0.5 text-[11px] font-extrabold transition ${
                          (inspectingItem.discCount ?? 1) === n
                            ? "bg-[#ffb627] text-[#141a38]"
                            : "text-white/75 hover:bg-white/15"
                        }`}
                      >
                        {n}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Ajuste de posição / ângulo na prateleira + remover da estante */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-2">
                <div className="flex flex-wrap items-center gap-1">
                  <span className="mr-1 text-[11px] font-bold text-white/60">Na prateleira:</span>
                  {(["spine", "angled", "front", "flat"] as ShelfPosePreset[]).map((preset) => {
                    const active = detectPosePreset(inspectingItem.placement) === preset;
                    return (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => applyPosePresetToInspected(preset)}
                        className={`rounded-full px-2.5 py-1 text-[11px] font-bold transition ${
                          active
                            ? "bg-[#ffb627] text-[#141a38]"
                            : "bg-white/10 text-white/80 hover:bg-white/20"
                        }`}
                      >
                        {POSE_LABELS[preset]}
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    title="Girar -15° na prateleira"
                    onClick={() => nudgeInspectedAngle(-Math.PI / 12)}
                    className="rounded-full bg-white/10 p-1 text-white/80 hover:bg-white/20"
                  >
                    <RotateCcw size={12} />
                  </button>
                  <button
                    type="button"
                    title="Girar +15° na prateleira"
                    onClick={() => nudgeInspectedAngle(Math.PI / 12)}
                    className="rounded-full bg-white/10 p-1 text-white/80 hover:bg-white/20"
                  >
                    <RotateCw size={12} />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={removeInspectedFromShelf}
                  className="inline-flex items-center gap-1 rounded-full bg-rose-500/20 px-2.5 py-1 text-[11px] font-bold text-rose-200 ring-1 ring-rose-400/30 hover:bg-rose-500/35"
                >
                  <Trash2 size={12} /> Tirar da estante
                </button>
              </div>
            </div>
          </>
        )}

        {/* Toast discreto */}
        {roomToast && !inspectingItem && (
          <div className="pointer-events-none absolute bottom-4 left-1/2 z-30 -translate-x-1/2 rounded-full bg-[#120c09]/95 px-4 py-2 text-xs font-bold text-[#ffd166] shadow-xl ring-1 ring-[#ffb627]/50">
            {roomToast}
          </div>
        )}

        {/* AVISO NO CELULAR EM TELA CHEIA: sugerindo virar o celular para a horizontal */}
        {isTouchMobile && isFullscreen && isPortrait && !rotateHintDismissed && (
          <div className="absolute top-14 right-3 left-3 z-35 mx-auto flex max-w-sm items-center justify-between gap-2.5 rounded-2xl bg-[#141a38]/95 px-3.5 py-2.5 text-white shadow-2xl ring-1 ring-[#ffb627]/60 backdrop-blur-md">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#ffb627]/20 text-[#ffb627]">
                <Smartphone size={18} className="rotate-90" />
              </div>
              <div className="text-xs leading-snug">
                <p className="font-extrabold text-[#ffd166]">Coloque a tela na horizontal</p>
                <p className="text-[11px] text-white/75">
                  Vire o celular deitado para explorar o Quarto 3D com visão ampla!
                </p>
              </div>
            </div>
            <button
              type="button"
              aria-label="Fechar aviso"
              onClick={() => setRotateHintDismissed(true)}
              className="shrink-0 rounded-full bg-white/10 p-1 text-white/75 hover:text-white"
            >
              <X size={14} />
            </button>
          </div>
        )}

        {/* CONTROLES MOBILE TWIN-STICK (somente celular/touch!): Alavanca Esq. Anda + Alavanca Dir. Gira/Olha + Altura */}
        {isTouchMobile &&
          !inspectingItem &&
          !inspectingFigure &&
          !readingBook &&
          !shelfDialog &&
          !posterDialog &&
          !figureDialog &&
          !furnitureDialog &&
          !pcDialogOpen &&
          tourStep === null &&
          !drawerOpen && (
            <>
              {/* Alavanca ESQUERDA: andar frente, trás e lados */}
              <div className="absolute bottom-4 left-4 z-25 flex flex-col items-center gap-1 select-none">
                <div
                  onPointerDown={handleJoystickDown}
                  onPointerMove={handleJoystickMove}
                  onPointerUp={handleJoystickUp}
                  onPointerCancel={handleJoystickUp}
                  aria-label="Alavanca esquerda para andar pelo quarto"
                  className="relative flex h-24 w-24 touch-none items-center justify-center rounded-full bg-black/40 ring-1 ring-white/25 backdrop-blur-xs"
                >
                  <div className="pointer-events-none absolute inset-2 rounded-full border border-dashed border-white/15" />
                  <span className="pointer-events-none absolute top-1 text-[8px] font-bold text-white/45">
                    ▲
                  </span>
                  <span className="pointer-events-none absolute bottom-1 text-[8px] font-bold text-white/45">
                    ▼
                  </span>
                  <span className="pointer-events-none absolute left-1.5 text-[8px] font-bold text-white/45">
                    ◀
                  </span>
                  <span className="pointer-events-none absolute right-1.5 text-[8px] font-bold text-white/45">
                    ▶
                  </span>
                  <div
                    className="pointer-events-none h-9 w-9 rounded-full bg-white/30 shadow-lg ring-2 ring-white/55 backdrop-blur-sm"
                    style={{
                      transform: `translate(${joyKnob.x}px, ${joyKnob.y}px)`,
                    }}
                  />
                </div>
                <span className="pointer-events-none rounded-full bg-black/55 px-2 py-0.5 text-[9px] font-extrabold tracking-wider text-white/75 uppercase">
                  Andar
                </span>
              </div>

              {/* Botões discretos de subir/descer altura acima da alavanca direita */}
              <div
                onPointerDown={(e) => e.stopPropagation()}
                className="absolute right-6 bottom-34 z-25 flex items-center gap-2 select-none"
              >
                <button
                  type="button"
                  aria-label="Subir câmera"
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    controllerRef.current?.setVirtualVertical(1);
                  }}
                  onPointerUp={(e) => {
                    e.stopPropagation();
                    controllerRef.current?.setVirtualVertical(0);
                  }}
                  onPointerLeave={() => controllerRef.current?.setVirtualVertical(0)}
                  onPointerCancel={() => controllerRef.current?.setVirtualVertical(0)}
                  className="flex h-9 w-9 touch-none items-center justify-center rounded-full bg-black/45 text-white/90 ring-1 ring-white/25 backdrop-blur-xs active:bg-[#ffb627] active:text-[#141a38]"
                >
                  <ArrowUp size={16} />
                </button>
                <button
                  type="button"
                  aria-label="Descer câmera"
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    controllerRef.current?.setVirtualVertical(-1);
                  }}
                  onPointerUp={(e) => {
                    e.stopPropagation();
                    controllerRef.current?.setVirtualVertical(0);
                  }}
                  onPointerLeave={() => controllerRef.current?.setVirtualVertical(0)}
                  onPointerCancel={() => controllerRef.current?.setVirtualVertical(0)}
                  className="flex h-9 w-9 touch-none items-center justify-center rounded-full bg-black/45 text-white/90 ring-1 ring-white/25 backdrop-blur-xs active:bg-[#ffb627] active:text-[#141a38]"
                >
                  <ArrowDown size={16} />
                </button>
              </div>

              {/* Alavanca DIREITA: girar 360° e olhar pra cima e pra baixo */}
              <div className="absolute right-4 bottom-4 z-25 flex flex-col items-center gap-1 select-none">
                <div
                  onPointerDown={handleLookJoystickDown}
                  onPointerMove={handleLookJoystickMove}
                  onPointerUp={handleLookJoystickUp}
                  onPointerCancel={handleLookJoystickUp}
                  aria-label="Alavanca direita para girar 360 graus e olhar"
                  className="relative flex h-24 w-24 touch-none items-center justify-center rounded-full bg-black/40 ring-1 ring-[#ffb627]/35 backdrop-blur-xs"
                >
                  <div className="pointer-events-none absolute inset-2 rounded-full border border-dashed border-[#ffb627]/25" />
                  <span className="pointer-events-none absolute top-1 text-[8px] font-bold text-[#ffd166]/60">
                    ▲
                  </span>
                  <span className="pointer-events-none absolute bottom-1 text-[8px] font-bold text-[#ffd166]/60">
                    ▼
                  </span>
                  <span className="pointer-events-none absolute left-1.5 text-[9px] font-bold text-[#ffd166]/70">
                    ⟲
                  </span>
                  <span className="pointer-events-none absolute right-1.5 text-[9px] font-bold text-[#ffd166]/70">
                    ⟳
                  </span>
                  <div
                    className="pointer-events-none h-9 w-9 rounded-full bg-[#ffb627]/40 shadow-lg ring-2 ring-[#ffd166]/70 backdrop-blur-sm"
                    style={{
                      transform: `translate(${lookJoyKnob.x}px, ${lookJoyKnob.y}px)`,
                    }}
                  />
                </div>
                <span className="pointer-events-none rounded-full bg-black/55 px-2 py-0.5 text-[9px] font-extrabold tracking-wider text-[#ffd166]/85 uppercase">
                  Olhar / Girar
                </span>
              </div>
            </>
          )}

        {/* TUTORIAL GUIADO AO VIVO NO QUARTO 3D (aponta exatamente onde clicar, sem textão!) */}
        {tourStep !== null && (() => {
          const steps = [
            {
              tag: "PASSO 1 DE 7",
              title: "Clique ou arraste suas Caixinhas 3D",
              hint: "Clique curto abre a caixinha e puxa o CD/cartucho · Arraste pra organizar na prateleira!",
              pointer: "👆 Clique numa caixinha!",
            },
            {
              tag: "PASSO 2 DE 7",
              title: "Clique na Prateleira pra editar a Estante",
              hint: "Escreva plaquinhas, coloque divisórias, estique a largura, mude o estilo ou crie novas estantes!",
              pointer: "👆 Clique na tábua!",
            },
            {
              tag: "PASSO 3 DE 7",
              title: "Clique em qualquer Parede ou na Porta",
              hint: "Pendure pôsteres em HD buscando no Google, subindo foto ou pedindo pra IA criar — e arraste depois!",
              pointer: "👆 Clique na parede!",
            },
            {
              tag: "PASSO 4 DE 7",
              title: "Clique na Tela do PC Gamer",
              hint: "Troque o papel de parede HD, a cor do brilho neon e acompanhe a hora real no monitor!",
              pointer: "👆 Clique na tela!",
            },
            {
              tag: "PASSO 5 DE 7",
              title: "Livro Guia 3D & Action Figures na Mesa",
              hint: "Clique no Livro pra abrir o manual ilustrado em 3D · Clique nos Action Figures pra girar em 360°!",
              pointer: "👆 Clique no Livro 3D!",
            },
            {
              tag: "PASSO 6 DE 7",
              title: "Mova TODOS os Móveis do Quarto!",
              hint: "Clique na Cadeira Gamer, Mesa do PC, Cama ou Criado-mudo pra mudar de lugar e girar com Q/E!",
              pointer: "👆 Clique no móvel!",
            },
            {
              tag: "PASSO 7 DE 7",
              title: "Botões Rápidos no Topo",
              hint: "Use “+ Guardar jogo”, “Figure 3D” e “Luz” lá em cima pra completar seu quarto dos sonhos!",
              pointer: "👆 Veja os botões lá em cima!",
            },
          ];
          const curr = steps[tourStep] ?? steps[0]!;
          const isLast = tourStep >= steps.length - 1;

          return (
            <>
              {/* Seta / marcador visual apontando exatamente pro objeto 3D destacado! */}
              {tourBeaconPos && tourBeaconPos.visible && tourStep < 6 && (
                <div
                  className="pointer-events-none absolute z-40 -translate-x-1/2 -translate-y-full"
                  style={{
                    left: Math.max(90, Math.min(tourBeaconPos.x, 900)),
                    top: Math.max(66, tourBeaconPos.y - 16),
                  }}
                >
                  <div className="flex animate-bounce flex-col items-center">
                    <span className="rounded-full bg-[#ffb627] px-3 py-1 text-xs font-extrabold whitespace-nowrap text-[#141a38] shadow-2xl ring-2 ring-white">
                      {curr.pointer}
                    </span>
                    <span className="mt-0.5 h-0 w-0 border-x-[7px] border-t-[9px] border-x-transparent border-t-[#ffb627]" />
                  </div>
                </div>
              )}

              {/* Destaque no passo 7 apontando pros botões do topo! */}
              {tourStep === 6 && (
                <div className="pointer-events-none absolute top-14 right-4 z-40 flex animate-bounce flex-col items-end">
                  <span className="mr-10 h-0 w-0 border-x-[7px] border-b-[9px] border-x-transparent border-b-[#ffb627]" />
                  <span className="rounded-full bg-[#ffb627] px-3 py-1 text-xs font-extrabold text-[#141a38] shadow-2xl ring-2 ring-white">
                    {curr.pointer}
                  </span>
                </div>
              )}

              {/* Cartão compacto e leve na base (sem textão!) */}
              <div className="absolute right-3 bottom-4 left-3 z-45 mx-auto max-w-lg rounded-2xl bg-[#13111e]/94 px-4 py-3 text-white shadow-2xl ring-1 ring-[#ffb627]/60 backdrop-blur-md">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-extrabold text-emerald-300 ring-1 ring-emerald-400/40">
                      {curr.tag}
                    </span>
                    <h4 className="mt-1 font-[family-name:var(--font-display)] text-sm font-extrabold text-[#ffd166]">
                      {curr.title}
                    </h4>
                    <p className="mt-0.5 text-xs text-white/80">{curr.hint}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setTourStep(null)}
                    className="rounded-full bg-white/10 p-1 text-white/70 hover:text-white"
                    title="Fechar tour"
                  >
                    <X size={14} />
                  </button>
                </div>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1">
                    {steps.map((_, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setTourStep(idx)}
                        className={`h-2 rounded-full transition-all ${
                          idx === tourStep ? "w-5 bg-[#ffb627]" : "w-2 bg-white/25 hover:bg-white/45"
                        }`}
                        aria-label={`Ir para passo ${idx + 1}`}
                      />
                    ))}
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setTourStep(null);
                        setBookSpread(0);
                        setReadingBook(true);
                      }}
                      className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-1.5 text-[11px] font-bold text-amber-200 hover:bg-white/18"
                    >
                      <BookOpen size={12} /> Livro 3D
                    </button>
                    {tourStep > 0 && (
                      <button
                        type="button"
                        onClick={() => setTourStep((s) => (s != null ? Math.max(0, s - 1) : null))}
                        className="rounded-full bg-white/12 px-2.5 py-1.5 text-[11px] font-bold hover:bg-white/20"
                      >
                        Voltar
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        if (isLast) {
                          setTourStep(null);
                        } else {
                          setTourStep((s) => (s != null ? s + 1 : null));
                        }
                      }}
                      className="rounded-full bg-[#ffb627] px-3.5 py-1.5 text-[11px] font-extrabold text-[#141a38]"
                    >
                      {isLast ? "Começar a explorar!" : "Próximo →"}
                    </button>
                  </div>
                </div>
              </div>
            </>
          );
        })()}

        {/* MODAL INTERATIVO DA PRATELEIRA / ESTANTE: Escrever · Divisória · Esticar / Estilo · Nova estante */}
        {shelfDialog && shelfDialogBookcase && (
          <div
            className="absolute inset-0 z-40 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
            onClick={() => setShelfDialog(null)}
          >
            <div
              className="max-h-[90%] w-full max-w-md space-y-3 overflow-y-auto rounded-3xl bg-[#15131f] p-4 text-white shadow-2xl ring-1 ring-white/15"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-[family-name:var(--font-display)] text-base font-extrabold">
                    {getBookcaseLabel(shelfDialog.bookcase, room.bookcases)} · Prateleira P
                    {shelfDialog.shelf + 1}
                  </h3>
                  <p className="text-[11px] text-white/60">
                    Escreva plaquinha, coloque divisória, estique/estilize essa estante ou coloque uma nova!
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShelfDialog(null)}
                  className="rounded-full bg-white/10 p-1.5 text-white/70 hover:text-white"
                >
                  <X size={16} />
                </button>
              </div>

              {!shelfDialog.editingLabelId && !shelfDialog.editingDividerId && (
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => setShelfDialog((d) => (d ? { ...d, tab: "label" } : null))}
                    className={`inline-flex items-center justify-center gap-1.5 rounded-xl py-2 text-[11px] font-extrabold transition ${
                      shelfDialog.tab === "label"
                        ? "bg-[#ffb627] text-[#141a38]"
                        : "bg-white/10 text-white/75 hover:bg-white/15"
                    }`}
                  >
                    <Type size={13} /> Escrever
                  </button>
                  <button
                    type="button"
                    onClick={() => setShelfDialog((d) => (d ? { ...d, tab: "divider" } : null))}
                    className={`inline-flex items-center justify-center gap-1.5 rounded-xl py-2 text-[11px] font-extrabold transition ${
                      shelfDialog.tab === "divider"
                        ? "bg-[#ffb627] text-[#141a38]"
                        : "bg-white/10 text-white/75 hover:bg-white/15"
                    }`}
                  >
                    <Columns2 size={13} /> Divisória
                  </button>
                  <button
                    type="button"
                    onClick={() => setShelfDialog((d) => (d ? { ...d, tab: "bookcase" } : null))}
                    className={`inline-flex items-center justify-center gap-1.5 rounded-xl py-2 text-[11px] font-extrabold transition ${
                      shelfDialog.tab === "bookcase"
                        ? "bg-emerald-400 text-[#0c1a12]"
                        : "bg-emerald-500/15 text-emerald-200 ring-1 ring-emerald-400/35 hover:bg-emerald-500/25"
                    }`}
                  >
                    <Palette size={13} /> Esticar / Estilo
                  </button>
                  <button
                    type="button"
                    onClick={() => setShelfDialog((d) => (d ? { ...d, tab: "new-bookcase" } : null))}
                    className={`inline-flex items-center justify-center gap-1.5 rounded-xl py-2 text-[11px] font-extrabold transition ${
                      shelfDialog.tab === "new-bookcase"
                        ? "bg-emerald-400 text-[#0c1a12]"
                        : "bg-emerald-500/15 text-emerald-200 ring-1 ring-emerald-400/35 hover:bg-emerald-500/25"
                    }`}
                  >
                    <Plus size={13} /> Nova estante
                  </button>
                </div>
              )}

              {shelfDialog.tab === "label" ? (
                <div className="space-y-3">
                  <div>
                    <label className="mb-1 block text-[11px] font-bold text-white/70">
                      Texto da plaquinha
                    </label>
                    <input
                      type="text"
                      autoFocus
                      maxLength={36}
                      value={labelTextInput}
                      onChange={(e) => setLabelTextInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") handleSaveShelfLabel();
                      }}
                      placeholder="Ex.: Jogos de PS2, Clássicos PS1, Favoritos..."
                      className="w-full rounded-xl border border-white/15 bg-black/35 px-3 py-2 text-sm text-white outline-none focus:border-[#ffb627]"
                    />
                  </div>

                  <div>
                    <p className="mb-1.5 text-[11px] font-bold text-white/70">Estilo da plaquinha:</p>
                    <div className="flex flex-wrap gap-1.5">
                      {LABEL_STYLES.map((st) => (
                        <button
                          key={st.key}
                          type="button"
                          onClick={() => setLabelStyleInput(st.key)}
                          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold transition ${
                            labelStyleInput === st.key
                              ? "bg-white text-[#141a38]"
                              : "bg-white/10 text-white/80 hover:bg-white/15"
                          }`}
                        >
                          <span
                            className="h-2.5 w-2.5 rounded-full"
                            style={{ backgroundColor: st.swatch }}
                          />
                          {st.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <p className="mb-1.5 text-[11px] font-bold text-white/70">Posição na tábua:</p>
                    <div className="grid grid-cols-4 gap-1">
                      {(
                        [
                          ["click", "Onde cliquei"],
                          ["left", "Esquerda"],
                          ["center", "Centro"],
                          ["right", "Direita"],
                        ] as const
                      ).map(([k, lbl]) => (
                        <button
                          key={k}
                          type="button"
                          onClick={() => setLabelAlign(k)}
                          className={`rounded-lg py-1.5 text-[11px] font-bold ${
                            labelAlign === k
                              ? "bg-[#ffb627] text-[#141a38]"
                              : "bg-white/10 text-white/75"
                          }`}
                        >
                          {lbl}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-1">
                    {shelfDialog.editingLabelId ? (
                      <button
                        type="button"
                        onClick={handleDeleteShelfLabel}
                        className="inline-flex items-center gap-1 rounded-xl bg-rose-500/20 px-3 py-2 text-xs font-bold text-rose-200 ring-1 ring-rose-400/30 hover:bg-rose-500/35"
                      >
                        <Trash2 size={13} /> Remover
                      </button>
                    ) : (
                      <span />
                    )}
                    <button
                      type="button"
                      disabled={!labelTextInput.trim()}
                      onClick={handleSaveShelfLabel}
                      className="rounded-xl bg-[#ffb627] px-4 py-2 text-xs font-extrabold text-[#141a38] disabled:opacity-40"
                    >
                      {shelfDialog.editingLabelId ? "Salvar plaquinha" : "Colocar plaquinha"}
                    </button>
                  </div>
                </div>
              ) : shelfDialog.tab === "divider" ? (
                <div className="space-y-3">
                  <div>
                    <p className="mb-1.5 text-[11px] font-bold text-white/70">
                      Material da divisória 3D:
                    </p>
                    <div className="grid grid-cols-3 gap-1.5">
                      {DIVIDER_STYLES.map((st) => (
                        <button
                          key={st.key}
                          type="button"
                          onClick={() => setDividerStyleInput(st.key)}
                          className={`rounded-xl py-2 text-xs font-bold transition ${
                            dividerStyleInput === st.key
                              ? "bg-[#ffb627] text-[#141a38]"
                              : "bg-white/10 text-white/80 hover:bg-white/15"
                          }`}
                        >
                          {st.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <p className="rounded-xl bg-white/6 px-3 py-2 text-[11px] text-white/70">
                    As caixinhas de jogos encostam na divisória sem atravessar. Depois de colocar, você pode arrastar a divisória pro lado ou clicar nela pra remover.
                  </p>

                  <div className="flex items-center justify-between gap-2 pt-1">
                    {shelfDialog.editingDividerId ? (
                      <button
                        type="button"
                        onClick={handleDeleteShelfDivider}
                        className="inline-flex items-center gap-1 rounded-xl bg-rose-500/20 px-3 py-2 text-xs font-bold text-rose-200 ring-1 ring-rose-400/30 hover:bg-rose-500/35"
                      >
                        <Trash2 size={13} /> Remover divisória
                      </button>
                    ) : (
                      <span />
                    )}
                    <button
                      type="button"
                      onClick={handleSaveShelfDivider}
                      className="rounded-xl bg-[#ffb627] px-4 py-2 text-xs font-extrabold text-[#141a38]"
                    >
                      {shelfDialog.editingDividerId ? "Salvar divisória" : "Colocar divisória aqui"}
                    </button>
                  </div>
                </div>
              ) : shelfDialog.tab === "bookcase" ? (
                <div className="space-y-3">
                  <div>
                    <div className="mb-1 flex justify-between text-[11px] font-bold">
                      <span className="text-white/75">Esticar largura da estante:</span>
                      <span className="text-emerald-300">
                        {shelfDialogBookcase.width.toFixed(2)} m
                      </span>
                    </div>
                    <input
                      type="range"
                      min={MIN_BOOKCASE_W}
                      max={MAX_BOOKCASE_W}
                      step={0.12}
                      value={shelfDialogBookcase.width}
                      onChange={(e) =>
                        handleUpdateBookcase(shelfDialogBookcase.id, {
                          width: Number(e.target.value),
                        })
                      }
                      className="w-full cursor-pointer accent-emerald-400"
                    />
                    <div className="mt-0.5 flex justify-between text-[10px] text-white/45">
                      <span>Compacta (1.8m)</span>
                      <span>Padrão (3.2m)</span>
                      <span>Esticada (4.4m)</span>
                    </div>
                  </div>

                  <div>
                    <p className="mb-1.5 text-[11px] font-bold text-white/75">
                      Prateleiras dessa estante:
                    </p>
                    <div className="grid grid-cols-3 gap-1.5">
                      {[4, 5, 6].map((cnt) => (
                        <button
                          key={cnt}
                          type="button"
                          onClick={() =>
                            handleUpdateBookcase(shelfDialogBookcase.id, { shelfCount: cnt })
                          }
                          className={`rounded-xl py-1.5 text-xs font-extrabold ${
                            shelfDialogBookcase.shelfCount === cnt
                              ? "bg-[#ffb627] text-[#141a38]"
                              : "bg-white/10 text-white/80 hover:bg-white/15"
                          }`}
                        >
                          {cnt} prateleiras
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <p className="mb-1.5 text-[11px] font-bold text-white/75">
                      Estilo da estante:
                    </p>
                    <div className="grid grid-cols-2 gap-1.5">
                      {BOOKCASE_STYLES.map((st) => (
                        <button
                          key={st.key}
                          type="button"
                          onClick={() =>
                            handleUpdateBookcase(shelfDialogBookcase.id, { style: st.key })
                          }
                          className={`flex items-center gap-2 rounded-xl px-2.5 py-2 text-left text-[11px] font-bold transition ${
                            shelfDialogBookcase.style === st.key
                              ? "bg-white text-[#141a38] ring-2 ring-[#ffb627]"
                              : "bg-white/8 text-white/85 hover:bg-white/14"
                          }`}
                        >
                          <span
                            className="h-4 w-4 shrink-0 rounded-full ring-1 ring-white/30"
                            style={{
                              background: `linear-gradient(135deg, ${st.swatch} 55%, ${st.accent} 100%)`,
                            }}
                          />
                          <span className="truncate">{st.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-2">
                    <button
                      type="button"
                      onClick={() => handleStartMoveBookcase(shelfDialogBookcase.id)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500/20 px-3 py-2 text-xs font-extrabold text-emerald-200 ring-1 ring-emerald-400/40 hover:bg-emerald-500/30"
                    >
                      <Move size={13} /> Mover / Girar pelo quarto
                    </button>
                    {room.bookcases.length > MIN_BOOKCASE_COUNT && (
                      <button
                        type="button"
                        onClick={() => handleRemoveBookcaseById(shelfDialogBookcase.id)}
                        className="inline-flex items-center gap-1 rounded-xl bg-rose-500/20 px-3 py-2 text-xs font-bold text-rose-200 ring-1 ring-rose-400/30 hover:bg-rose-500/35"
                      >
                        <Trash2 size={13} /> Remover
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <p className="rounded-xl bg-emerald-500/12 px-3 py-2 text-[11px] text-emerald-200 ring-1 ring-emerald-400/30">
                    Escolha o estilo e o tamanho da nova estante — depois clique em <b>qualquer lugar livre do quarto (inclusive no meio!)</b> sem bater em outros móveis!
                  </p>

                  <div>
                    <div className="mb-1 flex justify-between text-[11px] font-bold">
                      <span className="text-white/75">Largura da nova estante:</span>
                      <span className="text-emerald-300">{newBcWidth.toFixed(2)} m</span>
                    </div>
                    <input
                      type="range"
                      min={MIN_BOOKCASE_W}
                      max={MAX_BOOKCASE_W}
                      step={0.12}
                      value={newBcWidth}
                      onChange={(e) => setNewBcWidth(Number(e.target.value))}
                      className="w-full cursor-pointer accent-emerald-400"
                    />
                  </div>

                  <div className="grid grid-cols-3 gap-1.5">
                    {[4, 5, 6].map((cnt) => (
                      <button
                        key={cnt}
                        type="button"
                        onClick={() => setNewBcShelves(cnt)}
                        className={`rounded-xl py-1.5 text-xs font-extrabold ${
                          newBcShelves === cnt
                            ? "bg-[#ffb627] text-[#141a38]"
                            : "bg-white/10 text-white/80"
                        }`}
                      >
                        {cnt} prateleiras
                      </button>
                    ))}
                  </div>

                  <div>
                    <p className="mb-1.5 text-[11px] font-bold text-white/75">Estilo da estante:</p>
                    <div className="grid grid-cols-2 gap-1.5">
                      {BOOKCASE_STYLES.map((st) => (
                        <button
                          key={st.key}
                          type="button"
                          onClick={() => setNewBcStyle(st.key)}
                          className={`flex items-center gap-2 rounded-xl px-2.5 py-2 text-left text-[11px] font-bold transition ${
                            newBcStyle === st.key
                              ? "bg-white text-[#141a38] ring-2 ring-[#ffb627]"
                              : "bg-white/8 text-white/85 hover:bg-white/14"
                          }`}
                        >
                          <span
                            className="h-4 w-4 shrink-0 rounded-full ring-1 ring-white/30"
                            style={{
                              background: `linear-gradient(135deg, ${st.swatch} 55%, ${st.accent} 100%)`,
                            }}
                          />
                          <span className="truncate">{st.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      handleStartNewBookcasePlacement(newBcStyle, newBcWidth, newBcShelves)
                    }
                    className="w-full rounded-xl bg-emerald-400 py-2.5 text-xs font-extrabold text-[#0c1a12] shadow-lg hover:bg-emerald-300"
                  >
                    Escolher lugar no quarto (inclusive no meio!)
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* MODAL INTERATIVO DA PAREDE OU ATRÁS DA PORTA: Buscar / Google / Criar pôster com IA */}
        {posterDialog && (
          <div
            className="absolute inset-0 z-40 flex items-center justify-center bg-black/65 p-4 backdrop-blur-xs"
            onClick={() => setPosterDialog(null)}
          >
            <div
              className="max-h-[90%] w-full max-w-md space-y-3 overflow-y-auto rounded-3xl bg-[#15131f] p-4 text-white shadow-2xl ring-1 ring-white/15"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-[family-name:var(--font-display)] flex items-center gap-1.5 text-base font-extrabold">
                    <Frame size={16} className="text-[#ffb627]" />
                    {posterDialog.editingPosterId
                      ? "Editar pôster / quadro"
                      : posterDialog.wall === "door"
                        ? "Pôster atrás da porta"
                        : "Colocar pôster na parede"}
                  </h3>
                  <p className="text-[11px] text-white/60">
                    {WALL_NAMES[posterDialog.wall]} · procure no Google, busque ou peça pra IA criar do zero!
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setPosterDialog(null)}
                  className="rounded-full bg-white/10 p-1.5 text-white/70 hover:text-white"
                >
                  <X size={16} />
                </button>
              </div>

              {/* Abas: Buscar / Google vs Criar Pôster com IA */}
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => setPosterMode("search")}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-extrabold transition ${
                    posterMode === "search"
                      ? "bg-[#ffb627] text-[#141a38]"
                      : "bg-white/10 text-white/75 hover:bg-white/15"
                  }`}
                >
                  <Globe size={13} /> Buscar / Google
                </button>
                <button
                  type="button"
                  onClick={() => setPosterMode("ai")}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-extrabold transition ${
                    posterMode === "ai"
                      ? "bg-purple-500 text-white"
                      : "bg-purple-500/18 text-purple-200 ring-1 ring-purple-400/35 hover:bg-purple-500/28"
                  }`}
                >
                  <Wand2 size={13} /> Criar pôster com IA
                </button>
              </div>

              {posterMode === "search" ? (
                <div className="space-y-2">
                  <input
                    type="text"
                    autoFocus
                    value={posterQuery}
                    onChange={(e) => setPosterQuery(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") void handleSearchPosterGoogle();
                    }}
                    placeholder="O que quer no pôster? (ex.: Resident Evil 2, Naruto, God of War…)"
                    className="w-full rounded-xl border border-white/15 bg-black/35 px-3 py-2 text-sm text-white outline-none focus:border-[#ffb627]"
                  />

                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      disabled={posterGoogleSearching || posterSearching}
                      onClick={() => void handleSearchPosterGoogle()}
                      className="inline-flex items-center gap-1 rounded-xl bg-sky-400 px-3 py-1.5 text-xs font-extrabold text-[#0b1326] disabled:opacity-55"
                    >
                      <Globe size={13} />
                      {posterGoogleSearching ? "Buscando Google..." : "Procurar no Google"}
                    </button>
                    <button
                      type="button"
                      disabled={posterSearching || posterGoogleSearching}
                      onClick={() => void handleSearchPosterArt()}
                      className="inline-flex items-center gap-1 rounded-xl bg-[#ffb627] px-2.5 py-1.5 text-xs font-extrabold text-[#141a38] disabled:opacity-55"
                    >
                      <Sparkles size={13} />
                      {posterSearching ? "Buscando..." : "Acervo Games"}
                    </button>
                    <a
                      href={`https://www.google.com/search?tbm=isch&q=${encodeURIComponent(
                        (posterQuery.trim() || "poster games hd") + " poster hd",
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-xl bg-white/10 px-2.5 py-1.5 text-xs font-bold text-white/90 hover:bg-white/18"
                    >
                      <ExternalLink size={12} /> Abrir Google Imagens
                    </a>
                    <input
                      ref={posterFileRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => void handlePosterFileUpload(e.target.files?.[0] ?? null)}
                    />
                    <button
                      type="button"
                      onClick={() => posterFileRef.current?.click()}
                      className="inline-flex items-center gap-1 rounded-xl bg-white/10 px-2.5 py-1.5 text-xs font-bold text-white/90 hover:bg-white/15"
                    >
                      <ImagePlus size={13} /> Subir foto
                    </button>
                  </div>

                  {posterResults.length > 0 && (
                    <div className="space-y-1">
                      <p className="text-[11px] font-bold text-white/65">
                        {posterResults.length} opções encontradas (tratamento HD automático ao salvar):
                      </p>
                      <div className="grid max-h-52 grid-cols-3 gap-1.5 overflow-y-auto pr-1">
                        {posterResults.map((r) => (
                          <button
                            key={r.url}
                            type="button"
                            onClick={() => setPosterImageUrl(r.url)}
                            className={`aspect-[3/4] overflow-hidden rounded-lg bg-black/40 ring-2 transition ${
                              posterImageUrl === r.url
                                ? "ring-[#ffb627]"
                                : "ring-transparent hover:ring-white/40"
                            }`}
                          >
                            <img
                              src={r.url}
                              alt={r.label}
                              className="h-full w-full object-cover"
                              referrerPolicy="no-referrer"
                            />
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  <input
                    type="url"
                    value={posterImageUrl.startsWith("data:") ? "" : posterImageUrl}
                    onChange={(e) => setPosterImageUrl(e.target.value)}
                    placeholder="Ou cola o link de qualquer imagem do Google aqui"
                    className="w-full rounded-xl border border-white/15 bg-black/35 px-3 py-1.5 text-xs text-white outline-none focus:border-[#ffb627]"
                  />
                </div>
              ) : (
                <div className="space-y-2.5">
                  <textarea
                    rows={3}
                    autoFocus
                    value={posterAiPrompt}
                    onChange={(e) => setPosterAiPrompt(e.target.value)}
                    placeholder="Descreve o pôster que a IA vai criar! Ex.: Naruto dirigindo um Nissan Skyline pulando de uma ponte à noite..."
                    className="w-full resize-none rounded-xl border border-purple-400/30 bg-black/35 px-3 py-2 text-xs text-white outline-none focus:border-purple-400"
                  />

                  <div>
                    <p className="mb-1.5 text-[11px] font-bold text-white/75">Estilo da arte:</p>
                    <div className="grid grid-cols-3 gap-1.5">
                      {POSTER_AI_STYLES.map((st) => (
                        <button
                          key={st.key}
                          type="button"
                          onClick={() => setPosterAiStyle(st.key)}
                          className={`rounded-xl px-2 py-2 text-center transition ${
                            posterAiStyle === st.key
                              ? "bg-purple-500 text-white ring-2 ring-purple-300"
                              : "bg-white/10 text-white/80 hover:bg-white/15"
                          }`}
                        >
                          <p className="text-[11px] font-extrabold">{st.label}</p>
                          <p className="mt-0.5 text-[9px] opacity-75">{st.desc}</p>
                        </button>
                      ))}
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={posterGeneratingAi}
                    onClick={() => void handleGeneratePosterAI()}
                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-purple-500 to-fuchsia-500 py-2.5 text-xs font-extrabold text-white shadow-lg disabled:opacity-60"
                  >
                    <Wand2 size={14} />
                    {posterGeneratingAi
                      ? "Gemini IA pintando seu pôster em HD..."
                      : "Gerar pôster exclusivo com IA"}
                  </button>

                  {posterImageUrl && (
                    <div className="flex items-center gap-2.5 rounded-xl bg-white/6 p-2">
                      <img
                        src={posterImageUrl}
                        alt="Prévia do pôster gerado pela IA"
                        className="h-20 w-16 rounded-lg object-cover ring-1 ring-purple-400/50"
                      />
                      <div className="text-[11px] text-white/80">
                        <p className="font-extrabold text-emerald-300">
                          {posterAiEngine === "nano-banana"
                            ? "Arte pronta em HD · Nano Banana (Gemini)!"
                            : "Arte pronta em HD (sem marca d'água)!"}
                        </p>
                        {posterAiEngine === "free" && (
                          <p className="mt-0.5 text-[10px] leading-snug text-amber-200/85">
                            Modo gratuito usado porque o Nano Banana do Google AI exige faturamento ativo na chave Gemini.
                          </p>
                        )}
                        <p className="mt-0.5 text-white/60">
                          Escolha tamanho, moldura e luz abaixo e clique em Pendurar.
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {posterError && (
                <p className="text-[11px] font-semibold text-amber-300">{posterError}</p>
              )}

              {/* Tamanho do pôster / quadro */}
              <div>
                <p className="mb-1.5 text-[11px] font-bold text-white/70">Tamanho:</p>
                <div className="grid grid-cols-4 gap-1">
                  {(["small", "medium", "large", "wide"] as PosterSizeKey[]).map((sk) => (
                    <button
                      key={sk}
                      type="button"
                      onClick={() => setPosterSize(sk)}
                      className={`rounded-lg py-1.5 text-[11px] font-bold ${
                        posterSize === sk
                          ? "bg-[#ffb627] text-[#141a38]"
                          : "bg-white/10 text-white/75"
                      }`}
                    >
                      {POSTER_SIZES[sk].label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Moldura + Iluminação dedicada do pôster */}
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white/6 p-2.5">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setPosterFramed((v) => !v)}
                    className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${
                      posterFramed
                        ? "bg-white text-[#141a38]"
                        : "bg-white/10 text-white/75"
                    }`}
                  >
                    {posterFramed ? "Quadro c/ moldura" : "Pôster sem moldura"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setPosterLit((v) => !v)}
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold ${
                      posterLit
                        ? "bg-[#ffb627]/25 text-[#ffd166] ring-1 ring-[#ffb627]/50"
                        : "bg-white/10 text-white/65"
                    }`}
                  >
                    <Lightbulb size={12} /> {posterLit ? "Iluminado" : "Sem luz"}
                  </button>
                </div>

                {posterLit && (
                  <div className="flex items-center gap-1">
                    {ROOM_LEDS.map((led) => (
                      <button
                        key={led.key}
                        type="button"
                        title={`Cor da luz: ${led.label}`}
                        onClick={() => setPosterLightColor(led.color)}
                        className={`h-4 w-4 rounded-full ${
                          posterLightColor === led.color ? "scale-115 ring-2 ring-white" : "opacity-70"
                        }`}
                        style={{ backgroundColor: led.color }}
                      />
                    ))}
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between gap-2 pt-1">
                {posterDialog.editingPosterId ? (
                  <button
                    type="button"
                    onClick={handleDeleteWallPoster}
                    className="inline-flex items-center gap-1 rounded-xl bg-rose-500/20 px-3 py-2 text-xs font-bold text-rose-200 ring-1 ring-rose-400/30 hover:bg-rose-500/35"
                  >
                    <Trash2 size={13} /> Remover pôster
                  </button>
                ) : (
                  <span />
                )}
                <button
                  type="button"
                  disabled={posterSavingHd}
                  onClick={() => void handleSaveWallPoster()}
                  className="rounded-xl bg-[#ffb627] px-4 py-2 text-xs font-extrabold text-[#141a38] disabled:opacity-60"
                >
                  {posterSavingHd
                    ? "Tratando em HD..."
                    : posterDialog.editingPosterId
                      ? "Salvar pôster HD"
                      : posterDialog.wall === "door"
                        ? "Colocar atrás da porta (HD)"
                        : "Pendurar na parede (HD)"}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* MODAL INTERATIVO DE ACTION FIGURES 3D (Agumon na mesa do PC + criar qualquer personagem!) */}
        {figureDialog && (
          <div
            className="absolute inset-0 z-40 flex items-center justify-center bg-black/65 p-4 backdrop-blur-xs"
            onClick={() => setFigureDialog(null)}
          >
            <div
              className="max-h-[90%] w-full max-w-md space-y-3 overflow-y-auto rounded-3xl bg-[#15131f] p-4 text-white shadow-2xl ring-1 ring-amber-400/35"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-[family-name:var(--font-display)] flex items-center gap-1.5 text-base font-extrabold text-amber-300">
                    <Sparkles size={16} />
                    Action Figures 3D do Quarto
                  </h3>
                  <p className="text-[11px] text-white/65">
                    Crie qualquer Action Figure 3D com a IA e coloque onde quiser no quarto!
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setFigureDialog(null)}
                  className="rounded-full bg-white/10 p-1.5 text-white/70 hover:text-white"
                >
                  <X size={16} />
                </button>
              </div>

              {selectedFigure?.preset === "agumon" && (
                <div className="rounded-2xl bg-amber-500/15 p-3 text-xs leading-relaxed text-amber-100 ring-1 ring-amber-400/40">
                  <p className="font-extrabold text-amber-300">
                    🦖 Agumon 3D (Exemplo de colecionador!)
                  </p>
                  <p className="mt-1 text-[11px] text-white/85">
                    Esse Agumon fica na mesa do PC pra te lembrar que você pode <b>criar o Action Figure 3D do personagem que quiser</b> e colocar na mesa, nas prateleiras, no criado-mudo ou em cima das estantes!
                  </p>
                </div>
              )}

              {selectedFigure && (
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      setFigureDialog((d) => (d ? { ...d, tab: "edit" } : null))
                    }
                    className={`rounded-xl py-2 text-xs font-extrabold transition ${
                      figureDialog.tab === "edit"
                        ? "bg-[#ffb627] text-[#141a38]"
                        : "bg-white/10 text-white/75"
                    }`}
                  >
                    Editar {selectedFigure.name.slice(0, 16)}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setFigureDialog((d) => (d ? { ...d, tab: "create" } : null))
                    }
                    className={`rounded-xl py-2 text-xs font-extrabold transition ${
                      figureDialog.tab === "create"
                        ? "bg-emerald-400 text-[#0c1a12]"
                        : "bg-emerald-500/18 text-emerald-200 ring-1 ring-emerald-400/35"
                    }`}
                  >
                    + Criar novo Action Figure
                  </button>
                </div>
              )}

              {figureDialog.tab === "edit" && selectedFigure ? (
                <div className="space-y-3">
                  <div>
                    <div className="mb-1 flex justify-between text-[11px] font-bold">
                      <span className="text-white/75">Tamanho do Action Figure:</span>
                      <span className="text-[#ffd166]">
                        {Math.round((selectedFigure.scale || 1) * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.65}
                      max={1.85}
                      step={0.05}
                      value={selectedFigure.scale || 1}
                      onChange={(e) => {
                        const sc = Number(e.target.value);
                        setRoom((prev) => ({
                          ...prev,
                          actionFigures: prev.actionFigures.map((f) =>
                            f.id === selectedFigure.id ? { ...f, scale: sc } : f,
                          ),
                        }));
                      }}
                      className="w-full cursor-pointer accent-[#ffb627]"
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        setRoom((prev) => ({
                          ...prev,
                          actionFigures: prev.actionFigures.map((f) =>
                            f.id === selectedFigure.id ? { ...f, rotY: f.rotY - Math.PI / 4 } : f,
                          ),
                        }))
                      }
                      className="inline-flex items-center gap-1 rounded-xl bg-white/10 px-3 py-1.5 text-xs font-bold hover:bg-white/18"
                    >
                      <RotateCcw size={13} /> Girar -45°
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setRoom((prev) => ({
                          ...prev,
                          actionFigures: prev.actionFigures.map((f) =>
                            f.id === selectedFigure.id ? { ...f, rotY: f.rotY + Math.PI / 4 } : f,
                          ),
                        }))
                      }
                      className="inline-flex items-center gap-1 rounded-xl bg-white/10 px-3 py-1.5 text-xs font-bold hover:bg-white/18"
                    >
                      <RotateCw size={13} /> Girar +45°
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const { x: _x, y: _y, z: _z, rotY: _r, ...rest } = selectedFigure;
                        setFigureDialog(null);
                        setPendingFigure({
                          mode: "move",
                          movingId: selectedFigure.id,
                          figure: rest,
                        });
                        setRoomToast(
                          "Clique na mesa, prateleira, criado-mudo ou topo da estante pra mover o Action Figure!",
                        );
                      }}
                      className="inline-flex items-center gap-1 rounded-xl bg-emerald-500/20 px-3 py-1.5 text-xs font-extrabold text-emerald-200 ring-1 ring-emerald-400/40"
                    >
                      <Move size={13} /> Colocar em outro lugar
                    </button>
                  </div>

                  <div className="flex items-center justify-between border-t border-white/10 pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        setRoom((prev) => ({
                          ...prev,
                          actionFigures: prev.actionFigures.filter(
                            (f) => f.id !== selectedFigure.id,
                          ),
                        }));
                        setFigureDialog(null);
                        setRoomToast(`Action Figure “${selectedFigure.name}” removido do quarto.`);
                      }}
                      className="inline-flex items-center gap-1 rounded-xl bg-rose-500/20 px-3 py-2 text-xs font-bold text-rose-200 ring-1 ring-rose-400/30 hover:bg-rose-500/35"
                    >
                      <Trash2 size={13} /> Remover do quarto
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setFigureDialog({ tab: "create", editingFigureId: selectedFigure.id })
                      }
                      className="rounded-xl bg-[#ffb627] px-4 py-2 text-xs font-extrabold text-[#141a38]"
                    >
                      + Criar outro Action Figure
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-2.5">
                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      autoFocus
                      value={figurePrompt}
                      onChange={(e) => setFigurePrompt(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") void handleSearchFigureImages();
                      }}
                      placeholder="Ex.: Agumon, Cloud Strife, Kratos, Goku, Sonic, Pikachu..."
                      className="min-w-0 flex-1 rounded-xl border border-amber-400/30 bg-black/35 px-3 py-2 text-xs text-white outline-none focus:border-amber-400"
                    />
                    <button
                      type="button"
                      disabled={figureSearching}
                      onClick={() => void handleSearchFigureImages()}
                      className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-sky-400 px-3 py-2 text-xs font-extrabold text-[#0b1326] disabled:opacity-60"
                    >
                      <Globe size={13} />
                      {figureSearching ? "Buscando..." : "Procurar"}
                    </button>
                  </div>

                  {/* Resultados de imagens encontradas na internet pra virar Action Figure 3D recortado! */}
                  {figureWebResults.length > 0 && (
                    <div className="space-y-1">
                      <p className="text-[11px] font-bold text-white/65">
                        Escolha a imagem (fundo recortado automaticamente pro 3D!):
                      </p>
                      <div className="grid max-h-44 grid-cols-4 gap-1.5 overflow-y-auto pr-1">
                        {figureWebResults.map((r) => (
                          <button
                            key={r.url}
                            type="button"
                            disabled={figureProcessingImg}
                            onClick={() => void handlePickFigureWebImage(r.url)}
                            className="aspect-square overflow-hidden rounded-lg bg-white/10 p-0.5 ring-2 ring-transparent transition hover:ring-amber-400"
                          >
                            <img
                              src={r.url}
                              alt={r.label}
                              className="h-full w-full rounded object-contain"
                              referrerPolicy="no-referrer"
                            />
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Upload do PC/celular ou link direto da imagem */}
                  <div className="space-y-1.5 rounded-xl bg-white/5 p-2.5">
                    <input
                      ref={figureFileRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => void handleFigureRefUpload(e.target.files?.[0] ?? null)}
                    />
                    <button
                      type="button"
                      disabled={figureProcessingImg}
                      onClick={() => figureFileRef.current?.click()}
                      className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-white/25 bg-black/25 py-2 text-xs font-bold text-white/90 hover:border-amber-400"
                    >
                      <ImagePlus size={14} /> Enviar foto do PC ou celular
                    </button>
                    <div className="flex gap-1.5">
                      <input
                        type="url"
                        value={figureLinkInput}
                        onChange={(e) => setFigureLinkInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") void handleFigureUrlImport();
                        }}
                        placeholder="Ou cola o link (URL) da imagem aqui..."
                        className="min-w-0 flex-1 rounded-xl border border-white/15 bg-black/35 px-2.5 py-1.5 text-xs text-white outline-none focus:border-amber-400"
                      />
                      <button
                        type="button"
                        disabled={!figureLinkInput.trim() || figureProcessingImg}
                        onClick={() => void handleFigureUrlImport()}
                        className="shrink-0 rounded-xl bg-white/12 px-2.5 py-1.5 text-xs font-bold text-white hover:bg-white/20 disabled:opacity-45"
                      >
                        Usar link
                      </button>
                    </div>
                  </div>

                  {/* Prévia do recorte 3D + Plaquinha do pedestal + Cor da base */}
                  {figureProcessingImg && (
                    <p className="text-center text-xs font-bold text-amber-300">
                      Tratando imagem em HD (1024px) e recortando fundo...
                    </p>
                  )}

                  {figureCutoutUrl && !figureProcessingImg && (
                    <div className="flex items-center gap-3 rounded-2xl bg-amber-500/12 p-2.5 ring-1 ring-amber-400/40">
                      <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl bg-[#0e1018] p-1 ring-1 ring-white/15">
                        <img
                          src={figureCutoutUrl}
                          alt="Prévia do Action Figure 3D"
                          className="h-full w-full object-contain"
                        />
                      </div>
                      <div className="min-w-0 flex-1 space-y-1.5">
                        <input
                          type="text"
                          maxLength={18}
                          value={figurePlaqueInput}
                          onChange={(e) => setFigurePlaqueInput(e.target.value)}
                          placeholder="Nome na plaquinha do pedestal"
                          className="w-full rounded-lg border border-white/15 bg-black/40 px-2 py-1 text-xs font-bold text-amber-200 uppercase outline-none focus:border-amber-400"
                        />
                        <div className="flex items-center gap-1.5">
                          <span className="text-[10px] text-white/65">Aro base:</span>
                          {ROOM_LEDS.map((led) => (
                            <button
                              key={led.key}
                              type="button"
                              onClick={() => setFigureAccentColor(led.color)}
                              className={`h-4 w-4 rounded-full ${
                                figureAccentColor === led.color ? "scale-115 ring-2 ring-white" : "opacity-70"
                              }`}
                              style={{ backgroundColor: led.color }}
                            />
                          ))}
                        </div>
                      </div>
                    </div>
                  )}

                  {figureError && (
                    <p className="text-[11px] font-semibold text-amber-300">{figureError}</p>
                  )}

                  <button
                    type="button"
                    disabled={!figureCutoutUrl || figureProcessingImg}
                    onClick={handleConfirmCreateFigure}
                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#ffb627] py-2.5 text-xs font-extrabold text-[#141a38] shadow-lg disabled:opacity-45"
                  >
                    <Sparkles size={14} />
                    Criar Action Figure 3D e escolher onde colocar
                  </button>

                  {!room.actionFigures.some((f) => f.preset === "agumon") && (
                    <button
                      type="button"
                      onClick={() => {
                        setRoom((prev) => ({
                          ...prev,
                          actionFigures: [...prev.actionFigures, createDefaultAgumonFigure()],
                        }));
                        setFigureDialog(null);
                        setRoomToast("Agumon 3D restaurado em cima da mesa do PC!");
                      }}
                      className="w-full rounded-xl bg-white/8 py-2 text-[11px] font-bold text-white/80 hover:bg-white/14"
                    >
                      🦖 Restaurar Agumon 3D na mesa do PC
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {/* MODAL INTERATIVO DA TELA DO PC GAMER: Papel de parede + brilho de tela ligada */}
        {pcDialogOpen && (
          <div
            className="absolute inset-0 z-40 flex items-center justify-center bg-black/65 p-4 backdrop-blur-xs"
            onClick={() => setPcDialogOpen(false)}
          >
            <div
              className="max-h-[90%] w-full max-w-md space-y-3 overflow-y-auto rounded-3xl bg-[#15131f] p-4 text-white shadow-2xl ring-1 ring-white/15"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-[family-name:var(--font-display)] flex items-center gap-1.5 text-base font-extrabold">
                    <Monitor size={16} className="text-[#38bdf8]" />
                    Tela do PC Gamer
                  </h3>
                  <p className="text-[11px] text-white/60">
                    Escolha o papel de parede e a cor do brilho emitido pelo monitor!
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setPcDialogOpen(false)}
                  className="rounded-full bg-white/10 p-1.5 text-white/70 hover:text-white"
                >
                  <X size={16} />
                </button>
              </div>

              <div className="space-y-2">
                <input
                  type="text"
                  autoFocus
                  value={pcQuery}
                  onChange={(e) => setPcQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") void handleSearchPcWallpaper();
                  }}
                  placeholder="Buscar papel de parede (ex.: Cyberpunk, Zelda, Elden Ring…)"
                  className="w-full rounded-xl border border-white/15 bg-black/35 px-3 py-2 text-sm text-white outline-none focus:border-[#38bdf8]"
                />

                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    disabled={pcSearching}
                    onClick={() => void handleSearchPcWallpaper()}
                    className="inline-flex items-center gap-1 rounded-xl bg-[#38bdf8] px-3 py-1.5 text-xs font-extrabold text-[#0b1326] disabled:opacity-55"
                  >
                    <Sparkles size={13} />
                    {pcSearching ? "Buscando..." : "Buscar wallpapers (IA)"}
                  </button>
                  <input
                    ref={pcFileRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => void handlePcFileUpload(e.target.files?.[0] ?? null)}
                  />
                  <button
                    type="button"
                    onClick={() => pcFileRef.current?.click()}
                    className="inline-flex items-center gap-1 rounded-xl bg-white/10 px-2.5 py-1.5 text-xs font-bold text-white/90 hover:bg-white/15"
                  >
                    <ImagePlus size={13} /> Subir do PC/celular
                  </button>
                </div>

                {pcResults.length > 0 && (
                  <div className="space-y-1">
                    <p className="text-[11px] font-bold text-white/65">
                      {pcResults.length} opções encontradas:
                    </p>
                    <div className="grid max-h-52 grid-cols-2 gap-1.5 overflow-y-auto pr-1">
                      {pcResults.map((r) => (
                        <button
                          key={r.url}
                          type="button"
                          onClick={() => setPcDraftUrl(r.url)}
                          className={`aspect-video overflow-hidden rounded-lg bg-black/40 ring-2 transition ${
                            pcDraftUrl === r.url
                              ? "ring-[#38bdf8]"
                              : "ring-transparent hover:ring-white/40"
                          }`}
                        >
                          <img
                            src={r.url}
                            alt={r.label}
                            className="h-full w-full object-cover"
                            referrerPolicy="no-referrer"
                          />
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <input
                  type="url"
                  value={pcDraftUrl.startsWith("data:") ? "" : pcDraftUrl}
                  onChange={(e) => setPcDraftUrl(e.target.value)}
                  placeholder="Ou cola link direto da imagem (deixe vazio pro padrão)"
                  className="w-full rounded-xl border border-white/15 bg-black/35 px-3 py-1.5 text-xs text-white outline-none focus:border-[#38bdf8]"
                />
                {pcError && <p className="text-[11px] font-semibold text-amber-300">{pcError}</p>}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white/6 p-2.5">
                <button
                  type="button"
                  onClick={() => setPcDraftTaskbar((v) => !v)}
                  className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${
                    pcDraftTaskbar
                      ? "bg-white text-[#141a38]"
                      : "bg-white/10 text-white/75"
                  }`}
                >
                  {pcDraftTaskbar ? "Barra de tarefas ligada" : "Só papel de parede"}
                </button>
                <div className="flex items-center gap-1.5">
                  <span className="text-[11px] text-white/65">Brilho da tela:</span>
                  {ROOM_LEDS.map((led) => (
                    <button
                      key={led.key}
                      type="button"
                      title={`Cor do brilho: ${led.label}`}
                      onClick={() => setPcDraftGlow(led.color)}
                      className={`h-4 w-4 rounded-full ${
                        pcDraftGlow === led.color ? "scale-115 ring-2 ring-white" : "opacity-70"
                      }`}
                      style={{ backgroundColor: led.color }}
                    />
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setPcDraftUrl("")}
                  className="rounded-xl bg-white/10 px-3 py-2 text-xs font-bold text-white/75 hover:bg-white/15"
                >
                  Papel padrão
                </button>
                <button
                  type="button"
                  disabled={pcSavingHd}
                  onClick={() => void handleSavePcWallpaper()}
                  className="rounded-xl bg-[#38bdf8] px-4 py-2 text-xs font-extrabold text-[#0b1326] disabled:opacity-60"
                >
                  {pcSavingHd ? "Tratando em HD..." : "Aplicar na tela (HD)"}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Gaveta lateral: Minha coleção + Quero zerar (dentro do viewport pra funcionar em Fullscreen!) */}
        {drawerOpen && (
          <div
            className={`${isFullscreen ? "absolute" : "fixed"} inset-0 z-50 flex justify-end bg-black/65 backdrop-blur-sm`}
            onClick={() => setDrawerOpen(false)}
          >
          <div
            className="flex h-full w-full max-w-md flex-col overflow-hidden bg-[var(--surface)] text-[var(--text)] shadow-2xl ring-1 ring-[var(--border)]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[var(--border)]/60 px-5 py-4">
              <div>
                <h3 className="font-[family-name:var(--font-display)] text-lg font-extrabold">
                  Guardar na estante 3D
                </h3>
                <p className="text-xs text-[var(--dim)]">
                  Escolhe um jogo e clica em qualquer ponto da madeira pra posicionar livremente!
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="rounded-full bg-[var(--surface-2)] p-2 text-[var(--dim)] hover:text-[var(--text)]"
              >
                <X size={18} />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2 px-5 pt-3">
              <button
                type="button"
                onClick={() => setDrawerTab("collection")}
                className={`rounded-xl py-2 text-xs font-extrabold transition ${
                  drawerTab === "collection"
                    ? "bg-[#ffb627] text-[#141a38]"
                    : "bg-[var(--surface-2)] text-[var(--dim)]"
                }`}
              >
                Minha coleção ({games.length})
              </button>
              <button
                type="button"
                onClick={() => setDrawerTab("wishlist")}
                className={`rounded-xl py-2 text-xs font-extrabold transition ${
                  drawerTab === "wishlist"
                    ? "bg-[#fb7185] text-[#141a38]"
                    : "bg-[var(--surface-2)] text-[var(--dim)]"
                }`}
              >
                Quero zerar ({room.wishlist.length})
              </button>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
              <label className="relative block">
                <Search
                  size={16}
                  className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[var(--dim)]"
                />
                <input
                  type="search"
                  value={drawerQuery}
                  onChange={(e) => setDrawerQuery(e.target.value)}
                  placeholder="Filtrar jogos…"
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-2)] py-2 pr-3 pl-9 text-sm outline-none focus:border-[var(--accent)]"
                />
              </label>

              {drawerTab === "collection" ? (
                <ul className="space-y-2">
                  {filteredCollection.map((g) => {
                    const placedShelf = placedCollectionMap.get(g.id);
                    const cover = coverOf(g);
                    const sb = sectionBadge(g.section);
                    return (
                      <li
                        key={g.id}
                        className="flex items-center gap-3 rounded-2xl bg-[var(--surface-2)]/70 p-2.5 ring-1 ring-[var(--border)]/40"
                      >
                        <div className="h-14 w-11 shrink-0 overflow-hidden rounded-lg bg-[#141a38]">
                          {cover ? (
                            <img src={cover} alt="" className="h-full w-full object-cover" />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center text-white/50">
                              <Gamepad2 size={16} />
                            </div>
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-bold">{g.title}</p>
                          <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-[var(--dim)]">
                            <span
                              className="rounded-full px-1.5 py-0.2 font-extrabold text-[#141a38]"
                              style={{ backgroundColor: sb.color }}
                            >
                              {sb.label}
                            </span>
                            {g.platform && <span>{g.platform}</span>}
                            {placedShelf != null && (
                              <span className="text-emerald-400">· Já na P{placedShelf + 1}</span>
                            )}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setDrawerOpen(false);
                            setPendingNew({
                              source: "collection",
                              gameId: g.id,
                              title: g.title,
                              preset: "spine",
                            });
                            setRoomToast(`Clica em qualquer ponto da madeira pra colocar “${g.title}”!`);
                          }}
                          className="shrink-0 rounded-xl bg-[var(--accent)] px-3 py-1.5 text-xs font-extrabold text-[var(--on-accent)]"
                        >
                          Colocar
                        </button>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <div className="space-y-4">
                  <div className="space-y-2.5 rounded-2xl bg-[var(--surface-2)]/80 p-3.5 ring-1 ring-[var(--border)]/50">
                    <p className="flex items-center gap-1.5 text-xs font-extrabold tracking-wide text-[#fb7185] uppercase">
                      <Sparkles size={14} /> Novo jogo que quero zerar
                    </p>
                    <input
                      type="text"
                      value={wishTitle}
                      onChange={(e) => setWishTitle(e.target.value)}
                      placeholder="Nome do jogo (ex.: Chrono Trigger, Silent Hill 2…)"
                      className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm outline-none focus:border-[#fb7185]"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        value={wishPlatform}
                        onChange={(e) => setWishPlatform(e.target.value)}
                        placeholder="Console (ex.: SNES, PS2, Switch 2)"
                        className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs outline-none focus:border-[#fb7185]"
                      />
                      <select
                        value={wishFormat}
                        onChange={(e) => setWishFormat(e.target.value as BoxFormatKey | "auto")}
                        className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-2.5 py-2 text-xs outline-none focus:border-[#fb7185]"
                      >
                        <option value="auto">Caixinha automática</option>
                        {BOX_FORMATS.map((f) => (
                          <option key={f.key} value={f.key}>
                            {f.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        disabled={wishSearching}
                        onClick={() => void handleSearchWishCover()}
                        className="inline-flex items-center gap-1 rounded-xl bg-[#ffb627] px-3 py-1.5 text-xs font-extrabold text-[#141a38] disabled:opacity-60"
                      >
                        <Search size={13} />
                        {wishSearching ? "Pesquisando IA..." : "Buscar capa, contracapa e disco (IA)"}
                      </button>
                      <input
                        ref={wishFileRef}
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => void handleWishFileUpload(e.target.files?.[0] ?? null, "front")}
                      />
                      <button
                        type="button"
                        onClick={() => wishFileRef.current?.click()}
                        className="inline-flex items-center gap-1 rounded-xl bg-[var(--surface)] px-2.5 py-1.5 text-xs font-bold ring-1 ring-[var(--border)]"
                      >
                        <ImagePlus size={13} /> Subir capa
                      </button>
                    </div>

                    {wishDiscNote && (
                      <p className="rounded-xl bg-[#ffb627]/12 px-2.5 py-1.5 text-[11px] font-bold text-[#ffd166] ring-1 ring-[#ffb627]/35">
                        {wishDiscNote}
                      </p>
                    )}

                    {wishResults.length > 0 && (
                      <div>
                        <p className="mb-1 text-[11px] font-bold text-[var(--dim)]">Capa frontal:</p>
                        <div className="grid grid-cols-3 gap-1.5">
                          {wishResults.map((r) => (
                            <button
                              key={r.url}
                              type="button"
                              onClick={() => setWishCoverUrl(r.url)}
                              className={`aspect-[3/4] overflow-hidden rounded-lg bg-black/40 ring-2 transition ${
                                wishCoverUrl === r.url
                                  ? "ring-[#ffb627]"
                                  : "ring-transparent hover:ring-white/40"
                              }`}
                            >
                              <img
                                src={r.url}
                                alt={r.label}
                                className="h-full w-full object-cover"
                                referrerPolicy="no-referrer"
                              />
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    <input
                      type="url"
                      value={wishCoverUrl}
                      onChange={(e) => setWishCoverUrl(e.target.value)}
                      placeholder="Link da capa frontal (ou use os botões acima)"
                      className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs outline-none focus:border-[#fb7185]"
                    />

                    {/* Seção Contracapa: busca real + gerar com IA + upload do dispositivo + link */}
                    <div className="space-y-2 rounded-xl bg-[var(--surface)]/70 p-2.5 ring-1 ring-[var(--border)]/50">
                      <div className="flex flex-wrap items-center justify-between gap-1.5">
                        <p className="text-[11px] font-extrabold text-[var(--text)]">
                          Contracapa {wishBackIsAi ? "(criada pela IA)" : ""}
                        </p>
                        <div className="flex flex-wrap items-center gap-1">
                          <button
                            type="button"
                            disabled={wishGeneratingBack}
                            onClick={() => void handleGenerateAiBackCover()}
                            className="inline-flex items-center gap-1 rounded-lg bg-indigo-500/25 px-2 py-1 text-[11px] font-bold text-indigo-200 ring-1 ring-indigo-400/40 hover:bg-indigo-500/35 disabled:opacity-50"
                          >
                            <Sparkles size={11} />
                            {wishGeneratingBack ? "Criando..." : "Criar com IA"}
                          </button>
                          <input
                            ref={wishBackFileRef}
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) =>
                              void handleWishFileUpload(e.target.files?.[0] ?? null, "back")
                            }
                          />
                          <button
                            type="button"
                            onClick={() => wishBackFileRef.current?.click()}
                            className="inline-flex items-center gap-1 rounded-lg bg-[var(--surface-2)] px-2 py-1 text-[11px] font-bold ring-1 ring-[var(--border)]"
                          >
                            <ImagePlus size={11} /> Subir foto
                          </button>
                        </div>
                      </div>

                      {wishBackResults.length > 0 && (
                        <div className="grid grid-cols-3 gap-1.5">
                          {wishBackResults.map((b) => (
                            <button
                              key={b.url}
                              type="button"
                              onClick={() => {
                                setWishBackCoverUrl(b.url);
                                setWishBackIsAi(false);
                              }}
                              className={`aspect-[3/4] overflow-hidden rounded-lg bg-black/40 ring-2 transition ${
                                wishBackCoverUrl === b.url
                                  ? "ring-[#fb7185]"
                                  : "ring-transparent hover:ring-white/40"
                              }`}
                            >
                              <img
                                src={b.url}
                                alt={b.label}
                                className="h-full w-full object-cover"
                                referrerPolicy="no-referrer"
                              />
                            </button>
                          ))}
                        </div>
                      )}

                      {wishBackCoverUrl && (
                        <div className="flex items-center gap-2">
                          <img
                            src={wishBackCoverUrl}
                            alt="Prévia da contracapa"
                            className="h-14 w-11 rounded-md object-cover ring-1 ring-white/20"
                            referrerPolicy="no-referrer"
                          />
                          <span className="text-[11px] text-[var(--dim)]">
                            {wishBackIsAi
                              ? "Contracapa gerada pela IA pronta!"
                              : "Contracapa selecionada."}
                          </span>
                        </div>
                      )}

                      <input
                        type="url"
                        value={wishBackCoverUrl.startsWith("data:") ? "" : wishBackCoverUrl}
                        onChange={(e) => {
                          setWishBackCoverUrl(e.target.value);
                          setWishBackIsAi(false);
                        }}
                        placeholder="Ou cola link da contracapa (opcional)"
                        className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-2.5 py-1.5 text-xs outline-none focus:border-[#fb7185]"
                      />
                    </div>

                    {/* Seção Mídia / Discos (PS1 1 CD vs multi-CD · PS2 1 DVD vs 2 DVDs · imagem do disco) */}
                    <div className="space-y-2 rounded-xl bg-[var(--surface)]/70 p-2.5 ring-1 ring-[var(--border)]/50">
                      <div className="flex flex-wrap items-center justify-between gap-1.5">
                        <p className="flex items-center gap-1 text-[11px] font-extrabold text-[var(--text)]">
                          <Disc3 size={12} /> Discos & Arte do CD/DVD
                        </p>
                        <select
                          value={String(wishDiscCount)}
                          onChange={(e) =>
                            setWishDiscCount(
                              e.target.value === "auto"
                                ? "auto"
                                : (Number(e.target.value) as 1 | 2 | 3 | 4),
                            )
                          }
                          className="rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-2 py-1 text-[11px] font-bold outline-none"
                        >
                          <option value="auto">
                            Automático IA ({wishDetectedDiscCount}{" "}
                            {wishDetectedDiscCount === 1 ? "disco" : "discos"})
                          </option>
                          <option value="1">1 disco (caixa fina/padrão)</option>
                          <option value="2">2 discos (caixa dupla)</option>
                          <option value="3">3 discos (PS1 dupla)</option>
                          <option value="4">4 discos (PS1 dupla)</option>
                        </select>
                      </div>

                      {wishDiscResults.length > 0 && (
                        <div className="grid grid-cols-4 gap-1.5">
                          {wishDiscResults.map((d) => (
                            <button
                              key={d.url}
                              type="button"
                              onClick={() => setWishDiscArtUrl(d.url)}
                              className={`aspect-square overflow-hidden rounded-full bg-black/40 ring-2 transition ${
                                wishDiscArtUrl === d.url
                                  ? "ring-[#ffb627]"
                                  : "ring-transparent hover:ring-white/40"
                              }`}
                            >
                              <img
                                src={d.url}
                                alt={d.label}
                                className="h-full w-full object-cover"
                                referrerPolicy="no-referrer"
                              />
                            </button>
                          ))}
                        </div>
                      )}

                      <div className="flex items-center gap-1.5">
                        <input
                          type="url"
                          value={wishDiscArtUrl.startsWith("data:") ? "" : wishDiscArtUrl}
                          onChange={(e) => setWishDiscArtUrl(e.target.value)}
                          placeholder="Link da arte do CD/DVD (opcional)"
                          className="min-w-0 flex-1 rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-2.5 py-1.5 text-xs outline-none focus:border-[#fb7185]"
                        />
                        <input
                          ref={wishDiscFileRef}
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) =>
                            void handleWishFileUpload(e.target.files?.[0] ?? null, "disc")
                          }
                        />
                        <button
                          type="button"
                          onClick={() => wishDiscFileRef.current?.click()}
                          className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[var(--surface-2)] px-2 py-1.5 text-[11px] font-bold ring-1 ring-[var(--border)]"
                        >
                          <ImagePlus size={11} /> Foto disco
                        </button>
                      </div>
                    </div>

                    {wishError && (
                      <p className="text-xs font-semibold text-rose-400">{wishError}</p>
                    )}

                    <button
                      type="button"
                      onClick={() => void handleCreateWishlistGame()}
                      className="w-full rounded-xl bg-[#fb7185] py-2 text-xs font-extrabold text-[#141a38] shadow"
                    >
                      Salvar em “Quero zerar” e colocar na estante
                    </button>
                  </div>

                  {filteredWishlist.length > 0 ? (
                    <ul className="space-y-2">
                      {filteredWishlist.map((w) => {
                        const placedShelf = placedWishlistMap.get(w.id);
                        return (
                          <li
                            key={w.id}
                            className="flex items-center gap-3 rounded-2xl bg-[var(--surface-2)]/70 p-2.5 ring-1 ring-[var(--border)]/40"
                          >
                            <div className="h-14 w-11 shrink-0 overflow-hidden rounded-lg bg-[#141a38]">
                              {w.coverUrl ? (
                                <img src={w.coverUrl} alt="" className="h-full w-full object-cover" />
                              ) : (
                                <div className="flex h-full w-full items-center justify-center text-white/50">
                                  <Eye size={16} />
                                </div>
                              )}
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-sm font-bold">{w.title}</p>
                              <p className="text-[11px] text-[var(--dim)]">
                                {w.platform || boxFormatSpec(w.boxFormat).label}
                                {placedShelf != null ? ` · Na P${placedShelf + 1}` : ""}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                setDrawerOpen(false);
                                setPendingNew({
                                  source: "wishlist",
                                  wishlistId: w.id,
                                  title: w.title,
                                  preset: "angled",
                                });
                                setRoomToast(`Clica em qualquer ponto da madeira pra colocar “${w.title}”!`);
                              }}
                              className="rounded-xl bg-[#fb7185] px-2.5 py-1.5 text-xs font-extrabold text-[#141a38]"
                            >
                              Colocar
                            </button>
                            <button
                              type="button"
                              aria-label={`Excluir ${w.title}`}
                              onClick={() => deleteWishlistGame(w.id)}
                              className="rounded-xl bg-rose-500/15 p-1.5 text-rose-300 hover:bg-rose-500/30"
                            >
                              <Trash2 size={14} />
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  ) : (
                    <p className="text-center text-xs text-[var(--dim)]">
                      Nenhum jogo em “Quero zerar” ainda. Adiciona acima pra guardar a caixinha 3D na estante!
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
      </div>
    </div>
  );
}
