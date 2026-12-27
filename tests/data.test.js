import test from 'node:test';
import assert from 'node:assert/strict';
import { setExpedition, spawnRange, crossed, zoneAt } from '../src/expeditions/active.js';
import marianas from '../src/expeditions/marianas/index.js';
import { buildQuiz } from '../src/interactions/quiz.js';
import { seafloorDepth } from '../src/physics/bathymetry.js';
import { wallStress } from '../src/physics/hull.js';

/** Lo propio de las Marianas. Lo que debe cumplir cualquier expedición está en expeditions.test.js. */
const { species: SPECIES, pois: POIS, maxDepth: MAX_DEPTH } = marianas;
setExpedition(marianas);

test('los ocho grupos pedidos están presentes', () => assert.ok(SPECIES.filter((s) => s.required).length >= 8));
test('las zonas se reconocen por profundidad', () => {
  assert.equal(zoneAt(0).phase, 1); assert.equal(zoneAt(500).phase, 3); assert.equal(zoneAt(7000).phase, 6); assert.equal(zoneAt(MAX_DEPTH).phase, 7);
});
test('el límite de los peces está a su profundidad', () => {
  const p = POIS.find((q) => q.id === 'fishlimit');
  assert.ok(Math.abs(seafloorDepth(p.x, p.z) - 8336) < 90);
});
test('las referencias no se repiten al cruzarlas', () => {
  assert.deepEqual(crossed(300, 600).map((m) => m.depth), [332, 564]);
  assert.equal(crossed(600, 300).length, 0);
});
test('de noche el pez linterna sube a la capa documentada', () => {
  const lantern = SPECIES.find((s) => s.id === 'ceratoscopelus');
  assert.deepEqual(spawnRange(lantern, true), [20, 200]);
  assert.ok(lantern.rangeNote.includes('20-200 m'));
});
test('casco: el cilindro soporta el doble que la esfera, y solo la esfera de titanio aguanta el fondo', () => {
  const { pressure, sphere, cylinder } = wallStress(MAX_DEPTH);
  assert.ok(pressure > 110 && pressure < 116, String(pressure));
  assert.ok(Math.abs(cylinder / sphere - 2) < 1e-9);
  assert.ok(sphere < 800 && cylinder > 800);
  assert.equal(Math.round(wallStress(0).sphere), 0);
});
test('el accidente del Titan no se usa como pregunta', () => {
  for (let i = 0; i < 200; i++) assert.ok(!JSON.stringify(buildQuiz()).includes('Titan,'));
});
