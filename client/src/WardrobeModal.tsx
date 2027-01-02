// Menu interativo completo do Guarda-Roupas 3D:
// - Camisas, Calças e Bermudas salvas em fotinhas prontas pra vestir com 1 clique!
// - Última roupa usada sempre salva na conta e refletida ao vivo no Espelho 3D e pros amigos!
// - Enviar qualquer Camisa, Calça ou Bermuda de PRESENTE pra um amigo (o presenteado NÃO pode editar, só vestir ou guardar no armário!).

import { useEffect, useRef, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Eraser,
  Gift,
  Globe,
  ImagePlus,
  Loader2,
  Lock,
  Move,
  Paintbrush,
  Search,
  Shirt,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { api } from "./api";
import { fileToArtJpeg } from "./artClient";
import { CoinIcon } from "./CoinIcon";
import { BOTTOM_DESIGNS, SHIRT_DESIGNS } from "./roomFurniture3d";
import {
  BOOKCASE_COLOR_SWATCHES,
  BOOKCASE_STYLES,
  createUid,
  type BookcaseStyleKey,
  type EquippedAvatarExtras,
  type ExtraGarmentItem,
  type ExtraGarmentKind,
} from "./roomShelfStore";
import type {
  FriendEntry,
  PantsStyle,
  SavedBottomItem,
  SavedShirtItem,
  UserProfile,
} from "./supabaseApi";

const CLOTH_COLORS = [
  "#38bdf8",
  "#1d4ed8",
  "#7c3aed",
  "#ec4899",
  "#dc2626",
  "#ea580c",
  "#eab308",
  "#10b981",
  "#1e293b",
  "#0f172a",
  "#f8fafc",
  "#475569",
  "#78350f",
  "#14b8a6",
];

const PEN_COLORS = ["#ffffff", "#0f172a", "#fde047", "#f43f5e", "#38bdf8", "#4ade80", "#c084fc"];

const GIFT_BOX_COLORS = [
  "#dc2626",
  "#2563eb",
  "#7c3aed",
  "#059669",
  "#db2777",
  "#111827",
  "#f59e0b",
];

const GIFT_RIBBON_COLORS = [
  "#fbbf24",
  "#ffffff",
  "#f43f5e",
  "#38bdf8",
  "#a3e635",
  "#c084fc",
];

interface SavedGiftTarget {
  id: string;
  kind: "shirt" | "calca" | "bermuda";
  name: string;
  color: string;
  design: string;
  imageBlobKey: string | null;
  imageUrl: string | null;
}

/** Prévia visual realista de peças extras: Regata, Moletom, Casaco, Sobretudo, Óculos, Boné e Chapéu! */
export function ExtraGarmentThumbnail({
  kind,
  color,
  design,
  imageUrl,
  size = "sm",
}: {
  kind: ExtraGarmentKind;
  color: string;
  design: string;
  imageUrl?: string | null;
  size?: "sm" | "lg" | "xl";
}) {
  const dim = size === "xl" ? "h-52 w-56" : size === "lg" ? "h-32 w-36" : "h-16 w-18";
  const fill = color || "#ffffff";
  const found = SHIRT_DESIGNS.find((d) => d.key === design);
  return (
    <div className={`relative flex ${dim} items-center justify-center select-none`}>
      <svg viewBox="0 0 120 112" className="h-full w-full drop-shadow-lg">
        {kind === "regata" && (
          <>
            <path
              d="M38 12 L48 12 C51 28 69 28 72 12 L82 12 L84 36 L88 104 C88 106 85 108 82 108 L38 108 C35 108 32 106 32 104 L36 36 Z"
              fill={fill}
              stroke="rgba(148,163,184,0.45)"
              strokeWidth="2"
            />
          </>
        )}
        {kind === "moletom" && (
          <>
            {/* Capuz */}
            <path
              d="M40 16 C40 4 80 4 80 16 L76 26 L44 26 Z"
              fill={fill}
              stroke="rgba(148,163,184,0.5)"
              strokeWidth="2"
            />
            <path
              d="M36 20 L84 20 L112 42 L102 92 L88 88 L88 48 L86 106 L34 106 L32 48 L32 88 L18 92 L8 42 Z"
              fill={fill}
              stroke="rgba(148,163,184,0.45)"
              strokeWidth="2"
            />
            {/* Bolso canguru + cordões */}
            <path d="M44 74 L76 74 L80 96 L40 96 Z" fill="rgba(0,0,0,0.16)" stroke="rgba(0,0,0,0.22)" strokeWidth="1.5" />
            <line x1="53" y1="24" x2="53" y2="44" stroke="rgba(0,0,0,0.35)" strokeWidth="2.5" strokeLinecap="round" />
            <line x1="67" y1="24" x2="67" y2="44" stroke="rgba(0,0,0,0.35)" strokeWidth="2.5" strokeLinecap="round" />
          </>
        )}
        {kind === "casaco" && (
          <>
            <path
              d="M36 14 L50 14 L60 28 L70 14 L84 14 L112 36 L102 92 L88 88 L86 46 L86 106 L34 106 L34 46 L32 88 L18 92 L8 36 Z"
              fill={fill}
              stroke="rgba(148,163,184,0.45)"
              strokeWidth="2"
            />
            {/* Zíper central + lapelas */}
            <line x1="60" y1="28" x2="60" y2="106" stroke="rgba(0,0,0,0.42)" strokeWidth="3" />
            <path d="M46 14 L60 32 L50 38 Z" fill="rgba(0,0,0,0.18)" />
            <path d="M74 14 L60 32 L70 38 Z" fill="rgba(0,0,0,0.18)" />
          </>
        )}
        {kind === "sobretudo" && (
          <>
            <path
              d="M38 10 L50 10 L60 26 L70 10 L82 10 L108 32 L100 84 L88 82 L85 44 L92 108 L28 108 L35 44 L32 82 L20 84 L12 32 Z"
              fill={fill}
              stroke="rgba(148,163,184,0.45)"
              strokeWidth="2"
            />
            <line x1="60" y1="26" x2="60" y2="108" stroke="rgba(0,0,0,0.38)" strokeWidth="2.5" />
            <circle cx="52" cy="52" r="2.8" fill="rgba(0,0,0,0.45)" />
            <circle cx="68" cy="52" r="2.8" fill="rgba(0,0,0,0.45)" />
            <circle cx="52" cy="68" r="2.8" fill="rgba(0,0,0,0.45)" />
            <circle cx="68" cy="68" r="2.8" fill="rgba(0,0,0,0.45)" />
          </>
        )}
        {kind === "oculos" && (
          <>
            <rect
              x="12"
              y="38"
              width="40"
              height="28"
              rx="8"
              fill={design === "grau" ? "rgba(186,230,253,0.42)" : "rgba(15,23,42,0.88)"}
              stroke={fill}
              strokeWidth="5"
            />
            <rect
              x="68"
              y="38"
              width="40"
              height="28"
              rx="8"
              fill={design === "grau" ? "rgba(186,230,253,0.42)" : "rgba(15,23,42,0.88)"}
              stroke={fill}
              strokeWidth="5"
            />
            <path d="M52 49 Q60 44 68 49" fill="none" stroke={fill} strokeWidth="4.5" />
            <line x1="6" y1="46" x2="12" y2="46" stroke={fill} strokeWidth="4" strokeLinecap="round" />
            <line x1="108" y1="46" x2="114" y2="46" stroke={fill} strokeWidth="4" strokeLinecap="round" />
          </>
        )}
        {kind === "bone" && (
          <>
            <path
              d="M24 66 C24 30 88 30 88 66 Z"
              fill={fill}
              stroke="rgba(148,163,184,0.5)"
              strokeWidth="2"
            />
            <path
              d="M22 66 L112 68 C110 78 86 78 22 72 Z"
              fill={fill}
              stroke="rgba(0,0,0,0.35)"
              strokeWidth="2"
            />
            <circle cx="56" cy="36" r="4" fill="rgba(0,0,0,0.28)" />
          </>
        )}
        {kind === "chapeu" && (
          <>
            <path
              d="M34 62 L40 28 C46 22 74 22 80 28 L86 62 Z"
              fill={fill}
              stroke="rgba(148,163,184,0.5)"
              strokeWidth="2"
            />
            <rect x="35" y="52" width="50" height="9" rx="2" fill="rgba(0,0,0,0.38)" />
            <ellipse
              cx="60"
              cy="66"
              rx="48"
              ry="11"
              fill={fill}
              stroke="rgba(148,163,184,0.5)"
              strokeWidth="2"
            />
          </>
        )}
      </svg>
      {(kind === "regata" || kind === "moletom" || kind === "casaco" || kind === "sobretudo") && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center pt-2">
          {imageUrl ? (
            <img
              src={imageUrl}
              alt="Estampa"
              className={
                size === "xl"
                  ? "h-20 w-20 rounded-md object-contain drop-shadow"
                  : size === "lg"
                    ? "h-12 w-12 rounded-md object-contain drop-shadow"
                    : "h-6 w-6 rounded object-contain"
              }
            />
          ) : found && design !== "none" ? (
            <span className={size === "xl" ? "text-5xl" : size === "lg" ? "text-3xl" : "text-lg"}>
              {found.emoji}
            </span>
          ) : null}
        </div>
      )}
    </div>
  );
}

/** Prévia visual realista de camiseta (silhueta de t-shirt com mangas, gola e estampa integrada!). */
export function ShirtThumbnail({
  color,
  design,
  imageUrl,
  size = "sm",
}: {
  color: string;
  design: string;
  imageUrl?: string | null;
  size?: "sm" | "lg";
}) {
  const dim = size === "lg" ? "h-32 w-36" : "h-16 w-18";
  const found = SHIRT_DESIGNS.find((d) => d.key === design) ?? SHIRT_DESIGNS[0]!;
  return (
    <div className={`relative flex ${dim} items-center justify-center select-none`}>
      <svg viewBox="0 0 120 112" className="h-full w-full drop-shadow-lg">
        <path
          d="M36 12 L48 12 C52 22 68 22 72 12 L84 12 L112 30 L100 52 L86 44 L86 102 C86 105 83 107 80 107 L40 107 C37 107 34 105 34 102 L34 44 L20 52 L8 30 Z"
          fill={color || "#38bdf8"}
          stroke="rgba(255,255,255,0.22)"
          strokeWidth="2"
        />
        <path
          d="M46 12 C51 25 69 25 74 12"
          fill="none"
          stroke="rgba(0,0,0,0.35)"
          strokeWidth="4.5"
          strokeLinecap="round"
        />
        <path d="M34 44 L34 102 L40 107 L40 44 Z" fill="rgba(0,0,0,0.12)" />
        <path d="M86 44 L86 102 L80 107 L80 44 Z" fill="rgba(0,0,0,0.12)" />
      </svg>
      <div className="pointer-events-none absolute inset-0 flex items-center justify-center pt-3">
        {imageUrl ? (
          <img
            src={imageUrl}
            alt="Estampa"
            className={
              size === "lg"
                ? "h-14 w-14 rounded-md object-contain drop-shadow"
                : "h-7 w-7 rounded object-contain"
            }
          />
        ) : design !== "none" ? (
          <span className={size === "lg" ? "text-4xl drop-shadow" : "text-xl"}>{found.emoji}</span>
        ) : null}
      </div>
    </div>
  );
}

/** Prévia visual realista de Calça ou Bermuda! */
export function BottomThumbnail({
  style,
  color,
  design,
  imageUrl,
  size = "sm",
}: {
  style: PantsStyle;
  color: string;
  design: string;
  imageUrl?: string | null;
  size?: "sm" | "lg";
}) {
  const dim = size === "lg" ? "h-32 w-36" : "h-16 w-18";
  const found = BOTTOM_DESIGNS.find((d) => d.key === design);
  const isShorts = style === "bermuda";
  return (
    <div className={`relative flex ${dim} items-center justify-center select-none`}>
      <svg viewBox="0 0 120 112" className="h-full w-full drop-shadow-lg">
        {isShorts ? (
          <path
            d="M28 16 L92 16 L98 70 L66 70 L60 46 L54 70 L22 70 Z"
            fill={color || "#1e293b"}
            stroke="rgba(255,255,255,0.22)"
            strokeWidth="2"
          />
        ) : (
          <path
            d="M30 12 L90 12 L95 104 L67 104 L60 46 L53 104 L25 104 Z"
            fill={color || "#1e293b"}
            stroke="rgba(255,255,255,0.22)"
            strokeWidth="2"
          />
        )}
        {/* Cós / cinto */}
        <rect x="29" y={isShorts ? 16 : 12} width="62" height="9" rx="2" fill="rgba(0,0,0,0.32)" />
        {/* Listras esportivas / neon se selecionado */}
        {(design === "stripes" || design === "neon") && (
          <>
            <line
              x1="31"
              y1={isShorts ? 24 : 20}
              x2={isShorts ? 24 : 27}
              y2={isShorts ? 68 : 102}
              stroke={design === "neon" ? "#22d3ee" : "#ffffff"}
              strokeWidth="4"
            />
            <line
              x1="89"
              y1={isShorts ? 24 : 20}
              x2={isShorts ? 96 : 93}
              y2={isShorts ? 68 : 102}
              stroke={design === "neon" ? "#22d3ee" : "#ffffff"}
              strokeWidth="4"
            />
          </>
        )}
      </svg>
      <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
        {imageUrl ? (
          <img
            src={imageUrl}
            alt="Estampa"
            className={
              size === "lg"
                ? "h-10 w-10 rounded-md object-contain drop-shadow"
                : "h-6 w-6 rounded object-contain"
            }
          />
        ) : found && design !== "none" && design !== "stripes" && design !== "neon" ? (
          <span className={size === "lg" ? "text-2xl drop-shadow" : "text-sm"}>{found.emoji}</span>
        ) : null}
      </div>
    </div>
  );
}

export function WardrobeModal({
  profile,
  friends = [],
  unclaimedClothingGiftsCount = 0,
  wardrobeStyle = "dark-walnut",
  wardrobeColor = null,
  onChangeWardrobeAppearance,
  isUnlimited = true,
  coinsBalance = 0,
  shirtsRemaining = 999,
  shortsRemaining = 999,
  pantsRemaining = 999,
  onConsumeGarmentSlot,
  onBuyGarmentSlot,
  onClose,
  onSaved,
  onMoveWardrobe,
  onLookInMirror,
  onGoToDoorGift,
  savedExtraGarments = [],
  equippedExtras,
  onSaveExtraGarments,
}: {
  profile: UserProfile;
  friends?: FriendEntry[];
  unclaimedClothingGiftsCount?: number;
  wardrobeStyle?: BookcaseStyleKey;
  wardrobeColor?: string | null;
  onChangeWardrobeAppearance?: (next: {
    style: BookcaseStyleKey;
    color: string | null;
  }) => void;
  isUnlimited?: boolean;
  coinsBalance?: number;
  shirtsRemaining?: number;
  shortsRemaining?: number;
  pantsRemaining?: number;
  onConsumeGarmentSlot?: (kind: "shirt" | "shorts" | "pants") => void;
  onBuyGarmentSlot?: (kind: "shirt" | "shorts" | "pants") => void;
  onClose: () => void;
  onSaved: (next: UserProfile, toastMsg?: string) => void;
  onMoveWardrobe?: () => void;
  onLookInMirror?: () => void;
  onGoToDoorGift?: () => void;
  savedExtraGarments?: ExtraGarmentItem[];
  equippedExtras?: EquippedAvatarExtras;
  onSaveExtraGarments?: (nextItems: ExtraGarmentItem[], nextEquipped: EquippedAvatarExtras, toastMsg?: string) => void;
}) {
  type WardrobeTabKey =
    | "shirt"
    | "regata"
    | "moletom"
    | "casaco"
    | "sobretudo"
    | "calca"
    | "bermuda"
    | "oculos"
    | "bone"
    | "chapeu"
    | "furniture";
  const [garmentTab, setGarmentTab] = useState<WardrobeTabKey>("shirt");

  // Peça em destaque para criação SEMPRE começa BRANCA lisa com aviso piscando "Crie a sua ..."!
  const [shirtColor, setShirtColor] = useState("#ffffff");
  const [shirtDesign, setShirtDesign] = useState("none");
  const [shirtName, setShirtName] = useState("");
  const [shirtMode, setShirtMode] = useState<"presets" | "google" | "draw" | "photo">("presets");
  const [shirtCustomData, setShirtCustomData] = useState<string | null>(null);
  const [shirtCustomPreview, setShirtCustomPreview] = useState<string | null>(null);

  // Estado do criador de Calças & Bermudas (também começa branco liso!)
  const [bottomColor, setBottomColor] = useState("#ffffff");
  const [bottomDesign, setBottomDesign] = useState("none");
  const [bottomName, setBottomName] = useState("");
  const [bottomMode, setBottomMode] = useState<"presets" | "google" | "draw" | "photo">("presets");
  const [bottomCustomData, setBottomCustomData] = useState<string | null>(null);
  const [bottomCustomPreview, setBottomCustomPreview] = useState<string | null>(null);

  // Estado do criador de peças extras (Regata, Moletom, Casaco, Sobretudo, Óculos, Boné, Chapéu) — sempre começa branco!
  const [extraColor, setExtraColor] = useState("#ffffff");
  const [extraDesign, setExtraDesign] = useState("none");
  const [extraName, setExtraName] = useState("");
  const [extraImageUrl, setExtraImageUrl] = useState<string | null>(null);

  // Visualizador de ARMÁRIO COM CABIDE (abre ao clicar em qualquer peça criada lá em cima pra passar uma por uma!)
  const [hangerViewer, setHangerViewer] = useState<{
    category: Exclude<WardrobeTabKey, "furniture">;
    index: number;
  } | null>(null);

  // Rastreia qual peça salva o jogador clicou por último (pra enviar a peça CERTA ao clicar em "Dar de presente"!)
  const [selectedSavedShirtId, setSelectedSavedShirtId] = useState<string | null>(() => {
    const match = (profile.savedShirts ?? []).find(
      (sh) =>
        !sh.isGift &&
        profile.shirtColor.toLowerCase() === sh.shirtColor.toLowerCase() &&
        profile.shirtDesign === sh.shirtDesign &&
        (sh.imageUrl ? profile.shirtImageUrl === sh.imageUrl : !profile.shirtImageUrl),
    );
    return match?.id ?? null;
  });
  const [selectedSavedBottomId, setSelectedSavedBottomId] = useState<string | null>(() => {
    const match = (profile.savedBottoms ?? []).find(
      (bt) =>
        !bt.isGift &&
        profile.pantsStyle === bt.style &&
        profile.pantsColor.toLowerCase() === bt.color.toLowerCase() &&
        profile.pantsDesign === bt.design &&
        (bt.imageUrl ? profile.pantsImageUrl === bt.imageUrl : !profile.pantsImageUrl),
    );
    return match?.id ?? null;
  });

  const [penColor, setPenColor] = useState("#ffffff");
  const [googleQuery, setGoogleQuery] = useState("");
  const [googleResults, setGoogleResults] = useState<
    Array<{ id: string; title: string; url: string; previewUrl: string }>
  >([]);
  const [googleBusy, setGoogleBusy] = useState(false);

  // Enviar roupa de presente em caixa 3D atrás da porta do amigo!
  const [giftPanelOpen, setGiftPanelOpen] = useState(false);
  const [giftingSavedItem, setGiftingSavedItem] = useState<SavedGiftTarget | null>(null);
  const [giftRecipientId, setGiftRecipientId] = useState(friends[0]?.profile.userId ?? "");
  const [giftBoxColor, setGiftBoxColor] = useState("#dc2626");
  const [giftRibbonColor, setGiftRibbonColor] = useState("#fbbf24");
  const [giftNote, setGiftNote] = useState("");
  const [sendingGift, setSendingGift] = useState(false);

  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const drawCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const giftPanelRef = useRef<HTMLDivElement | null>(null);
  const drawingRef = useRef(false);
  const hasDrawnRef = useRef(false);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const isShirt = garmentTab === "shirt";
  const activeColor = isShirt ? shirtColor : bottomColor;
  const activeDesign = isShirt ? shirtDesign : bottomDesign;
  const activeMode = isShirt ? shirtMode : bottomMode;
  const activeName = isShirt ? shirtName : bottomName;
  const activeCustomData = isShirt ? shirtCustomData : bottomCustomData;

  useEffect(() => {
    if (!giftPanelOpen) return;
    requestAnimationFrame(() => {
      giftPanelRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    });
  }, [giftPanelOpen, giftingSavedItem?.id]);

  useEffect(() => {
    if (activeMode !== "draw") return;
    const canvas = drawCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.lineWidth = 8;
  }, [activeMode, garmentTab]);

  function getCanvasPos(e: React.PointerEvent<HTMLCanvasElement>) {
    const c = drawCanvasRef.current!;
    const rect = c.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * c.width,
      y: ((e.clientY - rect.top) / rect.height) * c.height,
    };
  }

  function handleDrawDown(e: React.PointerEvent<HTMLCanvasElement>) {
    const c = drawCanvasRef.current;
    if (!c) return;
    c.setPointerCapture(e.pointerId);
    const ctx = c.getContext("2d");
    if (!ctx) return;
    const pt = getCanvasPos(e);
    drawingRef.current = true;
    hasDrawnRef.current = true;
    ctx.strokeStyle = penColor;
    ctx.lineWidth = 8;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(pt.x, pt.y);
    ctx.lineTo(pt.x + 0.1, pt.y + 0.1);
    ctx.stroke();
  }

  function handleDrawMove(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!drawingRef.current) return;
    const c = drawCanvasRef.current;
    if (!c) return;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    const pt = getCanvasPos(e);
    ctx.strokeStyle = penColor;
    ctx.lineWidth = 8;
    ctx.lineCap = "round";
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();
  }

  function handleDrawUp() {
    if (!drawingRef.current) return;
    drawingRef.current = false;
    const c = drawCanvasRef.current;
    if (c && hasDrawnRef.current) {
      const url = c.toDataURL("image/png");
      if (isShirt) {
        setSelectedSavedShirtId(null);
        setShirtCustomData(url);
        setShirtCustomPreview(url);
      } else {
        setSelectedSavedBottomId(null);
        setBottomCustomData(url);
        setBottomCustomPreview(url);
      }
    }
  }

  function handleClearCanvas() {
    const c = drawCanvasRef.current;
    if (!c) return;
    c.getContext("2d")?.clearRect(0, 0, c.width, c.height);
    hasDrawnRef.current = false;
    if (isShirt) {
      setShirtCustomData(null);
      setShirtCustomPreview(null);
    } else {
      setBottomCustomData(null);
      setBottomCustomPreview(null);
    }
  }

  async function handlePickPhoto(file: File | null) {
    if (!file) return;
    try {
      const res = await fileToArtJpeg(file, 420);
      if (isShirt) {
        setSelectedSavedShirtId(null);
        setShirtCustomData(res.previewUrl);
        setShirtCustomPreview(res.previewUrl);
        setShirtMode("photo");
      } else {
        setSelectedSavedBottomId(null);
        setBottomCustomData(res.previewUrl);
        setBottomCustomPreview(res.previewUrl);
        setBottomMode("photo");
      }
    } catch {
      setErr("Não consegui ler essa imagem.");
    }
  }

  async function handleSearchGoogle() {
    const q = googleQuery.trim();
    if (!q) return;
    setGoogleBusy(true);
    setErr(null);
    try {
      const res = await api.buscarImagensGoogle(`${q} logo png`, true);
      setGoogleResults(
        (res.results ?? []).slice(0, 12).map((r, idx) => ({
          id: `${idx}-${r.url}`,
          title: r.label,
          url: r.url,
          previewUrl: r.url,
        })),
      );
      if (!res.results?.length) setErr("Nenhuma imagem encontrada no Google. Tente outro termo!");
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Erro ao pesquisar no Google.");
    } finally {
      setGoogleBusy(false);
    }
  }

  function openGiftForSavedShirt(item: SavedShirtItem) {
    setErr(null);
    setGiftRecipientId((curr) => curr || friends[0]?.profile.userId || "");
    setGiftingSavedItem({
      id: item.id,
      kind: "shirt",
      name: item.name,
      color: item.shirtColor,
      design: item.shirtDesign,
      imageBlobKey: item.imageBlobKey ?? null,
      imageUrl: item.imageUrl ?? null,
    });
    setGiftPanelOpen(true);
  }

  function openGiftForSavedBottom(item: SavedBottomItem) {
    setErr(null);
    setGiftRecipientId((curr) => curr || friends[0]?.profile.userId || "");
    setGiftingSavedItem({
      id: item.id,
      kind: item.style === "bermuda" ? "bermuda" : "calca",
      name: item.name,
      color: item.color,
      design: item.design,
      imageBlobKey: item.imageBlobKey ?? null,
      imageUrl: item.imageUrl ?? null,
    });
    setGiftPanelOpen(true);
  }

  async function handleWearSavedShirt(item: SavedShirtItem) {
    setBusyId(item.id);
    setErr(null);
    try {
      const updated = await api.updateMyWardrobe({
        shirtColor: item.shirtColor,
        shirtDesign: item.shirtDesign,
        existingBlobKey: item.imageBlobKey ?? null,
        clearCustomDrawing: !item.imageBlobKey,
      });
      // Peça de PRESENTE nunca é carregada no editor (protegida contra edição — só vestir ou guardar!)
      if (!item.isGift) {
        setSelectedSavedShirtId(item.id);
        setShirtColor(updated.shirtColor);
        setShirtDesign(updated.shirtDesign);
        setShirtCustomPreview(updated.shirtImageUrl);
        setShirtCustomData(null);
      } else {
        setSelectedSavedShirtId(null);
      }
      onSaved(
        updated,
        item.isGift
          ? `👕 Vestindo camisa de presente de @${item.giftedBy || "amigo"}! Veja no Espelho 3D!`
          : `👕 Vestindo “${item.name}”!`,
      );
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Erro ao vestir camisa salva.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleDeleteSavedShirt(id: string) {
    setBusyId(id);
    setErr(null);
    try {
      const updated = await api.updateMyWardrobe({
        shirtColor: profile.shirtColor,
        shirtDesign: profile.shirtDesign,
        deleteSavedShirtId: id,
      });
      onSaved(updated);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Erro ao apagar camisa.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleWearSavedBottom(item: SavedBottomItem) {
    setBusyId(item.id);
    setErr(null);
    try {
      const updated = await api.updateMyBottoms({
        pantsStyle: item.style,
        pantsColor: item.color,
        pantsDesign: item.design,
        existingBlobKey: item.imageBlobKey ?? null,
        clearCustomDrawing: !item.imageBlobKey,
      });
      if (!item.isGift) {
        setSelectedSavedBottomId(item.id);
        setBottomColor(updated.pantsColor);
        setBottomDesign(updated.pantsDesign);
        setBottomCustomPreview(updated.pantsImageUrl);
        setBottomCustomData(null);
      } else {
        setSelectedSavedBottomId(null);
      }
      onSaved(
        updated,
        item.isGift
          ? `👖 Vestindo ${item.style === "bermuda" ? "bermuda" : "calça"} de presente de @${item.giftedBy || "amigo"}!`
          : `👖 Vestindo “${item.name}”!`,
      );
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Erro ao vestir peça salva.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleDeleteSavedBottom(id: string) {
    setBusyId(id);
    setErr(null);
    try {
      const updated = await api.updateMyBottoms({
        pantsStyle: profile.pantsStyle,
        pantsColor: profile.pantsColor,
        pantsDesign: profile.pantsDesign,
        deleteSavedBottomId: id,
      });
      onSaved(updated);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Erro ao apagar peça.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleSaveAndWear() {
    const slotKind: "shirt" | "shorts" | "pants" =
      garmentTab === "shirt" ? "shirt" : garmentTab === "bermuda" ? "shorts" : "pants";
    const remainingForTab =
      slotKind === "shirt"
        ? shirtsRemaining
        : slotKind === "shorts"
          ? shortsRemaining
          : pantsRemaining;
    if (!isUnlimited && remainingForTab <= 0) {
      setErr(
        `Suas vagas grátis de ${slotKind === "shirt" ? "camisas" : slotKind === "shorts" ? "bermudas" : "calças"} acabaram! Compre +1 vaga por 3 moedinhas abaixo (saldo: ${coinsBalance}).`,
      );
      return;
    }
    setSaving(true);
    setErr(null);
    try {
      const useCustom = activeMode !== "presets" && Boolean(activeCustomData);
      if (isShirt) {
        const presetObj = SHIRT_DESIGNS.find((d) => d.key === shirtDesign);
        const autoName =
          shirtName.trim() ||
          (useCustom
            ? googleQuery.trim()
              ? googleQuery.trim().slice(0, 22)
              : shirtMode === "draw"
                ? "Meu Desenho"
                : "Estampa Foto"
            : presetObj?.label || "Minha Camisa");

        const updated = await api.updateMyWardrobe({
          shirtColor,
          shirtDesign: useCustom ? "custom" : shirtDesign,
          customDrawingDataUrl: useCustom ? shirtCustomData : null,
          clearCustomDrawing: !useCustom,
          saveToRackName: autoName,
        });
        onConsumeGarmentSlot?.("shirt");
        onSaveExtraGarments?.(
          savedExtraGarments,
          { ...(equippedExtras ?? {}), topKind: "camisa", topColor: undefined, topDesign: undefined, topImageUrl: null },
        );
        onSaved(updated, "👕 Camisa criada, salva e vestida! Veja no Espelho 3D!");
        // Volta a peça em destaque para BRANCA lisa pronta pra próxima criação!
        setShirtColor("#ffffff");
        setShirtDesign("none");
        setShirtName("");
        setShirtMode("presets");
        setShirtCustomData(null);
        setShirtCustomPreview(null);
      } else {
        const style: PantsStyle = garmentTab === "bermuda" ? "bermuda" : "calca";
        const presetObj = BOTTOM_DESIGNS.find((d) => d.key === bottomDesign);
        const autoName =
          bottomName.trim() ||
          (useCustom
            ? googleQuery.trim()
              ? googleQuery.trim().slice(0, 22)
              : style === "bermuda"
                ? "Bermuda Custom"
                : "Calça Custom"
            : `${style === "bermuda" ? "Bermuda" : "Calça"} ${presetObj?.label || ""}`.trim());

        const updated = await api.updateMyBottoms({
          pantsStyle: style,
          pantsColor: bottomColor,
          pantsDesign: useCustom ? "custom" : bottomDesign,
          customDrawingDataUrl: useCustom ? bottomCustomData : null,
          clearCustomDrawing: !useCustom,
          saveToRackName: autoName,
        });
        onConsumeGarmentSlot?.(style === "bermuda" ? "shorts" : "pants");
        onSaved(
          updated,
          `${style === "bermuda" ? "🩳 Bermuda" : "👖 Calça"} criada, salva e vestida! Veja no Espelho 3D!`,
        );
        // Volta a peça em destaque para BRANCA lisa pronta pra próxima criação!
        setBottomColor("#ffffff");
        setBottomDesign("none");
        setBottomName("");
        setBottomMode("presets");
        setBottomCustomData(null);
        setBottomCustomPreview(null);
      }
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Erro ao salvar roupa.");
    } finally {
      setSaving(false);
    }
  }

  async function handleSendGift() {
    if (!giftRecipientId) {
      setErr("Escolha um amigo pra receber o presente!");
      return;
    }
    setSendingGift(true);
    setErr(null);
    try {
      const rec = friends.find((f) => f.profile.userId === giftRecipientId);

      if (giftingSavedItem) {
        // Enviando uma peça SALVA do guarda-roupas: preserva a estampa/imagem exata e REMOVE do guarda-roupas do remetente!
        const kindLabel =
          giftingSavedItem.kind === "shirt"
            ? "Camisa"
            : giftingSavedItem.kind === "bermuda"
              ? "Bermuda"
              : "Calça";

        await api.sendClothingGift({
          recipientUserId: giftRecipientId,
          itemKind: giftingSavedItem.kind,
          itemName: giftingSavedItem.name,
          color: giftingSavedItem.color,
          design: giftingSavedItem.imageBlobKey ? "custom" : giftingSavedItem.design,
          existingBlobKey: giftingSavedItem.imageBlobKey,
          customDrawingDataUrl:
            !giftingSavedItem.imageBlobKey && giftingSavedItem.imageUrl
              ? giftingSavedItem.imageUrl
              : null,
          boxColor: giftBoxColor,
          ribbonColor: giftRibbonColor,
          note: giftNote,
        });

        // Remove a peça presenteada do seu guarda-roupas (e troca a roupa se você estava vestindo ela!)
        const updatedProfile =
          giftingSavedItem.kind === "shirt"
            ? await api.updateMyWardrobe({
                shirtColor: profile.shirtColor,
                shirtDesign: profile.shirtDesign,
                deleteSavedShirtId: giftingSavedItem.id,
              })
            : await api.updateMyBottoms({
                pantsStyle: profile.pantsStyle,
                pantsColor: profile.pantsColor,
                pantsDesign: profile.pantsDesign,
                deleteSavedBottomId: giftingSavedItem.id,
              });

        if (giftingSavedItem.kind === "shirt" && selectedSavedShirtId === giftingSavedItem.id) {
          setSelectedSavedShirtId(null);
        }
        if (giftingSavedItem.kind !== "shirt" && selectedSavedBottomId === giftingSavedItem.id) {
          setSelectedSavedBottomId(null);
        }
        setGiftPanelOpen(false);
        setGiftingSavedItem(null);
        setGiftNote("");
        onSaved(
          updatedProfile,
          `🎁 ${kindLabel} “${giftingSavedItem.name}” embrulhada e enviada pra @${rec?.profile.username || "amigo"}! Ela saiu do seu armário e apareceu atrás da porta dele!`,
        );
        return;
      }

      // Enviando uma peça recém-criada no editor (sem salvar cópia no seu guarda-roupas!)
      const giftSlotKind: "shirt" | "shorts" | "pants" =
        garmentTab === "shirt" ? "shirt" : garmentTab === "bermuda" ? "shorts" : "pants";
      const remainingForGift =
        giftSlotKind === "shirt"
          ? shirtsRemaining
          : giftSlotKind === "shorts"
            ? shortsRemaining
            : pantsRemaining;
      if (!isUnlimited && remainingForGift <= 0) {
        setErr(
          `Você precisa de 1 vaga livre de ${giftSlotKind === "shirt" ? "camisa" : giftSlotKind === "shorts" ? "bermuda" : "calça"} pra fabricar uma peça nova (ou presenteie uma peça já salva do seu armário!).`,
        );
        setSendingGift(false);
        return;
      }
      const useCustom = activeMode !== "presets" && Boolean(activeCustomData);
      const kindLabel =
        garmentTab === "shirt" ? "Camisa" : garmentTab === "bermuda" ? "Bermuda" : "Calça";
      const autoName =
        activeName.trim() ||
        (googleQuery.trim()
          ? `${kindLabel} ${googleQuery.trim().slice(0, 14)}`
          : `${kindLabel} Presente`);

      await api.sendClothingGift({
        recipientUserId: giftRecipientId,
        itemKind: garmentTab === "calca" || garmentTab === "bermuda" ? garmentTab : "shirt",
        itemName: autoName,
        color: activeColor,
        design: useCustom ? "custom" : activeDesign,
        customDrawingDataUrl: useCustom ? activeCustomData : null,
        boxColor: giftBoxColor,
        ribbonColor: giftRibbonColor,
        note: giftNote,
      });
      onConsumeGarmentSlot?.(giftSlotKind);

      setGiftPanelOpen(false);
      setGiftingSavedItem(null);
      setGiftNote("");
      if (isShirt) {
        setShirtName("");
        setShirtCustomData(null);
        setShirtCustomPreview(null);
      } else {
        setBottomName("");
        setBottomCustomData(null);
        setBottomCustomPreview(null);
      }
      onSaved(
        profile,
        `🎁 ${kindLabel} “${autoName}” embrulhada e enviada pra @${rec?.profile.username || "amigo"}! Vai aparecer numa caixa de presente atrás da porta do quarto dele!`,
      );
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Erro ao enviar roupa de presente.");
    } finally {
      setSendingGift(false);
    }
  }

  const savedShirts = profile.savedShirts ?? [];
  const savedBottoms = profile.savedBottoms ?? [];

  return (
    <div
      className={`absolute inset-0 z-50 flex items-center p-3 sm:p-4 ${
        garmentTab === "furniture"
          ? "pointer-events-none justify-end bg-transparent"
          : "justify-center bg-black/65"
      }`}
      onClick={garmentTab === "furniture" ? undefined : onClose}
    >
      <div
        className={`pointer-events-auto max-h-[94%] w-full space-y-3 overflow-y-auto rounded-3xl bg-[#161425]/96 p-4 text-white shadow-2xl ring-1 ring-amber-400/45 ${
          garmentTab === "furniture" ? "max-w-sm" : "max-w-lg"
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="font-[family-name:var(--font-display)] flex items-center gap-1.5 text-base font-extrabold text-[#fde68a]">
              <Shirt size={17} /> Guarda-Roupas 3D
            </h3>
            <p className="text-[11px] text-white/65">
              Crie camisas, calças e bermudas · Sua última roupa fica sempre salva e aparece no Espelho 3D!
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full bg-white/10 p-1.5 text-white/75 hover:text-white"
          >
            <X size={15} />
          </button>
        </div>

        {/* AVISO DE PRESENTE DE ROUPA ESPERANDO ATRÁS DA PORTA! */}
        {unclaimedClothingGiftsCount > 0 && (
          <div className="flex items-center justify-between gap-2 rounded-2xl bg-amber-500/15 px-3 py-2.5 ring-1 ring-amber-400/50">
            <p className="flex items-center gap-1.5 text-xs font-extrabold text-[#fde68a]">
              <Gift size={14} className="shrink-0" /> Você tem {unclaimedClothingGiftsCount}{" "}
              {unclaimedClothingGiftsCount === 1
                ? "roupa de presente atrás da porta!"
                : "roupas de presente atrás da porta!"}
            </p>
            {onGoToDoorGift && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onGoToDoorGift();
                }}
                className="shrink-0 rounded-full bg-[#ffb627] px-3 py-1.5 text-[11px] font-extrabold text-[#141a38]"
              >
                🚪 Ir pra porta
              </button>
            )}
          </div>
        )}

        {/* ABAS PRINCIPAIS: TODAS AS PEÇAS DE ROUPA, ACESSÓRIOS E ESTILO DO ARMÁRIO */}
        <div className="flex flex-wrap gap-1">
          {(
            [
              ["shirt", "👕 Camisas"],
              ["regata", "🎽 Regatas"],
              ["moletom", "🧥 Moletons"],
              ["casaco", "🧥 Casacos"],
              ["sobretudo", "🧥 Sobretudo"],
              ["calca", "👖 Calças"],
              ["bermuda", "🩳 Bermudas"],
              ["oculos", "🕶️ Óculos"],
              ["bone", "🧢 Boné"],
              ["chapeu", "🎩 Chapéu"],
              ["furniture", "🎨 Armário"],
            ] as const
          ).map(([k, lbl]) => (
            <button
              key={k}
              type="button"
              onClick={() => {
                setGarmentTab(k);
                setGiftPanelOpen(false);
                setGiftingSavedItem(null);
                setExtraColor("#ffffff");
                setExtraDesign(k === "oculos" ? "sol" : "none");
                setExtraName("");
                setExtraImageUrl(null);
                setErr(null);
              }}
              className={`rounded-xl px-2.5 py-1.5 text-[10.5px] font-extrabold transition ${
                garmentTab === k
                  ? k === "furniture"
                    ? "bg-sky-400 text-[#0c1424] shadow"
                    : "bg-[#ffb627] text-[#141a38] shadow"
                  : "bg-white/10 text-white/80 hover:bg-white/15"
              }`}
            >
              {lbl}
            </button>
          ))}
        </div>

        {garmentTab === "furniture" ? (
          <div className="space-y-3 rounded-2xl bg-black/30 p-3 ring-1 ring-sky-400/30">
            <div>
              <p className="text-xs font-extrabold text-sky-300">
                Estilo e cor do Guarda-Roupas 3D
              </p>
              <p className="text-[10.5px] text-white/60">
                Veja o guarda-roupas mudando ao vivo no quarto sem embaçar o fundo!
              </p>
            </div>

            <div>
              <p className="mb-1.5 text-[11px] font-bold text-white/75">Estilo do móvel:</p>
              <div className="grid grid-cols-2 gap-1.5">
                {BOOKCASE_STYLES.map((st) => {
                  const active = wardrobeStyle === st.key && !wardrobeColor;
                  return (
                    <button
                      key={st.key}
                      type="button"
                      onClick={() =>
                        onChangeWardrobeAppearance?.({ style: st.key, color: null })
                      }
                      className={`flex items-center gap-2 rounded-xl px-2.5 py-2 text-left text-[11px] font-bold transition ${
                        active
                          ? "bg-white text-[#141a38] ring-2 ring-[#ffb627]"
                          : "bg-white/8 text-white/85 hover:bg-white/15"
                      }`}
                    >
                      <span
                        className="h-4 w-4 shrink-0 rounded-full ring-1 ring-white/30"
                        style={{ backgroundColor: st.swatch }}
                      />
                      <span className="truncate">{st.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <p className="text-[11px] font-bold text-white/75">Cor personalizada:</p>
                {wardrobeColor && (
                  <button
                    type="button"
                    onClick={() =>
                      onChangeWardrobeAppearance?.({ style: wardrobeStyle, color: null })
                    }
                    className="text-[10.5px] font-bold text-sky-300 hover:underline"
                  >
                    Voltar pra cor do estilo
                  </button>
                )}
              </div>
              <div className="grid grid-cols-6 gap-1.5">
                {BOOKCASE_COLOR_SWATCHES.filter((sw): sw is { label: string; color: string } =>
                  Boolean(sw.color),
                ).map((sw) => {
                  const active =
                    Boolean(wardrobeColor) &&
                    wardrobeColor?.toLowerCase() === sw.color.toLowerCase();
                  return (
                    <button
                      key={sw.color}
                      type="button"
                      title={sw.label}
                      onClick={() =>
                        onChangeWardrobeAppearance?.({ style: wardrobeStyle, color: sw.color })
                      }
                      className={`h-8 w-full rounded-xl transition ${
                        active
                          ? "scale-105 ring-2 ring-[#ffb627] ring-offset-2 ring-offset-[#161425]"
                          : "ring-1 ring-white/25 hover:scale-105"
                      }`}
                      style={{ backgroundColor: sw.color }}
                    />
                  );
                })}
              </div>
              <label className="mt-2 flex items-center justify-between rounded-xl bg-white/8 px-3 py-2 text-xs font-bold">
                <span className="text-white/85">Cor livre:</span>
                <input
                  type="color"
                  value={wardrobeColor ?? "#3a2314"}
                  onChange={(e) =>
                    onChangeWardrobeAppearance?.({
                      style: wardrobeStyle,
                      color: e.target.value,
                    })
                  }
                  className="h-7 w-10 cursor-pointer rounded border border-white/25 bg-transparent"
                />
              </label>
            </div>

            {onMoveWardrobe && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onMoveWardrobe();
                }}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-white/10 py-2 text-xs font-bold text-white/90 hover:bg-white/18"
              >
                <Move size={13} /> Mover guarda-roupas de lugar no quarto
              </button>
            )}
          </div>
        ) : garmentTab === "regata" ||
          garmentTab === "moletom" ||
          garmentTab === "casaco" ||
          garmentTab === "sobretudo" ||
          garmentTab === "oculos" ||
          garmentTab === "bone" ||
          garmentTab === "chapeu" ? (() => {
          const kind = garmentTab as ExtraGarmentKind;
          const kindMeta: Record<
            ExtraGarmentKind,
            { plural: string; createPrompt: string; placeholder: string; isTop: boolean }
          > = {
            regata: { plural: "Minhas regatas", createPrompt: "Crie a sua regata", placeholder: "Ex.: Regata Basquete", isTop: true },
            moletom: { plural: "Meus moletons", createPrompt: "Crie o seu moletom", placeholder: "Ex.: Moletom Cyber", isTop: true },
            casaco: { plural: "Meus casacos", createPrompt: "Crie o seu casaco", placeholder: "Ex.: Casaco Jaqueta", isTop: true },
            sobretudo: { plural: "Meus sobretudos", createPrompt: "Crie o seu sobretudo", placeholder: "Ex.: Sobretudo Neo", isTop: true },
            oculos: { plural: "Meus óculos", createPrompt: "Crie o seu óculos", placeholder: "Ex.: Óculos Escuros", isTop: false },
            bone: { plural: "Meus bonés", createPrompt: "Crie o seu boné", placeholder: "Ex.: Boné Ash", isTop: false },
            chapeu: { plural: "Meus chapéus", createPrompt: "Crie o seu chapéu", placeholder: "Ex.: Chapéu Cowboy", isTop: false },
          };
          const meta = kindMeta[kind];
          const myList = savedExtraGarments.filter((x) => x.kind === kind);
          const equipExtra = (item: ExtraGarmentItem) => {
            const cur = equippedExtras ?? {};
            let nextEq: EquippedAvatarExtras = { ...cur };
            if (item.kind === "oculos") {
              nextEq.glasses = { color: item.color, design: item.design };
            } else if (item.kind === "bone" || item.kind === "chapeu") {
              nextEq.headwear = { kind: item.kind, color: item.color, design: item.design };
            } else {
              nextEq.topKind = item.kind;
              nextEq.topColor = item.color;
              nextEq.topDesign = item.design;
              nextEq.topImageUrl = item.imageUrl ?? null;
            }
            onSaveExtraGarments?.(savedExtraGarments, nextEq, `✨ “${item.name}” vestido! Veja no Espelho 3D!`);
          };
          const createAndWearExtra = () => {
            const newItem: ExtraGarmentItem = {
              id: createUid("xgar"),
              kind,
              name: extraName.trim() || meta.placeholder.replace(/^Ex\.:\s*/i, ""),
              color: extraColor,
              design: extraDesign,
              imageUrl: extraImageUrl,
            };
            const nextList = [newItem, ...savedExtraGarments];
            const cur = equippedExtras ?? {};
            let nextEq: EquippedAvatarExtras = { ...cur };
            if (kind === "oculos") {
              nextEq.glasses = { color: newItem.color, design: newItem.design };
            } else if (kind === "bone" || kind === "chapeu") {
              nextEq.headwear = { kind, color: newItem.color, design: newItem.design };
            } else {
              nextEq.topKind = kind;
              nextEq.topColor = newItem.color;
              nextEq.topDesign = newItem.design;
              nextEq.topImageUrl = newItem.imageUrl ?? null;
            }
            onSaveExtraGarments?.(nextList, nextEq, `✨ “${newItem.name}” criado, guardado e vestido!`);
            // Reseta a peça em destaque para BRANCA lisa!
            setExtraColor("#ffffff");
            setExtraDesign(kind === "oculos" ? "sol" : "none");
            setExtraName("");
            setExtraImageUrl(null);
          };
          return (
            <div className="space-y-3">
              {/* Galeria superior de peças criadas -> clique abre no CABIDE gigante pra passar uma por uma! */}
              <div className="rounded-2xl bg-black/30 p-2.5 ring-1 ring-white/10">
                <div className="mb-1.5 flex items-center justify-between">
                  <span className="text-[11px] font-extrabold text-[#fde68a]">
                    {meta.plural} ({myList.length})
                  </span>
                  <div className="flex items-center gap-2">
                    {(kind === "oculos" && equippedExtras?.glasses) && (
                      <button
                        type="button"
                        onClick={() =>
                          onSaveExtraGarments?.(savedExtraGarments, { ...(equippedExtras ?? {}), glasses: null }, "Óculos retirado!")
                        }
                        className="rounded-full bg-white/10 px-2 py-0.5 text-[9.5px] font-bold text-white/80 hover:bg-rose-500/30"
                      >
                        Tirar óculos
                      </button>
                    )}
                    {((kind === "bone" || kind === "chapeu") && equippedExtras?.headwear?.kind === kind) && (
                      <button
                        type="button"
                        onClick={() =>
                          onSaveExtraGarments?.(savedExtraGarments, { ...(equippedExtras ?? {}), headwear: null }, "Acessório retirado!")
                        }
                        className="rounded-full bg-white/10 px-2 py-0.5 text-[9.5px] font-bold text-white/80 hover:bg-rose-500/30"
                      >
                        Tirar {kind === "bone" ? "boné" : "chapéu"}
                      </button>
                    )}
                    <span className="text-[10px] text-white/50">Clique pra abrir no cabide</span>
                  </div>
                </div>
                {myList.length === 0 ? (
                  <p className="py-2 text-center text-[11px] text-white/45">
                    Suas peças criadas aparecerão aqui! Clique nelas pra ver no cabide do armário.
                  </p>
                ) : (
                  <div className="flex gap-2 overflow-x-auto pb-1">
                    {myList.map((it, idx) => (
                      <div
                        key={it.id}
                        className="group relative flex w-24 shrink-0 flex-col items-center rounded-xl bg-white/6 p-1.5 ring-1 ring-white/10 transition hover:bg-white/14"
                      >
                        <button
                          type="button"
                          onClick={() => setHangerViewer({ category: kind, index: idx })}
                          className="flex flex-col items-center"
                        >
                          <ExtraGarmentThumbnail
                            kind={it.kind}
                            color={it.color}
                            design={it.design}
                            imageUrl={it.imageUrl}
                            size="sm"
                          />
                          <span className="mt-0.5 max-w-[84px] truncate text-[9.5px] font-bold text-white/90">
                            {it.name}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const nextList = savedExtraGarments.filter((x) => x.id !== it.id);
                            onSaveExtraGarments?.(nextList, equippedExtras ?? {}, `“${it.name}” removido.`);
                          }}
                          title="Excluir"
                          className="absolute top-1 right-1 rounded-full bg-black/60 p-1 text-white/65 opacity-0 transition group-hover:opacity-100 hover:bg-rose-600 hover:text-white"
                        >
                          <Trash2 size={9} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* PRÉVIA GRANDE EM DESTAQUE (sempre começa BRANCA com texto piscando!) */}
              <div className="flex items-center justify-around gap-3 rounded-2xl bg-black/35 px-4 py-3 ring-1 ring-white/10">
                <div className="flex flex-col items-center">
                  <ExtraGarmentThumbnail
                    kind={kind}
                    color={extraColor}
                    design={extraDesign}
                    imageUrl={extraImageUrl}
                    size="lg"
                  />
                  <span className="mt-1 animate-pulse text-[11px] font-extrabold tracking-wide text-[#fde68a]">
                    {meta.createPrompt}
                  </span>
                </div>
                <div className="flex-1 space-y-2">
                  <label className="block">
                    <span className="text-[10.5px] font-bold text-white/75">Nome desta peça</span>
                    <input
                      type="text"
                      maxLength={24}
                      value={extraName}
                      onChange={(e) => setExtraName(e.target.value)}
                      placeholder={meta.placeholder}
                      className="mt-0.5 w-full rounded-xl border border-white/15 bg-black/45 px-2.5 py-1.5 text-xs text-white outline-none focus:border-[#ffb627]"
                    />
                  </label>
                  <div className="flex items-center justify-between">
                    <span className="text-[10.5px] font-bold text-white/75">Cor:</span>
                    <label className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-bold text-white/80 hover:bg-white/20">
                      <span>Cor livre</span>
                      <input
                        type="color"
                        value={extraColor}
                        onChange={(e) => setExtraColor(e.target.value)}
                        className="h-4 w-4 cursor-pointer border-0 bg-transparent p-0"
                      />
                    </label>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {CLOTH_COLORS.map((col) => (
                      <button
                        key={col}
                        type="button"
                        onClick={() => setExtraColor(col)}
                        className={`h-5 w-5 rounded-full ring-1 ring-white/30 transition ${
                          extraColor.toLowerCase() === col.toLowerCase()
                            ? "scale-115 ring-2 ring-white"
                            : "opacity-80 hover:opacity-100"
                        }`}
                        style={{ backgroundColor: col }}
                      />
                    ))}
                  </div>
                </div>
              </div>

              {/* Opções de estampa/lente */}
              {kind === "oculos" ? (
                <div className="grid grid-cols-2 gap-2">
                  {[
                    ["sol", "🕶️ Lente Escura (Sol)"],
                    ["grau", "👓 Lente Clara (Grau/Gamer)"],
                  ].map(([dk, dl]) => (
                    <button
                      key={dk}
                      type="button"
                      onClick={() => setExtraDesign(dk!)}
                      className={`rounded-xl py-2 text-xs font-extrabold transition ${
                        extraDesign === dk ? "bg-[#ffb627] text-[#141a38]" : "bg-white/10 text-white/80"
                      }`}
                    >
                      {dl}
                    </button>
                  ))}
                </div>
              ) : meta.isTop ? (
                <div className="grid grid-cols-5 gap-1.5">
                  {SHIRT_DESIGNS.map((d) => (
                    <button
                      key={d.key}
                      type="button"
                      onClick={() => {
                        setExtraDesign(d.key);
                        setExtraImageUrl(null);
                      }}
                      className={`flex flex-col items-center gap-0.5 rounded-xl py-1.5 text-[10px] font-bold transition ${
                        extraDesign === d.key && !extraImageUrl
                          ? "bg-[#ffb627] text-[#141a38]"
                          : "bg-white/8 text-white/80 hover:bg-white/15"
                      }`}
                    >
                      <span className="text-base">{d.emoji}</span>
                      <span className="truncate">{d.label}</span>
                    </button>
                  ))}
                </div>
              ) : null}

              <div className="flex items-center justify-between pt-1">
                {onLookInMirror ? (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onLookInMirror();
                    }}
                    className="inline-flex items-center gap-1 rounded-full bg-sky-500/25 px-3 py-2 text-[11px] font-extrabold text-sky-200 ring-1 ring-sky-400/40"
                  >
                    <Sparkles size={12} /> Espelho
                  </button>
                ) : (
                  <span />
                )}
                <button
                  type="button"
                  onClick={createAndWearExtra}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#ffb627] px-4 py-2 text-xs font-extrabold text-[#141a38] shadow hover:brightness-105"
                >
                  ✨ Criar & Vestir!
                </button>
              </div>
              {/* Evita aviso de variável não usada caso equipExtra seja usado no hanger */}
              {false && myList[0] && (
                <button type="button" onClick={() => equipExtra(myList[0]!)} />
              )}
            </div>
          );
        })() : (
        <>

        {/* GALERIA DE PEÇAS SALVAS (fotinhas prontas + presentes protegidos contra edição!) */}
        <div className="rounded-2xl bg-black/30 p-2.5 ring-1 ring-white/10">
          <div className="mb-1.5 flex items-center justify-between">
            <span className="text-[11px] font-extrabold text-[#fde68a]">
              {isShirt
                ? `🧥 Minhas camisas (${savedShirts.length})`
                : `👖 Minhas calças & bermudas (${savedBottoms.length})`}
            </span>
            <span className="text-[10px] text-white/50">Clique pra ver no cabide · 🎁 = não editável</span>
          </div>

          {isShirt ? (
            savedShirts.length === 0 ? (
              <p className="py-2 text-center text-[11px] text-white/45">
                Suas camisas criadas e presentes recebidos vão aparecer aqui!
              </p>
            ) : (
              <div className="flex gap-2 overflow-x-auto pb-1">
                {savedShirts.map((sh, idx) => {
                  const isWearing =
                    (equippedExtras?.topKind ?? "camisa") === "camisa" &&
                    profile.shirtColor.toLowerCase() === sh.shirtColor.toLowerCase() &&
                    profile.shirtDesign === sh.shirtDesign &&
                    (sh.imageUrl ? profile.shirtImageUrl === sh.imageUrl : !profile.shirtImageUrl);
                  return (
                    <div
                      key={sh.id}
                      title={
                        sh.isGift
                          ? `Presente de @${sh.giftedBy || "amigo"} (original protegido — não editável)`
                          : sh.name
                      }
                      className={`group relative flex w-24 shrink-0 flex-col items-center rounded-xl p-1.5 transition ${
                        isWearing
                          ? "bg-amber-400/20 ring-2 ring-[#ffb627]"
                          : "bg-white/6 hover:bg-white/12 ring-1 ring-white/10"
                      }`}
                    >
                      <button
                        type="button"
                        disabled={busyId === sh.id}
                        onClick={() => setHangerViewer({ category: "shirt", index: idx })}
                        className="flex flex-col items-center"
                      >
                        <ShirtThumbnail
                          color={sh.shirtColor}
                          design={sh.shirtDesign}
                          imageUrl={sh.imageUrl}
                          size="sm"
                        />
                        <span className="mt-0.5 max-w-[84px] truncate text-[9.5px] font-bold text-white/90">
                          {sh.name}
                        </span>
                        {sh.isGift && (
                          <span className="mt-0.5 inline-flex items-center gap-0.5 rounded-full bg-amber-400/20 px-1.5 py-0.5 text-[8.5px] font-extrabold text-[#fde68a]">
                            <Lock size={8} /> @{sh.giftedBy || "presente"}
                          </span>
                        )}
                      </button>
                      {!sh.isGift && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            openGiftForSavedShirt(sh);
                          }}
                          title="Enviar esta camisa de presente pra um amigo"
                          className="absolute top-1 left-1 rounded-full bg-rose-500/85 p-1 text-white shadow transition hover:scale-110 hover:bg-rose-500"
                        >
                          <Gift size={9} />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => void handleDeleteSavedShirt(sh.id)}
                        title="Remover do guarda-roupas"
                        className="absolute top-1 right-1 rounded-full bg-black/60 p-1 text-white/65 opacity-0 transition group-hover:opacity-100 hover:bg-rose-600 hover:text-white"
                      >
                        <Trash2 size={9} />
                      </button>
                    </div>
                  );
                })}
              </div>
            )
          ) : savedBottoms.length === 0 ? (
            <p className="py-2 text-center text-[11px] text-white/45">
              Suas calças e bermudas criadas (e presentes de amigos) vão aparecer aqui!
            </p>
          ) : (
            <div className="flex gap-2 overflow-x-auto pb-1">
              {savedBottoms.map((bt, idx) => {
                const isWearing =
                  profile.pantsStyle === bt.style &&
                  profile.pantsColor.toLowerCase() === bt.color.toLowerCase() &&
                  profile.pantsDesign === bt.design &&
                  (bt.imageUrl ? profile.pantsImageUrl === bt.imageUrl : !profile.pantsImageUrl);
                return (
                  <div
                    key={bt.id}
                    title={
                      bt.isGift
                        ? `Presente de @${bt.giftedBy || "amigo"} (original protegido — não editável)`
                        : bt.name
                    }
                    className={`group relative flex w-24 shrink-0 flex-col items-center rounded-xl p-1.5 transition ${
                      isWearing
                        ? "bg-amber-400/20 ring-2 ring-[#ffb627]"
                        : "bg-white/6 hover:bg-white/12 ring-1 ring-white/10"
                    }`}
                  >
                    <button
                      type="button"
                      disabled={busyId === bt.id}
                      onClick={() =>
                        setHangerViewer({
                          category: garmentTab === "bermuda" ? "bermuda" : "calca",
                          index: idx,
                        })
                      }
                      className="flex flex-col items-center"
                    >
                      <BottomThumbnail
                        style={bt.style}
                        color={bt.color}
                        design={bt.design}
                        imageUrl={bt.imageUrl}
                        size="sm"
                      />
                      <span className="mt-0.5 max-w-[84px] truncate text-[9.5px] font-bold text-white/90">
                        {bt.name}
                      </span>
                      {bt.isGift && (
                        <span className="mt-0.5 inline-flex items-center gap-0.5 rounded-full bg-amber-400/20 px-1.5 py-0.5 text-[8.5px] font-extrabold text-[#fde68a]">
                          <Lock size={8} /> @{bt.giftedBy || "presente"}
                        </span>
                      )}
                    </button>
                    {!bt.isGift && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          openGiftForSavedBottom(bt);
                        }}
                        title={`Enviar esta ${bt.style === "bermuda" ? "bermuda" : "calça"} de presente pra um amigo`}
                        className="absolute top-1 left-1 rounded-full bg-rose-500/85 p-1 text-white shadow transition hover:scale-110 hover:bg-rose-500"
                      >
                        <Gift size={9} />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => void handleDeleteSavedBottom(bt.id)}
                      title="Remover do guarda-roupas"
                      className="absolute top-1 right-1 rounded-full bg-black/60 p-1 text-white/65 opacity-0 transition group-hover:opacity-100 hover:bg-rose-600 hover:text-white"
                    >
                      <Trash2 size={9} />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* BARRA DE VAGAS DE CRIAÇÃO ("CRIOU, TRAVOU!" + COMPRAR +1 POR 3 🪙) */}
        {!isUnlimited && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-amber-500/12 px-3 py-2 text-[11px] ring-1 ring-amber-400/35">
            {(() => {
              const kind =
                garmentTab === "shirt" ? "shirt" : garmentTab === "bermuda" ? "shorts" : "pants";
              const rem =
                kind === "shirt" ? shirtsRemaining : kind === "shorts" ? shortsRemaining : pantsRemaining;
              const label =
                kind === "shirt" ? "camisas" : kind === "shorts" ? "bermudas" : "calças";
              return (
                <>
                  <span className="inline-flex items-center gap-1 font-bold text-amber-100">
                    {rem > 0 ? (
                      <>✨ Vagas livres pra criar {label}: {rem} · Depois de criar, fica travada!</>
                    ) : (
                      <>
                        🔒 Sem vagas grátis de {label} (Saldo: <CoinIcon size={13} /> {coinsBalance})
                      </>
                    )}
                  </span>
                  {onBuyGarmentSlot && (
                    <button
                      type="button"
                      disabled={coinsBalance < 3}
                      onClick={() => onBuyGarmentSlot(kind)}
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10.5px] font-extrabold transition ${
                        coinsBalance >= 3
                          ? "bg-[#ffb627] text-[#141a38] hover:bg-[#ffd166]"
                          : "cursor-not-allowed bg-white/10 text-white/45"
                      }`}
                    >
                      +1 vaga (<CoinIcon size={12} /> 3)
                    </button>
                  )}
                </>
              );
            })()}
          </div>
        )}

        {/* PRÉVIA GRANDE DA PEÇA QUE VOCÊ ESTÁ CRIANDO (sempre começa BRANCA com texto piscando!) */}
        <div className="flex items-center justify-around gap-3 rounded-2xl bg-black/35 px-4 py-2.5 ring-1 ring-white/10">
          <div className="flex flex-col items-center">
            {isShirt ? (
              <ShirtThumbnail
                color={shirtColor}
                design={shirtDesign}
                imageUrl={shirtMode !== "presets" ? shirtCustomPreview : null}
                size="lg"
              />
            ) : (
              <BottomThumbnail
                style={garmentTab === "bermuda" ? "bermuda" : "calca"}
                color={bottomColor}
                design={bottomDesign}
                imageUrl={bottomMode !== "presets" ? bottomCustomPreview : null}
                size="lg"
              />
            )}
            <span className="mt-1 animate-pulse text-[11px] font-extrabold tracking-wide text-[#fde68a]">
              {isShirt
                ? "Crie a sua camisa"
                : garmentTab === "bermuda"
                  ? "Crie a sua bermuda"
                  : "Crie a sua calça"}
            </span>
          </div>
          <div className="flex-1 space-y-2">
            <label className="block">
              <span className="text-[10.5px] font-bold text-white/75">
                Nome desta {isShirt ? "camisa" : garmentTab === "bermuda" ? "bermuda" : "calça"}
              </span>
              <input
                type="text"
                maxLength={24}
                value={activeName}
                onChange={(e) => {
                  if (isShirt) {
                    setSelectedSavedShirtId(null);
                    setShirtName(e.target.value);
                  } else {
                    setSelectedSavedBottomId(null);
                    setBottomName(e.target.value);
                  }
                }}
                placeholder={
                  isShirt
                    ? "Ex.: Camisa Kratos"
                    : garmentTab === "bermuda"
                      ? "Ex.: Bermuda Praia"
                      : "Ex.: Calça Cyber"
                }
                className="mt-0.5 w-full rounded-xl border border-white/15 bg-black/45 px-2.5 py-1.5 text-xs text-white outline-none focus:border-[#ffb627]"
              />
            </label>
            <div className="flex items-center justify-between">
              <span className="text-[10.5px] font-bold text-white/75">Cor:</span>
              <label className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-bold text-white/80 hover:bg-white/20">
                <span>Cor livre</span>
                <input
                  type="color"
                  value={activeColor}
                  onChange={(e) => {
                    if (isShirt) {
                      setSelectedSavedShirtId(null);
                      setShirtColor(e.target.value);
                    } else {
                      setSelectedSavedBottomId(null);
                      setBottomColor(e.target.value);
                    }
                  }}
                  className="h-4 w-4 cursor-pointer border-0 bg-transparent p-0"
                />
              </label>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {CLOTH_COLORS.map((col) => (
                <button
                  key={col}
                  type="button"
                  onClick={() => {
                    if (isShirt) {
                      setSelectedSavedShirtId(null);
                      setShirtColor(col);
                    } else {
                      setSelectedSavedBottomId(null);
                      setBottomColor(col);
                    }
                  }}
                  className={`h-5 w-5 rounded-full ring-1 ring-white/30 transition ${
                    activeColor.toLowerCase() === col.toLowerCase()
                      ? "scale-115 ring-2 ring-white"
                      : "opacity-80 hover:opacity-100"
                  }`}
                  style={{ backgroundColor: col }}
                />
              ))}
            </div>
          </div>
        </div>

        {/* 4 ABAS DE ESTAMPA: ESTILOS · GOOGLE · DESENHAR · FOTO */}
        <div className="grid grid-cols-4 gap-1.5">
          <button
            type="button"
            onClick={() => (isShirt ? setShirtMode("presets") : setBottomMode("presets"))}
            className={`inline-flex items-center justify-center gap-1 rounded-xl py-1.5 text-[10.5px] font-extrabold ${
              activeMode === "presets" ? "bg-[#ffb627] text-[#141a38]" : "bg-white/10 text-white/75"
            }`}
          >
            <Sparkles size={11} /> {isShirt ? "Estampas" : "Estilos"}
          </button>
          <button
            type="button"
            onClick={() => (isShirt ? setShirtMode("google") : setBottomMode("google"))}
            className={`inline-flex items-center justify-center gap-1 rounded-xl py-1.5 text-[10.5px] font-extrabold ${
              activeMode === "google" ? "bg-[#ffb627] text-[#141a38]" : "bg-white/10 text-white/75"
            }`}
          >
            <Globe size={11} /> Google
          </button>
          <button
            type="button"
            onClick={() => (isShirt ? setShirtMode("draw") : setBottomMode("draw"))}
            className={`inline-flex items-center justify-center gap-1 rounded-xl py-1.5 text-[10.5px] font-extrabold ${
              activeMode === "draw" ? "bg-[#ffb627] text-[#141a38]" : "bg-white/10 text-white/75"
            }`}
          >
            <Paintbrush size={11} /> Desenhar
          </button>
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className={`inline-flex items-center justify-center gap-1 rounded-xl py-1.5 text-[10.5px] font-extrabold ${
              activeMode === "photo" ? "bg-[#ffb627] text-[#141a38]" : "bg-white/10 text-white/75"
            }`}
          >
            <ImagePlus size={11} /> Foto
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              void handlePickPhoto(e.target.files?.[0] ?? null);
              e.target.value = "";
            }}
          />
        </div>

        {activeMode === "presets" && (
          <div className={`grid gap-1.5 ${isShirt ? "grid-cols-5" : "grid-cols-4"}`}>
            {(isShirt ? SHIRT_DESIGNS : BOTTOM_DESIGNS).map((d) => (
              <button
                key={d.key}
                type="button"
                onClick={() => {
                  if (isShirt) {
                    setSelectedSavedShirtId(null);
                    setShirtDesign(d.key);
                  } else {
                    setSelectedSavedBottomId(null);
                    setBottomDesign(d.key);
                  }
                }}
                className={`flex flex-col items-center rounded-xl py-1.5 text-center transition ${
                  activeDesign === d.key
                    ? "bg-white text-[#141a38] ring-2 ring-[#ffb627]"
                    : "bg-white/8 text-white/80 hover:bg-white/15"
                }`}
              >
                <span className="text-lg">{d.emoji}</span>
                <span className="text-[9px] font-extrabold">{d.label}</span>
              </button>
            ))}
          </div>
        )}

        {activeMode === "google" && (
          <div className="space-y-2">
            <div className="flex gap-1.5">
              <input
                type="text"
                value={googleQuery}
                onChange={(e) => setGoogleQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") void handleSearchGoogle();
                }}
                placeholder="Ex.: Umbrella Corp, Triforce, Naruto, PlayStation..."
                className="flex-1 rounded-xl border border-white/15 bg-black/45 px-3 py-1.5 text-xs text-white outline-none focus:border-[#ffb627]"
              />
              <button
                type="button"
                disabled={googleBusy}
                onClick={() => void handleSearchGoogle()}
                className="inline-flex items-center gap-1 rounded-xl bg-sky-500 px-3 py-1.5 text-xs font-extrabold text-white disabled:opacity-60"
              >
                {googleBusy ? <Loader2 size={12} className="animate-spin" /> : <Search size={12} />}
                Buscar
              </button>
            </div>
            {googleResults.length > 0 && (
              <div className="grid max-h-36 grid-cols-4 gap-1.5 overflow-y-auto pr-1">
                {googleResults.map((img) => {
                  const selected = activeCustomData === img.url;
                  return (
                    <button
                      key={img.id}
                      type="button"
                      onClick={() => {
                        if (isShirt) {
                          setSelectedSavedShirtId(null);
                          setShirtCustomData(img.url);
                          setShirtCustomPreview(img.previewUrl || img.url);
                        } else {
                          setSelectedSavedBottomId(null);
                          setBottomCustomData(img.url);
                          setBottomCustomPreview(img.previewUrl || img.url);
                        }
                      }}
                      className={`overflow-hidden rounded-xl bg-black/40 p-1 transition ${
                        selected ? "ring-2 ring-[#ffb627]" : "ring-1 ring-white/10 hover:ring-white/35"
                      }`}
                    >
                      <img
                        src={img.previewUrl}
                        alt={img.title}
                        className="h-14 w-full rounded-lg object-contain"
                      />
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {activeMode === "draw" && (
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                {PEN_COLORS.map((pc) => (
                  <button
                    key={pc}
                    type="button"
                    onClick={() => setPenColor(pc)}
                    className={`h-5 w-5 rounded-full ring-1 ring-white/30 ${
                      penColor === pc ? "scale-115 ring-2 ring-[#ffb627]" : ""
                    }`}
                    style={{ backgroundColor: pc }}
                  />
                ))}
              </div>
              <button
                type="button"
                onClick={handleClearCanvas}
                className="inline-flex items-center gap-1 rounded-full bg-white/12 px-2.5 py-1 text-[10.5px] font-bold text-white/80 hover:bg-white/20"
              >
                <Eraser size={11} /> Limpar
              </button>
            </div>
            <canvas
              ref={drawCanvasRef}
              width={240}
              height={240}
              onPointerDown={handleDrawDown}
              onPointerMove={handleDrawMove}
              onPointerUp={handleDrawUp}
              onPointerCancel={handleDrawUp}
              className="mx-auto h-36 w-36 touch-none rounded-2xl ring-2 ring-white/25"
              style={{ backgroundColor: activeColor }}
            />
          </div>
        )}

        {/* PAINEL DE EMBRULHAR E ENVIAR ROUPA DE PRESENTE ATRÁS DA PORTA DO AMIGO! */}
        {giftPanelOpen && (
          <div
            ref={giftPanelRef}
            className="space-y-2.5 rounded-2xl bg-rose-500/12 p-3 ring-1 ring-rose-400/45"
          >
            <div className="flex items-center gap-2.5 rounded-xl bg-black/35 p-2 ring-1 ring-white/10">
              {(giftingSavedItem ? giftingSavedItem.kind === "shirt" : isShirt) ? (
                <ShirtThumbnail
                  color={giftingSavedItem ? giftingSavedItem.color : shirtColor}
                  design={giftingSavedItem ? giftingSavedItem.design : shirtDesign}
                  imageUrl={
                    giftingSavedItem
                      ? giftingSavedItem.imageUrl
                      : shirtMode !== "presets"
                        ? shirtCustomPreview
                        : null
                  }
                  size="sm"
                />
              ) : (
                <BottomThumbnail
                  style={
                    (giftingSavedItem ? giftingSavedItem.kind : garmentTab) === "bermuda"
                      ? "bermuda"
                      : "calca"
                  }
                  color={giftingSavedItem ? giftingSavedItem.color : bottomColor}
                  design={giftingSavedItem ? giftingSavedItem.design : bottomDesign}
                  imageUrl={
                    giftingSavedItem
                      ? giftingSavedItem.imageUrl
                      : bottomMode !== "presets"
                        ? bottomCustomPreview
                        : null
                  }
                  size="sm"
                />
              )}
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-1.5 text-xs font-extrabold text-rose-200">
                  <Gift size={13} className="shrink-0" />
                  <span className="truncate">
                    {giftingSavedItem
                      ? `Presentear “${giftingSavedItem.name}”`
                      : `Presentear nova ${isShirt ? "camisa" : garmentTab === "bermuda" ? "bermuda" : "calça"}`}
                  </span>
                </p>
                <p className="mt-0.5 text-[10.5px] leading-snug text-white/75">
                  {giftingSavedItem ? (
                    <>
                      Esta peça <b>sairá do seu guarda-roupas</b> e vai aparecer numa caixa de presente{" "}
                      <b>atrás da porta</b> do seu amigo (protegida contra edição)!
                    </>
                  ) : (
                    <>
                      Vai aparecer numa caixa de presente <b>atrás da porta</b> do seu amigo (sem cópia no seu armário e protegida contra edição)!
                    </>
                  )}
                </p>
                {giftingSavedItem && (
                  <button
                    type="button"
                    onClick={() => setGiftingSavedItem(null)}
                    className="mt-1 text-[10px] font-bold text-amber-300 underline hover:text-amber-200"
                  >
                    Ou enviar a peça do editor acima
                  </button>
                )}
              </div>
            </div>

            {friends.length === 0 ? (
              <p className="text-[11px] font-semibold text-amber-300">
                Adicione amigos primeiro pra poder presentear roupas!
              </p>
            ) : (
              <>
                <select
                  value={giftRecipientId}
                  onChange={(e) => setGiftRecipientId(e.target.value)}
                  className="w-full rounded-xl border border-white/15 bg-black/45 px-3 py-2 text-xs text-white outline-none focus:border-rose-400"
                >
                  {friends.map((f) => (
                    <option key={f.profile.userId} value={f.profile.userId}>
                      {f.profile.displayName} (@{f.profile.username})
                    </option>
                  ))}
                </select>

                {/* Cores da caixa 3D e do laço que vão aparecer atrás da porta do amigo! */}
                <div className="grid grid-cols-2 gap-2">
                  <div className="rounded-xl bg-black/30 p-2">
                    <span className="text-[10px] font-bold text-white/70">Cor da caixa</span>
                    <div className="mt-1 flex flex-wrap gap-1.5">
                      {GIFT_BOX_COLORS.map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => setGiftBoxColor(c)}
                          className={`h-5 w-5 rounded-full ring-1 ring-white/30 ${
                            giftBoxColor === c ? "scale-115 ring-2 ring-white" : "opacity-80"
                          }`}
                          style={{ backgroundColor: c }}
                        />
                      ))}
                    </div>
                  </div>
                  <div className="rounded-xl bg-black/30 p-2">
                    <span className="text-[10px] font-bold text-white/70">Cor do laço</span>
                    <div className="mt-1 flex flex-wrap gap-1.5">
                      {GIFT_RIBBON_COLORS.map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => setGiftRibbonColor(c)}
                          className={`h-5 w-5 rounded-full ring-1 ring-white/30 ${
                            giftRibbonColor === c ? "scale-115 ring-2 ring-white" : "opacity-80"
                          }`}
                          style={{ backgroundColor: c }}
                        />
                      ))}
                    </div>
                  </div>
                </div>

                <input
                  type="text"
                  maxLength={120}
                  value={giftNote}
                  onChange={(e) => setGiftNote(e.target.value)}
                  placeholder="Recadinho pro seu amigo (opcional)..."
                  className="w-full rounded-xl border border-white/15 bg-black/45 px-3 py-1.5 text-xs text-white outline-none focus:border-rose-400"
                />
                <div className="flex justify-end gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setGiftPanelOpen(false);
                      setGiftingSavedItem(null);
                    }}
                    className="rounded-full bg-white/10 px-3 py-1.5 text-[11px] font-bold text-white/75"
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    disabled={sendingGift}
                    onClick={() => void handleSendGift()}
                    className="inline-flex items-center gap-1 rounded-full bg-rose-500 px-4 py-1.5 text-[11px] font-extrabold text-white disabled:opacity-60"
                  >
                    {sendingGift && <Loader2 size={12} className="animate-spin" />}
                    🎁 Embrulhar e Enviar!
                  </button>
                </div>
              </>
            )}
          </div>
        )}

        {err && <p className="text-xs font-semibold text-rose-300">{err}</p>}

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <div className="flex flex-wrap items-center gap-1.5">
            {onMoveWardrobe && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onMoveWardrobe();
                }}
                className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-2 text-[11px] font-bold text-white/80 hover:bg-white/20"
              >
                <Move size={12} /> Mover
              </button>
            )}
            {onLookInMirror && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onLookInMirror();
                }}
                className="inline-flex items-center gap-1 rounded-full bg-sky-500/20 px-2.5 py-2 text-[11px] font-bold text-sky-200 ring-1 ring-sky-400/40 hover:bg-sky-500/30"
              >
                <Sparkles size={12} /> Espelho
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setGiftRecipientId((curr) => curr || friends[0]?.profile.userId || "");
                if (!giftPanelOpen) {
                  // Se o jogador selecionou uma peça salva (ex.: Camisa Pokemon) e não mexeu no editor, envia ELA direto!
                  if (isShirt && selectedSavedShirtId) {
                    const saved = savedShirts.find((s) => s.id === selectedSavedShirtId && !s.isGift);
                    if (saved) {
                      openGiftForSavedShirt(saved);
                      return;
                    }
                  } else if (!isShirt && selectedSavedBottomId) {
                    const saved = savedBottoms.find((b) => b.id === selectedSavedBottomId && !b.isGift);
                    if (saved) {
                      openGiftForSavedBottom(saved);
                      return;
                    }
                  }
                  setGiftingSavedItem(null);
                  setGiftPanelOpen(true);
                } else {
                  setGiftPanelOpen(false);
                  setGiftingSavedItem(null);
                }
              }}
              className="inline-flex items-center gap-1 rounded-full bg-rose-500/25 px-2.5 py-2 text-[11px] font-extrabold text-rose-200 ring-1 ring-rose-400/45 hover:bg-rose-500/35"
            >
              <Gift size={12} /> Dar de presente
            </button>
          </div>
          {(() => {
            const kind =
              garmentTab === "shirt" ? "shirt" : garmentTab === "bermuda" ? "shorts" : "pants";
            const rem =
              kind === "shirt" ? shirtsRemaining : kind === "shorts" ? shortsRemaining : pantsRemaining;
            const locked = !isUnlimited && rem <= 0;
            return locked && onBuyGarmentSlot ? (
              <button
                type="button"
                disabled={coinsBalance < 3}
                onClick={() => onBuyGarmentSlot(kind)}
                className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-extrabold shadow ${
                  coinsBalance >= 3
                    ? "bg-[#ffb627] text-[#141a38]"
                    : "cursor-not-allowed bg-white/12 text-white/45"
                }`}
              >
                <Lock size={13} /> Comprar +1 vaga (<CoinIcon size={13} /> 3)
              </button>
            ) : (
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleSaveAndWear()}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#ffb627] px-4 py-2 text-xs font-extrabold text-[#141a38] shadow disabled:opacity-60"
              >
                {saving && <Loader2 size={13} className="animate-spin" />}
                {isShirt ? "👕 Criar & Vestir!" : garmentTab === "bermuda" ? "🩳 Criar & Vestir!" : "👖 Criar & Vestir!"}
              </button>
            );
          })()}
        </div>
        </>
        )}

        {/* TELA DE ARMÁRIO COM CABIDE: mostra a peça criada BEM GRANDE pendurada no cabide pra ir passando uma por uma! */}
        {hangerViewer && (() => {
          const cat = hangerViewer.category;
          const items: Array<{
            id: string;
            name: string;
            isGift?: boolean;
            giftedBy?: string | null;
            renderLarge: () => React.ReactNode;
            onWear: () => void;
            onGift?: () => void;
            onDelete: () => void;
          }> =
            cat === "shirt"
              ? savedShirts.map((sh) => ({
                  id: sh.id,
                  name: sh.name,
                  isGift: sh.isGift,
                  giftedBy: sh.giftedBy,
                  renderLarge: () => (
                    <div className="scale-145 py-4">
                      <ShirtThumbnail
                        color={sh.shirtColor}
                        design={sh.shirtDesign}
                        imageUrl={sh.imageUrl}
                        size="lg"
                      />
                    </div>
                  ),
                  onWear: () => {
                    onSaveExtraGarments?.(savedExtraGarments, {
                      ...(equippedExtras ?? {}),
                      topKind: "camisa",
                      topColor: undefined,
                      topDesign: undefined,
                      topImageUrl: null,
                    });
                    void handleWearSavedShirt(sh);
                    setHangerViewer(null);
                  },
                  onGift: sh.isGift
                    ? undefined
                    : () => {
                        setHangerViewer(null);
                        openGiftForSavedShirt(sh);
                      },
                  onDelete: () => {
                    void handleDeleteSavedShirt(sh.id);
                    setHangerViewer(null);
                  },
                }))
              : cat === "calca" || cat === "bermuda"
                ? savedBottoms.map((bt) => ({
                    id: bt.id,
                    name: bt.name,
                    isGift: bt.isGift,
                    giftedBy: bt.giftedBy,
                    renderLarge: () => (
                      <div className="scale-145 py-4">
                        <BottomThumbnail
                          style={bt.style}
                          color={bt.color}
                          design={bt.design}
                          imageUrl={bt.imageUrl}
                          size="lg"
                        />
                      </div>
                    ),
                    onWear: () => {
                      void handleWearSavedBottom(bt);
                      setHangerViewer(null);
                    },
                    onGift: bt.isGift
                      ? undefined
                      : () => {
                          setHangerViewer(null);
                          openGiftForSavedBottom(bt);
                        },
                    onDelete: () => {
                      void handleDeleteSavedBottom(bt.id);
                      setHangerViewer(null);
                    },
                  }))
                : savedExtraGarments
                    .filter((x) => x.kind === cat)
                    .map((it) => ({
                      id: it.id,
                      name: it.name,
                      renderLarge: () => (
                        <ExtraGarmentThumbnail
                          kind={it.kind}
                          color={it.color}
                          design={it.design}
                          imageUrl={it.imageUrl}
                          size="xl"
                        />
                      ),
                      onWear: () => {
                        const cur = equippedExtras ?? {};
                        const nextEq: EquippedAvatarExtras = { ...cur };
                        if (it.kind === "oculos") {
                          nextEq.glasses = { color: it.color, design: it.design };
                        } else if (it.kind === "bone" || it.kind === "chapeu") {
                          nextEq.headwear = { kind: it.kind, color: it.color, design: it.design };
                        } else {
                          nextEq.topKind = it.kind;
                          nextEq.topColor = it.color;
                          nextEq.topDesign = it.design;
                          nextEq.topImageUrl = it.imageUrl ?? null;
                        }
                        onSaveExtraGarments?.(
                          savedExtraGarments,
                          nextEq,
                          `✨ “${it.name}” vestido! Veja no Espelho 3D!`,
                        );
                        setHangerViewer(null);
                      },
                      onDelete: () => {
                        const nextList = savedExtraGarments.filter((x) => x.id !== it.id);
                        onSaveExtraGarments?.(nextList, equippedExtras ?? {}, `“${it.name}” removido.`);
                        setHangerViewer(null);
                      },
                    }));

          if (items.length === 0) return null;
          const safeIdx = ((hangerViewer.index % items.length) + items.length) % items.length;
          const current = items[safeIdx]!;
          const showCoatHanger =
            cat !== "oculos" && cat !== "bone" && cat !== "chapeu";

          return (
            <div
              className="fixed inset-0 z-[65] flex items-center justify-center bg-black/78 p-4 backdrop-blur-sm"
              onClick={() => setHangerViewer(null)}
            >
              <div
                className="relative flex w-full max-w-md flex-col items-center space-y-3 rounded-3xl bg-gradient-to-b from-[#231a16] via-[#17131f] to-[#120e18] p-5 text-white shadow-2xl ring-1 ring-amber-400/45"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex w-full items-center justify-between">
                  <span className="text-xs font-extrabold text-[#fde68a]">
                    🚪 Meu Armário · {safeIdx + 1} / {items.length}
                  </span>
                  <button
                    type="button"
                    onClick={() => setHangerViewer(null)}
                    className="rounded-full bg-white/10 p-1.5 text-white/75 hover:text-white"
                  >
                    <X size={15} />
                  </button>
                </div>

                {/* Varão metálico + Cabide de madeira/latão segurando a peça em destaque! */}
                <div className="relative flex w-full flex-col items-center justify-center rounded-2xl bg-black/35 px-4 pt-4 pb-6 ring-1 ring-white/10">
                  {showCoatHanger && (
                    <>
                      {/* Varão do armário */}
                      <div className="mb-[-6px] h-2 w-full rounded-full bg-gradient-to-b from-slate-300 via-slate-400 to-slate-600 shadow" />
                      {/* Cabide de madeira com gancho metálico */}
                      <svg viewBox="0 0 180 58" className="-mb-5 h-14 w-44 drop-shadow">
                        <path
                          d="M90 2 C98 2 102 8 100 14 C98 19 90 21 90 26"
                          fill="none"
                          stroke="#cbd5e1"
                          strokeWidth="4.5"
                          strokeLinecap="round"
                        />
                        <path
                          d="M90 26 L18 52 C14 53 15 57 20 57 L160 57 C165 57 166 53 162 52 Z"
                          fill="#8b5a2b"
                          stroke="#d4a373"
                          strokeWidth="2.5"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </>
                  )}

                  {/* Setas esquerda / direita pra passar pelas peças criadas */}
                  {items.length > 1 && (
                    <>
                      <button
                        type="button"
                        aria-label="Peça anterior"
                        onClick={() =>
                          setHangerViewer((v) =>
                            v ? { ...v, index: (v.index - 1 + items.length) % items.length } : null,
                          )
                        }
                        className="absolute top-1/2 left-2 -translate-y-1/2 rounded-full bg-white/14 p-2.5 text-white shadow-lg ring-1 ring-white/25 transition hover:scale-108 hover:bg-amber-400 hover:text-[#141a38]"
                      >
                        <ChevronLeft size={20} />
                      </button>
                      <button
                        type="button"
                        aria-label="Próxima peça"
                        onClick={() =>
                          setHangerViewer((v) =>
                            v ? { ...v, index: (v.index + 1) % items.length } : null,
                          )
                        }
                        className="absolute top-1/2 right-2 -translate-y-1/2 rounded-full bg-white/14 p-2.5 text-white shadow-lg ring-1 ring-white/25 transition hover:scale-108 hover:bg-amber-400 hover:text-[#141a38]"
                      >
                        <ChevronRight size={20} />
                      </button>
                    </>
                  )}

                  <div className="my-2 flex min-h-[210px] items-center justify-center">
                    {current.renderLarge()}
                  </div>
                </div>

                <div className="text-center">
                  <p className="font-[family-name:var(--font-display)] text-base font-extrabold text-white">
                    {current.name}
                  </p>
                  {current.isGift && (
                    <p className="mt-0.5 inline-flex items-center gap-1 rounded-full bg-amber-400/20 px-2.5 py-0.5 text-[10.5px] font-extrabold text-[#fde68a]">
                      <Lock size={10} /> Presente de @{current.giftedBy || "amigo"}
                    </p>
                  )}
                </div>

                <div className="flex w-full flex-wrap items-center justify-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={current.onWear}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-[#ffb627] px-4 py-2.5 text-xs font-extrabold text-[#141a38] shadow hover:brightness-105"
                  >
                    ✨ Vestir esta peça
                  </button>
                  {current.onGift && (
                    <button
                      type="button"
                      onClick={current.onGift}
                      className="inline-flex items-center gap-1 rounded-full bg-rose-500/25 px-3 py-2.5 text-xs font-extrabold text-rose-200 ring-1 ring-rose-400/45 hover:bg-rose-500/40"
                    >
                      <Gift size={13} /> Presente
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={current.onDelete}
                    className="inline-flex items-center gap-1 rounded-full bg-white/10 px-3 py-2.5 text-xs font-bold text-rose-300 hover:bg-rose-600 hover:text-white"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            </div>
          );
        })()}
      </div>
    </div>
  );
}
