import { NextResponse } from 'next/server';
import { loginCustomer } from '@/lib/customers';
import { CUSTOMER_COOKIE, SESSION_SECONDS, signSession } from '@/lib/session';
export const dynamic = 'force-dynamic';

// Small in-memory brake on password guessing: 5 failures per email per minute.
const g = globalThis as { __nhFails?: Map<string, { n: number; until: number }> };
const fails = (g.__nhFails ??= new Map());

export async function POST(req: Request) {
  const { email, password } = (await req.json().catch(() => ({}))) as { email?: string; password?: string };
  const e = String(email ?? '').trim().toLowerCase();
  if (!e || !password) return NextResponse.json({ error: 'missing' }, { status: 400 });
  const f = fails.get(e);
  if (f && f.n >= 5 && f.until > Date.now()) return NextResponse.json({ error: 'too_many_attempts' }, { status: 429 });
  let profile;
  try { profile = await loginCustomer(e, String(password)); }
  catch (err) { console.error('[login] commercetools error:', (err as Error).message); return NextResponse.json({ error: 'unavailable' }, { status: 502 }); }
  if (!profile) {
    fails.set(e, { n: (f && f.until > Date.now() ? f.n : 0) + 1, until: Date.now() + 60_000 });
    return NextResponse.json({ error: 'invalid_credentials' }, { status: 401 });
  }
  fails.delete(e);
  const res = NextResponse.json({ profile });
  res.cookies.set(CUSTOMER_COOKIE, await signSession(profile.id), { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge: SESSION_SECONDS });
  return res;
}
