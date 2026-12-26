'use client';

import { useState, type FormEvent } from 'react';
import { ShieldAlert, Clock, CheckCircle2, LogOut, Loader2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { createBrowserSupabaseClient } from '@/shared/db/client';
import type { CampusProfile } from '@/shared/db/types';

interface VerificationGateProps {
  profile: CampusProfile;
  onSubmitted?: (updated: CampusProfile) => void;
}

export function VerificationGate({ profile, onSubmitted }: VerificationGateProps) {
  const router = useRouter();
  const [rollNumber, setRollNumber] = useState(profile.roll_number ?? '');
  const [branch, setBranch] = useState(profile.branch || 'CSE');
  const [year, setYear] = useState(profile.year_of_study ? String(profile.year_of_study) : '1');
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleRequestSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setError(null);
    setMessage(null);

    try {
      const supabase = createBrowserSupabaseClient();
      const { data, error: updateErr } = await supabase
        .from('campus_profiles')
        .update({
          roll_number: rollNumber.trim() || null,
          branch,
          year_of_study: Number(year) || 1,
          verification_status: 'pending',
        })
        .eq('id', profile.id)
        .select('*')
        .single();

      if (updateErr) throw updateErr;
      const updated = data as CampusProfile;
      setMessage('Verification details submitted. Super Admin will review your account.');
      onSubmitted?.(updated);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not submit verification request.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSignOut = async () => {
    const supabase = createBrowserSupabaseClient();
    await supabase.auth.signOut();
    router.push('/auth');
    router.refresh();
  };

  const statusConfig =
    profile.verification_status === 'suspended'
      ? {
          icon: ShieldAlert,
          title: 'Account Suspended',
          desc: 'Your account has been suspended by campus administration.',
          badgeClass: 'bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300',
        }
      : profile.verification_status === 'rejected'
        ? {
            icon: ShieldAlert,
            title: 'Verification Rejected',
            desc: 'Please verify your roll number, branch, and year below and resubmit.',
            badgeClass: 'bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300',
          }
        : {
            icon: Clock,
            title: 'Verification Pending',
            desc: 'Only verified SAREC Mirzapur students and faculty can access the campus feed.',
            badgeClass: 'bg-blue-50 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300',
          };

  const StatusIcon = statusConfig.icon;

  return (
    <div className="max-w-lg mx-auto py-6">
      <section className="bg-white dark:bg-[#141922] rounded-2xl border border-slate-200/80 dark:border-slate-800/80 p-6 sm:p-7 space-y-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className={`p-2.5 rounded-xl ${statusConfig.badgeClass}`}>
              <StatusIcon className="w-5 h-5" />
            </div>
            <div>
              <h1 className="font-display text-xl font-bold">{statusConfig.title}</h1>
              <p className="text-xs text-slate-500">@{profile.username}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => void handleSignOut()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign out</span>
          </button>
        </div>

        <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
          {statusConfig.desc}
        </p>

        {profile.verification_status !== 'suspended' && (
          <form onSubmit={handleRequestSubmit} className="space-y-4">
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
              Roll Number / Faculty ID
              <input
                type="text"
                required
                value={rollNumber}
                onChange={(e) => setRollNumber(e.target.value)}
                placeholder="e.g. 2601230100001"
                className="mt-1.5 w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm"
              />
            </label>

            <div className="grid grid-cols-2 gap-3">
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                Branch
                <select
                  value={branch}
                  onChange={(e) => setBranch(e.target.value)}
                  className="mt-1.5 w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm"
                >
                  {['CSE', 'ECE', 'ME', 'CE', 'EE'].map((b) => (
                    <option key={b} value={b}>{b}</option>
                  ))}
                </select>
              </label>

              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                Year
                <select
                  value={year}
                  onChange={(e) => setYear(e.target.value)}
                  className="mt-1.5 w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm"
                >
                  <option value="1">Year 1</option>
                  <option value="2">Year 2</option>
                  <option value="3">Year 3</option>
                  <option value="4">Year 4</option>
                </select>
              </label>
            </div>

            {error && (
              <p className="text-xs text-rose-700 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 px-3 py-2 rounded-lg">
                {error}
              </p>
            )}

            {message && (
              <p className="text-xs text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 px-3 py-2 rounded-lg flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{message}</span>
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white text-sm font-medium inline-flex items-center justify-center gap-2"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>Submit Verification Request</span>
            </button>
          </form>
        )}
      </section>
    </div>
  );
}