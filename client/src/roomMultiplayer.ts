// Multiplayer em tempo real no Quarto 3D via Supabase Realtime (Presence + Broadcast):
// - Suporta 10+ amigos andando juntos pelo mesmo quarto vendo posições, rotações e objetos na mão!
// - Lobby de porta fechada: detecta se o dono está lá dentro agora -> obriga tocar campainha!
// - Campainha ao vivo (ding-dong!) + abertura sincronizada da porta 3D quando o dono deixa entrar!

import type { RealtimeChannel } from "@supabase/supabase-js";
import type { BedsideMusicState, EquippedAvatarExtras, RoomState } from "./roomShelfStore";
import { supabase } from "./supabase";

export interface RoomFullStateSyncPayload {
  state: RoomState;
  pendingGift?: { id: string; boxColor: string; ribbonColor: string } | null;
}

export interface RoomMediaSyncPayload {
  bedsideMusic?: BedsideMusicState | null;
  pcYoutube?: {
    url: string | null;
    title?: string | null;
    playing: boolean;
    volume: number;
    currentTime?: number;
    updatedAt?: number;
  } | null;
}

export interface RoomChatMessage {
  id: string;
  userId: string;
  username: string;
  displayName: string;
  avatarColor: string;
  text: string;
  createdAt: number;
}

export interface GlobalOnlinePeer {
  userId: string;
  username: string;
  displayName: string;
  status: "online" | "in_own_room" | "visiting_room";
  roomOwnerId: string | null;
  updatedAt: number;
}

export interface HeldItemSync {
  kind: "case" | "figure" | "book";
  title: string;
  imageUrl?: string | null;
  accentColor?: string | null;
  open?: boolean;
}

export interface RemoteRoomPeer {
  userId: string;
  username: string;
  displayName: string;
  avatarUrl: string | null;
  avatarColor: string;
  shirtColor: string;
  shirtDesign: string;
  shirtImageUrl: string | null;
  pantsStyle?: "calca" | "bermuda";
  pantsColor?: string;
  pantsDesign?: string;
  pantsImageUrl?: string | null;
  skinTone: string;
  gender: "masculino" | "feminino" | "neutro";
  species?: string;
  equippedExtras?: EquippedAvatarExtras;
  hairStyle: string;
  hairColor: string;
  x: number;
  y: number;
  z: number;
  yaw: number;
  pitch: number;
  activity: string | null;
  heldItem: HeldItemSync | null;
  seated?: boolean;
  isHost: boolean;
  updatedAt: number;
}

export interface LocalPeerIdentity {
  userId: string;
  username: string;
  displayName: string;
  avatarUrl: string | null;
  avatarColor: string;
  shirtColor?: string;
  shirtDesign?: string;
  shirtImageUrl?: string | null;
  pantsStyle?: "calca" | "bermuda";
  pantsColor?: string;
  pantsDesign?: string;
  pantsImageUrl?: string | null;
  skinTone?: string;
  gender?: "masculino" | "feminino" | "neutro";
  species?: string;
  equippedExtras?: EquippedAvatarExtras;
  hairStyle?: string;
  hairColor?: string;
}

export interface LocalPoseUpdate {
  x: number;
  y: number;
  z: number;
  yaw: number;
  pitch: number;
  activity?: string | null;
  heldItem?: HeldItemSync | null;
  seated?: boolean;
}

export interface CinemaSyncPayload {
  mode: "idle" | "youtube" | "mp4" | "screenshare";
  url?: string | null;
  title?: string | null;
  playing: boolean;
  currentTime: number;
  volume: number;
  updatedAt: number;
  /** Quando definido na 1ª sessão de cinema do dono, premia +1 🪙 pra todos os amigos presentes na hora! */
  grantFirstCinemaCoinHostId?: string;
}

export interface CasePlacementPatch {
  uid: string;
  gameId?: number;
  wishlistId?: string;
  bookcase: number;
  shelf: number;
  x: number;
  z: number;
  rotY: number;
  flat: boolean;
  stackLevel: number;
  freePos?: { x: number; y: number; z: number } | null;
}

export interface DoorbellRequest {
  requestId: string;
  guestUserId: string;
  username: string;
  displayName: string;
  avatarUrl: string | null;
  avatarColor: string;
}

/** Toca um som suave e agradável de campainha (ding-dong) sem precisar de MP3 externo! */
export function playDoorbellChime() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const notes = [
      { freq: 659.25, start: 0, dur: 0.45 }, // E5 (Ding!)
      { freq: 523.25, start: 0.34, dur: 0.7 }, // C5 (Dong!)
    ];
    for (const n of notes) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(n.freq, now + n.start);
      gain.gain.setValueAtTime(0.001, now + n.start);
      gain.gain.exponentialRampToValueAtTime(0.18, now + n.start + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + n.start + n.dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + n.start);
      osc.stop(now + n.start + n.dur + 0.05);
    }
    window.setTimeout(() => void ctx.close().catch(() => {}), 1400);
  } catch {
    // Sem áudio permitido pelo navegador
  }
}

/**
 * Cliente leve de LOBBY (enquanto o visitante está do lado de fora da porta fechada):
 * - Detecta em tempo real se o dono está dentro do quarto agora!
 * - Envia toque de campainha e recebe resposta do dono (abrir porta ou recusar).
 */
export class RoomDoorLobbyClient {
  private channel: RealtimeChannel;
  private hostUserId: string;
  private me: LocalPeerIdentity;
  private disposed = false;

  constructor(
    hostUserId: string,
    me: LocalPeerIdentity,
    callbacks: {
      onLobbyPresence: (info: { isHostInside: boolean; occupantCount: number }) => void;
      onDoorbellReply: (allowed: boolean) => void;
    },
  ) {
    this.hostUserId = hostUserId;
    this.me = me;
    this.channel = supabase.channel(`room-3d:${hostUserId}`, {
      config: {
        presence: { key: `lobby:${me.userId}` },
        broadcast: { self: false },
      },
    });

    const emitPresence = () => {
      if (this.disposed) return;
      const state = this.channel.presenceState<Record<string, unknown>>();
      const insideKeys = Object.keys(state).filter((k) => !k.startsWith("lobby:"));
      callbacks.onLobbyPresence({
        isHostInside: insideKeys.includes(this.hostUserId),
        occupantCount: insideKeys.length,
      });
    };

    this.channel
      .on("presence", { event: "sync" }, emitPresence)
      .on("presence", { event: "join" }, emitPresence)
      .on("presence", { event: "leave" }, emitPresence)
      .on("broadcast", { event: "doorbell_reply" }, ({ payload }) => {
        if (this.disposed || !payload || typeof payload !== "object") return;
        const p = payload as { guestUserId?: string; allowed?: boolean };
        if (p.guestUserId === this.me.userId) {
          callbacks.onDoorbellReply(Boolean(p.allowed));
        }
      })
      .subscribe((status) => {
        if (status === "SUBSCRIBED") emitPresence();
      });
  }

  public ringDoorbell() {
    if (this.disposed) return;
    playDoorbellChime();
    const req: DoorbellRequest = {
      requestId: `db-${Date.now().toString(36)}`,
      guestUserId: this.me.userId,
      username: this.me.username,
      displayName: this.me.displayName,
      avatarUrl: this.me.avatarUrl,
      avatarColor: this.me.avatarColor,
    };
    void this.channel.send({
      type: "broadcast",
      event: "doorbell",
      payload: req,
    });
  }

  public dispose() {
    if (this.disposed) return;
    this.disposed = true;
    void supabase.removeChannel(this.channel);
  }
}

export class RoomMultiplayerClient {
  private channel: RealtimeChannel;
  private hostUserId: string;
  private me: LocalPeerIdentity;
  private peers = new Map<string, RemoteRoomPeer>();
  private onPeersChange: (peers: RemoteRoomPeer[]) => void;
  private onStatusChange?: (status: "connecting" | "connected" | "error") => void;
  private onDoorbellRing?: (req: DoorbellRequest) => void;
  private onDoorbellReply?: (allowed: boolean) => void;
  private onDoorOpenSignal?: () => void;
  private onHelperPermission?: (canMoveCases: boolean) => void;
  private onKicked?: () => void;
  private onCaseMoveBroadcast?: (fromUserId: string, patch: CasePlacementPatch) => void;
  private onPlacementsSync?: (patches: CasePlacementPatch[]) => void;
  private onRoomMediaSync?: (payload: RoomMediaSyncPayload, fromUserId: string) => void;
  private onCinemaSync?: (payload: CinemaSyncPayload, fromUserId: string) => void;
  private onRoomStateSync?: (payload: RoomFullStateSyncPayload, fromUserId: string) => void;
  private onRoomCloudSaved?: (fromUserId: string) => void;
  private onChatMessage?: (msg: RoomChatMessage) => void;
  private onPeerJoined?: (userId: string) => void;
  private onPeerLeft?: (userId: string) => void;
  private authorizedHelperIds: string[] = [];
  private lastKnownGuestPerm = false;
  private lastBroadcastAt = 0;
  private lastSent: LocalPoseUpdate | null = null;
  private joined = false;
  private disposed = false;

  constructor(
    hostUserId: string,
    me: LocalPeerIdentity,
    onPeersChange: (peers: RemoteRoomPeer[]) => void,
    options?: {
      onStatusChange?: (status: "connecting" | "connected" | "error") => void;
      onDoorbellRing?: (req: DoorbellRequest) => void;
      onDoorbellReply?: (allowed: boolean) => void;
      onDoorOpenSignal?: () => void;
      onHelperPermission?: (canMoveCases: boolean) => void;
      onKicked?: () => void;
      onCaseMoveBroadcast?: (fromUserId: string, patch: CasePlacementPatch) => void;
      onPlacementsSync?: (patches: CasePlacementPatch[]) => void;
      onRoomMediaSync?: (payload: RoomMediaSyncPayload, fromUserId: string) => void;
      onCinemaSync?: (payload: CinemaSyncPayload, fromUserId: string) => void;
      onRoomStateSync?: (payload: RoomFullStateSyncPayload, fromUserId: string) => void;
      onRoomCloudSaved?: (fromUserId: string) => void;
      onChatMessage?: (msg: RoomChatMessage) => void;
      onPeerJoined?: (userId: string) => void;
      onPeerLeft?: (userId: string) => void;
      initialPose?: LocalPoseUpdate;
    },
  ) {
    this.hostUserId = hostUserId;
    this.me = me;
    this.onPeersChange = onPeersChange;
    this.onStatusChange = options?.onStatusChange;
    this.onDoorbellRing = options?.onDoorbellRing;
    this.onDoorbellReply = options?.onDoorbellReply;
    this.onDoorOpenSignal = options?.onDoorOpenSignal;
    this.onHelperPermission = options?.onHelperPermission;
    this.onKicked = options?.onKicked;
    this.onCaseMoveBroadcast = options?.onCaseMoveBroadcast;
    this.onPlacementsSync = options?.onPlacementsSync;
    this.onRoomMediaSync = options?.onRoomMediaSync;
    this.onCinemaSync = options?.onCinemaSync;
    this.onRoomStateSync = options?.onRoomStateSync;
    this.onRoomCloudSaved = options?.onRoomCloudSaved;
    this.onChatMessage = options?.onChatMessage;
    this.onPeerJoined = options?.onPeerJoined;
    this.onPeerLeft = options?.onPeerLeft;
    if (options?.initialPose) this.lastSent = options.initialPose;
    this.onStatusChange?.("connecting");

    this.channel = supabase.channel(`room-3d:${hostUserId}`, {
      config: {
        presence: { key: me.userId },
        broadcast: { self: false },
      },
    });

    this.channel
      .on("presence", { event: "sync" }, () => {
        if (this.disposed) return;
        this.syncPresenceState();
      })
      .on("presence", { event: "join" }, ({ key }) => {
        if (this.disposed) return;
        if (key && !key.startsWith("lobby:") && key !== this.me.userId) {
          this.onPeerJoined?.(key);
        }
      })
      .on("presence", { event: "leave" }, ({ key }) => {
        if (this.disposed) return;
        if (key && !key.startsWith("lobby:") && key !== this.me.userId) {
          this.onPeerLeft?.(key);
        }
        if (key && this.peers.has(key)) {
          this.peers.delete(key);
          this.emitPeers();
        }
      })
      .on("broadcast", { event: "helper_perm" }, ({ payload }) => {
        if (this.disposed || !payload || typeof payload !== "object") return;
        const p = payload as { targetUserId?: string; canMoveCases?: boolean };
        if (p.targetUserId === this.me.userId) {
          const allowed = Boolean(p.canMoveCases);
          this.lastKnownGuestPerm = allowed;
          this.onHelperPermission?.(allowed);
        }
      })
      .on("broadcast", { event: "kick_guest" }, ({ payload }) => {
        if (this.disposed || !payload || typeof payload !== "object") return;
        const p = payload as { targetUserId?: string };
        if (p.targetUserId === this.me.userId) {
          this.lastKnownGuestPerm = false;
          this.onKicked?.();
        }
      })
      .on("broadcast", { event: "case_move" }, ({ payload }) => {
        if (this.disposed || !payload || typeof payload !== "object") return;
        const p = payload as { fromUserId?: string; patch?: CasePlacementPatch };
        if (!p.fromUserId || p.fromUserId === this.me.userId || !p.patch?.uid) return;
        this.onCaseMoveBroadcast?.(p.fromUserId, p.patch);
      })
      .on("broadcast", { event: "placements_sync" }, ({ payload }) => {
        if (this.disposed || !payload || typeof payload !== "object") return;
        const p = payload as { fromUserId?: string; patches?: CasePlacementPatch[] };
        if (p.fromUserId === this.me.userId || !Array.isArray(p.patches)) return;
        this.onPlacementsSync?.(p.patches);
      })
      .on("broadcast", { event: "room_media" }, ({ payload }) => {
        if (this.disposed || !payload || typeof payload !== "object") return;
        const p = payload as { fromUserId?: string; media?: RoomMediaSyncPayload };
        if (!p.fromUserId || p.fromUserId === this.me.userId || !p.media) return;
        this.onRoomMediaSync?.(p.media, p.fromUserId);
      })
      .on("broadcast", { event: "cinema_sync" }, ({ payload }) => {
        if (this.disposed || !payload || typeof payload !== "object") return;
        const p = payload as { fromUserId?: string; cinema?: CinemaSyncPayload };
        if (!p.fromUserId || p.fromUserId === this.me.userId || !p.cinema) return;
        this.onCinemaSync?.(p.cinema, p.fromUserId);
      })
      .on("broadcast", { event: "room_state_sync" }, ({ payload }) => {
        if (this.disposed || !payload || typeof payload !== "object") return;
        const p = payload as { fromUserId?: string; full?: RoomFullStateSyncPayload };
        if (!p.fromUserId || p.fromUserId === this.me.userId || !p.full?.state) return;
        this.onRoomStateSync?.(p.full, p.fromUserId);
      })
      .on("broadcast", { event: "room_cloud_saved" }, ({ payload }) => {
        if (this.disposed || !payload || typeof payload !== "object") return;
        const p = payload as { fromUserId?: string };
        if (!p.fromUserId || p.fromUserId === this.me.userId) return;
        this.onRoomCloudSaved?.(p.fromUserId);
      })
      .on("broadcast", { event: "room_chat" }, ({ payload }) => {
        if (this.disposed || !payload || typeof payload !== "object") return;
        const p = payload as Partial<RoomChatMessage>;
        if (!p.id || !p.userId || p.userId === this.me.userId || !p.text) return;
        this.onChatMessage?.({
          id: String(p.id),
          userId: String(p.userId),
          username: String(p.username ?? "jogador"),
          displayName: String(p.displayName ?? "Amigo"),
          avatarColor: String(p.avatarColor ?? "#38bdf8"),
          text: String(p.text).slice(0, 220),
          createdAt: typeof p.createdAt === "number" ? p.createdAt : Date.now(),
        });
      })
      .on("broadcast", { event: "doorbell" }, ({ payload }) => {
        if (this.disposed || this.me.userId !== this.hostUserId) return;
        if (!payload || typeof payload !== "object") return;
        const req = payload as DoorbellRequest;
        if (!req.guestUserId || req.guestUserId === this.me.userId) return;
        playDoorbellChime();
        this.onDoorbellRing?.(req);
      })
      .on("broadcast", { event: "doorbell_reply" }, ({ payload }) => {
        if (this.disposed || !payload || typeof payload !== "object") return;
        const p = payload as { guestUserId?: string; allowed?: boolean };
        if (p.guestUserId === this.me.userId) {
          this.onDoorbellReply?.(Boolean(p.allowed));
        }
      })
      .on("broadcast", { event: "door_open" }, () => {
        if (this.disposed) return;
        this.onDoorOpenSignal?.();
      })
      .on("broadcast", { event: "pose" }, ({ payload }) => {
        if (this.disposed || !payload || typeof payload !== "object") return;
        const p = payload as Partial<RemoteRoomPeer> & { authorizedHelperIds?: string[] };
        if (!p.userId || p.userId === this.me.userId) return;
        // Garante que o visitante SEMPRE receba a permissão do dono (mesmo se 1 evento isolado se perder!)
        if (
          p.userId === this.hostUserId &&
          this.me.userId !== this.hostUserId &&
          Array.isArray(p.authorizedHelperIds)
        ) {
          const allowedNow = p.authorizedHelperIds.includes(this.me.userId);
          if (allowedNow !== this.lastKnownGuestPerm) {
            this.lastKnownGuestPerm = allowedNow;
            this.onHelperPermission?.(allowedNow);
          }
        }
        const prev = this.peers.get(p.userId);
        const next: RemoteRoomPeer = {
          userId: p.userId,
          username: p.username ?? prev?.username ?? "jogador",
          displayName: p.displayName ?? prev?.displayName ?? "Amigo",
          avatarUrl: p.avatarUrl !== undefined ? p.avatarUrl : (prev?.avatarUrl ?? null),
          avatarColor: p.avatarColor ?? prev?.avatarColor ?? "#38bdf8",
          shirtColor: p.shirtColor ?? prev?.shirtColor ?? p.avatarColor ?? "#38bdf8",
          shirtDesign: p.shirtDesign ?? prev?.shirtDesign ?? "gamepad",
          shirtImageUrl: p.shirtImageUrl !== undefined ? p.shirtImageUrl : (prev?.shirtImageUrl ?? null),
          pantsStyle: p.pantsStyle ?? prev?.pantsStyle ?? "calca",
          pantsColor: p.pantsColor ?? prev?.pantsColor ?? "#1e293b",
          pantsDesign: p.pantsDesign ?? prev?.pantsDesign ?? "none",
          pantsImageUrl: p.pantsImageUrl !== undefined ? p.pantsImageUrl : (prev?.pantsImageUrl ?? null),
          skinTone: p.skinTone ?? prev?.skinTone ?? "#f3c6a5",
          gender: p.gender ?? prev?.gender ?? "masculino",
          species: p.species ?? prev?.species ?? "human",
          hairStyle: p.hairStyle ?? prev?.hairStyle ?? "curto",
          hairColor: p.hairColor ?? prev?.hairColor ?? "#1c1917",
          x: typeof p.x === "number" && Number.isFinite(p.x) ? p.x : (prev?.x ?? 2.55),
          y: typeof p.y === "number" && Number.isFinite(p.y) ? p.y : (prev?.y ?? 1.24),
          z: typeof p.z === "number" && Number.isFinite(p.z) ? p.z : (prev?.z ?? 6.85),
          yaw: typeof p.yaw === "number" && Number.isFinite(p.yaw) ? p.yaw : (prev?.yaw ?? 0),
          pitch: typeof p.pitch === "number" && Number.isFinite(p.pitch) ? p.pitch : (prev?.pitch ?? 0),
          activity: p.activity !== undefined ? p.activity : (prev?.activity ?? null),
          heldItem: p.heldItem !== undefined ? p.heldItem : (prev?.heldItem ?? null),
          seated: p.seated !== undefined ? Boolean(p.seated) : (prev?.seated ?? false),
          isHost: p.userId === this.hostUserId,
          updatedAt: Date.now(),
        };
        this.peers.set(next.userId, next);
        this.emitPeers();
      });

    this.channel.subscribe((status) => {
      if (this.disposed) return;
      if (status === "SUBSCRIBED") {
        this.joined = true;
        this.onStatusChange?.("connected");
        const initPose = this.lastSent ?? {
          x: 0,
          y: 1.24,
          z: 3.25,
          yaw: 0,
          pitch: -0.04,
          activity: null,
          heldItem: null,
        };
        void this.channel.track({
          userId: this.me.userId,
          username: this.me.username,
          displayName: this.me.displayName,
          avatarUrl: this.me.avatarUrl,
          avatarColor: this.me.avatarColor,
          shirtColor: this.me.shirtColor || this.me.avatarColor,
          shirtDesign: this.me.shirtDesign || "gamepad",
          shirtImageUrl: this.me.shirtImageUrl ?? null,
          pantsStyle: this.me.pantsStyle || "calca",
          pantsColor: this.me.pantsColor || "#1e293b",
          pantsDesign: this.me.pantsDesign || "none",
          pantsImageUrl: this.me.pantsImageUrl ?? null,
          skinTone: this.me.skinTone || "#f3c6a5",
          gender: this.me.gender || "masculino",
          species: this.me.species || "human",
          equippedExtras: this.me.equippedExtras,
          hairStyle: this.me.hairStyle || "curto",
          hairColor: this.me.hairColor || "#1c1917",
          ...initPose,
        });
      } else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
        this.onStatusChange?.("error");
      }
    });
  }

  public ringDoorbell() {
    if (this.disposed || !this.joined) return;
    playDoorbellChime();
    const req: DoorbellRequest = {
      requestId: `db-${Date.now().toString(36)}`,
      guestUserId: this.me.userId,
      username: this.me.username,
      displayName: this.me.displayName,
      avatarUrl: this.me.avatarUrl,
      avatarColor: this.me.avatarColor,
    };
    void this.channel.send({
      type: "broadcast",
      event: "doorbell",
      payload: req,
    });
  }

  public replyDoorbell(guestUserId: string, allowed: boolean) {
    if (this.disposed || !this.joined) return;
    void this.channel.send({
      type: "broadcast",
      event: "doorbell_reply",
      payload: { guestUserId, allowed },
    });
    if (allowed) {
      void this.channel.send({
        type: "broadcast",
        event: "door_open",
        payload: { by: this.me.userId },
      });
    }
  }

  private syncPresenceState() {
    const state = this.channel.presenceState<Record<string, unknown>>();
    const activeIds = new Set<string>();
    for (const [key, metas] of Object.entries(state)) {
      if (!key || key === this.me.userId || key.startsWith("lobby:")) continue;
      const meta = metas[metas.length - 1];
      if (!meta) continue;
      activeIds.add(key);
      const prev = this.peers.get(key);
      const peer: RemoteRoomPeer = {
        userId: key,
        username: typeof meta.username === "string" ? meta.username : (prev?.username ?? "jogador"),
        displayName:
          typeof meta.displayName === "string" ? meta.displayName : (prev?.displayName ?? "Amigo"),
        avatarUrl:
          typeof meta.avatarUrl === "string"
            ? meta.avatarUrl
            : meta.avatarUrl === null
              ? null
              : (prev?.avatarUrl ?? null),
        avatarColor:
          typeof meta.avatarColor === "string" ? meta.avatarColor : (prev?.avatarColor ?? "#38bdf8"),
        shirtColor:
          typeof meta.shirtColor === "string"
            ? meta.shirtColor
            : (prev?.shirtColor ?? (typeof meta.avatarColor === "string" ? meta.avatarColor : "#38bdf8")),
        shirtDesign:
          typeof meta.shirtDesign === "string" ? meta.shirtDesign : (prev?.shirtDesign ?? "gamepad"),
        shirtImageUrl:
          typeof meta.shirtImageUrl === "string"
            ? meta.shirtImageUrl
            : meta.shirtImageUrl === null
              ? null
              : (prev?.shirtImageUrl ?? null),
        pantsStyle:
          meta.pantsStyle === "bermuda" || meta.pantsStyle === "calca"
            ? meta.pantsStyle
            : (prev?.pantsStyle ?? "calca"),
        pantsColor:
          typeof meta.pantsColor === "string" ? meta.pantsColor : (prev?.pantsColor ?? "#1e293b"),
        pantsDesign:
          typeof meta.pantsDesign === "string" ? meta.pantsDesign : (prev?.pantsDesign ?? "none"),
        pantsImageUrl:
          typeof meta.pantsImageUrl === "string"
            ? meta.pantsImageUrl
            : meta.pantsImageUrl === null
              ? null
              : (prev?.pantsImageUrl ?? null),
        skinTone:
          typeof meta.skinTone === "string" ? meta.skinTone : (prev?.skinTone ?? "#f3c6a5"),
        gender:
          meta.gender === "feminino" || meta.gender === "neutro" || meta.gender === "masculino"
            ? meta.gender
            : (prev?.gender ?? "masculino"),
        species:
          typeof meta.species === "string" ? meta.species : (prev?.species ?? "human"),
        equippedExtras:
          meta.equippedExtras && typeof meta.equippedExtras === "object"
            ? (meta.equippedExtras as EquippedAvatarExtras)
            : prev?.equippedExtras,
        hairStyle:
          typeof meta.hairStyle === "string" ? meta.hairStyle : (prev?.hairStyle ?? "curto"),
        hairColor:
          typeof meta.hairColor === "string" ? meta.hairColor : (prev?.hairColor ?? "#1c1917"),
        x: prev ? prev.x : typeof meta.x === "number" ? meta.x : 2.55,
        y: prev ? prev.y : typeof meta.y === "number" ? meta.y : 1.24,
        z: prev ? prev.z : typeof meta.z === "number" ? meta.z : 6.85,
        yaw: prev ? prev.yaw : typeof meta.yaw === "number" ? meta.yaw : 0,
        pitch: prev ? prev.pitch : typeof meta.pitch === "number" ? meta.pitch : 0,
        activity:
          prev?.activity !== undefined
            ? prev.activity
            : typeof meta.activity === "string"
              ? meta.activity
              : null,
        heldItem: prev?.heldItem ?? null,
        isHost: key === this.hostUserId,
        updatedAt: prev?.updatedAt ?? Date.now(),
      };
      this.peers.set(key, peer);
    }
    for (const existingId of [...this.peers.keys()]) {
      if (!activeIds.has(existingId)) {
        this.peers.delete(existingId);
      }
    }
    this.emitPeers();
  }

  private emitPeers() {
    this.onPeersChange([...this.peers.values()]);
  }

  public updateLocalPose(pose: LocalPoseUpdate) {
    if (this.disposed) return;
    const now = performance.now();
    const prev = this.lastSent;
    const prevHeld = prev?.heldItem ? `${prev.heldItem.kind}:${prev.heldItem.title}:${prev.heldItem.open}` : "";
    const nextHeld = pose.heldItem ? `${pose.heldItem.kind}:${pose.heldItem.title}:${pose.heldItem.open}` : "";
    const moved =
      !prev ||
      Math.hypot(pose.x - prev.x, pose.z - prev.z) > 0.015 ||
      Math.abs(pose.y - prev.y) > 0.015 ||
      Math.abs(pose.yaw - prev.yaw) > 0.03 ||
      Math.abs(pose.pitch - prev.pitch) > 0.04 ||
      (pose.activity ?? null) !== (prev.activity ?? null) ||
      Boolean(pose.seated) !== Boolean(prev.seated) ||
      prevHeld !== nextHeld;

    const minInterval = moved ? 68 : 2600;
    if (now - this.lastBroadcastAt < minInterval) return;

    this.lastBroadcastAt = now;
    this.lastSent = { ...pose, activity: pose.activity ?? null, heldItem: pose.heldItem ?? null };
    if (!this.joined) return;

    void this.channel.send({
      type: "broadcast",
      event: "pose",
      payload: {
        userId: this.me.userId,
        username: this.me.username,
        displayName: this.me.displayName,
        avatarUrl: this.me.avatarUrl,
        avatarColor: this.me.avatarColor,
        shirtColor: this.me.shirtColor || this.me.avatarColor,
        shirtDesign: this.me.shirtDesign || "gamepad",
        shirtImageUrl: this.me.shirtImageUrl ?? null,
        pantsStyle: this.me.pantsStyle || "calca",
        pantsColor: this.me.pantsColor || "#1e293b",
        pantsDesign: this.me.pantsDesign || "none",
        pantsImageUrl: this.me.pantsImageUrl ?? null,
        skinTone: this.me.skinTone || "#f3c6a5",
        gender: this.me.gender || "masculino",
        species: this.me.species || "human",
        hairStyle: this.me.hairStyle || "curto",
        hairColor: this.me.hairColor || "#1c1917",
        x: Number(pose.x.toFixed(3)),
        y: Number(pose.y.toFixed(3)),
        z: Number(pose.z.toFixed(3)),
        yaw: Number(pose.yaw.toFixed(3)),
        pitch: Number(pose.pitch.toFixed(3)),
        activity: pose.activity ?? null,
        heldItem: pose.heldItem ?? null,
        seated: Boolean(pose.seated),
        ...(this.me.userId === this.hostUserId
          ? { authorizedHelperIds: this.authorizedHelperIds }
          : {}),
      },
    });
  }

  /** Atualiza a lista de amigos autorizados (sincronizada em todo pose + evento imediato!). */
  public setAuthorizedHelperIds(ids: string[]) {
    this.authorizedHelperIds = [...ids];
    this.lastBroadcastAt = 0; // força reenvio imediato no próximo tick!
  }

  /** Dono autoriza ou revoga permissão temporária pro amigo mover caixinhas nesta visita! */
  public setHelperPermission(targetUserId: string, canMoveCases: boolean) {
    if (this.disposed || this.me.userId !== this.hostUserId) return;
    if (canMoveCases) {
      if (!this.authorizedHelperIds.includes(targetUserId)) {
        this.authorizedHelperIds = [...this.authorizedHelperIds, targetUserId];
      }
    } else {
      this.authorizedHelperIds = this.authorizedHelperIds.filter((id) => id !== targetUserId);
    }
    this.lastBroadcastAt = 0;
    if (!this.joined) return;
    void this.channel.send({
      type: "broadcast",
      event: "helper_perm",
      payload: { targetUserId, canMoveCases },
    });
  }

  /** Dono remove um visitante do quarto (permissão revogada automaticamente!). */
  public kickGuest(targetUserId: string) {
    if (this.disposed || this.me.userId !== this.hostUserId) return;
    this.authorizedHelperIds = this.authorizedHelperIds.filter((id) => id !== targetUserId);
    this.lastBroadcastAt = 0;
    if (!this.joined) return;
    void this.channel.send({
      type: "broadcast",
      event: "kick_guest",
      payload: { targetUserId },
    });
  }

  /** Sincroniza em tempo real a nova posição de uma caixinha (carregada ou movida pra estante/mesa/prateleira)! */
  public broadcastCaseMove(patch: CasePlacementPatch) {
    if (this.disposed || !this.joined) return;
    void this.channel.send({
      type: "broadcast",
      event: "case_move",
      payload: { fromUserId: this.me.userId, patch },
    });
  }

  /** Envia um snapshot completo das posições das caixinhas pra todos no quarto ficarem 100% sincronizados! */
  public broadcastPlacementsSnapshot(patches: CasePlacementPatch[]) {
    if (this.disposed || !this.joined) return;
    void this.channel.send({
      type: "broadcast",
      event: "placements_sync",
      payload: { fromUserId: this.me.userId, patches },
    });
  }

  /** Sincroniza em tempo real a música do celular (Spotify/Deezer) e o vídeo do YouTube no PC pros amigos ouvirem junto! */
  public broadcastRoomMedia(media: RoomMediaSyncPayload) {
    if (this.disposed || !this.joined) return;
    void this.channel.send({
      type: "broadcast",
      event: "room_media",
      payload: { fromUserId: this.me.userId, media },
    });
  }

  /** Sincroniza em tempo real o Telão da Sala de Cinema (YouTube, MP4 ou Transmissão de Tela + segundo exato!) */
  public broadcastCinemaState(cinema: CinemaSyncPayload) {
    if (this.disposed || !this.joined) return;
    void this.channel.send({
      type: "broadcast",
      event: "cinema_sync",
      payload: { fromUserId: this.me.userId, cinema },
    });
  }

  /** Sincroniza em tempo real todo o estado do Quarto 3D (móveis, action figures, presentes, pôsteres, adesivos, etc.)! */
  public broadcastRoomState(full: RoomFullStateSyncPayload): boolean {
    if (this.disposed || !this.joined) return false;
    try {
      const approxBytes = JSON.stringify(full).length;
      if (approxBytes > 350_000) return false;
    } catch {
      return false;
    }
    void this.channel.send({
      type: "broadcast",
      event: "room_state_sync",
      payload: { fromUserId: this.me.userId, full },
    });
    return true;
  }

  /** Notifica visitantes de que o quarto foi salvo no Supabase (fallback pra imagens/payloads grandes). */
  public broadcastRoomCloudSaved() {
    if (this.disposed || !this.joined) return;
    void this.channel.send({
      type: "broadcast",
      event: "room_cloud_saved",
      payload: { fromUserId: this.me.userId, at: Date.now() },
    });
  }

  /** Envia mensagem no chatbox do Quarto 3D (aparece no chat E no balãozinho em cima da cabeça do avatar!). */
  public broadcastChatMessage(msg: RoomChatMessage) {
    if (this.disposed || !this.joined) return;
    void this.channel.send({
      type: "broadcast",
      event: "room_chat",
      payload: msg,
    });
  }

  public dispose() {
    if (this.disposed) return;
    this.disposed = true;
    this.peers.clear();
    void this.channel.untrack();
    void supabase.removeChannel(this.channel);
  }
}

/** Escuta convites ao vivo, pedidos de amizade e presentes de Action Figure em tempo real! */
export function subscribeSocialNotifications(
  myUserId: string,
  handlers: {
    onInviteChange: () => void;
    onFriendshipChange: () => void;
    onGiftChange?: () => void;
    onClothingGiftChange?: () => void;
  },
): () => void {
  const ch = supabase
    .channel(`social-inbox:${myUserId}`)
    .on(
      "postgres_changes",
      {
        event: "*",
        schema: "public",
        table: "room_invites",
        filter: `guest_user_id=eq.${myUserId}`,
      },
      () => handlers.onInviteChange(),
    )
    .on(
      "postgres_changes",
      {
        event: "*",
        schema: "public",
        table: "friendships",
        filter: `addressee_id=eq.${myUserId}`,
      },
      () => handlers.onFriendshipChange(),
    )
    .on(
      "postgres_changes",
      {
        event: "*",
        schema: "public",
        table: "friendships",
        filter: `requester_id=eq.${myUserId}`,
      },
      () => handlers.onFriendshipChange(),
    )
    .on(
      "postgres_changes",
      {
        event: "*",
        schema: "public",
        table: "action_figure_gifts",
        filter: `recipient_user_id=eq.${myUserId}`,
      },
      () => handlers.onGiftChange?.(),
    )
    .on(
      "postgres_changes",
      {
        event: "*",
        schema: "public",
        table: "clothing_gifts",
        filter: `recipient_user_id=eq.${myUserId}`,
      },
      () => handlers.onClothingGiftChange?.(),
    )
    .subscribe();

  return () => {
    void supabase.removeChannel(ch);
  };
}

/**
 * Presença global na aplicação (Supabase Realtime Presence):
 * - Mostra na lista de amigos quem está online no app ou dentro do Quarto 3D agora!
 * - Dispara notificação ao vivo na aplicação assim que um amigo entra no Quarto 3D dele!
 */
export class GlobalAppPresenceClient {
  private channel: RealtimeChannel;
  private me: { userId: string; username: string; displayName: string };
  private currentStatus: GlobalOnlinePeer["status"] = "online";
  private currentRoomOwnerId: string | null = null;
  private joined = false;
  private disposed = false;

  constructor(
    me: { userId: string; username: string; displayName: string },
    onOnlineChange: (onlineMap: Map<string, GlobalOnlinePeer>) => void,
  ) {
    this.me = me;
    this.channel = supabase.channel("app-presence:global", {
      config: { presence: { key: me.userId } },
    });

    const emit = () => {
      if (this.disposed) return;
      const state = this.channel.presenceState<Record<string, unknown>>();
      const map = new Map<string, GlobalOnlinePeer>();
      for (const [key, metas] of Object.entries(state)) {
        const meta = metas[metas.length - 1];
        if (!key || !meta) continue;
        const st =
          meta.status === "in_own_room" || meta.status === "visiting_room"
            ? meta.status
            : "online";
        map.set(key, {
          userId: key,
          username: typeof meta.username === "string" ? meta.username : "jogador",
          displayName: typeof meta.displayName === "string" ? meta.displayName : "Amigo",
          status: st,
          roomOwnerId: typeof meta.roomOwnerId === "string" ? meta.roomOwnerId : null,
          updatedAt: typeof meta.updatedAt === "number" ? meta.updatedAt : Date.now(),
        });
      }
      onOnlineChange(map);
    };

    this.channel
      .on("presence", { event: "sync" }, emit)
      .on("presence", { event: "join" }, emit)
      .on("presence", { event: "leave" }, emit)
      .subscribe(async (status) => {
        if (this.disposed) return;
        if (status === "SUBSCRIBED") {
          this.joined = true;
          await this.trackNow();
        }
      });
  }

  private async trackNow() {
    if (this.disposed || !this.joined) return;
    await this.channel.track({
      userId: this.me.userId,
      username: this.me.username,
      displayName: this.me.displayName,
      status: this.currentStatus,
      roomOwnerId: this.currentRoomOwnerId,
      updatedAt: Date.now(),
    });
  }

  public setStatus(status: GlobalOnlinePeer["status"], roomOwnerId: string | null = null) {
    if (this.disposed) return;
    if (this.currentStatus === status && this.currentRoomOwnerId === roomOwnerId) return;
    this.currentStatus = status;
    this.currentRoomOwnerId = roomOwnerId;
    void this.trackNow();
  }

  public dispose() {
    if (this.disposed) return;
    this.disposed = true;
    void this.channel.untrack();
    void supabase.removeChannel(this.channel);
  }
}
