'use client';

import { useEffect, useMemo, useState } from 'react';
import { supabaseBrowser } from '@/lib/supabase';

type Doc = { id: string; doc_type: string | null; file_url: string; content_text: string | null };

type AICheck = { id: string; document_id: string; check_type: string | null; ai_result: any; checked_at: string };

export default function AIPage() {
  const sb = useMemo(() => supabaseBrowser(), []);
  const [orgId, setOrgId] = useState<string | null>(null);
  const [docs, setDocs] = useState<Doc[]>([]);
  const [checks, setChecks] = useState<AICheck[]>([]);
  const [selected, setSelected] = useState<string>('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  async function load() {
    setMsg(null);
    const { data: sess } = await sb.auth.getSession();
    const uid = sess.session?.user.id;
    if (!uid) return;
    const { data: prof } = await sb.from('profiles').select('organization_id').eq('user_id', uid).maybeSingle();
    const oid = (prof as any)?.organization_id as string | null;
    setOrgId(oid);
    if (!oid) return;

    const d = await sb.from('documents').select('id,doc_type,file_url,content_text').eq('organization_id', oid).order('uploaded_at', { ascending: false });
    if (d.error) setMsg(d.error.message);
    setDocs((d.data as any) ?? []);

    const c = await sb
      .from('ai_checks')
      .select('*')
      .order('checked_at', { ascending: false })
      .limit(50);
    if (c.error) setMsg(c.error.message);
    setChecks((c.data as any) ?? []);

    if (!selected && d.data && d.data.length > 0) setSelected((d.data as any)[0].id);
  }

  useEffect(() => { void load(); }, []);

  async function runCheck() {
    setBusy(true);
    setMsg(null);
    try {
      const { data: sess } = await sb.auth.getSession();
      const token = sess.session?.access_token;
      if (!token) throw new Error('Not logged in');
      if (!selected) throw new Error('Select a document first');

      const res = await fetch('/api/ai-check', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ documentId: selected, checkType: 'gap_check' }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'AI check failed');
      await load();
    } catch (e: any) {
      setMsg(e?.message ?? 'Failed');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid">
      <div className="card col6">
        <div style={{ fontWeight: 900, fontSize: 18 }}>AI Document Checks</div>
        <div className="small">Runs via OpenRouter (free model) on server, stores results in Supabase.</div>
        <div className="hr" />
        <div className="small">Select document</div>
        <select className="input" value={selected} onChange={(e) => setSelected(e.target.value)}>
          {docs.map((d) => (
            <option key={d.id} value={d.id}>{d.doc_type ?? 'document'} — {d.file_url.slice(0, 40)}</option>
          ))}
        </select>
        <div className="hr" />
        <button className="btn primary" onClick={runCheck} disabled={busy || !selected}>{busy ? 'Running…' : 'Run gap check'}</button>
        {msg ? <div className="small" style={{ marginTop: 10 }}>{msg}</div> : null}
        {!process.env.NEXT_PUBLIC_SUPABASE_URL ? null : null}
      </div>

      <div className="card col6">
        <div style={{ fontWeight: 900, fontSize: 18 }}>Recent results</div>
        <div className="hr" />
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {checks.map((c) => (
            <div key={c.id} className="card" style={{ padding: 12 }}>
              <div className="row" style={{ justifyContent: 'space-between' }}>
                <div style={{ fontWeight: 800 }}>{c.check_type ?? 'check'}</div>
                <span className="badge">{new Date(c.checked_at).toLocaleString()}</span>
              </div>
              <div className="hr" />
              <pre style={{ margin: 0, whiteSpace: 'pre-wrap', fontSize: 12, lineHeight: 1.4 }}>{JSON.stringify(c.ai_result, null, 2)}</pre>
            </div>
          ))}
          {checks.length === 0 ? <div className="small">No AI checks yet.</div> : null}
        </div>
      </div>
    </div>
  );
}
