import test from 'node:test';
import assert from 'node:assert/strict';
import { samplesToCsv } from '../src/interactions/csv.js';
import { computeChunk, borderRing, SIZE } from '../src/ocean/terrain.js';
import { ground } from '../src/expeditions/marianas/relief.js';
import { FrameStats } from '../src/core/FrameStats.js';

test('CSV: coma decimal, separador y escapado', () => {
  const csv = samplesToCsv([{ what: 'Roca; "basalto"', depth: 6099, atm: 616, temp: 1.6163, lat: 11.0551, lon: 142.59, time: 5312.7 }]);
  assert.equal(csv.split('\r\n')[1], '"Roca; ""basalto""";6099;616;1,62;11,05510;142,59000;5313');
});
test('CSV: las muestras guardadas por versiones anteriores, sin coordenadas, no rompen la exportación', () => {
  assert.equal(samplesToCsv([{ what: 'Agua', depth: 300, atm: 31, temp: 13.5, time: 60 }]).split('\r\n')[1], 'Agua;300;31;13,50;;;60');
});
test('bloque de relieve: alturas exactas y normales unitarias', () => {
  const n = 14;
  const c = computeChunk(3, 40, n, ground);
  assert.equal(c.position.length / 3, (n + 1) ** 2 + borderRing(n).length);
  for (const k of [0, n, (n + 1) * n]) {
    const [x, y, z] = c.position.slice(k * 3, k * 3 + 3);
    assert.ok(Math.abs(y + c.y0 + ground(3 * SIZE + x, 40 * SIZE + z)) < 0.01);
    assert.ok(Math.abs(Math.hypot(...c.normal.slice(k * 3, k * 3 + 3)) - 1) < 1e-5);
  }
});
test('estadísticas de fotograma', () => {
  const s = new FrameStats(4);
  for (const ms of [100, 10, 10, 20, 20]) s.push(ms, 2); // el primero ya no cuenta
  const r = s.summary();
  assert.equal(r.max, 20); assert.ok(Math.abs(r.fps - 1000 / 15) < 0.01);
});
