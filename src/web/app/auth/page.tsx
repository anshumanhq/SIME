'use client';

import { useState } from 'react';
import { ArrowRight, Loader2 } from 'lucide-react';
import { createBrowserSupabaseClient } from '@/shared/db/client';

export default function AuthPage() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleGoogleSignIn = async () => {
    setLoading(true);
    setError(null);
    try {
      const supabase = createBrowserSupabaseClient();
      const { error: oauthErr } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${window.location.origin}/feed`,
        },
      });
      if (oauthErr) throw oauthErr;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to start Google sign-in.');
      setLoading(false);
    }
  };

  return (
    <div className="max-w-lg mx-auto py-8">
      <section className="bg-white dark:bg-[#141922] rounded-2xl border border-slate-200/80 dark:border-slate-800/80 p-8 space-y-6">
        <div className="space-y-1.5">
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Sign in to SIME
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Samrat Ashok Rajkiya Engineering College (SAREC), Mirzapur
          </p>
        </div>

        <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400">
          Browse the public campus feed anytime. Sign in with Google to publish updates,
          upload project media, comment, follow peers, and manage your student profile.
        </p>

        {error && (
          <p className="text-xs text-rose-700 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 px-3 py-2 rounded-lg">
            {error}
          </p>
        )}

        <button
          type="button"
          disabled={loading}
          onClick={() => void handleGoogleSignIn()}
          className="w-full h-12 px-5 rounded-xl bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors"
        >
          {loading ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <>
              <span>Continue with Google</span>
              <ArrowRight className="w-4 h-4" />
            </>
          )}
        </button>
      </section>
    </div>
  );
}
