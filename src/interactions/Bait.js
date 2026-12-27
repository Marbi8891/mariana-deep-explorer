import { BoxGeometry, EdgesGeometry, Group, LineBasicMaterial, LineSegments, Mesh, MeshStandardMaterial, SphereGeometry, Vector3 } from 'three';

const LASTS = 45; // s
const v = new Vector3();

/** Jaula con cebo. Solo acuden las especies que se han estudiado así (`bait` en species.js). */
export class Bait {
  constructor(scene) {
    this.group = new Group();
    this.group.add(new LineSegments(new EdgesGeometry(new BoxGeometry(0.7, 0.5, 0.7)), new LineBasicMaterial({ color: 0xc9d6da })), new Mesh(new SphereGeometry(0.17, 14, 10).scale(1.4, 0.8, 1), new MeshStandardMaterial({ color: 0xa8573f, roughness: 0.8 })));
    this.group.visible = false;
    scene.add(this.group);
    this.left = 0;
  }
  get active() { return this.left > 0; }

  /** @returns {object|null} especie atraída */
  drop(ctx, fauna, floorY) {
    v.copy(ctx.forward).setY(0).normalize().multiplyScalar(8).add(ctx.position);
    v.y = Math.max(v.y - 0.4, floorY(v.x, v.z) + 0.3);
    this.group.position.copy(v);
    this.group.visible = true;
    this.left = LASTS;
    this.guest = fauna.lure(v, ctx);
    return this.guest;
  }
  update(dt, fauna) {
    if (!this.active) return;
    this.left -= dt;
    this.group.rotation.y += dt * 0.15;
    if (this.left <= 0) this.clear(fauna);
  }
  clear(fauna) { this.left = 0; this.group.visible = false; if (this.guest) fauna.byId[this.guest.id].bait = null; this.guest = null; }
}
