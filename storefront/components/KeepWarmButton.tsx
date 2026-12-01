'use client';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';

const DURATION_MS = 60 * 60 * 1000;
const INTERVAL_MS = 4 * 60 * 1000;
const KEY = 'nh-keepwarm-until';

type Result = { name: string; ok: boolean; slow: boolean; status?: number; ms: number; error?: string };

const clock = (ms: number) => new Date(ms).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });

export default function KeepWarmButton() {
  const pathname = usePathname();
  const [until, setUntil] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [results, setResults] = useState<Result[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  const round = useCallback(async () => {
    setBusy(true);
    try {
      const r = await fetch('/api/keep-warm', { method: 'POST' });
      if (r.status === 429) return; // another tab or a quick repeat: skip silently
      if (!r.ok) throw new Error(r.status === 401 ? 'Please sign in again' : `Request failed (${r.status})`);
      const j = (await r.json()) as { results: Result[] };
      setResults(j.results);
      setErr(null);
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  }, []);

  const stop = useCallback(() => {
    if (timer.current) clearInterval(timer.current);
    timer.current = null;
    localStorage.removeItem(KEY);
    setUntil(null);
    setResults(null);
  }, []);

  const run = useCallback((end: number, immediate: boolean) => {
    setUntil(end);
    if (timer.current) clearInterval(timer.current);
    if (immediate) void round();
    timer.current = setInterval(() => {
      if (Date.now() >= end) stop(); else void round();
    }, INTERVAL_MS);
  }, [round, stop]);

  // resume after a page reload while the hour is still running
  useEffect(() => {
    const saved = Number(localStorage.getItem(KEY));
    if (saved > Date.now()) run(saved, true);
    return () => { if (timer.current) clearInterval(timer.current); };
  }, [run]);

  // countdown tick
  useEffect(() => {
    if (!until) return;
    const t = setInterval(() => setNow(Date.now()), 15_000);
    return () => clearInterval(t);
  }, [until]);

  if (pathname === '/gate') return null;

  const start = () => { const end = Date.now() + DURATION_MS; localStorage.setItem(KEY, String(end)); setNow(Date.now()); run(end, true); };
  const mins = until ? Math.max(0, Math.ceil((until - now) / 60000)) : 0;
  const failed = results?.filter((r) => !r.ok) ?? [];

  return (
    <footer className="site-foot">
      <div className="wrap" style={{ display: 'flex', gap: 16, alignItems: 'center', flexWrap: 'wrap' }}>
        {!until ? (
          <>
            <button className="btn" style={{ margin: 0 }} onClick={start}>Keep connectors live for 1 hour</button>
            <span className="muted" style={{ fontSize: 13 }}>Pre-warms the Merchant Center app so a demo has no cold start. Keep this tab open.</span>
          </>
        ) : (
          <>
            <button className="btn" style={{ margin: 0 }} onClick={stop}>Stop keeping warm</button>
            <span style={{ fontSize: 14 }} role="status">
              {busy ? 'Warming…' : failed.length ? `⚠ ${failed.map((f) => f.name).join(', ')} not responding` : results ? '✓ Connectors warm' : 'Starting…'}
              {' · '}live until {clock(until)} ({mins} min left)
              {results && !failed.length && <span className="muted"> · slowest {Math.max(...results.map((r) => r.ms))} ms</span>}
            </span>
          </>
        )}
        {err && <span style={{ color: '#b3261e', fontSize: 13 }}>{err}</span>}
      </div>
    </footer>
  );
}
