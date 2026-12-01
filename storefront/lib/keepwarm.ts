// Keep-warm for commercetools Connect preview deployments (they scale to zero; cold start ~15-20 s).
// Only a fixed allowlist is ever requested: never a URL supplied by the browser.
// Override with KEEP_WARM_URLS (comma separated, https only).
const DEFAULT_URLS = ['https://mc-app-8a4fo9aipjzmzw8wj0n8vx3m.europe-west1.gcp.preview.commercetools.app'];

export const SLOW_MS = 3000;
export const TIMEOUT_MS = 30_000;

export interface WarmResult { name: string; ok: boolean; slow: boolean; status?: number; ms: number; error?: string }

export function warmTargets(): string[] {
  const fromEnv = (process.env.KEEP_WARM_URLS ?? '').split(',').map((s) => s.trim()).filter((s) => s.startsWith('https://'));
  return fromEnv.length ? fromEnv : DEFAULT_URLS;
}

const label = (url: string) => new URL(url).hostname.split('.')[0];

/** One pre-warm round. Any HTTP response counts as warm except 502/503/504 and timeouts. */
export async function warmOnce(): Promise<WarmResult[]> {
  return Promise.all(warmTargets().map(async (url) => {
    const started = Date.now();
    try {
      const res = await fetch(url.replace(/\/+$/, '') + '/', { redirect: 'manual', cache: 'no-store', signal: AbortSignal.timeout(TIMEOUT_MS) });
      await res.arrayBuffer().catch(() => {});
      const ms = Date.now() - started;
      return { name: label(url), ok: ![502, 503, 504].includes(res.status), slow: ms > SLOW_MS, status: res.status, ms };
    } catch (e) {
      const err = e as Error & { cause?: { code?: string } };
      return { name: label(url), ok: false, slow: true, ms: Date.now() - started, error: err.name === 'TimeoutError' ? 'timeout 30s' : (err.cause?.code ?? err.message) };
    }
  }));
}
