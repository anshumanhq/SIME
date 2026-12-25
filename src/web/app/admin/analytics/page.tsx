// src/web/app/admin/analytics/page.tsx
'use client';

import { useState } from 'react';
import { createBrowserSupabaseClient } from '@/shared/db/client';

const DEFAULT_CLUB_ID = '11111111-1111-4111-8111-111111111101';

interface Kpis {
  memories: number;
  documents: number;
  tasks: number;
  onboardingAvgPct: number;
}

export default function AdminAnalyticsPage() {
  const [kpis, setKpis] = useState<Kpis>({ memories: 0, documents: 0, tasks: 0, onboardingAvgPct: 0 });
  const [status, setStatus] = useState<string>('');

  async function loadKpis(): Promise<void> {
    setStatus('');
    const supabase = createBrowserSupabaseClient();
    const { data: sessionData } = await supabase.auth.getSession();
    if (!sessionData.session) {
      setStatus('Sign in at /auth to view club analytics.');
      return;
    }

    const [memRes, docRes, taskRes, progRes] = await Promise.all([
      supabase.from('memories' as never).select('id', { count: 'exact', head: true }).eq('club_id', DEFAULT_CLUB_ID),
      supabase.from('documents' as never).select('id', { count: 'exact', head: true }).eq('club_id', DEFAULT_CLUB_ID),
      supabase.from('tasks' as never).select('id', { count: 'exact', head: true }).eq('club_id', DEFAULT_CLUB_ID),
      supabase.from('handover_progress' as never).select('progress_pct').eq('club_id', DEFAULT_CLUB_ID),
    ]);

    const rows = Array.isArray(progRes.data) ? (progRes.data as Array<{ progress_pct?: number }>) : [];
    const avg =
      rows.length > 0
        ? Math.round(rows.reduce((sum, r) => sum + (r.progress_pct ?? 0), 0) / rows.length)
        : 0;

    setKpis({
      memories: memRes.count ?? 0,
      documents: docRes.count ?? 0,
      tasks: taskRes.count ?? 0,
      onboardingAvgPct: avg,
    });
  }

  const cards = [
    { label: 'Memories Stored', value: kpis.memories },
    { label: 'Documents Drafted/Approved', value: kpis.documents },
    { label: 'Tracked Tasks', value: kpis.tasks },
    { label: 'Onboarding Avg %', value: `${kpis.onboardingAvgPct}%` },
  ];

  return (
    <section>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <h1 style={{ margin: 0 }}>Club Analytics</h1>
        <button
          type="button"
          onClick={loadKpis}
          style={{ padding: '8px 14px', borderRadius: 8, border: 'none', background: '#2563eb', color: '#fff', fontWeight: 600, cursor: 'pointer' }}
        >
          Load KPIs
        </button>
      </div>
      {status && <p style={{ color: '#f87171', fontSize: 14 }}>{status}</p>}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: 12 }}>
        {cards.map((c) => (
          <div key={c.label} style={{ padding: 18, borderRadius: 10, background: '#111827', border: '1px solid #1f2937' }}>
            <div style={{ fontSize: 12, color: '#9ca3af' }}>{c.label}</div>
            <div style={{ fontSize: 28, fontWeight: 700, marginTop: 6 }}>{c.value}</div>
          </div>
        ))}
      </div>
    </section>
  );
}