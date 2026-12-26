'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft, BadgeCheck, ExternalLink, Pencil } from 'lucide-react';
import { createBrowserSupabaseClient } from '@/shared/db/client';
import type { CampusProfile, PostWithAuthor } from '@/shared/db/types';
import { formatCount, formatYearLabel } from '@/shared/lib/format';
import { PostCard } from '../../components/PostCard';
import { EditProfileModal } from '../../components/EditProfileModal';
import { RoleBadge } from '../../components/RoleBadge';

export default function StudentProfilePage() {
  const params = useParams<{ username: string }>();
  const router = useRouter();
  const username = decodeURIComponent(params.username);

  const [profile, setProfile] = useState<CampusProfile | null>(null);
  const [posts, setPosts] = useState<PostWithAuthor[]>([]);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [followersCount, setFollowersCount] = useState(0);
  const [followingCount, setFollowingCount] = useState(0);
  const [isFollowing, setIsFollowing] = useState(false);
  const [editing, setEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const supabase = createBrowserSupabaseClient();
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const [{ data: profileData, error: profErr }, sessionRes] = await Promise.all([
          supabase.from('campus_profiles').select('*').eq('username', username).maybeSingle(),
          supabase.auth.getSession(),
        ]);
        if (profErr) throw profErr;

        const loadedProfile = profileData as CampusProfile | null;
        setProfile(loadedProfile);
        const uid = sessionRes.data.session?.user?.id ?? null;
        setCurrentUserId(uid);

        if (!loadedProfile) return;

        const [postsRes, followersRes, followingRes] = await Promise.all([
          supabase
            .from('posts')
            .select('*, author:campus_profiles!posts_author_id_fkey(*)')
            .eq('author_id', loadedProfile.id)
            .order('created_at', { ascending: false }),
          supabase
            .from('follows')
            .select('*', { count: 'exact', head: true })
            .eq('following_id', loadedProfile.id),
          supabase
            .from('follows')
            .select('*', { count: 'exact', head: true })
            .eq('follower_id', loadedProfile.id),
        ]);

        if (postsRes.error) {
          // Surface the error instead of silently showing "0 posts"
          console.error('[profile] posts query failed:', postsRes.error);
          setError(postsRes.error.message);
        } else {
          setPosts((postsRes.data ?? []) as PostWithAuthor[]);
        }
        setFollowersCount(followersRes.count ?? 0);
        setFollowingCount(followingRes.count ?? 0);

        if (uid && uid !== loadedProfile.id) {
          const { data: followRow } = await supabase
            .from('follows')
            .select('follower_id')
            .eq('follower_id', uid)
            .eq('following_id', loadedProfile.id)
            .maybeSingle();
          setIsFollowing(Boolean(followRow));
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to load student profile.');
      } finally {
        setLoading(false);
      }
    }
    void load();
  }, [username]);

  const handleToggleFollow = async () => {
    if (!currentUserId || !profile) {
      router.push('/auth');
      return;
    }
    const prev = isFollowing;
    setIsFollowing(!prev);
    setFollowersCount((c) => Math.max(0, c + (prev ? -1 : 1)));
    try {
      const supabase = createBrowserSupabaseClient();
      if (prev) {
        const { error: err } = await supabase
          .from('follows')
          .delete()
          .eq('follower_id', currentUserId)
          .eq('following_id', profile.id);
        if (err) throw err;
      } else {
        const { error: err } = await supabase
          .from('follows')
          .insert({ follower_id: currentUserId, following_id: profile.id });
        if (err) throw err;
      }
    } catch (err) {
      setIsFollowing(prev);
      setFollowersCount((c) => Math.max(0, c + (prev ? 1 : -1)));
      setError(err instanceof Error ? err.message : 'Could not update follow status.');
    }
  };

  if (loading) {
    return (
      <div className="bg-white dark:bg-[#141922] rounded-2xl border border-slate-200/80 dark:border-slate-800/80 h-72 animate-pulse" />
    );
  }

  if (!profile) {
    return (
      <div className="bg-white dark:bg-[#141922] rounded-2xl border border-slate-200/80 dark:border-slate-800/80 p-10 text-center">
        <h1 className="font-display text-lg font-bold">Student not found</h1>
        <p className="text-sm text-slate-500 mt-1">No profile matches @{username}.</p>
        <Link
          href="/feed"
          className="mt-5 inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-900 text-white text-sm font-medium"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to feed</span>
        </Link>
      </div>
    );
  }

  const isOwner = currentUserId === profile.id;

  return (
    <div className="space-y-5">
      <Link
        href="/feed"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to feed</span>
      </Link>

      {error && (
        <div className="p-4 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-sm text-rose-800 dark:text-rose-200">
          {error}
        </div>
      )}

      <section className="bg-white dark:bg-[#141922] rounded-2xl border border-slate-200/80 dark:border-slate-800/80 overflow-hidden">
        <div className="h-36 sm:h-44 w-full bg-gradient-to-br from-slate-800 via-blue-900 to-slate-900" />

        <div className="px-5 sm:px-6 pb-6">
          <div className="flex flex-wrap items-end justify-between gap-4 -mt-12 sm:-mt-14 mb-4 relative z-10">
            {profile.avatar_url ? (
              <img
                src={profile.avatar_url}
                alt={profile.full_name}
                referrerPolicy="no-referrer"
                className="h-24 w-24 sm:h-28 sm:w-28 rounded-full object-cover ring-4 ring-white dark:ring-[#141922]"
              />
            ) : (
              <span className="h-24 w-24 sm:h-28 sm:w-28 rounded-full bg-blue-100 text-blue-800 ring-4 ring-white dark:ring-[#141922] flex items-center justify-center font-display text-3xl font-bold">
                {profile.full_name.slice(0, 1).toUpperCase()}
              </span>
            )}

            {isOwner ? (
              <button
                type="button"
                onClick={() => setEditing(true)}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-medium"
              >
                <Pencil className="w-3.5 h-3.5" />
                <span>Edit Profile</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void handleToggleFollow()}
                className={`px-5 py-2 rounded-lg text-sm font-medium ${
                  isFollowing
                    ? 'bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100'
                    : 'bg-blue-700 hover:bg-blue-800 text-white'
                }`}
              >
                {isFollowing ? 'Following' : 'Follow'}
              </button>
            )}
          </div>

          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="font-display text-2xl font-bold">{profile.full_name}</h1>
              <RoleBadge role={profile.role} />
              {profile.role === 'student' && profile.is_verified && (
                <BadgeCheck className="w-5 h-5 text-blue-700 dark:text-blue-400" />
              )}
            </div>
            <p className="text-sm text-slate-500">
              @{profile.username} · {profile.branch} · {formatYearLabel(profile.year_of_study)}
            </p>
          </div>

          {profile.bio && (
            <p className="mt-4 text-[15px] leading-relaxed text-slate-700 dark:text-slate-300 max-w-[62ch]">
              {profile.bio}
            </p>
          )}

          {profile.skills.length > 0 && (
            <p className="mt-4 text-xs font-medium text-slate-600 dark:text-slate-400">
              <span className="font-semibold text-slate-900 dark:text-slate-200 mr-2">Skills:</span>
              {profile.skills.join(' · ')}
            </p>
          )}

          <div className="mt-5 pt-5 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-6">
              <div>
                <span className="font-mono font-semibold tabular-nums">{formatCount(posts.length)}</span>{' '}
                <span className="text-xs text-slate-500">posts</span>
              </div>
              <div>
                <span className="font-mono font-semibold tabular-nums">{formatCount(followersCount)}</span>{' '}
                <span className="text-xs text-slate-500">followers</span>
              </div>
              <div>
                <span className="font-mono font-semibold tabular-nums">{formatCount(followingCount)}</span>{' '}
                <span className="text-xs text-slate-500">following</span>
              </div>
            </div>

            {(profile.github_url || profile.linkedin_url) && (
              <div className="flex items-center gap-4 text-xs font-medium">
                {profile.github_url && (
                  <a href={profile.github_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 hover:text-blue-700 hover:underline">
                    <span>GitHub</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
                {profile.linkedin_url && (
                  <a href={profile.linkedin_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 hover:text-blue-700 hover:underline">
                    <span>LinkedIn</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>
            )}
          </div>
        </div>
      </section>

      <div className="space-y-4">
        {posts.length === 0 ? (
          <div className="bg-white dark:bg-[#141922] rounded-2xl border border-slate-200/80 dark:border-slate-800/80 p-10 text-center text-sm text-slate-500">
            No posts published yet.
          </div>
        ) : (
          posts.map((post) => (
            <PostCard
              key={post.id}
              post={post}
              currentUserId={currentUserId}
              onDeleted={(id) => setPosts((prev) => prev.filter((p) => p.id !== id))}
            />
          ))
        )}
      </div>

      {editing && (
        <EditProfileModal
          profile={profile}
          onClose={() => setEditing(false)}
          onSaved={(updated) => {
            setProfile(updated);
            if (updated.username !== username) {
              router.replace(`/u/${updated.username}`);
            }
          }}
        />
      )}
    </div>
  );
}