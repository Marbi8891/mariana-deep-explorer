import { test as base, expect } from '@playwright/test';

/** Cada prueba falla también si la página lanza un error, aunque la comprobación pase. */
const test = base.extend({
  page: async ({ page }, use) => {
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    // Las pruebas no dependen de la red: por defecto Wikipedia responde que el artículo no existe
    await page.route('**/*.wikipedia.org/**', (r) => r.fulfill({ json: { query: { pages: [{ missing: true }] } }, headers: { 'access-control-allow-origin': '*' } }));
    await use(page);
    expect(errors).toEqual([]);
  },
});
const state = (page) => page.evaluate(() => { const a = window.__app; const { position: p, depth, speed } = a.sub.dynamics; return { state: a.state, camera: a.cameraRig.mode, yaw: a.cameraRig.yaw, pitch: a.cameraRig.pitch, x: p.x, z: p.z, depth, speed, course: a.course?.poi.id ?? null }; });
const open = async (page) => { await page.goto('/?debug'); await page.waitForFunction(() => window.__app?.state === 'title'); };
const board = async (page, mode = 'explore', { coach = false } = {}) => {
  await open(page);
  if (!coach) await page.evaluate(() => { window.__app.coached = true; });
  await page.click(`[data-mode=${mode}]`);
  await page.click('#skip');
  await page.waitForFunction(() => window.__app.state === 'playing');
  await page.waitForFunction(() => getComputedStyle(document.querySelector('#fade')).opacity === '0');
};
/** Mantiene una tecla hasta que se cumple la condición: no depende de lo rápido que dibuje el equipo. */
const holdUntil = async (page, key, source, arg) => {
  await page.keyboard.down(key);
  // evaluate, y no waitForFunction: la CSP de la página impide compilar texto durante la espera
  await expect.poll(() => page.evaluate(([body, from]) => new Function('a', 'from', `return ${body}`)(window.__app, from), [source, arg]), { timeout: 30_000, intervals: [60] }).toBe(true);
  await page.keyboard.up(key);
};
/** Avanza la simulación sin dibujar: recorre horas de expedición en segundos. */
const simulate = (page, keys, until) => page.evaluate(([list, source]) => {
  const a = window.__app;
  const done = new Function('a', `return ${source}`);
  a.engine.running = false;
  list.forEach((k) => a.input.keys.add(k));
  let frames = 0;
  while (!done(a) && frames++ < 60000) a.engine.onFrame(1 / 30);
  a.input.keys.clear();
  return Math.round(frames / 30);
}, [keys, until]);

test('embarque: portada en el mar, escotilla y cabina', async ({ page }) => {
  await open(page);
  await expect(page.getByRole('heading', { name: 'Mariana Deep Explorer' })).toBeVisible();
  await page.click('[data-mode=explore]');
  expect((await state(page)).state).toBe('boarding');
  await page.waitForFunction(() => window.__app.state === 'playing', null, { timeout: 30_000 });
  expect((await state(page)).camera).toBe('cabin');
  await expect(page.locator('#skip')).toBeHidden();
});

test('controles: W, giro con A y D, flechas, Mayús y cámara', async ({ page }) => {
  await board(page);
  await page.evaluate(() => { window.__app.assist = false; });
  await page.keyboard.press('Digit3');
  const turned = 'a.cameraRig.yaw';
  let from = await state(page);
  await holdUntil(page, 'Shift', 'a.sub.depth > from.depth + 5', from);
  from = await state(page);
  await holdUntil(page, 'w', 'a.sub.dynamics.position.z < from.z - 2', from);
  from = await state(page);
  await holdUntil(page, 'd', `${turned} < from.yaw - 0.3`, from); // a estribor
  from = await state(page);
  await holdUntil(page, 'ArrowLeft', `${turned} > from.yaw + 0.3`, from);
  from = await state(page);
  await holdUntil(page, 'ArrowDown', 'a.sub.depth > from.depth + 3', from);
  from = await state(page);
  await holdUntil(page, 'ArrowUp', 'a.sub.depth < from.depth - 3', from);
  const a = await state(page);
  await page.keyboard.press('c');
  expect((await state(page)).camera).not.toBe(a.camera);
});

test('Escape abre la pausa y vuelve a cerrarla', async ({ page }) => {
  await board(page);
  await page.keyboard.press('Escape');
  await expect(page.locator('#pause')).toBeVisible();
  expect((await state(page)).state).toBe('paused');
  await page.keyboard.press('Escape');
  await expect(page.locator('#pause')).toBeHidden();
  await page.waitForFunction(() => window.__app.state === 'playing'); // el evento close llega después de ocultarse
});

test('quien solo baja recibe la indicación hacia la fosa', async ({ page }) => {
  await board(page);
  expect((await state(page)).course).toBe('challenger');
  await page.keyboard.press('Digit4');
  await simulate(page, ['ShiftLeft'], 'a.guided');
  await expect(page.locator('#toast')).toContainText('La fosa está al norte');
  const s = await state(page);
  expect(s.depth).toBeGreaterThan(5500);
  expect(s.depth).toBeLessThan(5650);
});

test('desde la llanura, siguiendo el rumbo, se llega al Abismo Challenger', async ({ page }) => {
  await board(page);
  await page.evaluate(() => { window.__app.assist = false; window.__app.time.index = 3; });
  await simulate(page, ['ShiftLeft'], 'a.guided');
  await simulate(page, ['Space'], 'a.sub.dynamics.altitude > 14');
  const cruise = await simulate(page, ['KeyW'], 'a.sub.dynamics.position.z < 15');
  expect(cruise).toBeLessThan(150); // segundos de juego para 3,2 km
  await simulate(page, ['ShiftLeft'], 'a.finished');
  const s = await state(page);
  expect(s.depth).toBeGreaterThan(10915);
  expect(await page.evaluate(() => window.__app.zone.phase)).toBe(7);
});

test('muestras: se registran y se descargan en CSV', async ({ page }) => {
  await board(page);
  await page.evaluate(() => { window.__app.sub.dynamics.position.y = -300; });
  await page.waitForTimeout(400);
  await page.keyboard.press('r');
  await page.keyboard.press('b');
  const [download] = await Promise.all([page.waitForEvent('download'), page.click('[data-csv=download]')]);
  expect(download.suggestedFilename()).toBe('mariana-muestras.csv');
  const chunks = [];
  for await (const c of await download.createReadStream()) chunks.push(c);
  const lines = Buffer.concat(chunks).toString('utf8').replace('\ufeff', '').split('\r\n');
  expect(lines[0]).toContain('Presión (atm)');
  expect(lines[1]).toMatch(/^Agua;\d+;\d+;\d+,\d{2};\d+,\d{5};\d+,\d{5};\d+$/);
});

test('relieve: el worker entrega bloques y la memoria no crece al recorrer la fosa', async ({ page }) => {
  await board(page);
  expect(await page.evaluate(() => Boolean(window.__app.world.seafloor.worker))).toBe(true);
  await page.evaluate(() => { window.__app.finished = true; });
  const lap = async () => {
    for (const id of ['dsl', 'seamount', 'nodules', 'fishlimit', 'challenger', 'mudvolcano']) { await page.evaluate((i) => window.__app.jumpTo(i), id); await page.waitForTimeout(1300); }
    return page.evaluate(() => window.__app.engine.renderer.info.memory.geometries);
  };
  await lap();
  const first = await lap();
  const second = await lap();
  expect(second - first).toBeLessThanOrEqual(3);
  // Con navegación normal (sin salto) los bloques nuevos llegan por el worker
  const placed = await page.evaluate(async () => { const f = window.__app.world.seafloor; const before = f.ticket; window.__app.sub.dynamics.position.x += 45; await new Promise((r) => { setTimeout(r, 2500); }); return { asked: f.ticket - before, pending: f.pending.size, queue: f.queue.length }; });
  expect(placed.asked).toBeGreaterThan(0);
  expect(placed.pending + placed.queue).toBe(0);
});

test('documental: arranca, avanza y cede los mandos', async ({ page }) => {
  await board(page, 'documentary');
  await expect(page.locator('#caption-title')).toHaveText('Sobre la fosa');
  await page.click('[data-action=tour-next]');
  await expect(page.locator('#caption-title')).toHaveText('La capa iluminada');
  await page.click('[data-action=take-control]');
  await expect(page.locator('#caption')).toBeHidden();
  expect((await state(page)).camera).toBe('chase');
});

test('modo científico y panel de rendimiento', async ({ page }) => {
  await board(page, 'science');
  await expect(page.locator('#science')).toContainText('Velocidad del sonido');
  await page.keyboard.press('Escape');
  await page.check('#pause input[name=perf]');
  await page.click('#pause .btn:not(.quiet)');
  await expect(page.locator('#perf')).toContainText('fps');
});

test('en un móvil las siete lecturas y los mandos táctiles caben en pantalla', async ({ browser }) => {
  const context = await browser.newContext({ baseURL: 'http://localhost:4173', viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  const page = await context.newPage();
  await board(page);
  for (const id of ['t-depth', 't-pressure', 't-temp', 't-speed', 't-geo', 't-time', 'phase-name', 'stick']) {
    const box = await page.locator(`#${id}`).boundingBox();
    expect(box, id).not.toBeNull();
    expect(box.x, id).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width, id).toBeLessThanOrEqual(390);
  }
  await context.close();
});

test('al aparecer una especie se presenta con texto y voz, una sola vez', async ({ page }) => {
  await board(page);
  await page.evaluate(() => { window.__app.sub.dynamics.position.y = -850; });
  await expect(page.locator('#intro')).toBeVisible({ timeout: 30_000 });
  const first = await page.evaluate(() => ({ id: window.__app.intro.current.id, speaking: window.__app.narrator.speaking, src: window.__app.narrator.clip.src, text: document.querySelector('#intro .text').textContent }));
  expect(first.text.length).toBeGreaterThan(40);
  expect(first.speaking).toBe(true);
  await page.waitForFunction(() => window.__app.narrator.clip.currentTime > 0.5);
  await page.waitForFunction((id) => window.__app.intro.current?.id !== id, first.id, { timeout: 60_000 });
  expect(await page.evaluate((id) => window.__app.intro.seen.has(id), first.id)).toBe(true);
});

test('la narración suena, se pausa con el juego y se puede apagar', async ({ page }) => {
  await board(page, 'documentary');
  await page.waitForFunction(() => window.__app.narrator.clip.currentTime > 0.5);
  await page.keyboard.press('Escape');
  await expect(page.locator('#pause')).toBeVisible();
  expect(await page.evaluate(() => window.__app.narrator.clip.paused)).toBe(true);
  await page.selectOption('#pause select[name=voice]', 'dora');
  await page.click('#pause .btn:not(.quiet)');
  await page.waitForFunction(() => !window.__app.narrator.clip.paused);
  await page.click('[data-action=tour-voice]');
  expect(await page.evaluate(() => [window.__app.narrator.speaking, window.__app.narrator.clip.paused])).toEqual([false, true]);
});

test('la tecla F entra y sale de pantalla completa', async ({ page }) => {
  await board(page);
  await page.keyboard.press('f');
  await page.waitForFunction(() => Boolean(document.fullscreenElement));
  await page.keyboard.press('f');
  await page.waitForFunction(() => !document.fullscreenElement);
});

test('ratón: arrastrar gira sin capturar el cursor, la rueda acerca y las teclas en pantalla funcionan', async ({ page }) => {
  await board(page);
  await page.keyboard.press('c'); // de cabina a cinemática
  await page.keyboard.press('c'); // a exterior
  const a = await state(page);
  await page.mouse.move(700, 400);
  await page.mouse.down();
  await page.mouse.move(860, 400, { steps: 6 });
  await page.mouse.up();
  await page.waitForFunction((yaw) => window.__app.cameraRig.yaw < yaw - 0.3, a.yaw);
  expect(await page.evaluate(() => document.pointerLockElement)).toBeNull();
  await page.mouse.wheel(0, -100);
  await page.waitForFunction(() => window.__app.cameraRig.zoom < 1);
  const down = await page.locator('#pad [data-hold="up:-1"]').boundingBox();
  await page.mouse.move(down.x + 10, down.y + 10);
  await page.mouse.down();
  await page.waitForFunction(() => window.__app.sub.depth > 5);
  await page.mouse.up();
  await page.waitForFunction(() => window.__app.input.axes.up === 0);
});

test('un clic sobre un animal lo identifica', async ({ page }) => {
  await board(page);
  await page.evaluate(() => { const a = window.__app; a.introsOn = false; a.sub.dynamics.position.y = -850; });
  await page.waitForFunction(() => { const a = window.__app; const at = a.target && a.hud.project(a.target.member.p); return at && at.x > 520 && at.x < 760 && at.y > 200 && at.y < 420; }, null, { timeout: 40_000 });
  await page.evaluate(() => { const a = window.__app; const { x, y } = a.hud.project(a.target.member.p); a.pointAt({ x, y }); });
  expect(await page.evaluate(() => Boolean(window.__app.scanner.active))).toBe(true);
});

test('el piloto automático llega solo de la superficie al Abismo Challenger', async ({ page }) => {
  await board(page);
  await page.evaluate(() => { window.__app.assist = false; });
  await page.keyboard.press('g');
  await expect(page.locator('#pilot')).toHaveAttribute('aria-pressed', 'true');
  const seconds = await simulate(page, [], 'a.finished');
  expect(seconds).toBeLessThan(300);
  const s = await state(page);
  expect(s.depth).toBeGreaterThan(10915);
  expect(await page.evaluate(() => window.__app.autopilot.active)).toBe(false);
});

test('tocar un mando desconecta el piloto automático', async ({ page }) => {
  await board(page);
  await page.click('#pilot');
  await page.waitForFunction(() => window.__app.sub.depth > 8);
  await holdUntil(page, 'w', '!a.autopilot.active');
  expect(await page.evaluate(() => [window.__app.autopilot.active, window.__app.time.index])).toEqual([false, 1]);
});

test('la guía inicial avanza al hacer cada gesto y no vuelve a salir', async ({ page }) => {
  await board(page, 'explore', { coach: true });
  const step = page.locator('#coach .n');
  await expect(step).toHaveText('Paso 1 de 4');
  await holdUntil(page, 'd', 'a.coach.index === 1');
  await expect(step).toHaveText('Paso 2 de 4');
  await page.keyboard.down('ArrowDown');
  await expect(step).toHaveText('Paso 3 de 4', { timeout: 20_000 });
  await page.keyboard.up('ArrowDown');
  await holdUntil(page, 'w', 'a.coach.index === 3');
  await expect(step).toHaveText('Paso 4 de 4');
  await page.keyboard.press('g');
  await expect(page.locator('#coach')).toBeHidden();
  await page.reload();
  await page.waitForFunction(() => window.__app?.state === 'title');
  expect(await page.evaluate(() => window.__app.coached)).toBe(true);
});

test('la inmersión se guarda y se continúa desde la portada', async ({ page }) => {
  await board(page);
  await expect(page.locator('#resume')).toBeHidden();
  await page.evaluate(() => { const a = window.__app; a.sub.dynamics.position.y = -2400; a.sub.dynamics.expeditionTime = 3000; });
  await page.waitForTimeout(400);
  await page.keyboard.press('Escape');
  await expect(page.locator('#pause')).toBeVisible();
  await page.reload();
  await page.waitForFunction(() => window.__app?.state === 'title');
  await expect(page.locator('#resume')).toContainText('2\u202f400 m');
  await page.click('#resume');
  await page.waitForFunction(() => window.__app.state === 'playing');
  const s = await state(page);
  expect(Math.abs(s.depth - 2400)).toBeLessThan(30);
  expect(await page.evaluate(() => window.__app.sub.dynamics.expeditionTime)).toBeGreaterThan(2999);
});

test('de noche el pez linterna aparece cerca de la superficie y cumple su misión', async ({ page }) => {
  await open(page);
  await page.click('[data-time=night]');
  await page.evaluate(() => { window.__app.coached = true; });
  await page.click('[data-mode=explore]');
  await page.click('#skip');
  await page.waitForFunction(() => window.__app.state === 'playing');
  await page.evaluate(() => { window.__app.sub.dynamics.position.y = -110; });
  await page.waitForFunction(() => window.__app.fauna.byId.ceratoscopelus.active, null, { timeout: 20_000 });
  expect(await page.evaluate(() => window.__app.world.water.daylight)).toBeLessThan(0.05);
  await page.evaluate(() => { const a = window.__app; a.identify(a.fauna.byId.ceratoscopelus.species); });
  expect(await page.evaluate(() => window.__app.log.feats.night)).toBe(true);
});

test('el cebo atrae al calamar gigante y a nadie donde no hay estudios', async ({ page }) => {
  await board(page);
  await page.evaluate(() => { window.__app.sub.dynamics.position.y = -300; });
  await page.waitForTimeout(500);
  await page.keyboard.press('v');
  expect(await page.evaluate(() => [window.__app.world.bait.active, window.__app.world.bait.guest])).toEqual([true, null]);
  await page.evaluate(() => { const a = window.__app; a.world.bait.clear(a.fauna); a.sub.dynamics.position.y = -800; });
  await page.waitForTimeout(500);
  await page.keyboard.press('v');
  expect(await page.evaluate(() => window.__app.world.bait.guest.id)).toBe('architeuthis');
  await expect.poll(() => page.evaluate(() => Boolean(window.__app.log.missions.bait)), { timeout: 20_000 }).toBe(true);
});

test('foto: imagen sin interfaz y descargable', async ({ page }) => {
  await board(page);
  await page.keyboard.press('k');
  await expect(page.locator('#photo img')).toBeVisible();
  const lit = await page.evaluate(async () => { const i = document.querySelector('#photo img'); await i.decode(); const c = document.createElement('canvas'); c.width = 40; c.height = 24; const g = c.getContext('2d'); g.drawImage(i, 0, 0, 40, 24); return g.getImageData(0, 0, 40, 20).data.filter((x, k) => k % 4 !== 3 && x > 25).length; });
  expect(lit).toBeGreaterThan(100); // no sale en negro
  const [file] = await Promise.all([page.waitForEvent('download'), page.click('#photo a.btn')]);
  expect(file.suggestedFilename()).toMatch(/^mariana-\d+m\.jpg$/);
});

test('cuestionario: diez respuestas correctas dan la misión', async ({ page }) => {
  await board(page);
  await page.keyboard.press('Escape');
  await page.click('#pause [data-open=quiz]');
  for (let i = 0; i < 10; i++) {
    await page.evaluate(() => { const q = window.__app.dialogs.extras; const x = q.list[q.at]; document.querySelectorAll('#quiz [data-answer]')[x.options.indexOf(x.ok)].click(); });
    await expect(page.locator('#quiz .verdict')).toContainText('Correcto');
    await page.click('#quiz [data-next]');
  }
  await expect(page.locator('#quiz h2')).toHaveText('10 de 10');
  expect(await page.evaluate(() => window.__app.log.feats.quiz)).toBe(true);
});

test('ida y vuelta: fondo, perfil de la inmersión y regreso a la superficie', async ({ page }) => {
  await board(page);
  await page.evaluate(() => { window.__app.assist = false; });
  await page.keyboard.press('g');
  await simulate(page, [], 'a.finished');
  await page.evaluate(() => window.__app.pause('finish'));
  await expect(page.locator('#finish .profile .line')).toBeVisible();
  await page.click('#finish [data-then=ascend]');
  await page.waitForFunction(() => window.__app.autopilot.active);
  const seconds = await simulate(page, [], 'a.log.feats.return');
  expect(seconds).toBeLessThan(200);
  expect((await state(page)).depth).toBeLessThan(3);
});

test('misiones y escala se abren y muestran el progreso', async ({ page }) => {
  await board(page);
  await page.keyboard.press('o');
  await expect(page.locator('#missions li')).toHaveCount(12);
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => window.__app.state === 'playing');
  await page.keyboard.press('Escape');
  await page.click('#pause [data-open=scale]');
  await expect(page.locator('#scale')).toContainText('Titanic');
  await expect(page.locator('#scale .hull .over')).toHaveCount(1); // en el fondo solo el cilindro pasa del límite
  await page.locator('#scale input[name=hull]').fill('3800');
  await expect(page.locator('#scale .hull .over')).toHaveCount(0);
});

test('Wikipedia: datos de la zona y, al aparecer, de la especie, también sin conexión', async ({ page }) => {
  await board(page);
  await expect(page.locator('#wiki button span')).toHaveText('Superficie');
  await expect(page.locator('#wiki .body')).toContainText('Magallanes');
  await page.evaluate(() => { window.__app.sub.dynamics.position.y = -7300; window.__app.sub.dynamics.position.z = 1650; });
  await expect(page.locator('#wiki button span')).toHaveText('Zona hadal', { timeout: 15_000 });
  await page.evaluate(() => { const a = window.__app; a.intro.show(a.fauna.byId.swirei.species); });
  await expect(page.locator('#wiki button span')).toHaveText('Pez caracol de las Marianas');
  await expect(page.locator('#wiki .differs')).toContainText('28,8 cm');
  await expect(page.locator('#wiki .credit a').first()).toHaveAttribute('href', 'https://es.wikipedia.org/wiki/Pseudoliparis_swirei');
  await page.keyboard.press('j');
  await expect(page.locator('#wiki')).toBeHidden();
});

test('Wikipedia en directo: usa la respuesta de la API sin interpretar HTML', async ({ page }) => {
  let asked = 0;
  await page.route('**/es.wikipedia.org/w/api.php**', (r) => { asked++; r.fulfill({ headers: { 'access-control-allow-origin': '*' }, json: { query: { pages: [{ title: 'Océano Pacífico', extract: 'Texto en directo <img src=x onerror=alert(1)> de prueba.', pageimage: 'Mapa.png', thumbnail: { source: 'https://thumb.wikimedia.org/mapa.png' }, revisions: [{ timestamp: '2026-12-01T10:00:00Z' }] }] } } }); });
  await page.route('https://thumb.wikimedia.org/**', (r) => r.fulfill({ contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" width="8" height="6"/>' }));
  await board(page);
  await expect(page.locator('#wiki .body')).toContainText('Texto en directo <img');
  await expect(page.locator('#wiki .credit')).toContainText('diciembre de 2026');
  await expect.poll(() => page.locator('#wiki .body img').evaluateAll((l) => l.map((i) => i.naturalWidth))).toEqual([8]); // solo la miniatura: el <img> del texto no se interpreta
  expect(asked).toBe(1);
});

test('la medición de rendimiento recorre las cuatro escenas, también el fondo', async ({ page }) => {
  await board(page);
  await page.evaluate(() => { window.__app.perf.setVisible(true); });
  await page.click('[data-perf=run]');
  await expect(page.locator('.perf-out tbody tr')).toHaveCount(4, { timeout: 90_000 });
  expect(await page.evaluate(() => window.__app.finished)).toBe(false);
});

test('al tomar una muestra se mueve el brazo y vuelve a su sitio', async ({ page }) => {
  await board(page);
  const elbow = () => page.evaluate(() => window.__app.sub.model.arms[0].fore.rotation.x);
  const rest = await elbow();
  await page.evaluate(() => { window.__app.sub.dynamics.position.y = -40; });
  await page.waitForFunction(() => window.__app.sub.depth > 30);
  await page.keyboard.press('r');
  await expect.poll(elbow, { timeout: 20_000 }).toBeGreaterThan(rest + 1);
  await expect.poll(elbow, { timeout: 40_000 }).toBeCloseTo(rest, 3);
});
