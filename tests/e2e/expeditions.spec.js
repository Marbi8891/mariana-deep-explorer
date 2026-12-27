import { test as base, expect } from '@playwright/test';

/** Expediciones distintas de la primera. Cada prueba falla también si la página lanza un error. */
const test = base.extend({
  page: async ({ page }, use) => {
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    await page.route('**/*.wikipedia.org/**', (r) => r.fulfill({ json: { query: { pages: [{ missing: true }] } }, headers: { 'access-control-allow-origin': '*' } }));
    await use(page);
    expect(errors).toEqual([]);
  },
});
const open = async (page, query = '&expedicion=mar-rojo') => { await page.goto(`/?debug${query}`); await page.waitForFunction(() => window.__app?.state === 'title'); };
const board = async (page, mode = 'explore') => {
  await open(page);
  await page.evaluate(() => { window.__app.coached = true; });
  await page.click(`[data-mode=${mode}]`);
  await page.click('#skip');
  await page.waitForFunction(() => window.__app.state === 'playing');
  await page.waitForFunction(() => getComputedStyle(document.querySelector('#fade')).opacity === '0');
};
const pilotToGoal = async (page) => {
  await page.evaluate(() => { window.__app.assist = false; });
  await page.keyboard.press('g');
  await page.evaluate(() => { const a = window.__app; a.engine.running = false; for (let i = 0; i < 20000 && !a.finished; i++) a.engine.onFrame(1 / 30); });
};

test('el selector lleva a cada expedición y una dirección desconocida abre las Marianas', async ({ page }) => {
  await open(page, '&expedicion=atlantida');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Mariana Deep Explorer');
  await expect(page.locator('#places [aria-current]')).toContainText('Marianas');
  await page.getByRole('link', { name: /Mar Rojo/ }).click();
  await page.waitForFunction(() => window.__app?.state === 'title');
  expect(page.url()).toContain('expedicion=mar-rojo');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Mar Rojo profundo');
  await expect(page).toHaveTitle('Mar Rojo profundo');
  await expect(page.locator('[data-mode=documentary]')).toContainText('10 paradas');
});

test('cada expedición guarda su progreso aparte', async ({ page }) => {
  await open(page);
  await page.evaluate(() => { window.__app.log.discover('miles', 20); });
  await open(page, '');
  expect(await page.evaluate(() => Object.keys(window.__app.log.discoveries))).toEqual([]);
  await page.evaluate(() => { window.__app.log.discover('swirei', 7000); });
  await open(page);
  expect(await page.evaluate(() => Object.keys(window.__app.log.discoveries))).toEqual(['miles']);
});

test('mar Rojo: el piloto automático baja al lago y el sumergible se queda sobre la salmuera', async ({ page }) => {
  await board(page, 'science');
  await pilotToGoal(page);
  const s = await page.evaluate(() => { const a = window.__app; return { finished: a.finished, depth: a.sub.depth, zone: a.zone.id, temp: document.querySelector('#t-temp').textContent }; });
  expect(s.finished).toBe(true);
  expect(s.depth).toBeGreaterThan(1764);
  expect(s.depth).toBeLessThan(1770);
  expect(s.zone).toBe('brine');
  expect(s.temp).toBe('21,3');
  await page.evaluate(() => { const a = window.__app; for (let i = 0; i < 30; i++) a.science.update(0.1); });
  await expect(page.locator('#science')).toContainText('Salinidad de la salmuera');
  await page.evaluate(() => window.__app.pause('finish'));
  await expect(page.locator('#finish h2')).toHaveText('Has llegado al lago de salmuera');
});

test('mar Rojo: en el arrecife hay corales y peces de arrecife, y ninguno del fondo', async ({ page }) => {
  await board(page);
  await page.evaluate(() => { const a = window.__app; a.introsOn = false; a.placeAt(1893, -26, -22); });
  await page.waitForFunction(() => window.__app.fauna.byId.squamipinnis.active, null, { timeout: 20_000 });
  const s = await page.evaluate(() => { const a = window.__app; return { corals: a.world.seafloor.props.branching.count, active: a.fauna.populations.filter((p) => p.active).map((p) => p.species) }; });
  expect(s.corals).toBeGreaterThan(80);
  for (const x of s.active) expect(x.range[0], x.id).toBeLessThan(40);
});

test('mar Rojo: mapa, escala, fuentes y cuestionario hablan de este lugar', async ({ page }) => {
  await board(page);
  await page.keyboard.press('m');
  await expect(page.locator('#map')).toContainText('de este a oeste');
  await expect(page.locator('#map .pois li')).toHaveCount(11);
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => window.__app.state === 'playing');
  await page.keyboard.press('Escape');
  await page.click('#pause [data-open=scale]');
  await expect(page.locator('#scale')).toContainText('Pella');
  await expect(page.locator('#scale')).not.toContainText('Titan');
  await page.evaluate(() => { window.__app.dialogs.closeAll(); window.__app.dialogs.show('method'); });
  await expect(page.locator('#method')).toContainText('Purkis');
  await expect(page.locator('#method')).not.toContainText('Challenger');
  for (const id of ['pause', 'catalog', 'missions', 'quiz', 'help']) {
    await page.evaluate((d) => { window.__app.dialogs.closeAll(); window.__app.dialogs.show(d); }, id);
    await expect(page.locator(`#${id}`)).not.toContainText(/Marianas|Challenger|fosa de/);
  }
});

test('mar Rojo: el documental arranca narrado y presenta a cada animal', async ({ page }) => {
  test.setTimeout(260_000); // el reloj avanza como mucho 0,1 s por fotograma: sin GPU, los 48 s de documental pueden tardar varios minutos
  await board(page, 'documentary');
  await expect(page.locator('#caption-title')).toHaveText('Entre dos desiertos');
  await page.waitForFunction(() => window.__app.narrator.clip.currentTime > 0.3);
  await page.evaluate(() => window.__app.engine.setQuality('low'));
  await page.click('[data-action=tour-next]');
  await expect(page.locator('#intro h3')).toHaveText('Antias naranja', { timeout: 180_000 });
});

test('museo: se abre desde la portada, cambia de maqueta y suelta el visor al cerrar', async ({ page }) => {
  await page.goto('/?debug');
  await page.waitForFunction(() => window.__app?.state === 'title');
  await page.click('#title [data-open=museum]');
  await expect(page.locator('#museum [data-craft]')).toHaveCount(12);
  await page.click('[data-craft=peral]');
  await expect(page.locator('#museum .craft')).toContainText('22,00 × 2,87');
  await expect(page.locator('#museum canvas')).toHaveAttribute('aria-label', /Submarino Peral/);
  await page.keyboard.press('Escape');
  await expect(page.locator('#museum')).toBeHidden();
  await expect.poll(() => page.evaluate(() => [window.__app.dialogs.viewer.active, window.__app.state])).toEqual([false, 'title']); // «close» llega en una tarea posterior
});
