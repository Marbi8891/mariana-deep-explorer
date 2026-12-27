import { Group, Mesh, OctahedronGeometry, MeshBasicMaterial, TorusGeometry, Vector3 } from 'three';
import { place } from '../expeditions/active.js';
import { seafloorDepth } from '../physics/bathymetry.js';

export const POI_REACH = 26;

/** Balizas de los puntos de interés. Son marcas de la interfaz, no objetos reales del fondo. */
export class Beacons {
  constructor(scene) {
    const core = new OctahedronGeometry(0.34);
    const ring = new TorusGeometry(0.75, 0.018, 6, 48).rotateX(Math.PI / 2);
    this.list = place.pois.map((poi) => {
      const depth = poi.ground ? seafloorDepth(poi.x, poi.z) : poi.depth;
      const position = new Vector3(poi.x, -depth + (poi.ground ? 2.6 : 0), poi.z);
      const group = new Group();
      const material = new MeshBasicMaterial({ color: 0x4fdcf2 });
      group.add(new Mesh(core, material), new Mesh(ring, material));
      group.position.copy(position);
      group.visible = false;
      scene.add(group);
      return { poi, position, depth, group, material };
    });
  }
  get(id) { return this.list.find((b) => b.poi.id === id); }
  update(time, origin, visited) {
    this.nearest = null;
    let best = POI_REACH;
    for (const b of this.list) {
      b.distance = b.position.distanceTo(origin);
      b.group.visible = b.distance < 240;
      if (!b.group.visible) continue;
      b.group.children[0].rotation.y = time * 0.8;
      b.group.children[1].scale.setScalar(1 + 0.18 * Math.sin(time * 2));
      b.material.color.setHex(visited[b.poi.id] ? 0x2f6f7e : 0x4fdcf2);
      if (b.distance < best) { best = b.distance; this.nearest = b; }
    }
  }
}
