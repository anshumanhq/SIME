// src/web/app/layout.tsx
import type { ReactNode } from 'react';
import Link from 'next/link';

export const metadata = {
  title: 'SIME — SAREC Institutional Memory Engine',
  description: 'Preserve college club knowledge, automate docs, and onboard juniors.',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body style={{ margin: 0, fontFamily: 'system-ui, sans-serif', background: '#0b0f17', color: '#e5e7eb' }}>
        <header
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '12px 24px',
            borderBottom: '1px solid #1f2937',
            background: '#111827',
          }}
        >
          <Link href="/" style={{ color: '#f9fafb', textDecoration: 'none', fontWeight: 700, fontSize: 18 }}>
            SIME
          </Link>
          <nav style={{ display: 'flex', gap: 16, fontSize: 14, flexWrap: 'wrap' }}>
            <Link href="/knowledge/search" style={{ color: '#d1d5db', textDecoration: 'none' }}>
              Knowledge
            </Link>
            <Link href="/docs/generate" style={{ color: '#d1d5db', textDecoration: 'none' }}>
              Docs
            </Link>
            <Link href="/people/mentors" style={{ color: '#d1d5db', textDecoration: 'none' }}>
              Mentors
            </Link>
            <Link href="/tasks/board" style={{ color: '#d1d5db', textDecoration: 'none' }}>
              Tasks
            </Link>
            <Link href="/admin/analytics" style={{ color: '#d1d5db', textDecoration: 'none' }}>
              Analytics
            </Link>
            <Link href="/admin/audit" style={{ color: '#d1d5db', textDecoration: 'none' }}>
              Audit
            </Link>
            <Link href="/auth" style={{ color: '#60a5fa', textDecoration: 'none', fontWeight: 600 }}>
              Sign in
            </Link>
          </nav>
        </header>
        <main style={{ maxWidth: 960, margin: '0 auto', padding: '24px 16px' }}>{children}</main>
      </body>
    </html>
  );
}