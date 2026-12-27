import { wallStress } from '../src/physics/hull.js';
import { WIKI, wikiUrl } from '../src/scientific-data/wikipedia.js';
import { MILESTONES, crossed } from '../src/scientific-data/milestones.js';
import { buildQuiz } from '../src/interactions/quiz.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { TOUR } from '../src/navigation/tourScript.js';
import { SPECIES, spawnRange } from '../src/scientific-data/species.js';
import { POIS } from '../src/scientific-data/pois.js';
import { SOURCES } from '../src/scientific-data/sources.js';
import { PROVENANCE } from '../src/scientific-data/provenance.js';
import { ZONES, zoneAt, MAX_DEPTH } from '../src/scientific-data/zones.js';
import { seafloorDepth } from '../src/physics/bathymetry.js';

test('cada especie tiene ficha completa y fuentes existentes', () => {
  assert.equal(new Set(SPECIES.map((s) => s.id)).size, SPECIES.length);
  for (const s of SPECIES) {
    for (const k of ['scientific', 'common', 'group', 'rangeNote', 'size', 'ident', 'art']) assert.ok(s[k], `${s.id}.${k}`);
    assert.ok(s.traits.length >= 3 && s.sources.length >= 1);
    s.sources.forEach((id) => assert.ok(SOURCES[id], id));
  }
});
test('ningún animal aparece fuera de su rango documentado', () => {
  for (const s of SPECIES) {
    const [a, b] = spawnRange(s);
    assert.ok(a >= s.range[0] && b <= s.range[1] && a < b && b <= MAX_DEPTH, s.id);
  }
});
test('los ocho grupos pedidos están presentes', () => assert.ok(SPECIES.filter((s) => s.required).length >= 8));
test('las zonas cubren 0-10 935 m sin huecos', () => {
  for (let i = 1; i < ZONES.length; i++) assert.equal(ZONES[i].from, ZONES[i - 1].to);
  assert.equal(zoneAt(0).phase, 1); assert.equal(zoneAt(500).phase, 3); assert.equal(zoneAt(7000).phase, 6); assert.equal(zoneAt(MAX_DEPTH).phase, 7);
});
test('puntos de interés: procedencia, fuentes y agua por encima del fondo', () => {
  for (const p of POIS) {
    assert.ok(PROVENANCE[p.prov], p.id);
    (p.sources ?? []).forEach((id) => assert.ok(SOURCES[id], id));
    if (!p.ground) assert.ok(seafloorDepth(p.x, p.z) > p.depth + 20, p.id);
  }
  const at = (id) => { const p = POIS.find((q) => q.id === id); return seafloorDepth(p.x, p.z); };
  assert.ok(Math.abs(at('fishlimit') - 8336) < 90, `límite de peces a ${at('fishlimit')}`);
});
test('cada parada y cada especie tienen su locución en las dos voces, y ninguna sobra', () => {
  const expected = [...TOUR.map((_, i) => `tour-${i + 1}.mp3`), ...SPECIES.map((s) => `especie-${s.id}.mp3`)].sort();
  for (const voice of ['capitan', 'dora']) assert.deepEqual(readdirSync(new URL(`../src/assets/voice/${voice}`, import.meta.url)).sort(), expected);
});
test('las presentaciones son breves', () => {
  for (const s of SPECIES) { const n = s.intro.split(' ').length; assert.ok(n >= 12 && n <= 34, `${s.id}: ${n}`); }
});
test('las referencias de profundidad van en orden, con fuente y sin repetirse al cruzarlas', () => {
  MILESTONES.forEach((m, i) => { assert.ok(SOURCES[m.source], m.name); assert.ok(m.depth < MAX_DEPTH); if (i) assert.ok(m.depth > MILESTONES[i - 1].depth); });
  assert.deepEqual(crossed(300, 600).map((m) => m.depth), [332, 564]);
  assert.equal(crossed(600, 300).length, 0);
});
test('de noche el pez linterna sube a la capa documentada', () => {
  const lantern = SPECIES.find((s) => s.id === 'ceratoscopelus');
  assert.deepEqual(spawnRange(lantern, true), [20, 200]);
  assert.ok(lantern.rangeNote.includes('20-200 m'));
});
test('el cuestionario tiene diez preguntas con una sola respuesta correcta', () => {
  for (let n = 0; n < 300; n++) {
    const quiz = buildQuiz();
    assert.equal(quiz.length, 10);
    for (const x of quiz) { assert.equal(x.options.length, 4, x.q); assert.equal(new Set(x.options).size, 4, x.q); assert.ok(x.options.includes(x.ok)); }
  }
});
test('cada especie y cada zona tiene su artículo de Wikipedia, con fecha y datos breves', () => {
  assert.deepEqual(Object.keys(WIKI).sort(), [...SPECIES, ...ZONES].map((x) => x.id).sort());
  for (const [id, w] of Object.entries(WIKI)) {
    assert.match(wikiUrl(w), /^https:\/\/(es|en)\.wikipedia\.org\/wiki\/\S+$/);
    assert.ok(w.seen && w.facts.length >= 2, id);
    w.facts.forEach((f) => assert.ok(f.split(' ').length <= 16, f));
  }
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
