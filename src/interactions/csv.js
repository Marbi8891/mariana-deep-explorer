/** Muestras a CSV. Punto y coma y coma decimal: es lo que abre bien Excel en español. */
const COLUMNS = [['Muestra', 'what'], ['Profundidad (m)', 'depth'], ['Presión (atm)', 'atm'], ['Temperatura (°C)', 'temp', 2], ['Latitud (°)', 'lat', 5], ['Longitud (°)', 'lon', 5], ['Tiempo de expedición (s)', 'time', 0]];

const cell = (value, digits) => {
  if (value == null) return '';
  const s = typeof value === 'number' ? (digits == null ? String(value) : value.toFixed(digits)).replace('.', ',') : String(value);
  return /[;"\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s;
};
export function samplesToCsv(samples) {
  const rows = [COLUMNS.map(([title]) => title), ...samples.map((m) => COLUMNS.map(([, key, digits]) => cell(m[key], digits)))];
  return rows.map((r) => r.join(';')).join('\r\n');
}
