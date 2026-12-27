'use client';

import { useEffect, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, Users, User, Moon, Sun, PenSquare, Building2, Shield, Megaphone, Sparkles } from 'lucide-react';
import { createBrowserSupabaseClient } from '@/shared/db/client';
import type { CampusProfile } from '@/shared/db/types';
import { AuthNav } from './AuthNav';
import { TrendingSidebar } from './TrendingSidebar';
import { VerificationGate } from './VerificationGate';

const THEME_STORAGE_KEY = 'sime-theme';

function applyTheme(isDark: boolean) {
  const root = document.documentElement;
  root.classList.toggle('dark', isDark);
  root.dataset.theme = isDark ? 'dark' : 'light';
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, isDark ? 'dark' : 'light');
  } catch (_) {}
}

const NAV_ITEMS = [
  { href: '/feed', label: 'Live Feed', icon: Home, match: 'feed' },
  { href: '/network', label: 'Network', icon: Users, match: 'network' },
  { href: '/college', label: 'College', icon: Building2, match: 'college' },
  { href: '/community', label: 'Community', icon: Megaphone, match: 'community' },
];

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [darkMode, setDarkMode] = useState(false);
  const [themeReady, setThemeReady] = useState(false);
  const [myProfile, setMyProfile] = useState<CampusProfile | null>(null);
  const [authReady, setAuthReady] = useState(false);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
      const isDark = saved === 'dark';
      setDarkMode(isDark);
      applyTheme(isDark);
    } catch (_) {
      setDarkMode(document.documentElement.classList.contains('dark'));
    } finally {
      setThemeReady(true);
    }
  }, []);

  useEffect(() => {
    if (!themeReady) return;
    applyTheme(darkMode);
  }, [darkMode, themeReady]);

  useEffect(() => {
    const supabase = createBrowserSupabaseClient();
    let active = true;

    async function syncProfile(uid: string | null) {
      if (!uid) {
        if (active) {
          setMyProfile(null);
          setAuthReady(true);
        }
        return;
      }
      const { data } = await supabase
        .from('campus_profiles')
        .select('*')
        .eq('id', uid)
        .maybeSingle();
      if (active) {
        setMyProfile((data as CampusProfile) ?? null);
        setAuthReady(true);
      }
    }

    supabase.auth.getSession().then(({ data }) => {
      void syncProfile(data.session?.user?.id ?? null);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      void syncProfile(session?.user?.id ?? null);
    });

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  const profileHref = myProfile?.username ? `/u/${myProfile.username}` : '/auth';
  const isFeed = pathname === '/' || pathname.startsWith('/feed');
  const isNetwork = pathname.startsWith('/network');
  const isCollege = pathname.startsWith('/college');
  const isCommunity = pathname.startsWith('/community');
  const isProfile = myProfile?.username ? pathname === `/u/${myProfile.username}` : false;
  const isAdminRoute = pathname.startsWith('/admin');

  const isAdmin = myProfile?.role === 'super_admin';
  const isPublicRoute = pathname.startsWith('/auth') || pathname.startsWith('/college');
  const isSignedIn = Boolean(myProfile);
  const isVerified = myProfile?.verification_status === 'verified';
  const showGate = authReady && isSignedIn && !isVerified && !isPublicRoute;

  const isActive = (match: string) => {
    if (match === 'feed') return isFeed;
    if (match === 'network') return isNetwork;
    if (match === 'college') return isCollege;
    if (match === 'community') return isCommunity;
    return false;
  };

  return (
    <div className="min-h-screen text-slate-900 dark:text-slate-100 relative">
      {/* Decorative background orbs */}
      <div className="fixed inset-0 -z-10 pointer-events-none overflow-hidden">
        <div className="absolute -top-40 -right-20 w-[500px] h-[500px] rounded-full bg-gradient-to-br from-blue-400/20 to-violet-400/20 blur-3xl dark:from-blue-600/10 dark:to-violet-600/10" />
        <div className="absolute top-1/3 -left-32 w-[400px] h-[400px] rounded-full bg-gradient-to-br from-violet-400/15 to-pink-400/15 blur-3xl dark:from-violet-600/10 dark:to-pink-600/10" />
      </div>

      <header className="sticky top-0 z-30 h-16 bg-white/80 dark:bg-slate-950/80 backdrop-blur-xl border-b border-slate-200/70 dark:border-slate-800/70">
        <div className="max-w-[1280px] h-full mx-auto px-4 md:px-6 flex items-center justify-between gap-8">
          <Link href="/feed" className="flex items-center gap-2 group shrink-0">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-600 to-violet-600 flex items-center justify-center shadow-lg shadow-blue-500/30 group-hover:shadow-blue-500/50 transition-shadow">
              <Sparkles className="w-5 h-5 text-white" />
            </div>
            <span className="font-display text-xl font-extrabold tracking-tight gradient-text">
              SIME
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-1 text-sm font-medium">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.match);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`relative flex items-center gap-2 px-3.5 py-2 rounded-xl transition-all whitespace-nowrap shrink-0 ${
                    active
                      ? 'text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/50'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100/80 dark:hover:bg-slate-800/60'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
            <Link
              href={profileHref}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-xl transition-all whitespace-nowrap shrink-0 ${
                isProfile
                  ? 'text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/50'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100/80 dark:hover:bg-slate-800/60'
              }`}
            >
              <User className="w-4 h-4" />
              <span>Profile</span>
            </Link>
            {isAdmin && (
              <Link
                href="/admin"
                className={`flex items-center gap-2 px-3.5 py-2 rounded-xl transition-all whitespace-nowrap shrink-0 ${
                  isAdminRoute
                    ? 'text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/50'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100/80 dark:hover:bg-slate-800/60'
                }`}
              >
                <Shield className="w-4 h-4" />
                <span>Admin</span>
              </Link>
            )}
          </nav>

          <AuthNav />
        </div>
      </header>

      <div className="max-w-[1280px] mx-auto px-4 md:px-6 pt-6 md:pt-8 pb-24 md:pb-16 flex items-start gap-7 lg:gap-9">
        {!showGate && (
          <aside className="hidden lg:flex flex-col w-[240px] shrink-0 sticky top-[88px] gap-4">
            <div className="glass-card rounded-2xl p-4">
              <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider px-2 mb-2">
                SAREC, Mirzapur
              </p>
              <nav className="flex flex-col gap-0.5">
                {NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const active = isActive(item.match);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                        active
                          ? 'bg-gradient-to-r from-blue-600 to-violet-600 text-white shadow-lg shadow-blue-500/25'
                          : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      <Icon className="w-[18px] h-[18px]" />
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
                <Link
                  href={profileHref}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                    isProfile
                      ? 'bg-gradient-to-r from-blue-600 to-violet-600 text-white shadow-lg shadow-blue-500/25'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <User className="w-[18px] h-[18px]" />
                  <span>My Profile</span>
                </Link>
                {isAdmin && (
                  <Link
                    href="/admin"
                    className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                      isAdminRoute
                        ? 'bg-gradient-to-r from-blue-600 to-violet-600 text-white shadow-lg shadow-blue-500/25'
                        : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    <Shield className="w-[18px] h-[18px]" />
                    <span>Admin</span>
                  </Link>
                )}
              </nav>
            </div>

            <Link href="/feed#composer" className="btn-primary w-full">
              <PenSquare className="w-4 h-4" />
              <span>New Post</span>
            </Link>

            <div className="glass-card rounded-2xl p-4 space-y-3">
              <button
                type="button"
                onClick={() => setDarkMode((prev) => !prev)}
                className="flex items-center gap-2.5 text-sm text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors w-full"
              >
                {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
                <span>{darkMode ? 'Light mode' : 'Dark mode'}</span>
              </button>
              <div className="pt-3 border-t border-slate-200/70 dark:border-slate-700/70">
                <p className="text-xs text-slate-500 dark:text-slate-500 leading-relaxed">
                  Samrat Ashok Rajkiya Engineering College
                </p>
              </div>
            </div>
          </aside>
        )}

        <main className="flex-1 min-w-0 max-w-[680px] mx-auto w-full">
          {showGate && myProfile ? (
            <VerificationGate profile={myProfile} onSubmitted={setMyProfile} />
          ) : (
            children
          )}
        </main>

        {!showGate && !pathname.startsWith('/auth') && (
          <aside className="hidden xl:block w-[296px] shrink-0 sticky top-[88px]">
            <TrendingSidebar />
          </aside>
        )}
      </div>

      <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 h-16 pb-safe bg-white/90 dark:bg-slate-950/90 backdrop-blur-xl border-t border-slate-200/70 dark:border-slate-800/70">
        <div className="grid grid-cols-6 h-full items-center">
          <Link
            href="/feed"
            className={`flex flex-col items-center justify-center min-h-[44px] gap-0.5 text-[10px] font-medium transition-colors ${
              isFeed ? 'text-blue-600 dark:text-blue-400' : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            <Home className="w-5 h-5" />
            <span>Feed</span>
          </Link>
          <Link
            href="/network"
            className={`flex flex-col items-center justify-center min-h-[44px] gap-0.5 text-[10px] font-medium transition-colors ${
              isNetwork ? 'text-blue-600 dark:text-blue-400' : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            <Users className="w-5 h-5" />
            <span>Network</span>
          </Link>
          <Link
            href="/college"
            className={`flex flex-col items-center justify-center min-h-[44px] gap-0.5 text-[10px] font-medium transition-colors ${
              isCollege ? 'text-blue-600 dark:text-blue-400' : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            <Building2 className="w-5 h-5" />
            <span>College</span>
          </Link>
          <Link
            href="/community"
            className={`flex flex-col items-center justify-center min-h-[44px] gap-0.5 text-[10px] font-medium transition-colors ${
              isCommunity ? 'text-blue-600 dark:text-blue-400' : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            <Megaphone className="w-5 h-5" />
            <span>Comm</span>
          </Link>
          <Link
            href="/feed#composer"
            className="flex flex-col items-center justify-center min-h-[44px] gap-0.5 text-[10px] font-medium text-slate-500 dark:text-slate-400"
          >
            <PenSquare className="w-5 h-5" />
            <span>Post</span>
          </Link>
          <Link
            href={profileHref}
            className={`flex flex-col items-center justify-center min-h-[44px] gap-0.5 text-[10px] font-medium transition-colors ${
              isProfile ? 'text-blue-600 dark:text-blue-400' : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            <User className="w-5 h-5" />
            <span>Profile</span>
          </Link>
        </div>
      </nav>
    </div>
  );
}