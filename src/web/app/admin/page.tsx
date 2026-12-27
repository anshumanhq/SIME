'use client';

import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  Shield,
  Check,
  X,
  Ban,
  Users,
  FileText,
  Clock,
  Lock,
  Megaphone,
  Loader2,
  Send,
} from 'lucide-react';
import { createBrowserSupabaseClient } from '@/shared/db/client';
import type { CampusProfile, UserRole, VerificationStatus } from '@/shared/db/types';
import { RoleBadge } from '../components/RoleBadge';

const ROLES: UserRole[] = ['super_admin', 'faculty', 'lead', 'team', 'student'];

function extractErrorMessage(err: unknown, fallback: string): string {
  if (err instanceof Error && err.message) return err.message;
  if (typeof err === 'object' && err !== null) {
    const e = err as { message?: string; details?: string; hint?: string; code?: string };
    const parts = [e.message, e.details, e.hint].filter(Boolean);
    if (parts.length) return parts.join(' — ');
    if (e.code) return `${fallback} (code: ${e.code})`;
  }
  if (typeof err === 'string' && err.trim()) return err;
  return fallback;
}

export default function AdminDashboardPage() {
  const [me, setMe] = useState<CampusProfile | null>(null);
  const [profiles, setProfiles] = useState<CampusProfile[]>([]);
  const [postsCount, setPostsCount] = useState(0);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | VerificationStatus>('all');
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Broadcast state
  const [broadcastSubject, setBroadcastSubject] = useState('');
  const [broadcastMessage, setBroadcastMessage] = useState('');
  const [broadcastLink, setBroadcastLink] = useState('/feed');
  const [sendingBroadcast, setSendingBroadcast] = useState(false);
  const [broadcastError, setBroadcastError] = useState<string | null>(null);
  const [broadcastSuccess, setBroadcastSuccess] = useState<string | null>(null);

  useEffect(() => {
    const supabase = createBrowserSupabaseClient();
    let active = true;

    async function load() {
      setLoading(true);
      setError(null);
      try {
        const { data: sessionData } = await supabase.auth.getSession();
        const uid = sessionData.session?.user?.id;
        if (!uid) {
          if (active) setLoading(false);
          return;
        }

        const { data: myProfile, error: myProfileErr } = await supabase
          .from('campus_profiles')
          .select('*')
          .eq('id', uid)
          .maybeSingle();

        if (myProfileErr) throw myProfileErr;

        const current = (myProfile as CampusProfile | null) ?? null;
        if (!active) return;
        setMe(current);

        if (current?.role !== 'super_admin') {
          setLoading(false);
          return;
        }

        const [profilesRes, postsRes] = await Promise.all([
          supabase.from('campus_profiles').select('*').order('created_at', { ascending: false }),
          supabase.from('posts').select('*', { count: 'exact', head: true }),
        ]);

        if (profilesRes.error) throw profilesRes.error;
        if (!active) return;

        setProfiles((profilesRes.data ?? []) as CampusProfile[]);
        setPostsCount(postsRes.count ?? 0);
      } catch (err) {
        if (active) {
          setError(extractErrorMessage(err, 'Failed to load admin dashboard.'));
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void load();
    return () => {
      active = false;
    };
  }, []);

  const updateUser = async (
    targetId: string,
    patch: { role?: UserRole; verification_status?: VerificationStatus }
  ) => {
    if (!me || me.role !== 'super_admin' || busyId) return;

    // Self-protection: super_admin apni hi row ka role/status nahi badal sakta
    if (targetId === me.id) {
      setError('You cannot change your own role or verification status.');
      return;
    }

    setBusyId(targetId);
    setError(null);
    setNotice(null);

    try {
      const supabase = createBrowserSupabaseClient();
      const nextStatus = patch.verification_status;
      const payload: Record<string, unknown> = { ...patch };

      if (nextStatus === 'verified') {
        payload.is_verified = true;
        payload.verified_by = me.id;
        payload.verified_at = new Date().toISOString();
      } else if (nextStatus) {
        payload.is_verified = false;
        payload.verified_by = null;
        payload.verified_at = null;
      }

      const { data, error: err } = await supabase
        .from('campus_profiles')
        .update(payload)
        .eq('id', targetId)
        .select('*')
        .single();

      if (err) throw err;

      const updated = data as CampusProfile;
      setProfiles((prev) => prev.map((p) => (p.id === targetId ? updated : p)));

      const label = updated.full_name || `@${updated.username}`;
      if (patch.verification_status) {
        setNotice(`${label} → ${patch.verification_status}`);
      } else if (patch.role) {
        setNotice(`${label} → role: ${patch.role}`);
      }
    } catch (err) {
      setError(extractErrorMessage(err, 'Could not update user.'));
    } finally {
      setBusyId(null);
    }
  };

  const handleBroadcast = async (e: FormEvent) => {
    e.preventDefault();
    if (!me || me.role !== 'super_admin' || sendingBroadcast) return;
    if (!broadcastSubject.trim() || !broadcastMessage.trim()) return;

    setSendingBroadcast(true);
    setBroadcastError(null);
    setBroadcastSuccess(null);

    try {
      const res = await fetch('/api/notifications/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kind: 'admin_broadcast',
          subject: broadcastSubject.trim(),
          message: broadcastMessage.trim(),
          linkPath: broadcastLink.trim() || '/feed',
          senderId: me.id,
        }),
      });

      const json = (await res.json()) as { sent?: number; error?: string };
      if (!res.ok) {
        throw new Error(json.error || `Broadcast failed (${res.status})`);
      }

      setBroadcastSuccess(
        `Broadcast sent to ${json.sent ?? 0} verified recipient${json.sent === 1 ? '' : 's'}.`
      );
      setBroadcastSubject('');
      setBroadcastMessage('');
      setBroadcastLink('/feed');
    } catch (err) {
      setBroadcastError(extractErrorMessage(err, 'Failed to send broadcast.'));
    } finally {
      setSendingBroadcast(false);
    }
  };

  const stats = useMemo(() => {
    const total = profiles.length;
    const verified = profiles.filter((p) => p.verification_status === 'verified').length;
    const pending = profiles.filter((p) => p.verification_status === 'pending').length;
    return { total, verified, pending };
  }, [profiles]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return profiles.filter((p) => {
      if (statusFilter !== 'all' && p.verification_status !== statusFilter) return false;
      if (!q) return true;
      return (
        p.full_name.toLowerCase().includes(q) ||
        p.username.toLowerCase().includes(q) ||
        (p.roll_number ?? '').toLowerCase().includes(q)
      );
    });
  }, [profiles, search, statusFilter]);

  if (loading) {
    return (
      <div className="bg-white dark:bg-[#141922] rounded-2xl border border-slate-200/80 dark:border-slate-800/80 h-64 animate-pulse" />
    );
  }

  if (!me || me.role !== 'super_admin') {
    return (
      <div className="bg-white dark:bg-[#141922] rounded-2xl border border-slate-200/80 dark:border-slate-800/80 p-10 text-center space-y-2">
        <Shield className="w-8 h-8 mx-auto text-slate-400" />
        <h1 className="font-display text-lg font-bold">Super Admin Access Required</h1>
        <p className="text-sm text-slate-500">This dashboard is restricted to the Super Admin role.</p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <header>
        <h1 className="font-display text-2xl font-bold tracking-tight">Super Admin Dashboard</h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Analytics, user verification queue, and role/tick assignments.
        </p>
      </header>

      <section className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-white dark:bg-[#141922] rounded-xl border border-slate-200/80 dark:border-slate-800/80 p-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Total Users</span>
            <Users className="w-4 h-4" />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold tabular-nums">{stats.total}</p>
        </div>

        <div className="bg-white dark:bg-[#141922] rounded-xl border border-slate-200/80 dark:border-slate-800/80 p-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Verified</span>
            <Check className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold tabular-nums">{stats.verified}</p>
        </div>

        <div className="bg-white dark:bg-[#141922] rounded-xl border border-slate-200/80 dark:border-slate-800/80 p-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Pending</span>
            <Clock className="w-4 h-4 text-amber-500" />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold tabular-nums">{stats.pending}</p>
        </div>

        <div className="bg-white dark:bg-[#141922] rounded-xl border border-slate-200/80 dark:border-slate-800/80 p-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Total Posts</span>
            <FileText className="w-4 h-4 text-blue-600" />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold tabular-nums">{postsCount}</p>
        </div>
      </section>

      {/* ============================================================
       * Broadcast Card — email all verified users
       * ============================================================ */}
      <section className="bg-white dark:bg-[#141922] rounded-2xl border border-slate-200/80 dark:border-slate-800/80 p-4 sm:p-5 space-y-3.5">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300">
            <Megaphone className="w-4 h-4" />
          </span>
          <div>
            <h2 className="font-display text-base font-bold">Broadcast Notification</h2>
            <p className="text-xs text-slate-500">
              Email every verified member. Use for urgent notices, events, or maintenance.
            </p>
          </div>
        </div>

        <form onSubmit={handleBroadcast} className="space-y-3">
          <input
            type="text"
            required
            value={broadcastSubject}
            onChange={(e) => setBroadcastSubject(e.target.value)}
            placeholder="Subject (e.g. Campus closed tomorrow)"
            className="w-full px-3.5 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm"
          />

          <textarea
            required
            rows={3}
            value={broadcastMessage}
            onChange={(e) => setBroadcastMessage(e.target.value)}
            placeholder="Message body. Keep it short — first 260 characters go into the email preview."
            className="w-full px-3.5 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm resize-none"
          />

          <input
            type="text"
            value={broadcastLink}
            onChange={(e) => setBroadcastLink(e.target.value)}
            placeholder="/feed or /community (path only)"
            className="w-full px-3.5 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-mono"
          />

          {broadcastError && (
            <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/40 text-xs text-rose-700 dark:text-rose-300 break-words">
              {broadcastError}
            </div>
          )}

          {broadcastSuccess && (
            <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-xs text-emerald-700 dark:text-emerald-300">
              {broadcastSuccess}
            </div>
          )}

          <div className="flex items-center justify-end gap-2">
            <button
              type="submit"
              disabled={sendingBroadcast || !broadcastSubject.trim() || !broadcastMessage.trim()}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white text-sm font-medium"
            >
              {sendingBroadcast ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Send className="w-3.5 h-3.5" />
              )}
              <span>{sendingBroadcast ? 'Sending...' : 'Send Broadcast'}</span>
            </button>
          </div>
        </form>
      </section>

      {error && (
        <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-xs text-rose-700 dark:text-rose-300 break-words">
          {error}
        </div>
      )}

      {notice && (
        <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-xs text-emerald-700 dark:text-emerald-300">
          {notice}
        </div>
      )}

      <section className="bg-white dark:bg-[#141922] rounded-2xl border border-slate-200/80 dark:border-slate-800/80 p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, username, or roll no..."
            className="flex-1 min-w-[200px] px-3.5 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm"
          />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | VerificationStatus)}
            className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-medium"
          >
            <option value="all">All Status</option>
            <option value="pending">Pending</option>
            <option value="verified">Verified</option>
            <option value="rejected">Rejected</option>
            <option value="suspended">Suspended</option>
          </select>
        </div>

        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {filtered.length === 0 ? (
            <p className="py-6 text-center text-xs text-slate-500">No users match this filter.</p>
          ) : (
            filtered.map((user) => {
              const isBusy = busyId === user.id;
              const isSelf = user.id === me.id;
              const controlsDisabled = isBusy || isSelf;

              return (
                <div key={user.id} className="py-3.5 flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <p className="text-sm font-semibold truncate">{user.full_name}</p>
                      <RoleBadge role={user.role} />
                      {isSelf && (
                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-[10px] font-medium text-slate-600 dark:text-slate-400">
                          <Lock className="w-2.5 h-2.5" />
                          You
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500">
                      @{user.username} · {user.branch} · Roll: {user.roll_number || '—'} ·{' '}
                      <span className="font-medium">{user.verification_status}</span>
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      value={user.role}
                      disabled={controlsDisabled}
                      onChange={(e) => void updateUser(user.id, { role: e.target.value as UserRole })}
                      className="px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs disabled:opacity-60 disabled:cursor-not-allowed"
                    >
                      {ROLES.map((r) => (
                        <option key={r} value={r}>{r}</option>
                      ))}
                    </select>

                    <button
                      type="button"
                      disabled={controlsDisabled}
                      onClick={() => void updateUser(user.id, { verification_status: 'verified' })}
                      className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 disabled:cursor-not-allowed text-white text-xs font-medium inline-flex items-center gap-1"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Approve</span>
                    </button>

                    <button
                      type="button"
                      disabled={controlsDisabled}
                      onClick={() => void updateUser(user.id, { verification_status: 'rejected' })}
                      className="px-2.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 disabled:opacity-60 disabled:cursor-not-allowed text-white text-xs font-medium inline-flex items-center gap-1"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>Reject</span>
                    </button>

                    <button
                      type="button"
                      disabled={controlsDisabled}
                      onClick={() => void updateUser(user.id, { verification_status: 'suspended' })}
                      className="px-2.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 disabled:opacity-60 disabled:cursor-not-allowed text-white text-xs font-medium inline-flex items-center gap-1"
                    >
                      <Ban className="w-3.5 h-3.5" />
                      <span>Suspend</span>
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </section>
    </div>
  );
}