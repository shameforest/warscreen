/* Zerlegt die Daten der Seite in einen Datensatz je Ort und setzt sie wieder zusammen.
   Steht derselbe Text an mehreren Stellen, bleibt er nur einmal stehen. Die anderen Stellen
   tragen einen Verweis: {"$": "/text/kurz"}. Wer den Text ändert, ändert ihn damit überall. */

/* Teile, die jeder Ort hat: Name im Datensatz, Datei der Seite */
export const TEXT = { text: 'orte', karte: 'index', teilen: 'teilen', suche: 'suche' };
export const BILD = { bilder: 'bilder', verlauf: 'verl' };
const KOPF = ['name', 'land', 'region', 'art', 'art2', 'kurz', 'stand_datum', 'beginn_jahr', 'alt', 'vl', 'vo', 'bekannt'];
const AUCH = { stand: 'stand_datum' };            // heißt beim Teilen anders
const LANG = 12;                                  // kürzere Texte gleichen sich oft nur zufällig

const obj = x => x !== null && typeof x === 'object';
const teil = k => String(k).replace(/~/g, '~0').replace(/\//g, '~1');
const teile = p => p.split('/').slice(1).map(s => s.replace(/~1/g, '/').replace(/~0/g, '~'));
export const istVerweis = x => obj(x) && !Array.isArray(x) && Object.keys(x).length === 1 && typeof x.$ === 'string';

export function hol(d, pfad) {
  let x = d;
  for (const t of teile(pfad)) {
    if (!obj(x) || !Object.hasOwn(x, t)) return undefined;
    x = x[t];
  }
  return x;
}

export function setz(d, pfad, wert) {
  const t = teile(pfad), letzt = t.pop();
  const x = t.reduce((a, k) => (obj(a) && Object.hasOwn(a, k) ? a[k] : undefined), d);
  if (!obj(x) || !Object.hasOwn(x, letzt)) throw Error(`Stelle nicht gefunden: ${pfad}`);
  x[letzt] = wert;
}

/* Besucht jeden Wert, der kein Objekt und keine Liste ist. */
export function blaetter(x, f, pfad = '') {
  if (!obj(x) || istVerweis(x)) return f(x, pfad);
  for (const k of Object.keys(x)) blaetter(x[k], f, `${pfad}/${teil(k)}`);
}

const ersetze = (x, f, pfad = '') => !obj(x) ? f(x, pfad)
  : Array.isArray(x) ? x.map((v, i) => ersetze(v, f, `${pfad}/${i}`))
  : Object.fromEntries(Object.entries(x).map(([k, v]) => [k, ersetze(v, f, `${pfad}/${teil(k)}`)]));

/* Nur ganze Sätze und Namen werden verknüpft. Quellen, Medien und Jahre gleichen sich oft,
   meinen aber Verschiedenes: Wer eine Quelle ändert, darf keine zweite mitändern. */
const ZIEL = /\/(satz|text|mehr|offen|kontext|warum|grund|worum|wo|menschen|bleibt|hinweis|anmerkung|womit|eigen|name|wer|kurz|will|wirkung|folgen)$/;

/* Innerhalb der Ortstexte nur Sätze, nie Quellenangaben oder Namen */
const INNEN = /^\/(?!quellen|deutsch_lesen|opfer).*\/(satz|beginn|hinweis|grund|womit|eigen|text|warum)$/;

/* Ein Ort: ersetzt Wiederholungen durch Verweise. */
export function verweise(ort) {
  const erst = new Map();
  for (const n of ['text', 'karte', 'teilen']) {
    const lang = n === 'text' ? 25 : LANG;
    ort[n] = ersetze(ort[n], (x, p) => {
      const k = p.slice(1), quelle = AUCH[k] ?? k;
      if (n !== 'text' && x !== null && KOPF.includes(quelle) && ort.text[quelle] === x) return { $: `/text/${quelle}` };
      if (typeof x !== 'string' || x.length < lang || /^(https?:|fotos\/)/.test(x)) return x;
      return n !== 'text' && erst.has(x) ? { $: erst.get(x) } : x;
    });
    /* erst nach dem Teil merken: innerhalb von text nur Sätze, die weiter vorn stehen */
    blaetter(ort[n], (x, p) => { if (typeof x === 'string' && x.length >= LANG && ZIEL.test(p) && !erst.has(x)) erst.set(x, `/${n}${p}`); });
    if (n === 'text') ort.text = ersetze(ort.text, (x, p) => typeof x === 'string' && x.length >= lang && INNEN.test(p) && erst.has(x) && erst.get(x) !== `/text${p}` ? { $: erst.get(x) } : x);
  }
  /* Paare, die zusammengehören, auch wenn der Text kurz ist */
  const paar = (o, k, pfad) => { if (typeof o[k] === 'string' && o[k] && hol(ort, pfad) === o[k]) o[k] = { $: pfad }; };
  for (const st of ort.teilen.st) {
    const i = ort.text.verlauf.stationen.findIndex((_, i) => st.s?.$ === `/text/verlauf/stationen/${i}/satz`);
    if (i >= 0) paar(st, 'j', `/text/verlauf/stationen/${i}/jahr`);
  }
  for (const t of ort.teilen.tote) {
    const k = { 'Zivilisten': 'zivil', 'Soldaten und Kämpfer': 'soldaten', 'Nicht zuzuordnen': 'unklar' }[t.k];
    if (k) { paar(t, 't', `/text/eckdaten/${k}/text`); paar(t, 'h', `/text/eckdaten/${k}/hinweis`); }
  }
  paar(ort.teilen, 'totst', '/text/eckdaten/stand');
  paar(ort.karte.karte, 'seit', '/text/eckdaten/beginn/text');
  paar(ort.teilen, 'seit', '/text/eckdaten/beginn/text');
  /* Verweise zeigen immer auf echten Text, nie auf einen weiteren Verweis */
  blaetter(ort, (x, p) => { if (istVerweis(x) && obj(hol(ort, x.$))) throw Error(`${ort.id}: ${p} zeigt auf einen Verweis`); });
  return ort;
}

/* Setzt die Verweise eines Ortes wieder ein. */
export function aufloesen(ort) {
  const tief = (x, pfad) => {
    if (!obj(x)) return x;
    if (istVerweis(x)) {
      const z = hol(ort, x.$);
      if (z === undefined || obj(z)) throw Error(`${ort.id}: Verweis ohne Ziel, ${pfad} auf ${x.$}`);
      return z;
    }
    return Array.isArray(x) ? x.map((v, i) => tief(v, `${pfad}/${i}`)) : Object.fromEntries(Object.entries(x).map(([k, v]) => [k, tief(v, `${pfad}/${k}`)]));
  };
  return tief(ort, '');
}

/* seite: {index, orte, teilen, suche, bilder, verl} -> {orte: Map(id -> {text, bild}), gemeinsam} */
export function zerlege(seite) {
  const ids = seite.index.orte.map(o => o.id), je = liste => Object.fromEntries(liste.map(o => [o.id, o]));
  const quelle = { ...seite, index: je(seite.index.orte), teilen: je(seite.teilen) };
  const orte = new Map(), reihe = {};
  for (const [, f] of [...Object.entries(TEXT), ...Object.entries(BILD)]) {
    const r = f === 'index' ? ids : f === 'teilen' ? seite.teilen.map(o => o.id) : Object.keys(quelle[f]);
    for (const id of r) if (!ids.includes(id)) throw Error(`${f}: unbekannter Ort ${id}`);
    reihe[f] = r;
  }
  for (const id of ids) {
    const text = { id }, bild = { id };
    for (const [n, f] of Object.entries(TEXT)) if (Object.hasOwn(quelle[f], id)) text[n] = structuredClone(quelle[f][id]);
    for (const [n, f] of Object.entries(BILD)) if (Object.hasOwn(quelle[f], id)) bild[n] = quelle[f][id];
    orte.set(id, { text: verweise(text), bild });
  }
  /* „Wer hilft wem?“ erzählt Sätze aus den Orten nach: auch hier nur ein Verweis */
  const misch = seite.index.misch.map(m => ({ ...m, l: m.l.map(z => {
    const wo = new Map();
    blaetter(orte.get(z.ort).text.text.verlauf, (x, p) => { if (typeof x === 'string' && x.length >= LANG && !wo.has(x)) wo.set(x, `/text/verlauf${p}`); });
    return ersetze(z, x => typeof x === 'string' && wo.has(x) ? { $: wo.get(x) } : x);
  }) }));
  return { orte, gemeinsam: { reihe, stand: seite.index.stand, misch, summen: seite.index.summen, felder: Object.keys(seite.index) } };
}

export function baue(orte, g) {
  const fertig = new Map([...orte].map(([id, o]) => [id, { t: aufloesen(o.text), b: o.bild }]));
  const je = (f, n, wo) => Object.fromEntries(g.reihe[f].map(id => [id, fertig.get(id)[wo][n]]));
  const misch = g.misch.map(m => ({ ...m, l: m.l.map(z => {
    const { id, ...ort } = fertig.get(z.ort).t;
    return aufloesen({ id: `Wer hilft wem? ${m.name}`, z, ...ort }).z;
  }) }));
  const kopf = { stand: g.stand, orte: Object.values(je('index', 'karte', 't')), misch, summen: g.summen };
  return {
    index: Object.fromEntries(g.felder.map(f => [f, kopf[f]])),
    orte: je('orte', 'text', 't'), teilen: Object.values(je('teilen', 'teilen', 't')), suche: je('suche', 'suche', 't'),
    bilder: je('bilder', 'bilder', 'b'), verl: je('verl', 'verlauf', 'b'),
  };
}
