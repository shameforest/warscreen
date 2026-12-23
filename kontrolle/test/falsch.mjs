/* Nachgebautes GitHub für die Tests: Zweige, Dateien und Commits im Speicher, dazu die Anmeldung. */
import { createHash, randomBytes } from 'node:crypto';
import { createServer } from 'node:http';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
const sha = s => createHash('sha1').update(s).digest('hex');
export function github(inhalte) {
  const B = new Map(), T = new Map(), C = new Map(), R = {}, G = { rufe: [], stoer: null, konto: { id: 1, login: 'erste' }, codes: new Map(), token: new Map(), kein: new Set() };
  const blob = t => { const k = sha('b' + t); B.set(k, t); return k; }, baum = m => { const k = sha('t' + JSON.stringify([...m].sort())); T.set(k, m); return k; }, commit = (t, eltern, text) => { const k = sha('c' + t + eltern + text + randomBytes(4).toString('hex')); C.set(k, { t, eltern, text }); return k; };
  const lade = (o, vor, m) => { for (const d of readdirSync(o, { withFileTypes: true })) d.isDirectory() ? lade(join(o, d.name), `${vor}${d.name}/`, m) : m.set(vor + d.name, blob(readFileSync(join(o, d.name), 'utf8'))); return m; };
  R.main = commit(baum(lade(inhalte, 'inhalte/', new Map())), '', 'Start'); R.entwuerfe = commit(baum(new Map([['LIESMICH.md', blob('Entwürfe')]])), '', 'Start');
  G.datei = (z, p) => { const k = T.get(C.get(R[z]).t).get(p); return k && B.get(k); }; G.liste = z => [...T.get(C.get(R[z]).t).keys()]; G.verlauf = z => { const l = []; for (let k = R[z]; k; k = C.get(k).eltern) l.push(C.get(k).text); return l; };
  G.setz = (z, p, t) => { const m = new Map(T.get(C.get(R[z]).t)); m.set(p, blob(t)); R[z] = commit(baum(m), R[z], 'von außen'); };
  const s = createServer(async (q, a) => {
    let d = ''; for await (const x of q) d += x; const u = new URL(q.url, 'http://x'), j = (st, o) => { a.writeHead(st, { 'content-type': 'application/json' }); a.end(JSON.stringify(o)); };
    if (u.pathname === '/login/oauth/authorize') { const c = randomBytes(8).toString('hex'); G.codes.set(c, { p: u.searchParams.get('code_challenge'), k: G.konto }); a.writeHead(302, { location: `${u.searchParams.get('redirect_uri')}?code=${c}&state=${u.searchParams.get('state')}` }); return a.end(); }
    d = d ? JSON.parse(d) : null;
    if (u.pathname === '/login/oauth/access_token') { const c = G.codes.get(d.code); G.codes.delete(d.code); if (!c || d.client_secret !== 'geheim-app-nur-fuer-tests' || createHash('sha256').update(d.code_verifier ?? '').digest('base64url') !== c.p) return j(200, { error: 'bad_verification_code' }); const t = 'ghu_' + randomBytes(12).toString('hex'); G.token.set(t, c.k); return j(200, { access_token: t, expires_in: 28800 }); }
    const k = G.token.get((q.headers.authorization ?? '').slice(7)); if (!k) return j(401, {});
    if (u.pathname === '/user') return j(200, k);
    G.rufe.push(q.method + ' ' + u.pathname); if (G.kein.has(k.id) || !u.pathname.startsWith('/repos/wir/seite/')) return j(404, {});
    const w = u.pathname.slice(17); let x;
    if ((x = w.match(/^git\/ref\/heads\/(\w+)$/))) return R[x[1]] ? j(200, { object: { sha: R[x[1]] } }) : j(404, {});
    if ((x = w.match(/^git\/commits\/(\w+)$/))) return j(200, { tree: { sha: C.get(x[1]).t } });
    if ((x = w.match(/^git\/trees\/(\w+)$/))) return j(200, { truncated: false, tree: [...T.get(x[1])].map(([path, sha]) => ({ path, sha, type: 'blob' })) });
    if ((x = w.match(/^git\/blobs\/(\w+)$/))) return j(200, { content: Buffer.from(B.get(x[1])).toString('base64') });
    if (w === 'git/trees') { const m = new Map(T.get(d.base_tree)); for (const f of d.tree) if (f.sha === null) { if (!m.delete(f.path)) return j(422, {}); } else m.set(f.path, blob(f.content)); return j(201, { sha: baum(m) }); }
    if (w === 'git/commits') return j(201, { sha: commit(d.tree, d.parents[0], d.message) });
    if ((x = w.match(/^git\/refs\/heads\/(\w+)$/)) && q.method === 'PATCH') { if (G.stoer) { const f = G.stoer; G.stoer = null; f(); } if (d.force !== false || C.get(d.sha).eltern !== R[x[1]]) return j(422, {}); R[x[1]] = d.sha; return j(200, {}); }
    j(404, {});
  });
  return new Promise(f => s.listen(0, () => { G.port = s.address().port; G.zu = () => s.close(); f(G); }));
}
