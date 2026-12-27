/** Perfiles gráficos. `auto` parte de una estimación del equipo; Engine ajusta después la resolución en marcha. */
export const QUALITY = {
  high: { label: 'Alta', maxPixelRatio: 1.75, bloom: true, shadows: true, snow: 2600, terrainRadius: 210, scatterRadius: 46, shafts: 22, surfaceSegments: 150, msaa: 4, faunaHiDistance: 26 },
  medium: { label: 'Media', maxPixelRatio: 1.25, bloom: true, shadows: false, snow: 1400, terrainRadius: 160, scatterRadius: 34, shafts: 14, surfaceSegments: 100, msaa: 2, faunaHiDistance: 16 },
  low: { label: 'Reducida', maxPixelRatio: 0.85, bloom: false, shadows: false, snow: 600, terrainRadius: 110, scatterRadius: 22, shafts: 7, surfaceSegments: 60, msaa: 0, faunaHiDistance: 8, simpleTerrain: true },
};

export function gpuName(renderer) {
  const gl = renderer.getContext();
  const ext = gl.getExtension('WEBGL_debug_renderer_info');
  return String(ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER));
}

export function detectQuality(renderer) {
  const gpu = gpuName(renderer);
  if (/swiftshader|llvmpipe|software|basic render/i.test(gpu)) return 'low';
  if (matchMedia('(pointer: coarse)').matches) return (navigator.hardwareConcurrency ?? 4) >= 8 ? 'medium' : 'low';
  return /nvidia|geforce|rtx|radeon (rx|pro)|apple m\d|arc/i.test(gpu) ? 'high' : 'medium';
}
