/**
 * StorageManager - Motor de Persistência Assíncrona com IndexedDB Nativo
 * Usa o banco compacto KidsLearnCode_RPG_DB_v2 (sem map_backups),
 * migra e apaga automaticamente o banco legado KidsLearnCode_RPG_DB via deleteDatabase()
 * para liberar GBs acumulados no SQLite do Safari, e evita reescritas idênticas (WAL bloat).
 */

const LEGACY_DB_NAME = 'KidsLearnCode_RPG_DB';
const LEGACY_PURGED_FLAG = 'kidslearn_legacy_idb_purged_v2';

export class StorageManager {
  constructor() {
    this.dbName = 'KidsLearnCode_RPG_DB_v2';
    this.dbVersion = 1;
    this.db = null;
    this.isIndexedDBSupported = typeof window !== 'undefined' && 'indexedDB' in window;
    this.useFallback = !this.isIndexedDBSupported;
    this._lastSavedFingerprint = null;
  }

  async init() {
    if (!this.isIndexedDBSupported) {
      console.warn('[StorageManager] IndexedDB não suportado neste ambiente. Usando fallback localStorage.');
      this.useFallback = true;
      return false;
    }

    const opened = await new Promise((resolve) => {
      try {
        const request = window.indexedDB.open(this.dbName, this.dbVersion);

        request.onupgradeneeded = (event) => {
          const db = event.target.result;

          // Object Store 1: Estado do jogo (com mapDiff compacto em vez do mapa inteiro de 8.6 MB)
          if (!db.objectStoreNames.contains('game_save')) {
            db.createObjectStore('game_save', { keyPath: 'id' });
          }

          // Object Store 2: Customizações de tiles (colisores, escalas e depth offsets)
          if (!db.objectStoreNames.contains('asset_overrides')) {
            db.createObjectStore('asset_overrides', { keyPath: 'id' });
          }
        };

        request.onsuccess = (event) => {
          this.db = event.target.result;
          this.useFallback = false;
          resolve(true);
        };

        request.onerror = (event) => {
          console.warn('[StorageManager] Erro ao abrir IndexedDB. Usando fallback localStorage:', event.target.error);
          this.useFallback = true;
          resolve(false);
        };
      } catch (err) {
        console.warn('[StorageManager] Exceção ao inicializar IndexedDB:', err);
        this.useFallback = true;
        resolve(false);
      }
    });

    if (opened && this.db) {
      // Migra dados do banco legado (se existir) e executa deleteDatabase() para liberar espaço em disco no Safari
      await this.migrateAndDeleteLegacyDatabase().catch((err) => {
        console.warn('[StorageManager] Aviso ao migrar/limpar banco legado:', err);
      });
    }

    return opened;
  }

  async _getRecord(db, storeName, key) {
    if (!db || !db.objectStoreNames.contains(storeName)) return null;
    return new Promise((resolve) => {
      try {
        const tx = db.transaction([storeName], 'readonly');
        const req = tx.objectStore(storeName).get(key);
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => resolve(null);
      } catch (_) {
        resolve(null);
      }
    });
  }

  async _putRecord(db, storeName, record) {
    if (!db || !db.objectStoreNames.contains(storeName)) return false;
    return new Promise((resolve) => {
      try {
        const tx = db.transaction([storeName], 'readwrite');
        tx.objectStore(storeName).put(record);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
      } catch (_) {
        resolve(false);
      }
    });
  }

  async _deleteDatabaseByName(name) {
    return new Promise((resolve) => {
      try {
        const req = window.indexedDB.deleteDatabase(name);
        req.onsuccess = () => resolve({ deleted: true });
        req.onerror = () => resolve({ deleted: false, reason: 'error' });
        req.onblocked = () => resolve({ deleted: false, reason: 'blocked' });
      } catch (_) {
        resolve({ deleted: false, reason: 'exception' });
      }
    });
  }

  /**
   * Migra active_save e asset_overrides do banco legado (KidsLearnCode_RPG_DB) para o banco v2
   * e apaga o banco legado via deleteDatabase() para que o Safari libere o arquivo .sqlite3 do disco.
   */
  async migrateAndDeleteLegacyDatabase() {
    if (!this.db || !this.isIndexedDBSupported) return;
    try {
      if (localStorage.getItem(LEGACY_PURGED_FLAG) === '1') return;
    } catch (_) {}

    // Verifica via indexedDB.databases() (suportado no Safari 14+, Chrome, Edge) se o banco legado existe
    if (typeof window.indexedDB.databases === 'function') {
      try {
        const dbs = await window.indexedDB.databases();
        const hasLegacy = Array.isArray(dbs) && dbs.some((d) => d && d.name === LEGACY_DB_NAME);
        if (!hasLegacy) {
          try { localStorage.setItem(LEGACY_PURGED_FLAG, '1'); } catch (_) {}
          return;
        }
      } catch (_) {
        // Segue para abertura segura abaixo
      }
    }

    // Abre o banco legado sem criá-lo se não existir (aborta onupgradeneeded quando oldVersion === 0)
    const legacyDb = await new Promise((resolve) => {
      try {
        let createdEmpty = false;
        const req = window.indexedDB.open(LEGACY_DB_NAME);
        req.onupgradeneeded = (event) => {
          if (event.oldVersion === 0) {
            createdEmpty = true;
            try { event.target.transaction.abort(); } catch (_) {}
          }
        };
        req.onsuccess = (event) => {
          if (createdEmpty) {
            try { event.target.result.close(); } catch (_) {}
            resolve(null);
          } else {
            resolve(event.target.result);
          }
        };
        req.onerror = () => resolve(null);
      } catch (_) {
        resolve(null);
      }
    });

    if (legacyDb) {
      try {
        // 1. Migra active_save somente se o banco v2 ainda não tiver um save
        const existingV2Save = await this._getRecord(this.db, 'game_save', 'active_save');
        if (!existingV2Save) {
          const legacySave = await this._getRecord(legacyDb, 'game_save', 'active_save');
          if (legacySave) {
            await this._putRecord(this.db, 'game_save', legacySave);
          }
        }

        // 2. Migra asset_overrides (depth, scale, collider)
        for (const overrideKey of ['depth', 'scale', 'collider']) {
          const existingOverride = await this._getRecord(this.db, 'asset_overrides', overrideKey);
          if (!existingOverride) {
            const legacyOverride = await this._getRecord(legacyDb, 'asset_overrides', overrideKey);
            if (legacyOverride) {
              await this._putRecord(this.db, 'asset_overrides', legacyOverride);
            }
          }
        }
      } finally {
        try { legacyDb.close(); } catch (_) {}
      }
    }

    // 3. Deleta o banco legado para forçar o Safari/WebKit a remover o arquivo .sqlite3 de GBs do disco
    const delRes = await this._deleteDatabaseByName(LEGACY_DB_NAME);
    if (delRes.deleted) {
      try { localStorage.setItem(LEGACY_PURGED_FLAG, '1'); } catch (_) {}
      console.log('[StorageManager] Banco legado KidsLearnCode_RPG_DB migrado e removido do disco com sucesso.');
    } else {
      console.warn('[StorageManager] Remoção do banco legado adiada:', delRes.reason);
    }
  }

  // ==========================================
  // Game State Save & Load
  // ==========================================

  async saveGame(payload) {
    const saveData = {
      id: 'active_save',
      userId: payload.userId || null,
      map: payload.map || null,
      mapDiff: payload.mapDiff || null,
      player: payload.player || {},
      inventory: payload.inventory || null,
      dragons: payload.dragons || null,
      farming: payload.farming || null,
      codingProgress: payload.codingProgress || null,
      indoorMaps: payload.indoorMaps && typeof payload.indoorMaps === 'object' ? payload.indoorMaps : {},
      placedObjects: Array.isArray(payload.placedObjects) ? payload.placedObjects : [],
      unlockedFeatures: Array.isArray(payload.unlockedFeatures) ? payload.unlockedFeatures : [],
      ownedOutfits: Array.isArray(payload.ownedOutfits) ? payload.ownedOutfits : ['top_tee'],
      storyProgress: payload.storyProgress && typeof payload.storyProgress === 'object' ? payload.storyProgress : {},
      activeHero: payload.activeHero || 'char_wolf_hunter_m',
      customAvatar: payload.customAvatar || null,
      savedAt: payload.savedAt || Date.now()
    };

    // Evita gravações idênticas repetidas no IndexedDB (previne crescimento de WAL no SQLite do Safari)
    let fingerprint = null;
    if (!payload._forceWrite && !saveData.map) {
      try {
        const { savedAt: _ignoredSavedAt, ...comparable } = saveData;
        fingerprint = JSON.stringify(comparable);
        if (fingerprint === this._lastSavedFingerprint) {
          return { success: true, storage: this.useFallback ? 'localStorage' : 'IndexedDB', skipped: 'unchanged' };
        }
      } catch (_) {}
    }

    if (this.useFallback || !this.db) {
      try {
        localStorage.setItem('kidslearn_rpg_active_save', JSON.stringify(saveData));
        if (fingerprint) this._lastSavedFingerprint = fingerprint;
        return { success: true, storage: 'localStorage' };
      } catch (e) {
        return { success: false, error: e.message };
      }
    }

    return new Promise((resolve) => {
      try {
        const tx = this.db.transaction(['game_save'], 'readwrite');
        const store = tx.objectStore('game_save');

        store.put(saveData);

        tx.oncomplete = () => {
          if (fingerprint) this._lastSavedFingerprint = fingerprint;
          else this._lastSavedFingerprint = null;
          resolve({ success: true, storage: 'IndexedDB' });
        };

        tx.onerror = (event) => {
          console.warn('[StorageManager] Falha ao salvar no IndexedDB:', event.target.error);
          // Fallback de emergência no localStorage (somente quando compacto, sem mapa completo de 8.6 MB)
          if (!saveData.map) {
            try {
              localStorage.setItem('kidslearn_rpg_active_save', JSON.stringify(saveData));
            } catch (_) {}
          }
          resolve({ success: false, error: event.target.error });
        };
      } catch (err) {
        resolve({ success: false, error: err.message });
      }
    });
  }

  async loadGame() {
    if (this.useFallback || !this.db) {
      return this.loadFromLocalStorageMigration();
    }

    return new Promise((resolve) => {
      try {
        const tx = this.db.transaction(['game_save'], 'readonly');
        const store = tx.objectStore('game_save');
        const req = store.get('active_save');

        req.onsuccess = async () => {
          if (req.result) {
            resolve(req.result);
          } else {
            // Se o IndexedDB estiver vazio, tenta migrar os dados existentes do localStorage
            const migrated = await this.loadFromLocalStorageMigration();
            if (migrated) {
              await this.saveGame(migrated);
            }
            resolve(migrated);
          }
        };

        req.onerror = async () => {
          const migrated = await this.loadFromLocalStorageMigration();
          resolve(migrated);
        };
      } catch (err) {
        resolve(this.loadFromLocalStorageMigration());
      }
    });
  }

  loadFromLocalStorageMigration() {
    try {
      // 1. Tenta nova chave consolidada
      const consolidated = localStorage.getItem('kidslearn_rpg_active_save');
      if (consolidated) {
        return JSON.parse(consolidated);
      }

      // 2. Tenta chaves legadas de mapa
      const legacyMapKeys = [
        'kidslean_rpg_world_map_v3',
        'kidslean_rpg_world_map_backup',
        'kidslean_rpg_world_map_v2',
        'kidslean_rpg_world_map_v1',
        'kidslean_rpg_world_map'
      ];

      let savedMap = null;
      for (const k of legacyMapKeys) {
        const item = localStorage.getItem(k);
        if (item) {
          try {
            savedMap = JSON.parse(item);
            break;
          } catch (_) {}
        }
      }

      const activeHero = localStorage.getItem('kidslearn_active_hero') || 'char_wolf_hunter_m';

      if (savedMap) {
        return {
          id: 'active_save',
          map: savedMap.layers ? savedMap : (savedMap.map || savedMap),
          player: savedMap.player || { x: 320, y: 320, scale: 1.0 },
          activeHero,
          savedAt: savedMap.savedAt || Date.now(),
          migratedFrom: 'localStorage'
        };
      }
    } catch (err) {
      console.warn('[StorageManager] Falha ao ler dados legados do localStorage:', err);
    }
    return null;
  }

  // ==========================================
  // Asset Overrides (Colliders, Scales, Depths)
  // ==========================================

  async saveAssetOverrides(type, data) {
    const record = { id: type, data, updatedAt: Date.now() };

    if (this.useFallback || !this.db) {
      try {
        localStorage.setItem(`kidslearn_override_${type}`, JSON.stringify(data));
        return true;
      } catch (_) {
        return false;
      }
    }

    return new Promise((resolve) => {
      try {
        const tx = this.db.transaction(['asset_overrides'], 'readwrite');
        const store = tx.objectStore('asset_overrides');
        store.put(record);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => {
          try {
            localStorage.setItem(`kidslearn_override_${type}`, JSON.stringify(data));
          } catch (_) {}
          resolve(false);
        };
      } catch (_) {
        resolve(false);
      }
    });
  }

  async loadAssetOverrides(type) {
    if (this.useFallback || !this.db) {
      try {
        const raw = localStorage.getItem(`kidslearn_override_${type}`);
        return raw ? JSON.parse(raw) : null;
      } catch (_) {
        return null;
      }
    }

    return new Promise((resolve) => {
      try {
        const tx = this.db.transaction(['asset_overrides'], 'readonly');
        const store = tx.objectStore('asset_overrides');
        const req = store.get(type);

        req.onsuccess = () => {
          if (req.result && req.result.data) {
            resolve(req.result.data);
          } else {
            // Tenta migrar do localStorage
            try {
              const legacy = localStorage.getItem(`kidslearn_override_${type}`);
              if (legacy) {
                const parsed = JSON.parse(legacy);
                this.saveAssetOverrides(type, parsed);
                resolve(parsed);
                return;
              }
            } catch (_) {}
            resolve(null);
          }
        };

        req.onerror = () => resolve(null);
      } catch (_) {
        resolve(null);
      }
    });
  }
}

export default StorageManager;
