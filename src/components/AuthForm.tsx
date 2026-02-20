'use client';

import { useState } from 'react';
import { supabaseBrowser } from '@/lib/supabase';

export function AuthForm({ mode }: { mode: 'login' | 'signup' }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    try {
      const sb = supabaseBrowser();
      if (mode === 'signup') {
        const { error } = await sb.auth.signUp({ email, password });
        if (error) throw error;
        setMsg('Account created. You can log in now.');
      } else {
        const { error } = await sb.auth.signInWithPassword({ email, password });
        if (error) throw error;
        window.location.href = '/app';
      }
    } catch (err: any) {
      setMsg(err?.message ?? 'Something went wrong');
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="card" style={{ maxWidth: 520 }}>
      <div style={{ fontWeight: 800, fontSize: 18 }}>{mode === 'signup' ? 'Create account' : 'Login'}</div>
      <div className="hr" />
      <label className="small">Email</label>
      <input className="input" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@company.com" />
      <div style={{ height: 10 }} />
      <label className="small">Password</label>
      <input className="input" type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" />
      <div className="hr" />
      <button className={`btn primary`} disabled={busy} type="submit">{busy ? 'Please wait…' : (mode === 'signup' ? 'Sign up' : 'Login')}</button>
      <div style={{ height: 10 }} />
      {msg ? <div className="small">{msg}</div> : null}
      <div className="hr" />
      <div className="row">
        {mode === 'signup' ? (
          <a className="btn" href="/login">Have an account? Login</a>
        ) : (
          <a className="btn" href="/signup">New here? Create account</a>
        )}
        <a className="btn" href="/">Home</a>
      </div>
    </form>
  );
}
