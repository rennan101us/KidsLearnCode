/**
 * P2PManager - Multiplayer Peer-to-Peer (WebRTC) com Código de Amigo (estilo Dodo Code)
 * - Sinalização 100% via Cloud Firestore (/p2p_rooms/{code}/peers/{guestUid})
 * - Topologia estrela: 1 Host + até 3 amigos = máximo de 4 jogadores por ilha
 * - Transferência do mapa do Host comprimida (gzip) e fatiada em chunks de 16 KB
 *   com progresso em tempo real para a tela de carregamento do amigo
 */

import {
  firestoreDb,
  MAX_PLAYERS_PER_ISLAND,
  resolveP2PIceConfig,
  doc,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  addDoc,
  collection,
  onSnapshot,
  serverTimestamp,
  Timestamp
} from '../config/firebase.js';

const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const CHUNK_CHAR_SIZE = 14000; // ~14 KB seguro para WebRTC DataChannels em todos os browsers
const ROOM_TTL_MS = 4 * 60 * 60 * 1000; // 4 horas (compatível com Firestore TTL em expiresAt)
const MAX_RECONNECT_ATTEMPTS = 3;
const RECONNECT_BASE_DELAY_MS = 2000;
const WORLD_SNAPSHOT_CACHE_TTL_MS = 60 * 1000;
const MAX_CHAT_LENGTH = 240;
const MIN_CHAT_INTERVAL_MS = 350;
const MAX_GUEST_COORD = 50000;

function generateFriendCode() {
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += CODE_ALPHABET[Math.floor(Math.random() * CODE_ALPHABET.length)];
  }
  return `${code.slice(0, 3)}-${code.slice(3)}`;
}

function normalizeFriendCode(raw) {
  const clean = String(raw || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (clean.length === 6) return `${clean.slice(0, 3)}-${clean.slice(3)}`;
  return clean;
}

async function compressStringToBase64(str) {
  const bytes = new TextEncoder().encode(str);
  if (typeof CompressionStream !== 'undefined') {
    const stream = new Blob([bytes]).stream().pipeThrough(new CompressionStream('gzip'));
    const compressedBuffer = await new Response(stream).arrayBuffer();
    const u8 = new Uint8Array(compressedBuffer);
    let binary = '';
    const step = 0x8000;
    for (let i = 0; i < u8.length; i += step) {
      binary += String.fromCharCode(...u8.subarray(i, i + step));
    }
    return { encoding: 'gzip-base64', data: btoa(binary) };
  }
  return { encoding: 'plain', data: str };
}

async function decompressToString(payload, encoding) {
  if (encoding === 'gzip-base64' && typeof DecompressionStream !== 'undefined') {
    const binary = atob(payload);
    const u8 = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) u8[i] = binary.charCodeAt(i);
    const stream = new Blob([u8]).stream().pipeThrough(new DecompressionStream('gzip'));
    return await new Response(stream).text();
  }
  return payload;
}

export class P2PManager {
  constructor(firebaseClient) {
    this.firebaseClient = firebaseClient;
    this.db = firestoreDb;

    this.mode = 'offline'; // 'offline' | 'host' | 'guest'
    this.roomCode = null;
    this.hostInfo = null;
    this.maxPlayers = MAX_PLAYERS_PER_ISLAND;

    // Host: Map<guestUid, { pc, dc, fastDc, unsubs: [], meta, lastPos, lastChatAt }>
    this.guestConnections = new Map();
    // Guest: { pc, dc, fastDc, unsubs: [] }
    this.hostConnection = null;

    this._roomUnsub = null;
    this._peersUnsub = null;
    this._getMapSnapshotFn = null;

    // Cache do snapshot comprimido do mundo no Host (evita recomprimir para cada amigo)
    this._cachedWorldSnapshot = null;

    // Reconexão automática para Guests em caso de queda temporária de rede
    this._reconnectAttempts = 0;
    this._reconnectTimer = null;
    this._isReconnecting = false;
    this._roomClosedByHost = false;

    // Buffer de recepção de mapa em chunks (Guest / atualizações em tempo real)
    this._incomingWorldTransfer = null;
    this._incomingMapUpdate = null;

    // Callbacks para MultiplayerClient e UI
    this.onMessage = null;          // (senderUid, packet)
    this.onPeerConnected = null;    // (peerUid, peerMeta)
    this.onPeerDisconnected = null; // (peerUid)
    this.onStatusChange = null;     // ({ mode, roomCode, playerCount, maxPlayers, hostName })
    this.onWorldProgress = null;    // ({ percent, message })
    this.onWorldReceived = null;    // (mapData, hostInfo)
    this.onMapUpdated = null;       // ({ map, updatedBy, senderUid, persistOnHost })
    this.onHostDisconnected = null; // (reason)

    if (typeof window !== 'undefined') {
      window.addEventListener('beforeunload', () => {
        this.leaveOrClose(true).catch(() => {});
      });
    }
  }

  getPlayerCount() {
    if (this.mode === 'host') {
      let openCount = 0;
      this.guestConnections.forEach((entry) => {
        if (entry.dc && entry.dc.readyState === 'open') openCount++;
      });
      return 1 + openCount;
    }
    if (this.mode === 'guest') {
      return this.hostConnection?.dc?.readyState === 'open' ? 2 : 1;
    }
    return 1;
  }

  _emitStatus() {
    if (typeof this.onStatusChange === 'function') {
      this.onStatusChange({
        mode: this.mode,
        roomCode: this.roomCode,
        playerCount: this.getPlayerCount(),
        maxPlayers: this.maxPlayers,
        hostName: this.hostInfo?.hostName || this.firebaseClient?.user?.nickname || 'Aventureiro'
      });
    }
  }

  // =========================================================================
  // MODO HOST: Abre a ilha e gera um Código de Amigo (máx. 4 players na ilha)
  // =========================================================================

  async hostIsland(getMapSnapshotFn) {
    const user = this.firebaseClient?.user;
    if (!user?.uid) {
      return { success: false, error: 'Faça login para abrir sua ilha para amigos.' };
    }

    await this.leaveOrClose();

    this._getMapSnapshotFn = getMapSnapshotFn;
    const code = generateFriendCode();
    const roomRef = doc(this.db, 'p2p_rooms', code);
    const expiresAt = Timestamp.fromMillis(Date.now() + ROOM_TTL_MS);

    await setDoc(roomRef, {
      code,
      hostUid: user.uid,
      hostName: user.nickname || 'Aventureiro',
      maxPlayers: MAX_PLAYERS_PER_ISLAND,
      playerCount: 1,
      status: 'open',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      expiresAt
    });

    this.mode = 'host';
    this.roomCode = code;
    this.hostInfo = { hostUid: user.uid, hostName: user.nickname || 'Aventureiro' };
    this._emitStatus();

    // Escuta novos amigos tentando entrar na subcoleção peers
    const peersCol = collection(this.db, 'p2p_rooms', code, 'peers');
    this._peersUnsub = onSnapshot(peersCol, (snapshot) => {
      snapshot.docChanges().forEach((change) => {
        const guestUid = change.doc.id;
        const data = change.doc.data();
        if (change.type === 'added' && data?.offer && !this.guestConnections.has(guestUid)) {
          this._acceptGuestPeer(code, guestUid, data).catch((err) => {
            console.warn('[P2P Host] Erro ao aceitar amigo:', err);
          });
        } else if (change.type === 'removed') {
          this._cleanupGuest(guestUid);
        }
      });
    });

    return {
      success: true,
      roomCode: code,
      maxPlayers: MAX_PLAYERS_PER_ISLAND
    };
  }

  async _acceptGuestPeer(code, guestUid, peerData) {
    // Limite estrito de 4 jogadores na ilha (Host + até 3 amigos)
    if (this.guestConnections.size >= MAX_PLAYERS_PER_ISLAND - 1) {
      await updateDoc(doc(this.db, 'p2p_rooms', code, 'peers', guestUid), {
        status: 'rejected_full',
        updatedAt: serverTimestamp()
      }).catch(() => {});
      return;
    }

    const iceConfig = await resolveP2PIceConfig();
    const pc = new RTCPeerConnection(iceConfig);
    const entry = {
      pc,
      dc: null,
      fastDc: null,
      unsubs: [],
      meta: {
        uid: guestUid,
        nickname: peerData.guestName || 'Amigo'
      },
      lastPos: null,
      lastChatAt: 0
    };
    this.guestConnections.set(guestUid, entry);

    const peerRef = doc(this.db, 'p2p_rooms', code, 'peers', guestUid);
    const hostCandCol = collection(this.db, 'p2p_rooms', code, 'peers', guestUid, 'hostCandidates');
    const guestCandCol = collection(this.db, 'p2p_rooms', code, 'peers', guestUid, 'guestCandidates');

    pc.onicecandidate = (ev) => {
      if (ev.candidate) {
        addDoc(hostCandCol, ev.candidate.toJSON()).catch(() => {});
      }
    };

    pc.ondatachannel = (ev) => {
      const dc = ev.channel;
      if (dc.label === 'kidslearncode_fast') {
        entry.fastDc = dc;
        this._wireHostFastChannel(guestUid, dc);
      } else {
        entry.dc = dc;
        this._wireHostDataChannel(guestUid, dc);
      }
    };

    pc.onconnectionstatechange = () => {
      if (['disconnected', 'failed', 'closed'].includes(pc.connectionState)) {
        this._cleanupGuest(guestUid);
      }
    };

    await pc.setRemoteDescription(new RTCSessionDescription(peerData.offer));
    const answer = await pc.createAnswer();
    await pc.setLocalDescription(answer);

    await updateDoc(peerRef, {
      answer: { type: answer.type, sdp: answer.sdp },
      status: 'answered',
      updatedAt: serverTimestamp()
    });

    // Escuta ICE candidates enviados pelo amigo
    const unsubCands = onSnapshot(guestCandCol, (snap) => {
      snap.docChanges().forEach((c) => {
        if (c.type === 'added') {
          const cand = c.doc.data();
          if (cand) pc.addIceCandidate(new RTCIceCandidate(cand)).catch(() => {});
        }
      });
    });
    entry.unsubs.push(unsubCands);
  }

  _validateGuestPacket(guestUid, packet) {
    if (!packet || typeof packet !== 'object' || !packet.type) return null;
    const entry = this.guestConnections.get(guestUid);
    const now = Date.now();

    if (packet.type === 'player_update') {
      const p = packet.player;
      if (!p || !Number.isFinite(p.x) || !Number.isFinite(p.y)) return null;
      if (Math.abs(p.x) > MAX_GUEST_COORD || Math.abs(p.y) > MAX_GUEST_COORD) return null;

      // Validação autoritativa do Host: limita teleporte abusivo não-sinalizado e impede spoofing de UID
      if (entry?.lastPos) {
        const dtSec = Math.max(0.016, (now - entry.lastPos.t) / 1000);
        const dist = Math.hypot(p.x - entry.lastPos.x, p.y - entry.lastPos.y);
        const maxAllowedDist = Math.max(420, 2200 * dtSec);
        if (dist > maxAllowedDist && !p.isTeleport) {
          return null;
        }
      }
      if (entry) {
        entry.lastPos = { x: p.x, y: p.y, t: now };
      }

      return {
        ...packet,
        player: {
          ...p,
          id: guestUid,
          userId: guestUid
        }
      };
    }

    if (packet.type === 'chat') {
      if (entry && (now - (entry.lastChatAt || 0)) < MIN_CHAT_INTERVAL_MS) {
        return null;
      }
      const cleanText = String(packet.text || '').trim().slice(0, MAX_CHAT_LENGTH);
      if (!cleanText) return null;
      if (entry) entry.lastChatAt = now;
      return {
        ...packet,
        senderId: guestUid,
        senderName: entry?.meta?.nickname || String(packet.senderName || 'Amigo').slice(0, 32),
        text: cleanText
      };
    }

    if (packet.type === 'custom_event' && packet.payload && typeof packet.payload === 'object') {
      return {
        ...packet,
        senderId: guestUid
      };
    }

    return null;
  }

  _wireHostFastChannel(guestUid, fastDc) {
    fastDc.onmessage = (ev) => {
      try {
        const raw = JSON.parse(ev.data);
        const validated = this._validateGuestPacket(guestUid, raw);
        if (!validated) return;
        if (typeof this.onMessage === 'function') {
          this.onMessage(guestUid, validated);
        }
        if (validated.type === 'player_update') {
          this.broadcast(validated, guestUid, { unreliable: true });
        }
      } catch (_) {}
    };
  }

  _wireHostDataChannel(guestUid, dc) {
    dc.onopen = async () => {
      await this._updateRoomPlayerCount();
      this._emitStatus();

      const entry = this.guestConnections.get(guestUid);
      if (typeof this.onPeerConnected === 'function') {
        this.onPeerConnected(guestUid, entry?.meta || { uid: guestUid });
      }

      // Envia snapshot comprimido e fatiado do mundo do Host para transportar o amigo
      if (typeof this._getMapSnapshotFn === 'function') {
        try {
          const mapObj = this._getMapSnapshotFn();
          await this._sendWorldSnapshotToGuest(dc, mapObj);
        } catch (err) {
          console.warn('[P2P Host] Erro ao enviar mapa ao amigo:', err);
        }
      }
    };

    dc.onmessage = async (ev) => {
      try {
        const raw = JSON.parse(ev.data);

        // Recepção de atualização de mapa enviada por um amigo (aplicada e persistida apenas no mundo do Host)
        if (raw.type === 'map_update_start' || raw.type === 'map_update_chunk' || raw.type === 'map_update_end') {
          await this._handleIncomingMapUpdateChunk(guestUid, raw, true);
          return;
        }

        const validated = this._validateGuestPacket(guestUid, raw);
        if (!validated) return;

        // Host processa a mensagem localmente
        if (typeof this.onMessage === 'function') {
          this.onMessage(guestUid, validated);
        }
        // Topologia estrela: Host reencaminha pacotes validados para os outros amigos conectados
        if (validated.type === 'player_update') {
          this.broadcast(validated, guestUid, { unreliable: true });
        } else if (validated.type === 'chat' || validated.type === 'custom_event') {
          this.broadcast(validated, guestUid);
        }
      } catch (_) {}
    };

    dc.onclose = () => this._cleanupGuest(guestUid);
    dc.onerror = () => this._cleanupGuest(guestUid);
  }

  invalidateWorldSnapshotCache() {
    this._cachedWorldSnapshot = null;
  }

  async _getCompressedWorldSnapshot(mapObj) {
    const now = Date.now();
    if (
      this._cachedWorldSnapshot &&
      (now - this._cachedWorldSnapshot.createdAt) < WORLD_SNAPSHOT_CACHE_TTL_MS
    ) {
      return this._cachedWorldSnapshot;
    }
    const rawJson = JSON.stringify(mapObj || {});
    const { encoding, data } = await compressStringToBase64(rawJson);
    const totalChunks = Math.max(1, Math.ceil(data.length / CHUNK_CHAR_SIZE));
    this._cachedWorldSnapshot = { encoding, data, totalChunks, createdAt: now };
    return this._cachedWorldSnapshot;
  }

  async _sendWorldSnapshotToGuest(dc, mapObj) {
    if (!dc || dc.readyState !== 'open') return;
    const { encoding, data, totalChunks } = await this._getCompressedWorldSnapshot(mapObj);

    dc.send(JSON.stringify({
      type: 'world_chunk_start',
      encoding,
      totalChunks,
      hostUid: this.hostInfo?.hostUid,
      hostName: this.hostInfo?.hostName || 'Host',
      maxPlayers: MAX_PLAYERS_PER_ISLAND
    }));

    for (let i = 0; i < totalChunks; i++) {
      if (dc.readyState !== 'open') break;
      const chunk = data.slice(i * CHUNK_CHAR_SIZE, (i + 1) * CHUNK_CHAR_SIZE);
      dc.send(JSON.stringify({
        type: 'world_chunk',
        index: i,
        totalChunks,
        data: chunk
      }));
      // Controle de backpressure para não saturar buffer SCTP nem travar a CPU do Host
      if (dc.bufferedAmount > 128 * 1024) {
        await new Promise((r) => setTimeout(r, 20));
      }
    }

    if (dc.readyState === 'open') {
      dc.send(JSON.stringify({ type: 'world_chunk_end', totalChunks }));
    }
  }

  async broadcastMapUpdate(mapObj, updatedBy = 'Host', excludeUid = null) {
    if (!mapObj || this.mode === 'offline') return;
    this.invalidateWorldSnapshotCache();

    const rawJson = JSON.stringify(mapObj);
    const { encoding, data } = await compressStringToBase64(rawJson);
    const totalChunks = Math.max(1, Math.ceil(data.length / CHUNK_CHAR_SIZE));

    this.broadcast({
      type: 'map_update_start',
      encoding,
      totalChunks,
      updatedBy
    }, excludeUid);

    for (let i = 0; i < totalChunks; i++) {
      const chunk = data.slice(i * CHUNK_CHAR_SIZE, (i + 1) * CHUNK_CHAR_SIZE);
      this.broadcast({
        type: 'map_update_chunk',
        index: i,
        totalChunks,
        data: chunk
      }, excludeUid);
      if (i % 4 === 3) {
        await new Promise((r) => setTimeout(r, 10));
      }
    }

    this.broadcast({
      type: 'map_update_end',
      totalChunks,
      updatedBy
    }, excludeUid);
  }

  async _handleIncomingMapUpdateChunk(senderUid, packet, isHostReceiving) {
    if (packet.type === 'map_update_start') {
      this._incomingMapUpdate = {
        senderUid,
        encoding: packet.encoding,
        totalChunks: packet.totalChunks,
        updatedBy: packet.updatedBy || 'Aventureiro',
        chunks: new Array(packet.totalChunks),
        received: 0
      };
      return;
    }

    if (packet.type === 'map_update_chunk' && this._incomingMapUpdate) {
      this._incomingMapUpdate.chunks[packet.index] = packet.data;
      this._incomingMapUpdate.received++;
      return;
    }

    if (packet.type === 'map_update_end' && this._incomingMapUpdate) {
      const transfer = this._incomingMapUpdate;
      this._incomingMapUpdate = null;
      const joined = transfer.chunks.join('');
      const rawJson = await decompressToString(joined, transfer.encoding);
      const mapData = JSON.parse(rawJson);
      if (!mapData || !mapData.layers) return;

      if (isHostReceiving) {
        // Host aplica e persiste apenas no mundo do Host, depois reencaminha aos demais convidados
        this.invalidateWorldSnapshotCache();
        if (typeof this.onMapUpdated === 'function') {
          this.onMapUpdated({
            map: mapData,
            updatedBy: transfer.updatedBy,
            senderUid,
            persistOnHost: true
          });
        }
        this.broadcastMapUpdate(mapData, transfer.updatedBy, senderUid).catch(() => {});
      } else {
        // Convidado aplica apenas em memória (nunca sobrescreve o próprio save)
        if (typeof this.onMapUpdated === 'function') {
          this.onMapUpdated({
            map: mapData,
            updatedBy: transfer.updatedBy,
            senderUid,
            persistOnHost: false
          });
        }
      }
    }
  }

  async _updateRoomPlayerCount() {
    if (this.mode !== 'host' || !this.roomCode) return;
    const count = Math.min(MAX_PLAYERS_PER_ISLAND, this.getPlayerCount());
    await updateDoc(doc(this.db, 'p2p_rooms', this.roomCode), {
      playerCount: count,
      updatedAt: serverTimestamp()
    }).catch(() => {});
  }

  _cleanupGuest(guestUid) {
    const entry = this.guestConnections.get(guestUid);
    if (!entry) return;
    entry.unsubs.forEach((u) => { try { u(); } catch (_) {} });
    try { entry.fastDc?.close(); } catch (_) {}
    try { entry.dc?.close(); } catch (_) {}
    try { entry.pc?.close(); } catch (_) {}
    this.guestConnections.delete(guestUid);

    if (this.roomCode) {
      deleteDoc(doc(this.db, 'p2p_rooms', this.roomCode, 'peers', guestUid)).catch(() => {});
      this._updateRoomPlayerCount();
    }

    if (typeof this.onPeerDisconnected === 'function') {
      this.onPeerDisconnected(guestUid);
    }
    this._emitStatus();
  }

  // =========================================================================
  // MODO GUEST: Entra na ilha do amigo pelo Código de Amigo
  // =========================================================================

  async joinIsland(rawCode) {
    const user = this.firebaseClient?.user;
    if (!user?.uid) {
      return { success: false, error: 'Faça login para visitar a ilha de um amigo.' };
    }

    const code = normalizeFriendCode(rawCode);
    if (!code || code.length < 6) {
      return { success: false, error: 'Digite um código de amigo válido (ex: ABC-123).' };
    }

    await this.leaveOrClose();

    this._emitWorldProgress(10, 'Procurando a ilha do amigo...');

    const roomRef = doc(this.db, 'p2p_rooms', code);
    const roomSnap = await getDoc(roomRef);
    if (!roomSnap.exists()) {
      return { success: false, error: 'Código de amigo não encontrado ou ilha já fechada.' };
    }

    const roomData = roomSnap.data();
    if (roomData.hostUid === user.uid) {
      return { success: false, error: 'Você não pode usar o seu próprio código de amigo.' };
    }

    if (Number(roomData.playerCount || 1) >= (roomData.maxPlayers || MAX_PLAYERS_PER_ISLAND)) {
      return {
        success: false,
        error: `Esta ilha já está lotada (máximo de ${MAX_PLAYERS_PER_ISLAND} jogadores por ilha).`
      };
    }

    this.mode = 'guest';
    this.roomCode = code;
    this._roomClosedByHost = false;
    this.hostInfo = {
      hostUid: roomData.hostUid,
      hostName: roomData.hostName || 'Amigo'
    };

    this._emitWorldProgress(25, `Conectando à ilha de ${this.hostInfo.hostName}...`);

    const iceConfig = await resolveP2PIceConfig();
    const pc = new RTCPeerConnection(iceConfig);
    const dc = pc.createDataChannel('kidslearncode', { ordered: true });
    const fastDc = pc.createDataChannel('kidslearncode_fast', { ordered: false, maxRetransmits: 0 });
    const unsubs = [];
    this.hostConnection = { pc, dc, fastDc, unsubs };

    const peerRef = doc(this.db, 'p2p_rooms', code, 'peers', user.uid);
    const guestCandCol = collection(this.db, 'p2p_rooms', code, 'peers', user.uid, 'guestCandidates');
    const hostCandCol = collection(this.db, 'p2p_rooms', code, 'peers', user.uid, 'hostCandidates');

    return await new Promise(async (resolve) => {
      let settled = false;
      const failJoin = async (msg) => {
        if (settled) return;
        settled = true;
        await this.leaveOrClose();
        resolve({ success: false, error: msg });
      };

      const timeout = setTimeout(() => {
        failJoin('Tempo esgotado ao conectar com o amigo. Peça para ele verificar a conexão.');
      }, 25000);

      pc.onicecandidate = (ev) => {
        if (ev.candidate) {
          addDoc(guestCandCol, ev.candidate.toJSON()).catch(() => {});
        }
      };

      dc.onopen = () => {
        this._reconnectAttempts = 0;
        this._isReconnecting = false;
        this._emitWorldProgress(55, `Conectado! Carregando ilha de ${this.hostInfo.hostName}...`);
        this._emitStatus();
      };

      fastDc.onmessage = (ev) => {
        try {
          const packet = JSON.parse(ev.data);
          if (typeof this.onMessage === 'function') {
            this.onMessage(this.hostInfo?.hostUid || 'host', packet);
          }
        } catch (_) {}
      };

      dc.onmessage = async (ev) => {
        try {
          const packet = JSON.parse(ev.data);
          if (packet.type === 'map_update_start' || packet.type === 'map_update_chunk' || packet.type === 'map_update_end') {
            await this._handleIncomingMapUpdateChunk(this.hostInfo?.hostUid || 'host', packet, false);
            return;
          }
          if (packet.type === 'world_chunk_start') {
            this._incomingWorldTransfer = {
              encoding: packet.encoding,
              totalChunks: packet.totalChunks,
              chunks: new Array(packet.totalChunks),
              received: 0,
              hostInfo: {
                hostUid: packet.hostUid || this.hostInfo.hostUid,
                hostName: packet.hostName || this.hostInfo.hostName
              }
            };
            this._emitWorldProgress(60, `Baixando ilha de ${this.hostInfo.hostName}...`);
            return;
          }

          if (packet.type === 'world_chunk' && this._incomingWorldTransfer) {
            this._incomingWorldTransfer.chunks[packet.index] = packet.data;
            this._incomingWorldTransfer.received++;
            const pct = 60 + Math.round((this._incomingWorldTransfer.received / Math.max(1, this._incomingWorldTransfer.totalChunks)) * 35);
            this._emitWorldProgress(Math.min(95, pct), `Carregando ilha de ${this.hostInfo.hostName} (${pct}%)...`);
            return;
          }

          if (packet.type === 'world_chunk_end' && this._incomingWorldTransfer) {
            const transfer = this._incomingWorldTransfer;
            this._incomingWorldTransfer = null;
            const joined = transfer.chunks.join('');
            const rawJson = await decompressToString(joined, transfer.encoding);
            const mapData = JSON.parse(rawJson);

            clearTimeout(timeout);
            if (this.firebaseClient) {
              this.firebaseClient.isVisitingFriendIsland = true;
            }
            this._emitWorldProgress(100, `Bem-vindo à ilha de ${transfer.hostInfo.hostName}!`);
            if (typeof this.onWorldReceived === 'function') {
              this.onWorldReceived(mapData, transfer.hostInfo);
            }
            if (!settled) {
              settled = true;
              resolve({ success: true, hostInfo: transfer.hostInfo, roomCode: code });
            }
            return;
          }

          if (typeof this.onMessage === 'function') {
            this.onMessage(this.hostInfo?.hostUid || 'host', packet);
          }
        } catch (err) {
          console.warn('[P2P Guest] Erro ao processar pacote:', err);
        }
      };

      dc.onclose = () => {
        if (settled && this.mode === 'guest') {
          this._scheduleGuestReconnect('O anfitrião fechou a ilha ou perdeu a conexão.');
        }
      };

      pc.onconnectionstatechange = () => {
        if (['failed', 'disconnected', 'closed'].includes(pc.connectionState)) {
          if (!settled) {
            clearTimeout(timeout);
            failJoin('Não foi possível estabelecer conexão P2P com a ilha do amigo.');
          } else if (this.mode === 'guest') {
            this._scheduleGuestReconnect('Conexão com a ilha do anfitrião encerrada.');
          }
        }
      };

      try {
        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);

        await setDoc(peerRef, {
          guestUid: user.uid,
          guestName: user.nickname || 'Amigo',
          offer: { type: offer.type, sdp: offer.sdp },
          status: 'waiting_answer',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        });

        // Escuta resposta do Host
        const unsubPeer = onSnapshot(peerRef, (snap) => {
          if (!snap.exists()) return;
          const p = snap.data();
          if (p.status === 'rejected_full') {
            clearTimeout(timeout);
            failJoin(`A ilha está cheia (limite de ${MAX_PLAYERS_PER_ISLAND} jogadores).`);
            return;
          }
          if (p.answer && !pc.currentRemoteDescription) {
            this._emitWorldProgress(40, 'Negociando conexão direta P2P...');
            pc.setRemoteDescription(new RTCSessionDescription(p.answer)).catch(() => {});
          }
        });
        unsubs.push(unsubPeer);

        // Escuta ICE candidates do Host
        const unsubHostCands = onSnapshot(hostCandCol, (snap) => {
          snap.docChanges().forEach((c) => {
            if (c.type === 'added') {
              const cand = c.doc.data();
              if (cand) pc.addIceCandidate(new RTCIceCandidate(cand)).catch(() => {});
            }
          });
        });
        unsubs.push(unsubHostCands);

        // Escuta se o Host deletar a sala
        this._roomUnsub = onSnapshot(roomRef, (snap) => {
          if (!snap.exists() && this.mode === 'guest') {
            this._roomClosedByHost = true;
            this._handleHostLeft('O anfitrião fechou o portal da ilha.');
          }
        });
      } catch (err) {
        clearTimeout(timeout);
        failJoin(err?.message || 'Erro ao iniciar conexão P2P.');
      }
    });
  }

  _scheduleGuestReconnect(fallbackReason) {
    if (this._roomClosedByHost || this._isReconnecting || !this.roomCode) {
      if (this._roomClosedByHost) {
        this._handleHostLeft(fallbackReason);
      }
      return;
    }

    if (this._reconnectAttempts >= MAX_RECONNECT_ATTEMPTS) {
      this._handleHostLeft(fallbackReason || 'Não foi possível reconectar à ilha do amigo.');
      return;
    }

    const savedCode = this.roomCode;
    const savedHostName = this.hostInfo?.hostName || 'Amigo';
    this._isReconnecting = true;
    this._reconnectAttempts += 1;
    const attempt = this._reconnectAttempts;
    const delayMs = RECONNECT_BASE_DELAY_MS * Math.pow(2, attempt - 1);

    this._emitWorldProgress(
      15,
      `Conexão instável. Reconectando à ilha de ${savedHostName} (${attempt}/${MAX_RECONNECT_ATTEMPTS})...`
    );

    clearTimeout(this._reconnectTimer);
    this._reconnectTimer = setTimeout(async () => {
      try {
        const roomSnap = await getDoc(doc(this.db, 'p2p_rooms', savedCode));
        if (!roomSnap.exists()) {
          this._isReconnecting = false;
          this._roomClosedByHost = true;
          this._handleHostLeft('O anfitrião fechou o portal da ilha.');
          return;
        }
        const res = await this.joinIsland(savedCode);
        if (!res?.success) {
          this._isReconnecting = false;
          this._scheduleGuestReconnect(res?.error || fallbackReason);
        }
      } catch (_) {
        this._isReconnecting = false;
        this._scheduleGuestReconnect(fallbackReason);
      }
    }, delayMs);
  }

  _handleHostLeft(reason) {
    clearTimeout(this._reconnectTimer);
    this._reconnectTimer = null;
    this._isReconnecting = false;
    this._reconnectAttempts = 0;
    this.leaveOrClose().then(() => {
      if (typeof this.onHostDisconnected === 'function') {
        this.onHostDisconnected(reason);
      }
    });
  }

  _emitWorldProgress(percent, message) {
    if (typeof this.onWorldProgress === 'function') {
      this.onWorldProgress({ percent, message });
    }
  }

  // =========================================================================
  // Envio de Pacotes via WebRTC DataChannel
  // =========================================================================

  broadcast(packet, excludeUid = null, options = {}) {
    const serialized = typeof packet === 'string' ? packet : JSON.stringify(packet);
    const useFast = Boolean(options?.unreliable);
    if (this.mode === 'host') {
      this.guestConnections.forEach((entry, uid) => {
        if (uid === excludeUid) return;
        const channel = (useFast && entry.fastDc && entry.fastDc.readyState === 'open')
          ? entry.fastDc
          : entry.dc;
        if (channel && channel.readyState === 'open') {
          try { channel.send(serialized); } catch (_) {}
        }
      });
    } else if (this.mode === 'guest') {
      const channel = (useFast && this.hostConnection?.fastDc && this.hostConnection.fastDc.readyState === 'open')
        ? this.hostConnection.fastDc
        : this.hostConnection?.dc;
      if (channel && channel.readyState === 'open') {
        try { channel.send(serialized); } catch (_) {}
      }
    }
  }

  // =========================================================================
  // Encerrar / Sair da Ilha
  // =========================================================================

  async leaveOrClose(silent = false) {
    const prevMode = this.mode;
    const prevCode = this.roomCode;
    const uid = this.firebaseClient?.user?.uid;

    clearTimeout(this._reconnectTimer);
    this._reconnectTimer = null;
    this._isReconnecting = false;

    this.mode = 'offline';
    this.roomCode = null;
    this.hostInfo = null;
    this._incomingWorldTransfer = null;
    this._incomingMapUpdate = null;
    this._cachedWorldSnapshot = null;

    if (this.firebaseClient) {
      this.firebaseClient.isVisitingFriendIsland = false;
    }

    if (this._peersUnsub) { try { this._peersUnsub(); } catch (_) {} this._peersUnsub = null; }
    if (this._roomUnsub) { try { this._roomUnsub(); } catch (_) {} this._roomUnsub = null; }

    this.guestConnections.forEach((entry) => {
      entry.unsubs.forEach((u) => { try { u(); } catch (_) {} });
      try { entry.fastDc?.close(); } catch (_) {}
      try { entry.dc?.close(); } catch (_) {}
      try { entry.pc?.close(); } catch (_) {}
    });
    this.guestConnections.clear();

    if (this.hostConnection) {
      this.hostConnection.unsubs.forEach((u) => { try { u(); } catch (_) {} });
      try { this.hostConnection.fastDc?.close(); } catch (_) {}
      try { this.hostConnection.dc?.close(); } catch (_) {}
      try { this.hostConnection.pc?.close(); } catch (_) {}
      this.hostConnection = null;
    }

    if (prevCode) {
      if (prevMode === 'host') {
        deleteDoc(doc(this.db, 'p2p_rooms', prevCode)).catch(() => {});
      } else if (prevMode === 'guest' && uid) {
        deleteDoc(doc(this.db, 'p2p_rooms', prevCode, 'peers', uid)).catch(() => {});
      }
    }

    if (!silent) {
      this._emitStatus();
    }
  }
}

export default P2PManager;
