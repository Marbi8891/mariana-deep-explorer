import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Box3, Vector3 } from 'three';
import { CRAFTS, DIVERS, RECORDS } from '../src/museum/crafts.js';
import { buildCraft, person } from '../src/museum/build.js';

const measure = (o) => { const s = new Box3().setFromObject(o).getSize(new Vector3()); return [s.z, s.x, s.y]; };

test('cada maqueta histórica tiene las medidas que declara su ficha', () => {
  for (const c of [...CRAFTS, ...DIVERS].filter((x) => x.size)) {
    const real = measure(buildCraft(c.id));
    c.size.forEach((v, i) => assert.ok(Math.abs(real[i] - v) / v < 0.06, `${c.id} ${['largo', 'ancho', 'alto'][i]}: ${real[i].toFixed(2)} m y la ficha dice ${v}`));
  }
});
test('la figura de escala mide 1,75 m', () => assert.ok(Math.abs(measure(person())[2] - 1.75) < 0.03));
test('toda nave real cita una fuente y las modernas no llevan maqueta', () => {
  for (const c of [...CRAFTS, ...DIVERS]) if (c.size) assert.ok(c.sources.length && c.sources.every(([t, u]) => t && u.startsWith('https://')), c.id);
  for (const r of RECORDS) { assert.ok(r.source[1].startsWith('https://')); assert.ok(!CRAFTS.some((c) => c.name === r.name)); }
});
