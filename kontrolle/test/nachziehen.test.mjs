import { fileURLToPath } from 'node:url';
import test from 'node:test'; import assert from 'node:assert/strict';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { join } from 'node:path'; import { spawnSync } from 'node:child_process';
import { SEITE } from '../../werkzeug/dateien.mjs';
const w = fileURLToPath(new URL('../..', import.meta.url)), node = (...a) => spawnSync('node', a, { encoding: 'utf8' });
const aufbau = () => { const d = mkdtempSync(join(tmpdir(), 'nz-')); cpSync(join(w, 'inhalte'), join(d, 'inhalte'), { recursive: true }); mkdirSync(join(d, 'aenderungen')); mkdirSync(join(d, 'neu')); for (const f of SEITE) writeFileSync(join(d, 'neu', f), f); assert.equal(node(join(w, 'werkzeug/bauen.mjs'), join(d, 'inhalte'), join(d, 'neu/daten')).status, 0); return d; };
const lies = (d, id) => JSON.parse(readFileSync(join(d, `inhalte/orte/${id}.json`))), am = i => ({ am: `2026-12-24T0${i}:00:00Z`, von: {} });
const leg = (d, a) => writeFileSync(join(d, `aenderungen/${a.id}.json`), JSON.stringify(a)), zieh = d => node(join(w, 'werkzeug/nachziehen.mjs'), join(d, 'neu'), d);
test('Freigegebene Änderungen überleben eine neue Fassung, auch beim zweiten Mal', () => {
  const d = aufbau(), o = lies(d, 'mali'); leg(d, { id: 'a', ort: 'mali', name: 'Mali', freigabe: am(1), schritte: [{ art: 'setze', pfad: '/text/kurz', alt: o.text.kurz, neu: 'Neu.' }] });
  leg(d, { id: 'b', ort: 'gaza', name: 'Gaza', freigabe: am(2), schritte: [{ art: 'setze', pfad: '/text/kurz', alt: lies(d, 'gaza').text.kurz, neu: 'Weg.' }] }); leg(d, { id: 'c', ort: 'gaza', name: 'Gaza', nimmt_zurueck: 'b', freigabe: am(3), schritte: [] });
  for (let i = 0; i < 2; i++) { const r = zieh(d); assert.equal(r.status, 0, r.stderr); assert.equal(lies(d, 'mali').text.kurz, 'Neu.'); assert.notEqual(lies(d, 'gaza').text.kurz, 'Weg.'); }
  assert.equal(node(join(w, 'werkzeug/bauen.mjs'), join(d, 'inhalte'), join(d, 'neu/daten')).status, 0); assert.match(zieh(d).stdout, /1 waren schon enthalten/);
  const D = n => JSON.parse(readFileSync(join(d, `neu/daten/${n}.json`))); assert.equal(D('orte').mali.kurz, 'Neu.'); assert.equal(D('index').orte.find(x => x.id === 'mali').kurz, 'Neu.');
});
test('Widerspruch: nichts wird geschrieben, die Stelle wird genannt', () => {
  const d = aufbau(), vor = readFileSync(join(d, 'inhalte/orte/mali.json'), 'utf8'); leg(d, { id: 'a', ort: 'mali', name: 'Mali', freigabe: am(1), schritte: [{ art: 'setze', pfad: '/text/kurz', alt: 'ganz anders', neu: 'Neu.' }] });
  const r = zieh(d); assert.equal(r.status, 1); assert.match(r.stderr, /Mali/); assert.equal(readFileSync(join(d, 'inhalte/orte/mali.json'), 'utf8'), vor);
});
