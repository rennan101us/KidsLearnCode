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
  P2P_ICE_CONFIG,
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

    // Host: Map<guestUid, { pc, dc, unsubs: [], meta }>
    this.guestConnections = new Map();
    // Guest: { pc, dc, unsubs: [] }
    this.hostConnection = null;

    this._roomUnsub = null;
    this._peersUnsub = null;
    this._getMapSnapshotFn = null;

    // Buffer de recepção de mapa em chunks (Guest)
    this._incomingWorldTransfer = null;

    // Callbacks para MultiplayerClient e UI
    this.onMessage = null;          // (senderUid, packet)
    this.onPeerConnected = null;    // (peerUid, peerMeta)
    this.onPeerDisconnected = null; // (peerUid)
    this.onStatusChange = null;     // ({ mode, roomCode, playerCount, maxPlayers, hostName })
    this.onWorldProgress = null;    // ({ percent, message })
    this.onWorldReceived = null;    // (mapData, hostInfo)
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

    const pc = new RTCPeerConnection(P2P_ICE_CONFIG);
    const entry = {
      pc,
      dc: null,
      unsubs: [],
      meta: {
        uid: guestUid,
        nickname: peerData.guestName || 'Amigo'
      }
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
      entry.dc = dc;
      this._wireHostDataChannel(guestUid, dc);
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

    dc.onmessage = (ev) => {
      try {
        const packet = JSON.parse(ev.data);
        // Host processa a mensagem localmente
        if (typeof this.onMessage === 'function') {
          this.onMessage(guestUid, packet);
        }
        // Topologia estrela: Host reencaminha pacotes de jogo para os outros amigos conectados
        if (packet.type === 'player_update' || packet.type === 'chat' || packet.type === 'custom_event') {
          this.broadcast(packet, guestUid);
        }
      } catch (_) {}
    };

    dc.onclose = () => this._cleanupGuest(guestUid);
    dc.onerror = () => this._cleanupGuest(guestUid);
  }

  async _sendWorldSnapshotToGuest(dc, mapObj) {
    if (!dc || dc.readyState !== 'open') return;
    const rawJson = JSON.stringify(mapObj || {});
    const { encoding, data } = await compressStringToBase64(rawJson);
    const totalChunks = Math.max(1, Math.ceil(data.length / CHUNK_CHAR_SIZE));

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
      // Pequeno respiro para não saturar buffer SCTP em mapas grandes
      if (dc.bufferedAmount > 256 * 1024) {
        await new Promise((r) => setTimeout(r, 25));
      }
    }

    if (dc.readyState === 'open') {
      dc.send(JSON.stringify({ type: 'world_chunk_end', totalChunks }));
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
    this.hostInfo = {
      hostUid: roomData.hostUid,
      hostName: roomData.hostName || 'Amigo'
    };

    this._emitWorldProgress(25, `Conectando à ilha de ${this.hostInfo.hostName}...`);

    const pc = new RTCPeerConnection(P2P_ICE_CONFIG);
    const dc = pc.createDataChannel('kidslearncode', { ordered: true });
    const unsubs = [];
    this.hostConnection = { pc, dc, unsubs };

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
        this._emitWorldProgress(55, `Conectado! Carregando ilha de ${this.hostInfo.hostName}...`);
        this._emitStatus();
      };

      dc.onmessage = async (ev) => {
        try {
          const packet = JSON.parse(ev.data);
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
          this._handleHostLeft('O anfitrião fechou a ilha ou perdeu a conexão.');
        }
      };

      pc.onconnectionstatechange = () => {
        if (['failed', 'disconnected', 'closed'].includes(pc.connectionState)) {
          if (!settled) {
            clearTimeout(timeout);
            failJoin('Não foi possível estabelecer conexão P2P com a ilha do amigo.');
          } else if (this.mode === 'guest') {
            this._handleHostLeft('Conexão com a ilha do anfitrião encerrada.');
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
            this._handleHostLeft('O anfitrião fechou o portal da ilha.');
          }
        });
      } catch (err) {
        clearTimeout(timeout);
        failJoin(err?.message || 'Erro ao iniciar conexão P2P.');
      }
    });
  }

  _handleHostLeft(reason) {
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

  broadcast(packet, excludeUid = null) {
    const serialized = typeof packet === 'string' ? packet : JSON.stringify(packet);
    if (this.mode === 'host') {
      this.guestConnections.forEach((entry, uid) => {
        if (uid === excludeUid) return;
        if (entry.dc && entry.dc.readyState === 'open') {
          try { entry.dc.send(serialized); } catch (_) {}
        }
      });
    } else if (this.mode === 'guest') {
      if (this.hostConnection?.dc && this.hostConnection.dc.readyState === 'open') {
        try { this.hostConnection.dc.send(serialized); } catch (_) {}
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

    this.mode = 'offline';
    this.roomCode = null;
    this.hostInfo = null;
    this._incomingWorldTransfer = null;

    if (this.firebaseClient) {
      this.firebaseClient.isVisitingFriendIsland = false;
    }

    if (this._peersUnsub) { try { this._peersUnsub(); } catch (_) {} this._peersUnsub = null; }
    if (this._roomUnsub) { try { this._roomUnsub(); } catch (_) {} this._roomUnsub = null; }

    this.guestConnections.forEach((entry) => {
      entry.unsubs.forEach((u) => { try { u(); } catch (_) {} });
      try { entry.dc?.close(); } catch (_) {}
      try { entry.pc?.close(); } catch (_) {}
    });
    this.guestConnections.clear();

    if (this.hostConnection) {
      this.hostConnection.unsubs.forEach((u) => { try { u(); } catch (_) {} });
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
