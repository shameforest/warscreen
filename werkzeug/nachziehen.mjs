/* node werkzeug/nachziehen.mjs <neue Fassung> <Projektordner>
   <neue Fassung> ist der Ordner, den github/web.py baut (index.html, app.js, daten/ ...).
   Übernimmt sie und trägt danach alle freigegebenen Änderungen wieder ein.
   Passt eine Änderung nicht mehr, wird nichts geschrieben und die Stelle genannt. */
import { cp, readFile, readdir, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { hol, zerlege } from './daten.mjs';
import { GLEICH, SEITE, liesSeite, schreibInhalte } from './dateien.mjs';
import { wende } from '../kontrolle/public/gemeinsam/aendern.mjs';
const [fassung, projekt] = process.argv.slice(2), von = join(fassung ?? '', 'daten');
if (!projekt) { console.error('Aufruf: node werkzeug/nachziehen.mjs <neue Fassung> <Projektordner>'); process.exit(1); }
const teile = zerlege(await liesSeite(von)), ordner = join(projekt, 'aenderungen');
const alle = await Promise.all((await readdir(ordner).catch(() => [])).filter(f => f.endsWith('.json')).map(async f => JSON.parse(await readFile(join(ordner, f), 'utf8'))));
alle.sort((a, b) => a.freigabe.am.localeCompare(b.freigabe.am));
/* Zurückgenommenes und seine Rücknahme heben sich auf */
const weg = new Set(alle.flatMap(a => a.nimmt_zurueck ? [a.id, a.nimmt_zurueck] : []));
const gleich = (a, b) => JSON.stringify(a) === JSON.stringify(b), fehler = []; let neu = 0, da = 0;
for (const a of alle.filter(a => !weg.has(a.id))) {
  const o = teile.orte.get(a.ort)?.text;
  if (!o) { fehler.push(`${a.name}: Diesen Ort gibt es in der neuen Fassung nicht.`); continue; }
  const drin = s => { const x = hol(o, s.pfad); return s.art === 'setze' ? gleich(x, s.neu) : Array.isArray(x) && x.some(y => gleich(y, s.neu)); };
  const offen = a.schritte.filter(s => !drin(s));
  if (!offen.length) { da++; continue; }
  try { wende(o, offen); neu++; } catch (e) { fehler.push(`${a.name} (${a.id}): ${e.message}`); }
}
if (fehler.length) { console.error('Nichts geschrieben. Bitte von Hand klären:\n- ' + fehler.join('\n- ')); process.exit(1); }
await schreibInhalte(join(projekt, 'inhalte'), teile, await liesSeite(von, GLEICH));
for (const f of SEITE) { await rm(join(projekt, f), { recursive: true, force: true }); await cp(join(fassung, f), join(projekt, f), { recursive: true }); }
console.log(`${teile.orte.size} Orte übernommen, ${neu} Änderungen wieder eingetragen, ${da} waren schon enthalten`);
