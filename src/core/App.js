import './waterShader.js'; // primero: modifica la óptica que heredan todos los materiales
import { Vector3 } from 'three';
import gsap from 'gsap';
import { Engine } from './Engine.js';
import { ExpeditionScene } from '../scenes/ExpeditionScene.js';
import { CameraRig } from '../submarine/CameraRig.js';
import { Input } from '../navigation/Input.js';
import { TouchControls } from '../navigation/TouchControls.js';
import { Autopilot } from '../navigation/Autopilot.js';
import { GuidedTour } from '../navigation/GuidedTour.js';
import { Hud, WARPS } from '../hud/Hud.js';
import { SciencePanel } from '../hud/SciencePanel.js';
import { PerfPanel } from '../hud/PerfPanel.js';
import { Dialogs } from '../hud/Dialogs.js';
import { $, geo, fmt } from '../hud/dom.js';
import { ExpeditionLog } from '../interactions/ExpeditionLog.js';
import { Missions } from '../interactions/Missions.js';
import { takePhoto } from '../interactions/photo.js';
import { crossed } from '../scientific-data/milestones.js';
import { Scanner } from '../interactions/Scanner.js';
import { AudioEngine } from '../audio/AudioEngine.js';
import { Narrator } from '../audio/Narrator.js';
import { Wiki } from '../hud/Wiki.js';
import { Coach } from '../hud/Coach.js';
import { SpeciesIntro } from '../hud/SpeciesIntro.js';
import { zoneAt } from '../scientific-data/zones.js';
import { SPECIES_BY_ID } from '../scientific-data/species.js';
import { absoluteAtm, temperatureAt } from '../physics/seawater.js';
import { START, seafloorDepth, toGeographic } from '../physics/bathymetry.js';
import { FLOAT_DEPTH } from '../physics/SubDynamics.js';

const SETTINGS = 'mariana-deep-explorer:settings';

/** Coordina simulación, escena e interfaz. Estados: title → boarding → playing ⇄ paused. */
export class App {
  constructor(canvas) {
    this.engine = new Engine(canvas);
    this.log = new ExpeditionLog();
    this.audio = new AudioEngine();
    this.narrator = new Narrator(this.audio);
    this.input = new Input(canvas, (a, v) => this.action(a, v));
    this.world = new ExpeditionScene(this.engine);
    this.sub = this.world.sub;
    this.fauna = this.world.fauna;
    this.fauna.known = (id) => Boolean(this.log.discoveries[id]);
    this.beacons = this.world.beacons;
    this.cameraRig = new CameraRig(this.engine.camera, this.sub.model);
    this.audio.onGroan = (k) => { this.cameraRig.shake = Math.max(this.cameraRig.shake, 0.25 + 0.35 * k); }; // el casco cruje y vibra con la presión
    this.scanner = new Scanner();
    this.missions = new Missions(this);
    this.tour = new GuidedTour(this);
    this.autopilot = new Autopilot(this);
    this.assist = true;
    this.warpIndex = 1;
    this.warp = 1;
    this.course = null;
    this.mode = 'explore';
    this.state = 'title';
    this.look = new Vector3();
    this.context = { position: this.sub.position, camera: this.engine.camera.position, forward: new Vector3(0, 0, -1), apparent: this.sub.apparent, depth: 0, altitude: Infinity };
    this.engine.onQuality = (q) => this.world.setQuality(q);
    this.settings = this.#loadSettings();
    this.engine.setQuality(this.settings.quality ?? 'auto');
    this.hud = new Hud(this);
    this.science = new SciencePanel(this);
    this.dialogs = new Dialogs(this);
    this.intro = new SpeciesIntro(this);
    this.wiki = new Wiki(this);
    this.coach = new Coach(this);
    this.perf = new PerfPanel(this);
    this.perf.setVisible(this.settings.perf ?? false);
    new TouchControls($('#hud'), this.input);
    this.engine.onFrame = (dt) => this.frame(dt);
    this.engine.onContextLost = () => { this.hud.toast('Se perdió el contexto gráfico', 'Recarga la página para continuar.', { warn: true, hold: 60 }); };
    document.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.dataset.mode && this.state === 'title') this.begin(b.dataset.mode);
      if (b.dataset.time) this.setNight(b.dataset.time === 'night');
      if (b.dataset.then) { this.dialogs.closeAll(); gsap.delayedCall(0.05, () => this.action(b.dataset.then)); }
      if (b.dataset.action) { this.action(b.dataset.action); if (b.closest('#hud')) b.blur(); }
      if (b.dataset.warp) { this.action('warpTo', Number(b.dataset.warp)); b.blur(); }
    });
    document.addEventListener('visibilitychange', () => { if (document.hidden && this.playing) this.action('pause'); });
    const full = document.querySelectorAll('[data-action=fullscreen]');
    if (!document.fullscreenEnabled) full.forEach((b) => b.remove()); // p. ej. Safari en iPhone
    document.addEventListener('fullscreenchange', () => full.forEach((b) => b.setAttribute('aria-pressed', String(Boolean(document.fullscreenElement)))));
    $('[data-action=tour-voice]').setAttribute('aria-pressed', String(this.narrator.voice !== 'none'));
    this.showTitle();
  }
  get playing() { return this.state === 'playing'; }

  #loadSettings() {
    let s = {};
    try { s = JSON.parse(localStorage.getItem(SETTINGS) ?? '{}'); } catch { /* valores por defecto */ }
    this.audio.volume = s.volume ?? 0.7;
    this.input.sensitivity = s.sensitivity ?? 1;
    this.input.invertY = s.invertY ?? false;
    this.assist = s.assist ?? true;
    this.narrator.voice = s.narrator ?? 'capitan';
    this.introsOn = s.intros ?? true;
    this.coached = s.coached ?? false;
    this.wikiOn = s.wiki ?? true;
    this.wikiLive = s.wikiLive ?? true;
    this.setPad(s.pad ?? true);
    return s;
  }
  saveSettings() {
    const s = { quality: this.engine.setting, volume: this.audio.volume, sensitivity: this.input.sensitivity, invertY: this.input.invertY, assist: this.assist, perf: this.perf.visible, narrator: this.narrator.voice, intros: this.introsOn, coached: this.coached, pad: this.padOn, wiki: this.wikiOn, wikiLive: this.wikiLive };
    try { localStorage.setItem(SETTINGS, JSON.stringify(s)); } catch { /* sin almacenamiento */ }
  }

  /** Teclas en pantalla. */
  setPad(on) { this.padOn = on; $('#pad').hidden = !on; }

  // ───────── Estados ─────────
  showTitle() {
    this.tour.stop();
    this.hud.caption(null);
    this.state = 'title';
    document.documentElement.dataset.state = 'title';
    $('#hud').hidden = true;
    this.dialogs.hideCard();
    this.intro.reset();
    this.coach.stop();
    this.wiki.reset();
    this.narrator.stop();
    this.input.setEnabled(false);
    this.#placeAt(START.x, -FLOAT_DEPTH, START.z);
    const rig = this.cameraRig;
    this.#offerResume();
    rig.setMode('orbit');
    Object.assign(rig, { orbit: 0.92, orbitRadius: innerWidth > 760 ? 13 : 17, orbitHeight: 1.9, blend: 1, shift: innerWidth > 760 ? 4.2 : 0, shiftY: innerWidth > 760 ? 0 : 4.2 });
  }

  setNight(on) {
    this.night = on;
    this.world.setNight(on);
    document.querySelectorAll('[data-time]').forEach((b) => b.setAttribute('aria-pressed', String((b.dataset.time === 'night') === on)));
  }

  #offerResume() {
    const { dive } = this.log;
    $('#resume').hidden = !dive;
    if (dive) $('#resume span').textContent = `Sigues a ${fmt(dive.depth)} m, ${dive.night ? 'de noche' : 'de día'}.`;
  }
  /** Vuelve al punto guardado sin repetir el embarque. */
  #resumeDive() {
    const { dive } = this.log;
    if (!dive || this.state !== 'title') return;
    this.audio.unlock();
    this.setNight(dive.night);
    this.mode = dive.mode;
    Object.assign(this.cameraRig, { shift: 0, shiftY: 0, pitch: -0.06 });
    this.#fade(() => {
      this.#launch(dive);
      this.cameraRig.setMode('chase');
      this.cameraRig.blend = 1;
    });
  }

  /** Portada → embarque por la escotilla → cabina. */
  begin(mode) {
    const rig = this.cameraRig;
    const { hatch } = this.sub.model;
    this.mode = mode;
    if (mode === 'documentary') this.setNight(false); // el guion transcurre de día
    this.state = 'boarding';
    document.documentElement.dataset.state = 'boarding';
    this.audio.unlock();
    rig.shift = rig.shiftY = 0;
    rig.yaw = 0;
    rig.pitch = -0.04;
    this.sub.dynamics.expeditionTime = 0;
    const enter = () => { hatch.open = 0; this.audio.hatch(); this.#launch(); };
    this.boardingLine = gsap.timeline({ onComplete: () => { $('#skip').hidden = true; } });
    if (rig.reducedMotion) { this.boardingLine.to('#fade', { opacity: 1, duration: 0.4 }).add(enter).to('#fade', { opacity: 0, duration: 0.8 }); return; }
    rig.startBoarding();
    $('#skip').hidden = false;
    const lid = { k: 0 };
    this.boardingLine
      .add(() => this.audio.hatch(), 0.7)
      .to(lid, { k: 1, duration: 1.5, ease: 'power2.inOut', onUpdate: () => { hatch.open = lid.k; } }, 0.7)
      .to(rig, { boarding: 1, duration: 5, ease: 'none' }, 0)
      .to('#fade', { opacity: 1, duration: 0.6 }, 4.4)
      .add(enter, 5.1)
      .to('#fade', { opacity: 0, duration: 1.3 }, 5.4);
  }

  #launch(dive = null) {
    const { mode } = this;
    $('#skip').hidden = true;
    this.state = 'playing';
    this.finished = false;
    this.zone = null;
    this.hud.maxDepth = 0;
    this.intro.reset();
    this.sub.dynamics.expeditionTime = dive?.time ?? 0;
    this.track = dive?.track ?? [[0, 0]];
    this.saveClock = 0;
    if (dive) { this.#placeAt(dive.x, dive.y, dive.z); this.cameraRig.yaw = this.sub.yaw = dive.yaw; this.zone = zoneAt(dive.depth); this.hud.setZone(this.zone, false); this.hud.maxDepth = dive.depth; }
    this.lastDepth = this.sub.depth;
    document.documentElement.dataset.state = 'playing';
    $('#hud').hidden = false;
    this.input.setEnabled(true);
    this.syncPanels();
    this.setWarpIndex(1);
    this.cameraRig.setMode('cabin');
    this.cameraRig.blend = 1;
    if (mode === 'documentary') { this.tour.start(); return; }
    this.hud.caption(null);
    this.course = this.beacons.get('challenger');
    this.guided = false;
    Object.assign(this.cameraRig, { orbitRadius: 12, orbitHeight: 2.4 });
    const touch = document.documentElement.classList.contains('touch');
    if (dive) { this.finished = dive.finished; return; }
    if (!this.coached) { this.coach.start(); return; }
    gsap.delayedCall(1.4, () => { if (this.playing) this.hud.toast('Escotilla cerrada', touch ? 'Mantén «Bajar» o toca «Piloto automático».' : 'Mantén ↓ para bajar o pulsa G para el piloto automático.', { hold: 5 }); });
  }

  pause(dialog, detail) {
    if (this.state === 'playing') { this.#saveDive(); this.state = 'paused'; this.input.setEnabled(false); this.audio.setPaused(true); this.narrator.pause(); }
    this.dialogs.show(dialog, detail);
  }
  resume() {
    if (this.state !== 'paused') return;
    this.state = 'playing';
    this.input.setEnabled(true);
    this.audio.setPaused(false);
    this.narrator.resume();
  }
  syncPanels() { this.science?.setVisible(this.mode === 'science' && $('#card').hidden); }

  // ───────── Acciones ─────────
  action(name, value) {
    if (name === 'title') { this.dialogs.closeAll(); this.#fade(() => this.showTitle()); return; }
    if (name === 'reset-log') { this.log.reset(); this.dialogs.show('catalog'); return; }
    if (name === 'coach') { this.coached = false; this.dialogs.closeAll(); if (this.playing && !this.tour.active) this.coach.start(); return; }
    if (name === 'resume-dive') { this.#resumeDive(); return; }
    if (name === 'fullscreen') { this.toggleFullscreen(); return; }
    if (name === 'audio') { this.audio.unlock(); const on = this.audio.toggle(); this.narrator.syncVolume(); $('[data-action=audio]').setAttribute('aria-pressed', String(on)); return; }
    if (name === 'skip') { if (this.state === 'boarding') this.boardingLine.time(5.4, false); return; }
    if (!this.playing) return;
    switch (name) {
      case 'pause': if (!this.dialogs.hideCard()) this.pause('pause'); break;
      case 'map': case 'catalog': case 'missions': case 'scale': case 'quiz': this.pause(name); break;
      case 'photo': this.takePhoto(); break;
      case 'wiki': this.wikiOn = !this.wikiOn; this.wiki.reset(); this.saveSettings(); this.hud.toast(this.wikiOn ? 'Wikipedia activada' : 'Wikipedia desactivada', '', { hold: 1 }); break;
      case 'bait': this.dropBait(); break;
      case 'ascend': this.ascend(); break;
      case 'camera': { const m = this.cameraRig.next(); this.audio.click(); this.hud.toast(`Cámara: ${m.label}`, '', { hold: 0.9 }); break; }
      case 'lamps': this.sub.lamps.on = !this.sub.lamps.on; this.audio.click(); $('[data-action=lamps]').setAttribute('aria-pressed', String(this.sub.lamps.on)); break;
      case 'sonar': this.pingSonar(); break;
      case 'warp': this.setWarpIndex((this.warpIndex + 1) % WARPS.length); break;
      case 'warpTo': this.setWarpIndex(value); break;
      case 'interact': this.interact(); break;
      case 'autopilot': this.toggleAutopilot(); break;
      case 'point': this.pointAt(value); break;
      case 'zoom': this.cameraRig.zoomBy(value); break;
      case 'coach-skip': this.coach.skip(); break;
      case 'sample': this.sample('Agua', 'Muestra de agua'); break;
      case 'tour-next': this.tour.next(); break;
      case 'tour-prev': this.tour.previous(); break;
      case 'tour-pause': this.tour.paused = !this.tour.paused; $('[data-action=tour-pause]').setAttribute('aria-pressed', String(this.tour.paused)); break;
      case 'tour-voice': this.setVoice(this.narrator.voice === 'none' ? 'capitan' : 'none'); break;
      case 'take-control': this.takeControl(); break;
    }
  }

  setVoice(voice) {
    this.narrator.voice = voice;
    $('[data-action=tour-voice]').setAttribute('aria-pressed', String(voice !== 'none'));
    this.saveSettings();
    if (voice === 'none') this.narrator.stop(); else if (this.playing) this.tour.repeat();
  }

  toggleFullscreen() {
    const change = document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen({ navigationUI: 'hide' });
    change.catch(() => this.hud.toast('No se pudo cambiar a pantalla completa', 'Prueba con F11, o con Control + Comando + F en Mac.', { hold: 4 }));
  }

  toggleAutopilot() {
    if (this.tour.active) return;
    if (this.autopilot.active) { this.stopAutopilot('Piloto automático desconectado', 'Los mandos son tuyos.'); return; }
    if (!this.course && !this.finished) this.course = this.beacons.get('challenger');
    if (!this.course) { this.pause('map'); return; }
    this.autopilot.start({ name: this.course.poi.name, position: this.course.position });
    this.setWarpIndex(WARPS.length - 1);
    this.hud.toast(`Rumbo a ${this.course.poi.name}`, 'Cualquier mando te devuelve el control.', { hold: 3 });
  }
  ascend() {
    if (this.tour.active) return;
    if (this.sub.depth < 3) { this.hud.toast('Ya estás en la superficie'); return; }
    const { x, z } = this.sub.dynamics.position;
    this.autopilot.start({ name: 'Superficie', position: { x, y: -FLOAT_DEPTH, z }, reach: 0.8 });
    this.setWarpIndex(WARPS.length - 1);
    this.hud.toast('Regreso a la superficie', 'Cualquier mando te devuelve el control.', { hold: 3 });
  }

  takePhoto() {
    const { camera } = this.engine;
    const [subject = null] = this.fauna.inView(camera.position, this.context.forward);
    const url = takePhoto(this, subject);
    if (subject) this.log.feat('photo');
    this.audio.click();
    this.pause('photo', { url, subject });
  }

  dropBait() {
    if (this.tour.active) return;
    const { bait } = this.world;
    if (this.sub.depth < 5) { this.hud.toast('Sumérgete para soltar cebo'); return; }
    if (bait.active) { this.hud.toast('Ya hay cebo en el agua', '', { hold: 1.5 }); return; }
    const guest = bait.drop(this.context, this.fauna, (x, z) => -seafloorDepth(x, z));
    this.audio.sample();
    if (!guest) { this.hud.toast('Cebo en el agua', 'Aquí no acude nadie. Prueba entre 600 y 1\u202f000 m, o cerca del fondo de la fosa.', { hold: 4 }); return; }
    this.log.feat('bait');
    this.setWarpIndex(0);
    this.hud.toast('Algo se acerca al cebo', 'Mantén la posición y mira al frente.', { hold: 3 });
  }

  /** Guarda dónde estás para continuar otro día. El documental no se guarda. */
  #saveDive() {
    if (this.tour.active || this.sub.depth < 5) return;
    const { x, y, z } = this.sub.dynamics.position;
    this.log.dive = { x, y, z, yaw: this.sub.yaw, depth: Math.round(this.sub.depth), time: this.sub.dynamics.expeditionTime, mode: this.mode, night: Boolean(this.night), finished: this.finished, track: this.track };
    this.log.save();
  }

  /** Perfil de la inmersión, máximo histórico, referencias cruzadas y guardado periódico. */
  #record(dt) {
    const { depth, expeditionTime } = this.sub.dynamics;
    const { log, track } = this;
    if (Math.abs(depth - track.at(-1)[1]) > 25 || expeditionTime - track.at(-1)[0] > 600) track.push([Math.round(expeditionTime), Math.round(depth)]);
    if (track.length > 700) this.track = track.filter((_, i) => i % 2 === 0 || i === track.length - 1);
    if (!this.tour.active) for (const m of crossed(this.lastDepth, depth)) this.hud.milestone(m);
    this.lastDepth = depth;
    log.deepest = Math.max(log.deepest, depth);
    if ((this.saveClock += dt) > 8) { this.saveClock = 0; this.#saveDive(); }
  }

  stopAutopilot(title, body) {
    if (!this.autopilot.active) return;
    this.autopilot.stop();
    this.setWarpIndex(1);
    if (title) this.hud.toast(title, body, { hold: 2.5 });
  }

  /** Clic en la escena: sobre un animal lo identifica, sobre una baliza la investiga y sobre el rumbo activa el piloto. */
  pointAt({ x, y }) {
    const near = (point, reach) => { const at = this.hud.project(point); return Boolean(at) && Math.hypot(at.x - x, at.y - y) < reach; };
    if (this.target && near(this.target.member.p, 90)) { this.interact(); return; }
    const b = this.beacons.nearest;
    if (!this.target && b && near(b.position, 90)) { this.interact(); return; }
    if (this.course && !this.autopilot.active && near(this.course.position, 60)) this.toggleAutopilot();
  }

  takeControl() {
    if (!this.tour.active) return;
    this.tour.stop();
    if (!this.finished) this.course = this.beacons.get('challenger');
    this.mode = 'explore';
    this.hud.caption(null);
    this.cameraRig.setMode('chase');
    Object.assign(this.cameraRig, { orbitRadius: 12, orbitHeight: 2.4 });
    this.setWarpIndex(1);
    this.hud.toast('Los mandos son tuyos', 'Exploración libre desde aquí.');
  }

  setWarpIndex(i) { this.warpIndex = i; this.assisting = null; this.audio.click(); }

  pingSonar() {
    if (this.world.sonarAge < 1.5) return;
    this.world.ping();
    this.audio.sonar();
    if (this.sub.dynamics.altitude > 260 && !this.tour.active) this.hud.toast('Sin eco del fondo', 'El relieve queda fuera del alcance del sónar.', { hold: 2 });
  }

  interact() {
    if (this.scanner.active) return;
    if (this.target) { this.scanner.begin(this.target); this.audio.scan(); return; }
    const b = this.beacons.nearest;
    if (!b) return;
    const first = !this.log.visited[b.poi.id];
    this.log.visit(b.poi.id);
    if (first) this.sample(b.poi.sample, `Muestra: ${b.poi.sample}`);
    this.dialogs.poiCard(b, true);
    if (this.course === b) this.course = null;
  }

  sample(what, message) {
    const { position: p, depth, expeditionTime } = this.sub.dynamics;
    if (depth < 1) { this.hud.toast('Sumérgete para tomar muestras'); return; }
    const place = toGeographic(p.x, p.z);
    this.log.addSample({ what, depth: Math.round(depth), atm: Math.round(absoluteAtm(depth)), temp: temperatureAt(depth), ...place, geo: geo(place), time: expeditionTime });
    this.audio.sample();
    this.hud.toast(message, 'Guardada en el registro del catálogo.', { hold: 2 });
  }

  identify(species) {
    const isNew = this.log.discover(species.id, this.sub.depth);
    this.audio.found();
    this.assisting = null;
    if (this.tour.active) { this.intro.show(species); return; }
    if (this.night && species.id === 'ceratoscopelus' && this.sub.depth < 250) this.log.feat('night');
    if (isNew) this.hud.toast(species.common, species.scientific, { hold: 2.4 });
    this.intro.dismiss(species);
    this.dialogs.speciesCard(species);
  }
  /** En el documental las especies presentadas quedan catalogadas. */
  autoIdentify(id) { gsap.delayedCall(2.2, () => { if (this.tour.active && this.tour.step.meet === id) this.identify(SPECIES_BY_ID[id]); }); }

  setCourse(id) { const b = this.beacons.get(id); this.course = this.course === b ? null : b; if (!this.course) this.stopAutopilot(); }

  jumpTo(id) {
    const b = this.beacons.get(id);
    this.#fade(() => {
      if (this.tour.active) this.takeControl();
      // En una ladera se llega por el lado despejado: el que obliga a subir menos
      let spot = null;
      for (let i = 0; i < 8; i++) {
        const yaw = (i / 8) * Math.PI * 2;
        const x = b.position.x + Math.sin(yaw) * 13;
        const z = b.position.z + Math.cos(yaw) * 13;
        const lift = Math.max(0, 4 - seafloorDepth(x, z) - (b.position.y + 1.5));
        if (!spot || lift < spot.lift - 0.5) spot = { yaw, x, z, lift };
      }
      this.#placeAt(spot.x, b.position.y + 1.5 + spot.lift, spot.z);
      this.cameraRig.yaw = this.sub.yaw = spot.yaw;
      this.cameraRig.pitch = -0.12;
      this.cameraRig.setMode('chase');
      this.cameraRig.blend = 1;
    });
  }

  #placeAt(x, y, z) {
    this.stopAutopilot();
    const d = this.sub.dynamics;
    Object.assign(d.position, { x, y, z });
    Object.assign(d.velocity, { x: 0, y: 0, z: 0 });
    this.sub.apparent.set(0, 0, 0);
    this.sub.syncPose(this.world.time);
    this.fauna.clear();
    this.scanner.reset();
    this.world.bait.clear(this.fauna);
    this.lastDepth = -y;
    this.world.seafloor.flush(this.sub.position);
  }
  #fade(fn) { gsap.timeline().to('#fade', { opacity: 1, duration: 0.45 }).add(fn).to('#fade', { opacity: 0, duration: 0.9 }, '+=0.15'); }

  complete() {
    if (this.finished) return;
    this.finished = true;
    this.stopAutopilot();
    if (this.course?.poi.id === 'challenger') this.course = null;
    this.log.completed = { time: Math.round(this.sub.dynamics.expeditionTime) };
    this.log.visit('challenger');
    this.audio.found();
    if (this.tour.active) return; // el documental deja terminar la narración; se abre al acabar
    this.cameraRig.orbitRadius = 11; this.cameraRig.orbitHeight = 2.6;
    this.cameraRig.setMode('orbit');
    this.hud.toast('Abismo Challenger', 'Contacto con el fondo.', { hold: 4 });
    gsap.delayedCall(6, () => { if (this.playing && !this.autopilot.active && this.sub.depth > 10900) { this.cameraRig.setMode('chase'); this.pause('finish'); } });
  }
  tourEnded() { this.takeControl(); this.pause('finish'); }

  // ───────── Fotograma ─────────
  frame(dt) {
    if (this.state !== 'paused') this.#simulate(dt);
    this.dialogs?.viewer.render(dt);
    this.perf?.update(dt);
  }

  #simulate(dt) {
    const { sub, cameraRig: rig, engine, world, context: ctx } = this;
    const d = sub.dynamics;
    if (this.playing && this.tour.active) this.tour.update(dt);
    else {
      const axes = this.playing ? { ...this.input.read() } : { forward: 0, right: 0, up: 0 };
      const l = this.input.takeLook(dt);
      rig.rotate(l.x, l.y);
      if (this.playing) this.#pilot(dt, axes, l);
      Object.assign(sub.input, { forward: axes.forward, right: axes.right, up: axes.up });
      this.#regulateTime(dt);
      d.step(dt, this.warp, sub.input, sub.updateBasis());
    }
    if (this.tour.active) this.input.takeLook();
    sub.steer(dt, rig.yaw, rig.pitch);
    sub.updateBasis();
    const warp = this.tour.active ? this.tour.warp : this.warp;
    sub.apparent.set(d.velocity.x, d.velocity.y, d.velocity.z).multiplyScalar(warp);
    if (d.impact > 0.5) { this.audio.thud(d.impact); rig.shake = 1; }
    sub.syncPose(world.time);
    rig.update(dt, world.time);
    engine.camera.updateMatrixWorld();

    engine.camera.getWorldDirection(ctx.forward);
    ctx.depth = d.depth;
    ctx.altitude = d.altitude;
    world.update(dt, ctx, this.log.visited);

    if (this.playing) { this.#events(dt); this.hud.update(dt); this.science.update(dt); }
    const thrust = Math.max(Math.abs(sub.input.forward), Math.abs(sub.input.right), Math.abs(sub.input.up));
    this.audio.update(dt, { depth: d.depth, thrust, speed: sub.apparent.length(), above: world.above });
  }

  #pilot(dt, axes, look) {
    if (!this.autopilot.active) return;
    if (axes.forward || axes.right || axes.up || axes.turn) { this.stopAutopilot('Los mandos son tuyos', 'Pulsa otra vez el piloto automático para seguir.'); return; }
    if (!this.autopilot.steer(dt, axes, Boolean(look.x || look.y))) return;
    const { name } = this.autopilot.target;
    this.stopAutopilot(name, name === 'Superficie' ? 'Estás de vuelta. El buque te espera.' : 'Has llegado. Acércate a la baliza para investigarla.');
  }

  /** Compresión temporal efectiva: se reduce cerca del fondo y ante especies sin catalogar. */
  #regulateTime(dt) {
    const d = this.sub.dynamics;
    const wanted = WARPS[this.warpIndex];
    const sinking = d.velocity.y < -0.3 || this.sub.input.up < 0;
    const near = sinking ? Math.max(1.5, d.altitude / 4) : this.#cruiseLimit();
    let goal = wanted;
    let note = '';
    if (near < goal) { goal = near; note = 'fondo cercano'; }
    if (this.assisting && goal > 1) { goal = 1; note = 'especie sin identificar'; }
    this.warp += (goal - this.warp) * (1 - Math.exp(-dt * (goal < this.warp ? 9 : 1.8)));
    if (Math.abs(goal - this.warp) < 0.02) this.warp = goal;
    this.hud.setWarp(this.warpIndex, goal, note);
  }

  /** En vuelo horizontal manda el relieve que viene, no el que hay debajo: sobre la llanura se puede correr. */
  #cruiseLimit() {
    const { position: p, velocity: v } = this.sub.dynamics;
    const speed = Math.hypot(v.x, v.z);
    let clear = this.sub.dynamics.altitude;
    if (speed > 0.1) for (const ahead of [25, 60, 110]) clear = Math.min(clear, p.y + seafloorDepth(p.x + (v.x / speed) * ahead, p.z + (v.z / speed) * ahead));
    return clear > 8 ? Math.max(20, clear / 3) : 5;
  }

  /** Quien solo desciende acaba en la llanura, a 3 km de la fosa: hay que decírselo. */
  #pointToTrench(altitude, p) {
    if (this.guided || this.finished || this.autopilot.active || altitude > 45 || p.z < 2500) return;
    this.guided = true;
    this.course ??= this.beacons.get('challenger');
    this.hud.toast('La fosa está al norte', `Has llegado a la llanura abisal. Faltan ${fmt(Math.hypot(p.x, p.z) / 1000, 1)} km. El piloto automático te lleva; si pilotas tú, sube unos 10 m y sigue el marcador naranja a ×20.`, { hold: 9 });
  }

  #events(dt) {
    const { sub, scanner, engine } = this;
    const { depth, altitude, position: p } = sub.dynamics;
    let zone = zoneAt(depth);
    if (zone.id === 'challenger' && Math.hypot(p.x, p.z) > 260) zone = zoneAt(10000);
    if (zone !== this.zone) {
      const announce = this.zone && zone.phase > this.zone.phase && !this.tour.active;
      this.hud.setZone(zone, announce);
      if (this.zone && zone.phase > this.zone.phase) this.audio.zone();
      this.zone = zone;
    }
    if (!this.tour.active && altitude < 14 && sub.dynamics.velocity.y < -1.2 && !this.warned) { this.warned = true; this.audio.alarm(); this.hud.toast('Fondo cercano', '', { warn: true, hold: 1.2 }); }
    if (altitude > 40) this.warned = false;
    if (!this.tour.active) this.#pointToTrench(altitude, p);
    if (depth > 10915 && altitude < 7 && Math.hypot(p.x, p.z) < 130) this.complete();

    this.target = this.tour.active ? null : this.fauna.target(engine.camera.position, this.context.forward);
    const known = this.target && this.log.discoveries[this.target.species.id];
    // Una especie nueva frena el reloj una sola vez por encuentro
    if (this.assist && this.target && !known && this.met !== this.target.species.id) { this.met = this.target.species.id; this.assisting = this.met; this.assistClock = 9; }
    if (this.assisting && ((this.assistClock -= dt) < 0 || !this.target)) this.assisting = null;
    if (!this.target) this.met = this.fauna.byId[this.met]?.active ? this.met : null;
    const result = scanner.update(dt, this.target);
    if (result === 'done') { const s = scanner.active.species; scanner.reset(); this.identify(s); }
    if (result === 'lost') this.hud.toast('Señal perdida', 'Mantén al animal a la vista.', { hold: 1.2 });
    this.#record(dt);
    this.missions.update(dt);
    this.coach.update(dt);
    if (!this.tour.active && !this.coach.active) this.intro.watch(engine.camera.position, this.context.forward);
    this.intro.update(dt);
    this.wiki.update(dt);
    this.audio.duck(this.narrator.speaking);
    this.hud.bracket(this.target, scanner, known);
    const b = this.beacons.nearest;
    this.hud.prompt(this.tour.active || scanner.active ? null : this.target ? (known ? 'Abrir ficha' : this.intro.seen.has(this.target.species.id) ? `Catalogar: ${this.target.species.common}` : 'Identificar organismo') : b ? (this.log.visited[b.poi.id] ? `Leer: ${b.poi.name}` : `Investigar: ${b.poi.name}`) : null);
  }
}
