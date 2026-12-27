/** Vuelca los textos que hay que grabar: `node tools/voice/lines.js marianas > lines.json`. */
import { EXPEDITIONS } from '../../src/expeditions/index.js';

const { tour, species } = (await EXPEDITIONS.find((e) => e.id === process.argv[2]).load()).default;

const lines = Object.fromEntries([...tour.map((s, i) => [`tour-${i + 1}`, s.text]), ...species.map((s) => [`especie-${s.id}`, s.intro])]);
process.stdout.write(JSON.stringify(lines, null, 1));
