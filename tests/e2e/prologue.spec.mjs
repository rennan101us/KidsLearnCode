import { test, expect } from '@playwright/test';

async function cinematicHarness(page, options = {}) {
  await page.route('**/__cinematic_test__', route => route.fulfill({
    contentType: 'text/html',
    body: '<!doctype html><html lang="pt-BR"><head><meta name="viewport" content="width=device-width, initial-scale=1"><link rel="stylesheet" href="/src/ui/Prologue.css"></head><body></body></html>'
  }));
  await page.goto('/__cinematic_test__');
  await page.evaluate(async opts => {
    const { playPrologue, playKrekaEpilogue } = await import('/src/ui/Prologue.js');
    const bus = { volume: 1, isMuted: false, setCinematicMuted(muted) { this.muted = muted; } };
    window.cinematicBus = bus;
    window.chosen = null;
    window.rescued = null;
    window.result = null;
    const play = opts.epilogue ? playKrekaEpilogue : playPrologue;
    void play({
      mobile: opts.mobile, storyHero: opts.storyHero, selected: opts.selected,
      music: bus, effects: bus,
      onChosen: id => { window.chosen = id; },
      onRescued: id => { window.rescued = id; }
    }).then(result => { window.result = result; });
  }, options);
}

test('desktop intro offers a mandatory choice even when skipped', async ({ page }) => {
  await cinematicHarness(page);
  const video = page.locator('.takuna-intro video');
  await expect(video).toHaveAttribute('src', /takuna-destino-intro-1080.mp4/);
  await expect.poll(() => video.evaluate(v => v.currentTime)).toBeGreaterThan(.1);
  await page.keyboard.press('Space', { delay: 200 });
  await expect(video).toBeVisible();
  await page.keyboard.down('Space');
  await expect(page.getByRole('heading', { name: 'Escolha seu Destino' })).toBeVisible();
  await page.keyboard.up('Space');
  await expect(page.locator('.destiny-whale img')).toHaveCount(3);
  await page.getByRole('button', { name: 'Misty' }).click();
  await expect.poll(() => page.evaluate(() => window.chosen)).toBe('misty');
  await expect(page.locator('.destiny-scene')).toHaveAttribute('data-chosen', 'misty');
  await expect.poll(() => page.locator('.destiny-video.playing').evaluate(video => !video.paused), { timeout: 10_000 }).toBe(true);
  await expect(page.locator('.destiny-caption')).toHaveText('Desperte, viajante.');
  await expect.poll(() => page.locator('.destiny-scene audio').evaluate(audio => audio.currentTime)).toBeGreaterThan(0);
  await expect.poll(() => page.evaluate(() => window.rescued), { timeout: 15_000 }).toBe('misty');
  await expect(page.locator('.takuna-intro')).toHaveCount(0);
  expect(await page.evaluate(() => window.cinematicBus.muted)).toBe(false);
});

test('mobile intro requests 720p and offers selection on a long press', async ({ browser }) => {
  const page = await browser.newPage({ hasTouch: true, isMobile: true, viewport: { width: 844, height: 390 } });
  await cinematicHarness(page, { mobile: true });
  await expect(page.locator('.takuna-intro video')).toHaveAttribute('src', /720.mp4/);
  await page.touchscreen.tap(120, 120);
  await expect(page.locator('.intro-tools')).toHaveClass(/is-visible/);
  const box = await page.locator('.intro-skip').boundingBox();
  const session = await page.context().newCDPSession(page);
  await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: box.x + 12, y: box.y + 12 }] });
  await expect(page.locator('.destiny-scene')).toBeVisible();
  await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await page.getByRole('button', { name: 'Koda' }).tap();
  await expect(page.locator('.destiny-scene')).toHaveAttribute('data-chosen', 'koda');
  await page.close();
});

test('missing media still requires selection', async ({ page }) => {
  await page.route('**/takuna-destino-intro-*.mp4*', route => route.abort());
  await cinematicHarness(page);
  await expect(page.locator('.destiny-scene')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Escolha seu Destino' })).toBeVisible();
});

test('a saved choice resumes the correct rescue without replaying the intro', async ({ page }) => {
  await cinematicHarness(page, { selected: 'koda' });
  await expect(page.locator('.takuna-intro video')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Misty' })).toBeDisabled();
  await page.getByRole('button', { name: 'Koda' }).click();
  await expect(page.locator('.destiny-scene')).toHaveAttribute('data-chosen', 'koda');
  await expect.poll(() => page.evaluate(() => window.rescued), { timeout: 16_000 }).toBe('koda');
  await expect(page.locator('.destiny-scene')).toHaveCount(0);
});

for (const storyHero of ['koda', 'misty']) {
  test(`epilogue requests the ${storyHero} video`, async ({ page }) => {
    await cinematicHarness(page, { epilogue: true, storyHero });
    await expect(page.locator('.takuna-intro video')).toHaveAttribute('src', new RegExp(`epilogue-${storyHero}-1080.mp4`));
  });
}

for (const [storyHero, heroName, siblingName, siblingLine] of [
  ['misty', 'Misty', 'Koda', 'Meu irmão'],
  ['koda', 'Koda', 'Misty', 'Minha irmã']
]) {
test(`game arrival, passport and final letter follow ${heroName}`, async ({ page }) => {
  test.setTimeout(75_000);
  await page.route('**/takuna-epilogue-*.mp4*', route => route.abort());
  await page.goto('/play', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.app?.isGameLoaded && app.checkAndRunOnboardingOrTutorial && app.player, null, { timeout: 60_000 });

  await page.evaluate(chosen => {
    const game = window.app;
    game.supabaseClient.user = { id: 'destiny-test-account', email: 'destiny@example.test', isGuest: false };
    game.refreshAuthUI = () => {};
    game.supabaseClient.syncUserProfile = () => {};
    game.saveGameToStorage = async () => ({ success: true });
    game.triggerAutoSave = () => {};
    document.querySelector('#auth-modal').style.display = 'none';
    game.storyManager.storyHero = chosen;
    game.storyManager.rescueCompleted = true;
    game.player.onboardingCompleted = false;
    game.npcManager.walkNpcToPlayer = (_npc, _player, callback) => callback();
    game.dialogueSystem.playStoryBeat = (beat, done) => {
      window.currentBeat = beat;
      window.completeBeat = done;
    };
    game.tutorialManager.playCompassRevealAnimation = done => done();
    game.tutorialManager.startTutorial = () => {
      window.tutorialStarted = true;
      window.tutorialStartCount = (window.tutorialStartCount || 0) + 1;
      window.tutorialCompletedAtStart = game.player.tutorialCompleted;
      game.tutorialManager.isTutorialActive = () => true;
    };
    game.checkAndRunOnboardingOrTutorial();
  }, storyHero);

  await expect.poll(() => page.evaluate(() => window.currentBeat?.id)).toBe('prologue_name');
  await page.evaluate(() => window.completeBeat());
  await expect(page.locator('#onboarding-character-name-input')).toHaveValue(heroName);

  await page.evaluate(async chosen => {
    const { storyHeroAvatar } = await import('/src/engine/StoryHeroes.js');
    app.firstTimeOnboarding.close();
    app.handleCustomAvatarSave({ ...storyHeroAvatar(chosen), name: 'Luna' }, true);
  }, storyHero);
  await expect.poll(() => page.evaluate(() => window.currentBeat?.id)).toBe('prologue_sibling');
  expect(await page.evaluate(() => window.currentBeat.pages[0])).toContain(siblingLine);
  await page.evaluate(() => window.completeBeat());
  await expect.poll(() => page.evaluate(() => window.currentBeat?.id)).toBe('prologue_eclipse');
  await page.evaluate(() => window.completeBeat());
  await expect.poll(() => page.evaluate(() => window.tutorialStarted)).toBe(true);
  expect(await page.evaluate(() => [app.storyManager.storyHero, app.storyManager.compassReceived])).toEqual([storyHero, true]);
  // O tutorial só é concluído ao terminar: marcar antes fazia a rechecagem de
  // login esconder o tutorial recém-iniciado e o jogador cair no jogo livre.
  expect(await page.evaluate(() => window.tutorialCompletedAtStart)).toBe(false);
  await page.evaluate(() => app.checkAndRunOnboardingOrTutorial(false));
  expect(await page.evaluate(() => window.tutorialStartCount)).toBe(1);

  await page.evaluate(() => {
    app.storyManager.astraAwakened = true;
    app.storyManager.krekaDefeated = true;
    app.storyManager.markStoryBeatSeen('kreka_epilogue_unlocked');
    void app.resumeKrekaEpilogue();
  });
  await expect.poll(() => page.evaluate(() => app.storyManager.siblingLetterReceived)).toBe(true);
  expect(await page.evaluate(() => [app.player.x, app.player.y])).toEqual([18 * 64, -6 * 64]);
  expect(await page.evaluate(() => app.getCurrentPlayerObjective().targetId)).toBe('prop_mailbox_wood');
  await page.evaluate(() => app.openMailboxObjectiveModal());
  await expect(page.getByRole('heading', { name: `Carta de ${siblingName}` })).toBeVisible();
  await expect(page.locator('.sibling-letter-body')).toContainText('dragões ferozes');
  await page.getByRole('button', { name: 'Guardar Carta' }).click();
  expect(await page.evaluate(() => app.storyManager.siblingLetterRead)).toBe(true);
  await page.evaluate(() => app.openMailboxObjectiveModal());
  await expect(page.getByRole('heading', { name: `Carta de ${siblingName}` })).toBeVisible();
});
}
