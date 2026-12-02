// Signed customer-session cookie: <customerId>.<expiry>.<hmac>. No password or profile data is stored in it.
// Works in Node route handlers and the Edge runtime (Web Crypto only).
export const CUSTOMER_COOKIE = 'nh_cust';
export const SESSION_SECONDS = 8 * 60 * 60;
const secret = () => process.env.SHARE_SECRET || process.env.CTP_CLIENT_SECRET || 'nuffield-share-dev-secret';
async function hmac(text: string): Promise<string> {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret()), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode('customer-session:' + text));
  return Array.from(new Uint8Array(sig)).map((b) => b.toString(16).padStart(2, '0')).join('').slice(0, 32);
}
const same = (a: string, b: string) => { let d = a.length ^ b.length; for (let i = 0; i < Math.max(a.length, b.length); i++) d |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0); return d === 0; };

export async function signSession(customerId: string): Promise<string> {
  const exp = Math.floor(Date.now() / 1000) + SESSION_SECONDS;
  const body = `${customerId}.${exp}`;
  return `${body}.${await hmac(body)}`;
}
/** The customer id when the cookie is genuine and unexpired, else null. */
export async function readSession(token: string | undefined | null): Promise<string | null> {
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [id, exp, sig] = parts;
  if (!same(sig, await hmac(`${id}.${exp}`))) return null;
  return Number(exp) * 1000 > Date.now() ? id : null;
}
