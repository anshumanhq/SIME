'use client';

import { useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { createBrowserSupabaseClient } from '@/shared/db/client';

const DEFAULT_CLUB_ID = '11111111-1111-4111-8111-111111111101';

export default function MemoryDetailPage() {
  const params = useParams<{ id: string }>();
  const memoryId = params?.id ?? '';
  const [statusMessage, setStatusMessage] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);

  async function handleApprove(): Promise<void> {
    if (!memoryId) return;
    setLoading(true);
    setStatusMessage('');
    try {
      const supabase = createBrowserSupabaseClient();
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData.session?.access_token;

      if (!token) {
        setStatusMessage('Please sign in at /auth first.');
        return;
      }

      const res = await fetch(`/api/v1/memory/${encodeURIComponent(memoryId)}/approve`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ club_id: DEFAULT_CLUB_ID }),
      });

      const body = (await res.json()) as { error?: { message?: string } };
      if (!res.ok) {
        setStatusMessage(body.error?.message ?? 'Approval failed.');
        return;
      }

      setStatusMessage('Memory approved and logged in audit trail.');
    } catch (err) {
      setStatusMessage(err instanceof Error ? err.message : 'Unexpected error.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <section
      style={{
        padding: 24,
        borderRadius: 12,
        background: '#111827',
        border: '1px solid #1f2937',
      }}
    >
      <Link href="/knowledge/search" style={{ color: '#60a5fa', fontSize: 13, textDecoration: 'none' }}>
        ← Back to search
      </Link>
      <h1 style={{ marginTop: 12, fontSize: 20 }}>Memory Detail</h1>
      <p style={{ color: '#9ca3af', fontSize: 14 }}>ID: {memoryId}</p>
      <button
        type="button"
        onClick={handleApprove}
        disabled={loading}
        style={{
          marginTop: 12,
          padding: '8px 16px',
          borderRadius: 8,
          border: 'none',
          background: '#16a34a',
          color: '#ffffff',
          fontWeight: 600,
          cursor: loading ? 'not-allowed' : 'pointer',
        }}
      >
        {loading ? 'Approving…' : 'Approve Memory'}
      </button>
      {statusMessage && <p style={{ marginTop: 12, fontSize: 14, color: '#e5e7eb' }}>{statusMessage}</p>}
    </section>
  );
}