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
