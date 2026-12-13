import { test, expect } from '@playwright/test';

/**
 * Attaches listeners to capture uncaught page errors and broken local static assets.
 * Calls to /api/* are ignored on the local static test server because serverless
 * endpoints are tested separately in API integration tests.
 */
function trackPageHealth(page, baseURL) {
  const pageErrors = [];
  const brokenLocalAssets = [];

  page.on('pageerror', (err) => {
    pageErrors.push(err.stack || err.message || String(err));
  });

  page.on('response', (res) => {
    const status = res.status();
    const url = res.url();
    if (status >= 400 && url.startsWith(baseURL)) {
      const pathname = new URL(url).pathname;
      if (!pathname.startsWith('/api/')) {
        brokenLocalAssets.push(`${status} ${pathname}`);
      }
    }
  });

  return { pageErrors, brokenLocalAssets };
}

test.describe('Plataforma — Smoke Tests', () => {
  const staticPages = [
    { name: 'Landing Page (/)', path: '/' },
    { name: 'Portal dos Pais (/parent-portal.html)', path: '/parent-portal.html' },
    { name: 'Admin Dashboard (/admin-dashboard.html)', path: '/admin-dashboard.html' },
    { name: 'Termos de Uso (/termos)', path: '/termos' },
    { name: 'Privacidade (/privacidade)', path: '/privacidade' },
    { name: 'Reembolso (/reembolso)', path: '/reembolso' },
  ];

  for (const { name, path } of staticPages) {
    test(`${name} carrega sem erros de runtime ou assets 404`, async ({ page, baseURL }) => {
      const { pageErrors, brokenLocalAssets } = trackPageHealth(page, baseURL);

      const response = await page.goto(path, { waitUntil: 'domcontentloaded' });
      expect(response?.status(), `HTTP status for ${path}`).toBe(200);

      // Give inline/module scripts a brief window to initialize
      await page.waitForTimeout(800);

      const bodyText = (await page.locator('body').innerText()).trim();
      expect(bodyText.length, `Body text should not be empty on ${path}`).toBeGreaterThan(20);

      expect(pageErrors, `Uncaught page errors on ${path}`).toEqual([]);
      expect(brokenLocalAssets, `Broken local assets on ${path}`).toEqual([]);
    });
  }
});

test.describe('Jogo (/play) — Smoke Tests', () => {
  test('Desktop: /play inicializa canvas sem erros fatais nem assets 404', async ({ page, baseURL }) => {
    const { pageErrors, brokenLocalAssets } = trackPageHealth(page, baseURL);

    const response = await page.goto('/play', { waitUntil: 'domcontentloaded' });
    expect(response?.status()).toBe(200);

    const canvas = page.locator('canvas').first();
    await expect(canvas).toBeAttached();

    // Wait briefly for engine bootstrap & initial asset fetches
    await page.waitForTimeout(2000);

    const box = await canvas.boundingBox();
    expect(box, 'Game canvas must have a visible bounding box').not.toBeNull();
    expect(box.width).toBeGreaterThan(200);
    expect(box.height).toBeGreaterThan(200);

    expect(pageErrors, 'Uncaught page errors in /play (desktop)').toEqual([]);
    expect(brokenLocalAssets, 'Broken local assets in /play (desktop)').toEqual([]);
  });

  test('Mobile: /play carrega em viewport touch sem erros fatais', async ({ browser, baseURL }) => {
    const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
      hasTouch: true,
      isMobile: true,
    });
    const page = await context.newPage();
    const { pageErrors, brokenLocalAssets } = trackPageHealth(page, baseURL);

    const response = await page.goto(`${baseURL}/play`, { waitUntil: 'domcontentloaded' });
    expect(response?.status()).toBe(200);

    const canvas = page.locator('canvas').first();
    await expect(canvas).toBeAttached();
    await page.waitForTimeout(2000);

    const box = await canvas.boundingBox();
    expect(box, 'Game canvas must have a visible bounding box on mobile').not.toBeNull();
    expect(box.width).toBeGreaterThan(200);
    expect(box.height).toBeGreaterThan(200);

    expect(pageErrors, 'Uncaught page errors in /play (mobile)').toEqual([]);
    expect(brokenLocalAssets, 'Broken local assets in /play (mobile)').toEqual([]);

    await context.close();
  });
});
