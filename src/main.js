import './hud/styles.css';
import { setExpedition } from './expeditions/active.js';
import { fromUrl } from './expeditions/index.js';

/** Carga por etapas: la página aparece al instante y el motor 3D llega en un segundo paquete. */
const bar = document.querySelector('#loading i');
const fail = (message) => { const p = document.createElement('p'); p.className = 'fatal'; p.textContent = message; document.body.append(p); };

async function boot() {
  if (!document.createElement('canvas').getContext('webgl2')) { fail('Tu navegador no ofrece WebGL 2. Actualízalo o activa la aceleración por hardware.'); return; }
  bar.style.width = '25%';
  setExpedition((await fromUrl(location.search).load()).default); // antes que el motor, que lee de aquí los datos del lugar
  const [{ App }] = await Promise.all([import('./core/App.js'), document.fonts.load('700 20px "Archivo Variable"').catch(() => {})]);
  bar.style.width = '65%';
  await new Promise((r) => { setTimeout(r, 30); });
  const app = new App(document.querySelector('#view'));
  bar.style.width = '90%';
  await app.engine.renderer.compileAsync(app.engine.scene, app.engine.camera);
  bar.style.width = '100%';
  if (import.meta.env.DEV || new URLSearchParams(location.search).has('debug')) window.__app = app;
  if (!new URLSearchParams(location.search).has('manual')) app.engine.start();
}
boot().catch((e) => { console.error(e); fail('No se ha podido iniciar la escena 3D. Recarga la página o prueba con otro navegador.'); });
