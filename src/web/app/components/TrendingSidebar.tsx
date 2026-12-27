'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { BadgeCheck, Users, FileText, TrendingUp, ArrowRight } from 'lucide-react';
import { createBrowserSupabaseClient } from '@/shared/db/client';
import type { CampusProfile } from '@/shared/db/types';
import { formatCount, formatYearLabel } from '@/shared/lib/format';

export function TrendingSidebar() {
  const [studentCount, setStudentCount] = useState(0);
  const [postCount, setPostCount] = useState(0);
  const [tags, setTags] = useState<Array<[string, number]>>([]);
  const [suggested, setSuggested] = useState<CampusProfile[]>([]);

  useEffect(() => {
    const supabase = createBrowserSupabaseClient();
    Promise.all([
      supabase.from('campus_profiles').select('*', { count: 'exact' }).limit(5),
      supabase.from('posts').select('tags', { count: 'exact' }).limit(100),
    ]).then(([profilesRes, postsRes]) => {
      setStudentCount(profilesRes.count ?? profilesRes.data?.length ?? 0);
      setSuggested((profilesRes.data ?? []).slice(0, 4) as CampusProfile[]);
      setPostCount(postsRes.count ?? postsRes.data?.length ?? 0);

      const map = new Map<string, number>();
      for (const row of (postsRes.data ?? []) as Array<{ tags?: string[] }>) {
        for (const tag of row.tags ?? []) {
          const clean = tag.toLowerCase();
          map.set(clean, (map.get(clean) ?? 0) + 1);
        }
      }
      setTags(Array.from(map.entries()).sort((a, b) => b[1] - a[1]).slice(0, 6));
    });
  }, []);

  return (
    <div className="space-y-5">
      <section className="relative overflow-hidden bg-gradient-to-br from-blue-600 via-violet-600 to-purple-600 dark:from-blue-700 dark:via-violet-700 dark:to-purple-700 rounded-2xl p-5 text-white shadow-lg shadow-blue-500/20">
        <div className="absolute inset-0 opacity-20">
          <div className="absolute -top-8 -right-8 w-32 h-32 rounded-full bg-white/40 blur-2xl" />
          <div className="absolute -bottom-8 -left-8 w-24 h-24 rounded-full bg-pink-300/40 blur-2xl" />
        </div>
        <div className="relative">
          <h2 className="font-display text-sm font-bold mb-4 flex items-center gap-1.5">
            <TrendingUp className="w-4 h-4" />
            Campus Snapshot
          </h2>
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-white/15 backdrop-blur-sm rounded-xl p-3">
              <div className="flex items-center gap-1.5 mb-1">
                <Users className="w-3.5 h-3.5 opacity-80" />
                <p className="text-[10px] font-medium opacity-80 uppercase tracking-wider">Students</p>
              </div>
              <p className="font-display text-2xl font-bold tabular-nums">
                {formatCount(studentCount)}
              </p>
            </div>
            <div className="bg-white/15 backdrop-blur-sm rounded-xl p-3">
              <div className="flex items-center gap-1.5 mb-1">
                <FileText className="w-3.5 h-3.5 opacity-80" />
                <p className="text-[10px] font-medium opacity-80 uppercase tracking-wider">Posts</p>
              </div>
              <p className="font-display text-2xl font-bold tabular-nums">
                {formatCount(postCount)}
              </p>
            </div>
          </div>
        </div>
      </section>

      {tags.length > 0 && (
        <section className="bg-white/80 dark:bg-slate-900/70 backdrop-blur-xl rounded-2xl border border-slate-200/70 dark:border-slate-800/70 p-5 shadow-sm">
          <h2 className="font-display text-sm font-bold mb-3 flex items-center gap-1.5">
            <TrendingUp className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            Trending Tags
          </h2>
          <div className="space-y-1">
            {tags.map(([tag, count], idx) => (
              <Link
                key={tag}
                href={`/feed?tag=${encodeURIComponent(tag)}`}
                className="group flex items-center justify-between py-2.5 px-2.5 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="text-[10px] font-bold text-slate-400 w-4 shrink-0 tabular-nums">
                    {idx + 1}
                  </span>
                  <span className="text-sm font-medium text-slate-700 dark:text-slate-300 truncate group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                    #{tag}
                  </span>
                </div>
                <span className="font-mono text-xs text-slate-500 tabular-nums shrink-0 ml-2">
                  {count}
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {suggested.length > 0 && (
        <section className="bg-white/80 dark:bg-slate-900/70 backdrop-blur-xl rounded-2xl border border-slate-200/70 dark:border-slate-800/70 p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-sm font-bold">People on Campus</h2>
            <Link
              href="/network"
              className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline"
            >
              <span>View all</span>
              <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
          <div className="space-y-1">
            {suggested.map((person) => (
              <Link
                key={person.id}
                href={`/u/${person.username}`}
                className="flex items-center gap-3 p-2 -mx-2 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors group"
              >
                {person.avatar_url ? (
                  <img
                    src={person.avatar_url}
                    alt={person.full_name}
                    className="h-10 w-10 rounded-full object-cover shrink-0 ring-2 ring-white dark:ring-slate-900"
                  />
                ) : (
                  <span className="h-10 w-10 rounded-full bg-gradient-to-br from-blue-500 to-violet-500 text-white text-xs font-bold flex items-center justify-center shrink-0 ring-2 ring-white dark:ring-slate-900">
                    {person.full_name.slice(0, 1).toUpperCase()}
                  </span>
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1">
                    <span className="text-sm font-semibold truncate group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                      {person.full_name}
                    </span>
                    {person.is_verified && (
                      <BadgeCheck className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
                    )}
                  </div>
                  <p className="text-xs text-slate-500 truncate">
                    {person.branch} · {formatYearLabel(person.year_of_study)}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}