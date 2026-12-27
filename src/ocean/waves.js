/** Oleaje: suma de ondas trocoidales. La misma tabla alimenta el shader y el balanceo del barco y el sumergible. */
export const WAVES = [ // [dirección x, dirección z, longitud m, amplitud m, fase]
  [0.86, 0.51, 62, 0.62, 0], [0.42, 0.91, 34, 0.31, 1.3], [-0.31, 0.95, 21, 0.17, 2.1], [0.97, -0.24, 12, 0.09, 4], [-0.71, 0.7, 7.3, 0.05, 0.7],
];
const G = 9.79;
export function waveHeight(x, z, t) {
  let y = 0;
  for (const [dx, dz, len, amp, ph] of WAVES) {
    const k = (2 * Math.PI) / len;
    y += amp * Math.sin((dx * x + dz * z) * k - Math.sqrt(G * k) * t + ph);
  }
  return y;
}
export const WAVES_GLSL = /* glsl */ `
  void waves(vec2 p, float t, out vec3 disp, out vec3 nrm) {
    disp = vec3(0.0); vec2 slope = vec2(0.0);
    ${WAVES.map(([dx, dz, len, amp, ph]) => {
    const k = (2 * Math.PI) / len;
    return `{ vec2 d = vec2(${dx.toFixed(3)}, ${dz.toFixed(3)}); float a = dot(d, p) * ${k.toFixed(5)} - ${Math.sqrt(G * k).toFixed(5)} * t + ${ph.toFixed(2)};
      disp.y += ${amp.toFixed(3)} * sin(a); disp.xz += d * ${(amp * 0.7).toFixed(3)} * cos(a); slope += d * ${(amp * k).toFixed(5)} * cos(a); }`;
  }).join('\n')}
    nrm = normalize(vec3(-slope.x, 1.0, -slope.y));
  }
`;
