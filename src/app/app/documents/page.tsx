'use client';

import { useEffect, useMemo, useState } from 'react';
import { supabaseBrowser } from '@/lib/supabase';

type Doc = {
  id: string;
  doc_type: string | null;
  file_url: string;
  content_text: string | null;
  is_verified: boolean;
  uploaded_at: string;
};

export default function DocumentsPage() {
  const sb = useMemo(() => supabaseBrowser(), []);
  const [orgId, setOrgId] = useState<string | null>(null);
  const [docs, setDocs] = useState<Doc[]>([]);
  const [docType, setDocType] = useState('license');
  const [fileUrl, setFileUrl] = useState('');
  const [content, setContent] = useState('');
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

    const { data, error } = await sb.from('documents').select('*').eq('organization_id', oid).order('uploaded_at', { ascending: false }).limit(50);
    if (error) setMsg(error.message);
    setDocs((data as any) ?? []);
  }

  useEffect(() => { void load(); }, []);

  async function addDoc() {
    if (!orgId) return;
    setMsg(null);
    const { data: sess } = await sb.auth.getSession();
    const uid = sess.session?.user.id;

    const { error } = await sb.from('documents').insert({
      organization_id: orgId,
      file_url: fileUrl,
      doc_type: docType,
      content_text: content || null,
      uploaded_by: uid,
      is_verified: false,
    });
    if (error) return setMsg(error.message);
    setFileUrl('');
    setContent('');
    await load();
  }

  return (
    <div className="grid">
      <div className="card col6">
        <div style={{ fontWeight: 900, fontSize: 18 }}>Documents</div>
        <div className="small">Store compliance documents metadata & text for AI checks.</div>
        <div className="hr" />
        <div className="small">Doc type</div>
        <input className="input" value={docType} onChange={(e) => setDocType(e.target.value)} />
        <div style={{ height: 10 }} />
        <div className="small">File URL (can be Drive link / internal link)</div>
        <input className="input" value={fileUrl} onChange={(e) => setFileUrl(e.target.value)} placeholder="https://..." />
        <div style={{ height: 10 }} />
        <div className="small">Paste relevant text (optional, used for AI checks)</div>
        <textarea className="input" style={{ minHeight: 140 }} value={content} onChange={(e) => setContent(e.target.value)} placeholder="Paste key clauses / permit details..." />
        <div className="hr" />
        <button className="btn primary" onClick={addDoc} disabled={!fileUrl}>Add document</button>
        {msg ? <div className="small" style={{ marginTop: 10 }}>{msg}</div> : null}
      </div>

      <div className="card col6">
        <div style={{ fontWeight: 900, fontSize: 18 }}>Recent uploads</div>
        <div className="hr" />
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {docs.map((d) => (
            <div key={d.id} className="card" style={{ padding: 12 }}>
              <div className="row" style={{ justifyContent: 'space-between' }}>
                <div style={{ fontWeight: 800 }}>{d.doc_type ?? 'document'}</div>
                <span className="badge">{d.is_verified ? 'verified' : 'unverified'}</span>
              </div>
              <div className="small">Uploaded {new Date(d.uploaded_at).toLocaleString()}</div>
              <div className="hr" />
              <a className="btn" href={d.file_url} target="_blank" rel="noreferrer">Open link</a>
              {d.content_text ? (
                <div className="small" style={{ marginTop: 10, whiteSpace: 'pre-wrap' }}>{d.content_text.slice(0, 400)}{d.content_text.length > 400 ? '…' : ''}</div>
              ) : null}
            </div>
          ))}
          {docs.length === 0 ? <div className="small">No documents yet.</div> : null}
        </div>
      </div>
    </div>
  );
}
