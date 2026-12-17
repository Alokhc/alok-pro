'use client';
import { useState } from 'react';

export default function Login() {
  const [pw, setPw] = useState(''), [err, setErr] = useState(''), [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setErr('');
    const r = await fetch('/api/admin/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ password: pw }) });
    if (r.ok) { const next = new URLSearchParams(location.search).get('next'); location.href = next && next.startsWith('/admin') ? next : '/admin'; return; }
    setErr((await r.json().catch(() => ({}))).error || 'Could not sign in.'); setBusy(false);
  }
  return (
    <div className="login">
      <form onSubmit={submit}>
        <p style={{ fontFamily: 'var(--mono)', fontSize: 11, letterSpacing: '.16em', color: 'var(--red)' }}>ADMIN</p>
        <h1>Sign in</h1>
        <div className="field"><label htmlFor="pw">Password</label>
          <input id="pw" type="password" autoComplete="current-password" value={pw} onChange={e => setPw(e.target.value)} autoFocus /></div>
        <button className="btn main" disabled={busy || !pw}>{busy ? 'Signing in…' : 'Sign in'}</button>
        {err && <p className="err">{err}</p>}
        <a href="/" style={{ fontSize: 13, color: 'var(--mute)' }}>← Back to site</a>
      </form>
    </div>
  );
}
