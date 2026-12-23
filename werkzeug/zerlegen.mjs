/* node werkzeug/zerlegen.mjs <daten-Ordner der Seite> <Ziel inhalte> */
import { zerlege } from './daten.mjs';
import { GLEICH, liesSeite, schreibInhalte } from './dateien.mjs';
const [von, nach] = process.argv.slice(2);
if (!nach) { console.error('Aufruf: node werkzeug/zerlegen.mjs <daten-Ordner> <inhalte-Ordner>'); process.exit(1); }
const teile = zerlege(await liesSeite(von));
await schreibInhalte(nach, teile, await liesSeite(von, GLEICH));
console.log(`${teile.orte.size} Orte in ${nach} abgelegt`);
