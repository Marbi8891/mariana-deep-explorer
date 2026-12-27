import test from 'node:test';
import assert from 'node:assert/strict';
import { TimeKeeper, WARPS } from '../src/navigation/TimeKeeper.js';
import { setExpedition } from '../src/expeditions/active.js';
import marianas from '../src/expeditions/marianas/index.js';
import { DiveRecorder } from '../src/interactions/DiveRecorder.js';

setExpedition(marianas);
const water = { position: { x: 0, y: -1000, z: 3200 }, velocity: { x: 0, y: -2.5, z: 0 }, altitude: 4500 };
const settle = (time, dynamics, meeting) => { let r; for (let i = 0; i < 600; i++) r = time.update(1 / 30, dynamics, -1, meeting); return r; };

test('el tiempo corre al ritmo elegido y frena ante el fondo y ante especies nuevas', () => {
  const time = new TimeKeeper();
  time.index = WARPS.length - 1;
  settle(time, water);
  assert.equal(time.warp, 60);
  assert.equal(settle(time, water, 'swirei').note, 'especie sin identificar');
  assert.equal(time.warp, 1);
  assert.equal(settle(time, { ...water, altitude: 20 }).note, 'fondo cercano');
  assert.equal(time.warp, 5);
});
test('el registro anuncia cada referencia una vez, no salta con los traslados y limita el perfil', () => {
  const log = { deepest: 0, dive: null, save() {} };
  const seen = [];
  const rec = new DiveRecorder(log, (m) => seen.push(m.depth));
  const snapshot = () => ({ depth: 400 });
  rec.update(1, { depth: 300, expeditionTime: 10 }, snapshot);
  rec.update(1, { depth: 400, expeditionTime: 20 }, snapshot);
  rec.update(1, { depth: 401, expeditionTime: 21 }, snapshot);
  assert.deepEqual(seen, [332]);
  rec.moveTo(5000);
  rec.update(1, { depth: 5001, expeditionTime: 30 }, snapshot);
  assert.deepEqual(seen, [332]);
  for (let i = 0; i < 3000; i++) rec.update(0.01, { depth: (i % 2) * 100, expeditionTime: 40 + i }, null);
  assert.ok(rec.track.length <= 701);
  assert.equal(log.deepest, 5001);
});
test('el documental no guarda la inmersión; la exploración sí', () => {
  const log = { deepest: 0, dive: null, save() {} };
  const rec = new DiveRecorder(log, () => {});
  rec.update(9, { depth: 500, expeditionTime: 100 }, null);
  assert.equal(log.dive, null);
  rec.update(9, { depth: 500, expeditionTime: 100 }, () => ({ depth: 500 }));
  assert.equal(log.dive.depth, 500);
});
