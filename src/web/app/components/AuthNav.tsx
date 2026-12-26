'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { LogIn, LogOut, User as UserIcon } from 'lucide-react';
import { createBrowserSupabaseClient } from '@/shared/db/client';
import type { CampusProfile } from '@/shared/db/types';

export function AuthNav() {
  const router = useRouter();
  const [profile, setProfile] = useState<CampusProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const supabase = createBrowserSupabaseClient();

    async function loadUserProfile(userId: string | null) {
      if (!userId) {
        setProfile(null);
        setLoading(false);
        return;
      }
      const { data } = await supabase
        .from('campus_profiles')
        .select('*')
        .eq('id', userId)
        .maybeSingle();
      setProfile((data as CampusProfile | null) ?? null);
      setLoading(false);
    }

    supabase.auth.getSession().then(({ data }) => {
      void loadUserProfile(data.session?.user?.id ?? null);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      void loadUserProfile(session?.user?.id ?? null);
    });

    return () => {
      listener.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const handleSignOut = async () => {
    const supabase = createBrowserSupabaseClient();
    await supabase.auth.signOut();
    setOpen(false);
    router.push('/feed');
    router.refresh();
  };

  if (loading) {
    return <div className="h-9 w-20 rounded-lg bg-slate-200 dark:bg-slate-800 animate-pulse" />;
  }

  if (!profile) {
    return (
      <Link
        href="/auth"
        className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 rounded-lg transition-colors whitespace-nowrap shrink-0"
      >
        <LogIn className="w-4 h-4" />
        <span>Sign in</span>
      </Link>
    );
  }

  return (
    <div className="relative shrink-0" ref={menuRef}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="flex items-center gap-2 pl-1.5 pr-3 py-1 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
        aria-expanded={open}
      >
        {profile.avatar_url ? (
          <img
            src={profile.avatar_url}
            alt={profile.full_name}
            referrerPolicy="no-referrer"
            className="h-7 w-7 rounded-full object-cover bg-slate-200 dark:bg-slate-800"
          />
        ) : (
          <span className="h-7 w-7 rounded-full bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-200 text-xs font-bold flex items-center justify-center">
            {profile.full_name.slice(0, 1).toUpperCase()}
          </span>
        )}
        <span className="hidden sm:inline text-sm font-medium text-slate-900 dark:text-slate-100 max-w-[120px] truncate">
          {profile.full_name.split(' ')[0]}
        </span>
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-56 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-lg py-1.5 z-50">
          <div className="px-3.5 py-2.5 border-b border-slate-100 dark:border-slate-800">
            <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
              {profile.full_name}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
              @{profile.username}
            </p>
          </div>
          <Link
            href={`/u/${profile.username}`}
            onClick={() => setOpen(false)}
            className="flex items-center gap-2.5 px-3.5 py-2.5 text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <UserIcon className="w-4 h-4 text-slate-500" />
            <span>View Profile</span>
          </Link>
          <button
            type="button"
            onClick={() => void handleSignOut()}
            className="w-full flex items-center gap-2.5 px-3.5 py-2.5 text-sm text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 text-left"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign out</span>
          </button>
        </div>
      )}
    </div>
  );
}
