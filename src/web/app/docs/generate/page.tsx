'use client';

import { useState, type FormEvent } from 'react';
import { createBrowserSupabaseClient } from '@/shared/db/client';

const DEFAULT_CLUB_ID = '11111111-1111-4111-8111-111111111101';

export default function GenerateDocPage() {
  const [docType, setDocType] = useState<'permission_letter' | 'budget_sheet' | 'event_report' | 'approval_note'>('permission_letter');
  const [title, setTitle] = useState<string>('');
  const [venue, setVenue] = useState<string>('Seminar Hall B');
  const [budget, setBudget] = useState<string>('5000');
  const [signatory, setSignatory] = useState<string>('Dr. R. K. Mishra');
  const [status, setStatus] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);

  async function handleSubmit(e: FormEvent): Promise<void> {
    e.preventDefault();
    setSubmitting(true);
    setStatus('');

    try {
      const supabase = createBrowserSupabaseClient();
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData.session?.access_token;

      if (!token) {
        setStatus('Please sign in at /auth first.');
        return;
      }

      const res = await fetch('/api/v1/docs/generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          club_id: DEFAULT_CLUB_ID,
          doc_type: docType,
          title,
          payload: {
            venue,
            budget_estimated: Number(budget) || 0,
            signatory,
          },
        }),
      });

      const body = (await res.json()) as {
        data?: { id?: string; status?: string };
        error?: { message?: string };
      };

      if (!res.ok) {
        setStatus(body.error?.message ?? 'Failed to generate draft.');
        return;
      }

      setStatus(`Draft created (${body.data?.id ?? 'ok'}) — status: ${body.data?.status ?? 'draft'}`);
    } catch (err) {
      setStatus(err instanceof Error ? err.message : 'Unexpected error.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section
      style={{
        maxWidth: 640,
        padding: 24,
        borderRadius: 12,
        background: '#111827',
        border: '1px solid #1f2937',
      }}
    >
      <h1 style={{ marginTop: 0 }}>Generate Club Document Draft</h1>
      <form onSubmit={handleSubmit} style={{ display: 'grid', gap: 14 }}>
        <label style={{ display: 'grid', gap: 6, fontSize: 14 }}>
          Document Type
          <select
            value={docType}
            onChange={(e) => setDocType(e.target.value as typeof docType)}
            style={{ padding: 10, borderRadius: 8, background: '#0b0f17', color: '#f9fafb', border: '1px solid #374151' }}
          >
            <option value="permission_letter">Permission Letter</option>
            <option value="budget_sheet">Budget Sheet</option>
            <option value="event_report">Event Report</option>
            <option value="approval_note">Approval Note</option>
          </select>
        </label>

        <label style={{ display: 'grid', gap: 6, fontSize: 14 }}>
          Title
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Seminar Hall B booking for Coding Sprint"
            style={{ padding: 10, borderRadius: 8, background: '#0b0f17', color: '#f9fafb', border: '1px solid #374151' }}
          />
        </label>

        <label style={{ display: 'grid', gap: 6, fontSize: 14 }}>
          Venue
          <input
            type="text"
            value={venue}
            onChange={(e) => setVenue(e.target.value)}
            style={{ padding: 10, borderRadius: 8, background: '#0b0f17', color: '#f9fafb', border: '1px solid #374151' }}
          />
        </label>

        <label style={{ display: 'grid', gap: 6, fontSize: 14 }}>
          Estimated Budget (INR)
          <input
            type="number"
            value={budget}
            onChange={(e) => setBudget(e.target.value)}
            style={{ padding: 10, borderRadius: 8, background: '#0b0f17', color: '#f9fafb', border: '1px solid #374151' }}
          />
        </label>

        <label style={{ display: 'grid', gap: 6, fontSize: 14 }}>
          Signatory
          <input
            type="text"
            value={signatory}
            onChange={(e) => setSignatory(e.target.value)}
            style={{ padding: 10, borderRadius: 8, background: '#0b0f17', color: '#f9fafb', border: '1px solid #374151' }}
          />
        </label>

        <button
          type="submit"
          disabled={submitting}
          style={{
            padding: '10px 16px',
            borderRadius: 8,
            border: 'none',
            background: '#2563eb',
            color: '#fff',
            fontWeight: 600,
            cursor: submitting ? 'not-allowed' : 'pointer',
          }}
        >
          {submitting ? 'Generating…' : 'Create Draft'}
        </button>
      </form>
      {status && <p style={{ marginTop: 14, fontSize: 14, color: '#e5e7eb' }}>{status}</p>}
    </section>
  );
}