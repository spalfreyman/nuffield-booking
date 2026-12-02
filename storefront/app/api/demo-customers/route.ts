import { NextResponse } from 'next/server';
import { DEMO_CUSTOMERS, DEMO_PASSWORD } from '@/lib/demoCustomers';
export const dynamic = 'force-dynamic';
// Set DEMO_LOGINS=false on a deployment that must not advertise demo credentials.
export function GET() {
  if (process.env.DEMO_LOGINS === 'false') return NextResponse.json({ customers: [] });
  return NextResponse.json({ customers: DEMO_CUSTOMERS, password: DEMO_PASSWORD });
}
