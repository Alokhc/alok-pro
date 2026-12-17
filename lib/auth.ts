// Stateless admin session: cookie = "<expiry>.<hmac(expiry)>" signed with SESSION_SECRET.
// Works in middleware (edge) and in route handlers (node) via Web Crypto.
export const COOKIE = 'alok_admin';
const enc = new TextEncoder();

function secret() {
  const s = process.env.SESSION_SECRET || process.env.ADMIN_PASSWORD || '';
  return s;
}

async function hmac(msg: string) {
  const key = await crypto.subtle.importKey('raw', enc.encode(secret()), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(msg));
  return btoa(String.fromCharCode(...new Uint8Array(sig))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export async function makeToken(days = 14) {
  const exp = Date.now() + days * 864e5;
  return `${exp}.${await hmac(String(exp))}`;
}

export async function verifyToken(token?: string | null) {
  if (!token || !secret()) return false;
  const [exp, sig] = token.split('.');
  if (!exp || !sig || Number(exp) < Date.now()) return false;
  const good = await hmac(exp);
  if (good.length !== sig.length) return false;
  let d = 0; for (let i = 0; i < good.length; i++) d |= good.charCodeAt(i) ^ sig.charCodeAt(i);
  return d === 0;
}

export async function checkPassword(pw: string) {
  const real = process.env.ADMIN_PASSWORD || '';
  if (!real) return false;
  // compare hashes so timing doesn't depend on the password itself
  const [a, b] = await Promise.all([hmac('pw:' + pw), hmac('pw:' + real)]);
  let d = 0; for (let i = 0; i < Math.max(a.length, b.length); i++) d |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  return d === 0 && a.length === b.length;
}

export async function isAdmin(req: { cookies: { get(n: string): { value: string } | undefined } }) {
  return verifyToken(req.cookies.get(COOKIE)?.value);
}
