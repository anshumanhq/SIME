'use client';

import { useState } from 'react';
import { useParams } from 'next/navigation';
import { createBrowserSupabaseClient } from '@/shared/db/client';

interface ChecklistItem {
  id: string;
  label: string;
}

const LEAD_TEMPLATE_ID = '55555555-5555-4555-8555-555555555503';
const LEAD_ITEMS: ChecklistItem[] = [
  { id: 'l1', label: 'Transfer Google Drive folder ownership' },
  { id: 'l2', label: 'Transfer Supabase, Vercel, and Render project access' },
  { id: 'l3', label: 'Rotate GEMINI_API_KEY, TELEGRAM_BOT_TOKEN, and AUTH_SECRET' },
  { id: 'l4', label: 'Transfer Telegram bot & WhatsApp business ownership' },
  { id: 'l5', label: 'Brief Faculty Advisor and confirm new lead role in DB' },
  { id: 'l6', label: 'Conduct 30-min recorded handover training session' },
];

export default function ClubHandoverPage() {
  const params = useParams<{ id: string }>();
  const clubId = params?.id ?? '';
  const [checked, setChecked] = useState<string[]>([]);
  const [status, setStatus] = useState<string>('');
  const [saving, setSaving] = useState<boolean>(false);

  function toggleItem(id: string): void {
    setChecked((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
  }

  async function saveProgress(): Promise<void> {
    if (!clubId) return;
    setSaving(true);
    setStatus('');
    try {
      const supabase = createBrowserSupabaseClient();
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData.session?.access_token;

      if (!token) {
        setStatus('Please sign in at /auth first.');
        return;
      }

      const res = await fetch(`/api/v1/clubs/${encodeURIComponent(clubId)}/handover/complete`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          template_id: LEAD_TEMPLATE_ID,
          completed_items: checked,
          total_items: LEAD_ITEMS.length,
        }),
      });

      const body = (await res.json()) as {
        data?: { progress_pct?: number };
        error?: { message?: string };
      };

      if (!res.ok) {
        setStatus(body.error?.message ?? 'Failed to save progress.');
        return;
      }

      setStatus(`Saved! Progress: ${body.data?.progress_pct ?? 0}%`);
    } catch (err) {
      setStatus(err instanceof Error ? err.message : 'Unexpected error.');
    } finally {
      setSaving(false);
    }
  }

  const pct = Math.round((checked.length / LEAD_ITEMS.length) * 100);

  return (
    <section
      style={{
        padding: 24,
        borderRadius: 12,
        background: '#111827',
        border: '1px solid #1f2937',
      }}
    >
      <h1 style={{ marginTop: 0 }}>Club Lead Handover Checklist</h1>
      <p style={{ color: '#9ca3af', fontSize: 14 }}>
        Progress: <strong style={{ color: '#f9fafb' }}>{pct}%</strong> ({checked.length}/{LEAD_ITEMS.length})
      </p>

      <div style={{ display: 'grid', gap: 10, margin: '20px 0' }}>
        {LEAD_ITEMS.map((item) => (
          <label
            key={item.id}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              padding: '10px 12px',
              borderRadius: 8,
              background: '#0b0f17',
              border: '1px solid #1f2937',
              cursor: 'pointer',
              fontSize: 14,
            }}
          >
            <input
              type="checkbox"
              checked={checked.includes(item.id)}
              onChange={() => toggleItem(item.id)}
            />
            <span>{item.label}</span>
          </label>
        ))}
      </div>

      <button
        type="button"
        onClick={saveProgress}
        disabled={saving}
        style={{
          padding: '10px 18px',
          borderRadius: 8,
          border: 'none',
          background: '#2563eb',
          color: '#ffffff',
          fontWeight: 600,
          cursor: saving ? 'not-allowed' : 'pointer',
        }}
      >
        {saving ? 'Saving…' : 'Save Handover Progress'}
      </button>

      {status && <p style={{ marginTop: 12, fontSize: 14, color: '#e5e7eb' }}>{status}</p>}
    </section>
  );
}