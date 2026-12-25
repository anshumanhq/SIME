'use client';

import { useState } from 'react';
import { createBrowserSupabaseClient } from '@/shared/db/client';

export default function AuthPage() {
  const [status, setStatus] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);

  async function handleGoogleLogin(): Promise<void> {
    setLoading(true);
    setStatus('');
    try {
      const supabase = createBrowserSupabaseClient();
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${window.location.origin}/knowledge/search`,
        },
      });
      if (error) {
        setStatus(`Login failed: ${error.message}`);
      }
    } catch (err) {
      setStatus(err instanceof Error ? err.message : 'Unable to start Google sign-in');
    } finally {
      setLoading(false);
    }
  }

  return (
    <section
      style={{
        maxWidth: 420,
        margin: '64px auto',
        padding: 24,
        borderRadius: 12,
        background: '#111827',
        border: '1px solid #1f2937',
      }}
    >
      <h1 style={{ marginTop: 0, fontSize: 22 }}>Sign in to SIME</h1>
      <p style={{ color: '#9ca3af', fontSize: 14, lineHeight: 1.5 }}>
        Use your Google account to access club memories, handover checklists, and document tools.
      </p>
      <button
        type="button"
        onClick={handleGoogleLogin}
        disabled={loading}
        style={{
          width: '100%',
          marginTop: 16,
          padding: '10px 14px',
          borderRadius: 8,
          border: 'none',
          background: '#2563eb',
          color: '#ffffff',
          fontWeight: 600,
          cursor: loading ? 'not-allowed' : 'pointer',
        }}
      >
        {loading ? 'Redirecting…' : 'Continue with Google'}
      </button>
      {status && <p style={{ marginTop: 12, color: '#f87171', fontSize: 13 }}>{status}</p>}
    </section>
  );
}