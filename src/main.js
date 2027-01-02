import { GLACIAL_WELL, GLACIAL_WELL_LESSON_ID, buildFixedStructure } from './engine/FixedWorldStructures.js';
import { HOUSING_TENT_ROOT, HOUSING_PLOT, migrateHousingStage, housingStageForLessons, housingSceneForStage, syncHousingStructure, drawHousingPlot, shouldShowHousingPlot, housingFrontDoorScene } from './engine/PlayerHousing.js';
import {
  PRINTER_ASSET_ID, PRINTER_NAME, OWN_DWELLING_SCENES,
  purposeForLesson, purposeForSideQuest, isPurposeZoneValid, purposeZoneCenter,
  footprintInsideRooms, isAllowedIndoors, needsPrinterMigration, findInvalidIndoorObjects,
  pendingPurposeBlocksLesson, PRINTER_RETURN_BEAT, extractPlacedPrinters
} from './engine/MissionPurpose.js';
import { WARDROBE_VERSION } from './engine/animation/ArcosWardrobe.js';
import { drawPostGameDecorations } from './engine/PostGameDecorations.js';
import { drawRing, ringDistance } from './engine/KrekaRing.js';
import { KrekaWorldBattle } from './engine/KrekaWorldBattle.js';
import { nearestDock, atBoardingEdge, DOCK_SHEETS, drawDockFrame, findFerryRoute, sampleFerryRoute, buildLuaPier, LUA_PIER_LESSON_ID, LUA_PIER_WORLD_VERSION } from './engine/WhaleDock.js';
import { initErrorMonitor } from './engine/ErrorMonitor.js';
initErrorMonitor();

import { dragonPortraitPath } from './engine/DragonSprites.js';
import { AssetLoader } from './engine/AssetLoader.js';
import { getInventoryPlacementTile, getIslandItemImage, ISLAND_ART_DIR } from './engine/IslandArt.js';
import { TileMap, centeredHoverTile } from './engine/TileMap.js';
import { Player } from './engine/Player.js';
import { Camera } from './engine/Camera.js';
import { EditorController } from './editor/EditorController.js';
import { Minimap } from './engine/Minimap.js';
import { DayNightSystem } from './engine/DayNightSystem.js';
import { DialogueAndChatSystem } from './engine/DialogueAndChatSystem.js';
import { CraftingSystem, CRAFTING_MATERIAL_NAMES } from './engine/CraftingSystem.js';
import { DragonManager, DRAGON_CATALOG, DRAGON_FOOD_ITEMS, getDragonAvatarSvg, isBattleMovementLocked } from './engine/DragonManager.js';
import { BattleArenaManager, isHeroNpcId } from './engine/BattleArenaManager.js';
import { FarmingSystem, FARM_SEEDS } from './engine/FarmingSystem.js';
import { FootprintSystem } from './engine/FootprintSystem.js';
import { BlocklyLuaSystem, LUA_LESSONS } from './engine/BlocklyLuaSystem.js';
import { MultiplayerClient } from './engine/MultiplayerClient.js';
import { CharacterRegistry, PLAYABLE_HEROES, hasAvailableQuestForNpc } from './engine/CharacterRegistry.js';
import { InventorySystem } from './engine/InventorySystem.js';
import { StorageManager } from './engine/StorageManager.js';
import { FirebaseClient } from './engine/FirebaseClient.js';
import { securityManager } from './engine/SecurityManager.js';
import { ScratchBlockEngine } from './engine/ScratchBlockEngine.js';
import { TutorialManager } from './engine/TutorialManager.js';
import { soundFX } from './engine/SoundFX.js';
import { chooseStoryDestiny } from './ui/StoryDestiny.js';
import { storyHeroAvatar, siblingOf, siblingLetter } from './engine/StoryHeroes.js';
import { playPrologue, playKrekaEpilogue } from './ui/Prologue.js';
import { musicManager } from './engine/MusicManager.js';
import { spawnDockSparkles } from './ui/DockSparkles.js';
import { TurnstileWidget } from './ui/TurnstileWidget.js';
import { getCoinIconHtml } from './ui/CoinIcon.js';
import { RewardBubbleSystem } from './ui/RewardBubbleSystem.js';
import { CharacterCreator } from './ui/CharacterCreator.js';
import { AdminNpcEditorModal } from './ui/AdminNpcEditorModal.js';
import { AdminTestPanelModal } from './ui/AdminTestPanelModal.js';
import {
  MASTER_NPC_CONFIGS,
  loadBundledNpcAppearances,
  loadAdminNpcDrafts,
  applyNpcAppearanceOverrides
} from './engine/animation/NPCAppearanceGenerator.js';
import { FirstTimeOnboarding } from './ui/FirstTimeOnboarding.js';
import { DEFAULT_AVATAR_CONFIG } from './engine/animation/AvatarConfig.js';
import { NPCManager } from './engine/NPCManager.js';
import { PerformanceController } from './engine/PerformanceController.js';
import { TallGrassSystem } from './engine/TallGrassSystem.js';
import { CloudShadowsOverlay } from './engine/CloudShadowsOverlay.js';
import { VFXSettingsController } from './engine/VFXSettingsController.js';
import { BiomeWeatherController } from './engine/BiomeWeatherController.js';
import { IndoorSceneManager, INDOOR_TEMPLATES } from './engine/IndoorSceneManager.js';
import { FeatureUnlockManager } from './engine/FeatureUnlockManager.js';
import { ChestOpeningFX } from './engine/ChestOpeningFX.js';
import { LiveLuaWorldExecutor } from './engine/LiveLuaWorldExecutor.js';
import { AnimalIslandDatePicker, calculateAgeFromDate } from './ui/AnimalIslandDatePicker.js';
import { CromosShopModal } from './ui/CromosShopModal.js';
import { getDragonSkillIconSvg } from './ui/DragonSkillIcons.js';
import { StoryProgressionManager } from './engine/StoryProgressionManager.js';
import { AstraAwakeningController } from './engine/AstraAwakeningController.js';
import { getStoryBeatDialogue } from './engine/StoryNarrativeScript.js';
import { OceanWhaleGuardian } from './engine/OceanWhaleGuardian.js';
import { EclipseWorldFX } from './engine/EclipseWorldFX.js';
import { FarmLuaAutomationUI } from './ui/FarmLuaAutomationUI.js';
import { LuaGrimoireModal } from './ui/LuaGrimoireModal.js';
import { LuaDragonPuzzleManager } from './engine/LuaDragonPuzzleManager.js';
import { LuaDragonPuzzleUI } from './ui/LuaDragonPuzzleUI.js';
import { MobileEnvironment } from './engine/MobileEnvironment.js';
import { MobileTouchControls } from './engine/MobileTouchControls.js';
import { TouchDragDropManager } from './engine/TouchDragDropManager.js';

function waitForGameFrame() {
  return new Promise((resolve) => {
    requestAnimationFrame(() => requestAnimationFrame(resolve));
  });
}

const LUA_FERRY_PORT = { id: 'ilha_lua', name: 'Ilha Lua', tx: 28, ty: 0, fare: 0 };

class RPGApplication {
  constructor() {
    this.canvas = document.getElementById('game-canvas');
    this.ctx = this.canvas.getContext('2d');
    this.canvasWrapper = document.getElementById('canvas-wrapper');

    // Persistence & Storage Engine (IndexedDB & Google Firebase)
    this.storageManager = new StorageManager();
    this.firebaseClient = new FirebaseClient();
    this.supabaseClient = this.firebaseClient;

    // Subsystems
    this.dayNightSystem = new DayNightSystem();
    this.biomeWeatherController = new BiomeWeatherController({
      onBiomeChange: (biome) => {
        if (biome && biome.id !== 'mar_aberto') {
          this._lastLandIslandId = biome.id;
          if (!this._isOceanMusicActive) {
            musicManager.playIslandTheme(biome.id);
          }
          if (this.mode === 'play') {
            this.showToast?.(`${biome.name} — ${biome.subtitle}`, 3200);
          }
        }
      }
    });
    this.musicManager = musicManager;
    this.indoorSceneManager = new IndoorSceneManager();
    this.featureUnlockManager = new FeatureUnlockManager({
      onUnlock: (_id, meta) => {
        this.featureUnlockManager.applyToHUD(this.mode);
        if (meta?.toast) this.showToast?.(meta.toast, 4800);
      }
    });
    this.liveLuaExecutor = new LiveLuaWorldExecutor();
    this.cromosShop = new CromosShopModal(this);
    this.storyManager = new StoryProgressionManager();
    this.oceanWhaleGuardian = new OceanWhaleGuardian(this);
    this.eclipseWorldFX = new EclipseWorldFX(this);
    this.astraAwakening = new AstraAwakeningController(this);
    this.farmLuaAutomationUI = new FarmLuaAutomationUI(this);
    this.luaGrimoireModal = new LuaGrimoireModal(this);
    if (typeof window !== 'undefined') {
      // Trava total de teclas e atalhos durante a cutscene de despertar/vitória da Astra
      window.addEventListener('keydown', (e) => {
        if (!this.astraAwakening?.isInputLocked?.()) return;
        e.stopImmediatePropagation();
        e.preventDefault();
        if (e.key === 'Enter' || e.key === ' ' || e.code === 'Space') {
          if (this.astraAwakening.phase !== 'hatching') {
            this.dialogueSystem?.advanceDialogue?.();
          }
        }
      }, true);

      window.addEventListener('keydown', (e) => {
        if (this.mode !== 'play') return;
        if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
        if (e.key === 'g' || e.key === 'G') {
          if (this.battleArena?.isActive?.() || this.luaPuzzleManager?.isActive?.()) return;
          if (!this.luaGrimoireModal?.isOpen && this.isAnyModalOpen()) return;
          this.luaGrimoireModal?.toggle();
        }
      });
    }
    this.dialogueSystem = new DialogueAndChatSystem();
    this.inventorySystem = new InventorySystem();
    this.craftingSystem = new CraftingSystem(this.inventorySystem);
    this.dragonManager = new DragonManager();
    this.blocklySystem = new BlocklyLuaSystem();
    if (typeof window !== 'undefined') {
      window.game = this;
      window.gameBlocklySystem = this.blocklySystem;
      window.grantGameReward = (reward) => this.grantReward(reward);
    }
    this._indoorAutoEnterCooldownUntil = performance.now() + 2500;
    this.assetLoader = new AssetLoader();
    this.scratchEngine = new ScratchBlockEngine({ assetLoader: this.assetLoader });
    this.multiplayerClient = new MultiplayerClient();
    if (this.dragonManager) {
      this.multiplayerClient.attachDragonManager(this.dragonManager);
    }
    this.tutorialManager = new TutorialManager(this);
    this.characterCreator = new CharacterCreator({
      onSave: (config, wasOnboarding) => {
        if (wasOnboarding && this.firstTimeOnboarding) {
          this.firstTimeOnboarding.openReview(config);
          return;
        }
        this.handleCustomAvatarSave(config, wasOnboarding);
      },
      getOwnedClothes: () => this.cromosShop?.getOwnedClothes()
    });
    this.firstTimeOnboarding = new FirstTimeOnboarding({
      onNameConfirmed: (chosenName) => {
        const baseConfig = storyHeroAvatar(this.storyManager?.storyHero) || this.player?.customAvatarConfig || DEFAULT_AVATAR_CONFIG;
        this.openCharacterCreator({ ...baseConfig, name: chosenName }, { isOnboarding: true });
      },
      onEditAvatar: (currentConfig) => {
        this.openCharacterCreator({ ...currentConfig }, { isOnboarding: true });
      },
      onPassportConfirmed: (finalConfig) => {
        this.handleCustomAvatarSave(finalConfig, true);
      }
    });

    if (this.scratchEngine) {
      this.scratchEngine.onBlockAdded = () => {
        this.tutorialManager?.onBlockAddedToWorkspace();
      };
    }

    this.tileMap = new TileMap();
    this.isFullLightActive = false;
    this.performanceController = new PerformanceController();
    this.mobileEnv = new MobileEnvironment({
      onOrientationChange: () => {
        this._lastResizeCheck = 0;
        if (this.mobileEnv?.isPortrait) {
          this.mobileControls?.resetJoystick?.();
        }
      },
      onFullscreenChange: () => {
        this._lastResizeCheck = 0;
      }
    });
    if (this.mobileEnv.isMobile) {
      this.performanceController.applyMobileDefaultIfUnset();
    }
    this.touchDragDropManager = new TouchDragDropManager();
    if (this.mobileEnv.isMobile || (navigator.maxTouchPoints || 0) > 0) {
      this.touchDragDropManager.enable();
    }
    this.mobileControls = new MobileTouchControls(this);
    this.ySortPool = []; // Reusable object pool to achieve zero GC allocation in render loop
    this.lastRenderTimestamp = performance.now();
    this.npcManager = new NPCManager(this.tileMap, this.assetLoader);
    this.battleArena = new BattleArenaManager();
    this.krekaBattle = new KrekaWorldBattle(this);
    this.farmingSystem = new FarmingSystem();
    this.footprintSystem = new FootprintSystem();
    this.player = new Player(320, 320);
    this.player.dragonManager = this.dragonManager;
    if (this.dragonManager) {
      this.dragonManager.battleArena = this.battleArena;
      this.dragonManager.krekaBattle = this.krekaBattle;
      this.dragonManager.camera = this.camera;
      this.dragonManager.npcManager = this.npcManager;
      this.dragonManager.farmingSystem = this.farmingSystem;
    }
    this._invisibleBattleLog = [];
    this._recordBattleLog = (msg) => {
      if (!msg) return;
      this._invisibleBattleLog.push({ message: String(msg), timestamp: Date.now() });
      if (this._invisibleBattleLog.length > 200) this._invisibleBattleLog.shift();
    };
    this.battleArena.onToast = (msg) => this._recordBattleLog(msg);
    this.battleArena.onBannerChange = (banner) => {
      const el = document.getElementById('battle-arena-banner');
      const titleEl = document.getElementById('battle-banner-title');
      const subEl = document.getElementById('battle-banner-subtitle');
      if (!el) return;
      if (!banner) {
        el.classList.remove('visible', 'tone-battle', 'tone-victory', 'tone-defeat');
        return;
      }
      if (titleEl) titleEl.textContent = banner.title || '';
      if (subEl) subEl.textContent = banner.subtitle || '';
      el.classList.remove('tone-battle', 'tone-victory', 'tone-defeat');
      el.classList.add('visible', `tone-${banner.tone || 'battle'}`);
    };
    this.battleArena.onBattleStart = () => {
      document.body.classList.add('battle-mode-active');
      document.getElementById('battle-arena-hud')?.classList.add('visible');
      const dockEl = document.getElementById('backpack-modal');
      if (dockEl) {
        dockEl.classList.remove('battle-bag-open');
        this.setInventoryDockState?.('collapsed', false);
      }
      this.updateBattleArenaHUD?.();
      this.updateDragonSkillBar?.();
    };
    this.battleArena.onBattleEnd = ({ result, opponentType, npc, defeatLine }) => {
      if (this.camera) this.camera.zoom = this.getPlatformPlayCameraZoom();
      document.body.classList.remove('battle-mode-active');
      document.getElementById('battle-arena-hud')?.classList.remove('visible');
      document.getElementById('battle-low-hp-vignette')?.classList.remove('active');
      const dockEl = document.getElementById('backpack-modal');
      if (dockEl) {
        dockEl.classList.remove('battle-bag-open');
        this.setInventoryDockState?.('collapsed', false);
      }
      this.updateDragonQuickHUD?.();
      this.updateDragonSkillBar?.();
      this.triggerAutoSave?.();
      if (result === 'victory' && opponentType === 'astra_trial') {
        setTimeout(() => {
          this.astraAwakening?.startVictorySequence?.();
        }, 320);
      } else if ((result === 'defeat' || result === 'flee') && opponentType === 'astra_trial') {
        this.showToast('Astra continua aguardando você no local do Altar da Lua quando estiver pronto(a)!', 4600);
      } else if (result === 'victory' && opponentType === 'npc_hero' && npc && defeatLine) {
        this.dialogueSystem?.addSpeechBubble?.(npc.id, defeatLine, { x: npc.x, y: npc.y });
        this.showToast(`${npc.name}: "${defeatLine}"`, 4500);
      }
    };

    // Sistema de Puzzles Programáveis em Lua (Ice Sliding, Volcanic Boulders & Storm Lightning)
    this.luaPuzzleUI = new LuaDragonPuzzleUI();
    this.luaPuzzleManager = new LuaDragonPuzzleManager(this);
    this.luaPuzzleManager.ui = this.luaPuzzleUI;
    if (this.dragonManager) {
      this.dragonManager.onPlayerHit = (_player, hitRes) => {
        soundFX.playErrorBuzz();
        if (hitRes.clothingState === 'torn') {
          this.showToast('Ai! Sua roupa rasgou com o ataque! Monte um dragão ou passe no Cromos.', 4000);
        } else if (hitRes.clothingState === 'undressed') {
          this.showToast('Você ficou sem roupa! Vá ao Empório do Cromos se vestir antes de falar com os moradores!', 4800);
        }
        this.triggerAutoSave();
      };
      this.dragonManager.onPlayerFaint = () => {
        soundFX.playErrorBuzz();
        const wasInBattle = Boolean(this.battleArena?.isActive?.());
        if (wasInBattle) {
          this.battleArena.fleeBattle(this.player, this.dragonManager);
        }
        this.cromosShop?.loseEquippedClothes(this.player?.customAvatarConfig);
        const respawnOrigin = this.indoorSceneManager?.isIndoor
          ? (this.indoorSceneManager.savedReturnPos || this.player)
          : this.player;
        const island = this.tutorialManager?.getPlayerIsland?.(respawnOrigin);
        const isLuaIsland = island === 'ilha_lua';
        this.indoorSceneManager?.playFadeTransition(() => {
          if (this.indoorSceneManager?.isIndoor) {
            if (this.indoorSceneManager.activeSceneId) {
              this.indoorSceneManager.savedIndoorMaps.set(this.indoorSceneManager.activeSceneId, this.tileMap.toJSON());
            }
            if (this.indoorSceneManager.savedOverworldJSON) {
              this.tileMap.fromJSON(this.indoorSceneManager.savedOverworldJSON);
              this.tileMap.invalidateSpatialCaches();
            }
            this.indoorSceneManager.isIndoor = false;
            this.indoorSceneManager.activeSceneId = null;
            this.indoorSceneManager.activeSceneMeta = null;
            this.indoorSceneManager.savedOverworldJSON = null;
            this.syncPlayerHousing?.();
            this.updateHouseExpansionHUD?.();
            this.updateInventoryUI?.();
          }
          if (isLuaIsland) {
            this.spawnPlayerAtLuaDock();
          } else {
            const nearestDock = this.tutorialManager?.findNearestEntityOrTile?.('npc_alligator_ferryman', respawnOrigin, false, island);
            const sp = nearestDock
              ? { x: nearestDock.x - 32, y: nearestDock.y + 32 }
              : (this.tileMap?.spawnPoint || { x: 1280, y: -192 });
            this.player.x = sp.x;
            this.player.y = sp.y;
          }
          this.player.isFainting = false;
          this._indoorAutoEnterCooldownUntil = performance.now() + 2500;
          this.camera.follow(this.player.x + 32, this.player.y + 32, 1.0);
          this.triggerAutoSave();
        }, {
          message: 'Você desmaiou! Retornando a um local seguro da ilha...',
          holdSeconds: 0.75,
          onComplete: () => {
            this.showToast('Você acordou em segurança! Passe no Empório do Cromos para trocar de roupa.', 4500);
          }
        });
      };
    }
    this.tallGrassSystem = new TallGrassSystem(this.tileMap);
    this.tileMap.tallGrassSystem = this.tallGrassSystem;
    this.player.tallGrassSystem = this.tallGrassSystem;
    this.cloudShadowsOverlay = new CloudShadowsOverlay();
    this.chestOpeningFX = new ChestOpeningFX();
    this.vfxSettingsController = new VFXSettingsController(this);
    this.camera = new Camera();
    this.minimap = new Minimap(this.tileMap, this.assetLoader, this.player, this.camera);
    this.rewardBubbleSystem = new RewardBubbleSystem({
      getPlayer: () => this.player,
      getCamera: () => this.camera,
      getCanvas: () => this.canvas,
      getInventorySystem: () => this.inventorySystem,
      getItemVisual: (item) => this.getInventoryItemVisual(item),
      getConfirmedBalances: () => ({
        xp: this.blocklySystem?.playerXP !== undefined ? this.blocklySystem.playerXP : 0,
        gold: this.blocklySystem?.playerGold !== undefined ? this.blocklySystem.playerGold : 0
      }),
      onDisplayUpdate: () => this.updateGlobalWalletPills()
    });

    // Sequential Master NPC progression filters
    this.tileMap.isNpcVisible = (npcId) => this.isNpcUnlocked(npcId);
    this.minimap.isNpcVisible = (npcId) => this.isNpcUnlocked(npcId);
    this.minimap.isUnlocked = () => Boolean(this.storyManager?.mapReceived);

    this.editorController = new EditorController(
      this.tileMap,
      this.assetLoader,
      this.camera,
      () => {
        if (this.npcManager) {
          this.npcManager.syncFromTileMap(this.tileMap);
        }
        this.triggerAutoSave();
      },
      this.player
    );

    // Mode: 'play' or 'edit'
    this.mode = 'play';

    // Play Mode Interactive Object Placement & Moving System (Animal Island Sandbox)
    this.playModeInteraction = {
      activeMode: null, // 'move_object' | 'place_inventory' | null
      heldObject: null, // { originTx, originTy, layerName, cellData, tileMeta }
      placingItem: null, // { inventoryItem, tileId, tileMeta }
      hoverTx: null,
      hoverTy: null,
      offsetX: 0,
      offsetY: 0,
      worldX: 0,
      worldY: 0,
      startScreenX: 0,
      startScreenY: 0,
      hasDragged: false,
      isValidPlacement: false,
      isDragging: false,
      maxInteractionDistancePx: 192 // ~3 tiles de alcance
    };
    this.remoteLockedObjects = new Map(); // key: `${tx},${ty}` -> { playerId, timestamp }

    // Active NPC dialogue tracking & camera zoom
    this.activeDialogueNPC = null;
    this.isOnboardingRevealLocked = false;
    this.dialogueSystem.setCameraRef?.(this.camera);
    this.dialogueSystem.onDialogueOpen = (npc) => {
      const npcId = npc?.id || '';
      // Fase 3 & 4: Se estiver sem roupa e falar com Cromos, abre direto o Empório para se vestir!
      if (this.player?.clothingState === 'undressed' && npcId === 'npc_chameleon_magician') {
        this.cromosShop?.open('outfits');
        return;
      }

      // Fase 5: Side Quests dos 8 Heróis Secundários (entregues dentro do diálogo Animal Crossing!)
      if (String(npcId).startsWith('char_')) {
        const npcX = npc?.entityRef?.x ?? npc?.x ?? npc?.worldX ?? this.player?.x ?? 0;
        const npcY = npc?.entityRef?.y ?? npc?.y ?? npc?.worldY ?? this.player?.y ?? 0;
        this.claimHeroSideQuest(npcId, { x: npcX + 32, y: npcY - 8 });
      }

      // Kit Inicial de Sementes da Flora dos Brotos para a Horta da Ilha Lua!
      if (npcId === 'npc_rabbit_farmer' && this.farmingSystem && !this.farmingSystem.hasClaimedStarterSeeds) {
      this.farmingSystem.hasClaimedStarterSeeds = true;
      const starterSeeds = [
        { id: 'seed_wheat_packet', count: 2 },
        { id: 'seed_berry_bush', count: 2 },
        { id: 'pumpkin_seed', count: 1 }
      ];
      for (const st of starterSeeds) {
        const meta = FARM_SEEDS[st.id];
        if (meta) {
          this.inventorySystem?.addItem(meta.id, st.count, {
            name: meta.name,
            category: 'nature',
            iconKey: 'seed',
            desc: meta.desc
          });
        }
      }
      soundFX.playSuccess?.();
      this.showToast('Flora dos Brotos presenteou você com sementes para a Horta da Ilha Lua! Plante nos canteiros e regue com skill de água.', 5200);
      this.triggerAutoSave?.();
    }

    this.player.isDialogueActive = true;
      this.player.resetKeys();
      this.activeDialogueNPC = npc;

      // Recolhe o inventário caso esteja expandido para nunca haver sobreposição com falas
      const dockEl = document.getElementById('backpack-modal');
      if (dockEl && (dockEl.dataset.dockState === 'expanded' || dockEl.classList.contains('state-expanded'))) {
        this.setInventoryDockState?.('compact', false);
      }

      if (npc?.entityRef) {
        npc.entityRef.state = 'talking';
        npc.entityRef.direction = this.npcManager?.getDirectionTowards?.(npc.entityRef.x, npc.entityRef.y, this.player.x, this.player.y) || npc.entityRef.direction;
        npc.entityRef.targetX = npc.entityRef.x;
        npc.entityRef.targetY = npc.entityRef.y;
      } else if (npc?.id) {
        this.npcManager?.startDialogue(npc.id, this.player.x, this.player.y);
      }
      this.dialogueSystem.setCameraRef?.(this.camera);
      this.tutorialManager?.onNPCDialogueOpened(npc?.id);
    };
    this.dialogueSystem.onDialogueClose = () => {
      if (this.activeDialogueNPC?.entityRef) {
        this.activeDialogueNPC.entityRef.state = 'idle';
        this.activeDialogueNPC.entityRef.talkingMouth = null;
        this.activeDialogueNPC.entityRef.isMouthOpen = false;
        this.activeDialogueNPC.entityRef.pauseAfterDialogueTimer = 2.0;
        this.activeDialogueNPC.entityRef.stateTimer = 2.5 + Math.random() * 3.0;
      } else if (this.activeDialogueNPC?.id) {
        this.npcManager?.endDialogue(this.activeDialogueNPC.id);
      }
      this.player.isDialogueActive = false;
      this.activeDialogueNPC = null;
    };

    // FPS Counter
    this.lastTime = performance.now();
    this.frameCount = 0;
    this.fpsTimer = 0;

    // Auto-save debouncing & persistence
    this.STORAGE_KEY = 'kidslean_rpg_world_map_v3';
    this.saveTimeout = null;
    this.isGameLoaded = false;
  }

  async init() {
    let forceHideTimer = null;
    const hideLoader = () => {
      clearTimeout(forceHideTimer);
      const loadingScreen = document.getElementById('loading-screen');
      if (loadingScreen) loadingScreen.style.display = 'none';
      // Inicia a trilha da ilha somente após a tela de carregamento desaparecer
      this.musicManager?.playIslandTheme(this.musicManager.currentIslandId || 'ilha_lua', 650);
    };

    const updateLoadingProgress = (pct, statusText = null) => {
      const clamped = Math.max(0, Math.min(100, Math.round(pct)));
      const fill = document.getElementById('progress-fill');
      const text = document.getElementById('progress-text');
      const status = document.getElementById('loading-status-text');
      if (fill) fill.style.width = `${clamped}%`;
      if (text) text.innerText = `${clamped}%`;
      if (status && statusText) status.innerText = statusText;
    };

    // Failsafe generoso apenas para timeout extremo de rede (45s)
    forceHideTimer = setTimeout(hideLoader, 45000);
    updateLoadingProgress(5, 'Conectando à Ilha Lua...');

    try {
      const safeCall = (fn, name) => {
        try {
          if (typeof fn === 'function') fn.call(this);
        } catch (e) {
          console.warn(`[Init] Non-fatal issue in ${name}:`, e);
        }
      };

      safeCall(this.setupWindowResize, 'setupWindowResize');
      safeCall(this.setupDrawerResizing, 'setupDrawerResizing');
      safeCall(this.setupColliderPanel, 'setupColliderPanel');
      safeCall(this.setupPlayCameraZoomPanel, 'setupPlayCameraZoomPanel');
      safeCall(this.setupVFXSettingsModal, 'setupVFXSettingsModal');
      safeCall(this.setupWaterSettingsModal, 'setupWaterSettingsModal');
      safeCall(this.setupTileInspector, 'setupTileInspector');
      safeCall(this.setupLayerManager, 'setupLayerManager');
      safeCall(this.setupChatSystem, 'setupChatSystem');
      safeCall(this.setupAuthUI, 'setupAuthUI');
      safeCall(this.setupHeroSelectionUI, 'setupHeroSelectionUI');
      safeCall(this.setupBackpackUI, 'setupBackpackUI');
      safeCall(this.setupCraftingUI, 'setupCraftingUI');
      safeCall(this.setupCodingStudioUI, 'setupCodingStudioUI');
      safeCall(this.setupQuickMountButton, 'setupQuickMountButton');
      safeCall(this.setupDragonBattleUI, 'setupDragonBattleUI');
      safeCall(this.setupNetworkDisconnectionMonitor, 'setupNetworkDisconnectionMonitor');
      safeCall(this.setupTimeWidget, 'setupTimeWidget');
      safeCall(this.bindDOMEvents, 'bindDOMEvents');

      // Ativa proteções de segurança
      try { securityManager.init(); } catch (e) { console.warn('SecurityManager init:', e); }

      // Initialize Storage & Firebase in parallel (bounded by timeout so Firestore/IndexedDB stalls never freeze boot)
      const withBootTimeout = (promise, ms, label) => Promise.race([
        promise,
        new Promise((resolve) => setTimeout(() => {
          console.warn(`[Init] ${label} excedeu ${ms}ms — continuando inicialização.`);
          resolve(null);
        }, ms))
      ]);
      await Promise.allSettled([
        withBootTimeout(this.storageManager.init().catch(e => console.warn('StorageManager error:', e)), 5000, 'StorageManager.init'),
        withBootTimeout(this.supabaseClient.init().catch(e => console.warn('SupabaseClient error:', e)), 6000, 'FirebaseClient.init')
      ]);

      if (this.multiplayerClient) {
        this.multiplayerClient.attachSupabase(this.supabaseClient);
        this.multiplayerClient.onMapUpdated = (payload) => {
          const mapObj = payload?.map || payload?.mapData || payload;
          if (mapObj && mapObj.layers) {
            console.log('[Multiplayer] Recebido mapa atualizado em tempo real por:', payload?.updatedBy);
            this.tileMap.fromJSON(mapObj);
            this.minimap.tileMap = this.tileMap;
            this.editorController.tileMap = this.tileMap;
            if (this.npcManager) {
              this.npcManager.syncFromTileMap(this.tileMap);
            }
            // Persiste alterações de mapa APENAS no mundo do Host (convidados aplicam apenas em memória)
            if (!this.firebaseClient?.isVisitingFriendIsland) {
              this.storageManager.loadGame().then(saved => {
                if (saved) {
                  saved.map = mapObj;
                  saved.savedAt = payload?.timestamp || Date.now();
                  this.storageManager.saveGame(saved);
                }
              }).catch(e => console.warn('Falha ao armazenar atualização de mapa recebida:', e));
              if (payload?.persistOnHost && typeof this.triggerAutoSave === 'function') {
                this.triggerAutoSave();
              }
            }
            this.showToast(`Mapa atualizado online por ${payload?.updatedBy || 'outro jogador'}!`, 4000);
          }
        };

        this.multiplayerClient.onCustomEvent = (evt) => {
          if (!evt) return;
          if (!this.remoteLockedObjects) this.remoteLockedObjects = new Map();
          if (evt.type === 'object_lock' && evt.tx !== undefined && evt.ty !== undefined) {
            const key = `${evt.tx},${evt.ty}`;
            this.remoteLockedObjects.set(key, {
              playerId: evt.playerId || 'remote_player',
              timestamp: Date.now()
            });
          } else if (evt.type === 'object_unlock' && evt.tx !== undefined && evt.ty !== undefined) {
            const key = `${evt.tx},${evt.ty}`;
            this.remoteLockedObjects.delete(key);
          }
        };

        this.multiplayerClient.onPlayerDisconnect = (disconnectedPlayerId) => {
          if (!this.remoteLockedObjects || !disconnectedPlayerId) return;
          for (const [k, entry] of this.remoteLockedObjects.entries()) {
            if (entry.playerId === disconnectedPlayerId) {
              this.remoteLockedObjects.delete(k);
            }
          }
        };

        this.setupP2PFriendCodeUI();
      }

      // Ilha Oficial entregue estaticamente via Vercel CDN (src/data/defaultWorldMap.json) — zero leituras no Firestore.

      const assetNames = new Map([
        ...LUA_LESSONS.map(lesson => [lesson.unlockedAssetId, lesson.unlockedAssetName]),
        ...this.craftingSystem.getRecipes().map(recipe => [recipe.assetId, recipe.name])
      ]);
      await this.assetLoader.loadIslandAssets(assetNames).catch(e => console.warn('AssetLoader Island Art:', e));

      await this.assetLoader.syncWithStorage(this.storageManager).catch(e => console.warn('AssetLoader sync:', e));

      updateLoadingProgress(12, 'Carregando sprites e cenários...');

      await this.assetLoader.loadAll((progress) => {
        const pct = 12 + Math.round(progress * 68);
        updateLoadingProgress(pct, 'Carregando sprites e cenários...');
      }).catch(e => console.warn('AssetLoader loadAll:', e));

      updateLoadingProgress(82, 'Carregando mundo…');
    } catch (err) {
      console.error('Error during init/asset preloading:', err);
    }

    // Load saved map & game state from IndexedDB + Servidor Dedicado antes de exibir o canvas
    await this.loadGameFromStorage().catch(e => console.warn('loadGameFromStorage error:', e));

    updateLoadingProgress(94, 'Renderizando a Ilha Lua...');

    // Ativa e sincroniza imediatamente as inteligências autônomas dos NPCs e Heróis no mundo vivo
    if (this.npcManager) {
      this.npcManager.syncFromTileMap(this.tileMap);
    }

    // Exibe a tela de login / criação de conta como primeira coisa se não autenticado
    const authModal = document.getElementById('auth-modal');
    const isAuthenticated = Boolean(this.supabaseClient?.user && !this.supabaseClient.user.isGuest);
    if (authModal && !isAuthenticated) {
      authModal.style.display = 'flex';
      this.tutorialManager?.hideTutorial?.();
    }
    this.mobileEnv?.updateLayoutState?.();

    // Sync player collider and position with loaded data
    this.player.syncCollider(this.assetLoader);
    if ((!this._hasRestoredPlayerPosition || !Number.isFinite(this.player.x) || !Number.isFinite(this.player.y)) && this.tileMap.spawnPoint) {
      this.player.setSpawn(this.tileMap.spawnPoint.x, this.tileMap.spawnPoint.y);
    }
    if (this.camera) {
      this.camera.zoom = this.getPlatformPlayCameraZoom();
    }
    this.camera.follow(this.player.x + 32, this.player.y + 32, 1.0);

    // Populate the asset drawer
    this.populateAssetDrawer();

    // Sincroniza visibilidade de controles admin e modo
    this.updateAdminAndModeUI();

    // Periodic background auto-save (every 60 seconds — local IndexedDB only, zero Firestore writes)
    setInterval(() => this.saveGameToStorage(false), 60000);

    // Auto-save locally on page unload/close/hide (Firestore sync is manual via header Save button)
    const flushOnLeave = () => {
      this.saveGameToStorage(false);
    };
    window.addEventListener('beforeunload', flushOnLeave);
    window.addEventListener('pagehide', flushOnLeave);
    
    // Tab visibility & focus handling: Previne teletransporte e acúmulo de física quando a aba fica em segundo plano
    const handleTabResume = () => {
      this.lastTime = performance.now();
      if (this.player) {
        this.player.resetKeys();
        this.player.vx = 0;
        this.player.vy = 0;
      }
    };

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        this.saveGameToStorage(false);
      } else {
        handleTabResume();
      }
    });

    window.addEventListener('focus', handleTabResume);
    window.addEventListener('blur', () => {
      if (this.player) this.player.resetKeys();
    });

    // Start game loop and wait for first real map frame before hiding loader
    this.lastTime = performance.now();
    requestAnimationFrame((t) => this.gameLoop(t));

    // Aguarda 2 frames de animação para garantir que o 1º frame real do TileMap foi desenhado no canvas
    await waitForGameFrame();

    updateLoadingProgress(100, 'Ilha pronta!');

    // Se já estiver autenticado na abertura, verifica se deve exibir o onboarding de 1ª vez ou o tutorial
    if (isAuthenticated) {
      this.checkAndRunOnboardingOrTutorial(false);
    }

    const loadingScreen = document.getElementById('loading-screen');
    if (loadingScreen && loadingScreen.style.display !== 'none') {
      clearTimeout(forceHideTimer);
      if (typeof window.pageTransition === 'function') {
        try {
          await window.pageTransition(hideLoader);
        } catch {
          hideLoader();
        }
      } else {
        hideLoader();
      }
    }
  }

  setupWindowResize() {
    const resize = () => {
      if (!this.canvasWrapper || !this.canvas) return;
      const rect = this.canvasWrapper.getBoundingClientRect();
      const w = Math.round(rect.width);
      const h = Math.round(rect.height);
      if (w > 0 && h > 0) {
        if (this.canvas.width !== w || this.canvas.height !== h) {
          this.canvas.width = w;
          this.canvas.height = h;
          this.camera.resize(w, h);
        }
      }
    };

    window.addEventListener('resize', resize, { passive: true });
    window.addEventListener('orientationchange', resize, { passive: true });

    if (typeof ResizeObserver !== 'undefined' && this.canvasWrapper) {
      const ro = new ResizeObserver(() => resize());
      ro.observe(this.canvasWrapper);
    }

    this.updateCanvasDimensions = resize;
    resize();
    // Second tick resize to catch layout completion
    setTimeout(resize, 60);
    setTimeout(resize, 300);
  }

  // Mouse and touch adjustable drawer on the left edge / corner + Expand Toggle
  setupDrawerResizing() {
    const resizer = document.getElementById('drawer-resizer');
    const drawer = document.getElementById('asset-drawer');
    const btnExpand = document.getElementById('btn-expand-drawer');
    if (!resizer || !drawer) return;

    let isResizing = false;
    let savedWidth = 360;

    const startResize = (clientX) => {
      isResizing = true;
      resizer.classList.add('dragging');
      document.body.style.cursor = 'ew-resize';
      document.body.style.userSelect = 'none';
    };

    const doResize = (clientX) => {
      if (!isResizing) return;
      const newWidth = Math.max(280, Math.min(window.innerWidth * 0.85, window.innerWidth - clientX));
      drawer.style.width = `${newWidth}px`;
      if (this.updateCanvasDimensions) {
        this.updateCanvasDimensions();
      }
    };

    const stopResize = () => {
      if (isResizing) {
        isResizing = false;
        resizer.classList.remove('dragging');
        document.body.style.cursor = '';
        document.body.style.userSelect = '';
        if (this.updateCanvasDimensions) {
          this.updateCanvasDimensions();
        }
      }
    };

    resizer.addEventListener('mousedown', (e) => {
      startResize(e.clientX);
      e.preventDefault();
    });

    window.addEventListener('mousemove', (e) => doResize(e.clientX));
    window.addEventListener('mouseup', stopResize);

    // Touch events for touchpads / touchscreens
    resizer.addEventListener('touchstart', (e) => {
      if (e.touches && e.touches[0]) {
        startResize(e.touches[0].clientX);
        e.preventDefault();
      }
    }, { passive: false });

    window.addEventListener('touchmove', (e) => {
      if (isResizing && e.touches && e.touches[0]) {
        doResize(e.touches[0].clientX);
      }
    });
    window.addEventListener('touchend', stopResize);

    // Double-click on resizer handle or click on expand button toggles wide mode
    const toggleExpand = () => {
      const currentWidth = parseInt(drawer.style.width, 10) || drawer.offsetWidth || 360;
      if (currentWidth < 520) {
        savedWidth = currentWidth;
        const targetWidth = Math.min(750, Math.max(540, Math.round(window.innerWidth * 0.55)));
        drawer.style.width = `${targetWidth}px`;
      } else {
        drawer.style.width = `${savedWidth || 360}px`;
      }
      if (this.updateCanvasDimensions) {
        this.updateCanvasDimensions();
      }
    };

    resizer.addEventListener('dblclick', toggleExpand);
    btnExpand?.addEventListener('click', toggleExpand);
  }

  setupLayerManager() {
    const toggleBtn = document.getElementById('btn-toggle-layer-manager');
    const managerPanel = document.getElementById('layer-manager-panel');
    const listEl = document.getElementById('layer-manager-list');

    if (toggleBtn && managerPanel) {
      toggleBtn.addEventListener('click', () => {
        const isHidden = managerPanel.style.display === 'none';
        managerPanel.style.display = isHidden ? 'flex' : 'none';
        toggleBtn.classList.toggle('active', isHidden);
        if (isHidden) {
          this.renderLayerManagerList();
        }
      });
    }

    this.renderLayerManagerList = () => {
      if (!listEl) return;
      listEl.innerHTML = '';

      const defs = this.tileMap.layerDefinitions || {
        colliders: { id: 'colliders', label: 'Colisores', color: '#ef4444', desc: 'Barreiras / Paredes Invisíveis' },
        overhead: { id: 'overhead', label: 'Topo / Cobertura', color: '#8b5cf6', desc: 'Copa das Árvores / Telhados' },
        characters: { id: 'characters', label: 'Personagens', color: '#ec4899', desc: 'Herói / NPCs' },
        solid: { id: 'solid', label: 'Sólido', color: '#f59e0b', desc: 'Estruturas' },
        decor: { id: 'decor', label: 'Decoração', color: '#10b981', desc: 'Flora / Caminhos' },
        ground: { id: 'ground', label: 'Chão', color: '#3b82f6', desc: 'Água / Base' }
      };

      // Display from top to bottom (highest render index first)
      const displayOrder = [...this.tileMap.layerOrder].reverse();

      displayOrder.forEach((layerId, displayIdx) => {
        const actualIdx = this.tileMap.layerOrder.indexOf(layerId);
        const def = defs[layerId] || { label: layerId, color: '#94a3b8', desc: '' };
        const isTop = (actualIdx === this.tileMap.layerOrder.length - 1);
        const isBottom = (actualIdx === 0);

        const item = document.createElement('div');
        item.className = 'layer-order-item';
        item.innerHTML = `
          <div class="layer-order-left">
            <span class="layer-order-badge" style="background: ${def.color}20; color: ${def.color}; border: 1px solid ${def.color}50;">
              ${def.label}
            </span>
            <span class="layer-order-desc">${def.desc}</span>
          </div>
          <div class="layer-order-buttons">
            <button class="layer-move-btn btn-layer-up" title="Mover camada para cima (Ficar por cima)" ${isTop ? 'disabled' : ''}>▲</button>
            <button class="layer-move-btn btn-layer-down" title="Mover camada para baixo (Ficar por baixo)" ${isBottom ? 'disabled' : ''}>▼</button>
          </div>
        `;

        item.querySelector('.btn-layer-up')?.addEventListener('click', () => {
          if (this.tileMap.moveLayer(layerId, 'up')) {
            this.triggerAutoSave();
            this.renderLayerManagerList();
            this.showToast(`Camada "${def.label}" movida para cima na hierarquia visual!`);
            // Refresh inspector if open
            if (this.editorController.selectedGridCell) {
              const { x, y } = this.editorController.selectedGridCell;
              this.editorController.inspectTileAt(x, y);
            }
          }
        });

        item.querySelector('.btn-layer-down')?.addEventListener('click', () => {
          if (this.tileMap.moveLayer(layerId, 'down')) {
            this.triggerAutoSave();
            this.renderLayerManagerList();
            this.showToast(`Camada "${def.label}" movida para baixo na hierarquia visual!`);
            // Refresh inspector if open
            if (this.editorController.selectedGridCell) {
              const { x, y } = this.editorController.selectedGridCell;
              this.editorController.inspectTileAt(x, y);
            }
          }
        });

        listEl.appendChild(item);
      });
    };
  }

  setupTileInspector() {
    const inspectorPanel = document.getElementById('tile-inspector-panel');
    const titleEl = document.getElementById('inspector-coords-title');
    const listEl = document.getElementById('inspector-layers-list');
    const closeBtn = document.getElementById('btn-close-inspector');

    if (closeBtn && inspectorPanel) {
      closeBtn.addEventListener('click', () => {
        inspectorPanel.classList.remove('active');
        this.editorController.selectedGridCell = null;
      });
    }

    window.addEventListener('map-cell-inspected', (e) => {
      const { x, y, layers } = e.detail;
      if (!inspectorPanel || !listEl) return;

      inspectorPanel.classList.add('active');
      if (titleEl) {
        titleEl.innerText = `Célula [X: ${x}, Y: ${y}]`;
      }

      listEl.innerHTML = '';

      const defs = this.tileMap.layerDefinitions || {
        colliders: { id: 'colliders', label: 'Camada 6 (Colisores)', color: '#ef4444', desc: 'Barreiras e Paredes Invisíveis' },
        overhead: { id: 'overhead', label: 'Camada 5 (Topo)', color: '#8b5cf6', desc: 'Copa das Árvores / Telhados' },
        characters: { id: 'characters', label: 'Camada 4 (Personagens)', color: '#ec4899', desc: 'Herói / NPCs' },
        solid: { id: 'solid', label: 'Camada 3 (Sólido)', color: '#f59e0b', desc: 'Estruturas / Objetos' },
        decor: { id: 'decor', label: 'Camada 2 (Decoração)', color: '#10b981', desc: 'Flora / Caminhos' },
        ground: { id: 'ground', label: 'Camada 1 (Chão)', color: '#3b82f6', desc: 'Água / Terreno Base' }
      };

      // Top to bottom inspection matching visual hierarchy
      const baseOrder = this.tileMap.layerOrder || ['ground', 'decor', 'solid', 'characters', 'overhead', 'colliders'];
      const displayLayers = [...baseOrder].reverse();

      displayLayers.forEach((key) => {
        const def = defs[key] || { label: key, color: '#94a3b8', desc: '' };
        const label = def.label;
        const color = def.color;
        const defaultName = def.desc || 'Vazio';

        const item = document.createElement('div');
        item.className = 'inspector-layer-item';
        item.dataset.layer = key;

        const data = layers[key];
        const hasTile = !!data;
        const meta = data?.meta;

        if (hasTile) {
          item.draggable = true;
          item.style.cursor = 'var(--animal-cursor-grab, grab)';
          item.title = 'Arraste para outra camada para mover ou inverter objetos';
        }

        let previewHtml = '';
        if (hasTile && meta) {
          const imgSrc = meta.isAnimated && meta.frames ? meta.frames[0] : meta.src;
          previewHtml = `<div class="layer-item-preview"><img src="${imgSrc}" alt="${meta.name}"></div>`;
        } else {
          previewHtml = `<div class="layer-item-preview empty"><span>∅</span></div>`;
        }

        const tileName = hasTile ? (meta?.name || data.tileId) : 'Vazio (Nenhum tile)';
        const rot = data?.rotation || 0;
        const details = hasTile 
          ? `${meta?.category || 'Geral'} • ${meta?.gridW || 1}x${meta?.gridH || 1}${rot ? ` • ${rot}°` : ''}${meta?.collider?.enabled ? ' • [COL]' : ''}`
          : defaultName;

        const isDragon = hasTile && (data.tileId?.startsWith('dragon_') || meta?.isDragon || data.level !== undefined);
        const dragonLevel = data?.level || 1;
        const dragonLevelHtml = isDragon ? `
          <div class="inspector-dragon-level-box">
            <label>
              <svg class="ui-icon gold" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width: 14px; height: 14px;"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon></svg>
              Nível:
            </label>
            <div style="display: flex; gap: 6px; align-items: center;">
              <input type="number" class="inspector-dragon-lvl-input" value="${dragonLevel}" min="1" max="100" data-x="${x}" data-y="${y}" data-layer="${key}" />
              <button type="button" class="inspector-lvl-save-btn" data-x="${x}" data-y="${y}" data-layer="${key}">Salvar</button>
            </div>
          </div>
        ` : '';

        item.innerHTML = `
          <div class="layer-item-header">
            <div style="display:flex;align-items:center;gap:6px;">
              ${hasTile ? `
                <span class="layer-drag-handle" title="Arraste para mover ou inverter camada" style="display:inline-flex;align-items:center;color:#8a7b66;opacity:0.85;">
                  <svg class="ui-icon" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                    <circle cx="9" cy="6" r="1.2"></circle><circle cx="15" cy="6" r="1.2"></circle>
                    <circle cx="9" cy="12" r="1.2"></circle><circle cx="15" cy="12" r="1.2"></circle>
                    <circle cx="9" cy="18" r="1.2"></circle><circle cx="15" cy="18" r="1.2"></circle>
                  </svg>
                </span>
              ` : ''}
              <span class="layer-item-badge" style="background: ${color}20; color: ${color}; border-color: ${color}50;">${label}</span>
            </div>
            <div class="layer-item-actions">
              ${hasTile ? `
                <button class="layer-action-btn rotate-layer-btn" title="Girar este tile (+90°)" data-x="${x}" data-y="${y}" data-layer="${key}" data-tile="${data.tileId}">
                  <svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.57-8.38l5.67-5.67"></path>
                  </svg>
                </button>
                <button class="layer-action-btn select-btn" title="Selecionar este asset para pintar" data-tile="${data.tileId}" data-layer="${key}" data-rot="${rot}">
                  <svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M9.06 11.9l8.07-8.06a2.85 2.85 0 1 1 4.03 4.03l-8.06 8.08"></path>
                    <path d="M7.07 14.94c-1.66 0-3 1.34-3 3 0 1.5 1.5 2.06 2.5 3.06.4.4.9.6 1.43.6 1.7 0 3.07-1.37 3.07-3.06v-1.6"></path>
                  </svg>
                </button>
                <button class="layer-action-btn delete-btn" title="Apagar apenas este tile desta camada" data-x="${x}" data-y="${y}" data-layer="${key}">
                  <svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <polyline points="3 6 5 6 21 6"></polyline>
                    <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                  </svg>
                </button>
              ` : `
                <button class="layer-action-btn place-btn" title="Mudar camada ativa para ${key}" data-layer="${key}">
                  <svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <line x1="12" y1="5" x2="12" y2="19"></line>
                    <line x1="5" y1="12" x2="19" y2="12"></line>
                  </svg>
                </button>
              `}
            </div>
          </div>
          <div class="layer-item-body ${hasTile ? 'has-content' : 'empty'}">
            ${previewHtml}
            <div class="layer-item-info">
              <div class="layer-item-title">${tileName}</div>
              <div class="layer-item-sub">${details}</div>
              ${dragonLevelHtml}
            </div>
          </div>
        `;

        // Bind dragon level save button
        const lvlSaveBtn = item.querySelector('.inspector-lvl-save-btn');
        const lvlInput = item.querySelector('.inspector-dragon-lvl-input');
        if (lvlSaveBtn && lvlInput) {
          const saveLevel = () => {
            const newLvl = Math.max(1, Math.min(100, parseInt(lvlInput.value, 10) || 1));
            lvlInput.value = newLvl;
            const targetCell = this.tileMap.layers[key]?.get(this.tileMap.getKey(x, y));
            if (targetCell) {
              targetCell.level = newLvl;
              soundFX?.playPop(1.2);
              this.triggerAutoSave();
              this.showToast(`Nível do dragão atualizado para Nv. ${newLvl}!`);
            }
          };
          lvlSaveBtn.addEventListener('click', saveLevel);
          lvlInput.addEventListener('change', saveLevel);
          lvlInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') saveLevel();
          });
        }

        // Drag & Drop between cell layers (swap if target occupied, move if empty)
        if (hasTile) {
          item.addEventListener('dragstart', (e) => {
            if (e.target && e.target.closest && e.target.closest('button, input')) {
              e.preventDefault();
              return;
            }
            e.dataTransfer.effectAllowed = 'move';
            e.dataTransfer.setData('text/plain', key);
            item.classList.add('dragging');
            item.style.opacity = '0.55';
          });
          item.addEventListener('dragend', () => {
            item.classList.remove('dragging');
            item.style.opacity = '';
            listEl.querySelectorAll('.inspector-layer-item').forEach((el) => {
              el.classList.remove('drag-over');
              el.style.outline = '';
              el.style.background = '';
            });
          });
        }

        item.addEventListener('dragover', (e) => {
          e.preventDefault();
          item.classList.add('drag-over');
          item.style.outline = '2px dashed #19c8b9';
          item.style.background = '#e6f9f6';
        });

        item.addEventListener('dragleave', () => {
          item.classList.remove('drag-over');
          item.style.outline = '';
          item.style.background = '';
        });

        item.addEventListener('drop', (e) => {
          e.preventDefault();
          item.classList.remove('drag-over');
          item.style.outline = '';
          item.style.background = '';

          const droppedDrawerTile = this._draggingDrawerTileId
            || e.dataTransfer.getData('application/x-drawer-tile')
            || (e.dataTransfer.getData('text/plain')?.startsWith('drawer:') ? e.dataTransfer.getData('text/plain').slice(7) : '');
          if (droppedDrawerTile) {
            this._draggingDrawerTileId = null;
            const tileMeta = this.assetLoader.getTileMetadata(droppedDrawerTile);
            if (tileMeta) {
              this.editorController.recordState();
              if ((tileMeta.gridW && tileMeta.gridW > 1) || (tileMeta.gridH && tileMeta.gridH > 1)) {
                this.tileMap.placeMultiTile(key, x, y, tileMeta, 0);
              } else {
                this.tileMap.setTile(key, x, y, tileMeta.id, true, x, y, 0);
              }
              soundFX?.playPop(1.15);
              this.triggerAutoSave();
              this.editorController.inspectTileAt(x, y);
              const toLabel = defs[key]?.label || key;
              this.showToast(`"${tileMeta.name}" colocado na camada ${toLabel}!`);
            }
            return;
          }

          const fromLayer = e.dataTransfer.getData('text/plain');
          const toLayer = key;
          if (!fromLayer || fromLayer === toLayer) return;

          this.editorController.recordState();
          const result = this.tileMap.swapTileLayers(x, y, fromLayer, toLayer, this.assetLoader);
          if (result.success) {
            soundFX?.playPop(result.swapped ? 1.15 : 1.0);
            this.triggerAutoSave();
            this.editorController.inspectTileAt(x, y);
            const fromLabel = defs[fromLayer]?.label || fromLayer;
            const toLabel = defs[toLayer]?.label || toLayer;
            if (result.swapped) {
              this.showToast(`Camadas invertidas: ${fromLabel} ↔ ${toLabel}!`);
            } else {
              this.showToast(`Asset movido para ${toLabel}!`);
            }
          }
        });

        const rotateBtn = item.querySelector('.rotate-layer-btn');
        if (rotateBtn) {
          rotateBtn.addEventListener('click', () => {
            const targetLayer = rotateBtn.dataset.layer;
            const tx = parseInt(rotateBtn.dataset.x, 10);
            const ty = parseInt(rotateBtn.dataset.y, 10);
            const cell = this.tileMap.getTile(targetLayer, tx, ty);
            if (cell) {
              const currentRot = cell.rotation || 0;
              const nextRot = (currentRot + 90) % 360;
              this.editorController.recordState();
              
              const rootX = (cell.rootX !== undefined) ? cell.rootX : tx;
              const rootY = (cell.rootY !== undefined) ? cell.rootY : ty;
              const tileMeta = this.assetLoader.getTileMetadata(cell.tileId);

              // If multi-tile, delete old footprint and re-place rotated
              if (tileMeta && ((tileMeta.gridW && tileMeta.gridW > 1) || (tileMeta.gridH && tileMeta.gridH > 1))) {
                this.tileMap.deleteTile(rootX, rootY, targetLayer, this.assetLoader);
                this.tileMap.placeMultiTile(targetLayer, rootX, rootY, tileMeta, nextRot);
              } else {
                this.tileMap.setTile(targetLayer, tx, ty, cell.tileId, true, tx, ty, nextRot);
              }

              this.triggerAutoSave();
              this.editorController.inspectTileAt(tx, ty);
              this.showToast(`Asset rotacionado para ${nextRot}°!`);
            }
          });
        }

        const selectBtn = item.querySelector('.select-btn');
        if (selectBtn) {
          selectBtn.addEventListener('click', () => {
            const tileId = selectBtn.dataset.tile;
            const targetLayer = selectBtn.dataset.layer;
            const targetRot = parseInt(selectBtn.dataset.rot, 10) || 0;
            this.editorController.setSelectedTile(tileId);
            this.editorController.setLayer(targetLayer);
            this.editorController.setRotation(targetRot);
            this.editorController.setTool('brush');
            document.querySelectorAll('.tool-btn').forEach((b) => b.classList.remove('active'));
            document.getElementById('tool-brush')?.classList.add('active');
            this.showToast(`Asset "${tileName}" selecionado (${targetRot}°) para pintar na camada ${targetLayer}!`);
          });
        }

        const deleteBtn = item.querySelector('.delete-btn');
        if (deleteBtn) {
          deleteBtn.addEventListener('click', () => {
            const targetLayer = deleteBtn.dataset.layer;
            const tx = parseInt(deleteBtn.dataset.x, 10);
            const ty = parseInt(deleteBtn.dataset.y, 10);
            this.editorController.recordState();
            this.tileMap.deleteTile(tx, ty, targetLayer, this.assetLoader);
            this.triggerAutoSave();
            this.editorController.inspectTileAt(tx, ty);
            this.showToast(`Tile removido da camada ${targetLayer}!`);
          });
        }

        const placeBtn = item.querySelector('.place-btn');
        if (placeBtn) {
          placeBtn.addEventListener('click', () => {
            const targetLayer = placeBtn.dataset.layer;
            this.editorController.setLayer(targetLayer);
            this.showToast(`Camada ativa alterada para ${targetLayer}!`);
          });
        }

        listEl.appendChild(item);
      });
    });
  }

  setupColliderPanel() {
    const titleEl = document.getElementById('collider-tile-title');
    const enableCb = document.getElementById('collider-enable-cb');
    const inX = document.getElementById('collider-input-x');
    const inY = document.getElementById('collider-input-y');
    const inW = document.getElementById('collider-input-w');
    const inH = document.getElementById('collider-input-h');

    const scalePanel = document.getElementById('character-scale-panel');
    const scaleVal = document.getElementById('character-scale-val');
    const scaleSlider = document.getElementById('character-scale-slider');
    const scalePresetBtns = document.querySelectorAll('.scale-btn');

    const updateScaleUI = (scale) => {
      const s = Math.round(scale * 100) / 100;
      if (scaleVal) scaleVal.innerText = `${s}x`;
      if (scaleSlider) scaleSlider.value = s;
      scalePresetBtns.forEach((btn) => {
        const btnVal = parseFloat(btn.dataset.scale);
        btn.classList.toggle('active', Math.abs(btnVal - s) < 0.04);
      });
    };

    let selectedCellContext = null; // { tileId, layerName, x, y }

    const updatePanelForTile = (tileId, detail = null) => {
      const meta = this.assetLoader.getTileMetadata(tileId);
      if (!meta) return;

      selectedCellContext = detail ? { ...detail } : null;

      if (titleEl) {
        if (selectedCellContext && selectedCellContext.x !== undefined) {
          titleEl.innerText = `Collider: ${meta.name} [X: ${selectedCellContext.x}, Y: ${selectedCellContext.y}]`;
        } else {
          titleEl.innerText = `Collider: ${meta.name} (Padrão)`;
        }
      }

      // Show/Hide Character Scale section
      if (scalePanel) {
        if (meta.isCharacter) {
          scalePanel.style.display = 'flex';
          updateScaleUI(meta.scale || 1.0);
        } else {
          scalePanel.style.display = 'none';
        }
      }

      let col = detail?.collider;
      if (selectedCellContext?.layerName && selectedCellContext?.x !== undefined) {
        const cell = this.tileMap.getTile(selectedCellContext.layerName, selectedCellContext.x, selectedCellContext.y);
        if (cell && !col) {
          col = cell.collider;
        }
      }
      if (!col) {
        col = meta.collider || {
          enabled: false,
          x: 0,
          y: 0,
          w: (meta.gridW || 1) * 64,
          h: (meta.gridH || 1) * 64
        };
      }

      if (enableCb) enableCb.checked = !!col.enabled;
      if (inX) inX.value = col.x || 0;
      if (inY) inY.value = col.y || 0;
      if (inW) inW.value = col.w || (meta.gridW || 1) * 64;
      if (inH) inH.value = col.h || (meta.gridH || 1) * 64;
    };

    const saveScale = (scale) => {
      const tileId = this.editorController.selectedTileId;
      const meta = this.assetLoader.getTileMetadata(tileId);
      if (!meta || !meta.isCharacter) return;

      this.assetLoader.setCharacterScale(tileId, scale);
      updateScaleUI(scale);

      if ((tileId === this.player?.heroId || tileId === 'character-spawn') && this.player) {
        this.player.setScale(scale);
      }
      this.showToast(`Escala do personagem alterada para ${scale}x!`);
    };

    // Slider input
    scaleSlider?.addEventListener('input', (e) => {
      saveScale(parseFloat(e.target.value) || 1.0);
    });

    // Preset buttons
    scalePresetBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const s = parseFloat(btn.dataset.scale) || 1.0;
        saveScale(s);
      });
    });

    const saveColliderFromInputs = () => {
      const tileId = this.editorController.selectedTileId;
      const meta = this.assetLoader.getTileMetadata(tileId);
      if (!meta) return;

      const enabled = enableCb.checked;
      const x = Math.max(0, parseInt(inX.value, 10) || 0);
      const y = Math.max(0, parseInt(inY.value, 10) || 0);
      const w = Math.max(4, parseInt(inW.value, 10) || 64);
      const h = Math.max(4, parseInt(inH.value, 10) || 64);

      const colData = { enabled, x, y, w, h };

      if (selectedCellContext && selectedCellContext.layerName && selectedCellContext.x !== undefined) {
        // Apply to this individual tile instance
        const layer = this.tileMap.layers[selectedCellContext.layerName];
        if (layer) {
          const cell = layer.get(this.tileMap.getKey(selectedCellContext.x, selectedCellContext.y));
          if (cell) {
            cell.collider = colData;
            this.triggerAutoSave();
          }
        }
      } else {
        // Fallback default prototype
        this.assetLoader.setTileCollider(tileId, colData);
        if (tileId === this.player?.heroId || tileId === 'character-spawn') {
          this.player.syncCollider(this.assetLoader);
        }
        this.populateAssetDrawer(); // refresh badges
      }
    };

    [enableCb, inX, inY, inW, inH].forEach((input) => {
      input?.addEventListener('input', saveColliderFromInputs);
      input?.addEventListener('change', saveColliderFromInputs);
    });

    window.addEventListener('tile-collider-selected', (e) => {
      if (e.detail?.tileId) updatePanelForTile(e.detail.tileId, e.detail);
    });

    window.addEventListener('tile-collider-updated', (e) => {
      if (e.detail?.tileId) updatePanelForTile(e.detail.tileId, e.detail);
    });
  }

  getPlatformPlayCameraZoom() {
    const isMobile = Boolean(this.mobileEnv?.isMobile);
    const storageKey = isMobile ? 'klc_play_zoom_mobile' : 'klc_play_zoom_desktop';
    const defaultZoom = isMobile ? 0.72 : 1.0;
    const minZoom = isMobile ? 0.45 : 0.4;
    const maxZoom = isMobile ? 1.6 : 3.0;

    try {
      const saved = parseFloat(localStorage.getItem(storageKey));
      if (Number.isFinite(saved) && saved >= minZoom && saved <= maxZoom) {
        return Math.round(saved * 100) / 100;
      }
    } catch (_) {}

    if (isMobile) {
      return defaultZoom;
    }

    // No PC Web, usa o zoom do mapa se for válido e não for um vazamento antigo de mobile (<= 0.75)
    const mapZoom = Number(this.tileMap?.playCameraZoom);
    if (Number.isFinite(mapZoom) && mapZoom > 0.75 && mapZoom <= maxZoom) {
      return Math.round(mapZoom * 100) / 100;
    }
    return defaultZoom;
  }

  setPlatformPlayCameraZoom(zoom, { persistToTileMap = false } = {}) {
    const isMobile = Boolean(this.mobileEnv?.isMobile);
    const storageKey = isMobile ? 'klc_play_zoom_mobile' : 'klc_play_zoom_desktop';
    const minZoom = isMobile ? 0.45 : 0.4;
    const maxZoom = isMobile ? 1.6 : 3.0;
    const clamped = Math.max(minZoom, Math.min(maxZoom, Math.round((Number(zoom) || (isMobile ? 0.72 : 1.0)) * 100) / 100));

    try {
      localStorage.setItem(storageKey, String(clamped));
    } catch (_) {}

    // Nunca sobrescreve tileMap.playCameraZoom a partir do mobile (evita vazar zoom para PC Web na nuvem)
    if (!isMobile && persistToTileMap && this.tileMap) {
      this.tileMap.setPlayCameraZoom(clamped);
    }

    if (this.mode === 'play' && this.camera) {
      this.camera.zoom = clamped;
    }
    return clamped;
  }

  setupPlayCameraZoomPanel() {
    // 1. Camera Zoom Controls
    const zoomValEl = document.getElementById('play-camera-zoom-val');
    const zoomSlider = document.getElementById('play-camera-zoom-slider');
    const presetBtns = document.querySelectorAll('.cam-preset-btn:not(.tilt-preset-btn):not(.fish-preset-btn)');

    this.updatePlayCameraZoomUI = (zoom) => {
      const z = Math.round((zoom || 1.0) * 100) / 100;
      if (zoomValEl) zoomValEl.innerText = `${z.toFixed(2)}x`;
      if (zoomSlider) zoomSlider.value = z;
      presetBtns.forEach((btn) => {
        const btnVal = parseFloat(btn.dataset.zoom);
        btn.classList.toggle('active', Math.abs(btnVal - z) < 0.04);
      });
    };

    const applyZoom = (zoom) => {
      const clamped = this.setPlatformPlayCameraZoom(zoom, { persistToTileMap: !this.mobileEnv?.isMobile });
      this.updatePlayCameraZoomUI(clamped);
      if (!this.mobileEnv?.isMobile) {
        this.triggerAutoSave();
      }
    };

    zoomSlider?.addEventListener('input', (e) => {
      applyZoom(parseFloat(e.target.value) || 1.0);
    });

    presetBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const z = parseFloat(btn.dataset.zoom) || 1.0;
        applyZoom(z);
        this.showToast(`Zoom da câmera de jogo definido para ${z}x!`);
      });
    });

    // 2. Tilt-Shift Blur Controls
    const tiltValEl = document.getElementById('tilt-shift-blur-val');
    const tiltSlider = document.getElementById('tilt-shift-blur-slider');
    const tiltPresetBtns = document.querySelectorAll('.tilt-preset-btn');

    this.updateTiltShiftBlurUI = (blur) => {
      const b = Math.round(blur || 0);
      if (tiltValEl) tiltValEl.innerText = b === 0 ? 'Off' : `${b} px`;
      if (tiltSlider) tiltSlider.value = b;
      tiltPresetBtns.forEach((btn) => {
        const btnVal = parseInt(btn.dataset.blur, 10);
        btn.classList.toggle('active', btnVal === b);
      });
    };

    const applyTiltShift = (blur) => {
      const clamped = Math.max(0, Math.min(16, Math.round(blur)));
      this.tileMap.setTiltShiftBlur(clamped);
      this.updateTiltShiftBlurUI(clamped);

      const overlay = document.getElementById('tilt-shift-overlay');
      if (overlay) {
        overlay.style.display = clamped > 0 ? 'block' : 'none';
      }
      document.documentElement.style.setProperty('--tilt-shift-blur', `${clamped}px`);
      this.triggerAutoSave();
    };

    tiltSlider?.addEventListener('input', (e) => {
      applyTiltShift(parseInt(e.target.value, 10) || 0);
    });

    tiltPresetBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const b = parseInt(btn.dataset.blur, 10) || 0;
        applyTiltShift(b);
        this.showToast(b === 0 ? 'Desfoque Tilt-Shift Desativado' : `Desfoque Tilt-Shift definido para ${b}px!`);
      });
    });

    // Initialize camera settings from platform-isolated zoom
    this.updatePlayCameraZoomUI(this.getPlatformPlayCameraZoom());
    applyTiltShift(this.tileMap.tiltShiftBlur !== undefined ? this.tileMap.tiltShiftBlur : 5);
  }

  setupVFXSettingsModal() {
    if (this.vfxSettingsController) {
      this.vfxSettingsController.bindUI();
    }
  }

  setupWaterSettingsModal() {
    const modal = document.getElementById('modal-water-settings');
    const btnOpen = document.getElementById('btn-water-settings');
    const btnClose = document.getElementById('btn-close-water-settings');
    const btnSave = document.getElementById('btn-save-water-settings');
    const btnConvert = document.getElementById('btn-convert-all-water');
    const previewCanvas = document.getElementById('water-preview-canvas');
    const previewPaletteName = document.getElementById('water-preview-palette-name');

    const sliderVoronoi = document.getElementById('slider-water-voronoi');
    const sliderDistort = document.getElementById('slider-water-distort');
    const sliderShoreReach = document.getElementById('slider-water-shore-reach');

    const labelVoronoi = document.getElementById('label-water-voronoi');
    const labelDistort = document.getElementById('label-water-distort');
    const labelShoreReach = document.getElementById('label-water-shore-reach');

    const paletteBtns = document.querySelectorAll('.water-palette-btn');

    let previewAnimFrameId = null;

    const updateUIFromConfig = () => {
      if (!this.tileMap?.waterWaveRenderer) return;
      const cfg = this.tileMap.waterWaveRenderer.getConfig();

      // Wind Waker Controls
      if (sliderVoronoi) sliderVoronoi.value = cfg.voronoiScale || 1.5;
      if (sliderDistort) sliderDistort.value = cfg.distortionSpeed || 1.6;
      if (sliderShoreReach) sliderShoreReach.value = cfg.shoreLapReach !== undefined ? cfg.shoreLapReach : 14;

      if (labelVoronoi) labelVoronoi.innerText = `${Number(cfg.voronoiScale || 1.5).toFixed(1)}x`;
      if (labelDistort) labelDistort.innerText = `${Number(cfg.distortionSpeed || 1.6).toFixed(1)}x`;
      if (labelShoreReach) labelShoreReach.innerText = `${Math.round(cfg.shoreLapReach !== undefined ? cfg.shoreLapReach : 14)} px`;

      paletteBtns.forEach((btn) => {
        const isMatch = btn.dataset.palette === cfg.paletteId;
        btn.classList.toggle('active', isMatch);
        if (isMatch) {
          btn.style.background = '#e6f9f6';
          btn.style.borderColor = '#19c8b9';
          btn.style.color = '#0f8e83';
          if (previewPaletteName) {
            previewPaletteName.innerText = btn.querySelector('span:last-child')?.innerText || cfg.paletteId;
          }
        } else {
          btn.style.background = '#fdfbf7';
          btn.style.borderColor = '#c4b89e';
          btn.style.color = '#794f27';
        }
      });
    };

    const drawPreview = () => {
      if (!modal || modal.style.display === 'none' || !previewCanvas) return;
      const ctx = previewCanvas.getContext('2d');
      if (!ctx || !this.tileMap?.waterWaveRenderer) return;

      const w = previewCanvas.width;
      const h = previewCanvas.height;
      ctx.clearRect(0, 0, w, h);

      const cfg = this.tileMap.waterWaveRenderer.getConfig();
      let renderedWebGL = false;

      if (this.tileMap.webGLWaterShader && this.tileMap.webGLWaterShader.isSupported) {
        const shaderCanvas = this.tileMap.webGLWaterShader.render(w, h, 0, 0, 1.0, performance.now() / 1000, cfg);
        if (shaderCanvas) {
          ctx.drawImage(shaderCanvas, 0, 0, w, h);
          renderedWebGL = true;
        }
      }

      if (!renderedWebGL) {
        const previewCells = [];
        const tileSize = 64;
        for (let y = 0; y < h; y += tileSize) {
          for (let x = 0; x < w; x += tileSize) {
            previewCells.push({ x, y, tileSize });
          }
        }
        this.tileMap.waterWaveRenderer.renderBatch(ctx, previewCells, performance.now());
      }

      previewAnimFrameId = requestAnimationFrame(drawPreview);
    };

    const openModal = () => {
      if (!modal) return;
      updateUIFromConfig();
      modal.style.display = 'flex';
      if (previewAnimFrameId) cancelAnimationFrame(previewAnimFrameId);
      drawPreview();
    };

    const closeModal = () => {
      if (!modal) return;
      modal.style.display = 'none';
      if (previewAnimFrameId) {
        cancelAnimationFrame(previewAnimFrameId);
        previewAnimFrameId = null;
      }
      this.saveGameToStorage(true);
    };

    btnOpen?.addEventListener('click', openModal);
    btnClose?.addEventListener('click', closeModal);
    btnSave?.addEventListener('click', () => {
      closeModal();
      this.showToast('Configurações de água Cel-Shade salvas e sincronizadas na nuvem!');
    });

    // Wind Waker Sliders
    sliderVoronoi?.addEventListener('input', (e) => {
      const val = parseFloat(e.target.value) || 1.5;
      if (labelVoronoi) labelVoronoi.innerText = `${val.toFixed(1)}x`;
      this.tileMap.waterWaveRenderer.setVoronoiScale(val);
    });

    sliderDistort?.addEventListener('input', (e) => {
      const val = parseFloat(e.target.value) || 1.6;
      if (labelDistort) labelDistort.innerText = `${val.toFixed(1)}x`;
      this.tileMap.waterWaveRenderer.setDistortionSpeed(val);
    });

    sliderShoreReach?.addEventListener('input', (e) => {
      const val = parseInt(e.target.value, 10) || 14;
      if (labelShoreReach) labelShoreReach.innerText = `${val} px`;
      this.tileMap.waterWaveRenderer.setShoreLapReach(val);
    });

    // Palette Selector
    paletteBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const palId = btn.dataset.palette;
        this.tileMap.waterWaveRenderer.setPalette(palId);
        updateUIFromConfig();
      });
    });

    // Bulk Convert All Water to Cel-Shade
    btnConvert?.addEventListener('click', () => {
      const ground = this.tileMap.layers.ground;
      if (!ground) return;

      let count = 0;
      this.editorController.undoManager?.pushState?.();
      for (const [key, cell] of ground.entries()) {
        if (cell && (cell.tileId === 'water-animated' || cell.tileId === 'water-wind-waker')) {
          cell.tileId = 'water-wind-waker';
          count++;
        }
      }
      if (count > 0) {
        this.showToast(`${count} blocos de água convertidos para Cel-Shade!`);
        this.triggerAutoSave();
      } else {
        this.showToast('Nenhum bloco de água encontrado para conversão.');
      }
    });

    modal.addEventListener('click', (e) => {
      if (e.target === modal) {
        closeModal();
      }
    });
  }

  bindDOMEvents() {
    // Som tátil de Pop satisfatório ao clicar em qualquer botão da interface
    document.addEventListener('click', (e) => {
      const btn = e.target.closest('button, .animal-btn, .crafting-tab, .backpack-tab, .auth-mode-tab, .category-tab, .hero-select-card');
      if (btn && !btn.disabled) {
        soundFX.playPop(1.0 + (Math.random() * 0.12 - 0.06));
      }
    });

    // Blur any active input when clicking canvas so WASD always works
    const handleCanvasMouseDown = (e, deferredWorldPos = null) => {
      if (document.activeElement && document.activeElement.tagName === 'INPUT') {
        document.activeElement.blur();
      }

      // Botão direito (2): Cancela imediatamente qualquer ação de posicionamento ou movimento em Play Mode
      if (e.button === 2) {
        this._pendingWorldDrag = null;
        this._pendingHouseDrag = null;
        if (this.mode === 'play' && this.playModeInteraction.activeMode) {
          e.preventDefault();
          this.cancelPlayModeInteraction();
          return;
        }
      }

      // Botão esquerdo (0)
      if (e.button === 0) {
        if (this.mode === 'edit') {
          this.editorController.handleMouseDown(e, this.canvas);
        } else if (this.mode === 'play') {
          if (this.isAnyModalOpen()) return;

          const rect = this.canvas.getBoundingClientRect();
          const screenX = e.clientX - rect.left;
          const screenY = e.clientY - rect.top;
          const worldPos = deferredWorldPos || this.camera.screenToWorld(screenX, screenY);

          // 1. Se já estiver no modo de movimentação ou posicionamento: confirma o posicionamento
          if (this.playModeInteraction.activeMode) {
            this.confirmPlayModePlacement();
            return;
          }

          if (ringDistance(worldPos.x, worldPos.y, this.tileMap.tileSize) <= 1.3 && this.tryEnterKreka()) return;

          const tileSize = this.tileMap.tileSize || 64;
          const clickTx = Math.floor(worldPos.x / tileSize);
          const clickTy = Math.floor(worldPos.y / tileSize);
          if (['solid', 'decor', 'overhead'].some(layer => this.isTileUnderConstruction(layer, clickTx, clickTy))) return;

          // Um clique curto interage; arrastar um objeto colocado pelo jogador o recolhe para movimentação.
          const movable = this.findMovableObjectAt(worldPos.x, worldPos.y);
          if (!deferredWorldPos && movable) {
            const distance = Math.hypot(movable.tx * tileSize - this.player.x, movable.ty * tileSize - this.player.y);
            if (distance <= this.playModeInteraction.maxInteractionDistancePx) {
              this._pendingWorldDrag = { movable, event: e, screenX, screenY, worldPos };
              return;
            }
          }

          // 1b. Drag & Drop de móveis originais dentro da própria casa (segurar e arrastar > 8px)
          const inOwnHouse = Boolean(this.indoorSceneManager?.isInIndoorScene?.() && ['house', 'player_tent', 'player_tent_reinforced'].includes(this.indoorSceneManager.activeSceneId));
          if (!deferredWorldPos && inOwnHouse && this.tileMap && !movable) {
            const tsHouse = this.tileMap.tileSize || 64;
            const hTx = Math.floor(worldPos.x / tsHouse);
            const hTy = Math.floor(worldPos.y / tsHouse);
            for (const ln of ['solid', 'decor']) {
              const hCell = this.tileMap.getTile(ln, hTx, hTy);
              if (!hCell || !hCell.tileId) continue;
              const hTid = String(hCell.tileId).toLowerCase();
              if (hTid.includes('door') || hTid.includes('exit') || hTid.includes('wall') || hTid.includes('collider')) continue;
              const rX = hCell.rootX ?? hTx;
              const rY = hCell.rootY ?? hTy;
              const rootCell = this.tileMap.getTile(ln, rX, rY) || hCell;
              this._pendingHouseDrag = {
                layerName: ln,
                rootX: rX,
                rootY: rY,
                cell: { ...rootCell },
                meta: this.assetLoader?.getTileMetadata?.(rootCell.tileId) || null,
                startX: e.clientX,
                startY: e.clientY,
                event: e,
                worldPos,
                hoverTx: rX,
                hoverTy: rY,
                active: false
              };
              return;
            }
          }

          // 2. Interagir com NPCs próximos (precisa estar encostado)
          const clickedNpc = this.findNearbyNPC(worldPos.x - 32, worldPos.y - 32, 60);
          if (clickedNpc) {
            const pDist = Math.hypot(clickedNpc.worldX - this.player.x, clickedNpc.worldY - this.player.y);
            if (pDist <= 78) {
              this.interactWithNPC(clickedNpc);
              return;
            } else {
              this.showToast(`Aproxime-se de ${clickedNpc.name.split(',')[0]} para conversar.`);
              return;
            }
          }

          // 3. Interagir com Dragões próximos
          const clickedDragon = this.findNearbyDragon(worldPos.x - 32, worldPos.y - 32, 60);
          if (clickedDragon) {
            const pDist = Math.hypot(clickedDragon.worldX - this.player.x, clickedDragon.worldY - this.player.y);
            if (pDist <= 140) {
              this.interactWithDragon(clickedDragon);
              return;
            } else {
              this.showToast(`Aproxime-se de ${clickedDragon.name} para interagir.`);
              return;
            }
          }

          // 3b. Clicar no Barco do Barnabé para viajar entre ilhas!
          const tsFerry = this.tileMap.tileSize || 64;
          let clickedFerry = null;
          for (let fdy = -1; fdy <= 1 && !clickedFerry; fdy++) {
            for (let fdx = -1; fdx <= 1 && !clickedFerry; fdx++) {
              const fCell = this.tileMap.getTile('solid', clickTx + fdx, clickTy + fdy);
              if (fCell && String(fCell.tileId || '').startsWith('struct_barnabe_ferry') && !this.isTileUnderConstruction('solid', clickTx + fdx, clickTy + fdy, fCell)) {
                const rootX = fCell.rootX ?? (clickTx + fdx);
                const rootY = fCell.rootY ?? (clickTy + fdy);
                const meta = this.assetLoader?.getTileMetadata(fCell.tileId);
                const gw = meta?.gridW || 5;
                const gh = meta?.gridH || 3;
                clickedFerry = {
                  minX: rootX * tsFerry,
                  minY: rootY * tsFerry,
                  maxX: (rootX + gw) * tsFerry,
                  maxY: (rootY + gh) * tsFerry
                };
              }
            }
          }
          if (clickedFerry) {
            this.showToast(this.tileMap.whaleDock ? 'Caminhe até a boca do Baleio para embarcar!' : 'Converse com o Barnabé no cais para viajar com o Baleio entre as ilhas!');
            return;
          }

          // 3b2. Clicar em Astra esperando no local do Altar, Mecanismos, Altar da Lua, Caixa de Correio e Placas
          if (this.astraAwakening?.isInputLocked?.()) return;
          if (this.astraAwakening?.tryClickWaitingAstra?.(worldPos.x, worldPos.y)) {
            return;
          }
          const clickedAltarCell = ['solid', 'decor', 'overhead']
            .map(ln => this.tileMap.getTile(ln, clickTx, clickTy))
            .find(c => c && c.tileId === 'struct_lunar_altar');
          const clickedSolidCell = this.tileMap.getTile('solid', clickTx, clickTy);
          const maxMechDist = tsFerry * 2.5;
          const pCenterXMech = this.player.x + 32;
          const pCenterYMech = this.player.y + 40;

          // Interação por clique em Baús, Bancos, Camas, Poços e Árvores (até 2.4 tiles de distância)
          if (clickedSolidCell && clickedSolidCell.tileId) {
            const cRootX = (Number.isFinite(clickedSolidCell.rootX) && clickedSolidCell.isRoot !== 0) ? clickedSolidCell.rootX : clickTx;
            const cRootY = (Number.isFinite(clickedSolidCell.rootY) && clickedSolidCell.isRoot !== 0) ? clickedSolidCell.rootY : clickTy;
            const distClick = Math.hypot(pCenterXMech - (clickTx * tsFerry + 32), pCenterYMech - (clickTy * tsFerry + 32));
            if (distClick <= tsFerry * 2.4) {
              if (/(chest|bau)/i.test(String(clickedSolidCell.tileId)) && this.tryOpenChestAt(cRootX, cRootY, clickedSolidCell)) {
                return;
              }
              if (this.tryInteractWithFurnitureOrNature(cRootX, cRootY, clickedSolidCell)) {
                return;
              }
            }
          }

          if (clickedAltarCell) {
            const aRootX = clickedAltarCell.rootX ?? clickTx;
            const aRootY = clickedAltarCell.rootY ?? clickTy;
            const minX = aRootX * tsFerry;
            const maxX = (aRootX + 3) * tsFerry;
            const minY = aRootY * tsFerry;
            const maxY = (aRootY + 3) * tsFerry;
            const nearX = Math.max(minX, Math.min(pCenterXMech, maxX));
            const nearY = Math.max(minY, Math.min(pCenterYMech, maxY));
            if (Math.hypot(pCenterXMech - nearX, pCenterYMech - nearY) <= maxMechDist) {
              soundFX.playPop(1.1);
              this.openLunarAltarModal();
              return;
            } else {
              this.showToast('Aproxime-se do Altar da Lua para interagir!');
              return;
            }
          }

          if (clickedSolidCell && clickedSolidCell.tileId === 'prop_mailbox_wood') {
            const mCx = clickTx * tsFerry + tsFerry * 0.5;
            const mCy = clickTy * tsFerry + tsFerry * 0.5;
            if (Math.hypot(mCx - pCenterXMech, mCy - pCenterYMech) <= maxMechDist) {
              soundFX.playPop(1.15);
              this.openMailboxObjectiveModal();
              return;
            } else {
              this.showToast('Aproxime-se da Caixa de Correio para ler seu objetivo atual!');
              return;
            }
          }

          if (clickedSolidCell && (clickedSolidCell.tileId === 'sign' || clickedSolidCell.tileId === 'prop_lua_trail_sign' || clickedSolidCell.tileId === 'prop_volcanic_sign' || clickedSolidCell.tileId === 'prop_glacial_sign')) {
            const sCx = clickTx * tsFerry + tsFerry * 0.5;
            const sCy = clickTy * tsFerry + tsFerry * 0.5;
            if (Math.hypot(sCx - pCenterXMech, sCy - pCenterYMech) <= maxMechDist) {
              soundFX.playPop(1.05);
              this.openSignpostModal(clickTx, clickTy, clickedSolidCell);
              return;
            } else {
              this.showToast('Aproxime-se da placa para ler as direções!');
              return;
            }
          }

          // 3c. Clicar em Pilar Condutivo (struct_thunder_pillar) ou Fonte de Energia (struct_storm_power_source) — máximo 2 tiles!
          const clickedPillarCell = clickedSolidCell;
          if (!this.luaPuzzleManager?.isActive() && clickedPillarCell && (clickedPillarCell.tileId === 'struct_thunder_pillar' || clickedPillarCell.tileId === 'struct_storm_power_source')) {
            const pRootX = clickedPillarCell.rootX ?? clickTx;
            const pRootY = clickedPillarCell.rootY ?? clickTy;
            const pRoot = this.tileMap.getTile('solid', pRootX, pRootY) || clickedPillarCell;
            if (pRoot.tileId === 'struct_storm_power_source' || pRoot.beamDir || pRoot.beamDirs) {
              const pCx = pRootX * tsFerry + tsFerry * 0.5;
              const pCy = (pRoot.tileId === 'struct_thunder_pillar' ? (pRootY + 1) : pRootY) * tsFerry + tsFerry * 0.5;
              const lDist = Math.hypot(pCx - pCenterXMech, pCy - pCenterYMech);
              if (lDist <= maxMechDist) {
                this.rotateStormLampAt(pRootX, pRootY, pRoot);
                return;
              } else {
                this.showToast('Aproxime-se a até 2 tiles do dispositivo elétrico para girar a direção da energia!');
                return;
              }
            }
          }

          // 3d. Clicar no Totem de Reset Vulcânico — máximo 2 tiles!
          if (!this.luaPuzzleManager?.isActive() && clickedPillarCell && clickedPillarCell.tileId === 'struct_volcanic_reset_totem') {
            const tCx = clickTx * tsFerry + tsFerry * 0.5;
            const tCy = clickTy * tsFerry + tsFerry * 0.5;
            if (Math.hypot(tCx - pCenterXMech, tCy - pCenterYMech) <= maxMechDist) {
              this.resetVolcanicPuzzle(clickedPillarCell);
              return;
            } else {
              this.showToast('Aproxime-se a até 2 tiles do Totem de Reset para reiniciar o puzzle!');
              return;
            }
          }

          // 3e. Clicar em Canteiro de Agricultura na Ilha Lua (Horta da Flora: plantar / checar rega / colher)
          if (!this.indoorSceneManager?.isIndoor && !this.battleArena?.isActive() && this.farmingSystem) {
            const clickedPlot = this.farmingSystem.getPlotAtWorld(worldPos.x, worldPos.y, tsFerry);
            if (clickedPlot) {
              const plotCx = clickedPlot.tx * tsFerry + tsFerry * 0.5;
              const plotCy = clickedPlot.ty * tsFerry + tsFerry * 0.5;
              if (Math.hypot(plotCx - pCenterXMech, plotCy - pCenterYMech) <= tsFerry * 2.8) {
                this.interactWithFarmPlot(clickedPlot);
                return;
              } else {
                this.showToast('Aproxime-se do canteiro da Horta da Ilha Lua para plantar ou colher!', 2600);
                return;
              }
            }
          }

          // A tecla de interação continua disponível para ninhos instalados pelo jogador (precisa estar encostado).
          const clickedNest = !movable?.inventoryItem && this.findNearbyPlacedNest(worldPos.x - 32, worldPos.y - 32, 60);
          if (clickedNest) {
            const pDist = Math.hypot(clickedNest.worldX - this.player.x, clickedNest.worldY - this.player.y);
            if (pDist <= 78) {
              this.interactWithPlacedNest(clickedNest);
              return;
            } else {
              this.showToast(`Aproxime-se de ${clickedNest.name} para interagir.`);
              return;
            }
          }

          if (movable && !deferredWorldPos) {
            this.showToast('Aproxime-se do objeto para movê-lo.');
          }
        }
      }
    };
    this.canvas.addEventListener('mousedown', handleCanvasMouseDown);

    // Editor no mobile (admin): um dedo pinta/seleciona, dois dedos movem a câmera.
    // preventDefault evita o clique sintético do navegador pintar duas vezes.
    const editorTouchEvent = (touch, button = 0) => ({
      clientX: touch.clientX,
      clientY: touch.clientY,
      button,
      preventDefault: () => {}
    });
    this.canvas.addEventListener('touchstart', (e) => {
      if (this.mode !== 'edit' || !this.isAdminUser()) return;
      e.preventDefault();
      if (e.touches.length >= 2) {
        const mid = {
          clientX: (e.touches[0].clientX + e.touches[1].clientX) / 2,
          clientY: (e.touches[0].clientY + e.touches[1].clientY) / 2
        };
        this.editorController.handleMouseUp(editorTouchEvent(mid));
        this.editorController.handleMouseDown(editorTouchEvent(mid, 1), this.canvas);
      } else if (e.touches.length === 1) {
        this.editorController.handleMouseDown(editorTouchEvent(e.touches[0]), this.canvas);
      }
    }, { passive: false });
    this.canvas.addEventListener('touchmove', (e) => {
      if (this.mode !== 'edit' || !this.isAdminUser()) return;
      e.preventDefault();
      if (e.touches.length >= 2) {
        const mid = {
          clientX: (e.touches[0].clientX + e.touches[1].clientX) / 2,
          clientY: (e.touches[0].clientY + e.touches[1].clientY) / 2
        };
        this.editorController.handleMouseMove(editorTouchEvent(mid, 1), this.canvas);
      } else if (e.touches.length === 1) {
        this.editorController.handleMouseMove(editorTouchEvent(e.touches[0]), this.canvas);
      }
    }, { passive: false });
    const endEditorTouch = (e) => {
      if (this.mode !== 'edit' || !this.isAdminUser()) return;
      e.preventDefault();
      if (e.touches.length === 0) {
        const last = e.changedTouches?.[0] || { clientX: 0, clientY: 0 };
        this.editorController.handleMouseUp(editorTouchEvent(last));
      }
    };
    this.canvas.addEventListener('touchend', endEditorTouch, { passive: false });
    this.canvas.addEventListener('touchcancel', endEditorTouch, { passive: false });

    // Impede menu de contexto do navegador ao clicar com botão direito durante posicionamento
    this.canvas.addEventListener('contextmenu', (e) => {
      if (this.mode === 'play' && this.playModeInteraction.activeMode) {
        e.preventDefault();
        this.cancelPlayModeInteraction();
      }
    });

    // Reset keys on window blur so keys never get stuck
    window.addEventListener('blur', () => {
      this._pendingWorldDrag = null;
      this._pendingHouseDrag = null;
      this.player.resetKeys();
      this.editorController.resetKeys();
    });

    // Keyboard input handling for Play (Player) and Edit (Camera Pan & Shortcuts)
    window.addEventListener('keydown', (e) => {
      if (e.target && e.target.tagName === 'INPUT') return;

      if (this.mode === 'play') {
        if (e.key === 'Escape') {
          this._pendingWorldDrag = null;
          this._pendingHouseDrag = null;
          if (this.playModeInteraction.activeMode) {
            this.cancelPlayModeInteraction();
            return;
          }
        }

        if (this.isAnyModalOpen()) {
          return;
        }

        if (e.key === 'f' || e.key === 'F') {
          if (this.isParentVisitorMode) return;
          const activeTag = document.activeElement?.tagName?.toLowerCase();
          if (activeTag === 'input' || activeTag === 'textarea' || document.activeElement?.isContentEditable) {
            return;
          }

          // 1. Check if there is any ground drop item nearby to pickup
          const pickupRes = this.tileMap?.pickupNearbyGroundItem(this.player.x, this.player.y, this.inventorySystem, null);
          if (pickupRes && pickupRes.bagFull) {
            soundFX.playErrorBuzz();
            this.showToast(pickupRes.reason || 'Sua mochila está cheia!');
            return;
          }
          if (pickupRes && pickupRes.success) {
            this.showToast(`+${pickupRes.item.count} ${pickupRes.item.name} coletado! [Bolsa B]`);
            if (pickupRes.inventoryResult?.success) {
              this.grantReward({
                xp: 0,
                gold: 0,
                alreadyAddedItems: [pickupRes.inventoryResult]
              });
            }
            this.triggerAutoSave();
            return;
          }

          // 2. Otherwise center camera on Hero ONLY in Editor mode
          if (this.mode === 'edit') {
            this.camera.follow(this.player.x + 32, this.player.y + 32, 1.0);
            this.showToast('Câmera centralizada no Herói [F]');
          }
          return;
        }

        // Key Tab: Toggle MMORPG current mission tracker (only when compass is unlocked)
        if (e.key === 'Tab') {
          const activeTag = document.activeElement?.tagName?.toLowerCase();
          if (activeTag === 'input' || activeTag === 'textarea' || document.activeElement?.isContentEditable) {
            return;
          }
          e.preventDefault();
          this.tutorialManager?.toggleQuestTracker?.();
          return;
        }

        // Key L: Toggle local player illumination / flashlight (desbloqueada na Ilha Tempestuosa com Kai)
        if (e.key === 'l' || e.key === 'L') {
          const activeTag = document.activeElement?.tagName?.toLowerCase();
          if (activeTag === 'input' || activeTag === 'textarea' || document.activeElement?.isContentEditable) {
            return;
          }
          this.toggleLantern();
          return;
        }

        const isInNpcDialogue = Boolean(
          this.dialogueSystem?.activeNpc ||
          this.dialogueSystem?.isDialogueOpen ||
          this.activeDialogueNpc ||
          document.getElementById('npc-dialogue-box')?.classList.contains('active')
        );

        // Space: Quick Mount / Dismount on Active Dragon (Key R removed per user request)
        if (e.code === 'Space' || e.key === ' ') {
          const activeTag = document.activeElement?.tagName?.toLowerCase();
          if (activeTag === 'input' || activeTag === 'textarea' || document.activeElement?.isContentEditable) {
            return;
          }
          if (isInNpcDialogue) {
            return;
          }
          if (this.battleArena?.isActive()) {
            this.showToast('Você está em batalha na arena! Vença o duelo antes de desmontar.', 2400);
            return;
          }
          e.preventDefault();
          if (this.toggleQuickMount) {
            this.toggleQuickMount();
          }
          return;
        }

        // Keys 1, 2, 3, 4 (and 5 for Mythic Astra): Cast Dragon Skills (when mounted/combat) OR Switch Active Dragon (when walking)
        if (['1', '2', '3', '4', '5'].includes(e.key)) {
          if (isInNpcDialogue) return;
          if (this.dragonManager) {
            const slotIndex = parseInt(e.key, 10) - 1;
            const isMountedOrCombat = (this.player.isMounted || this.dragonManager.isMounted() || this.dragonManager.state === 'combat');

            if (isMountedOrCombat) {
              if (slotIndex >= 4) return;
              const res = this.dragonManager.castSkill(slotIndex, this.player, this.tileMap, this.camera);
              if (res.success) {
                if (res.message) this.showToast(res.message);
                this.updateDragonSkillBar?.();
                return;
              } else if (res.reason) {
                this.showToast(res.reason);
                return;
              }
            } else {
              // When walking (not mounted): Keys 1..4 swap formation slots, Key 5 equips Mythic Astra
              if (slotIndex === 4 && !this.dragonManager.getAstraDragon?.()) return;
              const switchRes = this.dragonManager.switchActiveDragonFromSlot(slotIndex);
              if (switchRes.success) {
                this.soundSystem?.playClickSound?.();
                this.updateDragonQuickHUD?.();
                this.updateDragonSkillBar?.();
                const dName = switchRes.dragon.name.split(',')[0];
                this.showToast(`[${e.key}] ${dName} agora está te acompanhando!`);
              } else if (switchRes.reason) {
                this.showToast(slotIndex === 4 ? switchRes.reason : `Slot ${e.key} da formação está vazio.`, 'warning');
              }
              return;
            }
          }
        }

        // Key Q: Flight Descend (when mounted on flying dragon)
        if (e.key === 'q' || e.key === 'Q') {
          if (isInNpcDialogue) return;
          if (this.dragonManager && this.dragonManager.isMounted() && this.dragonManager.canActiveDragonFly()) {
            this.dragonManager.descendFlight(25, this.player, this.tileMap);
            this.player.handleKeyDown(e.key);
            return;
          }
        }

        // Key R: Interact with nearby NPC, Nest or World Structure
        if (e.key === 'r' || e.key === 'R' || e.code === 'KeyR') {
          const activeTag = document.activeElement?.tagName?.toLowerCase();
          if (activeTag === 'input' || activeTag === 'textarea' || document.activeElement?.isContentEditable) {
            return;
          }

          if (!e.repeat && this.tryEnterKreka()) return;
          // 1. Check proximity to placed NPCs on TileMap ('characters' layer — precisa estar encostado)
          const nearbyNpc = this.findNearbyNPC(this.player.x, this.player.y, 72);
          if (nearbyNpc) {
            this.interactWithNPC(nearbyNpc);
            return;
          }

          // 3. Check proximity to placed dragon nests, incubators or eggs on TileMap
          const nearbyNest = this.findNearbyPlacedNest(this.player.x, this.player.y, 72);
          if (nearbyNest) {
            this.interactWithPlacedNest(nearbyNest);
            return;
          }

          // 3b. World Structures: Indoor Doors/Caves, Cromos Shop, Barnabé Ferry & Lunar Altar
          if (this.tryInteractWithWorldStructure?.()) {
            return;
          }
        }

        // Key E: Flight Ascend (when mounted on flying dragon) OR Interact with NPC / Wild Nest / Field Move
        if (e.key === 'e' || e.key === 'E') {
          if (isInNpcDialogue) return;
          if (this.dragonManager && this.dragonManager.isMounted() && this.dragonManager.canActiveDragonFly()) {
            this.dragonManager.ascendFlight(25);
            this.player.handleKeyDown(e.key);
            return;
          }

          // 1. Check proximity to placed NPCs on TileMap ('characters' layer — precisa estar encostado)
          const nearbyNpc = this.findNearbyNPC(this.player.x, this.player.y, 72);
          if (nearbyNpc) {
            if (nearbyNpc.entityRef) {
              nearbyNpc.entityRef._eKeyPressFx = { startedAt: performance.now(), duration: 240 };
            }
            this.interactWithNPC(nearbyNpc);
            return;
          }

          // 2. Check proximity to placed dragon nests, incubators or eggs on TileMap
          const nearbyNest = this.findNearbyPlacedNest(this.player.x, this.player.y, 72);
          if (nearbyNest) {
            this._mechanismKeyPressFx = {
              cx: (nearbyNest.tx ?? Math.floor(this.player.x / 64)) * 64 + 32,
              topY: (nearbyNest.ty ?? Math.floor(this.player.y / 64)) * 64 - 6,
              targetKey: `nest_${nearbyNest.tx}_${nearbyNest.ty}`,
              startedAt: performance.now(),
              duration: 240
            };
            this.interactWithPlacedNest(nearbyNest);
            return;
          }

          // 3b. World Structures: Indoor Doors/Caves, Cromos Shop, Barnabé Ferry & Lunar Altar
          if (this.tryInteractWithWorldStructure?.()) {
            if (this._lastMechanismPromptBest) {
              this._mechanismKeyPressFx = {
                cx: this._lastMechanismPromptBest.cx,
                topY: this._lastMechanismPromptBest.topY,
                targetKey: this._lastMechanismPromptBest.targetKey,
                startedAt: performance.now(),
                duration: 240
              };
            }
            return;
          }

          // 4. Otherwise trigger active dragon Field Move
          const fieldRes = this.dragonManager.triggerFieldMove(this.tileMap, this.player.x, this.player.y);
          if (fieldRes.success) {
            this.showToast(fieldRes.message);
          } else {
            this.showToast(fieldRes.reason);
          }
          return;
        }

        this.player.handleKeyDown(e.key);
      } else if (this.mode === 'edit') {
        this.editorController.handleKeyDown(e);
      }
    });

    window.addEventListener('keyup', (e) => {
      if (this.mode === 'play') {
        this.player.handleKeyUp(e.key);
      } else if (this.mode === 'edit') {
        this.editorController.handleKeyUp(e.key);
      }
    });

    // Mouse events for editor and play mode interaction
    const handleMouseMovePlayMode = (e) => {
      if (this.mode !== 'play') return;
      const rect = this.canvas.getBoundingClientRect();
      const screenX = e.clientX - rect.left;
      const screenY = e.clientY - rect.top;
      const worldPos = this.camera.screenToWorld(screenX, screenY);
      this.playModeInteraction.worldX = worldPos.x;
      this.playModeInteraction.worldY = worldPos.y;
      const { tileSize } = this.tileMap;
      const { activeMode } = this.playModeInteraction;
      // Objeto centrado no meio da mão (cursor/dedo), PC e mobile:
      // o centro da pegada fica sob o ponteiro, não o canto.
      const heldMeta = this.playModeInteraction.heldObject?.tileMeta ||
        this.playModeInteraction.placingItem?.tileMeta;
      const centered = activeMode
        ? centeredHoverTile(worldPos.x, worldPos.y, tileSize, heldMeta?.gridW || 1, heldMeta?.gridH || 1)
        : null;
      const targetTx = centered ? centered.tx : Math.floor(worldPos.x / tileSize);
      const targetTy = centered ? centered.ty : Math.floor(worldPos.y / tileSize);

      if (this.playModeInteraction.activeMode) {
        if (this.playModeInteraction.isDragging && !this.playModeInteraction.hasDragged) {
          const distDragged = Math.hypot(
            screenX - (this.playModeInteraction.startScreenX ?? screenX),
            screenY - (this.playModeInteraction.startScreenY ?? screenY)
          );
          const hasTileChanged = (
            this.playModeInteraction.heldObject &&
            (targetTx !== this.playModeInteraction.heldObject.originTx || targetTy !== this.playModeInteraction.heldObject.originTy)
          );
          if (distDragged > 4 || hasTileChanged) {
            this.playModeInteraction.hasDragged = true;
          }
        }

        this.playModeInteraction.hoverTx = targetTx;
        this.playModeInteraction.hoverTy = targetTy;
        this.playModeInteraction.isValidPlacement = this.isPlacementTileValid(targetTx, targetTy);
        // Cursor de mãozinha fechada (segurando) durante posicionamento / movimentação
        this.canvas.style.cursor = 'var(--animal-cursor-grabbing), grabbing';
      } else {
        // Cursor dinâmico: se estiver sobre um objeto movível próximo, exibe mãozinha aberta
        const movable = this.findMovableObjectAt(worldPos.x, worldPos.y);
        if (movable) {
          const pCenterX = this.player.x + 32;
          const pCenterY = this.player.y + 32;
          const targetCenterX = movable.tx * 64 + 32;
          const targetCenterY = movable.ty * 64 + 32;
          const pDist = Math.hypot(targetCenterX - pCenterX, targetCenterY - pCenterY);

          if (pDist <= this.playModeInteraction.maxInteractionDistancePx) {
            this.canvas.style.cursor = 'var(--animal-cursor-grab), grab';
          } else {
            this.canvas.style.cursor = 'var(--animal-cursor-default), default';
          }
        } else {
          this.canvas.style.cursor = 'var(--animal-cursor-default), default';
        }
      }
    };

    this.canvas.addEventListener('mousemove', (e) => {
      if (this.mode === 'edit') {
        this.canvas.style.cursor = '';
        this.editorController.handleMouseMove(e, this.canvas);
      } else if (this.mode === 'play') {
        handleMouseMovePlayMode(e);
        if (!this.playModeInteraction?.activeMode && this.camera && this.player) {
          const rect = this.canvas.getBoundingClientRect();
          const worldPos = this.camera.screenToWorld(e.clientX - rect.left, e.clientY - rect.top);
          const hoveredDragon = this.findNearbyDragon(worldPos.x - 32, worldPos.y - 32, 52);
          if (hoveredDragon) {
            const animalQuestionCursor = `url("data:image/svg+xml;utf8,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32"><path d="M5 3 L5 23 L10.5 18.2 L14.5 26.5 L18 24.8 L14 16.6 L21 16.2 Z" fill="#fdfbf7" stroke="#794f27" stroke-width="2.2" stroke-linejoin="round"/><circle cx="23.5" cy="23.5" r="7.5" fill="#19c8b9" stroke="#794f27" stroke-width="1.8"/><text x="23.5" y="27" text-anchor="middle" font-family="Nunito,Arial,sans-serif" font-weight="900" font-size="11" fill="#fdfbf7">?</text></svg>')}") 5 3, help`;
            this.canvas.style.cursor = animalQuestionCursor;
          } else {
            this.canvas.style.cursor = '';
          }
        }
      }
    });

    // Listener global no window para garantir que o drag & drop continue suave e responsivo mesmo se o cursor passar sobre HUDs ou bordas
    window.addEventListener('mousemove', (e) => {
      if (this.mode === 'play' && this._pendingWorldDrag) {
        const pending = this._pendingWorldDrag;
        if (Math.hypot(e.clientX - pending.event.clientX, e.clientY - pending.event.clientY) > 8) {
          this._pendingWorldDrag = null;
          if (!this.isAnyModalOpen() && !this.playModeInteraction.activeMode) {
            this.startMovingWorldObject(pending.movable, pending.screenX, pending.screenY, pending.worldPos);
          }
        }
      }
      if (this.mode === 'play' && this._pendingHouseDrag) {
        const drag = this._pendingHouseDrag;
        if (!drag.active && Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY) > 8) {
          drag.active = true;
          this.canvas.style.cursor = 'var(--animal-cursor-grabbing, grabbing)';
        }
        if (drag.active && this.camera && this.tileMap) {
          const rect = this.canvas.getBoundingClientRect();
          const wp = this.camera.screenToWorld(e.clientX - rect.left, e.clientY - rect.top);
          const ts = this.tileMap.tileSize || 64;
          drag.hoverTx = Math.floor(wp.x / ts);
          drag.hoverTy = Math.floor(wp.y / ts);
        }
      }
      if (this.mode === 'play' && this.playModeInteraction.activeMode) {
        handleMouseMovePlayMode(e);
        this.updateInventoryDockDropZoneState?.(e.clientX, e.clientY);
      }
    });

    window.addEventListener('mouseup', (e) => {
      if (this.mode === 'edit') {
        this.editorController.handleMouseUp(e);
      } else if (this.mode === 'play' && e.button === 0) {
        if (this._pendingWorldDrag) {
          const pending = this._pendingWorldDrag;
          this._pendingWorldDrag = null;
          if (Math.hypot(e.clientX - pending.event.clientX, e.clientY - pending.event.clientY) <= 8) {
            handleCanvasMouseDown(pending.event, pending.worldPos);
          }
          return;
        }
        if (this._pendingHouseDrag) {
          const drag = this._pendingHouseDrag;
          this._pendingHouseDrag = null;
          this.canvas.style.cursor = '';
          if (!drag.active) {
            handleCanvasMouseDown(drag.event, drag.worldPos);
            return;
          }
          if (drag.active && (drag.hoverTx !== drag.rootX || drag.hoverTy !== drag.rootY)) {
            const isValidFloor = this.isHouseDragPlacementValid(drag);
            if (isValidFloor && !this.isTileUnderConstruction(drag.layerName, drag.rootX, drag.rootY)) {
              this.player.stopResting?.();
              this.tileMap.deleteTile(drag.rootX, drag.rootY, drag.layerName, this.assetLoader);
              const meta = drag.meta;
              const rot = drag.cell.rotation || 0;
              const flipX = !!drag.cell.flipX;
              if (meta && ((meta.gridW && meta.gridW > 1) || (meta.gridH && meta.gridH > 1))) {
                this.tileMap.placeMultiTile(drag.layerName, drag.hoverTx, drag.hoverTy, meta, rot, flipX, drag.cell.collider || null, drag.cell.depthOffset ?? null, drag.cell.extraProps || null);
              } else {
                this.tileMap.setTile(drag.layerName, drag.hoverTx, drag.hoverTy, drag.cell.tileId, true, drag.hoverTx, drag.hoverTy, rot, flipX, drag.cell.collider || null, drag.cell.depthOffset ?? null, drag.cell.extraProps || null);
              }
              this.tileMap.invalidateSpatialCaches?.();
              soundFX.playPop(1.2);
              this.showToast('Móvel reposicionado!', 2000);
              this.checkPurposeByPlacement(drag.cell.tileId, drag.hoverTx, drag.hoverTy);
              this.triggerAutoSave?.();
            } else {
              soundFX.playErrorBuzz?.();
              this.showToast('Posicione o móvel dentro do piso da casa!', 2200);
            }
          }
        }
        if (this.playModeInteraction.activeMode) {
          const isOverDock = this.isPointOverInventoryDock?.(e.clientX, e.clientY);
          if (this.playModeInteraction.activeMode === 'move_object') {
            if (isOverDock) {
              this.stashHeldWorldObjectInInventory?.(e.clientX, e.clientY);
            } else if (this.playModeInteraction.isValidPlacement) {
              this.confirmPlayModePlacement();
              this.spawnDockSparkles?.(e.clientX, e.clientY, '#19c8b9');
            } else {
              const reason = this.placementInvalidReason(
                this.playModeInteraction.hoverTx, this.playModeInteraction.hoverTy);
              this.cancelPlayModeInteraction();
              this.showToast(reason, 4200);
            }
          } else if (this.playModeInteraction.isDragging) {
            if (isOverDock) {
              this.cancelPlayModeInteraction();
            } else if (this.playModeInteraction.hasDragged) {
              if (this.playModeInteraction.isValidPlacement) {
                this.confirmPlayModePlacement();
                soundFX.playPlaceObject();
                this.spawnDockSparkles?.(e.clientX, e.clientY, '#f59e0b');
              } else {
                const reason = this.placementInvalidReason(
                  this.playModeInteraction.hoverTx, this.playModeInteraction.hoverTy);
                soundFX.playErrorBuzz();
                this.cancelPlayModeInteraction();
                this.showToast(reason, 4200);
              }
            } else {
              this.playModeInteraction.isDragging = false;
            }
          }
          this.clearInventoryDockDropZoneState?.();
        }
      }
    });

    // Mouse wheel zoom in Editor Mode only (disabled in Play Mode per user request)
    const handleViewportWheel = (e) => {
      if (this.mode !== 'edit') return;
      if (this.minimap?.isExpanded) return;

      e.preventDefault();
      e.stopPropagation();

      const rect = this.canvas.getBoundingClientRect();
      const mouseScreenX = e.clientX - rect.left;
      const mouseScreenY = e.clientY - rect.top;

      const currentZoom = (typeof this.camera.zoom === 'number' && isFinite(this.camera.zoom) && this.camera.zoom > 0.05) 
        ? this.camera.zoom 
        : 1.0;
      const camX = (typeof this.camera.x === 'number' && isFinite(this.camera.x)) ? this.camera.x : 0;
      const camY = (typeof this.camera.y === 'number' && isFinite(this.camera.y)) ? this.camera.y : 0;

      // World coordinate under mouse before zoom
      const worldX = camX + (mouseScreenX / currentZoom);
      const worldY = camY + (mouseScreenY / currentZoom);

      // Smooth, non-drastic zoom step
      const zoomDelta = Math.max(-0.06, Math.min(0.06, -e.deltaY * 0.0008));
      const zoomFactor = 1 + zoomDelta;
      const minZoom = this.mode === 'edit' ? 0.04 : 0.3;
      const maxZoom = 3.5;
      const newZoom = Math.max(minZoom, Math.min(maxZoom, currentZoom * zoomFactor));
      this.camera.zoom = newZoom;

      // Reposition camera so mouse points to the exact same world coordinate
      this.camera.x = worldX - (mouseScreenX / newZoom);
      this.camera.y = worldY - (mouseScreenY / newZoom);
    };

    this.canvas.addEventListener('wheel', handleViewportWheel, { passive: false });
    this.canvasWrapper?.addEventListener('wheel', handleViewportWheel, { passive: false });

    // Prevent context menu in editor for right click erasing
    this.canvas.addEventListener('contextmenu', (e) => {
      if (this.mode === 'edit') {
        e.preventDefault();
      }
    });

    // Mode Toggle Buttons
    const btnPlay = document.getElementById('btn-mode-play');
    const btnEdit = document.getElementById('btn-mode-edit');
    const editorTools = document.getElementById('editor-tools');
    const playHint = document.getElementById('play-hint');
    const assetDrawer = document.getElementById('asset-drawer');
    const btnToggleDrawer = document.getElementById('btn-toggle-drawer');
    const statusMode = document.getElementById('status-mode');
    const btnToggleColliders = document.getElementById('btn-toggle-colliders');

    btnPlay.addEventListener('click', () => {
      const wasEditing = this.mode === 'edit';
      this.mode = 'play';
      this.rewardBubbleSystem?.flushAndStop();
      this.player.resetKeys();
      this.editorController.resetKeys();
      if (document.activeElement && document.activeElement.blur) {
        document.activeElement.blur();
      }

      // Apply the configured Play Mode camera zoom isolated per platform (PC Web vs Mobile)
      this.camera.zoom = this.getPlatformPlayCameraZoom();

      btnPlay.classList.add('active');
      btnEdit.classList.remove('active');
      document.body.classList.remove('edit-mode-active');
      editorTools.style.display = 'none';
      if (playHint) playHint.style.display = 'flex';
      assetDrawer.classList.add('collapsed');
      assetDrawer.style.display = 'none';
      btnToggleDrawer.style.display = 'none';
      this.canvasWrapper.classList.remove('editing');
      if (statusMode) statusMode.innerText = 'PLAY';

      if (this.updateCanvasDimensions) {
        this.updateCanvasDimensions();
      }

      // Snap camera directly onto Player so playmode never starts on empty black space
      this.camera.follow(this.player.x + 32, this.player.y + 32, 1.0);
      this.updateAdminAndModeUI();

      // Sync active wandering NPCs and Heroes in Play Mode (force snap to updated anchors when exiting Edit Mode)
      if (this.npcManager) {
        this.npcManager.syncFromTileMap(this.tileMap, wasEditing);
      }

      this.saveGameToStorage(true, wasEditing);
    });

    btnEdit.addEventListener('click', () => {
      if (!this.isAdminUser()) {
        soundFX?.playPop(0.7);
        this.showToast('O Modo de Edição é exclusivo para os Administradores da ilha.');
        return;
      }

      this.mode = 'edit';
      this.luaPuzzleManager?.exitPuzzle({ silent: true });
      this.rewardBubbleSystem?.flushAndStop();
      this.player.resetKeys();
      this.editorController.resetKeys();
      if (document.activeElement && document.activeElement.blur) {
        document.activeElement.blur();
      }

      btnEdit.classList.add('active');
      btnPlay.classList.remove('active');
      document.body.classList.add('edit-mode-active');
      editorTools.style.display = 'flex';
      if (playHint) playHint.style.display = 'none';
      assetDrawer.style.display = 'flex';
      assetDrawer.classList.remove('collapsed');
      btnToggleDrawer.style.display = 'flex';
      this.canvasWrapper.classList.add('editing');
      if (statusMode) statusMode.innerText = 'EDIT';

      if (this.updateCanvasDimensions) {
        this.updateCanvasDimensions();
      }

      // Center camera immediately on Player in Editor Mode so player is 100% visible and centered
      this.editorController.focusPlayer();
      this.updateAdminAndModeUI();
      this.saveGameToStorage(true);
    });

    // Toggle Colliders Overlay
    btnToggleColliders?.addEventListener('click', () => {
      this.editorController.showColliders = !this.editorController.showColliders;
      btnToggleColliders.classList.toggle('active', this.editorController.showColliders);
      const toolColBtn = document.getElementById('tool-collider');
      if (toolColBtn) toolColBtn.classList.toggle('active', this.editorController.showColliders);
      this.showToast(this.editorController.showColliders ? 'Colisores visíveis no mapa!' : 'Colisores ocultados!');
    });

    // Drawer toggle button
    const toggleAssetDrawer = () => {
      const isCollapsed = assetDrawer.classList.contains('collapsed') || assetDrawer.style.display === 'none';
      if (isCollapsed) {
        assetDrawer.classList.remove('collapsed');
        assetDrawer.style.display = 'flex';
      } else {
        assetDrawer.classList.add('collapsed');
        assetDrawer.style.display = 'none';
      }
      if (this.updateCanvasDimensions) {
        this.updateCanvasDimensions();
      }
    };

    btnToggleDrawer?.addEventListener('click', toggleAssetDrawer);
    const btnCloseDrawer = document.getElementById('btn-close-drawer');
    btnCloseDrawer?.addEventListener('click', toggleAssetDrawer);

    // Editor Tools Selection
    const tools = ['select', 'brush', 'fill', 'spawn', 'collider', 'eraser', 'eyedropper'];
    const setActiveToolUI = (toolName) => {
      tools.forEach((t) => {
        const b = document.getElementById(`tool-${t}`);
        if (b) {
          if (t === 'collider') {
            b.classList.toggle('active', this.editorController.showColliders);
          } else {
            b.classList.toggle('active', t === toolName);
          }
        }
      });
    };

    tools.forEach((toolName) => {
      const btn = document.getElementById(`tool-${toolName}`);
      if (btn) {
        btn.addEventListener('click', () => {
          if (toolName === 'collider') {
            // Toggle collider visibility on/off
            this.editorController.showColliders = !this.editorController.showColliders;
            btn.classList.toggle('active', this.editorController.showColliders);
            if (btnToggleColliders) btnToggleColliders.classList.toggle('active', this.editorController.showColliders);
            this.showToast(this.editorController.showColliders ? 'Colisores visíveis no mapa!' : 'Colisores ocultados!');
            
            if (this.editorController.showColliders) {
              this.editorController.setTool('collider');
            } else if (this.editorController.activeTool === 'collider') {
              this.editorController.setTool('brush');
              setActiveToolUI('brush');
            }
          } else {
            setActiveToolUI(toolName);
            this.editorController.setTool(toolName);
          }
        });
      }
    });

    // Sync tool UI on keyboard activation
    window.addEventListener('editor-tool-activated', (e) => {
      if (e.detail?.tool) {
        setActiveToolUI(e.detail.tool);
      }
      if (e.detail?.showColliders !== undefined) {
        if (btnToggleColliders) btnToggleColliders.classList.toggle('active', e.detail.showColliders);
        this.showToast(e.detail.showColliders ? 'Colisores visíveis no mapa!' : 'Colisores ocultados!');
      }
    });

    // Rotate Tool Button
    const btnRotate = document.getElementById('tool-rotate');
    btnRotate?.addEventListener('click', () => {
      const newRot = this.editorController.rotateActiveAsset();
      this.showToast(`Rotação do pincel: ${newRot}°`);
    });

    // Admin NPC & Masters Appearance Editor Button (Edit Mode only)
    const btnEditNpcs = document.getElementById('tool-edit-npcs');
    btnEditNpcs?.addEventListener('click', () => {
      this.openAdminNpcEditor();
    });

    // Admin QA Test Panel Button (Chapters & Backpack items, Edit Mode only)
    const btnAdminQa = document.getElementById('tool-admin-qa');
    btnAdminQa?.addEventListener('click', () => {
      this.openAdminTestPanel();
    });

    // Clique direto em um NPC no Modo Editor com a ferramenta Selecionar [V] abre o editor de aparência dele
    this.canvas?.addEventListener('click', (e) => {
      if (this.mode !== 'edit' || !this.isAdminUser()) return;
      if (this.editorController?.activeTool !== 'select') return;
      const rect = this.canvas.getBoundingClientRect();
      const sx = e.clientX - rect.left;
      const sy = e.clientY - rect.top;
      const worldPos = this.camera?.screenToWorld?.(sx, sy);
      if (!worldPos) return;
      const nearby = this.npcManager?.findNearbyNPC?.(worldPos.x - 32, worldPos.y - 32, 54);
      if (nearby?.id && Object.hasOwn(MASTER_NPC_CONFIGS, nearby.id)) {
        this.openAdminNpcEditor(nearby.id);
      }
    });

    // Flip / Mirror Tool Button
    const btnFlip = document.getElementById('tool-flip');
    btnFlip?.addEventListener('click', () => {
      const isFlipped = this.editorController.flipActiveAsset();
      btnFlip.classList.toggle('active', isFlipped);
      this.showToast(isFlipped ? '⇄ Asset espelhado horizontalmente!' : '⇄ Asset restaurado ao normal!');
    });

    window.addEventListener('editor-flip-changed', (e) => {
      if (btnFlip && e.detail?.flipX !== undefined) {
        btnFlip.classList.toggle('active', !!e.detail.flipX);
      }
    });

    // Undo / Redo Buttons
    document.getElementById('btn-undo')?.addEventListener('click', () => {
      if (this.editorController.undo()) {
        this.showToast('Ação desfeita (Desfazer)');
      }
    });

    document.getElementById('btn-redo')?.addEventListener('click', () => {
      if (this.editorController.redo()) {
        this.showToast('Ação refeita (Refazer)');
      }
    });

    // Focus Hero [F] Button
    document.getElementById('btn-focus-player')?.addEventListener('click', () => {
      this.editorController.focusPlayer();
      this.showToast('Câmera centralizada no Herói [F]');
    });

    // Layer segment buttons in drawer
    document.querySelectorAll('.layer-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const layer = btn.dataset.layer;
        if (layer) {
          this.editorController.setLayer(layer);
        }
      });
    });

    // Zoom buttons
    document.getElementById('btn-zoom-in')?.addEventListener('click', () => {
      this.camera.zoom = Math.min(3.0, this.camera.zoom + 0.25);
    });
    document.getElementById('btn-zoom-out')?.addEventListener('click', () => {
      const step = this.camera.zoom <= 0.3 ? 0.04 : 0.2;
      this.camera.zoom = Math.max(0.04, Number((this.camera.zoom - step).toFixed(2)));
    });
    document.getElementById('btn-zoom-reset')?.addEventListener('click', () => {
      this.camera.zoom = 1.0;
    });

    // Map Save / Load JSON
    document.getElementById('btn-save-json')?.addEventListener('click', () => this.exportMapJSON());
    // Manual Cloud Save Button (Local-First + On-Demand Firestore Sync)
    document.getElementById('btn-manual-save-cloud')?.addEventListener('click', () => {
      this.saveGameToCloudManual();
    });
    window.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        const tag = (document.activeElement?.tagName || '').toLowerCase();
        if (tag === 'input' || tag === 'textarea' || document.activeElement?.isContentEditable) return;
        e.preventDefault();
        this.saveGameToCloudManual();
      }
    });
    const fileInput = document.getElementById('file-input-json');
    document.getElementById('btn-load-json')?.addEventListener('click', () => fileInput?.click());
    fileInput?.addEventListener('change', (e) => this.importMapJSON(e));

    // Clear Map (Resets to Black Void)
    document.getElementById('btn-clear-map')?.addEventListener('click', () => {
      if (confirm('Tem certeza de que deseja limpar todo o mapa do mundo?')) {
        this.editorController.recordState();
        this.tileMap = new TileMap();
        this.tileMap.isNpcVisible = (npcId) => this.isNpcUnlocked(npcId);
        this.editorController.tileMap = this.tileMap;
        this.minimap.tileMap = this.tileMap;
        this.editorController.undoManager.tileMap = this.tileMap;
        this.saveGameToStorage(true);
        this.showToast('Mapa limpo com sucesso!');
      }
    });

    // Refresh / Scan New Assets Button
    const btnRefresh = document.getElementById('btn-refresh-assets');
    if (btnRefresh) {
      btnRefresh.addEventListener('click', async () => {
        btnRefresh.classList.add('spinning');
        try {
          const addedCount = await this.assetLoader.refreshAssets();
          this.populateAssetDrawer();
          if (addedCount > 0) {
            this.showToast(`${addedCount} novos assets encontrados e carregados!`);
          } else {
            this.showToast('Todos os assets da pasta já estão atualizados!');
          }
        } catch (err) {
          console.error('Error refreshing assets:', err);
          this.showToast('Erro ao atualizar assets da pasta.');
        } finally {
          btnRefresh.classList.remove('spinning');
        }
      });
    }
  }

  showToast(message, duration = 3200) {
    if (this.battleArena?.isActive?.()) {
      this._recordBattleLog?.(message);
      const activeToast = document.getElementById('rpg-toast');
      if (activeToast) activeToast.classList.remove('show');
      clearTimeout(this.toastTimeout);
      return;
    }
    const toast = document.getElementById('rpg-toast');
    if (!toast) return;
    toast.innerHTML = `<span>${message}</span>`;
    if (/\b\d+\s+moedas\b/i.test(toast.textContent)) {
      toast.firstElementChild.insertAdjacentHTML('afterbegin', `${getCoinIconHtml(16)} `);
    }
    this.syncToastPosition();
    toast.classList.add('show');
    clearTimeout(this.toastTimeout);
    this.toastTimeout = setTimeout(() => {
      toast.classList.remove('show');
    }, duration);
  }

  syncToastPosition() {
    if (!this._toastResizeBound) {
      this._toastResizeBound = true;
      window.addEventListener('resize', () => this.syncToastPosition());
    }
    const toast = document.getElementById('rpg-toast');
    if (!toast) return;
    const container = document.getElementById('tutorial-hud-container');
    const card = document.getElementById('tutorial-card');
    let top = null;
    if (container && card) {
      const containerStyle = window.getComputedStyle(container);
      const cardStyle = window.getComputedStyle(card);
      const containerVisible = containerStyle.display !== 'none' && parseFloat(containerStyle.opacity || '1') > 0.05;
      if (containerVisible && cardStyle.display !== 'none' && card.getClientRects().length) {
        const rect = card.getBoundingClientRect();
        if (rect.height > 0) top = Math.round(rect.bottom + 10);
      }
    }
    if (top !== null) {
      toast.style.setProperty('--rpg-toast-top', `${top}px`);
    } else {
      toast.style.removeProperty('--rpg-toast-top');
    }
  }

  triggerCelebrationConfetti() {
    if (typeof document === 'undefined') return;
    const container = document.createElement('div');
    container.className = 'confetti-container';

    const colors = ['#19c8b9', '#f59e0b', '#ec4899', '#3b82f6', '#10b981', '#8b5cf6', '#f97316', '#eab308'];
    const count = 45;

    for (let i = 0; i < count; i++) {
      const piece = document.createElement('div');
      piece.className = 'confetti-particle';

      const left = Math.random() * 100;
      const width = 8 + Math.random() * 8;
      const height = 6 + Math.random() * 10;
      const color = colors[Math.floor(Math.random() * colors.length)];
      const duration = 1.8 + Math.random() * 1.5;
      const delay = Math.random() * 0.4;
      const drift = (Math.random() - 0.5) * 160;
      const rot = 360 + Math.random() * 720;

      piece.style.left = `${left}vw`;
      piece.style.width = `${width}px`;
      piece.style.height = `${height}px`;
      piece.style.background = color;
      piece.style.setProperty('--fall-duration', `${duration}s`);
      piece.style.setProperty('--drift-x', `${drift}px`);
      piece.style.setProperty('--rot', `${rot}deg`);
      piece.style.animationDelay = `${delay}s`;

      container.appendChild(piece);
    }

    document.body.appendChild(container);
    setTimeout(() => {
      container.remove();
    }, 4000);
  }

  updateGlobalWalletPills() {
    const confirmedGold = this.blocklySystem?.playerGold !== undefined ? this.blocklySystem.playerGold : 0;
    const confirmedXP = this.blocklySystem?.playerXP !== undefined ? this.blocklySystem.playerXP : 0;
    const offsets = this.rewardBubbleSystem?.getPendingOffsets?.() || { pendingXP: 0, pendingGold: 0 };

    const goldCount = Math.max(0, confirmedGold - offsets.pendingGold);
    const xpCount = Math.max(0, confirmedXP - offsets.pendingXP);
    const xpPerLevel = 200;
    const playerLevel = Math.max(1, Math.floor(xpCount / xpPerLevel) + 1);
    const currentLevelXP = xpCount % xpPerLevel;
    const xpPercent = Math.min(100, Math.round((currentLevelXP / xpPerLevel) * 100));

    // 1. Header Hero Bar elements (Top-Left)
    const headerGold = document.getElementById('header-hero-gold');
    const headerXp = document.getElementById('header-hero-xp');
    const headerXpFill = document.getElementById('header-xp-fill');
    const headerLevel = document.getElementById('header-hero-level');
    if (headerGold) headerGold.innerText = `${goldCount}`;
    if (headerXp) headerXp.innerText = `${currentLevelXP}/${xpPerLevel} XP`;
    if (headerXpFill) headerXpFill.style.width = `${xpPercent}%`;
    if (headerLevel) headerLevel.innerText = `Nv. ${playerLevel}`;

    // 2. Backpack Wallet Pills
    const pocketGold = document.getElementById('pocket-wallet-gold');
    const pocketXp = document.getElementById('pocket-wallet-xp');
    if (pocketGold) pocketGold.innerText = `${goldCount}`;
    if (pocketXp) pocketXp.innerText = `Nv. ${playerLevel} (${currentLevelXP}/${xpPerLevel} XP)`;

    // 3. DIY Workbench Wallet Pills
    const diyGold = document.getElementById('diy-wallet-gold');
    const diyXp = document.getElementById('diy-wallet-xp');
    if (diyGold) diyGold.innerText = `${goldCount}`;
    if (diyXp) diyXp.innerText = `${xpCount}`;
  }

  /**
   * Registra uma recompensa confirmada uma única vez (XP, moedas e/ou itens)
   * e dispara a comemoração no mapa com bolhas de sabão.
   */
  grantReward({
    xp = 0,
    gold = 0,
    items = [],
    alreadyCreditedCurrency = false,
    alreadyAddedItems = [],
    originWorldPos = null,
    onComplete = null
  } = {}) {
    const safeXP = Math.max(0, Math.floor(Number(xp) || 0));
    const safeGold = Math.max(0, Math.floor(Number(gold) || 0));

    if (!alreadyCreditedCurrency && this.blocklySystem) {
      if (safeXP > 0) this.blocklySystem.playerXP = (this.blocklySystem.playerXP || 0) + safeXP;
      if (safeGold > 0) this.blocklySystem.playerGold = (this.blocklySystem.playerGold || 0) + safeGold;
    }

    const confirmedItems = [];
    const refusedItems = [];

    if (Array.isArray(alreadyAddedItems)) {
      for (const entry of alreadyAddedItems) {
        if (entry && entry.success && entry.item) {
          confirmedItems.push({
            item: entry.item,
            slotIndex: entry.slotIndex,
            isNew: Boolean(entry.isNew),
            addedCount: entry.addedCount || 1,
            previousCount: entry.previousCount || 0
          });
        }
      }
    }

    if (Array.isArray(items) && this.inventorySystem) {
      for (const req of items) {
        if (!req || !req.id) continue;
        const addRes = this.inventorySystem.addItem(req.id, req.count || 1, req.metadata || { name: req.name || req.id });
        if (addRes && addRes.success && addRes.item) {
          confirmedItems.push({
            item: addRes.item,
            slotIndex: addRes.slotIndex,
            isNew: Boolean(addRes.isNew),
            addedCount: addRes.addedCount || (req.count || 1),
            previousCount: addRes.previousCount || 0
          });
        } else {
          refusedItems.push({
            request: req,
            reason: addRes?.reason || 'Sua bolsa está cheia!'
          });
        }
      }
    }

    if (safeXP > 0 || safeGold > 0 || confirmedItems.length > 0) {
      this.rewardBubbleSystem?.enqueue({
        xp: safeXP,
        gold: safeGold,
        items: confirmedItems,
        originWorldPos,
        onComplete
      });
    } else {
      this.updateGlobalWalletPills();
      if (typeof onComplete === 'function') {
        try {
          onComplete();
        } catch (err) {
          console.error('Erro no onComplete de grantReward:', err);
        }
      }
    }

    return {
      xp: safeXP,
      gold: safeGold,
      items: confirmedItems,
      refusedItems
    };
  }

  triggerRewardFlight(xp = 0, gold = 0, items = []) {
    this.grantReward({
      xp,
      gold,
      items,
      alreadyCreditedCurrency: false
    });
  }

  populateAssetDrawer() {
    const grid = document.getElementById('tile-drawer-grid');
    const tabsContainer = document.getElementById('category-tabs');
    const dragonLvlSelector = document.getElementById('dragon-level-selector');
    const dragonLvlInput = document.getElementById('input-dragon-level');
    const dragonLvlBadge = document.getElementById('dragon-level-display-badge');
    const btnLvlDec = document.getElementById('btn-dragon-lvl-dec');
    const btnLvlInc = document.getElementById('btn-dragon-lvl-inc');
    if (!grid || !tabsContainer) return;

    // Collapsible Collider & Camera/Blur config panels (for more Asset Drawer space)
    const bindCollapsiblePanel = (headerId, bodyId, chevronId, panelId) => {
      const header = document.getElementById(headerId);
      const body = document.getElementById(bodyId);
      const chevron = document.getElementById(chevronId);
      const panel = document.getElementById(panelId);
      if (!header || !body || header.dataset.collapsibleBound) return;
      header.dataset.collapsibleBound = '1';
      header.addEventListener('click', () => {
        const isHidden = body.style.display === 'none';
        body.style.display = isHidden ? '' : 'none';
        if (chevron) chevron.style.transform = isHidden ? 'rotate(90deg)' : '';
        if (panel) panel.classList.toggle('collapsed', !isHidden);
      });
    };
    bindCollapsiblePanel('collider-panel-toggle-header', 'collider-panel-body', 'collider-panel-chevron', 'collider-panel');
    bindCollapsiblePanel('camera-panel-toggle-header', 'camera-settings-body', 'camera-panel-chevron', 'camera-settings-panel');

    // Dragon Level Controls Setup
    const updateDragonLevelUI = (lvl) => {
      const clamped = Math.max(1, Math.min(100, parseInt(lvl, 10) || 1));
      if (dragonLvlInput) dragonLvlInput.value = clamped;
      if (dragonLvlBadge) dragonLvlBadge.innerText = `Nv. ${clamped}`;
      this.editorController.setDragonPlacementLevel(clamped);

      document.querySelectorAll('.dragon-preset-btn').forEach(btn => {
        btn.classList.toggle('active', parseInt(btn.dataset.lvl, 10) === clamped);
      });
    };

    if (dragonLvlInput) {
      dragonLvlInput.addEventListener('input', (e) => updateDragonLevelUI(e.target.value));
      dragonLvlInput.addEventListener('change', (e) => updateDragonLevelUI(e.target.value));
    }
    if (btnLvlDec) {
      btnLvlDec.addEventListener('click', () => {
        const cur = parseInt(dragonLvlInput?.value || 1, 10);
        updateDragonLevelUI(cur - 1);
      });
    }
    if (btnLvlInc) {
      btnLvlInc.addEventListener('click', () => {
        const cur = parseInt(dragonLvlInput?.value || 1, 10);
        updateDragonLevelUI(cur + 1);
      });
    }
    document.querySelectorAll('.dragon-preset-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const lvl = parseInt(btn.dataset.lvl, 10);
        updateDragonLevelUI(lvl);
      });
    });

    const checkDragonSelectorVisibility = (tileId) => {
      if (dragonLvlSelector) {
        dragonLvlSelector.style.display = this.assetLoader.getTileMetadata(tileId)?.isDragon ? 'flex' : 'none';
      }
    };

    const searchInput = document.getElementById('input-asset-search');
    let activeCategory = 'All';

    const renderGrid = (filterCat = 'All') => {
      activeCategory = filterCat;
      grid.innerHTML = '';
      const query = (searchInput?.value || '').trim().toLowerCase().replace(/[\s_-]+/g, '');
      const tiles = this.assetLoader.overworldTiles.filter(
        (tile) => {
          const isLiquid = tile.category === 'Water' || tile.isMagma;
          if (tile.editorHidden) return false;
          if (!(filterCat === 'All' || (isLiquid ? filterCat === 'Liquids' : tile.category === filterCat))) return false;
          if (!query) return true;
          const haystack = `${tile.name || ''} ${tile.id || ''} ${tile.src || ''}`.toLowerCase().replace(/[\s_-]+/g, '');
          return haystack.includes(query);
        }
      );

      tiles.forEach((tile) => {
        const card = document.createElement('div');
        card.className = `tile-card ${this.editorController.selectedTileId === tile.id ? 'selected' : ''}`;
        card.dataset.id = tile.id;

        const previewBox = document.createElement('div');
        previewBox.className = 'tile-preview-box';

        const img = document.createElement('img');
        const isNpcTile = tile.id.startsWith('npc_') || tile.id.startsWith('char_') || (tile.isCharacter && (tile.characterType === 'npc' || tile.characterType === 'hero'));
        if (isNpcTile) {
          img.src = this.getNpcPortrait(tile.id);
        } else if (tile.waterfall) {
          const thumbnail = document.createElement('canvas');
          thumbnail.width = 64;
          thumbnail.height = 96;
          this.tileMap.drawWaterfallColumn(thumbnail.getContext('2d'), 8, 0, 2, tile, true, 48);
          img.src = thumbnail.toDataURL();
          card.title = 'Arraste no mapa do topo até a base';
          img.style.imageRendering = 'auto';
        } else {
          img.src = tile.previewSrc || tile.src || tile.frames?.[0];
          img.loading = 'lazy';
          if (tile.isIslandArt) img.style.imageRendering = 'auto';
        }
        img.alt = tile.name;
        img.draggable = false;
        if (!tile.waterfall && tile.src && !tile.src.startsWith('data:')) {
          card.title = `${tile.name} — ${String(tile.src).split('/').pop()}`;
        }
        previewBox.appendChild(img);

        const name = document.createElement('div');
        name.className = 'tile-name';
        name.innerText = tile.name;

        card.appendChild(previewBox);
        card.appendChild(name);

        if (tile.isAnimated) {
          const badge = document.createElement('span');
          badge.className = 'animated-badge';
          badge.innerText = 'ANIM';
          card.appendChild(badge);
        } else if (tile.isCharacter) {
          const badge = document.createElement('span');
          badge.className = 'character-badge';
          badge.innerText = tile.characterType === 'player' ? 'SPAWN' : (tile.isDragon || tile.characterType === 'dragon' ? 'DRAGÃO' : (tile.characterType === 'hero' ? 'HERÓI' : (tile.characterType === 'enemy' ? 'GUARDA' : 'NPC')));
          card.appendChild(badge);
        }

        if (tile.collider && tile.collider.enabled) {
          const colBadge = document.createElement('span');
          colBadge.className = 'collider-badge';
          colBadge.innerText = tile.isInvisibleAsset ? 'BARREIRA' : 'COL';
          card.appendChild(colBadge);
        }

        card.draggable = true;
        card.addEventListener('dragstart', (e) => {
          e.dataTransfer.effectAllowed = 'copyMove';
          e.dataTransfer.setData('application/x-drawer-tile', tile.id);
          e.dataTransfer.setData('text/plain', `drawer:${tile.id}`);
          this._draggingDrawerTileId = tile.id;
          card.style.opacity = '0.6';
        });
        card.addEventListener('dragend', () => {
          this._draggingDrawerTileId = null;
          card.style.opacity = '';
        });

        card.addEventListener('click', () => {
          document.querySelectorAll('.tile-card').forEach((c) => c.classList.remove('selected'));
          card.classList.add('selected');
          this.editorController.setSelectedTile(tile.id);
          checkDragonSelectorVisibility(tile.id);

          const statusTile = document.getElementById('status-tile');
          if (statusTile) statusTile.innerText = tile.name;

          window.dispatchEvent(new CustomEvent('tile-collider-selected', { detail: { tileId: tile.id } }));

          // Switch back to brush tool if eraser or eyedropper was active
          if (tile.waterfall || this.editorController.activeTool === 'eraser') {
            this.editorController.setTool('brush');
            document.querySelectorAll('.tool-btn').forEach((b) => b.classList.remove('active'));
            document.getElementById('tool-brush')?.classList.add('active');
          }
        });

        grid.appendChild(card);
      });
    };

    // Category Tabs click
    tabsContainer.querySelectorAll('.cat-tab').forEach((tab) => {
      if (tab.dataset.tabBound) return;
      tab.dataset.tabBound = '1';
      tab.addEventListener('click', () => {
        tabsContainer.querySelectorAll('.cat-tab').forEach((t) => t.classList.remove('active'));
        tab.classList.add('active');
        renderGrid(tab.dataset.cat);
        checkDragonSelectorVisibility(this.editorController.selectedTileId);
      });
    });

    if (searchInput) {
      searchInput.oninput = () => renderGrid(activeCategory);
    }

    renderGrid('All');
    checkDragonSelectorVisibility(this.editorController.selectedTileId);
  }

  triggerAutoSave(broadcastNow = true) {
    if (this._suspendAutoSave) return;
    if (this.npcManager) {
      this.npcManager.syncFromTileMap(this.tileMap, this.mode === 'edit');
    }
    if (broadcastNow || this.mode === 'edit') {
      this.hasUnsavedMapChanges = true;
    }
    this.updateSaveIndicator('saving');
    clearTimeout(this.saveTimeout);
    this.saveTimeout = setTimeout(() => {
      this.saveGameToStorage(false, broadcastNow);
    }, 250);
  }

  async saveGameToStorage(instant = false, broadcastMap = false, { syncCloud = false } = {}) {
    if (this._suspendAutoSave) return { success: false, reason: 'resetting' };
    if (!this.isGameLoaded) return { success: false, reason: 'not_loaded' };
    // Após o logout, pagehide/visibilitychange não podem regravar o save local sem userId (isso fazia a conta voltar do zero).
    if (this.exitingToHome && !this._exitSaving) return { success: false, reason: 'exiting' };
    try {
      const isIndoorNow = Boolean(this.indoorSceneManager?.isIndoor);
      if (isIndoorNow && this.indoorSceneManager.activeSceneId) {
        this.indoorSceneManager.savedIndoorMaps.set(this.indoorSceneManager.activeSceneId, this.tileMap.toJSON());
      }
      // NEVER overwrite the overworld map or save indoor coordinates as the player's overworld spawn!
      const mapData = (isIndoorNow && this.indoorSceneManager.savedOverworldJSON)
        ? this.indoorSceneManager.savedOverworldJSON
        : this.tileMap.toJSON();
      const savePlayerX = (isIndoorNow && this.indoorSceneManager.savedReturnPos)
        ? this.indoorSceneManager.savedReturnPos.x
        : this.player.x;
      const savePlayerY = (isIndoorNow && this.indoorSceneManager.savedReturnPos)
        ? (this.indoorSceneManager.savedReturnPos.y + 36)
        : this.player.y;
      const payload = {
        map: mapData,
        player: {
          x: Math.round(savePlayerX),
          y: Math.round(savePlayerY),
          scale: this.player.scale || 1.0,
          heroId: this.player.heroId || 'char_wolf_hunter_m',
          onboardingCompleted: this.player.onboardingCompleted ?? true,
          tutorialCompleted: this.player.tutorialCompleted ?? true,
          clothingState: this.player.clothingState || 'intact',
          wardrobeVersion: WARDROBE_VERSION
        },
        inventory: {
          items: this.inventorySystem.getItems(),
          eggs: this.inventorySystem.getEggs()
        },
        dragons: {
          party: this.dragonManager.getParty(),
          formation: this.dragonManager.activeFormation,
          activeDragonId: this.dragonManager.getActiveDragon()?.id,
          mode: this.dragonManager.mode
        },
        farming: this.farmingSystem?.toJSON?.() || null,
        codingProgress: {
          completedLessons: Array.from(this.blocklySystem.completedLessons),
          luaMastery: this.blocklySystem.getLuaMasteryReport?.(this.luaPuzzleManager) || null,
          unlockedAssets: Array.from(this.blocklySystem.unlockedAssets),
          unlockedRecipes: Array.from(this.craftingSystem.unlockedRecipeIds),
          playerXP: this.blocklySystem.playerXP,
          playerGold: this.blocklySystem.playerGold
        },
        luaPuzzles: this.luaPuzzleManager ? this.luaPuzzleManager.exportState() : null,
        indoorMaps: this.indoorSceneManager ? this.indoorSceneManager.exportSavedIndoors() : {},
        placedObjects: this.extractPlayerPlacedObjects ? this.extractPlayerPlacedObjects(mapData) : [],
        unlockedFeatures: this.featureUnlockManager ? this.featureUnlockManager.exportState() : [],
        ownedOutfits: this.cromosShop ? this.cromosShop.exportState() : ['top_tee'],
        storyProgress: this.storyManager ? this.storyManager.exportState() : {},
        activeHero: this.player.heroId,
        customAvatar: this.player.customAvatarConfig || null,
        userId: this.supabaseClient?.user?.id || null,
        savedAt: Date.now()
      };

      // Modo Visitante Parental: salva APENAS a reorganização de objetos colocados pelo filho e interiores
      if (this.isParentVisitorMode && this.parentVisitChildUid) {
        const resOrg = await this.supabaseClient?.saveParentIslandOrganization?.(
          this.parentVisitChildUid,
          payload.placedObjects,
          payload.indoorMaps
        );
        if (resOrg?.success) {
          this.updateSaveIndicator('saved', 'Ilha do Filho');
        }
        return resOrg || { success: false };
      }

      // Proteção P2P: quando visitando a ilha de um amigo, não sobrescreve o save local/nuvem com o mapa do Host
      if (this.firebaseClient?.isVisitingFriendIsland) {
        return { success: true, skipped: 'visiting_friend_island' };
      }

      // 1. Persistência contínua 100% local no IndexedDB (sem custo/cota no Firestore)
      // Salva apenas o diff (delta) sobre defaultWorldMap.json (~2-50 KB) em vez do mapa inteiro (8.6 MB)
      const mapDiff = this._canonicalWorldMap
        ? TileMap.computeMapDiff(mapData, this._canonicalWorldMap)
        : null;
      const localPayload = mapDiff
        ? { ...payload, map: null, mapDiff }
        : payload;
      const res = await this.storageManager.saveGame(localPayload);

      // 2. Edições de mapa locais (broadcast P2P/local apenas; publicação oficial via Exportar JSON -> defaultWorldMap.json)
      if (!isIndoorNow && (broadcastMap || this.hasUnsavedMapChanges) && this.supabaseClient) {
        this.hasUnsavedMapChanges = false;
        this.supabaseClient.broadcastMapUpdate(mapData);
      }

      const currentAuthUid = this.supabaseClient?.user?.id || null;
      const canSyncCloud = Boolean(
        this.supabaseClient &&
        !this.supabaseClient.user?.isGuest &&
        this.supabaseClient.isValidUUID?.(currentAuthUid) &&
        this._cloudSaveLoadedForUid === currentAuthUid
      );

      // 3. Modo Local-First: autosaves nunca escrevem no Firestore; apenas marcam pendência para o botão Salvar
      if (!syncCloud) {
        if (res && res.success) {
          if (canSyncCloud) {
            this._hasPendingCloudSync = true;
            this.updateSaveIndicator('dirty', res.storage || 'IndexedDB');
          } else {
            this.updateSaveIndicator('saved', res.storage || 'IndexedDB');
          }
        } else {
          this.updateSaveIndicator('error');
        }
        return { success: Boolean(res?.success), localOnly: true };
      }

      // 4. Sincronização manual na nuvem (disparada apenas pelo botão Salvar no cabeçalho / Ctrl+S)
      if (!canSyncCloud) {
        const isGuest = !currentAuthUid || Boolean(this.supabaseClient?.user?.isGuest);
        this.updateSaveIndicator(res?.success ? 'saved' : 'error', res?.storage || 'IndexedDB');
        return { success: Boolean(res?.success), localOnly: true, isGuest };
      }

      this.lastCloudSaveTime = Date.now();
      const cloudRes = await this.supabaseClient.saveCloudGame(payload, true);
      const mapPublished = false;

      if (cloudRes?.success) {
        this._hasPendingCloudSync = false;
        this.updateSaveIndicator('saved', 'Firebase Cloud');
        return { success: true, cloudSynced: true, mapPublished };
      }

      this._hasPendingCloudSync = true;
      this.updateSaveIndicator('error');
      return { success: false, localSaved: Boolean(res?.success), reason: cloudRes?.reason || 'cloud_error' };
    } catch (err) {
      console.warn('Failed to save to StorageManager:', err);
      this.updateSaveIndicator('error');
      return { success: false, reason: err?.message || 'exception' };
    }
  }

  async saveGameToCloudManual() {
    if (!this.isGameLoaded || this._isManualCloudSaving) return;
    if (this.firebaseClient?.isVisitingFriendIsland) {
      this.showToast('Você está visitando a ilha de um amigo. Volte para sua ilha para salvar.');
      return;
    }

    this._isManualCloudSaving = true;
    this.updateSaveIndicator('saving');
    try {
      const result = await this.saveGameToStorage(true, false, { syncCloud: true });
      if (result?.cloudSynced) {
        soundFX?.playPop?.(0.9);
        this.showToast(
          result.mapPublished
            ? 'Mapa oficial e progresso salvos na nuvem!'
            : 'Progresso salvo na nuvem com sucesso!'
        );
      } else if (result?.isGuest && result?.success) {
        soundFX?.playPop?.(0.8);
        this.showToast('Salvo localmente neste navegador! Entre na sua conta para salvar na nuvem.');
      } else if (result?.localSaved) {
        this.showToast(`Salvo no dispositivo! Não foi possível sincronizar com a nuvem agora (${result.reason || 'erro'}).`);
      } else {
        this.showToast('Não foi possível salvar agora. Tente novamente.');
      }
    } finally {
      this._isManualCloudSaving = false;
    }
  }

  updateSaveIndicator(state, engine = 'IndexedDB') {
    const indicator = document.getElementById('save-status');
    if (indicator) {
      if (state === 'saving') {
        indicator.className = 'save-status saving';
        indicator.innerHTML = `
          <span class="save-dot pulse"></span>
          <span>Salvando...</span>
        `;
      } else if (state === 'dirty') {
        indicator.className = 'save-status saving';
        indicator.innerHTML = `
          <span class="save-dot"></span>
          <span>Local</span>
        `;
      } else if (state === 'saved') {
        indicator.className = 'save-status saved';
        indicator.innerHTML = `
          <span class="save-dot"></span>
          <span>Salvo</span>
        `;
      } else if (state === 'error') {
        indicator.className = 'save-status error';
        indicator.innerHTML = `
          <span class="save-dot red"></span>
          <span>Falha no Save</span>
        `;
      }
    }

    const saveBtn = document.getElementById('btn-manual-save-cloud');
    if (!saveBtn) return;
    const labelEl = saveBtn.querySelector('.save-cloud-label');
    saveBtn.classList.remove('dirty', 'saving', 'error');

    if (state === 'saving') {
      saveBtn.classList.add('saving');
      saveBtn.disabled = true;
      if (labelEl) labelEl.textContent = 'Salvando...';
      saveBtn.title = 'Enviando progresso para a nuvem...';
    } else if (state === 'dirty') {
      saveBtn.classList.add('dirty');
      saveBtn.disabled = false;
      if (labelEl) labelEl.textContent = 'Salvar';
      saveBtn.title = 'Progresso salvo localmente. Clique para salvar na nuvem (Ctrl+S)';
    } else if (state === 'error') {
      saveBtn.classList.add('error');
      saveBtn.disabled = false;
      if (labelEl) labelEl.textContent = 'Salvar';
      saveBtn.title = 'Salvo localmente — clique para tentar sincronizar com a nuvem';
    } else {
      saveBtn.disabled = false;
      if (labelEl) labelEl.textContent = 'Salvo';
      saveBtn.title = engine === 'Firebase Cloud'
        ? 'Progresso sincronizado na nuvem! Clique para salvar novamente (Ctrl+S)'
        : 'Progresso salvo! Clique para sincronizar na nuvem (Ctrl+S)';
    }
  }

  async loadGameFromStorage() {
    try {
      const LOAD_TIMEOUT = Symbol('LOAD_TIMEOUT');
      const withLoadTimeout = (promise, ms, label) => Promise.race([
        promise,
        new Promise((resolve) => setTimeout(() => {
          console.warn(`[WorldSync] ${label} excedeu ${ms}ms — usando fallback local.`);
          resolve(LOAD_TIMEOUT);
        }, ms))
      ]);
      const urlParams = new URLSearchParams(window.location.search);
      const forceUrlReset = urlParams.get('reset') === '1';
      if (forceUrlReset) {
        try {
          const uidForReset = this.supabaseClient?.user?.id || '';
          if (uidForReset) {
            localStorage.removeItem(`kidslearn_onboarding_done_${uidForReset}`);
            localStorage.removeItem(`kidslearncode_solved_lua_puzzles_v1_${uidForReset}`);
            localStorage.removeItem(`kidslearncode_lua_puzzle_stars_v1_${uidForReset}`);
          }
          localStorage.removeItem('kidslearncode_tutorial_completed');
          localStorage.removeItem('kidslearncode_coding_tour_done');
          localStorage.removeItem('kidslearn_custom_avatar');
          localStorage.removeItem('kidslearn_active_hero');
          localStorage.removeItem('kidslearncode_solved_lua_puzzles_v1');
          localStorage.removeItem('kidslearncode_lua_puzzle_stars_v1');
          urlParams.delete('reset');
          const cleanSearch = urlParams.toString();
          window.history.replaceState(window.history.state, '', `${window.location.pathname}${cleanSearch ? `?${cleanSearch}` : ''}${window.location.hash}`);
        } catch (_) {}
      }

      const rawLocalData = forceUrlReset
        ? null
        : await withLoadTimeout(this.storageManager.loadGame().catch(() => null), 4000, 'storageManager.loadGame');
      let data = rawLocalData === LOAD_TIMEOUT ? null : rawLocalData;

      // Busca o mapa oficial empacotado via Vercel CDN (reaproveitando cache HTTP) em paralelo com o save do jogador
      let defaultMap = null;
      const defaultMapPromise = fetch('src/data/defaultWorldMap.json', { cache: 'default' })
        .then(r => (r.ok ? r.json() : null))
        .catch(() => null);

      let localNewerThanCloud = false;
      if (this.supabaseClient) {
        const currentUid = (!this.supabaseClient.user?.isGuest && this.supabaseClient.user?.id)
          ? this.supabaseClient.user.id
          : null;
        const isUserLoggedIn = Boolean(currentUid);
        const [cloudDataResult, defaultMapResult] = await Promise.allSettled([
          (isUserLoggedIn && !forceUrlReset) ? withLoadTimeout(this.supabaseClient.loadCloudGame(), 6000, 'loadCloudGame') : Promise.resolve(null),
          defaultMapPromise
        ]);

        const cloudTimedOut = cloudDataResult.status === 'fulfilled' && cloudDataResult.value === LOAD_TIMEOUT;
        const cloudLoadOk = cloudDataResult.status === 'fulfilled' && !cloudTimedOut;
        const cloudData = cloudLoadOk ? cloudDataResult.value : null;
        defaultMap = defaultMapResult.status === 'fulfilled' ? defaultMapResult.value : null;

        if (isUserLoggedIn && cloudLoadOk) {
          this._cloudSaveLoadedForUid = currentUid;
        } else if (cloudTimedOut) {
          console.warn('[WorldSync] Timeout ao carregar nuvem — bloqueando sobrescrita automática do Firestore nesta sessão.');
        }

        if (cloudData) {
          // Local só é considerado do mesmo usuário se possuir userId explícito igual ao UID logado
          const localSameUser = Boolean(data?.userId && currentUid && data.userId === currentUid);
          const localTime = Number(data?.savedAt || 0);
          const rawUpdatedAt = cloudData.updatedAt;
          let parsedUpdatedAt = 0;
          if (rawUpdatedAt) {
            if (typeof rawUpdatedAt.toMillis === 'function') {
              parsedUpdatedAt = rawUpdatedAt.toMillis();
            } else if (typeof rawUpdatedAt.seconds === 'number') {
              parsedUpdatedAt = rawUpdatedAt.seconds * 1000;
            } else if (typeof rawUpdatedAt === 'number') {
              parsedUpdatedAt = rawUpdatedAt;
            } else {
              const dt = Date.parse(String(rawUpdatedAt));
              parsedUpdatedAt = Number.isNaN(dt) ? 0 : dt;
            }
          }
          const cloudTime = Number(cloudData.savedAt || parsedUpdatedAt || 0);

          const cloudResetNonce = cloudData.resetNonce ? String(cloudData.resetNonce) : null;
          let isFreshCloudReset = false;
          if (cloudResetNonce && currentUid) {
            try {
              const seenNonce = localStorage.getItem(`kidslearn_reset_nonce_${currentUid}`);
              if (seenNonce !== cloudResetNonce) {
                isFreshCloudReset = true;
                localStorage.setItem(`kidslearn_reset_nonce_${currentUid}`, cloudResetNonce);
                localStorage.removeItem(`kidslearn_onboarding_done_${currentUid}`);
                localStorage.removeItem('kidslearncode_tutorial_completed');
                localStorage.removeItem('kidslearncode_coding_tour_done');
                localStorage.removeItem('kidslearn_custom_avatar');
                localStorage.removeItem('kidslearn_active_hero');
                localStorage.removeItem('kidslearncode_solved_lua_puzzles_v1');
                localStorage.removeItem('kidslearncode_lua_puzzle_stars_v1');
              }
            } catch (_) {}
          }

          if (isFreshCloudReset || !data || !localSameUser || cloudTime >= localTime) {
            if (isFreshCloudReset || !data || !localSameUser) {
              data = { ...cloudData, userId: currentUid, savedAt: cloudTime || Date.now() };
              if (isFreshCloudReset) {
                data.map = null;
                data.mapDiff = null;
                data.placedObjects = [];
                data.indoorMaps = {};
                if (this.tutorialManager) this.tutorialManager.isCompleted = false;
                if (this.luaPuzzleManager) {
                  this.luaPuzzleManager.importState({ solvedIds: [], efficiencyStars: [] });
                }
                if (this.storyManager) {
                  this.storyManager.importState?.({});
                }
              }
            } else {
              data.userId = currentUid;
              data.savedAt = Math.max(cloudTime, localTime);
              if (cloudData.player) data.player = cloudData.player;
              if (cloudData.inventory) data.inventory = cloudData.inventory;
              if (cloudData.dragons) data.dragons = cloudData.dragons;
              if (cloudData.farming) data.farming = cloudData.farming;
              if (cloudData.codingProgress) data.codingProgress = cloudData.codingProgress;
              if (cloudData.activeHero) data.activeHero = cloudData.activeHero;
              if (cloudData.customAvatar) data.customAvatar = cloudData.customAvatar;
              if (Array.isArray(cloudData.unlockedFeatures)) data.unlockedFeatures = cloudData.unlockedFeatures;
              if (Array.isArray(cloudData.ownedOutfits)) data.ownedOutfits = cloudData.ownedOutfits;
              if (Array.isArray(cloudData.placedObjects)) data.placedObjects = cloudData.placedObjects;
              if (cloudData.indoorMaps && typeof cloudData.indoorMaps === 'object') data.indoorMaps = cloudData.indoorMaps;
              if (cloudData.storyProgress && typeof cloudData.storyProgress === 'object') data.storyProgress = cloudData.storyProgress;
              if (cloudData.luaPuzzles && typeof cloudData.luaPuzzles === 'object') data.luaPuzzles = cloudData.luaPuzzles;
            }
          } else if (localSameUser && localTime > cloudTime) {
            // Progresso local no IndexedDB é mais recente que a nuvem: mantém o local e sinaliza pendência no botão Salvar
            localNewerThanCloud = true;
          }
        } else if (isUserLoggedIn && data?.userId && data.userId === currentUid) {
          // Existe progresso local para esta conta ainda não enviado à nuvem
          localNewerThanCloud = true;
        } else if (isUserLoggedIn && cloudLoadOk && data?.userId && data.userId !== currentUid) {
          // Conta nova sem save na nuvem não herda o save local de outro jogador
          // neste navegador — era isso que pulava cutscene, diálogos e tutorial.
          data = null;
          this.storyManager?.importState?.({});
          if (this.tutorialManager) this.tutorialManager.isCompleted = false;
          try {
            localStorage.removeItem('kidslearncode_tutorial_completed');
            localStorage.removeItem('kidslearncode_coding_tour_done');
            localStorage.removeItem('kidslearn_custom_avatar');
            localStorage.removeItem('kidslearn_active_hero');
          } catch (_) {}
        }
      } else {
        defaultMap = await defaultMapPromise;
      }

      // VERSIONAMENTO AUTOMÁTICO DO MAPA (worldVersion) + COMPACTAÇÃO VIA mapDiff:
      // Compara [Cache Local (IndexedDB), defaultWorldMap.json (Vercel CDN)],
      // preservando 100% das modificações do jogador em formato delta (KB em vez de 8.6 MB)!
      const hasLegacyFullMap = Boolean(
        data?.map?.layers?.ground &&
        (data.map.layers.ground instanceof Map
          ? data.map.layers.ground.size > 0
          : (typeof data.map.layers.ground === 'object' && Object.keys(data.map.layers.ground).length > 0))
      );
      const hasMapDiff = Boolean(data?.mapDiff && data.mapDiff.format === 'map_diff_v1');
      const localVersion = hasMapDiff
        ? Number(data.mapDiff.baseWorldVersion || data.mapDiff.worldVersion || 1)
        : (hasLegacyFullMap ? Number(data?.map?.worldVersion || 1) : 0);
      const defaultVersion = defaultMap ? Number(defaultMap.worldVersion || 1) : 0;

      let resolvedMap = null;
      let shouldPersistCompact = false;
      let shouldReapplyPlacedObjects = false;

      if (!data && defaultMap) {
        resolvedMap = defaultMap;
        data = {
          id: 'active_save',
          userId: this.supabaseClient?.user?.id || null,
          map: null,
          mapDiff: null,
          player: {
            ...(defaultMap.spawnPoint ? { x: defaultMap.spawnPoint.x, y: defaultMap.spawnPoint.y } : { x: 1792, y: 0 }),
            scale: 1.0,
            level: 1,
            xp: 0,
            gold: 100,
            onboardingCompleted: false,
            tutorialCompleted: false,
            clothingState: 'intact'
          },
          inventory: { items: [], eggs: [] },
          dragons: { party: [], formation: [], activeDragonId: null },
          codingProgress: { completedLessons: [], unlockedAssets: [] },
          ownedOutfits: [],
          placedObjects: [],
          indoorMaps: {},
          activeHero: 'char_wolf_hunter_m',
          savedAt: Date.now()
        };
        if (forceUrlReset) {
          if (this.tutorialManager) this.tutorialManager.isCompleted = false;
          this.luaPuzzleManager?.importState?.({ solvedIds: [], efficiencyStars: [] });
          this.storyManager?.importState?.({});
        }
        shouldPersistCompact = true;
      } else if (data && defaultMap) {
        if (hasMapDiff) {
          if (defaultVersion > localVersion) {
            console.log(`[WorldSync] Mapa atualizado automaticamente via default_world_update (v${defaultVersion} > local v${localVersion}) preservando objetos do jogador`);
            resolvedMap = TileMap.applyMapDiff(defaultMap, data.mapDiff, { preservePlayerPlacedOnly: true });
            data.map = null;
            data.mapDiff = TileMap.computeMapDiff(resolvedMap, defaultMap);
            data.savedAt = Math.max(data.savedAt || 0, Date.now());
            shouldPersistCompact = true;
            shouldReapplyPlacedObjects = true;
          } else {
            resolvedMap = TileMap.applyMapDiff(defaultMap, data.mapDiff);
          }
        } else if (hasLegacyFullMap) {
          if (defaultVersion > localVersion) {
            console.log(`[WorldSync] Mapa legado atualizado via default_world_update (v${defaultVersion} > local v${localVersion}) preservando objetos do jogador`);
            const legacyPlaced = this.extractPlayerPlacedObjects ? this.extractPlayerPlacedObjects(data.map) : [];
            if (legacyPlaced.length > 0 && (!Array.isArray(data.placedObjects) || data.placedObjects.length === 0)) {
              data.placedObjects = legacyPlaced;
            }
            resolvedMap = defaultMap;
            data.map = null;
            data.mapDiff = null;
            data.savedAt = Math.max(data.savedAt || 0, Date.now());
            shouldPersistCompact = true;
            shouldReapplyPlacedObjects = true;
          } else {
            // Migra automaticamente o save legado (8.6 MB) para mapDiff compacto preservando 100% do mapa
            resolvedMap = data.map;
            data.mapDiff = TileMap.computeMapDiff(data.map, defaultMap);
            data.map = null;
            shouldPersistCompact = true;
          }
        } else {
          // Sem mapa local (ex.: novo dispositivo carregado da nuvem ou reset)
          resolvedMap = defaultMap;
          data.map = null;
          data.mapDiff = null;
          shouldReapplyPlacedObjects = true;
          shouldPersistCompact = true;
        }
      } else if (data) {
        resolvedMap = data.map ? data.map : data;
      }

      if (data && shouldPersistCompact) {
        await withLoadTimeout(this.storageManager.saveGame(data).catch(() => null), 4000, 'storageManager.saveGame');
      }

      if (data) {
        // 1. Restaurar TileMap
        const mapPayload = resolvedMap || (data.map ? data.map : data);
        this._canonicalWorldMap = defaultMap || null;
        if (this.tileMap.fromJSON(mapPayload)) {
          if (shouldReapplyPlacedObjects && Array.isArray(data.placedObjects) && data.placedObjects.length > 0) {
            this.applyPlayerPlacedObjects(data.placedObjects);
          }
          if (this.updatePlayCameraZoomUI) {
            this.updatePlayCameraZoomUI(this.getPlatformPlayCameraZoom());
          }
          if (this.mode === 'play') {
            this.camera.zoom = this.getPlatformPlayCameraZoom();
          }
          if (this.npcManager) {
            this.npcManager.syncFromTileMap(this.tileMap);
          }
          // Respawn diário à 00:00 (Brasília) de pedras, árvores e recursos nas 3 ilhas elementais
          this.checkAndRunDailyElementalRespawn(false).catch(() => {});
          this.startDailyElementalRespawnWatcher();
        }

        // 2. Restaurar Player & Roupas (customAvatar)
        this._hasRestoredPlayerPosition = false;
        if (data.player) {
          if (Number.isFinite(data.player.x) && Number.isFinite(data.player.y)) {
            this.player.x = data.player.x;
            this.player.y = data.player.y;
            this._hasRestoredPlayerPosition = true;
            if (this.camera) {
              this.camera.follow(this.player.x + 32, this.player.y + 32, 1.0);
            }
          }
          if (data.player.scale) {
            this.player.setScale(data.player.scale);
          }
          const looksLikeFreshReset = Number(data.player.level || 1) <= 1
            && Number(data.player.xp || 0) === 0
            && !(data.codingProgress?.completedLessons?.length);
          if (data.player.onboardingCompleted !== undefined) {
            this.player.onboardingCompleted = Boolean(data.player.onboardingCompleted);
          } else {
            this.player.onboardingCompleted = !looksLikeFreshReset;
          }
          if (data.player.tutorialCompleted !== undefined) {
            this.player.tutorialCompleted = Boolean(data.player.tutorialCompleted);
          } else {
            this.player.tutorialCompleted = !looksLikeFreshReset;
          }
          let localStoredAvatar = null;
          try {
            const rawLocal = localStorage.getItem('kidslearn_custom_avatar');
            if (rawLocal) localStoredAvatar = JSON.parse(rawLocal);
          } catch (_) {}

          const loadedCustomAvatar = data.customAvatar || data.player.customAvatar || localStoredAvatar || null;
          if (loadedCustomAvatar) {
            this.player.customAvatarConfig = loadedCustomAvatar;
            try {
              localStorage.setItem('kidslearn_custom_avatar', JSON.stringify(loadedCustomAvatar));
            } catch (e) {}
          }
          if (data.player.clothingState) {
            this.player.clothingState = data.player.clothingState;
          }
          const hId = data.activeHero || data.player.heroId || (this.player.customAvatarConfig ? 'custom_avatar' : 'char_wolf_hunter_m');
          if (hId === 'custom_avatar' && this.player.customAvatarConfig) {
            this.player.setCustomAvatar(this.player.customAvatarConfig);
          } else {
            this.player.setHero(hId);
          }
          if (this.updateHeroHeaderBadge) {
            this.updateHeroHeaderBadge(hId);
          }
        }
        if (!this._hasRestoredPlayerPosition && this.tileMap?.spawnPoint) {
          this.player.setSpawn(this.tileMap.spawnPoint.x, this.tileMap.spawnPoint.y);
          this._hasRestoredPlayerPosition = true;
          if (this.camera) {
            this.camera.follow(this.player.x + 32, this.player.y + 32, 1.0);
          }
        }

        // 3. Restaurar Inventário & Mochila
        let hadLegacyAstraEgg = false;
        let hadLegacyAstraItem = false;
        if (data.inventory) {
          if (data.inventory.items && Array.isArray(data.inventory.items)) {
            // Filtra ferramentas manuais legadas (removidas na Fase 0) e impede Astra de ficar como item na aba Itens
            this.inventorySystem.items = data.inventory.items.filter(item => {
              if (!item) return false;
              const idStr = String(item.id || '');
              const assetStr = String(item.assetId || '');
              if (idStr.startsWith('tool_') || assetStr.startsWith('tool_')) return false;
              if (this.inventorySystem.isAstraEntry?.(item)) {
                hadLegacyAstraItem = true;
                return false;
              }
              return true;
            });
          }
          if (data.inventory.eggs && Array.isArray(data.inventory.eggs)) {
            // Remove eventuais ovos legados da Astra e migra para a aba Dragões
            this.inventorySystem.eggs = data.inventory.eggs.filter(egg => {
              if (!egg) return false;
              if (this.inventorySystem.isAstraEntry?.(egg)) {
                hadLegacyAstraEgg = true;
                return false;
              }
              return true;
            });
          }
          this.inventorySystem.notify();
        }

        // 4. Restaurar Dragões
        if (data.farming && this.farmingSystem) {
          this.farmingSystem.fromJSON(data.farming);
        }
        if (data.dragons) {
          if (data.dragons.party && Array.isArray(data.dragons.party) && data.dragons.party.length > 0) {
            this.dragonManager.dragonParty = data.dragons.party;
          }
          if (data.dragons.formation && Array.isArray(data.dragons.formation)) {
            this.dragonManager.activeFormation = data.dragons.formation;
          }
          if (data.dragons.activeDragonId) {
            this.dragonManager.setActiveDragon(data.dragons.activeDragonId);
          }
          if (data.dragons.mode) {
            this.dragonManager.setMode(data.dragons.mode);
          }
          this.updateDragonQuickHUD?.();
          this.updateDragonSkillBar?.();
        }

        // 5. Restaurar Progresso de Código Blockly / Lua e Receitas Desbloqueadas
        if (data.codingProgress) {
          if (data.codingProgress.completedLessons && Array.isArray(data.codingProgress.completedLessons)) {
            this.blocklySystem.completedLessons = new Set(data.codingProgress.completedLessons);
            this.blocklySystem.syncUnlockedAssetsFromCompletedLessons();
            this.blocklySystem.completedLessons.forEach(lessonId => {
              const lesson = this.blocklySystem.lessons.find(l => l.id === lessonId);
              if (lesson?.unlockedAssetId && lesson.unlockedAssetId !== 'dragon_mythic_lua') {
                this.craftingSystem.unlockRecipe(lesson.unlockedAssetId);
              }
              (lesson?.extraUnlockedAssetIds || []).forEach(id => this.craftingSystem.unlockRecipe(id));
            });
          }
          if (data.codingProgress.unlockedAssets && Array.isArray(data.codingProgress.unlockedAssets)) {
            data.codingProgress.unlockedAssets.forEach(id => {
              if (String(id || '').startsWith('tool_') || id === 'dragon_mythic_lua') return;
              this.blocklySystem.unlockedAssets.add(id);
              this.craftingSystem.unlockRecipe(id);
            });
          }
          if (data.codingProgress.unlockedRecipes && Array.isArray(data.codingProgress.unlockedRecipes)) {
            data.codingProgress.unlockedRecipes.forEach(id => {
              if (String(id || '').startsWith('tool_') || id === 'dragon_mythic_lua') return;
              this.craftingSystem.unlockRecipe(id);
            });
          }
          if (data.codingProgress.playerXP !== undefined) {
            this.blocklySystem.playerXP = data.codingProgress.playerXP;
          }
          if (data.codingProgress.playerGold !== undefined) {
            this.blocklySystem.playerGold = data.codingProgress.playerGold;
          }
        }

        // 5b. Restaurar Interiores (Casa do Jogador) e Puzzles Lua
        if (this.luaPuzzleManager) {
          if (data.luaPuzzles && typeof data.luaPuzzles === 'object') {
            this.luaPuzzleManager.importState(data.luaPuzzles);
          } else {
            this.luaPuzzleManager.importState(null);
          }
        }
        if (data.indoorMaps && this.indoorSceneManager) {
          this.indoorSceneManager.importSavedIndoors(data.indoorMaps);
        }
        if (this.featureUnlockManager) {
          if (Array.isArray(data.unlockedFeatures)) {
            this.featureUnlockManager.importState(data.unlockedFeatures);
          }
          this.featureUnlockManager.syncFromProgress(this.blocklySystem, this.inventorySystem, this.dragonManager, true, this.storyManager);
          this.featureUnlockManager.applyToHUD(this.mode);
        }

        if (data.storyProgress && this.storyManager) {
          this.storyManager.importState(data.storyProgress);
          this.astraAwakening?.syncAltarStateWithStory?.();
        } else if (this.storyManager && data.player?.onboardingCompleted === false) {
          // Save resetado/novo sem história: limpa flags em memória de outra sessão,
          // senão bússola/eclipse antigos pulam os diálogos de chegada.
          this.storyManager.importState({});
        }
        if (this.cromosShop) {
          this.cromosShop.importState(data.ownedOutfits, data.player?.wardrobeVersion);
          this.cromosShop.restrictEquippedClothes(this.player?.customAvatarConfig);
        }
        // Restaura o cais de quem já concluiu a antiga lição ou já estava viajando antes da atualização.
        const completed = this.blocklySystem?.completedLessons;
        if (localVersion > 0 && localVersion < LUA_PIER_WORLD_VERSION && this.player?.onboardingCompleted &&
            this.tutorialManager?.getPlayerIsland(this.player) !== 'ilha_lua') {
          completed?.add(LUA_PIER_LESSON_ID);
        }
        if (completed?.has(LUA_PIER_LESSON_ID) || this.storyManager?.isAct1Ready(this.blocklySystem, this.dragonManager)?.ready) {
          buildLuaPier(this.tileMap);
        }
        if (completed?.has(GLACIAL_WELL_LESSON_ID)) {
          buildFixedStructure(this.tileMap, GLACIAL_WELL);
        }
        // Migração automática do Mapa da Ilha para saves anteriores que já despertaram Sylva ou têm dragões
        if (
          this.storyManager &&
          typeof data.storyProgress?.mapReceived !== 'boolean' &&
          !this.storyManager.mapReceived &&
          (this.blocklySystem?.completedLessons?.has('casco_01_incubator') || (this.dragonManager?.getParty?.()?.length || 0) > 0)
        ) {
          this.storyManager.mapReceived = true;
        }
        this.updateMinimapVisibility?.();
        // Moradia tenda->casa: migra save antigo e sincroniza a estrutura do lote
        this.syncPlayerHousing?.();
        // Propósitos/impressora: migração sem retroagir progresso
        this.runPurposeMigration?.();
        // Migração automática: se havia ovo/item legado da Astra ou se Astra já despertou, garante Astra na aba Dragões
        if (
          this.dragonManager &&
          !this.dragonManager.getAstraDragon?.() &&
          (hadLegacyAstraEgg || this.storyManager?.astraAwakened || (hadLegacyAstraItem && !this.storyManager?.astraTrialPending))
        ) {
          this.dragonManager.adoptHatchedDragon?.('dragon_mythic_lua');
          this.updateDragonQuickHUD?.(true);
          this.updateDragonSkillBar?.();
          this.inventorySystem?.notify?.();
        }
        const isCloud = this.supabaseClient && !this.supabaseClient.user?.isGuest;
        this._hasPendingCloudSync = Boolean(isCloud && localNewerThanCloud);
        if (this._hasPendingCloudSync) {
          this.updateSaveIndicator('dirty', this.storageManager.useFallback ? 'localStorage' : 'IndexedDB');
        } else {
          this.updateSaveIndicator('saved', isCloud ? 'Firebase Cloud' : (this.storageManager.useFallback ? 'localStorage' : 'IndexedDB'));
        }
      }
    } catch (err) {
      console.warn('Failed to load game from StorageManager:', err);
    } finally {
      // Moradia deriva das missões em qualquer caminho de load (conta
      // nova, save antigo ou erro no meio): sem Bambu 6, sem casa.
      try { this.syncPlayerHousing?.(); } catch (_) {}
      this.isGameLoaded = true;
    }
  }

  spawnPlayerAtLuaDock() {
    if (!this.player) return;
    const ts = this.tileMap?.tileSize || 64;
    const dockX = LUA_FERRY_PORT.tx * ts;
    const dockY = LUA_FERRY_PORT.ty * ts;
    this.player.x = dockX;
    this.player.y = dockY;
    this.player.direction = 'west';
    if (this.dragonManager?.isFollowing?.()) {
      this.dragonManager.x = dockX;
      this.dragonManager.y = dockY;
    }
    if (this.camera) {
      this.camera.follow(this.player.x + 32, this.player.y + 32, 1.0);
    }
    if (this.biomeWeatherController) {
      this.biomeWeatherController.biomeCheckCooldown = 0;
    }
  }

  updateMinimapVisibility() {
    const minimapHud = document.getElementById('minimap-hud');
    if (!minimapHud) return;
    const isEdit = this.mode === 'edit';
    const hasMap = Boolean(this.storyManager?.mapReceived);
    if (isEdit || !hasMap) {
      minimapHud.style.display = 'none';
      if (this.minimap?.isExpanded) {
        this.minimap.setExpanded(false);
      }
    } else {
      minimapHud.style.display = 'block';
    }
  }

  toggleLantern() {
    if (!this.storyManager?.lanternReceived) {
      return false;
    }
    const isStormIsland = !this.indoorSceneManager?.isInIndoorScene?.() &&
      this.tutorialManager?.getPlayerIsland?.(this.player) === 'ilha_tempestade';
    if (isStormIsland) {
      this.isFullLightActive = false;
      soundFX.playErrorBuzz?.();
      this.tutorialManager?.updateLanternButtonState?.(this.player);
      this.showToast('O magnetismo da Ilha Tempestuosa interfere na bateria da lanterna!', 3600);
      return false;
    }
    this.isFullLightActive = !this.isFullLightActive;
    soundFX.playPop?.(this.isFullLightActive ? 1.3 : 0.95);
    this.updateStatusBarShortcuts?.(true);
    this.tutorialManager?.updateLanternButtonState?.(this.player);
    this.showToast(this.isFullLightActive ? 'Lanterna ativada [L]' : 'Lanterna desligada [L]', 2400);
    return true;
  }

  openAdminTestPanel() {
    if (!this.isAdminUser()) {
      this.showToast('Acesso restrito ao Administrador.');
      return;
    }
    if (!this.adminTestPanelModal) {
      this.adminTestPanelModal = new AdminTestPanelModal(this);
    }
    this.adminTestPanelModal.open();
  }

  openAdminNpcEditor(npcId = null) {
    if (!this.isAdminUser()) {
      this.showToast('Acesso restrito ao Administrador.');
      return;
    }
    if (!this.adminNpcEditorModal) {
      this.adminNpcEditorModal = new AdminNpcEditorModal(this);
    }
    if (npcId && Object.hasOwn(MASTER_NPC_CONFIGS, npcId)) {
      this.adminNpcEditorModal.editCharacter(npcId, false);
    } else {
      this.adminNpcEditorModal.open();
    }
  }

  async syncNpcAppearances() {
    await loadBundledNpcAppearances();
    if (this.isAdminUser()) {
      const drafts = loadAdminNpcDrafts();
      if (Object.keys(drafts).length > 0) {
        applyNpcAppearanceOverrides(drafts);
      }
    }
    this.npcManager?.refreshAppearancesFromRegistry?.();
  }

  isAdminUser() {
    const email = this.supabaseClient?.user?.email?.toLowerCase().trim();
    const adminEmails = ['rennancr93@gmail.com', 'breno25@gmail.com'];
    return Boolean(email && adminEmails.includes(email));
  }

  updateAdminAndModeUI() {
    const isEdit = this.mode === 'edit';
    const isAdmin = this.isAdminUser();
    // Editor liberado para admin também no mobile; o CSS usa esta classe para
    // abrir as exceções do bloqueio mobile só para contas admin.
    const allowEditor = isAdmin;
    document.body.classList.toggle('admin-editor-allowed', isAdmin);

    // Se o usuário não for admin e de alguma forma estiver em modo edit, força retorno imediato para play mode
    if (!allowEditor && this.mode === 'edit') {
      this.mode = 'play';
      const btnPlay = document.getElementById('btn-mode-play');
      const btnEdit = document.getElementById('btn-mode-edit');
      if (btnPlay) btnPlay.classList.add('active');
      if (btnEdit) btnEdit.classList.remove('active');
      const statusMode = document.getElementById('status-mode');
      if (statusMode) statusMode.innerText = 'PLAY';
    }

    document.body.classList.toggle('edit-mode-active', this.mode === 'edit');

    // 0. Seletor de Modo (Jogar / Editor): Visível APENAS para administradores (desktop e mobile)
    const modeToggle = document.getElementById('mode-toggle') || document.querySelector('.mode-toggle');
    if (modeToggle) {
      modeToggle.style.display = allowEditor ? 'flex' : 'none';
    }
    const btnModeEdit = document.getElementById('btn-mode-edit');
    if (btnModeEdit) {
      btnModeEdit.style.display = allowEditor ? 'inline-flex' : 'none';
    }
    const btnEditNpcs = document.getElementById('tool-edit-npcs');
    if (btnEditNpcs) {
      btnEditNpcs.style.display = allowEditor ? 'flex' : 'none';
    }
    const btnAdminQa = document.getElementById('tool-admin-qa');
    if (btnAdminQa) {
      btnAdminQa.style.display = allowEditor ? 'flex' : 'none';
    }
    if (!this._npcAppearancesSyncedForRole || this._npcAppearancesSyncedForRole !== (isAdmin ? 'admin' : 'user')) {
      this._npcAppearancesSyncedForRole = isAdmin ? 'admin' : 'user';
      this.syncNpcAppearances?.();
    }

    // 1. Badge de status de persistência (Apenas no Modo de Edição)
    const saveStatus = document.getElementById('save-status');
    if (saveStatus) {
      saveStatus.style.display = (isEdit && allowEditor) ? 'flex' : 'none';
    }

    // 1b. Minimap HUD: oculto no Modo de Edição ou enquanto o jogador ainda não recebeu o Mapa do Mestre Casco
    this.updateMinimapVisibility();

    // 2. Opções admin / desenvolvedor (Colliders, Save JSON, Load JSON, Clear Map)
    // Só devem aparecer no modo de edição para administradores autorizados
    const adminButtons = [
      'btn-toggle-colliders',
      'btn-vfx-settings',
      'btn-water-settings',
      'btn-save-json',
      'btn-load-json',
      'btn-clear-map'
    ];

    adminButtons.forEach((id) => {
      const el = document.getElementById(id);
      if (el) {
        el.style.display = (isEdit && allowEditor) ? 'inline-flex' : 'none';
      }
    });

    // 3. Header só mostra "Entrar" deslogado. Logado, nada ao lado do
    // perfil: o Sair fica dentro do modal do perfil do jogador.
    const cloudBtn = document.getElementById('btn-cloud-account');
    const labelEl = document.getElementById('cloud-account-label');
    const user = this.supabaseClient?.user;
    const isLogged = user && !user.isGuest;

    if (isLogged) {
      if (cloudBtn) cloudBtn.style.display = 'none';
    } else {
      if (cloudBtn) cloudBtn.style.display = 'inline-flex';
      if (labelEl) labelEl.innerText = 'Entrar';
    }

    // 4. Asset Drawer & Editor controls strictly hidden in Play Mode or for non-admins
    const assetDrawer = document.getElementById('asset-drawer');
    const btnToggleDrawer = document.getElementById('btn-toggle-drawer');
    const editorTools = document.getElementById('editor-tools');
    const playHint = document.getElementById('play-hint');

    if (!isEdit || !isAdmin) {
      document.body.classList.remove('editor-mode-active');
      if (assetDrawer) {
        assetDrawer.classList.add('collapsed');
        assetDrawer.style.display = 'none';
      }
      if (btnToggleDrawer) btnToggleDrawer.style.display = 'none';
      if (editorTools) editorTools.style.display = 'none';
      if (playHint) playHint.style.display = 'flex';
      const quickMountHud = document.getElementById('quick-actions-hud');
      if (quickMountHud) quickMountHud.style.display = 'flex';
      const isMounted = this.player?.isMounted && this.dragonManager?.isMounted();
      this.updateQuickMountHUD?.(isMounted);
      this.canvasWrapper?.classList.remove('editing');
    } else {
      document.body.classList.add('editor-mode-active');
      if (assetDrawer) {
        assetDrawer.classList.remove('collapsed');
        assetDrawer.style.display = 'flex';
      }
      if (btnToggleDrawer) btnToggleDrawer.style.display = 'flex';
      if (editorTools) editorTools.style.display = 'flex';
      if (playHint) playHint.style.display = 'none';
      const quickMountHud = document.getElementById('quick-actions-hud');
      if (quickMountHud) quickMountHud.style.display = 'none';
      this.canvasWrapper?.classList.add('editing');
      if (this.updateCanvasDimensions) {
        this.updateCanvasDimensions();
      }
    }
  }

  // ==========================================
  // Play Mode Interactive Objects & Placement
  // ==========================================

  getInventoryPlacementTile(item) {
    return getInventoryPlacementTile(this.assetLoader, item);
  }

  isTileIdMovable(tileId, meta = null) {
    if (!tileId || typeof tileId !== 'string') return false;
    const id = tileId.toLowerCase();
    if (meta?.isIslandArt && (meta.gridW > 1 || meta.gridH > 1)) return false;

    // 1. ITENS QUE NÃO SÃO POSSÍVEIS DE ARRASTAR (Regra Estrita):
    // Pisos, Chão e Terrenos
    if (
      id.startsWith('ground') || id.startsWith('floor') || id.startsWith('path') ||
      id.startsWith('road') || id.startsWith('terrain') || id.startsWith('water') ||
      id.startsWith('sand') || id.startsWith('grass') || id.startsWith('dirt') ||
      id.includes('cliff') || id.includes('lava') || id.includes('magma') || id.includes('water-animated')
    ) {
      return false;
    }

    // Pedras, Rochas e Minérios
    if (
      id.includes('rock') || id.includes('stone') || id.includes('boulder') ||
      id.includes('ore') || id.includes('pedra') || id.includes('rocha') ||
      id.includes('geode') || id.includes('mineral')
    ) {
      return false;
    }

    // Árvores, Troncos e Cepos (árvores e rochas permanecem fixas)
    if (
      id.includes('tree') || id.includes('trunk') || id.includes('stump') ||
      id.includes('arvore') || id.includes('tronco') || id.includes('pine') ||
      id.includes('palm') || id.includes('oak') || id.includes('birch') || id.includes('willow')
    ) {
      return false;
    }

    // Plantas grandes, Arbustos e Culturas fixas (Flores e Cogumelos agora são permitidos!)
    const isFlowerOrMushroom = (
      id.includes('flower') || id.includes('flor') ||
      id.includes('mushroom') || id.includes('cogumelo') ||
      id.includes('rose') || id.includes('tulip')
    );

    if (!isFlowerOrMushroom) {
      if (
        id.includes('plant') || id.includes('planta') || id.includes('bush') || id.includes('arbusto') ||
        id.includes('shrub') || id.includes('wheat') || id.includes('crop') || id.includes('herb') ||
        id.includes('foliage') || id.includes('leaf') || id.includes('cactus')
      ) {
        return false;
      }
    }

    // Casas, Construções, Paredes, Telhados, Cercas, Portões, Pontes e Estruturas
    if (
      id.includes('house') || id.includes('casa') || id.includes('building') ||
      id.includes('roof') || id.includes('wall') || id.includes('parede') ||
      id.includes('telhado') || id.includes('fence') || id.includes('cerca') ||
      id.includes('gate') || id.includes('portao') || id.includes('door') ||
      id.includes('porta') || id.includes('window') || id.includes('janela') ||
      id.includes('bridge') || id.includes('ponte') || id.includes('tower') ||
      id.includes('torre') || id.includes('pillar') || id.includes('coluna') ||
      id.includes('stairs') || id.includes('escada') || id.includes('castle') ||
      id.includes('chimney') || id.includes('well_') || id.includes('fountain')
    ) {
      return false;
    }

    // Personagens, Heróis, NPCs, Dragões e Colisores Invisíveis
    if (
      id.startsWith('invisible-collider') || id.startsWith('npc_') ||
      id.startsWith('char_') || id.startsWith('hero_') || id.includes('dragon')
    ) {
      return false;
    }

    // Metadados explícitos
    if (meta) {
      if (
        meta.isInvisibleAsset || meta.isTerrain || meta.isWall ||
        meta.isTree || meta.isRock || meta.isBuilding || meta.isFloor
      ) {
        return false;
      }
      if (meta.isVegetation && !isFlowerOrMushroom) {
        return false;
      }
      if (meta.isMovable === false) return false;
      if (meta.isMovable === true || meta.isItem || meta.isDraggable) return true;
    }

    // 2. ITENS QUE SÃO POSSÍVEIS DE ARRASTAR (Flores, Cogumelos, Itens, Baús, Caixas, Ovos, Ninhos, Barris, Mobília Solta):
    const isExplicitMovable = (
      isFlowerOrMushroom ||
      id.includes('chest') ||
      id.includes('crate') ||
      id.includes('box') ||
      id.includes('barrel') ||
      id.includes('egg') ||
      id.includes('nest') ||
      id.includes('bag') ||
      id.includes('item') ||
      id.includes('loot') ||
      id.includes('gem') ||
      id.includes('potion') ||
      id.includes('scroll') ||
      id.includes('coin') ||
      id.includes('chair') ||
      id.includes('table') ||
      id.includes('bench') ||
      id.includes('stool') ||
      id.includes('lantern') ||
      id.includes('torch') ||
      id.includes('bed') ||
      id.includes('sign') ||
      id.includes('pot') ||
      id.includes('jar') ||
      id.includes('vase') ||
      id.includes('statue') ||
      id.includes('furniture')
    );

    return isExplicitMovable;
  }

  isObjectLockedByOther(tx, ty) {
    if (!this.remoteLockedObjects) return false;
    const key = `${tx},${ty}`;
    const entry = this.remoteLockedObjects.get(key);
    if (!entry) return false;

    // Expira travas com mais de 30 segundos (failsafe)
    if (Date.now() - entry.timestamp > 30000) {
      this.remoteLockedObjects.delete(key);
      return false;
    }
    const myId = this.multiplayerClient?.playerId || 'local_player';
    return entry.playerId !== myId;
  }

  lockObject(tx, ty) {
    if (!this.remoteLockedObjects) this.remoteLockedObjects = new Map();
    const key = `${tx},${ty}`;
    const myId = this.multiplayerClient?.playerId || 'local_player';
    this.remoteLockedObjects.set(key, { playerId: myId, timestamp: Date.now() });

    const payload = { type: 'object_lock', tx, ty, playerId: myId };
    if (this.multiplayerClient && typeof this.multiplayerClient.sendCustomEvent === 'function') {
      this.multiplayerClient.sendCustomEvent(payload);
    } else if (this.supabaseClient && typeof this.supabaseClient.broadcastCustomEvent === 'function') {
      this.supabaseClient.broadcastCustomEvent(payload);
    }
  }

  unlockObject(tx, ty) {
    if (!this.remoteLockedObjects) return;
    const key = `${tx},${ty}`;
    this.remoteLockedObjects.delete(key);

    const myId = this.multiplayerClient?.playerId || 'local_player';
    const payload = { type: 'object_unlock', tx, ty, playerId: myId };
    if (this.multiplayerClient && typeof this.multiplayerClient.sendCustomEvent === 'function') {
      this.multiplayerClient.sendCustomEvent(payload);
    } else if (this.supabaseClient && typeof this.supabaseClient.broadcastCustomEvent === 'function') {
      this.supabaseClient.broadcastCustomEvent(payload);
    }
  }

  isTerrainSurfaceTile(tileId, tileMeta = null) {
    if (!tileId || typeof tileId !== 'string') return false;
    const id = tileId.toLowerCase();
    const meta = tileMeta || this.assetLoader?.getTileMetadata(tileId);
    if (meta?.isTerrain || meta?.isFloor) return true;
    return (
      id.startsWith('grass-') ||
      id.startsWith('high-grass-') ||
      id === 'tall-grass' ||
      id.startsWith('dirt-') ||
      id.startsWith('soil-') ||
      id.startsWith('sand-') ||
      id.startsWith('stone-path-') ||
      id.startsWith('cobble-') ||
      id.startsWith('flower-grass-')
    );
  }

  isInProtectedElementalIsland(tx, ty) {
    if (this.mode === 'edit') return false;
    if (this.indoorSceneManager?.isInIndoorScene?.()) return false;
    return Boolean(this.biomeWeatherController?.isProtectedElementalIsland?.(tx, ty, this.tileMap));
  }

  getBrasiliaDateKey() {
    try {
      const parts = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'America/Sao_Paulo',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit'
      }).formatToParts(new Date());
      const y = parts.find(p => p.type === 'year')?.value;
      const m = parts.find(p => p.type === 'month')?.value;
      const d = parts.find(p => p.type === 'day')?.value;
      if (y && m && d) return `${y}-${m}-${d}`;
    } catch {
      // fallback local date
    }
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  }

  async checkAndRunDailyElementalRespawn(isMidnightLive = false) {
    const STORAGE_KEY = 'kidslearncode_elemental_respawn_date';
    const todayKey = this.getBrasiliaDateKey();
    const lastKey = localStorage.getItem(STORAGE_KEY);

    if (!lastKey) {
      localStorage.setItem(STORAGE_KEY, todayKey);
      this._lastElementalRespawnDate = todayKey;
      return false;
    }
    if (lastKey === todayKey) {
      this._lastElementalRespawnDate = todayKey;
      return false;
    }

    // Novo dia (00:00 Brasília)! Restaura recursos (pedras, árvores, cristais, etc.) nas 3 ilhas elementais
    let sourceMap = this._canonicalWorldMap;
    if (!sourceMap || !sourceMap.layers) {
      try {
        const res = await fetch('src/data/defaultWorldMap.json', { cache: 'no-store' });
        if (res.ok) {
          sourceMap = await res.json();
          this._canonicalWorldMap = sourceMap;
        }
      } catch {
        return false;
      }
    }
    if (!sourceMap?.layers || !this.tileMap?.layers || !this.biomeWeatherController?.zoneBounds) return false;

    const boundsList = ['ilha_glacial', 'ilha_vulcanica', 'ilha_tempestade']
      .map(id => this.biomeWeatherController.zoneBounds[id])
      .filter(Boolean);
    const inElementalBounds = (tx, ty) => boundsList.some(
      b => tx >= b.minTx && tx <= b.maxTx && ty >= b.minTy && ty <= b.maxTy
    );

    const layersToRestore = ['ground', 'decor', 'solid', 'characters', 'overhead'];
    let restoredCount = 0;

    for (const layerName of layersToRestore) {
      const targetLayer = this.tileMap.layers[layerName];
      const srcLayer = sourceMap.layers[layerName];
      if (!targetLayer || !srcLayer) continue;

      // Remove apenas alterações antigas dentro das 3 ilhas elementais (preserva 100% a Ilha Lua!)
      for (const key of Array.from(targetLayer.keys())) {
        const [tx, ty] = key.split(',').map(Number);
        if (inElementalBounds(tx, ty)) {
          targetLayer.delete(key);
        }
      }

      // Reinsere os recursos e estruturas oficiais das 3 ilhas elementais
      for (const [key, cell] of Object.entries(srcLayer)) {
        const [tx, ty] = key.split(',').map(Number);
        if (inElementalBounds(tx, ty)) {
          targetLayer.set(key, structuredClone ? structuredClone(cell) : JSON.parse(JSON.stringify(cell)));
          restoredCount++;
        }
      }
    }

    this.tileMap.invalidateSpatialCaches();
    if (this.npcManager) {
      this.npcManager.syncFromTileMap(this.tileMap);
    }
    localStorage.setItem(STORAGE_KEY, todayKey);
    this._lastElementalRespawnDate = todayKey;
    this.triggerAutoSave();

    console.log(`[DailyRespawn] 00:00 (${todayKey}): ${restoredCount} células restauradas nas 3 Ilhas Elementais.`);
    if (isMidnightLive || restoredCount > 0) {
      this.showToast('Novo dia (00:00)! Pedras, árvores e recursos das 3 Ilhas Elementais deram respawn!', 5000);
    }
    return true;
  }

  startDailyElementalRespawnWatcher() {
    if (this._dailyRespawnTimer) return;
    this._lastElementalRespawnDate = this.getBrasiliaDateKey();
    this._dailyRespawnTimer = setInterval(() => {
      if (this.mode !== 'play') return;
      const nowKey = this.getBrasiliaDateKey();
      if (nowKey !== this._lastElementalRespawnDate) {
        this.checkAndRunDailyElementalRespawn(true).catch(() => {});
      }
    }, 30000);
  }

  isLargeFixedStructure(tileId, meta = null) {
    if (!tileId || typeof tileId !== 'string') return false;
    const id = tileId.toLowerCase();
    const gw = meta?.gridW || 1;
    const gh = meta?.gridH || 1;
    if (gw >= 2 || gh >= 2) return true;
    if (meta?.isBuilding) return true;
    return /(house|cottage|shop|ferry|boat|lighthouse|pier|bridge|cave|altar|generator|power_source|ruin_arch|forge|tent|construction_site|well|incubator|thunder_pillar|eternal_ice)/i.test(id);
  }

  isTileUnderConstruction(layerName, tx, ty, cell = this.tileMap.getTile(layerName, tx, ty)) {
    if (!cell) return false;
    const root = this.tileMap.getTile(layerName, cell.rootX ?? tx, cell.rootY ?? ty);
    const now = Date.now();
    const isActive = item => {
      const site = item?.extraProps?.constructionSite;
      return Boolean(site && (!site.finishAt || (site.revealAt || site.finishAt) > now));
    };
    return isActive(cell) || isActive(root) || Boolean(root?.stack?.some(isActive));
  }

  findMovableObjectAt(worldX, worldY) {
    const tx = Math.floor(worldX / this.tileMap.tileSize);
    const ty = Math.floor(worldY / this.tileMap.tileSize);

    // Regra estrita: o jogador NUNCA pode mover ou remover tiles/objetos originais criados pelo ADM/GM.
    // Qualquer item, objeto ou tile inserido pelo próprio jogador (extraProps.placedByPlayer === true)
    // pode ser movido ou recolhido de volta para a mochila em qualquer ilha ou dentro da casa!
    for (const layerName of ['solid', 'decor', 'ground']) {
      let top = this.tileMap.getTopStackedTile(layerName, tx, ty, this.assetLoader);
      if (!top) continue;

      const rootX = top.cellData.rootX ?? tx;
      const rootY = top.cellData.rootY ?? ty;
      if (rootX !== tx || rootY !== ty) {
        top = this.tileMap.getTopStackedTile(layerName, rootX, rootY, this.assetLoader);
        if (!top || top.isTopStacked) continue;
      }

      // Bloqueia absolutamente qualquer tile original do mapa do ADM/GM
      if (top.cellData?.extraProps?.placedByPlayer !== true) {
        continue;
      }
      // Moradia do jogador (tenda/casa do lote) não se move nem recolhe
      if (top.cellData?.extraProps?.playerHousing) {
        continue;
      }

      // Apenas obras em andamento não podem ser recolhidas antes de concluir
      if (this.isTileUnderConstruction(layerName, rootX, rootY, top.cellData)) {
        continue;
      }

      const inventoryItem = top.cellData.extraProps?.inventoryItem || {
        id: top.tileId,
        assetId: top.tileId,
        name: top.meta?.name || top.tileId
      };
      return { tx: rootX, ty: rootY, layerName, inventoryItem };
    }
    return null;
  }

  /**
   * Arrastar móvel dentro da moradia: a pegada INTEIRA precisa caber no
   * piso (nunca parede/preto/saída), sem cair sobre outro móvel nem no
   * tile do jogador. Era o furo que deixava móvel atravessar a parede.
   */
  isHouseDragPlacementValid(drag) {
    if (!drag || !this.indoorSceneManager?.isIndoor) return false;
    const meta = drag.meta || {};
    const rotated = drag.cell?.rotation === 90 || drag.cell?.rotation === 270;
    const w = (rotated ? meta.gridH : meta.gridW) || 1;
    const h = (rotated ? meta.gridW : meta.gridH) || 1;
    const { rooms, doorways } = this.indoorSceneManager.getActiveDioramaRooms();
    const sceneMeta = this.indoorSceneManager.activeSceneMeta || {};
    const exit = Number.isInteger(sceneMeta.exitTx)
      ? { tx: sceneMeta.exitTx, ty: sceneMeta.exitTy, width: sceneMeta.exitWidth || 1 }
      : null;
    if (!footprintInsideRooms(rooms, doorways, exit, drag.hoverTx, drag.hoverTy, w, h)) return false;
    const playerTx = Math.floor((this.player.x + 16) / 64);
    const playerTy = Math.floor((this.player.y + 32) / 64);
    for (let dy = 0; dy < h; dy++) {
      for (let dx = 0; dx < w; dx++) {
        const x = drag.hoverTx + dx;
        const y = drag.hoverTy + dy;
        if (x === playerTx && y === playerTy) return false;
        for (const layerName of ['solid', 'decor']) {
          const cell = this.tileMap.getTile(layerName, x, y);
          if (!cell?.tileId) continue;
          const ownCell = layerName === drag.layerName &&
            (cell.rootX ?? x) === drag.rootX && (cell.rootY ?? y) === drag.rootY;
          if (!ownCell) return false;
        }
      }
    }
    return true;
  }

  // ==========================================================================
  // Propósito obrigatório das missões: colocar/inserir/usar onde o mestre pediu
  // ==========================================================================

  purposeContext(npcId = null) {
    const npc = npcId
      ? Array.from(this.npcManager?.entities?.values() || []).find(e => e.id === npcId)
      : null;
    const scanRoots = (tileId) => {
      const found = [];
      for (const layerName of ['solid', 'decor']) {
        for (const cell of this.tileMap?.layers?.[layerName]?.values() || []) {
          if (cell?.tileId === tileId && cell.isRoot !== false &&
              Number.isInteger(cell.rootX) && Number.isInteger(cell.rootY)) {
            found.push({ tx: cell.rootX, ty: cell.rootY });
          }
        }
      }
      return found;
    };
    return {
      isIndoor: Boolean(this.indoorSceneManager?.isIndoor),
      sceneId: this.indoorSceneManager?.activeSceneId || null,
      npcTile: npc ? { tx: Math.floor(npc.anchorX / 64), ty: Math.floor(npc.anchorY / 64) } : null,
      incubatorTiles: scanRoots('prop_dragon_incubator'),
      altarTile: scanRoots('struct_lunar_altar')[0] || null
    };
  }

  pendingPurposeEntries() {
    return (this.storyManager?.pendingPurposes || []).map(entry => {
      const lesson = entry.kind === 'lesson'
        ? this.blocklySystem.lessons.find(l => l.id === entry.id)
        : null;
      return {
        ...entry,
        lesson,
        purpose: entry.kind === 'lesson' ? purposeForLesson(entry.id) : purposeForSideQuest(entry.id),
        assetId: entry.assetId || lesson?.unlockedAssetId || null
      };
    }).filter(e => e.purpose);
  }

  /**
   * Propósito pendente desta lição bloqueia reabrir a programação?
   * Só se o objeto já foi ganho (bolsa/cenário). Pendente sem objeto é
   * estado inconsistente: descarta e libera o Estúdio (bug Bambu 1).
   */
  pendingPurposeBlockingLesson(lessonId) {
    const entry = this.pendingPurposeEntries()
      .find(e => e.kind === 'lesson' && e.id === lessonId);
    if (!entry) return null;
    const placedAssetIds = [];
    for (const layerName of ['solid', 'decor', 'ground']) {
      for (const cell of this.tileMap?.layers?.[layerName]?.values() || []) {
        if (cell?.tileId && cell.isRoot !== false) placedAssetIds.push(cell.tileId);
      }
    }
    const blocks = pendingPurposeBlocksLesson({
      pending: entry,
      lessonId,
      assetId: entry.assetId || entry.lesson?.unlockedAssetId,
      completedLessons: this.blocklySystem?.completedLessons,
      inventoryIds: (this.inventorySystem?.getItems?.() || []).map(i => i.id),
      placedAssetIds,
      housingStage: this.storyManager?.housingStage
    });
    if (blocks) return entry;
    this.storyManager?.removePendingPurpose('lesson', lessonId);
    this.triggerAutoSave?.();
    return null;
  }

  startPendingPurpose(kind, id, assetId, masterName = '') {
    const purpose = kind === 'lesson' ? purposeForLesson(id) : purposeForSideQuest(id);
    if (!purpose) return false;
    this.storyManager?.addPendingPurpose(kind, id, assetId);
    const ask = masterName ? `${masterName}: ${purpose.objective}!` : `${purpose.objective}!`;
    this.showToast(ask, 6000);
    this.tutorialManager?.updateQuestTrackerHUD?.();
    this.triggerAutoSave?.();
    return true;
  }

  isNearPlacedPrinter() {
    if (this.indoorSceneManager?.isIndoor) return false;
    const ptx = Math.floor((this.player.x + 32) / 64);
    const pty = Math.floor((this.player.y + 32) / 64);
    for (const cell of this.tileMap?.layers?.solid?.values() || []) {
      if (cell?.tileId === PRINTER_ASSET_ID && cell.isRoot !== false &&
          Math.hypot((cell.rootX ?? ptx) - ptx, (cell.rootY ?? pty) - pty) <= 3) {
        return true;
      }
    }
    return false;
  }

  checkPurposeByPlacement(assetId, tx, ty) {
    for (const entry of this.pendingPurposeEntries()) {
      if (String(entry.assetId || '').toLowerCase() !== String(assetId || '').toLowerCase()) continue;
      const ctx = this.purposeContext(entry.lesson?.npcId || null);
      if (isPurposeZoneValid(entry.purpose, tx, ty, ctx)) {
        this.fulfillPurpose(entry);
        return true;
      }
      this.showToast(`Quase! ${entry.purpose.objective}.`, 4200);
      return false;
    }
    return false;
  }

  checkPurposeByAction(action) {
    const entry = this.pendingPurposeEntries().find(e => e.purpose.action === action);
    if (!entry) return false;
    this.fulfillPurpose(entry);
    return true;
  }

  fulfillPurpose(entry) {
    this.storyManager?.removePendingPurpose(entry.kind, entry.id);
    soundFX.playFanfare?.();
    this.player?.spawnCraftPoof?.();
    if (entry.kind === 'sidequest') {
      this.showToast('Propósito cumprido! Missão do herói concluída de verdade.', 4800);
      this.tutorialManager?.updateQuestTrackerHUD?.();
      this.triggerAutoSave?.();
      return;
    }
    const lesson = this.blocklySystem.finalizeLesson(entry.id);
    if (!lesson) return;
    this.craftingSystem?.unlockRecipe(lesson.unlockedAssetId);
    (lesson.extraUnlockedAssetIds || []).forEach(id => this.craftingSystem?.unlockRecipe(id));
    this.onLessonFullyCompleted(lesson.id);
    this.grantReward({
      xp: lesson.rewardXP,
      gold: lesson.rewardGold,
      alreadyCreditedCurrency: true,
      alreadyAddedItems: []
    });
    this.showToast(`Missão concluída: ${lesson.title}! Próxima lição liberada.`, 5200);
    this.tutorialManager?.updateQuestTrackerHUD?.();
    this.triggerAutoSave?.();
  }

  /**
   * Migração da entrega de propósitos (idempotente, sem retroagir):
   * impressora na bolsa de quem já fez o Bambu 2 e objeto salvo em
   * parede/preto/porta de interior volta para a bolsa com aviso.
   */
  runPurposeMigration() {
    let changed = false;
    // Correção da impressora (02/01/2027): na primeira entrada, toda
    // impressora colocada na pegada antiga volta para a bolsa (exatamente
    // uma), sem reabrir missão concluída nem apagar propósito pendente.
    if (this.storyManager && !this.storyManager.hasSeenStoryBeat(PRINTER_RETURN_BEAT)) {
      this.storyManager.markStoryBeatSeen(PRINTER_RETURN_BEAT);
      changed = true;
      let returnedPrinters = extractPlacedPrinters(this.tileMap?.layers);
      for (const json of this.indoorSceneManager?.savedIndoorMaps?.values() || []) {
        returnedPrinters += extractPlacedPrinters(json?.layers);
      }
      if (returnedPrinters > 0) {
        this.tileMap?.invalidateSpatialCaches?.();
        const inBag = this.inventorySystem.getItems()
          .find(item => item.id === PRINTER_ASSET_ID);
        if (!inBag) {
          this.inventorySystem.addItem(PRINTER_ASSET_ID, 1, { name: PRINTER_NAME });
        } else if ((inBag.count || 1) !== 1) {
          inBag.count = 1;
          this.inventorySystem.notify?.();
        }
        this.showToast('Sua Impressora 3D voltou para a bolsa com o visual novo! Insira ela fora da moradia, onde você quiser.', 6500);
      }
    }
    const printerPlaced = Array.from(this.tileMap?.layers?.solid?.values() || [])
      .some(cell => cell?.tileId === PRINTER_ASSET_ID);
    if (needsPrinterMigration({
      completedLessons: this.blocklySystem.completedLessons,
      pendingIds: (this.storyManager?.pendingPurposes || []).map(e => e.id),
      inventoryIds: (this.inventorySystem.getItems() || []).map(i => i.id),
      printerPlaced
    })) {
      const addRes = this.inventorySystem.addItem(PRINTER_ASSET_ID, 1, { name: PRINTER_NAME });
      if (addRes.success) {
        this.storyManager.addPendingPurpose('lesson', 'bambu_02_table', PRINTER_ASSET_ID);
        this.showToast('Novidade: sua Impressora 3D chegou na bolsa! Insira ela fora da moradia, onde quiser, e interaja para criar.', 6500);
        changed = true;
      }
    }

    const gridOf = (tileId) => {
      const meta = this.assetLoader?.getTileMetadata?.(tileId);
      return { w: meta?.gridW || 1, h: meta?.gridH || 1 };
    };
    let returned = 0;
    for (const [sceneId, json] of this.indoorSceneManager?.savedIndoorMaps?.entries() || []) {
      const tpl = INDOOR_TEMPLATES[sceneId];
      if (!tpl?.isDiorama || !json?.layers) continue;
      const layout = sceneId === 'house'
        ? this.indoorSceneManager.getHouseRoomsLayout()
        : { rooms: [{ x0: tpl.originX || 0, y0: tpl.originY || 0, w: tpl.width, h: tpl.height }], doorways: [] };
      const exit = Number.isInteger(tpl.exitTx)
        ? { tx: tpl.exitTx, ty: tpl.exitTy, width: tpl.exitWidth || 1 }
        : null;
      for (const bad of findInvalidIndoorObjects(json.layers, layout.rooms, layout.doorways, exit, gridOf)) {
        // Só objetos do jogador voltam; mobília original da cena fica.
        if (bad.cell.extraProps?.placedByPlayer !== true) continue;
        const { w, h } = gridOf(bad.tileId);
        const rotated = bad.cell.rotation === 90 || bad.cell.rotation === 270;
        for (let dy = 0; dy < (rotated ? w : h); dy++) {
          for (let dx = 0; dx < (rotated ? h : w); dx++) {
            delete json.layers[bad.layerName][`${bad.tx + dx},${bad.ty + dy}`];
          }
        }
        const item = bad.cell.extraProps?.inventoryItem || { id: bad.tileId, name: bad.tileId };
        this.inventorySystem.addItem(item.id || bad.tileId, 1, { name: item.name || bad.tileId });
        returned++;
        changed = true;
      }
    }
    if (returned > 0) {
      this.showToast(`${returned} objeto(s) estavam em parede ou área inválida e voltaram para sua bolsa.`, 6000);
    }
    if (changed) this.triggerAutoSave?.();
    return changed;
  }

  /** Efeitos que já existiam ao concluir uma lição (dragão, moradia, Ato 1). */
  onLessonFullyCompleted(completedLessonId) {
    if (completedLessonId === 'casco_01_incubator' && this.dragonManager) {
      const alreadyHasForest = (this.dragonManager.getParty?.() || []).some(d => d.id === 'dragon_land_forest');
      if (!alreadyHasForest && typeof this.dragonManager.adoptHatchedDragon === 'function') {
        const adoptedSylva = this.dragonManager.adoptHatchedDragon('dragon_land_forest');
        if (adoptedSylva) {
          this.dragonManager.mode = 'follow';
          this.dragonManager.x = this.player.x + 48;
          this.dragonManager.y = this.player.y;
          this.dragonManager.spawnSummonParticles?.(this.dragonManager.x, this.dragonManager.y, adoptedSylva);
          soundFX.playFanfare?.();
          this.updateDragonQuickHUD?.();
          this.updateDragonSkillBar?.();
          this.showToast('Seu 1º Dragão despertou: Sylva, a Guardiã da Floresta! Pressione [F] para montar ou [1]-[4] para usar habilidades!', 6000);
          setTimeout(() => {
            this.triggerStoryBeatOnce?.('beat_sylva_awakened', () => {
              if (this.storyManager && !this.storyManager.mapReceived) {
                this.storyManager.mapReceived = true;
                this.triggerAutoSave?.();
                if (typeof this.tutorialManager?.playMapRevealAnimation === 'function') {
                  this.tutorialManager.playMapRevealAnimation(() => {
                    this.updateMinimapVisibility?.();
                  });
                } else {
                  this.updateMinimapVisibility?.();
                }
                this.showToast('Você recebeu o Mapa da Ilha do Mestre Casco! Clique no minimapa ou pressione [M] para expandir.', 5200);
              }
            });
          }, 950);
        }
      }
    }
    if (completedLessonId === 'bambu_05_tent' || completedLessonId === 'bambu_06_cottage') {
      this.storyManager.housingStage = housingStageForLessons(this.blocklySystem.completedLessons);
      this.syncPlayerHousing({ announce: true });
    }
    this.featureUnlockManager?.onLessonCompleted(completedLessonId, {
      storyManager: this.storyManager,
      blocklySystem: this.blocklySystem,
      dragonManager: this.dragonManager
    });
    this.featureUnlockManager?.applyToHUD(this.mode);
    if (
      completedLessonId !== 'casco_01_incubator' &&
      this.storyManager?.isAct1Ready?.(this.blocklySystem, this.dragonManager)?.ready &&
      !this.storyManager.hasSeenStoryBeat('beat_act1_ready')
    ) {
      setTimeout(() => {
        this.triggerStoryBeatOnce?.('beat_act1_ready');
      }, 950);
    }
    const liveRes = this.liveLuaExecutor?.executeForLesson(completedLessonId, {
      tileMap: this.tileMap,
      overworldJSON: this.indoorSceneManager?.isIndoor ? this.indoorSceneManager.savedOverworldJSON : null,
      player: this.player,
      soundFX,
      onStep: () => this.player.spawnCraftPoof?.(),
      onComplete: (ev) => {
        if (ev?.lessonId === 'takuna_final_harmony' && this.storyManager) {
          if (!this.storyManager.astraAwakened && !this.storyManager.astraTrialPending) {
            setTimeout(() => {
              this.astraAwakening?.startAwakeningSequence?.();
            }, 450);
          }
        }
        this.triggerAutoSave();
      }
    });
    if (liveRes?.triggered && liveRes.description) {
      this.showToast(liveRes.description, 4500);
    }
  }

  /** Zona do propósito destacada no chão, no estilo da área amarela. */
  drawPurposeZone(ctx) {
    const pending = this.pendingPurposeEntries()[0];
    if (!pending) return;
    const ts = this.tileMap?.tileSize || 64;
    const purposeCtx = this.purposeContext(pending.lesson?.npcId || null);
    let rects = [];
    if (purposeCtx.isIndoor && (pending.purpose.zone === 'moradia' || pending.purpose.zone === 'iglu')) {
      const { rooms } = this.indoorSceneManager.getActiveDioramaRooms();
      rects = rooms.map(r => ({ tx: r.x0, ty: r.y0, w: r.w, h: r.h }));
    } else if (!purposeCtx.isIndoor) {
      const rect = purposeZoneCenter(pending.purpose, purposeCtx);
      if (rect) rects = [rect];
    }
    if (!rects.length) return;
    const pulse = 0.5 + 0.5 * Math.sin(performance.now() / 320);
    ctx.save();
    for (const rect of rects) {
      const x = rect.tx * ts;
      const y = rect.ty * ts;
      const w = rect.w * ts;
      const h = rect.h * ts;
      ctx.fillStyle = `rgba(250, 204, 21, ${0.16 + pulse * 0.12})`;
      ctx.strokeStyle = '#eab308';
      ctx.lineWidth = 4;
      ctx.setLineDash([14, 10]);
      ctx.lineDashOffset = -(performance.now() / 40) % 24;
      if (typeof ctx.roundRect === 'function') {
        ctx.beginPath();
        ctx.roundRect(x + 4, y + 4, w - 8, h - 8, 18);
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.fillRect(x + 4, y + 4, w - 8, h - 8);
        ctx.strokeRect(x + 4, y + 4, w - 8, h - 8);
      }
    }
    ctx.restore();
  }

  isPlacementTileValid(tx, ty) {
    if (!Number.isInteger(tx) || !Number.isInteger(ty)) return false;
    // Tenda de moradia (antes de colocada) só entra na área amarela
    const placingId = this.playModeInteraction.placingItem?.tileId ||
      this.playModeInteraction.placingItem?.inventoryItem?.id;
    if (placingId === 'prop_tent_adventurer' &&
        (!this.storyManager?.housingStage || this.storyManager.housingStage === 'none') &&
        !this.indoorSceneManager?.isIndoor) {
      if (tx !== HOUSING_TENT_ROOT.tx || ty !== HOUSING_TENT_ROOT.ty) return false;
      const d = Math.hypot((tx + 1) * 64 - (this.player.x + 32), (ty + 1) * 64 - (this.player.y + 32));
      return d <= this.playModeInteraction.maxInteractionDistancePx + 96;
    }
    // Bloqueia posicionar/mover qualquer objeto sobre as 3 ilhas elementais em Play Mode
    if (this.isInProtectedElementalIsland(tx, ty)) return false;
    const size = this.tileMap.tileSize;
    // Permite inserir novas tiles SOMENTE na Ilha Lua (ou dentro da casa do jogador)
    if (this.biomeWeatherController) {
      const isIndoorHouse = Boolean(this.indoorSceneManager?.isInIndoorScene());
      const held = this.playModeInteraction.heldObject;
      const tile = held?.tileMeta || this.playModeInteraction.placingItem?.tileMeta;
      const buildCheck = this.biomeWeatherController.canBuildAt(tx * size + 32, ty * size + 32, tile?.id, this.tileMap, isIndoorHouse);
      if (!buildCheck.allowed) return false;
    }
    const distance = Math.hypot(
      (tx + 0.5) * size - (this.player.x + 32),
      (ty + 0.5) * size - (this.player.y + 32)
    );
    if (distance > this.playModeInteraction.maxInteractionDistancePx) return false;
    const held = this.playModeInteraction.heldObject;
    const tile = held?.tileMeta || this.playModeInteraction.placingItem?.tileMeta;
    const rotated = held?.cellData.rotation === 90 || held?.cellData.rotation === 270;
    const width = (rotated ? tile?.gridH : tile?.gridW) || 1;
    const height = (rotated ? tile?.gridW : tile?.gridH) || 1;
    if (held?.originTx === tx && held.originTy === ty) return true;
    for (let dy = 0; dy < height; dy++) {
      for (let dx = 0; dx < width; dx++) {
        if (!this.isPlacementCellValid(tx + dx, ty + dy, tile)) return false;
      }
    }
    return true;
  }

  /** Motivo legível da recusa de colocação, para nunca recusar em silêncio. */
  placementInvalidReason(tx, ty) {
    const held = this.playModeInteraction.heldObject;
    const tile = held?.tileMeta || this.playModeInteraction.placingItem?.tileMeta;
    const tileId = String(tile?.id || this.playModeInteraction.placingItem?.tileId || '');
    const size = this.tileMap.tileSize || 64;
    if (this.indoorSceneManager?.isIndoor) {
      if (tileId === PRINTER_ASSET_ID) {
        return 'A Impressora 3D fica fora da moradia: saia e insira ela em qualquer tile livre da Ilha Lua.';
      }
      return 'Aqui dentro não dá para colocar isso: escolha um tile livre do piso.';
    }
    if (this.isItemIndoorOnly(tile)) return 'Melhor colocar os móveis apenas dentro de casa.';
    if (this.isInProtectedElementalIsland(tx, ty)) {
      return 'Esta ilha é protegida: construções são exclusivas da Ilha Lua.';
    }
    if (this.biomeWeatherController) {
      const check = this.biomeWeatherController.canBuildAt(
        tx * size + 32, ty * size + 32, tile?.id, this.tileMap, false);
      if (!check.allowed) return check.reason || 'Não é possível construir aqui.';
    }
    const distance = Math.hypot(
      (tx + 0.5) * size - (this.player.x + 32),
      (ty + 0.5) * size - (this.player.y + 32)
    );
    if (distance > this.playModeInteraction.maxInteractionDistancePx) {
      return 'Longe demais: chegue mais perto do tile onde quer colocar.';
    }
    const playerTx = Math.floor((this.player.x + 16) / 64);
    const playerTy = Math.floor((this.player.y + 32) / 64);
    if (playerTx === tx && playerTy === ty) {
      return 'Você está pisando nesse tile: dê um passo e coloque ao lado.';
    }
    const rotated = held?.cellData.rotation === 90 || held?.cellData.rotation === 270;
    const width = (rotated ? tile?.gridH : tile?.gridW) || 1;
    const height = (rotated ? tile?.gridW : tile?.gridH) || 1;
    for (let dy = 0; dy < height; dy++) {
      for (let dx = 0; dx < width; dx++) {
        const cx = tx + dx;
        const cy = ty + dy;
        if (this.tileMap.isWaterAt(cx * size + 32, cy * size + 32, this.assetLoader)) {
          return 'Na água não dá: escolha um tile de chão seco.';
        }
        if (this.tileMap.isMagmaAt(cx * size + 32, cy * size + 32, this.assetLoader)) {
          return 'No magma não dá: escolha um tile seguro.';
        }
        const key = this.tileMap.getKey(cx, cy);
        if (!this.tileMap.layers?.ground?.get(key) &&
            !this.tileMap.layers?.solid?.has(key) &&
            !this.tileMap.layers?.decor?.has(key)) {
          return 'Aí não tem chão: escolha um tile da ilha.';
        }
        if (this.tileMap.layers?.colliders?.has(key) ||
            this.tileMap.layers?.solid?.get(key)?.tileId ||
            this.tileMap.layers?.decor?.get(key)?.tileId) {
          return 'Tile ocupado: escolha um tile livre.';
        }
      }
    }
    return 'Aí não dá para colocar: escolha um tile livre perto de você.';
  }

  showPlayerSpeechDialogue(message, onComplete = null) {
    if (!message || !this.dialogueSystem?.startNPCDialogue) return false;
    const rawName = this.getLocalPlayerName?.() || this.player?.customAvatarConfig?.name || 'Aventureiro';
    const cleanName = String(rawName || 'Aventureiro').trim() || 'Aventureiro';
    const speakerLabel = cleanName.toLowerCase() === 'aventureiro'
      ? 'Aventureiro'
      : `${cleanName} - Aventureiro`;

    const playerAnchor = {
      id: 'local_player',
      name: cleanName,
      role: 'Aventureiro',
      worldX: (this.player?.x ?? 0) + 32,
      worldY: (this.player?.y ?? 0) + 12
    };

    this.dialogueSystem.startNPCDialogue(
      {
        name: speakerLabel,
        portraitUrl: '',
        themeColor: '#19c8b9',
        pitch: 540
      },
      [message],
      [],
      onComplete,
      playerAnchor
    );
    return true;
  }

  isItemIndoorOnly(itemOrTile) {
    if (!itemOrTile) return false;
    const id = String(itemOrTile.assetId || itemOrTile.tileId || itemOrTile.id || '').toLowerCase();
    const name = String(itemOrTile.name || '').toLowerCase();
    const combined = `${id} ${name}`;
    return /(^prop_bed|_bed_|_bed$|\bbed\b|cama|sofa|sofá|wardrobe|guarda-roupa|armario|armário|bookshelf|estante|round_rug|\brug\b|carpet|tapete|table_lamp|\blamp\b|abajur|\bdesk\b|escrivaninha)/i.test(combined);
  }

  isItemAllowedIndoors(itemOrTile) {
    if (!itemOrTile) return false;
    const id = String(itemOrTile.assetId || itemOrTile.tileId || itemOrTile.id || '');
    return isAllowedIndoors(id, itemOrTile.name || '', itemOrTile.category || '');
  }

  isPlacementCellValid(tx, ty, tile) {
    const size = this.tileMap.tileSize;
    const targetCenterX = (tx + 0.5) * size;
    const targetCenterY = (ty + 0.5) * size;

    const tileIdLower = String(tile?.id || tile?.tileId || tile?.assetId || '').toLowerCase();
    const isBedTile = /(^prop_bed|_bed_|_bed$|^bed$|cama)/i.test(tileIdLower);
    const isBoatTile = /(boat|ferry|barco|canoa|ship|raft)/i.test(tileIdLower);

    // 1. Regras estritas dentro da Casa/Tenda: apenas móveis de casa e dentro dos cômodos (nunca nas paredes ou na saída!)
    if (this.indoorSceneManager?.isIndoor) {
      if (isBoatTile) return false; // Barcos só podem ser posicionados no mar
      if (tileIdLower === PRINTER_ASSET_ID) return false; // Impressora 3D é de fora da moradia
      if (!this.indoorSceneManager.activeSceneMeta?.allowBuilding) {
        // Tenda/iglu de NPC: só o objeto daquela missão, na cena marcada.
        const sceneId = this.indoorSceneManager.activeSceneId;
        const missionObject = (this.storyManager?.pendingPurposes || []).some(entry => {
          const purpose = entry.kind === 'lesson' ? purposeForLesson(entry.id) : purposeForSideQuest(entry.id);
          return purpose?.zone === 'iglu' && purpose.scene === sceneId &&
            String(entry.assetId || '').toLowerCase() === tileIdLower;
        });
        if (!missionObject) return false;
      }
      if (!this.isItemAllowedIndoors(tile)) return false;
      if (this.indoorSceneManager.activeSceneMeta?.isDiorama) {
        if (!this.indoorSceneManager.isTileInsideWalkableDiorama(tx, ty)) return false;
        const meta = this.indoorSceneManager.activeSceneMeta;
        const ew = meta.exitWidth || 1;
        if (ty >= meta.exitTy && tx >= meta.exitTx && tx < meta.exitTx + ew) return false;
      }
    } else {
      // No chão externo da ilha: móveis exclusivos de casa só podem ser posicionados dentro da casa/tenda
      if (this.isItemIndoorOnly(tile)) return false;
    }

    // 2. Não pode ser no mesmo tile exato onde o jogador está pisando
    const playerTx = Math.floor((this.player.x + 16) / 64);
    const playerTy = Math.floor((this.player.y + 32) / 64);
    if (playerTx === tx && playerTy === ty) {
      return false;
    }

    // 3. Regras de água/mar, magma e vácuo sem terreno
    const isWaterTarget = this.tileMap.isWaterAt(targetCenterX, targetCenterY, this.assetLoader);
    if (isBoatTile) {
      if (!isWaterTarget) return false; // Barcos SÓ podem ser posicionados na água/mar
    }
    const canCoverWater = tile?.id.startsWith('struct_bridge_') || tile?.id === 'struct_wooden_pier' || tile?.isWater || isBoatTile;
    if (!canCoverWater && isWaterTarget) {
      return false;
    }
    if (this.tileMap.isMagmaAt(targetCenterX, targetCenterY, this.assetLoader)) {
      return false;
    }
    const key = this.tileMap.getKey(tx, ty);
    const groundCell = this.tileMap.layers?.ground?.get(key);
    const groundMeta = this.assetLoader.getTileMetadata(groundCell?.tileId);
    const layer = this.playModeInteraction.heldObject?.layerName || this.inventoryPlacementLayer(tile);
    if (layer === 'ground' && (groundMeta?.gridW > 1 || groundMeta?.gridH > 1)) return false;
    if (!groundCell) {
      const hasSupport = this.tileMap.layers?.solid?.has(key) || this.tileMap.layers?.decor?.has(key);
      if (!hasSupport) return false; // Abismo sem suporte
    }

    // 4. Bloqueio estrito de colisores do mapa (camada colliders, rochas, paredes, casas, árvores)
    const collidersLayer = this.tileMap.layers?.colliders;
    if (collidersLayer && collidersLayer.has(key)) {
      return false; // Colisor invisível ou borda bloqueada
    }

    // A colocação de um sprite inteiro não pode sobrescrever objetos da camada de destino.
    const isNaturePlacement = tile?.id && /^(flower|magic_flower|mushroom|tall-grass|nature_|tree-|rock-|stone$|iron_ore$|bush)/i.test(tile.id);
    const targetCell = this.tileMap.layers[layer].get(key);
    if (this.isTileUnderConstruction(layer, tx, ty, targetCell)) return false;
    if (layer !== 'ground' && targetCell) {
      // Flores, pedras, árvores, cogumelos e arbustos NUNCA podem ficar sobrepostos uns nos outros!
      if (isNaturePlacement) return false;
      if (targetCell.tileId && /^(flower|magic_flower|mushroom|tall-grass|nature_|tree-|rock-|stone$|iron_ore$|bush)/i.test(targetCell.tileId)) return false;
      if (tile?.gridW > 1 || tile?.gridH > 1 || targetCell.isRoot === false) return false;
      if (this.tileMap.getStackCount(layer, tx, ty) >= 4) return false;
    }
    // Impede também sobrepor natureza entre camadas 'decor' e 'solid' (ex: flor sob árvore/rocha/arbusto)
    if (isNaturePlacement) {
      const otherLayer = layer === 'decor' ? 'solid' : 'decor';
      const otherCell = this.tileMap.layers?.[otherLayer]?.get(key);
      if (otherCell && otherCell.tileId) return false;
    }

    // Verifica se há construções fixas, paredes, árvores, pedras na camada solid ou decor
    const solidCell = this.tileMap.layers?.solid?.get(key);
    if (solidCell && solidCell.tileId) {
      const solidMeta = this.assetLoader?.getTileMetadata(solidCell.tileId);
      const isTerrainSolid = this.isTerrainSurfaceTile(solidCell.tileId, solidMeta);
      // Se houver algo não-arrastável e que não seja piso/grama naquele tile (ex: pedra, árvore, parede, casa), bloqueia
      if (!isTerrainSolid && !this.isTileIdMovable(solidCell.tileId, solidMeta)) {
        return false;
      }
    }

    const decorCell = this.tileMap.layers?.decor?.get(key);
    if (decorCell && decorCell.tileId) {
      const decorMeta = this.assetLoader?.getTileMetadata(decorCell.tileId);
      // Se tiver colisor ativo ou for obstáculo sólido fixo (ex: cerca, parede, pedra), bloqueia
      const hasActiveCollider = decorCell.collider?.enabled || decorMeta?.collider?.enabled;
      const isTerrainDecor = this.isTerrainSurfaceTile(decorCell.tileId, decorMeta);
      if (hasActiveCollider || (!isTerrainDecor && !this.isTileIdMovable(decorCell.tileId, decorMeta))) {
        return false;
      }
    }

    // 5. Empilhamento Estilo Tibia: Permite empilhar até 4 itens permitidos por tile
    const stackCountSolid = this.tileMap.getStackCount('solid', tx, ty);
    if (stackCountSolid >= 4) {
      return false; // Altura máxima de pilha atingida
    }

    // 6. Não pode colocar sobre NPCs vivos ou outros jogadores
    if (this.npcManager && this.npcManager.entities) {
      for (const [, npc] of this.npcManager.entities) {
        const ntx = Math.floor((npc.x + 32) / 64);
        const nty = Math.floor((npc.y + 48) / 64);
        if (ntx === tx && nty === ty) return false;
      }
    }

    if (this.multiplayerClient) {
      const remoteList = this.multiplayerClient.isConnected 
        ? Array.from(this.multiplayerClient.remotePlayers.values()) 
        : (this.multiplayerClient.simulatedBots || []);
      for (const rp of remoteList) {
        const rtx = Math.floor((rp.x + 32) / 64);
        const rty = Math.floor((rp.y + 48) / 64);
        if (rtx === tx && rty === ty) return false;
      }
    }

    // 7. Não pode colocar se outro jogador estiver interagindo/bloqueando este tile
    if (this.isObjectLockedByOther(tx, ty)) {
      return false;
    }

    return true;
  }

  startMovingWorldObject(movableObj, screenX = null, screenY = null, worldPos = null) {
    const { tx, ty, layerName, inventoryItem } = movableObj;

    // Trava de concorrência multiplayer: impede se outro jogador já estiver movendo
    if (this.isObjectLockedByOther(tx, ty)) {
      soundFX.playPop(0.7);
      this.showToast('Outro jogador está movendo este objeto no momento.', 'warning');
      return;
    }

    const top = this.tileMap.getTopStackedTile(layerName, tx, ty, this.assetLoader);
    if (!top || this.isTileUnderConstruction(layerName, tx, ty, top.cellData)) return;
    // Bloqueio extra: nunca mover tiles originais criados pelo ADM/GM
    if (top.cellData?.extraProps?.placedByPlayer !== true) {
      soundFX.playErrorBuzz();
      this.showToast('Tiles originais da ilha não podem ser movidos ou removidos!', 2600);
      return;
    }
    if (!top.isTopStacked) {
      const rotated = top.cellData.rotation === 90 || top.cellData.rotation === 270;
      const width = (rotated ? top.meta?.gridH : top.meta?.gridW) || 1;
      const height = (rotated ? top.meta?.gridW : top.meta?.gridH) || 1;
      for (let dy = 0; dy < height; dy++) {
        for (let dx = 0; dx < width; dx++) {
          if (this.tileMap.getStackCount(layerName, tx + dx, ty + dy) > 1) {
            this.showToast('Retire os itens empilhados antes de mover este objeto.');
            return;
          }
        }
      }
    }

    // Trava o objeto local e remotamente
    this.lockObject(tx, ty);
    
    // Remove o item do topo da pilha no mundo enquanto é segurado pelo cursor
    const popped = this.tileMap.popStackTile(layerName, tx, ty, this.assetLoader);
    if (!popped) {
      this.unlockObject(tx, ty);
      return;
    }

    // Se era um piso ('ground') colocado pelo jogador por cima de um piso original do ADM/GM, restaura o original imediatamente!
    if (layerName === 'ground' && popped.cellData?.extraProps?.originalGroundCell) {
      const orig = popped.cellData.extraProps.originalGroundCell;
      this.tileMap.layers.ground.set(this.tileMap.getKey(tx, ty), { ...orig });
      this.tileMap.invalidateSpatialCaches?.();
    }

    this.player.stopResting?.();
    const cellData = popped.cellData;
    const meta = popped.meta || this.assetLoader?.getTileMetadata(popped.tileId) || { id: popped.tileId, gridW: 1, gridH: 1 };

    if (inventoryItem && !cellData.extraProps?.inventoryItem) {
      cellData.extraProps = { ...cellData.extraProps, inventoryItem };
    }

    const tileSize = this.tileMap.tileSize || 64;
    const objTileX = tx * tileSize;
    const objTileY = ty * tileSize;

    const currentMouseWorldX = worldPos ? worldPos.x : (this.playModeInteraction.worldX || (objTileX + tileSize / 2));
    const currentMouseWorldY = worldPos ? worldPos.y : (this.playModeInteraction.worldY || (objTileY + tileSize / 2));

    this.playModeInteraction.activeMode = 'move_object';
    this.playModeInteraction.isDragging = true;
    this.playModeInteraction.hasDragged = false;
    this.playModeInteraction.startScreenX = screenX !== null ? screenX : 0;
    this.playModeInteraction.startScreenY = screenY !== null ? screenY : 0;
    this.playModeInteraction.worldX = currentMouseWorldX;
    this.playModeInteraction.worldY = currentMouseWorldY;
    this.playModeInteraction.offsetX = currentMouseWorldX - objTileX;
    this.playModeInteraction.offsetY = currentMouseWorldY - objTileY;
    this.playModeInteraction.heldObject = {
      originTx: tx,
      originTy: ty,
      layerName,
      cellData: { tileId: popped.tileId, ...(cellData || {}) },
      tileMeta: meta,
      wasStacked: popped.isStacked
    };
    this.playModeInteraction.placingItem = null;
    this.playModeInteraction.hoverTx = tx;
    this.playModeInteraction.hoverTy = ty;
    this.playModeInteraction.isValidPlacement = true;

    this.canvas.style.cursor = 'var(--animal-cursor-grabbing), grabbing';
    soundFX.playPop(1.15);
  }

  isInventoryItemPlaceable(item) {
    return Boolean(this.getInventoryPlacementTile(item));
  }

  isPointOverInventoryDock(clientX, clientY) {
    const containsPoint = target => {
      if (!target) return false;
      const rect = target.getBoundingClientRect();
      return rect.width > 0 && rect.height > 0 &&
        clientX >= rect.left && clientX <= rect.right &&
        clientY >= rect.top && clientY <= rect.bottom;
    };
    if (this.mobileControls?.enabled && (
      containsPoint(document.getElementById('btn-mobile-backpack')) ||
      containsPoint(document.getElementById('btn-mobile-placement-stash'))
    )) return true;
    const dock = document.getElementById('backpack-modal');
    if (!dock || dock.classList.contains('is-hidden')) return false;
    const target = dock.dataset.dockState === 'collapsed'
      ? document.getElementById('ac-dock-collapsed-pill')
      : document.getElementById('ac-dock-shell');
    return containsPoint(target);
  }

  updateInventoryDockDropZoneState(clientX, clientY) {
    const dock = document.getElementById('backpack-modal');
    if (!dock) return;
    if (this.playModeInteraction.activeMode === 'move_object') {
      dock.classList.add('dropzone-ready');
      const isOver = this.isPointOverInventoryDock(clientX, clientY);
      dock.classList.toggle('dropzone-active', isOver);
    } else {
      dock.classList.remove('dropzone-ready', 'dropzone-active');
    }
  }

  clearInventoryDockDropZoneState() {
    const dock = document.getElementById('backpack-modal');
    if (!dock) return;
    dock.classList.remove('dropzone-ready', 'dropzone-active');
  }

  stashHeldWorldObjectInInventory(clientX, clientY) {
    if (this.isParentVisitorMode) {
      this.cancelPlayModeInteraction();
      return;
    }
    if (this.playModeInteraction.activeMode !== 'move_object' || !this.playModeInteraction.heldObject) return;
    const { originTx, originTy, cellData } = this.playModeInteraction.heldObject;
    if (cellData?.extraProps?.placedByPlayer !== true) {
      soundFX.playErrorBuzz();
      this.showToast('Tiles originais da ilha não podem ser removidos!', 2600);
      this.cancelPlayModeInteraction();
      return;
    }
    const tileId = cellData?.tileId || 'prop_crate';
    const tileMeta = this.assetLoader?.getTileMetadata(tileId);
    const originalItem = cellData.extraProps?.inventoryItem;
    const displayName = originalItem?.name || tileMeta?.name || tileId.replace(/^(prop_|struct_|tile_)/, '').replace(/_/g, ' ');
    const res = this.inventorySystem.addItem(originalItem?.id || tileId, 1, {
      name: displayName,
      iconKey: this.inventorySystem.inferIconKey(tileId),
      category: tileId.startsWith('struct_') ? 'structure' : 'furniture',
      desc: 'Objeto recolhido diretamente do mundo da ilha.',
      ...originalItem
    });

    if (!res.success) {
      soundFX.playErrorBuzz();
      this.showToast(res.reason || 'Sua mochila está cheia!');
      this.cancelPlayModeInteraction();
      return;
    }

    this.unlockObject(originTx, originTy);
    this.playModeInteraction.activeMode = null;
    this.playModeInteraction.heldObject = null;
    this.playModeInteraction.placingItem = null;
    this.playModeInteraction.hoverTx = null;
    this.playModeInteraction.hoverTy = null;
    this.playModeInteraction.isDragging = false;
    this.playModeInteraction.offsetX = null;
    this.playModeInteraction.offsetY = null;
    this.canvas.style.cursor = 'var(--animal-cursor-default), default';

    soundFX.playStashInBag();
    this.spawnDockSparkles(clientX, clientY, '#19c8b9');
    this.showToast(`${displayName} guardado na mochila!`);
    this.grantReward({
      xp: 0,
      gold: 0,
      alreadyAddedItems: [res]
    });
    this.triggerAutoSave();
    this.supabaseClient?.broadcastMapUpdate(this.tileMap.toJSON());
  }

  spawnDockSparkles(clientX, clientY, primaryColor) {
    spawnDockSparkles(clientX, clientY, primaryColor);
  }

  inventoryPlacementLayer(tile) {
    return tile?.layer === 'ground' || (tile?.isIslandArt && tile.layer === 'decor') ? tile.layer : 'solid';
  }

  startPlacingItemFromInventory(inventoryItem, tileId, tileMeta, fromDrag = false) {
    const resolvedMeta = tileMeta || this.assetLoader?.getTileMetadata(tileId) || { id: tileId, gridW: 1, gridH: 1 };
    if (!this.indoorSceneManager?.isIndoor && (this.isItemIndoorOnly(resolvedMeta) || this.isItemIndoorOnly(inventoryItem))) {
      soundFX.playPop(0.82);
      this.setInventoryDockState?.('collapsed', false);
      this.showPlayerSpeechDialogue('Melhor colocar os móveis apenas dentro de casa.');
      return false;
    }
    if (this.indoorSceneManager?.isIndoor && tileId === PRINTER_ASSET_ID) {
      soundFX.playPop(0.82);
      this.setInventoryDockState?.('collapsed', false);
      this.showToast('A Impressora 3D fica fora da moradia: saia e insira ela em qualquer tile livre da Ilha Lua.', 5200);
      return false;
    }

    this.playModeInteraction.activeMode = 'place_inventory';
    this.playModeInteraction.isDragging = Boolean(fromDrag);
    this.playModeInteraction.hasDragged = Boolean(fromDrag);
    this.playModeInteraction.startScreenX = 0;
    this.playModeInteraction.startScreenY = 0;
    this.playModeInteraction.offsetX = 0;
    this.playModeInteraction.offsetY = 0;
    this.playModeInteraction.heldObject = null;
    this.playModeInteraction.placingItem = {
      inventoryItem,
      tileId,
      tileMeta: resolvedMeta
    };
    
    // Inicializa hover no tile em frente ao herói
    const dirDeltas = { north: { dx: 0, dy: -1 }, south: { dx: 0, dy: 1 }, west: { dx: -1, dy: 0 }, east: { dx: 1, dy: 0 } };
    const delta = dirDeltas[this.player.direction] || { dx: 0, dy: 1 };
    const pTx = Math.floor((this.player.x + 32) / 64);
    const pTy = Math.floor((this.player.y + 32) / 64);
    this.playModeInteraction.hoverTx = pTx + delta.dx;
    this.playModeInteraction.hoverTy = pTy + delta.dy;
    const tileSize = this.tileMap.tileSize || 64;
    this.playModeInteraction.worldX = (this.playModeInteraction.hoverTx + (resolvedMeta.gridW || 1) / 2) * tileSize;
    this.playModeInteraction.worldY = (this.playModeInteraction.hoverTy + (resolvedMeta.gridH || 1) / 2) * tileSize;
    this.playModeInteraction.isValidPlacement = this.isPlacementTileValid(this.playModeInteraction.hoverTx, this.playModeInteraction.hoverTy);

    this.canvas.style.cursor = 'var(--animal-cursor-grabbing), grabbing';
    soundFX.playPop(1.05);
  }

  cancelPlayModeInteraction() {
    if (!this.playModeInteraction.activeMode) return;

    if (this.playModeInteraction.activeMode === 'move_object' && this.playModeInteraction.heldObject) {
      const { originTx, originTy, layerName, tileMeta, cellData } = this.playModeInteraction.heldObject;
      this.placeWorldObject(layerName, originTx, originTy, tileMeta, cellData);
      this.unlockObject(originTx, originTy);
      soundFX.playPop(0.85);
      this.showToast('Objeto retornado para o local de origem.');
    } else if (this.playModeInteraction.activeMode === 'place_inventory') {
      soundFX.playPop(0.85);
      this.showToast('Posicionamento cancelado.');
    }

    this.playModeInteraction.activeMode = null;
    this.playModeInteraction.heldObject = null;
    this.playModeInteraction.placingItem = null;
    this.playModeInteraction.hoverTx = null;
    this.playModeInteraction.hoverTy = null;
    this.playModeInteraction.isDragging = false;
    this.playModeInteraction.offsetX = null;
    this.playModeInteraction.offsetY = null;
    this.canvas.style.cursor = 'var(--animal-cursor-default), default';
  }

  placeWorldObject(layer, tx, ty, tile, cell) {
    const { tileId, rotation = 0, flipX = false, collider = null, depthOffset = null, extraProps = null } = cell;
    if (layer === 'ground' || tile.gridW > 1 || tile.gridH > 1) {
      this.tileMap.placeMultiTile(layer, tx, ty, tile, rotation, flipX, collider, depthOffset, extraProps);
      return true;
    }
    return this.tileMap.pushStackTile(layer, tx, ty, tileId, rotation, flipX, collider, depthOffset, extraProps);
  }

  confirmPlayModePlacement() {
    if (!this.playModeInteraction.activeMode || !this.playModeInteraction.isValidPlacement ||
        !this.isPlacementTileValid(this.playModeInteraction.hoverTx, this.playModeInteraction.hoverTy)) {
      // Soltou em local inválido/vermelho: cancela, retorna e diz o motivo
      const reason = this.playModeInteraction.activeMode
        ? this.placementInvalidReason(this.playModeInteraction.hoverTx, this.playModeInteraction.hoverTy)
        : null;
      this.cancelPlayModeInteraction();
      if (reason) this.showToast(reason, 4200);
      return;
    }

    const targetTx = this.playModeInteraction.hoverTx;
    const targetTy = this.playModeInteraction.hoverTy;

    if (this.playModeInteraction.activeMode === 'move_object' && this.playModeInteraction.heldObject) {
      const { originTx, originTy, layerName, cellData } = this.playModeInteraction.heldObject;
      const { tileMeta } = this.playModeInteraction.heldObject;
      const targetLayer = layerName === 'decor' && !cellData.extraProps?.inventoryItem &&
        !(tileMeta.gridW > 1 || tileMeta.gridH > 1) &&
        this.tileMap.getTile('solid', targetTx, targetTy) ? 'solid' : layerName;
      if (!this.placeWorldObject(targetLayer, targetTx, targetTy, tileMeta, cellData)) {
        this.cancelPlayModeInteraction();
        return;
      }

      this.unlockObject(originTx, originTy);
      this.player.spawnCraftPoof();
      this.checkPurposeByPlacement(tileMeta?.id || cellData.tileId, targetTx, targetTy);
      soundFX.playPop(1.1);
      const stackTotal = this.tileMap.getStackCount(targetLayer, targetTx, targetTy);
      if (stackTotal > 1) {
        this.showToast(`Objeto empilhado com sucesso (Camada ${stackTotal})!`);
      } else {
        this.showToast('Objeto posicionado com sucesso!');
      }
      this.triggerAutoSave();
      if (this.supabaseClient) {
        this.supabaseClient.broadcastMapUpdate(this.tileMap.toJSON());
      }
    } else if (this.playModeInteraction.activeMode === 'place_inventory' && this.playModeInteraction.placingItem) {
      const { inventoryItem, tileId, tileMeta } = this.playModeInteraction.placingItem;
      const layer = this.inventoryPlacementLayer(tileMeta);
      if (this.biomeWeatherController) {
        const isIndoorHouse = this.indoorSceneManager?.isInIndoorScene();
        const buildCheck = this.biomeWeatherController.canBuildAt(targetTx * 64 + 32, targetTy * 64 + 32, tileId, this.tileMap, isIndoorHouse);
        if (!buildCheck.allowed) {
          soundFX.playErrorBuzz();
          this.showToast(buildCheck.reason || 'Não é possível construir aqui.');
          this.cancelPlayModeInteraction();
          return;
        }
      }
      if (!this.inventorySystem.hasItem(inventoryItem.id)) {
        this.cancelPlayModeInteraction();
        return;
      }
      const { count, ...item } = inventoryItem;
      const isHousingTent = tileId === 'prop_tent_adventurer' &&
        (!this.storyManager?.housingStage || this.storyManager.housingStage === 'none') &&
        targetTx === HOUSING_TENT_ROOT.tx && targetTy === HOUSING_TENT_ROOT.ty;
      // Tenda da moradia monta pronta: sem canteiro de obra bloqueando a porta.
      const isLargeBuild = !isHousingTent && this.isLargeFixedStructure(tileId, tileMeta);
      let constructionSite = null;
      if (isLargeBuild) {
        const gw = tileMeta?.gridW || 1;
        const gh = tileMeta?.gridH || 1;
        const area = gw * gh;
        const durationMs = area >= 12 ? 90000 : (area >= 6 ? 60000 : 30000);
        const nowMs = Date.now();
        constructionSite = {
          targetTileId: tileId,
          targetName: tileMeta?.name || inventoryItem.name || 'Estrutura',
          gridW: gw,
          gridH: gh,
          layer,
          startedAt: nowMs,
          finishAt: nowMs + durationMs,
          durationMs
        };
      }
      // Preserva o piso original do ADM/GM quando o jogador insere uma nova tile de chão por cima na Ilha Lua
      let originalGroundCell = null;
      if (layer === 'ground') {
        const existingGround = this.tileMap.layers?.ground?.get(this.tileMap.getKey(targetTx, targetTy));
        if (existingGround) {
          originalGroundCell = existingGround.extraProps?.originalGroundCell
            ? { ...existingGround.extraProps.originalGroundCell }
            : { ...existingGround };
        }
      }
      const extraProps = {
        placedByPlayer: true,
        ...(isHousingTent ? { playerHousing: 'tent' } : {}),
        inventoryItem: item,
        ...(constructionSite ? { constructionSite } : {}),
        ...(originalGroundCell ? { originalGroundCell } : {})
      };
      const cellData = {
        tileId,
        extraProps
      };
      if (!this.placeWorldObject(layer, targetTx, targetTy, tileMeta, cellData)) {
        this.cancelPlayModeInteraction();
        return;
      }
      this.inventorySystem.removeItem(inventoryItem.id, 1);
      if (isHousingTent) {
        this.storyManager.housingStage = 'tent';
        this.syncPlayerHousing();
        this.showToast('Sua tenda está montada! Chegue na frente dela para entrar.', 5200);
      }
      if (constructionSite) {
        const secs = Math.round(constructionSite.durationMs / 1000);
        this.showToast(`Canteiro de obra montado: ${constructionSite.targetName}! Conclui em ${secs}s.`, 4200);
      }

      this.player.spawnCraftPoof();
      soundFX.playPop(1.1);
      const stackTotal = this.tileMap.getStackCount(layer, targetTx, targetTy);
      if (stackTotal > 1) {
        this.showToast(`${inventoryItem.name} empilhado no chão da ilha (Altura ${stackTotal})!`);
      } else {
        this.showToast(`${inventoryItem.name} colocado no chão da ilha!`);
      }
      this.tutorialManager?.onItemPlacedOnGround();
      this.checkPurposeByPlacement(tileId, targetTx, targetTy);
      this.triggerAutoSave();
      if (this.supabaseClient) {
        this.supabaseClient.broadcastMapUpdate(this.tileMap.toJSON());
      }
      if (this.multiplayerClient?.isConnected) {
        this.multiplayerClient.broadcastMapUpdate(this.tileMap.toJSON(), this.getLocalPlayerName?.() || 'Visitante');
      }
    }

    this.playModeInteraction.activeMode = null;
    this.playModeInteraction.heldObject = null;
    this.playModeInteraction.placingItem = null;
    this.playModeInteraction.hoverTx = null;
    this.playModeInteraction.hoverTy = null;
    this.playModeInteraction.isDragging = false;
    this.playModeInteraction.offsetX = null;
    this.playModeInteraction.offsetY = null;
    this.canvas.style.cursor = 'var(--animal-cursor-default), default';
  }

  renderPlayModeInteractionOverlay(ctx) {
    if (!this.playModeInteraction.activeMode || this.playModeInteraction.hoverTx === null) return;

    ctx.save();
    try {
      const tileSize = this.tileMap.tileSize || 64;
      const hx = this.playModeInteraction.hoverTx * tileSize;
      const hy = this.playModeInteraction.hoverTy * tileSize;
      const isValid = !!this.playModeInteraction.isValidPlacement;

      // 1. Círculo de alcance de interação suave ao redor do Herói
      const pCenterX = this.player.x + 32;
      const pCenterY = this.player.y + 32;
      const range = this.playModeInteraction.maxInteractionDistancePx;

      ctx.save();
      ctx.beginPath();
      ctx.arc(pCenterX, pCenterY, range, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(25, 200, 185, 0.04)';
      ctx.fill();
      ctx.setLineDash([6, 6]);
      ctx.strokeStyle = 'rgba(25, 200, 185, 0.40)';
      ctx.lineWidth = 1.8;
      ctx.stroke();
      ctx.restore();

      let meta = null;
      let cellData = null;
      let isMoveObject = false;

      if (this.playModeInteraction.activeMode === 'move_object') {
        meta = this.playModeInteraction.heldObject?.tileMeta;
        cellData = this.playModeInteraction.heldObject?.cellData;
        isMoveObject = true;
      } else if (this.playModeInteraction.activeMode === 'place_inventory') {
        meta = this.playModeInteraction.placingItem?.tileMeta;
        cellData = { tileId: this.playModeInteraction.placingItem?.tileId };
      }

      const targetTileId = cellData?.tileId || meta?.id;
      const resolvedMeta = (targetTileId ? this.assetLoader?.getTileMetadata(targetTileId) : null) || meta;
      const scaleMultiplier = resolvedMeta?.scale || meta?.scale || cellData?.scale || 1.0;

      const gridW = resolvedMeta?.gridW || meta?.gridW || 1;
      const gridH = resolvedMeta?.gridH || meta?.gridH || 1;
      const rawW = gridW * tileSize;
      const rawH = gridH * tileSize;
      const drawW = rawW * scaleMultiplier;
      const drawH = rawH * scaleMultiplier;

      // 2a. Caixa de destaque de origem (onde o objeto estava no mapa, igual ao Modo Editor)
      if (isMoveObject && this.playModeInteraction.heldObject) {
        const sx = this.playModeInteraction.heldObject.originTx * tileSize;
        const sy = this.playModeInteraction.heldObject.originTy * tileSize;
        ctx.save();
        ctx.fillStyle = 'rgba(239, 68, 68, 0.14)';
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 1.6;
        ctx.setLineDash([4, 4]);
        ctx.fillRect(sx, sy, rawW, rawH);
        ctx.strokeRect(sx, sy, rawW, rawH);
        ctx.restore();
      }

      // 2b. Caixa de destaque do destino na grade (igual ao Modo Editor)
      ctx.save();
      if (isValid) {
        ctx.fillStyle = 'rgba(25, 200, 185, 0.28)';
        ctx.strokeStyle = '#19c8b9'; // Verde Menta / Teal Animal Island UI
      } else {
        ctx.fillStyle = 'rgba(239, 68, 68, 0.24)';
        ctx.strokeStyle = '#ef4444'; // Vermelho de bloqueio
      }
      ctx.lineWidth = 2.5;
      ctx.setLineDash([6, 4]);
      ctx.fillRect(hx, hy, rawW, rawH);
      ctx.strokeRect(hx, hy, rawW, rawH);
      ctx.restore();

      // 3. Resolução robusta de imagem e metadados com múltiplos caminhos
      let img = null;
      if (resolvedMeta?.isAnimated && Array.isArray(resolvedMeta.frames) && resolvedMeta.frames.length > 0) {
        const frameIdx = (this.tileMap?.waterAnimFrame !== undefined) ? this.tileMap.waterAnimFrame : 0;
        const framePath = resolvedMeta.frames[frameIdx % resolvedMeta.frames.length] || resolvedMeta.frames[0];
        img = this.assetLoader?.getImage(framePath) ||
              this.assetLoader?.getImage('assets/' + framePath) ||
              this.assetLoader?.getImage(framePath.replace(/^assets\//, ''));
      }

      const pathsToTry = [
        resolvedMeta?.src,
        meta?.src,
        cellData?.src,
        targetTileId,
        resolvedMeta?.icon,
        meta?.icon
      ].filter(Boolean);

      for (const p of pathsToTry) {
        if (img) break;
        img = this.assetLoader?.getImage(p) ||
              this.assetLoader?.getImage('assets/' + p) ||
              this.assetLoader?.getImage(p.replace(/^assets\//, ''));
      }

      const rot = cellData?.rotation || 0;
      const isFlipped = !!cellData?.flipX;

      // Helper para desenhar o sprite ou fallback em qualquer coordenada
      const drawObjectSprite = (drawX, drawY, alpha = 0.75, drawShadow = false) => {
        ctx.save();
        ctx.globalAlpha = alpha;

        if (drawShadow) {
          ctx.save();
          ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
          ctx.beginPath();
          ctx.ellipse(drawX + drawW / 2, drawY + drawH + 3, drawW * 0.38, 7, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        let drawn = false;
        if (img) {
          ctx.save();
          if (rot !== 0 || scaleMultiplier !== 1.0 || isFlipped) {
            ctx.translate(drawX + rawW / 2, drawY + rawH / 2);
            if (rot !== 0) ctx.rotate((rot * Math.PI) / 180);
            if (isFlipped) ctx.scale(-1, 1);
            ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);
          } else {
            ctx.drawImage(img, drawX, drawY, drawW, drawH);
          }
          ctx.restore();
          drawn = true;
        }

        // Fallback através do TileMap
        if (!drawn && this.tileMap && typeof this.tileMap.drawTileCell === 'function' && targetTileId) {
          try {
            const previewCell = {
              tileId: targetTileId,
              rotation: rot,
              flipX: isFlipped,
              isRoot: true,
              scale: scaleMultiplier,
              ...(cellData || {})
            };
            ctx.save();
            ctx.translate(drawX, drawY);
            this.tileMap.drawTileCell(ctx, previewCell, 0, 0, this.assetLoader, true, false);
            ctx.restore();
            drawn = true;
          } catch (_) {}
        }

        // Fallback geométrico Animal Island UI se imagem não carregou
        if (!drawn) {
          ctx.save();
          ctx.fillStyle = isValid ? '#e6f9f6' : '#fee2e2';
          ctx.strokeStyle = isValid ? '#19c8b9' : '#ef4444';
          ctx.lineWidth = 2.5;
          if (typeof ctx.roundRect === 'function') {
            ctx.beginPath();
            ctx.roundRect(drawX + 2, drawY + 2, drawW - 4, drawH - 4, 12);
            ctx.fill();
            ctx.stroke();
          } else {
            ctx.fillRect(drawX + 2, drawY + 2, drawW - 4, drawH - 4);
            ctx.strokeRect(drawX + 2, drawY + 2, drawW - 4, drawH - 4);
          }
          ctx.strokeStyle = isValid ? '#0f8e83' : '#b91c1c';
          ctx.lineWidth = 2;
          ctx.strokeRect(drawX + 12, drawY + 12, Math.max(8, drawW - 24), Math.max(8, drawH - 24));
          ctx.beginPath();
          ctx.moveTo(drawX + 12, drawY + 12);
          ctx.lineTo(drawX + drawW - 12, drawY + drawH - 12);
          ctx.moveTo(drawX + drawW - 12, drawY + 12);
          ctx.lineTo(drawX + 12, drawY + drawH - 12);
          ctx.stroke();
          ctx.restore();
        }

        ctx.restore();
      };

      // 4. GHOST NO DESTINO NA GRADE (Animal Island UI Preview)
      // Mostra a silhueta translúcida exata de onde o item vai ser colocado na grade
      drawObjectSprite(hx, hy, 0.45, false);

      // 5. OBJETO ATRELADO DIRETAMENTE À MÃOZINHA (Cursor Grip)
      // O item fica 100% visível e colado ao cursor desde o instante exato do clique
      const hasWorldMouse = typeof this.playModeInteraction.worldX === 'number' && !isNaN(this.playModeInteraction.worldX);

      if (hasWorldMouse) {
        // Sempre centrado no meio da mão (cursor/dedo), nunca pelo canto.
        const cursorX = this.playModeInteraction.worldX - (drawW / 2);
        const cursorY = this.playModeInteraction.worldY - (drawH / 2);
        // Renderiza o objeto sólido atrelado à mãozinha com sombra tátil
        drawObjectSprite(cursorX, cursorY, 1.0, true);
      }

      // 6. Floating Banner Badge "Mover para [X, Y]" (Animal Island UI, idêntico ao Editor)
      ctx.save();
      const currentStackUnderCursor = this.tileMap.getStackCount('solid', this.playModeInteraction.hoverTx, this.playModeInteraction.hoverTy);
      let badgeText = '';
      if (isValid) {
        if (currentStackUnderCursor > 0) {
          badgeText = `Empilhar [${this.playModeInteraction.hoverTx}, ${this.playModeInteraction.hoverTy}] (Altura ${currentStackUnderCursor + 1})`;
        } else {
          badgeText = `Mover para [${this.playModeInteraction.hoverTx}, ${this.playModeInteraction.hoverTy}]`;
        }
      } else {
        badgeText = 'Local bloqueado ou com colisor';
      }

      ctx.fillStyle = '#794f27';
      ctx.strokeStyle = '#f8f8f0';
      ctx.lineWidth = 1.5;
      ctx.font = 'bold 11px Nunito, Outfit, sans-serif';
      const textMetrics = ctx.measureText(badgeText);
      const badgeW = textMetrics.width + 24;
      const badgeH = 22;
      const badgeX = hx + rawW / 2 - badgeW / 2;
      const badgeY = hy - 28;

      ctx.beginPath();
      if (typeof ctx.roundRect === 'function') {
        ctx.roundRect(badgeX, badgeY, badgeW, badgeH, 11);
      } else {
        ctx.rect(badgeX, badgeY, badgeW, badgeH);
      }
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = isValid ? '#fdfbf7' : '#fee2e2';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(badgeText, hx + rawW / 2, badgeY + badgeH / 2);
      ctx.restore();

    } catch (e) {
      console.warn('Error rendering play mode placement overlay:', e);
    } finally {
      ctx.restore();
    }
  }

  // ==========================================
  // Controle Parental & Tempo de Uso Diário (ECA)
  // ==========================================

  formatPlaytimeRemaining(minutes) {
    const mins = Math.max(0, Math.round(Number(minutes) || 0));
    if (mins >= 60) {
      const h = Math.floor(mins / 60);
      const m = mins % 60;
      return m > 0 ? `${h}h ${m}min` : `${h}h`;
    }
    return `${mins} min`;
  }

  initPlaytimeController() {
    this.stopPlaytimeController();

    const user = this.supabaseClient?.user;
    if (!user || user.isGuest) return;

    this._playtimeSessionMinutes = 0;
    this._last10MinNoticeAt = -1;
    this._warned5MinToday = false;
    this.isPlaytimeLocked = false;

    // Escuta em tempo real qualquer mudança de limite feita no Portal dos Pais
    if (typeof this.supabaseClient.subscribePlaytimeUpdates === 'function') {
      this._playtimeRealtimeUnsub = this.supabaseClient.subscribePlaytimeUpdates((status, meta) => {
        this.handlePlaytimeCheck(status, {
          forceNotice: Boolean(meta?.limitChanged)
        });
      });
    }

    // Checa status inicial ao autenticar e exibe o aviso inicial acima do relógio se houver limite
    this.supabaseClient.fetchPlaytimeStatus().then(status => {
      this.handlePlaytimeCheck(status, { forceNotice: true });
    }).catch(() => {});

    // Envia heartbeat a cada 60s enquanto a aba estiver visível
    this._playtimeInterval = setInterval(async () => {
      if (typeof document !== 'undefined' && document.hidden) return;
      this._playtimeSessionMinutes = (this._playtimeSessionMinutes || 0) + 1;
      const status = await this.supabaseClient.sendPlaytimeHeartbeat(1);
      const hitTenMinuteMark = this._playtimeSessionMinutes > 0
        && this._playtimeSessionMinutes % 10 === 0
        && this._last10MinNoticeAt !== this._playtimeSessionMinutes;
      if (hitTenMinuteMark) {
        this._last10MinNoticeAt = this._playtimeSessionMinutes;
      }
      this.handlePlaytimeCheck(status, { forceNotice: hitTenMinuteMark });
    }, 60 * 1000);
  }

  showPlaytimeClockNotice(status, { persist = false } = {}) {
    const warningEl = document.getElementById('hud-playtime-warning');
    const titleEl = document.getElementById('hud-playtime-warning-title');
    const subEl = document.getElementById('hud-playtime-warning-sub');
    if (!warningEl || status.remainingMinutes === null) return;

    const formatted = this.formatPlaytimeRemaining(status.remainingMinutes);
    const isUrgent = status.remainingMinutes <= 10;

    warningEl.classList.toggle('is-urgent', isUrgent);
    if (titleEl) {
      titleEl.textContent = status.remainingMinutes <= 5
        ? `Faltam apenas ${formatted} de jogo hoje!`
        : `Você ainda tem ${formatted} de jogo hoje`;
    }
    if (subEl) {
      subEl.textContent = status.remainingMinutes <= 5
        ? 'Aproveite para salvar sua jornada ou concluir sua lição.'
        : `Limite diário: ${this.formatPlaytimeRemaining(status.limitMinutes)} • Aviso a cada 10 min`;
    }

    warningEl.style.display = 'flex';
    this.soundFX?.playPop?.(isUrgent ? 1.35 : 1.15);

    if (this._playtimeNoticeTimeout) {
      clearTimeout(this._playtimeNoticeTimeout);
      this._playtimeNoticeTimeout = null;
    }

    if (!persist && !status.warning5Min) {
      this._playtimeNoticeTimeout = setTimeout(() => {
        if (warningEl) warningEl.style.display = 'none';
        this._playtimeNoticeTimeout = null;
      }, 10000);
    }
  }

  handlePlaytimeCheck(status, options = {}) {
    if (!status) return;

    const warningEl = document.getElementById('hud-playtime-warning');
    const limitModal = document.getElementById('modal-playtime-limit');
    const hasLimit = Number(status.limitMinutes || 0) > 0;
    const isReached = Boolean(status.isLimitReached || status.limitReached);

    // Limite diário esgotado ou conta pausada pelos pais
    if (isReached) {
      this.isPlaytimeLocked = true;
      if (warningEl) warningEl.style.display = 'none';
      if (this._playtimeNoticeTimeout) {
        clearTimeout(this._playtimeNoticeTimeout);
        this._playtimeNoticeTimeout = null;
      }
      if (limitModal && limitModal.style.display !== 'flex') {
        limitModal.style.display = 'flex';
        this.saveGameToStorage(true);
        if (this.player) {
          this.player.vx = 0;
          this.player.vy = 0;
        }
      }
      return;
    }

    // Se o responsável aumentou o limite ou liberou a conta em tempo real, desbloqueia suavemente
    if (this.isPlaytimeLocked) {
      this.isPlaytimeLocked = false;
      if (limitModal) limitModal.style.display = 'none';
    }

    if (!hasLimit) {
      if (warningEl) warningEl.style.display = 'none';
      this._warned5MinToday = false;
      return;
    }

    // Notificação prévia de 5 minutos restantes (permanece visível até fechar)
    if (status.warning5Min && !this._warned5MinToday) {
      this._warned5MinToday = true;
      this.showPlaytimeClockNotice(status, { persist: true });
      return;
    }

    if (!status.warning5Min && status.remainingMinutes > 5) {
      this._warned5MinToday = false;
    }

    // Aviso periódico a cada 10 minutos (ou ao entrar/alterar limite) acima do relógio do jogo
    if (options.forceNotice) {
      this.showPlaytimeClockNotice(status, { persist: status.warning5Min });
    }
  }

  stopPlaytimeController() {
    if (this._playtimeInterval) {
      clearInterval(this._playtimeInterval);
      this._playtimeInterval = null;
    }
    if (this._playtimeNoticeTimeout) {
      clearTimeout(this._playtimeNoticeTimeout);
      this._playtimeNoticeTimeout = null;
    }
    if (typeof this._playtimeRealtimeUnsub === 'function') {
      try { this._playtimeRealtimeUnsub(); } catch (_) {}
      this._playtimeRealtimeUnsub = null;
    }
    this.supabaseClient?.unsubscribePlaytimeUpdates?.();
    const warningEl = document.getElementById('hud-playtime-warning');
    const limitModal = document.getElementById('modal-playtime-limit');
    if (warningEl) warningEl.style.display = 'none';
    if (limitModal) limitModal.style.display = 'none';
    this._warned5MinToday = false;
    this._playtimeSessionMinutes = 0;
    this._last10MinNoticeAt = -1;
    this.isPlaytimeLocked = false;
  }

  // ==========================================
  // Modo Visitante Parental (Visita dos Pais à Ilha do Filho)
  // ==========================================

  extractPlayerPlacedObjects(mapData) {
    const layers = mapData?.layers;
    if (!layers || typeof layers !== 'object') return [];
    const placed = [];
    for (const [layerName, cells] of Object.entries(layers)) {
      if (!cells || typeof cells !== 'object') continue;
      for (const [key, cell] of Object.entries(cells)) {
        if (!cell || cell.extraProps?.placedByPlayer !== true || cell.isRoot === false) continue;
        const [colStr, rowStr] = key.split(',');
        const col = Number(colStr);
        const row = Number(rowStr);
        if (!Number.isFinite(col) || !Number.isFinite(row)) continue;
        placed.push({
          layer: layerName,
          col,
          row,
          tileId: cell.tileId,
          rotation: Number(cell.rotation || 0),
          flipX: Boolean(cell.flipX),
          extraProps: cell.extraProps || { placedByPlayer: true }
        });
      }
    }
    return placed;
  }

  applyPlayerPlacedObjects(placedList = []) {
    if (!this.tileMap || !Array.isArray(placedList)) return;
    // Remove objetos anteriores colocados por jogador para evitar duplicatas ao sincronizar
    const layerNames = Object.keys(this.tileMap.layers || {});
    for (const layerName of layerNames) {
      const layerMap = this.tileMap.layers[layerName];
      if (!layerMap) continue;
      for (const [key, cell] of layerMap.entries()) {
        if (cell?.extraProps?.placedByPlayer === true) {
          layerMap.delete(key);
        }
      }
    }
    // Aplica os objetos sincronizados do filho
    for (const item of placedList) {
      if (!item || !item.tileId) continue;
      const asset = this.assetLoader?.getAsset?.(item.tileId);
      const spanX = asset?.spanX || 1;
      const spanY = asset?.spanY || 1;
      this.tileMap.setTile(
        item.layer || 'solid',
        Number(item.col),
        Number(item.row),
        item.tileId,
        Number(item.rotation || 0),
        Boolean(item.flipX),
        spanX,
        spanY,
        { ...(item.extraProps || {}), placedByPlayer: true }
      );
    }
    this.tileMap.isDirty = true;
  }

  openParentTutorialModal() {
    const tutModal = document.getElementById('parent-visit-tutorial-modal');
    if (tutModal) tutModal.style.display = 'flex';
  }

  async enterParentVisitorMode(childUid) {
    if (!childUid || !this.supabaseClient) return;
    const islandData = await this.supabaseClient.loadChildIslandForParent(childUid);
    if (!islandData) {
      this.showToast('Não foi possível acessar a ilha deste filho. Verifique se você entrou com o e-mail de responsável.', 6000);
      return;
    }

    this.isParentVisitorMode = true;
    this.parentVisitChildUid = childUid;
    this.parentVisitChildProfile = islandData.childProfile;
    this.parentVisitChildOwnedOutfits = Array.isArray(islandData.ownedOutfits) && islandData.ownedOutfits.length > 0
      ? islandData.ownedOutfits
      : ['top_tee'];

    document.body.classList.add('parent-visit-mode');
    this.setMode('play');
    this.tutorialManager?.hideTutorial?.();

    const childDisplayName = (islandData.childProfile?.customAvatar?.name && String(islandData.childProfile.customAvatar.name).trim())
      || islandData.childProfile?.nickname
      || 'seu Filho';
    const bannerTitle = document.getElementById('parent-visit-banner-title');
    if (bannerTitle) bannerTitle.textContent = `Visitando a Ilha de ${childDisplayName}`;

    // Aplica objetos colocados pelo filho e interiores salvos
    if (!this.indoorSceneManager?.isIndoor) {
      this.applyPlayerPlacedObjects(islandData.placedObjects || []);
    }
    if (this.indoorSceneManager && islandData.indoorMaps) {
      this.indoorSceneManager.importSavedIndoors?.(islandData.indoorMaps);
    }

    // Carrega avatar próprio do responsável (ou abre personalização com roupas desbloqueadas pelo filho)
    const parentProfile = await this.supabaseClient.loadParentProfile();
    const localParentRaw = localStorage.getItem(`kidslearn_parent_avatar_${this.supabaseClient.user?.id || 'default'}`);
    let parentAvatar = parentProfile?.customAvatar || null;
    if (!parentAvatar && localParentRaw) {
      try { parentAvatar = JSON.parse(localParentRaw); } catch (_) {}
    }

    const bindBannerEvents = () => {
      if (this._parentBannerBound) return;
      this._parentBannerBound = true;
      document.getElementById('btn-parent-customize-avatar')?.addEventListener('click', () => {
        this.openCharacterCreator(this.player.customAvatarConfig || { ...DEFAULT_AVATAR_CONFIG, name: 'Responsável' }, {
          ownedClothes: this.parentVisitChildOwnedOutfits
        });
      });
      document.getElementById('btn-parent-open-tutorial')?.addEventListener('click', () => {
        this.openParentTutorialModal();
      });
      document.getElementById('btn-parent-exit-portal')?.addEventListener('click', async () => {
        await this.supabaseClient?.publishIslandVisitPresence?.(this.parentVisitChildUid, 'parent', { online: false });
        window.location.href = '/parent-portal.html';
      });
      document.getElementById('btn-close-parent-tutorial')?.addEventListener('click', () => {
        const tutModal = document.getElementById('parent-visit-tutorial-modal');
        if (tutModal) tutModal.style.display = 'none';
        localStorage.setItem('kidslearn_parent_tutorial_done', 'true');
        this.supabaseClient?.saveParentProfile?.({ parentTutorialDone: true });
      });
    };
    bindBannerEvents();

    if (parentAvatar) {
      this.player.customAvatarConfig = { ...DEFAULT_AVATAR_CONFIG, ...parentAvatar };
      this.player.setCustomAvatar(this.player.customAvatarConfig);
      this.updateHeroHeaderBadge?.('custom_avatar');
      const tutDone = Boolean(parentProfile?.parentTutorialDone || localStorage.getItem('kidslearn_parent_tutorial_done') === 'true');
      if (!tutDone) {
        this.openParentTutorialModal();
      }
    } else {
      const initialParentConfig = { ...DEFAULT_AVATAR_CONFIG, name: 'Responsável' };
      this.player.customAvatarConfig = initialParentConfig;
      this.player.setCustomAvatar(initialParentConfig);
      this.openCharacterCreator(initialParentConfig, {
        ownedClothes: this.parentVisitChildOwnedOutfits
      });
    }

    // Inicia sincronização ao vivo de objetos e presença com o filho
    this.startFamilyVisitLiveSync(childUid, 'parent');
    this.showToast(`Você entrou na ilha de ${childDisplayName}!`, 4500);
  }

  startFamilyVisitLiveSync(childUid, role) {
    if (!childUid || !this.supabaseClient) return;
    if (typeof this._familyObjectsUnsub === 'function') {
      try { this._familyObjectsUnsub(); } catch (_) {}
    }
    if (typeof this._familyPresenceUnsub === 'function') {
      try { this._familyPresenceUnsub(); } catch (_) {}
    }
    if (this._familyPresenceInterval) {
      clearInterval(this._familyPresenceInterval);
    }

    this._familyVisitChildUid = childUid;
    this._familyVisitRole = role;
    this._lastFamilyChatId = null;
    this.remoteFamilyVisitor = null;

    // 1. Escuta reorganização de objetos em tempo real
    this._familyObjectsUnsub = this.supabaseClient.subscribeChildIslandObjects(childUid, (snapshot) => {
      if (!snapshot) return;
      if (role === 'parent' && Array.isArray(snapshot.ownedOutfits) && snapshot.ownedOutfits.length > 0) {
        this.parentVisitChildOwnedOutfits = snapshot.ownedOutfits;
      }
      if (!this.indoorSceneManager?.isIndoor && !this.playModeInteraction?.activeMode) {
        this.applyPlayerPlacedObjects(snapshot.placedObjects || []);
      }
    });

    // 2. Escuta presença e chat familiar ao vivo
    this._familyPresenceUnsub = this.supabaseClient.subscribeIslandVisitPresence(childUid, (visitData) => {
      if (!visitData) return;
      const otherKey = role === 'parent' ? 'childHost' : 'parentVisitor';
      const other = visitData[otherKey];
      const nowMs = Date.now();
      if (other && other.online !== false && (nowMs - Number(other.updatedAtMs || 0)) < 18000) {
        const wasOffline = !this.remoteFamilyVisitor;
        this.remoteFamilyVisitor = other;
        if (wasOffline && role === 'child') {
          this.showToast(`${other.name || 'Seu responsável'} chegou para visitar sua ilha!`, 5000);
        }
      } else {
        this.remoteFamilyVisitor = null;
      }

      const chat = visitData.lastChat;
      if (chat && chat.id && chat.id !== this._lastFamilyChatId && chat.senderRole !== role) {
        this._lastFamilyChatId = chat.id;
        if ((nowMs - Number(chat.sentAtMs || 0)) < 15000) {
          const rx = other?.x ?? this.player?.x ?? 320;
          const ry = other?.y ?? this.player?.y ?? 320;
          this.dialogueSystem?.addSpeechBubble?.(`family_${chat.senderRole}`, `${chat.senderName}: ${chat.text}`, { x: rx, y: ry });
        }
      }
    });

    // 3. Publica presença própria periodicamente (a cada 1.2s)
    const publishNow = () => {
      if (!this.player || (typeof document !== 'undefined' && document.hidden)) return;
      this.supabaseClient?.publishIslandVisitPresence?.(childUid, role, {
        online: true,
        x: Math.round(this.player.x || 0),
        y: Math.round(this.player.y || 0),
        direction: this.player.direction || 'down',
        isMoving: Boolean(this.player.isMoving),
        inIndoorId: this.indoorSceneManager?.isIndoor ? (this.indoorSceneManager.currentIndoorId || 'indoor') : null,
        name: this.getLocalPlayerName ? this.getLocalPlayerName() : (role === 'parent' ? 'Responsável' : 'Aventureiro'),
        avatarConfig: this.player.customAvatarConfig || null
      });
    };
    publishNow();
    this._familyPresenceInterval = setInterval(publishNow, 1200);

    window.addEventListener('pagehide', () => {
      this.supabaseClient?.publishIslandVisitPresence?.(childUid, role, { online: false });
    }, { once: true });
  }

  renderLiveFamilyVisitor(ctx) {
    const remote = this.remoteFamilyVisitor;
    if (!remote || !this.player?.modularRenderer) return;
    const localIndoor = this.indoorSceneManager?.isIndoor ? (this.indoorSceneManager.currentIndoorId || 'indoor') : null;
    if ((remote.inIndoorId || null) !== localIndoor) return;

    const rx = Math.round(Number(remote.x || 0));
    const ry = Math.round(Number(remote.y || 0));
    const cfg = remote.avatarConfig ? { ...DEFAULT_AVATAR_CONFIG, ...remote.avatarConfig } : DEFAULT_AVATAR_CONFIG;
    const animName = remote.isMoving ? 'walk' : 'idle';
    const animTime = (performance.now() / 1000);

    try {
      this.player.modularRenderer.render(
        ctx,
        rx + 32,
        ry + 44,
        remote.direction || 'down',
        animName,
        animTime,
        cfg,
        0.22
      );

      const label = remote.name || (this._familyVisitRole === 'child' ? 'Responsável' : 'Filho');
      ctx.save();
      ctx.font = 'bold 10.5px "Nunito", sans-serif';
      const w = Math.max(48, ctx.measureText(label).width + 16);
      const bx = rx + 32 - w / 2;
      const by = ry - 20;
      ctx.fillStyle = 'rgba(253, 251, 247, 0.94)';
      ctx.strokeStyle = '#0f8e83';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(bx, by, w, 18, 9);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#794f27';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, rx + 32, by + 9.5);
      ctx.restore();
    } catch (_) {}
  }

  setupAuthUI() {
    const modal = document.getElementById('auth-modal');
    const triggerBtn = document.getElementById('btn-cloud-account');
    const closeBtn = document.getElementById('btn-close-auth');
    const labelEl = document.getElementById('cloud-account-label');

    const formContainer = document.getElementById('auth-form-container');
    const confirmationNotice = document.getElementById('auth-confirmation-notice');
    const confirmTitle = document.getElementById('auth-confirm-title');
    const confirmTargetBadge = document.getElementById('auth-confirm-target-badge');
    const confirmTargetText = document.getElementById('auth-confirm-target-text');
    const confirmMessage = document.getElementById('auth-confirm-message');
    const confirmInstruction = document.getElementById('auth-confirm-instruction');
    const confirmBackBtn = document.getElementById('btn-confirm-back');

    const tabLogin = document.getElementById('auth-tab-login');
    const tabSignup = document.getElementById('auth-tab-signup');
    const authTurnstile = new TurnstileWidget('auth-turnstile-container', { action: 'login' });
    const nicknameInput = document.getElementById('auth-nickname');
    const emailInput = document.getElementById('auth-email');
    const passwordInput = document.getElementById('auth-password');
    const rememberCheckbox = document.getElementById('auth-remember-credentials');
    const loadSavedLogin = () => {
      try {
        const raw = localStorage.getItem('kidslearncode_saved_login');
        if (!raw) {
          if (rememberCheckbox) rememberCheckbox.checked = false;
          return;
        }
        const parsed = JSON.parse(decodeURIComponent(escape(atob(raw))));
        const emailEl = document.getElementById('auth-email');
        const passEl = document.getElementById('auth-password');
        if (parsed && typeof parsed.email === 'string') {
          if (emailEl) emailEl.value = parsed.email;
          if (passEl && typeof parsed.password === 'string') passEl.value = parsed.password;
          if (rememberCheckbox) rememberCheckbox.checked = true;
        }
      } catch {
        if (rememberCheckbox) rememberCheckbox.checked = false;
      }
    };
    const persistSavedLogin = (emailVal, passVal = '') => {
      try {
        if (rememberCheckbox?.checked && emailVal) {
          const encoded = btoa(unescape(encodeURIComponent(JSON.stringify({ email: emailVal, password: passVal }))));
          localStorage.setItem('kidslearncode_saved_login', encoded);
        } else {
          localStorage.removeItem('kidslearncode_saved_login');
        }
      } catch {}
    };
    loadSavedLogin();
    rememberCheckbox?.addEventListener('change', () => {
      if (!rememberCheckbox.checked) {
        try { localStorage.removeItem('kidslearncode_saved_login'); } catch {}
      }
    });
    const togglePasswordBtn = document.getElementById('btn-toggle-auth-password');
    const iconEyeOpenPass = document.getElementById('icon-eye-open-password');
    const iconEyeOffPass = document.getElementById('icon-eye-off-password');
    const confirmPasswordContainer = document.getElementById('auth-confirm-password-container');
    const confirmPasswordInput = document.getElementById('auth-confirm-password');
    const toggleConfirmPasswordBtn = document.getElementById('btn-toggle-auth-confirm-password');
    const iconEyeOpenConfirm = document.getElementById('icon-eye-open-confirm');
    const iconEyeOffConfirm = document.getElementById('icon-eye-off-confirm');
    const ageContainer = document.getElementById('auth-age-verification-container');
    const birthdateInput = document.getElementById('auth-birthdate-input');
    const btnOpenDatePicker = document.getElementById('btn-open-datepicker');
    const ageCalcBadge = document.getElementById('auth-age-calc-badge');
    const parentEmailContainer = document.getElementById('auth-parent-email-container');
    const parentEmailInput = document.getElementById('auth-parent-email');
    const parentConsentCheckbox = document.getElementById('auth-parent-consent-checkbox');
    const submitBtn = document.getElementById('btn-submit-auth');
    const signoutBtn = document.getElementById('btn-signout-auth');

    const resetPasswordVisibility = () => {
      if (passwordInput) passwordInput.type = 'password';
      if (iconEyeOpenPass) iconEyeOpenPass.style.display = 'block';
      if (iconEyeOffPass) iconEyeOffPass.style.display = 'none';
      if (confirmPasswordInput) confirmPasswordInput.type = 'password';
      if (iconEyeOpenConfirm) iconEyeOpenConfirm.style.display = 'block';
      if (iconEyeOffConfirm) iconEyeOffConfirm.style.display = 'none';
    };

    togglePasswordBtn?.addEventListener('click', () => {
      if (!passwordInput) return;
      const isHidden = passwordInput.type === 'password';
      passwordInput.type = isHidden ? 'text' : 'password';
      if (iconEyeOpenPass) iconEyeOpenPass.style.display = isHidden ? 'none' : 'block';
      if (iconEyeOffPass) iconEyeOffPass.style.display = isHidden ? 'block' : 'none';
      passwordInput.focus();
    });

    toggleConfirmPasswordBtn?.addEventListener('click', () => {
      if (!confirmPasswordInput) return;
      const isHidden = confirmPasswordInput.type === 'password';
      confirmPasswordInput.type = isHidden ? 'text' : 'password';
      if (iconEyeOpenConfirm) iconEyeOpenConfirm.style.display = isHidden ? 'none' : 'block';
      if (iconEyeOffConfirm) iconEyeOffConfirm.style.display = isHidden ? 'block' : 'none';
      confirmPasswordInput.focus();
    });

    // Forgot Password & Reset Views
    const forgotBtn = document.getElementById('btn-forgot-password');
    const resetContainer = document.getElementById('auth-reset-container');
    const resetEmailInput = document.getElementById('auth-reset-email');
    const submitResetBtn = document.getElementById('btn-submit-reset');
    const backFromResetBtn = document.getElementById('btn-back-from-reset');
    const newPasswordContainer = document.getElementById('auth-new-password-container');
    const newPasswordInput = document.getElementById('auth-new-password');
    const submitNewPasswordBtn = document.getElementById('btn-submit-new-password');

    const statusBadge = document.getElementById('auth-badge-status');
    const userNameEl = document.getElementById('auth-user-name');
    const userEmailEl = document.getElementById('auth-user-email');

    let mode = 'login'; // 'login' or 'signup'
    let calculatedAge = null;
    let calculatedDateStr = '';

    const refreshAuthUI = () => {
      const user = this.supabaseClient.user;
      const isGuest = user?.isGuest ?? true;

      this.updateAdminAndModeUI();

      if (statusBadge) {
        statusBadge.innerText = isGuest ? 'Modo Offline' : 'Conta Conectada';
        statusBadge.style.background = isGuest ? '#334155' : '#047857';
      }

      if (userNameEl) {
        userNameEl.innerText = user?.user_metadata?.nickname || (isGuest ? (user?.nickname || 'Aventureiro') : user.email.split('@')[0]);
      }

      if (userEmailEl) {
        userEmailEl.innerText = user?.email || 'offline@kidslearncode.local';
      }

      if (signoutBtn) {
        signoutBtn.style.display = isGuest ? 'none' : 'block';
      }

      if (this.updateHeroHeaderBadge && this.player) {
        this.updateHeroHeaderBadge(this.player.heroId);
      }
    };

    this.refreshAuthUI = refreshAuthUI;

    const paymentContainer = document.getElementById('auth-payment-container');
    const btnConfirmCheck = document.getElementById('btn-confirm-check');
    const labelConfirmCheck = document.getElementById('label-confirm-check');
    const btnConfirmResend = document.getElementById('btn-confirm-resend');
    const parentInviteBox = document.getElementById('auth-parent-invite-box');
    const parentInviteText = document.getElementById('auth-parent-invite-text');
    const couponInput = document.getElementById('auth-coupon-input');
    const btnApplyCoupon = document.getElementById('btn-apply-coupon');
    const couponFeedback = document.getElementById('auth-coupon-feedback');
    const paymentPriceEl = document.getElementById('auth-payment-price');
    const btnPayPix = document.getElementById('btn-pay-pix');
    const labelPayPix = document.getElementById('label-pay-pix');
    const btnVerifyPix = document.getElementById('btn-verify-pix');
    const labelVerifyPix = document.getElementById('label-verify-pix');
    const btnPaymentSignout = document.getElementById('btn-payment-signout');

    let appliedCouponState = null;

    const showConfirmationView = ({ targetEmail = '', isMinor = false, parentEmail = null } = {}) => {
      if (formContainer) formContainer.style.display = 'none';
      if (resetContainer) resetContainer.style.display = 'none';
      if (newPasswordContainer) newPasswordContainer.style.display = 'none';
      if (paymentContainer) paymentContainer.style.display = 'none';
      if (confirmationNotice) confirmationNotice.style.display = 'flex';
      const cleanParent = parentEmail ? String(parentEmail).trim().toLowerCase() : null;
      const routedToParent = Boolean(cleanParent && (isMinor || cleanParent));
      const displayTarget = routedToParent ? cleanParent : (targetEmail || 'seu e-mail');

      if (confirmTitle) {
        confirmTitle.innerText = routedToParent ? 'Autorização do Responsável' : 'Confirmação de E-mail';
      }
      if (confirmTargetBadge && confirmTargetText) {
        confirmTargetBadge.style.display = 'inline-flex';
        confirmTargetText.innerText = routedToParent
          ? `Enviado para: ${displayTarget} (e-mail dos pais)`
          : `Enviado para: ${displayTarget}`;
      }
      if (confirmMessage) {
        confirmMessage.innerText = routedToParent
          ? `Link enviado para ${displayTarget}. Peça ao responsável para autorizar no Portal dos Pais.`
          : `Link enviado para ${displayTarget}. Abra seu e-mail e clique no botão para ativar.`;
      }
      if (confirmInstruction) {
        confirmInstruction.innerText = routedToParent
          ? 'Depois que o responsável aprovar, toque abaixo.'
          : 'Depois de clicar no link, toque abaixo.';
      }
      if (labelConfirmCheck) {
        labelConfirmCheck.innerText = routedToParent ? 'O responsável já confirmou' : 'Já confirmei meu e-mail';
      }
      if (btnConfirmResend) {
        btnConfirmResend.innerText = routedToParent
          ? 'Reenviar link para o e-mail dos pais'
          : 'Reenviar link de confirmação';
      }
      if (parentInviteBox && parentInviteText) {
        if (routedToParent) {
          parentInviteBox.style.display = 'block';
          parentInviteText.innerText = `ECA (Lei 8.069/90): Por ser menor de idade, a confirmação foi enviada exclusivamente para ${cleanParent} (e-mail dos pais), e não para o e-mail da criança.`;
        } else {
          parentInviteBox.style.display = 'none';
        }
      }
      if (modal) modal.style.display = 'flex';
    };

    const showPaymentView = () => {
      if (formContainer) formContainer.style.display = 'none';
      if (resetContainer) resetContainer.style.display = 'none';
      if (newPasswordContainer) newPasswordContainer.style.display = 'none';
      if (confirmationNotice) confirmationNotice.style.display = 'none';

      const subInfo = this.supabaseClient?.getSubscriptionInfo?.();
      const isMinor = this.supabaseClient?.isMinorUser?.() === true;
      const isExpired = Boolean(subInfo?.expired);
      const parentEmail = String(this.supabaseClient?.profile?.parentEmail || '').trim().toLowerCase();

      const payTitleEl = document.getElementById('auth-payment-title');
      const payDescEl = document.getElementById('auth-payment-desc');
      const minorNoticeEl = document.getElementById('auth-payment-minor-notice');
      const minorTextEl = document.getElementById('auth-payment-minor-text');
      const priceBoxEl = document.getElementById('auth-payment-price-box');
      const payBtnEl = document.getElementById('btn-pay-pix');
      const payLabelEl = document.getElementById('label-pay-pix');
      const verifyLabelEl = document.getElementById('label-verify-pix');

      if (isExpired) {
        if (payTitleEl) payTitleEl.innerText = 'Sua assinatura de 30 dias expirou';
        if (isMinor) {
          if (payDescEl) {
            payDescEl.innerText = 'Seu progresso, dragões e ilha estão salvos com segurança! Para continuar jogando, peça ao seu responsável para renovar a assinatura.';
          }
          if (minorNoticeEl) minorNoticeEl.style.display = 'flex';
          if (minorTextEl) {
            minorTextEl.innerText = parentEmail
              ? `O responsável (${parentEmail}) pode renovar a assinatura em segundos pelo Portal dos Pais.`
              : 'Seu responsável pode renovar a assinatura em poucos segundos pelo Portal dos Pais.';
          }
          if (priceBoxEl) priceBoxEl.style.display = 'none';
          if (payBtnEl) payBtnEl.style.display = 'none';
          if (verifyLabelEl) verifyLabelEl.innerText = 'Já foi renovada — Verificar acesso';
        } else {
          if (payDescEl) {
            payDescEl.innerText = 'Seu progresso, dragões e ilha estão salvos com segurança! Renove sua assinatura mensal via Pix para continuar sua aventura.';
          }
          if (minorNoticeEl) minorNoticeEl.style.display = 'none';
          if (priceBoxEl) priceBoxEl.style.display = 'flex';
          if (payBtnEl) payBtnEl.style.display = 'flex';
          if (payLabelEl) payLabelEl.innerText = 'Renovar Assinatura via Pix (R$ 15,90)';
          if (verifyLabelEl) verifyLabelEl.innerText = 'Já paguei — Verificar acesso';
        }
      } else {
        if (payTitleEl) payTitleEl.innerText = 'Ativar Assinatura Individual';
        if (payDescEl) {
          payDescEl.innerText = 'Assine via Pix para liberar o acesso mensal completo. Se tiver cupom de desconto, aplique direto na tela do Pix.';
        }
        if (minorNoticeEl) minorNoticeEl.style.display = 'none';
        if (priceBoxEl) priceBoxEl.style.display = 'flex';
        if (payBtnEl) payBtnEl.style.display = 'flex';
        if (payLabelEl) payLabelEl.innerText = 'Pagar com Pix';
        if (verifyLabelEl) verifyLabelEl.innerText = 'Já paguei — Verificar acesso';
      }

      if (paymentContainer) paymentContainer.style.display = 'flex';
      if (modal) modal.style.display = 'flex';
    };

    // Verificação periódica silenciosa durante a sessão: se os 30 dias expirarem enquanto joga, salva e solicita renovação
    if (!this._subscriptionExpiryInterval) {
      this._subscriptionExpiryInterval = window.setInterval(() => {
        if (!this.supabaseClient?.user || this.supabaseClient.user.isGuest) return;
        const subInfo = this.supabaseClient.getSubscriptionInfo?.();
        if (subInfo?.expired && modal && modal.style.display !== 'flex') {
          this.saveGameToStorage?.().catch?.(() => {});
          showPaymentView();
          this.showToast('Sua assinatura de 30 dias expirou. Seu progresso foi salvo com segurança!', 6000);
        }
      }, 5 * 60 * 1000);
    }

    this.openAuthModal = (targetMode = 'login') => {
      if (confirmationNotice) confirmationNotice.style.display = 'none';
      if (paymentContainer) paymentContainer.style.display = 'none';
      if (resetContainer) resetContainer.style.display = 'none';
      if (newPasswordContainer) newPasswordContainer.style.display = 'none';
      if (formContainer) formContainer.style.display = 'flex';
      if (targetMode === 'signup') {
        tabSignup?.click();
      } else {
        tabLogin?.click();
      }
      if (passwordInput) passwordInput.value = '';
      if (confirmPasswordInput) confirmPasswordInput.value = '';
      if (birthdateInput) birthdateInput.value = '';
      if (ageCalcBadge) ageCalcBadge.style.display = 'none';
      calculatedAge = null;
      calculatedDateStr = '';
      resetPasswordVisibility();
      if (modal) modal.style.display = 'flex';
      authTurnstile.mount(targetMode === 'signup' ? 'signup' : 'login');
      refreshAuthUI();
    };

    this.resetToLoginModal = () => this.openAuthModal('login');

    const sessionConflictModal = document.getElementById('session-conflict-modal');
    const sessionConflictMessage = document.getElementById('session-conflict-message');
    const btnConfirmSessionTakeover = document.getElementById('btn-confirm-session-takeover');
    const btnCancelSessionTakeover = document.getElementById('btn-cancel-session-takeover');
    const btnCloseSessionConflict = document.getElementById('btn-close-session-conflict');
    const sessionKickedModal = document.getElementById('session-kicked-modal');
    const sessionKickedMessage = document.getElementById('session-kicked-message');
    const btnSessionKickedOk = document.getElementById('btn-session-kicked-ok');

    let pendingConflictCreds = null;

    const showSessionConflictModal = (activeSession = null, creds = null) => {
      pendingConflictCreds = creds;
      if (sessionConflictMessage) {
        const deviceLabel = activeSession?.platform
          ? ` (${activeSession.platform})`
          : (activeSession?.deviceType === 'mobile' ? ' (Mobile)' : '');
        sessionConflictMessage.textContent = `Sua conta está ativa em outro aparelho${deviceLabel}. Deseja desconectar o aparelho anterior e continuar aqui?`;
      }
      if (btnConfirmSessionTakeover) {
        btnConfirmSessionTakeover.disabled = false;
        btnConfirmSessionTakeover.textContent = 'Desconectar anterior e entrar';
      }
      if (sessionConflictModal) {
        sessionConflictModal.style.display = 'flex';
      }
    };

    const handleCancelSessionConflict = async () => {
      pendingConflictCreds = null;
      if (sessionConflictModal) sessionConflictModal.style.display = 'none';
      await this.supabaseClient.cancelSessionTakeover?.();
      refreshAuthUI();
      if (modal) modal.style.display = 'flex';
    };

    btnCancelSessionTakeover?.addEventListener('click', handleCancelSessionConflict);
    btnCloseSessionConflict?.addEventListener('click', handleCancelSessionConflict);

    btnConfirmSessionTakeover?.addEventListener('click', async () => {
      btnConfirmSessionTakeover.disabled = true;
      btnConfirmSessionTakeover.textContent = 'Conectando...';
      const res = await this.supabaseClient.confirmSessionTakeover();
      btnConfirmSessionTakeover.disabled = false;
      btnConfirmSessionTakeover.textContent = 'Desconectar anterior e entrar';
      if (sessionConflictModal) sessionConflictModal.style.display = 'none';

      if (res.success) {
        if (pendingConflictCreds?.email && pendingConflictCreds?.password) {
          persistSavedLogin(pendingConflictCreds.email, pendingConflictCreds.password);
        }
        pendingConflictCreds = null;
        if (res.requiresConfirmation) {
          showConfirmationView({
            targetEmail: res.confirmTarget || res.user?.email || '',
            isMinor: Boolean(res.isMinor),
            parentEmail: res.parentEmail || null
          });
          refreshAuthUI();
        } else if (res.requiresPayment) {
          showPaymentView();
          refreshAuthUI();
        } else {
          refreshAuthUI();
          await this.loadGameFromStorage();
          if (modal) modal.style.display = 'none';
          this.initPlaytimeController?.();
          this.checkAndRunOnboardingOrTutorial(false);
        }
      } else {
        pendingConflictCreds = null;
        this.showToast(res.error || 'Não foi possível assumir a sessão.');
      }
    });

    btnSessionKickedOk?.addEventListener('click', () => {
      if (sessionKickedModal) sessionKickedModal.style.display = 'none';
      this.openAuthModal('login');
    });

    // Ouvinte automático para ativação de conta via confirmação de e-mail, redefinição de senha ou sessão única
    this.supabaseClient.onAuthChange(async (user, profile, event) => {
      if (event === 'SESSION_CONFLICT') {
        showSessionConflictModal(profile?.activeSession || null, null);
        return;
      }
      if (event === 'SESSION_KICKED') {
        this.isAutoSavePaused = true;
        if (this.player) this.player.resetKeys?.();
        if (sessionKickedMessage) {
          const newPlatform = profile?.newSession?.platform ? ` (${profile.newSession.platform})` : '';
          sessionKickedMessage.textContent = `Sua conta foi conectada em outro aparelho${newPlatform}. Para proteger seu progresso, esta sessão foi desconectada.`;
        }
        if (sessionKickedModal) {
          sessionKickedModal.style.display = 'flex';
        }
        refreshAuthUI();
        return;
      }
      if (event === 'PASSWORD_RECOVERY') {
        if (confirmationNotice) confirmationNotice.style.display = 'none';
        if (formContainer) formContainer.style.display = 'none';
        if (resetContainer) resetContainer.style.display = 'none';
        if (newPasswordContainer) newPasswordContainer.style.display = 'flex';
        modal.style.display = 'flex';
        this.showToast('Digite sua nova senha de acesso à Ilha Lua.', 5000);
        return;
      }

      if (user && !user.isGuest) {
        // Modo Visitante Parental (?parentVisit=<childUid>) — entrada direta do responsável na ilha do filho
        const parentVisitChildUid = typeof window !== 'undefined'
          ? new URLSearchParams(window.location.search).get('parentVisit')
          : null;
        if (parentVisitChildUid) {
          if (confirmationNotice) confirmationNotice.style.display = 'none';
          if (paymentContainer) paymentContainer.style.display = 'none';
          if (resetContainer) resetContainer.style.display = 'none';
          if (newPasswordContainer) newPasswordContainer.style.display = 'none';
          if (formContainer) formContainer.style.display = 'flex';
          if (modal) modal.style.display = 'none';
          refreshAuthUI();
          await this.enterParentVisitorMode(parentVisitChildUid);
          return;
        }

        // Verifica retorno do pagamento Pix AbacatePay (?payment=success)
        if (typeof window !== 'undefined' && window.location.search.includes('payment=success')) {
          const urlParams = new URLSearchParams(window.location.search);
          const billingId = urlParams.get('billingId') || '';
          let payCheck = await this.supabaseClient.markPaymentCompletedFromReturn(billingId);
          if (!payCheck?.paid) {
            await new Promise((r) => setTimeout(r, 2500));
            payCheck = await this.supabaseClient.markPaymentCompletedFromReturn(billingId);
          }
          window.history.replaceState({}, '', window.location.pathname);
          if (payCheck?.paid) {
            this.showToast('Pagamento confirmado! Bem-vindo à Ilha Lua!', 6000);
          } else {
            this.showToast(payCheck?.error || 'Pagamento Pix em processamento. Clique em "Já paguei — Verificar acesso" em alguns segundos.', 7000);
          }
        }

        const isAdmin = this.supabaseClient.isAdminUser(user, profile);
        if (!isAdmin && !user.emailVerified) {
          refreshAuthUI();
          showConfirmationView({
            targetEmail: user.email,
            isMinor: Boolean(profile?.isMinor),
            parentEmail: profile?.parentEmail || null
          });
          return;
        }

        if (this.supabaseClient.needsPaymentActivation(user, profile)) {
          refreshAuthUI();
          showPaymentView();
          return;
        }

        if (confirmationNotice) confirmationNotice.style.display = 'none';
        if (paymentContainer) paymentContainer.style.display = 'none';
        if (resetContainer) resetContainer.style.display = 'none';
        if (newPasswordContainer) newPasswordContainer.style.display = 'none';
        if (formContainer) formContainer.style.display = 'flex';
        if (modal) modal.style.display = 'none';
        this.mobileEnv?.updateLayoutState?.();
        refreshAuthUI();
        await this.loadGameFromStorage();
        this.initPlaytimeController();
        if (user.id) {
          this.startFamilyVisitLiveSync(user.id, 'child');
        }
        if (event === 'SIGNED_IN' || event === 'USER_UPDATED') {
          this.checkAndRunOnboardingOrTutorial(Boolean(this._justSignedUp));
        }
      } else {
        this._cloudSaveLoadedForUid = null;
        this.stopPlaytimeController();
        this.tutorialManager?.hideTutorial?.();
        refreshAuthUI();
        if (!this.exitingToHome) this.openAuthModal('login');
        this.mobileEnv?.updateLayoutState?.();
      }
    });

    triggerBtn?.addEventListener('click', () => {
      if (this.isAnyModalOpen()) return;
      this.openAuthModal('login');
    });


    // Controles de tempo de tela dos pais (dismiss de 5min e saída ao esgotar)
    document.getElementById('btn-dismiss-playtime-warning')?.addEventListener('click', () => {
      const w = document.getElementById('hud-playtime-warning');
      if (w) w.style.display = 'none';
    });

    document.getElementById('btn-confirm-playtime-exit')?.addEventListener('click', () => {
      this.exitToHome({
        dismiss: () => {
          const limitModal = document.getElementById('modal-playtime-limit');
          if (limitModal) limitModal.style.display = 'none';
        }
      });
    });

    const submitBtnLabel = document.getElementById('btn-submit-auth-label');

    closeBtn?.addEventListener('click', () => {
      const user = this.supabaseClient.user;
      if (!user || user.isGuest) {
        this.showToast('Por favor, entre ou crie sua conta para jogar na Ilha Lua!');
        return;
      }
      modal.style.display = 'none';
    });

    confirmBackBtn?.addEventListener('click', () => {
      if (confirmationNotice) confirmationNotice.style.display = 'none';
      if (formContainer) formContainer.style.display = 'flex';
    });

    forgotBtn?.addEventListener('click', () => {
      if (formContainer) formContainer.style.display = 'none';
      if (resetContainer) {
        resetContainer.style.display = 'flex';
        if (resetEmailInput && emailInput && emailInput.value) {
          resetEmailInput.value = emailInput.value;
        }
        resetEmailInput?.focus();
      }
    });

    backFromResetBtn?.addEventListener('click', () => {
      if (resetContainer) resetContainer.style.display = 'none';
      if (formContainer) formContainer.style.display = 'flex';
    });

    const resetStatusBox = document.getElementById('auth-reset-status-box');
    const labelSubmitReset = document.getElementById('label-submit-reset');

    submitResetBtn?.addEventListener('click', async () => {
      soundFX?.playPop(1.1);
      const email = resetEmailInput?.value.trim() || '';
      if (!email || !email.includes('@') || !email.includes('.')) {
        if (resetStatusBox) {
          resetStatusBox.style.display = 'block';
          resetStatusBox.style.background = '#fee2e2';
          resetStatusBox.style.color = '#991b1b';
          resetStatusBox.style.border = '1px solid #f87171';
          resetStatusBox.innerText = 'Por favor, informe um e-mail válido.';
        }
        this.showToast('Por favor, informe um e-mail válido para a recuperação.');
        return;
      }

      submitResetBtn.disabled = true;
      submitResetBtn.style.opacity = '0.7';
      submitResetBtn.style.pointerEvents = 'none';
      if (labelSubmitReset) labelSubmitReset.innerText = 'Enviando e-mail...';
      if (resetStatusBox) {
        resetStatusBox.style.display = 'block';
        resetStatusBox.style.background = '#e0f2fe';
        resetStatusBox.style.color = '#0369a1';
        resetStatusBox.style.border = '1px solid #38bdf8';
        resetStatusBox.innerText = 'Conectando ao servidor e enviando e-mail de recuperação...';
      }

      const res = await this.supabaseClient.resetPassword(email);

      submitResetBtn.disabled = false;
      submitResetBtn.style.opacity = '1';
      submitResetBtn.style.pointerEvents = 'auto';
      if (labelSubmitReset) labelSubmitReset.innerText = 'Enviar Link';

      if (res.success) {
        soundFX?.playPop(1.3);
        if (resetStatusBox) {
          resetStatusBox.style.display = 'block';
          resetStatusBox.style.background = '#e6f9f6';
          resetStatusBox.style.color = '#0f8e83';
          resetStatusBox.style.border = '1px solid #19c8b9';
          resetStatusBox.innerHTML = `<strong>E-mail enviado!</strong><br>Verifique a caixa de entrada de <strong>${email}</strong> e clique no link recebido.`;
        }
        this.showToast(res.message || 'Instruções enviadas para seu e-mail!', 7000);
      } else {
        soundFX?.playPop(0.7);
        if (resetStatusBox) {
          resetStatusBox.style.display = 'block';
          resetStatusBox.style.background = '#fee2e2';
          resetStatusBox.style.color = '#991b1b';
          resetStatusBox.style.border = '1px solid #f87171';
          resetStatusBox.innerText = res.error || 'Erro ao enviar o link de recuperação.';
        }
        this.showToast(res.error || 'Erro ao enviar o link de recuperação.');
      }
    });

    submitNewPasswordBtn?.addEventListener('click', async () => {
      const newPass = newPasswordInput?.value.trim() || '';
      if (newPass.length < 6) {
        this.showToast('A nova senha deve ter no mínimo 6 caracteres.');
        return;
      }
      submitNewPasswordBtn.disabled = true;
      const res = await this.supabaseClient.updatePassword(newPass);
      submitNewPasswordBtn.disabled = false;
      if (res.success) {
        this.showToast(res.message, 5000);
        if (newPasswordContainer) newPasswordContainer.style.display = 'none';
        modal.style.display = 'none';
        refreshAuthUI();
        await this.loadGameFromStorage();
      } else {
        this.showToast(res.error || 'Erro ao redefinir a nova senha.');
      }
    });

    const updateAgeVisibility = () => {
      const isMinor = calculatedAge === null || calculatedAge < 18;
      if (parentEmailContainer) {
        parentEmailContainer.style.display = isMinor ? 'flex' : 'none';
      }
    };

    if (birthdateInput && btnOpenDatePicker) {
      this.birthDatePicker = new AnimalIslandDatePicker({
        inputElement: birthdateInput,
        triggerButton: btnOpenDatePicker,
        onDateChange: ({ isValid, age, dateStr }) => {
          if (isValid && age !== null && age >= 0 && age <= 120) {
            calculatedAge = age;
            calculatedDateStr = dateStr;
            if (ageCalcBadge) {
              ageCalcBadge.innerText = `${age} ${age === 1 ? 'ano' : 'anos'}`;
              ageCalcBadge.style.display = 'inline-block';
            }
            updateAgeVisibility();
          } else {
            calculatedAge = null;
            calculatedDateStr = '';
            if (ageCalcBadge) {
              ageCalcBadge.style.display = 'none';
            }
            updateAgeVisibility();
          }
        }
      });
    }

    const passwordMatchMsg = document.getElementById('auth-password-match-msg');
    const authFormError = document.getElementById('auth-form-error');

    const showAuthFormError = (msg) => {
      if (authFormError) {
        if (msg) {
          authFormError.innerText = msg;
          authFormError.style.display = 'block';
        } else {
          authFormError.innerText = '';
          authFormError.style.display = 'none';
        }
      }
      if (msg) this.showToast(msg);
    };

    const updatePasswordMatchFeedback = () => {
      if (mode !== 'signup' || !passwordMatchMsg || !confirmPasswordInput) {
        if (passwordMatchMsg) passwordMatchMsg.style.display = 'none';
        if (confirmPasswordInput) confirmPasswordInput.style.borderColor = 'var(--animal-border, #c4b89e)';
        return;
      }
      const pass = passwordInput?.value || '';
      const confirm = confirmPasswordInput.value || '';
      if (!confirm) {
        passwordMatchMsg.style.display = 'none';
        confirmPasswordInput.style.borderColor = 'var(--animal-border, #c4b89e)';
        return;
      }
      if (pass !== confirm) {
        passwordMatchMsg.style.display = 'block';
        passwordMatchMsg.style.background = '#fee2e2';
        passwordMatchMsg.style.color = '#991b1b';
        passwordMatchMsg.style.border = '1.5px solid #f87171';
        passwordMatchMsg.innerText = 'As senhas digitadas não coincidem.';
        confirmPasswordInput.style.borderColor = '#ef4444';
      } else {
        passwordMatchMsg.style.display = 'block';
        passwordMatchMsg.style.background = '#e6f9f6';
        passwordMatchMsg.style.color = '#0f8e83';
        passwordMatchMsg.style.border = '1.5px solid #19c8b9';
        passwordMatchMsg.innerText = 'As senhas coincidem!';
        confirmPasswordInput.style.borderColor = '#19c8b9';
        showAuthFormError('');
      }
    };

    passwordInput?.addEventListener('input', updatePasswordMatchFeedback);
    confirmPasswordInput?.addEventListener('input', updatePasswordMatchFeedback);

    tabLogin?.addEventListener('click', () => {
      mode = 'login';
      tabLogin.classList.add('active');
      tabSignup.classList.remove('active');
      if (nicknameInput) nicknameInput.style.display = 'none';
      if (confirmPasswordContainer) confirmPasswordContainer.style.display = 'none';
      if (confirmPasswordInput) confirmPasswordInput.value = '';
      if (passwordMatchMsg) passwordMatchMsg.style.display = 'none';
      showAuthFormError('');
      if (ageContainer) ageContainer.style.display = 'none';
      const forgotExtra = document.getElementById('auth-login-extras');
      if (forgotExtra) forgotExtra.style.display = 'flex';
      if (submitBtnLabel) submitBtnLabel.innerText = 'Entrar na Ilha';
      if (modal?.style.display === 'flex') authTurnstile.setAction('login');
    });

    tabSignup?.addEventListener('click', () => {
      mode = 'signup';
      tabSignup.classList.add('active');
      tabLogin.classList.remove('active');
      // O nome do personagem será perguntado na 1ª tela dedicada ao entrar no jogo
      if (nicknameInput) nicknameInput.style.display = 'none';
      if (confirmPasswordContainer) confirmPasswordContainer.style.display = 'flex';
      if (ageContainer) ageContainer.style.display = 'flex';
      showAuthFormError('');
      updatePasswordMatchFeedback();
      const forgotExtra = document.getElementById('auth-login-extras');
      if (forgotExtra) forgotExtra.style.display = 'none';
      updateAgeVisibility();
      if (submitBtnLabel) submitBtnLabel.innerText = 'Criar Conta';
      if (modal?.style.display === 'flex') authTurnstile.setAction('signup');
    });

    submitBtn?.addEventListener('click', async () => {
      showAuthFormError('');
      const email = emailInput.value.trim();
      const password = passwordInput.value;
      const confirmPass = confirmPasswordInput ? confirmPasswordInput.value : '';
      const nickname = (nicknameInput && nicknameInput.value.trim()) ? nicknameInput.value.trim() : 'Aventureiro';

      if (!email || !password) {
        showAuthFormError('Preencha e-mail e senha.');
        return;
      }

      let extraData = {};
      if (mode === 'signup') {
        if (password.length < 6) {
          showAuthFormError('A senha deve ter no mínimo 6 caracteres.');
          return;
        }
        if (password !== confirmPass) {
          updatePasswordMatchFeedback();
          showAuthFormError('As senhas digitadas não coincidem. Repita a mesma senha para confirmar.');
          if (confirmPasswordInput) confirmPasswordInput.focus();
          return;
        }

        if (calculatedAge === null || calculatedAge < 4 || calculatedAge > 120) {
          showAuthFormError('Por favor, informe uma data de nascimento válida no calendário ou digite dia/mês/ano.');
          if (birthdateInput) birthdateInput.focus();
          return;
        }

        const isMinor = calculatedAge < 18;
        let parentEmail = '';
        let parentConsent = false;
        if (isMinor) {
          parentEmail = parentEmailInput ? parentEmailInput.value.trim() : '';
          const isValidEmail = parentEmail.length > 5 && parentEmail.includes('@') && parentEmail.includes('.');
          if (!isValidEmail) {
            showAuthFormError('Conforme o ECA, informe um e-mail válido do responsável legal para criar a conta.');
            if (parentEmailInput) parentEmailInput.focus();
            return;
          }
          if (parentEmail.toLowerCase() === email.toLowerCase()) {
            showAuthFormError('O e-mail do responsável deve ser diferente do e-mail da criança.');
            if (parentEmailInput) parentEmailInput.focus();
            return;
          }
          parentConsent = parentConsentCheckbox ? parentConsentCheckbox.checked : false;
          if (!parentConsent) {
            showAuthFormError('É necessário marcar a autorização do responsável para realizar atividades na plataforma.');
            return;
          }
        }
        extraData = { age: calculatedAge, birthDate: calculatedDateStr, isOver18: !isMinor, parentEmail: isMinor ? parentEmail : null, parentConsent };
      }

      submitBtn.disabled = true;
      if (submitBtnLabel) submitBtnLabel.innerText = 'Verificando...';

      const captchaAction = mode === 'signup' ? 'signup' : 'login';
      const captchaCheck = await authTurnstile.verify(captchaAction);
      if (!captchaCheck.success) {
        submitBtn.disabled = false;
        if (submitBtnLabel) submitBtnLabel.innerText = mode === 'signup' ? 'Criar Conta' : 'Entrar na Ilha';
        showAuthFormError(captchaCheck.error || 'Confirme a verificação de segurança.');
        return;
      }

      if (submitBtnLabel) submitBtnLabel.innerText = 'Conectando...';

      let res;
      if (mode === 'signup') {
        this._justSignedUp = true;
        res = await this.supabaseClient.signUp(email, password, nickname, extraData);
      } else {
        this._justSignedUp = false;
        res = await this.supabaseClient.signIn(email, password);
      }

      submitBtn.disabled = false;
      if (submitBtnLabel) submitBtnLabel.innerText = mode === 'signup' ? 'Criar Conta' : 'Entrar na Ilha';

      if (res.sessionConflict) {
        this._justSignedUp = false;
        showSessionConflictModal(res.activeSession, { email, password });
        return;
      }

      if (res.success) {
        if (mode !== 'signup') {
          persistSavedLogin(email, password);
        }
        if (res.requiresConfirmation) {
          showConfirmationView({
            targetEmail: res.confirmTarget || email,
            isMinor: Boolean(res.isMinor),
            parentEmail: res.parentEmail || null
          });
          this.showToast(res.message || 'Confirme seu e-mail para continuar.', 6000);
          refreshAuthUI();
        } else if (res.requiresPayment) {
          showPaymentView();
          refreshAuthUI();
        } else {
          refreshAuthUI();
          await this.loadGameFromStorage();
          modal.style.display = 'none';
          this.checkAndRunOnboardingOrTutorial(Boolean(this._justSignedUp));
          this._justSignedUp = false;
        }
      } else {
        this._justSignedUp = false;
        authTurnstile.reset();
        this.showToast(res.error || 'Falha ao autenticar.');
      }
    });

    btnConfirmCheck?.addEventListener('click', async () => {
      const currentParentEmail = this.supabaseClient?.profile?.parentEmail || null;
      const isParentRouted = Boolean(currentParentEmail);
      btnConfirmCheck.disabled = true;
      if (labelConfirmCheck) labelConfirmCheck.innerText = 'Verificando...';
      const check = await this.supabaseClient.checkEmailVerification();
      btnConfirmCheck.disabled = false;
      if (labelConfirmCheck) {
        labelConfirmCheck.innerText = isParentRouted ? 'O responsável já confirmou' : 'Já confirmei meu e-mail';
      }

      if (check.verified) {
        soundFX?.playPop(1.3);
        if (check.requiresPayment) {
          this.showToast('E-mail confirmado! Agora ative seu acesso.', 4500);
          showPaymentView();
        } else {
          this.showToast('E-mail confirmado! Entrando na Ilha Lua...', 4000);
          if (confirmationNotice) confirmationNotice.style.display = 'none';
          if (modal) modal.style.display = 'none';
          refreshAuthUI();
          await this.loadGameFromStorage();
          this.initPlaytimeController();
          this.checkAndRunOnboardingOrTutorial(Boolean(this._justSignedUp));
          this._justSignedUp = false;
        }
      } else {
        soundFX?.playPop(0.7);
        const fallbackMsg = isParentRouted
          ? `Ainda não detectamos a confirmação. Peça ao responsável para clicar no link enviado para ${currentParentEmail} (e-mail dos pais) e tente novamente.`
          : 'Ainda não detectamos a confirmação. Clique no link enviado ao seu e-mail e tente novamente.';
        this.showToast(check.error || fallbackMsg, 5500);
      }
    });

    let resendCooldownUntil = 0;
    btnConfirmResend?.addEventListener('click', async () => {
      const now = Date.now();
      if (now < resendCooldownUntil) {
        const secs = Math.ceil((resendCooldownUntil - now) / 1000);
        this.showToast(`Aguarde ${secs}s para reenviar o link.`);
        return;
      }
      const isParentRouted = Boolean(this.supabaseClient?.profile?.parentEmail);
      btnConfirmResend.disabled = true;
      btnConfirmResend.innerText = 'Reenviando...';
      const res = await this.supabaseClient.resendVerificationEmail();
      btnConfirmResend.disabled = false;
      btnConfirmResend.innerText = isParentRouted
        ? 'Reenviar link para o e-mail dos pais'
        : 'Reenviar link de confirmação';
      if (res.success) {
        resendCooldownUntil = Date.now() + 30000;
        soundFX?.playPop(1.2);
        this.showToast(res.message, 6000);
      } else {
        this.showToast(res.error || 'Erro ao reenviar link de confirmação.');
      }
    });

    btnApplyCoupon?.addEventListener('click', async () => {
      const code = (couponInput?.value || '').trim();
      if (!code) {
        this.showToast('Digite um código de cupom.');
        return;
      }
      btnApplyCoupon.disabled = true;
      btnApplyCoupon.innerText = 'Validando...';
      const res = await this.supabaseClient.validateCoupon(code);
      btnApplyCoupon.disabled = false;
      btnApplyCoupon.innerText = 'Aplicar';

      if (res.success && res.valid) {
        appliedCouponState = res;
        soundFX?.playPop(1.3);
        const formatted = res.isFree
          ? 'GRÁTIS (100% OFF)'
          : `R$ ${(res.finalPriceCents / 100).toFixed(2).replace('.', ',')}`;
        if (paymentPriceEl) paymentPriceEl.innerText = formatted;
        if (labelPayPix) {
          labelPayPix.innerText = res.isFree ? 'Ativar Acesso Gratuito' : `Pagar ${formatted} via Pix`;
        }
        if (couponFeedback) {
          couponFeedback.style.display = 'block';
          couponFeedback.style.background = '#e6f9f6';
          couponFeedback.style.color = '#0f8e83';
          couponFeedback.style.border = '1px solid #19c8b9';
          couponFeedback.innerText = res.isFree
            ? `Cupom ${res.code} aplicado! Acesso 100% gratuito liberado.`
            : `Cupom ${res.code} aplicado (${res.discountPercent}% de desconto).`;
        }
      } else {
        appliedCouponState = null;
        if (paymentPriceEl) paymentPriceEl.innerText = 'R$ 15,90/mês';
        if (labelPayPix) labelPayPix.innerText = 'Pagar com Pix (AbacatePay)';
        if (couponFeedback) {
          couponFeedback.style.display = 'block';
          couponFeedback.style.background = '#fee2e2';
          couponFeedback.style.color = '#991b1b';
          couponFeedback.style.border = '1px solid #f87171';
          couponFeedback.innerText = res.error || 'Cupom inválido.';
        }
      }
    });

    btnPayPix?.addEventListener('click', async () => {
      const couponCode = appliedCouponState?.code || (couponInput?.value || '').trim();
      btnPayPix.disabled = true;
      if (labelPayPix) labelPayPix.innerText = 'Processando...';

      const res = await this.supabaseClient.activateAccessViaCheckout(couponCode);
      btnPayPix.disabled = false;

      if (res.success && res.isFree) {
        soundFX?.playPop(1.4);
        this.showToast(`Cupom ${res.couponCode} ativado! Bem-vindo à Ilha Lua!`, 5000);
        if (paymentContainer) paymentContainer.style.display = 'none';
        if (modal) modal.style.display = 'none';
        refreshAuthUI();
        await this.loadGameFromStorage();
        this.initPlaytimeController();
        this.checkAndRunOnboardingOrTutorial(Boolean(this._justSignedUp));
        this._justSignedUp = false;
      } else if (res.success && res.url) {
        if (labelPayPix) labelPayPix.innerText = 'Abrindo Pix AbacatePay...';
        window.location.href = res.url;
      } else {
        if (labelPayPix) {
          labelPayPix.innerText = appliedCouponState?.isFree ? 'Ativar Acesso Gratuito' : 'Pagar com Pix (AbacatePay)';
        }
        this.showToast(res.error || 'Não foi possível iniciar o pagamento Pix.');
      }
    });

    btnVerifyPix?.addEventListener('click', async () => {
      btnVerifyPix.disabled = true;
      if (labelVerifyPix) labelVerifyPix.innerText = 'Verificando pagamento...';
      try {
        const payCheck = await this.supabaseClient.markPaymentCompletedFromReturn('');
        if (payCheck?.paid) {
          soundFX?.playPop(1.4);
          this.showToast('Pagamento confirmado! Bem-vindo à Ilha Lua!', 6000);
          if (paymentContainer) paymentContainer.style.display = 'none';
          if (modal) modal.style.display = 'none';
          this.mobileEnv?.updateLayoutState?.();
          refreshAuthUI();
          await this.loadGameFromStorage();
          this.initPlaytimeController();
          this.checkAndRunOnboardingOrTutorial(Boolean(this._justSignedUp));
          this._justSignedUp = false;
        } else {
          this.showToast(payCheck?.error || 'Ainda não identificamos a compensação do Pix. Aguarde alguns segundos e tente novamente.', 5000);
        }
      } finally {
        btnVerifyPix.disabled = false;
        if (labelVerifyPix) labelVerifyPix.innerText = 'Já paguei — Verificar acesso';
      }
    });

    btnPaymentSignout?.addEventListener('click', () => this.exitToHome({ save: false }));
    signoutBtn?.addEventListener('click', () => this.exitToHome());
  }

  async exitToHome({ save = true, dismiss } = {}) {
    if (this.exitingToHome) return;
    this.exitingToHome = true;

    const withTimeout = (promise, ms = 2000) => Promise.race([
      Promise.resolve(promise).catch((err) => {
        console.warn('[RPGApplication] Passo de saída ignorado após erro:', err);
      }),
      new Promise((resolve) => setTimeout(resolve, ms))
    ]);

    const doCleanup = async () => {
      try { dismiss?.(); } catch (_) {}
      try { this.stopPlaytimeController(); } catch (_) {}
      try { musicManager?.stop?.(150); } catch (_) {}
      if (save) {
        // Salva local e envia à nuvem ANTES de sair, para o progresso voltar ao entrar de novo.
        this._exitSaving = true;
        try {
          await withTimeout(this.saveGameToStorage(true, false, { syncCloud: true }), 4000);
        } finally {
          this._exitSaving = false;
        }
      }
      if (this.supabaseClient?.signOut) {
        await withTimeout(this.supabaseClient.signOut(), 2000);
      }
    };

    const homeUrl = 'index.html';
    try {
      if (typeof window.pageTransition === 'function') {
        await withTimeout(window.pageTransition(doCleanup, homeUrl, 'back'), 5500);
      } else {
        await doCleanup();
      }
    } catch (error) {
      console.error('[RPGApplication] Erro ao sair (forçando redirecionamento):', error);
    } finally {
      // Garantia absoluta de ir para a Home Page sem nunca travar na transição
      window.location.replace(homeUrl);
    }
  }

  exportMapJSON() {
    const data = this.tileMap.toJSON();
    data.player = {
      x: Math.round(this.player.x),
      y: Math.round(this.player.y),
      scale: this.player.scale || 1.0
    };
    const jsonStr = JSON.stringify(data, null, 2);
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `world-map-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  importMapJSON(event) {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = JSON.parse(e.target.result);
        if (this.tileMap.fromJSON(data)) {
          if (data.player) {
            if (data.player.x !== undefined && data.player.y !== undefined) {
              this.player.x = data.player.x;
              this.player.y = data.player.y;
            }
            if (data.player.scale) {
              this.player.setScale(data.player.scale);
            }
          }
          if (this.updatePlayCameraZoomUI) {
            this.updatePlayCameraZoomUI(this.getPlatformPlayCameraZoom());
          }
          if (this.mode === 'play') {
            this.camera.zoom = this.getPlatformPlayCameraZoom();
          }
          this.minimap.tileMap = this.tileMap;
          if (this.npcManager) {
            this.npcManager.syncFromTileMap(this.tileMap);
          }
          this.saveGameToStorage(true);
          this.showToast('Mapa importado com sucesso!');
        } else {
          alert('Formato de mapa inválido.');
        }
      } catch (err) {
        alert('Erro ao processar arquivo JSON.');
      }
    };
    reader.readAsText(file);
    event.target.value = '';
  }

  // Safety compatibility alias
  saveToLocalStorage(instant = false) {
    return this.saveGameToStorage(instant);
  }

  gameLoop(currentTime) {
    try {
      this._gameLoopStep(currentTime);
    } catch (loopErr) {
      const now = performance.now();
      if (!this._lastLoopErrLog || now - this._lastLoopErrLog > 2000) {
        this._lastLoopErrLog = now;
        console.error('[GameLoop] Erro recuperado automaticamente (sem travar):', loopErr);
      }
    } finally {
      requestAnimationFrame((t) => this.gameLoop(t));
    }
  }

  _gameLoopStep(currentTime) {
    // Clamping estrito para evitar saltos temporais de física quando a aba fica em segundo plano (máx ~30 FPS step)
    let deltaTime = Math.min(Math.max(0, currentTime - this.lastTime), 33.34);
    this.lastTime = currentTime;

    // Atualiza estatísticas do PerformanceController
    if (this.performanceController) {
      this.performanceController.update(currentTime);

      // Atualização do contador de FPS na barra de status inferior
      const statusFpsItem = document.getElementById('status-fps-item');
      const statusFps = document.getElementById('status-fps');
      if (this.performanceController.settings.showFpsCounter) {
        if (statusFpsItem && statusFpsItem.style.display === 'none') {
          statusFpsItem.style.display = 'inline-block';
        }
        if (statusFps && (currentTime - (this.performanceController.lastFpsHudUpdateTime || 0) > 200)) {
          this.performanceController.lastFpsHudUpdateTime = currentTime;
          statusFps.innerText = this.performanceController.currentFps;
        }
      } else {
        if (statusFpsItem && statusFpsItem.style.display !== 'none') {
          statusFpsItem.style.display = 'none';
        }
      }

      // Frame Rate Limiter (30 FPS, 60 FPS, 120 FPS / Sem limite)
      const targetFps = this.performanceController.settings.targetFps || 60;
      const minFrameInterval = (targetFps >= 120) ? 0 : (1000 / targetFps) - 2;
      const timeSinceLastRender = currentTime - (this.lastRenderTimestamp || 0);
      if (minFrameInterval > 0 && timeSinceLastRender < minFrameInterval) {
        return;
      }
      this.lastRenderTimestamp = currentTime;
    }

    // Update Legacy FPS status element if present
    this.frameCount++;
    this.fpsTimer += deltaTime;
    if (this.fpsTimer >= 1000) {
      const statusFps = document.getElementById('status-fps');
      if (statusFps) statusFps.innerText = this.frameCount;
      this.frameCount = 0;
      this.fpsTimer = 0;
    }

    // Atualiza os atalhos dinâmicos do rodapé conforme as ações realmente disponíveis no momento (throttled a cada 200ms)
    if (!this._lastStatusShortcutsCheck || currentTime - this._lastStatusShortcutsCheck >= 200) {
      this._lastStatusShortcutsCheck = currentTime;
      this.updateStatusBarShortcuts?.();
    }

    // Auto sync canvas resolution to actual DOM wrapper size (throttled a cada 500ms para evitar reflow 60x/s)
    if (!this._lastResizeCheck || currentTime - this._lastResizeCheck >= 500) {
      this._lastResizeCheck = currentTime;
      const rect = this.canvasWrapper.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        const rw = Math.round(rect.width);
        const rh = Math.round(rect.height);
        if (this.canvas.width !== rw || this.canvas.height !== rh) {
          this.canvas.width = rw;
          this.canvas.height = rh;
          this.camera.resize(rw, rh);
        }
      }
    }

    // Sincroniza controles multi-touch mobile (throttled internamente a ~8Hz)
    if (this.mobileControls?.enabled) {
      this.mobileControls.syncUI(currentTime);
    }

    // Freeze gameplay update when disconnected from network
    if (this.isNetworkDisconnected) {
      this.render();
      return;
    }

    const dtSec = deltaTime / 1000;
    // Always update camera screen shake (even during hitstop freeze-frame!)
    this.camera?.update?.(dtSec);

    // Cancela a arena antes de um eventual hitstop se o jogador estiver deslizando.
    if (this.mode === 'play') this.battleArena?.cancelIfMovementLocked(this.player, this.dragonManager);

    // Hitstop freeze-frame impact pause (action RPG juiciness)
    if (this.mode === 'play' && this.battleArena?.updateHitstop(dtSec)) {
      this.battleArena.updateVisualsDuringHitstop(dtSec);
      this.render();
      return;
    }

    // Update animations & floating chat bubbles (with real-time flight altitude tracking and live NPC positions)
    this.tileMap.update(deltaTime);
    if (this.dialogueSystem && this.player) {
      const entityPosMap = new Map();
      const playerAlt = (this.player.isMounted && this.dragonManager) ? (this.dragonManager.flightAltitude || 0) : 0;
      entityPosMap.set('player', { x: this.player.x, y: this.player.y - playerAlt });

      // Atualiza posições em tempo real de todos os NPCs e Heróis vivos que passeiam pela ilha
      if (this.npcManager && this.npcManager.entities) {
        for (const [key, npc] of this.npcManager.entities) {
          entityPosMap.set(npc.id, { x: npc.x, y: npc.y });
          entityPosMap.set(key, { x: npc.x, y: npc.y });
          if (npc.name) entityPosMap.set(npc.name, { x: npc.x, y: npc.y });
        }
      }

      // Atualiza posições em tempo real de jogadores remotos e bots do multiplayer
      if (this.multiplayerClient) {
        const remoteList = this.multiplayerClient.isConnected 
          ? Array.from(this.multiplayerClient.remotePlayers.values()) 
          : (this.multiplayerClient.simulatedBots || []);
        for (const rp of remoteList) {
          if (rp && rp.id) entityPosMap.set(rp.id, { x: rp.x, y: rp.y });
        }
      }

      this.dialogueSystem.update(entityPosMap);
    }

    if (this.mode === 'play') {
      this.tutorialManager?.update(this.camera, this.player);

      // Astra Awakening Cutscene, Kreka Sinking Focus, Battle Arena Lock, Lua Puzzle Overview, NPC Dialogue Camera Zoom, or Normal Follow
      const krekaCam = this.krekaBattle?.isActive()
        ? this.krekaBattle.getCameraTarget(this.canvas.width, this.canvas.height, this.player)
        : null;
      if (this.astraAwakening?.isCutsceneActive?.()) {
        // Camera follow & zoom controlled smoothly by AstraAwakeningController
      } else if (krekaCam) {
        if (typeof krekaCam.zoom === 'number') {
          this.camera.zoom += (krekaCam.zoom - this.camera.zoom) * 0.085;
        }
        this.camera.follow(krekaCam.x, krekaCam.y, 0.09);
      } else if (this.battleArena?.isActive()) {
        const arenaCam = this.battleArena.getCameraTarget(this.canvas.width, this.canvas.height, this.player);
        if (arenaCam) {
          this.camera.zoom += (arenaCam.zoom - this.camera.zoom) * 0.1;
          this.camera.follow(arenaCam.x, arenaCam.y, 0.12);
        }
      } else if (this.luaPuzzleManager?.isActive()) {
        const puzzleCam = this.luaPuzzleManager.getCameraTarget(this.canvas.width, this.canvas.height);
        if (puzzleCam) {
          this.camera.zoom += (puzzleCam.zoom - this.camera.zoom) * 0.1;
          this.camera.follow(puzzleCam.x, puzzleCam.y, 0.12);
        }
      } else if (this.player.isDialogueActive && this.activeDialogueNPC) {
        // Localiza a entidade viva mais atualizada no mundo
        const liveNpc = this.activeDialogueNPC.entityRef || (this.npcManager?.entities ? Array.from(this.npcManager.entities.values()).find(e => e.id === this.activeDialogueNPC.id || e.id === this.activeDialogueNPC.tileId || e.name === this.activeDialogueNPC.name) : null);
        // Quem fala é o jogador: no mobile usa a posição viva dele, na mesma
        // convenção (x, y) dos NPCs. A âncora salva já vem deslocada (+32, +12)
        // e deslocaria o enquadramento de novo.
        const isMobilePlayerSpeaker = this.mobileEnv?.isMobile && this.activeDialogueNPC.id === 'local_player';
        const targetWorldX = isMobilePlayerSpeaker ? this.player.x : (liveNpc ? liveNpc.x : (this.activeDialogueNPC.worldX ?? (this.activeDialogueNPC.tx ? this.activeDialogueNPC.tx * 64 : this.player.x)));
        const targetWorldY = isMobilePlayerSpeaker ? this.player.y : (liveNpc ? liveNpc.y : (this.activeDialogueNPC.worldY ?? (this.activeDialogueNPC.ty ? this.activeDialogueNPC.ty * 64 : this.player.y)));

        // Ajusta a câmera dinamicamente para enquadrar o personagem e o balão de fala completo acima dele
        const framing = this.dialogueSystem.getDialogueCameraFraming(
          this.camera,
          { x: targetWorldX, y: targetWorldY },
          { x: this.player.x, y: this.player.y },
          { baseZoom: 1.48 }
        );
        this.camera.zoom += (framing.zoom - this.camera.zoom) * 0.08;
        this.camera.follow(framing.x, framing.y, 0.1);
        this.dialogueSystem.updateDialoguePosition(this.camera, { x: targetWorldX, y: targetWorldY });
      } else {
        const baseZoom = this.getPlatformPlayCameraZoom();
        // Arrastando/posicionando item da bolsa: zoom out suave para
        // enxergar onde encaixar; ao sair do modo volta pelo mesmo lerp.
        const targetZoom = this.playModeInteraction?.activeMode ? baseZoom * 0.72 : baseZoom;
        if (Math.abs(this.camera.zoom - targetZoom) > 0.005) {
          this.camera.zoom += (targetZoom - this.camera.zoom) * 0.08;
        }
        const activeDragon = this.dragonManager?.getActiveDragon();
        const isMounted = this.dragonManager?.isMounted();
        const flightAlt = (isMounted && this.dragonManager) ? (this.dragonManager.flightAltitude || 0) : 0;
        const targetCamY = isMounted ? (this.player.y + 32 - flightAlt * 0.5) : (this.player.y + 32);
        this.camera.follow(this.player.x + 32, targetCamY, 0.1);
      }

      // Sync active dragon mount multiplier to player
      const activeDragon = this.dragonManager?.getActiveDragon();
      const isMounted = this.dragonManager?.isMounted();
      this.player.isMounted = isMounted;
      if (isMounted && activeDragon) {
        this.player.speed = (this.player.isSprinting ? this.player.sprintSpeed : this.player.baseSpeed) * (activeDragon.mountSpeedMultiplier || 1.6);
      }

      // Viewport + 4-tile culling margin for world animations (performance optimization)
      const cullMarginPx = (this.tileMap?.tileSize || 64) * 4;
      const camZ = this.camera?.zoom || 1.0;
      const activeBounds = this.camera ? {
        minX: (this.camera.x || 0) - cullMarginPx,
        maxX: (this.camera.x || 0) + ((this.camera.viewportWidth || this.canvas.width) / camZ) + cullMarginPx,
        minY: (this.camera.y || 0) - cullMarginPx,
        maxY: (this.camera.y || 0) + ((this.camera.viewportHeight || this.canvas.height) / camZ) + cullMarginPx
      } : null;

      // Update Last-Hit Dramatic Slow-Mo + Camera Zoom (0.9s, 1.45x zoom, 0.22x slow-mo)
      if (this.battleArena) {
        this.battleArena.updateLastHitCinematic(dtSec, this.camera);
        const ts = this.battleArena.getTimeScale();
        if (ts < 1.0) {
          deltaTime *= ts;
        }
      }

      // Update Chest Opening FX (shake, burst glow, confetti, puff)
      this.chestOpeningFX?.update(dtSec, activeBounds);

      // Move player with collision checking against tile colliders, live wandering NPCs & remote players (4-way)
      // Pausa o movimento durante diálogos, modais/telas abertas, balanço do baú (~0.88s) ou puzzles Lua
      if (this.isAnyModalOpen()) {
        if (this.player) {
          this.player.isMoving = false;
          this.player.moveStack = [];
          this.player.analogDir = null;
        }
      } else if (!this.isPlaytimeLocked && !this.chestOpeningFX?.hasMovementLock() && !this.ferryVoyage?.active && !this.luaPuzzleManager?.isActive() && !this.oceanWhaleGuardian?.isActive() && !this.krekaBattle?.isMovementLocked()) {
        this.player.update(deltaTime, this.tileMap, this.assetLoader, this.npcManager, this.multiplayerClient);
        this.checkAutoEnterHouseOrTent?.();
        this.updateVolcanicBoulderPush(deltaTime);
        this.applyWorldGlobeWrap();
        this.updateAreaDiscoveryBanner();
      }

      // A entrada no gelo é resolvida antes dos puzzles, da IA dos inimigos e da atualização da arena.
      this.battleArena?.cancelIfMovementLocked(this.player, this.dragonManager);

      // Entrada automática na batalha épica do Kreka assim que o jogador cruza os 8 pilares (1º confronto)
      if (
        !this.krekaBattle?.isActive() &&
        !this.krekaEpiloguePlaying &&
        !this.indoorSceneManager?.isInIndoorScene?.() &&
        !this.player?.isDialogueActive &&
        !isBattleMovementLocked(this.player, this.dragonManager) &&
        this.storyManager?.astraAwakened &&
        this.dragonManager?.getActiveDragon?.() &&
        !this.storyManager?.krekaDefeated &&
        performance.now() > (this._krekaAutoEntryCooldownUntil || 0)
      ) {
        const ts = this.tileMap?.tileSize || 64;
        if (ringDistance(this.player.x + 32, this.player.y + 32, ts) <= 0.92) {
          this.startKrekaFight(false);
        }
      }

      // Update Kreka In-World Sea Boss Battle
      if (this.krekaBattle?.isActive()) {
        this.krekaBattle.update(dtSec);
      }

      // Update Lua Dragon Puzzles (auto-entry detection & step-by-step dragon animation)
      if (this.luaPuzzleManager && !this.isParentVisitorMode) {
        this.luaPuzzleManager.update(dtSec);
      }

      // Update Dragon Manager (Pet Follow AI, Combat, Particles, Defeat to Egg)
      if (this.dragonManager) {
        this.dragonManager.update(deltaTime, this.player, this.tileMap, this.inventorySystem, activeBounds);
        this.updateDragonQuickHUD?.();
        this.updateDragonSkillBar?.();
        this.updateQuickMountHUD?.(this.player.isMounted);
      }

      // Update Battle Arena (Bounds containment, Knockback physics, Telegraphs, Hero NPC Dragon AI)
      if (this.battleArena) {
        this.battleArena.update(dtSec, this.player, this.dragonManager, this.tileMap, this.camera);
        if (this.battleArena.isActive()) {
          this.updateBattleArenaHUD?.();
        }
      }

      // Update Farming System (Ilha Lua Horta da Flora: watered crop growth & particles)
      if (this.farmingSystem) {
        this.farmingSystem.update(dtSec);
      }

      // Update Fading Footprints on Snow and Sand (Player & NPCs on foot)
      if (this.footprintSystem) {
        this.footprintSystem.update(dtSec, this.player, this.npcManager, this.tileMap, Boolean(this.indoorSceneManager?.isIndoor));
      }

      // Update Multiplayer Client & Broadcast Local Movement
      if (this.multiplayerClient) {
        this.multiplayerClient.update(deltaTime, this.dialogueSystem);
        const isMounted = Boolean(this.player.isMounted && this.dragonManager?.isMounted());
        const activeDragonId = this.dragonManager?.getActiveDragon()?.id || null;
        const localPlayerName = this.getLocalPlayerName();
        this.multiplayerClient.sendLocalPlayerUpdate(
          this.player,
          this.player.heroId,
          localPlayerName,
          activeDragonId,
          {
            avatarConfig: this.player.customAvatarConfig,
            scale: this.player.scale || 1.0,
            dragonMode: this.dragonManager?.mode || (isMounted ? 'mounted' : (activeDragonId ? 'follow' : 'none')),
            flightAltitude: (isMounted && this.dragonManager) ? (this.dragonManager.flightAltitude || 0) : 0,
            dragonX: this.dragonManager ? this.dragonManager.x : null,
            dragonY: this.dragonManager ? this.dragonManager.y : null
          }
        );
      }

      // Update Wandering Animal Island NPCs & Heroes AI
      if (this.npcManager && !this.indoorSceneManager?.isInIndoorScene()) {
        this.npcManager.update(deltaTime, this.player, this.multiplayerClient, this.dayNightSystem, this.tileMap, activeBounds);
      }

      // Update live Ferry Voyage animation (when sailing between islands!)
      if (this.ferryVoyage?.active) {
        this.updateFerryVoyage(dtSec);
      } else if (this.tileMap.whaleDock && !this.isPlaytimeLocked) {
        this.updateWhaleBoarding(dtSec);
      }

      // Update Ocean Whale Guardian (living ocean barrier for locked elemental islands)
      if (this.oceanWhaleGuardian && !this.isParentVisitorMode) {
        this.oceanWhaleGuardian.update(dtSec);
      }

      // Update Eclipse World FX (living Lunar Altar orbs + Takuna silhouette in Act 5)
      if (this.eclipseWorldFX) {
        this.eclipseWorldFX.update(dtSec);
      }

      // Update Astra Awakening Cutscene & Waiting Guardian FX
      if (this.astraAwakening) {
        this.astraAwakening.update(dtSec);
      }

      // Update Biome Weather Controller & Indoor Scene Transitions (Phase 1)
      if (this.biomeWeatherController) {
        const eclipseEnded = Boolean(this.storyManager?.krekaDefeated);
        this.biomeWeatherController.update(
          deltaTime,
          this.player,
          this.tileMap,
          this.canvas.width,
          this.canvas.height,
          Boolean(this.indoorSceneManager?.isInIndoorScene()),
          this.performanceController?.settings?.preset || '8gb',
          eclipseEnded
        );
        // Música de mar aberto / nado: entra com crossfade suave ao nadar ou sobrevoar o oceano e volta à música da ilha em terra firme
        const isIndoorNow = Boolean(this.indoorSceneManager?.isInIndoorScene());
        const curBiomeForAudio = this.biomeWeatherController.currentBiomeId;
        if (!isIndoorNow && curBiomeForAudio && curBiomeForAudio !== 'mar_aberto') {
          this._lastLandIslandId = curBiomeForAudio;
        }
        const canCheckOceanMusic = this.mode === 'play' && !isIndoorNow && !this.ferryVoyage?.active && !this.musicManager?.inBattle && !this.krekaBattle?.isActive?.();
        if (canCheckOceanMusic && this.player && this.tileMap) {
          const isOverWater = Boolean(this.tileMap.isWaterAt?.(this.player.x + 32, this.player.y + 56, this.assetLoader));
          if (isOverWater) {
            this._oceanMusicWaterTimer = (this._oceanMusicWaterTimer || 0) + deltaTime;
            this._oceanMusicLandTimer = 0;
            if (!this._isOceanMusicActive && this._oceanMusicWaterTimer >= 0.5) {
              this._isOceanMusicActive = true;
              this.musicManager?.playIslandTheme('ocean_swim', 900);
            }
          } else {
            this._oceanMusicLandTimer = (this._oceanMusicLandTimer || 0) + deltaTime;
            this._oceanMusicWaterTimer = 0;
            if (this._isOceanMusicActive && this._oceanMusicLandTimer >= 0.35) {
              this._isOceanMusicActive = false;
              const landTheme = (curBiomeForAudio && curBiomeForAudio !== 'mar_aberto')
                ? curBiomeForAudio
                : (this._lastLandIslandId || 'ilha_lua');
              this.musicManager?.playIslandTheme(landTheme, 900);
            }
          }
        }
        // Aplica multiplicador climático suave quando o jogador está a pé
        if (!this.player.isMounted) {
          const climateMul = this.biomeWeatherController.getClimateSpeedMultiplier(this.player.customAvatarConfig, eclipseEnded);
          this.player.speed = (this.player.isSprinting ? this.player.sprintSpeed : this.player.baseSpeed) * climateMul;
        }
        // Nevasca (Glacial), Cinzas/Calor (Vulcânica) & Tempestade Elétrica (Tempestuosa antes do Farol) bloqueiam voo
        if (this.dragonManager) {
          const curBiomeId = this.biomeWeatherController.currentBiomeId;
          const isOutdoors = !this.indoorSceneManager?.isInIndoorScene();
          const inGlacial = curBiomeId === 'ilha_glacial' && isOutdoors;
          const inVolcanic = curBiomeId === 'ilha_vulcanica' && isOutdoors;
          const inStormLocked = curBiomeId === 'ilha_tempestade' && !this.stormLighthouseLit && !eclipseEnded && isOutdoors;
          if (curBiomeId === 'ilha_tempestade' && isOutdoors) {
            this._stormCircuitSyncAcc = (this._stormCircuitSyncAcc || 0) + deltaTime;
            if (this._stormCircuitSyncAcc >= 0.35) {
              this._stormCircuitSyncAcc = 0;
              this.handleStormCircuitUpdate();
            }
          }
          // Atualiza canteiros de obra (estilo Animal Pokopia) e conclui construções cujo relógio zerou
          this._constructionTickAcc = (this._constructionTickAcc || 0) + deltaTime;
          if (this._constructionTickAcc >= 0.25) {
            this._constructionTickAcc = 0;
            this.updateConstructionSites();
          }
          this.dragonManager.isFlightBlockedByBlizzard = inGlacial || inVolcanic || inStormLocked;
          if (!this.dragonManager.onFlightBlocked) {
            this.dragonManager.onFlightBlocked = () => {
              const nowMs = Date.now();
              if (nowMs - (this._lastBlizzardToastMs || 0) > 3000) {
                this._lastBlizzardToastMs = nowMs;
                const bid = this.biomeWeatherController.currentBiomeId;
                if (bid === 'ilha_tempestade') {
                  this.showToast('Tempestade elétrica intensa! Energize os geradores e acenda o Farol Principal para liberar o voo.', 4000);
                } else if (bid === 'ilha_vulcanica') {
                  this.showToast('As cinzas e o calor vulcânico impedem o voo! Explore a pé e empurre as rochas para cruzar a lava.', 4000);
                } else {
                  this.showToast('A nevasca da Ilha Glacial é forte demais para voar! Explore a pé e resolva os puzzles de gelo.', 3800);
                }
              }
            };
          }
          if ((inGlacial || inVolcanic || inStormLocked) && (this.dragonManager.flightAltitude > 2 || this.dragonManager.targetFlightAltitude > 0)) {
            this.dragonManager.targetFlightAltitude = 0;
            this.dragonManager.flightAltitude = Math.max(0, (this.dragonManager.flightAltitude || 0) - 180 * deltaTime);
            const nowMs = Date.now();
            if (nowMs - (this._lastBlizzardToastMs || 0) > 4000) {
              this._lastBlizzardToastMs = nowMs;
              if (inStormLocked) {
                this.showToast('Raios e ventos fortes! Acenda o Farol Principal para voar na Ilha Tempestuosa — pouso forçado!', 4200);
              } else if (inVolcanic) {
                this.showToast('Cinzas vulcânicas intensas! Impossível voar na Ilha Vulcânica — pouso forçado!', 4000);
              } else {
                this.showToast('Nevasca intensa! Impossível voar na Ilha Glacial — pouso forçado!', 4000);
              }
            }
          }
        }
      }
      if (this.indoorSceneManager) {
        this.indoorSceneManager.update(deltaTime);
        if (this.indoorSceneManager.isInIndoorScene() && !this.indoorSceneManager.isTransitioning() && this.indoorSceneManager.isPlayerAtExit(this.player, this.tileMap.tileSize)) {
          this.indoorSceneManager.exitIndoor(this.tileMap, this.player, () => {
            this.syncPlayerHousing?.();
            this.camera.follow(this.player.x + 32, this.player.y + 32, 1.0);
            this.triggerAutoSave();
          });
        }
      }

      const statusPos = document.getElementById('status-pos');
      if (statusPos) {
        statusPos.innerText = `X: ${Math.round(this.player.x)}, Y: ${Math.round(this.player.y)}`;
      }
    } else if (this.mode === 'edit') {
      this.editorController.update(deltaTime);

      const statusPos = document.getElementById('status-pos');
      if (statusPos) {
        const centerWorld = this.camera.screenToWorld(this.canvas.width / 2, this.canvas.height / 2);
        statusPos.innerText = `Cam: X: ${Math.round(centerWorld.x)}, Y: ${Math.round(centerWorld.y)}`;
      }
    }

    // Update Tall Grass wind/step dynamics & Cloud Shadows UV scrolling in both Play and Edit modes
    if (this.tallGrassSystem) {
      const grassMarginPx = (this.tileMap?.tileSize || 64) * 4;
      const grassZoom = this.camera?.zoom || 1.0;
      const grassBounds = this.camera ? {
        minX: (this.camera.x || 0) - grassMarginPx,
        maxX: (this.camera.x || 0) + ((this.camera.viewportWidth || this.canvas.width) / grassZoom) + grassMarginPx,
        minY: (this.camera.y || 0) - grassMarginPx,
        maxY: (this.camera.y || 0) + ((this.camera.viewportHeight || this.canvas.height) / grassZoom) + grassMarginPx
      } : null;
      this.tallGrassSystem.update(deltaTime, this.mode === 'play' ? this.player : null, grassBounds);
    }
    if (this.cloudShadowsOverlay && !this.performanceController?.shouldSkipCloudShadows?.()) {
      this.cloudShadowsOverlay.update(deltaTime);
    }

    // Teto dinâmico de partículas para manter 60 FPS em hardware mínimo
    const maxParticles = this.performanceController?.getMaxParticles?.() || 140;
    if (this.dragonManager?.combatParticles && this.dragonManager.combatParticles.length > maxParticles) {
      this.dragonManager.combatParticles.splice(0, this.dragonManager.combatParticles.length - maxParticles);
    }

    // Render pass
    this.render();

    // Render Minimap pass with performance throttling
    this.minimap.render(this.mode === 'edit', this.performanceController);
  }

  render() {
    this.ctx.fillStyle = this.indoorSceneManager?.isIndoor ? '#1a1412' : '#1b3b5f';
    this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

    this.ctx.save();
    try {
      // Pixel art crisp interpolation
      this.ctx.imageSmoothingEnabled = true;
      this.ctx.imageSmoothingQuality = 'high';

      // Validate camera numbers
      if (isNaN(this.camera.x) || !isFinite(this.camera.x)) this.camera.x = 0;
      if (isNaN(this.camera.y) || !isFinite(this.camera.y)) this.camera.y = 0;
      if (isNaN(this.camera.zoom) || this.camera.zoom <= 0.03) this.camera.zoom = 1.0;

      // Apply camera transformation + directional screen shake offset
      const shakeOff = this.camera.getShakeOffset ? this.camera.getShakeOffset() : { x: 0, y: 0 };
      this.ctx.scale(this.camera.zoom, this.camera.zoom);
      this.ctx.translate(-Math.round(this.camera.x + shakeOff.x), -Math.round(this.camera.y + shakeOff.y));

      // Render Animal Crossing-style 3D Diorama Walls when inside a House or NPC Tent
      if (this.indoorSceneManager?.isIndoor) {
        this.indoorSceneManager.renderDioramaWalls(this.ctx, this.tileMap?.tileSize || 64);
      }

      const isEditor = this.mode === 'edit';
      const showColliders = isEditor && !!this.editorController?.showColliders;
      let playerRendered = false;
      const hidePlayer = this.mode === 'play' && (this.ferryVoyage?.active || this.oceanWhaleGuardian?.isPlayerHidden());

      const defaultLayerOrder = ['ground', 'decor', 'solid', 'characters', 'overhead'];
      const rawLayerOrder = this.tileMap.layerOrder || defaultLayerOrder;

      // Check if standard hierarchy is active (where solid and characters are rendered in sequence)
      const hasSolidAndCharacters = rawLayerOrder.includes('solid') && rawLayerOrder.includes('characters');
      const isSolidBeforeCharacters = rawLayerOrder.indexOf('solid') < rawLayerOrder.indexOf('characters');

      if (hasSolidAndCharacters && isSolidBeforeCharacters) {
        // Advanced 2.5D Y-Sort Depth Sorting for all solid objects and characters
        for (const layerName of rawLayerOrder) {
          if (layerName === 'solid') {
            // Render Fading Snow & Sand Footprints (Player & NPCs) on floor underlay
            if (this.footprintSystem && !this.indoorSceneManager?.isIndoor && this.mode === 'play') {
              try {
                this.footprintSystem.render(this.ctx);
              } catch (fpErr) {
                console.error('Error rendering footprints:', fpErr);
              }
            }
            // Render Ilha Lua Farming Beds (soil & watered crops) BEFORE entities
            if (this.farmingSystem && !this.indoorSceneManager?.isIndoor && this.mode === 'play') {
              try {
                const tsFarm = this.tileMap?.tileSize || 64;
                this.farmingSystem.renderFloor(this.ctx, tsFarm);
                this.farmingSystem.renderCrops(this.ctx, tsFarm);
              } catch (farmErr) {
                console.error('Error rendering farming plots:', farmErr);
              }
            }
            // Render Battle Arena Floor (red pulsing border + ground telegraphs) & Dragon Underlay BEFORE entities
            if (this.battleArena?.isActive() && this.mode === 'play') {
              try {
                this.battleArena.renderArenaFloor(this.ctx);
              } catch (arenaFloorErr) {
                console.error('Error rendering battle arena floor:', arenaFloorErr);
              }
            }
            if (this.luaPuzzleManager?.isActive() && this.mode === 'play') {
              try {
                this.luaPuzzleManager.renderFloorOverlay(this.ctx);
              } catch (puzzleFloorErr) {
                console.error('Error rendering Lua puzzle floor overlay:', puzzleFloorErr);
              }
            }
            if (this.dragonManager && this.mode === 'play') {
              try {
                this.dragonManager.renderUnderlay(this.ctx, this.assetLoader, this.player);
              } catch (dragonUnderlayErr) {
                console.error('Error rendering dragon underlay:', dragonUnderlayErr);
              }
            }

            // Collect visible solid tiles and characters entities for unified Y-sorting (Zero GC Allocation Pool)
            let ySortCount = 0;
            const pushYSort = (type, cell, x, y, npc, wildEntity, dragon, baseY) => {
              let item = this.ySortPool[ySortCount];
              if (!item) {
                item = { type, cell, x, y, npc, wildEntity, dragon, baseY };
                this.ySortPool[ySortCount] = item;
              } else {
                item.type = type;
                item.cell = cell;
                item.x = x;
                item.y = y;
                item.npc = npc;
                item.wildEntity = wildEntity;
                item.dragon = dragon;
                item.baseY = baseY;
              }
              ySortCount++;
            };

            const camW = (this.camera.viewportWidth && this.camera.viewportWidth > 0) ? this.camera.viewportWidth : (this.canvas.width || 800);
            const camH = (this.camera.viewportHeight && this.camera.viewportHeight > 0) ? this.camera.viewportHeight : (this.canvas.height || 600);
            const camZ = (this.camera.zoom && this.camera.zoom > 0.05) ? this.camera.zoom : 1.0;
            const camX = isFinite(this.camera.x) ? this.camera.x : 0;
            const camY = isFinite(this.camera.y) ? this.camera.y : 0;

            // 1. Solid layer root tiles within viewport (4 blocks padding for multi-tile trees/houses)
            const solidLayer = this.tileMap.layers.solid;
            if (solidLayer && solidLayer.size > 0) {
              const padding = 4;
              const startCol = Math.floor(camX / this.tileMap.tileSize) - padding;
              const endCol = Math.ceil((camX + camW / camZ) / this.tileMap.tileSize) + padding;
              const startRow = Math.floor(camY / this.tileMap.tileSize) - padding;
              const endRow = Math.ceil((camY + camH / camZ) / this.tileMap.tileSize) + padding;

              for (let y = startRow; y <= endRow; y++) {
                for (let x = startCol; x <= endCol; x++) {
                  const cell = solidLayer.get(this.tileMap.getKey(x, y));
                  if (!cell || cell.isRoot === false) continue;
                  const baseY = this.tileMap.getCellBaseY(cell, x, y, this.assetLoader) + 1;
                  pushYSort('tile', cell, x, y, null, null, null, baseY);
                }
              }
            }

            // 1b. Tall Grass, Trees & Houses from Decor layer (Y-sorted dynamically against player, NPCs & terrain)
            const decorLayer = this.tileMap.layers.decor;
            if (decorLayer && decorLayer.size > 0 && this.tallGrassSystem) {
              const padding = 4;
              const startCol = Math.floor(camX / this.tileMap.tileSize) - padding;
              const endCol = Math.ceil((camX + camW / camZ) / this.tileMap.tileSize) + padding;
              const startRow = Math.floor(camY / this.tileMap.tileSize) - padding;
              const endRow = Math.ceil((camY + camH / camZ) / this.tileMap.tileSize) + padding;

              for (let y = startRow; y <= endRow; y++) {
                for (let x = startCol; x <= endCol; x++) {
                  const cell = decorLayer.get(this.tileMap.getKey(x, y));
                  if (!cell || cell.isRoot === false) continue;
                  const lower = (cell.tileId || '').toLowerCase();
                  if (
                    this.tallGrassSystem.isTallGrassTile(cell.tileId) ||
                    lower === 'flower-white' ||
                    lower === 'magic_flower' ||
                    lower.startsWith('tree-') ||
                    lower.startsWith('house-')
                  ) {
                    const baseY = this.tileMap.getCellBaseY(cell, x, y, this.assetLoader);
                    pushYSort('tile', cell, x, y, null, null, null, baseY);
                  }
                }
              }
            }

            // 2. Characters layer tiles within viewport (2 blocks padding)
            // In Editor Mode, draw static tile cells. In Play Mode, NPCManager handles wandering dynamic NPCs.
            const charLayer = this.tileMap.layers.characters;
            if (charLayer && charLayer.size > 0 && isEditor) {
              const padding = 2;
              const startCol = Math.floor(camX / this.tileMap.tileSize) - padding;
              const endCol = Math.ceil((camX + camW / camZ) / this.tileMap.tileSize) + padding;
              const startRow = Math.floor(camY / this.tileMap.tileSize) - padding;
              const endRow = Math.ceil((camY + camH / camZ) / this.tileMap.tileSize) + padding;

              for (let y = startRow; y <= endRow; y++) {
                for (let x = startCol; x <= endCol; x++) {
                  const cell = charLayer.get(this.tileMap.getKey(x, y));
                  if (!cell || cell.isRoot === false) continue;
                  const baseY = this.tileMap.getCellBaseY(cell, x, y, this.assetLoader);
                  pushYSort('tile', cell, x, y, null, null, null, baseY);
                }
              }
            }

            // 2b. Dynamic Wandering NPCs & Heroes in Play Mode (NEVER inside houses/tents!)
            const viewMargin = 160;
            const viewMinX = camX - viewMargin;
            const viewMaxX = camX + (camW / camZ) + viewMargin;
            const viewMinY = camY - viewMargin;
            const viewMaxY = camY + (camH / camZ) + viewMargin;

            if (!isEditor && this.npcManager && !this.indoorSceneManager?.isIndoor) {
              const npcEntities = this.npcManager.getEntities();
              for (const npc of npcEntities) {
                if (
                  npc.x < viewMinX || npc.x > viewMaxX ||
                  npc.y < viewMinY || npc.y > viewMaxY
                ) {
                  continue;
                }
                // Base Y at feet position
                const baseY = npc.y + (npc.height || 64);
                pushYSort('npc', null, 0, 0, npc, null, null, baseY);
              }
            }

            // 2c. Autonomous Wild Dragons in Play Mode (NEVER inside houses/tents!)
            if (!isEditor && this.dragonManager && this.dragonManager.wildDragons && !this.indoorSceneManager?.isIndoor) {
              for (const wildEntity of this.dragonManager.wildDragons.values()) {
                const baseY = wildEntity.y + 52;
                pushYSort('wild_dragon', null, 0, 0, null, wildEntity, null, baseY);
              }
            }

            // 2d. Active Companion Dragon (when walking/following beside player)
            if (!isEditor && this.dragonManager && this.dragonManager.mode === 'follow') {
              const activeDragon = this.dragonManager.getActiveDragon();
              if (activeDragon) {
                const baseY = this.dragonManager.y + 44;
                pushYSort('companion_dragon', null, 0, 0, null, null, activeDragon, baseY);
              }
            }

            // 2e. Remote Players on the ground (Y-sorted against local player, NPCs, trees and houses — hidden indoors)
            if (!isEditor && this.multiplayerClient && !this.indoorSceneManager?.isIndoor) {
              const remoteList = Array.from(this.multiplayerClient.remotePlayers.values());
              const listToSort = (remoteList.length > 0 || this.multiplayerClient.isConnected || this.multiplayerClient.supabaseClient)
                ? remoteList
                : (this.multiplayerClient.simulatedBots || []);
              for (const rp of listToSort) {
                if (!rp || rp.isMounted) continue;
                const rpx = rp.x || 0;
                const rpy = rp.y || 0;
                if (
                  rpx < viewMinX || rpx > viewMaxX ||
                  rpy < viewMinY || rpy > viewMaxY
                ) {
                  continue;
                }
                const baseY = rpy + 64 * (rp.scale || 1.0);
                pushYSort('remote_player', null, 0, 0, rp, null, null, baseY);
              }
            }

            // 3. Player entity Y-Sort Base Position (Feet center, or strictly in front of bench/bed when resting)
            const playerFeet = this.player.getFeetBox();
            const rawPlayerBaseY = playerFeet.y + playerFeet.h;
            const playerBaseY = (this.player.restPose && Number.isFinite(this.player.restSortBaseY))
              ? Math.max(rawPlayerBaseY, this.player.restSortBaseY)
              : rawPlayerBaseY;
            pushYSort('player', null, 0, 0, null, null, null, playerBaseY);

            // Sort active pool slice strictly by baseY
            const activeYSortList = this.ySortPool.slice(0, ySortCount);
            activeYSortList.sort((a, b) => a.baseY - b.baseY);

            // Draw all entities in correct depth order
            for (let i = 0; i < ySortCount; i++) {
              const item = activeYSortList[i];
              try {
                if (item.type === 'player') {
                  const isMounted = this.player.isMounted && this.dragonManager?.isMounted();
                  if (isMounted || hidePlayer) {
                    // Unified mount rendering is executed above overhead layers in renderOverlay (or hidden inside Whale)
                    playerRendered = true;
                  } else {
                    this.player.render(this.ctx, this.assetLoader, showColliders);
                    playerRendered = true;
                  }
                } else if (item.type === 'remote_player') {
                  this.multiplayerClient.renderRemotePlayer(this.ctx, item.npc, this.assetLoader);
                } else if (item.type === 'npc') {
                  this.npcManager.renderNPCEntity(this.ctx, item.npc, false, this.player, this.blocklySystem);
                } else if (item.type === 'wild_dragon') {
                  this.dragonManager.renderWildDragonEntityBody(this.ctx, item.wildEntity, this.player);
                } else if (item.type === 'companion_dragon') {
                  if (!hidePlayer) {
                    this.dragonManager.renderDragonEntityBody(this.ctx, item.dragon, this.player);
                  }
                } else if (item.type === 'tile') {
                  this.tileMap.drawTileCell(this.ctx, item.cell, item.x, item.y, this.assetLoader, isEditor, showColliders);
                }
              } catch (itemErr) {
                console.error('Error in Y-Sort rendering item:', itemErr);
              }
            }
            // Render animated Storm Archipelago lightning bolts & emitter arrows right above Y-sorted pillars in Play Mode!
            if (typeof this.tileMap.renderStormCircuits === 'function') {
              const tsStorm = this.tileMap.tileSize || 64;
              const zStorm = this.camera.zoom || 1;
              const sCol = Math.floor(this.camera.x / tsStorm) - 2;
              const eCol = Math.ceil((this.camera.x + this.canvas.width / zStorm) / tsStorm) + 2;
              const sRow = Math.floor(this.camera.y / tsStorm) - 2;
              const eRow = Math.ceil((this.camera.y + this.canvas.height / zStorm) / tsStorm) + 2;
              this.tileMap.renderStormCircuits(this.ctx, sCol, eCol, sRow, eRow);
              if (typeof this.tileMap.renderConstructionClocks === 'function') {
                this.tileMap.renderConstructionClocks(this.ctx, sCol, eCol, sRow, eRow);
              }
            }
          } else if (layerName === 'characters') {
            // Handled during solid layer Y-Sort grouping above
            continue;
          } else {
            // Ground, Decor, Overhead layers render normally
            try {
              const renderCtx = { 
                player: this.player, 
                dragonManager: this.dragonManager, 
                multiplayerClient: this.multiplayerClient, 
                dayNightSystem: this.dayNightSystem,
                biomeWeatherController: this.biomeWeatherController,
                performanceController: this.performanceController,
                mode: this.mode,
                isIndoor: Boolean(this.indoorSceneManager?.isInIndoorScene?.()),
                ySortGrass: Boolean(this.tallGrassSystem)
              };
              this.tileMap.renderLayer(this.ctx, layerName, this.assetLoader, this.camera, isEditor, showColliders, renderCtx);
            } catch (layerErr) {
              console.error(`Error rendering layer "${layerName}":`, layerErr);
            }
          }
        }
      } else {
        // Fallback custom user stack order
        for (const layerName of rawLayerOrder) {
          try {
            const renderCtx = { 
              player: this.player, 
              dragonManager: this.dragonManager, 
              multiplayerClient: this.multiplayerClient, 
              dayNightSystem: this.dayNightSystem,
              biomeWeatherController: this.biomeWeatherController,
              performanceController: this.performanceController,
              mode: this.mode,
              isIndoor: Boolean(this.indoorSceneManager?.isInIndoorScene?.())
            };
            if (layerName === 'characters') {
              if (this.dragonManager && this.mode === 'play') {
                try {
                  this.dragonManager.renderUnderlay(this.ctx, this.assetLoader, this.player);
                } catch (dErr) {
                  console.error('Error rendering dragon underlay fallback:', dErr);
                }
              }
              const isMounted = this.player.isMounted && this.dragonManager?.isMounted();
              if (!isMounted && !hidePlayer) {
                if (this.dragonManager && this.dragonManager.mode === 'follow') {
                  const activeDragon = this.dragonManager.getActiveDragon();
                  if (activeDragon) {
                    this.dragonManager.renderDragonEntityBody(this.ctx, activeDragon, this.player);
                  }
                }
                this.player.render(this.ctx, this.assetLoader, showColliders);
              }
              playerRendered = true;
              this.tileMap.renderLayer(this.ctx, 'characters', this.assetLoader, this.camera, isEditor, showColliders, renderCtx);
            } else {
              this.tileMap.renderLayer(this.ctx, layerName, this.assetLoader, this.camera, isEditor, showColliders, renderCtx);
            }
          } catch (layerErr) {
            console.error(`Error rendering layer "${layerName}":`, layerErr);
          }
        }
      }

      // Safety fallback: if player was not rendered, draw player
      if (!playerRendered && !hidePlayer) {
        try {
          const isMounted = this.player.isMounted && this.dragonManager?.isMounted();
          if (!isMounted) {
            this.player.render(this.ctx, this.assetLoader, showColliders);
          }
        } catch (pErr) {
          console.error('Error rendering player fallback:', pErr);
        }
      }

      // Render Mounted Remote Players (Multiplayer) above overhead layers, or all if solid Y-Sort wasn't used
      if (this.multiplayerClient && this.mode === 'play') {
        try {
          this.multiplayerClient.render(this.ctx, this.assetLoader, this.camera, (hasSolidAndCharacters && isSolidBeforeCharacters) ? 'mounted' : 'all');
        } catch (mpErr) {
          console.error('Error rendering multiplayer entities:', mpErr);
        }
      }

      // Renderiza visitante familiar (Pai ↔ Filho) em tempo real na ilha
      if (this.mode === 'play' && this.remoteFamilyVisitor) {
        this.renderLiveFamilyVisitor(this.ctx);
      }

      // Render Local Player Overhead Name Badge (Animal Island UI 3D)
      if (this.mode === 'play' && this.player && !hidePlayer) {
        try {
          const s = this.player.scale || 1.0;
          const drawX = Math.round(this.player.x);
          const drawY = Math.round(this.player.y);
          const isMounted = Boolean(this.player.isMounted && this.dragonManager?.isMounted());
          const alt = (isMounted && this.dragonManager) ? (this.dragonManager.flightAltitude || 0) : 0;
          const nameText = this.getLocalPlayerName ? this.getLocalPlayerName() : (this.player.heroData?.name || 'Aventureiro');

          this.ctx.save();
          this.ctx.font = 'bold 10.5px "Nunito", sans-serif';
          const textMetrics = this.ctx.measureText(nameText);
          const badgeW = Math.max(44, textMetrics.width + 16);
          const badgeH = 18;
          const badgeX = drawX + (32 * s) - badgeW / 2;
          const badgeY = drawY - 58 - (isMounted ? alt : 0);

          // Badge shadow 3D
          this.ctx.fillStyle = '#7a583e';
          this.ctx.beginPath();
          if (this.ctx.roundRect) {
            this.ctx.roundRect(badgeX, badgeY + 2.5, badgeW, badgeH, 9);
          } else {
            this.ctx.rect(badgeX, badgeY + 2.5, badgeW, badgeH);
          }
          this.ctx.fill();

          // Badge body (Parchment)
          this.ctx.fillStyle = '#fdfbf7';
          this.ctx.beginPath();
          if (this.ctx.roundRect) {
            this.ctx.roundRect(badgeX, badgeY, badgeW, badgeH, 9);
          } else {
            this.ctx.rect(badgeX, badgeY, badgeW, badgeH);
          }
          this.ctx.fill();

          // Badge border mint (Teal)
          this.ctx.strokeStyle = '#19c8b9';
          this.ctx.lineWidth = 1.8;
          this.ctx.stroke();

          // Badge text (Warm Earth Brown)
          this.ctx.fillStyle = '#794f27';
          this.ctx.textAlign = 'center';
          this.ctx.textBaseline = 'middle';
          this.ctx.fillText(nameText, drawX + (32 * s), badgeY + badgeH / 2);
          this.ctx.restore();
        } catch (badgeErr) {
          console.error('Error rendering local player name badge:', badgeErr);
        }
      }

      // Render Volumetric Window Godrays & Sunlit Exit Doorway when inside a Diorama House/Tent
      if (this.indoorSceneManager?.isIndoor && this.indoorSceneManager?.activeSceneMeta?.isDiorama) {
        this.indoorSceneManager.renderIndoorLightingOverlay(this.ctx, this.tileMap?.tileSize || 64);
      }

      // Render Hero NPC mounted on their dragon inside the Battle Arena
      if (this.battleArena?.isActive() && this.mode === 'play') {
        try {
          this.battleArena.renderHeroNpcOpponent(this.ctx, this.dragonManager, this.npcManager);
        } catch (arenaOppErr) {
          console.error('Error rendering battle arena opponent:', arenaOppErr);
        }
      }

      // Render Dragon Overhead Overlays (Badges, HP Bars, Emotes, Particles, Damage Numbers)
      if (this.dragonManager && this.mode === 'play') {
        this.ctx.save();
        try {
          if (this.mode === 'play' && this.krekaBattle?.isActive() && !this.indoorSceneManager?.isInIndoorScene?.()) {
            drawRing(this.ctx, this, this.eclipseWorldFX?.time || (performance.now() / 1000));
            this.krekaBattle.renderWorld(this.ctx);
          }
          this.dragonManager.renderOverlay(this.ctx, this.assetLoader, this.player, hidePlayer);
          this.battleArena?.renderArenaOverlay(this.ctx);
        } catch (dragonErr) {
          console.error('Error rendering dragon overlay:', dragonErr);
        } finally {
          this.ctx.restore();
        }
      }

      // Render Ground Drop Items & Interactive Collectibles System ([F] to Pickup)
      if (this.tileMap && this.mode === 'play') {
        try {
          this.tileMap.renderGroundItems(this.ctx, this.assetLoader, this.camera, this.player.x, this.player.y);
        } catch (itemErr) {
          console.error('Error rendering ground items:', itemErr);
        }
        if (!this.luaPuzzleManager?.isActive()) {
          try {
            this.renderNearbyMechanismPrompt(this.ctx);
          } catch (promptErr) {
            console.error('Error rendering mechanism [E] prompt:', promptErr);
          }
        }
      }

      // Área amarela só depois de ganhar a tenda no Bambu 1 (propósito
      // pendente), até inserir no lote; antes disso o lote fica limpo.
      document.body.classList.toggle('placement-active', Boolean(
        this.playModeInteraction?.activeMode || this._pendingHouseDrag?.active || this._pendingWorldDrag));
      if (this.mode === 'play' && !this.indoorSceneManager?.isIndoor &&
          shouldShowHousingPlot(this.storyManager?.housingStage, this.storyManager?.pendingPurposes)) {
        try { drawHousingPlot(this.ctx, this.tileMap?.tileSize || 64, performance.now()); } catch (_) {}
      }

      // Zona destacada do propósito pendente da missão
      if (this.mode === 'play') {
        try { this.drawPurposeZone(this.ctx); } catch (_) {}
      }

      // Render Play Mode Interactive Object Placement & Move Silhouette (Animal Island UI)
      if (this.mode === 'play' && this.playModeInteraction.activeMode) {
        try {
          this.renderPlayModeInteractionOverlay(this.ctx);
        } catch (placementOverlayErr) {
          console.error('Error rendering play mode placement overlay:', placementOverlayErr);
        }
      }

      // Render Editor Overlays (Infinite Grid, Hover Ghost, Colliders wireframes, Resize handles)
      // Render Play Mode In-House Furniture Drag & Drop Preview
      if (this.mode === 'play' && this._pendingHouseDrag?.active && this.tileMap) {
        const drag = this._pendingHouseDrag;
        const ts = this.tileMap.tileSize || 64;
        const gw = drag.meta?.gridW || 1;
        const gh = drag.meta?.gridH || 1;
        const isValidFloor = this.isHouseDragPlacementValid(drag);
        this.ctx.save();
        this.ctx.fillStyle = isValidFloor ? 'rgba(25, 200, 185, 0.28)' : 'rgba(234, 88, 12, 0.28)';
        this.ctx.strokeStyle = isValidFloor ? '#19c8b9' : '#ea580c';
        this.ctx.lineWidth = 3;
        this.ctx.fillRect(drag.hoverTx * ts, drag.hoverTy * ts, gw * ts, gh * ts);
        this.ctx.strokeRect(drag.hoverTx * ts, drag.hoverTy * ts, gw * ts, gh * ts);
        this.ctx.restore();
      }

      if (isEditor) {
        try {
          this.editorController.renderEditorOverlay(this.ctx);
        } catch (editorOverlayErr) {
          console.error('Error rendering editor overlay:', editorOverlayErr);
        }
      }

      // Render Tall Grass Submersion Upper Tufts (covers player/NPC legs when walking through grass)
      if (this.tallGrassSystem && this.mode === 'play') {
        try {
          this.tallGrassSystem.renderSubmersionOverlay(this.ctx, this.player, this.assetLoader);
          this.tallGrassSystem.renderParticles(this.ctx);
        } catch (tallGrassErr) {
          console.error('Error rendering tall grass submersion overlay:', tallGrassErr);
        }
      }

      // Render animated chests (shake, internal glow, confetti, puff) in world space
      if (this.chestOpeningFX) {
        try {
          this.chestOpeningFX.render(this.ctx, this.assetLoader);
        } catch (chestFxErr) {
          console.error('Error rendering chest opening FX:', chestFxErr);
        }
      }
      try {
        this.renderConstructionPoofs(this.ctx);
      } catch (poofErr) {
        console.error('Error rendering construction poofs:', poofErr);
      }

      // Render Eclipse World FX (Altar da Lua vivo & Silhueta de Takuna no Ato 5)
      if (this.mode === 'play' && this.eclipseWorldFX) {
        if (!this.indoorSceneManager?.isInIndoorScene?.() && !this.krekaBattle?.isActive()) {
          drawRing(this.ctx, this, this.eclipseWorldFX.time);
        }
        this.eclipseWorldFX.render(this.ctx, this.tileMap, this.storyManager);
      }

      // Render Astra Awakening FX (Ovo no Altar, Explosão de Luz ou Astra aguardando batalha)
      if (this.mode === 'play' && this.astraAwakening) {
        this.astraAwakening.renderWorld(this.ctx);
      }

      // Keep the avatar at walking scale until the screen is fully dark.
      if (this.mode === 'play' && this.ferryVoyage?.boarding) {
        this.player.render(this.ctx, this.assetLoader, false);
      }

      // Render Ocean Whale Guardian in world space (above water/entities, below clouds)
      if (this.mode === 'play' && this.oceanWhaleGuardian) {
        this.oceanWhaleGuardian.render(this.ctx);
      }

      // Render Atmospheric Cloud Shadows Overlay in world space (above world, below UI; land only)
      if (this.cloudShadowsOverlay) {
        try {
          this.cloudShadowsOverlay.render(this.ctx, this.camera, this.tileMap, this.assetLoader);
        } catch (cloudErr) {
          console.error('Error rendering cloud shadows overlay:', cloudErr);
        }
      }
    } catch (renderErr) {
      console.error('Fatal rendering error in game loop:', renderErr);
    } finally {
      this.ctx.restore();
    }

    if (this.mode === 'play' && this.ferryVoyage?.active) {
      this.renderFerryVoyage(this.ctx);
    }

    if (this.mode === 'play' && this.astraAwakening) {
      this.astraAwakening.renderScreenOverlay(this.ctx, this.canvas.width, this.canvas.height);
    }

    if (this.mode === 'play' && this.krekaBattle?.isActive()) {
      this.krekaBattle.renderScreenOverlay(this.ctx, this.canvas.width, this.canvas.height);
    }

    // 1. Day / Night Atmospheric Lighting Tint & Deep Night Darkness Overlay (Play Mode)
    if (this.mode === 'play' && this.biomeWeatherController) {
      this.biomeWeatherController.render(this.ctx, this.canvas.width, this.canvas.height);
    }
    if (this.mode === 'play' && this.dayNightSystem && !this.isFullLightActive) {
      const inStormNight = this.biomeWeatherController?.currentBiomeId === 'ilha_tempestade' &&
        !this.storyManager?.krekaDefeated && !this.indoorSceneManager?.isInIndoorScene();
      let ambient = inStormNight
        ? { r: 8, g: 14, b: 36, alpha: 0.78, name: 'Noite Tempestuosa' }
        : this.dayNightSystem.getAmbientLight();
      if (this.krekaBattle?.isActive() && ambient && ambient.alpha > 0.34) {
        ambient = { ...ambient, alpha: 0.34 };
      }
      this.renderDynamicWorldLighting(ambient);
    }

    if (this.mode === 'play' && this.storyManager?.krekaDefeated && !this.indoorSceneManager?.isInIndoorScene()) {
      drawPostGameDecorations(this.ctx, this.camera, this.tileMap, performance.now() / 1000);
      this.drawSiblingLetterMarker();
    }

    // 2. Animal Crossing Floating Speech Bubbles (Rendered in screen space)
    if (this.dialogueSystem) {
      this.dialogueSystem.render(this.ctx, this.camera);
    }

    // 3. Full-Screen Fade Transition Overlay (Indoor scenes, Player Faint & Whale Rescue)
    if (this.indoorSceneManager) {
      this.indoorSceneManager.renderOverlay(this.ctx, this.canvas.width, this.canvas.height);
    }
    if (this.oceanWhaleGuardian) {
      this.oceanWhaleGuardian.renderScreenOverlay(this.ctx, this.canvas.width, this.canvas.height);
    }
  }

  getTileLightSpec(tileId) {
    if (!tileId || typeof tileId !== 'string') return null;
    const id = tileId.toLowerCase();

    // 1. Farol da Tempestade (apagado até ser energizado; quando aceso gera luz dourada gigante)
    if (id === 'struct_storm_lighthouse' || id.includes('lighthouse')) {
      return { r: 255, g: 230, b: 140, radius: 380, intensity: 0.98, glowAlpha: 0.38, flicker: 0.04, speed: 2.2, requireCharged: true };
    }
    // 1b. Circuito Elétrico da Ilha Tempestuosa (Fontes Tesla, Pilares Condutores, Geradores, Pontes Energizadas)
    if (id === 'struct_storm_power_source') {
      return { r: 250, g: 204, b: 21, radius: 215, intensity: 0.96, glowAlpha: 0.34, flicker: 0.08, speed: 9.5 };
    }
    if (id === 'struct_storm_lamp_straight' || id === 'struct_storm_lamp_corner' || id === 'struct_storm_lamp_tee') {
      return { r: 250, g: 204, b: 21, radius: 185, intensity: 0.92, glowAlpha: 0.30, flicker: 0.06, speed: 7.2, requireCharged: true };
    }
    if (id === 'struct_storm_generator') {
      return { r: 251, g: 191, b: 36, radius: 255, intensity: 0.96, glowAlpha: 0.36, flicker: 0.07, speed: 6.4, requireCharged: true };
    }
    if (id === 'struct_storm_bridge_on') {
      return { r: 250, g: 204, b: 21, radius: 130, intensity: 0.72, glowAlpha: 0.22, flicker: 0.05, speed: 4.5, isDenseLiquid: true };
    }
    // 2. Postes de Luz / Lanternas / Lâmpadas
    if (id === 'struct_lantern_post' || id.includes('lantern') || id.includes('lamp')) {
      return { r: 255, g: 218, b: 120, radius: 220, intensity: 0.94, glowAlpha: 0.28, flicker: 0.03, speed: 3.1 };
    }
    // 3. Fogo: Fogueiras, Braseiros, Forjas, Tochas, Árvores em Chamas
    if (id === 'prop_animated_campfire' || id === 'struct_magma_brazier' || id === 'struct_forge_ruin' ||
        id.includes('campfire') || id.includes('brazier') || id.includes('torch') || id.includes('fire') || id.includes('burning')) {
      return { r: 255, g: 148, b: 42, radius: 205, intensity: 0.92, glowAlpha: 0.30, flicker: 0.09, speed: 7.4 };
    }
    // 4. Elétrico / Trovão / Ruínas Elétricas (amarelo elétrico!)
    if (id === 'struct_thunder_pillar' || id === 'struct_cave_storm' || id === 'struct_storm_ruin_arch' ||
        id.includes('thunder') || id.includes('electric') || id.includes('lightning') || id.includes('volt')) {
      return { r: 250, g: 204, b: 21, radius: 220, intensity: 0.92, glowAlpha: 0.30, flicker: 0.10, speed: 11.0 };
    }
    // 5. Cristais Vulcânicos & Glaciais Luminosos
    if (id === 'prop_volcanic_crystal_blue' || id === 'prop_glacial_crystal_cyan' || id === 'struct_cave_glacial' || id === 'struct_eternal_ice_wall' || id === 'nature_rock_ice_boulder') {
      return { r: 56, g: 189, b: 248, radius: 150, intensity: 0.78, glowAlpha: 0.24, flicker: 0.05, speed: 3.4 };
    }
    if (id === 'prop_volcanic_crystal_purple' || id === 'prop_glacial_crystal_aurora') {
      return { r: 168, g: 85, b: 247, radius: 145, intensity: 0.76, glowAlpha: 0.24, flicker: 0.05, speed: 3.1 };
    }
    if (id === 'prop_volcanic_crystal_red') {
      return { r: 255, g: 82, b: 96, radius: 135, intensity: 0.72, glowAlpha: 0.22, flicker: 0.05, speed: 3.8 };
    }
    // 6. Magma & Lava (Magma Cel-Shaded, Cascatas de Lava, Fendas de Magma, Pontes, Picos na Lava, Caverna Vulcânica)
    if (id === 'magma-animated' || id === 'magma-stylized') {
      return { r: 255, g: 105, b: 22, radius: 145, intensity: 0.80, glowAlpha: 0.18, flicker: 0.06, speed: 3.6, isDenseLiquid: true };
    }
    if (id.startsWith('tile_animated_lavafall')) {
      return { r: 255, g: 120, b: 25, radius: 165, intensity: 0.86, glowAlpha: 0.24, flicker: 0.08, speed: 6.2 };
    }
    if (id.startsWith('tile_ground_magma_cracks') || id.startsWith('struct_bridge_volcanic')) {
      return { r: 255, g: 98, b: 24, radius: 115, intensity: 0.65, glowAlpha: 0.14, flicker: 0.05, speed: 3.0, isDenseLiquid: true };
    }
    if (id === 'nature_spire_lava' || id === 'struct_cave_volcanic' || id === 'nature_rock_volcanic_boulder' || id === 'struct_volcanic_push_boulder' || id === 'struct_volcanic_reset_totem' || id === 'tile_ground_basalt_cooled') {
      return { r: 255, g: 132, b: 36, radius: 155, intensity: 0.80, glowAlpha: 0.22, flicker: 0.06, speed: 4.1 };
    }
    return null;
  }

  collectVisibleLightSources(timeSec) {
    const lights = [];
    if (!this.tileMap || !this.camera) return lights;

    const tileSize = this.tileMap.tileSize || 64;
    const zoom = this.camera.zoom || 1;
    const padTiles = 5;
    const startCol = Math.floor(this.camera.x / tileSize) - padTiles;
    const endCol = Math.ceil((this.camera.x + this.canvas.width / zoom) / tileSize) + padTiles;
    const startRow = Math.floor(this.camera.y / tileSize) - padTiles;
    const endRow = Math.ceil((this.camera.y + this.canvas.height / zoom) / tileSize) + padTiles;

    const layersToScan = ['ground', 'decor', 'solid', 'overhead'];
    const maxLights = 120;

    for (let li = 0; li < layersToScan.length; li++) {
      const layerName = layersToScan[li];
      this.tileMap.forEachVisibleCell(layerName, startCol, endCol, startRow, endRow, (cell, tx, ty) => {
        if (lights.length >= maxLights || !cell || !cell.tileId) return;
        if (cell.isRoot === false) return;

        const spec = this.getTileLightSpec(cell.tileId);
        if (!spec) return;
        if (spec.requireCharged && !cell.charged) return;

        // Stride checkerboard suave em rios grandes de magma para manter 60fps constante
        if (spec.isDenseLiquid && ((tx + ty) & 1) !== 0) return;

        const meta = this.assetLoader?.getTileMetadata?.(cell.tileId);
        const gw = meta?.gridW || 1;
        const gh = meta?.gridH || 1;
        const worldX = (tx + gw * 0.5) * tileSize;
        const worldY = (ty + gh * 0.5) * tileSize;
        const screen = this.camera.worldToScreen(worldX, worldY);
        const phase = tx * 1.73 + ty * 2.41;
        const pulse = 1 + Math.sin(timeSec * spec.speed + phase) * spec.flicker;
        const screenRadius = spec.radius * zoom * pulse;

        if (
          screen.x + screenRadius < 0 || screen.x - screenRadius > this.canvas.width ||
          screen.y + screenRadius < 0 || screen.y - screenRadius > this.canvas.height
        ) {
          return;
        }

        lights.push({
          x: screen.x,
          y: screen.y,
          radius: screenRadius,
          r: spec.r,
          g: spec.g,
          b: spec.b,
          intensity: spec.intensity,
          glowAlpha: spec.glowAlpha * pulse
        });
      });
    }

    return lights;
  }

  renderDynamicWorldLighting(ambient) {
    const ctx = this.ctx;
    const w = this.canvas.width;
    const h = this.canvas.height;
    const lightingQuality = this.performanceController?.settings?.lightingQuality || 'gradient';
    const timeSec = performance.now() * 0.001;
    const lights = this.collectVisibleLightSources(timeSec);

    // 1. Passada Noturna / Crepúsculo com recorte SEMPRE ativo para a Lanterna do Jogador (mesmo no modo 'flat' ou em batalha!)
    if (ambient.alpha > 0.02) {
      if (ambient.alpha >= 0.25) {
        const scale = lightingQuality === 'gradient' ? 0.5 : 0.35;
        const lw = Math.max(1, Math.ceil(w * scale));
        const lh = Math.max(1, Math.ceil(h * scale));
        if (!this._lightmapCanvas) {
          this._lightmapCanvas = document.createElement('canvas');
          this._lightmapCtx = this._lightmapCanvas.getContext('2d');
        }
        if (this._lightmapCanvas.width !== lw || this._lightmapCanvas.height !== lh) {
          this._lightmapCanvas.width = lw;
          this._lightmapCanvas.height = lh;
        }

        const lctx = this._lightmapCtx;
        lctx.save();
        lctx.globalCompositeOperation = 'source-over';
        lctx.clearRect(0, 0, lw, lh);
        lctx.fillStyle = `rgba(${ambient.r}, ${ambient.g}, ${ambient.b}, ${Math.min(0.88, ambient.alpha + 0.06)})`;
        lctx.fillRect(0, 0, lw, lh);

        // Recorta escuridão ao redor do jogador e (no modo gradient) de todas as fontes de luz do mundo
        lctx.globalCompositeOperation = 'destination-out';

        const cutLight = (sx, sy, radius, strength = 0.95) => {
          const lx = sx * scale;
          const ly = sy * scale;
          const lr = Math.max(8, radius * scale);
          const grad = lctx.createRadialGradient(lx, ly, lr * 0.12, lx, ly, lr);
          grad.addColorStop(0, `rgba(0,0,0,${strength})`);
          grad.addColorStop(0.55, `rgba(0,0,0,${strength * 0.55})`);
          grad.addColorStop(1, 'rgba(0,0,0,0)');
          lctx.fillStyle = grad;
          lctx.beginPath();
          lctx.arc(lx, ly, lr, 0, Math.PI * 2);
          lctx.fill();
        };

        // Lanterna do jogador (sempre visível, inclusive durante e após batalhas)
        const isMounted = Boolean(this.player.isMounted && (this.dragonManager?.isMounted?.() || this.dragonManager?.mode === 'mounted'));
        const flightAlt = isMounted ? (this.dragonManager?.flightAltitude || 0) : 0;
        const bounce = isMounted ? (Math.sin((this.dragonManager?.floatTimer || 0) * (flightAlt > 10 ? 8 : 4)) * (flightAlt > 10 ? 6 : 4)) : 0;
        const visualWorldX = this.player.x + ((this.player.width || 48) / 2);
        const visualWorldY = (this.player.y + ((this.player.height || 48) / 2)) - flightAlt + bounce;
        const playerScreen = this.camera.worldToScreen(visualWorldX, visualWorldY);
        const inBattle = Boolean(this.battleArena?.isActive?.());
        const playerRadius = inBattle ? 420 : (isMounted ? (350 + Math.min(80, flightAlt * 0.45)) : 290);
        cutLight(playerScreen.x, playerScreen.y, playerRadius, 0.97);

        // Fontes de luz do mapa (magma, fogo, postes, farol, elétrico, cristais)
        if (lightingQuality === 'gradient') {
          for (let i = 0; i < lights.length; i++) {
            const l = lights[i];
            cutLight(l.x, l.y, l.radius, l.intensity);
          }
        }

        lctx.restore();
        ctx.save();
        ctx.drawImage(this._lightmapCanvas, 0, 0, w, h);
        ctx.restore();
      } else {
        ctx.save();
        ctx.fillStyle = `rgba(${ambient.r}, ${ambient.g}, ${ambient.b}, ${ambient.alpha})`;
        ctx.fillRect(0, 0, w, h);
        ctx.restore();
      }
    }

    // 2. Passada Aditiva de Brilho Colorido (aquece a área ao redor de magma/fogo/postes e eletrifica pilares mesmo de dia!)
    if (lights.length > 0 && lightingQuality === 'gradient') {
      const dayBoost = ambient.alpha >= 0.30 ? 1.0 : 0.48;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < lights.length; i++) {
        const l = lights[i];
        const a = Math.min(0.42, l.glowAlpha * dayBoost);
        const grad = ctx.createRadialGradient(l.x, l.y, l.radius * 0.06, l.x, l.y, l.radius * 0.88);
        grad.addColorStop(0, `rgba(${l.r}, ${l.g}, ${l.b}, ${a})`);
        grad.addColorStop(0.5, `rgba(${l.r}, ${l.g}, ${l.b}, ${a * 0.38})`);
        grad.addColorStop(1, `rgba(${l.r}, ${l.g}, ${l.b}, 0)`);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(l.x, l.y, l.radius * 0.88, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  /**
   * Sequential Master NPC Progression:
   * 1. Bambu, o Engenheiro (npc_monkey_builder)
   * 2. Brutus da Bigorna (npc_bull_blacksmith)
   * 3. Flora dos Brotos (npc_rabbit_farmer)
   * 4. Barnabé, o Barqueiro (npc_alligator_ferryman)
   * 5. Pingo dos Icebergs (npc_penguin_angler)
   * 6. Cromos, o Tecelão de Cores (npc_chameleon_magician)
   * 7. Kai, o Tubarão das Ondas (npc_shark_surfer)
   * 8. Dr. Arquimedes (npc_owl_professor)
   * 9. Mestre Casco (npc_turtle_elder)
   */
  isNpcUnlocked(npcId) {
    if (this.mode === 'edit') return true;
    const masterSequence = [
      'npc_monkey_builder',
      'npc_bull_blacksmith',
      'npc_rabbit_farmer',
      'npc_alligator_ferryman',
      'npc_penguin_angler',
      'npc_chameleon_magician',
      'npc_shark_surfer',
      'npc_owl_professor',
      'npc_turtle_elder'
    ];
    const idx = masterSequence.indexOf(npcId);
    // Non-master NPCs or the first master (Bambu) are always visible by default
    if (idx <= 0) return true;
    if (!this.blocklySystem) return false;

    // Previous master must have completed all missions
    const prevMasterId = masterSequence[idx - 1];
    const progress = this.blocklySystem.getNpcProgress(prevMasterId);
    return !!(progress && progress.isFinished);
  }

  findNearbyNPC(worldX, worldY, radius = 110) {
    if (this.mode === 'play') {
      if (this.npcManager) {
        return this.npcManager.findNearbyNPC(worldX, worldY, radius);
      }
      return null;
    }

    if (!this.tileMap || !this.tileMap.layers) return null;

    let nearest = null;
    let minDistance = radius;

    const layersToCheck = ['characters', 'solid', 'decor'];
    for (const layerName of layersToCheck) {
      const layer = this.tileMap.layers[layerName];
      if (!layer) continue;

      for (const [key, cell] of layer.entries()) {
        const tileId = (typeof cell === 'object' && cell !== null) ? cell.tileId : (typeof cell === 'string' ? cell : null);
        if (tileId && typeof tileId === 'string' && (tileId.startsWith('npc_') || tileId.startsWith('char_') || tileId.startsWith('hero_'))) {
          const [tx, ty] = key.split(',').map(Number);
          const npcWorldX = tx * 64 + 32;
          const npcWorldY = ty * 64 + 32;
          const dist = Math.hypot(npcWorldX - (worldX + 32), npcWorldY - (worldY + 32));
          if (dist <= minDistance) {
            const npcData = CharacterRegistry.getNPCData(tileId);
            if (npcData) {
              minDistance = dist;
              nearest = {
                ...npcData,
                tx,
                ty,
                worldX: tx * 64,
                worldY: ty * 64
              };
            }
          }
        }
      }
    }
    return nearest;
  }

  tryOpenChestAt(chestTx, chestTy, cell) {
    if (!cell || !this.tileMap || this.isTileUnderConstruction('solid', chestTx, chestTy, cell)) return false;
    const tid = String(cell.tileId || '');
    if (!/(chest|bau)/i.test(tid)) return false;

    const ts = this.tileMap.tileSize || 64;
    const ptx = Math.floor((this.player.x + 32) / ts);
    const pty = Math.floor((this.player.y + 40) / ts);
    const stepX = Math.sign(chestTx - ptx);
    const stepY = Math.sign(chestTy - pty);
    const midCell = this.tileMap.getTile('solid', ptx + stepX, pty + stepY);
    if (midCell && midCell.tileId === 'struct_eternal_ice_wall') {
      this.showToast('Gelo Eterno bloqueia este tesouro! Traga Ignis (Ilha Vulcânica) para derreter a parede.', 4200);
      return true;
    }

    this.openedChests = this.openedChests || new Set();
    this.openingChests = this.openingChests || new Set();
    const chestKey = cell.chestId || `${chestTx},${chestTy}`;

    // Sem mochila desbloqueada: o baú pula/treme e NÃO abre; o herói comenta em seguida
    if (this.featureUnlockManager && !this.featureUnlockManager.isUnlocked('backpack')) {
      if (this.openingChests.has(chestKey)) return true;
      this.openingChests.add(chestKey);
      const teaseKey = this.tileMap.getKey(chestTx, chestTy);
      const teaseLayer = this.tileMap.layers.solid;
      teaseLayer.delete(teaseKey);
      this.tileMap.invalidateSpatialCaches();
      this.chestOpeningFX.spawn({
        chestKey,
        tileId: tid,
        worldX: chestTx * ts,
        worldY: chestTy * ts,
        tileSize: ts,
        tease: true,
        onComplete: () => {
          teaseLayer.set(teaseKey, cell);
          this.tileMap.invalidateSpatialCaches();
          this.openingChests.delete(chestKey);
          this.showPlayerSpeechDialogue('Não tenho onde guardar tudo isso, preciso de uma mochila.');
        }
      });
      return true;
    }

    if (this.openedChests.has(chestKey) || this.openingChests.has(chestKey)) {
      return true;
    }

    this.openedChests.add(chestKey);
    this.openingChests.add(chestKey);

    const worldX = chestTx * ts;
    const worldY = chestTy * ts;

    const rewardItems = [];
    if (Array.isArray(cell.rewardItems)) {
      for (const ri of cell.rewardItems) {
        if (ri && ri.id) {
          rewardItems.push({
            id: ri.id,
            count: ri.count || 1,
            metadata: { name: ri.name || ri.id, category: ri.category || 'misc' }
          });
        }
      }
    }
    if (cell.rewardItem && cell.rewardItem.id) {
      rewardItems.push({
        id: cell.rewardItem.id,
        count: cell.rewardItem.count || 1,
        metadata: { name: cell.rewardItem.name || cell.rewardItem.id, category: cell.rewardItem.category || 'misc' }
      });
    }

    const hasConfiguredReward =
      Number(cell.rewardGold) > 0 ||
      Number(cell.rewardXP) > 0 ||
      rewardItems.length > 0;

    const rewardGold = hasConfiguredReward
      ? Math.max(0, Math.floor(Number(cell.rewardGold) || 0))
      : (tid.includes('rare') ? 250 : 100);
    const rewardXP = Math.max(0, Math.floor(Number(cell.rewardXP) || 0));

    this.tileMap.layers.solid.delete(this.tileMap.getKey(chestTx, chestTy));
    this.tileMap.invalidateSpatialCaches();

    this.chestOpeningFX.spawn({
      chestKey,
      tileId: tid,
      worldX,
      worldY,
      tileSize: ts,
      onReveal: () => {
        this.grantReward({
          xp: rewardXP,
          gold: rewardGold,
          items: rewardItems,
          alreadyCreditedCurrency: false,
          originWorldPos: {
            x: worldX + ts * 0.5,
            y: worldY + ts * 0.35
          },
          onComplete: () => {
            this.chestOpeningFX?.triggerPoof(chestKey);
          }
        });
        this.triggerAutoSave();
      },
      onComplete: () => {
        this.openingChests.delete(chestKey);
      }
    });

    return true;
  }

  tryInteractWithWorldStructure() {
    if (!this.tileMap || !this.player) return false;
    if (this.battleArena?.isActive?.()) return false;
    const ts = this.tileMap.tileSize || 64;
    const px = this.player.x + 32;
    const py = this.player.y + 40;
    const ptx = Math.floor(px / ts);
    const pty = Math.floor(py / ts);

    // Vetor de direção do olhar do jogador para priorizar o objeto exatamente à sua frente
    const dirVec = {
      north: { x: 0, y: -1 },
      south: { x: 0, y: 1 },
      east: { x: 1, y: 0 },
      west: { x: -1, y: 0 }
    }[this.player.direction || 'south'] || { x: 0, y: 1 };

    // Apenas tiles imediatamente encostados (3x3 com distância até a borda <= 44px), ordenados pelo mais próximo
    const maxEdgeDist = 44;
    const adjacentTiles = [];
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const tx = ptx + dx;
        const ty = pty + dy;
        const minX = tx * ts;
        const maxX = (tx + 1) * ts;
        const minY = ty * ts;
        const maxY = (ty + 1) * ts;
        const nearX = Math.max(minX, Math.min(px, maxX));
        const nearY = Math.max(minY, Math.min(py, maxY));
        const edgeDist = Math.hypot(px - nearX, py - nearY);
        if (edgeDist > maxEdgeDist) continue;
        const cx = minX + ts / 2;
        const cy = minY + ts / 2;
        const centerDist = Math.hypot(cx - px, cy - py);
        const isFrontTile = (dx === dirVec.x && dy === dirVec.y);
        const score = edgeDist + centerDist * 0.25 - (isFrontTile ? 18 : 0);
        adjacentTiles.push({ tx, ty, score });
      }
    }
    adjacentTiles.sort((a, b) => a.score - b.score);

    // 00. Astra aguardando no local do Altar da Lua após derrota/saída do teste
    if (this.astraAwakening?.isPlayerNearWaitingAstra?.(3.4)) {
      soundFX.playPop(1.1);
      this.astraAwakening.openRematchDialogue();
      return true;
    }

    for (const { tx, ty } of adjacentTiles) {
      {
        // 0. Altar da Lua em qualquer camada (solid, decor ou overhead)
        const altarAnyLayer = ['solid', 'decor', 'overhead'].some(
          ln => this.tileMap.getTile(ln, tx, ty)?.tileId === 'struct_lunar_altar' && !this.isTileUnderConstruction(ln, tx, ty)
        );
        if (altarAnyLayer) {
          soundFX.playPop(1.1);
          if (this.checkPurposeByAction('altar')) return true;
          this.openLunarAltarModal();
          return true;
        }

        const cell = this.tileMap.getTile('solid', tx, ty);
        if (!cell || this.isTileUnderConstruction('solid', tx, ty, cell)) continue;
        const tid = String(cell.tileId || '');

        // 1. Baleio no cais — viagem é contratada conversando com o próprio Barnabé no cais
        if (tid.startsWith('struct_barnabe_ferry')) {
          this.showToast(this.tileMap.whaleDock ? 'Caminhe até a boca do Baleio para embarcar!' : 'Converse com o Barnabé no cais para viajar com o Baleio entre as ilhas!');
          return true;
        }

        // 3. Altar dos 4 Cristais (Santuário Lunar — Takuna & Astra)
        if (tid === 'struct_lunar_altar') {
          soundFX.playPop(1.1);
          this.openLunarAltarModal();
          return true;
        }

        // 3a. Impressora 3D colocada: único lugar de criar itens/tiles
        if (tid === PRINTER_ASSET_ID) {
          soundFX.playPop(1.1);
          this.openCraftingModal?.();
          return true;
        }

        // 3a2. Moradia do jogador: reforço/expansão do Bambu se cumprem aqui
        if ((tid === 'prop_tent_adventurer' || tid === 'prop_house_cottage') &&
            cell.extraProps?.playerHousing &&
            this.checkPurposeByAction('moradia')) {
          return true;
        }

        // 3b. Caixa de Correio da Vila (Mostra o objetivo atual do jogador!)
        if (tid === 'prop_mailbox_wood') {
          soundFX.playPop(1.15);
          this.openMailboxObjectiveModal();
          return true;
        }

        // 3c. Placas de Direção (Ilha Lua, Glacial, Vulcânica, Tempestuosa)
        if (tid === 'sign' || tid === 'prop_lua_trail_sign' || tid === 'prop_volcanic_sign' || tid === 'prop_glacial_sign') {
          soundFX.playPop(1.05);
          this.openSignpostModal(tx, ty, cell);
          return true;
        }

        // 4. Entradas de Cavernas das 3 Ilhas (Casas, Iglus e Tendas entram SOMENTE andando pela porta)
        const caveByTileId = {
          struct_cave_glacial: 'cave_glacial',
          struct_cave_volcanic: 'cave_volcanic',
          struct_cave_storm: 'cave_storm'
        };
        const targetIndoor = caveByTileId[tid] || (cell.indoorTarget && String(cell.indoorTarget).startsWith('cave_') ? cell.indoorTarget : null);
        if (targetIndoor) {
          soundFX.playPop(1.0);
          this.indoorSceneManager?.enterIndoor(targetIndoor, this.tileMap, this.player, () => {
            this.camera.follow(this.player.x + 32, this.player.y + 32, 1.0);
          });
          return true;
        }

        // 6. Bancos (sentar), Camas (deitar), Poços (pescar) e Árvores (balançar para frutas)
        const safeRootX = (Number.isFinite(cell.rootX) && cell.isRoot !== 0) ? cell.rootX : tx;
        const safeRootY = (Number.isFinite(cell.rootY) && cell.isRoot !== 0) ? cell.rootY : ty;
        if (this.tryInteractWithFurnitureOrNature(safeRootX, safeRootY, cell)) {
          return true;
        }

        // 5. Parede de Gelo Eterno (derrete com Ignis na equipe — backtracking do Ato 3 -> Ato 2)
        if (tid === 'struct_eternal_ice_wall') {
          const party = this.dragonManager?.getParty?.() || [];
          const hasIgnis = party.some(d => d.speciesId === 'dragon_land_magma' || d.id === 'dragon_land_magma');
          if (hasIgnis) {
            this.tileMap.layers.solid.delete(this.tileMap.getKey(tx, ty));
            this.tileMap.invalidateSpatialCaches();
            soundFX.playPop(1.3);
            this.showToast('Ignis derreteu a Parede de Gelo Eterno com seu calor vulcânico!', 4000);
          } else {
            this.showToast('Gelo Eterno! Apenas Ignis (Ilha Vulcânica) possui calor suficiente para derreter esta parede.', 4200);
          }
          return true;
        }

        // 6. Braseiros da Caldeira Vulcânica (acender ambos solidifica a ponte de basalto)
        if (tid === 'struct_magma_brazier' && cell.puzzleGroup) {
          if (!cell.lit) {
            cell.lit = true;
            soundFX.playPop(1.2);
            const allInGroup = Array.from(this.tileMap.layers.solid.values())
              .filter(c => c && c.tileId === 'struct_magma_brazier' && c.puzzleGroup === cell.puzzleGroup);
            const litCount = allInGroup.filter(c => c.lit).length;
            if (litCount >= allInGroup.length) {
              for (let by = 4; by <= 6; by++) {
                this.tileMap.setTile('ground', 7, by, 'tile_ground_basalt', true, 7, by, 0, false);
                this.tileMap.setTile('ground', 8, by, 'tile_ground_basalt', true, 8, by, 0, false);
              }
              this.tileMap.invalidateSpatialCaches();
              this.showToast('Todos os braseiros acesos! O magma central esfriou e formou uma ponte de basalto!', 4500);
            } else {
              this.showToast(`Braseiro aceso (${litCount}/${allInGroup.length}). Acenda todos para resfriar o canal de magma!`, 3500);
            }
          } else {
            this.showToast('Este braseiro vulcânico já está aceso.', 2500);
          }
          return true;
        }

        // 6b. Pilares Condutivos & Fontes de Energia Rotativos da Ilha Tempestuosa (tecla E gira a direção do raio elétrico)
        if (!this.luaPuzzleManager?.isActive() && (tid === 'struct_thunder_pillar' || tid === 'struct_storm_power_source')) {
          const pRootX = cell.rootX ?? tx;
          const pRootY = cell.rootY ?? ty;
          const pRoot = this.tileMap.getTile('solid', pRootX, pRootY) || cell;
          if (pRoot.tileId === 'struct_storm_power_source' || pRoot.beamDir || pRoot.beamDirs) {
            this.rotateStormLampAt(pRootX, pRootY, pRoot);
            return true;
          }
        }

        // 6c. Totem de Reset & Rocha Empurrável da Ilha Vulcânica (tecla E)
        if (tid === 'struct_volcanic_reset_totem') {
          this.resetVolcanicPuzzle(cell);
          return true;
        }
        if (tid === 'struct_volcanic_push_boulder') {
          const dMap = { north: [0, -1], south: [0, 1], west: [-1, 0], east: [1, 0] };
          const [pdx, pdy] = dMap[this.player.direction] || [0, 1];
          this.tryPushVolcanicBoulder(tx, ty, pdx, pdy);
          return true;
        }

        // 7. Pilares Condutivos da Ruína Elétrica (carregar todos abre a barreira central)
        if (tid === 'struct_thunder_pillar' && cell.puzzleGroup) {
          if (!cell.charged) {
            cell.charged = true;
            soundFX.playPop(1.25);
            const allInGroup = Array.from(this.tileMap.layers.solid.values())
              .filter(c => c && c.tileId === 'struct_thunder_pillar' && c.puzzleGroup === cell.puzzleGroup);
            const chargedCount = allInGroup.filter(c => c.charged).length;
            if (chargedCount >= allInGroup.length) {
              for (const [k, c] of Array.from(this.tileMap.layers.solid.entries())) {
                if (c && c.barrierGroup === cell.puzzleGroup) {
                  this.tileMap.layers.solid.delete(k);
                }
              }
              this.tileMap.invalidateSpatialCaches();
              this.showToast('Todos os pilares condutivos energizados! A barreira do santuário elétrico se abriu!', 4500);
            } else {
              this.showToast(`Pilar condutivo energizado (${chargedCount}/${allInGroup.length}). Ative todos para abrir a passagem!`, 3500);
            }
          } else {
            this.showToast('Este pilar condutivo já está carregado com energia elétrica.', 2500);
          }
          return true;
        }

        // 8. Baús do Tesouro (qualquer tile de baú no mapa, interiores ou Editor de Mundo)
        if (typeof tid === 'string' && /(chest|bau)/i.test(tid)) {
          if (this.tryOpenChestAt(tx, ty, cell)) {
            return true;
          }
        }
      }
    }
    return false;
  }

  updateVolcanicBoulderPush(deltaTime) {
    if (!this.player || !this.tileMap || this.indoorSceneManager?.isInIndoorScene()) return;
    if (this._boulderPushCooldown > 0) {
      this._boulderPushCooldown -= deltaTime;
      return;
    }
    const keys = this.player.keys || {};
    let dx = 0, dy = 0;
    if (keys.up || keys.w) dy = -1;
    else if (keys.down || keys.s) dy = 1;
    else if (keys.left || keys.a) dx = -1;
    else if (keys.right || keys.d) dx = 1;

    if (dx === 0 && dy === 0) {
      this._boulderPushHoldTimer = 0;
      return;
    }

    const ts = this.tileMap.tileSize || 64;
    const ptx = Math.floor((this.player.x + 32) / ts);
    const pty = Math.floor((this.player.y + 44) / ts);
    const btx = ptx + dx;
    const bty = pty + dy;
    const bCell = this.tileMap.getTile('solid', btx, bty);
    if (!bCell || bCell.tileId !== 'struct_volcanic_push_boulder') {
      this._boulderPushHoldTimer = 0;
      return;
    }

    this._boulderPushHoldTimer = (this._boulderPushHoldTimer || 0) + deltaTime;
    if (this._boulderPushHoldTimer >= 0.16) {
      this._boulderPushHoldTimer = 0;
      this._boulderPushCooldown = 0.24;
      this.tryPushVolcanicBoulder(btx, bty, dx, dy);
    }
  }

  tryPushVolcanicBoulder(bx, by, dx, dy) {
    if (!this.tileMap || (dx === 0 && dy === 0)) return false;
    const bKey = this.tileMap.getKey(bx, by);
    const bCell = this.tileMap.layers.solid?.get(bKey);
    if (!bCell || bCell.tileId !== 'struct_volcanic_push_boulder') return false;

    const nx = bx + dx;
    const ny = by + dy;
    const nKey = this.tileMap.getKey(nx, ny);
    const ts = this.tileMap.tileSize || 64;

    // Bloqueia se houver outro objeto sólido, colisor invisível ou água no destino
    if (this.tileMap.layers.solid?.has(nKey) || this.tileMap.layers.colliders?.has(nKey)) {
      return false;
    }
    if (this.tileMap.isWaterAt(nx * ts + 32, ny * ts + 32, this.assetLoader)) {
      return false;
    }

    const destGround = this.tileMap.layers.ground?.get(nKey);
    if (!destGround) return false;

    // Caso 1: Destino é LAVA / MAGMA -> pedra afunda e cria plataforma caminhável de basalto resfriado!
    if (this.tileMap.isMagmaAt(nx * ts + 32, ny * ts + 32, this.assetLoader)) {
      this.tileMap.layers.solid.delete(bKey);
      this.tileMap.layers.ground.set(nKey, {
        tileId: 'tile_ground_basalt_cooled',
        isRoot: true,
        rootX: nx,
        rootY: ny,
        rotation: 0,
        flipX: false,
        puzzleGroup: bCell.puzzleGroup || null,
        originLavaTileId: destGround.tileId || 'magma-stylized'
      });
      this.tileMap.invalidateSpatialCaches();
      soundFX.playPop(0.75);
      // Partículas de vapor & faíscas na lava
      const cx = nx * ts + 32, cy = ny * ts + 32;
      for (let i = 0; i < 14; i++) {
        this.tileMap.groundParticles.push({
          x: cx + (Math.random() - 0.5) * 28,
          y: cy + (Math.random() - 0.5) * 24,
          vx: (Math.random() - 0.5) * 55,
          vy: -25 - Math.random() * 45,
          color: i % 2 === 0 ? '#fbbf24' : '#e2e8f0',
          size: 3 + Math.random() * 3,
          life: 0,
          maxLife: 0.65
        });
      }
      if (!this._shownLavaBridgeHint) {
        this._shownLavaBridgeHint = true;
        this.showToast('A rocha afundou na lava e criou uma plataforma caminhável de basalto!', 3800);
      }
      return true;
    }

    // Caso 2: Destino é terreno firme (basalto, basalto resfriado, ponte) -> desliza a pedra 1 tile!
    this.tileMap.layers.solid.delete(bKey);
    this.tileMap.layers.solid.set(nKey, {
      ...bCell,
      isRoot: true,
      rootX: nx,
      rootY: ny
    });
    this.tileMap.invalidateSpatialCaches();
    soundFX.playPop(0.62);
    const cx = nx * ts + 32, cy = ny * ts + 42;
    for (let i = 0; i < 6; i++) {
      this.tileMap.groundParticles.push({
        x: cx + (Math.random() - 0.5) * 22,
        y: cy,
        vx: (Math.random() - 0.5) * 35,
        vy: -12 - Math.random() * 20,
        color: '#94a3b8',
        size: 2.5 + Math.random() * 2,
        life: 0,
        maxLife: 0.4
      });
    }
    return true;
  }

  resetVolcanicPuzzle(totemCell) {
    if (!this.tileMap || !totemCell || !totemCell.puzzleGroup) return;
    const grp = totemCell.puzzleGroup;
    const origins = Array.isArray(totemCell.boulderOrigins) ? totemCell.boulderOrigins : [];
    if (origins.length === 0) return;

    // 1. Restaura todas as plataformas de basalto resfriado desse puzzle de volta para lava
    for (const [k, c] of Array.from(this.tileMap.layers.ground.entries())) {
      if (c && c.tileId === 'tile_ground_basalt_cooled' && c.puzzleGroup === grp) {
        const [x, y] = k.split(',').map(Number);
        this.tileMap.layers.ground.set(k, {
          tileId: c.originLavaTileId || 'magma-stylized',
          isRoot: true,
          rootX: x,
          rootY: y,
          rotation: 0,
          flipX: false
        });
      }
    }

    // 2. Remove todas as rochas empurráveis atuais desse grupo e recoloca nas posições iniciais
    for (const [k, c] of Array.from(this.tileMap.layers.solid.entries())) {
      if (c && c.tileId === 'struct_volcanic_push_boulder' && c.puzzleGroup === grp) {
        this.tileMap.layers.solid.delete(k);
      }
    }
    for (const [ox, oy] of origins) {
      this.tileMap.layers.solid.set(this.tileMap.getKey(ox, oy), {
        tileId: 'struct_volcanic_push_boulder',
        isRoot: true,
        rootX: ox,
        rootY: oy,
        rotation: 0,
        flipX: false,
        puzzleGroup: grp
      });
    }

    this.tileMap.invalidateSpatialCaches();
    soundFX.playPop(1.18);
    this.showToast('Puzzle vulcânico reiniciado! As rochas voltaram à posição inicial.', 3200);
  }

  applyWorldGlobeWrap() {
    if (
      !this.player ||
      !this.tileMap ||
      this.krekaActive ||
      this.battleArena?.isActive?.() ||
      this.ferryVoyage?.active ||
      this.indoorSceneManager?.isInIndoorScene()
    ) return;
    const ts = this.tileMap.tileSize || 64;
    // Nunca teletransportar perto dos pilares/arena do Kreka ao norte
    if (ringDistance(this.player.x + 32, this.player.y + 32, ts) <= 3.0) return;

    // Limites toroidais do globo oceânico ao redor das 4 ilhas e da Arena de Kreka (y = -66.5, borda norte ~-71.6).
    // Mantidos estritamente fora de ASTRA_SOFT_WORLD_BOUNDS (-125..192, -92..136) para nunca causar teleporte inesperado.
    const minX = -138 * ts;
    const maxX = 208 * ts;
    const minY = -104 * ts;
    const maxY = 148 * ts;
    const spanX = maxX - minX;
    const spanY = maxY - minY;

    let dx = 0;
    let dy = 0;
    if (this.player.x < minX) dx = spanX;
    else if (this.player.x > maxX) dx = -spanX;
    if (this.player.y < minY) dy = spanY;
    else if (this.player.y > maxY) dy = -spanY;

    if (dx === 0 && dy === 0) return;

    this.player.x += dx;
    this.player.y += dy;
    if (this.camera) {
      this.camera.x += dx;
      this.camera.y += dy;
    }
    if (this.dragonManager) {
      if (typeof this.dragonManager.x === 'number') this.dragonManager.x += dx;
      if (typeof this.dragonManager.y === 'number') this.dragonManager.y += dy;
    }
  }

  // Nuvemzinha de poof no local da construção (mesmo visual do poof de
  // craft do jogador, mas ancorada na estrutura, não no jogador).
  spawnConstructionPoof(centerX, centerY, gridW = 1, gridH = 1) {
    this._constructionPoofs = this._constructionPoofs || [];
    const spread = Math.max(gridW, gridH) * 22;
    const particles = [];
    for (let i = 0; i < 10; i++) {
      particles.push({
        dx: (Math.random() - 0.5) * spread * 2,
        dy: (Math.random() - 0.5) * spread,
        r: 12 + Math.random() * 16,
        delay: Math.random() * 0.12,
        maxLife: 0.55 + Math.random() * 0.35
      });
    }
    this._constructionPoofs.push({ x: centerX, y: centerY, particles, startedAt: performance.now() });
  }

  renderConstructionPoofs(ctx) {
    if (!this._constructionPoofs?.length) return;
    const nowMs = performance.now();
    this._constructionPoofs = this._constructionPoofs.filter(poof => nowMs - poof.startedAt < 1100);
    ctx.save();
    for (const poof of this._constructionPoofs) {
      const age = (nowMs - poof.startedAt) / 1000;
      for (const p of poof.particles) {
        const life = age - p.delay;
        if (life < 0 || life > p.maxLife) continue;
        const t = life / p.maxLife;
        const alpha = 0.92 * (1 - t);
        ctx.fillStyle = `rgba(255, 255, 255, ${alpha})`;
        ctx.strokeStyle = `rgba(229, 216, 184, ${alpha})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(poof.x + p.dx * (1 + t * 0.7), poof.y + p.dy - 26 * t, p.r * (0.7 + t * 0.8), 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  updateConstructionSites() {
    if (!this.tileMap || !this.tileMap.layers) return;
    const now = Date.now();
    let completedAny = false;

    for (const layerName of ['solid', 'decor']) {
      const layer = this.tileMap.layers[layerName];
      if (!layer) continue;
      for (const [key, cell] of layer.entries()) {
        if (!cell || cell.isRoot === false) continue;
        for (const item of [cell, ...(cell.stack || [])]) {
          const site = item.extraProps?.constructionSite;
          if (!site?.finishAt || now < site.finishAt) continue;
          // Contador zerou agora: poof com nuvemzinha NO LOCAL e o objeto
          // só aparece ~350ms depois (revealAt segura o canteiro no
          // TileMap/isTileUnderConstruction até lá). Save antigo vencido
          // há muito tempo revela direto, sem poof atrasado ao logar.
          if (!site.revealAt && now - site.finishAt <= 2000) {
            site.revealAt = now + 350;
            const ts = this.tileMap.tileSize || 64;
            const [keyTx, keyTy] = String(key).split(',').map(Number);
            const rootTx = item.rootX ?? cell.rootX ?? keyTx ?? 0;
            const rootTy = item.rootY ?? cell.rootY ?? keyTy ?? 0;
            const gw = site.gridW || 1;
            const gh = site.gridH || 1;
            soundFX.playPoof?.();
            this.spawnConstructionPoof((rootTx + gw / 2) * ts, (rootTy + gh / 2) * ts, gw, gh);
            this.showToast(`Construção concluída: ${site.targetName || 'Estrutura'}!`, 4200);
            continue;
          }
          if (site.revealAt && now < site.revealAt) continue;
          delete item.extraProps.constructionSite;
          completedAny = true;
          if (!site.revealAt) {
            this.showToast(`Construção concluída: ${site.targetName || 'Estrutura'}!`, 4200);
          }
        }
      }
    }

    if (completedAny) {
      this.tileMap.invalidateSpatialCaches();
      this.triggerAutoSave();
      if (this.supabaseClient) {
        this.supabaseClient.broadcastMapUpdate(this.tileMap.toJSON());
      }
    }
  }

  rotateStormLampAt(tx, ty, cell) {
    if (!this.tileMap || !cell) return;
    const cw = { N: 'E', E: 'S', S: 'W', W: 'N' };
    if (Array.isArray(cell.beamDirs) && cell.beamDirs.length > 0) {
      cell.beamDirs = cell.beamDirs.map(d => cw[d] || 'E');
    } else if (cell.beamDir) {
      cell.beamDir = cw[cell.beamDir] || 'E';
    } else {
      cell.rotation = (((cell.rotation || 0) + 90) % 360);
    }
    soundFX.playPop(1.22);
    this.handleStormCircuitUpdate();
  }

  handleStormCircuitUpdate(silent = false) {
    if (!this.tileMap) return;
    this.stormPoweredBridges = this.stormPoweredBridges || new Set();
    const { bridgeGroups, lighthousePowered } = this.tileMap.recomputeStormCircuits();

    // Ativa pontes elétricas somente quando TODOS os geradores daquele bridgeGroup estiverem energizados simultaneamente!
    for (const [bGroup, info] of Object.entries(bridgeGroups || {})) {
      if (!info || info.total <= 0 || info.powered < info.total) continue;
      if (this.stormPoweredBridges.has(bGroup)) continue;
      this.stormPoweredBridges.add(bGroup);

      let unlockedCount = 0;
      for (const [k, c] of Array.from(this.tileMap.layers.solid.entries())) {
        if (c && c.tileId === 'struct_storm_bridge_off' && c.bridgeGroup === bGroup) {
          // Move a ponte energizada para 'decor' para ficar SEMPRE embaixo do player e dos dragões (como piso!)
          this.tileMap.layers.solid.delete(k);
          this.tileMap.layers.decor.set(k, {
            ...c,
            tileId: 'struct_storm_bridge_on',
            collider: { enabled: false }
          });
          unlockedCount++;
        }
      }
      if (unlockedCount > 0) {
        this.tileMap.invalidateSpatialCaches();
        if (!silent) {
          soundFX.playPop(1.45);
          this.showToast(info.sampleGen?.unlockMessage || 'Geradores energizados! A ponte elétrica para a próxima ilhota foi ativada!', 4600);
        }
      }
    }

    // Farol Principal aceso -> libera voo livre na Ilha Tempestuosa!
    if (lighthousePowered && !this.stormLighthouseLit) {
      this.stormLighthouseLit = true;
      if (!silent) {
        soundFX.playPop(1.55);
        this.showToast('Farol Principal da Ilha Tempestuosa aceso! A tempestade acalmou e o voo com dragão foi liberado na ilha!', 5500);
      }
    }
  }

  renderNearbyMechanismPrompt(ctx) {
    if (!this.tileMap || !this.player || this.mode !== 'play') return;
    const ts = this.tileMap.tileSize || 64;
    const px = this.player.x + 32;
    const py = this.player.y + 40;

    // Prompt flutuante Animal Island UI quando o jogador voa sobre a Arena de Kreka
    if (!this.krekaActive && !this.indoorSceneManager?.isInIndoorScene?.() && ringDistance(px, py, ts) <= 1.05) {
      this._lastMechanismPromptBest = null;
      const sm = this.storyManager;
      const isMobile = Boolean(this.mobileEnv?.isMobile);
      const label = !sm?.astraAwakened
        ? 'Desperte Astra no Altar da Lua'
        : sm?.krekaDefeated
          ? (isMobile ? 'Toque para revanche com Kreka' : 'Revanche com Kreka (R ou Clique)')
          : (isMobile ? 'Toque para enfrentar Kreka' : 'Enfrentar Kreka (R ou Clique)');
      const bob = Math.sin(performance.now() * 0.006) * 3.5;
      const bx = px;
      const by = this.player.y - 26 + bob;
      ctx.save();
      ctx.font = '900 14px Nunito, Outfit, sans-serif';
      const padX = 16;
      const bw = Math.max(180, ctx.measureText(label).width + padX * 2);
      const bh = 34;
      const bg = !sm?.astraAwakened ? '#f7f3df' : (sm?.krekaDefeated ? '#e6f9f6' : '#fef9c3');
      const borderCol = !sm?.astraAwakened ? '#7a583e' : (sm?.krekaDefeated ? '#0f8e83' : '#d97706');
      ctx.fillStyle = '#5c3c26';
      ctx.beginPath();
      ctx.roundRect(bx - bw / 2, by - bh / 2 + 4, bw, bh, 50);
      ctx.fill();
      ctx.fillStyle = bg;
      ctx.strokeStyle = borderCol;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(bx - bw / 2, by - bh / 2, bw, bh, 50);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#794f27';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, bx, by + 1);
      ctx.restore();
      return;
    }
    const ptx = Math.floor(px / ts);
    const pty = Math.floor(py / ts);
    const maxDist = 44;

    let best = null;
    const seenRoots = new Set();

    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const tx = ptx + dx;
        const ty = pty + dy;
        const cell = this.tileMap.getTile('solid', tx, ty);
        if (!cell || !cell.tileId || this.isTileUnderConstruction('solid', tx, ty, cell)) continue;
        const rootX = Number.isFinite(cell.rootX) && cell.isRoot !== 0 ? cell.rootX : tx;
        const rootY = Number.isFinite(cell.rootY) && cell.isRoot !== 0 ? cell.rootY : ty;
        const rk = `${rootX},${rootY}`;
        if (seenRoots.has(rk)) continue;
        seenRoots.add(rk);

        const root = this.tileMap.getTile('solid', rootX, rootY) || cell;
        const tid = String(root.tileId || '');
        const tidLower = tid.toLowerCase();

        let isInteractive = false;
        let w = 1, h = 1;
        if (tid === PRINTER_ASSET_ID) { isInteractive = true; }
        else if (tid === 'struct_lunar_altar') { isInteractive = true; w = 3; h = 3; }
        else if (tid === 'struct_thunder_pillar' && (root.beamDir || root.beamDirs)) { isInteractive = true; w = 1; h = 2; }
        else if (tid === 'struct_storm_power_source') { isInteractive = true; }
        else if (tid === 'struct_volcanic_push_boulder' || tid === 'struct_volcanic_reset_totem') { isInteractive = true; }
        else if (tid === 'prop_mailbox_wood' || tid === 'sign' || tid === 'prop_lua_trail_sign' || tid === 'prop_volcanic_sign' || tid === 'prop_glacial_sign') { isInteractive = true; }
        else if (tid === 'struct_magma_brazier' && root.puzzleGroup && !root.lit) { isInteractive = true; }
        else if (tid === 'struct_eternal_ice_wall') { isInteractive = true; }
        else if ((tid === 'struct_treasure_chest_rare' || tid === 'chest') && !root.opened) { isInteractive = true; }
        else if (tid === 'struct_cave_glacial' || tid === 'struct_cave_volcanic' || tid === 'struct_cave_storm') { isInteractive = true; w = 2; h = 2; }
        else if (!this.player.restPose && (tidLower.includes('bench') || tidLower.includes('sofa') || tidLower.includes('chair') || tidLower.includes('banco') || tidLower.includes('bed') || tidLower.includes('cama') || tidLower.includes('well'))) {
          isInteractive = true;
          const meta = this.assetLoader?.getTileMetadata?.(root.tileId);
          const rot = root.rotation || 0;
          const isRot90 = (rot === 90 || rot === 270);
          w = (isRot90 ? meta?.gridH : meta?.gridW) || (tidLower.includes('bench') || tidLower.includes('sofa') ? 2 : 1);
          h = (isRot90 ? meta?.gridW : meta?.gridH) || (tidLower.includes('bed') || tidLower.includes('cama') ? 2 : 1);
        }

        if (!isInteractive) continue;

        const minX = rootX * ts;
        const maxX = (rootX + w) * ts;
        const minY = rootY * ts;
        const maxY = (rootY + h) * ts;
        const nearX = Math.max(minX, Math.min(px, maxX));
        const nearY = Math.max(minY, Math.min(py, maxY));
        const dist = Math.hypot(px - nearX, py - nearY);

        if (dist <= maxDist && (!best || dist < best.dist)) {
          best = {
            dist,
            cx: minX + (w * ts) / 2,
            topY: minY - 6,
            targetKey: rk
          };
        }
      }
    }

    this._lastMechanismPromptBest = best;

    // No mobile a tecla [E] não é desenhada: o botão flutuante "Interagir"
    // do MobileTouchControls usa este mesmo alvo calculado acima.
    if (this.mobileEnv?.isMobile) return;

    const nowMs = performance.now();
    const pressFx = this._mechanismKeyPressFx;
    const isPressAnimating = Boolean(pressFx && (nowMs - pressFx.startedAt) < pressFx.duration);
    const isSuppressedForBest = Boolean(
      best && pressFx && pressFx.targetKey === best.targetKey && (nowMs - pressFx.startedAt) < (pressFx.duration + 450)
    );

    if (!isPressAnimating && (!best || isSuppressedForBest)) return;

    const targetPos = isPressAnimating ? pressFx : best;
    let pressOffset = 0;
    let baseDepth = 4;
    let alpha = 1;
    let scale = 1;
    let faceFill = '#fdfbf7';

    if (isPressAnimating) {
      const progress = Math.min(1, (nowMs - pressFx.startedAt) / pressFx.duration);
      if (progress < 0.45) {
        const p = progress / 0.45;
        pressOffset = 3.5 * p;
        baseDepth = 4 - 3.5 * p;
        scale = 1 - 0.08 * p;
        faceFill = '#e6f9f6';
      } else {
        const p = (progress - 0.45) / 0.55;
        pressOffset = 3.5;
        baseDepth = 0.5;
        scale = 0.92 - 0.12 * p;
        alpha = Math.max(0, 1 - p);
        faceFill = '#e6f9f6';
      }
    }

    const bob = isPressAnimating ? 0 : Math.sin(nowMs * 0.006) * 3;
    const bx = targetPos.cx;
    const by = targetPos.topY - 16 + bob;
    const keySize = 28;
    const radius = 6;
    const half = keySize / 2;

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(bx, by);
    ctx.scale(scale, scale);

    // Sombra suave sob a tecla
    ctx.fillStyle = 'rgba(92, 60, 38, 0.24)';
    ctx.beginPath();
    ctx.roundRect(-half, -half + pressOffset + baseDepth + 1.5, keySize, keySize, radius);
    ctx.fill();

    // Base 3D sólida de tecla quadrada
    ctx.fillStyle = '#5c3c26';
    ctx.beginPath();
    ctx.roundRect(-half, -half + pressOffset + baseDepth, keySize, keySize, radius);
    ctx.fill();

    // Face quadrada de tecla de teclado
    ctx.fillStyle = faceFill;
    ctx.strokeStyle = '#7a583e';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.roundRect(-half, -half + pressOffset, keySize, keySize, radius);
    ctx.fill();
    ctx.stroke();

    // Realce interno superior de keycap
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(-half + 2.5, -half + pressOffset + 2, keySize - 5, keySize - 5, Math.max(2, radius - 2));
    ctx.stroke();

    // Letra "E" centralizada
    ctx.fillStyle = '#794f27';
    ctx.font = '900 14.5px "JetBrains Mono", "Nunito", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('E', 0, pressOffset + 0.5);
    ctx.restore();
  }

  getCurrentPlayerObjective() {
    const objective = this.getCampaignObjective();
    const story = this.storyManager;
    if (!story?.storyHero || story.krekaDefeated) return objective;
    const sibling = siblingOf(story.storyHero);
    return {
      ...objective,
      storyObjective: `Encontrar ${sibling.name}`,
      description: `${objective.description} Continue a busca por ${sibling.article}, ${sibling.name}.`
    };
  }

  getCampaignObjective() {
    const sm = this.storyManager;
    const collected = sm?.collectedCrystals?.size || 0;
    const inserted = sm?.insertedCrystals?.size || 0;

    // Propósito pendente manda no objetivo: a próxima missão só libera depois.
    const pending = this.pendingPurposeEntries()[0];
    if (pending) {
      const ctx = this.purposeContext(pending.lesson?.npcId || null);
      let rect = purposeZoneCenter(pending.purpose, ctx);
      if (!rect && pending.purpose.action === 'moradia') {
        rect = { tx: HOUSING_PLOT.tx, ty: HOUSING_PLOT.ty, w: HOUSING_PLOT.w, h: HOUSING_PLOT.h };
      }
      if (!rect && pending.purpose.action === 'altar' && ctx.altarTile) {
        rect = { tx: ctx.altarTile.tx - 1, ty: ctx.altarTile.ty - 1, w: 3, h: 3 };
      }
      const indoorZone = pending.purpose.zone === 'moradia' || pending.purpose.zone === 'iglu';
      return {
        badge: 'Missão — Propósito do objeto',
        title: pending.purpose.objective,
        description: `${pending.purpose.objective}. A missão só conclui e a próxima só libera depois disso.`,
        hint: 'Siga a seta guia e a zona destacada no chão.',
        progress: inserted,
        targetType: 'purpose',
        targetId: pending.assetId,
        targetName: pending.purpose.objective,
        targetIsland: 'ilha_lua',
        targetTx: rect ? rect.tx + rect.w / 2 : null,
        targetTy: rect ? rect.ty + rect.h / 2 : null,
        targetIndoor: indoorZone && ctx.isIndoor
      };
    }

    if (sm?.astraTrialPending && !sm?.astraAwakened) {
      return {
        badge: 'Ato 5 — Teste de Astra',
        title: 'Vencer o Teste da Guardiã Astra',
        description: 'Astra foi libertada e aguarda você no local onde ficava o Altar da Lua para testar sua força antes da batalha contra Kreka!',
        hint: 'Suba até o topo norte da Ilha Lua e converse com Astra (E ou clique) para iniciar a batalha.',
        progress: 4,
        targetType: 'astra_trial', targetId: 'dragon_mythic_lua', targetName: 'Astra', targetIsland: 'ilha_lua'
      };
    }

    if (sm?.astraAwakened && !sm.krekaDefeated) {
      return {
        badge: 'Ato 5 — Batalha final', title: 'Enfrente Kreka com Astra',
        description: 'Voe para o norte da Ilha Lua, além do altar, até os oito pilares. Derrote os oito tentáculos para expor a cabeça de Kreka.',
        hint: 'Dentro do octógono, pressione R ou clique na arena. Desvie dos projéteis e ataque quando a runa brilhar.', progress: 4,
        targetType: 'arena', targetId: 'kreka', targetName: 'Arena de Kreka', targetIsland: 'ilha_lua',
        stampImg: 'assets/Dragon/stamps/kreka_kraken.svg'
      };
    }

    if (sm?.krekaDefeated && sm.siblingLetterReceived && !sm.siblingLetterRead) {
      return {
        badge: 'Uma nova notícia', title: 'Leia a carta na sua caixa de correio',
        description: 'Uma carta inesperada chegou à sua casa. Confira a correspondência.',
        hint: 'Aproxime-se da caixa de correio e interaja com ela.', progress: 4,
        targetType: 'mailbox', targetId: 'prop_mailbox_wood', targetName: 'Caixa de Correio',
        targetIsland: 'ilha_lua', stampImg: 'assets/ilha-lua/icones/prop_mailbox_wood.svg'
      };
    }

    if (sm?.astraAwakened) {
      return {
        badge: 'Campanha Concluída',
        title: 'Guardião da Lua Plena',
        description: 'Você despertou Astra e restaurou a harmonia das 4 ilhas! Continue explorando, decorando sua casa, evoluindo seus dragões e completando side quests dos heróis.',
        hint: 'Visite o Empório do Cromos ou interaja com sua Impressora 3D para criar novos móveis e praças na Ilha Lua.',
        progress: 4
      };
    }

    if (sm?.canTriggerTakunaClimax?.()) {
      return {
        badge: 'Ato 5 — Clímax Final',
        title: 'Despertar Astra no Altar da Lua',
        description: 'Os 4 Cristais de Código já estão encaixados e brilhando no Altar da Lua! Interaja com o Altar no topo norte da Ilha Lua e conclua o Script Mestre da Lua Plena.',
        hint: 'Siga para o norte da Ilha Lua passando pelo Arco Floral até o Altar da Lua.',
        progress: 4,
        targetType: 'altar', targetId: 'struct_lunar_altar', targetName: 'Altar da Lua', targetIsland: 'ilha_lua'
      };
    }

    const readyToInsert = ['crystal_code_harmony', 'crystal_code_ice', 'crystal_code_magma', 'crystal_code_thunder']
      .filter(id => sm?.hasCrystal?.(id) && !sm?.hasInsertedCrystal?.(id));
    if (readyToInsert.length > 0 && collected === 4) {
      return {
        badge: 'Ato 5 — Altar da Lua',
        title: 'Encaixar os Cristais no Altar',
        description: `Você já conquistou todos os 4 Cristais! Vá até o Altar da Lua no norte da Ilha Lua e encaixe os ${readyToInsert.length} cristal(is) restantes nos pedestais.`,
        hint: 'Interaja com o Altar da Lua (E ou clique) para encaixar cada cristal.',
        progress: inserted,
        targetType: 'altar',
        targetId: 'struct_lunar_altar',
        targetName: 'Altar da Lua',
        targetIsland: 'ilha_lua',
        stampImg: 'assets/ilha-lua/cenario/struct_lunar_altar.svg'
      };
    }

    // Ato 1A (Introdução na Ilha Lua): Bambu 1-2 -> Mestre Casco 1 (libera 1º Dragão: Sylva)
    const bs = this.blocklySystem;
    const completed = bs?.completedLessons || new Set();
    const act1Check = sm?.isAct1Ready?.(bs, this.dragonManager) || { ready: true };

    if (!act1Check.ready) {
      if (!completed.has('bambu_01_chair') || !completed.has('bambu_02_table')) {
        return {
          badge: 'Ato 1 — Ilha Lua',
          title: 'Falar com Bambu, o Engenheiro',
          description: 'Complete as 2 primeiras lições com Bambu na praça da Ilha Lua para desbloquear sua Mochila, Impressora 3D e Moedas da Ilha.',
          hint: 'Siga a seta guia até Bambu, o Engenheiro, na Ilha Lua.',
          progress: inserted,
          targetType: 'npc',
          targetId: 'npc_monkey_builder',
          targetName: 'Bambu, o Engenheiro',
          targetIsland: 'ilha_lua',
          stampImg: 'assets/characters/stamps/npc_monkey_builder.svg'
        };
      }
      if (!completed.has('casco_01_incubator')) {
        return {
          badge: 'Ato 1 — Ilha Lua',
          title: 'Despertar seu 1º Dragão com Mestre Casco',
          description: 'Visite Mestre Casco no Santuário da Ilha Lua para construir o Ninho Incubador e despertar seu primeiro dragão companheiro: Sylva, a Guardiã da Floresta!',
          hint: 'Siga a seta guia até Mestre Casco ao norte da vila.',
          progress: inserted,
          targetType: 'npc',
          targetId: 'npc_turtle_elder',
          targetName: 'Mestre Casco',
          targetIsland: 'ilha_lua',
          stampImg: 'assets/characters/stamps/npc_turtle_elder.svg'
        };
      }
      if (!completed.has('flora_01_energy_berry')) {
        return {
          badge: 'Ato 1 — Preparo da Expedição',
          title: 'Aprender com Flora dos Brotos',
          description: 'Converse com Flora dos Brotos perto da horta para desbloquear a Fruta Energética e aprender a cuidar da energia dos seus dragões.',
          hint: 'Siga a seta guia até Flora dos Brotos na Ilha Lua.',
          progress: inserted,
          targetType: 'npc',
          targetId: 'npc_rabbit_farmer',
          targetName: 'Flora dos Brotos',
          targetIsland: 'ilha_lua',
          stampImg: 'assets/characters/stamps/npc_rabbit_farmer.svg'
        };
      }
      if (!completed.has('cromos_01_dirt_track')) {
        return {
          badge: 'Ato 1 — Preparo da Expedição',
          title: 'Inaugurar a Loja com Cromos',
          description: 'Converse com Cromos, o Tecelão de Cores, para inaugurar o Empório da Ilha antes de preparar a travessia com o Baleio!',
          hint: 'Siga a seta guia até Cromos na Ilha Lua.',
          progress: inserted,
          targetType: 'npc',
          targetId: 'npc_chameleon_magician',
          targetName: 'Cromos',
          targetIsland: 'ilha_lua',
          stampImg: 'assets/characters/stamps/npc_chameleon_magician.svg'
        };
      }
      if (!completed.has(LUA_PIER_LESSON_ID)) {
        return {
          badge: 'Ato 1 — Preparo da Expedição', title: 'Construir o Cais com Barnabé',
          description: 'Complete as lições de Barnabé até construir o cais de madeira da Ilha Lua e liberar a travessia com o Baleio.',
          hint: 'Siga a seta guia até Barnabé no cais.', progress: inserted,
          targetType: 'npc', targetId: 'npc_alligator_ferryman', targetName: 'Barnabé', targetIsland: 'ilha_lua',
          stampImg: 'assets/characters/stamps/npc_alligator_ferryman.svg'
        };
      }
    }

    // Ato 2 — Ilha Glacial: Mestre Pingo -> Boss Glacius (Cristal de Gelo)
    if (!sm?.hasCrystal?.('crystal_code_ice')) {
      const pingoProg = bs?.getNpcProgress?.('npc_penguin_angler');
      if (pingoProg && !pingoProg.isFinished) {
        return {
          badge: 'Ato 2 — Ilha Glacial',
          title: 'Treinar com Pingo dos Icebergs',
          description: 'Viaje com o Baleio pelo cais do Barnabé rumo à Ilha Glacial (30 moedas) e procure Pingo dos Icebergs para dominar os códigos glaciais antes de enfrentar Glacius!',
          hint: 'Fale com Barnabé no cais leste para viajar com o Baleio (30 moedas) e siga a seta até Pingo.',
          progress: inserted,
          targetType: 'npc',
          targetId: 'npc_penguin_angler',
          targetName: 'Pingo dos Icebergs',
          targetIsland: 'ilha_glacial',
          stampImg: 'assets/characters/stamps/npc_penguin_angler.svg'
        };
      }
      return {
        badge: 'Ato 2 — Ilha Glacial',
        title: 'Restaurar o Cristal de Gelo',
        description: 'Atravesse as pistas de gelo deslizante da Ilha Glacial, explore a Caverna Glacial e enfrente Glacius para recuperar o Cristal de Gelo.',
        hint: 'Enfrente Glacius no sul da Ilha Glacial para restaurar o Cristal de Gelo.',
        progress: inserted,
        targetType: 'dragon',
        targetId: 'dragon_water_frost',
        targetName: 'Glacius',
        targetIsland: 'ilha_glacial',
        stampImg: 'assets/Dragon/stamps/dragon_water_frost.svg'
      };
    }

    // Ato 3 — Ilha Vulcânica: Mestres Brutus & Dr. Arquimedes -> Boss Ignis (Cristal de Magma)
    if (!sm?.hasCrystal?.('crystal_code_magma')) {
      const brutusProg = bs?.getNpcProgress?.('npc_bull_blacksmith');
      if (brutusProg && !brutusProg.isFinished) {
        return {
          badge: 'Ato 3 — Ilha Vulcânica',
          title: 'Forjar com Brutus da Bigorna',
          description: 'Embarque com Barnabé para a Ilha Vulcânica (50 moedas) e procure Brutus da Bigorna para forjar equipamentos de ferro e fogo!',
          hint: 'Viaje com o Baleio pelo cais do Barnabé (50 moedas) e siga a seta até Brutus da Bigorna.',
          progress: inserted,
          targetType: 'npc',
          targetId: 'npc_bull_blacksmith',
          targetName: 'Brutus da Bigorna',
          targetIsland: 'ilha_vulcanica',
          stampImg: 'assets/characters/stamps/npc_bull_blacksmith.svg'
        };
      }
      const arquiProg = bs?.getNpcProgress?.('npc_owl_professor');
      if (arquiProg && !arquiProg.isFinished) {
        return {
          badge: 'Ato 3 — Ilha Vulcânica',
          title: 'Estudar com Dr. Arquimedes',
          description: 'Converse com Dr. Arquimedes na Ilha Vulcânica para dominar o Grimório Lua, fogueiras e comportas de magma antes de encarar Ignis.',
          hint: 'Siga a seta guia até Dr. Arquimedes na Ilha Vulcânica.',
          progress: inserted,
          targetType: 'npc',
          targetId: 'npc_owl_professor',
          targetName: 'Dr. Arquimedes',
          targetIsland: 'ilha_vulcanica',
          stampImg: 'assets/characters/stamps/npc_owl_professor.svg'
        };
      }
      return {
        badge: 'Ato 3 — Ilha Vulcânica',
        title: 'Restaurar o Cristal de Magma',
        description: 'Empurre as rochas sobre a lava na Ilha Vulcânica, explore a Caverna Vulcânica e enfrente Ignis na Caldeira Norte pelo Cristal de Magma.',
        hint: 'Enfrente Ignis na Caldeira Norte da Ilha Vulcânica.',
        progress: inserted,
        targetType: 'dragon',
        targetId: 'dragon_land_magma',
        targetName: 'Ignis',
        targetIsland: 'ilha_vulcanica',
        stampImg: 'assets/Dragon/stamps/dragon_land_magma.svg'
      };
    }

    // Ato 4 — Ilha Tempestuosa: Mestre Kai -> Boss Volt (Cristal do Trovão)
    if (!sm?.hasCrystal?.('crystal_code_thunder')) {
      const kaiProg = bs?.getNpcProgress?.('npc_shark_surfer');
      if (kaiProg && !kaiProg.isFinished) {
        return {
          badge: 'Ato 4 — Ilha Tempestuosa',
          title: 'Construir com Kai, o Tubarão',
          description: 'Embarque com Barnabé para a Ilha Tempestuosa (75 moedas) e procure Kai para dominar postes, escadas e rampas antes de desafiar Volt!',
          hint: 'Viaje com o Baleio pelo cais do Barnabé (75 moedas) e siga a seta até Kai.',
          progress: inserted,
          targetType: 'npc',
          targetId: 'npc_shark_surfer',
          targetName: 'Kai, o Tubarão',
          targetIsland: 'ilha_tempestade',
          stampImg: 'assets/characters/stamps/npc_shark_surfer.svg'
        };
      }
      return {
        badge: 'Ato 4 — Ilha Tempestuosa',
        title: 'Restaurar o Cristal do Trovão',
        description: 'Gire os Pilares Condutivos na Ilha Tempestuosa para energizar os geradores e acender o Farol Principal, acesse a Caverna da Tempestade e enfrente Volt pelo Cristal do Trovão.',
        hint: 'Enfrente Volt no topo da Ilha Tempestuosa.',
        progress: inserted,
        targetType: 'dragon',
        targetId: 'dragon_fly_storm',
        targetName: 'Volt',
        targetIsland: 'ilha_tempestade',
        stampImg: 'assets/Dragon/stamps/dragon_fly_storm.svg'
      };
    }
    if (!sm?.hasCrystal?.('crystal_code_harmony')) {
      return {
        badge: 'Ato 5 — Ilha Lua',
        title: 'Enfrentar Terran pelo Cristal da Harmonia',
        description: 'Com os três cristais elementais em mãos, o guardião Terran finalmente despertou na Ilha Lua! Prepare seu dragão companheiro, derrote Terran em batalha para conquistar o Cristal da Harmonia e depois leve-o ao topo do Monte Lunar.',
        hint: 'Depois de conquistar o Cristal, leve-o ao Altar da Lua no norte da ilha para encaixá-lo!',
        progress: inserted,
        targetType: 'dragon',
        targetId: 'dragon_land_boulder',
        targetName: 'Terran',
        targetIsland: 'ilha_lua',
        stampImg: 'assets/Dragon/stamps/dragon_land_boulder.svg'
      };
    }
    return {
      badge: 'Ato Final — Altar da Lua',
      title: 'Despertar Astra no Altar da Lua',
      description: 'Leve seus Cristais até o topo do Monte Lunar e encaixe-os no Santuário do Altar da Lua.',
      hint: 'Interaja com o Altar da Lua (E ou clique) para despertar Astra.',
      progress: inserted,
      targetType: 'altar',
      targetId: 'struct_lunar_altar',
      targetName: 'Altar da Lua',
      targetIsland: 'ilha_lua',
      stampImg: 'assets/ilha-lua/cenario/struct_lunar_altar.svg'
    };
  }

  resolveCurrentAreaName() {
    if (!this.player || !this.tileMap) return null;
    if (this.indoorSceneManager?.isInIndoorScene?.()) {
      const meta = this.indoorSceneManager.activeSceneMeta;
      if (meta?.id === 'house') {
        const rawName = (this.getLocalPlayerName?.() || this.player?.customAvatarConfig?.name || this.firebaseClient?.currentProfile?.customAvatar?.name || this.firebaseClient?.currentProfile?.nickname || '').trim();
        return rawName ? `Casa de ${rawName}` : 'Casa do Jogador';
      }
      return meta?.name || 'Interior';
    }
    const ts = this.tileMap.tileSize || 64;
    const wx = this.player.x + 32;
    const wy = this.player.y + 32;
    if (ringDistance(wx, wy, ts) <= 1) return 'Arena de Kreka';
    if (typeof this.tileMap.isWaterAt === 'function' && this.tileMap.isWaterAt(wx, wy, this.assetLoader)) {
      return null; // Em mar aberto não dispara banner de área
    }
    const tx = Math.floor(wx / ts);
    const ty = Math.floor(wy / ts);

    if (tx <= -24) {
      return ty <= -12 ? 'Caldeira de Ignis' : 'Ilha Vulcânica';
    }
    if (ty >= 42) {
      return ty >= 92 ? 'Santuário de Glacius' : 'Ilha Glacial';
    }
    if (tx >= 85) {
      return (tx >= 136 && ty <= -6) ? 'Farol da Tempestade' : 'Ilha Tempestuosa';
    }
    if (tx >= 32 && tx <= 48 && ty <= -40) return 'Altar da Lua';
    if (tx >= 32 && tx <= 48 && ty <= -19) return 'Montanha da Lua';
    if (tx >= 44 && tx <= 62 && ty >= -10 && ty <= 10) return 'Cais do Barnabé';
    if (tx >= 18 && tx <= 38 && ty >= -10 && ty <= 14) return 'Praça da Ilha Lua';
    return 'Ilha Lua';
  }

  showZeldaAreaTitle(areaName) {
    if (!areaName || typeof document === 'undefined') return;
    let el = document.getElementById('zelda-area-banner');
    if (!el) {
      el = document.createElement('div');
      el.id = 'zelda-area-banner';
      el.style.cssText = [
        'position:fixed',
        'top:22%',
        'left:50%',
        'transform:translate(-50%, 10px)',
        'z-index:8500',
        'pointer-events:none',
        'user-select:none',
        'font-family:Nunito,Outfit,sans-serif',
        'font-weight:900',
        'font-size:clamp(2rem, 4.4vw, 3.15rem)',
        'letter-spacing:0.03em',
        'color:#ffffff',
        'text-align:center',
        'text-shadow:0 4px 18px rgba(0,0,0,0.78), 0 2px 4px rgba(0,0,0,0.9)',
        'opacity:0',
        'transition:opacity 0.55s ease, transform 0.55s ease'
      ].join(';');
      document.body.appendChild(el);
    }

    if (this._areaBannerHideTimer) clearTimeout(this._areaBannerHideTimer);
    el.textContent = areaName;
    el.style.opacity = '0';
    el.style.transform = 'translate(-50%, 10px)';
    void el.offsetWidth;
    el.style.opacity = '1';
    el.style.transform = 'translate(-50%, 0px)';

    this._areaBannerHideTimer = setTimeout(() => {
      el.style.opacity = '0';
      el.style.transform = 'translate(-50%, -8px)';
    }, 2600);
  }

  updateAreaDiscoveryBanner() {
    if (this.mode !== 'play') return;
    const areaName = this.resolveCurrentAreaName();
    if (!areaName) return;
    if (areaName === this._lastDiscoveredArea) return;

    const now = performance.now();
    if (!this._areaCooldowns) this._areaCooldowns = new Map();
    const lastShown = this._areaCooldowns.get(areaName) || 0;
    this._lastDiscoveredArea = areaName;
    if (now - lastShown < 6000) return;

    this._areaCooldowns.set(areaName, now);
    this.showZeldaAreaTitle(areaName);
  }

  tryInteractWithFurnitureOrNature(rootX, rootY, cell) {
    if (!cell || !cell.tileId || !this.player || !this.tileMap) return false;
    if (!Number.isFinite(rootX) || !Number.isFinite(rootY)) return false;
    if (this.isTileUnderConstruction('solid', rootX, rootY, cell)) return false;
    const tid = String(cell.tileId).toLowerCase();
    const ts = this.tileMap.tileSize || 64;
    const now = Date.now();

    // 1. Sentar em bancos / sofás / cadeiras (centralizado e sempre renderizado NA FRENTE do móvel)
    if (tid.includes('bench') || tid.includes('sofa') || tid.includes('chair') || tid.includes('banco')) {
      if (this.player.isMounted) {
        this.showToast('Desmonte do dragão para sentar no banco!');
        return true;
      }
      if (!this.player.restPose) {
        this.player._restReturnPos = { x: this.player.x, y: this.player.y };
      }
      const meta = this.assetLoader?.getTileMetadata(cell.tileId);
      const rot = cell.rotation || 0;
      const isRot90 = (rot === 90 || rot === 270);
      const occW = (isRot90 ? meta?.gridH : meta?.gridW) || (tid.includes('bench') || tid.includes('sofa') ? 2 : 1);
      const occH = (isRot90 ? meta?.gridW : meta?.gridH) || 1;
      const centerX = rootX * ts + (occW * ts) * 0.5;
      const bottomY = (rootY + occH) * ts;

      this.player.x = centerX - 32;
      this.player.y = bottomY - 64 - 10;
      this.player.direction = 'south';
      this.player.restPose = 'sitting';
      this.player.restOrientation = 'vertical';
      this.player.restSortBaseY = bottomY + 18;
      this.player.resetKeys?.();
      soundFX.playPop(1.05);
      this.showToast('Você sentou para descansar! Mova-se (WASD) para levantar.', 3000);
      return true;
    }

    // 2. Deitar em camas (vertical em camas verticais, horizontal só se rotacionada, e sempre NA FRENTE da cama!)
    if (tid.includes('bed') || tid.includes('cama')) {
      if (this.player.isMounted) {
        this.showToast('Desmonte do dragão para deitar na cama!');
        return true;
      }
      if (!this.player.restPose) {
        this.player._restReturnPos = { x: this.player.x, y: this.player.y };
      }
      const meta = this.assetLoader?.getTileMetadata(cell.tileId);
      const rot = cell.rotation || 0;
      const isRot90 = (rot === 90 || rot === 270);
      const baseW = meta?.gridW || (tid.includes('canopy') ? 2 : 1);
      const baseH = meta?.gridH || 2;
      const occW = isRot90 ? baseH : baseW;
      const occH = isRot90 ? baseW : baseH;
      const isHorizontalBed = isRot90 || (occW > occH);
      const centerX = rootX * ts + (occW * ts) * 0.5;
      const centerY = rootY * ts + (occH * ts) * 0.5;
      const bottomY = (rootY + occH) * ts;

      this.player.x = centerX - 32;
      this.player.y = isHorizontalBed ? (centerY - 34) : (centerY - 26);
      this.player.direction = 'south';
      this.player.restPose = 'lying';
      this.player.restOrientation = isHorizontalBed ? 'horizontal' : 'vertical';
      this.player.restSortBaseY = bottomY + 24;
      this.player.resetKeys?.();
      const party = this.dragonManager?.getParty?.() || [];
      for (const d of party) {
        d.hp = d.maxHp || 100;
        d.energy = d.maxEnergy || 100;
      }
      this.updateDragonQuickHUD?.();
      soundFX.playPop(1.2);
      this.showToast('Você deitou na cama! Seus dragões recuperaram toda a energia. Mova-se (WASD) para levantar.', 3800);
      return true;
    }

    // 3. Interagir com Poços para pegar peixes (limite de 3 peixes por poço, respawn de 5 min)
    if (tid.includes('well') || tid === 'struct_water_well') {
      if (!this._wellFishState) this._wellFishState = new Map();
      const wellKey = `${rootX},${rootY}`;
      const WELL_LIMIT = 3;
      const WELL_RESPAWN_MS = 5 * 60 * 1000;
      let state = this._wellFishState.get(wellKey);
      if (!state || now >= state.resetAt) {
        state = { remaining: WELL_LIMIT, resetAt: now + WELL_RESPAWN_MS };
        this._wellFishState.set(wellKey, state);
      }
      if (state.remaining <= 0) {
        const minsLeft = Math.max(1, Math.ceil((state.resetAt - now) / 60000));
        soundFX.playErrorBuzz?.();
        this.showToast(`Este poço está sem peixes no momento! Novos peixes em ~${minsLeft} min.`, 3200);
        return true;
      }
      state.remaining -= 1;
      soundFX.playPop(1.3);
      if (typeof this.grantReward === 'function') {
        this.grantReward({
          items: [{
            id: 'sea_bass',
            count: 1,
            name: 'Robalo da Ilha',
            category: 'nature',
            iconKey: 'fish',
            desc: 'Peixe fresco pescado no poço da vila.'
          }],
          originWorldPos: { x: rootX * ts + 32, y: rootY * ts + 16 }
        });
      } else {
        this.inventorySystem?.addItem('sea_bass', 1, {
          name: 'Robalo da Ilha',
          category: 'nature',
          iconKey: 'fish',
          desc: 'Peixe fresco pescado no poço da vila.'
        });
      }
      this.showToast(`Você pescou 1 Robalo da Ilha no poço! (${state.remaining}/${WELL_LIMIT} restantes)`, 3200);
      this.triggerAutoSave?.();
      return true;
    }

    // 4. Balançar árvores vivas (exceto mortas, queimadas ou em chamas) para cair frutas em bolhas rumo à mochila
    const isDeadOrBurningTree = (
      tid.includes('dead') || tid.includes('morta') || tid.includes('burned') || tid.includes('burnt') ||
      tid.includes('fire') || tid.includes('flame') || tid.includes('lava') || tid.includes('charred') ||
      tid.includes('volcanic') || tid.includes('stump') || tid.includes('toco')
    );
    const isLivingTree = !isDeadOrBurningTree && (
      tid.includes('tree') || tid.includes('pine') || tid.includes('palm') || tid.includes('oak') ||
      tid.includes('cherry') || tid.includes('arvore') || tid.includes('cypress') || tid.includes('maple') ||
      tid.includes('apple') || tid.includes('fruit') || tid.includes('willow') || tid.includes('birch') || tid.includes('cedar')
    );
    if (isLivingTree) {
      if (!this._treeFruitCooldowns) this._treeFruitCooldowns = new Map();
      const treeKey = `${rootX},${rootY}`;
      const TREE_COOLDOWN_MS = 3 * 60 * 1000;
      this.tileMap.triggerTreeShake(rootX, rootY, 550, cell.tileId);
      soundFX.playPop(1.1);
      const readyAt = this._treeFruitCooldowns.get(treeKey) || 0;
      if (now < readyAt) {
        const minsLeft = Math.max(1, Math.ceil((readyAt - now) / 60000));
        this.showToast(`A árvore balançou, mas ainda não há novas frutas (volte em ~${minsLeft} min).`, 2800);
        return true;
      }
      this._treeFruitCooldowns.set(treeKey, now + TREE_COOLDOWN_MS);
      const qty = Math.random() < 0.45 ? 2 : 1;
      if (typeof this.grantReward === 'function') {
        this.grantReward({
          items: [{
            id: 'item_energy_berry',
            count: qty,
            name: 'Fruta Energética',
            category: 'nature',
            iconKey: 'berry',
            desc: 'Fruta fresca que caiu ao balançar uma árvore.'
          }],
          originWorldPos: { x: rootX * ts + 32, y: rootY * ts + 16 }
        });
      } else {
        this.inventorySystem?.addItem('item_energy_berry', qty, {
          name: 'Fruta Energética',
          category: 'nature',
          iconKey: 'berry',
          desc: 'Fruta fresca que caiu ao balançar uma árvore.'
        });
      }
      this.showToast(`Você balançou a árvore e caíram +${qty} Fruta(s) Energética(s)!`, 3400);
      this.triggerAutoSave?.();
      return true;
    }

    return false;
  }

  openMailboxObjectiveModal() {
    const existing = document.getElementById('mailbox-objective-modal');
    if (existing) existing.remove();

    if (this.storyManager?.siblingLetterReceived) {
      this.openSiblingLetter();
      return;
    }
    const obj = this.getCurrentPlayerObjective();
    const playerName = this.getLocalPlayerName?.() || this.supabaseClient?.user?.nickname || 'Viajante';
    const stampLabel = obj.targetType === 'dragon' ? 'Derrotar' : (obj.targetType === 'npc' ? 'Procurar' : 'Visitar');
    const resolvedStampSrc = obj.stampImg || this.assetLoader?.getTileMetadata?.(obj.targetId)?.src || null;
    const isFaceCropNpc = obj.targetType === 'npc' && resolvedStampSrc && !resolvedStampSrc.includes('/stamps/');
    const stampImgStyle = isFaceCropNpc
      ? 'width:52px;height:52px;object-fit:cover;object-position:center 12%;transform:scale(2.1);transform-origin:center 20%;display:block;'
      : 'width:52px;height:52px;object-fit:contain;display:block;';
    const stampVisual = resolvedStampSrc
      ? `<div style="width:52px;height:52px;border-radius:50%;overflow:hidden;background:#f7f3df;border:2px solid #d8ccb6;display:flex;align-items:center;justify-content:center;"><img src="${resolvedStampSrc}" alt="${obj.targetName || ''}" style="${stampImgStyle}"/></div>`
      : `<div style="width:52px;height:52px;border-radius:50%;overflow:hidden;background:#f7f3df;border:2px solid #d8ccb6;display:flex;align-items:center;justify-content:center;"><svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="#7a583e" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4" fill="#fef3c7"/><path d="M5 20a7 7 0 0 1 14 0" fill="#e6f9f6"/></svg></div>`;

    const overlay = document.createElement('div');
    overlay.id = 'mailbox-objective-modal';
    overlay.style.cssText = 'position:fixed;inset:0;background:rgba(45,30,18,0.58);z-index:9998;display:flex;align-items:center;justify-content:center;padding:16px;';
    overlay.innerHTML = `
      <div style="position:relative;width:100%;max-width:500px;background:#fdfbf7;border:4px solid #7a583e;border-radius:22px;padding:0;overflow:hidden;box-shadow:0 12px 0 0 rgba(92,60,38,0.3);font-family:Nunito,Outfit,sans-serif;color:#794f27;">
        <!-- Faixa postal decorativa estilo carta Animal Island -->
        <div style="height:10px;background:repeating-linear-gradient(135deg,#19c8b9 0 16px,#fdfbf7 16px 24px,#ea580c 24px 40px,#fdfbf7 40px 48px);border-bottom:2px solid #c4b89e;"></div>
        <div style="padding:20px 26px 22px;background:#fdfbf7;">
          <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:14px;margin-bottom:10px;">
            <div style="padding-top:4px;">
              <div style="font-size:15px;font-weight:900;color:#794f27;">Para: ${playerName},</div>
            </div>
            <div style="display:flex;align-items:flex-start;gap:10px;flex-shrink:0;">
              <div style="position:relative;background:#fffaf0;border:2.5px dashed #b45309;border-radius:10px;padding:6px 8px 5px;display:flex;flex-direction:column;align-items:center;min-width:76px;box-shadow:0 3px 0 rgba(122,88,62,0.18);transform:rotate(2deg);">
                <span style="font-size:9px;font-weight:900;text-transform:uppercase;letter-spacing:0.06em;color:#b45309;">${stampLabel}</span>
                <div style="margin:2px 0;">${stampVisual}</div>
                <span style="font-size:10px;font-weight:900;color:#794f27;text-align:center;line-height:1.1;max-width:76px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${obj.targetName || 'Objetivo'}</span>
              </div>
              <button id="mailbox-close-btn" type="button" aria-label="Fechar" style="width:34px;height:34px;border-radius:50px;border:none;background:#ea580c;color:#fdfbf7;cursor:var(--animal-cursor-pointer,pointer);box-shadow:0 3px 0 #9a3412;display:flex;align-items:center;justify-content:center;">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
              </button>
            </div>
          </div>

          <!-- Corpo dissertativo corrido direto sobre papel pautado (sem containers internos) -->
          <div style="padding:2px 2px 10px;margin-bottom:16px;background:repeating-linear-gradient(180deg,transparent 0 29px,#dfd4be 29px 30px);line-height:30px;font-size:14.5px;font-weight:700;color:#725d42;">
            ${obj.description} Até o momento, você já encaixou ${obj.progress} de 4 Cristais no Santuário do Altar da Lua. Boa viagem e coragem nessa jornada!
            <div style="text-align:right;font-weight:900;color:#794f27;margin-top:0;">— Correio da Ilha Lua</div>
          </div>

          <button id="mailbox-ok-btn" style="width:100%;padding:11px 18px;border-radius:50px;border:none;background:#19c8b9;color:#fdfbf7;font-family:Nunito,sans-serif;font-weight:900;font-size:15px;cursor:var(--animal-cursor-pointer,pointer);box-shadow:0 4px 0 0 #0f8e83;">Guardar Carta</button>
        </div>
      </div>`;

    const close = () => { soundFX.playPop(0.95); overlay.remove(); };
    overlay.querySelector('#mailbox-close-btn')?.addEventListener('click', close);
    overlay.querySelector('#mailbox-ok-btn')?.addEventListener('click', close);
    overlay.addEventListener('click', (e) => { if (e.target === overlay) close(); });
    document.body.appendChild(overlay);
  }

  openSiblingLetter() {
    const story = this.storyManager;
    if (!story?.storyHero) return;
    const letter = siblingLetter(story.storyHero, this.getLocalPlayerName?.() || 'Viajante');
    this.player.isDialogueActive = true;
    this.player.resetKeys?.();
    this.mobileControls?.resetJoystick?.();
    const overlay = document.createElement('div');
    overlay.id = 'mailbox-objective-modal';
    overlay.className = 'sibling-letter-overlay';
    overlay.innerHTML = `
      <section class="sibling-letter" role="dialog" aria-modal="true" aria-labelledby="sibling-letter-title">
        <div class="sibling-letter-stripe"></div>
        <div class="sibling-letter-paper">
          <h2 id="sibling-letter-title">Carta de ${letter.from}</h2>
          <p class="sibling-letter-recipient"></p>
          <div class="sibling-letter-body"></div>
          <p class="sibling-letter-signature">Com carinho,<br>${letter.from}</p>
          <button type="button">Guardar Carta</button>
        </div>
      </section>`;
    overlay.querySelector('.sibling-letter-recipient').textContent = `Para: ${letter.to}`;
    const body = overlay.querySelector('.sibling-letter-body');
    for (const paragraph of letter.paragraphs) {
      const line = document.createElement('p');
      line.textContent = paragraph;
      body.append(line);
    }
    const close = () => {
      if (!story.siblingLetterRead) {
        story.siblingLetterRead = true;
        this.triggerAutoSave();
      }
      overlay.remove();
      this.player.isDialogueActive = false;
      soundFX.playPop(.95);
    };
    overlay.querySelector('button').addEventListener('click', close);
    overlay.addEventListener('keydown', event => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        close();
      }
    });
    document.body.append(overlay);
    overlay.querySelector('button').focus();
  }

  getHomeMailbox() {
    const solid = this.tileMap?.layers?.solid;
    const home = solid?.get('18,-7');
    if (home?.tileId === 'prop_mailbox_wood') return { tx: 18, ty: -7 };
    let nearest = null;
    let distance = Infinity;
    for (const [key, cell] of solid || []) {
      if (cell.tileId !== 'prop_mailbox_wood' || cell.isRoot === false) continue;
      const [tx, ty] = key.split(',').map(Number);
      const d = Math.hypot(tx - 18, ty + 7);
      if (d <= 8 && d < distance) {
        nearest = { tx, ty };
        distance = d;
      }
    }
    return nearest;
  }

  ensureHomeMailbox() {
    const mailbox = this.getHomeMailbox();
    if (mailbox) return mailbox;
    // A player may have removed the original mailbox while decorating.
    // Restore it close to the house using an empty tile and clear access.
    for (let radius = 0; radius <= 5; radius++) {
      for (let dx = -radius; dx <= radius; dx++) {
        for (let dy = -radius; dy <= radius; dy++) {
          const tx = 18 + dx;
          const ty = -7 + dy;
          if (!this.tileMap.getTile('ground', tx, ty) || this.tileMap.getTile('solid', tx, ty) ||
              this.tileMap.getTile('solid', tx, ty + 1)) continue;
          this.tileMap.setTile('solid', tx, ty, 'prop_mailbox_wood', true, tx, ty, 0, false, null, null, {
            inventoryItem: { id: 'prop_mailbox_wood', assetId: 'prop_mailbox_wood', name: 'Caixa de Correio da Vila' }
          });
          return { tx, ty };
        }
      }
    }
    return null;
  }

  drawSiblingLetterMarker() {
    const story = this.storyManager;
    if (!story?.siblingLetterReceived || story.siblingLetterRead) return;
    const mailbox = this.getHomeMailbox();
    if (!mailbox) return;
    const { tx, ty } = mailbox;
    const size = this.tileMap.tileSize;
    const position = this.camera.worldToScreen((tx + .5) * size, ty * size);
    const ctx = this.ctx;
    const y = position.y - 20 - Math.sin(performance.now() / 350) * 4;
    ctx.save();
    ctx.fillStyle = '#f5cf67';
    ctx.strokeStyle = '#794f27';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(position.x, y, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.font = '900 22px Nunito, sans-serif';
    ctx.fillStyle = '#794f27';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('!', position.x, y + 1);
    ctx.restore();
  }

  openSignpostModal(tx, ty, cell) {
    const existing = document.getElementById('signpost-modal');
    if (existing) existing.remove();

    const CANONICAL_SIGN_TEXTS = {
      '25,-2': 'Aqui: Praça Central da Ilha Lua • Leste: Cais do Barnabé (Viagens de Barco) • Nordeste: Montanha da Lua e Altar da Lua • Noroeste: Empório do Cromos • Sudoeste: Horta da Flora',
      '32,-18': 'Aqui: Base da Montanha da Lua • Nordeste: Escadas para o Topo e Altar da Lua • Sul: Praça Central e Cais do Barnabé • Sudoeste: Empório do Cromos',
      '48,59': 'Aqui: Vila dos Exploradores (Ilha Glacial) • Noroeste: Cais do Barnabé • Sudoeste: Pistas de Gelo Deslizante e Caverna Glacial • Sul: Muro de Gelo Eterno e Santuário de Glacius',
      '13,89': 'Norte: Pistas de Gelo Deslizante • Nordeste: Vila dos Exploradores e Cais do Barnabé • Sudeste: Muro de Gelo Eterno e Santuário de Glacius',
      '-45,0': 'Aqui: Acampamento Vulcânico • Leste: Cais do Barnabé • Oeste: Planície de Magma (Empurre as rochas na lava!) • Noroeste: Caldeira de Ignis',
      '-63,-2': 'Aqui: Planície de Magma • Norte: Caldeira de Ignis e Dragões de Magma • Leste: Acampamento e Cais do Barnabé • Oeste: Rio de Lava e Escadas Vulcânicas',
      '105,0': 'Aqui: Acampamento da Tempestade • Oeste: Cais do Barnabé • Nordeste: Farol Principal da Tempestade • Leste: Ilhotas Elétricas e Geradores'
    };

    let message = CANONICAL_SIGN_TEXTS[`${tx},${ty}`] || cell?.signText;
    if (!message) {
      if (tx <= -24) {
        message = ty < -10
          ? 'Norte: Caldeira de Ignis • Leste: Acampamento e Cais do Barnabé • Sul: Planície de Magma'
          : 'Leste: Acampamento e Cais do Barnabé • Oeste: Planície de Magma e Rio de Lava • Noroeste: Caldeira de Ignis';
      } else if (ty >= 42) {
        message = 'Norte: Vila dos Exploradores e Cais do Barnabé • Sul: Muro de Gelo Eterno e Santuário de Glacius';
      } else if (tx >= 85) {
        message = 'Oeste: Cais do Barnabé • Nordeste: Farol Principal • Leste: Ilhotas Elétricas e Geradores';
      } else {
        message = 'Nordeste: Montanha da Lua e Altar da Lua • Leste: Cais do Barnabé • Noroeste: Empório do Cromos • Sudoeste: Horta da Flora';
      }
    }

    const dirMeta = (rawLabel) => {
      const l = rawLabel.trim().toLowerCase();
      if (l.startsWith('aqui')) return { code: 'AQUI', rot: null, isHere: true };
      if (l.startsWith('nordeste')) return { code: 'NE', rot: 45 };
      if (l.startsWith('noroeste')) return { code: 'NO', rot: -45 };
      if (l.startsWith('sudeste')) return { code: 'SE', rot: 135 };
      if (l.startsWith('sudoeste')) return { code: 'SO', rot: -135 };
      if (l.startsWith('norte') || l === 'n') return { code: 'N', rot: 0 };
      if (l.startsWith('sul') || l === 's') return { code: 'S', rot: 180 };
      if (l.startsWith('leste') || l === 'l') return { code: 'L', rot: 90 };
      if (l.startsWith('oeste') || l === 'o') return { code: 'O', rot: -90 };
      return { code: 'C', rot: null };
    };

    const rowsHtml = message.split(/\s*[•|\n]\s*/).filter(Boolean).map((entry) => {
      const colonIdx = entry.indexOf(':');
      const rawDir = colonIdx >= 0 ? entry.slice(0, colonIdx).trim() : 'Aqui';
      const dest = colonIdx >= 0 ? entry.slice(colonIdx + 1).trim() : entry.trim();
      const dm = dirMeta(rawDir);
      const arrowSvg = dm.isHere
        ? `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>`
        : (dm.rot !== null
          ? `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" style="transform:rotate(${dm.rot}deg);"><line x1="12" y1="19" x2="12" y2="5"/><polyline points="5 12 12 5 19 12"/></svg>`
          : `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6"><circle cx="12" cy="12" r="5"/></svg>`);
      const badgeBg = dm.isHere ? '#19c8b9' : '#7a583e';
      const badgeShadow = dm.isHere ? '#0f8e83' : '#5c3c26';
      const rowBg = dm.isHere ? '#e6f9f6' : '#f7f3df';
      const rowBorder = dm.isHere ? '#3dd4c6' : '#d8ccb6';
      return `
        <div style="display:flex;align-items:center;gap:12px;padding:10px 12px;border-radius:14px;background:${rowBg};border:2px solid ${rowBorder};">
          <div style="display:inline-flex;align-items:center;gap:5px;min-width:64px;justify-content:center;padding:5px 10px;border-radius:50px;background:${badgeBg};color:#fdfbf7;font-weight:900;font-size:12.5px;box-shadow:0 2px 0 ${badgeShadow};flex-shrink:0;">
            ${arrowSvg}
            <span>${dm.code}</span>
          </div>
          <div style="font-size:14px;font-weight:800;color:#794f27;line-height:1.3;">${dest}</div>
        </div>
      `;
    }).join('');

    const overlay = document.createElement('div');
    overlay.id = 'signpost-modal';
    overlay.style.cssText = 'position:fixed;inset:0;background:rgba(45,30,18,0.48);z-index:9998;display:flex;align-items:center;justify-content:center;padding:16px;';
    overlay.innerHTML = `
      <div style="width:100%;max-width:440px;background:#fdfbf7;border:4px solid #7a583e;border-radius:22px;padding:20px 22px;box-shadow:0 10px 0 0 rgba(92,60,38,0.28);font-family:Nunito,Outfit,sans-serif;color:#794f27;">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:14px;">
          <div style="display:flex;align-items:center;gap:10px;">
            <div style="width:36px;height:36px;border-radius:50px;background:#f7f3df;border:2px solid #c4b89e;display:flex;align-items:center;justify-content:center;color:#7a583e;">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><polygon points="3 11 22 2 13 21 11 13 3 11"/></svg>
            </div>
            <h3 style="margin:0;font-family:Nunito,Outfit,sans-serif;font-size:18px;font-weight:900;color:#794f27;">Placa de Direção</h3>
          </div>
          <button id="signpost-close-btn" type="button" aria-label="Fechar" style="width:34px;height:34px;border-radius:50px;border:none;background:#ea580c;color:#fdfbf7;cursor:var(--animal-cursor-pointer,pointer);box-shadow:0 3px 0 #9a3412;display:flex;align-items:center;justify-content:center;">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
          </button>
        </div>
        <div style="display:flex;flex-direction:column;gap:8px;margin-bottom:16px;">${rowsHtml}</div>
        <button id="signpost-ok-btn" style="width:100%;padding:10px 18px;border-radius:50px;border:none;background:#7a583e;color:#fdfbf7;font-family:Nunito,sans-serif;font-weight:800;font-size:14px;cursor:var(--animal-cursor-pointer,pointer);box-shadow:0 4px 0 0 #5c3c26;">Seguir Caminho</button>
      </div>`;

    const close = () => { soundFX.playPop(0.95); overlay.remove(); };
    overlay.querySelector('#signpost-close-btn')?.addEventListener('click', close);
    overlay.querySelector('#signpost-ok-btn')?.addEventListener('click', close);
    overlay.addEventListener('click', (e) => { if (e.target === overlay) close(); });
    document.body.appendChild(overlay);
  }

  tryEnterKreka() {
    if (this.krekaActive || this.indoorSceneManager?.isInIndoorScene?.()) return false;
    if (ringDistance(this.player.x+32, this.player.y+32, this.tileMap.tileSize) > 1) return false;
    const sm = this.storyManager;
    if (!sm.astraAwakened) {
      this.showToast('Os oito pilares aguardam o despertar de Astra no Altar da Lua.', 4000);
    } else if (sm.krekaDefeated) {
      this.openKrekaRematchModal();
    } else {
      this.startKrekaFight(false);
    }
    return true;
  }

  openKrekaRematchModal() {
    const existing = document.getElementById('kreka-rematch-modal');
    if (existing) existing.remove();
    if (this.player) {
      this.player.isDialogueActive = true;
      this.player.resetKeys?.();
    }
    const overlay = document.createElement('div');
    overlay.id = 'kreka-rematch-modal';
    overlay.style.cssText = 'position:fixed;inset:0;z-index:10050;background:rgba(30,20,12,0.48);display:flex;align-items:center;justify-content:center;padding:18px;';
    overlay.innerHTML = `
      <div style="width:100%;max-width:440px;background:#fdfbf7;border:4px solid #7a583e;border-radius:24px;padding:24px;box-shadow:0 10px 0 0 rgba(92,60,38,0.35);font-family:Nunito,Outfit,sans-serif;color:#794f27;text-align:center;">
        <div style="width:58px;height:58px;margin:0 auto 12px;border-radius:50%;background:#e6f9f6;border:3px solid #19c8b9;display:flex;align-items:center;justify-content:center;color:#0f8e83;">
          <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>
        </div>
        <h2 style="margin:0 0 8px;font-size:21px;font-weight:900;color:#794f27;">O Mar Está em Paz</h2>
        <p style="margin:0 0 18px;font-size:14px;font-weight:700;color:#725d42;line-height:1.45;">Kreka já foi derrotado e a Lua Plena brilha sobre o arquipélago. Deseja desafiar Kreka novamente na arena?</p>
        <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;">
          <button type="button" id="kreka-rematch-go" style="border:none;border-radius:50px;background:#19c8b9;color:#fdfbf7;padding:11px 22px;font-family:Nunito,Outfit,sans-serif;font-weight:900;font-size:15px;cursor:var(--animal-cursor-pointer,pointer);box-shadow:0 4px 0 0 #0f8e83;">Desafiar Kreka novamente</button>
          <button type="button" id="kreka-epilogue-replay" style="border:2px solid #c4b89e;border-radius:50px;background:#f7f3df;color:#794f27;padding:10px 20px;font-family:Nunito,sans-serif;font-weight:900;cursor:pointer;">Rever epílogo</button>
          <button type="button" id="kreka-rematch-cancel" style="border:none;border-radius:50px;background:#f7f3df;color:#794f27;border:2px solid #c4b89e;padding:10px 20px;font-family:Nunito,Outfit,sans-serif;font-weight:900;font-size:14px;cursor:var(--animal-cursor-pointer,pointer);box-shadow:0 4px 0 0 #c4b89e;">Voltar ao mar</button>
        </div>
      </div>`;
    const close = () => {
      overlay.remove();
      if (this.player) this.player.isDialogueActive = false;
    };
    overlay.querySelector('#kreka-rematch-cancel')?.addEventListener('click', () => {
      soundFX.playPop?.(0.95);
      close();
    });
    overlay.querySelector('#kreka-epilogue-replay')?.addEventListener('click', () => {
      close();
      void this.resumeKrekaEpilogue({ replay: true });
    });
    overlay.querySelector('#kreka-rematch-go')?.addEventListener('click', () => {
      soundFX.playPop?.(1.2);
      close();
      this.startKrekaFight(true);
    });
    overlay.addEventListener('click', (e) => { if (e.target === overlay) close(); });
    document.body.appendChild(overlay);
  }

  showKrekaVictoryModal(isFirstVictory = true) {
    const existing = document.getElementById('kreka-victory-modal');
    if (existing) existing.remove();
    if (this.player) {
      this.player.isDialogueActive = true;
      this.player.resetKeys?.();
    }
    const playerName = this.getLocalPlayerName?.() || 'Guardião';
    const title = isFirstVictory ? 'Vitória! Guardião da Lua Plena' : 'Kreka Derrotado Novamente!';
    const subtitle = isFirstVictory
      ? `Parabéns, ${playerName}! Você e Astra afundaram Kreka e encerraram o Eclipse de vez. As quatro ilhas agora brilham em paz — aproveite o pós-jogo para decorar sua casa, evoluir seus dragões, completar missões dos heróis ou voltar aos pilares para uma revanche!`
      : `Excelente voo, ${playerName}! Você e Astra dominaram a arena mais uma vez e mantiveram o oceano lunar em harmonia.`;
    const overlay = document.createElement('div');
    overlay.id = 'kreka-victory-modal';
    overlay.style.cssText = 'position:fixed;inset:0;z-index:10060;background:rgba(30,20,12,0.52);display:flex;align-items:center;justify-content:center;padding:18px;';
    overlay.innerHTML = `
      <div style="width:100%;max-width:480px;background:#fdfbf7;border:4px solid #7a583e;border-radius:24px;padding:26px 24px;box-shadow:0 12px 0 0 rgba(92,60,38,0.38);font-family:Nunito,Outfit,sans-serif;color:#794f27;text-align:center;">
        <div style="display:inline-flex;align-items:center;gap:6px;background:#fef9c3;border:2px solid #f59e0b;color:#92400e;border-radius:50px;padding:4px 14px;font-size:12px;font-weight:900;text-transform:uppercase;letter-spacing:0.05em;margin-bottom:12px;">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>
          ${isFirstVictory ? 'Campanha Concluída' : 'Revanche Vencida'}
        </div>
        <div style="width:68px;height:68px;margin:0 auto 12px;border-radius:50%;background:#e6f9f6;border:3px solid #19c8b9;display:flex;align-items:center;justify-content:center;color:#0f8e83;box-shadow:0 4px 0 0 #0f8e83;">
          <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>
        </div>
        <h2 style="margin:0 0 10px;font-size:23px;font-weight:900;color:#794f27;">${title}</h2>
        <p style="margin:0 0 20px;font-size:14.5px;font-weight:700;color:#725d42;line-height:1.5;">${subtitle}</p>
        <button type="button" id="kreka-victory-continue" style="border:none;border-radius:50px;background:#19c8b9;color:#fdfbf7;padding:12px 28px;font-family:Nunito,Outfit,sans-serif;font-weight:900;font-size:15px;cursor:var(--animal-cursor-pointer,pointer);box-shadow:0 4px 0 0 #0f8e83;">Continuar no Pós-Jogo</button>
      </div>`;
    const close = () => {
      overlay.remove();
      if (this.player) this.player.isDialogueActive = false;
    };
    overlay.querySelector('#kreka-victory-continue')?.addEventListener('click', () => {
      soundFX.playSuccess?.();
      close();
    });
    document.body.appendChild(overlay);
  }

  async resumeKrekaEpilogue({ replay = false } = {}) {
    const story = this.storyManager;
    if (this.krekaEpiloguePlaying || !story?.krekaDefeated) return;
    if (!replay && (!story.hasSeenStoryBeat('kreka_epilogue_unlocked') ||
        story.hasSeenStoryBeat('kreka_epilogue_arrival'))) return;

    this.krekaEpiloguePlaying = true;
    const player = this.player;
    player.isDialogueActive = true;
    player.resetKeys?.();
    this.mobileControls?.resetJoystick?.();
    let arrived = false;
    const landAtHome = () => {
      const ts = this.tileMap.tileSize;
      const { tx, ty } = this.ensureHomeMailbox() || { tx: 18, ty: -7 };
      player.x = tx * ts;
      player.y = (ty + 1) * ts;
      player.direction = 'north';
      if (player.isMounted || this.dragonManager?.isMounted()) {
        this.dragonManager?.setMode('follow');
        player.isMounted = false;
        this.updateQuickMountHUD?.(false);
      }
      // Place the following dragon beside the player instead of crossing the sea.
      if (this.dragonManager?.isFollowing()) {
        this.dragonManager.x = player.x;
        this.dragonManager.y = player.y;
      }
      this.camera?.follow(player.x + 32, player.y + 32, 1);
      if (this.biomeWeatherController) this.biomeWeatherController.biomeCheckCooldown = 0;
      arrived = true;
    };
    try {
      if (!story.storyHero) {
        await chooseStoryDestiny({
          music: musicManager, effects: soundFX, rescue: false,
          onChosen: id => { story.storyHero = id; this.triggerAutoSave(); }
        });
      }
      await playKrekaEpilogue({
        mobile: this.mobileEnv?.isMobile, music: musicManager, effects: soundFX,
        storyHero: story.storyHero,
        beforeReveal: replay ? undefined : landAtHome
      });
    } catch (error) {
      console.warn('Epílogo de Takuna indisponível', error);
    } finally {
      this.krekaEpiloguePlaying = false;
      player.isDialogueActive = false;
    }

    if (replay) return;
    if (!arrived) landAtHome();
    if (story.storyHero) {
      story.siblingLetterReceived = true;
      story.siblingLetterRead = false;
    }
    story.markStoryBeatSeen('kreka_epilogue_arrival');
    musicManager.playIslandTheme('ilha_lua', 850);
    this.triggerAutoSave();
  }

  async startKrekaFight(isRematch = false) {
    if (this.krekaBattle?.isActive()) return;
    const wasAlreadyDefeated = Boolean(this.storyManager?.krekaDefeated);
    try {
      await this.krekaBattle.start(isRematch, (event) => {
        if (event === 'defeated') {
          this.storyManager.krekaDefeated = true;
          if (!wasAlreadyDefeated && !isRematch) {
            this.storyManager.markStoryBeatSeen('kreka_epilogue_unlocked');
          }
          this.triggerAutoSave();
          soundFX.playSuccess?.();
        } else if (event === 'sinking_complete') {
          if (!wasAlreadyDefeated && !isRematch) {
            // Carrega automaticamente a cutscene do epílogo assim que Kreka afunda (sem clique extra!)
            void this.resumeKrekaEpilogue();
          } else {
            this.showKrekaVictoryModal(false);
          }
        }
      });
    } catch (error) {
      console.error('Kreka', error);
      this.krekaActive = false;
      this.showToast('Não foi possível iniciar a batalha no mar. Tente novamente na arena.', 4500);
    }
  }

  openLunarAltarModal() {
    const existing = document.getElementById('lunar-altar-modal-overlay');
    if (existing) existing.remove();

    const sm = this.storyManager;
    const CRYSTAL_SLOTS = [
      { id: 'crystal_code_harmony', name: 'Cristal da Harmonia', island: 'Ilha Lua', color: '#19c8b9', dark: '#0f8e83', bg: '#e6f9f6' },
      { id: 'crystal_code_ice', name: 'Cristal de Gelo', island: 'Ilha Glacial', color: '#38bdf8', dark: '#0284c7', bg: '#eef8ff' },
      { id: 'crystal_code_magma', name: 'Cristal de Magma', island: 'Ilha Vulcânica', color: '#f97316', dark: '#c2410c', bg: '#fff4ec' },
      { id: 'crystal_code_thunder', name: 'Cristal do Trovão', island: 'Ilha Tempestuosa', color: '#f59e0b', dark: '#b45309', bg: '#fefce8' }
    ];

    const overlay = document.createElement('div');
    overlay.id = 'lunar-altar-modal-overlay';
    overlay.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:9999;display:flex;align-items:flex-start;justify-content:center;padding:84px 16px 16px;';

    // Abre a Bolsa real na aba de Missões na sua posição original
    this.openBackpackModal?.('quests');

    const renderCard = () => {
      const insertedCount = CRYSTAL_SLOTS.filter(c => sm?.hasInsertedCrystal?.(c.id)).length;
      const allInserted = insertedCount === 4;
      const astraAwakened = Boolean(sm?.astraAwakened);

      const slotsHtml = CRYSTAL_SLOTS.map(c => {
        const inserted = Boolean(sm?.hasInsertedCrystal?.(c.id));
        const owned = Boolean(sm?.hasCrystal?.(c.id));
        const gemFill = inserted ? c.color : '#d6cbb8';
        const gemStroke = inserted ? c.dark : '#8a7b66';
        const statusText = inserted
          ? 'Ativo no Santuário'
          : (owned ? 'Pronto para Encaixar' : `Faltando (${c.island})`);

        return `
          <div class="altar-pedestal-slot" data-slot-crystal="${c.id}" style="position:relative;display:flex;flex-direction:column;align-items:center;gap:6px;padding:14px 10px;border-radius:18px;background:${inserted ? c.bg : '#f8f5ec'};border:2.5px ${inserted ? 'solid' : 'dashed'} ${inserted ? c.color : (owned ? c.dark : '#c4b89e')};box-shadow:${inserted ? `0 0 18px ${c.color}55, inset 0 0 10px ${c.color}25` : 'none'};transition:transform 0.15s,border-color 0.15s,background 0.15s;cursor:${!inserted && owned ? 'var(--animal-cursor-pointer,pointer)' : 'default'};">
            <div style="width:54px;height:54px;border-radius:50%;background:${inserted ? '#fdfbf7' : '#ebe3d3'};border:3px solid ${gemStroke};display:flex;align-items:center;justify-content:center;box-shadow:${inserted ? `0 4px 12px ${c.color}66` : 'inset 0 2px 5px rgba(0,0,0,0.08)'};">
              <svg width="30" height="30" viewBox="0 0 24 24" fill="none">
                <polygon points="12,2 20,10 12,22 4,10" fill="${gemFill}" stroke="${gemStroke}" stroke-width="2" stroke-linejoin="round" opacity="${inserted ? '1' : '0.4'}"/>
                ${inserted ? '<polygon points="12,4 8,10 12,11" fill="#ffffff" opacity="0.7"/>' : ''}
              </svg>
            </div>
            <div style="font-weight:900;font-size:13px;color:#794f27;text-align:center;line-height:1.2;">${c.name}</div>
            <div style="font-size:11px;font-weight:800;color:${inserted ? '#0f8e83' : '#8a7b66'};text-align:center;">${statusText}</div>
          </div>`;
      }).join('');

      const footerAction = astraAwakened && !sm.krekaDefeated
        ? '<p>Voe para o norte até os oito pilares de Kreka. Dentro do octógono, pressione R ou clique na arena.</p>'
        : astraAwakened
        ? `<div style="margin-top:14px;padding:12px 16px;border-radius:16px;background:#e6f9f6;border:2px solid #19c8b9;color:#0f8e83;font-weight:800;text-align:center;font-size:14px;">Santuário Lunar restaurado! Astra já acompanha sua jornada.</div>`
        : (allInserted
            ? `<button id="altar-awaken-btn" style="margin-top:14px;width:100%;padding:13px 20px;border-radius:50px;border:none;background:#19c8b9;color:#fdfbf7;font-family:Nunito,sans-serif;font-weight:900;font-size:16px;cursor:var(--animal-cursor-pointer,pointer);box-shadow:0 4px 0 0 #0f8e83;">Despertar Astra — Script da Lua Plena</button>`
            : '');

      overlay.innerHTML = `
        <div style="pointer-events:auto;width:100%;max-width:740px;background:#fdfbf7;border:4px solid #7a583e;border-radius:24px;padding:18px 22px;box-shadow:0 12px 0 0 rgba(92,60,38,0.32);font-family:Nunito,Outfit,sans-serif;color:#794f27;">
          <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:14px;">
            <h2 style="margin:0;font-family:Nunito,Outfit,sans-serif;font-size:21px;font-weight:900;color:#794f27;">Santuário do Altar da Lua</h2>
            <button id="altar-close-btn" type="button" aria-label="Fechar" style="width:36px;height:36px;border-radius:50px;border:none;background:#ea580c;color:#fdfbf7;cursor:var(--animal-cursor-pointer,pointer);box-shadow:0 3px 0 #9a3412;display:flex;align-items:center;justify-content:center;">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
            </button>
          </div>
          <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:12px;">${slotsHtml}</div>
          ${footerAction}
        </div>`;

      overlay.querySelector('#altar-close-btn')?.addEventListener('click', () => {
        soundFX.playPop(0.95);
        overlay.remove();
      });

      const tryInsert = (cid) => {
        if (sm?.insertCrystal?.(cid)) {
          soundFX.playPop(1.35);
          const info = CRYSTAL_SLOTS.find(s => s.id === cid);
          this.showToast(`${info?.name || 'Cristal'} encaixado no Altar da Lua!`, 3500);
          this.triggerAutoSave?.();
          renderCard();
          this.openBackpackModal?.('quests');
        }
      };

      overlay.querySelectorAll('.altar-pedestal-slot').forEach(slotEl => {
        const targetId = slotEl.dataset.slotCrystal;
        slotEl.addEventListener('dragover', (e) => {
          e.preventDefault();
          slotEl.style.transform = 'scale(1.03)';
          slotEl.style.borderColor = '#19c8b9';
        });
        slotEl.addEventListener('dragleave', () => {
          slotEl.style.transform = '';
        });
        slotEl.addEventListener('drop', (e) => {
          e.preventDefault();
          slotEl.style.transform = '';
          const droppedId = this._draggingQuestCrystalId || e.dataTransfer.getData('text/plain');
          this._draggingQuestCrystalId = null;
          if (droppedId === targetId) {
            tryInsert(targetId);
          } else {
            soundFX.playErrorBuzz?.();
            this.showToast('Este cristal pertence a outro encaixe do Altar!');
          }
        });
        slotEl.addEventListener('click', () => {
          if (sm?.hasCrystal?.(targetId) && !sm?.hasInsertedCrystal?.(targetId)) {
            tryInsert(targetId);
          }
        });
      });

      overlay.querySelector('#altar-awaken-btn')?.addEventListener('click', () => {
        soundFX.playPop(1.25);
        overlay.remove();
        this.showToast('Os 4 Cristais brilham no Altar! Complete o Script Mestre da Lua Plena!', 4500);
        this.openCodingChallengeModal('takuna_final_harmony');
      });
    };

    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) {
        soundFX.playPop(0.95);
        overlay.remove();
      }
    });

    renderCard();
    document.body.appendChild(overlay);
  }

  openFerryPortMenu(npcData = null) {
    if (this.ferryVoyage?.active || typeof document === 'undefined') return;
    this.tileMap.whaleDock = null;
    if (!document.getElementById('ferry-port-modal-styles')) {
      const style = document.createElement('style');
      style.id = 'ferry-port-modal-styles';
      style.textContent = `
        @keyframes ferryModalPopIn {
          0% { opacity: 0; transform: scale(0.92) translateY(8px); }
          100% { opacity: 1; transform: scale(1) translateY(0); }
        }
        #ferry-port-modal .ferry-modal-card {
          width: min(380px, 90vw);
          background: #fdfbf7;
          border: 4px solid #7a583e;
          border-radius: 24px;
          box-shadow: 0 10px 0 #5c3c26;
          padding: 20px 22px 22px;
          color: #794f27;
          animation: ferryModalPopIn 0.18s cubic-bezier(0.22, 1, 0.36, 1);
        }
        #ferry-port-modal .ferry-port-btn {
          width: 100%;
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 13px 20px;
          border-radius: 50px;
          border: 2px solid #0f8e83;
          background: #e6f9f6;
          color: #794f27;
          font-family: var(--animal-font, 'Nunito', 'Outfit', sans-serif);
          font-weight: 800;
          font-size: 1rem;
          cursor: var(--animal-cursor-pointer, pointer);
          box-shadow: 0 4px 0 0 #0f8e83;
          transition: transform 0.08s ease, box-shadow 0.08s ease, background 0.14s ease;
          user-select: none;
        }
        #ferry-port-modal .ferry-port-btn:hover {
          background: #d3f5ef;
          transform: translateY(-1px);
          box-shadow: 0 5px 0 0 #0f8e83;
        }
        #ferry-port-modal .ferry-port-btn:active,
        #ferry-port-modal .ferry-port-btn.is-pressed {
          transform: translateY(3px);
          box-shadow: 0 1px 0 0 #0f8e83;
        }
        #ferry-port-modal .ferry-close-btn {
          background: #ea580c;
          color: #fdfbf7;
          border: none;
          border-radius: 50px;
          width: 36px;
          height: 36px;
          cursor: var(--animal-cursor-pointer, pointer);
          box-shadow: 0 4px 0 0 #9a3412;
          display: flex;
          align-items: center;
          justify-content: center;
          transition: transform 0.08s ease, box-shadow 0.08s ease, background 0.14s ease;
          flex-shrink: 0;
        }
        #ferry-port-modal .ferry-close-btn:hover {
          background: #f97316;
        }
        #ferry-port-modal .ferry-close-btn:active {
          transform: translateY(3px);
          box-shadow: 0 1px 0 0 #9a3412;
        }
      `;
      document.head.appendChild(style);
    }

    let modal = document.getElementById('ferry-port-modal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'ferry-port-modal';
      modal.style.cssText = 'position:fixed;inset:0;z-index:9650;display:none;align-items:center;justify-content:center;background:rgba(42,30,18,0.55);font-family:var(--animal-font,Nunito,Outfit,sans-serif);';
      modal.addEventListener('click', (ev) => {
        if (ev.target === modal) {
          soundFX.playPop(0.9);
          modal.style.display = 'none';
        }
      });
      document.body.appendChild(modal);
    }

    const ports = [
      LUA_FERRY_PORT,
      { id: 'ilha_glacial', name: 'Ilha Glacial', tx: 32, ty: 53, fare: 30 },
      { id: 'ilha_vulcanica', name: 'Vulcânica', tx: -36, ty: -2, fare: 50 },
      { id: 'ilha_tempestade', name: 'Tempestuosa', tx: 99, ty: 0, fare: 75 }
    ];
    const currentGold = this.blocklySystem?.playerGold || 0;

    modal.innerHTML = `
      <div class="ferry-modal-card">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:10px;">
          <h3 style="margin:0;font-family:var(--animal-font-title,'Nunito','Outfit',sans-serif);font-size:1.25rem;font-weight:800;color:var(--animal-text,#794f27);">Travessia do Baleio</h3>
          <button type="button" id="btn-close-ferry-menu" class="ferry-close-btn" aria-label="Fechar">
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
          </button>
        </div>
        <div style="display:flex;align-items:center;justify-content:space-between;padding:8px 14px;border-radius:50px;background:#f7f3df;border:2px solid #d8ccb6;margin-bottom:14px;font-size:0.88rem;font-weight:800;color:#794f27;">
          <span>Suas Moedas</span>
          <span style="display:inline-flex;align-items:center;gap:5px;color:#b45309;">
            ${getCoinIconHtml(15)}
            ${currentGold}
          </span>
        </div>
        <div style="display:flex;flex-direction:column;gap:11px;">
          ${ports.map(p => {
            const access = this.storyManager?.isIslandUnlocked?.(p.id, {
              blocklySystem: this.blocklySystem,
              dragonManager: this.dragonManager
            }) || { unlocked: true, reason: '' };
            const isLocked = !access.unlocked;
            const canAfford = currentGold >= p.fare;
            const lockSvg = `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="#8a7b66" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 10 0v4"></path></svg>`;
            const fareBadge = isLocked
              ? `<span style="display:inline-flex;align-items:center;gap:5px;padding:3px 10px;border-radius:50px;background:#ece4d4;color:#8a7b66;border:1.5px solid #c4b89e;font-size:0.76rem;font-weight:800;">${lockSvg} Bloqueada</span>`
              : (p.fare === 0
                ? `<span style="padding:3px 10px;border-radius:50px;background:#19c8b9;color:#fdfbf7;font-size:0.78rem;font-weight:800;">Grátis</span>`
                : `<span style="display:inline-flex;align-items:center;gap:4px;padding:3px 10px;border-radius:50px;background:${canAfford ? '#fef3c7' : '#fee2e2'};color:${canAfford ? '#92400e' : '#b91c1c'};border:1.5px solid ${canAfford ? '#f59e0b' : '#f87171'};font-size:0.8rem;font-weight:800;">
                    ${getCoinIconHtml(13)}
                    ${p.fare}
                  </span>`);
            const lockedStyle = isLocked
              ? 'background:#f5efe2;border-color:#c4b89e;box-shadow:0 3px 0 0 #b8aa90;opacity:0.82;'
              : (canAfford ? '' : 'opacity:0.65;');
            const safeReason = String(access.reason || '').replace(/"/g, '&quot;');
            return `
            <button type="button" class="ferry-port-btn" data-port-id="${p.id}" data-port-locked="${isLocked ? '1' : '0'}" data-port-reason="${safeReason}" data-port-tx="${p.tx}" data-port-ty="${p.ty}" data-port-name="${p.name}" data-port-fare="${p.fare}" style="${lockedStyle}">
              <span style="display:flex;flex-direction:column;align-items:flex-start;text-align:left;gap:2px;">
                <span>${p.name}</span>
                ${isLocked ? `<span style="font-size:0.72rem;font-weight:700;color:#8a7b66;">${access.reason}</span>` : ''}
              </span>
              <span style="display:inline-flex;align-items:center;gap:8px;flex-shrink:0;">
                ${fareBadge}
                ${isLocked ? '' : '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#0f8e83" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"></polyline></svg>'}
              </span>
            </button>`;
          }).join('')}
        </div>
      </div>
    `;

    modal.style.display = 'flex';
    modal.querySelector('#btn-close-ferry-menu')?.addEventListener('click', () => {
      soundFX.playPop(0.9);
      setTimeout(() => { modal.style.display = 'none'; }, 90);
    });
    modal.querySelectorAll('[data-port-tx]').forEach(btn => {
      btn.addEventListener('click', () => {
        const isLocked = btn.dataset.portLocked === '1';
        const lockReason = btn.dataset.portReason || 'Conclua o objetivo atual para liberar esta rota!';
        if (isLocked) {
          soundFX.playErrorBuzz?.();
          this.showToast(`Rota bloqueada: ${lockReason}`, 4000);
          return;
        }
        const tx = Number(btn.dataset.portTx);
        const ty = Number(btn.dataset.portTy);
        const name = btn.dataset.portName;
        const fare = Number(btn.dataset.portFare || 0);
        const ts = this.tileMap?.tileSize || 64;
        const alreadyThere = Math.hypot((tx * ts + 32) - (this.player.x + 32), (ty * ts + 32) - (this.player.y + 32)) < ts * 4;
        if (alreadyThere) {
          soundFX.playPop(0.95);
          modal.style.display = 'none';
          this.showToast(`Você já está ancorado em ${name}!`, 2600);
          return;
        }
        const goldNow = this.blocklySystem?.playerGold || 0;
        if (fare > 0 && goldNow < fare) {
          soundFX.playPop(0.7);
          this.showToast(`Moedas insuficientes! A passagem para ${name} custa ${fare} moedas.`, 3200);
          return;
        }
        btn.classList.add('is-pressed');
        soundFX.playPop(1.2);
        setTimeout(() => {
          btn.classList.remove('is-pressed');
          modal.style.display = 'none';
          this.prepareWhaleBoarding({ id: btn.dataset.portId, tx, ty, name, fare }, npcData);
        }, 110);
      });
    });
  }

  prepareWhaleBoarding(dest, npcData = null) {
    if (!dest || !this.tileMap || !this.player || this.ferryVoyage?.active) return;
    const dock = nearestDock(this.tileMap, this.player);
    if (!dock) {
      this.showToast('Construa o cais com Barnabé ou aproxime-se de um cais pronto para embarcar.');
      return;
    }
    const ts = this.tileMap.tileSize;
    const arrival = nearestDock(this.tileMap, { x: dest.tx * ts, y: dest.ty * ts }, dest.id !== 'ilha_lua');
    const route = findFerryRoute(this.tileMap, dock, arrival);
    if (!route) {
      this.showToast('O trajeto marítimo está bloqueado. Escolha outra rota ou tente novamente depois.', 4500);
      return;
    }
    this.tileMap.whaleDock = { ...dock, dest, arrival, route, opening: 0 };
    const barnabe = npcData || this.findNearbyNPC(this.player.x, this.player.y, ts * 5);
    const anchor = barnabe?.id === 'npc_alligator_ferryman' ? barnabe : null;
    const instruction = 'Entre na boca do Baleio, lá no fim do cais. Viajar na boca dele é o jeito mais seguro de atravessar os mares atualmente!';
    if (anchor) {
      const speaker = { name: 'Barnabé, o Barqueiro', portraitUrl: this.dialogueSystem.speakerMeta?.portraitUrl || '', pitch: 500 };
      this.dialogueSystem.startNPCDialogue(speaker, [instruction], [], null, anchor);
    } else {
      this.showToast(`Barnabé: ${instruction}`, 6000);
    }
  }

  updateWhaleBoarding(dt) {
    const dock = this.tileMap.whaleDock;
    const player = this.player;
    const ts = this.tileMap.tileSize;
    const distance = Math.hypot(player.x + 32 - dock.entryX, player.y + 56 - dock.entryY);
    if (distance > ts * 11 || this.oceanWhaleGuardian?.isActive() || this.indoorSceneManager?.isInIndoorScene()) {
      this.tileMap.whaleDock = null;
      return;
    }
    dock.opening = Math.min(1, dock.opening + dt / 0.48);
    if (dock.opening < 1 || !atBoardingEdge(dock, player, ts) ||
        this.indoorSceneManager?.isTransitioning() || player.isDialogueActive) return;

    const { dest } = dock;
    // Confirma a rota antes de cobrar a passagem, caso o cenário tenha mudado durante o embarque.
    const route = findFerryRoute(this.tileMap, dock, dock.arrival);
    if (!route) {
      this.tileMap.whaleDock = null;
      this.showToast('O trajeto marítimo está bloqueado.', 4500);
      return;
    }
    dock.route = route;
    if (dest.fare > (this.blocklySystem?.playerGold || 0)) {
      this.tileMap.whaleDock = null;
      this.showToast('Moedas insuficientes para a passagem.');
      return;
    }
    if (player.isMounted && this.dragonManager) {
      this.dragonManager.mode = 'follow';
      this.dragonManager.flightAltitude = 0;
      this.dragonManager.targetFlightAltitude = 0;
      player.isMounted = false;
    }
    if (dest.fare > 0) {
      this.blocklySystem.playerGold -= dest.fare;
      this.updateGlobalWalletPills?.();
      this.triggerAutoSave?.();
    }
    this.ferryVoyage = {
      active: true, boarding: true, elapsed: 0, dest, dock,
      fromX: player.x, fromY: player.y
    };
  }

  startFerryVoyage(dest, dock) {
    const startX = dock.cx;
    const startY = dock.cy;
    dock.departed = true;
    this.player.isMoving = false;
    this.ferryVoyage = {
      active: true,
      dest,
      route: dock.route,
      x: startX,
      y: startY,
      prevX: startX,
      prevY: startY,
      heading: dock.facing,
      elapsed: 0,
      duration: 2.6,
      wake: []
    };
  }

  updateFerryVoyage(dt) {
    const v = this.ferryVoyage;
    if (!v || !v.active) return;

    v.elapsed += dt;
    if (v.boarding) {
      const { dock } = v;
      // Cross the edge of the last board before moving deeper into the mouth.
      const approach = Math.min(1, v.elapsed / 0.43);
      const step = Math.min(1, Math.max(0, (v.elapsed - 0.43) / 0.46));
      this.player.animTimer += dt;
      this.player.isMoving = step < 1;
      this.player.x = v.fromX + (dock.lipX - 32 - v.fromX) * approach + (dock.mouthX - dock.lipX) * step;
      this.player.y = v.fromY + (dock.lipY - 60 - v.fromY) * approach + (dock.mouthY - dock.lipY) * step;
      if (!v.fading && step >= 0.25) {
        const depart = () => {
          if (this.ferryVoyage === v) this.startFerryVoyage(v.dest, dock);
        };
        if (this.indoorSceneManager) {
          v.fading = this.indoorSceneManager.playFadeTransition(depart, { message: 'A bordo do Baleio' });
        } else if (step >= 1) {
          depart();
        }
      }
      return;
    }
    const rawT = Math.min(1, v.elapsed / v.duration);
    // Ease-in-out cúbico suave (zarpa acelerando e atraca desacelerando!)
    const t = rawT < 0.5 ? 4 * rawT * rawT * rawT : 1 - Math.pow(-2 * rawT + 2, 3) / 2;
    v.prevX = v.x;
    v.prevY = v.y;
    const position = sampleFerryRoute(v.route, t);
    v.x = position.x;
    v.y = position.y;

    const dx = v.x - v.prevX;
    const dy = v.y - v.prevY;
    if (Math.hypot(dx, dy) > 0.25) {
      if (Math.abs(dx) >= Math.abs(dy)) {
        v.heading = dx >= 0 ? 'east' : 'west';
      } else {
        v.heading = dy >= 0 ? 'south' : 'north';
      }
    }

    // Sincroniza posição do player a bordo e câmera acompanhando o barco
    this.player.x = v.x - 32;
    this.player.y = v.y - 32;
    this.player.direction = v.heading;
    this.camera?.follow(v.x, v.y, 0.35);

    // Partículas de espuma branca no rastro da água
    if (Math.random() < 0.7) {
      v.wake.push({
        x: v.x + (Math.random() - 0.5) * 24,
        y: v.y + 18 + (Math.random() - 0.5) * 14,
        r: 7 + Math.random() * 6,
        life: 0,
        maxLife: 0.55
      });
    }
    for (let i = v.wake.length - 1; i >= 0; i--) {
      v.wake[i].life += dt;
      v.wake[i].r += dt * 18;
      if (v.wake[i].life >= v.wake[i].maxLife) v.wake.splice(i, 1);
    }

    if (rawT >= 1) {
      const ts = this.tileMap?.tileSize || 64;
      this.player.x = v.dest.tx * ts;
      this.player.y = v.dest.ty * ts;
      this.camera?.follow(this.player.x + 32, this.player.y + 32, 1.0);
      this.ferryVoyage = null;
      this.tileMap.whaleDock = null;
      soundFX.playPop(1.3);
      // Sincroniza bioma e inicia imediatamente a música da ilha de destino
      if (this.biomeWeatherController) {
        this.biomeWeatherController.biomeCheckCooldown = 0;
        const arrivedBiome = this.biomeWeatherController.getBiomeAt(this.player.x + 32, this.player.y + 32, this.tileMap);
        const destNameLower = String(v.dest?.name || '').toLowerCase();
        const fallbackIslandId = destNameLower.includes('glacial') ? 'ilha_glacial'
          : destNameLower.includes('vulc') ? 'ilha_vulcanica'
          : destNameLower.includes('tempest') ? 'ilha_tempestade'
          : 'ilha_lua';
        const targetIslandId = (arrivedBiome && arrivedBiome.id && arrivedBiome.id !== 'mar_aberto')
          ? arrivedBiome.id
          : fallbackIslandId;
        musicManager.playIslandTheme(targetIslandId, 850);
      }
      this.showToast(`Chegou em ${v.dest.name}!`, 3200);
      this.triggerAutoSave();
    }
  }

  renderFerryVoyage(ctx) {
    const v = this.ferryVoyage;
    if (!v || !v.active || v.boarding || !this.camera) return;

    const zoom = this.camera.zoom || 1;
    const screen = this.camera.worldToScreen(v.x, v.y);
    const bobY = Math.sin(v.elapsed * 6.5) * 4 * zoom;

    ctx.save();

    // 1. Rastro de espuma branca na água
    for (let i = 0; i < v.wake.length; i++) {
      const p = v.wake[i];
      const ps = this.camera.worldToScreen(p.x, p.y);
      const alpha = (1 - p.life / p.maxLife) * 0.65;
      ctx.fillStyle = `rgba(224, 247, 255, ${alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.ellipse(ps.x, ps.y, p.r * zoom, p.r * 0.55 * zoom, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // 2. Sprite gigante animado do Baleio na perspectiva correta (Norte, Sul, Leste ou Oeste espelhado)
    const spriteId =
      v.heading === 'north' ? 'struct_barnabe_ferry_north' :
      v.heading === 'south' ? 'struct_barnabe_ferry_south' :
      'struct_barnabe_ferry';
    const meta = this.assetLoader?.getTileMetadata?.(spriteId);
    const img = meta?.src ? this.assetLoader.getImage(meta.src) : null;

    if (img) {
      const isVertical = v.heading === 'north' || v.heading === 'south';
      const drawW = (isVertical ? 228 : 365) * zoom;
      const drawH = (isVertical ? 304 : 206) * zoom;
      const swimTilt = Math.sin(v.elapsed * 5.2) * (isVertical ? 0.035 : 0.045);

      ctx.save();
      ctx.translate(screen.x, screen.y + bobY);
      ctx.rotate(swimTilt);
      if (v.heading === 'west') ctx.scale(-1, 1);
      const sheet = this.assetLoader.getImage(DOCK_SHEETS[v.heading]);
      ctx.translate(0, -drawH * 0.06);
      if (sheet?.naturalWidth) drawDockFrame(ctx, sheet, drawW, drawH, v.elapsed, 0);
      else ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);
      ctx.restore();
    }

    // 3. Banner aconchegante Animal Island UI no topo da tela
    const label = `Viajando com o Baleio para ${v.dest.name}...`;
    ctx.font = '800 15px "Nunito", sans-serif';
    const tw = ctx.measureText(label).width;
    const bw = tw + 44;
    const bh = 38;
    const bx = (this.canvas.width - bw) / 2;
    const by = 22;

    ctx.fillStyle = '#0f8e83';
    ctx.beginPath();
    ctx.roundRect(bx, by + 4, bw, bh, 50);
    ctx.fill();

    ctx.fillStyle = '#fdfbf7';
    ctx.strokeStyle = '#19c8b9';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(bx, by, bw, bh, 50);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#794f27';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, this.canvas.width / 2, by + bh / 2);

    ctx.restore();
  }

  claimHeroSideQuest(npcOrId, originWorldPos = null) {
    if (!this.storyManager) return null;
    const npcId = typeof npcOrId === 'string' ? npcOrId : (npcOrId?.id || npcOrId?.tileId || '');
    if (!String(npcId || '').startsWith('char_')) return null;

    const sideQuestResult = this.storyManager.tryClaimSideQuest(npcId, {
      inventorySystem: this.inventorySystem,
      dragonManager: this.dragonManager,
      craftingSystem: this.craftingSystem,
      blocklySystem: this.blocklySystem,
      cromosShop: this.cromosShop,
      originWorldPos,
      grantReward: (reward) => this.grantReward({ ...reward, alreadyCreditedCurrency: false })
    });

    if (sideQuestResult?.found && sideQuestResult.completed && !sideQuestResult.alreadyClaimed) {
      soundFX.playFanfare?.();
      this.player?.spawnCraftPoof?.();
      this.updateGlobalWalletPills?.();
      const quest = sideQuestResult.quest;
      if (quest?.rewardItem && purposeForSideQuest(quest.id)) {
        this.startPendingPurpose('sidequest', quest.id, quest.rewardItem.id, quest.heroName);
      }
      this.triggerAutoSave();
    }
    return sideQuestResult;
  }

  interactWithNPC(npc) {
    if (!npc) return;
    if (this.isParentVisitorMode) {
      this.showToast('No modo visitante dos pais você pode passear, entrar em casas/tendas e organizar objetos no chão.', 3800);
      return;
    }

    // Fase 3: Se o jogador estiver sem roupa, apenas o Cromos conversa (os outros pedem para se vestir!)
    if (this.player?.clothingState === 'undressed' && npc.id !== 'npc_chameleon_magician') {
      soundFX.playPop(0.8);
      const npcName = npc.name || 'Morador';
      this.dialogueSystem?.addSpeechBubble?.(
        npc.id,
        'Opa! Passa lá no Empório do Cromos pra se vestir antes da gente conversar!',
        { x: npc.x ?? this.player.x, y: npc.y ?? this.player.y }
      );
      this.showToast(`${npcName}: "Passa lá no Empório do Cromos pra se vestir primeiro!"`, 4200);
      return;
    }

    // Fase 3 & 4: Se estiver sem roupa e falar com Cromos, abre direto o Empório para se vestir!
    if (this.player?.clothingState === 'undressed' && npc.id === 'npc_chameleon_magician') {
      this.cromosShop?.open('outfits');
      return;
    }

    // Kit Inicial de Sementes da Flora dos Brotos para a Horta da Ilha Lua!
    if (npc.id === 'npc_rabbit_farmer' && this.farmingSystem && !this.farmingSystem.hasClaimedStarterSeeds) {
      this.farmingSystem.hasClaimedStarterSeeds = true;
      const starterSeeds = [
        { id: 'seed_wheat_packet', count: 2 },
        { id: 'seed_berry_bush', count: 2 },
        { id: 'pumpkin_seed', count: 1 }
      ];
      for (const st of starterSeeds) {
        const meta = FARM_SEEDS[st.id];
        if (meta) {
          this.inventorySystem?.addItem(meta.id, st.count, {
            name: meta.name,
            category: 'nature',
            iconKey: 'seed',
            desc: meta.desc
          });
        }
      }
      soundFX.playSuccess?.();
      this.showToast('Flora dos Brotos presenteou você com sementes para a Horta da Ilha Lua! Plante nos canteiros e regue com skill de água.', 5200);
      this.triggerAutoSave?.();
    }

    this.player.isDialogueActive = true;
    this.player.resetKeys();
    this.activeDialogueNPC = npc;

    const openConversationNow = () => {
      if (npc.entityRef) {
        npc.x = npc.entityRef.x;
        npc.y = npc.entityRef.y;
        npc.worldX = npc.entityRef.x;
        npc.worldY = npc.entityRef.y;
      }
      // Fase 5: Side Quests dos 8 Heróis Secundários (recompensa em bolhas ao abrir o diálogo)
      let sideQuestResult = null;
      if (String(npc.id || '').startsWith('char_')) {
        const npcX = npc.entityRef?.x ?? npc.x ?? npc.worldX ?? this.player.x;
        const npcY = npc.entityRef?.y ?? npc.y ?? npc.worldY ?? this.player.y;
        sideQuestResult = this.claimHeroSideQuest(npc, { x: npcX + 32, y: npcY - 8 });
      }
      this.dialogueSystem.openNpcConversation(npc, this.blocklySystem, {
        storyManager: this.storyManager,
        dragonManager: this.dragonManager,
        sideQuestResult,
        onOpenLesson: (lessonId) => {
          const pending = this.pendingPurposeBlockingLesson(lessonId);
          if (pending) {
            this.showToast(`${pending.lesson?.mentor || 'Mestre'}: ${pending.purpose.objective}! A próxima lição libera depois disso.`, 6000);
            return;
          }
          this.openCodingChallengeModal(lessonId);
        },
        onOpenCrafting: () => {
          if (this.openCraftingModal) {
            this.openCraftingModal();
          }
        },
        onOpenFerry: () => {
          if (this.openFerryPortMenu) {
            this.openFerryPortMenu(npc);
          }
        },
        onOpenShop: () => {
          this.cromosShop?.open('outfits');
        },
        onOpenFarmLua: () => {
          this.farmLuaAutomationUI?.open();
        },
        onOpenGrimoire: () => {
          this.luaGrimoireModal?.open();
        },
        onChallengeBattle: (npcData) => {
          this.startHeroNpcBattleFromDialogue(npcData);
        }
      });
    };

    if (npc.entityRef && this.npcManager?.walkNpcToPlayer) {
      this.npcManager.walkNpcToPlayer(npc.entityRef, this.player, openConversationNow, { stopDistance: 70, maxDuration: 3.5 });
    } else {
      openConversationNow();
    }
  }

  isHealingBattleItem(item) {
    if (!item || !item.id) return false;
    if (DRAGON_FOOD_ITEMS && DRAGON_FOOD_ITEMS[item.id]) return true;
    const id = String(item.id).toLowerCase();
    const name = String(item.name || '').toLowerCase();
    return id.includes('heal') || id.includes('potion') || id.includes('berry') || id.includes('food')
      || name.includes('cura') || name.includes('poção') || name.includes('pocao') || name.includes('fruta energética') || name.includes('robalo');
  }

  toggleBattleHealingBag() {
    if (!this.battleArena?.isActive()) return;
    if (document.body.classList.contains('is-mobile-device')) return;
    const modal = document.getElementById('backpack-modal');
    if (!modal) return;
    const isOpen = modal.classList.contains('battle-bag-open');
    if (isOpen) {
      modal.classList.remove('battle-bag-open');
      this.setInventoryDockState?.('collapsed', false);
    } else {
      modal.classList.add('battle-bag-open');
      this.openBackpackModal?.('items');
    }
    soundFX.playPop(isOpen ? 0.9 : 1.15);
  }

  interactWithFarmPlot(plot) {
    if (!plot || !this.farmingSystem) return;

    // 1. Se já existe planta madura: colhe imediatamente!
    if (plot.seedId && plot.stage >= 3) {
      const res = this.farmingSystem.harvestAt(plot.tx, plot.ty, this.inventorySystem);
      if (res.success) {
        this.grantReward?.({
          xp: res.xp || 20,
          gold: 0,
          alreadyAddedItems: res.inventoryResult ? [res.inventoryResult] : []
        });
        this.showToast(res.message, 3400);
        this.triggerAutoSave?.();
      } else if (res.reason) {
        soundFX.playErrorBuzz?.();
        this.showToast(res.reason, 2800);
      }
      return;
    }

    // 2. Se existe planta ainda crescendo: informa status / necessidade de rega com skill de água
    if (plot.seedId) {
      const pct = Math.round((plot.growth || 0) * 100);
      if (plot.waterTimer <= 0) {
        soundFX.playPop(0.85);
        this.showToast(`Canteiro seco (${pct}%)! Monte seu dragão de água e use uma skill de água para regar.`, 3600);
      } else {
        soundFX.playPop(1.05);
        this.showToast(`Planta regada crescendo (${pct}%)... Aguarde florescer para colher!`, 2600);
      }
      return;
    }

    // 3. Canteiro vazio: checa sementes disponíveis na mochila
    const ownedSeeds = this.farmingSystem.getOwnedSeeds(this.inventorySystem);
    if (ownedSeeds.length === 0) {
      soundFX.playPop(0.8);
      this.showToast('Sem sementes na mochila! Fale com a Flora dos Brotos (acima da horta) ou compre sementes no Cromos.', 4200);
      return;
    }

    if (ownedSeeds.length === 1) {
      const res = this.farmingSystem.plantSeedAt(plot.tx, plot.ty, ownedSeeds[0].id, this.inventorySystem);
      if (res.success) {
        this.showToast(res.message, 3200);
        this.triggerAutoSave?.();
      }
      return;
    }

    this.openSeedPickerOverlay(plot, ownedSeeds);
  }

  openSeedPickerOverlay(plot, ownedSeeds) {
    const existing = document.getElementById('farm-seed-picker-overlay');
    if (existing) existing.remove();

    const overlay = document.createElement('div');
    overlay.id = 'farm-seed-picker-overlay';
    overlay.style.cssText = 'position:fixed;inset:0;z-index:9990;background:rgba(30,20,10,0.45);display:flex;align-items:center;justify-content:center;padding:16px;';

    const rowsHtml = ownedSeeds.map(s => `
      <button type="button" class="farm-seed-pick-btn" data-seed-id="${s.id}" style="display:flex;align-items:center;justify-content:space-between;gap:12px;width:100%;padding:10px 14px;border-radius:50px;border:2.5px solid #0f8e83;background:#e6f9f6;color:#794f27;font-family:Nunito,Outfit,sans-serif;font-weight:800;font-size:14px;cursor:var(--animal-cursor-pointer,pointer);box-shadow:0 3px 0 0 #0f8e83;">
        <span style="display:flex;align-items:center;gap:10px;">
          <img src="${s.icon}" alt="" width="26" height="26" style="object-fit:contain;" />
          <span style="text-align:left;">
            <span style="display:block;line-height:1.15;">${s.name}</span>
            <span style="display:block;font-size:11px;font-weight:700;color:#725d42;">Cresce em ${s.growSeconds}s regada</span>
          </span>
        </span>
        <span style="padding:3px 10px;border-radius:50px;background:#fdfbf7;border:1.5px solid #0f8e83;color:#0f8e83;font-size:12px;font-weight:900;">x${s.count}</span>
      </button>
    `).join('');

    overlay.innerHTML = `
      <div style="width:100%;max-width:380px;background:#fdfbf7;border:4px solid #7a583e;border-radius:24px;padding:18px 20px;box-shadow:0 10px 0 0 rgba(92,60,38,0.32);font-family:Nunito,Outfit,sans-serif;color:#794f27;">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px;">
          <div style="display:flex;align-items:center;gap:8px;">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#0f8e83" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22v-9"/><path d="M12 13C7 13 4 9 4 4c5 0 8 3 8 9Z"/><path d="M12 13c5 0 8-4 8-9-5 0-8 3-8 9Z"/></svg>
            <h3 style="margin:0;font-size:18px;font-weight:900;color:#794f27;">Escolher Semente</h3>
          </div>
          <button type="button" id="farm-seed-close-btn" aria-label="Fechar" style="width:34px;height:34px;border-radius:50px;border:none;background:#ea580c;color:#fdfbf7;cursor:var(--animal-cursor-pointer,pointer);box-shadow:0 3px 0 0 #9a3412;display:flex;align-items:center;justify-content:center;">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
          </button>
        </div>
        <p style="margin:0 0 12px;font-size:12.5px;font-weight:700;color:#725d42;">Plante no canteiro e depois use uma skill de água do seu dragão para regar.</p>
        <div style="display:flex;flex-direction:column;gap:9px;">${rowsHtml}</div>
      </div>
    `;

    const close = () => {
      soundFX.playPop(0.92);
      overlay.remove();
    };
    overlay.querySelector('#farm-seed-close-btn')?.addEventListener('click', close);
    overlay.addEventListener('click', (e) => { if (e.target === overlay) close(); });
    overlay.querySelectorAll('.farm-seed-pick-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const sid = btn.getAttribute('data-seed-id');
        overlay.remove();
        const res = this.farmingSystem.plantSeedAt(plot.tx, plot.ty, sid, this.inventorySystem);
        if (res.success) {
          this.showToast(res.message, 3200);
          this.triggerAutoSave?.();
        } else if (res.reason) {
          soundFX.playErrorBuzz?.();
          this.showToast(res.reason, 2600);
        }
      });
    });

    document.body.appendChild(overlay);
    soundFX.playPop(1.1);
  }

  startHeroNpcBattleFromDialogue(npcData) {
    if (!npcData || !this.battleArena) return;
    const npcId = npcData.id || npcData.tileId;
    if (!isHeroNpcId(npcId)) return;
    if (isBattleMovementLocked(this.player, this.dragonManager)) {
      this.showToast('Não é possível batalhar durante o deslizamento ou puzzle.', 3200);
      return;
    }
    if (!this.dragonManager?.getActiveDragon?.()) {
      this.showToast('Você precisa de um dragão para entrar em batalha!', 3200);
      return;
    }

    if (this.battleArena.isNpcOnCooldown(npcId)) {
      const rem = this.battleArena.getNpcCooldownRemainingSec(npcId);
      this.showToast(`${npcData.name || 'Este herói'} está descansando após o último duelo (${rem}s).`, 3200);
      return;
    }

    const liveNpc = npcData.entityRef || (this.npcManager?.entities
      ? Array.from(this.npcManager.entities.values()).find(e => e.id === npcId || e.name === npcData.name)
      : null);

    if (!liveNpc) {
      this.showToast('Não foi possível iniciar o duelo agora.', 2400);
      return;
    }

    this.battleArena.startNpcHeroBattle(liveNpc, this.player, this.dragonManager, this.camera);
  }

  updateBattleArenaHUD() {
    if (!this.battleArena?.isActive()) return;
    const active = this.dragonManager?.getActiveDragon();
    const oppInfo = this.battleArena.getOpponentDisplayInfo();
    if (!oppInfo) return;

    // Player side
    const pName = document.getElementById('battle-player-name');
    const pSub = document.getElementById('battle-player-sub');
    const pHpFill = document.getElementById('battle-player-hp-fill');
    const pHpTrail = document.getElementById('battle-player-hp-trail');
    const pHpText = document.getElementById('battle-player-hp-text');
    const pEnFill = document.getElementById('battle-player-energy-fill');
    const vignette = document.getElementById('battle-low-hp-vignette');

    if (active) {
      const pHp = Math.max(0, Math.round(active.hp ?? 0));
      const pMaxHp = Math.max(1, Math.round(active.maxHp || 100));
      const pPct = Math.max(0, Math.min(100, (pHp / pMaxHp) * 100));
      const pEnPct = Math.max(0, Math.min(100, ((active.energy ?? 100) / (active.maxEnergy || 100)) * 100));

      if (pName) pName.textContent = (active.name || 'Seu Dragão').split(',')[0];
      if (pSub) pSub.textContent = `Nv. ${active.level || 1} • ${active.element || 'Dragão'}`;
      if (pHpFill) {
        pHpFill.style.width = `${pPct}%`;
        pHpFill.classList.toggle('low', pPct <= 30);
      }
      if (pHpTrail) pHpTrail.style.width = `${pPct}%`;
      if (pHpText) pHpText.textContent = `${pHp} / ${pMaxHp}`;
      if (pEnFill) pEnFill.style.width = `${pEnPct}%`;
      if (vignette) vignette.classList.toggle('active', pPct > 0 && pPct <= 30);
    } else if (vignette) {
      vignette.classList.toggle('active', this.player?.clothingState === 'undressed');
    }

    // Opponent side
    const oName = document.getElementById('battle-opp-name');
    const oSub = document.getElementById('battle-opp-sub');
    const oHpFill = document.getElementById('battle-opp-hp-fill');
    const oHpTrail = document.getElementById('battle-opp-hp-trail');
    const oHpText = document.getElementById('battle-opp-hp-text');
    const oEnFill = document.getElementById('battle-opp-energy-fill');

    const oPct = Math.max(0, Math.min(100, (oppInfo.hp / oppInfo.maxHp) * 100));
    const oEnPct = Math.max(0, Math.min(100, (oppInfo.energy / oppInfo.maxEnergy) * 100));

    if (oName) oName.textContent = oppInfo.name;
    if (oSub) oSub.textContent = oppInfo.subtitle;
    if (oHpFill) oHpFill.style.width = `${oPct}%`;
    if (oHpTrail) oHpTrail.style.width = `${oPct}%`;
    if (oHpText) oHpText.textContent = `${oppInfo.hp} / ${oppInfo.maxHp}`;
    if (oEnFill) oEnFill.style.width = `${oEnPct}%`;
  }

  findNearbyDragon(worldX, worldY, radius = 100) {
    // O jogador só pode interagir com o seu próprio dragão companheiro (nunca com dragões da natureza)
    if (this.dragonManager && this.dragonManager.mode === 'follow') {
      const activeCompanion = this.dragonManager.getActiveDragon();
      if (activeCompanion) {
        const compX = (this.dragonManager.x !== undefined ? this.dragonManager.x : worldX) + 32;
        const compY = (this.dragonManager.y !== undefined ? this.dragonManager.y : worldY) + 32;
        const dist = Math.hypot(compX - (worldX + 32), compY - (worldY + 32));
        if (dist <= radius) {
          return {
            ...activeCompanion,
            isCompanion: true,
            worldX: this.dragonManager.x ?? worldX,
            worldY: this.dragonManager.y ?? worldY,
            tx: Math.floor((this.dragonManager.x ?? worldX) / 64),
            ty: Math.floor((this.dragonManager.y ?? worldY) / 64)
          };
        }
      }
    }
    return null;
  }

  findNearbyPlacedNest(worldX, worldY, radius = 90) {
    if (!this.tileMap || !this.tileMap.layers) return null;
    let nearest = null;
    let minDistance = radius;

    const EGG_ITEM_TO_SPECIES = {
      dragon_egg_earth: 'dragon_land_boulder',
      dragon_egg_tide: 'dragon_water_coral',
      dragon_egg_wind: 'dragon_fly_zephyr',
      struct_dragon_nest_abyss: 'dragon_water_abyss'
    };

    const layersToCheck = ['characters', 'solid', 'decor', 'ground'];
    for (const layerName of layersToCheck) {
      const layer = this.tileMap.layers[layerName];
      if (!layer) continue;

      for (const [key, cell] of layer.entries()) {
        const tileId = (typeof cell === 'object' && cell !== null) ? cell.tileId : (typeof cell === 'string' ? cell : null);
        if (tileId && (tileId.includes('nest') || tileId.includes('incubator') || tileId.includes('egg'))) {
          const [tx, ty] = key.split(',').map(Number);
          if (this.isTileUnderConstruction(layerName, tx, ty, cell)) continue;
          const objWorldX = tx * 64 + 32;
          const objWorldY = ty * 64 + 32;
          const dist = Math.hypot(objWorldX - (worldX + 32), objWorldY - (worldY + 32));
          if (dist <= minDistance) {
            minDistance = dist;
            const meta = this.assetLoader.getTileMetadata(tileId);
            const overrideEggType = (typeof cell === 'object' && cell?.eggOverride) ? cell.eggOverride : null;
            const resolvedEggType = overrideEggType || meta?.eggType || EGG_ITEM_TO_SPECIES[tileId] || 'dragon_fly_solar';
            const speciesData = DRAGON_CATALOG.find(d => d.id === resolvedEggType) || DRAGON_CATALOG[0];
            nearest = {
              id: key,
              tileId,
              layerName,
              name: overrideEggType ? `Ninho de ${speciesData.name}` : (meta?.name || 'Ninho de Dragão'),
              tx,
              ty,
              worldX: tx * 64,
              worldY: ty * 64,
              eggType: resolvedEggType,
              eggName: overrideEggType ? `Ovo de ${speciesData.name}` : (meta?.eggName || `Ovo de ${speciesData.name}`),
              eggIcon: meta?.eggIcon || 'solar',
              speciesData
            };
          }
        }
      }
    }
    return nearest;
  }

  interactWithPlacedNest(nest) {
    if (!nest || (nest.layerName && this.isTileUnderConstruction(nest.layerName, nest.tx, nest.ty))) return;
    const nestRes = this.dragonManager.interactWithNest(nest.id, nest);
    if (nestRes.hatched) {
      this.openEggHatchModal(nestRes.speciesData, nest);
    } else {
      this.showToast(nestRes.message || nestRes.reason);
    }
  }

  syncPlayerHousing({ announce = false } = {}) {
    if (!this.storyManager || !this.tileMap) return null;
    const completed = this.blocklySystem?.completedLessons;
    const stage = migrateHousingStage({
      savedStage: this.storyManager.housingStage,
      completedLessons: completed,
      tutorialCompleted: Boolean(this.player?.tutorialCompleted)
    });
    const previous = this.storyManager.housingStage;
    this.storyManager.housingStage = stage;
    // Reforço herda a decoração da tenda pequena (interior só ganha espaço)
    if (stage === 'tent_reinforced' && this.indoorSceneManager &&
        !this.indoorSceneManager.savedIndoorMaps.has('player_tent_reinforced') &&
        this.indoorSceneManager.savedIndoorMaps.has('player_tent')) {
      this.indoorSceneManager.savedIndoorMaps.set('player_tent_reinforced',
        JSON.parse(JSON.stringify(this.indoorSceneManager.savedIndoorMaps.get('player_tent'))));
    }
    const overworld = this.indoorSceneManager?.isIndoor
      ? null : this.tileMap;
    if (overworld) syncHousingStructure(overworld, stage);
    if (announce && previous && previous !== stage) {
      if (stage === 'tent_reinforced') this.showToast('Sua tenda foi reforçada e ganhou mais espaço por dentro!', 5200);
      if (stage === 'house') this.showToast('Sua tenda virou uma casa de verdade! Entre para ver seu interior restaurado.', 6200);
    }
    return stage;
  }

  resolveTentSceneForTile(tx, ty, isIgloo = false) {
    // Match tent/igloo to the closest NPC so each NPC has a personalized interior!
    const npcToScene = {
      npc_owl_professor: 'tent_arquimedes',
      npc_bull_blacksmith: 'tent_brutus',
      char_wolf_hunter_m: 'tent_ragnar',
      char_wolf_hunter_f: 'tent_lyra',
      npc_penguin_angler: 'igloo_pingo',
      char_bat_vampire_m: 'igloo_vlad',
      char_bat_vampire_f: 'igloo_carmilla'
    };
    let bestScene = isIgloo ? 'igloo_polar' : 'tent_adventurer';
    let bestDist = 8;
    const chars = this.tileMap?.layers?.characters;
    if (chars) {
      for (const [k, c] of chars.entries()) {
        if (!c || !npcToScene[c.tileId]) continue;
        const [cx, cy] = k.split(',').map(Number);
        const d = Math.hypot(cx - tx, cy - ty);
        if (d < bestDist) {
          bestDist = d;
          bestScene = npcToScene[c.tileId];
        }
      }
    }
    return bestScene;
  }

  updateHouseExpansionHUD() {
    let pill = document.getElementById('house-expand-hud-pill');
    const mountBtn = document.getElementById('btn-quick-mount');
    const isIndoor = Boolean(this.indoorSceneManager?.isIndoor);
    const inOwnHouse = Boolean(isIndoor && this.indoorSceneManager?.activeSceneId === 'house');

    // Oculta o botão de Voar/Montar sempre que estiver dentro de casa, tenda ou caverna
    if (mountBtn) {
      mountBtn.style.display = isIndoor ? 'none' : '';
    }

    if (!inOwnHouse || !this.indoorSceneManager?.canExpandAnyWing?.()) {
      if (pill) pill.remove();
      return;
    }

    if (!pill) {
      pill = document.createElement('button');
      pill.id = 'house-expand-hud-pill';
      pill.type = 'button';
      if (mountBtn) {
        pill.className = mountBtn.className.replace(/\bmounted\b|\bdisabled\b/g, '').trim();
        pill.style.cssText = 'display:inline-flex;align-items:center;gap:8px;cursor:var(--animal-cursor-pointer,pointer);';
        mountBtn.parentElement?.insertBefore(pill, mountBtn.nextSibling);
      } else {
        pill.style.cssText = 'position:fixed;bottom:22px;right:22px;z-index:9200;display:flex;align-items:center;gap:8px;padding:10px 18px;border-radius:50px;border:3px solid #7a583e;background:#fdfbf7;color:#794f27;font-family:Nunito,Outfit,sans-serif;font-weight:900;font-size:13px;cursor:var(--animal-cursor-pointer,pointer);box-shadow:0 4px 0 0 #5c3c26;';
        document.body.appendChild(pill);
      }
      pill.addEventListener('click', () => {
        if (this.isAnyModalOpen()) return;
        soundFX.playPop(1.15);
        this.openHouseExpansionModal();
      });
    }
    pill.innerHTML = `
      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><line x1="12" y1="11" x2="12" y2="17"/><line x1="9" y1="14" x2="15" y2="14"/></svg>
      <span>Expandir Cômodos</span>
    `;
  }

  openHouseExpansionModal() {
    const existing = document.getElementById('house-expansion-modal');
    if (existing) existing.remove();

    const mgr = this.indoorSceneManager;
    if (!mgr) return;

    const overlay = document.createElement('div');
    overlay.id = 'house-expansion-modal';
    overlay.style.cssText = 'position:fixed;inset:0;background:rgba(45,30,18,0.58);z-index:9998;display:flex;align-items:center;justify-content:center;padding:16px;font-family:Nunito,Outfit,sans-serif;';

    const renderBody = () => {
      const gold = this.blocklySystem?.playerGold || 0;
      const wings = [
        { dir: 'left', label: 'Ala Esquerda (Oeste)', level: mgr.houseWings.left || 0 },
        { dir: 'north', label: 'Ala Superior (Norte)', level: mgr.houseWings.north || 0 },
        { dir: 'right', label: 'Ala Direita (Leste)', level: mgr.houseWings.right || 0 }
      ];

      const rowsHtml = wings.map(w => {
        const isMax = w.level >= 2;
        const cost = w.level === 0 ? 250 : 400;
        const canAfford = gold >= cost;
        const subtitle = w.level === 0
          ? 'Sem cômodo • Construir novo cômodo (6×6)'
          : w.level === 1
            ? 'Cômodo pequeno (6×6) • Ampliar para tamanho completo (10×8)'
            : 'Cômodo completo (10×8) concluído';
        const btnHtml = isMax
          ? `<span style="padding:7px 14px;border-radius:50px;background:#e6f9f6;color:#0f8e83;border:2px solid #19c8b9;font-size:12px;font-weight:800;">Máximo</span>`
          : `<button class="house-wing-btn" data-dir="${w.dir}" style="padding:8px 16px;border-radius:50px;border:none;background:${canAfford ? '#19c8b9' : '#d6cbb8'};color:#fdfbf7;font-family:Nunito,sans-serif;font-weight:900;font-size:13px;cursor:var(--animal-cursor-pointer,pointer);box-shadow:0 4px 0 0 ${canAfford ? '#0f8e83' : '#a89b84'};white-space:nowrap;">${w.level === 0 ? 'Construir' : 'Ampliar'} · ${getCoinIconHtml(14)} ${cost}</button>`;

        return `
          <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 14px;border-radius:16px;background:#f7f3df;border:2px solid #d8ccb6;">
            <div>
              <div style="font-size:15px;font-weight:900;color:#794f27;">${w.label}</div>
              <div style="font-size:12px;font-weight:700;color:#725d42;">${subtitle}</div>
            </div>
            ${btnHtml}
          </div>`;
      }).join('');

      overlay.innerHTML = `
        <div style="width:100%;max-width:480px;background:#fdfbf7;border:4px solid #7a583e;border-radius:24px;padding:22px 24px;box-shadow:0 10px 0 0 rgba(92,60,38,0.28);color:#794f27;">
          <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px;">
            <h3 style="margin:0;font-family:var(--animal-font-title, 'Nunito', 'Outfit', sans-serif);font-size:20px;font-weight:800;color:#794f27;">Expandir Casa</h3>
            <button id="house-exp-close" aria-label="Fechar" style="width:36px;height:36px;border-radius:50px;border:none;background:#f3ede0;color:#794f27;cursor:var(--animal-cursor-pointer,pointer);box-shadow:0 3px 0 0 #c4b89e;display:flex;align-items:center;justify-content:center;">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
            </button>
          </div>
          <div style="display:flex;align-items:center;justify-content:space-between;padding:8px 14px;border-radius:50px;background:#e6f9f6;border:2px solid #19c8b9;margin-bottom:14px;font-size:13px;font-weight:800;color:#0f8e83;">
            <span>Suas Moedas</span>
            <span style="display:inline-flex;align-items:center;gap:5px;">${getCoinIconHtml(15)} ${gold} moedas</span>
          </div>
          <div style="display:flex;flex-direction:column;gap:10px;">${rowsHtml}</div>
        </div>`;

      overlay.querySelector('#house-exp-close')?.addEventListener('click', () => {
        soundFX.playPop(0.95);
        overlay.remove();
      });

      overlay.querySelectorAll('.house-wing-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          const dir = btn.getAttribute('data-dir');
          const res = mgr.expandHouseWing(dir, this.tileMap, this.player, this.blocklySystem);
          if (res?.success) {
            soundFX.playPop(1.3);
            this.showToast(res.message, 4000);
            this.updateGlobalWalletPills?.();
            this.triggerAutoSave?.();
            this.updateHouseExpansionHUD();
            renderBody();
          } else if (res?.reason) {
            soundFX.playPop(0.75);
            this.showToast(res.reason, 3200);
          }
        });
      });
    };

    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) {
        soundFX.playPop(0.95);
        overlay.remove();
      }
    });

    renderBody();
    document.body.appendChild(overlay);
  }

  checkAutoEnterHouseOrTent() {
    if (!this.tileMap || !this.player || this.mode !== 'play') return;
    if (this.battleArena?.isActive?.()) return;
    if (this.player.isDialogueActive || this.dragonManager?.isMounted?.()) return;
    const now = performance.now();
    if (this._indoorAutoEnterCooldownUntil && now < this._indoorAutoEnterCooldownUntil) return;

    const ts = this.tileMap.tileSize || 64;

    // Auto-exit when walking onto the Exit Doormat inside any house, tent, or cave!
    if (this.indoorSceneManager?.isIndoor) {
      if (this.indoorSceneManager.isPlayerAtExit(this.player, ts)) {
        this._indoorAutoEnterCooldownUntil = now + 2000;
        soundFX.playPop(0.95);
        this.indoorSceneManager.exitIndoor(this.tileMap, this.player, () => {
          this._indoorAutoEnterCooldownUntil = performance.now() + 1800;
          this.syncPlayerHousing?.();
          this.camera.follow(this.player.x + 32, this.player.y + 32, 1.0);
          this.updateHouseExpansionHUD?.();
          this.updateInventoryUI?.();
          this.triggerAutoSave?.();
        });
      }
      return;
    }

    const px = this.player.x + 32;
    const py = this.player.y + 44;
    const ptx = Math.floor(px / ts);
    const pty = Math.floor(py / ts);

    // 1. Prioridade máxima: Colisores de Entrada ajustáveis pelo Admin (collider_door_house / collider_door_tent)
    const doorCol = this.tileMap.getTile('colliders', ptx, pty);
    if (doorCol && (doorCol.tileId === 'collider_door_house' || doorCol.tileId === 'collider_door_tent')) {
      if (this.isTileUnderConstruction('solid', ptx, pty) || this.isTileUnderConstruction('solid', ptx, pty - 1)) return;
      const nearIgloo = this.tileMap.getTile('solid', ptx, pty - 1)?.tileId === 'struct_polar_igloo';
      const housingScene = housingSceneForStage(this.storyManager?.housingStage);
      const nearHousing = Math.abs(ptx - HOUSING_TENT_ROOT.tx) <= 2 && Math.abs(pty - HOUSING_TENT_ROOT.ty) <= 3;
      const targetScene = (housingScene && nearHousing) ? housingScene
        : doorCol.tileId === 'collider_door_tent'
          ? this.resolveTentSceneForTile(ptx, pty, nearIgloo)
          : 'house';
      this._indoorAutoEnterCooldownUntil = now + 2000;
      soundFX.playPop(1.05);
      this.indoorSceneManager?.enterIndoor(targetScene, this.tileMap, this.player, () => {
        this._indoorAutoEnterCooldownUntil = performance.now() + 1800;
        this.camera.follow(this.player.x + 32, this.player.y + 32, 1.0);
        this.updateHouseExpansionHUD?.();
        this.updateInventoryUI?.();
      });
      return;
    }

    const housingCellNorth = this.tileMap.getTile('solid', ptx, pty - 1);
    const housingScene = housingFrontDoorScene({
      stage: this.storyManager?.housingStage, playerTx: ptx, playerTy: pty, cellNorth: housingCellNorth
    });
    if (housingScene && !this.isTileUnderConstruction('solid', ptx, pty - 1, housingCellNorth)) {
      this._indoorAutoEnterCooldownUntil = now + 2000;
      soundFX.playPop(1.05);
      this.indoorSceneManager?.enterIndoor(housingScene, this.tileMap, this.player, () => {
        this._indoorAutoEnterCooldownUntil = performance.now() + 1800;
        this.camera.follow(this.player.x + 32, this.player.y + 32, 1.0);
        this.updateHouseExpansionHUD?.();
        this.updateInventoryUI?.();
      });
      return;
    }

    // 2. Fallback automático SOMENTE se não houver collider_door_* personalizado perto da construção
    //    e SOMENTE na porta frontal (centro inferior da casa/tenda/iglu), nunca nas laterais ou costas!
    let hasCustomDoorNearby = false;
    for (let cy = pty - 3; cy <= pty + 3 && !hasCustomDoorNearby; cy++) {
      for (let cx = ptx - 3; cx <= ptx + 3 && !hasCustomDoorNearby; cx++) {
        const dc = this.tileMap.getTile('colliders', cx, cy);
        if (dc && (dc.tileId === 'collider_door_house' || dc.tileId === 'collider_door_tent')) {
          hasCustomDoorNearby = true;
        }
      }
    }
    if (hasCustomDoorNearby) return;

    const cellNorth = this.tileMap.getTile('solid', ptx, pty - 1);
    if (cellNorth && cellNorth.tileId && !this.isTileUnderConstruction('solid', ptx, pty - 1, cellNorth)) {
      const tid = String(cellNorth.tileId);
      const isPlayerHouse = tid === 'house-1' || tid === 'prop_house_cottage' || tid === 'struct_cromos_shop' || cellNorth.indoorTarget === 'house';
      const isTent = tid === 'prop_tent_adventurer';
      const isIgloo = tid === 'struct_polar_igloo';
      if (isPlayerHouse || isTent || isIgloo) {
        const rx = cellNorth.rootX ?? ptx;
        const ry = cellNorth.rootY ?? (pty - 1);
        const isFrontDoor = isPlayerHouse
          ? (ptx === rx + 1 && (pty - 1) === ry + 2)
          : ((ptx === rx || ptx === rx + 1) && (pty - 1) >= ry + 1);
        if (isFrontDoor) {
          const targetScene = cellNorth.extraProps?.playerHousing
          ? (housingSceneForStage(cellNorth.extraProps.playerHousing) || 'player_tent')
          : (isTent || isIgloo) ? this.resolveTentSceneForTile(ptx, pty - 1, isIgloo) : 'house';
          this._indoorAutoEnterCooldownUntil = now + 2000;
          soundFX.playPop(1.05);
          this.indoorSceneManager?.enterIndoor(targetScene, this.tileMap, this.player, () => {
            this._indoorAutoEnterCooldownUntil = performance.now() + 1800;
            this.camera.follow(this.player.x + 32, this.player.y + 32, 1.0);
            this.updateHouseExpansionHUD?.();
            this.updateInventoryUI?.();
          });
          return;
        }
      }
    }
  }

  interactWithDragon(dragon) {
    // Apenas o dragão companheiro do próprio jogador pode ser interagido (clicando nele)
    if (!dragon || !dragon.isCompanion) return;
    this.checkPurposeByAction('apito');

    const existing = document.getElementById('dragon-quick-action-menu');
    if (existing) existing.remove();

    soundFX.playPop(1.15);

    const DRAGON_FOOD_META = [
      { id: 'sea_bass', name: 'Robalo Fresco', icon: 'assets/ilha-lua/icones/sea_bass.svg' },
      { id: 'item_energy_berry', name: 'Fruta Energética', icon: 'assets/ilha-lua/icones/item_energy_berry.svg' },
      { id: 'magic_flower', name: 'Flor Astral', icon: 'assets/ilha-lua/icones/magic_flower.svg' },
      { id: 'seed_berry_bush', name: 'Frutas Silvestres', icon: 'assets/ilha-lua/icones/seed_berry_bush.svg' },
      { id: 'soft_hay', name: 'Feno Fresco', icon: 'assets/ilha-lua/icones/soft_hay.svg' }
    ];

    // Calculate dragon's current screen position so the 3 bubbles float directly above it
    const rect = this.canvas.getBoundingClientRect();
    const wx = (this.dragonManager?.mode === 'mounted' ? this.player.x : (this.dragonManager?.x ?? this.player.x)) + 32;
    const wy = (this.dragonManager?.mode === 'mounted' ? this.player.y : (this.dragonManager?.y ?? this.player.y)) + 8;
    const screenPt = this.camera?.worldToScreen ? this.camera.worldToScreen(wx, wy) : { x: rect.width / 2, y: rect.height / 2 };
    const anchorX = Math.max(120, Math.min(window.innerWidth - 120, rect.left + screenPt.x));
    const anchorY = Math.max(115, Math.min(window.innerHeight - 90, rect.top + screenPt.y));

    const overlay = document.createElement('div');
    overlay.id = 'dragon-quick-action-menu';
    overlay.style.cssText = 'position:fixed;inset:0;z-index:9996;background:transparent;font-family:Nunito,Outfit,sans-serif;';

    const cluster = document.createElement('div');
    cluster.style.cssText = `position:fixed;left:${anchorX}px;top:${anchorY}px;transform:translate(-50%,0);pointer-events:auto;`;

    const renderMainIcons = () => {
      if (!document.getElementById('dragon-bubble-anim-styles')) {
        const st = document.createElement('style');
        st.id = 'dragon-bubble-anim-styles';
        st.textContent = `
          @keyframes dqBubblePopIn {
            0% { opacity: 0; transform: scale(0.45) translateY(10px); }
            70% { opacity: 1; transform: scale(1.12) translateY(-2px); }
            100% { opacity: 1; transform: scale(1) translateY(0); }
          }
          .dq-bubble-btn {
            animation: dqBubblePopIn 0.22s cubic-bezier(0.22, 1, 0.36, 1) backwards;
            transition: transform 0.14s cubic-bezier(0.22, 1, 0.36, 1), filter 0.14s ease !important;
          }
          .dq-bubble-btn:hover {
            transform: scale(1.18) translateY(-4px) !important;
            filter: brightness(1.06);
          }
          .dq-bubble-btn:active {
            transform: scale(0.95) translateY(2px) !important;
          }
        `;
        document.head.appendChild(st);
      }
      cluster.innerHTML = `
        <div style="position:relative;width:0;height:0;">
          <!-- Left bubble: Heart -->
          <button id="dq-heart-btn" class="dq-bubble-btn" title="Carinho" aria-label="Carinho" style="animation-delay:0ms;position:absolute;left:-76px;top:-48px;width:48px;height:48px;border-radius:50%;border:3px solid #7a583e;background:#fee2e2;color:#ef4444;cursor:var(--animal-cursor-pointer,pointer);box-shadow:0 4px 0 0 #dc2626;display:flex;align-items:center;justify-content:center;">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>
          </button>
          <!-- Center-up bubble: Food (elevated higher!) -->
          <button id="dq-food-btn" class="dq-bubble-btn" title="Alimentar" aria-label="Alimentar" style="animation-delay:45ms;position:absolute;left:-25px;top:-78px;width:50px;height:50px;border-radius:50%;border:3px solid #7a583e;background:#fef3c7;color:#ea580c;cursor:var(--animal-cursor-pointer,pointer);box-shadow:0 4px 0 0 #d97706;display:flex;align-items:center;justify-content:center;">
            <svg width="25" height="25" viewBox="0 0 24 24" fill="currentColor"><path d="M12 20.94c1.5 0 2.75 1.06 4 1.06 3 0 6-8 6-12.22A4.91 4.91 0 0 0 17 5c-2.22 0-3.2 1.5-5 1.5S9.22 5 7 5a4.91 4.91 0 0 0-5 4.78C2 14 5 22 8 22c1.25 0 2.5-1.06 4-1.06z"/><path d="M12 5c0-1.8.8-3 2-3.5" stroke="#15803d" stroke-width="2.4" stroke-linecap="round" fill="none"/></svg>
          </button>
          <!-- Right bubble: Info (!) -->
          <button id="dq-info-btn" class="dq-bubble-btn" title="Informações do Dragão" aria-label="Informações" style="animation-delay:90ms;position:absolute;left:28px;top:-48px;width:48px;height:48px;border-radius:50%;border:3px solid #7a583e;background:#e6f9f6;color:#0f8e83;cursor:var(--animal-cursor-pointer,pointer);box-shadow:0 4px 0 0 #0f8e83;display:flex;align-items:center;justify-content:center;">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="12" r="10"/><rect x="10.8" y="6.5" width="2.4" height="7" rx="1.2" fill="#fdfbf7"/><circle cx="12" cy="16.8" r="1.4" fill="#fdfbf7"/></svg>
          </button>
        </div>
      `;
      cluster.querySelectorAll('.dq-bubble-btn').forEach(b => {
        b.addEventListener('mouseenter', () => soundFX.playPop(1.35));
      });

      cluster.querySelector('#dq-heart-btn')?.addEventListener('click', () => {
        overlay.remove();
        const fxX = (this.dragonManager?.mode === 'mounted' ? this.player.x : (this.dragonManager?.x ?? this.player.x)) + 32;
        const fxY = (this.dragonManager?.mode === 'mounted' ? this.player.y : (this.dragonManager?.y ?? this.player.y)) + 16;
        this.dragonManager?.spawnPetHearts?.(fxX, fxY);
      });

      cluster.querySelector('#dq-food-btn')?.addEventListener('click', () => {
        soundFX.playPop(1.1);
        renderFoodPicker();
      });

      cluster.querySelector('#dq-info-btn')?.addEventListener('click', () => {
        soundFX.playPop(1.1);
        overlay.remove();
        // Kit Inicial de Sementes da Flora dos Brotos para a Horta da Ilha Lua!
    if (npc.id === 'npc_rabbit_farmer' && this.farmingSystem && !this.farmingSystem.hasClaimedStarterSeeds) {
      this.farmingSystem.hasClaimedStarterSeeds = true;
      const starterSeeds = [
        { id: 'seed_wheat_packet', count: 2 },
        { id: 'seed_berry_bush', count: 2 },
        { id: 'pumpkin_seed', count: 1 }
      ];
      for (const st of starterSeeds) {
        const meta = FARM_SEEDS[st.id];
        if (meta) {
          this.inventorySystem?.addItem(meta.id, st.count, {
            name: meta.name,
            category: 'nature',
            iconKey: 'seed',
            desc: meta.desc
          });
        }
      }
      soundFX.playSuccess?.();
      this.showToast('Flora dos Brotos presenteou você com sementes para a Horta da Ilha Lua! Plante nos canteiros e regue com skill de água.', 5200);
      this.triggerAutoSave?.();
    }

    this.player.isDialogueActive = true;
        this.player.resetKeys();
        this.activeDialogueNPC = dragon;
        this.dialogueSystem.openDragonConversation(dragon, this.dragonManager, {
          onPet: () => {},
          onRecruit: () => {}
        });
      });
    };

    const renderFoodPicker = () => {
      const ownedFoods = DRAGON_FOOD_META
        .map(f => ({ ...f, count: this.inventorySystem?.getItemCount?.(f.id) || 0 }))
        .filter(f => f.count > 0);

      const itemsHtml = ownedFoods.length > 0
        ? ownedFoods.map(f => `
            <button class="dq-pick-food" data-food-id="${f.id}" data-food-icon="${f.icon}" style="display:flex;align-items:center;justify-content:space-between;gap:10px;width:100%;padding:7px 12px;border-radius:50px;border:2px solid #0f8e83;background:#e6f9f6;color:#794f27;font-family:Nunito,sans-serif;font-weight:800;font-size:13px;cursor:var(--animal-cursor-pointer,pointer);box-shadow:0 3px 0 0 #0f8e83;">
              <span style="display:flex;align-items:center;gap:8px;">
                <img src="${f.icon}" alt="" width="22" height="22" style="object-fit:contain;"/>
                <span>${f.name}</span>
              </span>
              <span style="padding:2px 8px;border-radius:50px;background:#fdfbf7;border:1.5px solid #0f8e83;color:#0f8e83;font-size:12px;">x${f.count}</span>
            </button>`).join('')
        : `<div style="font-size:12px;font-weight:700;color:#8a7b66;text-align:center;padding:6px 4px;">Sem comidas na mochila!</div>`;

      cluster.innerHTML = `
        <div style="transform:translateY(-100%);margin-top:-18px;background:#fdfbf7;border:3px solid #7a583e;border-radius:20px;padding:12px 14px;box-shadow:0 6px 0 0 rgba(92,60,38,0.28);display:flex;flex-direction:column;gap:7px;width:225px;">
          ${itemsHtml}
          <button id="dq-back-btn" style="margin-top:2px;padding:6px 12px;border-radius:50px;border:none;background:#f3ede0;color:#794f27;font-family:Nunito,sans-serif;font-weight:800;font-size:12px;cursor:var(--animal-cursor-pointer,pointer);box-shadow:0 3px 0 0 #c4b89e;">Voltar</button>
        </div>
      `;

      cluster.querySelector('#dq-back-btn')?.addEventListener('click', () => {
        soundFX.playPop(0.95);
        renderMainIcons();
      });

      cluster.querySelectorAll('.dq-pick-food').forEach(btn => {
        btn.addEventListener('click', () => {
          const fid = btn.getAttribute('data-food-id');
          const ficon = btn.getAttribute('data-food-icon');
          overlay.remove();
          const res = this.dragonManager?.feedActiveDragon?.(fid, this.inventorySystem);
          if (res?.success && fid === 'item_energy_berry') this.checkPurposeByAction('alimentar_dragao');
          if (res?.success) {
            this.dragonManager?.spawnFoodChompAnimation?.(fid, ficon);
            this.showToast(res.message, 3000);
            this.updateInventoryUI?.();
          } else if (res?.reason) {
            soundFX.playPop(0.8);
            this.showToast(res.reason, 2600);
          }
        });
      });
    };

    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) {
        soundFX.playPop(0.95);
        overlay.remove();
      }
    });

    renderMainIcons();
    overlay.appendChild(cluster);
    document.body.appendChild(overlay);
  }

  handleAccessFeature(featureId, npcData) {
    switch (featureId) {
      case 'feature_lua_terminal': {
        const codingModal = document.getElementById('coding-modal') || document.getElementById('coding-studio-modal');
        if (codingModal) codingModal.style.display = 'flex';
        break;
      }
      case 'feature_furniture_crafting':
      case 'feature_tier2_forge': {
        if (this.openCraftingModal) this.openCraftingModal();
        break;
      }
      case 'feature_farming_system': {
        if (this.openBackpackModal) this.openBackpackModal();
        this.showToast('Agricultura Ativa: use o poder do seu dragão nos canteiros da ilha!');
        break;
      }
      case 'feature_fishing_minigame': {
        this.showToast('Pesca: monte um dragão aquático e aproxime-se das margens ou recifes.');
        break;
      }
      case 'feature_water_mount': {
        this.showToast('Montaria Aquática: Pressione [R] sobre a água para surfar com seu dragão!');
        break;
      }
      case 'feature_fast_travel_ferry': {
        this.showToast('Balsa e Viagem Rápida: Travessia entre os portos autorizada!');
        break;
      }
      case 'feature_color_dye_studio': {
        this.cromosShop?.open('outfits');
        break;
      }
      case 'feature_mythic_flight': {
        this.showToast('Voo Mítico dos Dragões: Elevação máxima autorizada sobre a Ilha Lua!');
        break;
      }
      default: {
        this.showToast(`Recurso ${npcData.unlockedTitle || featureId} pronto para uso!`);
        break;
      }
    }
  }

  setupChatSystem() {
    const chatBar = document.getElementById('game-chat-bar');
    const chatInput = document.getElementById('game-chat-input');
    const sendBtn = document.getElementById('btn-send-chat');

    const toggleChat = () => {
      if (this.mode !== 'play') return;
      const isVisible = chatBar.style.display !== 'none';
      if (isVisible) {
        chatBar.style.display = 'none';
        chatInput.blur();
        this.canvas.focus();
      } else {
        if (this.isAnyModalOpen()) return;
        chatBar.style.display = 'flex';
        chatInput.value = '';
        chatInput.focus();
      }
    };

    const sendMsg = () => {
      const text = chatInput.value.trim();
      if (text.length > 0) {
        const playerAlt = (this.player.isMounted && this.dragonManager) ? (this.dragonManager.flightAltitude || 0) : 0;
        const playerDrawY = this.player.y - playerAlt;
        this.dialogueSystem.addSpeechBubble('player', text, { x: this.player.x, y: playerDrawY }, true);
        if (this.multiplayerClient) {
          this.multiplayerClient.sendChatMessage(text, this.player, this.getLocalPlayerName());
        }
        if (this._familyVisitChildUid && this.supabaseClient?.sendIslandVisitChat) {
          this.supabaseClient.sendIslandVisitChat(this._familyVisitChildUid, {
            senderRole: this._familyVisitRole || (this.isParentVisitorMode ? 'parent' : 'child'),
            senderName: this.getLocalPlayerName(),
            text
          });
        }
        chatInput.value = '';
        chatBar.style.display = 'none';
        this.canvas.focus();
      }
    };

    if (this.multiplayerClient) {
      this.multiplayerClient.onChatReceived = (data) => {
        this.dialogueSystem.addSpeechBubble(data.senderId, data.text, { x: data.x, y: data.y });
      };
    }

    sendBtn?.addEventListener('click', sendMsg);

    chatInput?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        sendMsg();
      } else if (e.key === 'Escape') {
        chatBar.style.display = 'none';
        this.canvas.focus();
      }
      e.stopPropagation();
    });

    window.addEventListener('keydown', (e) => {
      if (e.target && e.target.tagName === 'INPUT') return;
      if (this.mode === 'play' && e.key === 'Enter') {
        toggleChat();
        e.preventDefault();
      }
    });
  }

  getInventoryItemVisual(item = {}) {
    const img = document.createElement('img');
    img.src = getIslandItemImage(this.assetLoader, item || {});
    img.alt = item?.name || '';
    img.className = 'ac-item-sprite-img';
    img.classList.toggle('ac-vector-item', img.getAttribute('src').startsWith(ISLAND_ART_DIR));
    img.draggable = false;
    return img.outerHTML;
  }

  setupCraftingUI() {
    const craftingModal = document.getElementById('crafting-modal');
    const closeBtn = document.getElementById('btn-close-crafting');
    const recipeList = document.getElementById('crafting-recipe-list');
    const filterBar = document.getElementById('diy-filter-bar');
    let activeDiyFilter = 'all';

    closeBtn?.addEventListener('click', () => {
      soundFX.playPop(0.85);
      craftingModal.style.display = 'none';
    });

    const isToolRecipe = (rec) => {
      const cat = String(rec.category || '').toLowerCase();
      const id = String(rec.id || '').toLowerCase();
      const asset = String(rec.assetId || '').toLowerCase();
      return (
        cat === 'tools' || cat === 'tool' || cat === 'equipment' ||
        id.startsWith('tool_') || asset.startsWith('tool_') ||
        id.startsWith('item_') || asset.startsWith('item_') ||
        id === 'training_dummy_straw' || id === 'dragon_whistle_call'
      );
    };

    const isFurnitureRecipe = (rec) => {
      if (isToolRecipe(rec)) return false;
      const cat = String(rec.category || '').toLowerCase();
      const id = String(rec.id || '').toLowerCase();
      const asset = String(rec.assetId || '').toLowerCase();
      return (
        cat === 'furniture' || cat === 'structure' || cat === 'decor' ||
        id.startsWith('prop_') || asset.startsWith('prop_') ||
        id.startsWith('struct_') || asset.startsWith('struct_')
      );
    };

    const hasAllMaterials = (rec) => {
      return (rec.materials || []).every(({ item: id, count }) => {
        return this.craftingSystem.getMaterialCount(id) >= count;
      });
    };

    const renderDiyRecipes = () => {
      if (!recipeList) return;
      recipeList.innerHTML = '';

      const allRecipes = this.craftingSystem.getRecipes();
      const unlockedRecipes = allRecipes.filter(rec =>
        this.craftingSystem.isRecipeUnlocked(rec.id) ||
        this.craftingSystem.isRecipeUnlocked(rec.assetId) ||
        this.blocklySystem?.isAssetUnlocked?.(rec.assetId) ||
        this.blocklySystem?.isAssetUnlocked?.(rec.id)
      );

      // Ordena: receitas prontas para criar aparecem primeiro!
      const sortedUnlocked = [...unlockedRecipes].sort((a, b) => {
        const aReady = hasAllMaterials(a) ? 1 : 0;
        const bReady = hasAllMaterials(b) ? 1 : 0;
        return bReady - aReady;
      });

      const readyCount = sortedUnlocked.filter(hasAllMaterials).length;
      const furnitureCount = sortedUnlocked.filter(isFurnitureRecipe).length;
      const toolsCount = sortedUnlocked.filter(isToolRecipe).length;

      const setCount = (id, val) => {
        const el = document.getElementById(id);
        if (el) el.textContent = String(val);
      };
      setCount('diy-count-all', sortedUnlocked.length);
      setCount('diy-count-ready', readyCount);
      setCount('diy-count-furniture', furnitureCount);
      setCount('diy-count-tools', toolsCount);

      filterBar?.querySelectorAll('.ac-diy-filter-pill').forEach((btn) => {
        const isAct = btn.dataset.diyFilter === activeDiyFilter;
        btn.classList.toggle('is-active', isAct);
        btn.setAttribute('aria-selected', isAct ? 'true' : 'false');
      });

      const filteredRecipes = sortedUnlocked.filter((rec) => {
        if (activeDiyFilter === 'ready') return hasAllMaterials(rec);
        if (activeDiyFilter === 'furniture') return isFurnitureRecipe(rec);
        if (activeDiyFilter === 'tools') return isToolRecipe(rec);
        return true;
      });

      if (filteredRecipes.length === 0) {
        const emptyTitle = sortedUnlocked.length === 0
          ? 'Nenhuma Receita Ainda'
          : (activeDiyFilter === 'ready' ? 'Faltam Materiais' : 'Nada nesta categoria');
        const emptyHint = sortedUnlocked.length === 0
          ? 'Converse com os moradores da ilha para aprender receitas novas!'
          : (activeDiyFilter === 'ready' ? 'Colete madeira, pedra ou ferro pela ilha para imprimir!' : 'Escolha outra aba acima para ver suas receitas.');
        recipeList.innerHTML = `
          <div style="grid-column: 1 / -1; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; padding: 36px 16px; gap: 10px; color: var(--animal-text-body, #725d42);">
            <div style="width: 56px; height: 56px; border-radius: 50%; background: var(--animal-bg-content, #f7f3df); border: 2px solid var(--animal-border, #c4b89e); display: flex; align-items: center; justify-content: center;">
              <svg class="ui-icon" style="width: 28px; height: 28px; color: var(--animal-text-muted, #8a7b66);" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
                <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
              </svg>
            </div>
            <h4 style="margin: 0; font-family: var(--animal-font-title, 'Nunito', 'Outfit', sans-serif); font-size: 1.12rem; color: var(--animal-text, #794f27);">${emptyTitle}</h4>
            <p style="margin: 0; font-size: 0.86rem; max-width: 310px; line-height: 1.4; font-weight: 700;">${emptyHint}</p>
          </div>
        `;
        return;
      }

      filteredRecipes.forEach((rec) => {
        const canCraft = hasAllMaterials(rec);
        const item = document.createElement('div');
        item.className = `ac-diy-recipe-card${canCraft ? ' is-craft-ready' : ''}`;
        const iconHtml = this.getInventoryItemVisual(rec);
        const materialsHtml = rec.materials.map(({ item: id, count }) => {
          const available = this.craftingSystem.getMaterialCount(id);
          const name = CRAFTING_MATERIAL_NAMES[id] || id;
          return `
            <li class="ac-diy-material ${available < count ? 'is-short' : ''}">
              ${this.getInventoryItemVisual({ id })}
              <span>${name}</span>
              <span class="ac-diy-material-count" title="${available} no estoque, ${count} exigidos"
                aria-label="${available} no estoque, ${count} exigidos">${available}/${count}</span>
            </li>
          `;
        }).join('');

        const readyBadgeHtml = canCraft
          ? `<span class="ac-diy-ready-badge"><svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg><span>Materiais prontos!</span></span>`
          : '';

        item.innerHTML = `
          ${readyBadgeHtml}
          <div class="ac-diy-recipe-hero">
            <div class="ac-diy-recipe-icon">${iconHtml}</div>
            <div class="ac-diy-recipe-title">${rec.name}</div>
          </div>
          <ul class="ac-diy-materials" aria-label="Materiais necessários">${materialsHtml}</ul>
          <div class="ac-diy-recipe-actions">
            <button type="button" class="ac-btn-diy-blocks" data-id="${rec.id}">
              <svg class="ui-icon" style="width: 14px; height: 14px;" viewBox="0 0 24 24" fill="currentColor" stroke="none"><polygon points="6 4 20 12 6 20 6 4"></polygon></svg>
              <span>Programar e Imprimir</span>
            </button>
          </div>
        `;

        // Programar na impressora: materiais inseridos primeiro; o
        // programa correto imprime 1 unidade e só então consome.
        item.querySelector('.ac-btn-diy-blocks')?.addEventListener('click', () => {
          if (!hasAllMaterials(rec)) {
            soundFX.playErrorBuzz();
            const missing = (rec.materials || [])
              .filter(({ item: id, count }) => this.craftingSystem.getMaterialCount(id) < count)
              .map(({ item: id, count }) => `${CRAFTING_MATERIAL_NAMES[id] || id} ${this.craftingSystem.getMaterialCount(id)}/${count}`)
              .join(', ');
            this.showToast(`Faltam materiais para imprimir ${rec.name}: ${missing}. Nada foi consumido.`, 5200);
            return;
          }
          soundFX.playPop(1.08);
          craftingModal.style.display = 'none';
          const starterCode = `-- Imprimindo ${rec.name}\nlocal material = "carvalho"\nfabricar_movel("${rec.assetId}", material)`;
          this.openCodingChallengeModal(null, {
            title: `Impressora 3D: ${rec.name}`,
            mentor: 'Bambu, o Engenheiro',
            mentorRole: 'Impressora 3D da Ilha',
            description: `Programe a impressora para imprimir ${rec.name}! Toque ou arraste a peça brilhando.`,
            reward: 'Item Impresso',
            unlock: rec.name,
            unlockId: rec.assetId,
            recipeId: rec.id,
            expectedOutput: [`movel_fabricado:${rec.assetId}:carvalho`],
            starterLua: starterCode
          });
        });

        recipeList.appendChild(item);
      });
    };

    filterBar?.querySelectorAll('.ac-diy-filter-pill').forEach((btn) => {
      btn.addEventListener('click', () => {
        soundFX.playPop(1.05);
        activeDiyFilter = btn.dataset.diyFilter || 'all';
        renderDiyRecipes();
      });
    });

    this.openCraftingModal = () => {
      if (!craftingModal || !recipeList) return;
      if (!this.featureUnlockManager?.isUnlocked?.('crafting')) return;
      if (this.isAnyModalOpen()) return;
      if (this.indoorSceneManager?.isIndoor || !this.isNearPlacedPrinter()) {
        this.showToast('Interaja com sua Impressora 3D colocada na ilha para criar. Ela fica fora da moradia!', 4800);
        return;
      }
      this.updateGlobalWalletPills();
      activeDiyFilter = 'all';
      craftingModal.style.display = 'flex';
      renderDiyRecipes();
    };
    // Sem atalho C e sem modal solto: criar é só na impressora colocada.
  }

  setupDragonPartyUI() {
    const dragonModal = document.getElementById('dragon-party-modal');
    const closeBtn = document.getElementById('btn-close-dragons');
    const partyList = document.getElementById('dragon-party-list');

    const hatchModal = document.getElementById('dragon-hatch-modal');
    const closeHatchBtn = document.getElementById('btn-close-hatch');
    const hatchBody = document.getElementById('dragon-hatch-body');

    closeBtn?.addEventListener('click', () => {
      dragonModal.style.display = 'none';
    });

    closeHatchBtn?.addEventListener('click', () => {
      hatchModal.style.display = 'none';
    });

    this.openEggHatchModal = (speciesData, nest) => {
      if (!hatchModal || !hatchBody) return;
      hatchModal.style.display = 'flex';
      hatchBody.innerHTML = `
        <div style="text-align: center; padding: 12px 0;">
          <div style="font-size: 3.5rem; margin-bottom: 8px; animation: pulse 1s infinite;">${speciesData.icon}</div>
          <h3 style="color: #fef08a; font-family: var(--animal-font-title, 'Nunito', sans-serif); font-weight: 800; font-size: 1.2rem; margin-bottom: 4px;">${speciesData.name}</h3>
          <span style="display: inline-block; background: #1e293b; color: #38bdf8; font-size: 0.75rem; padding: 2px 8px; border-radius: 4px; margin-bottom: 12px;">${speciesData.element} • Categoria: ${speciesData.category.toUpperCase()}</span>
          <p style="font-size: 0.85rem; color: #cbd5e1; margin-bottom: 16px; line-height: 1.4;">${speciesData.desc}</p>
          <div style="display: flex; gap: 10px; justify-content: center;">
            <button id="btn-adopt-dragon" class="mount-btn" style="background: linear-gradient(135deg, #10b981, #059669); color: #fff;">
              Adotar na Mochila
            </button>
            <button id="btn-release-dragon" class="mount-btn" style="background: #334155; color: #e2e8f0;">
              Libertar na Natureza (+30 Harmonia)
            </button>
          </div>
        </div>
      `;

      document.getElementById('btn-adopt-dragon')?.addEventListener('click', () => {
        const res = this.dragonManager.adoptHatchedDragon(speciesData.id);
        if (res.success) {
          this.showToast(`${speciesData.name} foi adicionado à sua Mochila e Formação de Dragões!`);
          this.triggerAutoSave();
          this.updateDragonQuickHUD?.();
          this.updateDragonSkillBar?.();
        } else {
          this.showToast(res.reason);
        }
        hatchModal.style.display = 'none';
      });

      document.getElementById('btn-release-dragon')?.addEventListener('click', () => {
        this.showToast(`Você libertou o dragãozinho na natureza. Harmonia da ilha aumentada! (+30)`);
        hatchModal.style.display = 'none';
      });
    };
  }

  setupDragonBattleUI() {
    const quickHud = document.getElementById('dragon-quick-hud');
    const skillBar = document.getElementById('dragon-skill-bar');

    let lastFormationState = '';
    let lastSkillDragonId = '';

    this.updateDragonQuickHUD = (forceRefresh = false) => {
      if (!quickHud || !this.dragonManager) return;
      const party = this.dragonManager.getParty?.() || [];
      const dragonsUnlocked = this.featureUnlockManager ? this.featureUnlockManager.isUnlocked('dragons') : true;
      if (this.mode !== 'play' || party.length === 0 || !dragonsUnlocked) {
        quickHud.style.display = 'none';
        lastFormationState = '';
        return;
      }

      quickHud.style.display = 'flex';
      const formation = this.dragonManager.getFormation();
      const activeDragon = this.dragonManager.getActiveDragon();
      const astraDragon = this.dragonManager.getAstraDragon?.() || null;

      const currentState = JSON.stringify({
        formation: formation.map(d => d ? { id: d.id, level: d.level } : null),
        astra: astraDragon ? { id: astraDragon.id, level: astraDragon.level } : null,
        active: activeDragon?.id,
        reveal: Boolean(this._astraSlotRevealPending)
      });

      if (!forceRefresh && currentState === lastFormationState) return;
      lastFormationState = currentState;

      quickHud.innerHTML = '';
      for (let i = 0; i < 4; i++) {
        const drag = formation[i];
        const isActive = drag && activeDragon?.id === drag.id;

        const slotBtn = document.createElement('button');
        slotBtn.className = `dragon-hud-slot ${isActive ? 'active' : ''} ${!drag ? 'empty' : ''}`;
        slotBtn.setAttribute('data-slot', i);
        slotBtn.title = drag ? `${drag.name} (Nv. ${drag.level || 1}) - Clique para alternar` : `Slot ${i + 1} Vazio`;

        if (drag) {
          slotBtn.innerHTML = `
            <span class="dragon-hud-key-pill">${i + 1}</span>
            <div class="dragon-hud-avatar">
              ${getDragonAvatarSvg(drag, 34)}
            </div>
            <span class="dragon-hud-level-badge">Nv.${drag.level || 1}</span>
          `;
          slotBtn.addEventListener('click', () => {
            if (this.isAnyModalOpen()) return;
            soundFX.playPop(1.1 + i * 0.1);
            const res = this.dragonManager.switchActiveDragonFromSlot(i);
            if (res.success) {
              this.player?.spawnCraftPoof();
              this.showToast(`Dragão ativo: ${res.dragon.name}!`);
              lastFormationState = '';
              this.updateDragonQuickHUD();
              this.updateDragonSkillBar();
            }
          });
        } else {
          slotBtn.innerHTML = `
            <span class="dragon-hud-key-pill">${i + 1}</span>
            <svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width: 18px; height: 18px; opacity: 0.35;"><path d="M12 5v14M5 12h14"></path></svg>
          `;
          slotBtn.addEventListener('click', () => {
            if (this.isAnyModalOpen()) return;
            this.showToast(`Slot ${i + 1} está vazio. Abra a mochila para adicionar dragões à formação.`);
          });
        }

        quickHud.appendChild(slotBtn);
      }

      // 5º Slot Mítico Dedicado exclusivamente à Astra (tecla 5)
      if (astraDragon) {
        const isAstraActive = activeDragon?.id === astraDragon.id;
        const shouldReveal = Boolean(this._astraSlotRevealPending);
        if (shouldReveal) this._astraSlotRevealPending = false;

        const astraBtn = document.createElement('button');
        astraBtn.className = `dragon-hud-slot astra-mythic-slot ${isAstraActive ? 'active' : ''} ${shouldReveal ? 'astra-slot-reveal' : ''}`;
        astraBtn.setAttribute('data-slot', '4');
        astraBtn.title = `${astraDragon.name} (Nv. ${astraDragon.level || 1}) — Slot Mítico Lunar [Tecla 5]`;
        astraBtn.innerHTML = `
          <span class="dragon-hud-key-pill">5</span>
          <div class="dragon-hud-avatar">
            ${getDragonAvatarSvg(astraDragon, 34)}
          </div>
          <span class="dragon-hud-level-badge">Nv.${astraDragon.level || 1}</span>
        `;
        astraBtn.addEventListener('click', () => {
          if (this.isAnyModalOpen()) return;
          soundFX.playPop(1.45);
          const res = this.dragonManager.switchActiveDragonFromSlot(4);
          if (res.success) {
            this.player?.spawnCraftPoof();
            this.showToast(`Dragão ativo: ${res.dragon.name}!`);
            lastFormationState = '';
            this.updateDragonQuickHUD();
            this.updateDragonSkillBar();
          }
        });
        quickHud.appendChild(astraBtn);

        if (shouldReveal) {
          setTimeout(() => {
            try {
              const rect = astraBtn.getBoundingClientRect();
              if (rect.width > 0) {
                spawnDockSparkles?.(rect.left + rect.width / 2, rect.top + rect.height / 2, '#f59e0b');
              }
            } catch (_) {
              // non-critical sparkle effect
            }
          }, 320);
          setTimeout(() => {
            astraBtn.classList.remove('astra-slot-reveal');
          }, 5600);
        }
      }
    };

    let wasOnCooldown = [false, false, false, false];

    this.updateDragonSkillBar = () => {
      if (!skillBar || !this.dragonManager) return;
      const activeDragon = this.dragonManager.getActiveDragon();
      const isMountedOrCombat = this.mode === 'play' && (this.dragonManager.isMounted() || this.dragonManager.state === 'combat') && !!activeDragon;

      const backpackDock = document.getElementById('backpack-modal');
      const isDragonMountedNow = Boolean(this.player?.isMounted || this.dragonManager?.isMounted?.());
      document.body.classList.toggle('dragon-mounted-active', isDragonMountedNow);
      if (!isMountedOrCombat) {
        skillBar.style.display = 'none';
        lastSkillDragonId = '';
        if (backpackDock && backpackDock.classList.contains('hidden-while-mounted')) {
          backpackDock.classList.remove('hidden-while-mounted');
          if (!this.dialogueSystem?.activeNpc && !this.activeDialogueNpc) {
            backpackDock.style.display = '';
          }
        }
        return;
      }

      skillBar.style.display = 'flex';
      // Oculta e fecha a mochila enquanto montado/em combate, EXCETO se aberta no modo cura de batalha (desktop)
      const isMobileDevice = document.body.classList.contains('is-mobile-device');
      const isBattleBagOpen = Boolean(!isMobileDevice && this.battleArena?.isActive() && backpackDock?.classList.contains('battle-bag-open'));
      if (backpackDock && !isBattleBagOpen && !backpackDock.classList.contains('hidden-while-mounted')) {
        if (backpackDock.dataset.dockState && backpackDock.dataset.dockState !== 'collapsed') {
          this.setInventoryDockState?.('collapsed', false);
        }
        backpackDock.classList.add('hidden-while-mounted');
        backpackDock.style.display = 'none';
      }
      const skills = activeDragon.skills || [];
      const cooldowns = this.dragonManager.skillCooldowns || [0, 0, 0, 0];
      const maxCooldowns = this.dragonManager.skillMaxCooldowns || [2, 3, 8, 3];

      // Rebuild structure if dragon changed
      if (lastSkillDragonId !== activeDragon.id) {
        lastSkillDragonId = activeDragon.id;
        skillBar.innerHTML = '';
        wasOnCooldown = [false, false, false, false];

        for (let i = 0; i < 4; i++) {
          const skill = skills[i] || { name: `Habilidade ${i + 1}`, key: `${i + 1}`, type: i === 3 ? 'dodge' : 'attack', cooldown: 3 };
          const skillBtn = document.createElement('button');
          const skillTypeClass = skill.type === 'dodge'
            ? 'dodge-skill'
            : (skill.type === 'ultimate' ? 'ultimate-skill' : (skill.type === 'terrain' ? 'terrain-skill' : 'attack-skill'));
          skillBtn.className = `dragon-skill-btn ${skillTypeClass}`;
          skillBtn.id = `dragon-skill-btn-${i}`;
          skillBtn.setAttribute('data-skill-idx', i);

          const reqLvl = this.dragonManager.getSkillRequiredLevel(i);
          const isUnlocked = this.dragonManager.isSkillUnlocked(activeDragon, i);
          const lvl = activeDragon.level || 1;
          const reachTiles = i === 0
            ? Math.min(6, 2 + Math.floor((lvl - 1) / 10))
            : i === 1
              ? Math.min(8, 3 + Math.floor((lvl - 1) / 9))
              : i === 2
                ? Math.min(10, 4 + Math.floor((lvl - 1) / 8))
                : 0;
          const rangeText = i === 3 ? 'Esquiva' : `${reachTiles} tiles`;
          skillBtn.title = isUnlocked
            ? `[Tecla ${i + 1}] ${skill.name} - ${skill.desc || ''} (Alcance: ${rangeText})`
            : `[Bloqueada] ${skill.name} — Requer Dragão Nível ${reqLvl}`;
          if (!isUnlocked) {
            skillBtn.style.opacity = '0.58';
            skillBtn.style.filter = 'grayscale(0.55)';
          }

          skillBtn.innerHTML = `
            <span class="dragon-skill-key-badge">${i + 1}</span>
            <div class="dragon-skill-icon-wrap">
              ${getDragonSkillIconSvg(skill, activeDragon, { size: 40 })}
            </div>
            <span class="dragon-skill-name-label">${skill.name.split(' ')[0]}</span>
            <div class="dragon-skill-lock-overlay" id="dragon-skill-lock-${i}" style="display:${isUnlocked ? 'none' : 'flex'};position:absolute;inset:0;border-radius:inherit;background:rgba(45,30,18,0.68);color:#fdfbf7;flex-direction:column;align-items:center;justify-content:center;gap:2px;font-size:11px;font-weight:900;pointer-events:none;">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#fde047" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
              <span>Nv.${reqLvl}</span>
            </div>
            <div class="dragon-skill-cooldown-overlay" id="dragon-skill-cd-${i}" style="display: none;">
              <div class="dragon-skill-cooldown-fill" id="dragon-skill-cd-fill-${i}"></div>
              <span class="dragon-skill-cd-text">0.0s</span>
            </div>
          `;

          skillBtn.addEventListener('click', () => {
            if (this.dragonManager.skillCooldowns[i] > 0) {
              soundFX.playPop(0.8);
              return;
            }
            const res = this.dragonManager.castSkill(i, this.player, this.tileMap, this.camera);
            if (res && !res.success && res.reason) {
              soundFX.playPop(0.75);
              this.showToast(res.reason, 2800);
            }
          });

          skillBar.appendChild(skillBtn);
        }

        // Feed Dragon button right beside the 4 skills for gradual HP recovery!
        const feedBtn = document.createElement('button');
        feedBtn.id = 'dragon-feed-btn';
        feedBtn.className = 'dragon-skill-btn';
        feedBtn.title = 'Alimentar Dragão (recupera HP gradualmente usando Fruta Energética, Peixe ou Flor)';
        feedBtn.style.cssText = 'border-color:#0f8e83;background:#e6f9f6;';
        feedBtn.innerHTML = `
          <div class="dragon-skill-icon-wrap" style="color:#0f8e83;">
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M12 20.94c1.5 0 2.75 1.06 4 1.06 3 0 6-8 6-12.22A4.91 4.91 0 0 0 17 5c-2.22 0-3.2 1.5-5 1.5S9.22 5 7 5a4.91 4.91 0 0 0-5 4.78C2 14 5 22 8 22c1.25 0 2.5-1.06 4-1.06Z"/>
              <path d="M10 2c1 .5 2 2 2 5"/>
            </svg>
          </div>
          <span class="dragon-skill-name-label" id="dragon-feed-label" style="color:#0f8e83;">Comida</span>
        `;
        feedBtn.addEventListener('click', () => {
          const foodPriority = ['sea_bass', 'item_energy_berry', 'magic_flower', 'seed_berry_bush', 'soft_hay'];
          const foundFood = foodPriority.find(fid => (this.inventorySystem?.getItemCount?.(fid) || 0) > 0);
          if (!foundFood) {
            soundFX.playPop(0.75);
            this.showToast('Sem comida na mochila! Compre Fruta Energética no Cromos ou pesque Robalos.', 3200);
            return;
          }
          const res = this.dragonManager.feedActiveDragon(foundFood, this.inventorySystem);
          if (res?.success && foundFood === 'item_energy_berry') this.checkPurposeByAction('alimentar_dragao');
          if (res?.success) {
            this.showToast(res.message, 3000);
            this.updateInventoryUI?.();
          } else if (res?.reason) {
            soundFX.playPop(0.8);
            this.showToast(res.reason, 2600);
          }
        });
        skillBar.appendChild(feedBtn);

        // Battle Healing Bag button (only visible during active arena battle)
        const battleBagBtn = document.createElement('button');
        battleBagBtn.id = 'dragon-battle-bag-btn';
        battleBagBtn.className = 'dragon-skill-btn';
        battleBagBtn.title = 'Abrir Bolsa de Cura [B] (apenas itens de cura habilitados em batalha)';
        battleBagBtn.style.cssText = 'border-color:#7a583e;background:#fdfbf7;display:none;';
        battleBagBtn.innerHTML = `
          <span class="dragon-skill-key-badge">B</span>
          <div class="dragon-skill-icon-wrap" style="color:#794f27;">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"></path>
              <line x1="3" y1="6" x2="21" y2="6"></line>
              <path d="M16 10a4 4 0 0 1-8 0"></path>
            </svg>
          </div>
          <span class="dragon-skill-name-label" style="color:#794f27;">Bolsa</span>
        `;
        battleBagBtn.addEventListener('click', () => {
          this.toggleBattleHealingBag();
        });
        skillBar.appendChild(battleBagBtn);

        // Battle Flee button (only visible during active arena battle)
        const battleFleeBtn = document.createElement('button');
        battleFleeBtn.id = 'dragon-battle-flee-btn';
        battleFleeBtn.className = 'dragon-skill-btn';
        battleFleeBtn.title = 'Fugir desta batalha';
        battleFleeBtn.style.cssText = 'border-color:#ea580c;background:#fff4ec;display:none;';
        battleFleeBtn.innerHTML = `
          <span class="dragon-skill-key-badge" style="background:#ea580c;color:#fdfbf7;">ESC</span>
          <div class="dragon-skill-icon-wrap" style="color:#c2410c;">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path>
              <polyline points="16 17 21 12 16 7"></polyline>
              <line x1="21" y1="12" x2="9" y2="12"></line>
            </svg>
          </div>
          <span class="dragon-skill-name-label" style="color:#c2410c;">Fugir</span>
        `;
        battleFleeBtn.addEventListener('click', () => {
          if (this.battleArena?.fleeBattle?.(this.player, this.dragonManager)) {
            soundFX.playPop(0.9);
            this.showToast('Você fugiu da batalha em segurança!', 2800);
            this.updateDragonSkillBar?.();
          }
        });
        skillBar.appendChild(battleFleeBtn);
      }

      // Show Battle Healing Bag & Flee buttons exclusively during active arena battle
      const isBattleLive = Boolean(this.battleArena?.isActive());
      const battleBagBtnEl = document.getElementById('dragon-battle-bag-btn');
      if (battleBagBtnEl) {
        battleBagBtnEl.style.display = isBattleLive ? 'flex' : 'none';
      }
      const battleFleeBtnEl = document.getElementById('dragon-battle-flee-btn');
      if (battleFleeBtnEl) {
        battleFleeBtnEl.style.display = isBattleLive ? 'flex' : 'none';
      }

      // Dynamically sync lock overlays (in case dragon leveled up!) & food count
      const feedLabel = document.getElementById('dragon-feed-label');
      if (feedLabel && this.inventorySystem) {
        const totalFood = ['sea_bass', 'item_energy_berry', 'magic_flower', 'seed_berry_bush', 'soft_hay']
          .reduce((sum, fid) => sum + (this.inventorySystem.getItemCount?.(fid) || 0), 0);
        feedLabel.textContent = totalFood > 0 ? `Curar (${totalFood})` : 'Comida';
      }
      for (let i = 0; i < 4; i++) {
        const lockEl = document.getElementById(`dragon-skill-lock-${i}`);
        const skillBtn = document.getElementById(`dragon-skill-btn-${i}`);
        const isUnlocked = this.dragonManager.isSkillUnlocked(activeDragon, i);
        if (lockEl) lockEl.style.display = isUnlocked ? 'none' : 'flex';
        if (skillBtn) {
          skillBtn.style.opacity = isUnlocked ? '' : '0.58';
          skillBtn.style.filter = isUnlocked ? '' : 'grayscale(0.55)';
        }
      }

      // Update cooldown fill animation & countdown dynamically
      for (let i = 0; i < 4; i++) {
        const skillBtn = document.getElementById(`dragon-skill-btn-${i}`);
        const cdOverlay = document.getElementById(`dragon-skill-cd-${i}`);
        const cdFill = document.getElementById(`dragon-skill-cd-fill-${i}`);
        const cdText = cdOverlay?.querySelector('.dragon-skill-cd-text');
        const cd = cooldowns[i] || 0;
        const maxCd = maxCooldowns[i] || 2.0;

        if (cdOverlay && cdText && skillBtn) {
          if (cd > 0) {
            wasOnCooldown[i] = true;
            skillBtn.classList.add('on-cooldown');
            cdOverlay.style.display = 'flex';
            
            // Visual cooldown height percentage loading the square
            const pct = Math.min(100, Math.max(0, (cd / maxCd) * 100));
            if (cdFill) {
              cdFill.style.height = `${pct}%`;
            }
            cdText.innerText = cd.toFixed(1) + 's';
          } else {
            if (wasOnCooldown[i]) {
              wasOnCooldown[i] = false;
              skillBtn.classList.remove('on-cooldown');
              skillBtn.classList.add('ready-flash');
              setTimeout(() => skillBtn.classList.remove('ready-flash'), 450);
            }
            cdOverlay.style.display = 'none';
          }
        }
      }
    };

    // Callback when player dragon is defeated and transforms back into egg
    if (this.dragonManager) {
      this.dragonManager.onDragonDefeated = (dragon, egg) => {
        this.soundSystem?.playHitSound?.();
        if (egg) {
          this.showToast(`✦ ${dragon.name || 'Seu dragão'} retornou à forma de Ovo e foi guardado na sua Mochila!`, 'warning');
        } else {
          this.showToast(`✦ ${dragon.name || 'Astra'} recuou para descansar na aba Dragões da sua Mochila!`, 'warning');
        }
        
        lastFormationState = '';
        lastSkillDragonId = '';
        this.updateDragonQuickHUD?.();
        this.updateDragonSkillBar?.();
        if (this.inventorySystem) {
          this.inventorySystem.renderBackpack?.();
        }
      };

      // Duelos de Sintonia: acalmar os guardiões das 4 ilhas restaura os 4 Cristais de Código
      this.dragonManager.onWildDragonDefeated = (wild) => {
        const GUARDIAN_CRYSTALS = {
          dragon_land_boulder: { id: 'crystal_code_harmony', name: 'Cristal da Harmonia', gold: 120, xp: 150, item: { id: 'iron_ore', name: 'Minério de Ferro', count: 2 } },
          dragon_water_frost: { id: 'crystal_code_ice', name: 'Cristal de Gelo', gold: 180, xp: 200, item: { id: 'blue_pearl', name: 'Pérola Azul', count: 2 } },
          dragon_land_magma: { id: 'crystal_code_magma', name: 'Cristal de Magma', gold: 220, xp: 250, item: { id: 'fire_stone', name: 'Pedra de Fogo', count: 2 } },
          dragon_fly_storm: { id: 'crystal_code_thunder', name: 'Cristal do Trovão', gold: 260, xp: 300, item: { id: 'celestial_essence', name: 'Essência Celestial', count: 1 } }
        };

        const guardian = GUARDIAN_CRYSTALS[wild?.tileId];
        const goldReward = guardian?.gold || 80;
        const xpReward = guardian?.xp || 100;

        if (this.blocklySystem) {
          this.blocklySystem.playerGold = (this.blocklySystem.playerGold || 0) + goldReward;
          this.blocklySystem.playerXP = (this.blocklySystem.playerXP || 0) + xpReward;
        }
        if (guardian?.item && this.inventorySystem) {
          this.inventorySystem.addItem(guardian.item.id, guardian.item.count, {
            name: guardian.item.name,
            category: 'misc'
          });
        }

        const grantedCrystal = guardian && this.storyManager ? this.storyManager.grantCrystal(guardian.id) : false;
        soundFX.playSuccess?.();
        this.updateGlobalWalletPills?.();

        if (grantedCrystal) {
          const total = this.storyManager.collectedCrystals.size;
          if (this.storyManager.canTriggerTakunaClimax()) {
            this.showToast(`Duelo de Sintonia vencido! ${guardian.name} restaurado (4/4)! Vá ao Altar Lunar na Ilha Lua para despertar Astra!`, 6500);
          } else {
            this.showToast(`Duelo de Sintonia vencido! ${wild.name} se acalmou e você restaurou o ${guardian.name} (${total}/4)! +${goldReward} Moedas`, 5500);
          }
          const crystalBeatMap = {
            crystal_code_ice: 'beat_crystal_ice',
            crystal_code_magma: 'beat_crystal_magma',
            crystal_code_thunder: 'beat_crystal_thunder',
            crystal_code_harmony: 'beat_crystal_harmony'
          };
          const beatId = crystalBeatMap[guardian.id];
          if (beatId) {
            setTimeout(() => {
              this.triggerStoryBeatOnce?.(beatId, () => {
                if (beatId === 'beat_crystal_thunder' && this.storyManager && !this.storyManager.lanternReceived) {
                  this.storyManager.lanternReceived = true;
                  this.triggerAutoSave?.();
                  this.tutorialManager?.playLanternRevealAnimation?.(() => {
                    this.tutorialManager?.updateLanternButtonState?.(this.player);
                  });
                  this.showToast('Você recebeu a Lanterna do Kai! Clique no ícone à esquerda da mochila ou pressione [L].', 4800);
                }
              });
            }, 1300);
          }
        } else {
          this.showToast(`Duelo de Sintonia vencido contra ${wild?.name || 'Dragão'}! +${xpReward} XP e +${goldReward} Moedas!`, 4000);
        }

        this.triggerAutoSave();
      };
    }
  }

  setupHeroSelectionUI() {
    const profileBtn = document.getElementById('btn-hero-profile');
    const profileModal = document.getElementById('player-profile-modal');
    const closeProfileModalBtn = document.getElementById('btn-close-profile-modal');
    const profileCustomizeBtn = document.getElementById('btn-profile-customize');
    const profileLogoutBtn = document.getElementById('btn-profile-logout');

    const logoutConfirmModal = document.getElementById('logout-confirm-modal');
    const closeLogoutModalBtn = document.getElementById('btn-close-logout-modal');
    const cancelLogoutBtn = document.getElementById('btn-cancel-logout');
    const confirmLogoutBtn = document.getElementById('btn-confirm-logout');

    this.updateHeroHeaderBadge = () => {
      const avatarEl = document.getElementById('header-hero-avatar');
      const nameEl = document.getElementById('header-hero-name');
      const user = this.supabaseClient?.user;

      const cfg = this.player.customAvatarConfig || DEFAULT_AVATAR_CONFIG;
      const userName = cfg.name || ((user && !user.isGuest && user.nickname) ? user.nickname : 'Aventureiro');
      if (avatarEl && this.player.modularAvatarRenderer) {
        avatarEl.src = this.player.modularAvatarRenderer.getAvatarHeadPortrait(cfg, 96);
      }
      if (nameEl) nameEl.innerText = userName;
      this.updateGlobalWalletPills();
    };

    this.openPlayerProfileModal = () => {
      if (this.isAnyModalOpen()) return;
      if (this.isParentVisitorMode) {
        this.openCharacterCreator(this.player.customAvatarConfig || { ...DEFAULT_AVATAR_CONFIG, name: 'Responsável' }, {
          ownedClothes: this.parentVisitChildOwnedOutfits
        });
        return;
      }
      if (!profileModal) return;
      const cfg = this.player.customAvatarConfig || DEFAULT_AVATAR_CONFIG;
      const user = this.supabaseClient?.user;
      const userName = cfg.name || ((user && !user.isGuest && user.nickname) ? user.nickname : 'Aventureiro');

      const modalAvatar = document.getElementById('profile-modal-avatar');
      const modalName = document.getElementById('profile-modal-name');
      const modalLevel = document.getElementById('profile-modal-level');
      const modalXpFill = document.getElementById('profile-modal-xp-fill');
      const modalXpText = document.getElementById('profile-modal-xp-text');

      const xpCount = this.blocklySystem?.playerXP || 0;
      const xpPerLevel = 200;
      const playerLevel = Math.max(1, Math.floor(xpCount / xpPerLevel) + 1);
      const currentLevelXP = xpCount % xpPerLevel;
      const xpPercent = Math.min(100, Math.round((currentLevelXP / xpPerLevel) * 100));

      if (modalAvatar && this.player.modularAvatarRenderer) {
        modalAvatar.src = this.player.modularAvatarRenderer.getAvatarHeadPortrait(cfg, 96);
      }
      if (modalName) modalName.innerText = userName;
      if (modalLevel) modalLevel.innerText = `Nv. ${playerLevel}`;
      if (modalXpFill) modalXpFill.style.width = `${xpPercent}%`;
      if (modalXpText) modalXpText.innerText = `${currentLevelXP}/${xpPerLevel} XP`;

      const subDaysWrap = document.getElementById('profile-modal-subscription-days');
      const subDaysText = document.getElementById('profile-modal-subscription-days-text');
      if (subDaysWrap && subDaysText) {
        const isMinor = this.supabaseClient?.isMinorUser?.() === true;
        const subInfo = this.supabaseClient?.getSubscriptionInfo?.();
        if (user && !user.isGuest && !isMinor && subInfo && !subInfo.unlimited && subInfo.daysRemaining > 0) {
          subDaysText.innerText = subInfo.daysRemaining === 1
            ? '1 dia restante'
            : `${subInfo.daysRemaining} dias restantes`;
          subDaysWrap.style.display = 'flex';
        } else {
          subDaysWrap.style.display = 'none';
        }
      }

      profileModal.style.display = 'flex';
    };

    this.closePlayerProfileModal = () => {
      if (profileModal) profileModal.style.display = 'none';
    };

    this.openLogoutConfirmModal = () => {
      if (logoutConfirmModal) logoutConfirmModal.style.display = 'flex';
    };

    this.closeLogoutConfirmModal = () => {
      if (logoutConfirmModal) logoutConfirmModal.style.display = 'none';
    };

    const profileSettingsBtn = document.getElementById('btn-profile-settings');
    const perfSettingsModal = document.getElementById('settings-performance-modal');
    const closePerfSettingsBtn = document.getElementById('btn-close-perf-settings');
    const savePerfSettingsBtn = document.getElementById('btn-save-perf-settings');

    // Controles de Volume BG Music & VFX dentro do modal Configurações
    const sliderSettingsBgm = document.getElementById('slider-settings-bgm-vol');
    const labelSettingsBgm = document.getElementById('label-settings-bgm-vol');
    const btnSettingsBgmMute = document.getElementById('btn-settings-bgm-mute');
    const sliderSettingsSfx = document.getElementById('slider-settings-sfx-vol');
    const labelSettingsSfx = document.getElementById('label-settings-sfx-vol');
    const btnSettingsSfxMute = document.getElementById('btn-settings-sfx-mute');

    const syncSettingsMuteBtn = (btn, muted) => {
      if (!btn) return;
      btn.textContent = muted ? 'Mudo' : 'Ativo';
      btn.style.background = muted ? '#fdfbf7' : '#e6f9f6';
      btn.style.borderColor = muted ? '#c4b89e' : '#19c8b9';
      btn.style.color = muted ? '#8a7b66' : '#0f8e83';
    };

    const syncAudioSettingsUI = () => {
      if (sliderSettingsBgm) {
        const bgmPct = Math.round((musicManager.volume || 0) * 100);
        sliderSettingsBgm.value = String(bgmPct);
        if (labelSettingsBgm) labelSettingsBgm.textContent = `${bgmPct}%`;
      }
      syncSettingsMuteBtn(btnSettingsBgmMute, musicManager.isMuted);
      if (sliderSettingsSfx) {
        const sfxPct = Math.round((soundFX.volume || 0) * 100);
        sliderSettingsSfx.value = String(sfxPct);
        if (labelSettingsSfx) labelSettingsSfx.textContent = `${sfxPct}%`;
      }
      syncSettingsMuteBtn(btnSettingsSfxMute, soundFX.isMuted);
    };

    sliderSettingsBgm?.addEventListener('input', (e) => {
      const val = Number(e.target.value);
      musicManager.setVolume(val / 100);
      if (labelSettingsBgm) labelSettingsBgm.textContent = `${val}%`;
    });
    btnSettingsBgmMute?.addEventListener('click', () => {
      const muted = musicManager.toggleMute();
      syncSettingsMuteBtn(btnSettingsBgmMute, muted);
    });
    sliderSettingsSfx?.addEventListener('input', (e) => {
      const val = Number(e.target.value);
      soundFX.setVolume(val / 100);
      if (labelSettingsSfx) labelSettingsSfx.textContent = `${val}%`;
      soundFX.playPop(1.1);
    });
    btnSettingsSfxMute?.addEventListener('click', () => {
      const muted = soundFX.toggleMute();
      syncSettingsMuteBtn(btnSettingsSfxMute, muted);
      if (!muted) soundFX.playPop(1.15);
    });

    const syncPerfModalUI = () => {
      syncAudioSettingsUI();
      if (!this.performanceController) return;
      const s = this.performanceController.settings;

      // Presets
      document.querySelectorAll('.perf-preset-pill').forEach(btn => {
        const isPresetActive = btn.dataset.preset === s.preset;
        if (isPresetActive) {
          btn.style.background = '#19c8b9';
          btn.style.color = '#ffffff';
          btn.style.borderColor = '#0f8e83';
          btn.style.boxShadow = '0 2px 0 0 #0f8e83';
        } else {
          btn.style.background = '#f7f3df';
          btn.style.color = '#725d42';
          btn.style.borderColor = '#d5cbaf';
          btn.style.boxShadow = 'none';
        }
      });

      // Target FPS pills
      document.querySelectorAll('#perf-target-fps-group .perf-option-pill').forEach(btn => {
        const isActive = Number(btn.dataset.val) === Number(s.targetFps);
        if (isActive) {
          btn.style.background = '#19c8b9';
          btn.style.color = '#ffffff';
          btn.style.borderColor = '#0f8e83';
          btn.style.boxShadow = '0 2px 0 0 #0f8e83';
        } else {
          btn.style.background = '#f7f3df';
          btn.style.color = '#725d42';
          btn.style.borderColor = '#d5cbaf';
          btn.style.boxShadow = 'none';
        }
      });

      // Water reflection pills
      document.querySelectorAll('#perf-water-group .perf-option-pill').forEach(btn => {
        const isActive = btn.dataset.val === s.waterReflections;
        if (isActive) {
          btn.style.background = '#19c8b9';
          btn.style.color = '#ffffff';
          btn.style.borderColor = '#0f8e83';
          btn.style.boxShadow = '0 2px 0 0 #0f8e83';
        } else {
          btn.style.background = '#f7f3df';
          btn.style.color = '#725d42';
          btn.style.borderColor = '#d5cbaf';
          btn.style.boxShadow = 'none';
        }
      });

      // Lighting toggle
      const lightingBtn = document.getElementById('perf-lighting-toggle');
      if (lightingBtn) {
        if (s.lightingQuality === 'gradient') {
          lightingBtn.innerText = 'Gradiente Suave';
          lightingBtn.style.background = '#e6f9f6';
          lightingBtn.style.borderColor = '#19c8b9';
          lightingBtn.style.color = '#0f8e83';
        } else {
          lightingBtn.innerText = 'Flat (Econômica)';
          lightingBtn.style.background = '#f7f3df';
          lightingBtn.style.borderColor = '#d5cbaf';
          lightingBtn.style.color = '#725d42';
        }
      }

      // FPS Counter toggle (controla a exibição na barra inferior)
      const fpsToggleBtn = document.getElementById('perf-fps-counter-toggle');
      const statusFpsItem = document.getElementById('status-fps-item');
      if (fpsToggleBtn) {
        if (s.showFpsCounter) {
          fpsToggleBtn.innerText = 'Visível';
          fpsToggleBtn.style.background = '#e6f9f6';
          fpsToggleBtn.style.borderColor = '#19c8b9';
          fpsToggleBtn.style.color = '#0f8e83';
          if (statusFpsItem) statusFpsItem.style.display = 'inline-block';
        } else {
          fpsToggleBtn.innerText = 'Oculto';
          fpsToggleBtn.style.background = '#f7f3df';
          fpsToggleBtn.style.borderColor = '#d5cbaf';
          fpsToggleBtn.style.color = '#725d42';
          if (statusFpsItem) statusFpsItem.style.display = 'none';
        }
      }
    };

    this.openPerformanceSettingsModal = () => {
      syncPerfModalUI();
      if (perfSettingsModal) perfSettingsModal.style.display = 'flex';
    };

    this.closePerformanceSettingsModal = () => {
      if (perfSettingsModal) perfSettingsModal.style.display = 'none';
    };

    profileSettingsBtn?.addEventListener('click', () => {
      this.closePlayerProfileModal();
      this.openPerformanceSettingsModal();
    });

    closePerfSettingsBtn?.addEventListener('click', () => this.closePerformanceSettingsModal());
    savePerfSettingsBtn?.addEventListener('click', () => {
      this.closePerformanceSettingsModal();
      this.showToast('Configurações de desempenho salvas com sucesso!');
    });

    // Event listeners para Presets
    document.querySelectorAll('.perf-preset-pill').forEach(btn => {
      btn.addEventListener('click', () => {
        const preset = btn.dataset.preset;
        this.performanceController?.applyPreset(preset);
        syncPerfModalUI();
        this.showToast(`Predefinição ${preset.toUpperCase()} aplicada!`);
      });
    });

    // Event listeners para Opções Manuais
    document.querySelectorAll('.perf-option-pill').forEach(btn => {
      btn.addEventListener('click', () => {
        const key = btn.dataset.key;
        let val = btn.dataset.val;
        if (key === 'targetFps') val = Number(val);
        this.performanceController?.setSetting(key, val);
        syncPerfModalUI();
      });
    });

    // Toggle Iluminação
    document.getElementById('perf-lighting-toggle')?.addEventListener('click', () => {
      const current = this.performanceController?.settings?.lightingQuality || 'gradient';
      const next = current === 'gradient' ? 'flat' : 'gradient';
      this.performanceController?.setSetting('lightingQuality', next);
      syncPerfModalUI();
    });

    // Toggle FPS Counter
    document.getElementById('perf-fps-counter-toggle')?.addEventListener('click', () => {
      const current = Boolean(this.performanceController?.settings?.showFpsCounter);
      this.performanceController?.setSetting('showFpsCounter', !current);
      syncPerfModalUI();
    });

    closeProfileModalBtn?.addEventListener('click', () => this.closePlayerProfileModal());
    closeLogoutModalBtn?.addEventListener('click', () => this.closeLogoutConfirmModal());
    cancelLogoutBtn?.addEventListener('click', () => this.closeLogoutConfirmModal());

    profileCustomizeBtn?.addEventListener('click', () => {
      this.closePlayerProfileModal();
      this.openCharacterCreator(this.player.customAvatarConfig);
    });

    profileLogoutBtn?.addEventListener('click', () => {
      this.closePlayerProfileModal();
      this.openLogoutConfirmModal();
    });

    confirmLogoutBtn?.addEventListener('click', () => {
      this.exitToHome({ dismiss: () => this.closeLogoutConfirmModal() });
    });

    this.getLocalPlayerName = () => {
      const cfg = this.player?.customAvatarConfig;
      const user = this.supabaseClient?.user;
      const profile = this.supabaseClient?.profile;
      if (cfg && cfg.name && cfg.name.trim().length > 0 && cfg.name.trim() !== 'Aventureiro') {
        return cfg.name.trim();
      }
      if (profile && profile.nickname && profile.nickname.trim().length > 0) {
        return profile.nickname.trim();
      }
      if (user && !user.isGuest) {
        if (user.nickname && user.nickname.trim().length > 0) return user.nickname.trim();
        if (user.user_metadata?.nickname && user.user_metadata.nickname.trim().length > 0) return user.user_metadata.nickname.trim();
      }
      if (cfg && cfg.name && cfg.name.trim().length > 0) {
        return cfg.name.trim();
      }
      return this.player?.heroData?.name || 'Aventureiro';
    };

    this.handleCustomAvatarSave = (config, wasOnboarding = false) => {
      const cleanName = (config.name && config.name.trim()) ? config.name.trim() : (this.isParentVisitorMode ? 'Responsável' : 'Aventureiro');
      config.name = cleanName;

      if (!this.isParentVisitorMode) this.cromosShop?.restrictEquippedClothes(config);
      this.player.setCustomAvatar(config);
      if (this.isParentVisitorMode) {
        try {
          localStorage.setItem(`kidslearn_parent_avatar_${this.supabaseClient?.user?.id || 'default'}`, JSON.stringify(config));
        } catch (_) {}
        this.supabaseClient?.saveParentProfile?.({ customAvatar: config });
        this.updateHeroHeaderBadge?.('custom_avatar');
        this.player.spawnCraftPoof?.();
        const tutDone = localStorage.getItem('kidslearn_parent_tutorial_done') === 'true';
        if (!tutDone) {
          this.openParentTutorialModal();
        }
        return;
      }
      if (this.player.clothingState && this.player.clothingState !== 'intact') {
        this.player.restoreClothing?.();
      }
      this.player.onboardingCompleted = true;
      if (wasOnboarding) {
        this.player.tutorialCompleted = false;
        this.spawnPlayerAtLuaDock();
      }

      const userId = this.supabaseClient?.user?.id;
      if (userId) {
        localStorage.setItem(`kidslearn_onboarding_done_${userId}`, 'true');
      }
      localStorage.setItem('kidslearn_custom_avatar', JSON.stringify(config));
      localStorage.setItem('kidslearn_active_hero', 'custom_avatar');

      if (this.supabaseClient && !this.supabaseClient.user?.isGuest) {
        if (this.supabaseClient.user) this.supabaseClient.user.nickname = cleanName;
        if (this.supabaseClient.profile) this.supabaseClient.profile.nickname = cleanName;
        this.supabaseClient.syncUserProfile?.({
          nickname: cleanName,
          heroId: 'custom_avatar',
          customAvatar: config,
          x: Math.round(this.player.x),
          y: Math.round(this.player.y)
        });
        this.refreshAuthUI?.();
      }

      this.updateHeroHeaderBadge();
      this.saveGameToStorage(true);
      this.player.spawnCraftPoof();
      
      // Imediatamente sincroniza com todos os outros jogadores conectados no multiplayer
      if (this.multiplayerClient) {
        const isMounted = Boolean(this.player.isMounted && this.dragonManager?.isMounted());
        const activeDragonId = this.dragonManager?.getActiveDragon()?.id || null;
        this.multiplayerClient.sendLocalPlayerUpdate(
          this.player,
          this.player.heroId,
          this.getLocalPlayerName(),
          activeDragonId,
          {
            avatarConfig: config,
            scale: this.player.scale || 1.0,
            dragonMode: this.dragonManager?.mode || (isMounted ? 'mounted' : (activeDragonId ? 'follow' : 'none')),
            flightAltitude: (isMounted && this.dragonManager) ? (this.dragonManager.flightAltitude || 0) : 0,
            dragonX: this.dragonManager ? this.dragonManager.x : null,
            dragonY: this.dragonManager ? this.dragonManager.y : null
          },
          true // Forçar envio imediato ignorando rate limit
        );
      }

      if (wasOnboarding) {
        this.revealGameFromOnboardingBlackout(this.finishStoryArrival);
      } else {
        this.showToast(`Seu personagem ${cleanName} foi atualizado!`);
      }
    };

    this.finishStoryArrival = () => {
      this.onboardingSequenceActive = true;
      this.spawnPlayerAtLuaDock();
      const startTutorial = () => {
        // Só finishTutorial() marca como concluído. Marcar aqui fazia qualquer
        // rechecagem de login esconder o tutorial recém-iniciado e nunca retomá-lo.
        this.player.tutorialCompleted = false;
        this.saveGameToStorage(true);
        this.onboardingSequenceActive = false;
        this.isOnboardingRevealLocked = false;
        this.player.isDialogueActive = false;
        this.player.setCelebrating?.(false);
        this.player.resetKeys?.();
        this.activeDialogueNPC = null;
        this.activeDialogueNpc = null;
        if (this.dialogueSystem) {
          this.dialogueSystem.activeDialogue = null;
          this.dialogueSystem.activeNpc = null;
        }
        try {
          this.tutorialManager?.startTutorial(true);
        } catch (error) {
          console.warn('TutorialManager start error after onboarding:', error);
        }
      };
      const story = this.storyManager;
      if (!story || story.compassReceived || story.hasSeenStoryBeat('prologue_eclipse')) {
        startTutorial();
        return;
      }
      const greet = () => this.triggerStoryBeatOnce('prologue_eclipse', () => {
        story.compassReceived = true;
        this.updateStatusBarShortcuts?.(true);
        this.triggerAutoSave?.();
        if (this.tutorialManager?.playCompassRevealAnimation) {
          this.isOnboardingRevealLocked = true;
          this.player.resetKeys?.();
          this.tutorialManager.playCompassRevealAnimation(startTutorial, { postLandPauseMs: 1200 });
        } else {
          startTutorial();
        }
      });
      if (story.storyHero) {
        this.triggerStoryBeatOnce('prologue_sibling', greet);
      } else {
        greet();
      }
    };

    this.triggerStoryBeatOnce = (beatId, onComplete = null) => {
      if (!beatId || !this.storyManager || !this.dialogueSystem) {
        onComplete?.();
        return false;
      }
      if (this.storyManager.hasSeenStoryBeat(beatId)) {
        onComplete?.();
        return false;
      }
      const playerName = this.getLocalPlayerName?.() || this.player?.customAvatarConfig?.name || 'Aventureiro';
      const beat = getStoryBeatDialogue(beatId, playerName, this.storyManager.storyHero);
      if (!beat) {
        onComplete?.();
        return false;
      }
      // Arrival dialogue must have finished before it is persisted as seen.
      // Otherwise a reload between the passport and the compass loses the introduction.
      const markOnArrivalCompletion = beatId.startsWith('prologue_');
      if (!markOnArrivalCompletion) this.storyManager.markStoryBeatSeen(beatId);
      if (this.player) {
        this.player.isDialogueActive = true;
        this.player.resetKeys?.();
      }

      let anchorNpc = null;
      if (beat.speakerId && this.npcManager?.entities && this.player) {
        let nearestNpc = null;
        let nearestDist = Infinity;
        for (const npc of this.npcManager.entities.values()) {
          if (npc.id === beat.speakerId || npc.tileId === beat.speakerId) {
            const dist = Math.hypot((npc.x ?? 0) - this.player.x, (npc.y ?? 0) - this.player.y);
            if (dist < nearestDist) {
              nearestDist = dist;
              nearestNpc = npc;
            }
          }
        }

        if (nearestNpc) {
          nearestDist = Math.hypot(nearestNpc.x - this.player.x, nearestNpc.y - this.player.y);
          if (beatId.startsWith('prologue_') || nearestDist <= 520) {
            anchorNpc = {
              id: nearestNpc.id || beat.speakerId,
              tileId: nearestNpc.tileId || beat.speakerId,
              name: nearestNpc.name || beat.speakerName,
              worldX: nearestNpc.x,
              worldY: nearestNpc.y,
              entityRef: nearestNpc
            };
          }
        }
      }

      const startBeatDialogue = () => {
        if (anchorNpc?.entityRef) {
          anchorNpc.worldX = anchorNpc.entityRef.x;
          anchorNpc.worldY = anchorNpc.entityRef.y;
        }
        this.dialogueSystem.playStoryBeat(beat, () => {
          if (markOnArrivalCompletion) this.storyManager.markStoryBeatSeen(beatId);
          if (this.player) this.player.isDialogueActive = false;
          this.triggerAutoSave?.();
          onComplete?.();
        }, anchorNpc);
      };

      if (anchorNpc?.entityRef && this.npcManager?.walkNpcToPlayer) {
        if (this.player) {
          this.player.isDialogueActive = true;
          this.player.resetKeys?.();
        }
        this.npcManager.walkNpcToPlayer(anchorNpc.entityRef, this.player, startBeatDialogue, {
          stopDistance: 72,
          maxDuration: 4.5
        });
      } else {
        startBeatDialogue();
      }
      return true;
    };

    this.openCharacterCreator = (config = null, options = {}) => {
      if (!this.characterCreator) return;
      this.rewardBubbleSystem?.flushAndStop();
      const initial = config || this.player.customAvatarConfig || DEFAULT_AVATAR_CONFIG;
      this.characterCreator.open(initial, { storyHero: this.storyManager?.storyHero, ...options });
    };

    this.showOnboardingBlackout = () => {
      let curtain = document.getElementById('onboarding-blackout-curtain');
      if (!curtain) {
        curtain = document.createElement('div');
        curtain.id = 'onboarding-blackout-curtain';
        Object.assign(curtain.style, {
          position: 'fixed',
          inset: '0',
          width: '100vw',
          height: '100dvh',
          background: '#000000',
          zIndex: '9990',
          opacity: '1',
          pointerEvents: 'auto',
          transition: 'opacity 0.85s cubic-bezier(0.22, 1, 0.36, 1)'
        });
        document.body.appendChild(curtain);
      } else {
        curtain.style.transition = 'none';
        curtain.style.opacity = '1';
        curtain.style.pointerEvents = 'auto';
        void curtain.offsetWidth;
        curtain.style.transition = 'opacity 0.85s cubic-bezier(0.22, 1, 0.36, 1)';
      }
      document.body.classList.add('onboarding-blackout-active');
    };

    this.removeOnboardingBlackout = () => {
      document.getElementById('onboarding-blackout-curtain')?.remove();
      document.body.classList.remove('onboarding-blackout-active');
    };

    this.revealGameFromOnboardingBlackout = (onComplete = null) => {
      const curtain = document.getElementById('onboarding-blackout-curtain');
      if (!curtain) {
        document.body.classList.remove('onboarding-blackout-active');
        onComplete?.();
        return;
      }
      let finished = false;
      const done = () => {
        if (finished) return;
        finished = true;
        curtain.remove();
        document.body.classList.remove('onboarding-blackout-active');
        onComplete?.();
      };
      curtain.style.pointerEvents = 'none';
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          curtain.style.opacity = '0';
        });
      });
      curtain.addEventListener('transitionend', done, { once: true });
      setTimeout(done, 950);
    };

    this.checkAndRunOnboardingOrTutorial = (forceNewAccount = false) => {
      const user = this.supabaseClient?.user;
      if (!user || user.isGuest) {
        this.onboardingSequenceActive = false;
        this.removeOnboardingBlackout?.();
        this.tutorialManager?.hideTutorial?.();
        return;
      }

      const userId = user.id || '';
      let forcePrologueReplay = false;
      try {
        if (sessionStorage.getItem('kidslearn_force_prologue_replay') === '1') {
          forcePrologueReplay = true;
          sessionStorage.removeItem('kidslearn_force_prologue_replay');
          this.storyManager?.seenStoryBeats?.delete?.('prologue_eclipse');
          this.storyManager?.seenStoryBeats?.delete?.('prologue_name');
          this.storyManager?.seenStoryBeats?.delete?.('prologue_sibling');
          if (this.storyManager) {
            this.storyManager.storyHero = null;
            this.storyManager.rescueCompleted = false;
          }
        }
      } catch (_) {}
      const explicitlyReset = this.player?.onboardingCompleted === false || forcePrologueReplay;
      const localDone = userId ? localStorage.getItem(`kidslearn_onboarding_done_${userId}`) === 'true' : false;
      const needsOnboarding = forceNewAccount || explicitlyReset || (!localDone && this.player?.onboardingCompleted !== true);

      const story = this.storyManager;
      if (!needsOnboarding && story && !story.storyHero && !this.isParentVisitorMode) {
        if (this.storyHeroSelectionActive || this.krekaEpiloguePlaying) return;
        this.storyHeroSelectionActive = true;
        this.player.isDialogueActive = true;
        this.player.resetKeys?.();
        this.mobileControls?.resetJoystick?.();
        chooseStoryDestiny({
          music: musicManager, effects: soundFX, rescue: false,
          onChosen: id => {
            story.storyHero = id;
            story.rescueCompleted = true;
            if (story.krekaDefeated && story.hasSeenStoryBeat('kreka_epilogue_arrival')) {
              story.siblingLetterReceived = true;
              this.ensureHomeMailbox();
            }
            this.saveGameToStorage(true);
          }
        }).then(() => {
          this.storyHeroSelectionActive = false;
          this.player.isDialogueActive = false;
          this.checkAndRunOnboardingOrTutorial(false);
        }).catch(error => {
          console.warn('Escolha do destino indisponível', error);
          this.storyHeroSelectionActive = false;
          this.player.isDialogueActive = false;
        });
        return;
      }

      if (needsOnboarding) {
        if (
          this.onboardingSequenceActive ||
          this.prologuePlaying ||
          this.firstTimeOnboarding?.isOpen ||
          this.characterCreator?.isOpen
        ) {
          return;
        }
        this.onboardingSequenceActive = true;
        if (forceNewAccount) {
          // Conta recém-criada começa da cutscene: nenhuma flag de história de
          // outra conta no mesmo navegador/página pode pular escolha e diálogos.
          this.storyManager?.importState?.({});
        }
        if (userId) {
          try {
            localStorage.removeItem(`kidslearn_onboarding_done_${userId}`);
            localStorage.removeItem('kidslearncode_tutorial_completed');
            localStorage.removeItem('kidslearncode_coding_tour_done');
          } catch (_) {}
        }
        this.player.onboardingCompleted = false;
        this.player.tutorialCompleted = false;
        if (this.tutorialManager) this.tutorialManager.isCompleted = false;
        this.tutorialManager?.hideTutorial?.();

        // Mantém a tela 100% escura (#000) durante o vídeo, escolha de nome, personalização e passaporte
        this.showOnboardingBlackout();
        this.player.isDialogueActive = true;
        this.player.resetKeys?.();
        this.mobileControls?.resetJoystick?.();

        const openPassportFlow = () => {
          this.spawnPlayerAtLuaDock();
          const avatar = storyHeroAvatar(story?.storyHero);
          if (avatar) this.player.setCustomAvatar(avatar);
          const passport = () => {
            this.player.isDialogueActive = true;
            this.showOnboardingBlackout();
            this.firstTimeOnboarding?.open(avatar?.name || '');
          };
          this.revealGameFromOnboardingBlackout(() => {
            this.triggerStoryBeatOnce('prologue_name', passport);
          });
        };

        if (story && !story.rescueCompleted && !story.hasSeenStoryBeat('prologue_eclipse')) {
          this.prologuePlaying = true;
          this.spawnPlayerAtLuaDock();
          playPrologue({
            mobile: this.mobileEnv?.isMobile, music: musicManager, effects: soundFX,
            selected: story.storyHero,
            onChosen: id => {
              story.storyHero = id;
              this.saveGameToStorage(true);
            },
            onRescued: () => {
              story.rescueCompleted = true;
              this.saveGameToStorage(true);
            }
          }).then(openPassportFlow).catch(err => {
            console.warn('Prólogo indisponível', err);
            this.onboardingSequenceActive = false;
            this.removeOnboardingBlackout?.();
          }).finally(() => {
            this.prologuePlaying = false;
          });
        } else {
          openPassportFlow();
        }
      } else if (story?.storyHero && story.rescueCompleted && !story.compassReceived &&
          !story.hasSeenStoryBeat('prologue_eclipse')) {
        if (!this.onboardingSequenceActive) this.finishStoryArrival();
      } else if (this.player?.tutorialCompleted === false) {
        // Retoma no login de quem ainda não concluiu, sem reiniciar um tutorial ativo
        // a cada evento de autenticação.
        if (!this.tutorialManager?.isTutorialActive?.()) {
          try {
            this.tutorialManager?.startTutorial?.(true);
          } catch (tutErr) {
            console.warn('TutorialManager resume error:', tutErr);
          }
        }
      } else if (!this.tutorialManager?.isTutorialActive?.()) {
        // Tutorial só aparece no primeiro login após criar a conta; nunca reabrir em logins futuros.
        // Rechecagem de login também nunca esconde um tutorial em andamento.
        this.tutorialManager?.hideTutorial?.();
        if (story?.siblingLetterReceived && !story.siblingLetterRead) this.ensureHomeMailbox();
        void this.resumeKrekaEpilogue();
      }
    };

    profileBtn?.addEventListener('click', () => {
      this.openPlayerProfileModal();
    });

    // Shortcut 'P' in Play Mode to open Player Profile Modal
    window.addEventListener('keydown', (e) => {
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
      if (this.mode === 'play' && (e.key === 'p' || e.key === 'P')) {
        this.openPlayerProfileModal();
      }
    });

    // Initialize saved custom avatar
    try {
      const savedCustomRaw = localStorage.getItem('kidslearn_custom_avatar');
      if (savedCustomRaw) {
        this.player.customAvatarConfig = JSON.parse(savedCustomRaw);
      }
    } catch (e) {
      console.warn('Erro ao carregar kidslearn_custom_avatar do localStorage:', e);
    }

    this.player.setCustomAvatar(this.player.customAvatarConfig || DEFAULT_AVATAR_CONFIG);
    this.updateHeroHeaderBadge();
  }

  setupTimeWidget() {
    this.updateTimeWidget();
    if (this.dayNightSystem) {
      this.dayNightSystem.subscribe(() => this.updateTimeWidget());
    }
    // Periodic refresh to keep minute digits and date synchronized
    setInterval(() => this.updateTimeWidget(), 5000);
  }

  updateTimeWidget() {
    if (!this.dayNightSystem) return;
    const info = this.dayNightSystem.getCurrentDateTimeInfo();

    const widget = document.getElementById('ac-time-widget');
    if (!widget) return;

    const dateTextEl = document.getElementById('ac-time-date-text');
    const weekdayTextEl = document.getElementById('ac-time-weekday-text');
    const digitsEl = document.getElementById('ac-time-digits');
    const periodEl = document.getElementById('ac-time-period');
    const cycleIconEl = document.getElementById('ac-time-cycle-icon');

    if (dateTextEl) dateTextEl.textContent = info.dateFormatted;
    if (weekdayTextEl) weekdayTextEl.textContent = `${info.weekday}.`;
    if (digitsEl) digitsEl.textContent = info.formatted;
    if (periodEl) periodEl.textContent = info.period;

    if (cycleIconEl) {
      if (info.isDay) {
        cycleIconEl.innerHTML = `
          <svg class="ac-time-sun-icon" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#ffffff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
            <circle cx="12" cy="12" r="5"></circle>
            <line x1="12" y1="1" x2="12" y2="3"></line>
            <line x1="12" y1="21" x2="12" y2="23"></line>
            <line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line>
            <line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line>
            <line x1="1" y1="12" x2="3" y2="12"></line>
            <line x1="21" y1="12" x2="23" y2="12"></line>
            <line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line>
            <line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line>
          </svg>
        `;
      } else {
        cycleIconEl.innerHTML = `
          <svg class="ac-time-moon-icon" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#ffffff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
            <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path>
          </svg>
        `;
      }
    }
  }

  setupBackpackUI() {
    const modal = document.getElementById('backpack-modal');
    const closeBtn = document.getElementById('btn-close-backpack');
    const quickBackpackBtn = document.getElementById('btn-open-backpack');
    const tabsContainer = document.getElementById('backpack-tabs');

    let selectedItem = null;
    let selectedHouseItem = null;
    let selectedEgg = null;
    let selectedDragon = null;
    let currentTab = 'items';

    const updateWalletBar = () => {
      this.updateGlobalWalletPills();
    };

    // ==========================================
    // TAB 1: ITENS
    // ==========================================
    const itemsGrid = document.getElementById('backpack-items-grid');
    const itemDetailIcon = document.getElementById('pocket-detail-icon');
    const itemDetailName = document.getElementById('pocket-detail-name');
    const itemDetailDesc = document.getElementById('pocket-detail-desc');
    const itemDetailActions = document.getElementById('pocket-detail-actions');
    const btnPlaceItem = document.getElementById('btn-pocket-place');

    const updateItemDetailPanel = (item) => {
      if (!item) {
        if (itemDetailName) itemDetailName.innerText = 'Selecione um item';
        if (itemDetailDesc) itemDetailDesc.innerText = 'Clique em um dos bolsos para ver detalhes e opções.';
        if (itemDetailIcon) itemDetailIcon.innerHTML = `<svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"></path></svg>`;
        if (itemDetailActions) itemDetailActions.style.display = 'none';
        return;
      }

      const iconHtml = this.getInventoryItemVisual(item);
      if (itemDetailIcon) itemDetailIcon.innerHTML = iconHtml;
      if (itemDetailName) itemDetailName.innerText = `${item.name} (x${item.count})`;
      if (itemDetailDesc) itemDetailDesc.innerText = item.desc || 'Item coletado ou fabricado na ilha.';
      if (itemDetailActions) itemDetailActions.style.display = 'flex';
    };

    const renderItemsTab = () => {
      if (!itemsGrid) return;
      this.inventorySystem.consolidateStacks?.();
      itemsGrid.innerHTML = '';
      const rawSlots = this.inventorySystem.getPocketSlots(20);
      const slots = rawSlots.map((it) => {
        if (!it) return null;
        if (this.isItemIndoorOnly(it)) return null;
        if (this.indoorSceneManager?.isIndoor && !this.isItemAllowedIndoors(it)) return null;
        return it;
      });

      const isBattleMode = Boolean(this.battleArena?.isActive());
      slots.forEach((item, slotIndex) => {
        const isHealingItem = item ? this.isHealingBattleItem(item) : false;
        const isDisabledInBattle = isBattleMode && (!item || !isHealingItem);
        const slotEl = document.createElement('div');
        slotEl.className = `ac-pocket-slot ${item ? 'filled' : 'empty'} ${selectedItem?.id === item?.id && item ? 'selected' : ''} ${isDisabledInBattle ? 'battle-disabled' : ''} ${isBattleMode && isHealingItem ? 'battle-heal-ready' : ''}`;
        slotEl.dataset.slot = slotIndex;
        if (item?.id) slotEl.dataset.itemId = item.id;

        if (item) {
          const iconHtml = this.getInventoryItemVisual(item);
          slotEl.innerHTML = `
            <div class="ac-pocket-slot-icon">${iconHtml}</div>
            ${item.count > 1 ? `<span class="ac-pocket-slot-badge">x${item.count}</span>` : ''}
          `;
          slotEl.dataset.tooltip = item.name;
          slotEl.title = isDisabledInBattle
            ? `${item.name} (Desabilitado durante a batalha)`
            : (isBattleMode ? `Usar ${item.name} para curar seu dragão (x${item.count})` : `${item.name} (x${item.count})`);

          if (!isDisabledInBattle) {
            slotEl.addEventListener('click', () => {
              if (isBattleMode && isHealingItem) {
                const res = this.dragonManager?.feedActiveDragon?.(item.id, this.inventorySystem);
                if (res?.success && item.id === 'item_energy_berry') this.checkPurposeByAction('alimentar_dragao');
                if (res?.success) {
                  this.showToast(res.message, 2600);
                  this.updateBattleArenaHUD?.();
                  renderItemsTab();
                  const modalEl = document.getElementById('backpack-modal');
                  if (modalEl) modalEl.classList.remove('battle-bag-open');
                  this.setInventoryDockState?.('collapsed', false);
                } else if (res?.reason) {
                  soundFX.playPop(0.8);
                  this.showToast(res.reason, 2400);
                }
                return;
              }
              selectedItem = item;
              renderItemsTab();
              updateItemDetailPanel(item);
            });
            if (!isBattleMode) {
              this._bindInventorySlotDrag?.(slotEl, item);
            }
          }
        } else {
          slotEl.title = `Bolso Vazio ${slotIndex + 1}`;
          if (!isBattleMode) {
            slotEl.addEventListener('click', () => {
              selectedItem = null;
              renderItemsTab();
              updateItemDetailPanel(null);
            });
          }
        }

        slotEl.addEventListener('mouseenter', () => {
          soundFX.playPop(0.95 + (slotIndex % 5) * 0.04);
        });

        itemsGrid.appendChild(slotEl);
      });

      updateWalletBar();
    };

    btnPlaceItem?.addEventListener('click', () => {
      if (!selectedItem) return;
      if (!this.isInventoryItemPlaceable(selectedItem)) {
        soundFX.playErrorBuzz();
        this.showToast(`${selectedItem.name} não pode ser colocado no chão.`);
        return;
      }

      // Recolhe a gaveta para barra compacta ao posicionar
      this.setInventoryDockState?.('compact', false);

      const tileMeta = this.getInventoryPlacementTile(selectedItem);
      this.startPlacingItemFromInventory(selectedItem, tileMeta.id, tileMeta, false);
    });

    // ==========================================
    // TAB 2: CASA (Móveis exclusivos de interior)
    // ==========================================
    const houseGrid = document.getElementById('backpack-house-grid');
    const houseDetailIcon = document.getElementById('pocket-house-icon');
    const houseDetailName = document.getElementById('pocket-house-name');
    const houseDetailDesc = document.getElementById('pocket-house-desc');
    const houseDetailActions = document.getElementById('pocket-house-actions');
    const btnPlaceHouseItem = document.getElementById('btn-pocket-house-place');

    const updateHouseDetailPanel = (item) => {
      if (!item) {
        if (houseDetailName) houseDetailName.innerText = 'Selecione um móvel';
        if (houseDetailDesc) houseDetailDesc.innerText = 'Móveis exclusivos para decorar o interior da sua casa.';
        if (houseDetailIcon) {
          houseDetailIcon.innerHTML = `<svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5L12 3l9 7.5"></path><path d="M5 9.5V20a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9.5"></path><path d="M9 21v-6h6v6"></path></svg>`;
        }
        if (houseDetailActions) houseDetailActions.style.display = 'none';
        return;
      }

      const iconHtml = this.getInventoryItemVisual(item);
      if (houseDetailIcon) houseDetailIcon.innerHTML = iconHtml;
      if (houseDetailName) houseDetailName.innerText = `${item.name} (x${item.count})`;
      if (houseDetailDesc) houseDetailDesc.innerText = item.desc || 'Móvel exclusivo para decorar o interior da sua casa.';
      if (houseDetailActions) houseDetailActions.style.display = 'flex';
    };

    const renderHouseTab = () => {
      if (!houseGrid) return;
      this.inventorySystem.consolidateStacks?.();
      houseGrid.innerHTML = '';

      const houseItems = (this.inventorySystem.getItems?.() || []).filter((it) => it && this.isItemIndoorOnly(it));
      const slotsCount = Math.max(20, Math.ceil(Math.max(1, houseItems.length) / 5) * 5);

      if (selectedHouseItem && !houseItems.some((it) => it.id === selectedHouseItem.id)) {
        selectedHouseItem = null;
      }

      for (let slotIndex = 0; slotIndex < slotsCount; slotIndex++) {
        const item = houseItems[slotIndex] || null;
        const slotEl = document.createElement('div');
        slotEl.className = `ac-pocket-slot ${item ? 'filled' : 'empty'} ${selectedHouseItem?.id === item?.id && item ? 'selected' : ''}`;
        slotEl.dataset.slot = slotIndex;

        if (item) {
          const iconHtml = this.getInventoryItemVisual(item);
          slotEl.innerHTML = `
            <div class="ac-pocket-slot-icon">${iconHtml}</div>
            ${item.count > 1 ? `<span class="ac-pocket-slot-badge">x${item.count}</span>` : ''}
          `;
          slotEl.dataset.tooltip = item.name;
          slotEl.title = `${item.name} (x${item.count}) — Apenas dentro de casa`;

          slotEl.addEventListener('click', () => {
            selectedHouseItem = item;
            renderHouseTab();
            updateHouseDetailPanel(item);
          });
          this._bindInventorySlotDrag?.(slotEl, item);
        } else {
          slotEl.title = `Espaço de Casa ${slotIndex + 1}`;
          slotEl.addEventListener('click', () => {
            selectedHouseItem = null;
            renderHouseTab();
            updateHouseDetailPanel(null);
          });
        }

        slotEl.addEventListener('mouseenter', () => {
          soundFX.playPop(0.95 + (slotIndex % 5) * 0.04);
        });

        houseGrid.appendChild(slotEl);
      }

      updateWalletBar();
    };

    btnPlaceHouseItem?.addEventListener('click', () => {
      if (!selectedHouseItem) return;
      if (!this.indoorSceneManager?.isIndoor) {
        soundFX.playPop(0.82);
        this.setInventoryDockState?.('collapsed', false);
        this.showPlayerSpeechDialogue('Melhor colocar os móveis apenas dentro de casa.');
        return;
      }
      if (!this.isInventoryItemPlaceable(selectedHouseItem)) {
        soundFX.playErrorBuzz();
        this.showToast(`${selectedHouseItem.name} não pode ser colocado no chão.`);
        return;
      }

      this.setInventoryDockState?.('compact', false);
      const tileMeta = this.getInventoryPlacementTile(selectedHouseItem);
      this.startPlacingItemFromInventory(selectedHouseItem, tileMeta.id, tileMeta, false);
    });

    // ==========================================
    // TAB 3: OVOS
    // ==========================================
    const eggsGrid = document.getElementById('backpack-eggs-grid');
    const eggDetailIcon = document.getElementById('pocket-eggs-icon');
    const eggDetailName = document.getElementById('pocket-eggs-name');
    const eggDetailDesc = document.getElementById('pocket-eggs-desc');
    const eggDetailStats = document.getElementById('pocket-eggs-stats');
    const eggDetailActions = document.getElementById('pocket-eggs-actions');
    const btnWarmEgg = document.getElementById('btn-pocket-warm-egg');
    const btnWarmLabel = document.getElementById('btn-pocket-warm-label');

    const updateEggDetailPanel = (egg) => {
      if (!egg) {
        if (eggDetailName) eggDetailName.innerText = 'Selecione um ovo';
        if (eggDetailDesc) eggDetailDesc.innerText = 'Escolha um ovo de dragão para aquecer no ninho e acelerar a eclosão.';
        if (eggDetailIcon) eggDetailIcon.innerHTML = `<svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><ellipse cx="12" cy="13" rx="7" ry="9"></ellipse></svg>`;
        if (eggDetailStats) eggDetailStats.style.display = 'none';
        if (eggDetailActions) eggDetailActions.style.display = 'none';
        return;
      }

      const pct = Math.min(100, Math.round((egg.warmth / egg.maxWarmth) * 100));
      const iconHtml = this.getInventoryItemVisual(egg);

      if (eggDetailIcon) eggDetailIcon.innerHTML = iconHtml;
      if (eggDetailName) eggDetailName.innerText = egg.name;
      if (eggDetailDesc) eggDetailDesc.innerText = egg.desc;

      if (eggDetailStats) {
        eggDetailStats.style.display = 'block';
        eggDetailStats.innerHTML = `
          <div class="ac-pocket-progress-wrap">
            <div class="ac-pocket-progress-label">
              <span>Calor do Ninho</span>
              <span>${pct}%</span>
            </div>
            <div class="ac-pocket-progress-bar">
              <div class="ac-pocket-progress-fill" style="width: ${pct}%; background: linear-gradient(90deg, #f59e0b, #fbbf24);"></div>
            </div>
          </div>
        `;
      }

      if (eggDetailActions) {
        eggDetailActions.style.display = 'flex';
        if (btnWarmLabel) {
          btnWarmLabel.innerText = pct >= 100 ? 'Chocar Dragão!' : 'Aquecer (+25%)';
        }
      }
    };

    const renderEggsTab = () => {
      if (!eggsGrid) return;
      eggsGrid.innerHTML = '';

      const eggs = this.inventorySystem.getEggs();
      const slotsCount = Math.max(20, Math.ceil(Math.max(1, eggs.length + 1) / 5) * 5);

      for (let i = 0; i < slotsCount; i++) {
        const egg = eggs[i] || null;
        const isSelected = selectedEgg?.id === egg?.id && egg;
        const pct = egg ? Math.min(100, Math.round((egg.warmth / egg.maxWarmth) * 100)) : 0;

        const slotEl = document.createElement('div');
        slotEl.className = `ac-pocket-slot ${egg ? 'filled' : 'empty'} ${isSelected ? 'selected' : ''}`;
        slotEl.dataset.slot = i;

        if (egg) {
          const iconHtml = this.getInventoryItemVisual(egg);
          slotEl.innerHTML = `
            <div class="ac-pocket-slot-icon" style="color: #f59e0b;">${iconHtml}</div>
            <span class="ac-pocket-slot-badge" style="background: #b45309; border-color: #f59e0b;">${pct}%</span>
          `;
          slotEl.dataset.tooltip = egg.name || 'Ovo de Dragão';
          slotEl.title = `${egg.name} (Calor: ${pct}%)`;

          slotEl.addEventListener('click', () => {
            selectedEgg = egg;
            renderEggsTab();
            updateEggDetailPanel(egg);
          });
        } else {
          slotEl.title = `Bolso Vazio ${i + 1}`;
          slotEl.addEventListener('click', () => {
            selectedEgg = null;
            renderEggsTab();
            updateEggDetailPanel(null);
          });
        }

        slotEl.addEventListener('mouseenter', () => {
          soundFX.playPop(1.05 + (i % 5) * 0.04);
        });

        eggsGrid.appendChild(slotEl);
      }

      updateWalletBar();
    };

    const warmSelectedEgg = () => {
      if (!selectedEgg) return;
      soundFX.playPop(1.2);
      const res = this.inventorySystem.warmEgg(selectedEgg.id, 25);
      if (res.success) {
        if (res.hatched) {
          soundFX.playSuccess();
          const adoptRes = this.dragonManager.adoptHatchedDragon(selectedEgg.speciesId);
          this.inventorySystem.removeEgg(selectedEgg.id);
          this.player.spawnCraftPoof();
          this.showToast(`O ${selectedEgg.name} chocou! ${adoptRes.dragon?.name || 'Um novo dragão'} se juntou ao seu grupo e formação!`);
          selectedEgg = null;
          this.triggerAutoSave();
          this.updateDragonQuickHUD?.();
          this.updateDragonSkillBar?.();
          renderEggsTab();
          updateEggDetailPanel(null);
        } else {
          this.player.spawnCraftPoof();
          this.showToast(`Você aqueceu o ${selectedEgg.name}! Calor: ${res.warmth}%`);
          renderEggsTab();
          updateEggDetailPanel(selectedEgg);
        }
      }
    };

    btnWarmEgg?.addEventListener('click', warmSelectedEgg);

    // ==========================================
    // TAB 4: DRAGÕES (FORMAÇÃO 4 SLOTS & DRAG & DROP)
    // ==========================================
    const formationSlotsEl = document.getElementById('backpack-formation-slots');
    const dragonsGrid = document.getElementById('backpack-dragons-grid');
    const dragonDetailIcon = document.getElementById('pocket-dragons-icon');
    const dragonDetailName = document.getElementById('pocket-dragons-name');
    const dragonDetailDesc = document.getElementById('pocket-dragons-desc');
    const dragonDetailSkillsList = document.getElementById('pocket-dragons-skills-list');
    const dragonDetailStats = document.getElementById('pocket-dragons-stats');
    const dragonDetailActions = document.getElementById('pocket-dragons-actions');
    const btnMountDragon = document.getElementById('btn-pocket-mount-dragon');
    const btnMountLabel = document.getElementById('btn-pocket-mount-label');
    const btnFollowDragon = document.getElementById('btn-pocket-follow-dragon');
    const btnFollowLabel = document.getElementById('btn-pocket-follow-label');

    let dragonDetailAnimInterval = null;

    const stopDragonDetailAnimation = () => {
      if (dragonDetailAnimInterval) {
        clearInterval(dragonDetailAnimInterval);
        dragonDetailAnimInterval = null;
      }
    };

    const startDragonDetailAnimation = (drag) => {
      stopDragonDetailAnimation();
      if (!dragonDetailIcon || !drag) return;

      dragonDetailIcon.style.borderColor = drag.color || '#38bdf8';
      dragonDetailIcon.style.boxShadow = `0 6px 18px ${drag.color || '#38bdf8'}45, inset 0 2px 6px rgba(255, 255, 255, 0.85)`;

      const portrait = dragonPortraitPath(drag.id);
      if (portrait) {
        let frame = 1;
        
        dragonDetailIcon.innerHTML = `
          <div class="dragon-highlight-stage">
            <img id="dragon-detail-animated-img" src="${portrait}" alt="${drag.name}" style="width: 84px; height: 84px; object-fit: contain; filter: drop-shadow(0 4px 6px rgba(0,0,0,0.22));" />
          </div>
        `;
        
        const animatedImg = document.getElementById('dragon-detail-animated-img');
        
        dragonDetailAnimInterval = setInterval(() => {
          frame = (frame % 8) + 1;
          if (animatedImg) {
            animatedImg.src = dragonPortraitPath(drag.id, frame);
          }
        }, 100);
      } else {
        const fallbackSrc = drag.iconPath || drag.image || '';
        dragonDetailIcon.innerHTML = fallbackSrc
          ? `
            <div class="dragon-highlight-stage">
              <img src="${fallbackSrc}" alt="${drag.name}" style="width: 84px; height: 84px; object-fit: contain; filter: drop-shadow(0 4px 6px rgba(0,0,0,0.22));" />
            </div>
          `
          : '';
      }
    };

    const updateDragonDetailPanel = (drag) => {
      if (!drag) {
        stopDragonDetailAnimation();
        if (dragonDetailName) dragonDetailName.innerText = 'Selecione um dragão';
        if (dragonDetailDesc) dragonDetailDesc.innerText = 'Escolha um dragão do seu grupo para montar ou acompanhar sua exploração.';
        if (dragonDetailIcon) {
          dragonDetailIcon.style.borderColor = '#c4b89e';
          dragonDetailIcon.style.boxShadow = 'none';
          dragonDetailIcon.innerHTML = `<svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon></svg>`;
        }
        if (dragonDetailSkillsList) dragonDetailSkillsList.innerHTML = '';
        if (dragonDetailStats) dragonDetailStats.style.display = 'none';
        if (dragonDetailActions) dragonDetailActions.style.display = 'none';
        return;
      }

      const activeDragon = this.dragonManager.getActiveDragon();
      const isMounted = this.dragonManager.isMounted();
      const isActive = activeDragon?.id === drag.id;

      startDragonDetailAnimation(drag);

      if (dragonDetailName) {
        dragonDetailName.innerText = `${drag.name} (Nv. ${drag.level || 1})`;
      }
      if (dragonDetailDesc) {
        dragonDetailDesc.innerText = `Elemento: ${drag.element} • Categoria: ${drag.category.toUpperCase()} • ${drag.desc}`;
      }

      // Render 4 Skills preview with level progression notes
      if (dragonDetailSkillsList) {
        const skills = drag.skills || DRAGON_CATALOG.find(d => d.id === drag.id)?.skills || [];
        dragonDetailSkillsList.innerHTML = `
          <div style="font-weight: 800; font-size: 0.76rem; color: #794f27; margin-bottom: 4px; text-align: left; width: 100%;">4 Habilidades Elementais [Teclas 1 a 4]:</div>
          <div class="pocket-skills-grid">
            ${skills.map((s, idx) => `
              <div class="pocket-skill-row" title="${s.desc || s.name}">
                <span class="pocket-skill-key">${s.key || (idx + 1)}</span>
                <span class="pocket-skill-icon">${getDragonSkillIconSvg(s, drag, { size: 28 })}</span>
                <span class="pocket-skill-name">${s.name}</span>
                <span class="pocket-skill-tag" style="${s.type === 'dodge' ? 'background: #fef3c7; color: #d97706;' : (s.type === 'ultimate' ? 'background: #ede9fe; color: #7c3aed;' : '')}">${s.type === 'dodge' ? 'Esquiva' : (s.type === 'ultimate' ? 'Ult' : (s.type === 'terrain' ? 'Terreno' : 'Ataque'))}</span>
              </div>
            `).join('')}
          </div>
        `;
      }

      if (dragonDetailStats) {
        dragonDetailStats.style.display = 'block';
        dragonDetailStats.innerHTML = `
          <div class="ac-pocket-stats-grid">
            <div class="ac-pocket-stat-row">
              <span class="ac-pocket-stat-label">Vida (HP)</span>
              <span class="ac-pocket-stat-val">${Math.round(drag.hp || 0)}/${drag.maxHp || 100}</span>
            </div>
            <div class="ac-pocket-stat-row">
              <span class="ac-pocket-stat-label">Energia</span>
              <span class="ac-pocket-stat-val">${Math.round(drag.energy !== undefined ? drag.energy : 100)}/${drag.maxEnergy || 100}</span>
            </div>
            <div class="ac-pocket-stat-row full-width">
              <span class="ac-pocket-stat-label">Alcance da Skill</span>
              <span class="ac-pocket-stat-val">${(drag.level || 1) <= 4 ? '1 Tile Frontal' : ((drag.level || 1) <= 14 ? '2-3 Tiles' : ((drag.level || 1) <= 39 ? '4-6 Tiles' : ((drag.level || 1) <= 79 ? '8-12 Tiles' : 'Tela Toda (Mega AoE)')))}</span>
            </div>
          </div>
        `;
      }

      if (dragonDetailActions) {
        dragonDetailActions.style.display = 'flex';
        if (btnMountLabel) {
          btnMountLabel.innerText = isActive && isMounted ? 'Desmontar' : 'Montar [Espaço]';
        }
        if (btnMountDragon) {
          btnMountDragon.className = `ac-pocket-action-btn ${isActive && isMounted ? 'danger' : ''}`;
        }
        if (btnFollowLabel) {
          btnFollowLabel.innerText = isActive && !isMounted ? 'Acompanhando' : 'Acompanhar';
        }
      }
    };

    const renderDragonsTab = () => {
      // 1. Render Top 4-Slot Battle Formation with Drag & Drop
      if (formationSlotsEl) {
        formationSlotsEl.innerHTML = '';
        const formation = this.dragonManager.getFormation();
        const activeDragon = this.dragonManager.getActiveDragon();

        for (let i = 0; i < 4; i++) {
          const drag = formation[i];
          const isActive = drag && activeDragon?.id === drag.id;
          const slotCard = document.createElement('div');
          slotCard.className = `ac-formation-slot-card ${drag ? 'filled' : 'empty'} ${isActive ? 'active-leader' : ''}`;
          slotCard.dataset.slotIndex = i;

          if (drag) {
            slotCard.draggable = true;
            slotCard.innerHTML = `
              <span class="ac-formation-slot-badge">Slot ${i + 1}</span>
              <div class="dragon-hud-avatar">
                ${getDragonAvatarSvg(drag, 34)}
              </div>
              <span style="font-size: 0.72rem; font-weight: 800; color: #794f27; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 90%;">${drag.name.split(',')[0]}</span>
              <span class="dragon-hud-level-badge">Nv.${drag.level || 1}</span>
            `;

            slotCard.addEventListener('dragstart', (e) => {
              e.dataTransfer.setData('text/plain', JSON.stringify({ type: 'formation_slot', fromIndex: i, dragonId: drag.id }));
              slotCard.style.opacity = '0.5';
            });
            slotCard.addEventListener('dragend', () => {
              slotCard.style.opacity = '1';
            });
            slotCard.addEventListener('click', () => {
              selectedDragon = drag;
              renderDragonsTab();
              updateDragonDetailPanel(drag);
            });
          } else {
            slotCard.innerHTML = `
              <span class="ac-formation-slot-badge">Slot ${i + 1}</span>
              <div style="font-size: 1.4rem; color: #b3a082; font-weight: 700;">+</div>
              <span style="font-size: 0.68rem; color: #8a7b66; font-weight: 700;">Vazio</span>
            `;
          }

          // Drag and drop listeners on formation slots
          slotCard.addEventListener('dragover', (e) => {
            e.preventDefault();
            slotCard.classList.add('drag-over');
          });
          slotCard.addEventListener('dragleave', () => {
            slotCard.classList.remove('drag-over');
          });
          slotCard.addEventListener('drop', (e) => {
            e.preventDefault();
            slotCard.classList.remove('drag-over');
            try {
              const data = JSON.parse(e.dataTransfer.getData('text/plain'));
              if (data.type === 'formation_slot') {
                this.dragonManager.swapFormation(data.fromIndex, i);
                this.showToast(`Posições de dragão trocadas!`);
              } else if (data.type === 'reserve_dragon') {
                this.dragonManager.setFormationSlot(i, data.dragonId);
                this.showToast(`Dragão definido no Slot ${i + 1}!`);
              }
              renderDragonsTab();
              this.updateDragonQuickHUD?.();
            } catch (err) {}
          });

          formationSlotsEl.appendChild(slotCard);
        }
      }

      // 2. Render Reserve Grid Pockets (Draggable to formation)
      if (dragonsGrid) {
        dragonsGrid.innerHTML = '';
        const party = this.dragonManager.getParty();
        const activeDragon = this.dragonManager.getActiveDragon();
        const isMounted = this.dragonManager.isMounted();
        const slotsCount = Math.max(20, Math.ceil(Math.max(1, party.length + 1) / 5) * 5);

        for (let i = 0; i < slotsCount; i++) {
          const drag = party[i] || null;
          const isActive = drag && activeDragon?.id === drag.id;
          const isSelected = selectedDragon?.id === drag?.id && drag;

          const slotEl = document.createElement('div');
          slotEl.className = `ac-pocket-slot ${drag ? 'filled' : 'empty'} ${isSelected ? 'selected' : ''} ${isActive ? 'equipped' : ''}`;
          slotEl.dataset.slot = i;

          if (drag) {
            slotEl.draggable = true;
            slotEl.innerHTML = `
              <div class="ac-pocket-slot-icon" style="color: ${drag.color || '#38bdf8'}; display: flex; align-items: center; justify-content: center;">
                ${getDragonAvatarSvg(drag, 32)}
              </div>
              <span class="ac-pocket-slot-badge" style="background: #0369a1; border-color: #38bdf8;">Nv.${drag.level || 1}</span>
            `;
            slotEl.dataset.tooltip = (drag.name || 'Dragão').split(',')[0];
            slotEl.title = `${drag.name} (Nv.${drag.level || 1})${isActive ? (isMounted ? ' - Montado' : ' - Acompanhando') : ''} (Arraste para a formação)`;

            slotEl.addEventListener('dragstart', (e) => {
              e.dataTransfer.setData('text/plain', JSON.stringify({ type: 'reserve_dragon', dragonId: drag.id }));
            });

            slotEl.addEventListener('click', () => {
              selectedDragon = drag;
              renderDragonsTab();
              updateDragonDetailPanel(drag);
            });
          } else {
            slotEl.title = `Bolso Vazio ${i + 1}`;
            slotEl.addEventListener('click', () => {
              selectedDragon = null;
              renderDragonsTab();
              updateDragonDetailPanel(null);
            });
          }

          slotEl.addEventListener('mouseenter', () => {
            soundFX.playPop(1.1 + (i % 5) * 0.04);
          });

          dragonsGrid.appendChild(slotEl);
        }
      }

      updateWalletBar();
    };

    btnMountDragon?.addEventListener('click', () => {
      if (!selectedDragon) return;
      const activeDragon = this.dragonManager.getActiveDragon();
      const isMounted = this.dragonManager.isMounted();
      const isActive = activeDragon?.id === selectedDragon.id;

      if (isActive && isMounted) {
        if (this.tileMap && !this.dragonManager.canDismountAt(this.player, this.tileMap, this.assetLoader)) {
          return;
        }
        this.dragonManager.setMode('follow');
        this.player.isMounted = false;
        this.updateQuickMountHUD?.(false);
        this.showToast(`Você desmontou de ${selectedDragon.name}.`);
      } else {
        this.dragonManager.setActiveDragon(selectedDragon.id);
        this.dragonManager.setMode('mounted');
        this.player.isMounted = true;
        this.player.mountSpeedMultiplier = selectedDragon.mountSpeedMultiplier || 1.8;
        this.updateQuickMountHUD?.(true);
        this.showToast(`Você montou em ${selectedDragon.name}! (+Velocidade)`);
      }
      renderDragonsTab();
      updateDragonDetailPanel(selectedDragon);
      this.updateDragonQuickHUD?.();
      this.updateDragonSkillBar?.();
    });

    btnFollowDragon?.addEventListener('click', () => {
      if (!selectedDragon) return;
      if (this.dragonManager.isMounted()) {
        if (this.tileMap && !this.dragonManager.canDismountAt(this.player, this.tileMap, this.assetLoader)) {
          return;
        }
      }
      this.dragonManager.setActiveDragon(selectedDragon.id);
      this.dragonManager.setMode('follow');
      this.player.isMounted = false;
      this.updateQuickMountHUD?.(false);
      this.showToast(`${selectedDragon.name} agora está te acompanhando!`);
      renderDragonsTab();
      updateDragonDetailPanel(selectedDragon);
      this.updateDragonQuickHUD?.();
      this.updateDragonSkillBar?.();
    });

    // ==========================================
    // TAB SWITCHER
    // ==========================================
    const switchTab = (tabName) => {
      currentTab = tabName;
      if (tabName !== 'dragons') {
        stopDragonDetailAnimation();
      }
      document.querySelectorAll('.backpack-tab').forEach(t => {
        t.classList.toggle('active', t.dataset.tab === tabName);
      });

      const renderQuestsTab = () => {
        const questsGrid = document.getElementById('backpack-quests-grid');
        if (!questsGrid) return;
        if (!questsGrid.dataset.questGuardBound) {
          questsGrid.dataset.questGuardBound = '1';
          const warnProtected = (e) => {
            if (!e.target.closest('[data-quest-item-id], .quest-item-card')) return;
            e.preventDefault();
            soundFX.playErrorBuzz?.();
            this.showToast('Itens de Missões são protegidos: não podem ser descartados, jogados no mundo ou vendidos.', 3500);
          };
          questsGrid.addEventListener('contextmenu', warnProtected);
          questsGrid.addEventListener('dragstart', (e) => {
            if (!document.getElementById('lunar-altar-modal-overlay')) {
              warnProtected(e);
            }
          });
        }
        const sm = this.storyManager;
        const CRYSTAL_META = [
          { id: 'crystal_code_harmony', name: 'Cristal da Harmonia', desc: 'Relíquia da Ilha Lua. Encaixe no Altar da Lua.', color: '#19c8b9', dark: '#0f8e83' },
          { id: 'crystal_code_ice', name: 'Cristal de Gelo', desc: 'Relíquia da Ilha Glacial. Encaixe no Altar da Lua.', color: '#38bdf8', dark: '#0284c7' },
          { id: 'crystal_code_magma', name: 'Cristal de Magma', desc: 'Relíquia da Ilha Vulcânica. Encaixe no Altar da Lua.', color: '#f97316', dark: '#c2410c' },
          { id: 'crystal_code_thunder', name: 'Cristal do Trovão', desc: 'Relíquia da Ilha Tempestuosa. Encaixe no Altar da Lua.', color: '#f59e0b', dark: '#b45309' }
        ];
        const questEntries = [];
        for (const c of CRYSTAL_META) {
          if (sm?.hasCrystal?.(c.id)) {
            const inserted = Boolean(sm?.hasInsertedCrystal?.(c.id));
            questEntries.push({
              id: c.id,
              name: c.name,
              desc: inserted ? 'Já encaixado no Santuário do Altar da Lua.' : c.desc,
              badge: inserted ? 'No Altar' : 'Cristal Elemental',
              iconHtml: `<svg width="30" height="30" viewBox="0 0 24 24" fill="none"><polygon points="12,2 20,10 12,22 4,10" fill="${c.color}" stroke="${c.dark}" stroke-width="2" stroke-linejoin="round"/><polygon points="12,4 8,10 12,11" fill="#ffffff" opacity="0.65"/></svg>`
            });
          }
        }
        const invQuests = this.inventorySystem?.getQuestItems?.() || [];
        for (const it of invQuests) {
          if (questEntries.some(e => e.id === it.id)) continue;
          questEntries.push({
            id: it.id,
            name: it.name || it.id,
            desc: it.desc || 'Item essencial de missão.',
            badge: `x${it.count || 1} • Protegido`,
            iconHtml: this.getInventoryItemVisual(it)
          });
        }
        if (questEntries.length === 0) {
          questsGrid.innerHTML = `<p style="grid-column:1/-1;text-align:center;color:#8a7b66;font-weight:700;padding:20px 0;">Nenhum item de missão na bolsa ainda. Complete desafios nas ilhas para coletar os Cristais!</p>`;
          return;
        }
        questsGrid.innerHTML = questEntries.map(q => `
          <div class="backpack-quest-card" draggable="true" data-quest-item-id="${q.id}" style="background:#fdfbf7;border:2px solid #c4b89e;border-radius:16px;padding:12px;display:flex;flex-direction:column;gap:6px;cursor:var(--animal-cursor-grab,grab);user-select:none;">
            <div style="display:flex;align-items:center;gap:10px;">
              <div style="width:44px;height:44px;flex-shrink:0;border-radius:12px;background:#f7f3df;border:2px solid #e5dcc5;display:flex;align-items:center;justify-content:center;padding:4px;">${q.iconHtml}</div>
              <div style="min-width:0;">
                <strong style="display:block;font-size:0.86rem;color:#794f27;line-height:1.2;">${q.name}</strong>
                <span style="display:inline-block;font-size:0.68rem;font-weight:800;padding:2px 7px;border-radius:50px;background:#e6f9f6;color:#0f8e83;border:1px solid #19c8b9;margin-top:2px;">${q.badge}</span>
              </div>
            </div>
            <p style="margin:0;font-size:0.75rem;color:#8a7b66;line-height:1.3;">${q.desc}</p>
          </div>
        `).join('');

        questsGrid.querySelectorAll('.backpack-quest-card').forEach(cardEl => {
          cardEl.addEventListener('dragstart', (e) => {
            const qid = cardEl.dataset.questItemId;
            this._draggingQuestCrystalId = qid;
            e.dataTransfer.effectAllowed = 'copyMove';
            e.dataTransfer.setData('text/plain', qid);
            cardEl.style.opacity = '0.55';
          });
          cardEl.addEventListener('dragend', () => {
            this._draggingQuestCrystalId = null;
            cardEl.style.opacity = '';
          });
        });
      };

      const contents = ['items', 'house', 'eggs', 'dragons', 'quests'];
      contents.forEach(name => {
        const el = document.getElementById(`tab-content-${name}`);
        if (el) el.style.display = (name === tabName) ? 'flex' : 'none';
      });

      if (tabName === 'items') {
        renderItemsTab();
        updateItemDetailPanel(selectedItem);
      } else if (tabName === 'house') {
        renderHouseTab();
        updateHouseDetailPanel(selectedHouseItem);
      } else if (tabName === 'eggs') {
        renderEggsTab();
        updateEggDetailPanel(selectedEgg);
      } else if (tabName === 'dragons') {
        renderDragonsTab();
        updateDragonDetailPanel(selectedDragon);
      } else if (tabName === 'quests') {
        renderQuestsTab();
      }
    };

    tabsContainer?.querySelectorAll('.backpack-tab').forEach(tab => {
      tab.addEventListener('click', () => {
        switchTab(tab.dataset.tab);
      });
    });

    // ==========================================
    // BOTTOM HORIZONTAL DOCK (3-STATE + DRAG & DROP)
    // ==========================================
    const horizontalTrack = document.getElementById('ac-dock-horizontal-track');
    const horizontalSlots = document.getElementById('ac-dock-horizontal-slots');
    const btnCycleTab = document.getElementById('btn-dock-cycle-tab');
    const compactTabLabel = document.getElementById('dock-compact-tab-label');
    const btnCollapsedPill = document.getElementById('ac-dock-collapsed-pill');
    const btnToggleExpand = document.getElementById('btn-dock-toggle-expand');
    const btnMinimizeToPill = document.getElementById('btn-dock-collapse-pill');
    const tooltipEl = document.getElementById('ac-dock-tooltip');
    const tooltipTitle = document.getElementById('ac-dock-tooltip-title');
    const tooltipSub = document.getElementById('ac-dock-tooltip-sub');

    const compactTabs = [
      { id: 'items', label: 'Itens' },
      { id: 'house', label: 'Casa' },
      { id: 'eggs', label: 'Ovos' }
    ];

    const showDockTooltip = (slotEl, item, subOverride = null) => {
      if (!tooltipEl || !item) return;
      const rect = slotEl.getBoundingClientRect();
      const placeable = this.isInventoryItemPlaceable(item);
      if (tooltipTitle) tooltipTitle.innerText = `${item.name}${item.count > 1 ? ` (x${item.count})` : ''}`;
      if (tooltipSub) tooltipSub.innerText = subOverride || (placeable ? 'Arraste para o mapa' : 'Item de bolso');
      tooltipEl.style.left = `${rect.left + rect.width / 2}px`;
      tooltipEl.style.top = `${rect.top - 6}px`;
      tooltipEl.classList.add('visible');
    };

    const hideDockTooltip = () => {
      tooltipEl?.classList.remove('visible');
    };

    const isMobileBackpackMode = () => document.body.classList.contains('is-mobile-device');

    const ensureMobileActionPill = () => {
      if (!modal) return null;
      let pill = document.getElementById('ac-mobile-action-pill');
      if (!pill) {
        pill = document.createElement('div');
        pill.id = 'ac-mobile-action-pill';
        pill.className = 'ac-mobile-action-pill';
        pill.setAttribute('aria-live', 'polite');
        const shell = document.getElementById('ac-dock-shell');
        if (shell && shell.parentElement === modal) {
          modal.insertBefore(pill, shell);
        } else {
          modal.prepend(pill);
        }
      }
      return pill;
    };

    const hideMobileActionPill = () => {
      const pill = document.getElementById('ac-mobile-action-pill');
      if (pill) {
        pill.classList.remove('visible');
        pill.innerHTML = '';
      }
    };

    const showMobileActionPill = ({ title, actionLabel = '', onAction = null }) => {
      if (!isMobileBackpackMode()) return;
      const pill = ensureMobileActionPill();
      if (!pill) return;
      pill.innerHTML = '';

      const labelEl = document.createElement('span');
      labelEl.className = 'ac-mobile-action-pill-name';
      labelEl.textContent = title;
      pill.appendChild(labelEl);

      if (actionLabel && typeof onAction === 'function') {
        const actBtn = document.createElement('button');
        actBtn.type = 'button';
        actBtn.className = 'ac-mobile-action-pill-btn';
        actBtn.textContent = actionLabel;
        actBtn.addEventListener('click', (ev) => {
          ev.preventDefault();
          ev.stopPropagation();
          onAction();
        });
        pill.appendChild(actBtn);
      }

      const closePillBtn = document.createElement('button');
      closePillBtn.type = 'button';
      closePillBtn.className = 'ac-mobile-action-pill-close';
      closePillBtn.setAttribute('aria-label', 'Fechar detalhes');
      closePillBtn.innerHTML = `
        <svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">
          <line x1="18" y1="6" x2="6" y2="18"></line>
          <line x1="6" y1="6" x2="18" y2="18"></line>
        </svg>`;
      closePillBtn.addEventListener('click', (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        selectedItem = null;
        selectedEgg = null;
        hideMobileActionPill();
        renderCompactBar();
      });
      pill.appendChild(closePillBtn);

      pill.classList.add('visible');
    };

    // Drag-from-slot-to-world (mouse + touch Pointer Events: segurar/arrastar > 6px ativa preview no mapa)
    const bindSlotDragToWorld = (slotEl, item) => {
      if (!item) return;
      slotEl.addEventListener('pointerdown', (downEvent) => {
        if (downEvent.pointerType === 'mouse' && downEvent.button !== 0) return;
        if (this.mode !== 'play') return;
        if (this.isAnyModalOpen()) return;
        const pointerId = downEvent.pointerId;
        const isTouch = downEvent.pointerType !== 'mouse';
        const startX = downEvent.clientX;
        const startY = downEvent.clientY;
        const threshold = isTouch ? 12 : 6;
        let dragStarted = false;
        let holdTimer = null;

        const beginSlotWorldDrag = (clientX, clientY) => {
          if (dragStarted) return;
          dragStarted = true;
          clearTimeout(holdTimer);
          holdTimer = null;
          hideDockTooltip();

          if (!this.indoorSceneManager?.isIndoor && this.isItemIndoorOnly(item)) {
            cleanup();
            soundFX.playPop(0.82);
            this.setInventoryDockState?.('collapsed', false);
            this.showPlayerSpeechDialogue('Melhor colocar os móveis apenas dentro de casa.');
            return;
          }

          if (!this.isInventoryItemPlaceable(item)) {
            cleanup();
            soundFX.playErrorBuzz();
            this.showToast(`${item.name} não pode ser colocado no mapa.`);
            return;
          }

          if (modal?.dataset.dockState === 'expanded') {
            this.setInventoryDockState('compact', false);
          }

          const tileMeta = this.getInventoryPlacementTile(item);
          soundFX.playPickUp();
          this.startPlacingItemFromInventory(item, tileMeta.id, tileMeta, true);
          window.dispatchEvent(new MouseEvent('mousemove', { bubbles: true, cancelable: true, clientX, clientY, button: 0, buttons: 1 }));
          if (!isTouch) {
            cleanup();
          }
        };

        if (isTouch && this.isInventoryItemPlaceable(item)) {
          holdTimer = setTimeout(() => {
            beginSlotWorldDrag(startX, startY);
          }, 210);
        }

        const onMove = (moveEvent) => {
          if (moveEvent.pointerId !== pointerId) return;
          const dx = moveEvent.clientX - startX;
          const dy = moveEvent.clientY - startY;
          const dist = Math.hypot(dx, dy);
          if (!dragStarted) {
            if (dist > threshold) {
              const inHorizontalStrip = Boolean(slotEl.closest('#ac-dock-horizontal-slots'));
              if (isTouch && inHorizontalStrip && Math.abs(dx) > Math.abs(dy) * 1.15) {
                // Usuário está rolando a barra 1x horizontalmente no mobile -> cancela tentativa de arraste
                cleanup();
                return;
              }
              if (isTouch && !inHorizontalStrip && Math.abs(dy) > Math.abs(dx) * 1.4 && holdTimer) {
                // Usuário está rolando a grade da mochila verticalmente -> cancela tentativa de arraste
                cleanup();
                return;
              }
              beginSlotWorldDrag(moveEvent.clientX, moveEvent.clientY);
            }
          } else if (isTouch) {
            moveEvent.preventDefault();
            window.dispatchEvent(new MouseEvent('mousemove', {
              bubbles: true,
              cancelable: true,
              clientX: moveEvent.clientX,
              clientY: moveEvent.clientY,
              button: 0,
              buttons: 1
            }));
          }
        };

        const onTouchMoveLock = (te) => {
          if (dragStarted) te.preventDefault();
        };

        const onEnd = (endEvent) => {
          if (endEvent.pointerId !== pointerId) return;
          const wasTouchDrag = dragStarted && isTouch;
          cleanup();
          if (wasTouchDrag) {
            window.dispatchEvent(new MouseEvent('mousemove', {
              bubbles: true,
              cancelable: true,
              clientX: endEvent.clientX,
              clientY: endEvent.clientY,
              button: 0,
              buttons: 1
            }));
            window.dispatchEvent(new MouseEvent('mouseup', {
              bubbles: true,
              cancelable: true,
              clientX: endEvent.clientX,
              clientY: endEvent.clientY,
              button: 0,
              buttons: 0
            }));
          }
        };

        const cleanup = () => {
          clearTimeout(holdTimer);
          holdTimer = null;
          window.removeEventListener('pointermove', onMove);
          window.removeEventListener('pointerup', onEnd);
          window.removeEventListener('pointercancel', onEnd);
          document.removeEventListener('touchmove', onTouchMoveLock);
        };

        window.addEventListener('pointermove', onMove, { passive: false });
        window.addEventListener('pointerup', onEnd);
        window.addEventListener('pointercancel', onEnd);
        if (isTouch) {
          document.addEventListener('touchmove', onTouchMoveLock, { passive: false });
        }
      });
    };
    this._bindInventorySlotDrag = bindSlotDragToWorld;

    const renderCompactBar = () => {
      if (!horizontalSlots) return;
      this.inventorySystem.consolidateStacks?.();
      horizontalSlots.innerHTML = '';

      const activeTabMeta = compactTabs.find(t => t.id === currentTab) || compactTabs[0];
      if (compactTabLabel) compactTabLabel.innerText = activeTabMeta.label;

      if (activeTabMeta.id === 'eggs') {
        const eggs = this.inventorySystem.getEggs();
        const slotsCount = Math.max(8, eggs.length);
        for (let i = 0; i < slotsCount; i++) {
          const egg = eggs[i] || null;
          const slotEl = document.createElement('div');
          slotEl.className = `ac-dock-slot ${egg ? 'filled' : 'empty'} ${selectedEgg?.id === egg?.id && egg ? 'selected' : ''}`;
          if (egg) {
            slotEl.innerHTML = `
              <div class="ac-dock-slot-icon">${this.getInventoryItemVisual(egg)}</div>
              <span class="ac-dock-slot-badge">${egg.warmth || 0}%</span>
            `;
            slotEl.addEventListener('click', () => {
              selectedEgg = egg;
              selectedItem = null;
              if (isMobileBackpackMode()) {
                renderCompactBar();
                soundFX.playPop(1.08);
                const warmth = egg.warmth || 0;
                showMobileActionPill({
                  title: `${egg.name} (${warmth}%)`,
                  actionLabel: warmth >= 75 ? 'Chocar' : 'Aquecer',
                  onAction: () => {
                    warmSelectedEgg();
                    renderCompactBar();
                    if (!selectedEgg) {
                      hideMobileActionPill();
                    } else {
                      const nextWarmth = selectedEgg.warmth || 0;
                      showMobileActionPill({
                        title: `${selectedEgg.name} (${nextWarmth}%)`,
                        actionLabel: nextWarmth >= 75 ? 'Chocar' : 'Aquecer',
                        onAction: () => {
                          warmSelectedEgg();
                          renderCompactBar();
                          if (!selectedEgg) hideMobileActionPill();
                        }
                      });
                    }
                  }
                });
                return;
              }
              this.setInventoryDockState('expanded', true);
              switchTab('eggs');
            });
            slotEl.addEventListener('mouseenter', () => {
              soundFX.playPop(0.95 + (i % 6) * 0.035);
              showDockTooltip(slotEl, egg, `Calor: ${egg.warmth || 0}% • Clique para chocar`);
            });
            slotEl.addEventListener('mouseleave', hideDockTooltip);
          } else {
            slotEl.title = `Ninho Vazio ${i + 1}`;
          }
          horizontalSlots.appendChild(slotEl);
        }
        updateWalletBar();
        return;
      }

      let slots;
      if (activeTabMeta.id === 'house') {
        const houseItems = (this.inventorySystem.getItems?.() || []).filter((it) => it && this.isItemIndoorOnly(it));
        slots = Array.from({ length: Math.max(10, houseItems.length) }, (_, i) => houseItems[i] || null);
      } else {
        const rawDockSlots = this.inventorySystem.getPocketSlots(10);
        slots = rawDockSlots.map((it) => {
          if (!it) return null;
          if (this.isItemIndoorOnly(it)) return null;
          if (this.indoorSceneManager?.isIndoor && !this.isItemAllowedIndoors(it)) return null;
          return it;
        });
      }
      slots.forEach((item, slotIndex) => {
        const slotEl = document.createElement('div');
        slotEl.className = `ac-dock-slot ${item ? 'filled' : 'empty'} ${selectedItem?.id === item?.id && item ? 'selected' : ''}`;
        slotEl.dataset.slot = slotIndex;
        if (item?.id) slotEl.dataset.itemId = item.id;

        if (item) {
          const iconHtml = this.getInventoryItemVisual(item);
          slotEl.innerHTML = `
            <div class="ac-dock-slot-icon">${iconHtml}</div>
            ${item.count > 1 ? `<span class="ac-dock-slot-badge">x${item.count}</span>` : ''}
          `;

          slotEl.addEventListener('click', () => {
            selectedItem = item;
            selectedEgg = null;
            renderCompactBar();
            updateItemDetailPanel(item);
            soundFX.playPop(1.08);
            if (isMobileBackpackMode()) {
              const placeable = this.isInventoryItemPlaceable(item);
              const healable = this.isHealingBattleItem(item) && Boolean(this.dragonManager?.getActiveDragon?.());
              const labelCount = item.count > 1 ? ` x${item.count}` : '';
              if (placeable) {
                showMobileActionPill({
                  title: `${item.name}${labelCount}`,
                  actionLabel: 'Colocar no mapa',
                  onAction: () => {
                    hideMobileActionPill();
                    this.setInventoryDockState?.('collapsed', false);
                    const tileMeta = this.getInventoryPlacementTile(item);
                    this.startPlacingItemFromInventory(item, tileMeta.id, tileMeta, false);
                  }
                });
              } else if (healable) {
                showMobileActionPill({
                  title: `${item.name}${labelCount}`,
                  actionLabel: 'Usar',
                  onAction: () => {
                    const res = this.dragonManager?.feedActiveDragon?.(item.id, this.inventorySystem);
                if (res?.success && item.id === 'item_energy_berry') this.checkPurposeByAction('alimentar_dragao');
                    if (res?.success) {
                      this.showToast(res.message, 2400);
                      renderCompactBar();
                      hideMobileActionPill();
                    } else if (res?.reason) {
                      soundFX.playPop(0.8);
                      this.showToast(res.reason, 2200);
                    }
                  }
                });
              } else {
                showMobileActionPill({
                  title: `${item.name}${labelCount}`
                });
              }
            }
          });

          slotEl.addEventListener('mouseenter', () => {
            soundFX.playPop(0.95 + (slotIndex % 6) * 0.035);
            showDockTooltip(slotEl, item);
          });
          slotEl.addEventListener('mouseleave', hideDockTooltip);

          bindSlotDragToWorld(slotEl, item);
        } else {
          slotEl.title = `Bolso Vazio ${slotIndex + 1}`;
          slotEl.addEventListener('mouseenter', hideDockTooltip);
          if (isMobileBackpackMode()) {
            slotEl.addEventListener('click', () => {
              selectedItem = null;
              selectedEgg = null;
              hideMobileActionPill();
              renderCompactBar();
            });
          }
        }

        horizontalSlots.appendChild(slotEl);
      });

      updateWalletBar();
    };

    // Seta para trocar a aba diretamente na barra compacta (Itens -> Ferram. -> Ovos)
    btnCycleTab?.addEventListener('click', () => {
      if (this.isAnyModalOpen()) return;
      const idx = compactTabs.findIndex(t => t.id === currentTab);
      const next = compactTabs[(idx + 1) % compactTabs.length];
      currentTab = next.id;
      hideMobileActionPill();
      renderCompactBar();
      soundFX.playPop(1.12);
    });

    // Pílula minimizada -> abre a barra horizontal de 1 linha (compact)
    btnCollapsedPill?.addEventListener('click', () => {
      this.setInventoryDockState('compact', true);
    });

    // Seta 2x -> expande a mochila completa para cima
    btnToggleExpand?.addEventListener('click', () => {
      this.setInventoryDockState('expanded', true);
    });

    // Seta para baixo na barra compacta -> volta para a pílula minimizada
    btnMinimizeToPill?.addEventListener('click', () => {
      this.setInventoryDockState('collapsed', true);
    });

    // Wheel support direto na scrollbar horizontal
    horizontalTrack?.addEventListener('wheel', (e) => {
      if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
        e.preventDefault();
        horizontalTrack.scrollLeft += e.deltaY;
      }
    }, { passive: false });

    this.setInventoryDockState = (newState = 'collapsed', playAudio = true) => {
      if (!modal) return;
      const isMobile = isMobileBackpackMode();
      const validStates = ['collapsed', 'compact', 'expanded'];
      let targetState = validStates.includes(newState) ? newState : 'collapsed';
      const prevState = modal.dataset.dockState || 'collapsed';
      const isMountedOnDragon = Boolean(this.player?.isMounted || this.dragonManager?.isMounted());
      const inBattle = Boolean(this.battleArena?.isActive?.());
      const inBattleBag = Boolean(!isMobile && inBattle && modal.classList.contains('battle-bag-open'));

      if (isMobile) {
        if ((inBattle || isMountedOnDragon) && targetState !== 'collapsed') {
          targetState = 'collapsed';
        } else if (targetState === 'expanded') {
          targetState = 'compact';
        }
      } else if (isMountedOnDragon && targetState !== 'collapsed' && !inBattleBag) {
        return;
      }

      const stateRank = { collapsed: 0, compact: 1, expanded: 2 };
      const isOpeningDock = stateRank[targetState] > stateRank[prevState];
      if (isOpeningDock && !inBattleBag && this.isAnyModalOpen()) return;

      hideDockTooltip();
      if (targetState === 'collapsed') {
        hideMobileActionPill();
      }
      modal.classList.remove('state-collapsed', 'state-compact', 'state-expanded');
      modal.classList.add(`state-${targetState}`);
      modal.dataset.dockState = targetState;

      if (isMobile) {
        const isCompactOpen = targetState === 'compact';
        document.body.classList.toggle('mobile-backpack-open', isCompactOpen);
        document.getElementById('btn-mobile-backpack')?.classList.toggle('active', isCompactOpen);
      } else {
        document.body.classList.remove('mobile-backpack-open');
      }

      if (playAudio && prevState !== targetState) {
        const isOpening =
          targetState === 'expanded' ||
          (prevState === 'collapsed' && targetState === 'compact');
        soundFX.playDrawerToggle(isOpening);
      }

      if (targetState === 'expanded') {
        switchTab(currentTab || 'items');
        this.tutorialManager?.onBackpackOpened();
      } else if (targetState === 'compact') {
        stopDragonDetailAnimation();
        renderCompactBar();
        if (isMobile) {
          this.tutorialManager?.onBackpackOpened();
        }
      } else {
        stopDragonDetailAnimation();
      }

      // Reposiciona overlays do tutorial se estiverem visíveis
      this.tutorialManager?.updateSafeOverlayPositions?.();
    };

    this.openBackpackModal = (initialTab = 'items') => {
      if (this.isParentVisitorMode) return;
      if (!modal) return;
      const inBattle = Boolean(this.battleArena?.isActive());
      const isMounted = Boolean(this.player?.isMounted || this.dragonManager?.isMounted());
      if (isMobileBackpackMode()) {
        if (inBattle || isMounted) return;
        currentTab = initialTab === 'eggs' ? 'eggs' : 'items';
        this.setInventoryDockState('compact', true);
        return;
      }
      if (!inBattle && isMounted) return;
      currentTab = inBattle ? 'items' : initialTab;
      if (inBattle) {
        modal.classList.remove('hidden-while-mounted');
        modal.classList.add('battle-bag-open');
        modal.style.display = '';
      }
      this.setInventoryDockState('expanded', true);
      if (inBattle) renderItemsTab();
    };

    // Seta para baixo no modo expandido desce 1 nível (Expandida -> Barra de 1 linha, ou fecha em batalha)
    closeBtn?.addEventListener('click', () => {
      if (this.battleArena?.isActive()) {
        modal?.classList.remove('battle-bag-open');
        this.setInventoryDockState('collapsed', true);
        return;
      }
      this.setInventoryDockState('compact', true);
    });

    // Botão da mochila no topo alterna entre Expandida e Minimizada (pílula)
    quickBackpackBtn?.addEventListener('click', () => {
      const curr = modal?.dataset.dockState || 'collapsed';
      this.setInventoryDockState(curr === 'expanded' ? 'collapsed' : 'expanded', true);
    });

    // Auto-refresh compact bar and expanded tab whenever inventory changes
    this.inventorySystem.subscribe(() => {
      renderCompactBar();
      if (modal?.dataset.dockState === 'expanded') {
        if (currentTab === 'items') renderItemsTab();
        else if (currentTab === 'eggs') renderEggsTab();
        else if (currentTab === 'dragons') renderDragonsTab();
      }
    });

    // Initial render in collapsed (minimized pill) state
    renderCompactBar();
    this.setInventoryDockState('collapsed', false);

    // Shortcut 'B' and 'I' in Play Mode to toggle Expanded Drawer <-> Minimized Pill (healing-only bag in Battle)
    window.addEventListener('keydown', (e) => {
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
      if (this.mode === 'play' && (e.key === 'b' || e.key === 'B' || e.key === 'i' || e.key === 'I')) {
        if (this.battleArena?.isActive()) {
          this.toggleBattleHealingBag();
          return;
        }
        if (!this.featureUnlockManager?.isUnlocked?.('backpack')) return;
        if (this.player?.isMounted || this.dragonManager?.isMounted()) return;
        const curr = modal?.dataset.dockState || 'collapsed';
        if (curr === 'expanded') {
          this.setInventoryDockState('collapsed', true);
        } else {
          if (this.isAnyModalOpen()) return;
          this.setInventoryDockState('expanded', true);
        }
      }
    });
  }

  openCodingChallengeModal(lessonIdOrIndex = null, customOptions = null) {
    const modal = document.getElementById('coding-modal') || document.getElementById('coding-studio-modal');
    if (!modal) return;

    // Sempre abre com a gaveta de Código Lua recolhida para manter a tela limpa e focada nos blocos
    modal.classList.remove('is-lua-drawer-open', 'mobile-show-code');
    const btnToggleDrawer = document.getElementById('btn-toggle-lua-drawer');
    if (btnToggleDrawer) {
      btnToggleDrawer.classList.remove('is-open');
      btnToggleDrawer.setAttribute('aria-expanded', 'false');
      const lbl = btnToggleDrawer.querySelector('span');
      if (lbl) lbl.textContent = 'Ver Código Lua';
    }

    modal.setAttribute('aria-label', customOptions?.title || 'Estúdio de Códigos');
    const mentorNameEl = document.getElementById('coding-mentor-name');
    const pedagogyPillEl = document.getElementById('coding-pedagogy-pill');
    const unlockIconEl = document.getElementById('lesson-unlock-icon');
    const unlockNameEl = document.getElementById('lesson-unlock-name');
    const xpTextEl = document.getElementById('lesson-xp-text');
    const goldTextEl = document.getElementById('lesson-gold-text');
    const codeEditor = document.getElementById('lua-code-editor');
    const mentorAvatarEl = document.getElementById('lesson-mentor-avatar');

    this._codingCustomOptions = customOptions || null;
    if (customOptions) {
      const targetName = customOptions.unlock || 'Novo Item';
      this._currentCodingTargetName = targetName;
      if (mentorNameEl) mentorNameEl.innerText = customOptions.mentor || 'Impressora 3D';
      if (pedagogyPillEl) pedagogyPillEl.style.display = 'none';
      if (xpTextEl) xpTextEl.innerText = '+100 XP';
      if (goldTextEl) goldTextEl.innerText = '+50 Moedas';
      if (unlockNameEl) unlockNameEl.innerText = targetName;
      if (unlockIconEl) {
        unlockIconEl.innerHTML = this.getInventoryItemVisual({
          id: customOptions.unlockId, iconKey: customOptions.iconKey, name: targetName
        });
      }
      if (mentorAvatarEl) {
        const npcPortrait = this.getNpcPortrait('npc_monkey_builder');
        mentorAvatarEl.innerHTML = npcPortrait
          ? `<img src="${npcPortrait}" alt="Mestre" style="width:100%;height:100%;object-fit:cover;border-radius:50%;">`
          : mentorAvatarEl.innerHTML;
      }
      if (codeEditor) codeEditor.value = customOptions.starterLua || '';
      if (this.scratchEngine) {
        this.scratchEngine.loadLessonBlocks(
          customOptions.blocks || null,
          customOptions.starterLua || '',
          {
            id: customOptions.recipeId || 'diy_recipe',
            title: customOptions.title || 'Impressora 3D',
            starterLua: customOptions.starterLua || '',
            unlockedAssetId: customOptions.unlockId || 'prop_chair_wood',
            unlockedAssetName: targetName
          }
        );
      }
      this.setCodingMentorSpeech?.(`Vamos criar ${targetName}! Toque ou arraste a peça brilhando.`, 'neutral');
    } else {
      let lesson = null;
      if (lessonIdOrIndex !== null && lessonIdOrIndex !== undefined) {
        lesson = this.blocklySystem.setLesson(lessonIdOrIndex);
      } else {
        lesson = this.blocklySystem.getCurrentLesson();
      }

      if (!lesson) {
        lesson = this.blocklySystem.setLesson(0);
      }

      const pendingPurpose = lesson
        ? this.pendingPurposeBlockingLesson(lesson.id)
        : null;
      if (pendingPurpose) {
        this.showToast(`${lesson.mentor}: ${pendingPurpose.purpose.objective}! A próxima lição libera depois disso.`, 6000);
        return;
      }

      if (lesson) {
        const targetName = lesson.unlockedAssetName || 'Item Especial';
        this._currentCodingTargetName = targetName;
        if (mentorNameEl) mentorNameEl.innerText = lesson.mentor || 'Mestre da Ilha';
        if (xpTextEl) xpTextEl.innerText = `+${lesson.rewardXP} XP`;
        if (goldTextEl) goldTextEl.innerText = `+${lesson.rewardGold} Moedas`;
        if (unlockNameEl) unlockNameEl.innerText = targetName;
        if (unlockIconEl) {
          unlockIconEl.innerHTML = this.getInventoryItemVisual({
            id: lesson.unlockedAssetId, name: targetName
          });
        }

        const npcId = lesson.npcId || 'npc_monkey_builder';
        if (mentorAvatarEl) {
          const npcPortrait = this.getNpcPortrait(npcId);
          mentorAvatarEl.innerHTML = `<img src="${npcPortrait}" alt="Mentor" style="width:100%;height:100%;object-fit:cover;border-radius:50%;">`;
        }
        const mentorBubbleEl = document.getElementById('coding-mentor-bubble');
        if (mentorBubbleEl) {
          const mentorColor = this.dialogueSystem?.resolveCharacterThemeColor?.(npcId);
          if (mentorColor) mentorBubbleEl.style.setProperty('--bubble-stroke', mentorColor);
          else mentorBubbleEl.style.removeProperty('--bubble-stroke');
        }

        const pedagogyMeta = this.blocklySystem.getLessonPedagogyMode?.(lesson) || { mode: 'teach', label: 'Aprender', hint: '' };
        if (pedagogyPillEl) {
          pedagogyPillEl.style.display = 'inline-flex';
          pedagogyPillEl.textContent = pedagogyMeta.mode === 'twist' ? 'Caça ao Bug' : (pedagogyMeta.mode === 'test' ? 'Desafio' : 'Aprender');
        }
        this._codingFailStreak = 0;

        if (codeEditor) codeEditor.value = lesson.starterLua;
        if (this.scratchEngine) {
          this.scratchEngine.loadLessonBlocks(lesson.blocks, lesson.starterLua, lesson, pedagogyMeta.mode);
        }

        const shortOpening = pedagogyMeta.mode === 'twist'
          ? `Ache o bug na mesa para fabricar ${targetName}!`
          : `Vamos criar ${targetName}! Toque ou arraste a peça brilhando.`;
        this.setCodingMentorSpeech?.(shortOpening, 'neutral');
      }
    }

    modal.style.display = 'flex';
    this.updateDirectLuaEditAvailability?.(true);
    this.tutorialManager?.onCodingModalOpened();
    if (this.scratchEngine) {
      this.updateCodingItemPreview?.(this.scratchEngine.getAssemblyProgress());
    }
  }

  getNpcPortrait(npcId) {
    const npcData = CharacterRegistry.getNPCData(npcId);
    if (npcData?.avatarConfig && this.player?.modularAvatarRenderer) {
      try {
        return this.player.modularAvatarRenderer.getAvatarHeadPortrait(npcData.avatarConfig, 128);
      } catch (e) {
        console.warn('Erro ao gerar retrato modular do NPC:', e);
      }
    }
    return npcData?.portrait || '';
  }

  setupCodingStudioUI() {
    const modal = document.getElementById('coding-modal') || document.getElementById('coding-studio-modal');
    const closeBtn = document.getElementById('btn-close-coding');
    const codeEditor = document.getElementById('lua-code-editor');
    const consoleOut = document.getElementById('lua-console-output');
    const btnRun = document.getElementById('btn-run-lua');
    const btnReset = document.getElementById('btn-reset-lua');
    const btnClearWorkspace = document.getElementById('btn-clear-workspace');
    const paletteEl = document.getElementById('scratch-palette');
    const workspaceEl = document.getElementById('scratch-workspace');

    const syntaxDisplayEl = document.getElementById('codekit-syntax-display');
    const btnToggleLuaEdit = document.getElementById('btn-toggle-lua-edit');

    if (!modal || !codeEditor) return;

    if (this.scratchEngine) {
      if (paletteEl) this.scratchEngine.setPaletteContainer(paletteEl);
      if (workspaceEl) this.scratchEngine.setWorkspaceContainer(workspaceEl);
      if (codeEditor) this.scratchEngine.setCodeOutputContainer(codeEditor, syntaxDisplayEl);
    }

    // Helper: Balão falante do Mentor (substitui o terminal escuro técnico)
    const mentorBubbleEl = document.getElementById('coding-mentor-bubble');
    const mentorDescEl = document.getElementById('lesson-desc');
    this.setCodingMentorSpeech = (message, mood = 'neutral') => {
      if (mentorDescEl) mentorDescEl.textContent = message;
      if (mentorBubbleEl) mentorBubbleEl.dataset.mood = mood;
    };

    // Helper: Prévia Viva do Item + Pulso do Botão Executar
    const previewCardEl = document.getElementById('codekit-item-preview');
    const progressBarEl = document.getElementById('codekit-progress-bar');
    const progressTextEl = document.getElementById('codekit-progress-text');
    this.updateCodingItemPreview = (progress) => {
      if (!progress) return;
      const { filled, total, percent, isReady, nextAction } = progress;
      if (progressBarEl) progressBarEl.style.width = `${percent}%`;
      if (progressTextEl) progressTextEl.textContent = total > 0 ? `${filled}/${total}` : 'Pronto';
      if (previewCardEl) {
        previewCardEl.dataset.ready = isReady ? 'true' : 'false';
        previewCardEl.dataset.progressStage = isReady ? 'ready' : (filled > 0 ? 'mid' : 'start');
      }
      if (btnRun) {
        btnRun.classList.toggle('is-ready-pulse', Boolean(isReady));
      }
      if (isReady && total > 0) {
        this.setCodingMentorSpeech(`Tudo encaixado! Agora aperte Executar & Fabricar!`, 'happy');
      } else if (filled > 0 && nextAction?.kind === 'fix_value') {
        this.setCodingMentorSpeech(`Quase lá! Ajuste o valor na peça destacada.`, 'hint');
      } else if (filled > 0) {
        this.setCodingMentorSpeech(`Boa! Falta encaixar mais ${total - filled} ${total - filled === 1 ? 'peça' : 'peças'}.`, 'neutral');
      }
    };

    if (this.scratchEngine) {
      this.scratchEngine.onWorkspaceStateChanged = (progress) => {
        this.updateCodingItemPreview(progress);
      };
    }

    // Gaveta Recolhível de Código Lua (recolhida por padrão)
    const btnToggleLuaDrawer = document.getElementById('btn-toggle-lua-drawer');
    const btnCloseLuaDrawer = document.getElementById('btn-close-lua-drawer');
    const setLuaDrawerOpen = (open) => {
      modal.classList.toggle('is-lua-drawer-open', Boolean(open));
      if (btnToggleLuaDrawer) {
        btnToggleLuaDrawer.classList.toggle('is-open', Boolean(open));
        btnToggleLuaDrawer.setAttribute('aria-expanded', open ? 'true' : 'false');
        const lbl = btnToggleLuaDrawer.querySelector('span');
        if (lbl) lbl.textContent = open ? 'Ocultar Lua' : 'Ver Código Lua';
      }
    };
    btnToggleLuaDrawer?.addEventListener('click', () => {
      soundFX.playPop(1.05);
      setLuaDrawerOpen(!modal.classList.contains('is-lua-drawer-open'));
    });
    btnCloseLuaDrawer?.addEventListener('click', () => {
      soundFX.playPop(0.9);
      setLuaDrawerOpen(false);
    });

    // Modo Híbrido: Travado durante a campanha (foco 100% nos blocos); liberado no Pós-Game (após despertar Astra)
    const LOCK_SVG = '<svg class="ui-icon" style="width: 13px; height: 13px;" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 10 0v4"></path></svg>';
    const EDIT_SVG = '<svg class="ui-icon" style="width: 13px; height: 13px;" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"></path><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path></svg>';

    let directLuaEditMode = false;
    const isDirectLuaUnlocked = () => Boolean(this.storyManager?.astraAwakened);

    const setDirectLuaEditMode = (enabled) => {
      const unlocked = isDirectLuaUnlocked();
      directLuaEditMode = Boolean(enabled) && unlocked;

      if (directLuaEditMode) {
        codeEditor.removeAttribute('readonly');
        codeEditor.style.display = 'block';
        if (syntaxDisplayEl) syntaxDisplayEl.style.display = 'none';
        if (btnToggleLuaEdit) {
          btnToggleLuaEdit.innerHTML = `${EDIT_SVG}<span>Voltar p/ Blocos</span>`;
          btnToggleLuaEdit.style.background = '#19c8b9';
          btnToggleLuaEdit.style.color = '#fdfbf7';
          btnToggleLuaEdit.style.opacity = '1';
          btnToggleLuaEdit.title = 'Voltar para a prévia sincronizada pelos blocos';
        }
        codeEditor.focus();
      } else {
        codeEditor.setAttribute('readonly', 'true');
        codeEditor.style.display = 'none';
        if (syntaxDisplayEl) {
          syntaxDisplayEl.style.display = '';
          if (this.scratchEngine && codeEditor.value) {
            syntaxDisplayEl.innerHTML = this.scratchEngine.renderSyntaxHighlightedLua(codeEditor.value);
          }
        }
        if (btnToggleLuaEdit) {
          if (unlocked) {
            btnToggleLuaEdit.innerHTML = `${EDIT_SVG}<span>Digitar Lua</span>`;
            btnToggleLuaEdit.style.background = '';
            btnToggleLuaEdit.style.color = '';
            btnToggleLuaEdit.style.opacity = '1';
            btnToggleLuaEdit.title = 'Digitar código Lua diretamente (Pós-Game desbloqueado)';
          } else {
            btnToggleLuaEdit.innerHTML = `${LOCK_SVG}<span>Digitar Lua (Pós-Game)</span>`;
            btnToggleLuaEdit.style.background = '';
            btnToggleLuaEdit.style.color = '';
            btnToggleLuaEdit.style.opacity = '0.72';
            btnToggleLuaEdit.title = 'Desbloqueado no Pós-Game após despertar Astra';
          }
        }
      }
    };

    this.updateDirectLuaEditAvailability = (resetToBlocks = false) => {
      setDirectLuaEditMode(resetToBlocks ? false : directLuaEditMode);
    };
    this.updateDirectLuaEditAvailability(true);

    btnToggleLuaEdit?.addEventListener('click', () => {
      if (!isDirectLuaUnlocked()) {
        soundFX.playPop(0.75);
        this.showToast('O modo Digitar Lua é desbloqueado no Pós-Game após despertar Astra! Monte sua solução com os blocos.', 4200);
        return;
      }
      soundFX.playPop(1.08);
      setDirectLuaEditMode(!directLuaEditMode);
    });

    // Clear Workspace Button
    btnClearWorkspace?.addEventListener('click', () => {
      if (this.scratchEngine) {
        this.scratchEngine.clearWorkspace();
        this.setCodingMentorSpeech?.('Mesa limpa! Toque ou arraste a peça brilhando para recomeçar.', 'neutral');
      }
    });

    // Ajuda Direta do Mestre (clicando no próprio avatar do Mestre — encaixa/corrige exatamente o próximo passo!)
    const btnMentorAssist = document.getElementById('btn-mentor-assist');
    let mentorAssistBusy = false;
    btnMentorAssist?.addEventListener('click', () => {
      if (mentorAssistBusy || !this.scratchEngine) return;
      mentorAssistBusy = true;
      btnMentorAssist.classList.add('is-assisting');
      soundFX.playPop(1.15);

      this.scratchEngine.snapNextBlockWithAnimation((result) => {
        mentorAssistBusy = false;
        btnMentorAssist.classList.remove('is-assisting');
        if (!result) return;
        if (result.kind === 'ready') {
          this.setCodingMentorSpeech('Já está tudo prontinho! Aperte o botão verde Executar & Fabricar!', 'happy');
        } else if (result.kind === 'fix_value') {
          this.setCodingMentorSpeech('Pronto! Eu ajustei o valor certinho para você.', 'hint');
        } else if (result.kind === 'move') {
          this.setCodingMentorSpeech('Pronto! Coloquei essa peça no lugar exato.', 'hint');
        } else {
          this.setCodingMentorSpeech(
            result.progress?.isReady
              ? 'Prontinho! Agora aperte Executar & Fabricar!'
              : 'Pronto! Encaixei essa peça para você. Tente a próxima!',
            result.progress?.isReady ? 'happy' : 'hint'
          );
        }
      });
    });

    // Mini-animação de celebração no card do item antes de entregar a recompensa
    const playCodingPreviewCelebration = (onDone) => {
      if (!previewCardEl) {
        onDone?.();
        return;
      }
      soundFX.playFanfare?.();
      previewCardEl.classList.remove('is-celebrating');
      void previewCardEl.offsetWidth;
      previewCardEl.classList.add('is-celebrating');

      const sparkContainer = document.getElementById('codekit-preview-sparkles');
      if (sparkContainer) {
        sparkContainer.innerHTML = '';
        const colors = ['#ffcc00', '#19c8b9', '#34d399', '#f59e0b', '#fb7185'];
        for (let i = 0; i < 12; i++) {
          const dot = document.createElement('span');
          dot.className = 'codekit-sparkle-dot';
          const angle = (Math.PI * 2 * i) / 12;
          const dist = 28 + (i % 3) * 14;
          dot.style.left = '50%';
          dot.style.top = '50%';
          dot.style.background = colors[i % colors.length];
          dot.style.setProperty('--sx', `${Math.round(Math.cos(angle) * dist)}px`);
          dot.style.setProperty('--sy', `${Math.round(Math.sin(angle) * dist)}px`);
          sparkContainer.appendChild(dot);
        }
      }

      setTimeout(() => {
        previewCardEl.classList.remove('is-celebrating');
        if (sparkContainer) sparkContainer.innerHTML = '';
        onDone?.();
      }, 620);
    };

    closeBtn?.addEventListener('click', () => {
      soundFX.playPop(0.85);
      modal.style.display = 'none';
      this.scratchEngine?.removeGhostOverlay();
    });

    // Run code & execute physical item crafting / inventory deposit
    let isRunningCodingCraft = false;
    btnRun?.addEventListener('click', () => {
      if (isRunningCodingCraft) return;
      const code = codeEditor.value;
      const custom = this._codingCustomOptions;
      const currentLesson = this.blocklySystem.getCurrentLesson();
      const deferCompletion = !custom && Boolean(purposeForLesson(currentLesson?.id)) &&
        !this.blocklySystem.completedLessons.has(currentLesson.id);
      const res = this.blocklySystem.runScript(code, {}, {
        deferCompletion,
        expectedOutput: custom?.expectedOutput || null
      });

      if (!res.success) {
        this._codingFailStreak = (this._codingFailStreak || 0) + 1;
        soundFX.playErrorBuzz?.();
        workspaceEl?.animate(
          [
            { transform: 'translateX(0)' },
            { transform: 'translateX(-6px)' },
            { transform: 'translateX(6px)' },
            { transform: 'translateX(-4px)' },
            { transform: 'translateX(0)' }
          ],
          { duration: 280, easing: 'ease-out' }
        );

        const hintMsg = this._codingFailStreak >= 2
          ? `Quase lá! Confira os espaços pontilhados ou toque em mim (Ajuda) que eu encaixo para você.`
          : (res.message || 'Ops! Confira se todas as peças estão nos espaços certos.');
        this.setCodingMentorSpeech(hintMsg, 'error');
        this.showToast(res.message, 3600);
        return;
      }

      isRunningCodingCraft = true;
      this._codingFailStreak = 0;
      this.setCodingMentorSpeech(`Incrível! ${this._currentCodingTargetName || 'Criação'} fabricado com sucesso!`, 'happy');

      playCodingPreviewCelebration(() => {
        isRunningCodingCraft = false;
        if (modal.style.display !== 'none') modal.style.display = 'none';
        this.scratchEngine?.removeGhostOverlay();
        this.player.spawnCraftPoof();
        this.camera.follow(this.player.x + 32, this.player.y + 32, 1.0);

        // Impressora 3D: programa certo consome os materiais e imprime
        // 1 unidade de uso único. Erro não chega aqui e não consome nada.
        if (custom?.recipeId) {
          const recipe = this.craftingSystem.getRecipes().find(r => r.id === custom.recipeId);
          const printed = recipe ? this.craftingSystem.craftItem(recipe.id, this.player) : { success: false };
          if (!printed.success) {
            soundFX.playErrorBuzz?.();
            this.showToast(printed.reason || 'Materiais insuficientes! Nada foi consumido.', 4200);
            return;
          }
          const addRes = this.inventorySystem.addItem(recipe.assetId, 1, { name: recipe.name });
          if (!addRes.success) {
            this.craftingSystem.refundMaterials(recipe);
            this.showToast(addRes.reason || 'Sua mochila está cheia! Materiais devolvidos.', 4200);
            return;
          }
          this.showToast(`${recipe.name} impresso e guardado na sua Bolsa! É de uso único: colocou, consumiu.`, 4800);
          this.grantReward({ xp: 40, gold: 0, alreadyCreditedCurrency: false, alreadyAddedItems: [addRes] });
          this.triggerAutoSave();
          return;
        }

        const lesson = currentLesson;
        const addedItems = [];
        if (res.unlockedAssetId && res.unlockedAssetId !== 'dragon_mythic_lua') {
          const addRes = this.inventorySystem.addItem(res.unlockedAssetId, 1, {
            name: res.unlockedAssetName || res.unlockedAssetId
          });
          if (addRes.success) addedItems.push(addRes);
          else this.showToast(addRes.reason || 'Sua mochila está cheia!', 4200);
        }

        if (res.pendingPurpose && lesson) {
          // Objeto ganho; missão só conclui após o propósito. Tutorial da
          // tenda avança para o passo de inserir na área amarela.
          if (lesson.id === 'bambu_01_chair') this.tutorialManager?.onCodingChallengeCompleted();
          this.grantReward({ xp: 0, gold: 0, alreadyCreditedCurrency: true, alreadyAddedItems: addedItems });
          this.startPendingPurpose('lesson', lesson.id, res.unlockedAssetId, lesson.mentor);
          this.triggerAutoSave();
          return;
        }

        this.tutorialManager?.onCodingChallengeCompleted();
        if (lesson) {
          this.craftingSystem?.unlockRecipe(res.unlockedAssetId);
          (res.extraUnlockedAssetIds || []).forEach(id => this.craftingSystem?.unlockRecipe(id));
          this.onLessonFullyCompleted(lesson.id);
        }
        this.showToast(res.message, 4500);
        this.grantReward({
          xp: res.rewardXP || 0,
          gold: res.rewardGold || 0,
          alreadyCreditedCurrency: true,
          alreadyAddedItems: addedItems
        });
        this.triggerAutoSave();
      });
    });

    // Reset code & blocks
    btnReset?.addEventListener('click', () => {
      const lesson = this.blocklySystem.getCurrentLesson();
      if (lesson) {
        if (codeEditor) codeEditor.value = lesson.starterLua;
        if (this.scratchEngine) {
          const pedagogyMeta = this.blocklySystem.getLessonPedagogyMode?.(lesson) || { mode: 'teach' };
          this.scratchEngine.loadLessonBlocks(lesson.blocks, lesson.starterLua, lesson, pedagogyMeta.mode);
        }
        this.setCodingMentorSpeech?.('Desafio reiniciado! Toque ou arraste a peça brilhando.', 'neutral');
      }
    });

    // Shortcut 'K' in Play Mode to open Coding Studio
    window.addEventListener('keydown', (e) => {
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
      if (this.mode === 'play' && (e.key === 'k' || e.key === 'K')) {
        const hasLuaStudio = Boolean(
          this.featureUnlockManager?.isUnlocked?.('backpack') ||
          this.blocklySystem?.completedLessons?.has?.('bambu_01_chair')
        );
        if (!hasLuaStudio) return;
        const isVisible = modal.style.display !== 'none';
        if (isVisible) {
          modal.style.display = 'none';
        } else {
          if (this.isAnyModalOpen()) return;
          this.openCodingChallengeModal();
        }
      }
    });
  }

  setupQuickMountButton() {
    const updateQuickMountHUD = (isMounted) => {
      const btn = document.getElementById('btn-quick-mount');
      const label = document.getElementById('quick-mount-label');
      const altitudeHud = document.getElementById('flight-altitude-hud');

      const canFly = this.dragonManager?.canActiveDragonFly();
      const currentMounted = (isMounted !== undefined) ? !!isMounted : (this.dragonManager?.isMounted() || false);

      if (btn) {
        btn.classList.toggle('mounted', currentMounted);
        
        // Se montado, checa se está em local bloqueado (arena do Kreka, água/magma, Baleio ou collider)
        if (currentMounted && this.dragonManager && this.player && this.tileMap) {
          const blockReason = this.dragonManager.getDismountBlockReason?.(this.player, this.tileMap, this.assetLoader);
          const canDismount = !blockReason;
          btn.classList.toggle('disabled', !canDismount);
          btn.disabled = !canDismount;
          if (!canDismount) {
            btn.title = blockReason === 'kreka'
              ? 'Arena Marítima do Kreka: Não é possível descer aqui!'
              : (blockReason === 'collider'
                ? 'Obstáculo abaixo: Não é possível descer aqui!'
                : 'Superfície bloqueada: Não é possível descer aqui!');
          } else {
            btn.title = 'Descer [Espaço]';
          }
        } else {
          btn.classList.remove('disabled');
          btn.disabled = false;
          btn.title = currentMounted ? 'Descer [Espaço]' : (canFly ? 'Voar [Espaço]' : 'Montar [Espaço]');
        }
      }

      if (label) {
        if (currentMounted) {
          const blockReason = (this.dragonManager && this.player && this.tileMap)
            ? this.dragonManager.getDismountBlockReason?.(this.player, this.tileMap, this.assetLoader)
            : null;
          if (!blockReason) {
            label.innerText = 'Descer [Espaço]';
          } else if (blockReason === 'kreka') {
            label.innerText = 'Arena [Bloqueado]';
          } else if (blockReason === 'collider') {
            label.innerText = 'Obstáculo [Bloqueado]';
          } else {
            label.innerText = 'Água/Magma [Bloqueado]';
          }
        } else {
          label.innerText = canFly ? 'Voar [Espaço]' : 'Montar [Espaço]';
        }
      }

      if (altitudeHud) {
        altitudeHud.style.display = (currentMounted && canFly) ? 'flex' : 'none';
      }
      this.updateStatusBarShortcuts?.(true);
    };

    this.toggleQuickMount = () => {
      if (this.isParentVisitorMode) return;
      if (this.mode !== 'play') return;
      if (this.isAnyModalOpen()) return;
      const res = this.dragonManager.toggleMount(this.player, this.tileMap, this.assetLoader);
      if (res.success) {
        const isMounted = res.mounted;
        updateQuickMountHUD(isMounted);
        this.player.isMounted = isMounted;
        this.player.mountSpeedMultiplier = res.dragon?.mountSpeedMultiplier || 1.8;
        if (isMounted) {
          this.showToast(`Você montou em ${res.dragon.name}! (+Velocidade de Voo)`);
        } else {
          this.showToast(`Você desmontou de ${res.dragon.name}.`);
        }
      } else {
        if (res.silent) {
          updateQuickMountHUD(true);
          return;
        }
        if (res.blocked) {
          this.soundSystem?.playErrorSound?.();
        }
        if (res.reason) {
          this.showToast(res.reason);
        }
      }
    };

    const btn = document.getElementById('btn-quick-mount');
    if (btn) {
      btn.addEventListener('click', () => this.toggleQuickMount());
    }

    const btnAscend = document.getElementById('btn-flight-ascend');
    if (btnAscend) {
      btnAscend.addEventListener('click', () => {
        if (this.isAnyModalOpen()) return;
        if (this.dragonManager && this.dragonManager.isMounted() && this.dragonManager.canActiveDragonFly()) {
          this.dragonManager.ascendFlight(25);
        }
      });
    }

    const btnDescend = document.getElementById('btn-flight-descend');
    if (btnDescend) {
      btnDescend.addEventListener('click', () => {
        if (this.isAnyModalOpen()) return;
        if (this.dragonManager && this.dragonManager.isMounted() && this.dragonManager.canActiveDragonFly()) {
          this.dragonManager.descendFlight(25);
        }
      });
    }

    this.updateQuickMountHUD = updateQuickMountHUD;
    this.updateStatusBarShortcuts(true);
  }

  /**
   * Atualiza o rodapé de atalhos (#status-shortcuts) exibindo apenas as ações
   * que o jogador realmente pode executar no estado/contexto atual.
   */
  updateStatusBarShortcuts(force = false) {
    const container = document.getElementById('status-shortcuts');
    if (!container) return;

    const items = [];
    const ambient = this.dayNightSystem?.getAmbientLight?.();
    const isIndoor = Boolean(this.indoorSceneManager?.isIndoor);
    const isCaveIndoor = Boolean(isIndoor && this.indoorSceneManager?.activeSceneMeta?.isDark);
    const isDark = Boolean(this.isFullLightActive || isCaveIndoor || (ambient && ambient.alpha >= 0.25));

    if (this.mode === 'edit') {
      items.push({ label: 'Mover Câmera', key: 'WASD' });
      items.push({ label: 'Centralizar Herói', key: 'F' });
      if (isDark) {
        items.push({ label: this.isFullLightActive ? 'Desligar Lanterna' : 'Lanterna', key: 'L' });
      }
    } else if (this.battleArena?.isActive?.()) {
      items.push({ label: 'Mover', key: 'WASD' });
      items.push({ label: 'Habilidades', key: '1-3' });
      items.push({ label: 'Esquiva', key: '4' });
      items.push({ label: 'Poções', key: 'B' });
    } else {
      const isParent = Boolean(this.isParentVisitorMode);
      const dm = this.dragonManager;
      const activeDragon = dm?.getActiveDragon?.() || null;
      const isMounted = Boolean(this.player?.isMounted || dm?.isMounted?.());
      const canFly = Boolean(activeDragon && dm?.canActiveDragonFly?.());
      const formationCount = Array.isArray(dm?.activeFormation)
        ? dm.activeFormation.filter(Boolean).length
        : 0;

      items.push({ label: (isMounted && canFly) ? 'Voar' : 'Mover', key: 'WASD' });

      // Montar / Voar / Descer só aparece se houver dragão equipado fora de ambientes internos
      if (!isParent && !isIndoor && activeDragon) {
        if (isMounted) {
          const canDismount = (this.player && this.tileMap)
            ? dm.canDismountAt(this.player, this.tileMap, this.assetLoader)
            : true;
          if (canDismount) {
            items.push({ label: 'Descer', key: 'Espaço' });
          }
        } else {
          items.push({ label: canFly ? 'Voar' : 'Montar', key: 'Espaço' });
        }
      }

      // Controle de altitude só aparece montado em dragão voador
      if (isMounted && canFly) {
        items.push({ label: 'Subir/Descer', key: 'E / Q' });
      }

      // Habilidades (montado) ou Trocar Dragão (a pé com 2+ dragões na formação)
      if (isMounted) {
        items.push({ label: 'Habilidades', key: '1-4' });
      } else if (!isParent && formationCount >= 2) {
        items.push({ label: 'Trocar Dragão', key: '1-4' });
      }

      // Coletar item no chão só aparece se houver drop próximo (raio de coleta 64px)
      if (!isParent && !isMounted && this.player && this.tileMap?.groundItems?.size > 0) {
        const px = this.player.x + 32;
        const py = this.player.y + 32;
        let hasNearbyDrop = false;
        for (const item of this.tileMap.groundItems.values()) {
          if (Math.hypot(item.x - px, item.y - py) <= 64) {
            hasNearbyDrop = true;
            break;
          }
        }
        if (hasNearbyDrop) {
          items.push({ label: 'Coletar', key: 'F' });
        }
      }

      if (!(isMounted && canFly)) {
        items.push({ label: 'Interagir', key: 'E' });
      }

      const hasCompass = Boolean(this.storyManager?.compassReceived || this.storyManager?.hasSeenStoryBeat?.('prologue_eclipse'));
      const hasBackpack = Boolean(this.featureUnlockManager?.isUnlocked?.('backpack'));
      const hasCrafting = Boolean(this.featureUnlockManager?.isUnlocked?.('crafting'));
      const hasLuaStudio = Boolean(hasBackpack || this.blocklySystem?.completedLessons?.has?.('bambu_01_chair'));
      const hasLantern = Boolean(this.storyManager?.lanternReceived);

      if (!isParent && hasCompass) {
        items.push({ label: 'Missão', key: 'Tab' });
      }

      if (!isParent && !isMounted) {
        if (hasBackpack) items.push({ label: 'Mochila', key: 'B' });
        if (hasCrafting) items.push({ label: 'Craft', key: 'C' });
        if (hasLuaStudio) items.push({ label: 'Código Lua', key: 'K' });
      }

      if (isDark && hasLantern) {
        items.push({ label: this.isFullLightActive ? 'Desligar Lanterna' : 'Lanterna', key: 'L' });
      }

      items.push({ label: 'Herói', key: 'P' });
      items.push({ label: 'Chat', key: 'Enter' });
    }

    const sig = items.map(it => `${it.label}:${it.key}`).join('|');
    if (!force && sig === this._lastStatusShortcutsSig) return;
    this._lastStatusShortcutsSig = sig;

    container.innerHTML = items
      .map(it => `<span class="status-shortcut-item">${it.label} <span class="status-key">${it.key}</span></span>`)
      .join('<span class="status-sep">•</span>');
  }

  setupNetworkDisconnectionMonitor() {
    const overlay = document.getElementById('disconnection-overlay');
    const retryBtn = document.getElementById('btn-retry-connection');
    const statusText = document.getElementById('disconnection-status-text');

    const showDisconnection = (reason = 'Sem conexão com a internet') => {
      this.isNetworkDisconnected = true;
      this.player.resetKeys();
      if (overlay) {
        overlay.style.display = 'flex';
      }
      if (statusText) {
        statusText.innerText = reason;
      }
    };

    const tryReconnect = () => {
      if (navigator.onLine) {
        this.isNetworkDisconnected = false;
        if (overlay) overlay.style.display = 'none';
        if (this.multiplayerClient) {
          this.multiplayerClient.connect(true);
        }
        this.showToast('Conexão restaurada com sucesso! Bem-vindo de volta!');
      } else {
        showDisconnection('Ainda offline. Verifique seu Wi-Fi/rede local.');
        this.showToast('Sem conexão com a internet. Verifique sua rede e tente novamente.', 3500);
      }
    };

    window.addEventListener('offline', () => {
      showDisconnection('Conexão com a internet perdida');
    });

    window.addEventListener('online', () => {
      tryReconnect();
    });

    retryBtn?.addEventListener('click', () => {
      tryReconnect();
    });

    // Check initial online status
    if (!navigator.onLine) {
      showDisconnection('Você está sem conexão com a internet.');
    }
  }

  showNewItemPopup(assetId, assetName, category = 'Mobília & Decoração', xp = 100, gold = 50) {
    const modal = document.getElementById('new-item-modal');
    if (!modal) return;

    const nameEl = document.getElementById('new-item-name');
    const catEl = document.getElementById('new-item-category');
    const xpEl = document.getElementById('new-item-xp');
    const goldEl = document.getElementById('new-item-gold');
    const iconWrap = document.getElementById('new-item-icon-wrap');
    const closeBtn = document.getElementById('btn-close-new-item');

    if (nameEl) nameEl.innerText = assetName || 'Item Mágico';
    if (catEl) catEl.innerHTML = `${category || 'Item Especial'} &bull; Adicionado à sua Mochila`;
    if (xpEl) xpEl.innerText = `+${xp} XP`;
    if (goldEl) goldEl.innerText = `+${gold} Moedas`;

    if (iconWrap) {
      iconWrap.innerHTML = this.getInventoryItemVisual({ id: assetId, name: assetName });
    }

    modal.style.display = 'flex';
    soundFX.playSuccess();

    const handleClose = () => {
      modal.style.display = 'none';
      closeBtn?.removeEventListener('click', handleClose);
    };
    closeBtn?.addEventListener('click', handleClose);
  }

  isDialogueOpen() {
    const acDialogue = document.getElementById('ac-dialogue-modal');
    const acVisible = Boolean(
      acDialogue &&
      acDialogue.style.display !== 'none' &&
      acDialogue.style.display !== ''
    );
    const kwIntro = document.getElementById('kw-intro-dialogue');
    const kwVisible = Boolean(kwIntro && kwIntro.classList.contains('is-visible'));

    return Boolean(
      this.player?.isDialogueActive ||
      this.dialogueSystem?.isDialogueOpen ||
      this.dialogueSystem?.activeDialogue ||
      this.dialogueSystem?.activeNpc ||
      this.activeDialogueNPC ||
      this.activeDialogueNpc ||
      acVisible ||
      kwVisible
    );
  }

  isAnyModalOpen() {
    if (this.isOnboardingRevealLocked) return true;
    if (this.isDialogueOpen()) return true;
    if (this.astraAwakening?.isInputLocked?.()) return true;
    if (this.firstTimeOnboarding?.isOpen) return true;
    if (this.characterCreator?.isOpen) return true;
    if (this.minimap?.isExpanded) return true;
    if (this.luaGrimoireModal?.isOpen) return true;
    if (this.farmLuaAutomationUI?.isOpen) return true;
    if (this.luaPuzzleManager?.isActive?.()) return true;
    if (document.querySelector('dialog.takuna-intro[open]')) return true;

    const isVisibleById = (id) => {
      const el = document.getElementById(id);
      if (!el || el.hidden) return false;
      const d = el.style.display;
      if (d === 'none') return false;
      const computed = window.getComputedStyle(el);
      if (computed.display === 'none' || computed.visibility === 'hidden' || parseFloat(computed.opacity) === 0) {
        return false;
      }
      return el.getClientRects().length > 0;
    };

    const backpackModal = document.getElementById('backpack-modal');
    if (backpackModal && backpackModal.dataset.dockState === 'expanded') return true;

    const chatBar = document.getElementById('game-chat-bar');
    if (chatBar && chatBar.style.display !== 'none' && chatBar.style.display !== '') return true;

    const expandedMapModal = document.getElementById('expanded-map-modal');
    if (expandedMapModal && expandedMapModal.classList.contains('open')) return true;

    const blockingModalIds = [
      'crafting-modal',
      'player-profile-modal',
      'coding-modal',
      'coding-studio-modal',
      'character-creator-modal',
      'p2p-friends-modal',
      'p2p-travel-overlay',
      'cromos-shop-modal',
      'lua-grimoire-modal',
      'farm-lua-automation-panel',
      'lua-dragon-puzzle-panel',
      'house-expansion-modal',
      'dragon-party-modal',
      'dragon-hatch-modal',
      'hero-selection-modal',
      'auth-modal',
      'new-item-modal',
      'settings-performance-modal',
      'logout-confirm-modal',
      'parent-visit-tutorial-modal',
      'modal-playtime-limit',
      'session-conflict-modal',
      'session-kicked-modal',
      'disconnection-overlay',
      'modal-vfx-settings',
      'modal-water-settings',
      'admin-test-panel-modal',
      'admin-npc-editor-modal',
      'first-time-name-modal',
      'mailbox-objective-modal'
    ];

    for (const id of blockingModalIds) {
      if (isVisibleById(id)) return true;
    }

    return false;
  }

  setupP2PFriendCodeUI() {
    if (this._p2pUIBound) return;
    this._p2pUIBound = true;

    const btnOpen = document.getElementById('btn-p2p-friends');
    const hudLabel = document.getElementById('p2p-hud-label');
    const modal = document.getElementById('p2p-friends-modal');
    const btnClose = document.getElementById('btn-close-p2p-modal');
    const statusTitle = document.getElementById('p2p-status-title');
    const statusSubtitle = document.getElementById('p2p-status-subtitle');
    const countBadge = document.getElementById('p2p-player-count-badge');
    const codeBox = document.getElementById('p2p-code-display-box');
    const codeText = document.getElementById('p2p-generated-code');
    const btnCopy = document.getElementById('btn-copy-p2p-code');
    const btnHost = document.getElementById('btn-host-p2p-island');
    const joinInput = document.getElementById('p2p-join-code-input');
    const btnJoin = document.getElementById('btn-join-p2p-island');
    const btnLeave = document.getElementById('btn-leave-p2p-island');
    const feedbackBox = document.getElementById('p2p-feedback-box');

    const travelOverlay = document.getElementById('p2p-travel-overlay');
    const travelTitle = document.getElementById('p2p-travel-title');
    const travelSubtitle = document.getElementById('p2p-travel-subtitle');
    const travelBar = document.getElementById('p2p-travel-progress-bar');

    const showFeedback = (msg, isError = false) => {
      if (!feedbackBox) return;
      feedbackBox.style.display = 'block';
      feedbackBox.style.background = isError ? '#fff1f2' : '#e6f9f6';
      feedbackBox.style.color = isError ? '#b91c1c' : '#0f8e83';
      feedbackBox.style.border = isError ? '1.5px solid #fca5a5' : '1.5px solid #19c8b9';
      feedbackBox.textContent = msg;
    };

    const showTravelOverlay = (visible, percent = 15, subtitle = 'Conectando...') => {
      if (!travelOverlay) return;
      travelOverlay.style.display = visible ? 'flex' : 'none';
      if (travelBar) travelBar.style.width = `${Math.max(5, Math.min(100, percent))}%`;
      if (travelSubtitle && subtitle) travelSubtitle.textContent = subtitle;
    };

    const updateStatusUI = (status) => {
      const count = status?.playerCount || 1;
      const max = status?.maxPlayers || 4;
      if (hudLabel) hudLabel.textContent = `Amigos (${count}/${max})`;
      if (btnOpen) btnOpen.title = `Jogar com Amigos (${count}/${max})`;
      if (countBadge) countBadge.textContent = `${count} / ${max}`;

      if (status?.mode === 'host') {
        if (statusTitle) statusTitle.textContent = 'Sua Ilha está Aberta!';
        if (statusSubtitle) statusSubtitle.textContent = `Compartilhe o código abaixo (até ${max} jogadores na ilha).`;
        if (codeBox) codeBox.style.display = 'flex';
        if (codeText) codeText.textContent = status.roomCode || '---';
        if (btnHost) btnHost.style.display = 'none';
        if (btnLeave) {
          btnLeave.style.display = 'block';
          btnLeave.textContent = 'Fechar Portal da Minha Ilha';
        }
      } else if (status?.mode === 'guest') {
        if (statusTitle) statusTitle.textContent = `Visitando a Ilha de ${status.hostName || 'Amigo'}`;
        if (statusSubtitle) statusSubtitle.textContent = `Código ${status.roomCode || ''} — seu progresso pessoal está protegido.`;
        if (codeBox) codeBox.style.display = 'none';
        if (btnHost) btnHost.style.display = 'none';
        if (btnLeave) {
          btnLeave.style.display = 'block';
          btnLeave.textContent = 'Voltar para Minha Ilha';
        }
      } else {
        if (statusTitle) statusTitle.textContent = 'Sua Ilha (Modo Solo)';
        if (statusSubtitle) statusSubtitle.textContent = `Convide até ${max - 1} amigos para explorar juntos (máx. ${max} jogadores).`;
        if (codeBox) codeBox.style.display = 'none';
        if (btnHost) btnHost.style.display = 'block';
        if (btnLeave) btnLeave.style.display = 'none';
      }
    };

    if (this.multiplayerClient) {
      this.multiplayerClient.onP2PStatusChange = updateStatusUI;

      this.multiplayerClient.onWorldProgress = ({ percent, message }) => {
        showTravelOverlay(true, percent, message);
      };

      this.multiplayerClient.onWorldReceived = async (mapData, hostInfo) => {
        try {
          await window.pageTransition(async () => {
            if (mapData && mapData.layers) {
              this.tileMap.fromJSON(mapData);
              if (this.minimap) this.minimap.tileMap = this.tileMap;
              if (this.editorController) this.editorController.tileMap = this.tileMap;
              if (this.npcManager) this.npcManager.syncFromTileMap(this.tileMap);
              if (this.tileMap.spawnPoint && this.player) {
                this.player.setSpawn(this.tileMap.spawnPoint.x, this.tileMap.spawnPoint.y);
                this.camera?.follow?.(this.player.x + 32, this.player.y + 32, 1.0);
              }
              await waitForGameFrame();
            }
            showTravelOverlay(false);
            if (modal) modal.style.display = 'none';
          });
          this.showToast(`Você chegou à ilha de ${hostInfo?.hostName || 'seu amigo'}!`, 4500);
        } catch (error) {
          showTravelOverlay(false);
          console.error('[RPGApplication] Erro ao carregar a ilha do amigo:', error);
          this.showToast('Não foi possível carregar a ilha do amigo.');
        }
      };

      const returnToOwnIsland = async () => {
        showTravelOverlay(true, 50, 'Voltando para sua própria ilha...');
        await window.pageTransition(async () => {
          try {
            await this.loadGameFromStorage();
            await waitForGameFrame();
            if (modal) modal.style.display = 'none';
          } finally {
            showTravelOverlay(false);
          }
        }, undefined, 'back');
      };

      this.multiplayerClient.onHostDisconnected = async (reason) => {
        this.showToast(reason || 'Conexão com a ilha do amigo encerrada. Voltando para sua ilha...', 5000);
        try {
          await returnToOwnIsland();
        } catch (error) {
          console.error('[RPGApplication] Erro ao retornar à própria ilha:', error);
          this.showToast('Não foi possível carregar sua ilha.');
        }
      };

      btnLeave?.addEventListener('click', async () => {
        const wasGuest = this.multiplayerClient.p2p?.mode === 'guest';
        btnLeave.disabled = true;
        try {
          await this.multiplayerClient.leaveIslandSession();
          if (wasGuest) {
            await returnToOwnIsland();
            this.showToast('Você voltou para a sua ilha!');
          } else {
            this.showToast('Portal da sua ilha fechado.');
          }
          if (modal) modal.style.display = 'none';
        } catch (error) {
          showTravelOverlay(false);
          console.error('[RPGApplication] Erro ao sair da sessão:', error);
          this.showToast('Não foi possível concluir a viagem.');
        } finally {
          btnLeave.disabled = false;
        }
      });
    }

    btnOpen?.addEventListener('click', () => {
      if (this.isAnyModalOpen()) return;
      if (!this.firebaseClient?.user) {
        this.showToast('Faça login primeiro para jogar com amigos!');
        return;
      }
      if (feedbackBox) feedbackBox.style.display = 'none';
      if (modal) modal.style.display = 'flex';
    });

    btnClose?.addEventListener('click', () => {
      if (modal) modal.style.display = 'none';
    });

    btnCopy?.addEventListener('click', async () => {
      const code = codeText?.textContent?.trim();
      if (!code || code === '---') return;
      try {
        await navigator.clipboard.writeText(code);
        showFeedback(`Código ${code} copiado! Envie para seus amigos.`);
      } catch (_) {
        showFeedback(`Compartilhe este código: ${code}`);
      }
    });

    btnHost?.addEventListener('click', async () => {
      if (!this.multiplayerClient) return;
      btnHost.disabled = true;
      btnHost.textContent = 'Abrindo Portal...';
      try {
        const res = await this.multiplayerClient.hostIsland(() => this.tileMap.toJSON());
        if (res.success) {
          showFeedback(`Ilha aberta! Envie o código ${res.roomCode} para até 3 amigos.`);
        } else {
          showFeedback(res.error || 'Não foi possível abrir sua ilha.', true);
        }
      } catch (err) {
        showFeedback(err?.message || 'Erro ao abrir ilha P2P.', true);
      } finally {
        btnHost.disabled = false;
        btnHost.textContent = 'Gerar Código de Amigo';
      }
    });

    btnJoin?.addEventListener('click', async () => {
      const rawCode = joinInput?.value?.trim();
      if (!rawCode) {
        showFeedback('Digite o código de amigo antes de viajar.', true);
        return;
      }
      if (travelTitle) travelTitle.textContent = 'Viajando para a Ilha do Amigo...';
      showTravelOverlay(true, 10, 'Localizando código de amigo...');
      btnJoin.disabled = true;
      try {
        const res = await this.multiplayerClient.joinIslandByCode(rawCode);
        if (!res.success) {
          showTravelOverlay(false);
          showFeedback(res.error || 'Não foi possível conectar à ilha do amigo.', true);
        }
      } catch (err) {
        showTravelOverlay(false);
        showFeedback(err?.message || 'Erro ao viajar para a ilha.', true);
      } finally {
        btnJoin.disabled = false;
      }
    });
  }
}

// Resilient Bootstrap Application on page load
function bootstrapApp() {
  try {
    const app = new RPGApplication();
    window.app = app;
    app.init().catch(err => {
      console.error('[RPGApplication] Erro durante inicialização:', err);
      const loadingScreen = document.getElementById('loading-screen');
      if (loadingScreen) loadingScreen.style.display = 'none';
    });
  } catch (err) {
    console.error('[RPGApplication] Erro fatal ao instanciar aplicação:', err);
    const loadingScreen = document.getElementById('loading-screen');
    if (loadingScreen) loadingScreen.style.display = 'none';
  }
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootstrapApp);
  } else {
    bootstrapApp();
  }
}
