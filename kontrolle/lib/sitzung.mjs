/* Anmeldung: verschlüsseltes Cookie, kein Speicher auf dem Server. */
import { createCipheriv, createDecipheriv, createHash, hkdfSync, randomBytes, timingSafeEqual } from 'node:crypto';

/* Der Schlüssel der Sitzung entsteht aus dem Geheimnis der GitHub-App. So gibt es nur ein Geheimnis,
   und wer es bei GitHub erneuert, meldet damit alle ab. */
const schluessel = geheim => {
  if (typeof geheim !== 'string' || geheim.length < 20) throw Error('GITHUB_CLIENT_SECRET fehlt');
  return Buffer.from(hkdfSync('sha256', geheim, 'warscreen-kontrolle', 'sitzung-1', 32));
};
export const zufall = () => randomBytes(32).toString('base64url');
export const abdruck = s => createHash('sha256').update(s).digest('base64url');
export const gleich = (a, b) => { const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return x.length === y.length && timingSafeEqual(x, y); };

/* zweck bindet das Cookie an seine Aufgabe: Ein Anmelde-Cookie gilt nie als Sitzung. */
export function zu(daten, geheim, zweck, sekunden) {
  const iv = randomBytes(12), c = createCipheriv('aes-256-gcm', schluessel(geheim), iv);
  c.setAAD(Buffer.from(zweck));
  const t = Buffer.concat([c.update(JSON.stringify({ ...daten, bis: Date.now() + sekunden * 1000 })), c.final()]);
  return Buffer.concat([iv, c.getAuthTag(), t]).toString('base64url');
}
export function auf(text, geheim, zweck) {
  const k = schluessel(geheim);
  try {
    const b = Buffer.from(text, 'base64url'), d = createDecipheriv('aes-256-gcm', k, b.subarray(0, 12), { authTagLength: 16 });
    d.setAAD(Buffer.from(zweck)); d.setAuthTag(b.subarray(12, 28));
    const x = JSON.parse(Buffer.concat([d.update(b.subarray(28)), d.final()]));
    return x.bis > Date.now() ? x : null;
  } catch { return null; }
}
export const cookie = (name, wert, sekunden) => `${name}=${wert}; Path=/; Max-Age=${sekunden}; HttpOnly; Secure; SameSite=Lax`;
export const kekse = kopf => Object.fromEntries((kopf ?? '').split(/;\s*/).filter(Boolean).map(c => { const i = c.indexOf('='); return [c.slice(0, i), c.slice(i + 1)]; }));
