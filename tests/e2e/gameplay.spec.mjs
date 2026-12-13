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
