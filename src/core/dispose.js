/** Libera geometrías, materiales y texturas de un subárbol. Three.js no lo hace al quitar un objeto de la escena. */
export function disposeTree(root) {
  root.traverse((o) => {
    o.geometry?.dispose();
    for (const m of [].concat(o.material ?? [])) {
      for (const v of Object.values(m)) if (v?.isTexture) v.dispose();
      m.dispose();
    }
    if (o.isInstancedMesh) o.dispose();
  });
  root.removeFromParent();
}
