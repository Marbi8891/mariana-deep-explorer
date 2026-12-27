import { BufferGeometry, Float32BufferAttribute, Color, Shape, ShapeGeometry, SphereGeometry, CatmullRomCurve3, Vector3 } from 'three';

/**
 * Utilidades de modelado procedural. Todas las piezas comparten atributos (color, aFlex, aGlow, aFin) para poder fundirse en
 * una sola geometría por criatura: aFlex dice cuánto se deforma cada vértice al nadar y aGlow cuánto brilla.
 */
const tmp = new Color();
export function paint(g, color, flex = 0, glow = 0) {
  const n = g.attributes.position.count;
  const c = new Float32Array(n * 3);
  const f = new Float32Array(n);
  const e = new Float32Array(n);
  const p = g.attributes.position;
  for (let i = 0; i < n; i++) {
    const x = p.getX(i);
    const y = p.getY(i);
    const z = p.getZ(i);
    tmp.set(typeof color === 'function' ? color(x, y, z) : color);
    c[i * 3] = tmp.r; c[i * 3 + 1] = tmp.g; c[i * 3 + 2] = tmp.b;
    f[i] = typeof flex === 'function' ? flex(x, y, z) : flex;
    e[i] = glow;
  }
  g.setAttribute('color', new Float32BufferAttribute(c, 3));
  g.setAttribute('aFlex', new Float32BufferAttribute(f, 1));
  g.setAttribute('aGlow', new Float32BufferAttribute(e, 1));
  g.setAttribute('aFin', new Float32BufferAttribute(new Float32Array(n).fill(g.userData.fin ? 1 : 0), 1));
  g.deleteAttribute('uv');
  return g.index ? g.toNonIndexed() : g;
}

/** Sección interpolada con Catmull-Rom en el parámetro t (0..1). */
export function sectionAt(sections, t) {
  const f = t * (sections.length - 1);
  const i = Math.min(sections.length - 2, Math.floor(f));
  const u = f - i;
  return sections[0].map((_, k) => {
    const p = (n) => sections[Math.max(0, Math.min(sections.length - 1, n))][k] ?? 2;
    const [a, b, c, d] = [p(i - 1), p(i), p(i + 1), p(i + 2)];
    return 0.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u * u * u);
  });
}

/**
 * Cuerpo a lo largo de Z a partir de secciones [z, y centro, semialto, semiancho, exponente].
 * Las secciones se interpolan con Catmull-Rom, así bastan pocas para una silueta suave.
 */
export function loft(sections, rings, radial, cap = true) {
  const at = (t) => sectionAt(sections, t);
  const pos = [];
  const idx = [];
  const w = radial + 1;
  for (let i = 0; i <= rings; i++) {
    const [z, y, h, b, e = 2] = at(i / rings);
    for (let j = 0; j <= radial; j++) {
      const a = (j / radial) * Math.PI * 2;
      const c = Math.cos(a);
      const s = Math.sin(a);
      const q = 2 / e;
      pos.push(Math.sign(c) * Math.abs(c) ** q * Math.max(0.0004, b), y + Math.sign(s) * Math.abs(s) ** q * Math.max(0.0004, h), z);
    }
  }
  const flip = sections[0][0] > sections.at(-1)[0];
  for (let i = 0; i < rings; i++) for (let j = 0; j < radial; j++) {
    const a = i * w + j;
    const q = [a, a + 1, a + w, a + 1, a + w + 1, a + w];
    if (flip) q.reverse();
    idx.push(...q);
  }
  if (cap) for (const [row, inv] of [[0, false], [rings, true]]) {
    const [z, y] = at(row / rings);
    const c = pos.length / 3;
    pos.push(0, y, z);
    for (let j = 0; j < radial; j++) { const a = row * w + j; idx.push(...(inv !== flip ? [c, a, a + 1] : [c, a + 1, a])); }
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  // Une las normales de la costura
  const n = g.attributes.normal;
  for (let i = 0; i <= rings; i++) {
    const a = i * w;
    const b = a + radial;
    const v = new Vector3(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)).normalize();
    n.setXYZ(a, v.x, v.y, v.z); n.setXYZ(b, v.x, v.y, v.z);
  }
  return g;
}

/** Aleta plana en el plano YZ a partir de su contorno [[z, y], ...]. */
export function fin(outline, segments = 6) {
  const s = new Shape();
  s.moveTo(outline[0][0], outline[0][1]);
  if (outline.length > 2) s.splineThru(outline.slice(1).map(([z, y]) => ({ x: z, y })).map((p) => new Vector3(p.x, p.y, 0)));
  else outline.slice(1).forEach(([z, y]) => s.lineTo(z, y));
  const g = new ShapeGeometry(s, segments);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setXYZ(i, 0, p.getY(i), p.getX(i));
  g.computeVertexNormals();
  g.userData.fin = true; // el material le dibuja radios
  return g;
}

/** Tubo que se afina: brazos, tentáculos, antenas. */
export function tentacle(points, r0, r1, rings, radial, bulb = 0) {
  const curve = new CatmullRomCurve3(points.map((p) => new Vector3(...p)));
  const frames = curve.computeFrenetFrames(rings, false);
  const pos = [];
  const idx = [];
  const P = new Vector3();
  for (let i = 0; i <= rings; i++) {
    const t = i / rings;
    curve.getPointAt(t, P);
    const r = (r0 + (r1 - r0) * t ** 0.7) * (1 + bulb * Math.exp(-(((t - 0.93) / 0.05) ** 2)));
    for (let j = 0; j <= radial; j++) {
      const a = (j / radial) * Math.PI * 2;
      const c = Math.cos(a) * r;
      const s = Math.sin(a) * r;
      const N = frames.normals[i];
      const B = frames.binormals[i];
      pos.push(P.x + N.x * c + B.x * s, P.y + N.y * c + B.y * s, P.z + N.z * c + B.z * s);
    }
  }
  const w = radial + 1;
  for (let i = 0; i < rings; i++) for (let j = 0; j < radial; j++) { const a = i * w + j; idx.push(a, a + 1, a + w, a + 1, a + w + 1, a + w); }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

export function ball(x, y, z, r, detail = 8, sy = 1, sz = 1) {
  const g = new SphereGeometry(r, detail, Math.max(4, detail >> 1));
  g.scale(1, sy, sz);
  g.translate(x, y, z);
  return g;
}
