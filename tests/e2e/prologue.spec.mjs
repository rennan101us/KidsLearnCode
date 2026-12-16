import { test, expect } from '@playwright/test';

async function onboarding(page) {
  await page.goto('/play', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.app?.handleCustomAvatarSave && app.player);
  await page.evaluate(() => {
    window.tutorialStarts = 0;
    app.tutorialManager.startTutorial = () => window.tutorialStarts++;
    const show = app.dialogueSystem.playStoryBeat.bind(app.dialogueSystem);
    app.dialogueSystem.playStoryBeat = (beat, next, anchor) => {
      window.story = beat.id;
      window.nextPage = next;
      show(beat, next, anchor);
    };
    app.handleCustomAvatarSave({ ...app.player.customAvatarConfig, name: 'Luna' }, true);
  });
}

async function checkArrival(page) {
  await expect(page.locator('.takuna-intro')).toHaveCount(0);
  await page.waitForFunction(() => window.story === 'prologue_eclipse');
  expect(await page.evaluate(() => [app.musicManager.cinematicMuted, window.tutorialStarts,
    app.storyManager.hasSeenStoryBeat('prologue_eclipse')])).toEqual([false, 0, true]);
  expect(await page.evaluate(() => { window.nextPage(); return window.tutorialStarts; })).toBe(1);
}

test('desktop intro plays with captions and requires holding Space', async ({page}) => {
  await onboarding(page);
  const video = page.locator('.takuna-intro video');
  await expect(video).toHaveAttribute('src', /1080.mp4/);
  await expect.poll(() => video.evaluate(v => v.textTracks[0].mode)).toBe('showing');
  await expect.poll(() => video.evaluate(v => v.textTracks[0].cues?.length)).toBeGreaterThan(20);
  await expect.poll(() => video.evaluate(v => v.currentTime)).toBeGreaterThan(.1);
  await page.keyboard.press('Space', {delay:200});
  await page.waitForTimeout(1300);
  await expect(video).toBeVisible();
  await page.keyboard.down('Space');
  await checkArrival(page);
  await page.keyboard.up('Space');
});

test('mobile intro selects 720p and accepts a long press', async ({browser}) => {
  const page = await browser.newPage({hasTouch:true,isMobile:true,viewport:{width:844,height:390}});
  await onboarding(page);
  await expect(page.locator('.takuna-intro video')).toHaveAttribute('src', /720.mp4/);
  const box = await page.locator('.intro-skip').boundingBox();
  const session = await page.context().newCDPSession(page);
  await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:box.x+12,y:box.y+12}]});
  await checkArrival(page);
  await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  await page.close();
});

test('missing media still leads to Barnabé', async ({page}) => {
  await page.route('**/takuna-*.mp4', route => route.abort());
  await onboarding(page);
  await checkArrival(page);
});

test('end of video leads to Barnabé', async ({page}) => {
  await onboarding(page);
  const video = page.locator('.takuna-intro video');
  await expect.poll(() => video.evaluate(v => v.duration)).toBe(122);
  await video.evaluate(v => { v.currentTime = 121.5; });
  await checkArrival(page);
});

test('already seen story does not request a video or repeat the tutorial', async ({page}) => {
  let downloads = 0;
  page.on('request', r => { if (/takuna-.*mp4/.test(r.url())) downloads++; });
  await page.goto('/play', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.app?.handleCustomAvatarSave && app.player);
  const starts = await page.evaluate(() => {
    let count = 0;
    app.storyManager.markStoryBeatSeen('prologue_eclipse');
    app.tutorialManager.startTutorial = () => count++;
    app.handleCustomAvatarSave({ ...app.player.customAvatarConfig, name: 'Luna' }, true);
    return count;
  });
  expect(starts).toBe(1);
  expect(downloads).toBe(0);
});

test('blocked autoplay offers a manual start and visibility pauses playback', async ({page}) => {
  await page.addInitScript(() => {
    const play = HTMLVideoElement.prototype.play;
    HTMLVideoElement.prototype.play = function() {
      HTMLVideoElement.prototype.play = play;
      return Promise.reject(new DOMException('Gesture required', 'NotAllowedError'));
    };
  });
  await onboarding(page);
  await page.locator('.intro-play').click();
  const video = page.locator('.takuna-intro video');
  await expect.poll(() => video.evaluate(v => v.currentTime)).toBeGreaterThan(.1);
  const changeVisibility = hidden => page.evaluate(hidden => {
    Object.defineProperty(document, 'hidden', {configurable:true, value:hidden});
    document.dispatchEvent(new Event('visibilitychange'));
  }, hidden);
  await changeVisibility(true);
  expect(await video.evaluate(v => v.paused)).toBe(true);
  await changeVisibility(false);
  await expect.poll(() => video.evaluate(v => v.paused)).toBe(false);
});
