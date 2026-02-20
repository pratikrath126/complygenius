'use client';

import { useEffect, useMemo, useState } from 'react';
import { supabaseBrowser } from '@/lib/supabase';

type Task = {
  id: string;
  due_date: string | null;
  status: string;
  notes: string | null;
  regulation_id: string | null;
  created_at: string;
};

export default function TasksPage() {
  const sb = useMemo(() => supabaseBrowser(), []);
  const [orgId, setOrgId] = useState<string | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [due, setDue] = useState('');
  const [notes, setNotes] = useState('');
  const [msg, setMsg] = useState<string | null>(null);

  async function load() {
    setMsg(null);
    const { data: sess } = await sb.auth.getSession();
    const uid = sess.session?.user.id;
    if (!uid) return;
    const { data: prof, error: pe } = await sb.from('profiles').select('organization_id').eq('user_id', uid).maybeSingle();
    if (pe) return setMsg(pe.message);
    const oid = (prof as any)?.organization_id as string | null;
    setOrgId(oid);
    if (!oid) return;
    const { data, error } = await sb
      .from('compliance_tasks')
      .select('*')
      .eq('organization_id', oid)
      .order('created_at', { ascending: false })
      .limit(100);
    if (error) setMsg(error.message);
    setTasks((data as any) ?? []);
  }

  useEffect(() => { void load(); }, []);

  async function createTask() {
    if (!orgId) return;
    setMsg(null);
    const { error } = await sb.from('compliance_tasks').insert({
      organization_id: orgId,
      regulation_id: null,
      due_date: due || null,
      status: 'pending',
      notes: notes || null,
    });
    if (error) return setMsg(error.message);
    setDue('');
    setNotes('');
    await load();
  }

  async function markDone(id: string) {
    setMsg(null);
    const { error } = await sb.from('compliance_tasks').update({ status: 'completed', completed_at: new Date().toISOString() }).eq('id', id);
    if (error) return setMsg(error.message);
    await load();
  }

  return (
    <div className="grid">
      <div className="card col6">
        <div style={{ fontWeight: 900, fontSize: 18 }}>Compliance Tasks</div>
        <div className="small">Org-scoped tasks with audit timestamps.</div>
        <div className="hr" />
        <div className="small">Due date (optional)</div>
        <input className="input" type="date" value={due} onChange={(e) => setDue(e.target.value)} />
        <div style={{ height: 10 }} />
        <div className="small">Notes</div>
        <textarea className="input" style={{ minHeight: 110 }} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="E.g., renew trade license; attach receipt." />
        <div className="hr" />
        <button className="btn primary" onClick={createTask} disabled={!notes}>Create task</button>
        {msg ? <div className="small" style={{ marginTop: 10 }}>{msg}</div> : null}
      </div>

      <div className="card col6">
        <div style={{ fontWeight: 900, fontSize: 18 }}>Recent tasks</div>
        <div className="hr" />
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {tasks.map((t) => (
            <div key={t.id} className="card" style={{ padding: 12, opacity: t.status === 'completed' ? 0.7 : 1 }}>
              <div className="row" style={{ justifyContent: 'space-between' }}>
                <div style={{ fontWeight: 800 }}>{t.status.toUpperCase()}</div>
                {t.due_date ? <span className="badge">Due {t.due_date}</span> : <span className="badge">No due date</span>}
              </div>
              <div className="hr" />
              <div style={{ whiteSpace: 'pre-wrap' }}>{t.notes}</div>
              <div className="hr" />
              {t.status !== 'completed' ? (
                <button className="btn" onClick={() => markDone(t.id)}>Mark completed</button>
              ) : (
                <span className="small">Completed</span>
              )}
            </div>
          ))}
          {tasks.length === 0 ? <div className="small">No tasks yet.</div> : null}
        </div>
      </div>
    </div>
  );
}
