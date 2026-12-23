/* node werkzeug/seite.mjs: baut die fertige Seite nach ausgabe/. Vercel ruft das bei jeder Änderung auf.
   Nur diese Dateien werden öffentlich. inhalte/, aenderungen/, werkzeug/ und kontrolle/ gehören nie dazu. */
import { fileURLToPath } from 'node:url';
import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { baue } from './daten.mjs';
import { SEITE, liesInhalte } from './dateien.mjs';
const wurzel = fileURLToPath(new URL('..', import.meta.url)), ziel = join(wurzel, 'ausgabe');
const { orte, gemeinsam, gleich } = await liesInhalte(join(wurzel, 'inhalte'));
const seite = { ...baue(orte, gemeinsam), ...gleich };
const text = JSON.stringify(seite), fehlt = [];
for (const f of new Set(text.match(/fotos\/[\w./-]+\.(?:jpg|webp|png)/g))) await readFile(join(wurzel, f)).catch(() => fehlt.push(f));
if (fehlt.length) { console.error('Fotos fehlen:', fehlt.slice(0, 5)); process.exit(1); }
await rm(ziel, { recursive: true, force: true }); await mkdir(join(ziel, 'daten'), { recursive: true });
for (const f of SEITE) await cp(join(wurzel, f), join(ziel, f), { recursive: true });
/* Kleiner Zugang zur Kontrollseite ganz unten. Er entsteht erst hier, damit ihn keine neue Fassung überschreibt. */
const UNTEN = '<nav class="unten"', html = await readFile(join(ziel, 'index.html'), 'utf8');
if (html.split(UNTEN).length !== 2) { console.error('Stelle für den Admin-Knopf nicht gefunden'); process.exit(1); }
await writeFile(join(ziel, 'index.html'), html.replace(UNTEN, () => '<style>.admin{margin:0;padding-block:20px;text-align:center}.admin a{display:inline-block;padding:12px 16px;font-size:14px;color:var(--leise)}@media(max-width:860px){.admin{padding-block:0 calc(66px + env(safe-area-inset-bottom))}}</style><p class="admin"><a href="/kontrolle" rel="nofollow">Admin</a></p>\n' + UNTEN));
await Promise.all(Object.entries(seite).map(([n, d]) => writeFile(join(ziel, 'daten', `${n}.json`), JSON.stringify(d))));
console.log(`${orte.size} Orte, fertig in ausgabe/`);
