import { NextResponse } from 'next/server';
import { CUSTOMER_COOKIE } from '@/lib/session';
export const dynamic = 'force-dynamic';
export function POST() {
  const res = NextResponse.json({ ok: true });
  res.cookies.set(CUSTOMER_COOKIE, '', { httpOnly: true, path: '/', maxAge: 0 });
  return res;
}
