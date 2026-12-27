/** Misiones que valen en cualquier lugar. `count` devuelve el progreso y `goal` el total; los logros puntuales van en `log.feats`. */
const feat = (id) => (log) => Number(Boolean(log.feats[id]));
const found = (log) => Object.keys(log.discoveries).length;

export const naturalist = { id: 'five', name: 'Naturalista', text: 'Identifica cinco especies.', goal: 5, count: found };
export const catalogue = (species) => ({ id: 'all', name: 'Catálogo completo', text: 'Identifica todas las especies.', goal: species.length, count: found });
export const cartographer = (pois) => ({ id: 'pois', name: 'Cartógrafo', text: 'Investiga todos los puntos de interés.', goal: pois.length, count: (log) => pois.filter((p) => log.visited[p.id]).length });
/** Muestras en `goal` zonas distintas de `zones`. */
export const waterColumn = (zones, goal, words) => ({ id: 'water', name: 'Columna de agua', text: `Toma muestras en ${words} zonas distintas (tecla R).`, goal, count: (log) => new Set(log.samples.map((s) => zones.findLast((z) => s.depth >= z.from).id)).size });
export const dark = { id: 'dark', name: 'A oscuras', text: 'Apaga los focos por debajo de 300 m y espera 15 segundos: verás destellos de seres vivos.', goal: 1, count: feat('dark') };
export const night = { id: 'night', name: 'Migración nocturna', text: 'En una expedición de noche, identifica un pez linterna a menos de 250 m.', goal: 1, count: feat('night') };
export const bait = { id: 'bait', name: 'La cena está servida', text: 'Atrae a un animal con cebo (tecla V).', goal: 1, count: feat('bait') };
export const photo = { id: 'photo', name: 'Fotógrafo submarino', text: 'Haz una foto con un animal en el encuadre (tecla K).', goal: 1, count: feat('photo') };
export const comeback = { id: 'return', name: 'Ida y vuelta', text: 'Vuelve a la superficie después de tocar el fondo (tecla U).', goal: 1, count: feat('return') };
export const quiz = { id: 'quiz', name: 'Oceanógrafo', text: 'Acierta 8 de 10 en el cuestionario.', goal: 1, count: feat('quiz') };
/** Bajar hasta `goal` metros. */
export const descend = (name, text, goal) => ({ id: 'dive', name, text, goal, unit: 'm', count: (log) => Math.min(goal, Math.round(log.deepest)) });
export const arrive = (name, text) => ({ id: 'bottom', name, text, goal: 1, count: (log) => Number(Boolean(log.completed)) });
