'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Search, BadgeCheck, Users } from 'lucide-react';
import { createBrowserSupabaseClient } from '@/shared/db/client';
import { BRANCH_OPTIONS, YEAR_OPTIONS, type CampusProfile } from '@/shared/db/types';
import { formatYearLabel } from '@/shared/lib/format';

export default function NetworkPage() {
  const router = useRouter();
  const [profiles, setProfiles] = useState<CampusProfile[]>([]);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [followingIds, setFollowingIds] = useState<Set<string>>(new Set());
  const [query, setQuery] = useState('');
  const [branch, setBranch] = useState('All');
  const [year, setYear] = useState('All');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const supabase = createBrowserSupabaseClient();
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const [profilesRes, sessionRes] = await Promise.all([
          supabase.from('campus_profiles').select('*').order('full_name'),
          supabase.auth.getSession(),
        ]);
        if (profilesRes.error) throw profilesRes.error;
        setProfiles((profilesRes.data ?? []) as CampusProfile[]);

        const uid = sessionRes.data.session?.user?.id ?? null;
        setCurrentUserId(uid);
        if (uid) {
          const { data } = await supabase
            .from('follows')
            .select('following_id')
            .eq('follower_id', uid);
          setFollowingIds(new Set((data ?? []).map((r) => String(r.following_id))));
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to load directory.');
      } finally {
        setLoading(false);
      }
    }
    void load();
  }, []);

  const toggleFollow = async (targetId: string) => {
    if (!currentUserId) {
      router.push('/auth');
      return;
    }
    const wasFollowing = followingIds.has(targetId);
    setFollowingIds((prev) => {
      const next = new Set(prev);
      if (wasFollowing) next.delete(targetId);
      else next.add(targetId);
      return next;
    });

    try {
      const supabase = createBrowserSupabaseClient();
      if (wasFollowing) {
        const { error: err } = await supabase
          .from('follows')
          .delete()
          .eq('follower_id', currentUserId)
          .eq('following_id', targetId);
        if (err) throw err;
      } else {
        const { error: err } = await supabase
          .from('follows')
          .insert({ follower_id: currentUserId, following_id: targetId });
        if (err) throw err;
      }
    } catch (err) {
      setFollowingIds((prev) => {
        const next = new Set(prev);
        if (wasFollowing) next.add(targetId);
        else next.delete(targetId);
        return next;
      });
      setError(err instanceof Error ? err.message : 'Could not update follow.');
    }
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return profiles.filter((s) => {
      if (branch !== 'All' && s.branch !== branch) return false;
      if (year !== 'All' && String(s.year_of_study ?? '') !== year) return false;
      if (!q) return true;
      return (
        s.full_name.toLowerCase().includes(q) ||
        s.username.toLowerCase().includes(q) ||
        s.skills.some((skill) => skill.toLowerCase().includes(q))
      );
    });
  }, [profiles, query, branch, year]);

  return (
    <div className="space-y-5">
      <header className="space-y-1">
        <h1 className="font-display text-2xl sm:text-[26px] font-bold tracking-tight">
          Student Network
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Discover peers and seniors across CSE, ECE, ME, CE, and EE.
        </p>
      </header>

      <section className="bg-white dark:bg-[#141922] rounded-2xl border border-slate-200/80 dark:border-slate-800/80 p-4 space-y-3.5">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search name, username, or skill..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
            {['All', ...BRANCH_OPTIONS].map((b) => (
              <button
                key={b}
                type="button"
                onClick={() => setBranch(b)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 ${
                  branch === b
                    ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                {b}
              </button>
            ))}
          </div>

          <select
            value={year}
            onChange={(e) => setYear(e.target.value)}
            className="px-3 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-medium"
          >
            <option value="All">All Years</option>
            {YEAR_OPTIONS.map((y) => (
              <option key={y} value={String(y)}>
                {formatYearLabel(y)}
              </option>
            ))}
          </select>
        </div>
      </section>

      {error && (
        <div className="p-4 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-sm text-rose-800 dark:text-rose-200">
          {error}
        </div>
      )}

      {loading ? (
        <div className="grid sm:grid-cols-2 gap-4">
          {[0, 1, 2, 3].map((i) => (
            <div
              key={i}
              className="bg-white dark:bg-[#141922] rounded-2xl border border-slate-200/80 dark:border-slate-800/80 h-36 animate-pulse"
            />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white dark:bg-[#141922] rounded-2xl border border-slate-200/80 dark:border-slate-800/80 py-14 px-6 text-center">
          <Users className="w-8 h-8 mx-auto text-slate-300 mb-3" />
          <p className="font-display font-bold">No students match these filters</p>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 gap-4">
          {filtered.map((student) => {
            const isSelf = currentUserId === student.id;
            const isFollowing = followingIds.has(student.id);
            return (
              <article
                key={student.id}
                className="bg-white dark:bg-[#141922] rounded-2xl border border-slate-200/80 dark:border-slate-800/80 p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <Link href={`/u/${student.username}`} className="flex items-center gap-3 group">
                    {student.avatar_url ? (
                      <img
                        src={student.avatar_url}
                        alt={student.full_name}
                        referrerPolicy="no-referrer"
                        className="h-12 w-12 rounded-full object-cover shrink-0"
                      />
                    ) : (
                      <span className="h-12 w-12 rounded-full bg-blue-100 text-blue-800 font-bold flex items-center justify-center shrink-0">
                        {student.full_name.slice(0, 1).toUpperCase()}
                      </span>
                    )}
                    <div className="min-w-0">
                      <div className="flex items-center gap-1">
                        <h2 className="font-display font-bold text-[15px] group-hover:underline truncate">
                          {student.full_name}
                        </h2>
                        {student.is_verified && (
                          <BadgeCheck className="w-4 h-4 text-blue-700 dark:text-blue-400 shrink-0" />
                        )}
                      </div>
                      <p className="text-xs text-slate-500 truncate">
                        {student.branch} · {formatYearLabel(student.year_of_study)}
                      </p>
                    </div>
                  </Link>
                  {student.skills.length > 0 && (
                    <p className="text-xs text-slate-600 dark:text-slate-400">
                      {student.skills.slice(0, 3).join(' · ')}
                    </p>
                  )}
                </div>

                <div className="pt-3 border-t border-slate-100 dark:border-slate-800/80 flex justify-end">
                  {!isSelf && (
                    <button
                      type="button"
                      onClick={() => void toggleFollow(student.id)}
                      className={`px-3.5 py-1.5 rounded-lg text-xs font-medium ${
                        isFollowing
                          ? 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200'
                          : 'bg-blue-700 hover:bg-blue-800 text-white'
                      }`}
                    >
                      {isFollowing ? 'Following' : 'Follow'}
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
