import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { EXPEDITIONS, fromUrl, linkTo } from '../src/expeditions/index.js';
import { RELIEFS } from '../src/expeditions/reliefs.js';
import { setExpedition, spawnRange } from '../src/expeditions/active.js';
import { PROVENANCE } from '../src/scientific-data/provenance.js';
import { seafloorDepth } from '../src/physics/bathymetry.js';
import { SubDynamics, HULL_CLEARANCE } from '../src/physics/SubDynamics.js';
import { Autopilot } from '../src/navigation/Autopilot.js';
import { buildQuiz } from '../src/interactions/quiz.js';

test('la dirección elige la expedición y, si no existe, abre la primera', () => {
  assert.equal(fromUrl('').id, 'marianas');
  assert.equal(fromUrl('?expedicion=atlantida').id, 'marianas');
  for (const { id } of EXPEDITIONS) assert.equal(fromUrl(linkTo(id, '?debug')).id, id);
  assert.match(linkTo(EXPEDITIONS.at(-1).id, '?debug'), /debug/);
});

const places = await Promise.all(EXPEDITIONS.map(async (e) => ({ entry: e, p: (await e.load()).default })));
test('cada expedición guarda su progreso aparte', () => assert.equal(new Set(places.map(({ p }) => p.storage)).size, places.length));

for (const { entry, p } of places) {
  const check = (name, fn) => test(`${entry.id}: ${name}`, () => { setExpedition(p); fn(); });
  const cited = (ids = []) => ids.forEach((id) => assert.ok(p.sources[id], `fuente ${id}`));

  check('identificador, relieve del worker y meta coinciden', () => {
    assert.equal(p.id, entry.id);
    assert.equal(RELIEFS[p.id].ground, p.relief.ground);
    assert.ok(p.zones.some((z) => z.id === p.goal.zone) && p.pois.some((q) => q.id === p.goal.poi));
    cited(p.goal.sources); cited(p.scale.sources);
  });
  check('cada especie tiene ficha completa y fuentes existentes', () => {
    assert.equal(new Set(p.species.map((s) => s.id)).size, p.species.length);
    for (const s of p.species) {
      for (const k of ['scientific', 'common', 'group', 'rangeNote', 'size', 'ident', 'art']) assert.ok(s[k], `${s.id}.${k}`);
      assert.ok(s.traits.length >= 3 && s.sources.length >= 1);
      cited(s.sources);
      const words = s.intro.split(' ').length;
      assert.ok(words >= 12 && words <= 34, `${s.id}: presentación de ${words} palabras`);
    }
  });
  check('ningún animal aparece fuera de su rango documentado, de día ni de noche', () => {
    for (const s of p.species) for (const night of [false, true]) {
      const [a, b] = spawnRange(s, night);
      // El rango documentado puede seguir más abajo que el fondo del lugar
      const migrates = night && s.night;
      assert.ok(a < b && a < p.maxDepth && (migrates || (a >= s.range[0] && b <= s.range[1])), s.id);
    }
  });
  check('las zonas van de 0 al fondo sin huecos', () => {
    assert.equal(p.zones[0].from, 0);
    p.zones.forEach((z, i) => { assert.equal(z.phase, i + 1); if (i) assert.equal(z.from, p.zones[i - 1].to); });
    assert.ok(p.zones.at(-1).to >= p.maxDepth);
  });
  check('puntos de interés: procedencia, fuentes y agua por encima del fondo', () => {
    for (const q of p.pois) {
      assert.ok(PROVENANCE[q.prov], q.id);
      cited(q.sources);
      if (!q.ground) assert.ok(seafloorDepth(q.x, q.z) > q.depth + 20, `${q.id}: fondo a ${seafloorDepth(q.x, q.z)}`);
      const { bounds: b } = p.relief;
      assert.ok(q.x > b.minX && q.x < b.maxX && q.z > b.minZ && q.z < b.maxZ, q.id);
    }
  });
  check('cada parada y cada especie tienen su locución en las dos voces, y ninguna sobra', () => {
    const expected = [...p.tour.map((_, i) => `tour-${i + 1}.mp3`), ...p.species.map((s) => `especie-${s.id}.mp3`)].sort();
    for (const voice of ['capitan', 'dora']) assert.deepEqual(readdirSync(new URL(`../src/assets/voice/${p.id}/${voice}`, import.meta.url)).sort(), expected);
  });
  check('en el documental cada animal se encuentra dentro de su rango', () => {
    for (const s of p.tour.filter((x) => x.meet)) {
      const depth = s.depth ?? seafloorDepth(s.x, s.z) - s.alt;
      const [a, b] = p.species.find((x) => x.id === s.meet).range;
      assert.ok(depth >= a - 12 && depth <= b + 5, `${s.title}: ${depth}`);
    }
  });
  check('las referencias de profundidad van en orden y con fuente', () => p.milestones.forEach((m, i) => { cited([m.source]); assert.ok(m.depth < p.maxDepth); if (i) assert.ok(m.depth > p.milestones[i - 1].depth); }));
  check('el cuestionario tiene diez preguntas con una sola respuesta correcta', () => {
    for (let n = 0; n < 300; n++) {
      const quiz = buildQuiz();
      assert.equal(quiz.length, 10);
      for (const x of quiz) { assert.equal(x.options.length, 4, x.q); assert.equal(new Set(x.options).size, 4, x.q); assert.ok(x.options.includes(x.ok)); }
    }
  });
  check('cada especie y cada zona tiene su artículo de Wikipedia, con fecha y datos breves', () => {
    assert.deepEqual(Object.keys(p.wiki).sort(), [...p.species, ...p.zones].map((x) => x.id).sort());
    for (const [id, w] of Object.entries(p.wiki)) {
      assert.ok(['es', 'en'].includes(w.lang) && w.title && !Number.isNaN(Date.parse(w.seen)) && w.facts.length >= 2, id);
      w.facts.forEach((f) => assert.ok(f.split(' ').length <= 16, f));
    }
  });
  check('el relieve es finito, no pasa de la profundidad máxima y deja flotar en la salida', () => {
    const { bounds: b, start } = p.relief;
    for (let x = b.minX; x <= b.maxX; x += 37) for (let z = b.minZ; z <= b.maxZ; z += 31) { const d = seafloorDepth(x, z); assert.ok(Number.isFinite(d) && d > 3 && d <= p.maxDepth + 1e-6, `${x},${z}: ${d}`); }
    assert.ok(seafloorDepth(start.x, start.z) > 30);
  });
  check('el piloto automático llega solo de la superficie a la meta', () => {
    const goal = p.pois.find((q) => q.id === p.goal.poi);
    const to = { x: goal.x, y: -seafloorDepth(goal.x, goal.z) + HULL_CLEARANCE, z: goal.z };
    const dynamics = new SubDynamics(p.relief.start.x, p.relief.start.z);
    const sub = { dynamics, yaw: p.relief.start.yaw };
    const app = { sub, warp: 20, cameraRig: { yaw: sub.yaw, pitch: 0 } };
    const pilot = new Autopilot(app);
    pilot.start({ name: goal.name, position: to });
    let arrived = false;
    for (let i = 0; i < 30 * 900 && !arrived; i++) {
      const axes = { forward: 0, right: 0, up: 0 };
      arrived = pilot.steer(1 / 30, axes, false);
      sub.yaw = app.cameraRig.yaw;
      const f = { x: -Math.sin(sub.yaw), y: 0, z: -Math.cos(sub.yaw) };
      dynamics.step(1 / 30, app.warp, axes, { f, r: { x: Math.cos(sub.yaw), z: -Math.sin(sub.yaw) } });
    }
    assert.ok(arrived, `se queda a ${Math.round(dynamics.depth)} m`);
    assert.ok(dynamics.depth > p.goal.depth);
  });
}
