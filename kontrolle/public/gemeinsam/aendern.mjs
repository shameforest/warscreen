/* Änderungen an einem Ort: prüfen, anwenden, rückgängig machen. Läuft auf dem Server und im Browser gleich.
   Eine Änderung besteht aus Schritten:
   {art:'setze', pfad, alt, neu}   ersetzt einen Text
   {art:'dazu', pfad, neu}         hängt eine Quelle oder einen Beleg hinten an
   {art:'weg', pfad, alt}          nimmt den letzten Eintrag wieder weg (nur für Rückgängig) */
import { blaetter, hol, istVerweis, setz } from './daten.mjs';

const gleich = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const FEST = /\/(id|k|typ|nr|url|u|x|y|lat|lon|art|art2|krise|region|farbe|quelle|ab)$/;
const TAG = /^\d{4}-\d{2}-\d{2}$/;
const DATUM = /^\d{4}(-\d{2}(-\d{2})?)?$/;
export const QUELLARTEN = ['medien', 'un', 'ngo', 'forschung', 'staat', 'betroffene', 'gericht'];
export const QUELLFELDER = ['titel', 'hrsg', 'datum', 'url', 'typ', 'kontext'];

/* Ein Verweis führt zu dem Text, der wirklich geändert wird. */
export const ziel = (ort, pfad) => { const x = hol(ort, pfad); return istVerweis(x) ? x.$ : pfad; };

export const aenderbar = (ort, pfad) => {
  if (!/^\/(text|karte\/karte)\//.test(pfad) || FEST.test(pfad) || /^\/text\/(quellen|deutsch_lesen|echo|status)\//.test(pfad)) return false;
  const x = hol(ort, pfad);
  return typeof x === 'string' || (/^\/text\/eckdaten\/(zivil|soldaten|unklar)\/(von|bis)$/.test(pfad) && (x === null || typeof x === 'number'));
};

const echterTag = s => TAG.test(s) && !Number.isNaN(Date.parse(s)) && new Date(s).toISOString().startsWith(s);
export function pruefeQuelle(q, n) {
  if (!q || typeof q !== 'object') return 'Die Quelle fehlt.';
  if (!gleich(Object.keys(q), ['n', ...QUELLFELDER])) return 'Die Quelle hat falsche Felder.';
  if (q.n !== n) return 'Die Nummer der Quelle passt nicht mehr. Bitte neu laden.';
  for (const f of QUELLFELDER) if (typeof q[f] !== 'string' || !q[f].trim() || q[f].length > 600) return `Bei der Quelle fehlt: ${{ titel: 'Titel', hrsg: 'Herausgeber', datum: 'Datum', url: 'Adresse', typ: 'Art', kontext: 'Einordnung' }[f]}`;
  if (!QUELLARTEN.includes(q.typ)) return 'Diese Art von Quelle gibt es nicht.';
  if (!DATUM.test(q.datum)) return 'Das Datum der Quelle braucht die Form 2026-12-23.';
  try { if (!/^https?:$/.test(new URL(q.url).protocol)) throw 0; } catch { return 'Die Adresse der Quelle ist keine gültige Webadresse.'; }
  return '';
}

/* Verändert ort. Wirft einen verständlichen Fehler, sobald etwas nicht passt. */
export function wende(ort, schritte, { ruecknahme = false } = {}) {
  for (const s of schritte) {
    const da = hol(ort, s.pfad);
    if (s.art === 'setze') {
      if (!aenderbar(ort, s.pfad)) throw Error('Diese Stelle lässt sich hier nicht ändern.');
      if (!gleich(da, s.alt)) throw Error('Der Text wurde inzwischen von jemand anderem geändert. Bitte neu ansehen.');
      if (typeof da === 'string' ? typeof s.neu !== 'string' : s.neu !== null && !(Number.isInteger(s.neu) && s.neu >= 0)) throw Error('Hier passt nur dieselbe Art von Angabe wie vorher.');
      if (typeof s.neu === 'string' && !ruecknahme) {
        if (da.trim() && !s.neu.trim()) throw Error('Der Text darf nicht leer sein.');
        if (s.neu.length > 6000) throw Error('Der Text ist zu lang.');
        if (/_datum$|\/stand$/.test(s.pfad) && TAG.test(da) && !echterTag(s.neu)) throw Error('Das Datum braucht die Form 2026-12-23.');
      }
      setz(ort, s.pfad, s.neu);
    } else if (s.art === 'dazu' && Array.isArray(da)) {
      if (s.pfad === '/text/quellen') { const f = pruefeQuelle(s.neu, 1 + Math.max(0, ...da.map(q => q.n))); if (f) throw Error(f); }
      else if (!/^\/text\/.*\/q$/.test(s.pfad) || !Number.isInteger(s.neu) || da.includes(s.neu)) throw Error('Hier lässt sich nichts anhängen.');
      da.push(s.neu);
    } else if (ruecknahme && s.art === 'weg' && Array.isArray(da)) {
      if (!gleich(da.at(-1), s.alt)) throw Error('Danach wurde schon etwas Neues ergänzt. Bitte zuerst das Neuere zurücknehmen.');
      da.pop();
    } else throw Error('Dieser Schritt ist unbekannt.');
  }
  const f = belege(ort);
  if (f.length) throw Error(f[0]);
  return ort;
}

export const umgekehrt = schritte => [...schritte].reverse().map(s => s.art === 'setze'
  ? { art: 'setze', pfad: s.pfad, alt: s.neu, neu: s.alt } : s.art === 'dazu'
  ? { art: 'weg', pfad: s.pfad, alt: s.neu } : { art: 'dazu', pfad: s.pfad, neu: s.alt });

/* Jede Belegnummer muss es als Quelle geben. */
export function belege(ort) {
  const t = ort.text, da = new Set([...t.quellen.map(q => String(q.n)), ...Object.keys(t.eckdaten?.quellen ?? {}), ...Object.keys(t.opfer?.quellen ?? {})]), fehler = [];
  blaetter(t, (x, p) => {
    if (typeof x === 'string') for (const m of x.matchAll(/\[(\d+)\]/g)) if (!da.has(m[1])) fehler.push(`Im Text steht [${m[1]}], aber diese Quelle gibt es nicht.`);
    if (/\/q\/\d+$/.test(p) && typeof x === 'number' && !da.has(String(x))) fehler.push(`Der Beleg ${x} hat keine Quelle.`);
  });
  return [...new Set(fehler)];
}

const zahlen = s => new Set((typeof s === 'string' ? s : String(s ?? '')).replace(/\[\d+\]/g, '').match(/\d+(?:[.,]\d+)*/g) ?? []);
const LEID = /\b(tot|tote[nr]?|töte\w*|getötet\w*|leiche\w*|opfer\w*|ermord\w*|massaker\w*|hingericht\w*|vergewalt\w*|völkermord\w*|kriegsverbrech\w*|genozid\w*)(?![\wäöüß])/i;
const SCHULD = /\b(schuld\w*|verantwortlich\w*|täter\w*|terrorist\w*)(?![\wäöüß])/i;

/* Gründe, warum jemand diese Änderung einzeln bestätigen muss. Leer heißt: unheikel. */
export function heikel(schritte) {
  const g = new Set();
  for (const s of schritte) {
    if (s.art !== 'setze' || /stand_datum$/.test(s.pfad)) continue;
    const a = String(s.alt ?? ''), n = String(s.neu ?? '');
    if (/^\/text\/(eckdaten\/(zivil|soldaten|unklar|gezaehlt)|opfer)\/|^\/karte\/karte\/tote$/.test(s.pfad)) g.add('Opferzahl');
    const za = zahlen(a), zn = zahlen(n);
    if ([...zn].some(z => !za.has(z)) || [...za].some(z => !zn.has(z))) g.add('Zahl geändert');
    if (LEID.test(n) || LEID.test(a)) g.add('Tote oder Gewalt');
    if (SCHULD.test(n) && !SCHULD.test(a)) g.add('Schuldzuweisung');
    if (/^\/text\/(narrative|befunde|umstritten)/.test(s.pfad)) g.add('Sicht einer Seite');
  }
  return [...g];
}

/* Stellen am selben Ort, an denen eine geänderte alte Zahl noch steht. */
export function auchHier(ort, schritte) {
  const weg = new Set(), neu = new Set(), pfade = new Set(schritte.map(s => s.pfad));
  for (const s of schritte) if (s.art === 'setze' && !/datum$/.test(s.pfad)) { for (const z of zahlen(s.alt)) weg.add(z); for (const z of zahlen(s.neu)) neu.add(z); }
  for (const z of neu) weg.delete(z);
  for (const z of weg) if (z.length < 2) weg.delete(z);
  const l = [];
  if (weg.size) for (const wurzel of ['text', 'karte']) blaetter(ort[wurzel], (x, p) => {
    const pfad = `/${wurzel}${p}`;
    if (typeof x === 'string' && !pfade.has(pfad) && aenderbar(ort, pfad)) { const z = [...zahlen(x)].filter(z => weg.has(z)); if (z.length) l.push({ pfad, text: x, zahlen: z }); }
  });
  return l;
}

const NAMEN = { kurz: 'Kurzbeschreibung', stand: 'Aktuelle Lage', stand_datum: 'Stand', entstehung: 'Wie es dazu kam', ausblick: 'Ausblick', umstritten: 'Was umstritten ist', eckdaten: 'Eckdaten', zivil: 'Getötete Zivilisten', soldaten: 'Getötete Soldaten und Kämpfer', unklar: 'Nicht zuzuordnen', beginn: 'Beginn', rechte: 'Menschenrechte', gezaehlt: 'Gezählt', anmerkung: 'Anmerkung', verlauf: 'Kurz erklärt', stationen: 'Zeitstrahl', gruppen: 'Beteiligte', helfer: 'Helfer', wo: 'Wo', worum: 'Worum es geht', menschen: 'Lage der Menschen', bleibt: 'Was offen bleibt', zuletzt: 'Zuletzt', narrative: 'So sehen es die Seiten', befunde: 'Was belegt ist', stimmen: 'Stimmen', blickwinkel: 'Blickwinkel', groesse: 'Ausmaß', warum: 'Warum', deutschland: 'Deutschland', quellen: 'Quelle', tote: 'Opferzahlen in der Kurzkarte', folgen: 'Folgen', wer: 'Wer', seit: 'Seit', satz: 'Satz', text: 'Text', hinweis: 'Hinweis', name: 'Name', land: 'Land', dauer_worte: 'Dauer in Worten', reichweite: 'Reichweite', vl: 'Land oder Region', vo: 'Ort', alt: 'Früherer Name', opfer: 'Opfer', will: 'Will', womit: 'Womit', grund: 'Grund', eigen: 'Eigener Nutzen', jahr: 'Jahr', q: 'Beleg', konflikt: 'Zum Konflikt', ziele: 'Ziele', gegner: 'Über den Gegner', unterstuetzer: 'Unterstützer', sicht: 'Sicht', worte: 'In Worten', beleg: 'Beleg', zahl: 'Zahl', bezug: 'Bezug', mehr: 'Mehr dazu', offen: 'Offen', von: 'Genaue Zahl', bis: 'Obergrenze', klima: 'Klima', anders: 'Einschränkung', gebiet: 'Gebiet', ab: 'Ab', zu: 'Zu', stand_: 'Stand', alltag_land: 'Land im Alltag' };
export const nenne = pfad => { const t = pfad.split('/').slice(pfad.startsWith('/karte') ? 3 : 2).map(x => /^\d+$/.test(x) ? String(+x + 1) : NAMEN[x] ?? x); return (pfad.startsWith('/karte/karte') && t[0] !== NAMEN.tote ? 'Kurzkarte, ' : '') + t.join(', ').replace(/, (\d+)(?=,|$)/g, ' $1'); };
