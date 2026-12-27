/** Vuelca los textos que hay que grabar: `node tools/voice/lines.js > lines.json`. */
import { TOUR } from '../../src/navigation/tourScript.js';
import { SPECIES } from '../../src/scientific-data/species.js';

const lines = Object.fromEntries([...TOUR.map((s, i) => [`tour-${i + 1}`, s.text]), ...SPECIES.map((s) => [`especie-${s.id}`, s.intro])]);
process.stdout.write(JSON.stringify(lines, null, 1));
