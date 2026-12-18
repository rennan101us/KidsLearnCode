import { test, expect } from '@playwright/test';

test.describe('Plataforma & Jogo — Fluxos Interativos E2E', () => {
  test('Landing page tem CTA funcional para /play e sem overflow horizontal no mobile', async ({ browser, baseURL }) => {
    const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
      hasTouch: true,
      isMobile: true,
    });
    const page = await context.newPage();
    const pageErrors = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    await page.goto(`${baseURL}/`, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(600);

    const hasHorizontalOverflow = await page.evaluate(() => {
      return document.documentElement.scrollWidth > window.innerWidth + 4;
    });
    expect(hasHorizontalOverflow, 'Landing page should not overflow horizontally on mobile').toBe(false);

    const heroCta = page.locator('#btn-open-explainer');
    await expect(heroCta).toBeVisible();

    expect(pageErrors).toEqual([]);
    await context.close();
  });

  test('Trailer da homepage usa retrato apenas em dispositivo móvel na vertical', async ({ browser, baseURL }) => {
    const desktop = await browser.newContext({ viewport: { width: 1200, height: 800 } });
    const mobile = await browser.newContext({
      viewport: { width: 390, height: 844 },
      hasTouch: true,
      isMobile: true,
    });

    try {
      for (const [context, expected] of [[desktop, 'horizontal'], [mobile, 'vertical']]) {
        const page = await context.newPage();
        await page.goto(baseURL, { waitUntil: 'domcontentloaded' });
        const video = page.locator('#explainer-video');
        await expect(video).not.toHaveAttribute('src', /\.mp4(?:\?.*)?$/);
        await page.locator('#btn-open-explainer').click();
        await expect(video).toHaveAttribute('src', `assets/videos/takuna-trailer-${expected}.mp4?v=8`);
        await expect.poll(() => video.evaluate(el => el.readyState)).toBeGreaterThan(0);
        const modal = page.locator('#explainer-modal');

        if (context === mobile) {
          await expect(modal).toHaveClass(/is-portrait-video/);
          await video.evaluate(el => { el.pause(); el.currentTime = 12; });
          await page.setViewportSize({ width: 844, height: 390 });
          await expect(video).toHaveAttribute('src', 'assets/videos/takuna-trailer-horizontal.mp4?v=8');
          await expect(modal).not.toHaveClass(/is-portrait-video/);
          await expect.poll(() => video.evaluate(el => el.currentTime)).toBeCloseTo(12, 0);
          await page.setViewportSize({ width: 390, height: 844 });
          await expect(video).toHaveAttribute('src', 'assets/videos/takuna-trailer-vertical.mp4?v=8');
          await expect(modal).toHaveClass(/is-portrait-video/);
        } else {
          await page.setViewportSize({ width: 600, height: 900 });
          await expect(video).toHaveAttribute('src', 'assets/videos/takuna-trailer-horizontal.mp4?v=8');
        }

        await page.locator('#btn-close-explainer').click();
        await expect(modal).not.toBeVisible();
        await expect.poll(() => video.evaluate(el => el.paused)).toBe(true);
      }
    } finally {
      await Promise.all([desktop.close(), mobile.close()]);
    }
  });

  test('Portal dos Pais renderiza corretamente em viewport mobile sem overflow', async ({ browser, baseURL }) => {
    const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
      hasTouch: true,
      isMobile: true,
    });
    const page = await context.newPage();
    const pageErrors = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    await page.goto(`${baseURL}/parent-portal.html`, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(600);

    const hasHorizontalOverflow = await page.evaluate(() => {
      return document.documentElement.scrollWidth > window.innerWidth + 4;
    });
    expect(hasHorizontalOverflow, 'Parent portal should not overflow horizontally on mobile').toBe(false);

    expect(pageErrors).toEqual([]);
    await context.close();
  });

  test('Batalhas exigem dragão e o desmaio na Ilha Lua usa o spawn da introdução', async ({ page }) => {
    test.setTimeout(75_000);
    await page.goto('/play', { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => window.app?.isGameLoaded && app.dragonManager, null, { timeout: 60_000 });

    const result = await page.evaluate(async () => {
      const game = window.app;
      const player = game.player;
      const dragons = game.dragonManager;
      const arena = game.battleArena;
      dragons.dragonParty = [];
      dragons.activeDragonId = null;
      game.triggerAutoSave = () => {};
      const wild = { x: 0, y: 0, hp: 100 };
      const npc = { id: 'char_wolf_hunter_m', x: 0, y: 0 };
      const blocked = [
        arena.startWildBattle(wild, player, dragons),
        arena.startNpcHeroBattle(npc, player, dragons),
        arena.startAstraTrialBattle(wild, player, dragons)
      ];
      await game.krekaBattle.start();
      const battleActive = arena.isActive() || game.krekaBattle.isActive();

      game.spawnPlayerAtLuaDock();
      const arrival = { x: player.x, y: player.y };
      player.x = arrival.x - 640;
      player.y = arrival.y + 320;
      player.isFainting = true;
      game.indoorSceneManager.playFadeTransition = midpoint => midpoint();
      dragons.onPlayerFaint();
      const respawn = { x: player.x, y: player.y };
      const fainting = player.isFainting;
      const colliding = player.checkCollision(player.x, player.y, game.tileMap, game.assetLoader, game.npcManager);

      dragons.adoptHatchedDragon('dragon_land_forest');
      const canBattle = arena.startWildBattle({ ...wild, x: player.x - 128, y: player.y }, player, dragons);
      if (canBattle) arena.fleeBattle(player, dragons);
      return { blocked, battleActive, arrival, respawn, fainting, colliding, canBattle };
    });

    expect(result.blocked).toEqual([false, false, false]);
    expect(result.battleActive).toBe(false);
    expect(result.respawn).toEqual(result.arrival);
    expect(result.fainting).toBe(false);
    expect(result.colliding).toBe(false);
    expect(result.canBattle).toBe(true);
  });

  test('Objetos em construção não interagem e móveis prontos podem ser arrastados para a mochila', async ({ page }) => {
    test.setTimeout(75_000);
    await page.goto('/play', { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => window.app?.isGameLoaded && app.player, null, { timeout: 60_000 });

    const result = await page.evaluate(() => {
      const game = window.app;
      const { player, tileMap, camera, canvas, inventorySystem } = game;
      game.isAnyModalOpen = () => false;
      game.triggerAutoSave = () => {};
      game.supabaseClient.broadcastMapUpdate = () => {};
      game.findNearbyNPC = () => null;
      game.findNearbyDragon = () => null;
      const tx = 60, ty = 30;
      const ts = tileMap.tileSize;
      const bed = game.assetLoader.getTileMetadata('prop_bed_straw');
      const chair = game.assetLoader.getTileMetadata('prop_chair_wood');
      const construction = { finishAt: Date.now() + 60000, targetName: bed.name };
      game.indoorSceneManager.isIndoor = true;
      game.indoorSceneManager.activeSceneId = 'house';
      const placed = { placedByPlayer: true, inventoryItem: { id: bed.id, name: bed.name } };
      tileMap.placeMultiTile('solid', tx, ty, bed, 0, false, null, null, { ...placed, constructionSite: construction });
      player.x = (tx + 1) * ts;
      player.y = (ty + 1) * ts;
      player.isMounted = false;
      player.direction = 'west';
      camera.x = (tx - 2) * ts;
      camera.y = (ty - 2) * ts;
      camera.zoom = 1;
      const rect = canvas.getBoundingClientRect();
      const point = (x, y) => {
        const screen = camera.worldToScreen((x + 0.5) * ts, (y + 0.5) * ts);
        return { x: rect.left + screen.x, y: rect.top + screen.y };
      };
      const dispatch = (target, type, p) => target.dispatchEvent(new MouseEvent(type, {
        bubbles: true, clientX: p.x, clientY: p.y, button: 0, buttons: type === 'mouseup' ? 0 : 1
      }));
      const bedPoint = point(tx, ty + 1);
      game.renderNearbyMechanismPrompt(canvas.getContext('2d'));
      const blockedPrompt = game._lastMechanismPromptBest === null;
      const blockedKey = !game.tryInteractWithWorldStructure();
      dispatch(canvas, 'mousedown', bedPoint);
      dispatch(window, 'mouseup', bedPoint);
      const blockedClick = !player.restPose;
      const blockedDrag = !game.findMovableObjectAt((tx + 0.5) * ts, (ty + 1.5) * ts);

      construction.finishAt = Date.now() - 1;
      game.updateConstructionSites();
      game.renderNearbyMechanismPrompt(canvas.getContext('2d'));
      const readyPrompt = Boolean(game._lastMechanismPromptBest);
      dispatch(canvas, 'mousedown', bedPoint);
      const untouchedOnPress = !player.restPose;
      dispatch(window, 'mouseup', bedPoint);
      const shortClick = player.restPose === 'lying';
      player.stopResting();

      game.featureUnlockManager.unlock('backpack', true);
      game.featureUnlockManager.applyToHUD('play');
      const dock = document.getElementById('backpack-modal');
      dock.classList.remove('is-hidden');
      game.setInventoryDockState('collapsed', false);
      const dockRect = document.getElementById('ac-dock-collapsed-pill').getBoundingClientRect();
      const drop = { x: dockRect.left + dockRect.width / 2, y: dockRect.top + dockRect.height / 2 };
      const beforeBed = inventorySystem.getItemCount(bed.id);
      dispatch(canvas, 'mousedown', bedPoint);
      dispatch(window, 'mousemove', drop);
      const bedHeld = game.playModeInteraction.activeMode === 'move_object' && !player.restPose;
      dispatch(window, 'mouseup', drop);
      const bedStashed = inventorySystem.getItemCount(bed.id) === beforeBed + 1 && !tileMap.getTile('solid', tx, ty);
      game.indoorSceneManager.isIndoor = false;
      game.indoorSceneManager.activeSceneId = null;

      tileMap.setTile('solid', tx, ty + 1, chair.id, true, tx, ty + 1, 0, false, null, null, { ...placed, inventoryItem: { id: chair.id, name: chair.name } });
      const beforeChair = inventorySystem.getItemCount(chair.id);
      dispatch(canvas, 'mousedown', bedPoint);
      dispatch(window, 'mousemove', drop);
      const chairHeld = game.playModeInteraction.activeMode === 'move_object' && !player.restPose;
      dispatch(window, 'mouseup', drop);
      const chairStashed = inventorySystem.getItemCount(chair.id) === beforeChair + 1 && !tileMap.getTile('solid', tx, ty + 1);
      // Reproduz a mesma ação via eventos de toque, inclusive uma soltura sobre o botão da mochila.
      game.mobileControls.init();
      const mobileBag = document.getElementById('btn-mobile-backpack');
      mobileBag.style.display = 'block';
      const mobileRect = mobileBag.getBoundingClientRect();
      const mobileDrop = { x: mobileRect.left + mobileRect.width / 2, y: mobileRect.top + mobileRect.height / 2 };
      tileMap.setTile('solid', tx, ty + 1, chair.id, true, tx, ty + 1, 0, false, null, null, { ...placed, inventoryItem: { id: chair.id, name: chair.name } });
      const beforeTouch = inventorySystem.getItemCount(chair.id);
      const touch = (type, pos) => canvas.dispatchEvent(new PointerEvent(type, {
        bubbles: true, pointerType: 'touch', pointerId: 1, clientX: pos.x, clientY: pos.y
      }));
      touch('pointerdown', bedPoint);
      touch('pointermove', mobileDrop);
      const touchHeld = game.playModeInteraction.activeMode === 'move_object' && !player.restPose;
      touch('pointerup', mobileDrop);
      const touchStashed = inventorySystem.getItemCount(chair.id) === beforeTouch + 1 && !tileMap.getTile('solid', tx, ty + 1);
      return { blockedPrompt, blockedKey, blockedClick, blockedDrag, readyPrompt, untouchedOnPress, shortClick, bedHeld, bedStashed, chairHeld, chairStashed, touchHeld, touchStashed };
    });
    expect(result).toEqual({ blockedPrompt: true, blockedKey: true, blockedClick: true, blockedDrag: true, readyPrompt: true, untouchedOnPress: true, shortClick: true, bedHeld: true, bedStashed: true, chairHeld: true, chairStashed: true, touchHeld: true, touchStashed: true });
  });

  test('Cromos libera roupas compradas e Barnabé ensina a embarcar no Baleio pelo novo cais', async ({ page }) => {
    test.setTimeout(75_000);
    await page.goto('/play', { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => window.app?.isGameLoaded && app.player, null, { timeout: 60_000 });
    const setup = await page.evaluate(async () => {
      const game = window.app;
      const { storyHeroAvatar } = await import('/src/engine/StoryHeroes.js');
      const { hasLuaPier } = await import('/src/engine/WhaleDock.js');
      game.triggerAutoSave = () => {};
      game.storyManager.storyHero = 'misty';
      game.cromosShop.importState([], 2);
      game.player.setCustomAvatar(storyHeroAvatar('misty'));
      game.blocklySystem.playerGold = 500;
      game.openCharacterCreator(game.player.customAvatarConfig, { initialCategory: 'top' });
      const initialTops = [...document.querySelectorAll('#cc-tab-content [data-top]')].map(b => Number(b.dataset.top));
      game.characterCreator.close();
      game.cromosShop.open('outfits');
      document.querySelector('[data-outfit-filter="glasses"]').click();
      const hatPreview = document.querySelector('[data-arcos-preview-id="arcos_hat_1"] svg');
      const hasHatPreview = Boolean(hatPreview && Number(hatPreview.getAttribute('viewBox').split(' ')[2]) > 0);
      document.querySelector('[data-buy-id="arcos_hat_1"]').click();
      const paid = game.blocklySystem.playerGold < 500;
      document.querySelector('[data-buy-id="arcos_hat_1"]').click();
      const hats = [...document.querySelectorAll('#cc-tab-content [data-hat]')].map(b => Number(b.dataset.hat));
      game.characterCreator.close();
      const pierAbsent = !hasLuaPier(game.tileMap);
      game.liveLuaExecutor.executeForLesson('barnabe_03_bridge_h', { tileMap: game.tileMap, player: game.player });
      const pierBuilt = hasLuaPier(game.tileMap);
      for (const id of ['bambu_01_chair', 'bambu_02_table', 'casco_01_incubator', 'flora_01_energy_berry', 'cromos_01_dirt_track', 'barnabe_03_bridge_h']) game.blocklySystem.completedLessons.add(id);
      game.spawnPlayerAtLuaDock();
      const npc = [...game.npcManager.entities.values()].filter(n => n.id === 'npc_alligator_ferryman').sort((a,b) => Math.hypot(a.x-game.player.x,a.y-game.player.y)-Math.hypot(b.x-game.player.x,b.y-game.player.y))[0];
      game.openFerryPortMenu({ ...npc, worldX: npc.x, worldY: npc.y, entityRef: npc });
      document.querySelector('[data-port-id="ilha_glacial"]').click();
      return { initialTops, hasHatPreview, paid, hats, pierAbsent, pierBuilt };
    });
    expect(setup).toEqual({ initialTops: [1], hasHatPreview: true, paid: true, hats: [0, 1], pierAbsent: true, pierBuilt: true });
    await page.waitForFunction(() => window.app.tileMap.whaleDock?.dest.id === 'ilha_glacial');
    const voyage = await page.evaluate(async () => {
      const game = window.app;
      const { isFerryWater } = await import('/src/engine/WhaleDock.js');
      const dock = game.tileMap.whaleDock;
      const instruction = game.dialogueSystem.dialoguePages.join(' ');
      const speaker = game.dialogueSystem.speakerMeta.name;
      game.dialogueSystem.closeNPCDialogue();
      game.player.x = dock.entryX - 32;
      game.player.y = dock.entryY - 56;
      game.player.direction = dock.direction;
      game.player.isMoving = true;
      const beforeFare = game.blocklySystem.playerGold;
      game.updateWhaleBoarding(1);
      const boarded = Boolean(game.ferryVoyage?.boarding);
      if (!boarded) return { instruction, speaker, boarded };
      game.startFerryVoyage(dock.dest, dock);
      let onlyWater = true;
      while (game.ferryVoyage) {
        const active = game.ferryVoyage;
        game.updateFerryVoyage(0.04);
        if (game.ferryVoyage) onlyWater &&= isFerryWater(game.tileMap, active.x, active.y, [dock, dock.arrival], 3.3 * game.tileMap.tileSize);
      }
      return { instruction, speaker, boarded, onlyWater, fare: beforeFare - game.blocklySystem.playerGold, arrived: [game.player.x, game.player.y] };
    });
    expect(voyage.speaker).toContain('Barnabé');
    expect(voyage.instruction).toContain('boca do Baleio');
    expect(voyage.instruction).toContain('mais seguro');
    expect(voyage.boarded).toBe(true);
    expect(voyage.onlyWater).toBe(true);
    expect(voyage.fare).toBe(30);
    expect(voyage.arrived).toEqual([32 * 64, 53 * 64]);
  });

  test('O puzzle de gelo inicia montado ou a pé e impede e cancela batalhas durante o deslizamento', async ({ page }) => {
    test.setTimeout(75_000);
    await page.goto('/play', { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => window.app?.isGameLoaded && app.player, null, { timeout: 60_000 });
    const result = await page.evaluate(async () => {
      const game = window.app;
      const { player, tileMap, battleArena: arena, dragonManager: dm, luaPuzzleManager: puzzles } = game;
      game.triggerAutoSave = () => {};
      const messages = [];
      game.showToast = msg => messages.push(msg);
      dm.adoptHatchedDragon('dragon_land_forest');
      dm.setMode('follow');
      player.isMounted = false;
      player.isDialogueActive = false;
      player.isFainting = false;
      puzzles.scanPuzzles(tileMap);
      puzzles.solvedIds.clear();
      puzzles.reentryCooldowns.clear();
      const puzzle = puzzles.puzzles.find(p => p.type === 'ice');
      const ts = tileMap.tileSize;
      const entry = [...puzzle.iceSet].map(k => k.split(',').map(Number)).find(([tx, ty]) =>
        !puzzle.iceSet.has(`${tx - 1},${ty}`) && puzzles._isTileWalkableForDragon(tx - 1, ty, { allowIce: false }) &&
        puzzles._isTileWalkableForDragon(tx, ty));
      const [tx, ty] = entry;
      player.x = tx * ts - 33;
      player.y = ty * ts;
      player.resetKeys();
      const wild = { x: player.x + 128, y: player.y, hp: 100, name: 'Dragão Selvagem' };
      const started = arena.startWildBattle(wild, player, dm);
      player.resetKeys();
      player.handleKeyDown('d');
      player.update(16, tileMap, game.assetLoader, game.npcManager);
      const sliding = player.isSlidingOnIce;
      arena.update(0.016, player, dm, tileMap, game.camera);
      const cancelled = !arena.isActive() && arena.result === 'flee' && wild.fsmState === 'idle';
      const npc = { id: 'char_wolf_hunter_m', x: player.x, y: player.y };
      const blockedDuringSlide = [arena.startWildBattle({ ...wild, hp: 100 }, player, dm),
        arena.startNpcHeroBattle(npc, player, dm), arena.startAstraTrialBattle(wild, player, dm)];
      const beforeSkill = dm.getActiveDragon().energy;
      const blockedSkill = !dm.castSkill(0, player, tileMap).success && dm.getActiveDragon().energy === beforeSkill;
      await game.krekaBattle.start();
      const bossBlocked = !game.krekaBattle.isActive();
      const attackingWild = { ...wild, x: player.x, y: player.y, fsmState: 'attack', personality: 'aggressive',
        stateTimer: 1, attackCooldown: 0, animTimer: 0, flightAltitude: 0, targetAltitude: 0, energy: 100,
        maxEnergy: 100, maxHp: 100, category: 'land' };
      dm.wildDragons.set('ice-test', attackingWild);
      dm._activeBounds = null;
      const beforeHp = dm.getActiveDragon().hp;
      dm.updateWildDragons(0.016, player, tileMap);
      const wildAttackBlocked = attackingWild.fsmState === 'idle' && dm.getActiveDragon().hp === beforeHp && !arena.isActive();
      dm.wildDragons.delete('ice-test');

      puzzles.update(0.016);
      const mountedPuzzle = puzzles.activePuzzle === puzzle && game.luaPuzzleUI.rootEl.classList.contains('ldp-open') && player.isMounted;
      const blockedDuringPuzzle = !arena.startWildBattle({ ...wild, hp: 100 }, player, dm) && dm.puzzleControlActive;
      puzzles.exitPuzzle({ silent: true });
      puzzles.reentryCooldowns.clear();
      player.x = tx * ts;
      player.y = ty * ts;
      dm.setMode('follow');
      player.isMounted = false;
      puzzles.update(0.016);
      const walkingPuzzle = puzzles.activePuzzle === puzzle && player.isMounted;
      puzzles.exitPuzzle({ silent: true });
      puzzles.reentryCooldowns.clear();
      player.x = tx * ts;
      player.y = ty * ts;
      dm.setMode('mounted');
      dm.flightAltitude = 40;
      dm.targetFlightAltitude = 40;
      player.isMounted = true;
      puzzles.update(0.016);
      const flyingPuzzle = puzzles.activePuzzle === puzzle && dm.flightAltitude === 0;
      puzzles.exitPuzzle({ silent: true });
      const noDismountWarning = !messages.some(msg => msg.includes('Desmonte'));
      dm.setMode('follow');
      dm.flightAltitude = 0;
      dm.targetFlightAltitude = 0;
      player.isMounted = false;
      player.x = (tx - 1) * ts;
      player.y = ty * ts;
      player.resetKeys();
      player.update(16, tileMap, game.assetLoader, game.npcManager);
      const canBattleAfterSlide = arena.startWildBattle({ ...wild, x: player.x - 128, y: player.y, hp: 100 }, player, dm);
      if (canBattleAfterSlide) arena.fleeBattle(player, dm);
      return { started, sliding, cancelled, blockedDuringSlide, blockedSkill, bossBlocked, wildAttackBlocked, mountedPuzzle,
        blockedDuringPuzzle, walkingPuzzle, flyingPuzzle, noDismountWarning, canBattleAfterSlide };
    });
    expect(result).toEqual({ started: true, sliding: true, cancelled: true, blockedDuringSlide: [false, false, false], blockedSkill: true,
      bossBlocked: true, wildAttackBlocked: true, mountedPuzzle: true, blockedDuringPuzzle: true, walkingPuzzle: true,
      flyingPuzzle: true, noDismountWarning: true, canBattleAfterSlide: true });
  });

  test('/play aceita inputs de teclado e ativa proteção contextmenu no canvas sem erros', async ({ page }) => {
    const pageErrors = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    await page.goto('/play', { waitUntil: 'domcontentloaded' });
    const canvas = page.locator('#game-canvas');
    await expect(canvas).toBeAttached();

    // Allow engine initialization
    await page.waitForTimeout(2000);

    const dims = await canvas.evaluate((el) => ({
      width: el.width,
      height: el.height,
    }));
    expect(dims.width).toBeGreaterThan(0);
    expect(dims.height).toBeGreaterThan(0);

    // Send movement & UI keyboard inputs — engine must handle gracefully
    await page.keyboard.down('KeyD');
    await page.waitForTimeout(150);
    await page.keyboard.up('KeyD');
    await page.keyboard.down('KeyW');
    await page.waitForTimeout(150);
    await page.keyboard.up('KeyW');
    await page.keyboard.press('Escape');

    // Verify SecurityManager blocks contextmenu on game canvas
    const contextMenuPrevented = await canvas.evaluate((el) => {
      const ev = new MouseEvent('contextmenu', { bubbles: true, cancelable: true });
      el.dispatchEvent(ev);
      return ev.defaultPrevented;
    });
    expect(contextMenuPrevented, 'SecurityManager should prevent contextmenu on #game-canvas').toBe(true);

    expect(pageErrors).toEqual([]);
  });
});
