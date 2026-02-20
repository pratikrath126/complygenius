'use client';

import { useEffect, useState } from 'react';
import { supabaseBrowser } from '@/lib/supabase';

type Profile = {
  user_id: string;
  email: string | null;
  full_name: string | null;
  organization_id: string | null;
};

export function AppShell({ children }: { children: React.ReactNode }) {
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<Profile | null>(null);

  useEffect(() => {
    const sb = supabaseBrowser();
    (async () => {
      const { data } = await sb.auth.getSession();
      if (!data.session) {
        window.location.href = '/login';
        return;
      }
      const user = data.session.user;
      const { data: p } = await sb.from('profiles').select('*').eq('user_id', user.id).maybeSingle();
      if (!p) {
        // Create a default profile shell; user must pick org on onboarding
        await sb.from('profiles').upsert({ user_id: user.id, email: user.email, full_name: null, organization_id: null });
      }
      const { data: p2 } = await sb.from('profiles').select('*').eq('user_id', user.id).maybeSingle();
      setProfile(p2 as any);
      setLoading(false);
    })();
  }, []);

  useEffect(() => {
    if (!loading && profile && !profile.organization_id) {
      if (!window.location.pathname.startsWith('/app/onboarding')) {
        window.location.href = '/app/onboarding';
      }
    }
  }, [loading, profile]);

  async function logout() {
    const sb = supabaseBrowser();
    await sb.auth.signOut();
    window.location.href = '/';
  }

  if (loading) return <div className="container"><div className="card">Loading…</div></div>;

  return (
    <div className="container">
      <div className="nav">
        <div>
          <div style={{ fontWeight: 900 }}>ComplianceGenius</div>
          <div className="small">Signed in as {profile?.email ?? 'user'}</div>
        </div>
        <div className="navlinks">
          <a className="btn" href="/app">Overview</a>
          <a className="btn" href="/app/regulations">Regulations</a>
          <a className="btn" href="/app/tasks">Tasks</a>
          <a className="btn" href="/app/documents">Documents</a>
          <a className="btn" href="/app/ai">AI Checks</a>
          <button className="btn" onClick={logout}>Logout</button>
        </div>
      </div>
      {children}
    </div>
  );
}
