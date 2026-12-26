'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { X, Compass } from 'lucide-react';
import { createBrowserSupabaseClient } from '@/shared/db/client';
import type { CampusProfile, PostType, PostWithAuthor } from '@/shared/db/types';
import { PostComposer } from '../components/PostComposer';
import { PostCard } from '../components/PostCard';

type FilterValue = 'all' | PostType;

const FILTERS: Array<{ value: FilterValue; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'update', label: 'Update' },
  { value: 'project', label: 'Project' },
  { value: 'doubt', label: 'Doubt' },
  { value: 'notice', label: 'Notice' },
  { value: 'resource', label: 'Resource' },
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
    <div className="space-y-5">
      <header className="space-y-1">
        <h1 className="font-display text-2xl sm:text-[26px] font-bold tracking-tight">
          Campus Feed
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Updates, prototypes, notices, and questions across SAREC Mirzapur.
        </p>
      </header>

      <PostComposer
        currentUser={currentUser}
        onUserResolved={handleUserResolved}
        onPostCreated={handlePostCreated}
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-slate-200/60 dark:bg-slate-800/70 rounded-xl overflow-x-auto no-scrollbar">
          {FILTERS.map((item) => (
            <button
              key={item.value}
              type="button"
              onClick={() => setFilter(item.value)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                filter === item.value
                  ? 'bg-white dark:bg-[#141922] text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {activeTag && (
          <button
            type="button"
            onClick={() => setActiveTag(null)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-50 dark:bg-blue-950/50 text-blue-800 dark:text-blue-300 text-xs font-medium"
          >
            <span>#{activeTag}</span>
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-sm text-rose-800 dark:text-rose-200">
          {error}
        </div>
      )}

      {loading ? (
        <div className="space-y-4">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="bg-white dark:bg-[#141922] rounded-2xl border border-slate-200/80 dark:border-slate-800/80 p-5 h-48 animate-pulse"
            />
          ))}
        </div>
      ) : visiblePosts.length === 0 ? (
        <div className="bg-white dark:bg-[#141922] rounded-2xl border border-slate-200/80 dark:border-slate-800/80 py-14 px-6 text-center">
          <Compass className="w-8 h-8 mx-auto text-slate-300 dark:text-slate-600 mb-3" />
          <p className="font-display font-bold text-base">No posts found</p>
          <p className="text-sm text-slate-500 mt-1">
            Be the first to share an update in this category.
          </p>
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