// Chamada de Voz por Proximidade 3D (WebRTC + Web Audio HRTF PannerNode)
// + Transmissão ao vivo de Tela no Telão da Sala de Cinema (WebRTC Video + Audio)!
// - Sinalização 100% via Supabase Realtime Broadcast (sem precisar de servidor pago!).
// - Quanto mais perto o bonequinho do amigo está no Quarto ou no Cinema, mais alto você ouve ele
//   (e com estéreo 3D esquerda/direita conforme a posição real!).

import type { RealtimeChannel } from "@supabase/supabase-js";
import { supabase } from "./supabase";

const ICE_SERVERS: RTCIceServer[] = [
  { urls: "stun:stun.l.google.com:19302" },
  { urls: "stun:stun1.l.google.com:19302" },
  { urls: "stun:stun2.l.google.com:19302" },
];

export interface VoicePeerState {
  userId: string;
  username: string;
  displayName: string;
  muted: boolean;
  speaking: boolean;
  distance: number;
}

interface PeerConnEntry {
  userId: string;
  pc: RTCPeerConnection;
  remoteAudioEl: HTMLAudioElement | null;
  sourceNode: MediaStreamAudioSourceNode | null;
  pannerNode: PannerNode | null;
  gainNode: GainNode | null;
  analyser: AnalyserNode | null;
  analyserBuf: Uint8Array | null;
  pos: { x: number; y: number; z: number };
  makingOffer: boolean;
  screenVideoStream: MediaStream | null;
}

export class RoomVoice3DClient {
  private channel: RealtimeChannel;
  private me: { userId: string; username: string; displayName: string };
  private disposed = false;
  private joined = false;

  // Estado da chamada de voz
  private inCall = false;
  private micMuted = false;
  private callVolume = 0.9;
  private localMicStream: MediaStream | null = null;
  private localAudioCtx: AudioContext | null = null;
  private localAnalyser: AnalyserNode | null = null;
  private localAnalyserBuf: Uint8Array | null = null;
  private localSpeaking = false;

  // Transmissão de tela pro Telão da Sala de Cinema
  private localScreenStream: MediaStream | null = null;
  private remoteScreenStream: MediaStream | null = null;
  private remoteScreenSharerId: string | null = null;

  private peers = new Map<string, PeerConnEntry>();
  private knownVoicePeers = new Map<
    string,
    { userId: string; username: string; displayName: string; inCall: boolean; muted: boolean; sharingScreen: boolean }
  >();
  private listenerPos = { x: 0, y: 1.24, z: 3.25, yaw: 0 };
  private vadTimer = 0;

  private callbacks: {
    onVoicePeersChange?: (peers: VoicePeerState[]) => void;
    onSpeakingChange?: (speakingIds: Set<string>) => void;
    onRemoteScreenStream?: (stream: MediaStream | null, sharerId: string | null) => void;
    onError?: (msg: string) => void;
  };

  constructor(
    hostUserId: string,
    me: { userId: string; username: string; displayName: string },
    callbacks: {
      onVoicePeersChange?: (peers: VoicePeerState[]) => void;
      onSpeakingChange?: (speakingIds: Set<string>) => void;
      onRemoteScreenStream?: (stream: MediaStream | null, sharerId: string | null) => void;
      onError?: (msg: string) => void;
    },
  ) {
    this.me = me;
    this.callbacks = callbacks;

    this.channel = supabase.channel(`room-voice:${hostUserId}`, {
      config: {
        presence: { key: me.userId },
        broadcast: { self: false },
      },
    });

    this.channel
      .on("presence", { event: "sync" }, () => {
        if (this.disposed) return;
        this.handlePresenceSync();
      })
      .on("broadcast", { event: "rtc_signal" }, ({ payload }) => {
        if (this.disposed || !payload || typeof payload !== "object") return;
        void this.handleSignal(payload as Record<string, unknown>);
      })
      .subscribe(async (status) => {
        if (this.disposed) return;
        if (status === "SUBSCRIBED") {
          this.joined = true;
          await this.trackVoicePresence();
        }
      });

    this.vadTimer = window.setInterval(() => this.sampleVoiceActivity(), 120);
  }

  private ensureAudioCtx(): AudioContext {
    if (!this.localAudioCtx) {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.localAudioCtx = new AC();
    }
    if (this.localAudioCtx.state === "suspended") {
      void this.localAudioCtx.resume().catch(() => {});
    }
    return this.localAudioCtx;
  }

  private async trackVoicePresence() {
    if (this.disposed || !this.joined) return;
    await this.channel.track({
      userId: this.me.userId,
      username: this.me.username,
      displayName: this.me.displayName,
      inCall: this.inCall,
      muted: this.micMuted,
      sharingScreen: Boolean(this.localScreenStream),
      updatedAt: Date.now(),
    });
  }

  private handlePresenceSync() {
    const state = this.channel.presenceState<Record<string, unknown>>();
    const activeIds = new Set<string>();
    this.knownVoicePeers.clear();

    for (const [key, metas] of Object.entries(state)) {
      if (!key || key === this.me.userId) continue;
      const meta = metas[metas.length - 1];
      if (!meta) continue;
      activeIds.add(key);
      const info = {
        userId: key,
        username: typeof meta.username === "string" ? meta.username : "amigo",
        displayName: typeof meta.displayName === "string" ? meta.displayName : "Amigo",
        inCall: Boolean(meta.inCall),
        muted: Boolean(meta.muted),
        sharingScreen: Boolean(meta.sharingScreen),
      };
      this.knownVoicePeers.set(key, info);

      // Conecta WebRTC se ambos estão na call OU se um deles está transmitindo tela pro cinema!
      const needLink =
        (this.inCall && info.inCall) ||
        Boolean(this.localScreenStream) ||
        info.sharingScreen;
      if (needLink && !this.peers.has(key)) {
        const shouldInitiate =
          Boolean(this.localScreenStream) ||
          (!info.sharingScreen && this.me.userId < key);
        void this.ensurePeerConnection(key, shouldInitiate);
      }
    }

    // Limpa conexões de quem saiu
    for (const [uid] of [...this.peers.entries()]) {
      const info = this.knownVoicePeers.get(uid);
      const stillNeeded =
        activeIds.has(uid) &&
        ((this.inCall && Boolean(info?.inCall)) ||
          Boolean(this.localScreenStream) ||
          Boolean(info?.sharingScreen));
      if (!stillNeeded) {
        this.closePeer(uid);
      }
    }

    if (
      this.remoteScreenSharerId &&
      !this.knownVoicePeers.get(this.remoteScreenSharerId)?.sharingScreen
    ) {
      this.remoteScreenSharerId = null;
      this.remoteScreenStream = null;
      this.callbacks.onRemoteScreenStream?.(null, null);
    }

    this.emitVoicePeers();
  }

  private async ensurePeerConnection(targetUserId: string, initiateOffer: boolean): Promise<PeerConnEntry> {
    const existing = this.peers.get(targetUserId);
    if (existing) {
      if (initiateOffer) void this.sendOffer(existing);
      return existing;
    }

    const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS });
    const entry: PeerConnEntry = {
      userId: targetUserId,
      pc,
      remoteAudioEl: null,
      sourceNode: null,
      pannerNode: null,
      gainNode: null,
      analyser: null,
      analyserBuf: null,
      pos: { x: 0, y: 1.24, z: 3.25 },
      makingOffer: false,
      screenVideoStream: null,
    };
    this.peers.set(targetUserId, entry);

    // Anexa microfone local (se estiver na call)
    if (this.localMicStream) {
      for (const track of this.localMicStream.getAudioTracks()) {
        pc.addTrack(track, this.localMicStream);
      }
    }

    // Anexa tela do cinema local (se estiver transmitindo)
    if (this.localScreenStream) {
      for (const track of this.localScreenStream.getTracks()) {
        pc.addTrack(track, this.localScreenStream);
      }
    }

    pc.onicecandidate = (ev) => {
      if (!ev.candidate || this.disposed) return;
      void this.channel.send({
        type: "broadcast",
        event: "rtc_signal",
        payload: {
          to: targetUserId,
          from: this.me.userId,
          kind: "ice",
          candidate: ev.candidate.toJSON(),
        },
      });
    };

    pc.ontrack = (ev) => {
      if (this.disposed) return;
      const stream = ev.streams[0] ?? new MediaStream([ev.track]);
      if (ev.track.kind === "video") {
        // Stream de vídeo -> Telão da Sala de Cinema!
        entry.screenVideoStream = stream;
        this.remoteScreenStream = stream;
        this.remoteScreenSharerId = targetUserId;
        this.callbacks.onRemoteScreenStream?.(stream, targetUserId);
        ev.track.onended = () => {
          if (this.remoteScreenSharerId === targetUserId) {
            this.remoteScreenStream = null;
            this.remoteScreenSharerId = null;
            this.callbacks.onRemoteScreenStream?.(null, null);
          }
        };
        return;
      }

      // Stream de áudio: se veio junto com vídeo do cinema, toca em estéreo normal; se é voz, aplica áudio 3D espacial!
      const isCinemaTrack = stream.getVideoTracks().length > 0;
      if (isCinemaTrack) {
        this.remoteScreenStream = stream;
        this.remoteScreenSharerId = targetUserId;
        this.callbacks.onRemoteScreenStream?.(stream, targetUserId);
        return;
      }

      this.attachSpatialVoiceAudio(entry, stream);
    };

    pc.onconnectionstatechange = () => {
      if (pc.connectionState === "failed" || pc.connectionState === "closed") {
        if (this.peers.get(targetUserId) === entry) {
          this.closePeer(targetUserId);
        }
      }
    };

    if (initiateOffer) {
      await this.sendOffer(entry);
    }
    return entry;
  }

  private attachSpatialVoiceAudio(entry: PeerConnEntry, stream: MediaStream) {
    try {
      // Workaround oficial do Chrome: precisa de <audio muted> tocando pro WebAudio receber pacotes WebRTC!
      if (!entry.remoteAudioEl) {
        const audioEl = document.createElement("audio");
        audioEl.autoplay = true;
        audioEl.muted = true;
        audioEl.srcObject = stream;
        void audioEl.play().catch(() => {});
        entry.remoteAudioEl = audioEl;
      } else {
        entry.remoteAudioEl.srcObject = stream;
      }

      const ctx = this.ensureAudioCtx();
      entry.sourceNode?.disconnect();
      entry.pannerNode?.disconnect();
      entry.gainNode?.disconnect();

      const source = ctx.createMediaStreamSource(stream);
      const panner = ctx.createPanner();
      panner.panningModel = "HRTF";
      panner.distanceModel = "inverse";
      panner.refDistance = 1.5;
      panner.maxDistance = 16;
      panner.rolloffFactor = 1.35;
      panner.positionX.value = entry.pos.x;
      panner.positionY.value = entry.pos.y;
      panner.positionZ.value = entry.pos.z;

      const gain = ctx.createGain();
      gain.gain.value = this.callVolume;

      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;

      source.connect(analyser);
      analyser.connect(panner);
      panner.connect(gain);
      gain.connect(ctx.destination);

      entry.sourceNode = source;
      entry.pannerNode = panner;
      entry.gainNode = gain;
      entry.analyser = analyser;
      entry.analyserBuf = new Uint8Array(analyser.frequencyBinCount);
    } catch {
      // Fallback simples caso WebAudio não esteja disponível
      const audioEl = document.createElement("audio");
      audioEl.autoplay = true;
      audioEl.volume = this.callVolume;
      audioEl.srcObject = stream;
      void audioEl.play().catch(() => {});
      entry.remoteAudioEl = audioEl;
    }
  }

  private async sendOffer(entry: PeerConnEntry) {
    if (entry.makingOffer || this.disposed) return;
    entry.makingOffer = true;
    try {
      const offer = await entry.pc.createOffer();
      await entry.pc.setLocalDescription(offer);
      void this.channel.send({
        type: "broadcast",
        event: "rtc_signal",
        payload: {
          to: entry.userId,
          from: this.me.userId,
          kind: "offer",
          sdp: entry.pc.localDescription?.toJSON(),
        },
      });
    } catch {
      // ignora erro transitório
    } finally {
      entry.makingOffer = false;
    }
  }

  private async handleSignal(payload: Record<string, unknown>) {
    if (payload.to !== this.me.userId) return;
    const from = String(payload.from ?? "");
    const kind = String(payload.kind ?? "");
    if (!from || from === this.me.userId) return;

    const entry = await this.ensurePeerConnection(from, false);

    try {
      if (kind === "offer" && payload.sdp) {
        const sdp = payload.sdp as RTCSessionDescriptionInit;
        if (entry.pc.signalingState !== "stable") {
          await Promise.all([
            entry.pc.setLocalDescription({ type: "rollback" }),
            entry.pc.setRemoteDescription(new RTCSessionDescription(sdp)),
          ]);
        } else {
          await entry.pc.setRemoteDescription(new RTCSessionDescription(sdp));
        }
        const answer = await entry.pc.createAnswer();
        await entry.pc.setLocalDescription(answer);
        void this.channel.send({
          type: "broadcast",
          event: "rtc_signal",
          payload: {
            to: from,
            from: this.me.userId,
            kind: "answer",
            sdp: entry.pc.localDescription?.toJSON(),
          },
        });
      } else if (kind === "answer" && payload.sdp) {
        if (entry.pc.signalingState === "have-local-offer") {
          await entry.pc.setRemoteDescription(
            new RTCSessionDescription(payload.sdp as RTCSessionDescriptionInit),
          );
        }
      } else if (kind === "ice" && payload.candidate) {
        await entry.pc.addIceCandidate(new RTCIceCandidate(payload.candidate as RTCIceCandidateInit));
      }
    } catch {
      // ignora candidato fora de ordem
    }
  }

  private closePeer(userId: string) {
    const entry = this.peers.get(userId);
    if (!entry) return;
    this.peers.delete(userId);
    try {
      entry.sourceNode?.disconnect();
      entry.pannerNode?.disconnect();
      entry.gainNode?.disconnect();
      if (entry.remoteAudioEl) {
        entry.remoteAudioEl.pause();
        entry.remoteAudioEl.srcObject = null;
      }
      entry.pc.close();
    } catch {
      // ignora
    }
  }

  public async joinVoiceCall(): Promise<boolean> {
    if (this.inCall) return true;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
        video: false,
      });
      this.localMicStream = stream;
      this.inCall = true;
      this.micMuted = false;

      // Analisador local pra detectar quando VOCÊ está falando (acende anel verde no seu avatar!)
      const ctx = this.ensureAudioCtx();
      const src = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      src.connect(analyser);
      this.localAnalyser = analyser;
      this.localAnalyserBuf = new Uint8Array(analyser.frequencyBinCount);

      // Adiciona faixa de voz às conexões existentes e renegocia
      for (const entry of this.peers.values()) {
        for (const track of stream.getAudioTracks()) {
          entry.pc.addTrack(track, stream);
        }
        void this.sendOffer(entry);
      }

      await this.trackVoicePresence();
      this.handlePresenceSync();
      return true;
    } catch {
      this.callbacks.onError?.(
        "Não consegui acessar seu microfone. Verifique a permissão do navegador!",
      );
      return false;
    }
  }

  public leaveVoiceCall() {
    this.inCall = false;
    this.micMuted = false;
    this.localSpeaking = false;
    if (this.localMicStream) {
      for (const t of this.localMicStream.getTracks()) t.stop();
      this.localMicStream = null;
    }
    this.localAnalyser = null;
    this.localAnalyserBuf = null;

    // Se ninguém está transmitindo tela, fecha os peers de voz
    for (const [uid] of [...this.peers.entries()]) {
      const info = this.knownVoicePeers.get(uid);
      if (!this.localScreenStream && !info?.sharingScreen) {
        this.closePeer(uid);
      }
    }
    void this.trackVoicePresence();
    this.emitVoicePeers();
  }

  public setMicMuted(muted: boolean) {
    this.micMuted = muted;
    if (this.localMicStream) {
      for (const t of this.localMicStream.getAudioTracks()) {
        t.enabled = !muted;
      }
    }
    void this.trackVoicePresence();
    this.emitVoicePeers();
  }

  public setCallVolume(vol0to1: number) {
    this.callVolume = Math.max(0, Math.min(1.5, vol0to1));
    for (const entry of this.peers.values()) {
      if (entry.gainNode) entry.gainNode.gain.value = this.callVolume;
    }
  }

  /** Inicia transmissão da tela/aba do PC pro Telão da Sala de Cinema (com áudio pros amigos!) */
  public async startCinemaScreenShare(): Promise<MediaStream | null> {
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({
        video: { frameRate: { ideal: 30, max: 30 }, width: { ideal: 1280 } },
        audio: true,
      });
      this.stopCinemaScreenShare();
      this.localScreenStream = stream;

      const vTrack = stream.getVideoTracks()[0];
      if (vTrack) {
        vTrack.onended = () => {
          this.stopCinemaScreenShare();
          this.callbacks.onRemoteScreenStream?.(null, null);
        };
      }

      // Envia a tela pra todos os colegas conectados na sala!
      for (const uid of this.knownVoicePeers.keys()) {
        const entry = await this.ensurePeerConnection(uid, false);
        for (const track of stream.getTracks()) {
          entry.pc.addTrack(track, stream);
        }
        await this.sendOffer(entry);
      }

      await this.trackVoicePresence();
      return stream;
    } catch {
      this.callbacks.onError?.(
        "Transmissão de tela cancelada ou não suportada neste aparelho (funciona no PC).",
      );
      return null;
    }
  }

  public stopCinemaScreenShare() {
    if (!this.localScreenStream) return;
    const oldTracks = new Set(this.localScreenStream.getTracks());
    for (const t of oldTracks) t.stop();
    this.localScreenStream = null;

    for (const entry of this.peers.values()) {
      for (const sender of entry.pc.getSenders()) {
        if (sender.track && oldTracks.has(sender.track)) {
          try {
            entry.pc.removeTrack(sender);
          } catch {
            // ignora
          }
        }
      }
      if (this.inCall) void this.sendOffer(entry);
    }
    void this.trackVoicePresence();
  }

  /** Atualiza posição e direção da SUA câmera no áudio 3D espacial! */
  public updateSpatialListener(x: number, y: number, z: number, yaw: number) {
    this.listenerPos = { x, y, z, yaw };
    const ctx = this.localAudioCtx;
    if (!ctx) return;
    const listener = ctx.listener;
    const fx = -Math.sin(yaw);
    const fz = -Math.cos(yaw);
    if (listener.positionX) {
      listener.positionX.value = x;
      listener.positionY.value = y;
      listener.positionZ.value = z;
      listener.forwardX.value = fx;
      listener.forwardY.value = 0;
      listener.forwardZ.value = fz;
      listener.upX.value = 0;
      listener.upY.value = 1;
      listener.upZ.value = 0;
    } else {
      listener.setPosition(x, y, z);
      listener.setOrientation(fx, 0, fz, 0, 1, 0);
    }
  }

  /** Atualiza a posição 3D de um amigo pro som dele vir da direção e distância certas! */
  public updatePeerPosition(userId: string, x: number, y: number, z: number) {
    const entry = this.peers.get(userId);
    if (!entry) return;
    entry.pos = { x, y, z };
    if (entry.pannerNode) {
      if (entry.pannerNode.positionX) {
        entry.pannerNode.positionX.value = x;
        entry.pannerNode.positionY.value = y;
        entry.pannerNode.positionZ.value = z;
      } else {
        entry.pannerNode.setPosition(x, y, z);
      }
    }
  }

  private sampleVoiceActivity() {
    if (this.disposed) return;
    const speakingIds = new Set<string>();

    if (this.inCall && !this.micMuted && this.localAnalyser && this.localAnalyserBuf) {
      this.localAnalyser.getByteTimeDomainData(this.localAnalyserBuf);
      let sum = 0;
      for (let i = 0; i < this.localAnalyserBuf.length; i++) {
        const v = (this.localAnalyserBuf[i]! - 128) / 128;
        sum += v * v;
      }
      const rms = Math.sqrt(sum / this.localAnalyserBuf.length);
      this.localSpeaking = rms > 0.032;
      if (this.localSpeaking) speakingIds.add(this.me.userId);
    } else {
      this.localSpeaking = false;
    }

    for (const entry of this.peers.values()) {
      if (!entry.analyser || !entry.analyserBuf) continue;
      entry.analyser.getByteTimeDomainData(entry.analyserBuf);
      let sum = 0;
      for (let i = 0; i < entry.analyserBuf.length; i++) {
        const v = (entry.analyserBuf[i]! - 128) / 128;
        sum += v * v;
      }
      const rms = Math.sqrt(sum / entry.analyserBuf.length);
      if (rms > 0.025) speakingIds.add(entry.userId);
    }

    this.callbacks.onSpeakingChange?.(speakingIds);
    this.emitVoicePeers(speakingIds);
  }

  private emitVoicePeers(speakingIds?: Set<string>) {
    const out: VoicePeerState[] = [];
    for (const info of this.knownVoicePeers.values()) {
      if (!info.inCall) continue;
      const entry = this.peers.get(info.userId);
      const dist = entry
        ? Math.hypot(
            entry.pos.x - this.listenerPos.x,
            entry.pos.z - this.listenerPos.z,
          )
        : 0;
      out.push({
        userId: info.userId,
        username: info.username,
        displayName: info.displayName,
        muted: info.muted,
        speaking: Boolean(speakingIds?.has(info.userId)),
        distance: dist,
      });
    }
    this.callbacks.onVoicePeersChange?.(out);
  }

  public getRemoteScreenStream(): MediaStream | null {
    return this.remoteScreenStream;
  }

  public dispose() {
    if (this.disposed) return;
    this.disposed = true;
    window.clearInterval(this.vadTimer);
    this.leaveVoiceCall();
    this.stopCinemaScreenShare();
    for (const uid of [...this.peers.keys()]) this.closePeer(uid);
    if (this.localAudioCtx) {
      void this.localAudioCtx.close().catch(() => {});
      this.localAudioCtx = null;
    }
    void this.channel.untrack();
    void supabase.removeChannel(this.channel);
  }
}
