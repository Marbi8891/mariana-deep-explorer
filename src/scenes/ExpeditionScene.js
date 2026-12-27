import { PMREMGenerator } from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { WaterEnvironment } from '../ocean/WaterEnvironment.js';
import { Surface } from '../ocean/Surface.js';
import { LightShafts } from '../ocean/LightShafts.js';
import { Particles } from '../ocean/Particles.js';
import { Seafloor } from '../ocean/Seafloor.js';
import { NIGHT } from '../ocean/sky.js';
import { Bait } from '../interactions/Bait.js';
import { Brine } from '../ocean/Brine.js';
import { Coast } from '../ocean/Coast.js';
import { SupportShip } from '../ocean/SupportShip.js';
import { Submarine } from '../submarine/Submarine.js';
import { Fauna } from '../creatures/Fauna.js';
import { Beacons } from '../interactions/Beacons.js';
import { waveHeight } from '../ocean/waves.js';
import { place } from '../expeditions/active.js';

/** Reúne todo lo que se ve. Las fases son un continuo: cada elemento se activa según la profundidad. */
export class ExpeditionScene {
  constructor(engine) {
    this.engine = engine;
    const { scene, renderer } = engine;
    const pmrem = new PMREMGenerator(renderer);
    const room = new RoomEnvironment();
    scene.environment = pmrem.fromScene(room, 0.04).texture;
    room.dispose();
    pmrem.dispose();
    this.water = new WaterEnvironment(scene);
    this.surface = new Surface(scene, this.water);
    this.shafts = new LightShafts(scene, this.water);
    this.seafloor = new Seafloor(scene);
    this.ship = new SupportShip(scene, place.ship.x, place.ship.z);
    if (place.brine) this.brine = new Brine(scene);
    if (place.coast) this.coast = new Coast(scene);
    this.sub = new Submarine(scene, place.relief.start);
    this.particles = new Particles(scene, this.sub.lamps);
    this.fauna = new Fauna(scene);
    this.beacons = new Beacons(scene);
    this.bait = new Bait(scene);
    this.time = 0;
    this.sonarAge = Infinity;
  }

  setQuality(q) {
    for (const part of [this.surface, this.shafts, this.particles, this.seafloor, this.fauna, this.sub.lamps]) part.setQuality(q);
    this.sub.model.enableShadows(q.shadows);
  }

  setNight(on) { NIGHT.value = on ? 1 : 0; this.fauna.setNight(on); }

  ping() {
    this.sonarAge = 0;
    const { position: p } = this.sub;
    this.seafloor.sonar.origin.value.set(p.x, p.y, p.z, 0);
  }

  update(dt, context, visited) {
    this.time += dt;
    const { engine, sub, water, time } = this;
    const cam = engine.camera.position;
    const above = cam.y > waveHeight(cam.x, cam.z, time);
    this.above = above;
    water.update(cam.y, above, time);
    sub.lamps.update(dt, water.daylight, sub.group, time);
    sub.model.update(dt, sub.input, sub.lamps.level, { depth: sub.depth, daylight: water.daylight });
    this.surface.update(engine.camera, above, time, engine.scene.fog.density);
    this.shafts.update(-cam.y, above, time);
    this.particles.update(dt, -cam.y, above, time, sub.apparent, water);
    this.seafloor.update(sub.position);
    this.ship.update(dt, time, -cam.y);
    this.brine?.update(time, sub);
    this.coast?.update(-cam.y);
    const d = sub.dynamics;
    sub.model.cabin.update(dt, { depth: d.depth, altitude: d.altitude, position: d.position, yaw: sub.yaw, contacts: this.fauna.contacts(), heading: ((-sub.yaw * 180) / Math.PI % 360 + 360) % 360, daylight: water.daylight, lamp: sub.lamps.level });
    this.fauna.update(dt, context);
    this.bait.update(dt, this.fauna);
    this.beacons.update(time, sub.position, visited);
    if (this.sonarAge < 9) {
      this.sonarAge += dt;
      this.seafloor.sonar.origin.value.w = this.sonarAge * 46;
      this.seafloor.sonar.level.value = Math.max(0, 1 - this.sonarAge / 8) ** 0.7;
    } else this.seafloor.sonar.level.value = 0;
  }
}
