'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { BadgeCheck } from 'lucide-react';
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
    <div className="space-y-6">
      <section className="bg-white dark:bg-[#141922] rounded-2xl border border-slate-200/80 dark:border-slate-800/80 p-5">
        <h2 className="font-display text-sm font-bold mb-4">Campus Snapshot</h2>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <p className="font-mono text-lg font-semibold tabular-nums">{formatCount(studentCount)}</p>
            <p className="text-xs text-slate-500">Students</p>
          </div>
          <div>
            <p className="font-mono text-lg font-semibold tabular-nums">{formatCount(postCount)}</p>
            <p className="text-xs text-slate-500">Posts</p>
          </div>
        </div>
      </section>

      {tags.length > 0 && (
        <section className="bg-white dark:bg-[#141922] rounded-2xl border border-slate-200/80 dark:border-slate-800/80 p-5">
          <h2 className="font-display text-sm font-bold mb-3">Trending Tags</h2>
          <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
            {tags.map(([tag, count]) => (
              <Link
                key={tag}
                href={`/feed?tag=${encodeURIComponent(tag)}`}
                className="py-2.5 flex items-center justify-between text-sm hover:text-blue-700 dark:hover:text-blue-400"
              >
                <span className="truncate">#{tag}</span>
                <span className="font-mono text-xs text-slate-500 tabular-nums">{count}</span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {suggested.length > 0 && (
        <section className="bg-white dark:bg-[#141922] rounded-2xl border border-slate-200/80 dark:border-slate-800/80 p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-sm font-bold">People on Campus</h2>
            <Link href="/network" className="text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline">
              View all
            </Link>
          </div>
          <div className="space-y-3">
            {suggested.map((person) => (
              <Link
                key={person.id}
                href={`/u/${person.username}`}
                className="flex items-center gap-2.5 group"
              >
                {person.avatar_url ? (
                  <img
                    src={person.avatar_url}
                    alt={person.full_name}
                    className="h-9 w-9 rounded-full object-cover shrink-0"
                  />
                ) : (
                  <span className="h-9 w-9 rounded-full bg-blue-100 text-blue-800 text-xs font-bold flex items-center justify-center shrink-0">
                    {person.full_name.slice(0, 1).toUpperCase()}
                  </span>
                )}
                <div className="min-w-0">
                  <div className="flex items-center gap-1">
                    <span className="text-sm font-semibold group-hover:underline truncate">
                      {person.full_name}
                    </span>
                    {person.is_verified && (
                      <BadgeCheck className="w-3.5 h-3.5 text-blue-700 dark:text-blue-400 shrink-0" />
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
