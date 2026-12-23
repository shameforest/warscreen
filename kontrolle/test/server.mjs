/* Lokaler Server für Tests: liefert public/ und api/ mit denselben Kopfzeilen wie auf Vercel. */
import { fileURLToPath } from 'node:url';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { kontrolle } from '../lib/kern.mjs';
import { github } from './falsch.mjs';
const hier = fileURLToPath(new URL('..', import.meta.url)), kopf = JSON.parse(await readFile(join(hier, 'vercel.json'))).headers[0].headers;
const ART = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
export async function starte(port = 0) {
  const G = await github(join(hier, '../inhalte')); let f;
  const s = createServer(async (q, a) => {
    for (const h of kopf) a.setHeader(h.key, h.value);
    if (q.url.startsWith('/api/')) {
      const t = []; for await (const x of q) t.push(x);
      const r = await f(new Request(E.ADRESSE + q.url, { method: q.method, headers: q.headers, body: t.length ? Buffer.concat(t) : undefined }));
      a.statusCode = r.status; r.headers.forEach((v, k) => k !== 'set-cookie' && a.setHeader(k, v)); const c = r.headers.getSetCookie(); if (c.length) a.setHeader('set-cookie', c); return a.end(Buffer.from(await r.arrayBuffer()));
    }
    const p = normalize(new URL(q.url, 'http://x').pathname); try { const d = await readFile(join(hier, 'public', p === '/' ? 'index.html' : p)); a.setHeader('content-type', ART[extname(p)] ?? ART['.html']); a.end(d); } catch { a.statusCode = 404; a.end(); }
  });
  await new Promise(r => s.listen(port, r));
  const E = { ADRESSE: `http://localhost:${s.address().port}`, GITHUB_API: `http://localhost:${G.port}`, GITHUB_WEB: `http://localhost:${G.port}`, GITHUB_CLIENT_ID: 'app', GITHUB_CLIENT_SECRET: 'geheim-app-nur-fuer-tests', ERLAUBT: '1, 2', REPO: 'wir/seite' };
  f = kontrolle(E); return { G, E, adresse: E.ADRESSE, neu: x => { f = kontrolle({ ...E, ...x }); }, zu: () => { s.close(); G.zu(); } };
}
if (process.argv[1] === fileURLToPath(import.meta.url)) { const x = await starte(+process.argv[2] || 8130); console.log(x.adresse); }
