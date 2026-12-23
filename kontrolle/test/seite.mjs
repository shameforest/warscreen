/* Klickt die Kontrollseite durch, in vier Größen. Braucht Playwright: PLAYWRIGHT=<node_modules-Ordner> BILDER=<Ordner> node test/seite.mjs */
import { createRequire } from 'node:module'; import assert from 'node:assert/strict';
import { starte } from './server.mjs';
const { chromium } = createRequire(process.env.PLAYWRIGHT ?? import.meta.url)('playwright');
const b = await chromium.launch(), bild = (p, n) => process.env.BILDER && p.screenshot({ path: `${process.env.BILDER}/${n}.jpg`, type: 'jpeg', quality: 70 });
const lauf = async ([name, w, h]) => {
  const X = await starte(), fehler = [];
  const seite = async konto => { const c = await b.newContext({ viewport: { width: w, height: h } }), p = await c.newPage(); p.setDefaultTimeout(8000); p.on('pageerror', e => fehler.push(e.message)); p.on('console', m => m.type() === 'error' && !/ 40[19] /.test(m.text()) && fehler.push(m.text())); await p.goto(X.adresse); await bild(p, name + '-tor'); X.G.konto = konto; await p.click('a.btn'); await p.waitForSelector('.karte'); return p; };
  const breit = async (p, wo) => { const x = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (x > 0) fehler.push(`${wo}: ${x} px zu breit`); await bild(p, `${name}-${wo}`); };
  const geh = (p, k) => p.click(`:is(#nav,#unten) a[href="#${k}"]:visible`);
  const p = await seite({ id: 1, login: 'erste' }); await breit(p, 'zentrale');
  await geh(p, 'orte'); await p.fill('#su', 'abyei'); await breit(p, 'orte'); await p.click('#ol a');
  await p.waitForSelector('.st'); await breit(p, 'ort');
  const z = p.locator('.st[data-p="/text/kurz"]'); await z.locator('[data-auf]').click(); await z.locator('textarea').fill('Ein neuer Satz <b>mit</b> "Zeichen" & 12 Toten.'); await bild(p, name + '-aendern'); await z.locator('[data-ok]').click();
  await p.click('.st[data-p="/text/kurz"] [data-auf]'); await p.click('.st[data-p="/text/kurz"] [data-ab]');
  await p.click('#qd summary'); for (const [k, v] of Object.entries({ url: 'https://example.org/x', titel: 'Probe', hrsg: 'Verlag', datum: '2026-12-23', kontext: 'Zum Testen' })) await p.fill(`#qf [name=${k}]`, v); await breit(p, 'quelle'); await p.click('#qf button'); await p.waitForTimeout(400);
  if (await p.isVisible('#mini button')) await p.click('#mini button'); await p.fill('#no', 'Nur ein Test'); await p.click('#he'); await breit(p, 'leiste'); await p.click('#sp'); await p.waitForSelector('[data-ja]'); await breit(p, 'freigaben');
  assert.equal(await p.locator('main b').filter({ hasText: /^mit$/ }).count(), 0); assert.match(await p.textContent('main ins'), /Ein|Satz|neuer/);
  const q = await seite({ id: 2, login: 'zweite' }); await geh(q, 'freigaben'); await q.click('[data-ja]'); await q.getByText('Alles erledigt').waitFor();
  assert.match(JSON.parse(X.G.datei('main', 'inhalte/orte/abyei.json')).text.kurz, /<b>mit/);
  await p.click('[data-ja]'); await p.getByText('schon erledigt').waitFor(); await p.getByText('Alles erledigt').waitFor();
  await geh(q, 'verlauf'); await breit(q, 'verlauf'); await q.click('[data-zu]'); await breit(q, 'frage'); await q.click('#dj'); await q.getByText('Diese Änderung wurde zurückgenommen.').waitFor();
  assert.match(JSON.parse(X.G.datei('main', 'inhalte/orte/abyei.json')).text.kurz, /^Sudan und Südsudan/);
  await geh(q, 'mein-bereich'); await breit(q, 'mein-bereich'); await q.click('#ab'); await q.waitForSelector('.tor'); await q.reload(); await q.waitForSelector('.tor');
  X.zu(); console.log(name, fehler.length ? fehler : 'in Ordnung'); return fehler.length;
};
const r = await Promise.all([['klein', 340, 640], ['handy', 390, 844], ['tablet', 820, 1180], ['pc', 1440, 900]].map(lauf)); await b.close(); process.exit(r.some(Boolean) ? 1 : 0);
