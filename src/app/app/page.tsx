'use client';

import { useEffect, useMemo, useState } from 'react';
import { supabaseBrowser } from '@/lib/supabase';

export default function AppHome() {
  const sb = useMemo(() => supabaseBrowser(), []);
  const [stats, setStats] = useState<{ regs: number; tasksPending: number; docs: number } | null>(null);

  useEffect(() => {
    (async () => {
      const { data: sess } = await sb.auth.getSession();
      const uid = sess.session?.user.id;
      if (!uid) return;
      const { data: profile } = await sb.from('profiles').select('organization_id').eq('user_id', uid).maybeSingle();
      const orgId = (profile as any)?.organization_id as string | null;
      if (!orgId) return;

      const [regs, tasks, docs] = await Promise.all([
        sb.from('regulations').select('id', { count: 'exact', head: true }),
        sb.from('compliance_tasks').select('id', { count: 'exact', head: true }).eq('organization_id', orgId).eq('status', 'pending'),
        sb.from('documents').select('id', { count: 'exact', head: true }).eq('organization_id', orgId),
      ]);

      setStats({
        regs: regs.count ?? 0,
        tasksPending: tasks.count ?? 0,
        docs: docs.count ?? 0,
      });
    })();
  }, [sb]);

  return (
    <div className="grid">
      <div className="card col12">
        <div style={{ fontWeight: 800, fontSize: 18 }}>Overview</div>
        <div className="small">Real-time counts are pulled from Supabase (RLS-enabled).</div>
      </div>
      <div className="card col6">
        <div className="badge">Regulations</div>
        <div className="hr" />
        <div style={{ fontSize: 34, fontWeight: 900 }}>{stats?.regs ?? '—'}</div>
        <div className="small">Total regulations in your workspace</div>
      </div>
      <div className="card col6">
        <div className="badge">Tasks Pending</div>
        <div className="hr" />
        <div style={{ fontSize: 34, fontWeight: 900 }}>{stats?.tasksPending ?? '—'}</div>
        <div className="small">Pending compliance tasks for your org</div>
      </div>
      <div className="card col6">
        <div className="badge">Documents</div>
        <div className="hr" />
        <div style={{ fontSize: 34, fontWeight: 900 }}>{stats?.docs ?? '—'}</div>
        <div className="small">Documents logged (metadata stored in DB)</div>
      </div>
      <div className="card col6">
        <div className="badge">Next actions</div>
        <div className="hr" />
        <div className="row">
          <a className="btn primary" href="/app/regulations">Add regulation</a>
          <a className="btn primary" href="/app/tasks">Create task</a>
          <a className="btn primary" href="/app/documents">Upload document</a>
        </div>
      </div>
    </div>
  );
}
