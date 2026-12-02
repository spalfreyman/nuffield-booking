'use client';
import React, { Suspense, useEffect, useState, type FormEvent } from 'react';
import { useSearchParams } from 'next/navigation';

type Demo = { email: string; name: string; type: string; detail: string };

function LoginForm() {
  const qs = useSearchParams();
  const raw = qs.get('next') ?? '/book';
  const next = raw.startsWith('/') && !raw.startsWith('//') ? raw : '/book';
  const [email, setEmail] = useState('');
  const [pw, setPw] = useState('');
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState('');
  const [demo, setDemo] = useState<{ customers: Demo[]; password?: string }>({ customers: [] });
  useEffect(() => { fetch('/api/demo-customers').then((r) => r.json()).then(setDemo).catch(() => {}); }, []);

  async function signIn(e: string, p: string, tag: string) {
    setBusy(tag); setErr('');
    try {
      const r = await fetch('/api/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email: e, password: p }) });
      if (r.ok) { window.location.href = next; return; }
      setErr(r.status === 429 ? 'Too many attempts. Please wait a minute.' : r.status === 401 ? 'Email or password not recognised.' : 'Sign-in is unavailable right now.');
    } catch { setErr('Sign-in is unavailable right now.'); }
    setBusy(null);
  }
  const submit = (e: FormEvent) => { e.preventDefault(); void signIn(email, pw, 'form'); };

  return (
    <div>
      <div className="flow-head"><span className="logo">Nuffield Health</span><a href="/book">Continue without signing in</a></div>
      <div className="flow"><div className="narrow">
        <h1 className="title">Sign in</h1>
        <form onSubmit={submit}>
          <label className="f" htmlFor="email" style={{ marginTop: 0 }}>Email address</label>
          <input id="email" className="t" type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} />
          <label className="f" htmlFor="pw">Password</label>
          <input id="pw" className="t" type="password" autoComplete="current-password" value={pw} onChange={(e) => setPw(e.target.value)} />
          {err && <div className="warn" role="alert">{err}</div>}
          <button className="btn primary block" style={{ marginTop: 22 }} disabled={!email || !pw || !!busy}>{busy === 'form' ? 'Signing in…' : 'Sign in'}</button>
        </form>
        <p className="fine">Signing in selects your customer type and fills in your details. You can still book without an account.</p>

        {demo.customers.length > 0 && (
          <div style={{ marginTop: 36 }}>
            <h2 style={{ fontSize: 20 }}>Demo customers <span className="tag">password {demo.password}</span></h2>
            <p className="muted" style={{ marginTop: 0 }}>Each profile is a real customer in the commercetools project, with a different customer type.</p>
            {demo.customers.map((c) => (
              <div key={c.email} className="pcard" style={{ marginBottom: 14, display: 'flex', alignItems: 'center', gap: 16, justifyContent: 'space-between' }}>
                <div>
                  <b>{c.name}</b> <span className="badge">{c.type}</span><br />
                  <span className="muted" style={{ fontSize: 14 }}>{c.detail} · {c.email}</span>
                </div>
                <button className="btn" style={{ margin: 0, whiteSpace: 'nowrap' }} disabled={!!busy} onClick={() => signIn(c.email, demo.password ?? '', c.email)}>
                  {busy === c.email ? 'Signing in…' : 'Use demo credentials'}
                </button>
              </div>
            ))}
          </div>
        )}
      </div></div>
    </div>
  );
}

export default function Page() { return <Suspense><LoginForm /></Suspense>; }
