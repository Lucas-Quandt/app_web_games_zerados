import {
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Bell,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Cloud,
  CloudOff,
  Columns2,
  Compass,
  Crown,
  Disc3,
  DoorOpen,
  ExternalLink,
  Eye,
  Film,
  Frame,
  Gamepad2,
  Gift,
  Globe,
  Hammer,
  Hand,
  HelpCircle,
  Home,
  ImagePlus,
  Layers,
  Lightbulb,
  Lock,
  Maximize2,
  MessageCircle,
  Mic,
  MicOff,
  Minimize2,
  Monitor,
  Move,
  Music,
  PackageOpen,
  Palette,
  Pause,
  Pencil,
  PhoneOff,
  Play,
  Plus,
  RotateCcw,
  RotateCw,
  ScreenShare,
  Search,
  Send,
  Smartphone,
  Sparkles,
  Sticker,
  Sun,
  Trash2,
  Type,
  Users,
  Volume2,
  VolumeX,
  Wand2,
  X,
  Youtube,
} from "lucide-react";
import { fetchGifAsDataUrl, isGifUrlOrData } from "./animatedGif3d";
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
import { CoinIcon } from "./CoinIcon";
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
import {
  MEDIA_NICHES,
  nicheOf,
  nicheSectionOf,
  VIDEO_BOX_FORMAT_KEYS,
} from "./mediaNiches";
import { searchVisualMediaArt } from "./mediaSearchClient";
import { importLabelFromUrl } from "./mediaConfig";
import { RoomDoorScreen } from "./RoomDoorScreen";
import {
  claimFirstCinemaCoin,
  computeEconomySummary,
  currentMonthKey,
  daysUntilNextMonth,
  ECONOMY_PRICES,
  isCreatorEmail,
  normalizeRoomEconomy,
  purchaseShopItem,
  syncCollectionCoins,
  syncFriendCoins,
  type ShopItemKey,
} from "./roomEconomy";
import { RoomGoalsShopModal } from "./RoomGoalsShopModal";
import type { CinemaSeatSpec } from "./roomCinema3d";
import { GUIDE_BOOK_SPREAD_COUNT } from "./roomFurniture3d";
import {
  RoomMultiplayerClient,
  type CinemaSyncPayload,
  type DoorbellRequest,
  type GlobalOnlinePeer,
  type HeldItemSync,
  type RemoteRoomPeer,
  type RoomChatMessage,
} from "./roomMultiplayer";
import { RoomVoice3DClient, type VoicePeerState } from "./roomVoiceChat";
import {
  BOOKCASE_COLOR_SWATCHES,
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
  getPosterDimensions,
  MAX_BOOKCASE_COUNT,
  MAX_BOOKCASE_W,
  MAX_SHELF_COUNT,
  MIN_BOOKCASE_COUNT,
  MIN_BOOKCASE_W,
  MIN_SHELF_COUNT,
  nextPosePreset,
  normalizeRoomState,
  parseDeezerEmbedUrl,
  parseSpotifyEmbedUrl,
  parseYouTubeMusicEmbedUrl,
  BED_BLANKET_STYLES,
  CHAIR_COLOR_PRESETS,
  parseYouTubeVideoId,
  POSE_LABELS,
  POSTER_FRAME_STYLES,
  POSTER_SIZES,
  presetToTransform,
  ROOM_FLOOR_STYLES,
  ROOM_LEDS,
  ROOM_WALL_SOLID_COLORS,
  ROOM_WALL_STYLES,
  RUG_STYLES,
  saveRoomState,
  STICKER_PRESETS,
  syncUnplacedCollectionToPcDesk,
  type ActionFigureItem,
  type BedBlanketStyleKey,
  type BedsideMusicState,
  type BookcaseStyleKey,
  type BookcaseUnit,
  type DividerStyle,
  type MovableFurnitureId,
  type MusicProvider,
  type PosterFrameStyle,
  type PosterSizeKey,
  type RoomFloorStyleKey,
  type RoomPlacement,
  type RoomState,
  type RoomWallId,
  type RoomWindowView,
  type ShelfDivider,
  type ShelfLabel,
  type ShelfLabelStyle,
  type ShelfPosePreset,
  type ShelfSticker,
  type ShopFurnitureItem,
  type ShopFurnitureKind,
  type WallPoster,
  type WallShelfItem,
  type WishlistGame,
  type WishlistKind,
} from "./roomShelfStore";
import {
  RoomThreeController,
  type RoomEditableHover,
  type RoomHoverInfo,
  type SceneItemData,
} from "./RoomThreeScene";
import { ProfileAvatar } from "./SocialModals";
import { BottomThumbnail, ShirtThumbnail, WardrobeModal } from "./WardrobeModal";
import type {
  ActionFigureGift,
  BoxFormatKey,
  ClothingGiftItem,
  FriendEntry,
  Game,
  MediaType,
  UserProfile,
} from "./supabaseApi";

interface PendingNewItem {
  source: "collection" | "wishlist";
  gameId?: number;
  wishlistId?: string;
  title: string;
  preset: ShelfPosePreset;
}

interface ShelfDialogState {
  tab: "label" | "divider";
  bookcase: number;
  shelf: number;
  wallShelfId?: string | null;
  x: number;
  editingLabelId?: string;
  editingDividerId?: string;
}

interface WallRadialMenuState {
  wall: RoomWallId;
  u: number;
  y: number;
  screenX: number;
  screenY: number;
}

interface BookcaseDialogState {
  bookcaseId: number;
  tab: "edit" | "new";
}

const ROOM_LIGHT_COLORS: Array<{ label: string; color: string }> = [
  { label: "Branco quente", color: "#fff4e0" },
  { label: "Branco puro", color: "#ffffff" },
  { label: "Branco frio", color: "#dbeafe" },
  { label: "Âmbar suave", color: "#ffd180" },
  { label: "Roxo gamer", color: "#c084fc" },
  { label: "Azul cyber", color: "#60a5fa" },
  { label: "Rosa neon", color: "#f472b6" },
  { label: "Verde neon", color: "#6ee7b7" },
  { label: "Vermelho cinema", color: "#f87171" },
];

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
  consumeEconomyPass?: "personal" | "gift-monthly";
}

const WALL_NAMES: Record<RoomWallId, string> = {
  back: "Parede das estantes",
  front: "Parede oposta",
  left: "Parede esquerda",
  right: "Parede direita",
  door: "Atrás da porta do quarto",
  "corridor-north": "Corredor · Parede do Quarto",
  "corridor-south": "Corredor · Parede do Cinema",
  "corridor-left": "Corredor · Parede esquerda",
  "corridor-right": "Corredor · Parede direita",
  "cinema-left": "Cinema · Parede esquerda",
  "cinema-right": "Cinema · Parede direita",
  "cinema-front": "Cinema · Parede da entrada",
  "cinema-back": "Cinema · Parede do telão",
  "ceiling-room": "Teto do Quarto",
  "ceiling-corridor": "Teto do Corredor",
  "ceiling-cinema": "Teto do Quarto do Cinema",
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

function sectionBadge(
  section: Game["section"],
  mediaType?: MediaType | null,
): { label: string; color: string } {
  const mt = mediaType ?? "games";
  if (mt !== "games") {
    const n = nicheOf(mt);
    const sec = nicheSectionOf(mt, section);
    return { label: `${n.emoji} ${sec.shortLabel}`, color: sec.color };
  }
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
export interface RoomShelf3DProps {
  games: Game[];
  coverOf: (game: Game) => string | undefined;
  backCoverOf: (game: Game) => string | undefined;
  roomOwnerUserId?: string | null;
  roomOwnerProfile?: UserProfile | null;
  myProfile?: UserProfile | null;
  userEmail?: string | null;
  readOnly?: boolean;
  isFriend?: boolean;
  friendRequestPending?: boolean;
  onSendFriendRequest?: () => Promise<void> | void;
  onOwnRoomStatusChange?: (entered: boolean) => void;
  friends?: FriendEntry[];
  unopenedGifts?: ActionFigureGift[];
  unclaimedClothingGifts?: ClothingGiftItem[];
  onGiftsChanged?: () => void;
  onClothingGiftsChanged?: () => void;
  onProfileUpdated?: (next: UserProfile) => void;
  onOpenInviteFriends?: () => void;
  onExitVisit?: () => void;
  fullscreenHostRef?: React.RefObject<HTMLDivElement | null>;
  autoEnter?: boolean;
  arriveViaElevator?: boolean;
  onGoToMyRoom?: () => void;
  onVisitFriendRoom?: (friendProfile: UserProfile) => void;
  onElevatorNavigate?: (targetProfile: UserProfile | null) => void;
  onPromoteWishlistToGrid?: (payload: {
    wishlist: WishlistGame;
    mediaType: MediaType;
    onComplete: (newGameId: number) => void;
  }) => void;
  onlineUsers?: Map<string, GlobalOnlinePeer>;
}

export function RoomShelf3D(props: RoomShelf3DProps) {
  const [entered, setEntered] = useState(Boolean(props.autoEnter || props.arriveViaElevator));
  const [enterViaDoorway, setEnterViaDoorway] = useState(false);
  const [enteredViaElevator, setEnteredViaElevator] = useState(Boolean(props.arriveViaElevator));

  useEffect(() => {
    if (props.arriveViaElevator) {
      setEnteredViaElevator(true);
      setEntered(true);
    }
  }, [props.arriveViaElevator]);

  useEffect(() => {
    if (!props.readOnly) {
      props.onOwnRoomStatusChange?.(entered);
    }
    return () => {
      if (!props.readOnly) props.onOwnRoomStatusChange?.(false);
    };
  }, [entered, props.readOnly]);

  if (!entered) {
    return (
      <RoomDoorScreen
        roomOwnerUserId={props.roomOwnerUserId ?? props.myProfile?.userId ?? null}
        roomOwnerProfile={props.roomOwnerProfile ?? props.myProfile ?? null}
        myProfile={props.myProfile ?? null}
        readOnly={Boolean(props.readOnly)}
        isFriend={props.isFriend ?? true}
        friendRequestPending={Boolean(props.friendRequestPending)}
        onSendFriendRequest={props.onSendFriendRequest}
        unopenedGiftsCount={
          (props.unopenedGifts?.length ?? 0) + (props.unclaimedClothingGifts?.length ?? 0)
        }
        onEnterRoom={(viaDoorway, viaElevator) => {
          if (props.readOnly && props.isFriend === false) return;
          setEnterViaDoorway(viaDoorway);
          setEnteredViaElevator(Boolean(viaElevator));
          setEntered(true);
        }}
        onExitVisit={props.onExitVisit}
      />
    );
  }

  return (
    <RoomShelf3DInner
      {...props}
      arriveViaElevator={Boolean(props.arriveViaElevator || enteredViaElevator)}
      enterViaDoorway={enterViaDoorway}
      onLeaveDoor={() => setEntered(false)}
    />
  );
}

function RoomShelf3DInner({
  games,
  coverOf,
  backCoverOf,
  roomOwnerUserId,
  roomOwnerProfile,
  myProfile,
  userEmail = null,
  readOnly = false,
  friends = [],
  unopenedGifts = [],
  unclaimedClothingGifts = [],
  onGiftsChanged,
  onClothingGiftsChanged,
  onProfileUpdated,
  onExitVisit,
  fullscreenHostRef,
  arriveViaElevator = false,
  onGoToMyRoom,
  onVisitFriendRoom,
  onElevatorNavigate,
  onPromoteWishlistToGrid,
  onlineUsers,
  enterViaDoorway,
  onLeaveDoor,
}: RoomShelf3DProps & {
  enterViaDoorway: boolean;
  onLeaveDoor: () => void;
}) {
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const mountRef = useRef<HTMLDivElement | null>(null);
  const controllerRef = useRef<RoomThreeController | null>(null);
  const mpRef = useRef<RoomMultiplayerClient | null>(null);
  const [remotePeers, setRemotePeers] = useState<RemoteRoomPeer[]>([]);
  const [mpStatus, setMpStatus] = useState<"connecting" | "connected" | "error">("connecting");
  const currentActivityRef = useRef<string | null>(null);
  const currentHeldItemRef = useRef<HeldItemSync | null>(null);
  const [doorbellQueue, setDoorbellQueue] = useState<DoorbellRequest[]>([]);
  // Carregar caixinha livremente pelo quarto + permissão temporária de amigos pra ajudar nas caixinhas!
  const [carryingUid, setCarryingUid] = useState<string | null>(null);
  const [canGuestMoveCases, setCanGuestMoveCases] = useState(false);
  const [authorizedHelpers, setAuthorizedHelpers] = useState<string[]>([]);
  const authorizedHelpersRef = useRef<string[]>([]);
  authorizedHelpersRef.current = authorizedHelpers;
  const [selectedPeerUserId, setSelectedPeerUserId] = useState<string | null>(null);

  // Papel de parede e CHÃO do quarto (sem fundo embaçado! Chão é 100% livre!)
  const [wallStyleOpen, setWallStyleOpen] = useState(false);
  const [wallPanelTarget, setWallPanelTarget] = useState<"walls" | "floor">("walls");
  const [floorEditZone, setFloorEditZone] = useState<"room" | "corridor" | "cinema">("room");
  const [friendsDrawerOpen, setFriendsDrawerOpen] = useState(false);
  const [elevatorPanelOpen, setElevatorPanelOpen] = useState(false);
  const [elevatorRidingLabel, setElevatorRidingLabel] = useState<string | null>(null);
  const [peepholeOpen, setPeepholeOpen] = useState(false);
  const corridorHostInsideRef = useRef(false);
  const onlineUsersRef = useRef(onlineUsers);
  onlineUsersRef.current = onlineUsers;
  const filePickerFullscreenGuardRef = useRef(false);
  const wantNativeFullscreenRef = useRef(false);
  const [wallStyleTargetWall, setWallStyleTargetWall] = useState<RoomWallId | null>(null);
  const [wallStyleScope, setWallStyleScope] = useState<"single" | "all">("all");
  const [wallTab, setWallTab] = useState<"presets" | "color" | "google">("presets");
  const [wallGoogleQuery, setWallGoogleQuery] = useState("");
  const [wallGoogleSearching, setWallGoogleSearching] = useState(false);
  const [wallGoogleResults, setWallGoogleResults] = useState<Array<{ label: string; url: string }>>(
    [],
  );
  const [wallUrlInput, setWallUrlInput] = useState("");
  const [wallEnhancingHd, setWallEnhancingHd] = useState(false);
  const [wallError, setWallError] = useState<string | null>(null);
  const wallPhotoRef = useRef<HTMLInputElement | null>(null);

  const [floorTab, setFloorTab] = useState<"presets" | "color" | "google">("presets");
  const [floorGoogleQuery, setFloorGoogleQuery] = useState("");
  const [floorGoogleSearching, setFloorGoogleSearching] = useState(false);
  const [floorGoogleResults, setFloorGoogleResults] = useState<
    Array<{ label: string; url: string }>
  >([]);
  const [floorUrlInput, setFloorUrlInput] = useState("");
  const [floorEnhancingHd, setFloorEnhancingHd] = useState(false);
  const [floorError, setFloorError] = useState<string | null>(null);
  const floorPhotoRef = useRef<HTMLInputElement | null>(null);

  // Presentes atrás da porta (Action Figures E Roupas!) + embrulhar Action Figure pra enviar pra amigo!
  const [openingGift, setOpeningGift] = useState<ActionFigureGift | null>(null);
  const [openingClothingGift, setOpeningClothingGift] = useState<ClothingGiftItem | null>(null);
  const [claimingClothingGift, setClaimingClothingGift] = useState(false);
  const [giftWrapTarget, setGiftWrapTarget] = useState<{
    figureName: string;
    plaqueText: string;
    imageUrl: string | null;
    accentColor: string;
    sourceFigureId?: string | null;
    consumeMonthlyGiftPass?: boolean;
    consumePersonalFigurePass?: boolean;
  } | null>(null);
  // Economia de Moedinhas (🪙), Modo Criador (lucasquandt10@gmail.com) e Presentes Embrulhados
  const isCreatorAccount = isCreatorEmail(userEmail);
  const [simulateRegularUser, setSimulateRegularUser] = useState(false);
  const isUnlimited = isCreatorAccount && !simulateRegularUser;
  const isUnlimitedRef = useRef(isUnlimited);
  isUnlimitedRef.current = isUnlimited;
  const [goalsModalOpen, setGoalsModalOpen] = useState(false);
  const [figureCreateMode, setFigureCreateMode] = useState<"personal" | "gift-monthly">("personal");
  const [wrappedGiftFigureId, setWrappedGiftFigureId] = useState<string | null>(null);
  const [giftRecipientId, setGiftRecipientId] = useState<string>("");
  const [giftBoxColor, setGiftBoxColor] = useState<string>("#dc2626");
  const [giftRibbonColor, setGiftRibbonColor] = useState<string>("#fbbf24");
  const [giftNote, setGiftNote] = useState<string>("");
  const [sendingGift, setSendingGift] = useState(false);
  const [giftErr, setGiftErr] = useState<string | null>(null);

  // Prateleira avulsa de parede + Adesivos na estante!
  const [wallShelfWidth, setWallShelfWidth] = useState(1.1);
  const [wallShelfStyle, setWallShelfStyle] = useState<BookcaseStyleKey>("dark-walnut");
  const [wallShelfLit, setWallShelfLit] = useState(true);
  const [editingWallShelfId, setEditingWallShelfId] = useState<string | null>(null);

  // Adesivos 3D (criados pelo menu circular da parede e carregados na mão pra colar onde quiser!)
  const [stickerCreatorOpen, setStickerCreatorOpen] = useState(false);
  const [pendingSticker, setPendingSticker] = useState<ShelfSticker | null>(null);
  const pendingStickerRef = useRef<ShelfSticker | null>(null);
  pendingStickerRef.current = pendingSticker;
  const [pendingStickerRelocating, setPendingStickerRelocating] = useState(false);
  const pendingStickerRelocatingRef = useRef(false);
  pendingStickerRelocatingRef.current = pendingStickerRelocating;
  const [wallRadialMenu, setWallRadialMenu] = useState<WallRadialMenuState | null>(null);
  const [placingPosterMode, setPlacingPosterMode] = useState(false);
  const [constructionOpen, setConstructionOpen] = useState<{
    wall: RoomWallId;
    u: number;
    y: number;
  } | null>(null);
  const [placingShopFurniture, setPlacingShopFurniture] = useState<{
    kind: ShopFurnitureKind;
    movingId?: string;
    rotY: number;
  } | null>(null);
  const [selectedShopFurnitureId, setSelectedShopFurnitureId] = useState<string | null>(null);
  const [editingWishlistId, setEditingWishlistId] = useState<string | null>(null);
  const [fsOnlineSignals, setFsOnlineSignals] = useState<
    Array<{ userId: string; username: string; displayName: string; at: number }>
  >([]);
  const [fsOnlineSignalOpen, setFsOnlineSignalOpen] = useState(false);
  const prevOnlineFriendIdsRef = useRef<Set<string> | null>(null);
  const fsOnlineHideTimerRef = useRef<number | null>(null);
  const [defaultFigureDeleteWarn, setDefaultFigureDeleteWarn] = useState(false);
  const [stickerPreset, setStickerPreset] = useState<string>(STICKER_PRESETS[0]!.key);
  const [stickerLabel, setStickerLabel] = useState<string>("");
  const [stickerSize, setStickerSize] = useState<number>(0.18);
  const [stickerImageUrl, setStickerImageUrl] = useState<string | null>(null);
  const stickerFileRef = useRef<HTMLInputElement | null>(null);
  const [selectedStickerId, setSelectedStickerId] = useState<string | null>(null);
  const [stickerGoogleQuery, setStickerGoogleQuery] = useState("");
  const [stickerGoogleLoading, setStickerGoogleLoading] = useState(false);
  const [stickerGoogleResults, setStickerGoogleResults] = useState<
    Array<{ label: string; url: string }>
  >([]);
  const [wardrobeOpen, setWardrobeOpen] = useState(false);
  const [mirrorBarOpen, setMirrorBarOpen] = useState(false);

  const [room, setRoom] = useState<RoomState>(() =>
    readOnly ? normalizeRoomState(null, games) : loadRoomState(games),
  );
  const roomRef = useRef(room);
  roomRef.current = room;
  const gamesRef = useRef(games);
  gamesRef.current = games;

  // Economia do Quarto 3D (moedinhas, limites "criou travou", passes mensais de Action Figure e Criador)
  const economy = useMemo(() => normalizeRoomEconomy(room.economy), [room.economy]);
  const economySummary = useMemo(
    () => computeEconomySummary(economy, isUnlimited),
    [economy, isUnlimited],
  );
  const validCollectionIds = useMemo(
    () =>
      games
        .filter((g) => g.title.trim().length > 0 && Boolean(coverOf(g)) && Boolean(backCoverOf(g)))
        .map((g) => g.id),
    [games, coverOf, backCoverOf],
  );

  const clearBedroomPerWallStyles = (
    perWall: RoomState["perWallStyles"],
  ): RoomState["perWallStyles"] => {
    if (!perWall) return undefined;
    const next: NonNullable<RoomState["perWallStyles"]> = {};
    for (const [k, v] of Object.entries(perWall) as Array<
      [RoomWallId, NonNullable<RoomState["perWallStyles"]>[RoomWallId]]
    >) {
      if (
        (k.startsWith("corridor-") || k.startsWith("cinema-") || k.startsWith("ceiling-")) &&
        v
      ) {
        next[k] = v;
      }
    }
    return Object.keys(next).length > 0 ? next : undefined;
  };

  const isCreatorActionFigure = (
    fig: ActionFigureItem | null | undefined,
  ): boolean => Boolean(fig && (fig.preset === "agumon" || fig.id === "fig-agumon-default"));

  function handleBuyShopItem(item: ShopItemKey) {
    if (readOnly) return;
    const shopKindMap: Partial<Record<ShopItemKey, ShopFurnitureKind>> = {
      furnitureSofa: "sofa-gamer",
      furnitureFridge: "minifridge",
      furniturePlant: "plant-monstera",
      furnitureArcade: "arcade-mini",
    };
    const boughtKind = shopKindMap[item];
    const alreadyUnlockedFurniture =
      boughtKind && (isUnlimited || economySummary.unlockedShopFurniture.includes(boughtKind));
    if (alreadyUnlockedFurniture && boughtKind) {
      setGoalsModalOpen(false);
      setPlacingShopFurniture({ kind: boughtKind, rotY: 0 });
      setRoomToast("Clique em qualquer ponto do chão pra colocar o móvel! Use Q/E pra girar.");
      return;
    }
    if (isUnlimited) return;
    const res = purchaseShopItem(normalizeRoomEconomy(roomRef.current.economy), item);
    if (!res.ok) {
      setRoomToast(res.reason);
      return;
    }
    setRoom((prev) => ({ ...prev, economy: res.next }));
    const labels: Record<ShopItemKey, string> = {
      poster: "+1 vaga de Pôster / Quadro desbloqueada!",
      shirt: "+1 vaga de Camisa desbloqueada no Guarda-Roupas!",
      shorts: "+1 vaga de Bermuda desbloqueada no Guarda-Roupas!",
      pants: "+1 vaga de Calça desbloqueada no Guarda-Roupas!",
      stickersPack3: "+3 Adesivos desbloqueados!",
      wallArt: "+1 troca de Papel de Parede HD desbloqueada!",
      rugArt: "+1 troca de Arte do Tapete desbloqueada!",
      wallShelf: "+1 Prateleira Avulsa desbloqueada!",
      figure: "+1 Action Figure 3D extra desbloqueado!",
      pcYoutube: "📺 YouTube no Monitor do PC liberado pra sempre!",
      bedsideMusic: "📱 Celular 3D (Spotify, Deezer & YT Music) liberado pra sempre!",
      extraBookcase: "📚 +1 Estante Extra liberada pro quarto!",
      furnitureSofa: "🛋️ Sofá Plataforma Fofinho comprado! Clique no chão pra posicionar!",
      furnitureFridge: "🧊 Frigobar Grafite Inox comprado! Clique no chão pra posicionar!",
      furniturePlant: "🪴 Planta Tropical 3D comprada! Clique no chão pra posicionar!",
      furnitureArcade: "🕹️ Fliperama Arcade Clássico comprado! Clique no chão pra posicionar!",
    };
    if (boughtKind) {
      setGoalsModalOpen(false);
      setPlacingShopFurniture({ kind: boughtKind, rotY: 0 });
    }
    setRoomToast(`Compra concluída: ${labels[item]}`);
  }

  function consumeGarmentSlot(kind: "shirt" | "shorts" | "pants") {
    if (readOnly || isUnlimitedRef.current) return;
    setRoom((prev) => {
      const econ = normalizeRoomEconomy(prev.economy);
      return {
        ...prev,
        economy: {
          ...econ,
          shirtsUsed: kind === "shirt" ? econ.shirtsUsed + 1 : econ.shirtsUsed,
          shortsUsed: kind === "shorts" ? econ.shortsUsed + 1 : econ.shortsUsed,
          pantsUsed: kind === "pants" ? econ.pantsUsed + 1 : econ.pantsUsed,
        },
      };
    });
  }

  function triggerHostFirstCinemaCoin(): string | undefined {
    if (readOnly) return undefined;
    const hostId = myProfile?.userId || roomOwnerUserId || "me";
    const econ = normalizeRoomEconomy(roomRef.current.economy);
    const res = claimFirstCinemaCoin(econ, hostId);
    if (!res.awarded) return undefined;
    setRoom((prev) => {
      const latest = normalizeRoomEconomy(prev.economy);
      const r2 = claimFirstCinemaCoin(latest, hostId);
      return r2.awarded ? { ...prev, economy: r2.next } : prev;
    });
    window.setTimeout(() => {
      setRoomToast("🎬 +1 moedinha liberada pela 1ª sessão de Cinema! Amigos presentes também ganharam!");
    }, 900);
    return hostId;
  }
  const [cloudSyncStatus, setCloudSyncStatus] = useState<
    "loading" | "synced" | "saving" | "error"
  >("loading");
  const cloudHydratedRef = useRef(false);
  const skipNextCloudSaveRef = useRef(false);
  const cloudDirtyRef = useRef(false);
  const cloudSaveTimerRef = useRef<number | null>(null);
  const liveStateBroadcastTimerRef = useRef<number | null>(null);
  const [hostPendingGift, setHostPendingGift] = useState<{
    id: string;
    boxColor: string;
    ribbonColor: string;
  } | null>(null);

  function getCurrentPendingGift(): {
    id: string;
    boxColor: string;
    ribbonColor: string;
  } | null {
    const firstFig = unopenedGiftsRef.current[0] ?? null;
    if (firstFig) {
      return {
        id: `fig:${firstFig.id}`,
        boxColor: firstFig.boxColor,
        ribbonColor: firstFig.ribbonColor,
      };
    }
    const firstCloth = unclaimedClothingGiftsRef.current[0] ?? null;
    if (firstCloth) {
      return {
        id: `cloth:${firstCloth.id}`,
        boxColor: firstCloth.boxColor,
        ribbonColor: firstCloth.ribbonColor,
      };
    }
    return null;
  }

  const [isFullscreen, setIsFullscreen] = useState(() =>
    Boolean(typeof document !== "undefined" && document.fullscreenElement),
  );
  const [lightSwitchOpen, setLightSwitchOpen] = useState(false);
  const [lightSwitchZone, setLightSwitchZone] = useState<"room" | "corridor" | "cinema">("room");
  const [lastOnBrightness, setLastOnBrightness] = useState(65);
  const [isTouchMobile, setIsTouchMobile] = useState<boolean>(() => {
    if (typeof window === "undefined") return false;
    const coarse = window.matchMedia?.("(pointer: coarse)")?.matches ?? false;
    return coarse || (navigator.maxTouchPoints > 0 && window.innerWidth <= 1024);
  });
  const [isPortrait, setIsPortrait] = useState<boolean>(() =>
    typeof window !== "undefined" ? window.innerHeight > window.innerWidth : false,
  );
  const [rotateHintDismissed, setRotateHintDismissed] = useState(false);
  const [, setLiveMobileTier] = useState<"low" | "medium" | "high">("medium");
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
  const [, setActiveBookcase] = useState<number>(0);
  const [hoverInfo, setHoverInfo] = useState<RoomHoverInfo | null>(null);

  // Diálogo interativo ao clicar na prateleira (escrever, divisória, adesivos!)
  const [shelfDialog, setShelfDialog] = useState<ShelfDialogState | null>(null);
  // Diálogo interativo ao clicar na estrutura da estante (LED, brilho, cor, esticar/estilo e nova estante!)
  const [bookcaseDialog, setBookcaseDialog] = useState<BookcaseDialogState | null>(null);
  const [labelTextInput, setLabelTextInput] = useState("");
  const [labelStyleInput, setLabelStyleInput] = useState<ShelfLabelStyle>("gold");
  const [labelAlign, setLabelAlign] = useState<"click" | "left" | "center" | "right">("click");
  const [dividerStyleInput, setDividerStyleInput] = useState<DividerStyle>("wood");
  const [dividerHeightInput, setDividerHeightInput] = useState<number>(0.26);
  const [newBcStyle, setNewBcStyle] = useState<BookcaseStyleKey>("dark-walnut");
  const [newBcWidth, setNewBcWidth] = useState<number>(BOOKCASE_W);
  const [newBcShelves, setNewBcShelves] = useState<number>(4);
  const [placingBookcase, setPlacingBookcase] = useState<PlacingBookcaseState | null>(null);
  const placingBookcaseRef = useRef<PlacingBookcaseState | null>(null);
  placingBookcaseRef.current = placingBookcase;
  const [bookcaseCollisionMsg, setBookcaseCollisionMsg] = useState<string | null>(null);

  // Diálogo interativo ao clicar em qualquer parede ou atrás da porta (buscar, Google ou gerar com IA!)
  const [posterDialog, setPosterDialog] = useState<PosterDialogState | null>(null);
  const [posterMode, setPosterMode] = useState<"search" | "ai" | "wall-shelf">("search");
  const [posterQuery, setPosterQuery] = useState("");
  const [posterAiPrompt, setPosterAiPrompt] = useState("");
  const [posterAiStyle, setPosterAiStyle] = useState<PosterAiStyle>("realista");
  const [posterGeneratingAi, setPosterGeneratingAi] = useState(false);
  const [posterAiEngine, setPosterAiEngine] = useState<"nano-banana" | "free" | null>(null);
  const [posterGoogleSearching, setPosterGoogleSearching] = useState(false);
  const [posterImageUrl, setPosterImageUrl] = useState("");
  const [posterSize, setPosterSize] = useState<PosterSizeKey>("medium");
  const [, setPosterFramed] = useState(true);
  const [posterStyle, setPosterStyle] = useState<PosterFrameStyle>("black-modern");
  const [posterLit, setPosterLit] = useState(true);
  const [posterLightColor, setPosterLightColor] = useState("#ffb627");
  const [posterCustomW, setPosterCustomW] = useState<number | null>(null);
  const [posterCustomH, setPosterCustomH] = useState<number | null>(null);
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

  // Diálogo interativo ao clicar na tela do PC gamer (papel de parede + brilho de tela + YouTube com som!)
  const [pcDialogOpen, setPcDialogOpen] = useState(false);
  const [pcTab, setPcTab] = useState<"wallpaper" | "youtube">("wallpaper");
  const [pcQuery, setPcQuery] = useState("");
  const [pcDraftUrl, setPcDraftUrl] = useState("");
  const [pcDraftGlow, setPcDraftGlow] = useState("#38bdf8");
  const [pcDraftTaskbar, setPcDraftTaskbar] = useState(true);
  const [pcSearching, setPcSearching] = useState(false);
  const [pcSavingHd, setPcSavingHd] = useState(false);
  const [pcResults, setPcResults] = useState<Array<{ label: string; url: string }>>([]);
  const [pcError, setPcError] = useState<string | null>(null);
  const pcFileRef = useRef<HTMLInputElement | null>(null);
  const [pcYtInput, setPcYtInput] = useState("");
  const [pcYtTitleInput, setPcYtTitleInput] = useState("");
  const [pcYtMuted, setPcYtMuted] = useState(false);
  const [pcYtInteract, setPcYtInteract] = useState(false);
  const pcYoutubeOverlayRef = useRef<HTMLDivElement | null>(null);
  const pcYoutubeIframeRef = useRef<HTMLIFrameElement | null>(null);
  const pcYtClockRef = useRef<{
    videoId: string | null;
    currentTime: number;
    updatedAt: number;
    playing: boolean;
  }>({ videoId: null, currentTime: 0, updatedAt: Date.now(), playing: false });
  const pcYtSyncTargetRef = useRef<{
    videoId: string | null;
    currentTime: number;
    updatedAt: number;
    playing: boolean;
    seq: number;
  } | null>(null);
  const [pcYtSyncSeq, setPcYtSyncSeq] = useState(0);
  const pcYtLastBroadcastSeekAtRef = useRef(0);

  // Janela 3D articulada do quarto + vista real da rua no Google Street View!
  const windowStreetViewOverlayRef = useRef<HTMLDivElement | null>(null);
  const [windowMenuPos, setWindowMenuPos] = useState<{ screenX: number; screenY: number } | null>(null);
  const [windowEditorOpen, setWindowEditorOpen] = useState(false);
  const [windowAddressInput, setWindowAddressInput] = useState("");
  const [windowDraftView, setWindowDraftView] = useState<RoomWindowView | null>(null);
  const [windowSearching, setWindowSearching] = useState(false);
  const [windowSearchError, setWindowSearchError] = useState<string | null>(null);
  const [visitorWindowOpenOverride, setVisitorWindowOpenOverride] = useState<boolean | null>(null);
  const [windowLookMode, setWindowLookMode] = useState(false);
  const [windowHeadingOffset, setWindowHeadingOffset] = useState(0);
  const [windowPitchOffset, setWindowPitchOffset] = useState(0);
  const [windowResetSeq, setWindowResetSeq] = useState(0);
  const [windowUrlPaste, setWindowUrlPaste] = useState("");
  const [bedBlanketOpen, setBedBlanketOpen] = useState(false);
  const [bedBlanketQuery, setBedBlanketQuery] = useState("");
  const [bedBlanketSearching, setBedBlanketSearching] = useState(false);
  const [bedBlanketResults, setBedBlanketResults] = useState<Array<{ label: string; url: string }>>([]);
  const bedBlanketFileRef = useRef<HTMLInputElement | null>(null);

  async function handleSearchBedBlanketGoogle() {
    const q = bedBlanketQuery.trim();
    if (q.length < 2) return;
    setBedBlanketSearching(true);
    try {
      const [g, a] = await Promise.all([
        api.buscarImagensGoogle(`${q} estampa tecido wallpaper`, false).catch(() => ({ results: [] })),
        searchPosterImagesMany(q, "wallpaper").catch(() => []),
      ]);
      const seen = new Set<string>();
      const list: Array<{ label: string; url: string }> = [];
      for (const it of [...g.results, ...a]) {
        if (!it.url || seen.has(it.url)) continue;
        seen.add(it.url);
        list.push({ label: it.label || q, url: it.url });
        if (list.length >= 16) break;
      }
      setBedBlanketResults(list);
    } catch {
      setRoomToast("Erro ao buscar estampas agora. Tente novamente!");
    } finally {
      setBedBlanketSearching(false);
    }
  }

  async function handleBedBlanketPhotoUpload(file: File | null) {
    if (!file) return;
    try {
      const res = await fileToArtJpeg(file, 1400);
      setRoom((prev) => ({
        ...prev,
        bedBlanketStyle: "custom",
        bedBlanketImageUrl: res.previewUrl,
      }));
      setBedBlanketOpen(false);
      setRoomToast("🛏️ Foto aplicada no edredom fofinho da cama!");
    } catch {
      setRoomToast("Não consegui ler essa imagem pro edredom.");
    }
  }

  function stepGeoCoords(lat: number, lng: number, bearingDeg: number, meters: number): { lat: number; lng: number } {
    const rad = (bearingDeg * Math.PI) / 180;
    const dLat = (meters * Math.cos(rad)) / 111320;
    const cosLat = Math.max(0.15, Math.cos((lat * Math.PI) / 180));
    const dLng = (meters * Math.sin(rad)) / (111320 * cosLat);
    return {
      lat: Number((lat + dLat).toFixed(6)),
      lng: Number((lng + dLng).toFixed(6)),
    };
  }

  function parseGoogleStreetViewUrl(raw: string): { lat: number; lng: number; heading?: number; pitch?: number } | null {
    const text = raw.trim();
    const m = text.match(/@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)(?:,([^/?#]+))?/);
    if (!m) return null;
    const lat = Number(m[1]);
    const lng = Number(m[2]);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
    const extra = m[3] ?? "";
    const hMatch = extra.match(/(\d+(?:\.\d+)?)h/);
    const tMatch = extra.match(/(\d+(?:\.\d+)?)t/);
    const heading = hMatch ? ((Math.round(Number(hMatch[1])) % 360) + 360) % 360 : undefined;
    // No Google Maps, 90t = horizonte reto (0° pitch); >90t olha pra cima, <90t olha pra baixo
    const pitch = tMatch ? Math.max(-35, Math.min(35, Math.round(Number(tMatch[1]) - 90))) : undefined;
    return { lat, lng, heading, pitch };
  }

  const effectiveWindowOpen = readOnly
    ? (visitorWindowOpenOverride ?? Boolean(room.windowOpen))
    : Boolean(room.windowOpen);

  const effectiveWindowView: RoomWindowView | null = room.windowView
    ? {
        ...room.windowView,
        heading: ((Math.round(room.windowView.heading + windowHeadingOffset) % 360) + 360) % 360,
        pitch: Math.max(-30, Math.min(30, Math.round((room.windowView.pitch || 0) + windowPitchOffset))),
      }
    : null;

  function buildStreetViewEmbedUrl(view: RoomWindowView): string {
    const lat = Number(view.lat.toFixed(6));
    const lng = Number(view.lng.toFixed(6));
    const heading = ((Math.round(view.heading) % 360) + 360) % 360;
    const pitch = Math.max(-35, Math.min(35, Math.round(view.pitch || 0)));
    return `https://maps.google.com/maps?q=&layer=c&cbll=${lat},${lng}&cbp=11,${heading},0,0,${pitch}&output=svembed`;
  }

  async function handleSearchWindowStreetView() {
    const q = windowAddressInput.trim();
    const parsedDirect = parseGoogleStreetViewUrl(q);
    if (parsedDirect) {
      setWindowSearchError(null);
      setWindowDraftView({
        address: "Local do Google Street View",
        displayName: `${parsedDirect.lat.toFixed(5)}, ${parsedDirect.lng.toFixed(5)}`,
        lat: parsedDirect.lat,
        lng: parsedDirect.lng,
        heading: parsedDirect.heading ?? 0,
        pitch: parsedDirect.pitch ?? 0,
      });
      return;
    }
    if (q.length < 3) {
      setWindowSearchError("Digite um endereço mais completo (ex.: Rua, número, cidade).");
      return;
    }
    setWindowSearching(true);
    setWindowSearchError(null);
    try {
      const res = await fetch(`/api/geocode-street?q=${encodeURIComponent(q)}`);
      if (res.ok) {
        const data = (await res.json()) as {
          ok?: boolean;
          error?: string;
          address?: string;
          displayName?: string;
          lat?: number;
          lng?: number;
          heading?: number;
          pitch?: number;
        };
        if (data.ok && typeof data.lat === "number" && typeof data.lng === "number") {
          setWindowDraftView({
            address: data.address || q,
            displayName: data.displayName || q,
            lat: data.lat,
            lng: data.lng,
            heading: data.heading ?? 0,
            pitch: data.pitch ?? 0,
          });
          return;
        }
        setWindowSearchError(data.error || "Não encontrei esse endereço. Tente incluir a cidade.");
        return;
      }
      // Fallback client-side direto no Nominatim (caso rodando localmente sem /api)
      const nomRes = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(q)}`,
      );
      const nomData = (await nomRes.json()) as Array<{ lat?: string; lon?: string; display_name?: string }>;
      if (Array.isArray(nomData) && nomData[0]?.lat && nomData[0]?.lon) {
        setWindowDraftView({
          address: q,
          displayName: nomData[0].display_name || q,
          lat: Number(nomData[0].lat),
          lng: Number(nomData[0].lon),
          heading: 0,
          pitch: 0,
        });
        return;
      }
      setWindowSearchError("Não encontrei esse endereço. Tente colocar rua, número e cidade!");
    } catch {
      setWindowSearchError("Erro ao buscar o endereço agora. Tente novamente!");
    } finally {
      setWindowSearching(false);
    }
  }

  function getLivePcYoutubeTime(): number {
    const c = pcYtClockRef.current;
    if (!c.playing) return Math.max(0, c.currentTime);
    const elapsed = Math.max(0, (Date.now() - c.updatedAt) / 1000);
    return Math.max(0, c.currentTime + elapsed);
  }

  // Celular 3D em pé no criado-mudo ao lado do abajur (Spotify & Deezer pro dono e pros amigos no quarto!)
  const [phoneDialogOpen, setPhoneDialogOpen] = useState(false);
  const [phoneProviderTab, setPhoneProviderTab] = useState<MusicProvider>("spotify");
  const [phoneLinkInput, setPhoneLinkInput] = useState("");
  const [phoneTitleInput, setPhoneTitleInput] = useState("");
  const [phoneError, setPhoneError] = useState<string | null>(null);
  const [phoneDockExpanded, setPhoneDockExpanded] = useState(false);
  const [phoneYtMuted, setPhoneYtMuted] = useState(false);
  const phoneYtIframeRef = useRef<HTMLIFrameElement | null>(null);
  const phoneYtClockRef = useRef<{
    url: string | null;
    currentTime: number;
    updatedAt: number;
    playing: boolean;
  }>({ url: null, currentTime: 0, updatedAt: Date.now(), playing: false });
  const phoneYtSyncTargetRef = useRef<{
    url: string | null;
    currentTime: number;
    updatedAt: number;
    playing: boolean;
  } | null>(null);
  const [phoneYtSyncSeq, setPhoneYtSyncSeq] = useState(0);
  const phoneYtLastSeekBroadcastAtRef = useRef(0);

  function getLivePhoneYtTime(): number {
    const c = phoneYtClockRef.current;
    if (!c.playing) return Math.max(0, c.currentTime);
    return Math.max(0, c.currentTime + Math.max(0, (Date.now() - c.updatedAt) / 1000));
  }

  function sendPhoneYtCommand(func: string, args: unknown[] = []) {
    const win = phoneYtIframeRef.current?.contentWindow;
    if (!win) return;
    try {
      win.postMessage(JSON.stringify({ event: "command", func, args }), "*");
    } catch {
      // ignora
    }
  }

  // Personalização do Tapete Fofinho 3D (padrões, cores ou foto do Google mantendo textura peluda!)
  const [rugStyleOpen, setRugStyleOpen] = useState(false);
  const [rugTab, setRugTab] = useState<"presets" | "color" | "google">("presets");
  const [rugGoogleQuery, setRugGoogleQuery] = useState("");
  const [rugGoogleSearching, setRugGoogleSearching] = useState(false);
  const [rugGoogleResults, setRugGoogleResults] = useState<Array<{ label: string; url: string }>>([]);
  const [rugUrlInput, setRugUrlInput] = useState("");
  const [rugApplying, setRugApplying] = useState(false);
  const [rugError, setRugError] = useState<string | null>(null);
  const rugPhotoRef = useRef<HTMLInputElement | null>(null);

  // Chatbox em tempo real no Quarto 3D + balãozinho de fala 3D acima da cabeça dos bonequinhos!
  const [chatOpen, setChatOpen] = useState(false);
  const [chatMessages, setChatMessages] = useState<RoomChatMessage[]>([]);
  const [chatInput, setChatInput] = useState("");
  const [chatUnread, setChatUnread] = useState(0);
  const [chatInputFocused, setChatInputFocused] = useState(false);
  const chatScrollRef = useRef<HTMLDivElement | null>(null);
  const chatOpenRef = useRef(false);
  chatOpenRef.current = chatOpen;

  // Chamada de Voz por Proximidade 3D (WebRTC + Web Audio HRTF) + Sala de Cinema 3D vizinha!
  const voiceRef = useRef<RoomVoice3DClient | null>(null);
  const [voiceInCall, setVoiceInCall] = useState(false);
  const [voiceMuted, setVoiceMuted] = useState(false);
  const [voiceVolume, setVoiceVolume] = useState(90);
  const [voicePeers, setVoicePeers] = useState<VoicePeerState[]>([]);
  const [voicePanelOpen, setVoicePanelOpen] = useState(false);
  const [localScreenSharing, setLocalScreenSharing] = useState(false);

  const [roomZone, setRoomZone] = useState<"bedroom" | "corridor" | "cinema">("bedroom");
  const [seatedSeat, setSeatedSeat] = useState<CinemaSeatSpec | null>(null);
  const [cinemaDialogOpen, setCinemaDialogOpen] = useState(false);
  const [cinemaTab, setCinemaTab] = useState<"youtube" | "screen" | "mp4">("youtube");
  const [cinemaState, setCinemaState] = useState<CinemaSyncPayload>({
    mode: "idle",
    url: null,
    title: null,
    playing: false,
    currentTime: 0,
    volume: 75,
    updatedAt: Date.now(),
  });
  const cinemaStateRef = useRef(cinemaState);
  cinemaStateRef.current = cinemaState;
  const [cinemaDimmed, setCinemaDimmed] = useState(false);
  const [cinemaYtInput, setCinemaYtInput] = useState("");
  const [cinemaTitleInput, setCinemaTitleInput] = useState("");
  const [cinemaMp4Input, setCinemaMp4Input] = useState("");
  const [cinemaError, setCinemaError] = useState<string | null>(null);
  const [cinemaMuted, setCinemaMuted] = useState(false);
  const [cinemaYtInteract, setCinemaYtInteract] = useState(false);
  const cinemaYoutubeOverlayRef = useRef<HTMLDivElement | null>(null);
  const cinemaYoutubeIframeRef = useRef<HTMLIFrameElement | null>(null);
  const cinemaVideoRef = useRef<HTMLVideoElement | null>(null);
  const cinemaFileRef = useRef<HTMLInputElement | null>(null);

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
  const [drawerTab, setDrawerTab] = useState<"collection" | WishlistKind>("collection");
  const [drawerQuery, setDrawerQuery] = useState("");
  const [drawerMediaFilter, setDrawerMediaFilter] = useState<"all" | MediaType>("all");
  const [roomToast, setRoomToast] = useState<string | null>(null);

  // Form "Quero zerar / Quero assistir / Quero ler"
  const [wishTitle, setWishTitle] = useState("");
  const [wishPlatform, setWishPlatform] = useState("");
  const [wishFormat, setWishFormat] = useState<BoxFormatKey | "auto">("auto");
  const [wishWatchSub, setWishWatchSub] = useState<"filmes" | "animes" | "series" | "doramas">(
    "animes",
  );
  const [wishReadSub, setWishReadSub] = useState<"livro" | "manga" | "hq">("manga");
  const [wishIssueNumber, setWishIssueNumber] = useState("");
  const [wishExcerpt, setWishExcerpt] = useState<string | null>(null);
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
  const [wishGoogleBusyTarget, setWishGoogleBusyTarget] = useState<"front" | "back" | "disc" | null>(null);
  const [wishFrontGoogleQuery, setWishFrontGoogleQuery] = useState("");
  const [wishBackGoogleQuery, setWishBackGoogleQuery] = useState("");
  const [wishDiscGoogleQuery, setWishDiscGoogleQuery] = useState("");
  const wishFileRef = useRef<HTMLInputElement | null>(null);
  const wishBackFileRef = useRef<HTMLInputElement | null>(null);
  const wishDiscFileRef = useRef<HTMLInputElement | null>(null);

  async function syncRoomToCloudNow() {
    if (readOnly) return;
    if (cloudSaveTimerRef.current != null) {
      window.clearTimeout(cloudSaveTimerRef.current);
      cloudSaveTimerRef.current = null;
    }
    setCloudSyncStatus("saving");
    try {
      await api.saveUserRoom(roomRef.current);
      cloudDirtyRef.current = false;
      setCloudSyncStatus("synced");
      mpRef.current?.broadcastRoomCloudSaved();
    } catch {
      setCloudSyncStatus("error");
    }
  }

  // Carrega o Quarto 3D salvo na conta (própria ou do amigo em modo somente leitura!)
  useEffect(() => {
    let cancelled = false;
    cloudHydratedRef.current = false;
    setCloudSyncStatus("loading");
    void (async () => {
      try {
        const res = await api.loadUserRoom(roomOwnerUserId ?? undefined);
        if (cancelled) return;
        if (res.state) {
          let hydrated = normalizeRoomState(
            res.state,
            gamesRef.current,
            roomRef.current.mobileQuality,
          );
          let syncedDesk = false;
          if (!readOnly && gamesRef.current.length > 0) {
            const syncRes = syncUnplacedCollectionToPcDesk(hydrated, gamesRef.current);
            hydrated = syncRes.room;
            syncedDesk = syncRes.changed;
          }
          skipNextCloudSaveRef.current = !syncedDesk;
          cloudHydratedRef.current = true;
          setRoom(hydrated);
          if (!readOnly) saveRoomState(hydrated);
          setCloudSyncStatus(syncedDesk ? "saving" : "synced");
        } else if (readOnly) {
          // Amigo ainda não personalizou o quarto: mostra o quarto padrão dele com os jogos dele!
          skipNextCloudSaveRef.current = true;
          cloudHydratedRef.current = true;
          setRoom(normalizeRoomState(null, gamesRef.current, roomRef.current.mobileQuality));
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
      if (!readOnly && cloudDirtyRef.current) {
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
  }, [roomOwnerUserId, readOnly]);

  // Salva no cache local instantaneamente + sincroniza automaticamente na conta Supabase (apenas dono!)
  useEffect(() => {
    if (readOnly) return;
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
  }, [room, readOnly]);

  // Transmite em tempo real (120ms) qualquer alteração no quarto pro(s) amigo(s) que estão visitando!
  useEffect(() => {
    if (readOnly || !cloudHydratedRef.current) return;
    if (liveStateBroadcastTimerRef.current != null) {
      window.clearTimeout(liveStateBroadcastTimerRef.current);
    }
    liveStateBroadcastTimerRef.current = window.setTimeout(() => {
      liveStateBroadcastTimerRef.current = null;
      mpRef.current?.broadcastRoomState({
        state: roomRef.current,
        pendingGift: getCurrentPendingGift(),
      });
    }, 120);
    return () => {
      if (liveStateBroadcastTimerRef.current != null) {
        window.clearTimeout(liveStateBroadcastTimerRef.current);
        liveStateBroadcastTimerRef.current = null;
      }
    };
  }, [room, unopenedGifts, unclaimedClothingGifts, readOnly]);

  useEffect(() => {
    if (readOnly) return;
    if (games.length === 0) return;
    if (cloudHydratedRef.current) return;
    if (room.placements.length > 0 || room.wishlist.length > 0) return;
    if (hasLocalRoomSaved()) return;
    setRoom(loadRoomState(games));
  }, [games, room.placements.length, room.wishlist.length, readOnly]);

  // Multiplayer ao vivo (Supabase Realtime Presence + Broadcast) pra até 10+ amigos andando juntos!
  useEffect(() => {
    const hostId = roomOwnerUserId || myProfile?.userId;
    if (!hostId || !myProfile) return;
    const client = new RoomMultiplayerClient(
      hostId,
      {
        userId: myProfile.userId,
        username: myProfile.username,
        displayName: myProfile.displayName,
        avatarUrl: myProfile.avatarUrl,
        avatarColor: myProfile.avatarColor,
        shirtColor: myProfile.shirtColor,
        shirtDesign: myProfile.shirtDesign,
        shirtImageUrl: myProfile.shirtImageUrl,
        pantsStyle: myProfile.pantsStyle,
        pantsColor: myProfile.pantsColor,
        pantsDesign: myProfile.pantsDesign,
        pantsImageUrl: myProfile.pantsImageUrl,
        skinTone: myProfile.skinTone,
        gender: myProfile.gender,
        species: myProfile.species,
        equippedExtras: room.equippedExtras,
        hairStyle: myProfile.hairStyle,
        hairColor: myProfile.hairColor,
      },
      (peers) => {
        setRemotePeers(peers);
        corridorHostInsideRef.current = peers.some((p) => p.userId === hostId);
        controllerRef.current?.syncRemotePeers(peers);
        for (const p of peers) {
          voiceRef.current?.updatePeerPosition(p.userId, p.x, p.y, p.z);
        }
      },
      {
        onStatusChange: (st) => setMpStatus(st),
        onDoorbellRing: (req) => {
          setDoorbellQueue((prev) =>
            prev.some((x) => x.guestUserId === req.guestUserId)
              ? prev.map((x) => (x.guestUserId === req.guestUserId ? req : x))
              : [...prev, req],
          );
          setRoomToast(`🔔 ${req.displayName} (@${req.username}) tocou a campainha!`);
        },
        onDoorbellReply: (allowed) => {
          if (allowed) {
            controllerRef.current?.unlockVisitorBedroomDoor();
            setRoomToast("🚪 Seu amigo abriu a porta! Pode entrar no quarto!");
          } else {
            setRoomToast("🚪 O dono não pôde abrir agora. Você pode espiar pelo Olho Mágico da porta!");
          }
        },
        onDoorOpenSignal: () => {
          controllerRef.current?.triggerDoorOpen(5.0);
        },
        onHelperPermission: (allowed) => {
          setCanGuestMoveCases(allowed);
          if (!allowed) {
            setCarryingUid(null);
          }
          setRoomToast(
            allowed
              ? "✅ O dono autorizou você a mover e carregar as caixinhas nesta visita!"
              : "🔒 Sua permissão pra mover caixinhas foi encerrada.",
          );
        },
        onKicked: () => {
          setCanGuestMoveCases(false);
          setCarryingUid(null);
          onLeaveDoor();
        },
        onPeerJoined: () => {
          // Quando um amigo entra no quarto, o dono envia as posições atuais das caixinhas pra sincronizar 100%!
          if (!readOnly) {
            window.setTimeout(() => {
              const patches = roomRef.current.placements.map((p) => ({
                uid: p.uid,
                gameId: p.gameId,
                wishlistId: p.wishlistId,
                bookcase: p.bookcase ?? 0,
                shelf: p.shelf,
                x: p.x,
                z: p.z,
                rotY: p.rotY,
                flat: p.flat,
                stackLevel: p.stackLevel,
                freePos: p.freePos ?? null,
              }));
              mpRef.current?.broadcastPlacementsSnapshot(patches);
              if (cloudHydratedRef.current) {
                mpRef.current?.broadcastRoomState({
                  state: roomRef.current,
                  pendingGift: getCurrentPendingGift(),
                });
              }
              mpRef.current?.setAuthorizedHelperIds(authorizedHelpersRef.current);
              mpRef.current?.broadcastRoomMedia({
                bedsideMusic: roomRef.current.bedsideMusic
                  ? {
                      ...roomRef.current.bedsideMusic,
                      currentTime:
                        roomRef.current.bedsideMusic.provider === "ytmusic"
                          ? getLivePhoneYtTime()
                          : roomRef.current.bedsideMusic.currentTime,
                      updatedAt: Date.now(),
                    }
                  : null,
                pcYoutube: roomRef.current.pcYoutubeUrl
                  ? {
                      url: roomRef.current.pcYoutubeUrl,
                      title: roomRef.current.pcYoutubeTitle ?? null,
                      playing: Boolean(roomRef.current.pcYoutubePlaying),
                      volume: roomRef.current.pcYoutubeVolume ?? 65,
                      currentTime: getLivePcYoutubeTime(),
                      updatedAt: Date.now(),
                    }
                  : null,
              });
              if (cinemaStateRef.current.mode !== "idle") {
                mpRef.current?.broadcastCinemaState(cinemaStateRef.current);
              }
            }, 450);
          }
        },
        onCinemaSync: (incoming) => {
          setCinemaState(incoming);
          setCinemaDimmed(incoming.mode !== "idle" && incoming.playing);
          if (readOnly && incoming.grantFirstCinemaCoinHostId && myProfile?.userId) {
            const hostId = incoming.grantFirstCinemaCoinHostId;
            void (async () => {
              try {
                const { state: rawMyRoom } = await api.loadUserRoom();
                const normalized = normalizeRoomState(rawMyRoom, gamesRef.current);
                const res = claimFirstCinemaCoin(normalizeRoomEconomy(normalized.economy), hostId);
                if (res.awarded) {
                  await api.saveUserRoom({ ...normalized, economy: res.next });
                  setRoomToast("🎬 +1 moedinha ganha por assistir à 1ª sessão de cinema com seu amigo!");
                }
              } catch {
                // ignora se offline
              }
            })();
          }
          if (incoming.mode === "youtube" && incoming.url) {
            setRoomToast(`🎬 Cinema: “${incoming.title || "Sessão sincronizada"}” rodando no Telão!`);
          } else if (incoming.mode === "mp4" && incoming.url && cinemaVideoRef.current) {
            const vid = cinemaVideoRef.current;
            if (vid.src !== incoming.url) {
              vid.srcObject = null;
              vid.src = incoming.url;
            }
            const drift = Math.abs((vid.currentTime || 0) - incoming.currentTime);
            if (drift > 1.8 && Number.isFinite(incoming.currentTime)) {
              vid.currentTime = incoming.currentTime;
            }
            if (incoming.playing) void vid.play().catch(() => {});
            else vid.pause();
            controllerRef.current?.setCinemaVideoElement(vid);
          } else if (incoming.mode === "idle") {
            if (cinemaVideoRef.current) {
              cinemaVideoRef.current.pause();
              cinemaVideoRef.current.srcObject = null;
              cinemaVideoRef.current.removeAttribute("src");
            }
            controllerRef.current?.setCinemaVideoElement(null);
          }
        },
        onRoomMediaSync: (media) => {
          if (!readOnly) return;
          if (media.pcYoutube !== undefined) {
            const nextVid = media.pcYoutube?.url ? parseYouTubeVideoId(media.pcYoutube.url) : null;
            if (nextVid) {
              const baseSec =
                typeof media.pcYoutube?.currentTime === "number" &&
                Number.isFinite(media.pcYoutube.currentTime)
                  ? Math.max(0, media.pcYoutube.currentTime)
                  : 0;
              const transitSec =
                media.pcYoutube?.playing && typeof media.pcYoutube.updatedAt === "number"
                  ? Math.max(0, Math.min(15, (Date.now() - media.pcYoutube.updatedAt) / 1000))
                  : 0;
              const syncedSec = baseSec + transitSec;
              pcYtSyncTargetRef.current = {
                videoId: nextVid,
                currentTime: syncedSec,
                updatedAt: Date.now(),
                playing: Boolean(media.pcYoutube?.playing),
                seq: Date.now(),
              };
              setPcYtSyncSeq((s) => s + 1);
            } else {
              pcYtSyncTargetRef.current = null;
            }
          }
          if (media.bedsideMusic !== undefined) {
            if (media.bedsideMusic?.provider === "ytmusic" && media.bedsideMusic.url) {
              const baseSec =
                typeof media.bedsideMusic.currentTime === "number" &&
                Number.isFinite(media.bedsideMusic.currentTime)
                  ? Math.max(0, media.bedsideMusic.currentTime)
                  : 0;
              const transitSec =
                media.bedsideMusic.playing && typeof media.bedsideMusic.updatedAt === "number"
                  ? Math.max(0, Math.min(15, (Date.now() - media.bedsideMusic.updatedAt) / 1000))
                  : 0;
              phoneYtSyncTargetRef.current = {
                url: media.bedsideMusic.url,
                currentTime: baseSec + transitSec,
                updatedAt: Date.now(),
                playing: Boolean(media.bedsideMusic.playing),
              };
              setPhoneYtSyncSeq((s) => s + 1);
            } else {
              phoneYtSyncTargetRef.current = null;
            }
          }
          setRoom((prev) => ({
            ...prev,
            bedsideMusic:
              media.bedsideMusic !== undefined ? media.bedsideMusic : prev.bedsideMusic,
            pcYoutubeUrl:
              media.pcYoutube !== undefined ? (media.pcYoutube?.url ?? null) : prev.pcYoutubeUrl,
            pcYoutubeTitle:
              media.pcYoutube !== undefined
                ? (media.pcYoutube?.title ?? null)
                : prev.pcYoutubeTitle,
            pcYoutubePlaying:
              media.pcYoutube !== undefined
                ? Boolean(media.pcYoutube?.playing)
                : prev.pcYoutubePlaying,
            pcYoutubeVolume:
              media.pcYoutube !== undefined && typeof media.pcYoutube?.volume === "number"
                ? media.pcYoutube.volume
                : prev.pcYoutubeVolume,
          }));
          if (media.bedsideMusic?.playing) {
            setPhoneDockExpanded(true);
            const provName =
              media.bedsideMusic.provider === "spotify"
                ? "Spotify"
                : media.bedsideMusic.provider === "ytmusic"
                  ? "YouTube Music"
                  : "Deezer";
            setRoomToast(
              `🎵 Música no celular (${provName}): ${media.bedsideMusic.title || "Tocando sincronizado no quarto!"}`,
            );
          }
        },
        onChatMessage: (msg) => {
          setChatMessages((prev) => [...prev.slice(-49), msg]);
          controllerRef.current?.showAvatarSpeechBubble(msg.userId, msg.text);
          if (!chatOpenRef.current) {
            setChatUnread((c) => c + 1);
          }
          window.setTimeout(() => {
            chatScrollRef.current?.scrollTo({
              top: chatScrollRef.current.scrollHeight,
              behavior: "smooth",
            });
          }, 40);
        },
        onPeerLeft: (leftUserId) => {
          // Assim que o amigo sai do quarto, perde automaticamente a permissão temporária!
          if (!readOnly && authorizedHelpersRef.current.includes(leftUserId)) {
            const nextList = authorizedHelpersRef.current.filter((id) => id !== leftUserId);
            setAuthorizedHelpers(nextList);
            mpRef.current?.setAuthorizedHelperIds(nextList);
          }
          setSelectedPeerUserId((curr) => (curr === leftUserId ? null : curr));
        },
        onCaseMoveBroadcast: (fromUserId, patch) => {
          // Se sou o dono: só aceita se esse amigo está autorizado AGORA nesta visita!
          if (!readOnly && !authorizedHelpersRef.current.includes(fromUserId)) {
            return;
          }
          const matchesPatch = (p: RoomPlacement) =>
            p.uid === patch.uid ||
            (patch.gameId != null && p.gameId === patch.gameId) ||
            (patch.wishlistId != null && p.wishlistId === patch.wishlistId);
          setRoom((prev) => {
            const nextPlacements = prev.placements.map((p) =>
              matchesPatch(p)
                ? {
                    ...p,
                    bookcase: patch.bookcase,
                    shelf: patch.shelf,
                    x: patch.x,
                    z: patch.z,
                    rotY: patch.rotY,
                    flat: patch.flat,
                    stackLevel: patch.stackLevel,
                    freePos: patch.freePos ?? null,
                  }
                : p,
            );
            // Dono reenvia snapshot pros outros amigos no quarto verem a ajuda em tempo real!
            if (!readOnly) {
              mpRef.current?.broadcastPlacementsSnapshot(
                nextPlacements.map((p) => ({
                  uid: p.uid,
                  gameId: p.gameId,
                  wishlistId: p.wishlistId,
                  bookcase: p.bookcase ?? 0,
                  shelf: p.shelf,
                  x: p.x,
                  z: p.z,
                  rotY: p.rotY,
                  flat: p.flat,
                  stackLevel: p.stackLevel,
                  freePos: p.freePos ?? null,
                })),
              );
            }
            return { ...prev, placements: nextPlacements };
          });
        },
        onPlacementsSync: (patches) => {
          if (!readOnly) return; // Só visitantes aplicam snapshot vindo do dono!
          setRoom((prev) => ({
            ...prev,
            placements: prev.placements.map((p) => {
              const found = patches.find(
                (pt) =>
                  pt.uid === p.uid ||
                  (pt.gameId != null && pt.gameId === p.gameId) ||
                  (pt.wishlistId != null && pt.wishlistId === p.wishlistId),
              );
              if (!found) return p;
              return {
                ...p,
                bookcase: found.bookcase,
                shelf: found.shelf,
                x: found.x,
                z: found.z,
                rotY: found.rotY,
                flat: found.flat,
                stackLevel: found.stackLevel,
                freePos: found.freePos ?? null,
              };
            }),
          }));
        },
        onRoomStateSync: (payload, fromUserId) => {
          if (!readOnly) return;
          if (roomOwnerUserId && fromUserId !== roomOwnerUserId) return;
          setRoom(
            normalizeRoomState(
              payload.state,
              gamesRef.current,
              roomRef.current.mobileQuality,
            ),
          );
          if ("pendingGift" in payload) {
            setHostPendingGift(payload.pendingGift ?? null);
          }
        },
        onRoomCloudSaved: (fromUserId) => {
          if (!readOnly) return;
          if (roomOwnerUserId && fromUserId !== roomOwnerUserId) return;
          void api
            .loadUserRoom(roomOwnerUserId ?? undefined)
            .then((res) => {
              if (!res.state) return;
              setRoom(
                normalizeRoomState(
                  res.state,
                  gamesRef.current,
                  roomRef.current.mobileQuality,
                ),
              );
            })
            .catch(() => {});
        },
        initialPose: enterViaDoorway
          ? { x: 2.55, y: 1.24, z: 6.92, yaw: 0, pitch: -0.04 }
          : undefined,
      },
    );
    mpRef.current = client;
    return () => {
      mpRef.current = null;
      setRemotePeers([]);
      controllerRef.current?.syncRemotePeers([]);
      client.dispose();
    };
  }, [
    roomOwnerUserId,
    enterViaDoorway,
    myProfile?.userId,
    myProfile?.username,
    myProfile?.displayName,
    myProfile?.avatarUrl,
    myProfile?.avatarColor,
    myProfile?.shirtColor,
    myProfile?.shirtDesign,
    myProfile?.shirtImageUrl,
    myProfile?.pantsStyle,
    myProfile?.pantsColor,
    myProfile?.pantsDesign,
    myProfile?.pantsImageUrl,
    myProfile?.skinTone,
    myProfile?.gender,
    myProfile?.species,
    room.equippedExtras,
    myProfile?.hairStyle,
    myProfile?.hairColor,
  ]);

  // Cliente de Voz por Proximidade 3D (WebRTC + Web Audio HRTF) + Recepção da Tela do Cinema!
  useEffect(() => {
    const hostId = roomOwnerUserId || myProfile?.userId;
    if (!hostId || !myProfile) return;
    const vc = new RoomVoice3DClient(
      hostId,
      {
        userId: myProfile.userId,
        username: myProfile.username,
        displayName: myProfile.displayName,
      },
      {
        onVoicePeersChange: (list) => setVoicePeers(list),
        onSpeakingChange: (ids) => controllerRef.current?.setAvatarSpeakingIds(ids),
        onRemoteScreenStream: (stream) => {
          const vid = cinemaVideoRef.current;
          if (!vid) return;
          if (stream) {
            vid.src = "";
            vid.srcObject = stream;
            vid.muted = false;
            vid.volume = Math.max(0, Math.min(1, (cinemaStateRef.current.volume ?? 75) / 100));
            void vid.play().catch(() => {});
            controllerRef.current?.setCinemaVideoElement(vid);
            setCinemaDimmed(true);
            setCinemaState((prev) => ({
              ...prev,
              mode: "screenshare",
              title: "Transmissão ao vivo no Telão",
              playing: true,
              updatedAt: Date.now(),
            }));
            setRoomToast("🎬 Transmissão ao vivo recebida no Telão da Sala de Cinema!");
          } else if (!localScreenSharing) {
            vid.pause();
            vid.srcObject = null;
            controllerRef.current?.setCinemaVideoElement(null);
            setCinemaDimmed(false);
            setCinemaState((prev) =>
              prev.mode === "screenshare" ? { ...prev, mode: "idle", playing: false } : prev,
            );
          }
        },
        onError: (msg) => setRoomToast(msg),
      },
    );
    voiceRef.current = vc;
    return () => {
      voiceRef.current = null;
      setVoiceInCall(false);
      setVoiceMuted(false);
      setVoicePeers([]);
      setLocalScreenSharing(false);
      vc.dispose();
    };
  }, [roomOwnerUserId, myProfile?.userId, myProfile?.username, myProfile?.displayName]);

  const myProfileRef = useRef(myProfile);
  myProfileRef.current = myProfile;

  // Sincroniza o bonequinho do próprio jogador com o Espelho 3D (sempre refletindo a última roupa salva!)
  const syncMyMirrorAvatar = (ctrl: RoomThreeController | null, prof: UserProfile | null | undefined) => {
    if (!ctrl || !prof) return;
    ctrl.setLocalAvatarProfile({
      userId: prof.userId,
      username: prof.username,
      displayName: prof.displayName,
      avatarUrl: prof.avatarUrl,
      avatarColor: prof.avatarColor,
      shirtColor: prof.shirtColor,
      shirtDesign: prof.shirtDesign,
      shirtImageUrl: prof.shirtImageUrl,
      pantsStyle: prof.pantsStyle,
      pantsColor: prof.pantsColor,
      pantsDesign: prof.pantsDesign,
      pantsImageUrl: prof.pantsImageUrl,
      skinTone: prof.skinTone,
      gender: prof.gender,
      species: prof.species,
      equippedExtras: roomRef.current.equippedExtras,
      hairStyle: prof.hairStyle,
      hairColor: prof.hairColor,
      x: 0,
      y: 1.24,
      z: 3.25,
      yaw: 0,
      pitch: 0,
      activity: null,
      heldItem: null,
      isHost: !readOnly,
      updatedAt: Date.now(),
    });
  };

  useEffect(() => {
    syncMyMirrorAvatar(controllerRef.current, myProfile);
  }, [
    readOnly,
    myProfile?.userId,
    myProfile?.username,
    myProfile?.displayName,
    myProfile?.avatarUrl,
    myProfile?.avatarColor,
    myProfile?.shirtColor,
    myProfile?.shirtDesign,
    myProfile?.shirtImageUrl,
    myProfile?.pantsStyle,
    myProfile?.pantsColor,
    myProfile?.pantsDesign,
    myProfile?.pantsImageUrl,
    myProfile?.skinTone,
    myProfile?.gender,
    myProfile?.species,
    room.equippedExtras,
    myProfile?.hairStyle,
    myProfile?.hairColor,
  ]);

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
        const forceBlurayInRoom =
          g.mediaType === "animes" || g.mediaType === "series" || g.mediaType === "doramas";
        const spec = forceBlurayInRoom
          ? boxFormatSpec("bluray")
          : g.boxFormat
            ? boxFormatSpec(g.boxFormat)
            : detectBoxFormat(g.platform, g.mediaType);
        const sb = sectionBadge(g.section, g.mediaType);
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
          readingAuthor: g.developer,
          readingGenre: g.genre,
          readingExcerpt: g.readingExcerpt,
          placement,
        });
      } else if (placement.source === "wishlist" && placement.wishlistId) {
        const w = wishMap.get(placement.wishlistId);
        if (!w) continue;
        const spec = boxFormatSpec(w.boxFormat);
        const key = discCacheKey(w.title, spec.key);
        const intel = discIntelMap[key] ?? matchKnownDiscCount(w.title, spec.key);
        const wk: WishlistKind = w.wishKind ?? "zerar";
        const wishBadge =
          wk === "assistir"
            ? { label: "Quero assistir", color: "#38bdf8", seal: "QUERO ASSISTIR" }
            : wk === "ler"
              ? { label: "Quero ler", color: "#34d399", seal: "QUERO LER" }
              : { label: "Quero jogar", color: "#fb7185", seal: "QUERO JOGAR" };
        out.push({
          uid: placement.uid,
          title: w.title,
          platform: w.platform || null,
          spec,
          coverUrl: w.coverUrl,
          backCoverUrl: w.backCoverUrl,
          badge: wishBadge.label,
          badgeColor: wishBadge.color,
          wishlistSealLabel: wishBadge.seal,
          discCount: w.discCount ?? intel?.discCount ?? 1,
          discLabels: w.discLabels ?? intel?.discLabels,
          discArtUrls: w.discArtUrls?.length ? w.discArtUrls : intel?.discArtUrls,
          readingExcerpt: w.readingExcerpt ?? null,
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
          setCarryingUid(null);
          const existing = roomRef.current.placements.find((p) => p.uid === uid);
          const nextPlacements = roomRef.current.placements.map((p) =>
            p.uid === uid ? { ...p, ...next, freePos: next.freePos ?? null } : p,
          );
          setRoom((prev) => ({
            ...prev,
            placements: prev.placements.map((p) =>
              p.uid === uid ? { ...p, ...next, freePos: next.freePos ?? null } : p,
            ),
          }));
          mpRef.current?.broadcastCaseMove({
            uid,
            gameId: existing?.gameId,
            wishlistId: existing?.wishlistId,
            bookcase: next.bookcase,
            shelf: next.shelf,
            x: next.x,
            z: next.z,
            rotY: next.rotY,
            flat: next.flat,
            stackLevel: next.stackLevel,
            freePos: next.freePos ?? null,
          });
          if (!readOnly) {
            mpRef.current?.broadcastPlacementsSnapshot(
              nextPlacements.map((p) => ({
                uid: p.uid,
                gameId: p.gameId,
                wishlistId: p.wishlistId,
                bookcase: p.bookcase ?? 0,
                shelf: p.shelf,
                x: p.x,
                z: p.z,
                rotY: p.rotY,
                flat: p.flat,
                stackLevel: p.stackLevel,
                freePos: p.freePos ?? null,
              })),
            );
          }
          setRoomToast(
            next.freePos
              ? "Caixinha colocada! Você pode arrastar ela pra ajustar na superfície!"
              : `Posição salva (${getBookcaseLabel(next.bookcase)} · P${next.shelf + 1})!`,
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
          const found = roomRef.current.actionFigures.find((f) => f.id === figureId);
          if (found?.wrappedForGift) {
            setInspectingFigureId(null);
            setWrappedGiftFigureId(figureId);
            return;
          }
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
          setRoom((prev) => {
            const econ = normalizeRoomEconomy(prev.economy);
            let nextEcon = econ;
            if (!isUnlimitedRef.current && pend.consumeEconomyPass === "gift-monthly") {
              nextEcon = { ...econ, giftFigureMonthUsed: currentMonthKey() };
            } else if (!isUnlimitedRef.current && pend.consumeEconomyPass === "personal") {
              const mk = currentMonthKey();
              if (econ.personalFigureMonthUsed !== mk) {
                nextEcon = { ...econ, personalFigureMonthUsed: mk };
              } else {
                nextEcon = { ...econ, figuresPurchasedUsed: econ.figuresPurchasedUsed + 1 };
              }
            }
            return {
              ...prev,
              actionFigures: [...prev.actionFigures, created],
              economy: nextEcon,
            };
          });
          setPendingFigure(null);
          setRoomToast(
            created.wrappedForGift
              ? `🎁 Presente embrulhado “${created.name}” colocado no quarto! Clique nele quando quiser enviar pra um amigo (você não pode desembrulhar!).`
              : `Action Figure “${created.name}” colocado no quarto! (Depois de criado, não pode mais ser editado — apenas movido ou presenteado!)`,
          );
        },
        onMediaPulledChange: (pulled, discIdx) => {
          setHandMediaPulled(pulled);
          setHandPulledDiscIndex(discIdx);
        },
        onShelfClick: ({ bookcase, shelf, x, surface }) => {
          setHoverInfo(null);
          setPosterDialog(null);
          setBookcaseDialog(null);
          setLightSwitchOpen(false);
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
        onBookcaseClick: (bookcaseId) => {
          setHoverInfo(null);
          setShelfDialog(null);
          setPosterDialog(null);
          setFigureDialog(null);
          setLightSwitchOpen(false);
          setActiveBookcase(bookcaseId);
          setBookcaseDialog({ bookcaseId, tab: "edit" });
        },
        onLightSwitchClick: (zone) => {
          setHoverInfo(null);
          setShelfDialog(null);
          setBookcaseDialog(null);
          setPosterDialog(null);
          setFigureDialog(null);
          setWallRadialMenu(null);
          setLightSwitchZone(zone);
          setLightSwitchOpen(true);
        },
        onLabelClick: (labelId) => {
          const found = roomRef.current.shelfLabels.find((l) => l.id === labelId);
          if (!found) return;
          setHoverInfo(null);
          setPosterDialog(null);
          setWallRadialMenu(null);
          setLabelTextInput(found.text);
          setLabelStyleInput(found.style);
          setLabelAlign("click");
          setShelfDialog({
            tab: "label",
            bookcase: found.bookcase,
            shelf: found.shelf,
            wallShelfId: found.wallShelfId ?? null,
            x: found.x,
            editingLabelId: found.id,
          });
        },
        onLabelMove: (labelId, next) => {
          setRoom((prev) => ({
            ...prev,
            shelfLabels: prev.shelfLabels.map((l) =>
              l.id === labelId
                ? {
                    ...l,
                    bookcase: next.bookcase,
                    shelf: next.shelf,
                    x: next.x,
                    wallShelfId: next.wallShelfId ?? null,
                  }
                : l,
            ),
          }));
          setRoomToast("Plaquinha reposicionada!");
        },
        onLabelResize: (labelId, customW) => {
          setRoom((prev) => ({
            ...prev,
            shelfLabels: prev.shelfLabels.map((l) =>
              l.id === labelId ? { ...l, customW } : l,
            ),
          }));
        },
        onDividerClick: (dividerId) => {
          const found = roomRef.current.shelfDividers.find((d) => d.id === dividerId);
          if (!found) return;
          setHoverInfo(null);
          setPosterDialog(null);
          setWallRadialMenu(null);
          setDividerStyleInput(found.style);
          setDividerHeightInput(found.height ?? 0.26);
          setShelfDialog({
            tab: "divider",
            bookcase: found.bookcase,
            shelf: found.shelf,
            wallShelfId: found.wallShelfId ?? null,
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
        onFloorClick: (zone) => {
          setHoverInfo(null);
          setWallRadialMenu(null);
          setShelfDialog(null);
          setBookcaseDialog(null);
          setLightSwitchOpen(false);
          setPosterDialog(null);
          setFigureDialog(null);
          setFloorEditZone(zone);
          setWallPanelTarget("floor");
          setWallStyleOpen(true);
        },
        onElevatorPanelChange: (inside) => {
          setElevatorPanelOpen(inside);
        },
        onPeepholeChange: (active) => {
          setPeepholeOpen(active);
          if (active) {
            setWindowMenuPos(null);
            setWindowLookMode(false);
          }
        },
        onWindowClick: ({ screenX, screenY }) => {
          setHoverInfo(null);
          setWallRadialMenu(null);
          setLightSwitchOpen(false);
          setShelfDialog(null);
          setBookcaseDialog(null);
          setPosterDialog(null);
          setFigureDialog(null);
          setWindowMenuPos({ screenX, screenY });
        },
        onLockedCinemaDoorClick: () => {
          setRoomToast("🔒 O Quarto do Cinema está trancado para visitantes do corredor!");
        },
        onCorridorDoorbellClick: () => {
          if (!readOnly) {
            controllerRef.current?.triggerDoorOpen(8);
            return;
          }
          const ownerPeer = roomOwnerUserId ? onlineUsersRef.current?.get(roomOwnerUserId) : undefined;
          const hostInside = corridorHostInsideRef.current || ownerPeer?.status === "in_own_room";
          if (!hostInside) {
            setRoomToast(
              "🔒 Seu amigo não está no quarto agora — a porta fica trancada, mas você pode espiar pelo Olho Mágico!",
            );
            return;
          }
          mpRef.current?.ringDoorbell();
          setRoomToast("🔔 Campainha tocada! Aguarde o dono abrir ou espie pelo Olho Mágico da porta!");
        },
        onWallClick: ({ wall, u, y, screenX, screenY }) => {
          setHoverInfo(null);
          setShelfDialog(null);
          setBookcaseDialog(null);
          setLightSwitchOpen(false);
          setFigureDialog(null);
          setPosterDialog(null);
          setWallStyleOpen(false);
          setWallRadialMenu({ wall, u, y, screenX, screenY });
        },
        onPlacePosterAt: ({ wall, u, y }) => {
          setPlacingPosterMode(false);
          setPosterMode("search");
          setPosterQuery("");
          setPosterAiPrompt("");
          setPosterAiEngine(null);
          setPosterImageUrl("");
          setPosterSize(wall === "door" ? "small" : "medium");
          setPosterCustomW(null);
          setPosterCustomH(null);
          setPosterStyle("black-modern");
          setPosterFramed(true);
          setPosterLit(true);
          setPosterLightColor(
            ROOM_LEDS.find((l) => l.key === roomRef.current.led)?.color ?? "#ffb627",
          );
          setPosterResults([]);
          setPosterError(null);
          setPosterDialog({ wall, u, y });
        },
        onPlaceStickerAt: ({ freePos, freeNormal }) => {
          const st = pendingStickerRef.current;
          if (!st) return;
          const isReloc = pendingStickerRelocatingRef.current;
          const placed: ShelfSticker = {
            ...st,
            freePos,
            freeNormal,
            wall: null,
          };
          setRoom((prev) => {
            const econ = normalizeRoomEconomy(prev.economy);
            return {
              ...prev,
              shelfStickers: [...prev.shelfStickers, placed],
              economy:
                isUnlimited || isReloc
                  ? econ
                  : { ...econ, stickersUsed: econ.stickersUsed + 1 },
            };
          });
          setPendingSticker(null);
          setPendingStickerRelocating(false);
          setRoomToast(`🏷️ Adesivo “${placed.label}” colado! Puxe o cantinho verde pra esticar ou clique nele pra pegar de volta.`);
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
          const curDims = getPosterDimensions(found);
          setPosterCustomW(curDims.w);
          setPosterCustomH(curDims.h);
          setPosterStyle(found.posterStyle ?? (found.framed ? "black-modern" : "poster-sheet"));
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
        onPosterResize: (posterId, nextDims) => {
          setRoom((prev) => ({
            ...prev,
            wallPosters: prev.wallPosters.map((p) =>
              p.id === posterId
                ? { ...p, customW: nextDims.customW, customH: nextDims.customH }
                : p,
            ),
          }));
          setRoomToast("Quadro redimensionado em HD sem perder qualidade!");
        },
        onPcScreenClick: () => {
          setHoverInfo(null);
          setShelfDialog(null);
          setPosterDialog(null);
          setFurnitureDialog(null);
          setPhoneDialogOpen(false);
          setPcDraftUrl(roomRef.current.pcWallpaperUrl ?? "");
          setPcDraftGlow(roomRef.current.pcGlowColor ?? "#38bdf8");
          setPcDraftTaskbar(roomRef.current.pcShowTaskbar ?? true);
          setPcYtInput(roomRef.current.pcYoutubeUrl ?? "");
          setPcYtTitleInput(roomRef.current.pcYoutubeTitle ?? "");
          setPcTab(roomRef.current.pcYoutubeUrl ? "youtube" : "wallpaper");
          setPcQuery("");
          setPcResults([]);
          setPcError(null);
          setPcDialogOpen(true);
        },
        onBedsidePhoneClick: () => {
          setHoverInfo(null);
          setShelfDialog(null);
          setPosterDialog(null);
          setFurnitureDialog(null);
          setPcDialogOpen(false);
          const cur = roomRef.current.bedsideMusic;
          setPhoneProviderTab(cur?.provider ?? "spotify");
          setPhoneLinkInput(cur?.url ?? "");
          setPhoneTitleInput(cur?.title ?? "");
          setPhoneError(null);
          setPhoneDialogOpen(true);
        },
        onCinemaScreenClick: () => {
          setHoverInfo(null);
          setShelfDialog(null);
          setPosterDialog(null);
          setFurnitureDialog(null);
          setPcDialogOpen(false);
          setPhoneDialogOpen(false);
          setCinemaError(null);
          setCinemaDialogOpen(true);
        },
        onSeatChange: (seat) => {
          setSeatedSeat(seat);
          if (seat) {
            setRoomToast(`💺 Sentado na ${seat.label}! Aperte WASD pra levantar ou clique no Telão.`);
          }
        },
        onZoneChange: (zone) => {
          setRoomZone(zone);
          if (zone === "cinema") {
            setRoomToast("🎬 Bem-vindo ao Quarto do Cinema! Clique no sofazão fofinho pra sentar ou no Telão!");
          }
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
        onGiftBoxClick: (giftId) => {
          if (giftId.startsWith("cloth:")) {
            const rawId = giftId.slice(6);
            const foundCloth = unclaimedClothingGiftsRef.current.find((g) => g.id === rawId);
            if (foundCloth) setOpeningClothingGift(foundCloth);
            return;
          }
          const rawFigId = giftId.startsWith("fig:") ? giftId.slice(4) : giftId;
          const found = unopenedGiftsRef.current.find((g) => g.id === rawFigId);
          if (found) setOpeningGift(found);
        },
        onWallShelfClick: (shelfId) => {
          const found = roomRef.current.wallShelves.find((s) => s.id === shelfId);
          if (!found) return;
          setEditingWallShelfId(found.id);
          setWallShelfWidth(found.width);
          setWallShelfStyle(found.style);
          setWallShelfLit(found.lit);
        },
        onWallShelfMove: (shelfId, nextPos) => {
          setRoom((prev) => ({
            ...prev,
            wallShelves: prev.wallShelves.map((s) =>
              s.id === shelfId ? { ...s, ...nextPos } : s,
            ),
          }));
          setRoomToast("Prateleira avulsa movida pra nova posição!");
        },
        onStickerClick: (stickerId) => {
          setSelectedStickerId(stickerId);
        },
        onStickerMove: (stickerId, nextSt) => {
          setRoom((prev) => ({
            ...prev,
            shelfStickers: prev.shelfStickers.map((s) =>
              s.id === stickerId ? { ...s, ...nextSt } : s,
            ),
          }));
          setRoomToast("Adesivo colado na nova superfície!");
        },
        onStickerResize: (stickerId, size) => {
          setRoom((prev) => ({
            ...prev,
            shelfStickers: prev.shelfStickers.map((s) =>
              s.id === stickerId ? { ...s, size } : s,
            ),
          }));
        },
        onRugResize: ({ scaleX, scaleZ }) => {
          setRoom((prev) => ({
            ...prev,
            rugScaleX: scaleX,
            rugScaleZ: scaleZ,
          }));
        },
        onShopFurnitureClick: (itemId) => {
          if (readOnly) return;
          setHoverInfo(null);
          setWallRadialMenu(null);
          setSelectedShopFurnitureId(itemId);
        },
        onPlaceShopFurnitureAt: ({ kind, movingId, x, z, rotY }) => {
          setRoom((prev) => {
            const list = prev.shopFurniture ?? [];
            if (movingId) {
              return {
                ...prev,
                shopFurniture: list.map((it) =>
                  it.id === movingId ? { ...it, x, z, rotY } : it,
                ),
              };
            }
            const nextItem: ShopFurnitureItem = {
              id: createUid("furn"),
              kind,
              x,
              z,
              rotY,
            };
            return { ...prev, shopFurniture: [...list, nextItem] };
          });
          setPlacingShopFurniture(null);
          setRoomToast("Móvel colocado no quarto! Clique nele quando quiser mover ou girar.");
        },
        onWardrobeClick: () => {
          setHoverInfo(null);
          setShelfDialog(null);
          setPosterDialog(null);
          setFurnitureDialog(null);
          setMirrorBarOpen(false);
          setWardrobeOpen(true);
        },
        onMirrorClick: () => {
          setHoverInfo(null);
          setShelfDialog(null);
          setPosterDialog(null);
          setFurnitureDialog(null);
          setMirrorBarOpen(true);
          ctrl?.focusMirror();
        },
        onGoalsPlaqueClick: () => {
          if (readOnly) return;
          setHoverInfo(null);
          setShelfDialog(null);
          setPosterDialog(null);
          setFurnitureDialog(null);
          setGoalsModalOpen(true);
        },
        onGoalsPlaqueMove: (nextGp) => {
          if (readOnly) return;
          setRoom((prev) => ({
            ...prev,
            economy: {
              ...normalizeRoomEconomy(prev.economy),
              goalsPlaque: nextGp,
            },
          }));
          setRoomToast("🏆 Placa de Metas & Moedinhas movida pra nova superfície!");
        },
        onRemotePeerClick: (peerUserId) => {
          if (readOnly) return;
          setHoverInfo(null);
          setShelfDialog(null);
          setPosterDialog(null);
          setFurnitureDialog(null);
          setMirrorBarOpen(false);
          setSelectedPeerUserId(peerUserId);
        },
        onLocalPoseTick: (pose) => {
          voiceRef.current?.updateSpatialListener(pose.x, pose.y, pose.z, pose.yaw);
          mpRef.current?.updateLocalPose({
            ...pose,
            activity: currentActivityRef.current,
            heldItem: currentHeldItemRef.current,
          });
        },
        onQualityTierChange: (tier) => setLiveMobileTier(tier),
      });
      controllerRef.current = ctrl;
      syncMyMirrorAvatar(ctrl, myProfileRef.current);
      if (arriveViaElevator) {
        if (readOnly) {
          ctrl.setCorridorVisitorLocked(true);
        }
        ctrl.startInsideElevator(roomOwnerProfile?.username || "T  ●");
      } else if (enterViaDoorway) {
        ctrl.enterFromDoorway();
      }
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

  const unopenedGiftsRef = useRef(unopenedGifts);
  unopenedGiftsRef.current = unopenedGifts;
  const unclaimedClothingGiftsRef = useRef(unclaimedClothingGifts);
  unclaimedClothingGiftsRef.current = unclaimedClothingGifts;

  // Sincroniza papel de parede das paredes do quarto 3D (global + individuais por parede)!
  useEffect(() => {
    controllerRef.current?.setRoomWallStyle(
      room.roomWallStyle,
      room.roomWallCustomUrl,
      room.roomWallColor ?? "#1b1c26",
    );
    controllerRef.current?.setPerWallStyles(room.perWallStyles);
  }, [room.roomWallStyle, room.roomWallCustomUrl, room.roomWallColor, room.perWallStyles]);

  // Sincroniza piso/chão do quarto, corredor e cinema (100% livres e independentes!)
  useEffect(() => {
    controllerRef.current?.setRoomFloorStyle(
      room.roomFloorStyle ?? "wood-dark",
      room.roomFloorCustomUrl ?? null,
      room.roomFloorColor ?? "#2b1b11",
    );
  }, [room.roomFloorStyle, room.roomFloorCustomUrl, room.roomFloorColor]);

  useEffect(() => {
    controllerRef.current?.setZoneFloorStyle(
      "corridor",
      room.corridorFloorStyle,
      room.corridorFloorCustomUrl,
      room.corridorFloorColor,
    );
  }, [room.corridorFloorStyle, room.corridorFloorCustomUrl, room.corridorFloorColor]);

  useEffect(() => {
    controllerRef.current?.setZoneFloorStyle(
      "cinema",
      room.cinemaFloorStyle,
      room.cinemaFloorCustomUrl,
      room.cinemaFloorColor,
    );
  }, [room.cinemaFloorStyle, room.cinemaFloorCustomUrl, room.cinemaFloorColor]);

  // Sincroniza iluminação independente do Corredor e da Sala de Cinema!
  useEffect(() => {
    controllerRef.current?.setCorridorLighting(
      room.corridorBrightness ?? 70,
      room.corridorLightColor ?? "#ffcf88",
    );
  }, [room.corridorBrightness, room.corridorLightColor]);

  useEffect(() => {
    controllerRef.current?.setCinemaLighting(
      room.cinemaBrightness ?? 60,
      room.cinemaLightColor ?? "#ffe1b5",
    );
  }, [room.cinemaBrightness, room.cinemaLightColor]);

  // Sincroniza estilo e cor personalizada do Guarda-Roupas 3D!
  useEffect(() => {
    controllerRef.current?.setWardrobeAppearance(
      room.wardrobeStyle ?? "dark-walnut",
      room.wardrobeColor ?? null,
    );
  }, [room.wardrobeStyle, room.wardrobeColor]);

  // Sincroniza desenho/cor/foto fofinha do Tapete 3D!
  useEffect(() => {
    controllerRef.current?.setRugAppearance(
      room.rugStyle ?? "plush-purple",
      room.rugColor ?? "#31284a",
      room.rugImageUrl ?? null,
    );
  }, [room.rugStyle, room.rugColor, room.rugImageUrl]);

  useEffect(() => {
    controllerRef.current?.setRugScale(room.rugScaleX ?? 1, room.rugScaleZ ?? 1);
  }, [room.rugScaleX, room.rugScaleZ]);

  useEffect(() => {
    controllerRef.current?.setBedBlanketAppearance(
      room.bedBlanketStyle ?? "navy-plush",
      room.bedBlanketColor ?? "#1e294a",
      room.bedBlanketImageUrl ?? null,
    );
  }, [room.bedBlanketStyle, room.bedBlanketColor, room.bedBlanketImageUrl]);

  useEffect(() => {
    controllerRef.current?.setChairColor(room.chairColor ?? "#22498a");
  }, [room.chairColor]);

  // Sincroniza tela acesa do celular 3D em pé no criado-mudo (Spotify / Deezer)!
  useEffect(() => {
    controllerRef.current?.setBedsideMusic(room.bedsideMusic ?? null);
  }, [room.bedsideMusic]);

  const activePcYoutubeId = useMemo(
    () => (room.pcYoutubeUrl ? parseYouTubeVideoId(room.pcYoutubeUrl) : null),
    [room.pcYoutubeUrl],
  );

  // Envia comandos de controle ao vivo pro player oficial do YouTube (play, pause, volume, mute)!
  const sendYouTubeCommand = (func: string, args: unknown[] = []) => {
    const win = pcYoutubeIframeRef.current?.contentWindow;
    if (!win) return;
    try {
      win.postMessage(JSON.stringify({ event: "command", func, args }), "*");
    } catch {
      // ignora
    }
  };

  useEffect(() => {
    controllerRef.current?.setPcYoutubeOverlayElement(pcYoutubeOverlayRef.current);
    controllerRef.current?.setPcYoutubeState(Boolean(activePcYoutubeId));
  }, [activePcYoutubeId]);

  useEffect(() => {
    controllerRef.current?.setWindowStreetViewOverlayElement(windowStreetViewOverlayRef.current);
    controllerRef.current?.setWindowStreetViewActive(Boolean(room.windowView));
  }, [room.windowView]);

  useEffect(() => {
    controllerRef.current?.setWindowOpen(effectiveWindowOpen);
  }, [effectiveWindowOpen]);

  useEffect(() => {
    if (!activePcYoutubeId) return;
    const t = window.setTimeout(() => {
      sendYouTubeCommand("setVolume", [room.pcYoutubeVolume ?? 65]);
      sendYouTubeCommand(pcYtMuted ? "mute" : "unMute");
      if (readOnly) {
        const target = pcYtSyncTargetRef.current;
        if (target && target.videoId === activePcYoutubeId) {
          const elapsed = target.playing
            ? Math.max(0, (Date.now() - target.updatedAt) / 1000)
            : 0;
          const desired = Math.max(0, target.currentTime + elapsed);
          const localNow = getLivePcYoutubeTime();
          if (desired > 1 || Math.abs(localNow - desired) > 1.8) {
            sendYouTubeCommand("seekTo", [Math.floor(desired), true]);
            pcYtClockRef.current = {
              videoId: activePcYoutubeId,
              currentTime: desired,
              updatedAt: Date.now(),
              playing: target.playing,
            };
          }
        }
      }
      sendYouTubeCommand(room.pcYoutubePlaying ? "playVideo" : "pauseVideo");
    }, 350);
    return () => window.clearTimeout(t);
  }, [activePcYoutubeId, room.pcYoutubeVolume, room.pcYoutubePlaying, pcYtMuted, pcYtSyncSeq, readOnly]);

  // Escuta o segundo exato e play/pause do player oficial do YouTube no PC (sincroniza seek + entrada no meio do vídeo!)
  useEffect(() => {
    if (!activePcYoutubeId) {
      pcYtClockRef.current = {
        videoId: null,
        currentTime: 0,
        updatedAt: Date.now(),
        playing: false,
      };
      return;
    }
    const onYtMessage = (event: MessageEvent) => {
      const iframeWin = pcYoutubeIframeRef.current?.contentWindow;
      if (!iframeWin || event.source !== iframeWin) return;
      let data: unknown = event.data;
      if (typeof data === "string") {
        try {
          data = JSON.parse(data);
        } catch {
          return;
        }
      }
      if (!data || typeof data !== "object") return;
      const msg = data as {
        event?: string;
        info?: { currentTime?: number; playerState?: number };
      };
      if (msg.event !== "infoDelivery" || !msg.info) return;

      const now = Date.now();
      const prev = pcYtClockRef.current;
      const sameVid = prev.videoId === activePcYoutubeId;
      const expected = sameVid
        ? prev.playing
          ? prev.currentTime + Math.max(0, (now - prev.updatedAt) / 1000)
          : prev.currentTime
        : 0;

      const nextTime =
        typeof msg.info.currentTime === "number" && Number.isFinite(msg.info.currentTime)
          ? Math.max(0, msg.info.currentTime)
          : expected;
      const stateCode = msg.info.playerState;
      const nextPlaying =
        stateCode === 1
          ? true
          : stateCode === 2 || stateCode === 0
            ? false
            : sameVid
              ? prev.playing
              : Boolean(roomRef.current.pcYoutubePlaying);

      const jumped =
        sameVid &&
        typeof msg.info.currentTime === "number" &&
        Math.abs(nextTime - expected) > 2.0;
      const playToggled =
        (stateCode === 1 && !roomRef.current.pcYoutubePlaying) ||
        (stateCode === 2 && Boolean(roomRef.current.pcYoutubePlaying));

      pcYtClockRef.current = {
        videoId: activePcYoutubeId,
        currentTime: nextTime,
        updatedAt: now,
        playing: nextPlaying,
      };

      if (!readOnly && roomRef.current.pcYoutubeUrl && (jumped || playToggled)) {
        if (playToggled) {
          setRoom((r) => ({ ...r, pcYoutubePlaying: nextPlaying }));
        }
        if (now - pcYtLastBroadcastSeekAtRef.current > 450) {
          pcYtLastBroadcastSeekAtRef.current = now;
          mpRef.current?.broadcastRoomMedia({
            pcYoutube: {
              url: roomRef.current.pcYoutubeUrl,
              title: roomRef.current.pcYoutubeTitle ?? null,
              playing: nextPlaying,
              volume: roomRef.current.pcYoutubeVolume ?? 65,
              currentTime: nextTime,
              updatedAt: now,
            },
          });
        }
      }
    };
    window.addEventListener("message", onYtMessage);
    return () => window.removeEventListener("message", onYtMessage);
  }, [activePcYoutubeId, readOnly]);

  const activeBedsideEmbed = useMemo(() => {
    const bm = room.bedsideMusic;
    if (!bm?.url) return null;
    if (bm.provider === "spotify") return parseSpotifyEmbedUrl(bm.url);
    if (bm.provider === "ytmusic") return parseYouTubeMusicEmbedUrl(bm.url);
    return parseDeezerEmbedUrl(bm.url);
  }, [room.bedsideMusic]);

  // Sincroniza play/pause/volume/segundo exato do YouTube Music no celular pra todos no quarto ouvirem juntos!
  useEffect(() => {
    const bm = room.bedsideMusic;
    if (!bm || bm.provider !== "ytmusic" || !activeBedsideEmbed) return;
    const t = window.setTimeout(() => {
      sendPhoneYtCommand("setVolume", [bm.volume ?? 75]);
      sendPhoneYtCommand(phoneYtMuted ? "mute" : "unMute");
      if (readOnly) {
        const target = phoneYtSyncTargetRef.current;
        if (target && target.url === bm.url) {
          const elapsed = target.playing
            ? Math.max(0, (Date.now() - target.updatedAt) / 1000)
            : 0;
          const desired = Math.max(0, target.currentTime + elapsed);
          const localNow = getLivePhoneYtTime();
          if (desired > 1 || Math.abs(localNow - desired) > 1.8) {
            sendPhoneYtCommand("seekTo", [Math.floor(desired), true]);
            phoneYtClockRef.current = {
              url: bm.url,
              currentTime: desired,
              updatedAt: Date.now(),
              playing: target.playing,
            };
          }
        }
      }
      sendPhoneYtCommand(bm.playing ? "playVideo" : "pauseVideo");
    }, 350);
    return () => window.clearTimeout(t);
  }, [
    room.bedsideMusic?.provider,
    room.bedsideMusic?.url,
    room.bedsideMusic?.playing,
    room.bedsideMusic?.volume,
    activeBedsideEmbed,
    phoneYtMuted,
    phoneYtSyncSeq,
    readOnly,
  ]);

  // Escuta o segundo exato e play/pause do YouTube Music no celular (broadcast pro quarto!)
  useEffect(() => {
    const bm = room.bedsideMusic;
    if (!bm || bm.provider !== "ytmusic" || !bm.url) {
      phoneYtClockRef.current = { url: null, currentTime: 0, updatedAt: Date.now(), playing: false };
      return;
    }
    const activeUrl = bm.url;
    const onPhoneYtMsg = (event: MessageEvent) => {
      const iframeWin = phoneYtIframeRef.current?.contentWindow;
      if (!iframeWin || event.source !== iframeWin) return;
      let data: unknown = event.data;
      if (typeof data === "string") {
        try {
          data = JSON.parse(data);
        } catch {
          return;
        }
      }
      if (!data || typeof data !== "object") return;
      const msg = data as {
        event?: string;
        info?: { currentTime?: number; playerState?: number };
      };
      if (msg.event !== "infoDelivery" || !msg.info) return;

      const now = Date.now();
      const prev = phoneYtClockRef.current;
      const sameUrl = prev.url === activeUrl;
      const expected = sameUrl
        ? prev.playing
          ? prev.currentTime + Math.max(0, (now - prev.updatedAt) / 1000)
          : prev.currentTime
        : 0;
      const nextTime =
        typeof msg.info.currentTime === "number" && Number.isFinite(msg.info.currentTime)
          ? Math.max(0, msg.info.currentTime)
          : expected;
      const stCode = msg.info.playerState;
      const curPlaying = Boolean(roomRef.current.bedsideMusic?.playing);
      const nextPlaying =
        stCode === 1 ? true : stCode === 2 || stCode === 0 ? false : sameUrl ? prev.playing : curPlaying;

      const jumped =
        sameUrl &&
        typeof msg.info.currentTime === "number" &&
        Math.abs(nextTime - expected) > 2.0;
      const playToggled =
        (stCode === 1 && !curPlaying) || (stCode === 2 && curPlaying);

      phoneYtClockRef.current = {
        url: activeUrl,
        currentTime: nextTime,
        updatedAt: now,
        playing: nextPlaying,
      };

      if (!readOnly && roomRef.current.bedsideMusic && (jumped || playToggled)) {
        const nextMusic: BedsideMusicState = {
          ...roomRef.current.bedsideMusic,
          playing: nextPlaying,
          currentTime: nextTime,
          updatedAt: now,
        };
        if (playToggled) {
          setRoom((r) => ({ ...r, bedsideMusic: nextMusic }));
        }
        if (now - phoneYtLastSeekBroadcastAtRef.current > 450) {
          phoneYtLastSeekBroadcastAtRef.current = now;
          mpRef.current?.broadcastRoomMedia({ bedsideMusic: nextMusic });
        }
      }
    };
    window.addEventListener("message", onPhoneYtMsg);
    return () => window.removeEventListener("message", onPhoneYtMsg);
  }, [room.bedsideMusic?.provider, room.bedsideMusic?.url, readOnly]);

  // Sincroniza modo de escolher local do quadro na parede + quadro fantasma!
  useEffect(() => {
    controllerRef.current?.setPlacingPosterMode(placingPosterMode);
  }, [placingPosterMode]);

  useEffect(() => {
    if (posterDialog && !posterDialog.editingPosterId) {
      controllerRef.current?.setWallPosterGhost({
        wall: posterDialog.wall,
        u: posterDialog.u,
        y: posterDialog.y,
      });
    } else if (!placingPosterMode) {
      controllerRef.current?.setWallPosterGhost(null);
    }
  }, [posterDialog, placingPosterMode]);

  // Sincroniza móveis extras comprados na Lojinha!
  useEffect(() => {
    controllerRef.current?.syncShopFurniture(room.shopFurniture ?? []);
  }, [room.shopFurniture]);

  useEffect(() => {
    controllerRef.current?.setPlacingShopFurniture(placingShopFurniture);
  }, [placingShopFurniture]);

  // Aviso sonoro + sinal discreto no canto superior esquerdo (SOMENTE EM TELA CHEIA!) quando um amigo fica online!
  useEffect(() => {
    if (!onlineUsers) return;
    const friendSet = new Map<string, FriendEntry>();
    for (const f of friends) {
      if (f.status === "accepted") friendSet.set(f.profile.userId, f);
    }
    const currentOnlineFriends = new Set<string>();
    for (const [uid] of onlineUsers) {
      if (friendSet.has(uid)) currentOnlineFriends.add(uid);
    }
    if (prevOnlineFriendIdsRef.current === null) {
      prevOnlineFriendIdsRef.current = currentOnlineFriends;
      return;
    }
    const newlyOnline: Array<{ userId: string; username: string; displayName: string; at: number }> = [];
    for (const uid of currentOnlineFriends) {
      if (!prevOnlineFriendIdsRef.current.has(uid)) {
        const f = friendSet.get(uid);
        const peer = onlineUsers.get(uid);
        if (f || peer) {
          newlyOnline.push({
            userId: uid,
            username: peer?.username || f?.profile.username || "amigo",
            displayName: peer?.displayName || f?.profile.displayName || f?.profile.username || "Amigo",
            at: Date.now(),
          });
        }
      }
    }
    prevOnlineFriendIdsRef.current = currentOnlineFriends;

    if (newlyOnline.length > 0 && isFullscreen) {
      setFsOnlineSignals((prev) => {
        const merged = [...newlyOnline, ...prev.filter((x) => !newlyOnline.some((n) => n.userId === x.userId))];
        return merged.slice(0, 5);
      });
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        try {
          for (const item of newlyOnline) {
            const utter = new SpeechSynthesisUtterance(`${item.username} tá online`);
            utter.lang = "pt-BR";
            utter.rate = 1.02;
            utter.volume = 0.9;
            window.speechSynthesis.speak(utter);
          }
        } catch {
          // ignora se navegador bloquear TTS
        }
      }
    }
  }, [onlineUsers, friends, isFullscreen]);

  useEffect(() => {
    if (!isFullscreen) {
      setFsOnlineSignalOpen(false);
    }
    return () => {
      if (fsOnlineHideTimerRef.current) {
        window.clearTimeout(fsOnlineHideTimerRef.current);
      }
    };
  }, [isFullscreen]);

  // Sincroniza adesivo recém-criado sendo carregado na mão!
  useEffect(() => {
    controllerRef.current?.setPendingSticker(pendingSticker);
  }, [pendingSticker]);

  const activeCinemaYoutubeId = useMemo(
    () =>
      cinemaState.mode === "youtube" && cinemaState.url
        ? parseYouTubeVideoId(cinemaState.url)
        : null,
    [cinemaState.mode, cinemaState.url],
  );

  const sendCinemaYtCommand = (func: string, args: unknown[] = []) => {
    const win = cinemaYoutubeIframeRef.current?.contentWindow;
    if (!win) return;
    try {
      win.postMessage(JSON.stringify({ event: "command", func, args }), "*");
    } catch {
      // ignora
    }
  };

  useEffect(() => {
    controllerRef.current?.setCinemaYoutubeOverlayElement(cinemaYoutubeOverlayRef.current);
    controllerRef.current?.setCinemaYoutubeState(Boolean(activeCinemaYoutubeId));
  }, [activeCinemaYoutubeId]);

  useEffect(() => {
    controllerRef.current?.setCinemaDimmed(cinemaDimmed);
  }, [cinemaDimmed]);

  useEffect(() => {
    if (!activeCinemaYoutubeId) return;
    const t = window.setTimeout(() => {
      sendCinemaYtCommand("setVolume", [cinemaState.volume ?? 75]);
      sendCinemaYtCommand(cinemaMuted ? "mute" : "unMute");
      if (cinemaState.currentTime > 1) {
        sendCinemaYtCommand("seekTo", [Math.floor(cinemaState.currentTime), true]);
      }
      sendCinemaYtCommand(cinemaState.playing ? "playVideo" : "pauseVideo");
    }, 450);
    return () => window.clearTimeout(t);
  }, [activeCinemaYoutubeId, cinemaState.playing, cinemaState.volume, cinemaMuted, cinemaState.updatedAt]);

  // Sincroniza prateleiras avulsas na parede!
  useEffect(() => {
    controllerRef.current?.syncWallShelves(room.wallShelves);
  }, [room.wallShelves]);

  // Sincroniza adesivos colados nas estantes!
  useEffect(() => {
    controllerRef.current?.syncShelfStickers(room.shelfStickers);
  }, [room.shelfStickers]);

  // Sincroniza a Placa 3D arrastável de Metas & Moedinhas no quarto!
  useEffect(() => {
    controllerRef.current?.setGoalsPlaque(
      economy.goalsPlaque,
      economySummary.coinsBalance,
      isUnlimited,
      !readOnly,
    );
  }, [economy.goalsPlaque, economySummary.coinsBalance, isUnlimited, readOnly]);

  // Concede +1 🪙 automaticamente pra cada nova caixinha válida (Título + Capa + Contracapa)!
  useEffect(() => {
    if (readOnly || !cloudHydratedRef.current) return;
    const econ = normalizeRoomEconomy(roomRef.current.economy);
    const res = syncCollectionCoins(econ, validCollectionIds);
    if (res.newlyAwarded > 0 || res.next !== econ) {
      setRoom((prev) => {
        const curr = normalizeRoomEconomy(prev.economy);
        const r2 = syncCollectionCoins(curr, validCollectionIds);
        return r2.next === curr ? prev : { ...prev, economy: r2.next };
      });
      if (res.newlyAwarded > 0) {
        setRoomToast(
          `+${res.newlyAwarded} ${res.newlyAwarded === 1 ? "moedinha ganha" : "moedinhas ganhas"} pelas suas caixinhas com capa e contracapa!`,
        );
      }
    }
  }, [validCollectionIds, readOnly, cloudSyncStatus]);

  // Concede +1 moedinha automaticamente pra cada novo amigo aceito (os dois ganham!)
  const acceptedFriendIdsKey = useMemo(
    () =>
      friends
        .map((f) => f.profile.userId)
        .sort()
        .join(","),
    [friends],
  );
  useEffect(() => {
    if (readOnly || !cloudHydratedRef.current || !acceptedFriendIdsKey) return;
    const ids = acceptedFriendIdsKey.split(",").filter(Boolean);
    const econ = normalizeRoomEconomy(roomRef.current.economy);
    const res = syncFriendCoins(econ, ids);
    if (res.newlyAwarded > 0) {
      setRoom((prev) => {
        const curr = normalizeRoomEconomy(prev.economy);
        const r2 = syncFriendCoins(curr, ids);
        return r2.newlyAwarded > 0 ? { ...prev, economy: r2.next } : prev;
      });
      setRoomToast(
        `🤝 +${res.newlyAwarded} ${res.newlyAwarded === 1 ? "moedinha por nova amizade!" : "moedinhas por novas amizades!"}`,
      );
    }
  }, [acceptedFriendIdsKey, readOnly, cloudSyncStatus]);

  // Sincroniza caixa de presente 3D atrás da porta (Action Figures E Roupas — visitante vê em tempo real!)
  useEffect(() => {
    if (readOnly) {
      controllerRef.current?.setPendingGift(hostPendingGift);
      return;
    }
    const firstFig = unopenedGifts[0] ?? null;
    if (firstFig) {
      controllerRef.current?.setPendingGift({
        id: `fig:${firstFig.id}`,
        boxColor: firstFig.boxColor,
        ribbonColor: firstFig.ribbonColor,
      });
      return;
    }
    const firstCloth = unclaimedClothingGifts[0] ?? null;
    if (firstCloth) {
      controllerRef.current?.setPendingGift({
        id: `cloth:${firstCloth.id}`,
        boxColor: firstCloth.boxColor,
        ribbonColor: firstCloth.ribbonColor,
      });
      return;
    }
    controllerRef.current?.setPendingGift(null);
  }, [unopenedGifts, unclaimedClothingGifts, readOnly, hostPendingGift]);

  // Sincroniza estantes livres (posição, largura, prateleiras e estilo!)
  useEffect(() => {
    controllerRef.current?.setBookcases(room.bookcases);
  }, [room.bookcases]);

  // Sincroniza modo visitante (somente leitura) com o motor Three.js
  useEffect(() => {
    controllerRef.current?.setReadOnly(readOnly);
  }, [readOnly]);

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

  // Sincroniza câmera + marcador 3D pulsante do Tutorial Guiado ao Vivo (12 etapas detalhadas!)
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
        camPos: [0, 1.38, 3.65],
        lookAt: [0, 1.12, 0],
      });
    } else if (tourStep === 1) {
      ctrl.focusTourStep({
        camPos: [anchors.caseWorld[0] * 0.65, Math.max(1.0, anchors.caseWorld[1] - 0.04), 1.65],
        lookAt: anchors.caseWorld,
        beaconWorld: anchors.caseWorld,
      });
    } else if (tourStep === 2) {
      ctrl.focusTourStep({
        camPos: [anchors.shelfPlankWorld[0], 1.18, 1.85],
        lookAt: anchors.shelfPlankWorld,
        beaconWorld: anchors.shelfPlankWorld,
      });
    } else if (tourStep === 3) {
      ctrl.focusTourStep({
        camPos: [anchors.shelfPlankWorld[0] - 0.25, 1.28, 2.35],
        lookAt: anchors.shelfPlankWorld,
        beaconWorld: anchors.shelfPlankWorld,
      });
    } else if (tourStep === 4) {
      ctrl.focusTourStep({
        camPos: [anchors.shelfPlankWorld[0] + 0.35, 1.22, 1.75],
        lookAt: anchors.shelfPlankWorld,
        beaconWorld: anchors.shelfPlankWorld,
      });
    } else if (tourStep === 5) {
      ctrl.focusTourStep({
        camPos: [-2.2, 1.5, 2.35],
        lookAt: anchors.wallWorld,
        beaconWorld: anchors.wallWorld,
      });
    } else if (tourStep === 6) {
      ctrl.focusTourStep({
        camPos: anchors.deskCamPos,
        lookAt: anchors.monitorWorld,
        beaconWorld: anchors.monitorWorld,
      });
    } else if (tourStep === 7) {
      ctrl.focusTourStep({
        camPos: anchors.phoneCamPos,
        lookAt: anchors.phoneWorld,
        beaconWorld: anchors.phoneWorld,
      });
    } else if (tourStep === 8) {
      ctrl.focusTourStep({
        camPos: anchors.rugCamPos,
        lookAt: anchors.rugWorld,
        beaconWorld: anchors.rugWorld,
      });
    } else if (tourStep === 9) {
      ctrl.focusTourStep({
        camPos: [anchors.deskCamPos[0], 1.38, anchors.deskCamPos[2] + 0.35],
        lookAt: anchors.bookWorld,
        beaconWorld: anchors.bookWorld,
      });
    } else if (tourStep === 10) {
      ctrl.focusTourStep({
        camPos: anchors.wardrobeCamPos,
        lookAt: anchors.wardrobeWorld,
        beaconWorld: anchors.wardrobeWorld,
      });
    } else if (tourStep === 11) {
      ctrl.focusTourStep({
        camPos: anchors.mirrorCamPos,
        lookAt: anchors.mirrorWorld,
        beaconWorld: anchors.mirrorWorld,
      });
    } else if (tourStep === 12) {
      ctrl.focusTourStep({
        camPos: anchors.doorCamPos,
        lookAt: anchors.doorWorld,
        beaconWorld: anchors.doorWorld,
      });
    } else if (tourStep === 13) {
      ctrl.focusTourStep({
        camPos: [0, 1.4, 3.1],
        lookAt: [0, 1.25, 0],
      });
    } else if (tourStep === 14) {
      ctrl.focusTourStep({
        camPos: anchors.cinemaCamPos,
        lookAt: anchors.cinemaScreenWorld,
        beaconWorld: anchors.cinemaScreenWorld,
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
        bookcaseDialog ||
        lightSwitchOpen ||
        posterDialog ||
        pcDialogOpen ||
        phoneDialogOpen ||
        goalsModalOpen ||
        wrappedGiftFigureId ||
        cinemaDialogOpen ||
        chatInputFocused ||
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
    bookcaseDialog,
    lightSwitchOpen,
    posterDialog,
    pcDialogOpen,
    phoneDialogOpen,
    goalsModalOpen,
    wrappedGiftFigureId,
    cinemaDialogOpen,
    chatInputFocused,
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
    controllerRef.current?.setPlacingFigure(
      Boolean(pendingFigure),
      pendingFigure?.figure ?? null,
      pendingFigure?.movingId ?? null,
    );
  }, [pendingFigure]);

  // Sincroniza modo "Action Figure na mão em 360°"
  useEffect(() => {
    controllerRef.current?.setFigureInspection(inspectingFigureId);
  }, [inspectingFigureId]);

  // Sincroniza itens 3D na cena Three.js
  useEffect(() => {
    controllerRef.current?.syncItems(sceneItems);
  }, [sceneItems]);

  // Sincroniza permissão temporária de mover caixinhas e modo "Carregando caixinha"!
  useEffect(() => {
    controllerRef.current?.setCanMoveCases(!readOnly || canGuestMoveCases);
  }, [readOnly, canGuestMoveCases]);

  useEffect(() => {
    controllerRef.current?.setCarryingCase(carryingUid);
  }, [carryingUid]);

  // Sincroniza LED e níveis de iluminação do quarto
  useEffect(() => {
    controllerRef.current?.setLed(room.led, room.ledOn);
  }, [room.led, room.ledOn]);

  useEffect(() => {
    controllerRef.current?.setRoomLighting(
      room.roomBrightness,
      room.ledBrightness,
      room.roomLightColor ?? "#fff4e0",
    );
  }, [room.roomBrightness, room.ledBrightness, room.roomLightColor]);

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

  // Acompanha entrada/saída de Tela Cheia nativa (NUNCA recolhe o quarto ao abrir seletor de foto do PC e volta ao fullscreen nativo assim que escolhe/cancela!) + orientação mobile
  useEffect(() => {
    const isFileTrigger = (target: EventTarget | null): boolean => {
      if (!(target instanceof HTMLElement)) return false;
      if (target.tagName === "INPUT" && (target as HTMLInputElement).type === "file") return true;
      const lbl = target.closest("label");
      if (lbl && lbl.querySelector('input[type="file"]')) return true;
      return false;
    };

    const armFilePickerGuard = () => {
      if (document.fullscreenElement || wantNativeFullscreenRef.current) {
        filePickerFullscreenGuardRef.current = true;
        wantNativeFullscreenRef.current = true;
      }
    };

    const tryRestoreNativeFullscreen = () => {
      if (!wantNativeFullscreenRef.current || document.fullscreenElement) return;
      const host = fullscreenHostRef?.current ?? viewportRef.current;
      if (host?.requestFullscreen) {
        host.requestFullscreen().catch(() => {});
      }
    };

    // Intercepta qualquer input[type="file"].click() programático (ex: botões "Subir do PC/celular" no monitor, pôster, guarda-roupas, etc.)
    const origInputClick = HTMLInputElement.prototype.click;
    HTMLInputElement.prototype.click = function patchedInputClick(this: HTMLInputElement) {
      if (this.type === "file") {
        armFilePickerGuard();
      }
      return origInputClick.call(this);
    };

    const isFsExitBtn = (target: EventTarget | null): boolean =>
      target instanceof HTMLElement && Boolean(target.closest('[data-fs-exit="true"]'));

    const onCapturePointerDown = (ev: PointerEvent) => {
      if (isFsExitBtn(ev.target)) return;
      if (isFileTrigger(ev.target)) {
        armFilePickerGuard();
      } else if (wantNativeFullscreenRef.current && !document.fullscreenElement) {
        tryRestoreNativeFullscreen();
      }
    };
    const onCaptureClick = (ev: MouseEvent) => {
      if (isFsExitBtn(ev.target)) return;
      if (isFileTrigger(ev.target)) {
        armFilePickerGuard();
      } else if (wantNativeFullscreenRef.current && !document.fullscreenElement) {
        tryRestoreNativeFullscreen();
      }
    };
    const onFilePickerDone = (ev: Event) => {
      const target = ev.target as HTMLElement | null;
      if (target && target.tagName === "INPUT" && (target as HTMLInputElement).type === "file") {
        if (wantNativeFullscreenRef.current) {
          setIsFullscreen(true);
          tryRestoreNativeFullscreen();
        }
        window.setTimeout(() => {
          if (document.hasFocus()) {
            filePickerFullscreenGuardRef.current = false;
          }
        }, 1200);
      }
    };
    const onWindowFocus = () => {
      if (filePickerFullscreenGuardRef.current) {
        if (wantNativeFullscreenRef.current) {
          setIsFullscreen(true);
          tryRestoreNativeFullscreen();
        }
        window.setTimeout(() => {
          if (document.hasFocus()) {
            filePickerFullscreenGuardRef.current = false;
          }
        }, 1200);
      }
    };
    const onFsChange = () => {
      const active = Boolean(document.fullscreenElement);
      if (active) {
        wantNativeFullscreenRef.current = true;
        filePickerFullscreenGuardRef.current = false;
        setIsFullscreen(true);
        setRotateHintDismissed(false);
      } else if (filePickerFullscreenGuardRef.current || !document.hasFocus()) {
        // O navegador saiu do fullscreen nativo só porque a janela do Explorer/seletor de arquivos abriu:
        // mantém o Quarto 3D em 100% tela cheia CSS sem voltar pro Dashboard!
        setIsFullscreen(true);
      } else {
        wantNativeFullscreenRef.current = false;
        setIsFullscreen(false);
      }
    };
    const onKeyEsc = (ev: KeyboardEvent) => {
      if (ev.key === "Escape" && peepholeOpen) {
        controllerRef.current?.setPeepholeMode(false);
      }
    };
    const onViewportChange = () => {
      const coarse = window.matchMedia?.("(pointer: coarse)")?.matches ?? false;
      setIsTouchMobile(coarse || (navigator.maxTouchPoints > 0 && window.innerWidth <= 1024));
      setIsPortrait(window.innerHeight > window.innerWidth);
    };
    document.addEventListener("pointerdown", onCapturePointerDown, true);
    document.addEventListener("click", onCaptureClick, true);
    document.addEventListener("change", onFilePickerDone, true);
    document.addEventListener("cancel", onFilePickerDone, true);
    window.addEventListener("focus", onWindowFocus);
    document.addEventListener("fullscreenchange", onFsChange);
    window.addEventListener("keydown", onKeyEsc);
    window.addEventListener("resize", onViewportChange);
    window.addEventListener("orientationchange", onViewportChange);
    return () => {
      HTMLInputElement.prototype.click = origInputClick;
      document.removeEventListener("pointerdown", onCapturePointerDown, true);
      document.removeEventListener("click", onCaptureClick, true);
      document.removeEventListener("change", onFilePickerDone, true);
      document.removeEventListener("cancel", onFilePickerDone, true);
      window.removeEventListener("focus", onWindowFocus);
      document.removeEventListener("fullscreenchange", onFsChange);
      window.removeEventListener("keydown", onKeyEsc);
      window.removeEventListener("resize", onViewportChange);
      window.removeEventListener("orientationchange", onViewportChange);
    };
  }, [peepholeOpen]);

  async function handleToggleFullscreen() {
    const el = fullscreenHostRef?.current ?? viewportRef.current;
    if (!el) return;
    try {
      if (document.fullscreenElement) {
        wantNativeFullscreenRef.current = false;
        filePickerFullscreenGuardRef.current = false;
        await document.exitFullscreen();
      } else if (isFullscreen) {
        wantNativeFullscreenRef.current = false;
        filePickerFullscreenGuardRef.current = false;
        setIsFullscreen(false);
      } else if (el.requestFullscreen) {
        wantNativeFullscreenRef.current = true;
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
    const isWallShelf = Boolean(shelfDialog.wallShelfId);
    const wsObj = isWallShelf
      ? room.wallShelves.find((s) => s.id === shelfDialog.wallShelfId)
      : null;
    const maxEdge = wsObj ? Math.max(0.12, wsObj.width / 2 - 0.16) : 1.02;
    const resolvedX =
      labelAlign === "left"
        ? -maxEdge
        : labelAlign === "center"
          ? 0
          : labelAlign === "right"
            ? maxEdge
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
        wallShelfId: shelfDialog.wallShelfId ?? null,
        x: resolvedX,
        text,
        style: labelStyleInput,
      };
      setRoom((prev) => ({ ...prev, shelfLabels: [...prev.shelfLabels, created] }));
      setRoomToast(
        isWallShelf
          ? `Plaquinha “${text}” colocada na prateleira avulsa! Arraste pra ajustar.`
          : `Plaquinha “${text}” colocada na P${shelfDialog.shelf + 1}! Arraste pra mover de lado ou de prateleira.`,
      );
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
    const isWall = Boolean(shelfDialog.wallShelfId);
    const clampedH = Math.max(0.14, Math.min(0.44, dividerHeightInput));
    if (shelfDialog.editingDividerId) {
      const id = shelfDialog.editingDividerId;
      setRoom((prev) => ({
        ...prev,
        shelfDividers: prev.shelfDividers.map((d) =>
          d.id === id
            ? { ...d, style: dividerStyleInput, height: isWall ? clampedH : d.height }
            : d,
        ),
      }));
      setRoomToast("Divisória atualizada!");
    } else {
      const created: ShelfDivider = {
        id: createUid("div"),
        bookcase: shelfDialog.bookcase,
        shelf: shelfDialog.shelf,
        wallShelfId: shelfDialog.wallShelfId ?? null,
        x: shelfDialog.x,
        style: dividerStyleInput,
        height: isWall ? clampedH : undefined,
      };
      setRoom((prev) => ({ ...prev, shelfDividers: [...prev.shelfDividers, created] }));
      setRoomToast("Divisória colocada! Clique em qualquer ponto dela e arraste pra ajustar a posição.");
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
      if (posterDialog?.editingPosterId) {
        const pid = posterDialog.editingPosterId;
        setRoom((prev) => ({
          ...prev,
          wallPosters: prev.wallPosters.map((p) =>
            p.id === pid ? { ...p, imageUrl: res.previewUrl } : p,
          ),
        }));
      }
      setPosterError(null);
    } catch {
      setPosterError("Não consegui ler essa imagem.");
    }
  }

  async function handleSaveWallPoster() {
    if (!posterDialog) return;
    if (!posterDialog.editingPosterId && !isUnlimited && economySummary.postersRemaining <= 0) {
      setPosterError(
        `Suas vagas de pôster acabaram! Compre +1 pôster por ${ECONOMY_PRICES.poster} moedinhas abaixo (saldo: ${economySummary.coinsBalance}).`,
      );
      return;
    }
    // Editar a imagem de um pôster que você JÁ colocou é 100% livre!
    const title = posterQuery.trim() || "Pôster Gamer";
    let finalImg: string | null = posterImageUrl.trim() || null;
    setPosterSavingHd(true);
    try {
      if (finalImg) {
        finalImg = await enhanceImageToHD(finalImg, { targetMaxDim: 1440, sharpen: 0.52 });
      }
    } finally {
      setPosterSavingHd(false);
    }

    const computedFramed = posterStyle !== "poster-sheet" && posterStyle !== "frameless";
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
                customW: posterCustomW ?? undefined,
                customH: posterCustomH ?? undefined,
                framed: computedFramed,
                posterStyle,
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
        customW: posterCustomW ?? undefined,
        customH: posterCustomH ?? undefined,
        framed: computedFramed,
        posterStyle,
        lit: posterLit,
        lightColor: posterLightColor,
      };
      setRoom((prev) => {
        const econ = normalizeRoomEconomy(prev.economy);
        return {
          ...prev,
          wallPosters: [...prev.wallPosters, created],
          economy: isUnlimited ? econ : { ...econ, postersUsed: econ.postersUsed + 1 },
        };
      });
      setRoomToast(
        `Pôster “${title}” pendurado em HD! Você pode trocar a imagem dele quando quiser, arrastar ou esticar!`,
      );
    }
    setPosterDialog(null);
  }

  function handleApplyPcYoutube(urlOverride?: string, titleOverride?: string) {
    if (!isUnlimited && !economySummary.pcYoutubeUnlocked) {
      setPcError(
        `YouTube no monitor está bloqueado! Desbloqueie por ${ECONOMY_PRICES.pcYoutube} moedinhas (saldo: ${economySummary.coinsBalance}).`,
      );
      return;
    }
    const raw = (urlOverride ?? pcYtInput).trim();
    const vid = parseYouTubeVideoId(raw);
    if (!vid) {
      setPcError("Cola um link válido do YouTube (ex.: https://www.youtube.com/watch?v=... ou youtu.be/...)!");
      return;
    }
    const cleanUrl = `https://www.youtube.com/watch?v=${vid}`;
    const cleanTitle = (titleOverride ?? pcYtTitleInput).trim() || "Vídeo do YouTube no PC";
    const vol = room.pcYoutubeVolume ?? 65;
    setPcError(null);
    setPcYtInput(cleanUrl);
    setPcYtTitleInput(cleanTitle);
    setPcYtMuted(false);
    setRoom((prev) => ({
      ...prev,
      pcYoutubeUrl: cleanUrl,
      pcYoutubeTitle: cleanTitle,
      pcYoutubePlaying: true,
      pcYoutubeVolume: vol,
    }));
    pcYtClockRef.current = {
      videoId: vid,
      currentTime: 0,
      updatedAt: Date.now(),
      playing: true,
    };
    mpRef.current?.broadcastRoomMedia({
      pcYoutube: {
        url: cleanUrl,
        title: cleanTitle,
        playing: true,
        volume: vol,
        currentTime: 0,
        updatedAt: Date.now(),
      },
    });
    setPcDialogOpen(false);
    controllerRef.current?.focusPcDesk();
    setRoomToast("▶ YouTube ligado na tela do monitor do PC com som!");
  }

  function handleStopPcYoutube() {
    setPcYtInteract(false);
    setRoom((prev) => ({
      ...prev,
      pcYoutubeUrl: null,
      pcYoutubeTitle: null,
      pcYoutubePlaying: false,
    }));
    mpRef.current?.broadcastRoomMedia({ pcYoutube: null });
    setRoomToast("YouTube desligado — monitor voltou pro papel de parede!");
  }

  function handleApplyBedsideMusic(
    providerOverride?: MusicProvider,
    urlOverride?: string,
    titleOverride?: string,
  ) {
    if (!readOnly && !isUnlimited && !economySummary.bedsideMusicUnlocked) {
      setPhoneError(
        `Celular Spotify & Deezer está bloqueado! Desbloqueie por ${ECONOMY_PRICES.bedsideMusic} moedinhas (saldo: ${economySummary.coinsBalance}).`,
      );
      return;
    }
    const prov = providerOverride ?? phoneProviderTab;
    const raw = (urlOverride ?? phoneLinkInput).trim();
    const parsed =
      prov === "spotify"
        ? parseSpotifyEmbedUrl(raw)
        : prov === "ytmusic"
          ? parseYouTubeMusicEmbedUrl(raw)
          : parseDeezerEmbedUrl(raw);
    if (!parsed) {
      setPhoneError(
        prov === "spotify"
          ? "Cola um link do Spotify (música, álbum ou playlist: https://open.spotify.com/track/... ou /playlist/...)"
          : prov === "ytmusic"
            ? "Cola um link do YouTube Music (ex.: https://music.youtube.com/watch?v=... ou /playlist?list=...)"
            : "Cola um link do Deezer (música, álbum ou playlist: https://www.deezer.com/br/track/... ou /playlist/...)",
      );
      return;
    }
    const now = Date.now();
    const nextMusic: BedsideMusicState = {
      provider: prov,
      url: raw,
      title:
        (titleOverride ?? phoneTitleInput).trim() ||
        (prov === "spotify"
          ? "Tocando no Spotify"
          : prov === "ytmusic"
            ? "Tocando no YouTube Music"
            : "Tocando no Deezer"),
      playing: true,
      volume: room.bedsideMusic?.volume ?? 75,
      currentTime: 0,
      updatedAt: now,
    };
    if (prov === "ytmusic") {
      setPhoneYtMuted(false);
      phoneYtClockRef.current = {
        url: raw,
        currentTime: 0,
        updatedAt: now,
        playing: true,
      };
    }
    setPhoneError(null);
    setPhoneLinkInput(raw);
    setPhoneTitleInput(nextMusic.title);
    setPhoneDockExpanded(true);
    setPhoneDialogOpen(false);
    setRoom((prev) => ({ ...prev, bedsideMusic: nextMusic }));
    mpRef.current?.broadcastRoomMedia({ bedsideMusic: nextMusic });
    setRoomToast(
      `📱 ${
        prov === "spotify" ? "Spotify" : prov === "ytmusic" ? "YouTube Music" : "Deezer"
      } tocando no celular! Todo mundo no quarto ouve junto!`,
    );
  }

  function handleStopBedsideMusic() {
    setRoom((prev) => ({ ...prev, bedsideMusic: null }));
    mpRef.current?.broadcastRoomMedia({ bedsideMusic: null });
    setPhoneDockExpanded(false);
    setRoomToast("Música desligada no celular do criado-mudo.");
  }

  async function handleSearchRugGoogle() {
    const q = rugGoogleQuery.trim();
    if (q.length < 2) {
      setRugError("Digita o desenho que você quer pro tapete (ex.: pokebola, dragão, persa, naruto, galáxia...)!");
      return;
    }
    setRugGoogleSearching(true);
    setRugError(null);
    try {
      const [googleRes, archiveRes] = await Promise.all([
        api.buscarImagensGoogle(q, false).catch(() => ({
          results: [],
          message: null,
        })),
        searchPosterImagesMany(q, "wallpaper").catch(() => []),
      ]);
      const seen = new Set<string>();
      const merged: Array<{ label: string; url: string }> = [];
      for (const item of [...googleRes.results, ...archiveRes]) {
        if (!item.url || seen.has(item.url)) continue;
        seen.add(item.url);
        merged.push({ label: item.label || q, url: item.url });
        if (merged.length >= 24) break;
      }
      setRugGoogleResults(merged);
      if (merged.length === 0) {
        setRugError("Não achei imagens agora. Use 'Abrir Google Imagens' ou cole o link!");
      }
    } catch {
      setRugError("Erro ao buscar no Google agora. Tente novamente!");
    } finally {
      setRugGoogleSearching(false);
    }
  }

  async function handleApplyRugImagePlush(rawUrl: string) {
    const clean = rawUrl.trim();
    if (!clean) return;
    setRugApplying(true);
    setRugError(null);
    try {
      const hdUrl = await enhanceImageToHD(clean, { targetMaxDim: 1024, sharpen: 0.45 });
      setRoom((prev) => ({
        ...prev,
        rugStyle: "custom",
        rugImageUrl: hdUrl,
      }));
      setRoomToast("Tapete fofinho atualizado com textura peluda!");
    } catch {
      setRoom((prev) => ({
        ...prev,
        rugStyle: "custom",
        rugImageUrl: clean,
      }));
      setRoomToast("Desenho aplicado no tapete fofinho!");
    } finally {
      setRugApplying(false);
    }
  }

  async function handleRugPhotoUpload(file: File | null) {
    if (!file) return;
    setRugApplying(true);
    setRugError(null);
    try {
      const res = await fileToArtJpeg(file, 1024);
      setRoom((prev) => ({
        ...prev,
        rugStyle: "custom",
        rugImageUrl: res.previewUrl,
      }));
      setRoomToast("Foto aplicada no tapete com textura fofinha!");
    } catch {
      setRugError("Não consegui ler essa imagem pro tapete.");
    } finally {
      setRugApplying(false);
    }
  }

  function handleSendRoomChat() {
    const text = chatInput.trim();
    if (!text) return;
    const msg: RoomChatMessage = {
      id: createUid("chat"),
      userId: myProfile?.userId || "me",
      username: myProfile?.username || "voce",
      displayName: myProfile?.displayName || "Você",
      avatarColor: myProfile?.avatarColor || "#38bdf8",
      text: text.slice(0, 220),
      createdAt: Date.now(),
    };
    setChatMessages((prev) => [...prev.slice(-49), msg]);
    setChatInput("");
    mpRef.current?.broadcastChatMessage(msg);
    controllerRef.current?.showAvatarSpeechBubble(msg.userId, msg.text);
    window.setTimeout(() => {
      chatScrollRef.current?.scrollTo({
        top: chatScrollRef.current.scrollHeight,
        behavior: "smooth",
      });
    }, 40);
  }

  async function handleToggleVoiceCall() {
    if (!voiceRef.current) return;
    if (voiceInCall) {
      voiceRef.current.leaveVoiceCall();
      setVoiceInCall(false);
      setVoiceMuted(false);
      setVoicePanelOpen(false);
      setRoomToast("Você saiu da chamada de voz 3D.");
      return;
    }
    const ok = await voiceRef.current.joinVoiceCall();
    if (ok) {
      setVoiceInCall(true);
      setVoiceMuted(false);
      setVoicePanelOpen(true);
      setRoomToast("🎙️ Call por Proximidade 3D ligada! Chegue perto dos amigos pra ouvir mais alto!");
    }
  }

  function handlePlayCinemaYoutube(urlOverride?: string, titleOverride?: string) {
    const raw = (urlOverride ?? cinemaYtInput).trim();
    const vid = parseYouTubeVideoId(raw);
    if (!vid) {
      setCinemaError("Cola um link válido do YouTube pra passar no Telão do Cinema!");
      return;
    }
    if (localScreenSharing) {
      voiceRef.current?.stopCinemaScreenShare();
      setLocalScreenSharing(false);
    }
    if (cinemaVideoRef.current) {
      cinemaVideoRef.current.pause();
      cinemaVideoRef.current.srcObject = null;
      controllerRef.current?.setCinemaVideoElement(null);
    }
    const firstCinemaGrantHostId = triggerHostFirstCinemaCoin();
    const next: CinemaSyncPayload = {
      mode: "youtube",
      url: `https://www.youtube.com/watch?v=${vid}`,
      title: (titleOverride ?? cinemaTitleInput).trim() || "Sessão no Telão 3D",
      playing: true,
      currentTime: 0,
      volume: cinemaState.volume ?? 75,
      updatedAt: Date.now(),
      grantFirstCinemaCoinHostId: firstCinemaGrantHostId,
    };
    setCinemaError(null);
    setCinemaState(next);
    setCinemaDimmed(true);
    setCinemaDialogOpen(false);
    mpRef.current?.broadcastCinemaState(next);
    controllerRef.current?.setCinemaStandby(next.title || "Cinema 3D", "Reproduzindo YouTube no Telão...");
    setRoomToast("🎬 Filme iniciado no Telão do Cinema (luzes abaixadas)!");
  }

  async function handleStartCinemaScreenShare() {
    if (!voiceRef.current) return;
    const stream = await voiceRef.current.startCinemaScreenShare();
    if (!stream) return;
    const vid = cinemaVideoRef.current;
    if (vid) {
      vid.src = "";
      vid.srcObject = stream;
      vid.muted = true; // evita eco local na máquina de quem está transmitindo!
      void vid.play().catch(() => {});
      controllerRef.current?.setCinemaVideoElement(vid);
    }
    setLocalScreenSharing(true);
    const firstCinemaGrantHostId = triggerHostFirstCinemaCoin();
    const next: CinemaSyncPayload = {
      mode: "screenshare",
      url: null,
      title: "Tela ao vivo no Telão",
      playing: true,
      currentTime: 0,
      volume: cinemaState.volume ?? 75,
      updatedAt: Date.now(),
      grantFirstCinemaCoinHostId: firstCinemaGrantHostId,
    };
    setCinemaState(next);
    setCinemaDimmed(true);
    setCinemaDialogOpen(false);
    mpRef.current?.broadcastCinemaState(next);
    setRoomToast("🖥️ Transmitindo sua tela ao vivo no Telão 3D pra todos os amigos no Cinema!");
  }

  function handlePlayCinemaMp4(srcUrl: string, titleLabel?: string) {
    const clean = srcUrl.trim();
    if (!clean) {
      setCinemaError("Cola o link direto de um vídeo (.mp4 / .webm) ou escolha um arquivo!");
      return;
    }
    if (localScreenSharing) {
      voiceRef.current?.stopCinemaScreenShare();
      setLocalScreenSharing(false);
    }
    const vid = cinemaVideoRef.current;
    if (vid) {
      vid.srcObject = null;
      vid.src = clean;
      vid.muted = cinemaMuted;
      vid.volume = (cinemaState.volume ?? 75) / 100;
      void vid.play().catch(() => {});
      controllerRef.current?.setCinemaVideoElement(vid);
    }
    const firstCinemaGrantHostId = triggerHostFirstCinemaCoin();
    const next: CinemaSyncPayload = {
      mode: "mp4",
      url: clean.startsWith("blob:") ? null : clean,
      title: titleLabel || cinemaTitleInput.trim() || "Filme MP4 no Cinema",
      playing: true,
      currentTime: 0,
      volume: cinemaState.volume ?? 75,
      updatedAt: Date.now(),
      grantFirstCinemaCoinHostId: firstCinemaGrantHostId,
    };
    setCinemaError(null);
    setCinemaState(next);
    setCinemaDimmed(true);
    setCinemaDialogOpen(false);
    if (next.url) mpRef.current?.broadcastCinemaState(next);
    setRoomToast("🎞️ Vídeo rodando no Telão do Cinema!");
  }

  function handleStopCinema() {
    if (localScreenSharing) {
      voiceRef.current?.stopCinemaScreenShare();
      setLocalScreenSharing(false);
    }
    if (cinemaVideoRef.current) {
      cinemaVideoRef.current.pause();
      cinemaVideoRef.current.srcObject = null;
      cinemaVideoRef.current.removeAttribute("src");
    }
    controllerRef.current?.setCinemaVideoElement(null);
    controllerRef.current?.setCinemaStandby(
      "Pronto pra sessão!",
      "Sente em qualquer poltrona vermelha e dê o play com seus amigos",
    );
    const next: CinemaSyncPayload = {
      mode: "idle",
      url: null,
      title: null,
      playing: false,
      currentTime: 0,
      volume: cinemaState.volume ?? 75,
      updatedAt: Date.now(),
    };
    setCinemaState(next);
    setCinemaDimmed(false);
    setCinemaYtInteract(false);
    mpRef.current?.broadcastCinemaState(next);
    setRoomToast("Sessão encerrada — luzes do cinema acesas!");
  }

  async function handleSearchPcWallpaper() {
    const q = pcQuery.trim();
    if (!q) {
      setPcError("Digita o que você quer procurar pro papel de parede do PC!");
      return;
    }
    setPcSearching(true);
    setPcError(null);
    setPcResults([]);
    try {
      const [googleRes, archiveRes] = await Promise.all([
        api.buscarImagensGoogle(q, false).catch(() => ({ results: [], message: null })),
        searchPosterImagesMany(q, "wallpaper").catch(() => []),
      ]);
      const seen = new Set<string>();
      const merged: Array<{ label: string; url: string }> = [];
      for (const r of [...googleRes.results, ...archiveRes]) {
        if (!r.url || seen.has(r.url)) continue;
        if (/static\.wikia\.nocookie\.net/i.test(r.url)) continue;
        seen.add(r.url);
        merged.push({ label: r.label || q, url: r.url });
        if (merged.length >= 24) break;
      }
      setPcResults(merged);
      if (merged[0]?.url && !pcDraftUrl.trim()) setPcDraftUrl(merged[0].url);
      if (merged.length === 0) {
        setPcError("Não achei imagens com esse termo agora. Usa 'Abrir Google Imagens', cola um link ou sobe uma foto!");
      }
    } catch {
      setPcError("Não consegui buscar no Google agora. Usa 'Abrir Google Imagens', sobe uma foto ou cola um link direto.");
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
        setPosterImageUrl(out.imageDataUrl);
        setPosterAiEngine("free");
        if (!posterQuery.trim()) setPosterQuery(prompt.slice(0, 50));
        setRoomToast("Pôster criado pela Pollinations IA! Clica em Pendurar na parede.");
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
    const isGiftPass = figureCreateMode === "gift-monthly";
    if (!isUnlimited) {
      if (isGiftPass && !economySummary.monthlyGiftFigureAvailable) {
        setFigureError(
          `Seu Action Figure grátis de presente deste mês já foi usado! Renova em ${daysUntilNextMonth()} dias.`,
        );
        return;
      }
      if (!isGiftPass && economySummary.totalPersonalFiguresAvailable <= 0) {
        setFigureError(
          `Seu Action Figure pessoal grátis deste mês já foi usado! Renova em ${daysUntilNextMonth()} dias ou compre +1 extra por ${ECONOMY_PRICES.figure} moedinhas.`,
        );
        return;
      }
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
      wrappedForGift: isGiftPass,
      giftBoxColor: isGiftPass ? giftBoxColor : undefined,
      giftRibbonColor: isGiftPass ? giftRibbonColor : undefined,
    };
    setFigureDialog(null);
    setFigurePrompt("");
    setFigurePlaqueInput("");
    setFigureLinkInput("");
    setFigureCutoutUrl(null);
    setFigureWebResults([]);
    setPendingFigure({
      mode: "new",
      figure: createdBase,
      consumeEconomyPass: isGiftPass ? "gift-monthly" : "personal",
    });
    setRoomToast(
      isGiftPass
        ? `🎁 Presente embrulhado “${createdBase.name}” pronto! Clique na mesa do PC ou prateleira pra deixar embrulhado — só poderá ser enviado pra um amigo!`
        : `Action Figure 3D “${createdBase.name}” pronto! Clique na mesa do PC, prateleira, criado-mudo ou topo da estante pra colocar!`,
    );
  }

  function handleUpdateBookcase(
    bookcaseId: number,
    patch: Partial<
      Pick<
        BookcaseUnit,
        "width" | "shelfCount" | "style" | "rotY" | "customColor" | "ledColor" | "ledOn" | "ledBrightness"
      >
    >,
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
    if (!isUnlimited && room.bookcases.length >= economySummary.maxBookcasesAllowed) {
      setRoomToast(
        `Limite atual: ${economySummary.maxBookcasesAllowed} ${economySummary.maxBookcasesAllowed === 1 ? "estante" : "estantes"}! Desbloqueie +1 Estante Extra por ${ECONOMY_PRICES.extraBookcase} moedinhas na Loja de Metas!`,
      );
      return;
    }
    if (room.bookcases.length >= MAX_BOOKCASE_COUNT) {
      setRoomToast(`Limite de ${MAX_BOOKCASE_COUNT} estantes no quarto atingido!`);
      return;
    }
    setShelfDialog(null);
    setBookcaseDialog(null);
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
    setBookcaseDialog(null);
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
    setBookcaseDialog(null);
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
    setBookcaseDialog(null);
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
    const curr = room.placements.find((p) => p.uid === inspectingUid);
    if (!curr) return;
    const tf = presetToTransform(preset);
    const safe = controllerRef.current?.resolvePoseForUid(inspectingUid, tf.rotY, tf.flat);
    const nextPatch = {
      uid: inspectingUid,
      gameId: curr.gameId,
      wishlistId: curr.wishlistId,
      bookcase: curr.bookcase ?? 0,
      shelf: curr.shelf,
      rotY: tf.rotY,
      flat: tf.flat,
      x: safe ? safe.x : curr.x,
      z: safe ? safe.z : curr.z,
      stackLevel: safe ? safe.stackLevel : tf.flat ? curr.stackLevel : 0,
      freePos: safe?.freePos !== undefined ? safe.freePos : (curr.freePos ?? null),
    };
    setRoom((prev) => ({
      ...prev,
      placements: prev.placements.map((p) =>
        p.uid === inspectingUid ? { ...p, ...nextPatch } : p,
      ),
    }));
    mpRef.current?.broadcastCaseMove(nextPatch);
    setRoomToast(`Pose definida: ${POSE_LABELS[preset]}`);
  }

  function nudgeInspectedAngle(deltaRad: number) {
    if (!inspectingUid) return;
    const curr = room.placements.find((p) => p.uid === inspectingUid);
    if (!curr) return;
    const nextRot = curr.rotY + deltaRad;
    const safe = controllerRef.current?.resolvePoseForUid(inspectingUid, nextRot, curr.flat);
    const nextPatch = {
      uid: inspectingUid,
      gameId: curr.gameId,
      wishlistId: curr.wishlistId,
      bookcase: curr.bookcase ?? 0,
      shelf: curr.shelf,
      rotY: nextRot,
      flat: curr.flat,
      x: safe ? safe.x : curr.x,
      z: safe ? safe.z : curr.z,
      stackLevel: curr.stackLevel,
      freePos: safe?.freePos !== undefined ? safe.freePos : (curr.freePos ?? null),
    };
    setRoom((prev) => ({
      ...prev,
      placements: prev.placements.map((p) =>
        p.uid === inspectingUid ? { ...p, ...nextPatch } : p,
      ),
    }));
    mpRef.current?.broadcastCaseMove(nextPatch);
  }

  // Quando novos itens (Games, Filmes, Animes, Séries, Doramas, Livros/Mangás) forem cadastrados,
  // empilha automaticamente em cima da mesa do PC na ordem de cadastro (respeitando itens removidos do quarto)!
  useEffect(() => {
    if (readOnly || !cloudHydratedRef.current || games.length === 0) return;
    setRoom((prev) => {
      const res = syncUnplacedCollectionToPcDesk(prev, games);
      return res.changed ? res.room : prev;
    });
  }, [games, readOnly]);

  function removeInspectedFromShelf() {
    if (!inspectingUid) return;
    const uid = inspectingUid;
    handleCloseInspection();
    setRoom((prev) => {
      const target = prev.placements.find((p) => p.uid === uid);
      const nextDismissed =
        target?.source === "collection" && target.gameId != null
          ? [...new Set([...(prev.dismissedGameIds ?? []), target.gameId])]
          : prev.dismissedGameIds;
      return {
        ...prev,
        placements: prev.placements.filter((p) => p.uid !== uid),
        dismissedGameIds: nextDismissed,
      };
    });
    setRoomToast("Caixinha removida do quarto (continua salva nas suas grades!).");
  }

  async function handleSearchWishCover() {
    const title = wishTitle.trim();
    const activeKind: WishlistKind = drawerTab === "collection" ? "zerar" : drawerTab;
    if (!title) {
      setWishError("Digita o nome primeiro.");
      return;
    }

    setWishSearching(true);
    setWishError(null);
    setWishResults([]);
    setWishBackResults([]);
    setWishDiscResults([]);
    setWishDiscNote(null);

    // Para "Quero assistir" (Filmes, Animes, Séries, Doramas) e "Quero ler" (Livros, Mangás, HQs):
    if (activeKind === "assistir" || activeKind === "ler") {
      try {
        const targetMedia = activeKind === "ler" ? "livros" : wishWatchSub;
        const boxFormat: BoxFormatKey =
          activeKind === "ler"
            ? wishReadSub
            : wishWatchSub === "filmes"
              ? wishFormat === "auto"
                ? "bluray"
                : wishFormat
              : "bluray";
        const platformLabel =
          wishPlatform.trim() ||
          (activeKind === "ler"
            ? wishReadSub === "manga"
              ? "Mangá"
              : wishReadSub === "hq"
                ? "HQ"
                : "Livro"
            : wishWatchSub === "filmes"
              ? "Blu-ray"
              : wishWatchSub === "animes"
                ? "Anime"
                : wishWatchSub === "doramas"
                  ? "Dorama"
                  : "Série");

        const res = await searchVisualMediaArt({
          mediaType: targetMedia,
          title,
          releaseYear: null,
          platformHint: activeKind === "ler" ? wishReadSub : platformLabel,
          issueNumber:
            activeKind === "ler" && (wishReadSub === "manga" || wishReadSub === "hq")
              ? wishIssueNumber.trim() || null
              : null,
        });

        const frontList = res.results.slice(0, 6).map((r) => ({
          label: r.label,
          url: r.frontUrl,
        }));
        setWishResults(frontList);
        const pickedFront = wishCoverUrl.trim() || frontList[0]?.url || "";
        if (!wishCoverUrl.trim() && frontList[0]?.url) {
          setWishCoverUrl(frontList[0].url);
        }

        const backList = res.backCovers.slice(0, 6).map((b) => ({
          label: b.label,
          url: b.url,
        }));
        setWishBackResults(backList);
        if (res.suggestion.readingExcerpt) {
          setWishExcerpt(res.suggestion.readingExcerpt);
        }

        if (!wishBackCoverUrl.trim()) {
          if (backList[0]?.url) {
            setWishBackCoverUrl(backList[0].url);
            setWishBackIsAi(false);
          } else {
            const generatedBack = await generateRetailBackCoverDataUrl({
              title,
              platform: platformLabel,
              format: boxFormat,
              frontCoverUrl: pickedFront || null,
              summary: res.suggestion.readingExcerpt ?? null,
              discCount: 1,
            });
            setWishBackCoverUrl(generatedBack);
            setWishBackIsAi(true);
          }
        }
        if (frontList.length === 0) {
          setWishError("Não achei capa automática. Cola um link ou sobe uma foto do PC!");
        }
      } catch {
        setWishError("Não consegui buscar agora. Cola um link ou envia fotos do dispositivo.");
      } finally {
        setWishSearching(false);
      }
      return;
    }

    const platform = wishPlatform.trim() || null;
    const detected = detectBoxFormat(platform);
    const boxFormat: BoxFormatKey = wishFormat === "auto" ? detected.key : wishFormat;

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
    const activeKind: WishlistKind = drawerTab === "collection" ? "zerar" : drawerTab;
    const title = wishTitle.trim();
    if (!title) {
      setWishError("Digita o título antes de gerar a contracapa.");
      return;
    }
    setWishGeneratingBack(true);
    try {
      const platform =
        wishPlatform.trim() ||
        (activeKind === "ler"
          ? wishReadSub === "manga"
            ? "Mangá"
            : wishReadSub === "hq"
              ? "HQ"
              : "Livro"
          : activeKind === "assistir"
            ? wishWatchSub === "filmes"
              ? "Filme"
              : wishWatchSub === "animes"
                ? "Anime"
                : wishWatchSub === "doramas"
                  ? "Dorama"
                  : "Série"
            : null);
      const detected = detectBoxFormat(platform);
      const boxFormat: BoxFormatKey =
        activeKind === "ler"
          ? wishReadSub
          : activeKind === "assistir"
            ? wishWatchSub === "filmes"
              ? wishFormat === "auto"
                ? "bluray"
                : wishFormat
              : "bluray"
            : wishFormat === "auto"
              ? detected.key
              : wishFormat;
      const finalDiscs =
        activeKind === "zerar"
          ? wishDiscCount === "auto"
            ? wishDetectedDiscCount
            : wishDiscCount
          : 1;
      const dataUrl = await generateRetailBackCoverDataUrl({
        title,
        platform,
        format: boxFormat,
        frontCoverUrl: wishCoverUrl.trim() || null,
        summary: wishSummary ?? wishExcerpt,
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
    const activeKind: WishlistKind = drawerTab === "collection" ? "zerar" : drawerTab;
    const rawTitle = wishTitle.trim();
    if (!rawTitle) {
      setWishError(
        activeKind === "ler"
          ? "Coloca o nome do livro, mangá ou HQ que você quer ler."
          : activeKind === "assistir"
            ? "Coloca o nome do filme, anime, série ou dorama que você quer assistir."
            : "Coloca o nome do jogo que você quer zerar.",
      );
      return;
    }
    const cleanIssue = wishIssueNumber.trim().replace(/^#+/, "");
    const title =
      activeKind === "ler" && cleanIssue
        ? wishReadSub === "hq"
          ? `${rawTitle} #${cleanIssue}`
          : `${rawTitle} Vol. ${cleanIssue}`
        : rawTitle;
    setWishError(null);

    let platform = wishPlatform.trim();
    let boxFormat: BoxFormatKey;
    if (activeKind === "ler") {
      boxFormat = wishReadSub;
      if (!platform) {
        platform = wishReadSub === "manga" ? "Mangá" : wishReadSub === "hq" ? "HQ" : "Livro";
      }
    } else if (activeKind === "assistir") {
      boxFormat =
        wishWatchSub === "filmes"
          ? wishFormat === "auto"
            ? "bluray"
            : wishFormat
          : "bluray";
      if (!platform) {
        platform =
          wishWatchSub === "filmes"
            ? "Filme"
            : wishWatchSub === "animes"
              ? "Anime"
              : wishWatchSub === "doramas"
                ? "Dorama"
                : "Série";
      }
    } else {
      const detected = detectBoxFormat(platform || null);
      boxFormat = wishFormat === "auto" ? detected.key : wishFormat;
    }

    // Resolve quantidade de discos (apenas para jogos; livros/mangás/HQs e assistir usam 1)
    let resolvedDiscCount =
      activeKind === "zerar"
        ? wishDiscCount === "auto"
          ? matchKnownDiscCount(title, boxFormat)?.discCount ?? wishDetectedDiscCount
          : wishDiscCount
        : 1;
    let resolvedDiscLabels = activeKind === "zerar" ? wishDiscLabels : [];
    if (
      activeKind === "zerar" &&
      wishDiscCount === "auto" &&
      !wishDiscNote &&
      (boxFormat === "ps1" || boxFormat === "ps2")
    ) {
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
      if (isGifUrlOrData(clean)) {
        const gifData = await fetchGifAsDataUrl(clean, (u) => api.baixarImagemExterna(u));
        if (gifData) return gifData;
      }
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
        summary: wishSummary ?? wishExcerpt,
        discCount: resolvedDiscCount,
      });
    }

    const finalDiscArt =
      activeKind === "zerar" || activeKind === "assistir"
        ? await toLocalDataUrl(wishDiscArtUrl, 512)
        : null;
    const discArtUrls = finalDiscArt ? [finalDiscArt] : undefined;

    if (editingWishlistId) {
      const editId = editingWishlistId;
      setRoom((prev) => ({
        ...prev,
        wishlist: prev.wishlist.map((w) =>
          w.id === editId
            ? {
                ...w,
                wishKind: activeKind,
                title,
                platform,
                boxFormat,
                coverUrl: finalCover,
                backCoverUrl: finalBack,
                discCount: resolvedDiscCount,
                discLabels: resolvedDiscLabels.length ? resolvedDiscLabels : undefined,
                discArtUrls: discArtUrls ?? w.discArtUrls,
                readingExcerpt: activeKind === "ler" ? wishExcerpt : w.readingExcerpt,
              }
            : w,
        ),
      }));
      setEditingWishlistId(null);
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
      setWishIssueNumber("");
      setWishExcerpt(null);
      setWishResults([]);
      setWishBackResults([]);
      setWishDiscResults([]);
      setRoomToast(`✏️ “${title}” atualizado no quarto 3D!`);
      return;
    }

    const created: WishlistGame = {
      id: createUid("wish"),
      wishKind: activeKind,
      title,
      platform,
      boxFormat,
      coverUrl: finalCover,
      backCoverUrl: finalBack,
      discCount: resolvedDiscCount,
      discLabels: resolvedDiscLabels.length ? resolvedDiscLabels : undefined,
      discArtUrls,
      readingExcerpt: activeKind === "ler" ? wishExcerpt : null,
      notes: "",
      createdAt: new Date().toISOString(),
    };
    const newPlc: RoomPlacement = {
      uid: createUid("plc"),
      source: "wishlist",
      wishlistId: created.id,
      bookcase: 0,
      shelf: 0,
      x: 0,
      z: 0,
      rotY: 0,
      flat: false,
      stackLevel: 0,
    };
    setRoom((prev) => ({
      ...prev,
      wishlist: [created, ...prev.wishlist],
      placements: [...prev.placements, newPlc],
    }));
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
    setWishIssueNumber("");
    setWishExcerpt(null);
    setWishResults([]);
    setWishBackResults([]);
    setWishDiscResults([]);
    setDrawerOpen(false);
    setCarryingUid(newPlc.uid);
    setRoomToast(
      `✋ “${created.title}” está na sua mão! Ande pelo quarto e clique na estante, prateleira ou mesa pra guardar onde quiser!`,
    );
  }

  async function handleSearchWishGoogle(target: "front" | "back" | "disc") {
    const customQ =
      target === "front"
        ? wishFrontGoogleQuery.trim()
        : target === "back"
          ? wishBackGoogleQuery.trim()
          : wishDiscGoogleQuery.trim();
    const baseTitle = wishTitle.trim();
    const plat = wishPlatform.trim();
    const fallbackSuffix =
      target === "front"
        ? "capa cover"
        : target === "back"
          ? "back cover contracapa"
          : wishFormat === "vhs"
            ? "fita vhs label"
            : ["snes", "n64", "gba", "gbc", "gb", "nes", "mega-drive", "megadrive", "master-system", "atari", "ds", "3ds", "switch"].includes(String(wishFormat))
              ? "cartridge cartucho label"
              : "disc label cd dvd";
    const q = customQ || [baseTitle, plat, fallbackSuffix].filter(Boolean).join(" ").trim();
    if (q.length < 2) {
      setWishError("Digita o nome do título ou termo de busca antes de procurar no Google.");
      return;
    }
    setWishGoogleBusyTarget(target);
    setWishError(null);
    try {
      const res = await api.buscarImagensGoogle(q, false);
      const list = (res.results ?? []).slice(0, 9).map((r) => ({
        label: r.label || q,
        url: r.url,
      }));
      if (target === "front") {
        setWishResults(list);
        if (list[0]?.url && !wishCoverUrl.trim()) setWishCoverUrl(list[0].url);
      } else if (target === "back") {
        setWishBackResults(list);
        if (list[0]?.url && !wishBackCoverUrl.trim()) {
          setWishBackCoverUrl(list[0].url);
          setWishBackIsAi(false);
        }
      } else {
        setWishDiscResults(list);
        if (list[0]?.url && !wishDiscArtUrl.trim()) setWishDiscArtUrl(list[0].url);
      }
      if (list.length === 0) {
        setWishError("Não encontrei resultados no Google pra esse termo. Tenta outro termo ou cola o link!");
      }
    } catch {
      setWishError("Erro ao buscar no Google agora. Tenta novamente ou cola o link da imagem!");
    } finally {
      setWishGoogleBusyTarget(null);
    }
  }

  async function handleAutoSearchWishDisc() {
    const title = wishTitle.trim();
    if (!title) {
      setWishError("Digita o título primeiro pra buscar a arte do disco/fita automaticamente.");
      return;
    }
    setWishGoogleBusyTarget("disc");
    setWishError(null);
    try {
      const platform = wishPlatform.trim() || null;
      const detected = detectBoxFormat(platform);
      const boxFormat: BoxFormatKey = wishFormat === "auto" ? detected.key : wishFormat;
      const intel = await researchGameDiscIntel({
        title,
        platform,
        format: boxFormat,
        searchDiscArt: true,
      });
      setWishDetectedDiscCount(intel.discCount);
      setWishDiscLabels(intel.discLabels ?? []);
      setWishDiscNote(intel.note);
      const discList = (intel.discArtUrls ?? []).map((url, idx) => ({
        label: `Arte da mídia ${idx + 1}`,
        url,
      }));
      if (discList.length > 0) {
        setWishDiscResults(discList);
        setWishDiscArtUrl(discList[0]!.url);
      } else {
        await handleSearchWishGoogle("disc");
      }
    } catch {
      setWishError("Não achei arte automática da mídia agora. Usa o botão Google, link ou foto do PC!");
    } finally {
      setWishGoogleBusyTarget(null);
    }
  }

  function inferWishlistMediaType(w: WishlistGame): MediaType {
    const wk: WishlistKind = w.wishKind ?? "zerar";
    if (wk === "ler") return "livros";
    if (wk === "assistir") {
      const pLow = (w.platform ?? "").toLowerCase();
      if (pLow.includes("anime")) return "animes";
      if (pLow.includes("dorama")) return "doramas";
      if (pLow.includes("série") || pLow.includes("serie")) return "series";
      return "filmes";
    }
    return "games";
  }

  function handlePromoteWishlistItem(w: WishlistGame) {
    if (!onPromoteWishlistToGrid) return;
    const inferredMedia = inferWishlistMediaType(w);
    setInspectingUid(null);
    setHandCaseOpen(false);
    setHandMediaPulled(false);
    setDrawerOpen(false);
    onPromoteWishlistToGrid({
      wishlist: w,
      mediaType: inferredMedia,
      onComplete: (newGameId: number) => {
        if (w.discArtUrls?.length || (w.discCount && w.discCount > 1)) {
          const spec = boxFormatSpec(w.boxFormat);
          const key = discCacheKey(w.title, spec.key);
          const carried: DiscIntel = {
            discCount: w.discCount ?? 1,
            discLabels: w.discLabels,
            discArtUrls: w.discArtUrls,
            summary: null,
            source: "manual",
            note: "Arte da mídia mantida do item promovido da lista de desejos.",
          };
          saveDiscIntelEntry(key, carried);
          setDiscIntelMap((prev) => ({ ...prev, [key]: carried }));
        }
        setRoom((prev) => ({
          ...prev,
          wishlist: prev.wishlist.filter((x) => x.id !== w.id),
          placements: prev.placements.map((p) =>
            p.source === "wishlist" && p.wishlistId === w.id
              ? { ...p, source: "collection", gameId: newGameId, wishlistId: undefined }
              : p,
          ),
        }));
        setRoomToast(`✅ “${w.title}” cadastrado no seu Grid e atualizado na estante 3D!`);
      },
    });
  }

  function handleStartEditWishlist(w: WishlistGame) {
    const wk: WishlistKind = w.wishKind ?? "zerar";
    setDrawerTab(wk);
    setEditingWishlistId(w.id);
    setWishTitle(w.title);
    setWishPlatform(w.platform ?? "");
    if (wk === "ler") {
      setWishReadSub(
        w.boxFormat === "manga" || w.boxFormat === "hq" || w.boxFormat === "livro"
          ? w.boxFormat
          : "livro",
      );
      setWishFormat("auto");
    } else if (wk === "assistir") {
      const pLow = (w.platform ?? "").toLowerCase();
      setWishWatchSub(
        pLow.includes("anime")
          ? "animes"
          : pLow.includes("dorama")
            ? "doramas"
            : pLow.includes("série") || pLow.includes("serie")
              ? "series"
              : "filmes",
      );
      setWishFormat(w.boxFormat);
    } else {
      setWishFormat(w.boxFormat);
    }
    setWishCoverUrl(w.coverUrl ?? "");
    setWishBackCoverUrl(w.backCoverUrl ?? "");
    setWishBackIsAi(false);
    setWishDiscCount(
      w.discCount === 2 || w.discCount === 3 || w.discCount === 4 ? w.discCount : "auto",
    );
    setWishDetectedDiscCount(w.discCount ?? 1);
    setWishDiscLabels(w.discLabels ?? []);
    setWishDiscArtUrl(w.discArtUrls?.[0] ?? "");
    setWishExcerpt(w.readingExcerpt ?? null);
    setWishIssueNumber("");
    setWishError(null);
    setInspectingUid(null);
    setDrawerOpen(true);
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
    return games.filter((g) => {
      if (drawerMediaFilter !== "all" && (g.mediaType ?? "games") !== drawerMediaFilter) {
        return false;
      }
      return (
        !q ||
        `${g.title} ${g.platform ?? ""} ${g.genre ?? ""}`.toLowerCase().includes(q)
      );
    });
  }, [games, drawerQuery, drawerMediaFilter]);

  const filteredWishlist = useMemo(() => {
    const q = drawerQuery.trim().toLowerCase();
    const activeKind: WishlistKind = drawerTab === "collection" ? "zerar" : drawerTab;
    return room.wishlist.filter((w) => {
      const wk: WishlistKind = w.wishKind ?? "zerar";
      if (wk !== activeKind) return false;
      return !q || `${w.title} ${w.platform}`.toLowerCase().includes(q);
    });
  }, [room.wishlist, drawerQuery, drawerTab]);

  const wishCounts = useMemo(() => {
    let zerar = 0;
    let assistir = 0;
    let ler = 0;
    for (const w of room.wishlist) {
      const wk: WishlistKind = w.wishKind ?? "zerar";
      if (wk === "assistir") assistir++;
      else if (wk === "ler") ler++;
      else zerar++;
    }
    return { zerar, assistir, ler };
  }, [room.wishlist]);

  const inspectingMediaInfo = inspectingItem
    ? physicalMediaInfo(inspectingItem.spec.key)
    : null;
  const inspectingMediaVerb =
    inspectingMediaInfo?.kind === "disc" || inspectingMediaInfo?.kind === "umd"
      ? "disco"
      : inspectingMediaInfo?.kind === "card"
        ? "cartão"
        : "cartucho";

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
  const carryingItem = useMemo(
    () => (carryingUid ? sceneItems.find((i) => i.uid === carryingUid) ?? null : null),
    [sceneItems, carryingUid],
  );
  useEffect(() => {
    if (readingBook) {
      currentActivityRef.current = "📖 Lendo Livro Guia";
      currentHeldItemRef.current = { kind: "book", title: "Guia do Quarto 3D" };
    } else if (carryingItem) {
      currentActivityRef.current = `📦 Carregando ${carryingItem.title}`;
      currentHeldItemRef.current = {
        kind: "case",
        title: carryingItem.title,
        imageUrl: carryingItem.coverUrl,
        accentColor: carryingItem.badgeColor,
        open: false,
      };
    } else if (inspectingItem) {
      currentActivityRef.current = handCaseOpen
        ? `💿 Abrindo ${inspectingItem.title}`
        : `🎮 Olhando ${inspectingItem.title}`;
      currentHeldItemRef.current = {
        kind: "case",
        title: inspectingItem.title,
        imageUrl: inspectingItem.coverUrl,
        accentColor: inspectingItem.badgeColor,
        open: handCaseOpen,
      };
    } else if (inspectingFigure) {
      currentActivityRef.current = `✨ Vendo ${inspectingFigure.name}`;
      currentHeldItemRef.current = {
        kind: "figure",
        title: inspectingFigure.name,
        imageUrl: inspectingFigure.imageUrl ?? null,
        accentColor: inspectingFigure.accentColor,
      };
    } else {
      currentActivityRef.current = null;
      currentHeldItemRef.current = null;
    }
  }, [readingBook, carryingItem, inspectingItem, handCaseOpen, inspectingFigure]);

  function handleAnswerDoorbell(req: DoorbellRequest, allow: boolean) {
    setDoorbellQueue((prev) => prev.filter((x) => x.guestUserId !== req.guestUserId));
    mpRef.current?.replyDoorbell(req.guestUserId, allow);
    if (allow) {
      controllerRef.current?.focusDoor();
      controllerRef.current?.triggerDoorOpen(5.5);
      setRoomToast(`Porta aberta pra ${req.displayName} (@${req.username}) entrar!`);
    } else {
      setRoomToast(`Você recusou a entrada de @${req.username} agora.`);
    }
  }

  async function handleSendGiftToFriend() {
    if (!giftWrapTarget) return;
    if (!giftRecipientId) {
      setGiftErr("Escolha qual amigo vai receber esse presente!");
      return;
    }
    setSendingGift(true);
    setGiftErr(null);
    try {
      await api.sendActionFigureGift({
        recipientUserId: giftRecipientId,
        figureName: giftWrapTarget.figureName,
        plaqueText: giftWrapTarget.plaqueText,
        imageDataOrUrl: giftWrapTarget.imageUrl,
        accentColor: giftWrapTarget.accentColor,
        boxColor: giftBoxColor,
        ribbonColor: giftRibbonColor,
        note: giftNote,
      });
      const rec = friends.find((f) => f.profile.userId === giftRecipientId);
      const shippedFigureId = giftWrapTarget.sourceFigureId;
      const consumeGiftMonth = Boolean(giftWrapTarget.consumeMonthlyGiftPass);
      const consumePersonalPass = Boolean(giftWrapTarget.consumePersonalFigurePass);
      // Ao presentear um Action Figure, ele sai do seu quarto (vai pro amigo — pra ter outro, precisa fabricar novamente!)
      if (shippedFigureId || consumeGiftMonth || consumePersonalPass) {
        setRoom((prev) => {
          const econ = normalizeRoomEconomy(prev.economy);
          let nextEcon = econ;
          if (!isUnlimitedRef.current && consumeGiftMonth) {
            nextEcon = { ...econ, giftFigureMonthUsed: currentMonthKey() };
          } else if (!isUnlimitedRef.current && consumePersonalPass) {
            const mk = currentMonthKey();
            nextEcon =
              econ.personalFigureMonthUsed !== mk
                ? { ...econ, personalFigureMonthUsed: mk }
                : { ...econ, figuresPurchasedUsed: econ.figuresPurchasedUsed + 1 };
          }
          return {
            ...prev,
            actionFigures: shippedFigureId
              ? prev.actionFigures.filter((f) => f.id !== shippedFigureId)
              : prev.actionFigures,
            economy: nextEcon,
          };
        });
      }
      setWrappedGiftFigureId(null);
      setGiftWrapTarget(null);
      setFigureDialog(null);
      setFigureCutoutUrl(null);
      setFigurePrompt("");
      setFigurePlaqueInput("");
      setGiftNote("");
      setRoomToast(
        `🎁 Presente embrulhado e enviado pra @${rec?.profile.username || "amigo"}! Ele saiu pro quarto do seu amigo!`,
      );
    } catch (err) {
      setGiftErr(err instanceof Error ? err.message : "Não consegui enviar o presente agora.");
    } finally {
      setSendingGift(false);
    }
  }

  async function handleOpenGiftClaim(gift: ActionFigureGift) {
    try {
      await api.markGiftOpened(gift.id);
    } catch {
      // Continua mesmo se falhar rede pontual
    }
    setOpeningGift(null);
    onGiftsChanged?.();
    setPendingFigure({
      mode: "new",
      figure: {
        id: createUid("fig-gift"),
        name: gift.figureName,
        plaqueText: gift.plaqueText,
        preset: "custom",
        imageUrl: gift.imageUrl,
        baseColor: "#141720",
        accentColor: gift.accentColor,
        scale: 1.0,
        isGift: true,
        giftedBy: gift.senderProfile.username,
        giftedByName: gift.senderProfile.displayName,
        giftedAt: gift.createdAt,
      },
    });
    setRoomToast(
      `🎁 Você ganhou “${gift.figureName}” de @${gift.senderProfile.username}! Clique em qualquer lugar do quarto pra colocar!`,
    );
  }

  async function handleOpenClothingGiftClaim(gift: ClothingGiftItem, wearNow: boolean) {
    setClaimingClothingGift(true);
    try {
      const updated = await api.claimClothingGift(gift, wearNow);
      onProfileUpdated?.(updated);
      syncMyMirrorAvatar(controllerRef.current, updated);
      setOpeningClothingGift(null);
      onClothingGiftsChanged?.();
      setRoomToast(
        wearNow
          ? `👕 Você vestiu “${gift.itemName}” de @${gift.senderProfile.username}! Olhe no Espelho 3D (peça exclusiva — não editável)!`
          : `🧥 “${gift.itemName}” de @${gift.senderProfile.username} guardada no seu Guarda-Roupas 3D!`,
      );
    } catch (e) {
      setRoomToast(
        e instanceof Error ? e.message : "Não consegui abrir essa roupa de presente agora.",
      );
    } finally {
      setClaimingClothingGift(false);
    }
  }

  async function handleSearchWallGoogle() {
    const q = wallGoogleQuery.trim();
    if (q.length < 2) {
      setWallError("Digita o que você quer pra parede (ex.: tijolo, madeira, cyberpunk, galáxia, anime...).");
      return;
    }
    setWallGoogleSearching(true);
    setWallError(null);
    try {
      const [googleRes, archiveRes] = await Promise.all([
        api.buscarImagensGoogle(`${q} wallpaper parede textura hd`, false).catch(() => ({
          results: [],
          message: null,
        })),
        searchPosterImagesMany(q, "wallpaper").catch(() => []),
      ]);
      const seen = new Set<string>();
      const merged: Array<{ label: string; url: string }> = [];
      for (const item of [...googleRes.results, ...archiveRes]) {
        if (!item.url || seen.has(item.url)) continue;
        seen.add(item.url);
        merged.push({ label: item.label || q, url: item.url });
        if (merged.length >= 24) break;
      }
      setWallGoogleResults(merged);
      if (merged.length === 0) {
        setWallError("Não achei imagens com esse termo agora. Usa 'Abrir Google Imagens' ou cola o link!");
      }
    } catch {
      setWallError("Erro ao buscar no Google agora. Tenta novamente ou cola o link da imagem!");
    } finally {
      setWallGoogleSearching(false);
    }
  }

  async function handleApplyWallImageHd(rawUrl: string) {
    if (!isUnlimited && economySummary.wallArtRemaining <= 0) {
      setWallError(
        `Sua troca grátis de papel de parede já foi usada! Compre +1 troca por ${ECONOMY_PRICES.wallArt} moedinhas acima (cor lisa continua sempre grátis!).`,
      );
      return;
    }
    const clean = rawUrl.trim();
    if (!clean) {
      setWallError("Escolhe uma imagem ou cola o link dela primeiro.");
      return;
    }
    setWallEnhancingHd(true);
    setWallError(null);
    try {
      const hdUrl = await enhanceImageToHD(clean, {
        targetMaxDim: 1600,
        sharpen: 0.62,
      });
      const singleWall =
        wallStyleScope === "single" && wallStyleTargetWall && wallStyleTargetWall !== "door"
          ? wallStyleTargetWall
          : null;
      setRoom((prev) => {
        const econ = normalizeRoomEconomy(prev.economy);
        const nextEcon = isUnlimited ? econ : { ...econ, wallArtUsed: econ.wallArtUsed + 1 };
        if (singleWall) {
          return {
            ...prev,
            perWallStyles: {
              ...(prev.perWallStyles ?? {}),
              [singleWall]: { style: "custom", customUrl: hdUrl, color: prev.roomWallColor },
            },
            economy: nextEcon,
          };
        }
        return {
          ...prev,
          roomWallStyle: "custom",
          roomWallCustomUrl: hdUrl,
          perWallStyles: clearBedroomPerWallStyles(prev.perWallStyles),
          economy: nextEcon,
        };
      });
      setRoomToast(
        singleWall
          ? `Papel de parede HD aplicado só em “${WALL_NAMES[singleWall]}”!`
          : "Papel de parede tratado em HD pela IA e aplicado nas paredes do quarto!",
      );
    } catch {
      const singleWall =
        wallStyleScope === "single" && wallStyleTargetWall && wallStyleTargetWall !== "door"
          ? wallStyleTargetWall
          : null;
      setRoom((prev) => {
        const econ = normalizeRoomEconomy(prev.economy);
        const nextEcon = isUnlimited ? econ : { ...econ, wallArtUsed: econ.wallArtUsed + 1 };
        if (singleWall) {
          return {
            ...prev,
            perWallStyles: {
              ...(prev.perWallStyles ?? {}),
              [singleWall]: { style: "custom", customUrl: clean, color: prev.roomWallColor },
            },
            economy: nextEcon,
          };
        }
        return {
          ...prev,
          roomWallStyle: "custom",
          roomWallCustomUrl: clean,
          perWallStyles: clearBedroomPerWallStyles(prev.perWallStyles),
          economy: nextEcon,
        };
      });
      setRoomToast("Papel de parede aplicado!");
    } finally {
      setWallEnhancingHd(false);
    }
  }

  async function handleRoomWallPhotoUpload(file: File | null) {
    if (!file) return;
    if (!isUnlimited && economySummary.wallArtRemaining <= 0) {
      setWallError(
        `Sua troca grátis de papel de parede já foi usada! Compre +1 troca por ${ECONOMY_PRICES.wallArt} moedinhas acima.`,
      );
      return;
    }
    setWallEnhancingHd(true);
    setWallError(null);
    try {
      const res = await fileToArtJpeg(file, 1600);
      const hdUrl = await enhanceImageToHD(res.previewUrl, {
        targetMaxDim: 1600,
        sharpen: 0.56,
      });
      const singleWall =
        wallStyleScope === "single" && wallStyleTargetWall && wallStyleTargetWall !== "door"
          ? wallStyleTargetWall
          : null;
      setRoom((prev) => {
        const econ = normalizeRoomEconomy(prev.economy);
        const nextEcon = isUnlimited ? econ : { ...econ, wallArtUsed: econ.wallArtUsed + 1 };
        if (singleWall) {
          return {
            ...prev,
            perWallStyles: {
              ...(prev.perWallStyles ?? {}),
              [singleWall]: { style: "custom", customUrl: hdUrl, color: prev.roomWallColor },
            },
            economy: nextEcon,
          };
        }
        return {
          ...prev,
          roomWallStyle: "custom",
          roomWallCustomUrl: hdUrl,
          perWallStyles: clearBedroomPerWallStyles(prev.perWallStyles),
          economy: nextEcon,
        };
      });
      setRoomToast(
        singleWall
          ? `Foto aplicada em HD só em “${WALL_NAMES[singleWall]}”!`
          : "Foto tratada em HD e aplicada nas paredes do quarto!",
      );
    } catch {
      setRoomToast("Não consegui ler essa imagem pra parede.");
    } finally {
      setWallEnhancingHd(false);
    }
  }

  async function handleSearchFloorGoogle() {
    const q = floorGoogleQuery.trim();
    if (q.length < 2) {
      setFloorError("Digita o que você quer pro chão (ex.: madeira, mármore, gramado, galáxia, pokemon...).");
      return;
    }
    setFloorGoogleSearching(true);
    setFloorError(null);
    try {
      const [googleRes, archiveRes] = await Promise.all([
        api.buscarImagensGoogle(q, false).catch(() => ({ results: [], message: null })),
        searchPosterImagesMany(q, "wallpaper").catch(() => []),
      ]);
      const seen = new Set<string>();
      const merged: Array<{ label: string; url: string }> = [];
      for (const item of [...googleRes.results, ...archiveRes]) {
        if (!item.url || seen.has(item.url)) continue;
        seen.add(item.url);
        merged.push({ label: item.label || q, url: item.url });
        if (merged.length >= 24) break;
      }
      setFloorGoogleResults(merged);
      if (merged.length === 0) {
        setFloorError("Não achei imagens com esse termo agora. Usa 'Abrir Google Imagens' ou cola o link!");
      }
    } catch {
      setFloorError("Erro ao buscar no Google agora. Tenta novamente ou cola o link da imagem!");
    } finally {
      setFloorGoogleSearching(false);
    }
  }

  function applyZoneFloorPatch(
    prev: RoomState,
    patch: { style: RoomFloorStyleKey; customUrl?: string | null; color?: string },
  ): RoomState {
    if (floorEditZone === "corridor") {
      return {
        ...prev,
        corridorFloorStyle: patch.style,
        corridorFloorCustomUrl:
          patch.customUrl !== undefined ? patch.customUrl : prev.corridorFloorCustomUrl,
        corridorFloorColor: patch.color ?? prev.corridorFloorColor,
      };
    }
    if (floorEditZone === "cinema") {
      return {
        ...prev,
        cinemaFloorStyle: patch.style,
        cinemaFloorCustomUrl:
          patch.customUrl !== undefined ? patch.customUrl : prev.cinemaFloorCustomUrl,
        cinemaFloorColor: patch.color ?? prev.cinemaFloorColor,
      };
    }
    return {
      ...prev,
      roomFloorStyle: patch.style,
      roomFloorCustomUrl: patch.customUrl !== undefined ? patch.customUrl : prev.roomFloorCustomUrl,
      roomFloorColor: patch.color ?? prev.roomFloorColor,
    };
  }

  async function handleApplyFloorImageHd(rawUrl: string) {
    const clean = rawUrl.trim();
    if (!clean) {
      setFloorError("Escolhe uma imagem ou cola o link dela primeiro.");
      return;
    }
    setFloorEnhancingHd(true);
    setFloorError(null);
    try {
      const hdUrl = await enhanceImageToHD(clean, { targetMaxDim: 1600, sharpen: 0.52 });
      setRoom((prev) => applyZoneFloorPatch(prev, { style: "custom", customUrl: hdUrl }));
      setRoomToast("Chão atualizado em HD!");
    } catch {
      setRoom((prev) => applyZoneFloorPatch(prev, { style: "custom", customUrl: clean }));
      setRoomToast("Imagem aplicada no chão!");
    } finally {
      setFloorEnhancingHd(false);
    }
  }

  async function handleRoomFloorPhotoUpload(file: File | null) {
    if (!file) return;
    setFloorEnhancingHd(true);
    setFloorError(null);
    try {
      const res = await fileToArtJpeg(file, 1600);
      const hdUrl = await enhanceImageToHD(res.previewUrl, { targetMaxDim: 1600, sharpen: 0.5 });
      setRoom((prev) => applyZoneFloorPatch(prev, { style: "custom", customUrl: hdUrl }));
      setRoomToast("Foto aplicada no chão em HD!");
    } catch {
      setFloorError("Não consegui ler essa imagem pro chão.");
    } finally {
      setFloorEnhancingHd(false);
    }
  }

  function handleAddWallShelfAtPosterDialog() {
    if (!posterDialog || posterDialog.wall === "door") return;
    if (!isUnlimited && economySummary.wallShelvesRemaining <= 0) {
      setRoomToast(
        `Sua prateleira avulsa grátis já foi usada! Compre +1 por ${ECONOMY_PRICES.wallShelf} moedinhas!`,
      );
      return;
    }
    const created: WallShelfItem = {
      id: createUid("ws"),
      wall: posterDialog.wall,
      u: posterDialog.u,
      y: Math.max(0.45, Math.min(2.35, posterDialog.y)),
      width: wallShelfWidth,
      style: wallShelfStyle,
      lit: wallShelfLit,
    };
    setRoom((prev) => {
      const econ = normalizeRoomEconomy(prev.economy);
      return {
        ...prev,
        wallShelves: [...prev.wallShelves, created],
        economy: isUnlimited ? econ : { ...econ, wallShelvesUsed: econ.wallShelvesUsed + 1 },
      };
    });
    setPosterDialog(null);
    setRoomToast("Prateleira avulsa colocada na parede! Você pode apoiar caixinhas e Action Figures nela!");
  }

  async function handleStickerPhotoUpload(file: File | null) {
    if (!file) return;
    try {
      const cutout = await fileToHdFigureCutout(file);
      setStickerImageUrl(cutout);
    } catch {
      setRoomToast("Não consegui ler essa imagem de adesivo.");
    }
  }

  async function handleSearchStickerGoogle() {
    const q = stickerGoogleQuery.trim();
    if (q.length < 2) return;
    setStickerGoogleLoading(true);
    setStickerGoogleResults([]);
    try {
      const res = await api.buscarImagensGoogle(`${q} sticker png`, true);
      setStickerGoogleResults(res.results.slice(0, 12));
      if (res.results.length === 0) {
        setRoomToast("Nenhuma imagem encontrada. Tente outro termo!");
      }
    } catch {
      setRoomToast("Erro ao buscar adesivo no Google agora.");
    } finally {
      setStickerGoogleLoading(false);
    }
  }

  async function handlePickStickerGoogleUrl(url: string, label: string) {
    setStickerGoogleLoading(true);
    try {
      const cutout = await urlToHdFigureCutout(url, api.baixarImagemExterna);
      setStickerImageUrl(cutout);
      if (!stickerLabel.trim()) setStickerLabel(label.slice(0, 14));
      setRoomToast("Adesivo recortado! Agora clique em Colar adesivo e arraste onde quiser!");
    } catch {
      setStickerImageUrl(url);
    } finally {
      setStickerGoogleLoading(false);
    }
  }

  function handleAddShelfSticker() {
    if (!isUnlimited && economySummary.stickersRemaining <= 0) {
      setRoomToast(
        `Seus adesivos grátis acabaram! Compre +3 Adesivos por ${ECONOMY_PRICES.stickersPack3} moedinhas!`,
      );
      return;
    }
    const presetObj = STICKER_PRESETS.find((p) => p.key === stickerPreset) ?? STICKER_PRESETS[0]!;
    const created: ShelfSticker = {
      id: createUid("stk"),
      bookcase: 0,
      face: "front",
      u: 0,
      y: 1.2,
      size: stickerSize,
      rotZ: 0,
      label: stickerLabel.trim() || presetObj.label,
      preset: stickerImageUrl ? null : stickerPreset,
      imageUrl: stickerImageUrl,
    };
    setPendingSticker(created);
    setStickerCreatorOpen(false);
    setStickerImageUrl(null);
    setStickerLabel("");
    setRoomToast(
      `🏷️ Adesivo “${created.label}” na sua mão! Ande pelo quarto e clique onde quiser pra colar!`,
    );
  }
  const shelfDialogBookcase = useMemo(
    () =>
      shelfDialog
        ? room.bookcases.find((b) => b.id === shelfDialog.bookcase) ?? room.bookcases[0]!
        : null,
    [room.bookcases, shelfDialog],
  );
  const editingBookcaseObj = useMemo(
    () =>
      bookcaseDialog
        ? room.bookcases.find((b) => b.id === bookcaseDialog.bookcaseId) ?? room.bookcases[0]!
        : null,
    [room.bookcases, bookcaseDialog],
  );

  return (
    <div className={isFullscreen ? "h-screen w-screen overflow-hidden bg-[#0c090a]" : "pt-3"}>
      <div className={isFullscreen ? "hidden" : ""}>
      {/* Cabeçalho */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-[family-name:var(--font-display)] flex items-center gap-2 text-2xl font-extrabold">
              <BookOpen size={24} style={{ color: ledSpec.color }} />
              {readOnly && roomOwnerProfile
                ? `Quarto 3D de ${roomOwnerProfile.displayName}`
                : "Meu Quarto 3D"}
            </h2>
            {readOnly ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-sky-500/18 px-2.5 py-0.5 text-[11px] font-bold text-sky-300 ring-1 ring-sky-400/40">
                <Eye size={12} /> Modo visitante (somente leitura)
              </span>
            ) : cloudSyncStatus === "synced" ? (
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

            {/* Indicador multiplayer ao vivo (quem está andando no quarto agora!) */}
            {mpStatus === "connected" && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-purple-500/18 px-2.5 py-0.5 text-[11px] font-bold text-purple-200 ring-1 ring-purple-400/40">
                <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
                <Users size={12} />
                {remotePeers.length === 0
                  ? "Sala ao vivo (só você)"
                  : `${remotePeers.length + 1} no quarto agora`}
              </span>
            )}
          </div>
          <p className="mt-0.5 text-sm text-[var(--dim)]">
            {readOnly
              ? "Ande livremente pelo quarto do seu amigo, clique nas caixinhas pra abrir e ver os discos/fitas e gire os Action Figures em 360°!"
              : "Estantes livres, móveis ajustáveis, pôsteres HD, Action Figures 3D e multiplayer ao vivo com seus amigos!"}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {readOnly ? (
            onExitVisit && (
              <button
                type="button"
                onClick={onExitVisit}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#ffb627] px-3.5 py-2 text-xs font-extrabold text-[#141a38] shadow"
              >
                <ArrowLeft size={14} /> Voltar pro meu perfil
              </button>
            )
          ) : (
            unopenedGifts.length + unclaimedClothingGifts.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  controllerRef.current?.focusDoor();
                  controllerRef.current?.triggerDoorOpen(16);
                  setRoomToast("🎁 A porta abriu! Clique na caixa de presente atrás da porta pra abrir!");
                }}
                className="inline-flex animate-pulse items-center gap-1.5 rounded-full bg-red-600 px-3 py-2 text-xs font-extrabold text-[#fef08a] shadow-lg ring-2 ring-[#fbbf24]"
              >
                <Gift size={14} /> {unopenedGifts.length + unclaimedClothingGifts.length} presente
                {unopenedGifts.length + unclaimedClothingGifts.length > 1 ? "s" : ""} na porta!
              </button>
            )
          )}
        </div>
      </div>

      {/* Lista ao vivo de amigos dentro do Quarto 3D agora! */}
      {remotePeers.length > 0 && (
        <div className="mt-2.5 flex flex-wrap items-center gap-2 rounded-2xl bg-purple-500/10 px-3.5 py-2 ring-1 ring-purple-400/30">
          <span className="inline-flex items-center gap-1 text-xs font-extrabold text-purple-200">
            <Users size={13} /> No quarto com você:
          </span>
          {remotePeers.map((p) => (
            <span
              key={p.userId}
              className="inline-flex items-center gap-1.5 rounded-full bg-black/35 py-0.5 pr-2.5 pl-1 text-[11px] font-bold text-white ring-1 ring-white/15"
            >
              {p.avatarUrl ? (
                <img
                  src={p.avatarUrl}
                  alt={p.displayName}
                  className="h-5 w-5 rounded-full object-cover"
                />
              ) : (
                <span
                  className="flex h-5 w-5 items-center justify-center rounded-full text-[9px] font-extrabold text-[#141a38]"
                  style={{ backgroundColor: p.avatarColor }}
                >
                  {p.displayName.slice(0, 2).toUpperCase()}
                </span>
              )}
              <span>@{p.username}</span>
              {p.isHost && (
                <span className="rounded bg-[#ffb627] px-1 text-[9px] font-black text-[#141a38]">
                  DONO
                </span>
              )}
            </span>
          ))}
        </div>
      )}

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
      </div>

      {/* VIEWPORT 3D THREE.JS (BOXROOM) — suporta Fullscreen completo com todos os menus dentro! */}
      <div
        ref={viewportRef}
        className={`relative overflow-hidden bg-[#0c090a] shadow-2xl ${
          isFullscreen
            ? "fixed inset-0 z-[9999] h-screen w-screen rounded-none border-0"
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

        {/* VÍDEO OCULTO QUE ALIMENTA A TEXTURA 3D DO TELÃO DA SALA DE CINEMA (MP4 + Transmissão de Tela WebRTC!) */}
        <video
          ref={cinemaVideoRef}
          playsInline
          autoPlay
          crossOrigin="anonymous"
          className="pointer-events-none fixed top-0 left-0 h-1 w-1 opacity-0"
        />

        {/* PROJEÇÃO 3D REAL DO YOUTUBE NO TELÃO GIGANTE DA SALA DE CINEMA (7.4m x 3.45m!) */}
        <div
          ref={cinemaYoutubeOverlayRef}
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            width: 960,
            height: 448,
            transformOrigin: "0 0",
            visibility: "hidden",
            opacity: 0,
            zIndex: 13,
            pointerEvents: cinemaYtInteract ? "auto" : "none",
            overflow: "hidden",
            borderRadius: 4,
            backgroundColor: "#000",
          }}
        >
          {activeCinemaYoutubeId && (
            <iframe
              ref={cinemaYoutubeIframeRef}
              key={activeCinemaYoutubeId}
              src={`https://www.youtube.com/embed/${activeCinemaYoutubeId}?autoplay=1&enablejsapi=1&rel=0&modestbranding=1&playsinline=1`}
              title={cinemaState.title || "Telão da Sala de Cinema 3D"}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              className="h-full w-full border-0"
              onLoad={() => {
                window.setTimeout(() => {
                  sendCinemaYtCommand("setVolume", [cinemaState.volume ?? 75]);
                  if (cinemaMuted) sendCinemaYtCommand("mute");
                  if (cinemaState.currentTime > 1) {
                    sendCinemaYtCommand("seekTo", [Math.floor(cinemaState.currentTime), true]);
                  }
                  if (!cinemaState.playing) sendCinemaYtCommand("pauseVideo");
                }, 450);
              }}
            />
          )}
        </div>

        {/* PROJEÇÃO 3D REAL DO STREET VIEW DENTRO DO VÃO DA JANELA DO QUARTO (olhando da sua casa pra rua + portinhas abrindo PRA FORA!) */}
        <div
          ref={windowStreetViewOverlayRef}
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            width: 640,
            height: 500,
            transformOrigin: "0 0",
            visibility: "hidden",
            opacity: 0,
            zIndex: windowLookMode ? 36 : 11,
            pointerEvents: windowLookMode && effectiveWindowOpen ? "auto" : "none",
            overflow: "hidden",
            borderRadius: 2,
            backgroundColor: "#14203c",
          }}
        >
          {effectiveWindowView && (
            <>
              <iframe
                key={`${effectiveWindowView.lat},${effectiveWindowView.lng},${effectiveWindowView.heading},${effectiveWindowView.pitch},${windowResetSeq}`}
                src={buildStreetViewEmbedUrl(effectiveWindowView)}
                title={`Vista da janela: ${effectiveWindowView.displayName || effectiveWindowView.address}`}
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                className={`${windowLookMode && effectiveWindowOpen ? "pointer-events-auto" : "pointer-events-none"} h-full w-full border-0 transition-all duration-500`}
                style={{
                  transform: "scale(1.24)",
                  filter: effectiveWindowOpen
                    ? "brightness(1.04) contrast(1.04)"
                    : "brightness(0.62) saturate(0.8) blur(1.2px)",
                }}
              />
              {/* Portinhas articuladas 3D da janela abrindo PRA FORA (visíveis nas laterais emoldurando a rua!) */}
              <div
                aria-hidden
                className="pointer-events-none absolute inset-0"
                style={{ perspective: "920px", transformStyle: "preserve-3d" }}
              >
                {/* Portinha ESQUERDA abrindo pra fora (rotateY positivo = afasta pra rua!) */}
                <div
                  className="absolute inset-y-0 left-0 w-1/2 border-[15px] border-[#3d2314] bg-sky-200/14 shadow-[inset_0_0_24px_rgba(0,0,0,0.45),8px_0_24px_rgba(0,0,0,0.45)] transition-transform duration-700 ease-out"
                  style={{
                    transformOrigin: "left center",
                    transform: effectiveWindowOpen ? "rotateY(72deg)" : "rotateY(0deg)",
                  }}
                >
                  {/* Travessa horizontal central de madeira */}
                  <div className="absolute inset-x-0 top-1/2 h-3.5 -translate-y-1/2 bg-[#3d2314] shadow" />
                  {/* Reflexo sutil no vidro */}
                  <div className="absolute inset-0 bg-gradient-to-br from-white/18 via-transparent to-sky-900/20" />
                  {/* Puxador dourado */}
                  <div className="absolute top-[52%] right-2 h-11 w-2.5 rounded-full bg-gradient-to-b from-[#f6d57a] to-[#a67c2e] shadow" />
                </div>

                {/* Portinha DIREITA abrindo pra fora (rotateY negativo = afasta pra rua!) */}
                <div
                  className="absolute inset-y-0 right-0 w-1/2 border-[15px] border-[#3d2314] bg-sky-200/14 shadow-[inset_0_0_24px_rgba(0,0,0,0.45),-8px_0_24px_rgba(0,0,0,0.45)] transition-transform duration-700 ease-out"
                  style={{
                    transformOrigin: "right center",
                    transform: effectiveWindowOpen ? "rotateY(-72deg)" : "rotateY(0deg)",
                  }}
                >
                  {/* Travessa horizontal central de madeira */}
                  <div className="absolute inset-x-0 top-1/2 h-3.5 -translate-y-1/2 bg-[#3d2314] shadow" />
                  {/* Reflexo sutil no vidro */}
                  <div className="absolute inset-0 bg-gradient-to-bl from-white/18 via-transparent to-sky-900/20" />
                  {/* Puxador dourado */}
                  <div className="absolute top-[52%] left-2 h-11 w-2.5 rounded-full bg-gradient-to-b from-[#f6d57a] to-[#a67c2e] shadow" />
                </div>
              </div>
            </>
          )}
        </div>

        {/* PROJEÇÃO 3D REAL DO YOUTUBE COLADA NA TELA DO MONITOR DO PC GAMER (com som ao vivo!) */}
        <div
          ref={pcYoutubeOverlayRef}
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            width: 640,
            height: 290,
            transformOrigin: "0 0",
            visibility: "hidden",
            opacity: 0,
            zIndex: 12,
            pointerEvents: pcYtInteract ? "auto" : "none",
            overflow: "hidden",
            borderRadius: 4,
            backgroundColor: "#000",
            boxShadow: "0 0 28px rgba(56,189,248,0.28)",
          }}
        >
          {activePcYoutubeId && (
            <iframe
              ref={pcYoutubeIframeRef}
              key={activePcYoutubeId}
              src={`https://www.youtube.com/embed/${activePcYoutubeId}?autoplay=1&enablejsapi=1&rel=0&modestbranding=1&playsinline=1`}
              title={room.pcYoutubeTitle || "YouTube no PC Gamer"}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              className="h-full w-full border-0"
              onLoad={() => {
                try {
                  pcYoutubeIframeRef.current?.contentWindow?.postMessage(
                    JSON.stringify({ event: "listening", id: "pc-yt" }),
                    "*",
                  );
                } catch {
                  // ignora
                }
                window.setTimeout(() => {
                  sendYouTubeCommand("setVolume", [room.pcYoutubeVolume ?? 65]);
                  if (pcYtMuted) sendYouTubeCommand("mute");
                  const target = pcYtSyncTargetRef.current;
                  if (readOnly && target && target.videoId === activePcYoutubeId) {
                    const elapsed = target.playing
                      ? Math.max(0, (Date.now() - target.updatedAt) / 1000)
                      : 0;
                    const desired = Math.max(0, target.currentTime + elapsed);
                    if (desired > 1) {
                      sendYouTubeCommand("seekTo", [Math.floor(desired), true]);
                    }
                    sendYouTubeCommand(target.playing ? "playVideo" : "pauseVideo");
                  } else if (!room.pcYoutubePlaying) {
                    sendYouTubeCommand("pauseVideo");
                  }
                }, 450);
              }}
            />
          )}
        </div>

        {/* CONTROLE FLUTUANTE DO YOUTUBE NO PC GAMER (Play/Pause, Volume, Mudo e Interagir na tela!) */}
        {activePcYoutubeId && !inspectingItem && !inspectingFigure && !readingBook && (
          <div className="absolute right-3 bottom-3 z-25 flex flex-wrap items-center gap-1.5 rounded-2xl bg-[#110e1a]/92 px-3 py-2 text-[11px] text-white shadow-2xl ring-1 ring-rose-500/45 backdrop-blur-md">
            <Youtube size={15} className="shrink-0 text-rose-500" />
            <span className="max-w-[130px] truncate font-extrabold text-white/90">
              {room.pcYoutubeTitle || "YouTube PC"}
            </span>
            <button
              type="button"
              title={room.pcYoutubePlaying ? "Pausar vídeo" : "Tocar vídeo"}
              onClick={() => {
                const nextPlay = !room.pcYoutubePlaying;
                const liveSec = getLivePcYoutubeTime();
                pcYtClockRef.current = {
                  videoId: activePcYoutubeId,
                  currentTime: liveSec,
                  updatedAt: Date.now(),
                  playing: nextPlay,
                };
                sendYouTubeCommand(nextPlay ? "playVideo" : "pauseVideo");
                setRoom((prev) => ({ ...prev, pcYoutubePlaying: nextPlay }));
                if (!readOnly) {
                  mpRef.current?.broadcastRoomMedia({
                    pcYoutube: {
                      url: room.pcYoutubeUrl ?? null,
                      title: room.pcYoutubeTitle ?? null,
                      playing: nextPlay,
                      volume: room.pcYoutubeVolume ?? 65,
                      currentTime: liveSec,
                      updatedAt: Date.now(),
                    },
                  });
                }
              }}
              className="rounded-full bg-rose-500 p-1.5 text-white hover:bg-rose-400"
            >
              {room.pcYoutubePlaying ? <Pause size={12} /> : <Play size={12} />}
            </button>
            <button
              type="button"
              title={pcYtMuted ? "Ativar som" : "Silenciar"}
              onClick={() => {
                const nextMuted = !pcYtMuted;
                setPcYtMuted(nextMuted);
                sendYouTubeCommand(nextMuted ? "mute" : "unMute");
              }}
              className="rounded-full bg-white/10 p-1.5 text-white/85 hover:bg-white/20"
            >
              {pcYtMuted ? <VolumeX size={12} /> : <Volume2 size={12} />}
            </button>
            <input
              type="range"
              min={0}
              max={100}
              value={pcYtMuted ? 0 : (room.pcYoutubeVolume ?? 65)}
              onChange={(e) => {
                const v = Number(e.target.value);
                setPcYtMuted(v === 0);
                sendYouTubeCommand(v === 0 ? "mute" : "unMute");
                sendYouTubeCommand("setVolume", [v]);
                setRoom((prev) => ({ ...prev, pcYoutubeVolume: v }));
              }}
              title="Volume do PC"
              className="h-1.5 w-16 cursor-pointer accent-rose-500"
            />
            <button
              type="button"
              title="Ativar/desativar cliques diretos dentro da tela do YouTube"
              onClick={() => setPcYtInteract((v) => !v)}
              className={`rounded-full px-2 py-1 text-[10px] font-extrabold ${
                pcYtInteract
                  ? "bg-emerald-400 text-[#0c1a12]"
                  : "bg-white/10 text-white/80 hover:bg-white/20"
              }`}
            >
              {pcYtInteract ? "🖱 Tela ativa" : "🖱 Interagir"}
            </button>
            {!readOnly && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setPcYtInput(room.pcYoutubeUrl ?? "");
                    setPcYtTitleInput(room.pcYoutubeTitle ?? "");
                    setPcTab("youtube");
                    setPcDialogOpen(true);
                  }}
                  className="rounded-full bg-white/10 px-2 py-1 text-[10px] font-bold text-white/85 hover:bg-white/20"
                >
                  Trocar
                </button>
                <button
                  type="button"
                  title="Desligar YouTube do monitor"
                  onClick={handleStopPcYoutube}
                  className="rounded-full bg-white/10 p-1 text-white/70 hover:bg-rose-500/35 hover:text-white"
                >
                  <X size={12} />
                </button>
              </>
            )}
          </div>
        )}

        {/* DOCK PERSISTENTE DO CELULAR DO CRIADO-MUDO (Spotify / Deezer / YouTube Music sincronizado pra todos!) */}
        {room.bedsideMusic && activeBedsideEmbed && (
          <div
            className={`absolute left-3 z-25 overflow-hidden rounded-2xl bg-[#110e1a]/94 text-white shadow-2xl ring-1 backdrop-blur-md transition-all ${
              isTouchMobile ? "bottom-48" : "bottom-14"
            } ${
              room.bedsideMusic.provider === "spotify"
                ? "ring-[#1db954]/55"
                : room.bedsideMusic.provider === "ytmusic"
                  ? "ring-rose-500/60"
                  : "ring-purple-400/55"
            } ${phoneDockExpanded ? "w-[320px] max-w-[88vw]" : "w-auto"}`}
          >
            <div className="flex items-center justify-between gap-2 px-3 py-2 text-[11px]">
              <button
                type="button"
                onClick={() => setPhoneDockExpanded((v) => !v)}
                className="flex min-w-0 items-center gap-1.5 text-left"
              >
                <Smartphone
                  size={13}
                  className={
                    room.bedsideMusic.provider === "spotify"
                      ? "shrink-0 text-[#1db954]"
                      : room.bedsideMusic.provider === "ytmusic"
                        ? "shrink-0 text-rose-500"
                        : "shrink-0 text-purple-400"
                  }
                />
                <span className="truncate font-extrabold">
                  {room.bedsideMusic.provider === "spotify"
                    ? "Spotify"
                    : room.bedsideMusic.provider === "ytmusic"
                      ? "YT Music"
                      : "Deezer"}{" "}
                  · {room.bedsideMusic.title || "Celular do quarto"}
                </span>
              </button>
              <div className="flex shrink-0 items-center gap-1">
                {room.bedsideMusic.provider === "ytmusic" && (
                  <>
                    <button
                      type="button"
                      title={room.bedsideMusic.playing ? "Pausar" : "Tocar"}
                      onClick={() => {
                        const bm = room.bedsideMusic;
                        if (!bm) return;
                        const nextPlay = !bm.playing;
                        const liveSec = getLivePhoneYtTime();
                        phoneYtClockRef.current = {
                          url: bm.url,
                          currentTime: liveSec,
                          updatedAt: Date.now(),
                          playing: nextPlay,
                        };
                        sendPhoneYtCommand(nextPlay ? "playVideo" : "pauseVideo");
                        const nextMusic: BedsideMusicState = {
                          ...bm,
                          playing: nextPlay,
                          currentTime: liveSec,
                          updatedAt: Date.now(),
                        };
                        setRoom((prev) => ({ ...prev, bedsideMusic: nextMusic }));
                        if (!readOnly) {
                          mpRef.current?.broadcastRoomMedia({ bedsideMusic: nextMusic });
                        }
                      }}
                      className="rounded-full bg-rose-500 p-1 text-white hover:bg-rose-400"
                    >
                      {room.bedsideMusic.playing ? <Pause size={11} /> : <Play size={11} />}
                    </button>
                    <button
                      type="button"
                      title={phoneYtMuted ? "Ativar som" : "Silenciar"}
                      onClick={() => {
                        const nm = !phoneYtMuted;
                        setPhoneYtMuted(nm);
                        sendPhoneYtCommand(nm ? "mute" : "unMute");
                      }}
                      className="rounded-full bg-white/10 p-1 text-white/85 hover:bg-white/20"
                    >
                      {phoneYtMuted ? <VolumeX size={11} /> : <Volume2 size={11} />}
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={() => setPhoneDockExpanded((v) => !v)}
                  className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-bold text-white/85 hover:bg-white/20"
                >
                  {phoneDockExpanded ? "Minimizar" : "Abrir player"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPhoneProviderTab(room.bedsideMusic?.provider ?? "ytmusic");
                    setPhoneLinkInput(room.bedsideMusic?.url ?? "");
                    setPhoneTitleInput(room.bedsideMusic?.title ?? "");
                    setPhoneDialogOpen(true);
                  }}
                  className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-bold text-white/85 hover:bg-white/20"
                >
                  📱
                </button>
                {!readOnly && (
                  <button
                    type="button"
                    title="Desligar música do celular"
                    onClick={handleStopBedsideMusic}
                    className="rounded-full bg-white/10 p-1 text-white/70 hover:bg-rose-500/35 hover:text-white"
                  >
                    <X size={11} />
                  </button>
                )}
              </div>
            </div>
            <div className={phoneDockExpanded ? "block px-2 pb-2" : "h-0 overflow-hidden opacity-0"}>
              <iframe
                ref={room.bedsideMusic.provider === "ytmusic" ? phoneYtIframeRef : undefined}
                key={activeBedsideEmbed.embedUrl}
                src={activeBedsideEmbed.embedUrl}
                title="Celular do Quarto - Música"
                allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                loading={room.bedsideMusic.provider === "ytmusic" ? "eager" : "lazy"}
                className="w-full rounded-xl border-0"
                style={{
                  height:
                    room.bedsideMusic.provider === "spotify"
                      ? 152
                      : room.bedsideMusic.provider === "ytmusic"
                        ? 176
                        : 168,
                }}
                onLoad={() => {
                  if (room.bedsideMusic?.provider !== "ytmusic") return;
                  try {
                    phoneYtIframeRef.current?.contentWindow?.postMessage(
                      JSON.stringify({ event: "listening", id: "phone-yt" }),
                      "*",
                    );
                  } catch {
                    // ignora
                  }
                  window.setTimeout(() => {
                    const bm = roomRef.current.bedsideMusic;
                    if (!bm || bm.provider !== "ytmusic") return;
                    sendPhoneYtCommand("setVolume", [bm.volume ?? 75]);
                    if (phoneYtMuted) sendPhoneYtCommand("mute");
                    const target = phoneYtSyncTargetRef.current;
                    if (readOnly && target && target.url === bm.url) {
                      const elapsed = target.playing
                        ? Math.max(0, (Date.now() - target.updatedAt) / 1000)
                        : 0;
                      const desired = Math.max(0, target.currentTime + elapsed);
                      if (desired > 1) {
                        sendPhoneYtCommand("seekTo", [Math.floor(desired), true]);
                      }
                      sendPhoneYtCommand(target.playing ? "playVideo" : "pauseVideo");
                    } else if (!bm.playing) {
                      sendPhoneYtCommand("pauseVideo");
                    }
                  }, 450);
                }}
              />
            </div>
          </div>
        )}

        {/* HUD topo esquerdo (+ sinal discreto de amigo online SOMENTE EM TELA CHEIA!) */}
        {!inspectingItem && !inspectingFigure && !readingBook && (
          <div className="absolute top-3 left-3 z-25 flex max-w-[68%] flex-col items-start gap-1.5">
            {isFullscreen && fsOnlineSignals.length > 0 && (
              <div className="relative">
                <button
                  type="button"
                  title="Amigo ficou online! Clique pra ver"
                  onClick={() => {
                    setFsOnlineSignalOpen((prev) => {
                      const next = !prev;
                      if (next) {
                        if (fsOnlineHideTimerRef.current) {
                          window.clearTimeout(fsOnlineHideTimerRef.current);
                        }
                        fsOnlineHideTimerRef.current = window.setTimeout(() => {
                          setFsOnlineSignalOpen(false);
                          setFsOnlineSignals([]);
                        }, 5500);
                      }
                      return next;
                    });
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/92 px-2.5 py-1 text-[10.5px] font-extrabold text-[#042111] shadow-lg ring-2 ring-emerald-200/80 backdrop-blur-sm transition hover:scale-105"
                >
                  <span className="h-2 w-2 animate-ping rounded-full bg-white" />
                  <span>
                    {fsOnlineSignals.length === 1
                      ? "1 amigo online"
                      : `${fsOnlineSignals.length} amigos online`}
                  </span>
                </button>
                {fsOnlineSignalOpen && (
                  <div className="mt-1.5 min-w-[190px] rounded-2xl bg-[#12101e]/95 p-2.5 text-xs text-white shadow-2xl ring-1 ring-emerald-400/50 backdrop-blur-md">
                    <p className="mb-1 text-[10px] font-extrabold tracking-wide text-emerald-300 uppercase">
                      Acabou de ficar online
                    </p>
                    <ul className="space-y-1">
                      {fsOnlineSignals.map((sig) => (
                        <li
                          key={sig.userId}
                          className="flex items-center gap-1.5 text-[11px] font-bold"
                        >
                          <span className="h-2 w-2 shrink-0 rounded-full bg-emerald-400" />
                          <span className="truncate">{sig.displayName}</span>
                          <span className="text-[10px] text-white/55">@{sig.username}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
            <div className="pointer-events-none flex max-w-full items-center gap-1.5 rounded-full bg-black/65 px-3 py-1.5 text-[11px] font-bold text-white/90 ring-1 ring-white/15 backdrop-blur-sm">
              <Compass size={13} className="shrink-0" style={{ color: ledSpec.color }} />
              <span className="truncate">
                {readOnly
                  ? isTouchMobile
                    ? "Modo visitante · Use as alavancas pra andar e clique nas caixinhas/figures pra ver de perto!"
                    : "Modo visitante · WASD anda · Arraste pra olhar 360° · Clique nas caixinhas, Livro 3D ou Action Figures!"
                  : isTouchMobile
                    ? "Alavanca esq. anda · Alavanca dir. gira 360° e olha · Áreas verdes são editáveis!"
                    : "WASD anda · Arraste fundo olha 360° · Passe o mouse nos locais com destaque verde pra editar"}
              </span>
            </div>
          </div>
        )}

        {/* Controles rápidos topo direito (limpo e organizado dentro do Quarto 3D + botão expansível de Amigos abaixo de Sair!) */}
        {!inspectingItem && !inspectingFigure && !readingBook && (() => {
          const acceptedFriends = friends
            .filter((f) => f.status === "accepted")
            .sort((a, b) => {
              const aOn = onlineUsers?.has(a.profile.userId) ? 1 : 0;
              const bOn = onlineUsers?.has(b.profile.userId) ? 1 : 0;
              return bOn - aOn;
            });
          const onlineCount = acceptedFriends.filter((f) => onlineUsers?.has(f.profile.userId)).length;
          return (
            <div className="absolute top-3 right-3 z-25 flex max-w-[75%] flex-col items-end gap-1.5">
              <div className="flex flex-wrap items-center justify-end gap-1.5">
                {remotePeers.length > 0 && (
                  <span className="pointer-events-none inline-flex items-center gap-1 rounded-full bg-purple-600/80 px-2.5 py-1.5 text-[11px] font-extrabold text-white ring-1 ring-purple-300/50 backdrop-blur-sm">
                    <Users size={12} /> {remotePeers.length + 1}
                  </span>
                )}
                {!readOnly && (
                  <>
                    {isUnlimited && (
                      <button
                        type="button"
                        title="Abrir painel do Criador (Metas, Moedinhas & Loja)"
                        onClick={() => setGoalsModalOpen(true)}
                        className="inline-flex items-center gap-1 rounded-full bg-amber-400/25 px-2.5 py-1.5 text-[11px] font-extrabold text-[#fde68a] ring-1 ring-amber-400/55 backdrop-blur-sm hover:bg-amber-400/35"
                      >
                        <Crown size={13} />
                        Criador
                      </button>
                    )}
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
                      onClick={() => {
                        setDrawerTab("collection");
                        setDrawerOpen(true);
                      }}
                      className="inline-flex items-center gap-1 rounded-full bg-[#ffb627] px-2.5 py-1.5 text-[11px] font-extrabold text-[#141a38] shadow"
                    >
                      <Plus size={13} /> Minha Coleção
                    </button>
                  </>
                )}
                {readOnly && onGoToMyRoom && (
                  <button
                    type="button"
                    title="Ir direto para o meu Quarto 3D sem sair da tela cheia"
                    onClick={onGoToMyRoom}
                    className="inline-flex items-center gap-1 rounded-full bg-[#ffb627] px-2.5 py-1.5 text-[11px] font-extrabold text-[#141a38] shadow hover:brightness-105"
                  >
                    <Home size={13} />
                    <span>Meu quarto</span>
                  </button>
                )}
                <button
                  type="button"
                  data-fs-exit="true"
                  title={isFullscreen ? "Sair da tela cheia (Esc)" : "Expandir Quarto 3D em tela cheia"}
                  onClick={() => void handleToggleFullscreen()}
                  className="inline-flex items-center gap-1 rounded-full bg-black/70 px-2.5 py-1.5 text-[11px] font-bold text-white ring-1 ring-white/20 backdrop-blur-sm hover:bg-black/90"
                >
                  {isFullscreen ? <Minimize2 size={13} /> : <Maximize2 size={13} />}
                  <span className="hidden sm:inline">{isFullscreen ? "Sair" : "Tela cheia"}</span>
                </button>
              </div>

              {/* Botão discreto de Amigos abaixo de Sair -> expande lista com Online/Offline e visita direta! */}
              <div className="relative flex flex-col items-end">
                <button
                  type="button"
                  title="Ver seus amigos (online/offline) e entrar no quarto deles!"
                  onClick={() => setFriendsDrawerOpen((v) => !v)}
                  className={`relative inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-[11px] font-extrabold shadow-lg ring-1 backdrop-blur-sm transition ${
                    friendsDrawerOpen
                      ? "bg-sky-400 text-[#061524] ring-sky-200"
                      : "bg-black/70 text-white ring-white/20 hover:bg-black/90"
                  }`}
                >
                  <Users size={13} />
                  {onlineCount > 0 && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-black text-emerald-300">
                      <span className="h-2 w-2 rounded-full bg-emerald-400" />
                      {onlineCount}
                    </span>
                  )}
                </button>

                {friendsDrawerOpen && (
                  <div
                    className="mt-1.5 w-64 max-h-80 overflow-y-auto rounded-2xl bg-[#12101e]/95 p-2.5 text-xs text-white shadow-2xl ring-1 ring-sky-400/40 backdrop-blur-md"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="mb-2 flex items-center justify-between border-b border-white/10 pb-1.5">
                      <span className="font-extrabold text-sky-300">
                        👥 Amigos ({acceptedFriends.length})
                      </span>
                      <button
                        type="button"
                        onClick={() => setFriendsDrawerOpen(false)}
                        className="rounded-full p-0.5 text-white/60 hover:text-white"
                      >
                        <X size={13} />
                      </button>
                    </div>
                    {acceptedFriends.length === 0 ? (
                      <p className="py-3 text-center text-[11px] text-white/55">
                        Nenhum amigo adicionado ainda.
                      </p>
                    ) : (
                      <ul className="space-y-1.5">
                        {acceptedFriends.map((f) => {
                          const peer = onlineUsers?.get(f.profile.userId);
                          const isOnline = Boolean(peer);
                          const inOwnRoom = peer?.status === "in_own_room";
                          const isCurrent = roomOwnerUserId === f.profile.userId;
                          return (
                            <li
                              key={f.friendshipId}
                              className="flex items-center justify-between gap-2 rounded-xl bg-white/6 px-2 py-1.5 transition hover:bg-white/12"
                            >
                              <div className="flex min-w-0 items-center gap-2">
                                <div className="relative shrink-0">
                                  <ProfileAvatar profile={f.profile} size="sm" />
                                  <span
                                    className={`absolute -right-0.5 -bottom-0.5 h-2.5 w-2.5 rounded-full ring-2 ring-[#12101e] ${
                                      isOnline ? "bg-emerald-400" : "bg-slate-500"
                                    }`}
                                  />
                                </div>
                                <div className="min-w-0">
                                  <p className="truncate text-[11px] font-extrabold text-white">
                                    {f.profile.displayName || f.profile.username}
                                  </p>
                                  <p className="truncate text-[10px] text-white/60">
                                    {inOwnRoom
                                      ? "🔔 No quarto dele"
                                      : isOnline
                                        ? "🟢 Online"
                                        : "⚫ Offline"}
                                  </p>
                                </div>
                              </div>
                              {isCurrent ? (
                                <span className="shrink-0 rounded-full bg-emerald-500/20 px-2 py-0.5 text-[9.5px] font-bold text-emerald-200">
                                  Aqui
                                </span>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setFriendsDrawerOpen(false);
                                    onVisitFriendRoom?.(f.profile);
                                  }}
                                  className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-extrabold transition ${
                                    inOwnRoom
                                      ? "bg-[#ffb627] text-[#141a38] hover:brightness-110"
                                      : "bg-sky-400/25 text-sky-200 ring-1 ring-sky-400/45 hover:bg-sky-400/40"
                                  }`}
                                >
                                  {inOwnRoom ? "Campainha" : "Entrar"}
                                </button>
                              )}
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </div>
                )}
              </div>
            </div>
          );
        })()}

        {/* Call 3D e Chat no canto inferior esquerdo! */}
        {!inspectingItem && !inspectingFigure && !readingBook && (
          <div
            className={`absolute left-3 z-25 flex items-center gap-1.5 ${
              isTouchMobile ? "bottom-36" : "bottom-3"
            }`}
          >
            <button
              type="button"
              title={
                voiceInCall
                  ? "Controles da Call por Proximidade 3D"
                  : "Entrar na Call de Voz por Proximidade 3D com seus amigos!"
              }
              onClick={() => {
                if (!voiceInCall) {
                  void handleToggleVoiceCall();
                } else {
                  setVoicePanelOpen((v) => !v);
                }
              }}
              className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-[11px] font-extrabold shadow-lg ring-1 backdrop-blur-sm ${
                voiceInCall
                  ? "bg-emerald-500/90 text-[#052013] ring-emerald-200/70"
                  : "bg-black/75 text-emerald-300 ring-emerald-400/45 hover:bg-emerald-500/20"
              }`}
            >
              {voiceInCall && voiceMuted ? <MicOff size={13} /> : <Mic size={13} />}
              <span>{voiceInCall ? `Call 3D (${voicePeers.length + 1})` : "Call 3D"}</span>
            </button>
            <button
              type="button"
              title="Abrir Chat do Quarto 3D (aparece balãozinho em cima da cabeça!)"
              onClick={() => {
                setChatOpen((v) => !v);
                setChatUnread(0);
              }}
              className="relative inline-flex items-center gap-1 rounded-full bg-indigo-500/85 px-3 py-1.5 text-[11px] font-extrabold text-white shadow-lg ring-1 ring-indigo-300/50 backdrop-blur-sm hover:bg-indigo-500"
            >
              <MessageCircle size={13} />
              <span>Chat</span>
              {chatUnread > 0 && (
                <span className="rounded-full bg-rose-500 px-1.5 py-0.5 text-[9px] leading-none font-black text-white">
                  {chatUnread}
                </span>
              )}
            </button>
          </div>
        )}

        {/* Painel do Interruptor 3D de Luz (100% independente para Quarto, Corredor ou Sala de Cinema!) */}
        {!readOnly && lightSwitchOpen && !inspectingItem && (() => {
          const zTitle =
            lightSwitchZone === "corridor"
              ? "Interruptor do Corredor"
              : lightSwitchZone === "cinema"
                ? "Interruptor do Quarto do Cinema"
                : "Interruptor do Quarto";
          const curBright =
            lightSwitchZone === "corridor"
              ? (room.corridorBrightness ?? 70)
              : lightSwitchZone === "cinema"
                ? (room.cinemaBrightness ?? 60)
                : room.roomBrightness;
          const curColor =
            lightSwitchZone === "corridor"
              ? (room.corridorLightColor || "#ffcf88")
              : lightSwitchZone === "cinema"
                ? (room.cinemaLightColor || "#ffe1b5")
                : (room.roomLightColor || "#fff4e0");
          const setZoneLight = (patch: { bright?: number; color?: string }) => {
            setRoom((r) => {
              if (lightSwitchZone === "corridor") {
                return {
                  ...r,
                  corridorBrightness: patch.bright ?? r.corridorBrightness ?? 70,
                  corridorLightColor: patch.color ?? r.corridorLightColor ?? "#ffcf88",
                };
              }
              if (lightSwitchZone === "cinema") {
                return {
                  ...r,
                  cinemaBrightness: patch.bright ?? r.cinemaBrightness ?? 60,
                  cinemaLightColor: patch.color ?? r.cinemaLightColor ?? "#ffe1b5",
                };
              }
              return {
                ...r,
                roomBrightness: patch.bright ?? r.roomBrightness,
                roomLightColor: patch.color ?? r.roomLightColor ?? "#fff4e0",
              };
            });
          };
          return (
            <div
              className="absolute top-14 right-3 z-35 w-72 space-y-3 rounded-2xl bg-[#120c09]/95 p-4 text-xs text-white shadow-2xl ring-1 ring-amber-400/35 backdrop-blur-md"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 font-extrabold text-[#fde68a]">
                  <Sun size={14} /> {zTitle}
                </span>
                <button
                  type="button"
                  onClick={() => setLightSwitchOpen(false)}
                  className="rounded-full p-1 text-white/60 hover:text-white"
                >
                  <X size={14} />
                </button>
              </div>

              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold text-white/75">
                  {lightSwitchZone === "corridor"
                    ? "Luz do corredor"
                    : lightSwitchZone === "cinema"
                      ? "Luz do cinema"
                      : "Luz do quarto"}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    if (curBright > 0) {
                      setLastOnBrightness(Math.max(25, curBright));
                      setZoneLight({ bright: 0 });
                    } else {
                      setZoneLight({ bright: lastOnBrightness || 65 });
                    }
                  }}
                  className={`rounded-full px-3 py-1 text-[11px] font-extrabold transition ${
                    curBright > 0
                      ? "bg-[#ffb627] text-[#141a38]"
                      : "bg-white/12 text-white/75 hover:bg-white/20"
                  }`}
                >
                  {curBright > 0 ? "Ligada" : "Desligada"}
                </button>
              </div>

              <label className="block space-y-1">
                <div className="flex justify-between text-[11px] text-white/75">
                  <span>Intensidade da luz</span>
                  <span className="font-extrabold text-[#ffd166]">{curBright}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={curBright}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    if (val > 0) setLastOnBrightness(val);
                    setZoneLight({ bright: val });
                  }}
                  className="w-full cursor-pointer accent-[#ffb627]"
                />
              </label>

              <div className="space-y-1.5 border-t border-white/10 pt-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-white/75">Cor da iluminação</span>
                  <label className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-bold text-white/80 hover:bg-white/20">
                    <span>Livre</span>
                    <input
                      type="color"
                      value={curColor}
                      onChange={(e) =>
                        setZoneLight({
                          color: e.target.value,
                          bright: curBright === 0 ? lastOnBrightness || 65 : curBright,
                        })
                      }
                      className="h-3.5 w-3.5 cursor-pointer border-0 bg-transparent p-0"
                    />
                  </label>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {ROOM_LIGHT_COLORS.map((sw) => {
                    const active = curColor.toLowerCase() === sw.color.toLowerCase();
                    return (
                      <button
                        key={sw.color}
                        type="button"
                        title={sw.label}
                        onClick={() =>
                          setZoneLight({
                            color: sw.color,
                            bright: curBright === 0 ? lastOnBrightness || 65 : curBright,
                          })
                        }
                        className={`h-6 w-6 rounded-full ring-1 ring-white/30 transition ${
                          active ? "scale-115 ring-2 ring-white" : "opacity-80 hover:opacity-100"
                        }`}
                        style={{ backgroundColor: sw.color }}
                      />
                    );
                  })}
                </div>
              </div>
            </div>
          );
        })()}

        {/* ALERTA AO VIVO DE CAMPAINHA (amigo batendo na porta enquanto você está lá dentro!) */}
        {!readOnly && doorbellQueue.length > 0 && (
          <div className="absolute top-14 right-3 left-3 z-45 mx-auto flex max-w-lg flex-wrap items-center justify-between gap-2.5 rounded-2xl bg-[#191229]/95 px-4 py-3 text-white shadow-2xl ring-2 ring-[#ffb627] backdrop-blur-md">
            <div className="flex min-w-0 items-center gap-2.5">
              <Bell size={18} className="shrink-0 animate-bounce text-[#ffb627]" />
              <ProfileAvatar
                profile={{
                  displayName: doorbellQueue[0]!.displayName,
                  username: doorbellQueue[0]!.username,
                  avatarUrl: doorbellQueue[0]!.avatarUrl,
                  avatarColor: doorbellQueue[0]!.avatarColor,
                }}
                size="sm"
              />
              <div className="min-w-0">
                <p className="truncate text-xs font-extrabold text-[#fde68a]">
                  🔔 {doorbellQueue[0]!.displayName} (@{doorbellQueue[0]!.username}) tocou a campainha!
                </p>
                <p className="text-[11px] text-white/75">
                  Quer abrir a porta pro seu amigo entrar no quarto?
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => handleAnswerDoorbell(doorbellQueue[0]!, true)}
                className="inline-flex items-center gap-1 rounded-full bg-emerald-400 px-3.5 py-1.5 text-xs font-extrabold text-[#0b1f14] shadow"
              >
                <DoorOpen size={13} /> Abrir porta
              </button>
              <button
                type="button"
                onClick={() => handleAnswerDoorbell(doorbellQueue[0]!, false)}
                className="rounded-full bg-white/12 px-3 py-1.5 text-xs font-bold text-white/80 hover:bg-white/20"
              >
                Agora não
              </button>
            </div>
          </div>
        )}

        {/* MENU CIRCULAR DE 4 BOTÕES AO CLICAR NA PAREDE: Quadro · Papel de parede · Construção · Adesivo */}
        {!readOnly && wallRadialMenu && !inspectingItem && !inspectingFigure && !readingBook && (() => {
          const rectW = viewportRef.current?.clientWidth || 900;
          const rectH = viewportRef.current?.clientHeight || 600;
          const cx = Math.max(115, Math.min(rectW - 115, wallRadialMenu.screenX));
          const cy = Math.max(115, Math.min(rectH - 115, wallRadialMenu.screenY));
          return (
            <div
              className="absolute inset-0 z-35"
              onClick={() => setWallRadialMenu(null)}
            >
              <div
                className="absolute -translate-x-1/2 -translate-y-1/2"
                style={{ left: cx, top: cy }}
                onClick={(e) => e.stopPropagation()}
              >
                {/* Aro circular translúcido (4 direções) */}
                <div className="relative h-52 w-52 rounded-full bg-[#12101e]/78 shadow-2xl ring-2 ring-white/20 backdrop-blur-md">
                  {/* Botão central de fechar */}
                  <button
                    type="button"
                    title="Fechar"
                    onClick={() => setWallRadialMenu(null)}
                    className="absolute top-1/2 left-1/2 flex h-9 w-9 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white/12 text-white/80 ring-1 ring-white/25 transition hover:bg-white/25 hover:text-white"
                  >
                    <X size={15} />
                  </button>

                  {/* 1. QUADRO / PÔSTER (topo) -> ativa quadro flutuante na parede primeiro! */}
                  <button
                    type="button"
                    title="Escolher onde colocar o Quadro / Pôster na parede"
                    onClick={() => {
                      setWallRadialMenu(null);
                      setPlacingPosterMode(true);
                      setRoomToast("🖼️ Aponte pra qualquer parede e clique onde deseja colocar o quadro!");
                    }}
                    className="absolute top-2 left-1/2 flex h-15 w-15 -translate-x-1/2 flex-col items-center justify-center gap-0.5 rounded-full bg-emerald-500/92 text-[#071a11] shadow-lg ring-2 ring-emerald-200/80 transition hover:scale-108 hover:bg-emerald-400"
                  >
                    <Frame size={18} />
                    <span className="text-[9px] font-black leading-none">Quadro</span>
                  </button>

                  {/* 2. PAPEL DE PAREDE (direita) -> ícone de rolo / papel de parede */}
                  <button
                    type="button"
                    title="Trocar papel de parede ou cor (só nesta parede ou em todas)"
                    onClick={() => {
                      const targetWall = wallRadialMenu.wall;
                      setWallRadialMenu(null);
                      setWallStyleTargetWall(targetWall);
                      setWallStyleScope(targetWall === "door" ? "all" : "single");
                      setWallPanelTarget("walls");
                      setWallStyleOpen(true);
                    }}
                    className="absolute top-1/2 right-2 flex h-15 w-15 -translate-y-1/2 flex-col items-center justify-center gap-0.5 rounded-full bg-sky-500/92 px-1 text-center text-[#061321] shadow-lg ring-2 ring-sky-200/80 transition hover:scale-108 hover:bg-sky-400"
                  >
                    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                      <rect x="4" y="3" width="14" height="6" rx="2" />
                      <path d="M18 6h2a1 1 0 0 1 1 1v4a1 1 0 0 1-1 1h-8v3" />
                      <rect x="10" y="15" width="4" height="6" rx="1" />
                    </svg>
                    <span className="text-[8px] font-black leading-[1.05]">Papel de parede</span>
                  </button>

                  {/* 3. CONSTRUÇÃO (baixo) -> no teto, por enquanto não faz nada (opções futuras!); nas paredes abre Construção! */}
                  <button
                    type="button"
                    title={
                      wallRadialMenu.wall.startsWith("ceiling-")
                        ? "Construção no teto (em breve!)"
                        : "Construção: Prateleira avulsa, Nova Estante Livre e Móveis"
                    }
                    onClick={() => {
                      const hit = wallRadialMenu;
                      if (hit.wall.startsWith("ceiling-")) {
                        // Por enquanto não faz nada no teto (reservado para futuras opções de teto!)
                        return;
                      }
                      setWallRadialMenu(null);
                      setConstructionOpen({ wall: hit.wall, u: hit.u, y: hit.y });
                    }}
                    className="absolute bottom-2 left-1/2 flex h-15 w-15 -translate-x-1/2 flex-col items-center justify-center gap-0.5 rounded-full bg-amber-400/95 text-[#1a1204] shadow-lg ring-2 ring-amber-200/85 transition hover:scale-108 hover:bg-amber-300"
                  >
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                      <rect x="3" y="4" width="18" height="16" rx="2" />
                      <line x1="3" y1="10" x2="21" y2="10" />
                      <line x1="3" y1="15" x2="21" y2="15" />
                      <line x1="9" y1="4" x2="9" y2="10" />
                      <line x1="15" y1="10" x2="15" y2="15" />
                      <line x1="9" y1="15" x2="9" y2="20" />
                    </svg>
                    <span className="text-[8.5px] font-black leading-none">Construção</span>
                  </button>

                  {/* 4. ADESIVO (esquerda) */}
                  <button
                    type="button"
                    title="Criar Adesivo e carregar na mão pra colar onde quiser!"
                    onClick={() => {
                      setWallRadialMenu(null);
                      setStickerCreatorOpen(true);
                    }}
                    className="absolute top-1/2 left-2 flex h-15 w-15 -translate-y-1/2 flex-col items-center justify-center gap-0.5 rounded-full bg-pink-500/92 text-white shadow-lg ring-2 ring-pink-200/80 transition hover:scale-108 hover:bg-pink-400"
                  >
                    <Sticker size={18} />
                    <span className="text-[9px] font-black leading-none">Adesivo</span>
                  </button>
                </div>
              </div>
            </div>
          );
        })()}

        {/* AVISO AO ESCOLHER O LUGAR DO QUADRO FLUTUANTE NA PAREDE */}
        {!readOnly && placingPosterMode && (
          <div className="absolute bottom-14 left-1/2 z-35 flex -translate-x-1/2 flex-wrap items-center gap-2 rounded-full bg-emerald-500/92 px-4 py-2 text-xs font-extrabold text-[#051c10] shadow-2xl ring-2 ring-emerald-200/85 backdrop-blur-md">
            <Frame size={15} />
            <span>
              Mova o mouse pela parede e clique onde deseja colocar o quadro / pôster!
            </span>
            <button
              type="button"
              onClick={() => setPlacingPosterMode(false)}
              className="rounded-full bg-black/25 px-2.5 py-0.5 text-[11px] font-bold text-white hover:bg-black/45"
            >
              Cancelar
            </button>
          </div>
        )}

        {/* AVISO AO POSICIONAR MÓVEL DA LOJINHA NO CHÃO */}
        {!readOnly && placingShopFurniture && (
          <div className="absolute top-14 right-3 left-3 z-35 mx-auto flex max-w-xl flex-wrap items-center justify-between gap-2 rounded-2xl bg-[#120c09]/92 px-3.5 py-2.5 text-xs text-white shadow-2xl ring-1 ring-emerald-400/55 backdrop-blur-md">
            <div>
              <p className="font-extrabold text-emerald-300">
                Posicionando móvel · Clique em qualquer ponto do chão
              </p>
              <p className="text-[11px] text-white/70">
                Use Q/E ou os botões ao lado pra girar antes de fixar no quarto!
              </p>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => controllerRef.current?.rotatePlacingShopFurniture(-Math.PI / 4)}
                className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-bold hover:bg-white/25"
              >
                <RotateCcw size={12} /> -45°
              </button>
              <button
                type="button"
                onClick={() => controllerRef.current?.rotatePlacingShopFurniture(Math.PI / 4)}
                className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-bold hover:bg-white/25"
              >
                <RotateCw size={12} /> +45°
              </button>
              <button
                type="button"
                onClick={() => setPlacingShopFurniture(null)}
                className="rounded-full bg-rose-500/25 px-2.5 py-1 text-[11px] font-bold text-rose-200 hover:bg-rose-500/40"
              >
                Cancelar
              </button>
            </div>
          </div>
        )}

        {/* MODAL DE CONSTRUÇÃO (Prateleira Avulsa, Nova Estante Livre e Móveis da Lojinha!) */}
        {!readOnly && constructionOpen && (
          <div
            className="absolute inset-0 z-40 flex items-center justify-center bg-black/55 p-3 backdrop-blur-xs"
            onClick={() => setConstructionOpen(null)}
          >
            <div
              className="max-h-[90%] w-full max-w-md space-y-3 overflow-y-auto rounded-3xl bg-[#15131f]/95 p-4 text-white shadow-2xl ring-1 ring-amber-400/50"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-[family-name:var(--font-display)] flex items-center gap-1.5 text-base font-extrabold text-amber-300">
                    <Hammer size={16} /> Construção do Quarto
                  </h3>
                  <p className="text-[11px] text-white/60">
                    Adicione prateleiras avulsas, novas estantes livres ou móveis da Lojinha!
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setConstructionOpen(null)}
                  className="rounded-full bg-white/10 p-1 text-white/75 hover:text-white"
                >
                  <X size={15} />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={constructionOpen.wall === "door"}
                  onClick={() => {
                    const hit = constructionOpen;
                    if (hit.wall === "door") return;
                    if (!isUnlimited && economySummary.wallShelvesRemaining <= 0) {
                      setConstructionOpen(null);
                      setGoalsModalOpen(true);
                      setRoomToast("Sem prateleira avulsa livre — desbloqueie na Lojinha!");
                      return;
                    }
                    const created: WallShelfItem = {
                      id: createUid("ws"),
                      wall: hit.wall,
                      u: hit.u,
                      y: Math.max(0.45, Math.min(2.35, hit.y)),
                      width: wallShelfWidth,
                      style: wallShelfStyle,
                      lit: true,
                    };
                    setRoom((prev) => {
                      const econ = normalizeRoomEconomy(prev.economy);
                      return {
                        ...prev,
                        wallShelves: [...prev.wallShelves, created],
                        economy: isUnlimited
                          ? econ
                          : { ...econ, wallShelvesUsed: econ.wallShelvesUsed + 1 },
                      };
                    });
                    setConstructionOpen(null);
                    setRoomToast("Prateleira avulsa instalada na parede com LED em cima!");
                  }}
                  className="flex flex-col items-start gap-1 rounded-2xl bg-amber-400/15 p-3 text-left ring-1 ring-amber-400/45 transition hover:bg-amber-400/25 disabled:opacity-45"
                >
                  <span className="text-xs font-extrabold text-amber-200">
                    📐 + Prateleira Avulsa
                  </span>
                  <span className="text-[10.5px] text-white/65">
                    Coloca direto neste ponto da parede com LED superior.
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setConstructionOpen(null);
                    handleStartNewBookcasePlacement(newBcStyle, newBcWidth, newBcShelves);
                  }}
                  className="flex flex-col items-start gap-1 rounded-2xl bg-emerald-400/15 p-3 text-left ring-1 ring-emerald-400/45 transition hover:bg-emerald-400/25"
                >
                  <span className="text-xs font-extrabold text-emerald-200">
                    📚 + Estante Livre
                  </span>
                  <span className="text-[10.5px] text-white/65">
                    Posicione uma nova estante em qualquer ponto do chão.
                  </span>
                </button>
              </div>

              <div className="space-y-2 border-t border-white/10 pt-2.5">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-extrabold text-white/85">
                    🛋️ Móveis Extras da Lojinha
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setConstructionOpen(null);
                      setGoalsModalOpen(true);
                    }}
                    className="text-[10.5px] font-extrabold text-amber-300 underline"
                  >
                    Abrir Lojinha
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {(
                    [
                      {
                        kind: "sofa-gamer" as ShopFurnitureKind,
                        shopKey: "furnitureSofa" as ShopItemKey,
                        icon: "🛋️",
                        label: "Sofá Gamer",
                        price: ECONOMY_PRICES.furnitureSofa,
                      },
                      {
                        kind: "minifridge" as ShopFurnitureKind,
                        shopKey: "furnitureFridge" as ShopItemKey,
                        icon: "🧊",
                        label: "Frigobar LED",
                        price: ECONOMY_PRICES.furnitureFridge,
                      },
                      {
                        kind: "plant-monstera" as ShopFurnitureKind,
                        shopKey: "furniturePlant" as ShopItemKey,
                        icon: "🪴",
                        label: "Planta Monstera",
                        price: ECONOMY_PRICES.furniturePlant,
                      },
                      {
                        kind: "arcade-mini" as ShopFurnitureKind,
                        shopKey: "furnitureArcade" as ShopItemKey,
                        icon: "🕹️",
                        label: "Fliperama Arcade",
                        price: ECONOMY_PRICES.furnitureArcade,
                      },
                    ]
                  ).map((mf) => {
                    const owned =
                      isUnlimited || economySummary.unlockedShopFurniture.includes(mf.kind);
                    return (
                      <button
                        key={mf.kind}
                        type="button"
                        onClick={() => {
                          if (owned) {
                            setConstructionOpen(null);
                            setPlacingShopFurniture({ kind: mf.kind, rotY: 0 });
                            setRoomToast(`Clique no chão pra colocar ${mf.label}! Use Q/E pra girar.`);
                          } else {
                            setConstructionOpen(null);
                            handleBuyShopItem(mf.shopKey);
                          }
                        }}
                        className={`flex items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-left text-[11px] font-bold transition ${
                          owned
                            ? "bg-white/10 text-white hover:bg-emerald-500/25 hover:ring-1 hover:ring-emerald-400/50"
                            : "bg-white/5 text-white/75 ring-1 ring-white/10 hover:bg-amber-400/15"
                        }`}
                      >
                        <span className="truncate">
                          {mf.icon} {mf.label}
                        </span>
                        {owned ? (
                          <span className="shrink-0 rounded-full bg-emerald-400/25 px-1.5 py-0.5 text-[9.5px] font-extrabold text-emerald-200">
                            Colocar
                          </span>
                        ) : (
                          <span className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-amber-400/20 px-1.5 py-0.5 text-[9.5px] font-extrabold text-amber-200">
                            <CoinIcon size={10} /> {mf.price}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* POPUP RÁPIDO PARA MÓVEL EXTRA DA LOJINHA */}
        {!readOnly && selectedShopFurnitureId && (() => {
          const item = (room.shopFurniture ?? []).find((x) => x.id === selectedShopFurnitureId);
          if (!item) return null;
          const labelMap: Record<ShopFurnitureKind, string> = {
            "sofa-gamer": "🛋️ Sofá Gamer",
            minifridge: "🧊 Frigobar LED",
            "plant-monstera": "🪴 Planta Monstera",
            "arcade-mini": "🕹️ Fliperama Arcade",
          };
          return (
            <div className="absolute right-3 bottom-4 left-3 z-40 mx-auto flex max-w-md flex-wrap items-center justify-between gap-2 rounded-2xl bg-[#15131f]/95 px-4 py-3 text-xs text-white shadow-2xl ring-1 ring-emerald-400/50">
              <div>
                <p className="font-extrabold text-emerald-300">{labelMap[item.kind]}</p>
                <p className="text-[11px] text-white/65">Móvel decorativo da Lojinha</p>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedShopFurnitureId(null);
                    setPlacingShopFurniture({ kind: item.kind, movingId: item.id, rotY: item.rotY });
                  }}
                  className="inline-flex items-center gap-1 rounded-full bg-[#ffb627] px-2.5 py-1.5 text-[11px] font-extrabold text-[#141a38]"
                >
                  <Move size={12} /> Mover
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setRoom((prev) => ({
                      ...prev,
                      shopFurniture: (prev.shopFurniture ?? []).map((x) =>
                        x.id === item.id ? { ...x, rotY: x.rotY + Math.PI / 2 } : x,
                      ),
                    }))
                  }
                  className="inline-flex items-center gap-1 rounded-full bg-white/12 px-2.5 py-1.5 text-[11px] font-bold hover:bg-white/20"
                >
                  <RotateCw size={12} /> 90°
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setRoom((prev) => ({
                      ...prev,
                      shopFurniture: (prev.shopFurniture ?? []).filter((x) => x.id !== item.id),
                    }));
                    setSelectedShopFurnitureId(null);
                    setRoomToast("Móvel guardado! Você pode recolocar quando quiser em Construção.");
                  }}
                  className="inline-flex items-center gap-1 rounded-full bg-rose-500/25 px-2.5 py-1.5 text-[11px] font-bold text-rose-200"
                >
                  <Trash2 size={12} /> Guardar
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedShopFurnitureId(null)}
                  className="rounded-full bg-white/10 p-1.5 text-white/75"
                >
                  <X size={13} />
                </button>
              </div>
            </div>
          );
        })()}

        {/* AVISO AO CARREGAR ADESIVO NOVO NA MÃO */}
        {!readOnly && pendingSticker && (
          <div className="absolute bottom-14 left-1/2 z-35 flex -translate-x-1/2 flex-wrap items-center gap-2 rounded-full bg-pink-500/92 px-4 py-2 text-xs font-extrabold text-white shadow-2xl ring-2 ring-pink-200/80 backdrop-blur-md">
            <Sticker size={15} />
            <span>
              Adesivo “{pendingSticker.label}” na mão · Clique em qualquer parede, estante, porta ou móvel pra colar!
            </span>
            <button
              type="button"
              onClick={() => {
                if (pendingStickerRelocating && pendingSticker) {
                  setRoom((prev) => ({
                    ...prev,
                    shelfStickers: [...prev.shelfStickers, pendingSticker],
                  }));
                }
                setPendingSticker(null);
                setPendingStickerRelocating(false);
              }}
              className="rounded-full bg-black/35 px-2.5 py-0.5 text-[11px] font-bold hover:bg-black/55"
            >
              Cancelar
            </button>
          </div>
        )}

        {/* PAINEL LATERAL EXCLUSIVO DE PAREDE OU EXCLUSIVO DE CHÃO (SEM FUNDO EMBAÇADO pra ver ao vivo!) */}
        {!readOnly && wallStyleOpen && (
          <div className="pointer-events-none absolute inset-0 z-40 flex items-center justify-end p-3">
            <div className="pointer-events-auto max-h-[92%] w-full max-w-sm space-y-3 overflow-y-auto rounded-3xl bg-[#15131f]/95 p-4 text-white shadow-2xl ring-1 ring-sky-400/45">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-[family-name:var(--font-display)] text-sm font-extrabold text-sky-300">
                    {wallPanelTarget === "floor" ? "🪵 Chão do Quarto" : "🧱 Paredes do Quarto"}
                  </h3>
                  <p className="text-[10.5px] text-white/60">
                    {wallPanelTarget === "floor"
                      ? "Escolha um piso pronto, cor lisa ou imagem pro chão (100% livre!)."
                      : "Troque a cor lisa, papel de parede ou imagem das paredes ao vivo!"}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setWallStyleOpen(false)}
                  className="rounded-full bg-white/10 p-1 text-white/75 hover:text-white"
                >
                  <X size={15} />
                </button>
              </div>

              {wallPanelTarget === "floor" ? (
                <div className="space-y-2.5">
                  <p className="rounded-xl bg-emerald-500/12 px-2.5 py-1.5 text-[10.5px] font-bold text-emerald-200 ring-1 ring-emerald-400/35">
                    ✅ Mudar o chão do quarto é 100% grátis! Escolha um piso pronto, cor lisa ou qualquer imagem do Google!
                  </p>

                  <div className="grid grid-cols-3 gap-1">
                    <button
                      type="button"
                      onClick={() => setFloorTab("presets")}
                      className={`rounded-xl py-1.5 text-[11px] font-extrabold transition ${
                        floorTab === "presets"
                          ? "bg-amber-400 text-[#141a38]"
                          : "bg-white/10 text-white/75 hover:bg-white/15"
                      }`}
                    >
                      ✨ Pisos
                    </button>
                    <button
                      type="button"
                      onClick={() => setFloorTab("color")}
                      className={`rounded-xl py-1.5 text-[11px] font-extrabold transition ${
                        floorTab === "color"
                          ? "bg-sky-400 text-[#0c1424]"
                          : "bg-white/10 text-white/75 hover:bg-white/15"
                      }`}
                    >
                      🎨 Cor lisa
                    </button>
                    <button
                      type="button"
                      onClick={() => setFloorTab("google")}
                      className={`rounded-xl py-1.5 text-[11px] font-extrabold transition ${
                        floorTab === "google"
                          ? "bg-emerald-400 text-[#0c1a12]"
                          : "bg-white/10 text-white/75 hover:bg-white/15"
                      }`}
                    >
                      🌐 Google / Foto
                    </button>
                  </div>

                  {floorTab === "presets" && (
                    <div className="grid grid-cols-2 gap-1.5">
                      {ROOM_FLOOR_STYLES.map((fs) => {
                        const curFStyle =
                          floorEditZone === "corridor"
                            ? (room.corridorFloorStyle ?? "carpet-dark")
                            : floorEditZone === "cinema"
                              ? (room.cinemaFloorStyle ?? "carpet-dark")
                              : (room.roomFloorStyle ?? "wood-dark");
                        return (
                          <button
                            key={fs.key}
                            type="button"
                            onClick={() =>
                              setRoom((prev) => applyZoneFloorPatch(prev, { style: fs.key }))
                            }
                            className={`flex items-center gap-2 rounded-xl px-2.5 py-2 text-left text-[11px] font-bold transition ${
                              curFStyle === fs.key
                                ? "bg-white text-[#141a38] ring-2 ring-[#ffb627]"
                                : "bg-white/8 text-white/85 hover:bg-white/15"
                            }`}
                          >
                            <span
                              className="h-5 w-5 shrink-0 rounded-full ring-1 ring-white/30"
                              style={{
                                background: `linear-gradient(135deg, ${fs.swatch} 55%, ${fs.accent} 100%)`,
                              }}
                            />
                            <span className="truncate">{fs.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {floorTab === "color" && (
                    <div className="space-y-2.5">
                      <div className="grid grid-cols-6 gap-1.5">
                        {ROOM_WALL_SOLID_COLORS.map((c) => {
                          const curFStyle =
                            floorEditZone === "corridor"
                              ? room.corridorFloorStyle
                              : floorEditZone === "cinema"
                                ? room.cinemaFloorStyle
                                : room.roomFloorStyle;
                          const curFCol =
                            floorEditZone === "corridor"
                              ? (room.corridorFloorColor ?? "#2a1420")
                              : floorEditZone === "cinema"
                                ? (room.cinemaFloorColor ?? "#190d14")
                                : (room.roomFloorColor ?? "#2b1b11");
                          const active =
                            curFStyle === "solid-color" &&
                            curFCol.toLowerCase() === c.hex.toLowerCase();
                          return (
                            <button
                              key={c.hex}
                              type="button"
                              title={c.label}
                              onClick={() =>
                                setRoom((prev) =>
                                  applyZoneFloorPatch(prev, {
                                    style: "solid-color",
                                    color: c.hex,
                                  }),
                                )
                              }
                              className={`h-9 w-full rounded-xl transition ${
                                active
                                  ? "scale-105 ring-2 ring-[#ffb627] ring-offset-2 ring-offset-[#15131f]"
                                  : "ring-1 ring-white/25 hover:scale-105"
                              }`}
                              style={{ backgroundColor: c.hex }}
                            />
                          );
                        })}
                      </div>
                      <label className="flex items-center justify-between rounded-xl bg-white/8 px-3 py-2 text-xs font-bold">
                        <span className="text-white/85">Cor livre pro chão:</span>
                        <input
                          type="color"
                          value={
                            floorEditZone === "corridor"
                              ? (room.corridorFloorColor ?? "#2a1420")
                              : floorEditZone === "cinema"
                                ? (room.cinemaFloorColor ?? "#190d14")
                                : (room.roomFloorColor ?? "#2b1b11")
                          }
                          onChange={(e) =>
                            setRoom((prev) =>
                              applyZoneFloorPatch(prev, {
                                style: "solid-color",
                                color: e.target.value,
                              }),
                            )
                          }
                          className="h-7 w-10 cursor-pointer rounded border border-white/25 bg-transparent"
                        />
                      </label>
                    </div>
                  )}

                  {floorTab === "google" && (
                    <div className="space-y-2.5">
                      <div className="flex gap-1.5">
                        <input
                          type="text"
                          value={floorGoogleQuery}
                          onChange={(e) => setFloorGoogleQuery(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") void handleSearchFloorGoogle();
                          }}
                          placeholder="Ex.: madeira, mármore, galáxia, lava, gramado..."
                          className="min-w-0 flex-1 rounded-xl border border-white/15 bg-black/35 px-3 py-2 text-xs text-white outline-none focus:border-emerald-400"
                        />
                        <button
                          type="button"
                          disabled={floorGoogleSearching || floorEnhancingHd}
                          onClick={() => void handleSearchFloorGoogle()}
                          className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-emerald-400 px-3 py-2 text-xs font-extrabold text-[#0c1a12] disabled:opacity-55"
                        >
                          <Globe size={13} />
                          {floorGoogleSearching ? "..." : "Google"}
                        </button>
                      </div>

                      <div className="flex flex-wrap gap-1.5">
                        <a
                          href={`https://www.google.com/search?tbm=isch&q=${encodeURIComponent(
                            floorGoogleQuery.trim() || "textura piso madeira marmore hd",
                          )}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded-xl bg-white/10 px-2.5 py-1.5 text-[11px] font-bold text-white/90 hover:bg-white/18"
                        >
                          <ExternalLink size={12} /> Abrir Google Imagens
                        </a>
                        <button
                          type="button"
                          disabled={floorEnhancingHd}
                          onClick={() => floorPhotoRef.current?.click()}
                          className="inline-flex items-center gap-1 rounded-xl bg-amber-500/20 px-2.5 py-1.5 text-[11px] font-extrabold text-amber-200 ring-1 ring-amber-400/40 hover:bg-amber-500/30 disabled:opacity-55"
                        >
                          <ImagePlus size={12} /> Subir foto do PC/celular
                        </button>
                      </div>

                      {floorEnhancingHd && (
                        <div className="flex items-center gap-2 rounded-xl bg-purple-500/20 px-3 py-2 text-[11px] font-extrabold text-purple-200 ring-1 ring-purple-400/40">
                          <Sparkles size={14} className="animate-pulse" />
                          Aplicando imagem em HD no chão do quarto...
                        </div>
                      )}
                      {floorError && (
                        <p className="text-[11px] font-semibold text-amber-300">{floorError}</p>
                      )}

                      {floorGoogleResults.length > 0 && (
                        <div className="grid max-h-48 grid-cols-3 gap-1.5 overflow-y-auto pr-1">
                          {floorGoogleResults.map((r) => (
                            <button
                              key={r.url}
                              type="button"
                              disabled={floorEnhancingHd}
                              onClick={() => void handleApplyFloorImageHd(r.url)}
                              className="aspect-video overflow-hidden rounded-lg bg-black/40 ring-1 ring-white/15 transition hover:ring-2 hover:ring-amber-400 disabled:opacity-50"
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
                      )}

                      <div className="flex gap-1.5">
                        <input
                          type="url"
                          value={floorUrlInput}
                          onChange={(e) => setFloorUrlInput(e.target.value)}
                          placeholder="Ou cola o link de qualquer imagem..."
                          className="min-w-0 flex-1 rounded-xl border border-white/15 bg-black/35 px-2.5 py-1.5 text-[11px] text-white outline-none focus:border-amber-400"
                        />
                        <button
                          type="button"
                          disabled={floorEnhancingHd || !floorUrlInput.trim()}
                          onClick={() => void handleApplyFloorImageHd(floorUrlInput)}
                          className="rounded-xl bg-[#ffb627] px-2.5 py-1.5 text-[11px] font-extrabold text-[#141a38] disabled:opacity-50"
                        >
                          Aplicar HD
                        </button>
                      </div>
                    </div>
                  )}

                  <input
                    ref={floorPhotoRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      void handleRoomFloorPhotoUpload(e.target.files?.[0] ?? null);
                      e.target.value = "";
                    }}
                  />
                </div>
              ) : (
              <>
              {/* Escopo: Só esta parede OU Todas do quarto (não aparece em corredor, cinema ou teto!) */}
              {wallStyleTargetWall &&
                wallStyleTargetWall !== "door" &&
                !wallStyleTargetWall.startsWith("corridor-") &&
                !wallStyleTargetWall.startsWith("cinema-") &&
                !wallStyleTargetWall.startsWith("ceiling-") && (
                <div className="grid grid-cols-2 gap-1 rounded-2xl bg-black/30 p-1 ring-1 ring-white/10">
                  <button
                    type="button"
                    onClick={() => setWallStyleScope("single")}
                    className={`rounded-xl px-2 py-1.5 text-[10.5px] font-extrabold transition ${
                      wallStyleScope === "single"
                        ? "bg-sky-400 text-[#071525]"
                        : "text-white/70 hover:text-white"
                    }`}
                  >
                    🎯 Só esta parede
                  </button>
                  <button
                    type="button"
                    onClick={() => setWallStyleScope("all")}
                    className={`rounded-xl px-2 py-1.5 text-[10.5px] font-extrabold transition ${
                      wallStyleScope === "all"
                        ? "bg-amber-400 text-[#141a38]"
                        : "text-white/70 hover:text-white"
                    }`}
                  >
                    🏠 Todas do quarto
                  </button>
                </div>
              )}

              {/* 3 Abas das Paredes: Pré-prontos · Cor lisa · Google HD / Foto */}
              <div className="grid grid-cols-3 gap-1">
                <button
                  type="button"
                  onClick={() => setWallTab("presets")}
                  className={`rounded-xl py-1.5 text-[11px] font-extrabold transition ${
                    wallTab === "presets"
                      ? "bg-sky-400 text-[#0c1424]"
                      : "bg-white/10 text-white/75 hover:bg-white/15"
                  }`}
                >
                  ✨ Pré-prontos
                </button>
                <button
                  type="button"
                  onClick={() => setWallTab("color")}
                  className={`rounded-xl py-1.5 text-[11px] font-extrabold transition ${
                    wallTab === "color"
                      ? "bg-[#ffb627] text-[#141a38]"
                      : "bg-white/10 text-white/75 hover:bg-white/15"
                  }`}
                >
                  🎨 Cor lisa
                </button>
                <button
                  type="button"
                  onClick={() => setWallTab("google")}
                  className={`rounded-xl py-1.5 text-[11px] font-extrabold transition ${
                    wallTab === "google"
                      ? "bg-emerald-400 text-[#0c1a12]"
                      : "bg-white/10 text-white/75 hover:bg-white/15"
                  }`}
                >
                  🌐 Google HD
                </button>
              </div>

              {wallTab === "presets" && (
                <div className="space-y-2">
                  {!isUnlimited && (
                    <div className="flex items-center justify-between gap-2 rounded-xl bg-amber-500/12 px-2.5 py-1.5 text-[10.5px] ring-1 ring-amber-400/35">
                      <span className="font-bold text-amber-100">
                        {economySummary.wallArtRemaining > 0
                          ? `✨ Trocas livres de papel de parede: ${economySummary.wallArtRemaining}`
                          : `🔒 Troca grátis usada · Cor lisa é sempre grátis!`}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleBuyShopItem("wallArt")}
                        className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#ffb627] px-2 py-0.5 text-[10px] font-extrabold text-[#141a38]"
                      >
                        +1 (<CoinIcon size={11} /> {ECONOMY_PRICES.wallArt})
                      </button>
                    </div>
                  )}
                  <div className="grid grid-cols-2 gap-1.5">
                    {ROOM_WALL_STYLES.map((ws) => (
                      <button
                        key={ws.key}
                        type="button"
                        onClick={() => {
                          const singleWall =
                            wallStyleScope === "single" &&
                            wallStyleTargetWall &&
                            wallStyleTargetWall !== "door"
                              ? wallStyleTargetWall
                              : null;
                          const curEffective = singleWall
                            ? room.perWallStyles?.[singleWall]?.style ?? room.roomWallStyle
                            : room.roomWallStyle;
                          if (curEffective === ws.key && (!singleWall || room.perWallStyles?.[singleWall])) return;
                          if (!isUnlimited && economySummary.wallArtRemaining <= 0) {
                            setRoomToast(
                              `Troca grátis de papel de parede já foi usada! Compre +1 troca por ${ECONOMY_PRICES.wallArt} moedinhas ou use a aba Cor lisa (grátis!).`,
                            );
                            return;
                          }
                          setRoom((prev) => {
                            const econ = normalizeRoomEconomy(prev.economy);
                            const nextEcon = isUnlimited
                              ? econ
                              : { ...econ, wallArtUsed: econ.wallArtUsed + 1 };
                            if (singleWall) {
                              return {
                                ...prev,
                                perWallStyles: {
                                  ...(prev.perWallStyles ?? {}),
                                  [singleWall]: {
                                    style: ws.key,
                                    customUrl: null,
                                    color: prev.roomWallColor,
                                  },
                                },
                                economy: nextEcon,
                              };
                            }
                            return {
                              ...prev,
                              roomWallStyle: ws.key,
                              perWallStyles: clearBedroomPerWallStyles(prev.perWallStyles),
                              economy: nextEcon,
                            };
                          });
                          setRoomToast(
                            singleWall
                              ? `Papel de parede “${ws.label}” aplicado só em ${WALL_NAMES[singleWall]}!`
                              : `Papel de parede “${ws.label}” aplicado nas paredes do quarto!`,
                          );
                        }}
                        className={`flex items-center gap-2 rounded-xl px-2.5 py-2 text-left text-[11px] font-bold transition ${
                          room.roomWallStyle === ws.key
                            ? "bg-white text-[#141a38] ring-2 ring-[#ffb627]"
                            : "bg-white/8 text-white/85 hover:bg-white/15"
                        }`}
                      >
                        <span
                          className="h-5 w-5 shrink-0 rounded-full ring-1 ring-white/30"
                          style={{
                            background: `linear-gradient(135deg, ${ws.swatch} 55%, ${ws.accent} 100%)`,
                          }}
                        />
                        <span className="truncate">{ws.label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {wallTab === "color" && (
                <div className="space-y-2.5">
                  <p className="text-[11px] text-emerald-300 font-bold">
                    ✅ Cor lisa normal das paredes é 100% grátis pra sempre!
                  </p>
                  <div className="grid grid-cols-6 gap-1.5">
                    {ROOM_WALL_SOLID_COLORS.map((c) => {
                      const active =
                        room.roomWallStyle === "solid-color" &&
                        (room.roomWallColor ?? "").toLowerCase() === c.hex.toLowerCase();
                      return (
                        <button
                          key={c.hex}
                          type="button"
                          title={c.label}
                          onClick={() => {
                            const singleWall =
                              wallStyleScope === "single" &&
                              wallStyleTargetWall &&
                              wallStyleTargetWall !== "door"
                                ? wallStyleTargetWall
                                : null;
                            setRoom((prev) =>
                              singleWall
                                ? {
                                    ...prev,
                                    perWallStyles: {
                                      ...(prev.perWallStyles ?? {}),
                                      [singleWall]: {
                                        style: "solid-color",
                                        customUrl: null,
                                        color: c.hex,
                                      },
                                    },
                                  }
                                : {
                                    ...prev,
                                    roomWallStyle: "solid-color",
                                    roomWallColor: c.hex,
                                    perWallStyles: clearBedroomPerWallStyles(prev.perWallStyles),
                                  },
                            );
                          }}
                          className={`h-9 w-full rounded-xl transition ${
                            active
                              ? "scale-105 ring-2 ring-[#ffb627] ring-offset-2 ring-offset-[#15131f]"
                              : "ring-1 ring-white/25 hover:scale-105"
                          }`}
                          style={{ backgroundColor: c.hex }}
                        />
                      );
                    })}
                  </div>
                  <label className="flex items-center justify-between rounded-xl bg-white/8 px-3 py-2 text-xs font-bold">
                    <span className="text-white/85">Cor personalizada livre:</span>
                    <span className="flex items-center gap-2">
                      <span className="font-mono text-[11px] text-white/65">
                        {room.roomWallColor ?? "#1b1c26"}
                      </span>
                      <input
                        type="color"
                        value={room.roomWallColor ?? "#1b1c26"}
                        onChange={(e) => {
                          const hex = e.target.value;
                          const singleWall =
                            wallStyleScope === "single" &&
                            wallStyleTargetWall &&
                            wallStyleTargetWall !== "door"
                              ? wallStyleTargetWall
                              : null;
                          setRoom((prev) =>
                            singleWall
                              ? {
                                  ...prev,
                                  perWallStyles: {
                                    ...(prev.perWallStyles ?? {}),
                                    [singleWall]: {
                                      style: "solid-color",
                                      customUrl: null,
                                      color: hex,
                                    },
                                  },
                                }
                              : {
                                  ...prev,
                                  roomWallStyle: "solid-color",
                                  roomWallColor: hex,
                                  perWallStyles: clearBedroomPerWallStyles(prev.perWallStyles),
                                },
                          );
                        }}
                        className="h-7 w-10 cursor-pointer rounded border border-white/25 bg-transparent"
                      />
                    </span>
                  </label>
                </div>
              )}

              {wallTab === "google" && (
                <div className="space-y-2.5">
                  {!isUnlimited && (
                    <div className="flex items-center justify-between gap-2 rounded-xl bg-amber-500/12 px-2.5 py-1.5 text-[10.5px] ring-1 ring-amber-400/35">
                      <span className="inline-flex items-center gap-1 font-bold text-amber-100">
                        {economySummary.wallArtRemaining > 0 ? (
                          <>✨ Trocas livres de papel de parede HD: {economySummary.wallArtRemaining}</>
                        ) : (
                          <>
                            🔒 Sem trocas livres (Saldo: <CoinIcon size={12} /> {economySummary.coinsBalance})
                          </>
                        )}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleBuyShopItem("wallArt")}
                        className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#ffb627] px-2 py-0.5 text-[10px] font-extrabold text-[#141a38]"
                      >
                        +1 (<CoinIcon size={11} /> {ECONOMY_PRICES.wallArt})
                      </button>
                    </div>
                  )}
                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      value={wallGoogleQuery}
                      onChange={(e) => setWallGoogleQuery(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") void handleSearchWallGoogle();
                      }}
                      placeholder="Ex.: galáxia, tijolo, floresta, cyberpunk, anime..."
                      className="min-w-0 flex-1 rounded-xl border border-white/15 bg-black/35 px-3 py-2 text-xs text-white outline-none focus:border-sky-400"
                    />
                    <button
                      type="button"
                      disabled={wallGoogleSearching || wallEnhancingHd}
                      onClick={() => void handleSearchWallGoogle()}
                      className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-sky-400 px-3 py-2 text-xs font-extrabold text-[#0b1326] disabled:opacity-55"
                    >
                      <Globe size={13} />
                      {wallGoogleSearching ? "..." : "Google"}
                    </button>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    <a
                      href={`https://www.google.com/search?tbm=isch&q=${encodeURIComponent(
                        (wallGoogleQuery.trim() || "papel de parede quarto textura") + " wallpaper hd",
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-xl bg-white/10 px-2.5 py-1.5 text-[11px] font-bold text-white/90 hover:bg-white/18"
                    >
                      <ExternalLink size={12} /> Abrir Google Imagens
                    </a>
                    <button
                      type="button"
                      disabled={wallEnhancingHd}
                      onClick={() => wallPhotoRef.current?.click()}
                      className="inline-flex items-center gap-1 rounded-xl bg-sky-500/20 px-2.5 py-1.5 text-[11px] font-extrabold text-sky-200 ring-1 ring-sky-400/40 hover:bg-sky-500/30 disabled:opacity-55"
                    >
                      <ImagePlus size={12} /> Subir foto do PC/celular
                    </button>
                  </div>

                  {wallEnhancingHd && (
                    <div className="flex items-center gap-2 rounded-xl bg-purple-500/20 px-3 py-2 text-[11px] font-extrabold text-purple-200 ring-1 ring-purple-400/40">
                      <Sparkles size={14} className="animate-pulse" />
                      IA melhorando imagem para qualidade HD e aplicando nas paredes...
                    </div>
                  )}

                  {wallError && (
                    <p className="text-[11px] font-semibold text-amber-300">{wallError}</p>
                  )}

                  {wallGoogleResults.length > 0 && (
                    <div className="space-y-1">
                      <p className="text-[10.5px] font-bold text-white/65">
                        Clique em qualquer imagem (tratamento HD automático pela IA):
                      </p>
                      <div className="grid max-h-48 grid-cols-3 gap-1.5 overflow-y-auto pr-1">
                        {wallGoogleResults.map((r) => (
                          <button
                            key={r.url}
                            type="button"
                            disabled={wallEnhancingHd}
                            onClick={() => void handleApplyWallImageHd(r.url)}
                            className="aspect-video overflow-hidden rounded-lg bg-black/40 ring-1 ring-white/15 transition hover:ring-2 hover:ring-sky-400 disabled:opacity-50"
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

                  <div className="flex gap-1.5">
                    <input
                      type="url"
                      value={wallUrlInput}
                      onChange={(e) => setWallUrlInput(e.target.value)}
                      placeholder="Ou cola o link de qualquer imagem do Google..."
                      className="min-w-0 flex-1 rounded-xl border border-white/15 bg-black/35 px-2.5 py-1.5 text-[11px] text-white outline-none focus:border-emerald-400"
                    />
                    <button
                      type="button"
                      disabled={wallEnhancingHd || !wallUrlInput.trim()}
                      onClick={() => void handleApplyWallImageHd(wallUrlInput)}
                      className="rounded-xl bg-emerald-400 px-2.5 py-1.5 text-[11px] font-extrabold text-[#0c1a12] disabled:opacity-50"
                    >
                      Aplicar HD
                    </button>
                  </div>
                </div>
              )}

              <input
                ref={wallPhotoRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  void handleRoomWallPhotoUpload(e.target.files?.[0] ?? null);
                  e.target.value = "";
                }}
              />
              </>
              )}
            </div>
          </div>
        )}

        {/* MODAL DE ABRIR PRESENTE ENCONTRADO ATRÁS DA PORTA! */}
        {openingGift && (
          <div
            className="absolute inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
            onClick={() => setOpeningGift(null)}
          >
            <div
              className="w-full max-w-md space-y-4 rounded-3xl bg-gradient-to-b from-[#25152b] to-[#141320] p-5 text-center text-white shadow-2xl ring-2 ring-[#fbbf24]"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-400/20 px-3 py-1 text-xs font-extrabold text-[#fde68a] ring-1 ring-amber-400/50">
                <Gift size={14} /> Presente de {openingGift.senderProfile.displayName} (@
                {openingGift.senderProfile.username})!
              </div>

              <div className="mx-auto flex h-36 w-36 items-center justify-center rounded-2xl bg-black/45 p-2 ring-2 ring-[#fbbf24]/60">
                {openingGift.imageUrl ? (
                  <img
                    src={openingGift.imageUrl}
                    alt={openingGift.figureName}
                    className="h-full w-full object-contain"
                  />
                ) : (
                  <Sparkles size={48} className="text-[#fbbf24]" />
                )}
              </div>

              <div>
                <h3 className="font-[family-name:var(--font-display)] text-xl font-extrabold text-[#fde68a]">
                  {openingGift.figureName}
                </h3>
                {openingGift.note && (
                  <p className="mt-1.5 rounded-xl bg-white/8 px-3 py-2 text-xs italic text-white/85">
                    “{openingGift.note}”
                  </p>
                )}
              </div>

              <button
                type="button"
                onClick={() => void handleOpenGiftClaim(openingGift)}
                className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#ffb627] py-3 text-xs font-extrabold text-[#141a38] shadow-xl"
              >
                <Sparkles size={15} /> Pegar Action Figure e colocar no meu quarto!
              </button>
            </div>
          </div>
        )}

        {/* MODAL DE ABRIR PRESENTE DE ROUPA ENCONTRADO ATRÁS DA PORTA! */}
        {openingClothingGift && (
          <div
            className="absolute inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
            onClick={() => {
              if (!claimingClothingGift) setOpeningClothingGift(null);
            }}
          >
            <div
              className="w-full max-w-md space-y-4 rounded-3xl bg-gradient-to-b from-[#25152b] to-[#141320] p-5 text-center text-white shadow-2xl ring-2 ring-[#fbbf24]"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-400/20 px-3 py-1 text-xs font-extrabold text-[#fde68a] ring-1 ring-amber-400/50">
                <Gift size={14} /> Presente de {openingClothingGift.senderProfile.displayName} (@
                {openingClothingGift.senderProfile.username})!
              </div>

              <div className="mx-auto flex h-40 w-44 items-center justify-center rounded-2xl bg-black/45 p-2 ring-2 ring-[#fbbf24]/60">
                {openingClothingGift.itemKind === "shirt" ? (
                  <ShirtThumbnail
                    color={openingClothingGift.color}
                    design={openingClothingGift.design}
                    imageUrl={openingClothingGift.imageUrl}
                    size="lg"
                  />
                ) : (
                  <BottomThumbnail
                    style={openingClothingGift.itemKind === "bermuda" ? "bermuda" : "calca"}
                    color={openingClothingGift.color}
                    design={openingClothingGift.design}
                    imageUrl={openingClothingGift.imageUrl}
                    size="lg"
                  />
                )}
              </div>

              <div>
                <h3 className="font-[family-name:var(--font-display)] text-xl font-extrabold text-[#fde68a]">
                  {openingClothingGift.itemName}
                </h3>
                <p className="mt-1 text-[11px] font-semibold text-amber-200/80">
                  {openingClothingGift.itemKind === "shirt"
                    ? "👕 Camisa exclusiva de presente"
                    : openingClothingGift.itemKind === "bermuda"
                      ? "🩳 Bermuda exclusiva de presente"
                      : "👖 Calça exclusiva de presente"}{" "}
                  · Protegida contra edição (só vestir ou guardar no armário!)
                </p>
                {openingClothingGift.note && (
                  <p className="mt-2 rounded-xl bg-white/8 px-3 py-2 text-xs italic text-white/85">
                    “{openingClothingGift.note}”
                  </p>
                )}
              </div>

              <div className="flex flex-col gap-2">
                <button
                  type="button"
                  disabled={claimingClothingGift}
                  onClick={() => void handleOpenClothingGiftClaim(openingClothingGift, true)}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#ffb627] py-3 text-xs font-extrabold text-[#141a38] shadow-xl disabled:opacity-60"
                >
                  <Sparkles size={15} />{" "}
                  {claimingClothingGift ? "Guardando..." : "👕 Guardar no Armário e Vestir agora!"}
                </button>
                <button
                  type="button"
                  disabled={claimingClothingGift}
                  onClick={() => void handleOpenClothingGiftClaim(openingClothingGift, false)}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-white/12 py-2.5 text-xs font-extrabold text-white hover:bg-white/20 disabled:opacity-60"
                >
                  🧥 Só guardar no Guarda-Roupas 3D
                </button>
              </div>
            </div>
          </div>
        )}

        {/* MODAL DE EMBRULHAR ACTION FIGURE COMO PRESENTE PRA UM AMIGO! */}
        {giftWrapTarget && (
          <div
            className="absolute inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
            onClick={() => setGiftWrapTarget(null)}
          >
            <div
              className="w-full max-w-md space-y-3 rounded-3xl bg-[#181526] p-4 text-white shadow-2xl ring-1 ring-amber-400/50"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-[family-name:var(--font-display)] flex items-center gap-1.5 text-base font-extrabold text-[#fde68a]">
                    <Gift size={16} /> Embrulhar Presente pra Amigo
                  </h3>
                  <p className="text-[11px] text-white/65">
                    Vai aparecer numa caixa de presente atrás da porta do quarto dele!
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setGiftWrapTarget(null)}
                  className="rounded-full bg-white/10 p-1.5 text-white/75"
                >
                  <X size={15} />
                </button>
              </div>

              <div className="flex items-center gap-3 rounded-2xl bg-white/6 p-2.5">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-black/40 p-1">
                  {giftWrapTarget.imageUrl ? (
                    <img
                      src={giftWrapTarget.imageUrl}
                      alt={giftWrapTarget.figureName}
                      className="h-full w-full object-contain"
                    />
                  ) : (
                    <Gift size={24} className="text-[#fbbf24]" />
                  )}
                </div>
                <div className="min-w-0">
                  <p className="truncate text-xs font-extrabold">{giftWrapTarget.figureName}</p>
                  <p className="text-[11px] text-amber-200/80">Plaquinha: {giftWrapTarget.plaqueText}</p>
                </div>
              </div>

              {friends.length === 0 ? (
                <p className="rounded-xl bg-amber-500/15 px-3 py-2.5 text-xs text-amber-200">
                  Você precisa ter pelo menos 1 amigo aceito pra enviar presentes!
                </p>
              ) : (
                <>
                  <label className="block">
                    <span className="text-[11px] font-bold text-white/75">Escolher amigo:</span>
                    <select
                      value={giftRecipientId}
                      onChange={(e) => setGiftRecipientId(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-xs text-white outline-none focus:border-[#ffb627]"
                    >
                      <option value="">Selecione um amigo...</option>
                      {friends.map((f) => (
                        <option key={f.profile.userId} value={f.profile.userId} className="bg-[#181526]">
                          {f.profile.displayName} (@{f.profile.username})
                        </option>
                      ))}
                    </select>
                  </label>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <span className="text-[10.5px] font-bold text-white/70">Cor da caixa:</span>
                      <div className="mt-1 flex gap-1.5">
                        {["#dc2626", "#2563eb", "#7c3aed", "#059669", "#db2777"].map((c) => (
                          <button
                            key={c}
                            type="button"
                            onClick={() => setGiftBoxColor(c)}
                            className={`h-5 w-5 rounded-full ${giftBoxColor === c ? "scale-115 ring-2 ring-white" : "opacity-75"}`}
                            style={{ backgroundColor: c }}
                          />
                        ))}
                      </div>
                    </div>
                    <div>
                      <span className="text-[10.5px] font-bold text-white/70">Cor do laço:</span>
                      <div className="mt-1 flex gap-1.5">
                        {["#fbbf24", "#ffffff", "#38bdf8", "#f472b6", "#34d399"].map((c) => (
                          <button
                            key={c}
                            type="button"
                            onClick={() => setGiftRibbonColor(c)}
                            className={`h-5 w-5 rounded-full ${giftRibbonColor === c ? "scale-115 ring-2 ring-white" : "opacity-75"}`}
                            style={{ backgroundColor: c }}
                          />
                        ))}
                      </div>
                    </div>
                  </div>

                  <input
                    type="text"
                    maxLength={140}
                    value={giftNote}
                    onChange={(e) => setGiftNote(e.target.value)}
                    placeholder="Escreva um recadinho pro seu amigo (opcional)..."
                    className="w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-xs text-white outline-none focus:border-[#ffb627]"
                  />

                  {giftErr && <p className="text-[11px] font-semibold text-rose-300">{giftErr}</p>}

                  <button
                    type="button"
                    disabled={sendingGift}
                    onClick={() => void handleSendGiftToFriend()}
                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#ffb627] py-2.5 text-xs font-extrabold text-[#141a38] disabled:opacity-60"
                  >
                    <Gift size={14} />
                    {sendingGift ? "Embrulhando e enviando..." : "Embrulhar e enviar presente!"}
                  </button>
                </>
              )}
            </div>
          </div>
        )}

        {/* POPUP RÁPIDO PARA EDITAR/REMOVER PRATELEIRA AVULSA DE PAREDE */}
        {editingWallShelfId && (() => {
          const target = room.wallShelves.find((s) => s.id === editingWallShelfId);
          if (!target) return null;
          return (
            <div className="pointer-events-none absolute inset-0 z-40 flex items-center justify-end p-3">
              <div className="pointer-events-auto w-full max-w-xs space-y-3 rounded-3xl bg-[#15131f]/95 p-4 text-white shadow-2xl ring-1 ring-emerald-400/45">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-extrabold text-emerald-300">Prateleira Avulsa</h3>
                  <button
                    type="button"
                    onClick={() => setEditingWallShelfId(null)}
                    className="rounded-full bg-white/10 p-1 text-white/75"
                  >
                    <X size={15} />
                  </button>
                </div>

                <label className="block text-xs">
                  <span className="font-bold text-white/75">
                    Largura: {Math.round(target.width * 100)} cm
                  </span>
                  <input
                    type="range"
                    min={0.6}
                    max={1.9}
                    step={0.1}
                    value={target.width}
                    onChange={(e) => {
                      const w = Number(e.target.value);
                      setRoom((prev) => ({
                        ...prev,
                        wallShelves: prev.wallShelves.map((s) =>
                          s.id === target.id ? { ...s, width: w } : s,
                        ),
                      }));
                    }}
                    className="mt-1 h-1.5 w-full cursor-pointer accent-[#ffb627]"
                  />
                </label>

                <div className="grid grid-cols-2 gap-1.5">
                  {BOOKCASE_STYLES.map((st) => (
                    <button
                      key={st.key}
                      type="button"
                      onClick={() =>
                        setRoom((prev) => ({
                          ...prev,
                          wallShelves: prev.wallShelves.map((s) =>
                            s.id === target.id ? { ...s, style: st.key } : s,
                          ),
                        }))
                      }
                      className={`flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-[10.5px] font-bold ${
                        target.style === st.key ? "bg-white text-[#141a38]" : "bg-white/10 text-white/80"
                      }`}
                    >
                      <span className="h-3.5 w-3.5 rounded-full" style={{ backgroundColor: st.swatch }} />
                      <span className="truncate">{st.label}</span>
                    </button>
                  ))}
                </div>

                {/* Plaquinha e Divisória direto na Prateleira Avulsa! */}
                <div className="grid grid-cols-2 gap-1.5 border-t border-white/10 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingWallShelfId(null);
                      setLabelTextInput("");
                      setLabelStyleInput("gold");
                      setLabelAlign("center");
                      setShelfDialog({
                        tab: "label",
                        bookcase: 0,
                        shelf: 0,
                        wallShelfId: target.id,
                        x: 0,
                      });
                    }}
                    className="inline-flex items-center justify-center gap-1 rounded-xl bg-[#ffb627]/20 py-2 text-[11px] font-extrabold text-[#fde68a] ring-1 ring-[#ffb627]/45 hover:bg-[#ffb627]/30"
                  >
                    <Type size={12} /> + Plaquinha
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingWallShelfId(null);
                      setDividerStyleInput("wood");
                      setDividerHeightInput(0.26);
                      setShelfDialog({
                        tab: "divider",
                        bookcase: 0,
                        shelf: 0,
                        wallShelfId: target.id,
                        x: 0,
                      });
                    }}
                    className="inline-flex items-center justify-center gap-1 rounded-xl bg-emerald-500/20 py-2 text-[11px] font-extrabold text-emerald-200 ring-1 ring-emerald-400/40 hover:bg-emerald-500/30"
                  >
                    <Columns2 size={12} /> + Divisória
                  </button>
                </div>

                <div className="flex items-center justify-between pt-1">
                  <button
                    type="button"
                    onClick={() =>
                      setRoom((prev) => ({
                        ...prev,
                        wallShelves: prev.wallShelves.map((s) =>
                          s.id === target.id ? { ...s, lit: !s.lit } : s,
                        ),
                      }))
                    }
                    className="rounded-full bg-white/12 px-3 py-1.5 text-[11px] font-bold"
                  >
                    LED: {target.lit ? "Ligado" : "Desligado"}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setRoom((prev) => ({
                        ...prev,
                        wallShelves: prev.wallShelves.filter((s) => s.id !== target.id),
                        shelfLabels: prev.shelfLabels.filter((l) => l.wallShelfId !== target.id),
                        shelfDividers: prev.shelfDividers.filter((d) => d.wallShelfId !== target.id),
                      }));
                      setEditingWallShelfId(null);
                      setRoomToast("Prateleira avulsa removida.");
                    }}
                    className="inline-flex items-center gap-1 rounded-full bg-rose-500/25 px-3 py-1.5 text-[11px] font-bold text-rose-200"
                  >
                    <Trash2 size={12} /> Remover
                  </button>
                </div>
              </div>
            </div>
          );
        })()}

        {/* POPUP RÁPIDO PARA PEGAR NA MÃO OU REMOVER ADESIVO COLADO */}
        {selectedStickerId && (() => {
          const stk = room.shelfStickers.find((s) => s.id === selectedStickerId);
          if (!stk) return null;
          return (
            <div className="absolute right-3 bottom-4 left-3 z-40 mx-auto flex max-w-md flex-wrap items-center justify-between gap-2 rounded-2xl bg-[#15131f]/95 px-4 py-3 text-xs text-white shadow-2xl ring-1 ring-amber-400/50">
              <div>
                <p className="font-extrabold text-[#fde68a]">Adesivo: {stk.label}</p>
                <p className="text-[11px] text-white/65">
                  Puxe o cantinho verde pra esticar · se molda à superfície!
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setRoom((prev) => ({
                      ...prev,
                      shelfStickers: prev.shelfStickers.filter((s) => s.id !== stk.id),
                    }));
                    setSelectedStickerId(null);
                    setPendingStickerRelocating(true);
                    setPendingSticker(stk);
                    setRoomToast(`✋ Adesivo “${stk.label}” na mão! Clique em qualquer superfície pra colar.`);
                  }}
                  className="inline-flex items-center gap-1 rounded-full bg-amber-400 px-3 py-1.5 text-[11px] font-extrabold text-[#141a38] hover:bg-amber-300"
                >
                  <Hand size={12} /> Pegar na mão
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setRoom((prev) => ({
                      ...prev,
                      shelfStickers: prev.shelfStickers.filter((s) => s.id !== stk.id),
                    }));
                    setSelectedStickerId(null);
                    setRoomToast("Adesivo removido.");
                  }}
                  className="inline-flex items-center gap-1 rounded-full bg-rose-500/25 px-3 py-1.5 text-[11px] font-bold text-rose-200 hover:bg-rose-500/40"
                >
                  <Trash2 size={12} /> Deletar
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedStickerId(null)}
                  className="rounded-full bg-white/10 p-1.5 text-white/75"
                >
                  <X size={13} />
                </button>
              </div>
            </div>
          );
        })()}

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

        {/* Barra rápida ao clicar no ESPELHO 3D (se olhar vestido, trocar roupa ou mover espelho!) */}
        {mirrorBarOpen && !placingFurniture && (
          <div className="absolute right-3 bottom-4 left-3 z-35 mx-auto flex max-w-lg flex-wrap items-center justify-between gap-2 rounded-2xl bg-[#14101c]/94 px-4 py-3 text-xs text-white shadow-2xl ring-1 ring-sky-400/50 backdrop-blur-md">
            <div className="min-w-0">
              <p className="font-extrabold text-sky-300">✨ Espelho 3D em Tempo Real</p>
              <p className="text-[11px] text-white/65">
                Veja seu bonequinho (pele, cabelo e camisa) ao vivo! Gire a câmera pra ver de lado.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {!readOnly && (
                <button
                  type="button"
                  onClick={() => {
                    setMirrorBarOpen(false);
                    setWardrobeOpen(true);
                  }}
                  className="inline-flex items-center gap-1 rounded-full bg-[#ffb627] px-3 py-1.5 text-[11px] font-extrabold text-[#141a38]"
                >
                  👕 Trocar camisa
                </button>
              )}
              {!readOnly && (
                <button
                  type="button"
                  onClick={() => {
                    setMirrorBarOpen(false);
                    setPlacingFurniture({ id: "mirror", rotY: room.furniture.mirror.rotY });
                    setRoomToast("Clique em qualquer lugar livre do chão pra mover o Espelho 3D!");
                  }}
                  className="inline-flex items-center gap-1 rounded-full bg-white/12 px-2.5 py-1.5 text-[11px] font-bold hover:bg-white/20"
                >
                  <Move size={12} /> Mover espelho
                </button>
              )}
              <button
                type="button"
                onClick={() => setMirrorBarOpen(false)}
                className="rounded-full bg-white/10 p-1.5 text-white/70 hover:text-white"
              >
                <X size={14} />
              </button>
            </div>
          </div>
        )}

        {/* PAINEL FLUTUANTE DA CALL DE VOZ POR PROXIMIDADE 3D (abre acima do botão Call 3D no canto inferior esquerdo!) */}
        {voiceInCall && voicePanelOpen && !inspectingItem && !inspectingFigure && !readingBook && (
          <div
            className={`absolute left-3 z-35 w-64 space-y-2.5 rounded-2xl bg-[#101824]/94 p-3.5 text-xs text-white shadow-2xl ring-1 ring-emerald-400/55 backdrop-blur-md ${
              isTouchMobile ? "bottom-48" : "bottom-14"
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 font-extrabold text-emerald-300">
                <Mic size={14} /> Voz por Proximidade 3D
              </span>
              <button
                type="button"
                onClick={() => setVoicePanelOpen(false)}
                className="rounded-full p-1 text-white/60 hover:text-white"
              >
                <X size={13} />
              </button>
            </div>
            <p className="text-[10.5px] leading-snug text-white/65">
              A voz fica mais alta quando o bonequinho chega perto e acompanha esquerda/direita em 3D!
            </p>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  const next = !voiceMuted;
                  setVoiceMuted(next);
                  voiceRef.current?.setMicMuted(next);
                }}
                className={`inline-flex flex-1 items-center justify-center gap-1 rounded-xl py-2 text-[11px] font-extrabold ${
                  voiceMuted
                    ? "bg-rose-500/85 text-white"
                    : "bg-emerald-500 text-[#052013]"
                }`}
              >
                {voiceMuted ? <MicOff size={13} /> : <Mic size={13} />}
                {voiceMuted ? "Mutado" : "Microfone ativo"}
              </button>
              <button
                type="button"
                title="Sair da chamada"
                onClick={() => void handleToggleVoiceCall()}
                className="rounded-xl bg-rose-500/25 p-2 text-rose-200 ring-1 ring-rose-400/40 hover:bg-rose-500/40"
              >
                <PhoneOff size={14} />
              </button>
            </div>
            <label className="block space-y-1">
              <div className="flex justify-between text-[10.5px] text-white/75">
                <span>Volume da call</span>
                <span className="font-extrabold text-emerald-300">{voiceVolume}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={140}
                value={voiceVolume}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  setVoiceVolume(v);
                  voiceRef.current?.setCallVolume(v / 100);
                }}
                className="h-1.5 w-full cursor-pointer accent-emerald-400"
              />
            </label>
            <div className="space-y-1 border-t border-white/10 pt-2">
              <p className="text-[10px] font-bold text-white/55 uppercase">
                Na call agora ({voicePeers.length + 1}):
              </p>
              <div className="flex items-center justify-between rounded-lg bg-white/8 px-2 py-1 text-[11px]">
                <span className="font-bold">Você {voiceMuted ? "(mutado)" : ""}</span>
                <span className="text-[10px] text-emerald-300">● Online</span>
              </div>
              {voicePeers.map((vp) => (
                <div
                  key={vp.userId}
                  className={`flex items-center justify-between rounded-lg px-2 py-1 text-[11px] ${
                    vp.speaking ? "bg-emerald-500/20 ring-1 ring-emerald-400/50" : "bg-white/6"
                  }`}
                >
                  <span className="truncate font-bold">
                    {vp.displayName} {vp.muted ? "🔇" : vp.speaking ? "🗣️" : ""}
                  </span>
                  <span className="shrink-0 text-[10px] text-white/60">
                    {vp.distance.toFixed(1)}m
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* BARRA RÁPIDA NA SALA DE CINEMA (Poltrona sentada + Controles do Telão Gigante!) */}
        {(roomZone === "cinema" || seatedSeat) &&
          !inspectingItem &&
          !inspectingFigure &&
          !readingBook && (
            <div className="absolute bottom-3 left-1/2 z-25 flex -translate-x-1/2 flex-wrap items-center justify-center gap-1.5 rounded-2xl bg-[#160b14]/94 px-3.5 py-2 text-[11px] text-white shadow-2xl ring-1 ring-rose-400/55 backdrop-blur-md">
              {seatedSeat && (
                <>
                  <span className="font-extrabold text-amber-300">
                    💺 {seatedSeat.label}
                  </span>
                  <button
                    type="button"
                    onClick={() => controllerRef.current?.standUpFromCinemaSeat()}
                    className="rounded-full bg-white/15 px-2.5 py-1 text-[10.5px] font-bold hover:bg-white/25"
                  >
                    Levantar
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={() => setCinemaDialogOpen(true)}
                className="inline-flex items-center gap-1 rounded-full bg-rose-500 px-3 py-1 text-[10.5px] font-extrabold text-white shadow hover:bg-rose-400"
              >
                <Film size={12} /> {cinemaState.mode === "idle" ? "Escolher filme / Tela" : "Telão"}
              </button>
              <button
                type="button"
                onClick={() => setCinemaDimmed((v) => !v)}
                className="inline-flex items-center gap-1 rounded-full bg-white/12 px-2.5 py-1 text-[10.5px] font-bold text-amber-200 hover:bg-white/20"
              >
                <Lightbulb size={12} /> {cinemaDimmed ? "Acender luzes" : "Apagar luzes"}
              </button>
              {cinemaState.mode !== "idle" && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      const nextPlay = !cinemaState.playing;
                      if (cinemaState.mode === "youtube") {
                        sendCinemaYtCommand(nextPlay ? "playVideo" : "pauseVideo");
                      } else if (cinemaState.mode === "mp4" && cinemaVideoRef.current) {
                        if (nextPlay) void cinemaVideoRef.current.play().catch(() => {});
                        else cinemaVideoRef.current.pause();
                      }
                      const next = {
                        ...cinemaState,
                        playing: nextPlay,
                        currentTime: cinemaVideoRef.current?.currentTime ?? cinemaState.currentTime,
                        updatedAt: Date.now(),
                      };
                      setCinemaState(next);
                      if (!readOnly) mpRef.current?.broadcastCinemaState(next);
                    }}
                    className="rounded-full bg-white/15 p-1.5 text-white hover:bg-white/25"
                    title={cinemaState.playing ? "Pausar" : "Tocar"}
                  >
                    {cinemaState.playing ? <Pause size={12} /> : <Play size={12} />}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const nm = !cinemaMuted;
                      setCinemaMuted(nm);
                      if (cinemaState.mode === "youtube") {
                        sendCinemaYtCommand(nm ? "mute" : "unMute");
                      } else if (cinemaVideoRef.current) {
                        cinemaVideoRef.current.muted = nm;
                      }
                    }}
                    className="rounded-full bg-white/12 p-1.5 text-white/85 hover:bg-white/20"
                  >
                    {cinemaMuted ? <VolumeX size={12} /> : <Volume2 size={12} />}
                  </button>
                  {cinemaState.mode === "youtube" && (
                    <button
                      type="button"
                      onClick={() => setCinemaYtInteract((v) => !v)}
                      className={`rounded-full px-2.5 py-1 text-[10px] font-extrabold ${
                        cinemaYtInteract ? "bg-emerald-400 text-[#0c1a12]" : "bg-white/12 text-white/85"
                      }`}
                    >
                      {cinemaYtInteract ? "🖱 Telão ativo" : "🖱 Interagir"}
                    </button>
                  )}
                  {!readOnly && (
                    <button
                      type="button"
                      onClick={handleStopCinema}
                      className="rounded-full bg-white/10 p-1.5 text-white/75 hover:bg-rose-500/40 hover:text-white"
                      title="Parar filme"
                    >
                      <X size={12} />
                    </button>
                  )}
                </>
              )}
            </div>
          )}

        {/* MODAL DA SALA DE CINEMA 3D: YouTube Sincronizado · Transmitir Tela (Netflix/Crunchyroll/PC) · Vídeo MP4 */}
        {cinemaDialogOpen && (
          <div
            className="absolute inset-0 z-50 flex items-center justify-center bg-black/72 p-4 backdrop-blur-xs"
            onClick={() => setCinemaDialogOpen(false)}
          >
            <div
              className="max-h-[92%] w-full max-w-md space-y-3 overflow-y-auto rounded-3xl bg-[#180f1c] p-4 text-white shadow-2xl ring-1 ring-rose-400/45"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-[family-name:var(--font-display)] flex items-center gap-1.5 text-base font-extrabold text-rose-300">
                    <Film size={16} /> Telão do Quarto do Cinema
                  </h3>
                  <p className="text-[11px] text-white/65">
                    Assista filmes, animes e vídeos no telão gigante junto com seus amigos!
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setCinemaDialogOpen(false)}
                  className="rounded-full bg-white/10 p-1.5 text-white/70 hover:text-white"
                >
                  <X size={15} />
                </button>
              </div>

              {readOnly ? (
                <div className="space-y-2.5 rounded-2xl bg-white/6 p-3 text-xs">
                  <p className="font-bold text-rose-200">
                    {cinemaState.mode === "idle"
                      ? "Nenhuma sessão rodando no momento. Peça pro dono da sala dar o play!"
                      : `🎬 Em exibição: ${cinemaState.title || "Sessão do Cinema"}`}
                  </p>
                  <label className="flex items-center justify-between gap-2 pt-1">
                    <span className="text-[11px] text-white/75">Seu volume do Telão:</span>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={cinemaState.volume ?? 75}
                      onChange={(e) => {
                        const v = Number(e.target.value);
                        setCinemaState((p) => ({ ...p, volume: v }));
                        sendCinemaYtCommand("setVolume", [v]);
                        if (cinemaVideoRef.current) cinemaVideoRef.current.volume = v / 100;
                      }}
                      className="h-1.5 w-32 cursor-pointer accent-rose-500"
                    />
                  </label>
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-3 gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setCinemaTab("youtube");
                        setCinemaError(null);
                      }}
                      className={`rounded-xl py-2 text-[11px] font-extrabold ${
                        cinemaTab === "youtube"
                          ? "bg-rose-500 text-white"
                          : "bg-white/10 text-white/80 hover:bg-white/15"
                      }`}
                    >
                      ▶ YouTube
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setCinemaTab("screen");
                        setCinemaError(null);
                      }}
                      className={`rounded-xl py-2 text-[11px] font-extrabold ${
                        cinemaTab === "screen"
                          ? "bg-purple-500 text-white"
                          : "bg-white/10 text-white/80 hover:bg-white/15"
                      }`}
                    >
                      🖥️ Transmitir Tela
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setCinemaTab("mp4");
                        setCinemaError(null);
                      }}
                      className={`rounded-xl py-2 text-[11px] font-extrabold ${
                        cinemaTab === "mp4"
                          ? "bg-amber-400 text-[#141a38]"
                          : "bg-white/10 text-white/80 hover:bg-white/15"
                      }`}
                    >
                      🎞️ MP4 / Arquivo
                    </button>
                  </div>

                  {cinemaTab === "youtube" && (
                    <div className="space-y-2.5">
                      <input
                        type="url"
                        value={cinemaYtInput}
                        onChange={(e) => setCinemaYtInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") handlePlayCinemaYoutube();
                        }}
                        placeholder="Cola o link do filme, anime ou vídeo no YouTube..."
                        className="w-full rounded-xl border border-white/15 bg-black/45 px-3 py-2 text-xs text-white outline-none focus:border-rose-400"
                      />
                      <input
                        type="text"
                        value={cinemaTitleInput}
                        onChange={(e) => setCinemaTitleInput(e.target.value)}
                        placeholder="Nome da sessão (opcional)"
                        className="w-full rounded-xl border border-white/15 bg-black/45 px-3 py-1.5 text-xs text-white outline-none focus:border-rose-400"
                      />
                      <div className="space-y-1">
                        <p className="text-[10.5px] font-bold text-white/60">Testar agora no Telão:</p>
                        {[
                          {
                            title: "Big Buck Bunny (Curta 3D Full HD)",
                            url: "https://www.youtube.com/watch?v=aqz-KE-bpKQ",
                          },
                          {
                            title: "Lofi Cinema Night · Live 24h",
                            url: "https://www.youtube.com/watch?v=jfKfPfyJRdk",
                          },
                        ].map((it) => (
                          <button
                            key={it.url}
                            type="button"
                            onClick={() => handlePlayCinemaYoutube(it.url, it.title)}
                            className="flex w-full items-center justify-between rounded-xl bg-white/8 px-3 py-2 text-left text-xs font-bold hover:bg-rose-500/20"
                          >
                            <span className="truncate">▶ {it.title}</span>
                            <span className="text-[10px] font-extrabold text-rose-300">Exibir</span>
                          </button>
                        ))}
                      </div>
                      <button
                        type="button"
                        onClick={() => handlePlayCinemaYoutube()}
                        className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-rose-500 py-2.5 text-xs font-extrabold text-white shadow hover:bg-rose-400"
                      >
                        <Play size={14} /> Passar no Telão pra todos!
                      </button>
                    </div>
                  )}

                  {cinemaTab === "screen" && (
                    <div className="space-y-2.5 rounded-2xl bg-purple-500/12 p-3 ring-1 ring-purple-400/35">
                      <p className="text-xs font-bold text-purple-200">
                        Transmita Netflix, Crunchyroll, Prime Video, Disney+ ou qualquer filme do seu PC ao vivo no Telão 3D!
                      </p>
                      <p className="text-[11px] leading-snug text-white/70">
                        Na janela do navegador, escolha a aba do filme e marque <b>“Compartilhar áudio da guia”</b> para seus amigos sentados no cinema ouvirem junto em tempo real!
                      </p>
                      {localScreenSharing ? (
                        <button
                          type="button"
                          onClick={handleStopCinema}
                          className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-rose-500 py-2.5 text-xs font-extrabold text-white"
                        >
                          <X size={14} /> Encerrar transmissão de tela
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => void handleStartCinemaScreenShare()}
                          className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-purple-500 py-2.5 text-xs font-extrabold text-white shadow hover:bg-purple-400"
                        >
                          <ScreenShare size={14} /> Transmitir minha tela no Telão!
                        </button>
                      )}
                    </div>
                  )}

                  {cinemaTab === "mp4" && (
                    <div className="space-y-2.5">
                      <input
                        type="url"
                        value={cinemaMp4Input}
                        onChange={(e) => setCinemaMp4Input(e.target.value)}
                        placeholder="Link direto .mp4 ou .webm (sincronizado pros amigos)"
                        className="w-full rounded-xl border border-white/15 bg-black/45 px-3 py-2 text-xs text-white outline-none focus:border-amber-400"
                      />
                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => handlePlayCinemaMp4(cinemaMp4Input)}
                          className="flex-1 rounded-xl bg-amber-400 py-2 text-xs font-extrabold text-[#141a38]"
                        >
                          ▶ Rodar link no Telão
                        </button>
                        <button
                          type="button"
                          onClick={() => cinemaFileRef.current?.click()}
                          className="rounded-xl bg-white/12 px-3 py-2 text-xs font-bold text-white hover:bg-white/20"
                        >
                          📁 Arquivo do PC
                        </button>
                        <input
                          ref={cinemaFileRef}
                          type="file"
                          accept="video/*"
                          className="hidden"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) {
                              const u = URL.createObjectURL(f);
                              handlePlayCinemaMp4(u, f.name);
                            }
                            e.target.value = "";
                          }}
                        />
                      </div>
                    </div>
                  )}

                  {cinemaError && (
                    <p className="text-[11px] font-semibold text-amber-300">{cinemaError}</p>
                  )}

                  {cinemaState.mode !== "idle" && (
                    <button
                      type="button"
                      onClick={() => {
                        handleStopCinema();
                        setCinemaDialogOpen(false);
                      }}
                      className="w-full rounded-xl bg-white/8 py-2 text-xs font-bold text-white/75 hover:bg-rose-500/25"
                    >
                      Desligar Telão e acender luzes
                    </button>
                  )}
                </>
              )}
            </div>
          </div>
        )}

        {/* CHATBOX AO VIVO DO QUARTO 3D (abre acima do botão Chat no canto inferior esquerdo!) */}
        {chatOpen && !inspectingItem && !inspectingFigure && !readingBook && (
          <div
            className={`absolute left-3 z-35 flex w-80 max-w-[90vw] flex-col overflow-hidden rounded-2xl bg-[#12101e]/92 text-white shadow-2xl ring-1 ring-indigo-400/50 backdrop-blur-md ${
              isTouchMobile ? "bottom-48" : "bottom-14"
            }`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/10 px-3 py-2">
              <div className="flex items-center gap-1.5">
                <MessageCircle size={14} className="text-indigo-300" />
                <span className="text-xs font-extrabold text-indigo-200">
                  Chat do Quarto 3D
                </span>
                <span className="rounded-full bg-white/10 px-1.5 py-0.5 text-[9.5px] font-bold text-white/65">
                  {remotePeers.length + 1} online
                </span>
              </div>
              <button
                type="button"
                onClick={() => setChatOpen(false)}
                className="rounded-full bg-white/10 p-1 text-white/70 hover:text-white"
              >
                <X size={13} />
              </button>
            </div>

            <div
              ref={chatScrollRef}
              className="max-h-52 min-h-[110px] space-y-1.5 overflow-y-auto px-3 py-2 text-xs"
            >
              {chatMessages.length === 0 ? (
                <p className="py-4 text-center text-[11px] text-white/50">
                  Escreva abaixo para conversar! Sua fala também aparece num balãozinho em cima da cabeça do seu bonequinho!
                </p>
              ) : (
                chatMessages.map((m) => {
                  const isMine = m.userId === (myProfile?.userId || "me");
                  return (
                    <div
                      key={m.id}
                      className={`rounded-xl px-2.5 py-1.5 ${
                        isMine ? "bg-indigo-500/28 text-white" : "bg-white/8 text-white/95"
                      }`}
                    >
                      <span
                        className="mr-1.5 text-[10.5px] font-black"
                        style={{ color: m.avatarColor || "#7dd3fc" }}
                      >
                        {isMine ? "Você" : m.displayName} (@{m.username}):
                      </span>
                      <span className="break-words text-[11.5px]">{m.text}</span>
                    </div>
                  );
                })
              )}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSendRoomChat();
              }}
              className="flex items-center gap-1.5 border-t border-white/10 p-2"
            >
              <input
                type="text"
                value={chatInput}
                onFocus={() => setChatInputFocused(true)}
                onBlur={() => setChatInputFocused(false)}
                onChange={(e) => setChatInput(e.target.value)}
                maxLength={220}
                placeholder="Escrever mensagem pro quarto..."
                className="min-w-0 flex-1 rounded-xl border border-white/15 bg-black/40 px-2.5 py-1.5 text-xs text-white outline-none focus:border-indigo-400"
              />
              <button
                type="submit"
                disabled={!chatInput.trim()}
                className="inline-flex shrink-0 items-center justify-center rounded-xl bg-indigo-500 p-2 text-white shadow hover:bg-indigo-400 disabled:opacity-45"
                title="Enviar mensagem"
              >
                <Send size={13} />
              </button>
            </form>
          </div>
        )}

        {/* PAINEL LATERAL DO TAPETE FOFINHO 3D (SEM FUNDO EMBAÇADO pra ver mudando ao vivo!) */}
        {!readOnly && rugStyleOpen && (
          <div className="pointer-events-none absolute inset-0 z-40 flex items-center justify-end p-3">
            <div className="pointer-events-auto max-h-[92%] w-full max-w-sm space-y-3 overflow-y-auto rounded-3xl bg-[#15131f]/95 p-4 text-white shadow-2xl ring-1 ring-amber-400/45">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-[family-name:var(--font-display)] text-sm font-extrabold text-amber-300">
                    Tapete Fofinho 3D
                  </h3>
                  <p className="text-[10.5px] text-white/60">
                    Qualquer desenho ou imagem da internet mantém textura peluda fofinha!
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setRugStyleOpen(false)}
                  className="rounded-full bg-white/10 p-1 text-white/75 hover:text-white"
                >
                  <X size={15} />
                </button>
              </div>

              <div className="grid grid-cols-3 gap-1">
                <button
                  type="button"
                  onClick={() => setRugTab("presets")}
                  className={`rounded-xl py-1.5 text-[11px] font-extrabold transition ${
                    rugTab === "presets"
                      ? "bg-[#ffb627] text-[#141a38]"
                      : "bg-white/10 text-white/75 hover:bg-white/15"
                  }`}
                >
                  ✨ Estilos
                </button>
                <button
                  type="button"
                  onClick={() => setRugTab("color")}
                  className={`rounded-xl py-1.5 text-[11px] font-extrabold transition ${
                    rugTab === "color"
                      ? "bg-sky-400 text-[#0c1424]"
                      : "bg-white/10 text-white/75 hover:bg-white/15"
                  }`}
                >
                  🎨 Cor lisa
                </button>
                <button
                  type="button"
                  onClick={() => setRugTab("google")}
                  className={`rounded-xl py-1.5 text-[11px] font-extrabold transition ${
                    rugTab === "google"
                      ? "bg-emerald-400 text-[#0c1a12]"
                      : "bg-white/10 text-white/75 hover:bg-white/15"
                  }`}
                >
                  🌐 Google / Foto
                </button>
              </div>

              <p className="rounded-xl bg-emerald-500/12 px-2.5 py-1.5 text-[10.5px] font-bold text-emerald-200 ring-1 ring-emerald-400/35">
                ✅ Tapete 100% livre! Troque estilos, cores ou imagens do Google quantas vezes quiser!
              </p>

              {rugTab === "presets" && (
                <div className="grid grid-cols-2 gap-1.5">
                  {RUG_STYLES.map((rs) => (
                    <button
                      key={rs.key}
                      type="button"
                      onClick={() =>
                        setRoom((prev) => ({
                          ...prev,
                          rugStyle: rs.key,
                        }))
                      }
                      className={`flex items-center gap-2 rounded-xl px-2.5 py-2 text-left text-[11px] font-bold transition ${
                        (room.rugStyle ?? "plush-purple") === rs.key
                          ? "bg-white text-[#141a38] ring-2 ring-[#ffb627]"
                          : "bg-white/8 text-white/85 hover:bg-white/15"
                      }`}
                    >
                      <span
                        className="h-5 w-5 shrink-0 rounded-full ring-1 ring-white/30"
                        style={{
                          background: `linear-gradient(135deg, ${rs.swatch} 55%, ${rs.accent} 100%)`,
                        }}
                      />
                      <span className="truncate">{rs.label}</span>
                    </button>
                  ))}
                </div>
              )}

              {rugTab === "color" && (
                <div className="space-y-2.5">
                  <div className="grid grid-cols-6 gap-1.5">
                    {ROOM_WALL_SOLID_COLORS.map((c) => {
                      const active =
                        room.rugStyle === "solid-color" &&
                        (room.rugColor ?? "").toLowerCase() === c.hex.toLowerCase();
                      return (
                        <button
                          key={c.hex}
                          type="button"
                          title={c.label}
                          onClick={() =>
                            setRoom((prev) => ({
                              ...prev,
                              rugStyle: "solid-color",
                              rugColor: c.hex,
                            }))
                          }
                          className={`h-8 w-full rounded-xl transition ${
                            active
                              ? "scale-105 ring-2 ring-[#ffb627] ring-offset-2 ring-offset-[#15131f]"
                              : "ring-1 ring-white/25 hover:scale-105"
                          }`}
                          style={{ backgroundColor: c.hex }}
                        />
                      );
                    })}
                  </div>
                  <label className="flex items-center justify-between rounded-xl bg-white/8 px-3 py-2 text-xs font-bold">
                    <span className="text-white/85">Cor personalizada:</span>
                    <input
                      type="color"
                      value={room.rugColor ?? "#31284a"}
                      onChange={(e) =>
                        setRoom((prev) => ({
                          ...prev,
                          rugStyle: "solid-color",
                          rugColor: e.target.value,
                        }))
                      }
                      className="h-7 w-10 cursor-pointer rounded border border-white/25 bg-transparent"
                    />
                  </label>
                </div>
              )}

              {rugTab === "google" && (
                <div className="space-y-2.5">
                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      value={rugGoogleQuery}
                      onChange={(e) => setRugGoogleQuery(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") void handleSearchRugGoogle();
                      }}
                      placeholder="Ex.: pokebola, akatsuki, dragão, persa, zelda..."
                      className="min-w-0 flex-1 rounded-xl border border-white/15 bg-black/35 px-3 py-2 text-xs text-white outline-none focus:border-emerald-400"
                    />
                    <button
                      type="button"
                      disabled={rugGoogleSearching || rugApplying}
                      onClick={() => void handleSearchRugGoogle()}
                      className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-emerald-400 px-3 py-2 text-xs font-extrabold text-[#0c1a12] disabled:opacity-55"
                    >
                      <Globe size={13} />
                      {rugGoogleSearching ? "..." : "Google"}
                    </button>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    <a
                      href={`https://www.google.com/search?tbm=isch&q=${encodeURIComponent(
                        rugGoogleQuery.trim() || "wallpaper gamer arte hd",
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-xl bg-white/10 px-2.5 py-1.5 text-[11px] font-bold text-white/90 hover:bg-white/18"
                    >
                      <ExternalLink size={12} /> Abrir Google Imagens
                    </a>
                    <button
                      type="button"
                      disabled={rugApplying}
                      onClick={() => rugPhotoRef.current?.click()}
                      className="inline-flex items-center gap-1 rounded-xl bg-amber-500/20 px-2.5 py-1.5 text-[11px] font-extrabold text-amber-200 ring-1 ring-amber-400/40 hover:bg-amber-500/30"
                    >
                      <ImagePlus size={12} /> Subir foto
                    </button>
                  </div>

                  {rugApplying && (
                    <p className="rounded-xl bg-purple-500/20 px-3 py-2 text-[11px] font-extrabold text-purple-200">
                      ✨ Aplicando textura peluda fofinha de tapete...
                    </p>
                  )}
                  {rugError && <p className="text-[11px] font-semibold text-amber-300">{rugError}</p>}

                  {rugGoogleResults.length > 0 && (
                    <div className="grid max-h-44 grid-cols-3 gap-1.5 overflow-y-auto pr-1">
                      {rugGoogleResults.map((r) => (
                        <button
                          key={r.url}
                          type="button"
                          disabled={rugApplying}
                          onClick={() => void handleApplyRugImagePlush(r.url)}
                          className="aspect-video overflow-hidden rounded-lg bg-black/40 ring-1 ring-white/15 transition hover:ring-2 hover:ring-amber-400"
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
                  )}

                  <div className="flex gap-1.5">
                    <input
                      type="url"
                      value={rugUrlInput}
                      onChange={(e) => setRugUrlInput(e.target.value)}
                      placeholder="Ou cola link de qualquer imagem..."
                      className="min-w-0 flex-1 rounded-xl border border-white/15 bg-black/35 px-2.5 py-1.5 text-[11px] text-white outline-none focus:border-amber-400"
                    />
                    <button
                      type="button"
                      disabled={rugApplying || !rugUrlInput.trim()}
                      onClick={() => void handleApplyRugImagePlush(rugUrlInput)}
                      className="rounded-xl bg-[#ffb627] px-2.5 py-1.5 text-[11px] font-extrabold text-[#141a38] disabled:opacity-50"
                    >
                      Aplicar
                    </button>
                  </div>
                </div>
              )}

              <button
                type="button"
                onClick={() => {
                  setRugStyleOpen(false);
                  setPlacingFurniture({ id: "rug", rotY: room.furniture.rug.rotY });
                  setRoomToast("Clique no chão pra mover o Tapete fofinho! Use Q/E pra girar.");
                }}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-white/10 py-2 text-xs font-bold text-white/90 hover:bg-white/18"
              >
                <Move size={13} /> Mover tapete de lugar
              </button>

              <input
                ref={rugPhotoRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  void handleRugPhotoUpload(e.target.files?.[0] ?? null);
                  e.target.value = "";
                }}
              />
            </div>
          </div>
        )}

        {/* Menu rápido ao clicar num móvel do quarto (Cadeira Gamer, Mesa do PC, Cama, Criado-mudo, Tapete!) */}
        {furnitureDialog && !placingFurniture && (
          <div className="absolute right-3 bottom-4 left-3 z-35 mx-auto flex max-w-xl flex-wrap items-center justify-between gap-2 rounded-2xl bg-[#14101c]/94 px-4 py-3 text-xs text-white shadow-2xl ring-1 ring-emerald-400/50 backdrop-blur-md">
            <div className="min-w-0">
              <p className="font-extrabold text-emerald-300">
                {FURNITURE_SPECS[furnitureDialog].label}
              </p>
              <p className="text-[11px] text-white/65">
                {furnitureDialog === "rug"
                  ? "Puxe o canto verde piscando pra esticar, mude de lugar ou troque o desenho!"
                  : furnitureDialog === "desk"
                    ? "Estique a largura da mesa do PC, mude de lugar ou gire livremente!"
                    : furnitureDialog === "bed"
                      ? "Troque o desenho/cor do edredom fofinho, mude a cama de lugar ou gire!"
                      : furnitureDialog === "chair"
                        ? "Mude a cor da sua Cadeira Gamer, mova pelo quarto ou gire livremente!"
                        : "Mude de lugar pelo quarto ou gire livremente!"}
              </p>
              {furnitureDialog === "chair" && (
                <div className="mt-2 flex flex-wrap items-center gap-1.5 rounded-xl bg-white/8 px-2.5 py-2">
                  <span className="mr-1 text-[10.5px] font-bold text-amber-200">Cor da cadeira:</span>
                  {CHAIR_COLOR_PRESETS.map((cp) => (
                    <button
                      key={cp.hex}
                      type="button"
                      title={cp.label}
                      onClick={() => setRoom((prev) => ({ ...prev, chairColor: cp.hex }))}
                      className={`h-5 w-5 rounded-full border-2 transition hover:scale-110 ${
                        (room.chairColor ?? "#22498a").toLowerCase() === cp.hex.toLowerCase()
                          ? "border-white ring-2 ring-amber-300"
                          : "border-white/30"
                      }`}
                      style={{ backgroundColor: cp.hex }}
                    />
                  ))}
                  <label className="ml-1 inline-flex cursor-pointer items-center gap-1 rounded-lg bg-white/12 px-2 py-0.5 text-[10px] font-bold text-white hover:bg-white/20">
                    Livre
                    <input
                      type="color"
                      value={room.chairColor ?? "#22498a"}
                      onChange={(e) => setRoom((prev) => ({ ...prev, chairColor: e.target.value }))}
                      className="h-4 w-4 cursor-pointer border-0 bg-transparent p-0"
                    />
                  </label>
                </div>
              )}
              {furnitureDialog === "desk" && (
                <div className="mt-2 flex items-center gap-2 rounded-xl bg-white/8 px-2.5 py-1.5">
                  <span className="shrink-0 text-[10.5px] font-bold text-amber-200">
                    Esticar mesa ({Math.round((room.furniture.desk.width ?? 1.85) * 100)} cm):
                  </span>
                  <input
                    type="range"
                    min={1.45}
                    max={3.2}
                    step={0.05}
                    value={room.furniture.desk.width ?? 1.85}
                    onChange={(e) => {
                      const nextW = Number(e.target.value);
                      setRoom((prev) => ({
                        ...prev,
                        furniture: {
                          ...prev.furniture,
                          desk: { ...prev.furniture.desk, width: nextW },
                        },
                      }));
                    }}
                    className="h-1.5 w-36 cursor-pointer accent-[#ffb627]"
                  />
                </div>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {furnitureDialog === "rug" && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setFurnitureDialog(null);
                      setRugStyleOpen(true);
                    }}
                    className="inline-flex items-center gap-1 rounded-full bg-sky-400 px-3 py-1.5 text-[11px] font-extrabold text-[#0c1424]"
                  >
                    <Palette size={13} /> Mudar desenho / cor
                  </button>
                  {((room.rugScaleX ?? 1) !== 1 || (room.rugScaleZ ?? 1) !== 1) && (
                    <button
                      type="button"
                      onClick={() => setRoom((prev) => ({ ...prev, rugScaleX: 1, rugScaleZ: 1 }))}
                      className="rounded-full bg-emerald-500/20 px-2.5 py-1.5 text-[11px] font-bold text-emerald-200 hover:bg-emerald-500/30"
                    >
                      Tamanho normal
                    </button>
                  )}
                </>
              )}
              {furnitureDialog === "bed" && (
                <button
                  type="button"
                  onClick={() => {
                    setFurnitureDialog(null);
                    setBedBlanketOpen(true);
                  }}
                  className="inline-flex items-center gap-1 rounded-full bg-sky-400 px-3 py-1.5 text-[11px] font-extrabold text-[#0c1424]"
                >
                  <Palette size={13} /> Mudar desenho do edredom
                </button>
              )}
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

        {/* MODAL: EDITAR DESENHO / COR / FOTO DO EDREDOM FOFINHO DA CAMA */}
        {!readOnly && bedBlanketOpen && (
          <div
            className="absolute inset-0 z-45 flex items-center justify-center bg-black/60 p-3 backdrop-blur-xs"
            onClick={() => setBedBlanketOpen(false)}
          >
            <div
              className="max-h-[88%] w-full max-w-md space-y-3 overflow-y-auto rounded-3xl border border-amber-300/35 bg-[#131526]/98 p-4 text-white shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between border-b border-white/10 pb-2">
                <div>
                  <h3 className="font-[family-name:var(--font-display)] text-sm font-extrabold text-amber-300">
                    🛏️ Edredom Fofinho da Cama
                  </h3>
                  <p className="text-[11px] text-white/65">
                    Escolha uma estampa fofinha, cor lisa, imagem do Google ou foto do PC!
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setBedBlanketOpen(false)}
                  className="rounded-full bg-white/10 p-1 text-white/75 hover:text-white"
                >
                  <X size={15} />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2">
                {BED_BLANKET_STYLES.map((st) => {
                  const active = (room.bedBlanketStyle ?? "navy-plush") === st.key;
                  return (
                    <button
                      key={st.key}
                      type="button"
                      onClick={() => {
                        setRoom((prev) => ({
                          ...prev,
                          bedBlanketStyle: st.key as BedBlanketStyleKey,
                          bedBlanketImageUrl: null,
                        }));
                      }}
                      className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-left text-xs font-bold transition ${
                        active
                          ? "border-amber-400 bg-amber-400/20 text-amber-200"
                          : "border-white/12 bg-white/6 text-white/85 hover:bg-white/12"
                      }`}
                    >
                      <span
                        className="h-5 w-5 shrink-0 rounded-full border border-white/30"
                        style={{ backgroundColor: st.preview }}
                      />
                      <span className="truncate">{st.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Cor lisa livre pro edredom */}
              <div className="flex items-center justify-between rounded-xl bg-white/6 px-3 py-2">
                <span className="text-xs font-bold text-white/80">Cor personalizada do edredom:</span>
                <input
                  type="color"
                  value={room.bedBlanketColor ?? "#1e294a"}
                  onChange={(e) => {
                    const col = e.target.value;
                    setRoom((prev) => ({
                      ...prev,
                      bedBlanketStyle: "solid-color",
                      bedBlanketColor: col,
                      bedBlanketImageUrl: null,
                    }));
                  }}
                  className="h-7 w-10 cursor-pointer rounded border-0 bg-transparent"
                />
              </div>

              {/* Buscar desenho no Google ou subir foto do PC */}
              <div className="space-y-2 rounded-2xl bg-black/35 p-3 ring-1 ring-white/10">
                <p className="text-[11px] font-bold text-sky-200">
                  Colocar qualquer desenho / personagem / estampa no edredom:
                </p>
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    value={bedBlanketQuery}
                    onChange={(e) => setBedBlanketQuery(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") void handleSearchBedBlanketGoogle();
                    }}
                    placeholder="Ex.: Pokemon, Naruto, Star Wars, floral..."
                    className="min-w-0 flex-1 rounded-xl border border-white/15 bg-black/50 px-2.5 py-1.5 text-xs text-white outline-none focus:border-sky-400"
                  />
                  <button
                    type="button"
                    disabled={bedBlanketSearching}
                    onClick={() => void handleSearchBedBlanketGoogle()}
                    className="rounded-xl bg-sky-400 px-3 py-1.5 text-xs font-extrabold text-[#0b1326] disabled:opacity-55"
                  >
                    {bedBlanketSearching ? "..." : "Buscar"}
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <input
                    ref={bedBlanketFileRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => void handleBedBlanketPhotoUpload(e.target.files?.[0] ?? null)}
                  />
                  <button
                    type="button"
                    onClick={() => bedBlanketFileRef.current?.click()}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-white/12 px-3 py-1.5 text-xs font-bold text-white hover:bg-white/20"
                  >
                    <ImagePlus size={13} /> Subir foto do PC/celular
                  </button>
                </div>

                {bedBlanketResults.length > 0 && (
                  <div className="grid max-h-40 grid-cols-3 gap-1.5 overflow-y-auto pt-1">
                    {bedBlanketResults.map((r) => (
                      <button
                        key={r.url}
                        type="button"
                        onClick={async () => {
                          const resolved = await enhanceImageToHD(r.url, { targetMaxDim: 1200, sharpen: 0.4 });
                          setRoom((prev) => ({
                            ...prev,
                            bedBlanketStyle: "custom",
                            bedBlanketImageUrl: resolved,
                          }));
                          setRoomToast("🛏️ Desenho aplicado no edredom fofinho!");
                        }}
                        className="aspect-square overflow-hidden rounded-lg border border-white/15 bg-black/40 hover:border-amber-400"
                      >
                        <img src={r.url} alt={r.label} className="h-full w-full object-cover" />
                      </button>
                    ))}
                  </div>
                )}
              </div>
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
          !peepholeOpen &&
          !furnitureDialog &&
          !pendingFigure &&
          !shelfDialog &&
          !posterDialog &&
          !figureDialog &&
          !pcDialogOpen &&
          !phoneDialogOpen &&
          !goalsModalOpen &&
          !wrappedGiftFigureId &&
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

        {/* Tooltip flutuante seguindo o mouse ao mirar numa caixinha (bloqueado no modo Olho Mágico!) */}
        {hoverInfo && !inspectingItem && !pendingNew && !peepholeOpen && (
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
              {readOnly
                ? "· clique pra pegar na mão e abrir"
                : "· arraste pra mover · clique pra pegar"}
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
                    {isCreatorActionFigure(inspectingFigure)
                      ? "Criador de Action Figure"
                      : inspectingFigure.name}
                  </p>
                  <p className="truncate text-[11px] text-white/70">
                    {isCreatorActionFigure(inspectingFigure)
                      ? "Arrasta pra girar 360° · Clique em + Criar outro Action Figure pra fazer o personagem que quiser!"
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
                {!readOnly && (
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
                )}
                <button
                  type="button"
                  onClick={() => controllerRef.current?.resetFigureHandRotation()}
                  className="inline-flex items-center gap-1 rounded-full bg-white/12 px-3 py-2 text-xs font-bold text-white/90 ring-1 ring-white/20 hover:bg-white/20"
                >
                  <RotateCcw size={13} /> Centralizar
                </button>
                {inspectingFigure.isGift && (
                  <button
                    type="button"
                    onClick={() => controllerRef.current?.lookUnderFigureBase()}
                    className="inline-flex items-center gap-1 rounded-full bg-amber-400/20 px-3 py-2 text-xs font-extrabold text-[#fde68a] ring-1 ring-amber-400/50 hover:bg-amber-400/30"
                  >
                    <Gift size={13} /> Ver gravação embaixo
                  </button>
                )}
                {!readOnly && (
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
                        "✋ Action Figure na sua mão! Ande livremente pelo quarto, corredor ou cinema (Q/E gira) e clique onde quiser apoiar!",
                      );
                    }}
                    className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-3 py-2 text-xs font-extrabold text-emerald-200 ring-1 ring-emerald-400/40 hover:bg-emerald-500/30"
                  >
                    <Hand size={13} /> Carregar pelo quarto
                  </button>
                )}
                {!readOnly && !isCreatorActionFigure(inspectingFigure) && (
                  <button
                    type="button"
                    onClick={() => {
                      const fig = inspectingFigure;
                      if (isCreatorActionFigure(fig)) return;
                      setInspectingFigureId(null);
                      setGiftRecipientId(friends[0]?.profile.userId ?? "");
                      setGiftErr(null);
                      setGiftWrapTarget({
                        figureName: fig.name,
                        plaqueText: fig.plaqueText,
                        imageUrl: fig.imageUrl ?? null,
                        accentColor: fig.accentColor,
                        sourceFigureId: fig.id,
                      });
                    }}
                    className="inline-flex items-center gap-1 rounded-full bg-rose-500/25 px-3 py-2 text-xs font-extrabold text-rose-200 ring-1 ring-rose-400/45 hover:bg-rose-500/35"
                  >
                    <Gift size={13} /> Dar de presente
                  </button>
                )}
              </div>

              {!readOnly && (
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-2">
                {inspectingFigure.isGift ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-400/15 px-3 py-1 text-[11px] font-bold text-[#fde68a] ring-1 ring-amber-400/40">
                    <Gift size={12} /> Presente
                    {inspectingFigure.giftedBy ? ` de @${inspectingFigure.giftedBy}` : ""} · Tamanho original preservado
                  </span>
                ) : (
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
                )}

                <button
                  type="button"
                  onClick={() => {
                    if (isCreatorActionFigure(inspectingFigure)) {
                      setRoomToast(
                        "Esse action figure nao pode ser exclui-do, pois você precisa dele para fazer outros action figures",
                      );
                      return;
                    }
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
              )}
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
                    {inspectingItem.spec.isPrintMedia
                      ? handCaseOpen
                        ? inspectingItem.spec.isPrintMedia === "livro"
                          ? "Livro aberto · leia as páginas ou vire abaixo"
                          : inspectingItem.spec.isPrintMedia === "manga"
                            ? "Mangá aberto · veja as cenas internas ou passe a página"
                            : "HQ aberta · veja os quadros coloridos internos"
                        : "Arrasta pra girar 360° na mão ou abra pra ver as páginas"
                      : handMediaPulled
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
                  {inspectingItem.spec.isPrintMedia ? (
                    <BookOpen size={15} />
                  ) : (
                    <PackageOpen size={15} />
                  )}
                  {handCaseOpen
                    ? inspectingItem.spec.isPrintMedia === "livro"
                      ? "Fechar livro"
                      : inspectingItem.spec.isPrintMedia === "manga"
                        ? "Fechar mangá"
                        : inspectingItem.spec.isPrintMedia === "hq"
                          ? "Fechar HQ"
                          : "Fechar caixinha"
                    : inspectingItem.spec.isPrintMedia === "livro"
                      ? "Abrir livro"
                      : inspectingItem.spec.isPrintMedia === "manga"
                        ? "Abrir mangá"
                        : inspectingItem.spec.isPrintMedia === "hq"
                          ? "Abrir HQ"
                          : "Abrir caixinha"}
                </button>

                {handCaseOpen && inspectingItem.spec.isPrintMedia ? (
                  <>
                    <button
                      type="button"
                      onClick={() => controllerRef.current?.flipHandPrintPage(-1)}
                      className="inline-flex items-center gap-1 rounded-full bg-white/15 px-3.5 py-2 text-xs font-extrabold text-white ring-1 ring-white/30 hover:bg-white/25 sm:text-sm"
                    >
                      <ChevronLeft size={14} /> Página anterior
                    </button>
                    <button
                      type="button"
                      onClick={() => controllerRef.current?.flipHandPrintPage(1)}
                      className="inline-flex items-center gap-1 rounded-full bg-emerald-400 px-3.5 py-2 text-xs font-extrabold text-[#0c1a12] shadow hover:bg-emerald-300 sm:text-sm"
                    >
                      {inspectingItem.spec.isPrintMedia === "livro"
                        ? "Virar página"
                        : "Próxima cena"}{" "}
                      <ChevronRight size={14} />
                    </button>
                  </>
                ) : handCaseOpen &&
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

                {!handCaseOpen && (!readOnly || canGuestMoveCases) && (
                  <button
                    type="button"
                    onClick={() => {
                      const uid = inspectingItem.uid;
                      setInspectingUid(null);
                      setHandCaseOpen(false);
                      setHandMediaPulled(false);
                      setCarryingUid(uid);
                      setRoomToast(
                        `📦 Carregando “${inspectingItem.title}”! Ande pelo quarto e clique na estante, mesa do PC ou prateleira avulsa pra colocar!`,
                      );
                    }}
                    className="inline-flex items-center gap-1.5 rounded-full bg-emerald-400 px-3.5 py-2 text-xs font-extrabold text-[#0c1a12] shadow hover:bg-emerald-300"
                  >
                    <Move size={14} /> Carregar pelo quarto
                  </button>
                )}

                {!readOnly &&
                  !handCaseOpen &&
                  inspectingItem.placement.source === "wishlist" &&
                  inspectingItem.placement.wishlistId && (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          const w = room.wishlist.find(
                            (x) => x.id === inspectingItem.placement.wishlistId,
                          );
                          if (w) handleStartEditWishlist(w);
                        }}
                        className="inline-flex items-center gap-1.5 rounded-full bg-sky-400/20 px-3 py-2 text-xs font-extrabold text-sky-200 ring-1 ring-sky-400/45 hover:bg-sky-400/30"
                      >
                        <Pencil size={13} /> Editar caixinha
                      </button>
                      {onPromoteWishlistToGrid && (
                        <button
                          type="button"
                          onClick={() => {
                            const w = room.wishlist.find(
                              (x) => x.id === inspectingItem.placement.wishlistId,
                            );
                            if (w) handlePromoteWishlistItem(w);
                          }}
                          className="inline-flex items-center gap-1.5 rounded-full bg-amber-400 px-3.5 py-2 text-xs font-extrabold text-[#141a38] shadow hover:bg-amber-300"
                        >
                          <Check size={14} /> Cadastrar como consumido
                        </button>
                      )}
                    </>
                  )}

                {!handCaseOpen && (
                  <button
                    type="button"
                    onClick={() => controllerRef.current?.resetHandRotation()}
                    className="inline-flex items-center gap-1 rounded-full bg-white/12 px-3 py-2 text-xs font-bold text-white/90 ring-1 ring-white/20 hover:bg-white/20"
                  >
                    <RotateCcw size={13} /> Centralizar
                  </button>
                )}

                {!readOnly &&
                  (inspectingItem.spec.key === "ps1" || inspectingItem.spec.key === "ps2") && (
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

              {/* Ajuste de posição / ângulo na prateleira (dono ou amigo autorizado!) + remover da estante (somente dono!) */}
              {(!readOnly || canGuestMoveCases) && (
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-2">
                <div className="flex flex-wrap items-center gap-1">
                  <span className="mr-1 text-[11px] font-bold text-white/60">Posição:</span>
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
                    title="Girar a lombada pro outro lado (180°)"
                    onClick={() => {
                      nudgeInspectedAngle(Math.PI);
                      setRoomToast("Lombada virada pro outro lado (180°)!");
                    }}
                    className="inline-flex items-center gap-1 rounded-full bg-sky-500/25 px-2.5 py-1 text-[11px] font-extrabold text-sky-200 ring-1 ring-sky-400/45 hover:bg-sky-500/35"
                  >
                    <RotateCw size={11} /> Virar lombada
                  </button>
                  <button
                    type="button"
                    title="Girar -15°"
                    onClick={() => nudgeInspectedAngle(-Math.PI / 12)}
                    className="rounded-full bg-white/10 p-1 text-white/80 hover:bg-white/20"
                  >
                    <RotateCcw size={12} />
                  </button>
                  <button
                    type="button"
                    title="Girar +15°"
                    onClick={() => nudgeInspectedAngle(Math.PI / 12)}
                    className="rounded-full bg-white/10 p-1 text-white/80 hover:bg-white/20"
                  >
                    <RotateCw size={12} />
                  </button>
                </div>

                {!readOnly && (
                  <button
                    type="button"
                    onClick={removeInspectedFromShelf}
                    className="inline-flex items-center gap-1 rounded-full bg-rose-500/20 px-2.5 py-1 text-[11px] font-bold text-rose-200 ring-1 ring-rose-400/30 hover:bg-rose-500/35"
                  >
                    <Trash2 size={12} /> Remover do quarto
                  </button>
                )}
              </div>
              )}
            </div>
          </>
        )}

        {/* BANNER CARREGANDO CAIXINHA PELO QUARTO (anda livremente e pousa em qualquer estante, mesa do PC ou prateleira avulsa!) */}
        {carryingItem && (
          <div className="absolute top-14 right-3 left-3 z-35 mx-auto flex max-w-xl flex-wrap items-center justify-between gap-2 rounded-2xl bg-[#120c09]/92 px-3.5 py-2.5 text-xs text-white shadow-2xl ring-1 ring-emerald-400/60 backdrop-blur-md">
            <div className="min-w-0 flex-1">
              <p className="truncate font-extrabold text-emerald-300">
                📦 Carregando “{carryingItem.title}”
              </p>
              <p className="text-[11px] text-white/75">
                Ande pelo quarto e clique na estante, mesa do PC, prateleira avulsa ou criado-mudo pra colocar! (Q/E gira · R deita)
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => controllerRef.current?.rotateCarryingCase(-Math.PI / 4)}
                className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-bold hover:bg-white/25"
              >
                <RotateCcw size={12} /> -45°
              </button>
              <button
                type="button"
                onClick={() => controllerRef.current?.rotateCarryingCase(Math.PI / 4)}
                className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-bold hover:bg-white/25"
              >
                <RotateCw size={12} /> +45°
              </button>
              <button
                type="button"
                onClick={() => controllerRef.current?.toggleCarryingFlat()}
                className="rounded-full bg-[#ffb627] px-2.5 py-1 text-[11px] font-extrabold text-[#141a38]"
              >
                Deitar / Em pé
              </button>
              <button
                type="button"
                onClick={() => setCarryingUid(null)}
                className="rounded-full bg-rose-500/25 px-2.5 py-1 text-[11px] font-bold text-rose-200"
              >
                Cancelar
              </button>
            </div>
          </div>
        )}

        {/* SELO DO VISITANTE QUANDO AUTORIZADO PELO DONO A AJUDAR COM AS CAIXINHAS! */}
        {readOnly && canGuestMoveCases && !carryingItem && !inspectingItem && (
          <div className="pointer-events-none absolute top-14 left-1/2 z-30 -translate-x-1/2 rounded-full bg-emerald-500/90 px-3.5 py-1 text-[11px] font-extrabold text-[#0b1f15] shadow-lg ring-1 ring-white/40">
            ✅ Autorizado pelo dono a mover e carregar caixinhas nesta visita!
          </div>
        )}

        {/* CARD DE CONTROLE QUANDO O DONO CLICA NO BONEQUINHO DE UM AMIGO NO QUARTO! */}
        {!readOnly && selectedPeerUserId && (() => {
          const peer = remotePeers.find((p) => p.userId === selectedPeerUserId);
          if (!peer) return null;
          const isAllowed = authorizedHelpers.includes(peer.userId);
          return (
            <div className="absolute right-3 bottom-4 left-3 z-45 mx-auto flex max-w-lg flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#151324]/95 px-4 py-3 text-xs text-white shadow-2xl ring-1 ring-sky-400/55 backdrop-blur-md">
              <div className="flex min-w-0 items-center gap-2.5">
                <ProfileAvatar
                  profile={{
                    displayName: peer.displayName,
                    username: peer.username,
                    avatarUrl: peer.avatarUrl,
                    avatarColor: peer.avatarColor,
                  }}
                  size="sm"
                />
                <div className="min-w-0">
                  <p className="truncate font-extrabold text-white">
                    {peer.displayName}{" "}
                    <span className="font-semibold text-white/60">@{peer.username}</span>
                  </p>
                  <p className="text-[11px] text-white/70">
                    {isAllowed
                      ? "✅ Pode mover e carregar suas caixinhas nesta visita"
                      : "🔒 Apenas visitando (não pode mexer nas caixinhas)"}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    const nextAllowed = !isAllowed;
                    const nextList = nextAllowed
                      ? [...new Set([...authorizedHelpers, peer.userId])]
                      : authorizedHelpers.filter((id) => id !== peer.userId);
                    setAuthorizedHelpers(nextList);
                    mpRef.current?.setAuthorizedHelperIds(nextList);
                    mpRef.current?.setHelperPermission(peer.userId, nextAllowed);
                    setRoomToast(
                      nextAllowed
                        ? `✅ @${peer.username} agora pode mover suas caixinhas enquanto estiver no quarto!`
                        : `🔒 Permissão de @${peer.username} pra mover caixinhas removida!`,
                    );
                  }}
                  className={`rounded-full px-3 py-1.5 text-[11px] font-extrabold transition ${
                    isAllowed
                      ? "bg-amber-400/20 text-amber-200 ring-1 ring-amber-400/50 hover:bg-amber-400/30"
                      : "bg-emerald-400 text-[#0c1a12] hover:bg-emerald-300"
                  }`}
                >
                  {isAllowed ? "🔒 Bloquear caixinhas" : "✅ Autorizar mover caixinhas"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthorizedHelpers((prev) => prev.filter((id) => id !== peer.userId));
                    mpRef.current?.setHelperPermission(peer.userId, false);
                    mpRef.current?.kickGuest(peer.userId);
                    setSelectedPeerUserId(null);
                    setRoomToast(`🚪 @${peer.username} foi retirado do quarto (permissão encerrada).`);
                  }}
                  className="rounded-full bg-rose-500/25 px-3 py-1.5 text-[11px] font-extrabold text-rose-200 ring-1 ring-rose-400/45 hover:bg-rose-500/35"
                >
                  🚪 Tirar do quarto
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedPeerUserId(null)}
                  className="rounded-full bg-white/10 p-1.5 text-white/75 hover:text-white"
                >
                  <X size={13} />
                </button>
              </div>
            </div>
          );
        })()}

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
          !peepholeOpen &&
          !furnitureDialog &&
          !pcDialogOpen &&
          !phoneDialogOpen &&
          !goalsModalOpen &&
          !wrappedGiftFigureId &&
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

        {/* TUTORIAL GUIADO AO VIVO NO QUARTO 3D & CINEMA (16 etapas completas!) */}
        {tourStep !== null && (() => {
          const steps = [
            {
              tag: "PASSO 1 DE 16",
              title: "Andando Livremente & 6 Coleções no Quarto",
              hint: "Use W A S D pra caminhar, arraste o fundo pra olhar 360° e Espaço/Shift pra subir/descer (no celular use as 2 alavancas!). Seus Games, Filmes, Animes, Séries, Doramas e Livros/Mangás/HQs aparecem todos aqui!",
              pointer: "🎮 Explore livremente!",
            },
            {
              tag: "PASSO 2 DE 16",
              title: "Caixinhas 3D, Abrir Discos, Mangás & Carregar!",
              hint: "Arraste caixinhas com física real, clique pra pegar na mão, abrir discos/cartuchos ou páginas reais de Livros, Mangás e HQs! Você também pode virar a lombada e carregar na mão pro PC ou prateleiras avulsas!",
              pointer: "👆 Clique ou arraste uma caixinha!",
            },
            {
              tag: "PASSO 3 DE 16",
              title: "Plaquinhas de Texto & Divisórias na Prateleira",
              hint: "Clique na borda da tábua pra escrever plaquinhas (ex.: “Jogos de PS2”) ou clique em cima pra adicionar divisórias arrastáveis!",
              pointer: "👆 Clique na tábua da prateleira!",
            },
            {
              tag: "PASSO 4 DE 16",
              title: "Cor, Estilo e LED Próprio em Cada Estante!",
              hint: "Na aba “Esticar / Estilo” você muda a cor da madeira, estica a largura, deixa o LED de cada estante de uma cor diferente e cria estantes extras até no meio do quarto!",
              pointer: "💡 Personalize cada estante!",
            },
            {
              tag: "PASSO 5 DE 16",
              title: "Adesivos do Google em QUALQUER Superfície!",
              hint: "Na aba “Adesivos” pesquise no Google ou suba uma foto. Depois arraste o adesivo pro fundo da estante, tábua, guarda-roupas, mesa do PC, cadeira ou paredes (exceto caixinhas)!",
              pointer: "✨ Cole e arraste pra onde quiser!",
            },
            {
              tag: "PASSO 6 DE 16",
              title: "Pôsteres Esticáveis HD, Pollinations IA & Parede",
              hint: "Clique em qualquer parede (do quarto, da porta ou do corredor!) pra buscar no Google, gerar arte na Pollinations IA ou criar Prateleiras Avulsas. Puxe o cantinho verde do quadro pra esticar em HD! Use “Parede” no topo pro Papel de Parede ou cor lisa!",
              pointer: "👆 Clique na parede!",
            },
            {
              tag: "PASSO 7 DE 16",
              title: "PC Gamer · Papel de Parede Google & YouTube ao Vivo!",
              hint: "Clique na tela do monitor pra trocar o papel de parede HD direto pelo Google, ver a hora real OU abrir a aba “YouTube no Monitor” e assistir vídeos com som, volume e play/pause dentro da tela 3D!",
              pointer: "👆 Clique na tela do PC!",
            },
            {
              tag: "PASSO 8 DE 16",
              title: "Celular 3D no Criado-Mudo · Spotify & Deezer!",
              hint: "Clique no celular em pé ao lado do abajur pra conectar sua conta Spotify ou Deezer e tocar suas músicas e playlists no quarto — seus amigos que entrarem também recebem pra ouvir junto!",
              pointer: "📱 Clique no celular ao lado do abajur!",
            },
            {
              tag: "PASSO 9 DE 16",
              title: "Tapete Fofinho 3D · Mova e Troque o Desenho!",
              hint: "Clique no Tapete Fofinho pra mover pra qualquer lugar do chão ou mudar o desenho (estilos prontos, cor lisa ou qualquer imagem do Google) mantendo sempre a textura peluda de tapete de verdade!",
              pointer: "🧶 Clique no tapete fofinho!",
            },
            {
              tag: "PASSO 10 DE 16",
              title: "Livro Guia 3D (16 Páginas) & Action Figures!",
              hint: "Clique no Livro na mesa pra abrir o manual 3D completo. Clique no Agumon (ou “Figure 3D”) pra criar personagens em HD, ver em 360° ou embrulhar de presente (com seu nome e data gravados embaixo do pedestal!)",
              pointer: "👆 Clique no Livro Guia 3D!",
            },
            {
              tag: "PASSO 11 DE 16",
              title: "Guarda-Roupas 3D · Roupas, Presentes & Cor do Armário!",
              hint: "Clique no Guarda-roupas pra criar e presentear Camisas, Calças e Bermudas (a última roupa fica sempre salva!) e use a aba “🎨 Armário” pra mudar o estilo e a cor do guarda-roupas ao vivo!",
              pointer: "👆 Clique no Guarda-roupas!",
            },
            {
              tag: "PASSO 12 DE 16",
              title: "Espelho 3D · Veja Seu Bonequinho Vestido!",
              hint: "Chegue perto ou clique no Espelho 3D pra se ver ao vivo! No seu Perfil você monta o bonequinho escolhendo tom de pele, gênero e cabelo — e clique em qualquer móvel pra mover e girar!",
              pointer: "✨ Olhe-se no Espelho 3D!",
            },
            {
              tag: "PASSO 13 DE 16",
              title: "Porta, Campainha, Amigos Online & Presentes!",
              hint: "Só amigos entram no seu quarto! Quando estiver lá dentro, amigos tocam a campainha e entram por trás da porta. Clique num amigo pra autorizar mover caixinhas e clique na porta quando tiver presente atrás dela!",
              pointer: "🚪 Veja a porta do quarto!",
            },
            {
              tag: "PASSO 14 DE 16",
              title: "Chatbox com Balãozinho 3D & Call por Proximidade!",
              hint: "Clique em “💬 Chat” no topo pra conversar com balãozinho 3D em cima da cabeça dos bonequinhos, e em “🎙 Call 3D” pra falar por voz em tempo real (quanto mais perto o amigo chega, mais alto você ouve!)",
              pointer: "🎙💬 Chat & Call 3D no topo!",
            },
            {
              tag: "PASSO 15 DE 16",
              title: "Corredor & Sala de Cinema 3D Vizinha!",
              hint: "Saia pela porta do quarto (ou clique em “🎬 Cinema 3D”)! Decore o corredor com quadros, sente em qualquer uma das 18 poltronas vermelhas e clique no Telão Gigante pra rodar YouTube sincronizado, MP4 ou Transmitir sua Tela (Netflix/Crunchyroll)!",
              pointer: "🎬 Clique no Telão ou nas Poltronas!",
            },
            {
              tag: "PASSO 16 DE 16",
              title: "Atalhos no Topo: Guardar, Quero Assistir/Ler & Nuvem!",
              hint: "Em “+ Guardar jogo” você vê ✓ Guardado em verde e pode adicionar títulos em Quero Zerar, Quero Assistir e Quero Ler! Use “Cinema 3D”, “Call 3D”, “Chat”, “Parede” e “Luz” lá em cima — tudo salva na nuvem!",
              pointer: "👆 Veja todos os botões lá em cima!",
            },
          ];
          const curr = steps[tourStep] ?? steps[0]!;
          const isLast = tourStep >= steps.length - 1;

          return (
            <>
              {/* Seta / marcador visual apontando exatamente pro objeto 3D destacado! */}
              {tourBeaconPos && tourBeaconPos.visible && tourStep > 0 && tourStep < steps.length - 1 && (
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

              {/* Destaque apontando pros botões do topo (Chat/Call 3D e atalhos finais)! */}
              {(tourStep === 13 || tourStep === steps.length - 1) && (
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

        {/* MODAL INTERATIVO DA PRATELEIRA: Escrever · Divisória */}
        {shelfDialog && shelfDialogBookcase && (
          <div
            className="absolute inset-0 z-40 flex items-center justify-center bg-black/45 p-3"
            onClick={() => setShelfDialog(null)}
          >
            <div
              className="pointer-events-auto max-h-[90%] w-full max-w-sm space-y-3 overflow-y-auto rounded-3xl bg-[#15131f]/95 p-4 text-white shadow-2xl ring-1 ring-white/20"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-[family-name:var(--font-display)] text-base font-extrabold">
                    {shelfDialog.wallShelfId
                      ? "Prateleira Avulsa"
                      : `${getBookcaseLabel(shelfDialog.bookcase, room.bookcases)} · Prateleira P${shelfDialog.shelf + 1}`}
                  </h3>
                  <p className="text-[11px] text-white/60">
                    Escreva uma plaquinha (arrastável depois!) ou coloque uma divisória 3D.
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

                  {shelfDialog.wallShelfId && (
                    <label className="block space-y-1 rounded-xl bg-white/6 p-2.5">
                      <div className="flex items-center justify-between text-[11px] font-bold">
                        <span className="text-white/75">Altura da divisória na prateleira avulsa</span>
                        <span className="text-[#ffd166]">{Math.round(dividerHeightInput * 100)} cm</span>
                      </div>
                      <input
                        type="range"
                        min={0.14}
                        max={0.44}
                        step={0.02}
                        value={dividerHeightInput}
                        onChange={(e) => setDividerHeightInput(Number(e.target.value))}
                        className="h-1.5 w-full cursor-pointer accent-[#ffb627]"
                      />
                    </label>
                  )}

                  <p className="rounded-xl bg-white/6 px-3 py-2 text-[11px] text-white/70">
                    As caixinhas de jogos encostam na divisória sem atravessar. Clique em qualquer ponto da divisória e arraste livremente pela prateleira!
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
              ) : null}
            </div>
          </div>
        )}

        {/* MODAL DEDICADO DE CRIAR ADESIVO (aberto pelo menu circular da parede -> aparece na mão pra colar onde quiser!) */}
        {!readOnly && stickerCreatorOpen && (
          <div
            className="absolute inset-0 z-40 flex items-center justify-center bg-black/55 p-3 backdrop-blur-xs"
            onClick={() => setStickerCreatorOpen(false)}
          >
            <div
              className="max-h-[90%] w-full max-w-sm space-y-3 overflow-y-auto rounded-3xl bg-[#15131f]/95 p-4 text-white shadow-2xl ring-1 ring-pink-400/45"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-[family-name:var(--font-display)] flex items-center gap-1.5 text-base font-extrabold text-pink-300">
                    <Sticker size={16} /> Criar Adesivo
                  </h3>
                  <p className="text-[11px] text-white/60">
                    O adesivo vai pra sua mão pra você andar e colar em qualquer lugar do quarto!
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setStickerCreatorOpen(false)}
                  className="rounded-full bg-white/10 p-1.5 text-white/70 hover:text-white"
                >
                  <X size={16} />
                </button>
              </div>

              <div className="space-y-3">
                {!isUnlimited && (
                  <div className="flex items-center justify-between gap-2 rounded-xl bg-amber-500/12 px-2.5 py-1.5 text-[10.5px] ring-1 ring-amber-400/35">
                    <span className="inline-flex items-center gap-1 font-bold text-amber-100">
                      {economySummary.stickersRemaining > 0 ? (
                        <>✨ Adesivos disponíveis: {economySummary.stickersRemaining}</>
                      ) : (
                        <>
                          🔒 Sem adesivos livres (Saldo: <CoinIcon size={12} /> {economySummary.coinsBalance})
                        </>
                      )}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleBuyShopItem("stickersPack3")}
                      className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#ffb627] px-2 py-0.5 text-[10px] font-extrabold text-[#141a38]"
                    >
                      +3 (<CoinIcon size={11} /> {ECONOMY_PRICES.stickersPack3})
                    </button>
                  </div>
                )}

                <div>
                  <p className="mb-1.5 text-[11px] font-bold text-white/75">
                    Adesivos prontos:
                  </p>
                  <div className="grid grid-cols-4 gap-1.5">
                    {STICKER_PRESETS.map((p) => (
                      <button
                        key={p.key}
                        type="button"
                        onClick={() => {
                          setStickerPreset(p.key);
                          setStickerImageUrl(null);
                        }}
                        className={`flex flex-col items-center rounded-xl py-1.5 text-center transition ${
                          !stickerImageUrl && stickerPreset === p.key
                            ? "bg-white text-[#141a38] ring-2 ring-[#ffb627]"
                            : "bg-white/8 text-white/80 hover:bg-white/15"
                        }`}
                      >
                        <span className="text-lg">{p.emoji}</span>
                        <span className="text-[9px] font-extrabold">{p.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Buscar adesivo no Google! */}
                <div className="space-y-1.5 rounded-xl bg-white/6 p-2">
                  <p className="text-[10.5px] font-bold text-sky-300">
                    🌐 Criar adesivo buscando no Google:
                  </p>
                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      value={stickerGoogleQuery}
                      onChange={(e) => setStickerGoogleQuery(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") void handleSearchStickerGoogle();
                      }}
                      placeholder="Ex.: Triforce, Pikachu, Resident Evil..."
                      className="min-w-0 flex-1 rounded-lg border border-white/15 bg-black/35 px-2.5 py-1.5 text-[11px] text-white outline-none focus:border-sky-400"
                    />
                    <button
                      type="button"
                      disabled={stickerGoogleLoading}
                      onClick={() => void handleSearchStickerGoogle()}
                      className="shrink-0 rounded-lg bg-sky-400 px-2.5 py-1.5 text-[11px] font-extrabold text-[#0c1a24] disabled:opacity-50"
                    >
                      {stickerGoogleLoading ? "..." : "Google"}
                    </button>
                  </div>
                  {stickerGoogleResults.length > 0 && (
                    <div className="grid max-h-28 grid-cols-4 gap-1 overflow-y-auto pt-1">
                      {stickerGoogleResults.map((r) => (
                        <button
                          key={r.url}
                          type="button"
                          onClick={() => void handlePickStickerGoogleUrl(r.url, r.label)}
                          className="aspect-square overflow-hidden rounded-lg bg-black/40 p-0.5 ring-1 ring-white/15 hover:ring-pink-400"
                        >
                          <img
                            src={r.url}
                            alt={r.label}
                            className="h-full w-full object-contain"
                            referrerPolicy="no-referrer"
                          />
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => stickerFileRef.current?.click()}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-white/12 py-2 text-[11px] font-bold text-white hover:bg-white/20"
                  >
                    <ImagePlus size={13} /> {stickerImageUrl ? "Trocar foto" : "Criar adesivo com foto"}
                  </button>
                  <input
                    ref={stickerFileRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      void handleStickerPhotoUpload(e.target.files?.[0] ?? null);
                      e.target.value = "";
                    }}
                  />
                </div>

                <input
                  type="text"
                  maxLength={14}
                  value={stickerLabel}
                  onChange={(e) => setStickerLabel(e.target.value)}
                  placeholder="Texto do adesivo (opcional)"
                  className="w-full rounded-xl border border-white/15 bg-black/35 px-3 py-1.5 text-xs text-white outline-none focus:border-pink-400"
                />

                <label className="block text-[11px] font-bold text-white/75">
                  Tamanho: {Math.round(stickerSize * 100)} cm
                  <input
                    type="range"
                    min={0.11}
                    max={0.32}
                    step={0.01}
                    value={stickerSize}
                    onChange={(e) => setStickerSize(Number(e.target.value))}
                    className="mt-1 h-1.5 w-full cursor-pointer accent-pink-400"
                  />
                </label>

                {!isUnlimited && economySummary.stickersRemaining <= 0 ? (
                  <button
                    type="button"
                    disabled={economySummary.coinsBalance < ECONOMY_PRICES.stickersPack3}
                    onClick={() => handleBuyShopItem("stickersPack3")}
                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#ffb627] py-2.5 text-xs font-extrabold text-[#141a38] disabled:opacity-45"
                  >
                    <Lock size={14} /> Comprar +3 Adesivos (<CoinIcon size={13} /> {ECONOMY_PRICES.stickersPack3})
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleAddShelfSticker}
                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-pink-400 py-2.5 text-xs font-extrabold text-[#1b0b18]"
                  >
                    <Sticker size={14} /> Pegar adesivo na mão pra colar!
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* MODAL DEDICADO DA ESTANTE (ao clicar na estrutura da estante): LED, Brilho, Cor, Esticar/Estilo e Nova Estante Livre! */}
        {!readOnly && bookcaseDialog && editingBookcaseObj && (() => {
          const bc = editingBookcaseObj;
          const bcLedOn = bc.ledOn ?? room.ledOn;
          const bcLedBrightness = bc.ledBrightness ?? room.ledBrightness;
          const bcEffectiveColor = bc.ledColor || ledSpec.color;
          return (
            <div
              className="pointer-events-none absolute inset-0 z-40 flex items-center justify-end bg-transparent p-3"
              onClick={() => setBookcaseDialog(null)}
            >
              <div
                className="pointer-events-auto max-h-[90%] w-full max-w-sm space-y-3 overflow-y-auto rounded-3xl bg-[#15131f]/95 p-4 text-white shadow-2xl ring-1 ring-white/20 backdrop-blur-md"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-[family-name:var(--font-display)] text-base font-extrabold">
                      {getBookcaseLabel(bc.id, room.bookcases)}
                    </h3>
                    <p className="text-[11px] text-white/60">
                      Edite o LED, o estilo desta estante ou coloque uma nova estante livre!
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setBookcaseDialog(null)}
                    className="rounded-full bg-white/10 p-1.5 text-white/70 hover:text-white"
                  >
                    <X size={16} />
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      setBookcaseDialog((d) => (d ? { ...d, tab: "edit" } : null))
                    }
                    className={`inline-flex items-center justify-center gap-1.5 rounded-xl py-2 text-[11px] font-extrabold transition ${
                      bookcaseDialog.tab === "edit"
                        ? "bg-emerald-400 text-[#0c1a12]"
                        : "bg-emerald-500/15 text-emerald-200 ring-1 ring-emerald-400/35 hover:bg-emerald-500/25"
                    }`}
                  >
                    <Palette size={13} /> Esticar / Estilo & LED
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setBookcaseDialog((d) => (d ? { ...d, tab: "new" } : null))
                    }
                    className={`inline-flex items-center justify-center gap-1.5 rounded-xl py-2 text-[11px] font-extrabold transition ${
                      bookcaseDialog.tab === "new"
                        ? "bg-[#ffb627] text-[#141a38]"
                        : "bg-white/10 text-white/80 hover:bg-white/15"
                    }`}
                  >
                    <Plus size={13} /> Nova Estante Livre
                  </button>
                </div>

                {bookcaseDialog.tab === "edit" ? (
                  <div className="space-y-3">
                    {/* Controle individual de LED da estante */}
                    <div className="space-y-2.5 rounded-2xl bg-white/6 p-3 ring-1 ring-white/10">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-white/90">
                          <Lightbulb size={14} style={{ color: bcLedOn ? bcEffectiveColor : undefined }} />
                          LED desta estante
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            handleUpdateBookcase(bc.id, { ledOn: !bcLedOn })
                          }
                          className={`rounded-full px-3 py-1 text-[11px] font-extrabold transition ${
                            bcLedOn
                              ? "bg-[#ffb627] text-[#141a38]"
                              : "bg-white/12 text-white/75 hover:bg-white/20"
                          }`}
                        >
                          {bcLedOn ? "LED ligado" : "LED desligado"}
                        </button>
                      </div>

                      <label className="block space-y-1">
                        <div className="flex justify-between text-[11px] text-white/75">
                          <span>Brilho do LED da estante</span>
                          <span className="font-extrabold text-[#ffd166]">{bcLedBrightness}%</span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={100}
                          value={bcLedBrightness}
                          onChange={(e) =>
                            handleUpdateBookcase(bc.id, {
                              ledBrightness: Number(e.target.value),
                              ledOn: true,
                            })
                          }
                          className="w-full cursor-pointer accent-[#ffb627]"
                        />
                      </label>

                      <div>
                        <div className="mb-1.5 flex items-center justify-between">
                          <span className="text-[11px] font-bold text-white/75">
                            Cor do LED:
                          </span>
                          <div className="flex items-center gap-1.5">
                            {bc.ledColor && (
                              <button
                                type="button"
                                onClick={() =>
                                  handleUpdateBookcase(bc.id, { ledColor: null, ledOn: true })
                                }
                                className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-bold text-white/75 hover:bg-white/20"
                              >
                                Padrão
                              </button>
                            )}
                            <label className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-bold text-white/80 hover:bg-white/20">
                              <span>Livre</span>
                              <input
                                type="color"
                                value={bcEffectiveColor}
                                onChange={(e) =>
                                  handleUpdateBookcase(bc.id, {
                                    ledColor: e.target.value,
                                    ledOn: true,
                                  })
                                }
                                className="h-3.5 w-3.5 cursor-pointer border-0 bg-transparent p-0"
                              />
                            </label>
                          </div>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {ROOM_LEDS.map((led) => {
                            const active =
                              bcLedOn &&
                              bcEffectiveColor.toLowerCase() === led.color.toLowerCase();
                            return (
                              <button
                                key={`bc-led-${led.key}`}
                                type="button"
                                title={`LED ${led.label} nesta estante`}
                                onClick={() =>
                                  handleUpdateBookcase(bc.id, {
                                    ledColor: led.color,
                                    ledOn: true,
                                  })
                                }
                                className={`h-6 w-6 rounded-full ring-1 ring-white/30 transition ${
                                  active
                                    ? "scale-115 ring-2 ring-white"
                                    : "opacity-80 hover:opacity-100"
                                }`}
                                style={{ backgroundColor: led.color }}
                              />
                            );
                          })}
                        </div>
                      </div>
                    </div>

                    {/* Esticar largura */}
                    <div>
                      <div className="mb-1 flex justify-between text-[11px] font-bold">
                        <span className="text-white/75">Esticar largura da estante:</span>
                        <span className="text-emerald-300">{bc.width.toFixed(2)} m</span>
                      </div>
                      <input
                        type="range"
                        min={MIN_BOOKCASE_W}
                        max={MAX_BOOKCASE_W}
                        step={0.12}
                        value={bc.width}
                        onChange={(e) =>
                          handleUpdateBookcase(bc.id, {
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

                    {/* Quantidade de prateleiras */}
                    <div>
                      <p className="mb-1.5 text-[11px] font-bold text-white/75">
                        Prateleiras dessa estante:
                      </p>
                      <div className="grid grid-cols-3 gap-1.5">
                        {[4, 5, 6].map((cnt) => (
                          <button
                            key={cnt}
                            type="button"
                            onClick={() => handleUpdateBookcase(bc.id, { shelfCount: cnt })}
                            className={`rounded-xl py-1.5 text-xs font-extrabold ${
                              bc.shelfCount === cnt
                                ? "bg-[#ffb627] text-[#141a38]"
                                : "bg-white/10 text-white/80 hover:bg-white/15"
                            }`}
                          >
                            {cnt} prateleiras
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Estilo da estante */}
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
                              handleUpdateBookcase(bc.id, {
                                style: st.key,
                                customColor: null,
                              })
                            }
                            className={`flex items-center gap-2 rounded-xl px-2.5 py-2 text-left text-[11px] font-bold transition ${
                              bc.style === st.key && !bc.customColor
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

                    {/* Cor individual da estante */}
                    <div>
                      <div className="mb-1.5 flex items-center justify-between">
                        <span className="text-[11px] font-bold text-white/75">
                          Cor individual desta estante:
                        </span>
                        <label className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-bold text-white/80 hover:bg-white/20">
                          <span>Livre</span>
                          <input
                            type="color"
                            value={bc.customColor || "#1d4ed8"}
                            onChange={(e) =>
                              handleUpdateBookcase(bc.id, {
                                customColor: e.target.value,
                              })
                            }
                            className="h-3.5 w-3.5 cursor-pointer border-0 bg-transparent p-0"
                          />
                        </label>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {BOOKCASE_COLOR_SWATCHES.map((sw) => {
                          const active = (bc.customColor ?? null) === sw.color;
                          return (
                            <button
                              key={sw.label}
                              type="button"
                              title={sw.label}
                              onClick={() =>
                                handleUpdateBookcase(bc.id, {
                                  customColor: sw.color,
                                })
                              }
                              className={`h-6 w-6 rounded-full ring-1 ring-white/30 transition ${
                                active
                                  ? "scale-115 ring-2 ring-white"
                                  : "opacity-80 hover:opacity-100"
                              }`}
                              style={{
                                background: sw.color
                                  ? sw.color
                                  : "linear-gradient(135deg, #4a2e1d 50%, #9a6b3e 100%)",
                              }}
                            />
                          );
                        })}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-2">
                      <button
                        type="button"
                        onClick={() => handleStartMoveBookcase(bc.id)}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500/20 px-3 py-2 text-xs font-extrabold text-emerald-200 ring-1 ring-emerald-400/40 hover:bg-emerald-500/30"
                      >
                        <Move size={13} /> Mover / Girar
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setBookcaseDialog(null);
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
                              roomLightColor: prev.roomLightColor,
                              ledBrightness: prev.ledBrightness,
                              pcWallpaperUrl: prev.pcWallpaperUrl,
                              pcGlowColor: prev.pcGlowColor,
                              pcShowTaskbar: prev.pcShowTaskbar,
                              mobileQuality: prev.mobileQuality,
                              economy: prev.economy,
                            };
                          });
                          setRoomToast("Estante reorganizada sem sobreposições!");
                        }}
                        className="inline-flex items-center gap-1 rounded-xl bg-white/10 px-3 py-2 text-xs font-bold text-white/85 hover:bg-white/20"
                      >
                        <Layers size={13} /> Reorganizar
                      </button>
                      {room.bookcases.length > MIN_BOOKCASE_COUNT && (
                        <button
                          type="button"
                          onClick={() => handleRemoveBookcaseById(bc.id)}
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
                      Escolha o estilo e o tamanho da nova estante — depois clique em{" "}
                      <b>qualquer lugar livre do quarto (inclusive no meio!)</b> sem bater em outros
                      móveis!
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
                      <p className="mb-1.5 text-[11px] font-bold text-white/75">
                        Estilo da estante:
                      </p>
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

                    {!isUnlimited &&
                    room.bookcases.length >= economySummary.maxBookcasesAllowed ? (
                      <div className="space-y-2 rounded-xl bg-amber-500/15 p-3 text-center ring-1 ring-amber-400/45">
                        <p className="text-xs font-extrabold text-amber-200">
                          🔒 Limite atual: {room.bookcases.length}/
                          {economySummary.maxBookcasesAllowed}{" "}
                          {economySummary.maxBookcasesAllowed === 1 ? "estante" : "estantes"}
                        </p>
                        <button
                          type="button"
                          disabled={economySummary.coinsBalance < ECONOMY_PRICES.extraBookcase}
                          onClick={() => handleBuyShopItem("extraBookcase")}
                          className="inline-flex w-full items-center justify-center gap-1 rounded-xl bg-[#ffb627] py-2 text-xs font-extrabold text-[#141a38] disabled:opacity-45"
                        >
                          Desbloquear +1 Estante Extra (<CoinIcon size={13} />{" "}
                          {ECONOMY_PRICES.extraBookcase}) · Saldo: <CoinIcon size={12} />{" "}
                          {economySummary.coinsBalance}
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() =>
                          handleStartNewBookcasePlacement(newBcStyle, newBcWidth, newBcShelves)
                        }
                        className="w-full rounded-xl bg-emerald-400 py-2.5 text-xs font-extrabold text-[#0c1a12] shadow-lg hover:bg-emerald-300"
                      >
                        Escolher lugar no quarto (inclusive no meio!)
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          );
        })()}

        {/* PAINEL INTERATIVO DA PAREDE OU ATRÁS DA PORTA (SEM FUNDO EMBAÇADO ao editar pra ver mudar em tempo real!) */}
        {posterDialog && (
          <div
            className={
              posterDialog.editingPosterId
                ? "pointer-events-none absolute inset-0 z-40 flex items-center justify-end p-3"
                : "absolute inset-0 z-40 flex items-center justify-center bg-black/50 p-4"
            }
            onClick={() => {
              if (!posterDialog.editingPosterId) setPosterDialog(null);
            }}
          >
            <div
              className="pointer-events-auto max-h-[92%] w-full max-w-md space-y-3 overflow-y-auto rounded-3xl bg-[#15131f]/95 p-4 text-white shadow-2xl ring-1 ring-white/20"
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

              {/* Abas: Buscar / Google vs Criar Pôster com IA vs Prateleira Avulsa */}
              <div className={`grid gap-1.5 ${posterDialog.wall !== "door" && !posterDialog.editingPosterId ? "grid-cols-3" : "grid-cols-2"}`}>
                <button
                  type="button"
                  onClick={() => setPosterMode("search")}
                  className={`inline-flex items-center justify-center gap-1 rounded-xl py-2 text-[11px] font-extrabold transition ${
                    posterMode === "search"
                      ? "bg-[#ffb627] text-[#141a38]"
                      : "bg-white/10 text-white/75 hover:bg-white/15"
                  }`}
                >
                  <Globe size={12} /> Buscar
                </button>
                <button
                  type="button"
                  onClick={() => setPosterMode("ai")}
                  className={`inline-flex items-center justify-center gap-1 rounded-xl py-2 text-[11px] font-extrabold transition ${
                    posterMode === "ai"
                      ? "bg-purple-500 text-white"
                      : "bg-purple-500/18 text-purple-200 ring-1 ring-purple-400/35 hover:bg-purple-500/28"
                  }`}
                >
                  <Wand2 size={12} /> Pôster IA
                </button>
                {posterDialog.wall !== "door" && !posterDialog.editingPosterId && (
                  <button
                    type="button"
                    onClick={() => setPosterMode("wall-shelf")}
                    className={`inline-flex items-center justify-center gap-1 rounded-xl py-2 text-[11px] font-extrabold transition ${
                      posterMode === "wall-shelf"
                        ? "bg-emerald-400 text-[#0c1a12]"
                        : "bg-emerald-500/18 text-emerald-200 ring-1 ring-emerald-400/35 hover:bg-emerald-500/28"
                    }`}
                  >
                    <Layers size={12} /> Prateleira
                  </button>
                )}
              </div>

              {posterDialog.editingPosterId && (
                <p className="rounded-xl bg-emerald-500/12 px-3 py-1.5 text-[10.5px] font-bold text-emerald-200 ring-1 ring-emerald-400/35">
                  ✅ Você pode trocar a imagem deste quadro quantas vezes quiser (Google, foto ou IA)!
                </p>
              )}

              {!isUnlimited && !posterDialog.editingPosterId && posterMode !== "wall-shelf" && (
                <div className="flex items-center justify-between gap-2 rounded-xl bg-amber-500/12 px-3 py-2 text-[11px] ring-1 ring-amber-400/35">
                  <span className="inline-flex items-center gap-1 font-bold text-amber-100">
                    {economySummary.postersRemaining > 0 ? (
                      <>✨ Novos quadros disponíveis: {economySummary.postersRemaining} · Editar depois é livre!</>
                    ) : (
                      <>
                        🔒 Sem vagas de novo quadro (Saldo: <CoinIcon size={12} /> {economySummary.coinsBalance})
                      </>
                    )}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleBuyShopItem("poster")}
                    className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#ffb627] px-2.5 py-1 text-[10px] font-extrabold text-[#141a38]"
                  >
                    +1 (<CoinIcon size={11} /> {ECONOMY_PRICES.poster})
                  </button>
                </div>
              )}

              {posterDialog.wall !== "door" && !posterDialog.editingPosterId && (
                <button
                  type="button"
                  onClick={() => {
                    setPosterDialog(null);
                    setWallStyleOpen(true);
                  }}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-sky-500/18 py-2 text-[11px] font-extrabold text-sky-200 ring-1 ring-sky-400/40 transition hover:bg-sky-500/28"
                >
                  <Palette size={13} /> Mudar papel de parede ou cor das paredes do quarto
                </button>
              )}

              {posterMode === "wall-shelf" ? (
                <div className="space-y-3 rounded-2xl bg-white/5 p-3">
                  <p className="text-xs font-bold text-emerald-300">
                    Prateleira flutuante avulsa na parede!
                  </p>
                  <label className="block text-xs">
                    <span className="font-bold text-white/75">
                      Largura: {Math.round(wallShelfWidth * 100)} cm
                    </span>
                    <input
                      type="range"
                      min={0.6}
                      max={1.9}
                      step={0.1}
                      value={wallShelfWidth}
                      onChange={(e) => setWallShelfWidth(Number(e.target.value))}
                      className="mt-1 h-1.5 w-full cursor-pointer accent-emerald-400"
                    />
                  </label>
                  <div className="grid grid-cols-2 gap-1.5">
                    {BOOKCASE_STYLES.map((st) => (
                      <button
                        key={st.key}
                        type="button"
                        onClick={() => setWallShelfStyle(st.key)}
                        className={`flex items-center gap-1.5 rounded-xl px-2.5 py-2 text-[11px] font-bold ${
                          wallShelfStyle === st.key
                            ? "bg-white text-[#141a38] ring-2 ring-[#ffb627]"
                            : "bg-white/10 text-white/80"
                        }`}
                      >
                        <span className="h-3.5 w-3.5 rounded-full" style={{ backgroundColor: st.swatch }} />
                        <span className="truncate">{st.label}</span>
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => setWallShelfLit((v) => !v)}
                    className={`rounded-full px-3 py-1.5 text-[11px] font-bold ${
                      wallShelfLit ? "bg-[#ffb627]/25 text-[#ffd166]" : "bg-white/10 text-white/70"
                    }`}
                  >
                    Fita LED embaixo: {wallShelfLit ? "Ligada" : "Desligada"}
                  </button>
                  {!isUnlimited && (
                    <div className="flex items-center justify-between gap-2 rounded-xl bg-amber-500/12 px-2.5 py-1.5 text-[10.5px] ring-1 ring-amber-400/35">
                      <span className="inline-flex items-center gap-1 font-bold text-amber-100">
                        {economySummary.wallShelvesRemaining > 0 ? (
                          <>✨ Prateleiras avulsas livres: {economySummary.wallShelvesRemaining}</>
                        ) : (
                          <>
                            🔒 Sem vagas de prateleira avulsa (Saldo: <CoinIcon size={12} /> {economySummary.coinsBalance})
                          </>
                        )}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleBuyShopItem("wallShelf")}
                        className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#ffb627] px-2 py-0.5 text-[10px] font-extrabold text-[#141a38]"
                      >
                        +1 (<CoinIcon size={11} /> {ECONOMY_PRICES.wallShelf})
                      </button>
                    </div>
                  )}
                  {!isUnlimited && economySummary.wallShelvesRemaining <= 0 ? (
                    <button
                      type="button"
                      disabled={economySummary.coinsBalance < ECONOMY_PRICES.wallShelf}
                      onClick={() => handleBuyShopItem("wallShelf")}
                      className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#ffb627] py-2.5 text-xs font-extrabold text-[#141a38] disabled:opacity-45"
                    >
                      <Lock size={13} /> Comprar +1 Prateleira Avulsa (<CoinIcon size={13} /> {ECONOMY_PRICES.wallShelf})
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={handleAddWallShelfAtPosterDialog}
                      className="w-full rounded-xl bg-emerald-400 py-2.5 text-xs font-extrabold text-[#0c1a12]"
                    >
                      Colocar prateleira avulsa na parede!
                    </button>
                  )}
                </div>
              ) : posterMode === "search" ? (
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
                            onClick={() => {
                              setPosterImageUrl(r.url);
                              if (posterDialog?.editingPosterId) {
                                const pid = posterDialog.editingPosterId;
                                setRoom((prev) => ({
                                  ...prev,
                                  wallPosters: prev.wallPosters.map((p) =>
                                    p.id === pid ? { ...p, imageUrl: r.url } : p,
                                  ),
                                }));
                              }
                            }}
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
                      ? "Pollinations IA pintando seu pôster..."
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
                          {posterAiEngine ? "Arte pronta · Pollinations IA!" : "Arte pronta em HD!"}
                        </p>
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

              {/* Tamanho do pôster / quadro (presets + esticar livre em HD!) */}
              {posterMode !== "wall-shelf" && (
              <>
              <div className="space-y-2">
                <p className="text-[11px] font-bold text-white/70">Tamanho (presets ou estique livremente em HD):</p>
                <div className="grid grid-cols-4 gap-1">
                  {(["small", "medium", "large", "wide"] as PosterSizeKey[]).map((sk) => (
                    <button
                      key={sk}
                      type="button"
                      onClick={() => {
                        setPosterSize(sk);
                        const ps = POSTER_SIZES[sk];
                        setPosterCustomW(ps.w);
                        setPosterCustomH(ps.h);
                        if (posterDialog?.editingPosterId) {
                          const pid = posterDialog.editingPosterId;
                          setRoom((prev) => ({
                            ...prev,
                            wallPosters: prev.wallPosters.map((p) =>
                              p.id === pid
                                ? { ...p, size: sk, customW: ps.w, customH: ps.h }
                                : p,
                            ),
                          }));
                        }
                      }}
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

                {/* Sliders de Largura e Altura em HD (adaptam a imagem sem distorcer!) */}
                <div className="grid grid-cols-2 gap-2 rounded-xl bg-white/6 p-2">
                  <label className="block space-y-1">
                    <div className="flex justify-between text-[10.5px] font-bold">
                      <span className="text-white/70">Largura</span>
                      <span className="text-[#ffd166]">
                        {Math.round((posterCustomW ?? POSTER_SIZES[posterSize].w) * 100)} cm
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.36}
                      max={posterDialog?.wall === "door" ? 0.74 : 2.55}
                      step={0.04}
                      value={posterCustomW ?? POSTER_SIZES[posterSize].w}
                      onChange={(e) => {
                        const w = Number(e.target.value);
                        setPosterCustomW(w);
                        if (posterDialog?.editingPosterId) {
                          const pid = posterDialog.editingPosterId;
                          setRoom((prev) => ({
                            ...prev,
                            wallPosters: prev.wallPosters.map((p) =>
                              p.id === pid ? { ...p, customW: w } : p,
                            ),
                          }));
                        }
                      }}
                      className="h-1.5 w-full cursor-pointer accent-[#ffb627]"
                    />
                  </label>
                  <label className="block space-y-1">
                    <div className="flex justify-between text-[10.5px] font-bold">
                      <span className="text-white/70">Altura</span>
                      <span className="text-[#ffd166]">
                        {Math.round((posterCustomH ?? POSTER_SIZES[posterSize].h) * 100)} cm
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.36}
                      max={posterDialog?.wall === "door" ? 1.7 : 2.0}
                      step={0.04}
                      value={posterCustomH ?? POSTER_SIZES[posterSize].h}
                      onChange={(e) => {
                        const h = Number(e.target.value);
                        setPosterCustomH(h);
                        if (posterDialog?.editingPosterId) {
                          const pid = posterDialog.editingPosterId;
                          setRoom((prev) => ({
                            ...prev,
                            wallPosters: prev.wallPosters.map((p) =>
                              p.id === pid ? { ...p, customH: h } : p,
                            ),
                          }));
                        }
                      }}
                      className="h-1.5 w-full cursor-pointer accent-[#ffb627]"
                    />
                  </label>
                </div>
                <p className="text-[10px] text-emerald-300/85">
                  Dica: depois de pendurar, você também pode puxar o cantinho verde do quadro direto na parede 3D — a imagem se adapta em HD!
                </p>
              </div>

              {/* Estilo do Pôster / Molduras do Quadro + Iluminação dedicada */}
              <div className="space-y-2 rounded-xl bg-white/6 p-2.5">
                <p className="text-[11px] font-bold text-white/75">
                  Estilo (Folha de Pôster ou Moldura de Quadro):
                </p>
                <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                  {POSTER_FRAME_STYLES.map((st) => {
                    const active = posterStyle === st.key;
                    return (
                      <button
                        key={st.key}
                        type="button"
                        onClick={() => {
                          const framedVal = st.key !== "poster-sheet" && st.key !== "frameless";
                          setPosterStyle(st.key);
                          setPosterFramed(framedVal);
                          if (posterDialog?.editingPosterId) {
                            const pid = posterDialog.editingPosterId;
                            setRoom((prev) => ({
                              ...prev,
                              wallPosters: prev.wallPosters.map((p) =>
                                p.id === pid
                                  ? { ...p, posterStyle: st.key, framed: framedVal }
                                  : p,
                              ),
                            }));
                          }
                        }}
                        className={`flex items-center gap-1.5 rounded-xl px-2 py-1.5 text-left text-[10.5px] font-extrabold transition ${
                          active
                            ? "bg-white text-[#141a38] ring-2 ring-[#ffb627]"
                            : "bg-white/10 text-white/80 hover:bg-white/18"
                        }`}
                      >
                        <span
                          className="h-3.5 w-3.5 shrink-0 rounded-full ring-1 ring-black/30"
                          style={{ backgroundColor: st.swatch }}
                        />
                        <span className="truncate">{st.label}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      const nextLit = !posterLit;
                      setPosterLit(nextLit);
                      if (posterDialog?.editingPosterId) {
                        const pid = posterDialog.editingPosterId;
                        setRoom((prev) => ({
                          ...prev,
                          wallPosters: prev.wallPosters.map((p) =>
                            p.id === pid ? { ...p, lit: nextLit } : p,
                          ),
                        }));
                      }
                    }}
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold ${
                      posterLit
                        ? "bg-[#ffb627]/25 text-[#ffd166] ring-1 ring-[#ffb627]/50"
                        : "bg-white/10 text-white/65"
                    }`}
                  >
                    <Lightbulb size={12} /> {posterLit ? "Iluminado" : "Sem luz"}
                  </button>

                  {posterLit && (
                    <div className="flex items-center gap-1">
                      {ROOM_LEDS.map((led) => (
                        <button
                          key={led.key}
                          type="button"
                          title={`Cor da luz: ${led.label}`}
                          onClick={() => {
                            setPosterLightColor(led.color);
                            if (posterDialog?.editingPosterId) {
                              const pid = posterDialog.editingPosterId;
                              setRoom((prev) => ({
                                ...prev,
                                wallPosters: prev.wallPosters.map((p) =>
                                  p.id === pid ? { ...p, lightColor: led.color } : p,
                                ),
                              }));
                            }
                          }}
                          className={`h-4 w-4 rounded-full ${
                            posterLightColor === led.color ? "scale-115 ring-2 ring-white" : "opacity-70"
                          }`}
                          style={{ backgroundColor: led.color }}
                        />
                      ))}
                    </div>
                  )}
                </div>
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
                {!posterDialog.editingPosterId && !isUnlimited && economySummary.postersRemaining <= 0 ? (
                  <button
                    type="button"
                    disabled={economySummary.coinsBalance < ECONOMY_PRICES.poster}
                    onClick={() => handleBuyShopItem("poster")}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#ffb627] px-4 py-2 text-xs font-extrabold text-[#141a38] disabled:opacity-45"
                  >
                    <Lock size={13} /> Comprar +1 Pôster (<CoinIcon size={13} /> {ECONOMY_PRICES.poster})
                  </button>
                ) : (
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
                )}
              </div>
              </>
              )}
            </div>
          </div>
        )}

        {/* PAINEL DO ELEVADOR 3D (dentro da cabine: fotos de perfil dos amigos com luz verde/vermelha + viagem de andar!) */}
        {(elevatorPanelOpen || elevatorRidingLabel) && !inspectingItem && !inspectingFigure && !peepholeOpen && (() => {
          const acceptedFriends = friends
            .filter((f) => f.status === "accepted")
            .sort((a, b) => {
              const aIn = onlineUsers?.get(a.profile.userId)?.status === "in_own_room" ? 2 : onlineUsers?.has(a.profile.userId) ? 1 : 0;
              const bIn = onlineUsers?.get(b.profile.userId)?.status === "in_own_room" ? 2 : onlineUsers?.has(b.profile.userId) ? 1 : 0;
              return bIn - aIn;
            });
          return (
            <div className="pointer-events-none absolute inset-0 z-40 flex items-center justify-end p-4">
              <div
                className="pointer-events-auto w-full max-w-xs space-y-3 rounded-3xl border border-slate-400/35 bg-gradient-to-b from-[#1e2430]/96 via-[#141821]/96 to-[#0c0f16]/96 p-4 text-white shadow-2xl backdrop-blur-md"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-center justify-between border-b border-white/10 pb-2">
                  <div>
                    <h3 className="font-[family-name:var(--font-display)] flex items-center gap-1.5 text-sm font-extrabold text-amber-300">
                      🛗 Painel do Elevador
                    </h3>
                    <p className="text-[10.5px] text-white/60">
                      {elevatorRidingLabel
                        ? `Indo para o andar de ${elevatorRidingLabel}...`
                        : "Escolha o andar de um amigo (passe o mouse pra ver o nome)"}
                    </p>
                  </div>
                  {!elevatorRidingLabel && (
                    <button
                      type="button"
                      onClick={() => setElevatorPanelOpen(false)}
                      className="rounded-full bg-white/10 p-1 text-white/70 hover:text-white"
                    >
                      <X size={14} />
                    </button>
                  )}
                </div>

                {elevatorRidingLabel ? (
                  <div className="flex flex-col items-center justify-center gap-2 py-6">
                    <div className="flex h-14 w-32 items-center justify-center rounded-xl border-2 border-slate-500 bg-black font-mono text-lg font-black tracking-widest text-amber-400 shadow-inner">
                      <span className="animate-pulse">▲ {elevatorRidingLabel.slice(0, 7)}</span>
                    </div>
                    <p className="text-xs font-bold text-amber-200/90">
                      🎵 Subindo de elevador até o andar...
                    </p>
                    <p className="text-[10.5px] text-white/55">
                      Portas fechadas · Aguarde o “Ding-Dong!” de chegada
                    </p>
                  </div>
                ) : (
                  <>
                    <div className="flex items-center justify-between rounded-xl bg-black/35 px-2.5 py-1.5 text-[10px] font-bold text-white/70">
                      <span className="inline-flex items-center gap-1">
                        <span className="h-2.5 w-2.5 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]" />
                        No quarto (online)
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <span className="h-2.5 w-2.5 rounded-full bg-rose-500 shadow-[0_0_8px_#f43f5e]" />
                        Offline
                      </span>
                    </div>

                    {readOnly && (
                      <button
                        type="button"
                        onClick={() => {
                          setElevatorRidingLabel("Meu Andar");
                          controllerRef.current?.playElevatorRide("MEU", () => {
                            setElevatorRidingLabel(null);
                            setElevatorPanelOpen(false);
                            onElevatorNavigate?.(null);
                          });
                        }}
                        className="flex w-full items-center justify-center gap-1.5 rounded-2xl bg-[#ffb627] py-2 text-xs font-extrabold text-[#141a38] shadow hover:brightness-105"
                      >
                        <Home size={14} /> Voltar de elevador pro meu andar
                      </button>
                    )}

                    {acceptedFriends.length === 0 ? (
                      <p className="py-4 text-center text-xs text-white/55">
                        Adicione amigos pra ver os andares deles aqui no painel do elevador!
                      </p>
                    ) : (
                      <div className="grid max-h-64 grid-cols-3 gap-2.5 overflow-y-auto p-1">
                        {acceptedFriends.map((f) => {
                          const peer = onlineUsers?.get(f.profile.userId);
                          const inRoom = peer?.status === "in_own_room";
                          const isOnlineSite = Boolean(peer);
                          const isHere = roomOwnerUserId === f.profile.userId;
                          return (
                            <button
                              key={f.friendshipId}
                              type="button"
                              disabled={isHere}
                              title={`${f.profile.displayName || f.profile.username} (@${f.profile.username}) · ${
                                inRoom ? "Online no quarto" : isOnlineSite ? "Online no site" : "Offline"
                              }`}
                              onClick={() => {
                                setElevatorRidingLabel(`@${f.profile.username}`);
                                controllerRef.current?.playElevatorRide(f.profile.username, () => {
                                  setElevatorRidingLabel(null);
                                  setElevatorPanelOpen(false);
                                  onElevatorNavigate?.(f.profile);
                                });
                              }}
                              className={`group relative flex flex-col items-center justify-center rounded-2xl border p-2 transition ${
                                isHere
                                  ? "border-amber-400/60 bg-amber-400/15 opacity-75"
                                  : "border-slate-500/40 bg-black/45 hover:scale-105 hover:border-amber-300/80 hover:bg-slate-800/75"
                              }`}
                            >
                              <span
                                className={`mb-1.5 h-2.5 w-2.5 rounded-full ${
                                  inRoom
                                    ? "bg-emerald-400 shadow-[0_0_10px_#34d399]"
                                    : isOnlineSite
                                      ? "bg-emerald-300/80 shadow-[0_0_6px_#6ee7b7]"
                                      : "bg-rose-500 shadow-[0_0_8px_#f43f5e]"
                                }`}
                              />
                              <ProfileAvatar profile={f.profile} size="sm" />
                              <span className="pointer-events-none absolute -top-7 left-1/2 z-50 -translate-x-1/2 whitespace-nowrap rounded-full bg-black/95 px-2.5 py-0.5 text-[10px] font-extrabold text-amber-200 opacity-0 shadow-xl ring-1 ring-amber-400/50 transition group-hover:opacity-100">
                                @{f.profile.username}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
          );
        })()}

        {/* PEQUENO MENU FLUTUANTE AO CLICAR NA JANELA 3D DO QUARTO (Abrir/Fechar janela + Editar sua vista!) */}
        {windowMenuPos && !windowEditorOpen && !inspectingItem && !inspectingFigure && !peepholeOpen && (
          <div
            className="absolute inset-0 z-40"
            onClick={() => setWindowMenuPos(null)}
          >
            <div
              className="absolute w-60 space-y-2 rounded-2xl border border-amber-300/35 bg-[#111524]/95 p-3 text-white shadow-2xl backdrop-blur-md"
              style={{
                left: Math.max(16, Math.min(windowMenuPos.screenX - 110, (viewportRef.current?.clientWidth ?? 800) - 260)),
                top: Math.max(16, Math.min(windowMenuPos.screenY - 24, (viewportRef.current?.clientHeight ?? 580) - 180)),
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between border-b border-white/10 pb-1.5">
                <span className="text-xs font-extrabold text-amber-300">🪟 Janela do Quarto</span>
                <button
                  type="button"
                  onClick={() => setWindowMenuPos(null)}
                  className="rounded-full bg-white/10 p-0.5 text-white/70 hover:text-white"
                >
                  <X size={13} />
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  const nextOpen = !effectiveWindowOpen;
                  if (readOnly) {
                    setVisitorWindowOpenOverride(nextOpen);
                  } else {
                    setRoom((prev) => ({ ...prev, windowOpen: nextOpen }));
                  }
                  if (!nextOpen) setWindowLookMode(false);
                  setWindowMenuPos(null);
                  setRoomToast(
                    nextOpen
                      ? room.windowView
                        ? `🪟 Janela aberta! Vendo a rua de ${room.windowView.address || room.windowView.displayName}`
                        : "🪟 Janela aberta! Clique nela e escolha “Editar sua vista” pra colocar sua rua no Street View!"
                      : "🪟 Janela fechada!",
                  );
                }}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-sky-500/20 px-3 py-2 text-xs font-extrabold text-sky-200 ring-1 ring-sky-400/45 transition hover:bg-sky-500/35"
              >
                {effectiveWindowOpen ? "🪟 Fechar janela" : "🪟 Abrir janela"}
              </button>

              {room.windowView && (
                <button
                  type="button"
                  onClick={() => {
                    if (!effectiveWindowOpen) {
                      if (readOnly) {
                        setVisitorWindowOpenOverride(true);
                      } else {
                        setRoom((prev) => ({ ...prev, windowOpen: true }));
                      }
                    }
                    setWindowMenuPos(null);
                    setWindowLookMode(true);
                    controllerRef.current?.focusWindowView();
                  }}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-500/20 px-3 py-2 text-xs font-extrabold text-emerald-200 ring-1 ring-emerald-400/45 transition hover:bg-emerald-500/35"
                >
                  <Eye size={14} /> Olhar e girar vista
                </button>
              )}

              {!readOnly && (
                <button
                  type="button"
                  onClick={() => {
                    setWindowAddressInput(room.windowView?.address ?? "");
                    setWindowDraftView(room.windowView ?? null);
                    setWindowSearchError(null);
                    setWindowMenuPos(null);
                    setWindowLookMode(false);
                    setWindowEditorOpen(true);
                  }}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#ffb627] px-3 py-2 text-xs font-extrabold text-[#141a38] shadow transition hover:brightness-105"
                >
                  <Globe size={14} /> Editar sua vista
                </button>
              )}

              {room.windowView && (
                <p className="truncate pt-0.5 text-center text-[10px] text-white/60">
                  📍 {room.windowView.address || room.windowView.displayName}
                </p>
              )}
            </div>
          </div>
        )}

        {/* MODO OLHAR PELA JANELA: giro 100% contínuo (60 FPS) direto arrastando dentro da janela aberta! */}
        {windowLookMode && effectiveWindowView && !windowEditorOpen && !peepholeOpen && (
          <div className="pointer-events-none absolute inset-0 z-40">
            {/* Aviso superior discreto */}
            <div className="pointer-events-auto absolute top-4 left-1/2 flex -translate-x-1/2 items-center gap-2 rounded-full bg-black/85 px-4 py-1.5 text-[11px] font-extrabold text-amber-200 shadow-2xl ring-1 ring-amber-400/45 backdrop-blur-md">
              <span>🪟 Arraste dentro da janela pra girar a rua continuamente! (Se clicar no chão sem querer, use “Voltar pra janela”)</span>
            </div>

            {/* Barra inferior compacta */}
            <div className="pointer-events-auto absolute bottom-5 left-1/2 flex w-[min(94%,560px)] -translate-x-1/2 flex-wrap items-center justify-between gap-2 rounded-full border border-amber-300/35 bg-[#101422]/92 px-4 py-2.5 text-white shadow-2xl backdrop-blur-md">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setWindowHeadingOffset(0);
                    setWindowPitchOffset(0);
                    setWindowResetSeq((s) => s + 1);
                  }}
                  className="rounded-full bg-amber-400/20 px-3 py-1.5 text-xs font-extrabold text-amber-200 ring-1 ring-amber-400/45 hover:bg-amber-400/35"
                >
                  ↺ Voltar pra minha janela
                </button>
                <button
                  type="button"
                  onClick={() => setWindowHeadingOffset((v) => v - 25)}
                  className="rounded-full bg-white/12 px-2.5 py-1.5 text-xs font-extrabold hover:bg-white/22"
                >
                  ◀
                </button>
                <button
                  type="button"
                  onClick={() => setWindowHeadingOffset((v) => v + 25)}
                  className="rounded-full bg-white/12 px-2.5 py-1.5 text-xs font-extrabold hover:bg-white/22"
                >
                  ▶
                </button>
              </div>

              <div className="flex items-center gap-1.5">
                {!readOnly && (windowHeadingOffset !== 0 || windowPitchOffset !== 0) && (
                  <button
                    type="button"
                    onClick={() => {
                      if (!effectiveWindowView) return;
                      setRoom((prev) => ({
                        ...prev,
                        windowView: effectiveWindowView,
                      }));
                      setWindowHeadingOffset(0);
                      setWindowPitchOffset(0);
                      setRoomToast("🧭 Novo ângulo padrão da janela salvo!");
                    }}
                    className="rounded-full bg-emerald-400 px-3 py-1.5 text-xs font-extrabold text-[#0b1713] shadow hover:brightness-105"
                  >
                    💾 Salvar ângulo
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setWindowLookMode(false)}
                  className="inline-flex items-center gap-1 rounded-full bg-white px-3.5 py-1.5 text-xs font-extrabold text-[#141a38] shadow hover:bg-amber-200"
                >
                  <X size={13} /> Voltar pro quarto
                </button>
              </div>
            </div>
          </div>
        )}

        {/* MODAL: EDITAR SUA VISTA DA JANELA (ENDEREÇO -> GOOGLE STREET VIEW OLHANDO DA SUA CASA PRA RUA!) */}
        {!readOnly && windowEditorOpen && (
          <div
            className="absolute inset-0 z-45 flex items-center justify-center bg-black/55 p-3 backdrop-blur-[2px]"
            onClick={() => setWindowEditorOpen(false)}
          >
            <div
              className="w-full max-w-lg space-y-3 rounded-3xl border border-amber-300/30 bg-[#121626]/98 p-4 text-white shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between border-b border-white/10 pb-2">
                <div>
                  <h3 className="font-[family-name:var(--font-display)] flex items-center gap-1.5 text-sm font-extrabold text-amber-300">
                    <Globe size={16} /> Editar vista da janela (Street View)
                  </h3>
                  <p className="text-[11px] text-white/65">
                    Digite o endereço da sua casa ou rua: a janela aponta de dentro pra fora olhando pra rua!
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setWindowEditorOpen(false)}
                  className="rounded-full bg-white/10 p-1 text-white/70 hover:text-white"
                >
                  <X size={15} />
                </button>
              </div>

              <div className="flex gap-2">
                <input
                  type="text"
                  value={windowAddressInput}
                  onChange={(e) => setWindowAddressInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") void handleSearchWindowStreetView();
                  }}
                  placeholder="Ex.: Rua das Flores, 120, Curitiba - PR"
                  className="flex-1 rounded-xl border border-white/15 bg-black/45 px-3 py-2 text-xs text-white placeholder:text-white/40 focus:border-amber-400 focus:outline-none"
                />
                <button
                  type="button"
                  disabled={windowSearching}
                  onClick={() => void handleSearchWindowStreetView()}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[#ffb627] px-3.5 py-2 text-xs font-extrabold text-[#141a38] shadow hover:brightness-105 disabled:opacity-60"
                >
                  <Search size={14} />
                  {windowSearching ? "Buscando..." : "Buscar rua"}
                </button>
              </div>

              {windowSearchError && (
                <p className="rounded-xl bg-rose-500/15 px-3 py-2 text-xs font-semibold text-rose-200 ring-1 ring-rose-400/35">
                  {windowSearchError}
                </p>
              )}

              {windowDraftView ? (
                <div className="max-h-[62vh] space-y-2.5 overflow-y-auto pr-0.5">
                  <div className="relative aspect-[16/10] w-full overflow-hidden rounded-2xl border-2 border-amber-400/35 bg-black shadow-inner">
                    <iframe
                      key={`preview-${windowDraftView.lat},${windowDraftView.lng},${windowDraftView.heading},${windowDraftView.pitch}`}
                      src={buildStreetViewEmbedUrl(windowDraftView)}
                      title="Prévia da vista da janela no Street View"
                      referrerPolicy="no-referrer-when-downgrade"
                      className="h-full w-full border-0"
                    />
                    <div className="pointer-events-none absolute right-2 bottom-2 rounded-full bg-black/80 px-2.5 py-1 text-[10px] font-bold text-amber-200">
                      🧭 {windowDraftView.heading}° · Arraste pra olhar ao redor
                    </div>
                  </div>

                  <p className="truncate text-[11px] text-white/70">
                    📍 {windowDraftView.displayName} ({windowDraftView.lat.toFixed(5)}, {windowDraftView.lng.toFixed(5)})
                  </p>

                  {/* Controles de CAMINHAR PELA RUA (salvam exatamente o novo ponto onde você parar!) + GIRAR ÂNGULO */}
                  <div className="space-y-2 rounded-2xl bg-black/35 p-2.5 ring-1 ring-white/10">
                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                      <span className="text-[11px] font-extrabold text-sky-300">
                        🚶 Caminhar pela rua (salva a posição exata):
                      </span>
                      <div className="flex flex-wrap items-center gap-1">
                        <button
                          type="button"
                          onClick={() =>
                            setWindowDraftView((v) => {
                              if (!v) return v;
                              const next = stepGeoCoords(v.lat, v.lng, (v.heading - 90 + 360) % 360, 12);
                              return { ...v, ...next };
                            })
                          }
                          className="rounded-lg bg-sky-500/20 px-2 py-1 text-[10.5px] font-extrabold text-sky-200 ring-1 ring-sky-400/35 hover:bg-sky-500/35"
                        >
                          ⬅️ Rua esq.
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setWindowDraftView((v) => {
                              if (!v) return v;
                              const next = stepGeoCoords(v.lat, v.lng, v.heading, 12);
                              return { ...v, ...next };
                            })
                          }
                          className="rounded-lg bg-sky-500/20 px-2 py-1 text-[10.5px] font-extrabold text-sky-200 ring-1 ring-sky-400/35 hover:bg-sky-500/35"
                        >
                          ⬆️ Frente
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setWindowDraftView((v) => {
                              if (!v) return v;
                              const next = stepGeoCoords(v.lat, v.lng, (v.heading + 180) % 360, 12);
                              return { ...v, ...next };
                            })
                          }
                          className="rounded-lg bg-sky-500/20 px-2 py-1 text-[10.5px] font-extrabold text-sky-200 ring-1 ring-sky-400/35 hover:bg-sky-500/35"
                        >
                          ⬇️ Trás
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setWindowDraftView((v) => {
                              if (!v) return v;
                              const next = stepGeoCoords(v.lat, v.lng, (v.heading + 90) % 360, 12);
                              return { ...v, ...next };
                            })
                          }
                          className="rounded-lg bg-sky-500/20 px-2 py-1 text-[10.5px] font-extrabold text-sky-200 ring-1 ring-sky-400/35 hover:bg-sky-500/35"
                        >
                          Rua dir. ➡️
                        </button>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-1.5 border-t border-white/10 pt-2">
                      <span className="text-[11px] font-bold text-white/80">
                        🧭 Direção inicial da janela (pra não ver sua casa):
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() =>
                            setWindowDraftView((v) =>
                              v ? { ...v, heading: (v.heading - 20 + 360) % 360 } : v,
                            )
                          }
                          className="rounded-lg bg-white/10 px-2 py-1 text-[10.5px] font-bold hover:bg-white/20"
                        >
                          ◀ -20°
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setWindowDraftView((v) =>
                              v ? { ...v, heading: (v.heading + 180) % 360 } : v,
                            )
                          }
                          className="rounded-lg bg-amber-400/20 px-2 py-1 text-[10.5px] font-extrabold text-amber-200 ring-1 ring-amber-400/40 hover:bg-amber-400/30"
                        >
                          ↻ Virar 180°
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setWindowDraftView((v) =>
                              v ? { ...v, heading: (v.heading + 20) % 360 } : v,
                            )
                          }
                          className="rounded-lg bg-white/10 px-2 py-1 text-[10.5px] font-bold hover:bg-white/20"
                        >
                          +20° ▶
                        </button>
                      </div>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={359}
                      value={windowDraftView.heading}
                      onChange={(e) => {
                        const h = Number(e.target.value);
                        setWindowDraftView((v) => (v ? { ...v, heading: h } : v));
                      }}
                      className="w-full accent-amber-400"
                    />

                    {/* Opcional: abrir no Google Street View, andar até o ponto exato e colar o link aqui */}
                    <div className="space-y-1.5 border-t border-white/10 pt-2">
                      <div className="flex items-center justify-between gap-2 text-[10.5px] text-white/65">
                        <span>Quer escolher o ponto exato andando no Google Maps?</span>
                        <a
                          href={`https://www.google.com/maps/@${windowDraftView.lat},${windowDraftView.lng},3a,75y,${windowDraftView.heading}h,90t/data=!3m6!1e1!3m4!1s!2e0!7i16384!8i8192`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex shrink-0 items-center gap-1 font-bold text-amber-300 hover:underline"
                        >
                          <ExternalLink size={11} /> Abrir Street View
                        </a>
                      </div>
                      <div className="flex gap-1.5">
                        <input
                          type="text"
                          value={windowUrlPaste}
                          onChange={(e) => setWindowUrlPaste(e.target.value)}
                          placeholder="Cole o link do Google Street View aqui pra pegar local + ângulo exatos..."
                          className="flex-1 rounded-lg border border-white/15 bg-black/45 px-2.5 py-1.5 text-[11px] text-white placeholder:text-white/40 focus:border-amber-400 focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const parsed = parseGoogleStreetViewUrl(windowUrlPaste);
                            if (!parsed) {
                              setWindowSearchError(
                                "Link inválido: abra o Street View, caminhe até o ponto exato e copie o endereço da barra do navegador (que contém @lat,lng).",
                              );
                              return;
                            }
                            setWindowSearchError(null);
                            setWindowDraftView((v) => ({
                              address: v?.address || "Local personalizado",
                              displayName: v?.displayName || `${parsed.lat}, ${parsed.lng}`,
                              lat: parsed.lat,
                              lng: parsed.lng,
                              heading: parsed.heading ?? v?.heading ?? 0,
                              pitch: parsed.pitch ?? v?.pitch ?? 0,
                            }));
                            setWindowUrlPaste("");
                          }}
                          className="rounded-lg bg-white/15 px-2.5 py-1.5 text-[11px] font-extrabold text-white hover:bg-white/25"
                        >
                          Usar link
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="rounded-2xl border border-dashed border-white/15 bg-black/25 px-4 py-6 text-center text-xs text-white/60">
                  Coloque seu endereço acima e clique em <strong>Buscar rua</strong> — o sistema calcula automaticamente o ângulo olhando de dentro da sua casa pra rua no Google Street View!
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                {room.windowView ? (
                  <button
                    type="button"
                    onClick={() => {
                      setRoom((prev) => ({ ...prev, windowView: null, windowOpen: false }));
                      setWindowDraftView(null);
                      setWindowEditorOpen(false);
                      setRoomToast("🌙 Janela voltou pro céu noturno padrão!");
                    }}
                    className="rounded-xl bg-white/10 px-3 py-2 text-xs font-bold text-white/80 hover:bg-white/20"
                  >
                    🌙 Céu noturno padrão
                  </button>
                ) : (
                  <span />
                )}

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setWindowEditorOpen(false)}
                    className="rounded-xl bg-white/10 px-3.5 py-2 text-xs font-bold text-white/80 hover:bg-white/20"
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    disabled={!windowDraftView}
                    onClick={() => {
                      if (!windowDraftView) return;
                      setWindowHeadingOffset(0);
                      setWindowPitchOffset(0);
                      setRoom((prev) => ({
                        ...prev,
                        windowView: windowDraftView,
                        windowOpen: true,
                      }));
                      setWindowEditorOpen(false);
                      setRoomToast("🪟 Vista da rua salva e janela aberta! Clique na janela pra girar a vista quando quiser!");
                    }}
                    className="rounded-xl bg-emerald-400 px-4 py-2 text-xs font-extrabold text-[#0b1713] shadow hover:brightness-105 disabled:opacity-45"
                  >
                    ✅ Salvar vista e abrir janela
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* EFEITO VISUAL DO OLHO MÁGICO DA PORTA (100% preto sólido fora do círculo amarelo + lente óptica interna!) */}
        {peepholeOpen && (
          <div className="pointer-events-none absolute inset-0 z-45 overflow-hidden">
            {/* Círculo amarelo do olho mágico com sombra externa gigante 100% preta sólida: nada fora do círculo aparece! */}
            <div
              className="absolute top-1/2 left-1/2 h-[min(78vmin,640px)] w-[min(78vmin,640px)] -translate-x-1/2 -translate-y-1/2 rounded-full border-[6px] border-amber-500/80"
              style={{
                boxShadow:
                  "0 0 0 200vmax #000000, inset 0 0 46px 10px rgba(0,0,0,0.88), inset 0 0 12px 2px rgba(245,158,11,0.22)",
              }}
            />

            <div className="pointer-events-auto absolute top-4 left-1/2 flex -translate-x-1/2 items-center gap-2 rounded-full bg-black/90 px-4 py-2 text-xs font-extrabold text-amber-200 shadow-2xl ring-1 ring-amber-400/50">
              <Eye size={14} className="text-amber-300" />
              <span>Olho Mágico · Arraste pra olhar pro lado dentro do quarto</span>
            </div>

            <button
              type="button"
              onClick={() => controllerRef.current?.setPeepholeMode(false)}
              className="pointer-events-auto absolute bottom-6 left-1/2 inline-flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-white px-5 py-2.5 text-xs font-extrabold text-[#141a38] shadow-2xl hover:bg-amber-200"
            >
              <X size={14} /> Sair do olho mágico
            </button>
          </div>
        )}

        {/* MODAL DO GUARDA-ROUPAS 3D (camisas, regatas, moletons, casacos, sobretudo, calças, bermudas, óculos, boné, chapéu + cabide!) */}
        {!readOnly && wardrobeOpen && myProfile && (
          <WardrobeModal
            profile={myProfile}
            friends={friends}
            unclaimedClothingGiftsCount={unclaimedClothingGifts.length}
            wardrobeStyle={room.wardrobeStyle ?? "dark-walnut"}
            wardrobeColor={room.wardrobeColor ?? null}
            savedExtraGarments={room.savedExtraGarments ?? []}
            equippedExtras={room.equippedExtras}
            onSaveExtraGarments={(nextItems, nextEq, toastMsg) => {
              setRoom((prev) => ({
                ...prev,
                savedExtraGarments: nextItems,
                equippedExtras: nextEq,
              }));
              if (toastMsg) setRoomToast(toastMsg);
            }}
            onChangeWardrobeAppearance={({ style, color }) => {
              setRoom((prev) => ({
                ...prev,
                wardrobeStyle: style,
                wardrobeColor: color,
              }));
            }}
            isUnlimited={isUnlimited}
            coinsBalance={economySummary.coinsBalance}
            shirtsRemaining={economySummary.shirtsRemaining}
            shortsRemaining={economySummary.shortsRemaining}
            pantsRemaining={economySummary.pantsRemaining}
            onConsumeGarmentSlot={consumeGarmentSlot}
            onBuyGarmentSlot={(kind) => handleBuyShopItem(kind)}
            onClose={() => setWardrobeOpen(false)}
            onSaved={(updated, toastMsg) => {
              onProfileUpdated?.(updated);
              syncMyMirrorAvatar(controllerRef.current, updated);
              if (toastMsg) setRoomToast(toastMsg);
            }}
            onMoveWardrobe={() => {
              setPlacingFurniture({ id: "wardrobe", rotY: room.furniture.wardrobe.rotY });
              setRoomToast("Clique no chão pra mover o Guarda-roupas. Use Q/E pra girar!");
            }}
            onLookInMirror={() => {
              setMirrorBarOpen(true);
              controllerRef.current?.focusMirror();
            }}
            onGoToDoorGift={() => {
              controllerRef.current?.focusDoor();
              controllerRef.current?.triggerDoorOpen(16);
              setRoomToast("🎁 A porta abriu! Clique na caixa de presente atrás da porta pra abrir!");
            }}
          />
        )}

        {/* MODAL INTERATIVO DE ACTION FIGURE (clicar no Action Figure principal abre este menu pra editar ou criar outros!) */}
        {figureDialog && (
          <div
            className="absolute inset-0 z-40 flex items-center justify-center bg-black/65 p-4 backdrop-blur-xs"
            onClick={() => {
              setDefaultFigureDeleteWarn(false);
              setFigureDialog(null);
            }}
          >
            <div
              className="max-h-[90%] w-full max-w-md space-y-3 overflow-y-auto rounded-3xl bg-[#15131f] p-4 text-white shadow-2xl ring-1 ring-amber-400/35"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-[family-name:var(--font-display)] flex items-center gap-1.5 text-base font-extrabold text-amber-300">
                    <Sparkles size={16} />
                    Action Figure
                  </h3>
                  <p className="text-[11px] text-white/65">
                    Crie qualquer Action Figure e coloque onde quiser no quarto!
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setDefaultFigureDeleteWarn(false);
                    setFigureDialog(null);
                  }}
                  className="rounded-full bg-white/10 p-1.5 text-white/70 hover:text-white"
                >
                  <X size={16} />
                </button>
              </div>

              {selectedFigure?.preset === "agumon" && (
                <div className="rounded-2xl bg-rose-500/15 p-3 text-xs leading-relaxed text-rose-100 ring-1 ring-rose-400/40">
                  <p className="font-extrabold text-rose-300">
                    ❗ Criador de Action Figure (Fixo do Quarto)
                  </p>
                  <p className="mt-1 text-[11px] text-white/85">
                    O <b>Criador de Action Figure</b> não pode ser excluído nem dado de presente — ele serve justamente para você <b>criar o Action Figure 3D do personagem que quiser</b> e pode ser movido livremente pelo quarto!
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

                  {defaultFigureDeleteWarn &&
                    (selectedFigure.preset === "agumon" ||
                      selectedFigure.id === "fig-agumon-default") && (
                      <div className="rounded-2xl bg-rose-500/20 p-3 text-xs font-bold text-rose-200 ring-1 ring-rose-400/50">
                        ⚠️ Esse action figure nao pode ser exclui-do, pois você precisa dele para fazer outros action figures
                      </div>
                    )}

                  <div className="flex items-center justify-between border-t border-white/10 pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        if (
                          selectedFigure.preset === "agumon" ||
                          selectedFigure.id === "fig-agumon-default"
                        ) {
                          setDefaultFigureDeleteWarn(true);
                          setRoomToast(
                            "Esse action figure nao pode ser exclui-do, pois você precisa dele para fazer outros action figures",
                          );
                          return;
                        }
                        setRoom((prev) => ({
                          ...prev,
                          actionFigures: prev.actionFigures.filter(
                            (f) => f.id !== selectedFigure.id,
                          ),
                        }));
                        setDefaultFigureDeleteWarn(false);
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
                  {/* SELETOR DOS 2 PASSES MENSAIS GRÁTIS DE ACTION FIGURE 3D */}
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setFigureCreateMode("personal");
                        setFigureError(null);
                      }}
                      className={`rounded-2xl p-2.5 text-left transition ${
                        figureCreateMode === "personal"
                          ? "bg-amber-400/20 ring-2 ring-[#ffb627]"
                          : "bg-white/6 ring-1 ring-white/10 hover:bg-white/10"
                      }`}
                    >
                      <p className="text-[11px] font-extrabold text-[#fde68a]">
                        🗿 Pra Meu Quarto
                      </p>
                      <p className="mt-0.5 text-[10px] text-white/70">
                        {isUnlimited
                          ? "👑 Criador · ∞ Livre"
                          : economySummary.monthlyPersonalFigureAvailable
                            ? "✅ 1 grátis este mês!"
                            : economySummary.extraFiguresRemaining > 0
                              ? `✅ ${economySummary.extraFiguresRemaining} extra(s) comprado(s)`
                              : `🔒 Usado · renova em ${daysUntilNextMonth()}d`}
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setFigureCreateMode("gift-monthly");
                        setFigureError(null);
                      }}
                      className={`rounded-2xl p-2.5 text-left transition ${
                        figureCreateMode === "gift-monthly"
                          ? "bg-pink-500/22 ring-2 ring-pink-400"
                          : "bg-white/6 ring-1 ring-white/10 hover:bg-white/10"
                      }`}
                    >
                      <p className="text-[11px] font-extrabold text-pink-200">
                        🎁 Presente Grátis / Mês
                      </p>
                      <p className="mt-0.5 text-[10px] text-white/70">
                        {isUnlimited
                          ? "👑 Nasce embrulhado!"
                          : economySummary.monthlyGiftFigureAvailable
                            ? "✅ 1 grátis/mês (embrulhado!)"
                            : `🔒 Usado · renova em ${daysUntilNextMonth()}d`}
                      </p>
                    </button>
                  </div>

                  {figureCreateMode === "gift-monthly" && (
                    <div className="rounded-xl bg-pink-500/14 px-3 py-2 text-[10.5px] leading-snug text-pink-100 ring-1 ring-pink-400/40">
                      🎁 <b>Exclusivo para presentear:</b> se colocar em cima da mesa ou prateleira, ele fica{" "}
                      <b>embrulhado na caixa de presente</b> e você não consegue desembrulhar — é obrigatório mandar pra um amigo!
                    </div>
                  )}

                  {!isUnlimited &&
                    figureCreateMode === "personal" &&
                    economySummary.totalPersonalFiguresAvailable <= 0 && (
                      <div className="flex items-center justify-between gap-2 rounded-xl bg-amber-500/15 px-3 py-2 text-[11px] ring-1 ring-amber-400/45">
                        <span className="font-bold text-amber-100">
                          Passe mensal já usado! Quer criar outro agora?
                        </span>
                        <button
                          type="button"
                          disabled={economySummary.coinsBalance < ECONOMY_PRICES.figure}
                          onClick={() => handleBuyShopItem("figure")}
                          className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#ffb627] px-2.5 py-1 text-[10.5px] font-extrabold text-[#141a38] disabled:opacity-45"
                        >
                          +1 (<CoinIcon size={12} /> {ECONOMY_PRICES.figure})
                        </button>
                      </div>
                    )}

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
                    disabled={
                      !figureCutoutUrl ||
                      figureProcessingImg ||
                      (!isUnlimited &&
                        (figureCreateMode === "gift-monthly"
                          ? !economySummary.monthlyGiftFigureAvailable
                          : economySummary.totalPersonalFiguresAvailable <= 0))
                    }
                    onClick={handleConfirmCreateFigure}
                    className={`inline-flex w-full items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-extrabold shadow-lg disabled:opacity-45 ${
                      figureCreateMode === "gift-monthly"
                        ? "bg-pink-400 text-[#1b0816]"
                        : "bg-[#ffb627] text-[#141a38]"
                    }`}
                  >
                    {figureCreateMode === "gift-monthly" ? (
                      <>
                        <Gift size={14} /> Criar Embrulhado e deixar na mesa/quarto (só pra presentear!)
                      </>
                    ) : (
                      <>
                        <Sparkles size={14} /> Criar Action Figure 3D e escolher onde colocar
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    disabled={
                      !figureCutoutUrl ||
                      figureProcessingImg ||
                      (!isUnlimited &&
                        (figureCreateMode === "gift-monthly"
                          ? !economySummary.monthlyGiftFigureAvailable
                          : economySummary.totalPersonalFiguresAvailable <= 0))
                    }
                    onClick={() => {
                      const name = figurePrompt.trim() || "Action Figure";
                      const plaque = (figurePlaqueInput.trim() || name).toUpperCase().slice(0, 18);
                      setGiftRecipientId(friends[0]?.profile.userId ?? "");
                      setGiftErr(null);
                      setGiftWrapTarget({
                        figureName: name.slice(0, 48),
                        plaqueText: plaque,
                        imageUrl: figureCutoutUrl,
                        accentColor: figureAccentColor,
                        consumeMonthlyGiftPass: figureCreateMode === "gift-monthly",
                        consumePersonalFigurePass: figureCreateMode === "personal",
                      });
                    }}
                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-rose-500/22 py-2.5 text-xs font-extrabold text-rose-200 ring-1 ring-rose-400/45 hover:bg-rose-500/32 disabled:opacity-45"
                  >
                    <Gift size={14} />
                    Embrulhar em caixa de presente e mandar pra um amigo agora!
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

        {/* MODAL INTERATIVO DA TELA DO PC GAMER: Papel de parede + YouTube com som no monitor! */}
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
                    Monitor do PC Gamer
                  </h3>
                  <p className="text-[11px] text-white/60">
                    Troque o papel de parede HD ou rode vídeos do YouTube com som direto na tela!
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

              {/* Abas: Papel de Parede · YouTube no Monitor · Metas & Loja */}
              <div className="grid grid-cols-3 gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setPcTab("wallpaper");
                    setPcError(null);
                  }}
                  className={`inline-flex items-center justify-center gap-1 rounded-xl py-2 text-[11px] font-extrabold transition ${
                    pcTab === "wallpaper"
                      ? "bg-[#38bdf8] text-[#0b1326]"
                      : "bg-white/10 text-white/80 hover:bg-white/15"
                  }`}
                >
                  <Monitor size={13} /> Papel de parede
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPcTab("youtube");
                    setPcError(null);
                  }}
                  className={`inline-flex items-center justify-center gap-1 rounded-xl py-2 text-[11px] font-extrabold transition ${
                    pcTab === "youtube"
                      ? "bg-rose-500 text-white"
                      : "bg-rose-500/18 text-rose-200 ring-1 ring-rose-400/35 hover:bg-rose-500/28"
                  }`}
                >
                  <Youtube size={13} /> YouTube
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPcDialogOpen(false);
                    setGoalsModalOpen(true);
                  }}
                  className="inline-flex items-center justify-center gap-1 rounded-xl bg-amber-400/22 py-2 text-[11px] font-extrabold text-[#fde68a] ring-1 ring-amber-400/50 transition hover:bg-amber-400/32"
                >
                  {isUnlimited ? <Crown size={13} /> : <CoinIcon size={13} />}
                  Metas & Loja
                </button>
              </div>

              {pcTab === "youtube" ? (
                !isUnlimited && !economySummary.pcYoutubeUnlocked ? (
                  <div className="space-y-3 rounded-2xl bg-rose-500/12 p-4 text-center ring-1 ring-rose-400/40">
                    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-500/25 text-rose-300">
                      <Lock size={22} />
                    </div>
                    <h4 className="text-sm font-extrabold text-white">
                      YouTube no Monitor do PC (Bloqueado)
                    </h4>
                    <p className="text-xs leading-relaxed text-white/75">
                      Desbloqueie uma única vez pra rodar vídeos e lives do YouTube com som direto na tela 3D do seu PC (e seus amigos ouvem junto!).
                    </p>
                    <button
                      type="button"
                      disabled={economySummary.coinsBalance < ECONOMY_PRICES.pcYoutube}
                      onClick={() => handleBuyShopItem("pcYoutube")}
                      className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#ffb627] py-2.5 text-xs font-black text-[#141a38] shadow disabled:opacity-45"
                    >
                      <CoinIcon size={14} /> Desbloquear pra sempre ({ECONOMY_PRICES.pcYoutube}) · Saldo: <CoinIcon size={13} /> {economySummary.coinsBalance}
                    </button>
                    <p className="text-[10.5px] text-white/55">
                      (Trocar o papel de parede do PC continua 100% grátis!)
                    </p>
                  </div>
                ) : (
                <div className="space-y-3">
                  <div className="space-y-2 rounded-2xl bg-black/35 p-3 ring-1 ring-rose-500/30">
                    <p className="text-[11px] font-bold text-rose-200">
                      Cole o link de qualquer vídeo ou live do YouTube para tocar direto dentro do monitor 3D:
                    </p>
                    <input
                      type="url"
                      autoFocus
                      value={pcYtInput}
                      onChange={(e) => setPcYtInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") handleApplyPcYoutube();
                      }}
                      placeholder="https://www.youtube.com/watch?v=... ou youtu.be/..."
                      className="w-full rounded-xl border border-white/15 bg-black/45 px-3 py-2 text-xs text-white outline-none focus:border-rose-400"
                    />
                    <input
                      type="text"
                      value={pcYtTitleInput}
                      onChange={(e) => setPcYtTitleInput(e.target.value)}
                      placeholder="Nome curto opcional (ex.: Lo-Fi Gamer, Gameplay...)"
                      className="w-full rounded-xl border border-white/15 bg-black/45 px-3 py-1.5 text-xs text-white outline-none focus:border-rose-400"
                    />
                    <div className="flex flex-wrap gap-1.5">
                      <a
                        href="https://www.youtube.com"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-xl bg-white/10 px-2.5 py-1.5 text-[11px] font-bold text-white/90 hover:bg-white/18"
                      >
                        <ExternalLink size={12} /> Abrir YouTube pra escolher vídeo
                      </a>
                    </div>
                  </div>

                  {/* Sugestões rápidas pra testar na hora */}
                  <div className="space-y-1.5">
                    <p className="text-[11px] font-bold text-white/65">Ou teste agora com um clique:</p>
                    <div className="grid grid-cols-1 gap-1.5">
                      {[
                        {
                          title: "Lofi Girl · Beats pra jogar & relaxar",
                          url: "https://www.youtube.com/watch?v=jfKfPfyJRdk",
                        },
                        {
                          title: "Synthwave Radio · Beats gamer retrô",
                          url: "https://www.youtube.com/watch?v=4xDzrJKXOOY",
                        },
                        {
                          title: "Nintendo & RPG Relaxing Soundtrack",
                          url: "https://www.youtube.com/watch?v=sAtnfX6gQ2A",
                        },
                      ].map((preset) => (
                        <button
                          key={preset.url}
                          type="button"
                          onClick={() => handleApplyPcYoutube(preset.url, preset.title)}
                          className="flex items-center justify-between rounded-xl bg-white/8 px-3 py-2 text-left text-xs font-bold text-white/90 hover:bg-rose-500/20"
                        >
                          <span className="flex items-center gap-2 truncate">
                            <Play size={12} className="shrink-0 text-rose-400" />
                            <span className="truncate">{preset.title}</span>
                          </span>
                          <span className="text-[10px] font-extrabold text-rose-300">Tocar</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Controle de volume do PC */}
                  <div className="flex items-center justify-between gap-2 rounded-xl bg-white/6 px-3 py-2">
                    <span className="flex items-center gap-1.5 text-[11px] font-bold text-white/80">
                      <Volume2 size={14} className="text-rose-400" /> Volume do PC:
                    </span>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={room.pcYoutubeVolume ?? 65}
                      onChange={(e) => {
                        const v = Number(e.target.value);
                        setPcYtMuted(v === 0);
                        sendYouTubeCommand(v === 0 ? "mute" : "unMute");
                        sendYouTubeCommand("setVolume", [v]);
                        setRoom((prev) => ({ ...prev, pcYoutubeVolume: v }));
                      }}
                      className="h-1.5 w-32 cursor-pointer accent-rose-500"
                    />
                    <span className="min-w-[2.2rem] text-right text-xs font-extrabold text-rose-300">
                      {room.pcYoutubeVolume ?? 65}%
                    </span>
                  </div>

                  {pcError && <p className="text-[11px] font-semibold text-amber-300">{pcError}</p>}

                  <div className="flex items-center justify-between gap-2 pt-1">
                    {activePcYoutubeId ? (
                      <button
                        type="button"
                        onClick={() => {
                          handleStopPcYoutube();
                          setPcDialogOpen(false);
                        }}
                        className="rounded-xl bg-white/10 px-3 py-2 text-xs font-bold text-white/80 hover:bg-rose-500/25"
                      >
                        Desligar vídeo
                      </button>
                    ) : (
                      <span />
                    )}
                    <button
                      type="button"
                      onClick={() => handleApplyPcYoutube()}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-rose-500 px-4 py-2 text-xs font-extrabold text-white shadow hover:bg-rose-400"
                    >
                      <Play size={13} /> Rodar no monitor 3D!
                    </button>
                  </div>
                </div>
                )
              ) : (
              <>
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
                    <Globe size={13} />
                    {pcSearching ? "Buscando Google..." : "Procurar no Google"}
                  </button>
                  <a
                    href={`https://www.google.com/search?tbm=isch&q=${encodeURIComponent(
                      pcQuery.trim() || "wallpaper gamer 4k",
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-xl bg-white/10 px-2.5 py-1.5 text-xs font-bold text-white/90 hover:bg-white/18"
                  >
                    <ExternalLink size={12} /> Abrir Google Imagens
                  </a>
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
              </>
              )}
            </div>
          </div>
        )}

        {/* MODAL DO CELULAR 3D NO CRIADO-MUDO: SPOTIFY & DEEZER (pra você e seus amigos no quarto ouvirem juntos!) */}
        {phoneDialogOpen && (
          <div
            className="absolute inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
            onClick={() => setPhoneDialogOpen(false)}
          >
            <div
              className="max-h-[92%] w-full max-w-sm space-y-3 overflow-y-auto rounded-[2rem] border-4 border-[#272a38] bg-gradient-to-b from-[#131724] via-[#111320] to-[#0a0c14] p-4 text-white shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Notch estilo smartphone */}
              <div className="mx-auto h-3 w-20 rounded-full bg-black/80 ring-1 ring-white/10" />

              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-[family-name:var(--font-display)] flex items-center gap-1.5 text-base font-extrabold text-emerald-300">
                    <Smartphone size={16} /> Celular do Quarto
                  </h3>
                  <p className="text-[11px] text-white/60">
                    {readOnly
                      ? "Ouça no Spotify, Deezer ou YouTube Music o que está tocando no quarto!"
                      : "Coloque músicas do Spotify, Deezer ou YouTube Music pra ouvir junto com seus amigos!"}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setPhoneDialogOpen(false)}
                  className="rounded-full bg-white/10 p-1.5 text-white/70 hover:text-white"
                >
                  <X size={15} />
                </button>
              </div>

              {readOnly ? (
                room.bedsideMusic && activeBedsideEmbed ? (
                  <div className="space-y-2.5">
                    <div className="rounded-2xl bg-white/6 p-2.5 text-xs">
                      <p className="font-extrabold text-emerald-300">
                        <Music size={13} className="mr-1 inline" />
                        {room.bedsideMusic.title || "Música do quarto"}
                      </p>
                      <p className="mt-0.5 text-[11px] text-white/60">
                        Clique em ▶ no player abaixo pra ouvir junto (se estiver logado no{" "}
                        {room.bedsideMusic.provider === "spotify" ? "Spotify" : "Deezer"}, toca completa!).
                      </p>
                    </div>
                    <iframe
                      src={activeBedsideEmbed.embedUrl}
                      title="Música do Quarto"
                      allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                      className="w-full rounded-2xl border-0"
                      style={{ height: room.bedsideMusic.provider === "spotify" ? 152 : 180 }}
                    />
                  </div>
                ) : (
                  <p className="rounded-2xl bg-white/6 p-4 text-center text-xs text-white/65">
                    Nenhuma música tocando no celular do dono no momento.
                  </p>
                )
              ) : !isUnlimited && !economySummary.bedsideMusicUnlocked ? (
                <div className="space-y-3 rounded-2xl bg-emerald-500/12 p-4 text-center ring-1 ring-emerald-400/40">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500/20 text-emerald-300">
                    <Lock size={22} />
                  </div>
                  <h4 className="text-sm font-extrabold text-white">
                    Celular Spotify & Deezer (Bloqueado)
                  </h4>
                  <p className="text-xs leading-relaxed text-white/75">
                    Desbloqueie uma única vez pra conectar suas músicas e playlists do Spotify ou Deezer no celular do criado-mudo e ouvir junto com seus amigos no quarto!
                  </p>
                  <button
                    type="button"
                    disabled={economySummary.coinsBalance < ECONOMY_PRICES.bedsideMusic}
                    onClick={() => handleBuyShopItem("bedsideMusic")}
                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#ffb627] py-2.5 text-xs font-black text-[#141a38] shadow disabled:opacity-45"
                  >
                    <CoinIcon size={14} /> Desbloquear pra sempre ({ECONOMY_PRICES.bedsideMusic}) · Saldo: <CoinIcon size={13} /> {economySummary.coinsBalance}
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  {/* Seletor Spotify vs Deezer vs YouTube Music */}
                  <div className="grid grid-cols-3 gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setPhoneProviderTab("ytmusic");
                        setPhoneError(null);
                      }}
                      className={`rounded-xl py-2 text-[11px] font-extrabold transition ${
                        phoneProviderTab === "ytmusic"
                          ? "bg-rose-600 text-white shadow"
                          : "bg-white/10 text-white/80 hover:bg-white/15"
                      }`}
                    >
                      ▶ YT Music
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setPhoneProviderTab("spotify");
                        setPhoneError(null);
                      }}
                      className={`rounded-xl py-2 text-[11px] font-extrabold transition ${
                        phoneProviderTab === "spotify"
                          ? "bg-[#1db954] text-[#04170a] shadow"
                          : "bg-white/10 text-white/80 hover:bg-white/15"
                      }`}
                    >
                      🎧 Spotify
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setPhoneProviderTab("deezer");
                        setPhoneError(null);
                      }}
                      className={`rounded-xl py-2 text-[11px] font-extrabold transition ${
                        phoneProviderTab === "deezer"
                          ? "bg-purple-500 text-white shadow"
                          : "bg-white/10 text-white/80 hover:bg-white/15"
                      }`}
                    >
                      🎵 Deezer
                    </button>
                  </div>

                  <div className="space-y-2 rounded-2xl bg-white/6 p-3">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[11px] font-bold text-white/80">
                        1. Abra sua conta{" "}
                        {phoneProviderTab === "spotify"
                          ? "Spotify"
                          : phoneProviderTab === "ytmusic"
                            ? "YouTube Music"
                            : "Deezer"}{" "}
                        e copie o link da música ou playlist:
                      </p>
                    </div>
                    <a
                      href={
                        phoneProviderTab === "spotify"
                          ? "https://open.spotify.com/"
                          : phoneProviderTab === "ytmusic"
                            ? "https://music.youtube.com/"
                            : "https://www.deezer.com/"
                      }
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`inline-flex w-full items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-extrabold ${
                        phoneProviderTab === "spotify"
                          ? "bg-[#1db954]/20 text-[#86efac] ring-1 ring-[#1db954]/50 hover:bg-[#1db954]/30"
                          : phoneProviderTab === "ytmusic"
                            ? "bg-rose-500/20 text-rose-200 ring-1 ring-rose-400/50 hover:bg-rose-500/30"
                            : "bg-purple-500/20 text-purple-200 ring-1 ring-purple-400/50 hover:bg-purple-500/30"
                      }`}
                    >
                      <ExternalLink size={13} />
                      Abrir{" "}
                      {phoneProviderTab === "spotify"
                        ? "Spotify"
                        : phoneProviderTab === "ytmusic"
                          ? "YouTube Music"
                          : "Deezer"}
                    </a>

                    <p className="pt-1 text-[11px] font-bold text-white/80">
                      2. Cole o link da música, álbum ou playlist aqui:
                    </p>
                    <input
                      type="url"
                      value={phoneLinkInput}
                      onChange={(e) => setPhoneLinkInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") handleApplyBedsideMusic();
                      }}
                      placeholder={
                        phoneProviderTab === "spotify"
                          ? "https://open.spotify.com/playlist/... ou /track/..."
                          : phoneProviderTab === "ytmusic"
                            ? "https://music.youtube.com/watch?v=... ou /playlist?list=..."
                            : "https://www.deezer.com/br/playlist/... ou /track/..."
                      }
                      className="w-full rounded-xl border border-white/15 bg-black/45 px-3 py-2 text-xs text-white outline-none focus:border-emerald-400"
                    />
                    <input
                      type="text"
                      value={phoneTitleInput}
                      onChange={(e) => setPhoneTitleInput(e.target.value)}
                      placeholder="Nome exibido na telinha do celular (opcional)"
                      className="w-full rounded-xl border border-white/15 bg-black/45 px-3 py-1.5 text-xs text-white outline-none focus:border-emerald-400"
                    />
                  </div>

                  {/* Playlists prontas pra testar na hora */}
                  <div className="space-y-1.5">
                    <p className="text-[10.5px] font-bold text-white/60">
                      Ou teste agora com 1 clique (
                      {phoneProviderTab === "spotify"
                        ? "Spotify"
                        : phoneProviderTab === "ytmusic"
                          ? "YouTube Music"
                          : "Deezer"}
                      ):
                    </p>
                    <div className="grid grid-cols-1 gap-1.5">
                      {(phoneProviderTab === "spotify"
                        ? [
                            {
                              title: "Lofi Beats · Gamer Chill",
                              url: "https://open.spotify.com/playlist/37i9dQZF1DWWQRwui0ExPn",
                            },
                            {
                              title: "Top Gaming Tracks",
                              url: "https://open.spotify.com/playlist/37i9dQZF1DWTyiBJ6yEqeu",
                            },
                          ]
                        : phoneProviderTab === "ytmusic"
                          ? [
                              {
                                title: "Lofi Girl · Beats to Relax/Play (YT Music)",
                                url: "https://music.youtube.com/watch?v=jfKfPfyJRdk",
                              },
                              {
                                title: "Synthwave Radio · Gamer Chill (YT Music)",
                                url: "https://music.youtube.com/watch?v=4xDzrJKXOOY",
                              },
                            ]
                          : [
                              {
                                title: "Lo-Fi Chill Beats (Deezer)",
                                url: "https://www.deezer.com/br/playlist/6546848244",
                              },
                              {
                                title: "Gaming Hits (Deezer)",
                                url: "https://www.deezer.com/br/playlist/1111142221",
                              },
                            ]
                      ).map((pl) => (
                        <button
                          key={pl.url}
                          type="button"
                          onClick={() =>
                            handleApplyBedsideMusic(phoneProviderTab, pl.url, pl.title)
                          }
                          className="flex items-center justify-between rounded-xl bg-white/8 px-3 py-2 text-left text-xs font-bold text-white/90 hover:bg-white/15"
                        >
                          <span className="flex items-center gap-1.5 truncate">
                            <Music size={12} className="shrink-0 text-emerald-300" />
                            <span className="truncate">{pl.title}</span>
                          </span>
                          <span className="text-[10px] font-extrabold text-emerald-300">Tocar</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {phoneError && (
                    <p className="text-[11px] font-semibold text-amber-300">{phoneError}</p>
                  )}

                  <p className="text-[10px] leading-snug text-white/55">
                    Dica: estando logado na sua conta Spotify ou Deezer no navegador, o player toca suas músicas completas e continua tocando no cantinho enquanto você e seus amigos andam pelo quarto!
                  </p>

                  <div className="flex items-center justify-between gap-2 pt-1">
                    {room.bedsideMusic ? (
                      <button
                        type="button"
                        onClick={() => {
                          handleStopBedsideMusic();
                          setPhoneDialogOpen(false);
                        }}
                        className="rounded-xl bg-white/10 px-3 py-2 text-xs font-bold text-white/80 hover:bg-rose-500/25"
                      >
                        Desligar
                      </button>
                    ) : (
                      <span />
                    )}
                    <button
                      type="button"
                      onClick={() => handleApplyBedsideMusic()}
                      className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-extrabold shadow ${
                        phoneProviderTab === "spotify"
                          ? "bg-[#1db954] text-[#04170a]"
                          : "bg-purple-500 text-white"
                      }`}
                    >
                      <Play size={13} /> Tocar no quarto!
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* MODAL DE PRESENTE EMBRULHADO LACRADO (PASSE MENSAL DE PRESENTE: NÃO PODE DESEMBRULHAR, SÓ ENVIAR PRA AMIGO!) */}
        {!readOnly && wrappedGiftFigureId && (() => {
          const wFig = room.actionFigures.find((f) => f.id === wrappedGiftFigureId);
          if (!wFig) return null;
          return (
            <div
              className="absolute inset-0 z-50 flex items-center justify-center bg-black/72 p-4 backdrop-blur-xs"
              onClick={() => setWrappedGiftFigureId(null)}
            >
              <div
                className="w-full max-w-sm space-y-3 rounded-3xl bg-[#181429] p-5 text-white shadow-2xl ring-1 ring-pink-400/55"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-center justify-between">
                  <h3 className="font-[family-name:var(--font-display)] flex items-center gap-2 text-base font-extrabold text-pink-200">
                    <Gift size={18} className="text-pink-400" /> Caixa de Presente Lacrada
                  </h3>
                  <button
                    type="button"
                    onClick={() => setWrappedGiftFigureId(null)}
                    className="rounded-full bg-white/10 p-1.5 text-white/75 hover:text-white"
                  >
                    <X size={15} />
                  </button>
                </div>

                <div className="rounded-2xl bg-pink-500/14 p-3 text-xs leading-relaxed text-pink-100 ring-1 ring-pink-400/35">
                  <p className="font-extrabold text-white">
                    🎁 {wFig.name}
                  </p>
                  <p className="mt-1 text-[11px] text-white/80">
                    Este Action Figure foi criado com seu <b>Passe Mensal de Presente</b>. Ele fica embrulhado e{" "}
                    <b>não pode ser desembrulhado por você</b> — escolha um amigo para enviar!
                  </p>
                </div>

                <div className="space-y-2">
                  <button
                    type="button"
                    onClick={() => {
                      setWrappedGiftFigureId(null);
                      setGiftRecipientId(friends[0]?.profile.userId ?? "");
                      setGiftErr(null);
                      setGiftWrapTarget({
                        figureName: wFig.name,
                        plaqueText: wFig.plaqueText,
                        imageUrl: wFig.imageUrl ?? null,
                        accentColor: wFig.accentColor,
                        sourceFigureId: wFig.id,
                      });
                    }}
                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-pink-500 to-rose-500 py-2.5 text-xs font-extrabold text-white shadow-lg"
                  >
                    <Send size={14} /> Enviar este presente para um amigo!
                  </button>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        const { x: _x, y: _y, z: _z, rotY: _r, ...rest } = wFig;
                        setWrappedGiftFigureId(null);
                        setPendingFigure({
                          mode: "move",
                          movingId: wFig.id,
                          figure: rest,
                        });
                        setRoomToast("Clique em outra superfície pra mover o presente embrulhado!");
                      }}
                      className="inline-flex items-center justify-center gap-1 rounded-xl bg-white/10 py-2 text-xs font-bold text-white/90 hover:bg-white/18"
                    >
                      <Move size={13} /> Mover caixa
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setRoom((prev) => ({
                          ...prev,
                          actionFigures: prev.actionFigures.filter((f) => f.id !== wFig.id),
                        }));
                        setWrappedGiftFigureId(null);
                        setRoomToast("Presente embrulhado removido do quarto.");
                      }}
                      className="inline-flex items-center justify-center gap-1 rounded-xl bg-rose-500/20 py-2 text-xs font-bold text-rose-200 ring-1 ring-rose-400/35 hover:bg-rose-500/30"
                    >
                      <Trash2 size={13} /> Jogar fora
                    </button>
                  </div>
                </div>
              </div>
            </div>
          );
        })()}

        {/* MODAL DE METAS, MOEDINHAS (🪙), LOJA DE DESBLOQUEIOS & PAINEL DO CRIADOR */}
        {!readOnly && goalsModalOpen && (
          <RoomGoalsShopModal
            economy={economy}
            summary={economySummary}
            validCollectionCount={validCollectionIds.length}
            totalCollectionCount={games.length}
            isCreatorAccount={isCreatorAccount}
            simulateRegularUser={simulateRegularUser}
            onToggleSimulateRegular={() => setSimulateRegularUser((v) => !v)}
            onBuyItem={handleBuyShopItem}
            onClose={() => setGoalsModalOpen(false)}
            onToast={(msg) => setRoomToast(msg)}
          />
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

            <div className="grid grid-cols-2 gap-1.5 px-5 pt-3">
              <button
                type="button"
                onClick={() => setDrawerTab("collection")}
                className={`rounded-xl py-2 text-xs font-extrabold transition ${
                  drawerTab === "collection"
                    ? "bg-[#ffb627] text-[#141a38] shadow"
                    : "bg-[var(--surface-2)] text-[var(--dim)] hover:text-[var(--text)]"
                }`}
              >
                📦 Minha coleção ({games.length})
              </button>
              <button
                type="button"
                onClick={() => {
                  setDrawerTab("zerar");
                  setWishError(null);
                  setWishResults([]);
                  setWishBackResults([]);
                }}
                className={`rounded-xl py-2 text-xs font-extrabold transition ${
                  drawerTab === "zerar"
                    ? "bg-[#fb7185] text-[#141a38] shadow"
                    : "bg-[var(--surface-2)] text-[var(--dim)] hover:text-[var(--text)]"
                }`}
              >
                🎮 Quero zerar ({wishCounts.zerar})
              </button>
              <button
                type="button"
                onClick={() => {
                  setDrawerTab("assistir");
                  setWishError(null);
                  setWishResults([]);
                  setWishBackResults([]);
                  setWishFormat("auto");
                }}
                className={`rounded-xl py-2 text-xs font-extrabold transition ${
                  drawerTab === "assistir"
                    ? "bg-[#38bdf8] text-[#0c1a2e] shadow"
                    : "bg-[var(--surface-2)] text-[var(--dim)] hover:text-[var(--text)]"
                }`}
              >
                📺 Quero assistir ({wishCounts.assistir})
              </button>
              <button
                type="button"
                onClick={() => {
                  setDrawerTab("ler");
                  setWishError(null);
                  setWishResults([]);
                  setWishBackResults([]);
                  setWishExcerpt(null);
                }}
                className={`rounded-xl py-2 text-xs font-extrabold transition ${
                  drawerTab === "ler"
                    ? "bg-[#34d399] text-[#0c1f16] shadow"
                    : "bg-[var(--surface-2)] text-[var(--dim)] hover:text-[var(--text)]"
                }`}
              >
                📚 Quero ler ({wishCounts.ler})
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
                  placeholder="Filtrar jogos, filmes, animes, séries ou doramas…"
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-2)] py-2 pr-3 pl-9 text-sm outline-none focus:border-[var(--accent)]"
                />
              </label>

              {drawerTab === "collection" && (
                <div className="flex flex-wrap gap-1">
                  <button
                    type="button"
                    onClick={() => setDrawerMediaFilter("all")}
                    className={`rounded-full px-2.5 py-1 text-[11px] font-extrabold transition ${
                      drawerMediaFilter === "all"
                        ? "bg-[var(--accent)] text-[var(--on-accent)]"
                        : "bg-[var(--surface-2)] text-[var(--dim)] hover:text-[var(--text)]"
                    }`}
                  >
                    Tudo ({games.length})
                  </button>
                  {MEDIA_NICHES.map((n) => {
                    const c = games.filter((g) => (g.mediaType ?? "games") === n.key).length;
                    if (c === 0 && n.key !== "games") return null;
                    return (
                      <button
                        key={n.key}
                        type="button"
                        onClick={() => setDrawerMediaFilter(n.key)}
                        className={`rounded-full px-2.5 py-1 text-[11px] font-extrabold transition ${
                          drawerMediaFilter === n.key
                            ? "bg-[var(--accent)] text-[var(--on-accent)]"
                            : "bg-[var(--surface-2)] text-[var(--dim)] hover:text-[var(--text)]"
                        }`}
                      >
                        {n.emoji} {n.label} ({c})
                      </button>
                    );
                  })}
                </div>
              )}

              {drawerTab === "collection" ? (
                <ul className="space-y-2">
                  {filteredCollection.map((g) => {
                    const existingPlacement = room.placements.find(
                      (p) => p.source === "collection" && p.gameId === g.id,
                    );
                    const isInRoom = Boolean(existingPlacement);
                    const placedShelf = placedCollectionMap.get(g.id);
                    const cover = coverOf(g);
                    const sb = sectionBadge(g.section, g.mediaType);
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
                            {isInRoom && (
                              <span className="font-bold text-emerald-400">
                                {existingPlacement?.freePos
                                  ? "· No quarto"
                                  : placedShelf != null
                                    ? `· Na P${placedShelf + 1}`
                                    : "· No quarto"}
                              </span>
                            )}
                          </div>
                        </div>
                        {isInRoom ? (
                          <button
                            type="button"
                            onClick={() => {
                              setDrawerOpen(false);
                              if (existingPlacement) {
                                setInspectingUid(existingPlacement.uid);
                                setHandCaseOpen(false);
                                setHandMediaPulled(false);
                              }
                            }}
                            title="Já está guardado no quarto! Clique pra pegar na mão"
                            className="shrink-0 rounded-xl bg-emerald-500/20 px-3 py-1.5 text-xs font-extrabold text-emerald-300 ring-1 ring-emerald-400/60 transition hover:bg-emerald-500/30"
                          >
                            ✓ Guardado
                          </button>
                        ) : (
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
                              setRoomToast(
                                `Clica em qualquer ponto da madeira pra colocar “${g.title}”!`,
                              );
                            }}
                            className="shrink-0 rounded-xl bg-[var(--accent)] px-3 py-1.5 text-xs font-extrabold text-[var(--on-accent)]"
                          >
                            Colocar
                          </button>
                        )}
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <div className="space-y-4">
                  <div className="space-y-2.5 rounded-2xl bg-[var(--surface-2)]/80 p-3.5 ring-1 ring-[var(--border)]/50">
                    <p
                      className={`flex items-center gap-1.5 text-xs font-extrabold tracking-wide uppercase ${
                        drawerTab === "assistir"
                          ? "text-[#38bdf8]"
                          : drawerTab === "ler"
                            ? "text-[#34d399]"
                            : "text-[#fb7185]"
                      }`}
                    >
                      <Sparkles size={14} />
                      {drawerTab === "assistir"
                        ? "Novo filme, anime, série ou dorama pra assistir"
                        : drawerTab === "ler"
                          ? "Novo livro, mangá ou HQ pra ler"
                          : "Novo jogo que quero zerar"}
                    </p>

                    {drawerTab === "assistir" && (
                      <div className="grid grid-cols-4 gap-1">
                        {(
                          [
                            ["filmes", "🎬 Filme"],
                            ["animes", "🍥 Anime"],
                            ["series", "📺 Série"],
                            ["doramas", "🌸 Dorama"],
                          ] as const
                        ).map(([k, lbl]) => (
                          <button
                            key={k}
                            type="button"
                            onClick={() => {
                              setWishWatchSub(k);
                              setWishFormat("auto");
                            }}
                            className={`rounded-xl py-1.5 text-[11px] font-extrabold transition ${
                              wishWatchSub === k
                                ? "bg-[#38bdf8] text-[#0c1a2e]"
                                : "bg-[var(--surface)] text-[var(--dim)]"
                            }`}
                          >
                            {lbl}
                          </button>
                        ))}
                      </div>
                    )}

                    {drawerTab === "ler" && (
                      <div className="grid grid-cols-3 gap-1.5">
                        {(
                          [
                            ["livro", "📖 Livro"],
                            ["manga", "🍥 Mangá"],
                            ["hq", "💥 HQ"],
                          ] as const
                        ).map(([k, lbl]) => (
                          <button
                            key={k}
                            type="button"
                            onClick={() => {
                              setWishReadSub(k);
                              if (k === "livro") setWishIssueNumber("");
                            }}
                            className={`rounded-xl py-1.5 text-xs font-extrabold transition ${
                              wishReadSub === k
                                ? "bg-[#34d399] text-[#0c1f16]"
                                : "bg-[var(--surface)] text-[var(--dim)]"
                            }`}
                          >
                            {lbl}
                          </button>
                        ))}
                      </div>
                    )}

                    <input
                      type="text"
                      value={wishTitle}
                      onChange={(e) => setWishTitle(e.target.value)}
                      placeholder={
                        drawerTab === "assistir"
                          ? "Nome (ex.: Attack on Titan, Breaking Bad, Round 6…)"
                          : drawerTab === "ler"
                            ? "Nome (ex.: One Piece, Berserk, Batman Absoluto, Duna…)"
                            : "Nome do jogo (ex.: Chrono Trigger, Silent Hill 2…)"
                      }
                      className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm outline-none focus:border-[#fb7185]"
                    />

                    {drawerTab === "ler" && (wishReadSub === "manga" || wishReadSub === "hq") && (
                      <input
                        type="text"
                        value={wishIssueNumber}
                        onChange={(e) => setWishIssueNumber(e.target.value)}
                        placeholder={
                          wishReadSub === "manga"
                            ? "Nº do Volume (opcional — ex.: 64)"
                            : "Nº da Edição (opcional — ex.: 1)"
                        }
                        className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs outline-none focus:border-[#34d399]"
                      />
                    )}

                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        value={wishPlatform}
                        onChange={(e) => setWishPlatform(e.target.value)}
                        placeholder={
                          drawerTab === "assistir"
                            ? "Streaming (ex.: Crunchyroll, Netflix…)"
                            : drawerTab === "ler"
                              ? "Autor / Editora (opcional)"
                              : "Console (ex.: SNES, PS2, Switch 2)"
                        }
                        className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs outline-none focus:border-[#fb7185]"
                      />
                      {drawerTab === "ler" ? (
                        <div className="flex items-center rounded-xl border border-[var(--border)] bg-[var(--surface)] px-2.5 py-2 text-xs font-bold text-emerald-300">
                          Modelo 3D: {boxFormatSpec(wishReadSub).label.split(" ")[0]}
                        </div>
                      ) : drawerTab === "assistir" && wishWatchSub !== "filmes" ? (
                        <div className="flex items-center rounded-xl border border-[var(--border)] bg-[var(--surface)] px-2.5 py-2 text-xs font-bold text-sky-300">
                          Modelo 3D: Blu-ray
                        </div>
                      ) : (
                        <select
                          value={wishFormat}
                          onChange={(e) => setWishFormat(e.target.value as BoxFormatKey | "auto")}
                          className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-2.5 py-2 text-xs outline-none focus:border-[#fb7185]"
                        >
                          <option value="auto">Caixinha automática</option>
                          {(drawerTab === "assistir"
                            ? VIDEO_BOX_FORMAT_KEYS.map((k) => boxFormatSpec(k))
                            : BOX_FORMATS
                          ).map((f) => (
                            <option key={f.key} value={f.key}>
                              {f.label}
                            </option>
                          ))}
                        </select>
                      )}
                    </div>

                    {/* Seção Capa frontal: Automático + Google + Link + Próprio PC */}
                    <div className="space-y-2 rounded-xl bg-[var(--surface)]/70 p-2.5 ring-1 ring-[var(--border)]/50">
                      <div className="flex flex-wrap items-center justify-between gap-1.5">
                        <p className="text-[11px] font-extrabold text-[var(--text)]">Capa frontal</p>
                        <div className="flex flex-wrap items-center gap-1">
                          <button
                            type="button"
                            disabled={wishSearching}
                            onClick={() => void handleSearchWishCover()}
                            className="inline-flex items-center gap-1 rounded-lg bg-[#ffb627] px-2.5 py-1 text-[11px] font-extrabold text-[#141a38] disabled:opacity-60"
                          >
                            <Sparkles size={11} />
                            {wishSearching ? "Buscando..." : "Automático (IA)"}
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
                            className="inline-flex items-center gap-1 rounded-lg bg-[var(--surface-2)] px-2 py-1 text-[11px] font-bold ring-1 ring-[var(--border)]"
                          >
                            <ImagePlus size={11} /> Do PC
                          </button>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <input
                          type="text"
                          value={wishFrontGoogleQuery}
                          onChange={(e) => setWishFrontGoogleQuery(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") void handleSearchWishGoogle("front");
                          }}
                          placeholder="Buscar capa no Google (ou deixe vazio pra usar o título)"
                          className="min-w-0 flex-1 rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-2.5 py-1 text-[11px] outline-none focus:border-sky-400"
                        />
                        <button
                          type="button"
                          disabled={wishGoogleBusyTarget === "front"}
                          onClick={() => void handleSearchWishGoogle("front")}
                          className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-sky-400 px-2.5 py-1 text-[11px] font-extrabold text-[#0b1326] disabled:opacity-55"
                        >
                          <Globe size={11} />
                          {wishGoogleBusyTarget === "front" ? "..." : "Google"}
                        </button>
                      </div>

                      {wishDiscNote && (
                        <p className="rounded-lg bg-[#ffb627]/12 px-2 py-1 text-[11px] font-bold text-[#ffd166] ring-1 ring-[#ffb627]/35">
                          {wishDiscNote}
                        </p>
                      )}

                      {wishResults.length > 0 && (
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
                      )}

                      {wishCoverUrl && (
                        <div className="flex items-center gap-2">
                          <img
                            src={wishCoverUrl}
                            alt="Prévia da capa"
                            className="h-14 w-11 rounded-md object-cover ring-1 ring-white/20"
                            referrerPolicy="no-referrer"
                          />
                          <span className="text-[11px] text-[var(--dim)]">Capa selecionada (com selinho vermelho na estante).</span>
                        </div>
                      )}

                      <input
                        type="url"
                        value={wishCoverUrl.startsWith("data:") ? "" : wishCoverUrl}
                        onChange={(e) => setWishCoverUrl(e.target.value)}
                        placeholder="Ou cola o link da capa frontal (https://...)"
                        className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-2.5 py-1.5 text-xs outline-none focus:border-[#fb7185]"
                      />
                    </div>

                    {/* Seção Contracapa: Automático/IA + Google + Link + Próprio PC */}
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
                            {wishGeneratingBack ? "Criando..." : "Automático (IA)"}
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
                            <ImagePlus size={11} /> Do PC
                          </button>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <input
                          type="text"
                          value={wishBackGoogleQuery}
                          onChange={(e) => setWishBackGoogleQuery(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") void handleSearchWishGoogle("back");
                          }}
                          placeholder="Buscar contracapa no Google (ou deixe vazio)"
                          className="min-w-0 flex-1 rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-2.5 py-1 text-[11px] outline-none focus:border-sky-400"
                        />
                        <button
                          type="button"
                          disabled={wishGoogleBusyTarget === "back"}
                          onClick={() => void handleSearchWishGoogle("back")}
                          className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-sky-400 px-2.5 py-1 text-[11px] font-extrabold text-[#0b1326] disabled:opacity-55"
                        >
                          <Globe size={11} />
                          {wishGoogleBusyTarget === "back" ? "..." : "Google"}
                        </button>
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
                        placeholder="Ou cola o link da contracapa (https://...)"
                        className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-2.5 py-1.5 text-xs outline-none focus:border-[#fb7185]"
                      />
                    </div>

                    {/* Seção Mídia / Disco / Fita / Cartucho (Jogos e Filmes/Séries/Animes/Doramas!) */}
                    {(drawerTab === "zerar" || drawerTab === "assistir") && (
                    <div className="space-y-2 rounded-xl bg-[var(--surface)]/70 p-2.5 ring-1 ring-[var(--border)]/50">
                      <div className="flex flex-wrap items-center justify-between gap-1.5">
                        <p className="flex items-center gap-1 text-[11px] font-extrabold text-[var(--text)]">
                          <Disc3 size={12} />{" "}
                          {wishFormat === "vhs"
                            ? "Arte da Fita VHS"
                            : ["snes", "n64", "gba", "gbc", "gb", "nes", "mega-drive", "megadrive", "master-system", "atari", "ds", "3ds", "switch"].includes(String(wishFormat))
                              ? "Arte do Cartucho / Fita"
                              : "Arte do Disco / CD / DVD / Blu-ray"}
                        </p>
                        <div className="flex flex-wrap items-center gap-1">
                          <button
                            type="button"
                            disabled={wishGoogleBusyTarget === "disc"}
                            onClick={() => void handleAutoSearchWishDisc()}
                            className="inline-flex items-center gap-1 rounded-lg bg-[#ffb627]/25 px-2 py-1 text-[11px] font-bold text-[#ffd166] ring-1 ring-[#ffb627]/40 hover:bg-[#ffb627]/35 disabled:opacity-50"
                          >
                            <Sparkles size={11} /> Automático
                          </button>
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
                            className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[var(--surface-2)] px-2 py-1 text-[11px] font-bold ring-1 ring-[var(--border)]"
                          >
                            <ImagePlus size={11} /> Do PC
                          </button>
                        </div>
                      </div>

                      {drawerTab === "zerar" && (
                        <select
                          value={String(wishDiscCount)}
                          onChange={(e) =>
                            setWishDiscCount(
                              e.target.value === "auto"
                                ? "auto"
                                : (Number(e.target.value) as 1 | 2 | 3 | 4),
                            )
                          }
                          className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-2 py-1 text-[11px] font-bold outline-none"
                        >
                          <option value="auto">
                            Quantidade automática ({wishDetectedDiscCount}{" "}
                            {wishDetectedDiscCount === 1 ? "disco" : "discos"})
                          </option>
                          <option value="1">1 disco (caixa fina/padrão)</option>
                          <option value="2">2 discos (caixa dupla)</option>
                          <option value="3">3 discos (PS1 dupla)</option>
                          <option value="4">4 discos (PS1 dupla)</option>
                        </select>
                      )}

                      <div className="flex items-center gap-1.5">
                        <input
                          type="text"
                          value={wishDiscGoogleQuery}
                          onChange={(e) => setWishDiscGoogleQuery(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") void handleSearchWishGoogle("disc");
                          }}
                          placeholder="Buscar disco, fita ou cartucho no Google..."
                          className="min-w-0 flex-1 rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-2.5 py-1 text-[11px] outline-none focus:border-sky-400"
                        />
                        <button
                          type="button"
                          disabled={wishGoogleBusyTarget === "disc"}
                          onClick={() => void handleSearchWishGoogle("disc")}
                          className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-sky-400 px-2.5 py-1 text-[11px] font-extrabold text-[#0b1326] disabled:opacity-55"
                        >
                          <Globe size={11} />
                          {wishGoogleBusyTarget === "disc" ? "..." : "Google"}
                        </button>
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

                      {wishDiscArtUrl && (
                        <div className="flex items-center gap-2">
                          <img
                            src={wishDiscArtUrl}
                            alt="Prévia da mídia"
                            className="h-11 w-11 rounded-full object-cover ring-1 ring-white/20"
                            referrerPolicy="no-referrer"
                          />
                          <span className="text-[11px] text-[var(--dim)]">Arte do disco/fita selecionada!</span>
                        </div>
                      )}

                      <input
                        type="url"
                        value={wishDiscArtUrl.startsWith("data:") ? "" : wishDiscArtUrl}
                        onChange={(e) => setWishDiscArtUrl(e.target.value)}
                        placeholder="Ou cola o link da imagem do disco / fita / cartucho (https://...)"
                        className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-2.5 py-1.5 text-xs outline-none focus:border-[#fb7185]"
                      />
                    </div>
                    )}

                    {wishError && (
                      <p className="text-xs font-semibold text-rose-400">{wishError}</p>
                    )}

                    <div className="flex items-center gap-2">
                      {editingWishlistId && (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingWishlistId(null);
                            setWishTitle("");
                            setWishPlatform("");
                            setWishCoverUrl("");
                            setWishBackCoverUrl("");
                            setWishError(null);
                          }}
                          className="rounded-xl bg-white/10 px-3 py-2 text-xs font-bold text-white/80 hover:bg-white/20"
                        >
                          Cancelar
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => void handleCreateWishlistGame()}
                        className={`flex-1 rounded-xl py-2 text-xs font-extrabold shadow ${
                          drawerTab === "assistir"
                            ? "bg-[#38bdf8] text-[#0c1a2e]"
                            : drawerTab === "ler"
                              ? "bg-[#34d399] text-[#0c1f16]"
                              : "bg-[#fb7185] text-[#141a38]"
                        }`}
                      >
                        {editingWishlistId
                          ? "Salvar alterações da caixinha"
                          : drawerTab === "assistir"
                            ? "Criar e pegar na mão (“Quero assistir”)"
                            : drawerTab === "ler"
                              ? "Criar e pegar na mão (“Quero ler”)"
                              : "Criar e pegar na mão (“Quero zerar”)"}
                      </button>
                    </div>
                  </div>

                  {filteredWishlist.length > 0 ? (
                    <ul className="space-y-2">
                      {filteredWishlist.map((w) => {
                        const existingWishPl = room.placements.find(
                          (p) => p.source === "wishlist" && p.wishlistId === w.id,
                        );
                        const placedShelf = placedWishlistMap.get(w.id);
                        return (
                          <li
                            key={w.id}
                            className="flex items-center gap-3 rounded-2xl bg-[var(--surface-2)]/70 p-2.5 ring-1 ring-[var(--border)]/40"
                          >
                            <div className="relative h-14 w-11 shrink-0 overflow-hidden rounded-lg bg-[#141a38]">
                              {w.coverUrl ? (
                                <img src={w.coverUrl} alt="" className="h-full w-full object-cover" />
                              ) : (
                                <div className="flex h-full w-full items-center justify-center text-white/50">
                                  <Eye size={16} />
                                </div>
                              )}
                              <span className="pointer-events-none absolute top-0.5 right-0.5 rounded border border-red-600 bg-white/95 px-1 py-[1px] text-[6px] leading-none font-black tracking-tight text-red-600 shadow">
                                {(w.wishKind ?? "zerar") === "assistir"
                                  ? "QUERO ASSISTIR"
                                  : (w.wishKind ?? "zerar") === "ler"
                                    ? "QUERO LER"
                                    : "QUERO JOGAR"}
                              </span>
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-sm font-bold">{w.title}</p>
                              <p className="text-[11px] text-[var(--dim)]">
                                {w.platform || boxFormatSpec(w.boxFormat).label}
                                {existingWishPl
                                  ? existingWishPl.freePos
                                    ? " · No quarto"
                                    : placedShelf != null
                                      ? ` · Na P${placedShelf + 1}`
                                      : " · No quarto"
                                  : ""}
                              </p>
                            </div>
                            {existingWishPl ? (
                              <button
                                type="button"
                                onClick={() => {
                                  setDrawerOpen(false);
                                  setInspectingUid(existingWishPl.uid);
                                  setHandCaseOpen(false);
                                  setHandMediaPulled(false);
                                }}
                                className="rounded-xl bg-emerald-500/20 px-2.5 py-1.5 text-xs font-extrabold text-emerald-300 ring-1 ring-emerald-400/60 hover:bg-emerald-500/30"
                              >
                                ✓ Guardado
                              </button>
                            ) : (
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
                                  setRoomToast(
                                    `Clica em qualquer ponto da madeira pra colocar “${w.title}”!`,
                                  );
                                }}
                                className={`rounded-xl px-2.5 py-1.5 text-xs font-extrabold ${
                                  drawerTab === "assistir"
                                    ? "bg-[#38bdf8] text-[#0c1a2e]"
                                    : drawerTab === "ler"
                                      ? "bg-[#34d399] text-[#0c1f16]"
                                      : "bg-[#fb7185] text-[#141a38]"
                                }`}
                              >
                                Colocar
                              </button>
                            )}
                            {!readOnly && onPromoteWishlistToGrid && (
                              <button
                                type="button"
                                aria-label={`Cadastrar ${w.title} como consumido`}
                                title="Cadastrar como consumido no Grid"
                                onClick={() => handlePromoteWishlistItem(w)}
                                className="rounded-xl bg-amber-400/20 p-1.5 text-amber-300 ring-1 ring-amber-400/45 hover:bg-amber-400/35"
                              >
                                <Check size={14} />
                              </button>
                            )}
                            <button
                              type="button"
                              aria-label={`Editar ${w.title}`}
                              title="Editar título, capa, contracapa ou formato"
                              onClick={() => handleStartEditWishlist(w)}
                              className="rounded-xl bg-sky-500/15 p-1.5 text-sky-300 hover:bg-sky-500/30"
                            >
                              <Pencil size={14} />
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
                      {drawerTab === "assistir"
                        ? "Nenhum título em “Quero assistir” ainda. Adiciona acima pra colocar o Blu-ray 3D na estante!"
                        : drawerTab === "ler"
                          ? "Nenhum título em “Quero ler” ainda. Adiciona acima pra guardar seu livro, mangá ou HQ 3D na estante!"
                          : "Nenhum jogo em “Quero zerar” ainda. Adiciona acima pra guardar a caixinha 3D na estante!"}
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
