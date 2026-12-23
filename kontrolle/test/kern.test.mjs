import test from 'node:test'; import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { starte } from './server.mjs';
import { heikel, belege } from '../public/gemeinsam/aendern.mjs';
const X = await starte(), { G, adresse } = X; test.after(() => X.zu());
const kopf = (k, o = adresse) => ({ cookie: k, origin: o, 'content-type': 'application/json' });
const hol = async (w, k = '') => { const r = await fetch(`${adresse}/api/${w}`, { headers: { cookie: k }, redirect: 'manual' }); return { s: r.status, r, d: await r.json().catch(() => null) }; };
const post = async (w, k, d, o) => { const r = await fetch(`${adresse}/api/${w}`, { method: 'POST', headers: kopf(k, o), body: JSON.stringify(d) }); return { s: r.status, r, d: await r.json() }; };
const kekse = r => r.headers.getSetCookie().map(c => c.split(';')[0]).filter(c => !c.endsWith('='));
async function melde(konto, { state } = {}) {
  G.konto = konto; const a = await hol('anmelden'), hin = kekse(a.r)[0], g = await fetch(a.r.headers.get('location'), { redirect: 'manual' });
  let z = new URL(g.headers.get('location')); if (state) z.searchParams.set('state', state);
  const r = await fetch(z, { headers: { cookie: hin }, redirect: 'manual' }); return { r, hin, k: kekse(r).find(c => c.startsWith('__Host-ws=')) ?? '' };
}
const DU = (await melde({ id: 1, login: 'erste' })).k, ZWEI = (await melde({ id: 2, login: 'zweite' })).k;
const ort = id => JSON.parse(G.datei('main', `inhalte/orte/${id}.json`));
const entwurf = async (k, id, schritte) => { const r = await post('entwurf', k, { ort: id, notiz: 'Test', schritte }); assert.equal(r.s, 201, JSON.stringify(r.d)); return (await hol('stand', k)).d.entwuerfe.find(x => x.id === r.d.id); };
const ausw = (...l) => ({ liste: l.map(x => ({ id: x.id, fassung: x.fassung })) });

test('Ohne Anmeldung gibt es nichts', async () => { for (const w of ['stand', 'ich', 'ort?id=abyei']) assert.equal((await hol(w)).s, 401); for (const w of ['entwurf', 'freigeben', 'ablehnen', 'ruecknehmen']) assert.equal((await post(w, '', {})).s, 401); });
test('Fremdes Konto, falscher state und fehlendes Cookie bleiben draußen', async () => {
  const f = await melde({ id: 99, login: 'erste' }); assert.equal(f.k, ''); assert.match(f.r.headers.get('location'), /#fehler-konto$/);
  const s = await melde({ id: 1, login: 'erste' }, { state: 'x' }); assert.equal(s.k, ''); assert.match(s.r.headers.get('location'), /#fehler-anmeldung$/);
  assert.match((await hol('zurueck?code=a&state=b')).r.headers.get('location'), /#fehler-anmeldung$/);
});
test('Cookie: geschützt, verändert ungültig, Anmelde-Cookie ist keine Sitzung', async () => {
  const { r, hin } = await melde({ id: 1, login: 'erste' }), c = r.headers.getSetCookie().find(c => c.startsWith('__Host-ws='));
  for (const x of ['HttpOnly', 'Secure', 'SameSite=Lax', 'Path=/']) assert.ok(c.includes(x)); assert.ok(!c.includes('ghu_'));
  const w = DU.slice(10); assert.equal((await hol('ich', '__Host-ws=' + w.slice(0, 40) + (w[40] === 'A' ? 'B' : 'A') + w.slice(41))).s, 401);
  assert.equal((await hol('ich', '__Host-ws=' + hin.split('=')[1])).s, 401); assert.equal((await hol('ich', DU)).s, 200);
});
test('Token und Geheimnisse stehen in keiner Antwort', async () => { for (const w of ['ich', 'stand', 'ort?id=gaza']) { const t = JSON.stringify((await hol(w, DU)).d); assert.ok(!/ghu_|geheim-app-nur-fuer-tests/.test(t)); } });
test('Fremde Seite kann nichts auslösen', async () => { assert.equal((await post('entwurf', DU, {}, 'https://boese.example')).s, 403); const r = await fetch(`${adresse}/api/freigeben`, { method: 'POST', headers: { cookie: DU, origin: adresse, 'content-type': 'text/plain' }, body: '{}' }); assert.equal(r.status, 403); });
test('Wer von der Liste fällt oder den Zugriff verliert, ist sofort draußen', async () => { X.neu({ ERLAUBT: '1' }); assert.equal((await hol('stand', ZWEI)).s, 401); X.neu({}); G.kein.add(2); assert.equal((await hol('stand', ZWEI)).s, 404); G.kein.delete(2); assert.equal((await hol('stand', ZWEI)).s, 200); });
test('Angezeigter Name kommt aus der Liste, sonst von GitHub', async () => {
  X.neu({ ERLAUBT: '1=shame, 2' }); assert.equal((await hol('ich', (await melde({ id: 1, login: 'erste' })).k)).d.name, 'shame'); assert.equal((await hol('ich', (await melde({ id: 2, login: 'zweite' })).k)).d.name, 'zweite');
  X.neu({ ERLAUBT: '=x, abc' }); assert.equal((await hol('ich', DU)).s, 401); X.neu({});
});
test('Leere Liste erlaubter Konten lässt niemanden hinein', async () => { X.neu({ ERLAUBT: '' }); assert.equal((await hol('ich', DU)).s, 401); X.neu({}); });
test('Ist die Freigabe beschränkt, kann die andere Person nur Entwürfe schreiben', async () => {
  X.neu({ FREIGABE: '1' }); const o = ort('haiti'), e = await entwurf(ZWEI, 'haiti', [{ art: 'setze', pfad: '/text/kurz', alt: o.text.kurz, neu: 'Vorschlag.' }]);
  assert.equal((await hol('ich', ZWEI)).d.frei, false); assert.equal((await hol('ich', DU)).d.frei, true);
  assert.equal((await post('freigeben', ZWEI, ausw(e))).s, 403); assert.equal((await post('ruecknehmen', ZWEI, { id: e.id })).s, 403); assert.equal(ort('haiti').text.kurz, o.text.kurz);
  assert.equal((await post('freigeben', DU, ausw(e))).s, 200); assert.equal(ort('haiti').text.kurz, 'Vorschlag.'); assert.equal((await post('ruecknehmen', DU, { id: e.id })).s, 200); X.neu({});
});
test('Stand zeigt alle Orte', async () => { const { d } = await hol('stand', DU); assert.equal(d.orte.length, 97); assert.ok(d.orte.every(o => o.land && o.stand && Number.isFinite(o.x) && Number.isFinite(o.y))); });

test('Entwurf ändert die Seite nicht, Freigabe durch die andere Person schon, Zurücknehmen stellt genau den alten Stand her', async () => {
  const vor = G.datei('main', 'inhalte/orte/abyei.json'), alt = ort('abyei').text.kurz;
  const e = await entwurf(DU, 'abyei', [{ art: 'setze', pfad: '/karte/kurz', alt, neu: 'Neuer Satz.' }]);
  assert.equal(e.schritte[0].pfad, '/text/kurz'); assert.equal(G.datei('main', 'inhalte/orte/abyei.json'), vor); assert.equal(e.von.name, 'erste');
  assert.equal((await post('freigeben', ZWEI, ausw(e))).s, 200); assert.equal(ort('abyei').text.kurz, 'Neuer Satz.');
  assert.ok(!G.liste('entwuerfe').some(f => f.includes(e.id)));
  assert.equal((await post('freigeben', ZWEI, ausw(e))).s, 409);
  const { d } = await hol('stand', DU); assert.equal(d.verlauf[0].freigabe.von.name, 'zweite');
  assert.equal((await post('ruecknehmen', DU, { id: e.id })).s, 200); assert.equal(G.datei('main', 'inhalte/orte/abyei.json'), vor); assert.equal((await post('ruecknehmen', DU, { id: e.id })).s, 409);
});
test('Quelle und Beleg zusammen, ohne Quelle abgelehnt, Zurücknehmen möglich', async () => {
  const o = ort('jemen'), n = Math.max(...o.text.quellen.map(q => q.n)) + 1, satz = { art: 'setze', pfad: '/text/stand', alt: o.text.stand, neu: o.text.stand + ` Neu [${n}].` }, q = { n, titel: 'T', hrsg: 'H', datum: '2026-12-23', url: 'https://example.org/a', typ: 'medien', kontext: 'K' };
  assert.equal((await post('entwurf', DU, { ort: 'jemen', schritte: [satz] })).s, 409);
  assert.equal((await post('entwurf', DU, { ort: 'jemen', schritte: [{ art: 'dazu', pfad: '/text/quellen', neu: { ...q, url: 'javascript:alert(1)' } }] })).s, 409);
  const vor = G.datei('main', 'inhalte/orte/jemen.json'), e = await entwurf(DU, 'jemen', [{ art: 'dazu', pfad: '/text/quellen', neu: q }, satz]);
  assert.equal((await post('freigeben', DU, ausw(e))).s, 200); assert.equal(belege(ort('jemen')).length, 0);
  assert.equal((await post('ruecknehmen', DU, { id: e.id })).s, 200); assert.equal(G.datei('main', 'inhalte/orte/jemen.json'), vor);
});
test('Gesperrte Stellen und falsche Werte', async () => {
  const o = ort('iran'), f = async s => (await post('entwurf', DU, { ort: 'iran', schritte: [s] })).s;
  for (const pfad of ['/id', '/text/id', '/karte/x', '/text/quellen/0/url', '/text/__proto__/x', '/text/constructor', '/text/verlauf']) assert.equal(await f({ art: 'setze', pfad, alt: null, neu: 'x' }), 409, pfad);
  assert.equal(await f({ art: 'setze', pfad: '/text/kurz', alt: o.text.kurz, neu: '' }), 409); assert.equal(await f({ art: 'setze', pfad: '/text/kurz', alt: o.text.kurz, neu: 5 }), 409);
  assert.equal(await f({ art: 'setze', pfad: '/text/stand_datum', alt: o.text.stand_datum, neu: '2026-02-31' }), 409); assert.equal(await f({ art: 'weg', pfad: '/text/quellen', alt: o.text.quellen.at(-1) }), 409); assert.equal(await f(null), 409);
  assert.equal((await post('entwurf', DU, { ort: '../x', schritte: [{}] })).s, 400);
});
test('Heikles nur einzeln, auch wenn jemand den Knopf umgeht', async () => {
  const o = ort('gaza'), p = ort('mali') , a = await entwurf(DU, 'gaza', [{ art: 'setze', pfad: '/karte/karte/tote', alt: o.karte.karte.tote, neu: 'Belegt: 5 Zivilisten.' }]), b = await entwurf(DU, 'mali', [{ art: 'setze', pfad: '/text/stand_datum', alt: p.text.stand_datum, neu: '2026-12-24' }]);
  assert.ok(a.heikel.includes('Opferzahl')); assert.deepEqual(b.heikel, []); assert.equal((await post('freigeben', DU, ausw(a, b))).s, 400); assert.equal((await post('ablehnen', DU, ausw(a))).s, 200); assert.equal(ort('gaza').karte.karte.tote, o.karte.karte.tote); assert.equal((await post('ablehnen', DU, ausw(b))).s, 200);
});
test('Geänderter Entwurf wird nicht blind freigegeben', async () => { const o = ort('haiti'), e = await entwurf(DU, 'haiti', [{ art: 'setze', pfad: '/text/kurz', alt: o.text.kurz, neu: 'Harmlos.' }]), f = `entwuerfe/${e.id}.json`, d = JSON.parse(G.datei('entwuerfe', f)); d.schritte[0].neu = 'Untergeschoben.'; G.setz('entwuerfe', f, JSON.stringify(d)); assert.equal((await post('freigeben', DU, ausw(e))).s, 409); assert.equal(ort('haiti').text.kurz, o.text.kurz); });
test('Speichern beide gleichzeitig, geht nichts verloren', async () => {
  const o = ort('mali'), s = ort('somalia'), e = await entwurf(DU, 'mali', [{ art: 'setze', pfad: '/text/kurz', alt: o.text.kurz, neu: 'Eins.' }]);
  G.stoer = () => { s.text.kurz = 'Zwei.'; G.setz('main', 'inhalte/orte/somalia.json', JSON.stringify(s)); };
  assert.equal((await post('freigeben', DU, ausw(e))).s, 200); assert.equal(ort('mali').text.kurz, 'Eins.'); assert.equal(ort('somalia').text.kurz, 'Zwei.');
  const x = ort('mali'), g = await entwurf(DU, 'mali', [{ art: 'setze', pfad: '/text/kurz', alt: 'Eins.', neu: 'Drei.' }]); G.stoer = () => { x.text.kurz = 'Anders.'; G.setz('main', 'inhalte/orte/mali.json', JSON.stringify(x)); };
  assert.equal((await post('freigeben', DU, ausw(g))).s, 409); assert.equal(ort('mali').text.kurz, 'Anders.');
});
test('Zwei Entwürfe zusammen', async () => { const l = []; for (const id of ['niger', 'togo-savanes']) { const o = ort(id); l.push(await entwurf(DU, id, [{ art: 'setze', pfad: '/text/stand_datum', alt: o.text.stand_datum, neu: '2026-12-24' }])); } assert.equal((await post('freigeben', ZWEI, ausw(...l))).s, 200); assert.equal(ort('togo-savanes').text.stand_datum, '2026-12-24'); assert.equal(ort('niger').text.stand_datum, '2026-12-24'); });
test('Heikel erkennt Zahlen, Leid und Schuld', () => { const h = (alt, neu, pfad = '/text/stand') => heikel([{ art: 'setze', pfad, alt, neu }]); assert.deepEqual(h('Es regnet.', 'Die Sonne scheint.'), []); assert.ok(h('Es waren 5.', 'Es waren 6.').includes('Zahl geändert')); assert.ok(h('a', 'Viele wurden getötet.').length); assert.ok(h('a', 'Die Armee ist verantwortlich.').includes('Schuldzuweisung')); assert.deepEqual(h('a [1]', 'a [2]'), []); });
test('Werkzeug und Kontrollseite benutzen denselben Code', () => assert.equal(readFileSync(new URL('../public/gemeinsam/daten.mjs', import.meta.url), 'utf8'), readFileSync(new URL('../../werkzeug/daten.mjs', import.meta.url), 'utf8')));
