/* Alle Antworten des Servers. Nimmt eine Anfrage und gibt eine Antwort zurück (Web-Standard Request/Response). */
import { randomBytes } from 'node:crypto';
import { aufloesen, hol } from '../public/gemeinsam/daten.mjs';
import { auchHier, aenderbar, heikel, umgekehrt, wende, ziel } from '../public/gemeinsam/aendern.mjs';
import { Fehler, projekt } from './github.mjs';
import { abdruck, auf, cookie, gleich, kekse, zu, zufall } from './sitzung.mjs';

const SITZUNG = '__Host-ws', HIN = '__Host-ws-hin', STUNDEN = 8, ZWEIG = 'entwuerfe';
const schoen = x => JSON.stringify(x, null, 1) + '\n';
const antwort = (status, daten, kopf = {}) => new Response(daten === null ? null : JSON.stringify(daten), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', ...kopf } });
const KENNUNG = /^\d{8}-\d{6}-[0-9a-f]{8}$/, ORT = /^[a-z0-9-]{2,60}$/;
const kennung = () => new Date().toISOString().replace(/[-:]/g, '').replace('T', '-').slice(0, 15) + '-' + randomBytes(4).toString('hex');

export function kontrolle(env) {
  const adresse = new URL(env.ADRESSE).origin, web = env.GITHUB_WEB ?? 'https://github.com', api = env.GITHUB_API ?? 'https://api.github.com';
  /* Nummer des GitHub-Kontos, dahinter auf Wunsch der Name, den die Kontrollseite zeigt: 123=anna, 456 */
  const erlaubt = new Map((env.ERLAUBT ?? '').split(',').map(s => s.split('=').map(t => t.trim())).filter(([nr]) => /^\d+$/.test(nr)));
  /* Wer veröffentlichen darf. Leer heißt: alle Erlaubten. Vercel baut im kostenlosen Tarif bei privaten Projekten
     nur, was der Besitzer selbst nach GitHub schreibt. */
  const frei = new Set((env.FREIGABE ?? '').split(',').map(s => s.trim()).filter(Boolean)), darf = ich => !frei.size || frei.has(String(ich.id));
  const nurFrei = ich => { if (!darf(ich)) throw new Fehler(403, 'Veröffentlichen kann nur, wem die Website bei Vercel gehört. Deine Entwürfe sind gespeichert und warten auf die Freigabe.'); };
  const start = (fehler, kekse = []) => { const h = new Headers({ location: `${adresse}/${fehler ? '#fehler-' + fehler : ''}`, 'cache-control': 'no-store' }); for (const k of kekse) h.append('set-cookie', k); return new Response(null, { status: 302, headers: h }); };

  const wege = {
    'GET anmelden'() {
      const state = zufall(), pruef = zufall(), u = new URL(`${web}/login/oauth/authorize`);
      u.search = new URLSearchParams({ client_id: env.GITHUB_CLIENT_ID, redirect_uri: `${adresse}/api/zurueck`, state, code_challenge: abdruck(pruef), code_challenge_method: 'S256', allow_signup: 'false' });
      return new Response(null, { status: 302, headers: { location: u.href, 'cache-control': 'no-store', 'set-cookie': cookie(HIN, zu({ state, pruef }, env.GITHUB_CLIENT_SECRET, 'hin', 600), 600) } });
    },

    async 'GET zurueck'(req, url, k) {
      const weg = cookie(HIN, '', 0), h = auf(k[HIN] ?? '', env.GITHUB_CLIENT_SECRET, 'hin');
      if (!h || !gleich(h.state, url.searchParams.get('state') ?? '') || !url.searchParams.get('code')) return start('anmeldung', [weg]);
      const r = await fetch(`${web}/login/oauth/access_token`, { method: 'POST', headers: { accept: 'application/json', 'content-type': 'application/json' }, body: JSON.stringify({ client_id: env.GITHUB_CLIENT_ID, client_secret: env.GITHUB_CLIENT_SECRET, code: url.searchParams.get('code'), redirect_uri: `${adresse}/api/zurueck`, code_verifier: h.pruef }), signal: AbortSignal.timeout(15000) });
      const t = r.ok ? await r.json() : {};
      if (!t.access_token) return start('anmeldung', [weg]);
      const w = await fetch(`${api}/user`, { headers: { authorization: `Bearer ${t.access_token}`, accept: 'application/vnd.github+json', 'user-agent': 'kontrollseite' }, signal: AbortSignal.timeout(15000) });
      const wer = w.ok ? await w.json() : {};
      /* Die Nummer des Kontos bleibt gleich, ein Name könnte den Besitzer wechseln. */
      if (!erlaubt.has(String(wer.id))) return start('konto', [weg]);
      const dauer = Math.min(STUNDEN * 3600, t.expires_in ?? STUNDEN * 3600);
      return start('', [weg, cookie(SITZUNG, zu({ token: t.access_token, id: wer.id, name: erlaubt.get(String(wer.id)) || wer.login }, env.GITHUB_CLIENT_SECRET, 'sitzung', dauer), dauer)]);
    },

    'POST abmelden': () => antwort(200, {}, { 'set-cookie': cookie(SITZUNG, '', 0) }),
    'GET ich': (req, url, k, ich) => antwort(200, { name: ich.name, bis: ich.bis, frei: darf(ich) }),

    async 'GET stand'(req, url, k, ich, p) {
      const [haupt, neben] = await Promise.all([p.zweig('main'), p.zweig(ZWEIG)]);
      const [orte, berichte, entw, verlauf] = await Promise.all([p.alle(haupt, 'inhalte/orte'), p.lies(haupt, 'inhalte/gemeinsam/berichte.json'), p.alle(neben, 'entwuerfe'), p.alle(haupt, 'aenderungen')]);
      const neuste = {};
      for (const b of berichte.berichte) for (const o of b.o) if (!neuste[o] || b.d > neuste[o].d) neuste[o] = { d: b.d, t: b.t, q: b.q, u: b.u };
      const je = new Map([...orte.values()].map(o => [o.id, o]));
      const liste = [...verlauf.values()].sort((a, b) => b.freigabe.am.localeCompare(a.freigabe.am));
      const zurueck = new Set(liste.map(v => v.nimmt_zurueck).filter(Boolean));
      return antwort(200, {
        orte: [...orte.values()].map(({ id, text: t, karte }) => ({ id, land: t.vl, ort: t.vo ?? '', x: hol({ karte }, '/karte/x'), y: karte.y, stand: t.stand_datum, neu: neuste[id]?.d > t.stand_datum ? neuste[id] : null })),
        entwuerfe: [...entw].filter(([, e]) => !haupt.dateien.has(`aenderungen/${e.id}.json`)).map(([f, e]) => ({ ...e, fassung: neben.dateien.get(f), heikel: heikel(e.schritte), auch: auchHier(je.get(e.ort), e.schritte), passt: passt(je.get(e.ort), e.schritte) })).sort((a, b) => b.am.localeCompare(a.am)),
        verlauf: liste.slice(0, 200).map(v => ({ ...v, zurueckgenommen: zurueck.has(v.id) })),
      });
    },

    async 'GET ort'(req, url, k, ich, p) {
      const id = url.searchParams.get('id') ?? '';
      if (!ORT.test(id)) throw new Fehler(400, 'Diesen Ort gibt es nicht.');
      return antwort(200, { ort: await p.lies(await p.zweig('main'), `inhalte/orte/${id}.json`) });
    },

    async 'POST entwurf'(req, url, k, ich, p, d) {
      if (!ORT.test(d.ort ?? '') || !Array.isArray(d.schritte) || !d.schritte.length || d.schritte.length > 40) throw new Fehler(400, 'Der Entwurf ist unvollständig.');
      const notiz = String(d.notiz ?? '').trim().slice(0, 500);
      const haupt = await p.zweig('main'), ort = structuredClone(await p.lies(haupt, `inhalte/orte/${d.ort}.json`));
      const name = ort.text.name;
      const schritte = d.schritte.map(s => s?.art === 'setze' ? { art: 'setze', pfad: ziel(ort, String(s.pfad)), alt: s.alt, neu: s.neu } : { art: 'dazu', pfad: String(s?.pfad), neu: s?.neu });
      versuch(() => wende(ort, schritte));
      const e = { id: kennung(), ort: d.ort, name, am: new Date().toISOString(), von: { id: ich.id, name: ich.name }, notiz, schritte };
      await wieder(async () => p.schreib(await p.zweig(ZWEIG), { [`entwuerfe/${e.id}.json`]: schoen(e) }, `Entwurf: ${name}`));
      return antwort(201, { id: e.id });
    },

    /* {liste: [{id, fassung}]}: gilt nur für genau die Fassung, die angezeigt wurde */
    async 'POST freigeben'(req, url, k, ich, p, d) {
      nurFrei(ich);
      const liste = pruefListe(d.liste);
      const neben = await p.zweig(ZWEIG), entw = [];
      for (const { id, fassung } of liste) {
        const f = `entwuerfe/${id}.json`;
        if (neben.dateien.get(f) !== fassung) throw new Fehler(409, 'Der Entwurf hat sich geändert oder ist schon erledigt. Bitte neu ansehen.');
        entw.push(await p.lies(neben, f));
      }
      if (entw.length > 1 && entw.some(e => heikel(e.schritte).length)) throw new Fehler(400, 'Heikle Änderungen müssen einzeln freigegeben werden.');
      await wieder(async () => {
        const haupt = await p.zweig('main'), orte = {}, neu = {};
        for (const e of [...entw].sort((a, b) => a.am.localeCompare(b.am))) {
          if (haupt.dateien.has(`aenderungen/${e.id}.json`)) throw new Fehler(409, 'Dieser Entwurf ist schon freigegeben.');
          const f = `inhalte/orte/${e.ort}.json`, o = orte[f] ??= structuredClone(await p.lies(haupt, f));
          versuch(() => wende(o, e.schritte), `${e.name}: `);
          aufloesen(o);
          neu[`aenderungen/${e.id}.json`] = schoen({ ...e, freigabe: { am: new Date().toISOString(), von: { id: ich.id, name: ich.name } } });
        }
        for (const [f, o] of Object.entries(orte)) neu[f] = schoen(o);
        await p.schreib(haupt, neu, entw.length === 1 ? `Freigegeben: ${entw[0].name}` : `${entw.length} Änderungen freigegeben`);
      });
      /* Bleibt ein Entwurf hier liegen, zählt trotzdem der Verlauf: Er wird nicht mehr angezeigt. */
      await raeumAuf(p, liste, 'Freigegebene Entwürfe entfernt').catch(() => {});
      return antwort(200, { anzahl: entw.length });
    },

    async 'POST ablehnen'(req, url, k, ich, p, d) {
      const liste = pruefListe(d.liste);
      await raeumAuf(p, liste, 'Entwurf abgelehnt', true);
      return antwort(200, { anzahl: liste.length });
    },

    async 'POST ruecknehmen'(req, url, k, ich, p, d) {
      nurFrei(ich);
      if (!KENNUNG.test(d.id ?? '')) throw new Fehler(400, 'Diese Änderung gibt es nicht.');
      await wieder(async () => {
        const haupt = await p.zweig('main'), v = await p.lies(haupt, `aenderungen/${d.id}.json`);
        const schon = [...(await p.alle(haupt, 'aenderungen')).values()].some(x => x.nimmt_zurueck === v.id);
        if (schon) throw new Fehler(409, 'Diese Änderung ist schon zurückgenommen.');
        const f = `inhalte/orte/${v.ort}.json`, o = structuredClone(await p.lies(haupt, f)), schritte = umgekehrt(v.schritte), jetzt = new Date().toISOString(), wer = { id: ich.id, name: ich.name };
        versuch(() => wende(o, schritte, { ruecknahme: true }));
        const n = { id: kennung(), ort: v.ort, name: v.name, am: jetzt, von: wer, notiz: '', nimmt_zurueck: v.id, schritte, freigabe: { am: jetzt, von: wer } };
        await p.schreib(haupt, { [f]: schoen(o), [`aenderungen/${n.id}.json`]: schoen(n) }, `Zurückgenommen: ${v.name}`);
      });
      return antwort(200, {});
    },
  };

  const versuch = (f, vor = '') => { try { return f(); } catch (e) { throw new Fehler(409, vor + e.message); } };
  const passt = (ort, schritte) => { if (!ort) return 'Diesen Ort gibt es nicht mehr.'; try { wende(structuredClone(ort), schritte); return ''; } catch (e) { return e.message; } };
  const pruefListe = l => { if (!Array.isArray(l) || !l.length || l.length > 100 || l.some(x => !KENNUNG.test(x?.id ?? '') || !/^[0-9a-f]{40}$/.test(x?.fassung ?? '')) || new Set(l.map(x => x.id)).size !== l.length) throw new Fehler(400, 'Die Auswahl ist unvollständig.'); return l; };
  /* Speichern zwei gleichzeitig, wird mit dem neuen Stand noch einmal geprüft und geschrieben. */
  async function wieder(f) { for (let i = 0; ; i++) try { return await f(); } catch (e) { if (!(e.status === 409 && e.message === 'Jemand hat gleichzeitig gespeichert.') || i >= 3) throw e; await new Promise(r => setTimeout(r, 200 * (i + 1))); } }
  const raeumAuf = (p, liste, text, streng) => wieder(async () => {
    const z = await p.zweig(ZWEIG), da = liste.filter(x => z.dateien.get(`entwuerfe/${x.id}.json`) === x.fassung);
    if (streng && da.length !== liste.length) throw new Fehler(409, 'Der Entwurf hat sich geändert oder ist schon erledigt. Bitte neu ansehen.');
    if (da.length) await p.schreib(z, Object.fromEntries(da.map(x => [`entwuerfe/${x.id}.json`, null])), text);
  });

  return async function (req) {
    try {
      const url = new URL(req.url), name = url.searchParams.get('weg') ?? url.pathname.replace(/^\/api\/?/, ''), f = wege[`${req.method} ${name}`];
      if (!f) return antwort(404, { fehler: 'Das gibt es hier nicht.' });
      const k = kekse(req.headers.get('cookie'));
      if (name === 'anmelden' || name === 'zurueck') return await f(req, url, k);
      let daten = {};
      if (req.method === 'POST') {
        /* Nur unsere eigene Seite darf etwas auslösen. */
        if (req.headers.get('origin') !== adresse || !/^application\/json\b/.test(req.headers.get('content-type') ?? '')) return antwort(403, { fehler: 'Diese Anfrage kam nicht von der Kontrollseite.' });
        const t = await req.text();
        if (t.length > 200000) return antwort(413, { fehler: 'Das ist zu viel auf einmal.' });
        try { daten = JSON.parse(t || '{}'); } catch { daten = null; }
        if (!daten || typeof daten !== 'object') return antwort(400, { fehler: 'Die Anfrage ist unvollständig.' });
      }
      if (name === 'abmelden') return f();
      const ich = auf(k[SITZUNG] ?? '', env.GITHUB_CLIENT_SECRET, 'sitzung');
      /* Bei jeder Anfrage neu geprüft: Wer von der Liste fällt, ist sofort draußen. */
      if (!ich || !erlaubt.has(String(ich.id))) return antwort(401, { fehler: 'Bitte melde dich an.' }, k[SITZUNG] ? { 'set-cookie': cookie(SITZUNG, '', 0) } : {});
      return await f(req, url, k, ich, projekt({ api, repo: env.REPO, token: ich.token }), daten);
    } catch (e) {
      if (e instanceof Fehler) return antwort(e.status, { fehler: e.message }, e.status === 401 ? { 'set-cookie': cookie(SITZUNG, '', 0) } : {});
      console.error(e.name, e.message);     // nie Kopfzeilen oder Cookies
      return antwort(500, { fehler: 'Das hat nicht geklappt. Bitte versuche es noch einmal.' });
    }
  };
}
