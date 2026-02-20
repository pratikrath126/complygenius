'use client';

import { useMemo, useState } from 'react';
import { supabaseBrowser } from '@/lib/supabase';

export default function OnboardingPage() {
  const sb = useMemo(() => supabaseBrowser(), []);
  const [orgName, setOrgName] = useState('');
  const [fullName, setFullName] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  async function createOrg() {
    setBusy(true);
    setMsg(null);
    try {
      const { data: sess } = await sb.auth.getSession();
      const user = sess.session?.user;
      if (!user) throw new Error('Not logged in');

      const { data: org, error: orgErr } = await sb.from('organizations').insert({ name: orgName }).select('*').single();
      if (orgErr) throw orgErr;

      const { error: profErr } = await sb
        .from('profiles')
        .upsert({ user_id: user.id, email: user.email, full_name: fullName || null, organization_id: org.id });
      if (profErr) throw profErr;

      window.location.href = '/app';
    } catch (e: any) {
      setMsg(e?.message ?? 'Failed');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="card" style={{ maxWidth: 720 }}>
      <div style={{ fontWeight: 900, fontSize: 18 }}>Set up your organization</div>
      <div className="small">This creates real rows in Supabase and enables org-scoped RLS for tasks/documents.</div>
      <div className="hr" />
      <label className="small">Your name</label>
      <input className="input" value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Jane Doe" />
      <div style={{ height: 10 }} />
      <label className="small">Organization name</label>
      <input className="input" value={orgName} onChange={(e) => setOrgName(e.target.value)} placeholder="Acme Foods Pvt Ltd" />
      <div className="hr" />
      <button className="btn primary" disabled={busy || !orgName} onClick={createOrg}>
        {busy ? 'Creating…' : 'Create organization'}
      </button>
      {msg ? <div className="small" style={{ marginTop: 10 }}>{msg}</div> : null}
    </div>
  );
}
