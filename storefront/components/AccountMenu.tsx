'use client';
import React, { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import type { Profile } from '@/lib/types';

/** "Sign in" link, or "Signed in as X · Sign out". Fetches the profile from /api/me. */
export default function AccountMenu() {
  const pathname = usePathname();
  const [profile, setProfile] = useState<Profile | null | undefined>(undefined);
  useEffect(() => {
    let live = true;
    fetch('/api/me').then((r) => r.json()).then((j) => live && setProfile(j.profile ?? null)).catch(() => live && setProfile(null));
    return () => { live = false; };
  }, []);
  if (profile === undefined || pathname === '/login' || pathname === '/gate') return null;
  if (!profile) return <a href={`/login?next=${encodeURIComponent(pathname === '/' ? '/book' : pathname)}`} style={{ fontWeight: 600 }}>Sign in</a>;
  const out = async () => { await fetch('/api/logout', { method: 'POST' }); window.location.reload(); };
  return (
    <span style={{ fontSize: 14 }}>
      Signed in as <b>{profile.first || profile.name}</b> · <a href="#signout" onClick={(e) => { e.preventDefault(); void out(); }}>Sign out</a>
    </span>
  );
}
