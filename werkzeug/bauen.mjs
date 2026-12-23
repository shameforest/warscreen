/* node werkzeug/bauen.mjs <inhalte-Ordner> <Ziel daten-Ordner> [Vergleichsordner]
   Mit Vergleichsordner: meldet jede Abweichung, auch bei der Reihenfolge, und endet dann mit Fehler. */
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { baue } from './daten.mjs';
import { GLEICH, TEILE, liesInhalte, liesSeite } from './dateien.mjs';
const [von, nach, vergleich] = process.argv.slice(2);
if (!nach) { console.error('Aufruf: node werkzeug/bauen.mjs <inhalte-Ordner> <daten-Ordner> [Vergleich]'); process.exit(1); }
const { orte, gemeinsam, gleich } = await liesInhalte(von);
const seite = { ...baue(orte, gemeinsam), ...gleich };
await mkdir(nach, { recursive: true });
await Promise.all(Object.entries(seite).map(([n, d]) => writeFile(join(nach, `${n}.json`), JSON.stringify(d))));
console.log(`${orte.size} Orte gebaut, ${Object.keys(seite).length} Dateien in ${nach}`);
if (vergleich) {
  const soll = await liesSeite(vergleich, [...TEILE, ...GLEICH]);
  const anders = Object.keys(soll).filter(n => JSON.stringify(soll[n]) !== JSON.stringify(seite[n]));
  if (anders.length) { console.error('Weicht ab:', anders.join(', ')); process.exit(1); }
  console.log('Inhaltlich gleich, auch in der Reihenfolge:', Object.keys(soll).join(', '));
}
