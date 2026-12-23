import { blaetter, hol, istVerweis } from './gemeinsam/daten.mjs';
import { aenderbar, auchHier, heikel, nenne, wende } from './gemeinsam/aendern.mjs';

const $ = s => document.querySelector(s), m = $('#m');
const e = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const url = u => /^https?:\/\//.test(u) ? e(u) : '#';
const tag = d => { const [j, mo, t] = String(d).slice(0, 10).split('-'); return t ? `${+t}.${+mo}.${j}` : mo ? `${+mo}/${j}` : j; };
const zeit = d => new Date(d).toLocaleString('de-DE', { day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' });
const heute = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };
const orts = o => `${o.land}${o.ort ? ', ' + o.ort : ''}`;

let ICH = null, D = null, KARTE = null, lauf = 0;
const ARBEIT = new Map();        // je Ort: Änderungen, die noch nicht gespeichert sind

async function ruf(weg, daten) {
  let r;
  try { r = await fetch('/api/' + weg, daten ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(daten) } : {}); }
  catch { throw Error('Keine Verbindung. Bitte prüfe dein Internet.'); }
  const j = await r.json().catch(() => ({}));
  if (r.status === 401) { ICH = null; D = null; }
  if (!r.ok) throw Object.assign(Error(j.fehler ?? 'Das hat nicht geklappt.'), { status: r.status });
  return j;
}
let uhr;
const sag = t => { const h = $('#hin'); h.textContent = t; h.hidden = false; clearTimeout(uhr); uhr = setTimeout(() => h.hidden = true, 6000); };
/* Sperrt den Knopf, solange der Server arbeitet, und zeigt Fehler in Worten. */
async function tu(knopf, f) {
  if (knopf.dataset.an) return; knopf.dataset.an = 1; knopf.disabled = true;
  try { await f(); } catch (x) { if (x.status === 401) tor(x.message); else { sag(x.message); if (x.status === 409) await laden().then(zeig).catch(() => {}); } }
  finally { delete knopf.dataset.an; knopf.disabled = false; }
}
const laden = async () => { D = await ruf('stand'); };

/* Unterschied Wort für Wort */
function unterschied(a, b) {
  const A = String(a ?? '').split(/(\s+)/), B = String(b ?? '').split(/(\s+)/);
  if (A.length * B.length > 4e6) return [e(a), e(b)];
  const T = Array.from({ length: A.length + 1 }, () => new Uint16Array(B.length + 1));
  for (let i = A.length - 1; i >= 0; i--) for (let j = B.length - 1; j >= 0; j--) T[i][j] = A[i] === B[j] ? T[i + 1][j + 1] + 1 : Math.max(T[i + 1][j], T[i][j + 1]);
  let x = '', y = '', i = 0, j = 0;
  while (i < A.length || j < B.length) {
    if (i < A.length && j < B.length && A[i] === B[j]) { x += e(A[i++]); y += e(B[j++]); }
    else if (j >= B.length || (i < A.length && T[i + 1][j] >= T[i][j + 1])) x += `<del>${e(A[i++])}</del>`;
    else y += `<ins>${e(B[j++])}</ins>`;
  }
  return [x, y];
}
const schau = x => x === null || x === '' ? 'keine Angabe' : /^\d{4}-\d{2}-\d{2}$/.test(x) ? tag(x) : String(x);
const schritt = s => {
  if (s.art === 'setze') { const [a, b] = unterschied(schau(s.alt), schau(s.neu)); return `<div><h4 class="klein">${e(nenne(s.pfad))}</h4><div class="vn"><div><small>Bisher</small><p>${a}</p></div><div><small>Neu</small><p>${b}</p></div></div></div>`; }
  const q = s.neu ?? s.alt, w = s.art === 'dazu' ? 'Neue Quelle' : 'Quelle entfernt';
  return typeof q === 'object' ? `<div><h4 class="klein">${w} [${q.n}]</h4><p><a href="${url(q.url)}" target="_blank" rel="noopener noreferrer">${e(q.titel)}</a><br><small>${e(q.hrsg)}, ${tag(q.datum)}. ${e(q.kontext)}</small></p></div>` : `<div><h4 class="klein">${e(nenne(s.pfad))}</h4><p>${s.art === 'dazu' ? 'dazu' : 'weg'}: [${e(q)}]</p></div>`;
};
const auch = l => l.length ? `<div class="warn"><b>Die alte Zahl steht noch an ${l.length === 1 ? 'einer anderen Stelle' : l.length + ' anderen Stellen'}:</b>${l.slice(0, 6).map(a => `<p><small>${e(nenne(a.pfad))}:</small> ${e(a.text.length > 220 ? ausschnitt(a.text, a.zahlen[0]) : a.text)}</p>`).join('')}${l.length > 6 ? `<small>und ${l.length - 6} weitere</small>` : ''}</div>` : '';
const ausschnitt = (t, z) => { const i = Math.max(0, t.indexOf(z) - 90); return (i ? '… ' : '') + t.slice(i, i + 200) + ' …'; };

const S = {};
S.zentrale = () => {
  const alt = [...D.orte].sort((a, b) => a.stand.localeCompare(b.stand)), v = D.orte.filter(o => o.neu).length, n = D.entwuerfe.length;
  m.innerHTML = `<section class="buehne"><svg class="karte" viewBox="180 30 1640 750" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Weltkarte mit allen Orten"><path class="land" d="${KARTE.land}"/><path class="gr" d="${KARTE.grenzen}"/>${D.orte.map(o => `<a href="#ort-${o.id}" aria-label="${e(orts(o))}"><circle cx="${+o.x}" cy="${+o.y}" r="7" fill="${o.neu ? '#ffd21f' : '#fff'}"><title>${e(orts(o))}</title></circle></a>`).join('')}</svg>
<div class="pult"><h1>${D.orte.length} Orte, ${v} mit neueren Meldungen</h1><a class="gross gelb" href="#freigaben"><b>${n ? (n === 1 ? '1 Entwurf wartet' : n + ' Entwürfe warten') : 'Nichts wartet auf euch'}</b><span>${n ? 'Ansehen, freigeben oder ablehnen.' : 'Neue Entwürfe erscheinen hier.'}</span></a><a class="gross" href="#orte"><b>Ort ändern</b><span>Texte, Zahlen und Quellen bearbeiten.</span></a></div>
<div class="leg"><span><i class="pw"></i>aktuell</span><span><i class="pg"></i>neuere Meldung da</span></div></section>
<div class="w zwei"><section><h2>Am längsten nicht geprüft</h2><ul class="li">${alt.slice(0, 6).map(o => `<li><a href="#ort-${o.id}"><h3>${e(orts(o))}</h3></a><small>Stand ${tag(o.stand)}${o.neu ? `, neue Meldung vom ${tag(o.neu.d)}` : ''}</small></li>`).join('')}</ul></section>
<section><h2>Zuletzt geändert</h2>${D.verlauf.length ? `<ul class="li">${D.verlauf.slice(0, 6).map(x => `<li><h3>${e(x.name)}</h3><small>${x.nimmt_zurueck ? 'Zurückgenommen' : 'Freigegeben'} von ${e(x.freigabe.von.name)}, ${zeit(x.freigabe.am)}</small></li>`).join('')}</ul><p><a href="#verlauf">Ganzer Verlauf</a></p>` : '<p>Noch keine Änderung. Sobald ihr etwas freigebt, steht es hier.</p>'}</section></div>`;
};

S.freigaben = () => {
  const L = D.entwuerfe, leicht = L.filter(x => !x.heikel.length && !x.passt);
  m.innerHTML = `<div class="w"><h1>${L.length ? (L.length === 1 ? '1 Entwurf wartet' : L.length + ' Entwürfe warten') : 'Alles erledigt'}</h1><p>${L.length ? (ICH.frei ? 'Nichts geht ohne euren Klick online.' : 'Freigeben kann nur, wem die Website bei Vercel gehört.') : 'Neue Entwürfe erscheinen hier, sobald einer von euch einen Ort ändert.'}</p>
${ICH.frei && leicht.length > 1 ? `<p class="kn ab1"><button id="alle">${leicht.length} unheikle zusammen freigeben</button></p>` : ''}
<ul class="li ent">${L.map(x => `<li data-id="${x.id}">${x.heikel.length ? `<span class="art hk">${e(x.heikel.join(', '))}</span>` : '<span class="art">Unheikel</span>'}<h2><a href="#ort-${x.ort}">${e(x.name)}</a></h2><small>Entwurf von ${e(x.von.name)}, ${zeit(x.am)}</small>${x.notiz ? `<p>${e(x.notiz)}</p>` : ''}${x.schritte.map(schritt).join('')}${x.passt ? `<div class="warn"><b>Passt nicht mehr:</b> ${e(x.passt)}</div>` : auch(x.auch)}<div class="kn">${ICH.frei ? `<button class="gelb" data-ja ${x.passt ? 'disabled' : ''}>Freigeben</button>` : ''}<button data-nein>Ablehnen</button></div></li>`).join('')}</ul></div>`;
  const gib = (knopf, l) => tu(knopf, async () => { await ruf('freigeben', { liste: l.map(x => ({ id: x.id, fassung: x.fassung })) }); await laden(); zeig(); sag(l.length === 1 ? 'Freigegeben. Zurücknehmen geht unter „Verlauf“.' : `${l.length} Änderungen freigegeben.`); });
  $('#alle')?.addEventListener('click', b => gib(b.currentTarget, leicht));
  m.querySelectorAll('li[data-id]').forEach(li => { const x = L.find(x => x.id === li.dataset.id);
    li.querySelector('[data-ja]')?.addEventListener('click', b => gib(b.currentTarget, [x]));
    li.querySelector('[data-nein]').onclick = b => frage('Entwurf ablehnen?', 'Der Entwurf verschwindet aus der Liste. Die Seite bleibt, wie sie ist.', 'Ablehnen', () => tu(b.target, async () => { await ruf('ablehnen', { liste: [{ id: x.id, fassung: x.fassung }] }); await laden(); zeig(); sag('Abgelehnt.'); })); });
};

S.orte = () => {
  m.innerHTML = `<div class="w"><h1>Älteste zuerst</h1><p>Gelb heißt: Es gibt eine Meldung, die neuer ist als unser Text.</p><div class="kopfz"><label>Ort suchen<input type="search" id="su" autocomplete="off"></label></div><ul class="li" id="ol"></ul></div>`;
  const L = [...D.orte].sort((a, b) => !!b.neu - !!a.neu || a.stand.localeCompare(b.stand));
  const mal = () => { const q = $('#su').value.trim().toLowerCase(), l = L.filter(o => orts(o).toLowerCase().includes(q)); $('#ol').innerHTML = l.map(o => `<li><a href="#ort-${o.id}"><h3><i class="pkt ${o.neu ? 'pg' : 'pw'}"></i>${e(orts(o))}</h3></a><small>Stand ${tag(o.stand)}${o.neu ? `. Neu am ${tag(o.neu.d)}: ${e(o.neu.t)}` : ''}</small></li>`).join('') || '<li>Kein Ort gefunden.</li>'; };
  $('#su').addEventListener('input', mal); mal();
};

/* Ein Ort: alle Texte, nach Themen */
const TEILE = [['Das Wichtigste', /^\/text\/(kurz|stand_datum|stand|umstritten|ausblick)$|^\/karte\/karte\//], ['Eckdaten und Opferzahlen', /^\/text\/(eckdaten|opfer)\//], ['Zuletzt', /^\/text\/zuletzt\//], ['Kurz erklärt', /^\/text\/verlauf\/(wo|worum|menschen|bleibt)$|^\/text\/(entstehung|dauer_worte)$/], ['Zeitstrahl', /^\/text\/verlauf\/stationen\//], ['Beteiligte und Helfer', /^\/text\/verlauf\/gruppen\//], ['So sehen es die Seiten', /^\/text\/(narrative|befunde|stimmen|blickwinkel)\//], ['Weitere Texte', /./]];
S.ort = async id => {
  const nr = lauf, o = D.orte.find(o => o.id === id);
  if (!o) return S.orte();
  m.innerHTML = '<p class="lade">Lädt …</p>';
  const { ort } = await ruf('ort?id=' + encodeURIComponent(id));
  if (nr !== lauf) return;
  const A = ARBEIT.get(id) ?? { neu: new Map(), quellen: [], notiz: '', suche: '' }; ARBEIT.set(id, A);
  const felder = []; for (const w of ['text', 'karte']) blaetter(ort[w], (x, p) => { const pfad = `/${w}${p}`; if (!istVerweis(x) && aenderbar(ort, pfad) && x !== '') felder.push(pfad); });
  const rest = new Set(felder), gruppen = TEILE.map(([t, r]) => { const l = felder.filter(p => rest.has(p) && r.test(p)); l.forEach(p => rest.delete(p)); return [t, l]; }).filter(g => g[1].length);
  const wert = p => A.neu.has(p) ? A.neu.get(p) : hol(ort, p);
  const schritte = () => [...A.quellen.map(q => ({ art: 'dazu', pfad: '/text/quellen', neu: q })), ...[...A.neu].map(([p, n]) => ({ art: 'setze', pfad: p, alt: hol(ort, p), neu: n }))];
  const naechste = () => 1 + Math.max(0, ...ort.text.quellen.map(q => q.n), ...A.quellen.map(q => q.n));
  const zeile = (p, offen) => { const w = wert(p), zahl = typeof hol(ort, p) !== 'string'; return `<div class="st ${A.neu.has(p) ? 'an' : ''}" data-p="${e(p)}"><b>${e(nenne(p))}</b>${offen ? `<div class="ein"><textarea aria-label="${e(nenne(p))}" rows="${Math.min(14, 2 + Math.ceil(String(w ?? '').length / 70))}">${e(w)}</textarea><div class="kn"><button class="gelb" data-ok>Übernehmen</button><button data-ab>Abbrechen</button>${A.neu.has(p) ? '<button class="leise" data-weg>Zurück zum alten Text</button>' : ''}</div></div>` : `<p>${e(schau(w))}</p><button data-auf aria-label="${e(nenne(p))} ändern">Ändern</button>`}</div>`; };
  m.innerHTML = `<div class="w"><a class="zurueck" href="#orte">Alle Orte</a><h1>${e(orts(o))}</h1><p>Stand ${tag(o.stand)}${o.neu ? `. Neuere Meldung vom ${tag(o.neu.d)}: <a href="${url(o.neu.u)}" target="_blank" rel="noopener noreferrer">${e(o.neu.t)}</a>` : ''}</p>
<div class="kopfz"><label>In den Texten suchen<input type="search" id="ts" autocomplete="off" value="${e(A.suche)}"></label></div><div id="fe"></div>
<details id="qd"><summary>Quellen</summary><div id="ql"></div></details><section id="lei" class="ab4" tabindex="-1"></section><div class="leiste" id="mini"><button class="gelb"></button></div></div>`;
  const malFelder = () => { const q = A.suche.trim().toLowerCase(), offen = new Set([...m.querySelectorAll('#fe details[open]')].map(d => d.dataset.t)); $('#fe').innerHTML = gruppen.map(([t, l], i) => { const z = q ? l.filter(p => String(wert(p)).toLowerCase().includes(q)) : l; return z.length ? `<details data-t="${i}" ${q || offen.has(String(i)) || (!offen.size && i === 0) ? 'open' : ''}><summary>${t}</summary>${z.map(p => zeile(p)).join('')}</details>` : ''; }).join('') || '<p>Nichts gefunden.</p>'; };
  const malQuellen = () => { $('#ql').innerHTML = [...ort.text.quellen, ...A.quellen].map(q => `<div class="st ${A.quellen.includes(q) ? 'an' : ''}"><b>[${q.n}]</b><p><a href="${url(q.url)}" target="_blank" rel="noopener noreferrer">${e(q.titel)}</a><br><small>${e(q.hrsg)}, ${tag(q.datum)}. ${e(q.kontext)}</small></p></div>`).join('') + `<h3 class="ab2">Quelle ergänzen</h3><form class="form" id="qf"><label class="ganz">Adresse<input type="url" name="url" required placeholder="https://"></label><label class="ganz">Titel<input type="text" name="titel" required></label><label>Herausgeber<input type="text" name="hrsg" required></label><label>Datum<input type="text" name="datum" required placeholder="${heute()}"></label><label>Art<select name="typ">${ARTEN.map(([k, t]) => `<option value="${k}">${t}</option>`).join('')}</select></label><label>Einordnung: Wer steht dahinter?<input type="text" name="kontext" required></label><div class="ganz kn"><button>Als [${naechste()}] ergänzen</button></div></form>`; };
  const pruef = () => { const k = structuredClone(ort); try { wende(k, schritte()); return ['', k]; } catch (x) { return [x.message, null]; } };
  const malLeiste = () => { const s = schritte(), l = $('#lei'); l.hidden = $('#mini').hidden = !s.length; if (!s.length) return; $('#mini button').textContent = s.length === 1 ? '1 Änderung prüfen und speichern' : s.length + ' Änderungen prüfen und speichern'; const [f, k] = pruef(), h = heikel(s), offen = k ? auchHier(k, s) : [];
    l.innerHTML = `<h2>Als Entwurf speichern</h2><div class="li">${s.map(schritt).join('')}</div>${f ? `<div class="warn">${e(f)}</div>` : auch(offen)}<label>Warum die Änderung?<input type="text" id="no" maxlength="500" value="${e(A.notiz)}"></label><div class="kn"><button class="gelb" id="sp" ${f ? 'disabled' : ''}>Als Entwurf speichern</button>${A.neu.has('/text/stand_datum') || ort.text.stand_datum === heute() ? '' : '<button id="he">Stand auf heute setzen</button>'}<button class="leise" id="vw">Verwerfen</button></div>${h.length ? `<small>Wird einzeln geprüft: ${e(h.join(', '))}</small>` : ''}`;
    $('#no').oninput = x => { A.notiz = x.target.value; };
    $('#sp').onclick = b => tu(b.currentTarget, async () => { await ruf('entwurf', { ort: id, notiz: A.notiz, schritte: s }); ARBEIT.delete(id); await laden(); location.hash = 'freigaben'; sag('Als Entwurf gespeichert.'); });
    if ($('#he')) $('#he').onclick = () => { A.neu.set('/text/stand_datum', heute()); malFelder(); malLeiste(); };
    $('#vw').onclick = () => frage('Änderungen verwerfen?', 'Was du an diesem Ort geschrieben hast, geht verloren.', 'Verwerfen', () => { ARBEIT.delete(id); zeig(); }); };
  malFelder(); malQuellen(); malLeiste();
  $('#mini button').onclick = () => { $('#lei').scrollIntoView({ block: 'start' }); $('#lei').focus({ preventScroll: true }); };
  const sicht = new IntersectionObserver(x => { $('#mini')?.classList.toggle('aus', x[0].isIntersecting); }); sicht.observe($('#lei'));
  $('#ts').addEventListener('input', x => { A.suche = x.target.value; malFelder(); });
  $('#fe').addEventListener('click', x => { const b = x.target.closest('button'), z = b?.closest('.st'); if (!z) return; const p = z.dataset.p, alt = hol(ort, p);
    const tausch = offen => { z.outerHTML = zeile(p, offen); return m.querySelector(`#fe .st[data-p="${CSS.escape(p)}"]`); };
    if ('auf' in b.dataset) { tausch(true).querySelector('textarea').focus(); return; }
    if ('ok' in b.dataset) { let n = z.querySelector('textarea').value; if (typeof alt !== 'string') { n = n.trim() === '' ? null : Number(n); if (n !== null && !(Number.isInteger(n) && n >= 0)) return sag('Hier passt nur eine ganze Zahl.'); } else n = n.trim(); if (n === alt) A.neu.delete(p); else A.neu.set(p, n); }
    if ('weg' in b.dataset) A.neu.delete(p);
    tausch(false).querySelector('button').focus(); malLeiste(); });
  $('#ql').addEventListener('submit', x => { x.preventDefault(); const f = new FormData(x.target), q = { n: naechste() }; for (const k of ['titel', 'hrsg', 'datum', 'url', 'typ', 'kontext']) q[k] = String(f.get(k)).trim(); A.quellen.push(q); const [f2] = pruef(); if (f2) { A.quellen.pop(); return sag(f2); } malQuellen(); malLeiste(); sag(`Ergänzt. Setze [${q.n}] in den Text, wo die Quelle etwas belegt.`); });
};
const ARTEN = [['medien', 'Medien'], ['un', 'Vereinte Nationen'], ['ngo', 'Hilfs- oder Menschenrechtsorganisation'], ['forschung', 'Forschung'], ['staat', 'Staat oder Konfliktpartei'], ['betroffene', 'Betroffene'], ['gericht', 'Gericht']];

S.verlauf = () => {
  m.innerHTML = `<div class="w"><h1>Verlauf</h1><p>Jede Änderung mit Namen und Uhrzeit. „Zurücknehmen“ stellt den alten Text wieder her.</p><ul class="li ent">${D.verlauf.map(x => `<li data-id="${x.id}">${x.nimmt_zurueck ? '<span class="art">Zurückgenommen</span>' : ''}<h2><a href="#ort-${x.ort}">${e(x.name)}</a></h2><small>Freigegeben von ${e(x.freigabe.von.name)}, ${zeit(x.freigabe.am)}${x.nimmt_zurueck ? '' : `. Entwurf von ${e(x.von.name)}`}</small>${x.notiz ? `<p>${e(x.notiz)}</p>` : ''}${x.schritte.map(schritt).join('')}<div class="kn">${x.zurueckgenommen ? '<small>Diese Änderung wurde zurückgenommen.</small>' : ICH.frei ? '<button data-zu>Zurücknehmen</button>' : ''}</div></li>`).join('') || '<li>Noch keine Änderung.</li>'}</ul></div>`;
  m.querySelectorAll('[data-zu]').forEach(b => b.onclick = () => frage('Änderung zurücknehmen?', 'Der alte Text kommt sofort zurück auf die Seite. Auch das steht danach im Verlauf.', 'Zurücknehmen', () => tu(b, async () => { await ruf('ruecknehmen', { id: b.closest('li').dataset.id }); await laden(); zeig(); sag('Zurückgenommen.'); })));
};

S['mein-bereich'] = () => {
  m.innerHTML = `<div class="w"><h1>Mein Bereich</h1><p>Angemeldet als <b>${e(ICH.name)}</b> bis ${new Date(ICH.bis).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' })} Uhr.</p><p class="kn ab3"><button id="ab">Abmelden</button></p>
<div class="zwei"><section><h2>Was ihr beide seht</h2><ul class="li"><li>Orte, Entwürfe und Verlauf</li><li>Den GitHub-Namen, unter dem etwas geändert wurde</li></ul></section>
<section><h2>Was hier nicht liegt</h2><ul class="li"><li>Kein Claude-Schlüssel, von niemandem</li><li>Keine Kosten und keine Notizen</li><li>Kein Passwort. Die Anmeldung läuft bei GitHub.</li></ul></section></div>
<section class="ab4"><h2>Knöpfe mit Claude</h2><p>„Neue Konflikte suchen“ und „Alle Konflikte prüfen“ sind noch nicht eingebaut. Dafür bekommt später jeder von euch ein eigenes, privates Projekt.</p></section></div>`;
  $('#ab').onclick = b => tu(b.currentTarget, async () => { await ruf('abmelden', {}); ICH = D = null; ARBEIT.clear(); tor(); });
};

function frage(titel, text, ja, f) {
  const d = $('#dlg'); d.innerHTML = `<h2 id="dlg-t">${titel}</h2><p>${text}</p><div class="kn ab1"><button class="gelb" id="dj">${ja}</button><button id="dn">Abbrechen</button></div>`;
  $('#dj').onclick = () => { d.close(); f(); }; $('#dn').onclick = () => d.close(); d.showModal();
}
const FEHLER = { 'fehler-konto': 'Dieses GitHub-Konto ist hier nicht freigeschaltet.', 'fehler-anmeldung': 'Die Anmeldung wurde abgebrochen oder ist abgelaufen. Bitte versuche es noch einmal.' };
function tor(text) {
  $('#kopf').hidden = $('#unten').hidden = true;
  const f = text ?? FEHLER[location.hash.slice(1)];
  m.innerHTML = `<div class="tor"><h1><img src="logo.svg" alt="WARSCREEN Kontrolle"></h1>${f ? `<p class="warn" role="alert">${e(f)}</p>` : '<p>Interner Bereich.</p>'}<a class="btn gelb" href="/api/anmelden">Mit GitHub anmelden</a></div>`;
}
const MENUE = [['zentrale', 'Zentrale'], ['freigaben', 'Freigaben'], ['orte', 'Orte'], ['verlauf', 'Verlauf'], ['mein-bereich', 'Mein Bereich']];
async function zeig() {
  const nr = ++lauf; if (!ICH || !D) return tor();
  const h = decodeURIComponent(location.hash.slice(1)), ort = h.startsWith('ort-') ? h.slice(4) : null, w = ort ? 'orte' : MENUE.some(x => x[0] === h) ? h : 'zentrale';
  $('#kopf').hidden = $('#unten').hidden = false;
  $('#nav').innerHTML = $('#unten').innerHTML = MENUE.map(([k, t]) => `<a href="#${k}" ${k === w ? 'aria-current="page"' : ''}>${t}${k === 'freigaben' && D.entwuerfe.length ? `<span class="zz">${D.entwuerfe.length}</span>` : ''}</a>`).join('');
  document.title = `${ort ? orts(D.orte.find(o => o.id === ort) ?? { land: 'Ort' }) : MENUE.find(x => x[0] === w)[1]} | WARSCREEN Kontrolle`;
  try { await (ort ? S.ort(ort) : S[w]()); } catch (x) { if (nr !== lauf) return; if (x.status === 401) tor(x.message); else m.innerHTML = `<div class="tor"><p class="warn" role="alert">${e(x.message)}</p><button id="no2">Noch einmal versuchen</button></div>`, $('#no2').onclick = () => location.reload(); }
}
addEventListener('hashchange', () => { scrollTo(0, 0); zeig(); m.focus({ preventScroll: true }); });
addEventListener('beforeunload', x => { if ([...ARBEIT.values()].some(a => a.neu.size || a.quellen.length)) x.preventDefault(); });
(async () => {
  try { ICH = await ruf('ich'); } catch (x) { return tor(x.status === 401 ? undefined : x.message); }
  try { [KARTE] = await Promise.all([fetch('karte.json').then(r => r.json()), laden()]); zeig(); } catch (x) { tor(x.message); }
})();
