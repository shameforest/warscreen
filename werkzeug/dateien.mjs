/* Liest und schreibt die Datensätze auf der Festplatte. */
import { mkdir, readFile, readdir, writeFile, rm } from 'node:fs/promises';
import { join } from 'node:path';

/* Aussehen und Technik der Seite, dazu Fotos */
export const SEITE = ['index.html', 'app.js', 'karten.js', 'teilen.js', 'qrcode.js', 'funktionen.css', 'logo.png', 'manifest.webmanifest', 'version.json', 'fotos', 'videos', 'schriften', 'zeichen'];
export const TEILE = ['index', 'orte', 'teilen', 'suche', 'bilder', 'verl'];
export const GLEICH = ['berichte', 'karte', 'marken', 'regionen', 'sbild', 'schicksal', 'zeit'];   // gelten für alle Orte, unverändert
const lies = async p => JSON.parse(await readFile(p, 'utf8'));
export const schoen = x => JSON.stringify(x, null, 1) + '\n';

export const liesSeite = async (ordner, namen = TEILE) =>
  Object.fromEntries(await Promise.all(namen.map(async n => [n, await lies(join(ordner, `${n}.json`))])));

export async function schreibInhalte(ziel, { orte, gemeinsam }, gleich) {
  for (const o of ['orte', 'bilder', 'gemeinsam']) { await rm(join(ziel, o), { recursive: true, force: true }); await mkdir(join(ziel, o), { recursive: true }); }
  await Promise.all([...orte].flatMap(([id, o]) => [
    writeFile(join(ziel, 'orte', `${id}.json`), schoen(o.text)),
    writeFile(join(ziel, 'bilder', `${id}.json`), JSON.stringify(o.bild) + '\n')]));
  await writeFile(join(ziel, 'gemeinsam', 'uebersicht.json'), schoen(gemeinsam));
  await Promise.all(GLEICH.map(n => writeFile(join(ziel, 'gemeinsam', `${n}.json`), JSON.stringify(gleich[n]) + '\n')));
}

export async function liesInhalte(ordner) {
  const gemeinsam = await lies(join(ordner, 'gemeinsam', 'uebersicht.json'));
  const namen = (await readdir(join(ordner, 'orte'))).map(f => f.replace(/\.json$/, ''));
  const orte = new Map(await Promise.all(namen.map(async id =>
    [id, { text: await lies(join(ordner, 'orte', `${id}.json`)), bild: await lies(join(ordner, 'bilder', `${id}.json`)) }])));
  return { orte, gemeinsam, gleich: await liesSeite(join(ordner, 'gemeinsam'), GLEICH) };
}
