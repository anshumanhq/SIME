'use client';

import { useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';

type RoleKey = 'member' | 'core' | 'lead';

const ROLE_CHECKLISTS: Record<RoleKey, { title: string; items: string[] }> = {
  member: {
    title: 'New Member Onboarding (14-Day SLA)',
    items: [
      'Join club Telegram/WhatsApp group and read pinned rules',
      'Sign in to SIME web portal with college Google account',
      'Read top 5 approved SOPs in Knowledge Search',
      'Submit 1 draft memory item or event note',
      'Request a senior mentor via /people/mentors',
    ],
  },
  core: {
    title: 'Core Team Handover Checklist',
    items: [
      'Get access to shared Google Drive club folder',
      'Review permission letter & budget sheet templates',
      'Approve or triage pending draft memories in review queue',
      'Verify upcoming event tasks and owner deadlines',
      'Record key vendor/office contacts in SIME memory',
      'Complete shadow run of one event end-to-end',
    ],
  },
  lead: {
    title: 'Club Lead Handover Checklist',
    items: [
      'Transfer Google Drive folder ownership',
      'Transfer Supabase, Vercel, and Render project access',
      'Rotate GEMINI_API_KEY, TELEGRAM_BOT_TOKEN, and AUTH_SECRET',
      'Transfer Telegram bot & WhatsApp business ownership',
      'Brief Faculty Advisor and confirm new lead role in DB',
      'Conduct 30-min recorded handover training session',
    ],
  },
};

export default function OnboardingPage() {
  const params = useParams<{ clubId: string }>();
  const clubId = params?.clubId ?? '';
  const [role, setRole] = useState<RoleKey>('member');
  const current = ROLE_CHECKLISTS[role];

  return (
    <section
      style={{
        padding: 24,
        borderRadius: 12,
        background: '#111827',
        border: '1px solid #1f2937',
      }}
    >
      <h1 style={{ marginTop: 0 }}>Role Onboarding</h1>
      <p style={{ color: '#9ca3af', fontSize: 14 }}>Club ID: {clubId}</p>

      <div style={{ display: 'flex', gap: 8, margin: '16px 0' }}>
        {(['member', 'core', 'lead'] as RoleKey[]).map((r) => (
          <button
            key={r}
            type="button"
            onClick={() => setRole(r)}
            style={{
              padding: '8px 14px',
              borderRadius: 8,
              border: role === r ? '1px solid #3b82f6' : '1px solid #374151',
              background: role === r ? '#1d4ed8' : '#0b0f17',
              color: '#f9fafb',
              fontWeight: 600,
              textTransform: 'capitalize',
              cursor: 'pointer',
            }}
          >
            {r}
          </button>
        ))}
      </div>

      <h2 style={{ fontSize: 18, marginTop: 20 }}>{current.title}</h2>
      <ul style={{ color: '#d1d5db', lineHeight: 1.8, fontSize: 14 }}>
        {current.items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>

      <Link
        href={`/clubs/${clubId}/handover`}
        style={{ color: '#60a5fa', fontSize: 14, textDecoration: 'none', fontWeight: 600 }}
      >
        Open interactive handover checklist →
      </Link>
    </section>
  );
}