'use client';

import { useEffect, useMemo, useState } from 'react';
import { supabaseBrowser } from '@/lib/supabase';

type Regulation = {
  id: string;
  geo_scope: string;
  region_code: string;
  industry: string | null;
  title: string | null;
  description: string;
  effective_date: string | null;
  url: string | null;
};

export default function RegulationsPage() {
  const sb = useMemo(() => supabaseBrowser(), []);
  const [items, setItems] = useState<Regulation[]>([]);
  const [form, setForm] = useState({ geo_scope: 'state', region_code: 'IN-MH', industry: 'hospitality', title: '', description: '', url: '' });
  const [msg, setMsg] = useState<string | null>(null);

  async function load() {
    const { data, error } = await sb.from('regulations').select('*').order('created_at', { ascending: false }).limit(50);
    if (error) setMsg(error.message);
    setItems((data as any) ?? []);
  }

  useEffect(() => { void load(); }, []);

  async function create() {
    setMsg(null);
    const { error } = await sb.from('regulations').insert({
      geo_scope: form.geo_scope,
      region_code: form.region_code,
      industry: form.industry,
      title: form.title,
      description: form.description,
      url: form.url || null,
    });
    if (error) return setMsg(error.message);
    setForm({ ...form, title: '', description: '', url: '' });
    await load();
  }

  return (
    <div className="grid">
      <div className="card col6">
        <div style={{ fontWeight: 900, fontSize: 18 }}>Regulations</div>
        <div className="small">Create & store hyper-local regulations. (DB-backed)</div>
        <div className="hr" />
        <div className="small">Geo scope</div>
        <input className="input" value={form.geo_scope} onChange={(e) => setForm({ ...form, geo_scope: e.target.value })} />
        <div style={{ height: 10 }} />
        <div className="small">Region code</div>
        <input className="input" value={form.region_code} onChange={(e) => setForm({ ...form, region_code: e.target.value })} />
        <div style={{ height: 10 }} />
        <div className="small">Industry</div>
        <input className="input" value={form.industry} onChange={(e) => setForm({ ...form, industry: e.target.value })} />
        <div style={{ height: 10 }} />
        <div className="small">Title</div>
        <input className="input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
        <div style={{ height: 10 }} />
        <div className="small">Description</div>
        <textarea className="input" style={{ minHeight: 110 }} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
        <div style={{ height: 10 }} />
        <div className="small">Source URL (optional)</div>
        <input className="input" value={form.url} onChange={(e) => setForm({ ...form, url: e.target.value })} />
        <div className="hr" />
        <button className="btn primary" onClick={create} disabled={!form.description}>Add regulation</button>
        {msg ? <div className="small" style={{ marginTop: 10 }}>{msg}</div> : null}
      </div>

      <div className="card col6">
        <div style={{ fontWeight: 900, fontSize: 18 }}>Recent</div>
        <div className="hr" />
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {items.map((r) => (
            <div key={r.id} className="card" style={{ padding: 12 }}>
              <div className="row" style={{ justifyContent: 'space-between' }}>
                <div style={{ fontWeight: 800 }}>{r.title || 'Untitled regulation'}</div>
                <span className="badge">{r.region_code}</span>
              </div>
              <div className="small">{r.geo_scope} • {r.industry ?? 'any industry'}</div>
              <div className="hr" />
              <div style={{ whiteSpace: 'pre-wrap', lineHeight: 1.5 }}>{r.description}</div>
              {r.url ? (
                <div className="small" style={{ marginTop: 8 }}>
                  Source: <a href={r.url} target="_blank" rel="noreferrer">{r.url}</a>
                </div>
              ) : null}
            </div>
          ))}
          {items.length === 0 ? <div className="small">No regulations yet.</div> : null}
        </div>
      </div>
    </div>
  );
}
