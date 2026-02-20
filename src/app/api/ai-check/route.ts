import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { env } from '@/lib/env';
import { supabaseAdmin } from '@/lib/supabase';
import { openRouterChat } from '@/lib/openrouter';

export async function POST(req: NextRequest) {
  try {
    const authHeader = req.headers.get('authorization') || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;
    if (!token) return NextResponse.json({ error: 'Missing bearer token' }, { status: 401 });

    const sbAuth = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_ANON_KEY, {
      global: { headers: { Authorization: `Bearer ${token}` } },
      auth: { persistSession: false },
    });

    const { data: userData, error: userErr } = await sbAuth.auth.getUser();
    if (userErr || !userData.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json();
    const documentId = String(body.documentId || '');
    const checkType = String(body.checkType || 'gap_check');
    if (!documentId) return NextResponse.json({ error: 'documentId required' }, { status: 400 });

    const admin = supabaseAdmin();
    const { data: doc, error: docErr } = await admin.from('documents').select('*').eq('id', documentId).single();
    if (docErr) return NextResponse.json({ error: docErr.message }, { status: 400 });

    const prompt = `Run a ${checkType} compliance check. Return JSON with keys: summary, missing_items (string[]), risk_level (low|medium|high), suggested_tasks (string[]).
\nDocument type: ${doc.doc_type}\nDocument URL: ${doc.file_url}\nDocument text: ${(doc.content_text || '').slice(0, 6000)}`;

    const content = await openRouterChat(prompt);

    let aiJson: any = null;
    try {
      aiJson = JSON.parse(content);
    } catch {
      aiJson = { raw: content };
    }

    const { data: inserted, error: insErr } = await admin
      .from('ai_checks')
      .insert({ document_id: documentId, check_type: checkType, ai_result: aiJson })
      .select('*')
      .single();

    if (insErr) return NextResponse.json({ error: insErr.message }, { status: 400 });

    return NextResponse.json({ ok: true, ai: inserted });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message ?? 'Server error' }, { status: 500 });
  }
}
