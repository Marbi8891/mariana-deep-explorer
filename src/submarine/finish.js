import { Color, MeshBasicMaterial, MeshPhysicalMaterial, MeshStandardMaterial } from 'three';
import { NOISE_GLSL } from '../core/waterShader.js';

/** Compartidos por todos los acabados: reflejos de sol que bailan sobre el casco cerca de la superficie. */
const shared = { uCaustic: { value: 0 }, uSubTime: { value: 0 } };

/** Cada acabado ajusta tinte, rugosidad y altura `h` del microrrelieve según la posición en el modelo. Sin texturas. */
const FINISH = {
  // Pintura sobre fibra de vidrio: juntas entre paneles, chorreones, suciedad en los bajos y roces
  paint: `
    float seam = 0.0;
    seam = max(seam, line(vObj.z + 1.18)); seam = max(seam, line(vObj.z + 0.06)); seam = max(seam, line(vObj.z - 1.12)); seam = max(seam, line(vObj.z - 2.12));
    seam = max(seam, line(vObj.y - 0.36) * step(0.9, abs(vObj.x)));
    seam = max(seam, line(abs(vObj.x) - 0.62) * step(0.75, vObjN.y));
    float grain = n3(vObj * 46.0), blot = n3(vObj * 2.6 + 4.0), fine = n3(vObj * 14.0);
    float run = n3(vec3(vObj.x * 9.0, vObj.y * 0.9, vObj.z * 17.0)) * (1.0 - abs(vObjN.y)) * smoothstep(1.5, -0.2, vObj.y);
    float dirt = smoothstep(0.48, 0.92, blot * 0.62 + fine * 0.38) * 0.4 + smoothstep(0.55, 0.95, run) * 0.5 + smoothstep(0.35, -0.75, vObj.y) * (0.22 + 0.3 * fine);
    tint = mix(tint, tint * vec3(0.5, 0.49, 0.42), clamp(dirt, 0.0, 0.72));
    float scuff = smoothstep(0.8, 0.86, n3(vec3(vObj.x * 5.0, vObj.y * 42.0, vObj.z * 3.0))) * smoothstep(0.5, 0.75, n3(vObj * 3.1 + 9.0));
    tint = mix(tint, vec3(0.33, 0.36, 0.37), scuff * 0.45);
    tint *= 1.0 - 0.8 * seam; rough += 0.22 * dirt + 0.12 * (grain - 0.5) + 0.25 * scuff; h = grain * 0.0012 + blot * 0.006 - seam * 0.012;`,
  // Titanio mecanizado: vetas finas del torno y tono desigual
  metal: `
    float turn = n3(vec3(length(vObj.xy) * 160.0, vObj.z * 9.0, 2.0)), blot = n3(vObj * 4.0);
    tint *= 0.8 + 0.3 * blot; rough += 0.2 * (turn - 0.5) + 0.16 * blot; h = turn * 0.0016;`,
  // Goma y plástico negro con polvo de sedimento encima
  rubber: 'float dust = smoothstep(0.2, 0.95, vObjN.y) * n3(vObj * 9.0); tint = mix(tint, vec3(0.2, 0.19, 0.16), dust * 0.45); rough += 0.2 * dust; h = n3(vObj * 70.0) * 0.0012;',
  // Lastres de acero que se sueltan y se quedan en el fondo: no se protegen del óxido
  rust: 'float a = n3(vObj * 11.0), b = n3(vObj * 38.0); tint = mix(vec3(0.21, 0.075, 0.03), vec3(0.09, 0.075, 0.07), smoothstep(0.35, 0.75, a)) * (0.7 + 0.6 * b); rough = 0.75 + 0.2 * b; h = b * 0.004;',
};

function finish(material, kind) {
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, shared);
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vObj, vObjN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvObj = position; vObjN = normal;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', /* glsl */ `#include <common>
        varying vec3 vObj, vObjN; uniform float uCaustic, uSubTime; ${NOISE_GLSL}
        float n3(vec3 p) { float z = floor(p.z), f = fract(p.z); f = f * f * (3.0 - 2.0 * f); return mix(vnoise(p.xy + z * 17.3), vnoise(p.xy + (z + 1.0) * 17.3), f); }
        float line(float d) { float w = fwidth(d); return (1.0 - smoothstep(0.005, 0.005 + 1.5 * w, abs(d))) * (1.0 - smoothstep(0.02, 0.06, w)); }
        float subRough, subH;`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n{ vec3 tint = diffuseColor.rgb; float rough = roughness, h = 0.0; ${FINISH[kind]} diffuseColor.rgb = tint; subRough = clamp(rough, 0.06, 1.0); subH = h; }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = subRough;')
      .replace('#include <normal_fragment_maps>', /* glsl */ `#include <normal_fragment_maps>
        { vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition); vec3 r1 = cross(sy, normal), r2 = cross(normal, sx); float det = dot(sx, r1);
          normal = normalize(abs(det) * normal - sign(det) * (dFdx(subH) * r1 + dFdy(subH) * r2) * smoothstep(0.012, 0.003, length(fwidth(vObj)))); }`)
      .replace('#include <emissivemap_fragment>', /* glsl */ `#include <emissivemap_fragment>
        if (uCaustic > 0.004) { vec2 q = vObj.xz * 1.7; float a = vnoise(q + uSubTime * 0.45), b = vnoise(q * 1.9 - uSubTime * 0.37 + 7.0);
          float web = pow(1.0 - abs(a + b - 1.0), 14.0); totalEmissiveRadiance += diffuseColor.rgb * vec3(0.55, 0.95, 1.0) * web * uCaustic * max(inverseTransformDirection(normal, viewMatrix).y, 0.0); }`);
  };
  material.customProgramCacheKey = () => `sub-${kind}`;
  return material;
}

export function subMaterials() {
  const std = (o, kind) => finish(new MeshStandardMaterial(o), kind);
  return {
    foam: std({ color: 0xd3d8d8, roughness: 0.4, metalness: 0 }, 'paint'),
    accent: std({ color: 0xd9480a, roughness: 0.42, metalness: 0 }, 'paint'),
    titanium: std({ color: 0x8f979b, roughness: 0.36, metalness: 0.9 }, 'metal'),
    dark: std({ color: 0x15191b, roughness: 0.62, metalness: 0.05 }, 'rubber'),
    steel: std({ color: 0x6b4a35, roughness: 0.8, metalness: 0.35 }, 'rust'),
    zinc: new MeshStandardMaterial({ color: 0xb9bdb6, roughness: 0.7, metalness: 0.4 }),
    brass: new MeshStandardMaterial({ color: 0x9a7a3c, roughness: 0.38, metalness: 0.9 }),
    glass: new MeshPhysicalMaterial({ color: 0x0c1c22, roughness: 0.03, clearcoat: 1, transparent: true, opacity: 0.42, envMapIntensity: 2.2 }),
    acrylic: new MeshPhysicalMaterial({ color: 0xbfd6d8, roughness: 0.12, transparent: true, opacity: 0.38, clearcoat: 0.6 }),
    lens: new MeshBasicMaterial({ color: new Color(1, 1, 1) }),
    beaconRed: new MeshBasicMaterial({ color: 0xff2a1a }),
  };
}

export function updateFinish(time, caustic) { shared.uSubTime.value = time; shared.uCaustic.value = caustic; }
