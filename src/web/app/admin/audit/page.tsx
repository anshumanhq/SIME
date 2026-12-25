'use client';

import { useState, type FormEvent } from 'react';
import { createBrowserSupabaseClient } from '@/shared/db/client';

interface AuditRow {
  id: string;
  action: string;
  entity_type: string;
  entity_id: string | null;
  actor_id: string | null;
  created_at: string;
}

const DEFAULT_CLUB_ID = '11111111-1111-4111-8111-111111111101';

export default function AdminAuditPage() {
  const [actionFilter, setActionFilter] = useState<string>('');
  const [rows, setRows] = useState<AuditRow[]>([]);
  const [status, setStatus] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);

  async function handleLoad(e: FormEvent): Promise<void> {
    e.preventDefault();
    setLoading(true);
    setStatus('');

    try {
      const supabase = createBrowserSupabaseClient();
      const { data: sessionData } = await supabase.auth.getSession();
      if (!sessionData.session) {
        setStatus('Please sign in at /auth as lead, faculty, or admin.');
        return;
      }

      let query = supabase
        .from('audit_logs' as never)
        .select('id, action, entity_type, entity_id, actor_id, created_at')
        .eq('club_id', DEFAULT_CLUB_ID)
        .order('created_at', { ascending: false })
        .limit(50);

      if (actionFilter.trim().length > 0) {
        query = query.ilike('action', `%${actionFilter.trim()}%`);
      }

      const { data, error } = await query;
      if (error) {
        setStatus(error.message);
        return;
      }
      setRows(Array.isArray(data) ? (data as AuditRow[]) : []);
    } catch (err) {
      setStatus(err instanceof Error ? err.message : 'Failed to load audit logs.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <section>
      <h1 style={{ marginTop: 0 }}>Audit Log</h1>
      <form onSubmit={handleLoad} style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
        <input
          type="text"
          value={actionFilter}
          onChange={(e) => setActionFilter(e.target.value)}
          placeholder="Filter by action (e.g. memory.approve, task.update)"
          style={{
            flex: 1,
            padding: '10px 12px',
            borderRadius: 8,
            border: '1px solid #374151',
            background: '#111827',
            color: '#f9fafb',
          }}
        />
        <button
          type="submit"
          disabled={loading}
          style={{
            padding: '10px 16px',
            borderRadius: 8,
            border: 'none',
            background: '#2563eb',
            color: '#fff',
            fontWeight: 600,
            cursor: loading ? 'not-allowed' : 'pointer',
          }}
        >
          {loading ? 'Loading…' : 'Load Logs'}
        </button>
      </form>

      {status && <p style={{ color: '#f87171', fontSize: 14 }}>{status}</p>}

      <div style={{ display: 'grid', gap: 8 }}>
        {rows.map((row) => (
          <div
            key={row.id}
            style={{
              padding: 12,
              borderRadius: 8,
              background: '#111827',
              border: '1px solid #1f2937',
              fontSize: 13,
            }}
          >
            <strong>{row.action}</strong> · {row.entity_type} ·{' '}
            <span style={{ color: '#9ca3af' }}>{new Date(row.created_at).toLocaleString()}</span>
          </div>
        ))}
      </div>
    </section>
  );
}