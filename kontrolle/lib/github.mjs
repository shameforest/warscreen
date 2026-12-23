/* Liest und schreibt das gemeinsame Projekt auf GitHub, immer mit den Rechten der angemeldeten Person. */
export class Fehler extends Error { constructor(status, text) { super(text); this.status = status; } }

const VORRAT = new Map(); let menge = 0;             // Dateien ändern sich unter derselben Kennung nie
const merke = (sha, text) => { VORRAT.set(sha, text); menge += text.length; while (menge > 6e7) { const [k, v] = VORRAT.entries().next().value; VORRAT.delete(k); menge -= v.length; } return text; };

export function projekt({ api = 'https://api.github.com', repo, token }) {
  async function ruf(methode, pfad, daten) {
    const r = await fetch(`${api}/repos/${repo}${pfad}`, { method: methode, headers: { authorization: `Bearer ${token}`, accept: 'application/vnd.github+json', 'x-github-api-version': '2022-11-28', 'user-agent': 'kontrollseite', ...(daten && { 'content-type': 'application/json' }) }, body: daten && JSON.stringify(daten), signal: AbortSignal.timeout(20000) });
    if (r.ok) return r.json();
    if (r.status === 401) throw new Fehler(401, 'Deine Anmeldung ist abgelaufen. Bitte melde dich neu an.');
    if (r.status === 403 || r.status === 429) throw new Fehler(503, 'GitHub lässt gerade keine weitere Anfrage zu. Bitte versuche es in ein paar Minuten noch einmal.');
    if (r.status === 404) throw new Fehler(404, 'Dein GitHub-Konto hat keinen Zugriff auf das gemeinsame Projekt.');
    if (r.status === 409 || r.status === 422) throw new Fehler(409, 'Jemand hat gleichzeitig gespeichert.');
    throw new Fehler(502, 'GitHub antwortet gerade nicht. Bitte versuche es gleich noch einmal.');
  }
  const p = {
    /* Stand eines Zweigs: Dateiliste mit Kennungen */
    async zweig(name) {
      const spitze = (await ruf('GET', `/git/ref/heads/${name}`)).object.sha, baum = (await ruf('GET', `/git/commits/${spitze}`)).tree.sha;
      const t = await ruf('GET', `/git/trees/${baum}?recursive=1`);
      if (t.truncated) throw new Fehler(502, 'Das Projekt ist zu groß geworden, um es vollständig zu lesen.');
      return { name, spitze, baum, dateien: new Map(t.tree.filter(x => x.type === 'blob').map(x => [x.path, x.sha])) };
    },
    async lies(z, pfad) {
      const sha = z.dateien.get(pfad);
      if (!sha) throw new Fehler(404, 'Dieser Eintrag ist nicht mehr da.');
      return JSON.parse(VORRAT.get(sha) ?? merke(sha, Buffer.from((await ruf('GET', `/git/blobs/${sha}`)).content, 'base64').toString('utf8')));
    },
    async alle(z, ordner) {
      const pfade = [...z.dateien.keys()].filter(f => f.startsWith(ordner + '/') && f.endsWith('.json')), aus = new Map();
      let i = 0;
      await Promise.all(Array.from({ length: 20 }, async () => { while (i < pfade.length) { const f = pfade[i++]; aus.set(f, await p.lies(z, f)); } }));
      return new Map(pfade.map(f => [f, aus.get(f)]));
    },
    /* Alles oder nichts: ein Commit, und nur, wenn inzwischen niemand sonst gespeichert hat */
    async schreib(z, dateien, nachricht) {
      const tree = Object.entries(dateien).map(([path, inhalt]) => ({ path, mode: '100644', type: 'blob', ...(inhalt === null ? { sha: null } : { content: inhalt }) }));
      const baum = await ruf('POST', '/git/trees', { base_tree: z.baum, tree });
      const c = await ruf('POST', '/git/commits', { message: nachricht, tree: baum.sha, parents: [z.spitze] });
      await ruf('PATCH', `/git/refs/heads/${z.name}`, { sha: c.sha, force: false });
      return c.sha;
    },
  };
  return p;
}
