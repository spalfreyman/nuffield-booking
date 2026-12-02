import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { getProfile } from '@/lib/customers';
import { CUSTOMER_COOKIE, readSession } from '@/lib/session';
export const dynamic = 'force-dynamic';
export async function GET() {
  const id = await readSession((await cookies()).get(CUSTOMER_COOKIE)?.value);
  let profile = null;
  if (id) { try { profile = await getProfile(id); } catch { /* commercetools unavailable: treat as signed out */ } }
  return NextResponse.json({ profile }, { headers: { 'cache-control': 'no-store' } });
}
