'use client';

import { useState } from 'react';
import { createBrowserSupabaseClient } from '@/shared/db/client';

const DEFAULT_CLUB_ID = '11111111-1111-4111-8111-111111111101';

interface MentorMatch {
  senior_id: string;
  full_name: string;
  score: number;
  reason: string;
  skill_overlap: string[];
}

export default function PeopleMentorsPage() {
  const [matches, setMatches] = useState<MentorMatch[]>([]);
  const [topic, setTopic] = useState<string>('Event permissions & budget SOPs');
  const [status, setStatus] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);

  async function loadMatches(): Promise<void> {
    setLoading(true);
    setStatus('');
    try {
      const supabase = createBrowserSupabaseClient();
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData.session?.access_token;
      const userId = sessionData.session?.user.id;

      if (!token || !userId) {
        setStatus('Sign in at /auth first to load mentor matches.');
        return;
      }

      const res = await fetch(
        `/api/v1/match/${encodeURIComponent(userId)}?club_id=${encodeURIComponent(DEFAULT_CLUB_ID)}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      const body = (await res.json()) as { matches?: MentorMatch[]; error?: { message?: string } };
      if (!res.ok) {
        setStatus(body.error?.message ?? 'Failed to load matches.');
        return;
      }
      setMatches(body.matches ?? []);
    } catch (err) {
      setStatus(err instanceof Error ? err.message : 'Unexpected error.');
    } finally {
      setLoading(false);
    }
  }

  async function requestMentor(mentorId: string): Promise<void> {
    setStatus('');
    const supabase = createBrowserSupabaseClient();
    const { data: sessionData } = await supabase.auth.getSession();
    const token = sessionData.session?.access_token;
    if (!token) {
      setStatus('Sign in at /auth first.');
      return;
    }

    const res = await fetch('/api/v1/match/request', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        club_id: DEFAULT_CLUB_ID,
        mentor_id: mentorId,
        topic,
      }),
    });
    const body = (await res.json()) as { error?: { message?: string } };
    setStatus(res.ok ? 'Mentorship request sent (status: requested).' : body.error?.message ?? 'Request failed.');
  }

  return (
    <section>
      <h1 style={{ marginTop: 0 }}>Mentor Matching</h1>
      <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
        <input
          type="text"
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          placeholder="Mentorship topic"
          style={{ flex: 1, padding: 10, borderRadius: 8, background: '#111827', color: '#f9fafb', border: '1px solid #374151' }}
        />
        <button
          type="button"
          onClick={loadMatches}
          disabled={loading}
          style={{ padding: '10px 16px', borderRadius: 8, border: 'none', background: '#2563eb', color: '#fff', fontWeight: 600, cursor: 'pointer' }}
        >
          {loading ? 'Loading…' : 'Find Top-5 Mentors'}
        </button>
      </div>

      {status && <p style={{ color: '#93c5fd', fontSize: 14 }}>{status}</p>}

      <div style={{ display: 'grid', gap: 12 }}>
        {matches.map((m) => (
          <article key={m.senior_id} style={{ padding: 16, borderRadius: 10, background: '#111827', border: '1px solid #1f2937' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <strong>{m.full_name}</strong>
              <span style={{ fontSize: 12, color: '#9ca3af' }}>Score: {m.score}</span>
            </div>
            <p style={{ margin: '6px 0', color: '#d1d5db', fontSize: 13 }}>{m.reason}</p>
            <button
              type="button"
              onClick={() => requestMentor(m.senior_id)}
              style={{ marginTop: 6, padding: '6px 12px', borderRadius: 6, border: 'none', background: '#16a34a', color: '#fff', fontWeight: 600, cursor: 'pointer' }}
            >
              Request Mentorship
            </button>
          </article>
        ))}
      </div>
    </section>
  );
}