'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { X, Compass, Sparkles } from 'lucide-react';
import { createBrowserSupabaseClient } from '@/shared/db/client';
import type { CampusProfile, PostType, PostWithAuthor } from '@/shared/db/types';
import { PostComposer } from '../components/PostComposer';
import { PostCard } from '../components/PostCard';

type FilterValue = 'all' | PostType;

const FILTERS: Array<{ value: FilterValue; label: string; icon: string }> = [
  { value: 'all', label: 'All', icon: '✨' },
  { value: 'update', label: 'Update', icon: '📢' },
  { value: 'project', label: 'Project', icon: '🚀' },
  { value: 'doubt', label: 'Doubt', icon: '❓' },
  { value: 'notice', label: 'Notice', icon: '📌' },
  { value: 'resource', label: 'Resource', icon: '📚' },
];

function getErrorMessage(err: unknown, fallback: string): string {
  if (err instanceof Error && err.message) return err.message;
  if (err && typeof err === 'object' && 'message' in err) {
    return String((err as { message: unknown }).message);
  }
  return fallback;
}

export default function FeedPage() {
  const [currentUser, setCurrentUser] = useState<CampusProfile | null>(null);
  const [authUserId, setAuthUserId] = useState<string | null>(null);
  const [posts, setPosts] = useState<PostWithAuthor[]>([]);
  const [likedIds, setLikedIds] = useState<Set<string>>(new Set());
  const [filter, setFilter] = useState<FilterValue>('all');
  const [activeTag, setActiveTag] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const handleUserResolved = useCallback((profile: CampusProfile | null) => {
    setCurrentUser(profile);
    if (profile) {
      setAuthUserId(profile.id);
    }
  }, []);

  const handlePostCreated = useCallback((newPost: PostWithAuthor) => {
    setPosts((prev) => (prev.some((p) => p.id === newPost.id) ? prev : [newPost, ...prev]));
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const initialTag = params.get('tag');
    if (initialTag) setActiveTag(initialTag.toLowerCase());
  }, []);

  useEffect(() => {
    const supabase = createBrowserSupabaseClient();
    let active = true;

    async function syncUserState(uid: string | null) {
      if (!active) return;
      setAuthUserId(uid);

      if (!uid) {
        setCurrentUser(null);
        setLikedIds(new Set());
        return;
      }

      const [profileRes, likesRes] = await Promise.all([
        supabase.from('campus_profiles').select('*').eq('id', uid).maybeSingle(),
        supabase.from('post_likes').select('post_id').eq('user_id', uid),
      ]);

      if (!active) return;
      setCurrentUser((profileRes.data as CampusProfile | null) ?? null);
      setLikedIds(new Set((likesRes.data ?? []).map((r) => String(r.post_id))));
    }

    async function load() {
      setLoading(true);
      setError(null);
      try {
        const [postsRes, sessionRes] = await Promise.all([
          supabase
            .from('posts')
            .select('*, author:campus_profiles!posts_author_id_fkey(*)')
            .order('created_at', { ascending: false })
            .limit(60),
          supabase.auth.getSession(),
        ]);

        if (postsRes.error) throw postsRes.error;
        if (!active) return;

        setPosts((postsRes.data ?? []) as PostWithAuthor[]);
        const uid = sessionRes.data.session?.user?.id ?? null;
        await syncUserState(uid);
      } catch (err) {
        if (active) {
          setError(getErrorMessage(err, 'Unable to load campus feed.'));
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void load();

    const { data: authListener } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'INITIAL_SESSION') return;
      void syncUserState(session?.user?.id ?? null);
    });

    const channel = supabase
      .channel('public:posts')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'posts' },
        async (payload) => {
          const id = (payload.new as { id?: string }).id;
          if (!id) return;
          const { data } = await supabase
            .from('posts')
            .select('*, author:campus_profiles!posts_author_id_fkey(*)')
            .eq('id', id)
            .maybeSingle();
          if (data && active) {
            setPosts((prev) =>
              prev.some((p) => p.id === (data as PostWithAuthor).id)
                ? prev
                : [data as PostWithAuthor, ...prev]
            );
          }
        }
      )
      .on(
        'postgres_changes',
        { event: 'DELETE', schema: 'public', table: 'posts' },
        (payload) => {
          const id = (payload.old as { id?: string }).id;
          if (id && active) setPosts((prev) => prev.filter((p) => p.id !== id));
        }
      )
      .subscribe();

    return () => {
      active = false;
      authListener.subscription.unsubscribe();
      void supabase.removeChannel(channel);
    };
  }, []);

  const visiblePosts = useMemo(() => {
    return posts.filter((post) => {
      if (filter !== 'all' && post.post_type !== filter) return false;
      if (activeTag && !post.tags.some((t) => t.toLowerCase() === activeTag)) return false;
      return true;
    });
  }, [posts, filter, activeTag]);

  return (
    <div className="space-y-6">
      <header
        className="relative overflow-hidden rounded-3xl p-6 sm:p-8 text-white shadow-xl shadow-blue-500/20 bg-gradient-to-br from-blue-600 via-violet-600 to-purple-600 dark:from-blue-700 dark:via-violet-700 dark:to-purple-700 bg-cover bg-center"
        style={{ backgroundImage: "url('/campus-hero.jpg')" }}
      >
        {/* Color overlay — keeps white text readable */}
        <div className="absolute inset-0 bg-gradient-to-br from-blue-700/85 via-violet-700/75 to-purple-800/85 dark:from-slate-950/90 dark:via-blue-950/80 dark:to-violet-950/85" />
        {/* Left-side darkening — guarantees title contrast */}
        <div className="absolute inset-0 bg-gradient-to-r from-slate-950/60 via-transparent to-transparent" />
        {/* Soft glow accents */}
        <div className="absolute inset-0 opacity-20">
          <div className="absolute top-0 right-0 w-64 h-64 rounded-full bg-white/30 blur-3xl" />
          <div className="absolute bottom-0 left-0 w-48 h-48 rounded-full bg-pink-300/30 blur-3xl" />
        </div>
        <div className="relative">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/20 backdrop-blur-sm text-xs font-semibold mb-3">
            <Sparkles className="w-3.5 h-3.5" />
            <span>SAREC Mirzapur</span>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight">
            Campus Feed
          </h1>
          <p className="text-sm sm:text-base text-white/80 mt-1.5 max-w-md">
            Updates, prototypes, notices, and questions across SAREC Mirzapur.
          </p>
        </div>
      </header>

      <PostComposer
        currentUser={currentUser}
        onUserResolved={handleUserResolved}
        onPostCreated={handlePostCreated}
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 p-1.5 bg-white/70 dark:bg-slate-900/70 backdrop-blur-xl rounded-2xl border border-slate-200/70 dark:border-slate-800/70 overflow-x-auto no-scrollbar shadow-sm">
          {FILTERS.map((item) => (
            <button
              key={item.value}
              type="button"
              onClick={() => setFilter(item.value)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-all ${
                filter === item.value
                  ? 'bg-gradient-to-r from-blue-600 to-violet-600 text-white shadow-md shadow-blue-500/25'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <span>{item.icon}</span>
              <span>{item.label}</span>
            </button>
          ))}
        </div>

        {activeTag && (
          <button
            type="button"
            onClick={() => setActiveTag(null)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-blue-50 to-violet-50 dark:from-blue-950/60 dark:to-violet-950/60 text-blue-700 dark:text-blue-300 text-xs font-semibold border border-blue-200/70 dark:border-blue-800/50 hover:shadow-md transition-shadow"
          >
            <span>#{activeTag}</span>
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {error && (
        <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/40 text-sm text-rose-800 dark:text-rose-200 border border-rose-200/70 dark:border-rose-900/50">
          {error}
        </div>
      )}

      {loading ? (
        <div className="space-y-4">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="bg-white dark:bg-slate-900/70 rounded-2xl border border-slate-200/70 dark:border-slate-800/70 p-5 h-48 animate-pulse"
            />
          ))}
        </div>
      ) : visiblePosts.length === 0 ? (
        <div className="relative overflow-hidden bg-white dark:bg-slate-900/70 rounded-3xl border border-slate-200/70 dark:border-slate-800/70 py-16 px-6 text-center">
          <div className="absolute inset-0 opacity-5">
            <div className="absolute top-10 left-10 w-32 h-32 rounded-full bg-blue-500 blur-3xl" />
            <div className="absolute bottom-10 right-10 w-32 h-32 rounded-full bg-violet-500 blur-3xl" />
          </div>
          <div className="relative">
            <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-gradient-to-br from-blue-100 to-violet-100 dark:from-blue-950/50 dark:to-violet-950/50 flex items-center justify-center">
              <Compass className="w-8 h-8 text-blue-600 dark:text-blue-400" />
            </div>
            <p className="font-display font-bold text-lg">No posts found</p>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1.5 max-w-xs mx-auto">
              Be the first to share an update in this category.
            </p>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {visiblePosts.map((post) => (
            <PostCard
              key={post.id}
              post={post}
              currentUserId={authUserId ?? currentUser?.id ?? null}
              initialLiked={likedIds.has(post.id)}
              onTagClick={(tag) => setActiveTag(activeTag === tag ? null : tag.toLowerCase())}
              onDeleted={(id) => setPosts((prev) => prev.filter((p) => p.id !== id))}
            />
          ))}
        </div>
      )}
    </div>
  );
}