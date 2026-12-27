import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { SLOW } from './slow.js';

/** Accesibilidad (WCAG 2.2 AA) y política de seguridad, en la web y en cada pantalla del simulador. */
const WCAG = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];
const audit = async (page, include) => {
  const axe = new AxeBuilder({ page }).withTags(WCAG);
  if (include) axe.include(include);
  const { violations } = await axe.analyze();
  expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => `${n.target} ${n.any[0]?.message ?? ''}`).slice(0, 4).join(' | ')}`)).toEqual([]);
};
const WEB = 'http://localhost:4174/';

test.beforeEach(async ({ page }) => {
  page.problems = [];
  page.on('pageerror', (e) => page.problems.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') page.problems.push(m.text()); }); // incluye los bloqueos de la CSP
  await page.route('**/*.wikipedia.org/**', (r) => r.fulfill({ json: { query: { pages: [{ missing: true }] } }, headers: { 'access-control-allow-origin': '*' } }));
});
test.afterEach(({ page }) => { expect(page.problems).toEqual([]); });

for (const [name, width, height] of [['ordenador', 1280, 800], ['móvil', 360, 740]]) {
  test(`web en ${name}: accesible, sin desbordes y con imágenes cargadas`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto(WEB);
    await audit(page);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    for (const img of await page.locator('img').all()) { await img.scrollIntoViewIfNeeded(); await expect.poll(() => img.evaluate((i) => i.naturalWidth)).toBeGreaterThan(0); }
    await expect(page.locator('.ranges li')).toHaveCount(11);
  });
}

test('la web abre el simulador y el simulador vuelve a la web', async ({ page }) => {
  await page.goto(WEB);
  await page.click('.hero .go');
  await expect(page.locator('html')).toHaveAttribute('data-state', 'title', { timeout: SLOW });
  await page.click('#home');
  await expect(page.locator('h1')).toHaveText('Baja al punto más profundo del océano');
});

for (const place of ['marianas', 'mar-rojo']) test(`simulador (${place}): portada, instrumentos y ventanas accesibles`, async ({ page }) => {
  await page.goto(`/?debug&expedicion=${place}`);
  await page.waitForFunction(() => window.__app?.state === 'title');
  await page.waitForTimeout(900); // la pantalla de carga se desvanece
  await audit(page, '#title');
  await page.evaluate(() => { window.__app.coached = true; });
  await page.click('[data-mode=science]');
  await page.click('#skip');
  await page.waitForFunction(() => window.__app.state === 'playing');
  for (const id of ['pause', 'missions', 'scale', 'museum', 'quiz', 'catalog', 'map', 'help', 'method', 'finish']) {
    await page.evaluate((d) => { window.__app.dialogs.closeAll(); window.__app.pause(d); }, id);
    await expect(page.locator(`#${id}`)).toBeVisible();
    await audit(page, `#${id}`);
  }
});
