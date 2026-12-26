'use client';

import { useEffect, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, Users, User, Moon, Sun, PenSquare, Building2, Shield, Megaphone } from 'lucide-react';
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

  return (
    <div className="min-h-screen bg-[#f7f8fa] dark:bg-[#0c0f14] text-slate-900 dark:text-slate-100">
      <header className="sticky top-0 z-30 h-[52px] md:h-16 bg-white/90 dark:bg-[#11161f]/90 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800/80">
        <div className="max-w-[1280px] h-full mx-auto px-4 md:px-6 flex items-center justify-between gap-8">
          <Link
            href="/feed"
            className="font-display text-xl font-extrabold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0"
          >
            SIME
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium">
            <Link
              href="/feed"
              className={`py-1 border-b-2 whitespace-nowrap shrink-0 ${
                isFeed
                  ? 'border-blue-700 dark:border-blue-400 text-slate-900 dark:text-white'
                  : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Feed
            </Link>
            <Link
              href="/network"
              className={`py-1 border-b-2 whitespace-nowrap shrink-0 ${
                isNetwork
                  ? 'border-blue-700 dark:border-blue-400 text-slate-900 dark:text-white'
                  : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Network
            </Link>
            <Link
              href="/college"
              className={`py-1 border-b-2 whitespace-nowrap shrink-0 ${
                isCollege
                  ? 'border-blue-700 dark:border-blue-400 text-slate-900 dark:text-white'
                  : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              College
            </Link>
            <Link
              href="/community"
              className={`py-1 border-b-2 whitespace-nowrap shrink-0 ${
                isCommunity
                  ? 'border-blue-700 dark:border-blue-400 text-slate-900 dark:text-white'
                  : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Community
            </Link>
            <Link
              href={profileHref}
              className={`py-1 border-b-2 whitespace-nowrap shrink-0 ${
                isProfile
                  ? 'border-blue-700 dark:border-blue-400 text-slate-900 dark:text-white'
                  : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Profile
            </Link>
            {isAdmin && (
              <Link
                href="/admin"
                className={`py-1 border-b-2 whitespace-nowrap shrink-0 ${
                  isAdminRoute
                    ? 'border-blue-700 dark:border-blue-400 text-slate-900 dark:text-white'
                    : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Admin
              </Link>
            )}
          </nav>

          <AuthNav />
        </div>
      </header>

      <div className="max-w-[1280px] mx-auto px-4 md:px-6 pt-5 md:pt-7 pb-24 md:pb-12 flex items-start gap-7 lg:gap-9">
        {!showGate && (
          <aside className="hidden lg:flex flex-col w-[220px] shrink-0 sticky top-[88px] gap-6">
            <div>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400 px-3 mb-2">
                SAREC, Mirzapur
              </p>
              <nav className="flex flex-col gap-0.5">
                <Link
                  href="/feed"
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium ${
                    isFeed
                      ? 'bg-slate-200/70 dark:bg-slate-800/80 text-slate-900 dark:text-white'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/50'
                  }`}
                >
                  <Home className="w-[18px] h-[18px]" />
                  <span>Live Feed</span>
                </Link>
                <Link
                  href="/network"
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium ${
                    isNetwork
                      ? 'bg-slate-200/70 dark:bg-slate-800/80 text-slate-900 dark:text-white'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/50'
                  }`}
                >
                  <Users className="w-[18px] h-[18px]" />
                  <span>Network</span>
                </Link>
                <Link
                  href="/college"
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium ${
                    isCollege
                      ? 'bg-slate-200/70 dark:bg-slate-800/80 text-slate-900 dark:text-white'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/50'
                  }`}
                >
                  <Building2 className="w-[18px] h-[18px]" />
                  <span>College</span>
                </Link>
                <Link
                  href="/community"
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium ${
                    isCommunity
                      ? 'bg-slate-200/70 dark:bg-slate-800/80 text-slate-900 dark:text-white'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/50'
                  }`}
                >
                  <Megaphone className="w-[18px] h-[18px]" />
                  <span>Community</span>
                </Link>
                <Link
                  href={profileHref}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium ${
                    isProfile
                      ? 'bg-slate-200/70 dark:bg-slate-800/80 text-slate-900 dark:text-white'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/50'
                  }`}
                >
                  <User className="w-[18px] h-[18px]" />
                  <span>My Profile</span>
                </Link>
                {isAdmin && (
                  <Link
                    href="/admin"
                    className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium ${
                      isAdminRoute
                        ? 'bg-slate-200/70 dark:bg-slate-800/80 text-slate-900 dark:text-white'
                        : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/50'
                    }`}
                  >
                    <Shield className="w-[18px] h-[18px]" />
                    <span>Admin</span>
                  </Link>
                )}
              </nav>
            </div>

            <Link
              href="/feed#composer"
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-blue-700 hover:bg-blue-800 dark:bg-blue-600 text-white text-sm font-medium transition-colors"
            >
              <PenSquare className="w-4 h-4" />
              <span>New Post</span>
            </Link>

            <div className="pt-4 border-t border-slate-200/80 dark:border-slate-800/80 px-3 space-y-3">
              <button
                type="button"
                onClick={() => setDarkMode((prev) => !prev)}
                className="flex items-center gap-2.5 text-sm text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              >
                {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
                <span>{darkMode ? 'Light mode' : 'Dark mode'}</span>
              </button>
              <p className="text-xs text-slate-500 leading-relaxed">
                Samrat Ashok Rajkiya Engineering College
              </p>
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

      <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 h-14 pb-safe bg-white/95 dark:bg-[#11161f]/95 backdrop-blur-md border-t border-slate-200/80 dark:border-slate-800/80">
        <div className="grid grid-cols-6 h-full items-center">
          <Link
            href="/feed"
            className={`flex flex-col items-center justify-center min-h-[44px] gap-0.5 text-[10px] font-medium ${
              isFeed ? 'text-blue-700 dark:text-blue-400' : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            <Home className="w-5 h-5" />
            <span>Feed</span>
          </Link>
          <Link
            href="/network"
            className={`flex flex-col items-center justify-center min-h-[44px] gap-0.5 text-[10px] font-medium ${
              isNetwork ? 'text-blue-700 dark:text-blue-400' : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            <Users className="w-5 h-5" />
            <span>Network</span>
          </Link>
          <Link
            href="/college"
            className={`flex flex-col items-center justify-center min-h-[44px] gap-0.5 text-[10px] font-medium ${
              isCollege ? 'text-blue-700 dark:text-blue-400' : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            <Building2 className="w-5 h-5" />
            <span>College</span>
          </Link>
          <Link
            href="/community"
            className={`flex flex-col items-center justify-center min-h-[44px] gap-0.5 text-[10px] font-medium ${
              isCommunity ? 'text-blue-700 dark:text-blue-400' : 'text-slate-500 dark:text-slate-400'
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
            className={`flex flex-col items-center justify-center min-h-[44px] gap-0.5 text-[10px] font-medium ${
              isProfile ? 'text-blue-700 dark:text-blue-400' : 'text-slate-500 dark:text-slate-400'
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