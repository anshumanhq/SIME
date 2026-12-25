import Link from 'next/link';

const DEFAULT_CLUB_ID = '11111111-1111-4111-8111-111111111101';

export default function HomePage() {
  return (
    <section style={{ padding: '48px 0' }}>
      <h1 style={{ fontSize: 32, marginBottom: 12 }}>SAREC Institutional Memory Engine</h1>
      <p style={{ color: '#9ca3af', fontSize: 16, maxWidth: 640, lineHeight: 1.6 }}>
        Preserve club SOPs, budgets, and decisions across batches. Search institutional memory with citations and run role-based handovers.
      </p>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginTop: 28 }}>
        <Link
          href="/knowledge/search"
          style={{
            padding: '10px 18px',
            borderRadius: 8,
            background: '#2563eb',
            color: '#fff',
            textDecoration: 'none',
            fontWeight: 600,
          }}
        >
          Search Knowledge
        </Link>
        <Link
          href={`/clubs/${DEFAULT_CLUB_ID}/handover`}
          style={{
            padding: '10px 18px',
            borderRadius: 8,
            border: '1px solid #374151',
            color: '#e5e7eb',
            textDecoration: 'none',
            fontWeight: 600,
          }}
        >
          Handover Checklist
        </Link>
        <Link
          href={`/onboarding/${DEFAULT_CLUB_ID}`}
          style={{
            padding: '10px 18px',
            borderRadius: 8,
            border: '1px solid #374151',
            color: '#e5e7eb',
            textDecoration: 'none',
            fontWeight: 600,
          }}
        >
          Member Onboarding
        </Link>
      </div>
    </section>
  );
}