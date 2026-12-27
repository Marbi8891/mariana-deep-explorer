import test from 'node:test';
import assert from 'node:assert/strict';
import { depthFromPressure, pressureAtDepth, absoluteAtm, ruleOfThumbAtm, temperatureAt, soundSpeed, densityAt, lightFraction } from '../src/physics/seawater.js';
import { setExpedition } from '../src/expeditions/active.js';
import marianas from '../src/expeditions/marianas/index.js';
import { seafloorDepth, toGeographic } from '../src/physics/bathymetry.js';
import { SubDynamics, LIMITS, HULL_CLEARANCE } from '../src/physics/SubDynamics.js';

setExpedition(marianas);
const { maxDepth: MAX_DEPTH, relief: { start: START, bounds: BOUNDS } } = marianas;

const near = (a, b, tol) => assert.ok(Math.abs(a - b) <= tol, `${a} ≉ ${b} (±${tol})`);

test('UNESCO 1983: valor de control 10 000 dbar a 30° → 9712,653 m', () => near(depthFromPressure(10000, 30), 9712.653, 0.01));
test('la inversión presión ↔ profundidad es coherente', () => { for (const d of [5, 200, 4000, 10935]) near(depthFromPressure(pressureAtDepth(d)), d, 1e-3); });
test('la regla de 1 atm/10 m se queda corta en el fondo pero por menos del 5 %', () => {
  const r = ruleOfThumbAtm(MAX_DEPTH) / absoluteAtm(MAX_DEPTH);
  assert.ok(r > 0.95 && r < 1, String(r));
});
test('temperatura: mínimo hacia 4 400 m y ascenso adiabático después', () => {
  near(temperatureAt(4400), 1.46, 0.03); near(temperatureAt(8727), 2.042, 0.01);
  assert.ok(temperatureAt(10935) > temperatureAt(6000) && temperatureAt(0) > 28);
});
test('velocidad del sonido: concuerda con el control de Mackenzie (1550,744 m/s) a ±0,5', () => near(soundSpeed(1000, 25, 35, 45), 1550.744, 0.5));
test('densidad plausible', () => { near(densityAt(5), 1028, 2); near(densityAt(10900), 1072, 4); });
test('luz: ~1 % hacia 185 m', () => near(lightFraction(184), 0.01, 0.0005));

test('relieve: ningún punto supera la profundidad máxima medida y el centro la alcanza', () => {
  let max = 0;
  for (let x = BOUNDS.minX; x <= BOUNDS.maxX; x += 37) for (let z = BOUNDS.minZ; z <= BOUNDS.maxZ; z += 31) {
    const d = seafloorDepth(x, z);
    assert.ok(Number.isFinite(d) && d > 2000 && d <= MAX_DEPTH, `${x},${z}: ${d}`);
    max = Math.max(max, d);
  }
  near(seafloorDepth(0, 0), MAX_DEPTH, 0.01);
  near(seafloorDepth(START.x, START.z), 5570, 60);
});
test('coordenadas del centro', () => { const g = toGeographic(0, 0); near(g.lat, 11.369, 1e-6); near(g.lon, 142.587, 1e-6); });

const basis = { f: { x: 0, y: 0, z: -1 }, r: { x: 1, z: 0 } };
test('dinámica: no supera los límites y es estable a ×60 con fotogramas largos', () => {
  const s = new SubDynamics(0, 3200);
  for (let i = 0; i < 400; i++) { s.step(0.1, 60, { forward: 0, right: 0, up: -1 }, basis); assert.ok(s.speed <= LIMITS.vertical + 1e-9); }
  near(s.position.y, -seafloorDepth(0, 3200) + HULL_CLEARANCE, 0.01);
});
test('dinámica: el resultado no depende de la tasa de fotogramas', () => {
  const run = (hz) => { const s = new SubDynamics(0, 3200); for (let i = 0; i < hz * 10; i++) s.step(1 / hz, 5, { forward: 1, right: 0, up: -1 }, basis); return s.position.y; };
  near(run(20), run(120), 0.01);
});
test('nunca atraviesa el fondo desplazándose en horizontal', () => {
  const s = new SubDynamics(0, 2600); s.position.y = -6500;
  for (let i = 0; i < 3000; i++) { s.step(1 / 30, 20, { forward: -1, right: 0.3, up: -0.2 }, basis); assert.ok(s.altitude >= HULL_CLEARANCE - 1e-6); }
});
