import { NextResponse } from 'next/server';
import { ready } from '@/lib/catalogue';
import { warmOnce, warmTargets } from '@/lib/keepwarm';
export const dynamic = 'force-dynamic';

// Behind the storefront password gate (middleware). Pings a fixed allowlist, and primes the catalogue cache.
const g = globalThis as { __nhLastWarm?: number };
const MIN_GAP_MS = 20_000;

export function GET() {
  return NextResponse.json({ targets: warmTargets().length });
}

export async function POST() {
  const now = Date.now();
  if (g.__nhLastWarm && now - g.__nhLastWarm < MIN_GAP_MS) {
    return NextResponse.json({ error: 'too_soon', retryInMs: MIN_GAP_MS - (now - g.__nhLastWarm) }, { status: 429 });
  }
  g.__nhLastWarm = now;
  const [results] = await Promise.all([warmOnce(), ready().catch(() => null)]);
  return NextResponse.json({ at: new Date().toISOString(), results });
}
