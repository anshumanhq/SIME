'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { LogIn, LogOut, User as UserIcon, ChevronDown } from 'lucide-react';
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
    return <div className="h-10 w-24 rounded-xl bg-slate-200 dark:bg-slate-800 animate-pulse" />;
  }

  if (!profile) {
    return (
      <Link href="/auth" className="btn-primary whitespace-nowrap shrink-0">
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
        className="flex items-center gap-2 pl-1.5 pr-2.5 py-1.5 rounded-full bg-slate-100/80 dark:bg-slate-800/70 hover:bg-slate-200/80 dark:hover:bg-slate-700/70 border border-slate-200/70 dark:border-slate-700/70 transition-all whitespace-nowrap shrink-0"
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
          <span className="h-7 w-7 rounded-full bg-gradient-to-br from-blue-500 to-violet-500 text-white text-xs font-bold flex items-center justify-center">
            {profile.full_name.slice(0, 1).toUpperCase()}
          </span>
        )}
        <span className="hidden sm:inline text-sm font-semibold text-slate-900 dark:text-slate-100 max-w-[110px] truncate">
          {profile.full_name.split(' ')[0]}
        </span>
        <ChevronDown
          className={`w-3.5 h-3.5 text-slate-500 transition-transform ${open ? 'rotate-180' : ''}`}
        />
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-60 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl shadow-slate-900/10 dark:shadow-black/40 py-1.5 z-50 animate-slide-up overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800">
            <p className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
              {profile.full_name}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
              @{profile.username}
            </p>
          </div>
          <div className="p-1.5">
            <Link
              href={`/u/${profile.username}`}
              onClick={() => setOpen(false)}
              className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
            >
              <UserIcon className="w-4 h-4 text-slate-500" />
              <span>View Profile</span>
            </Link>
            <button
              type="button"
              onClick={() => void handleSignOut()}
              className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 text-left transition-colors"
            >
              <LogOut className="w-4 h-4" />
              <span>Sign out</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}