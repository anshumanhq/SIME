'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Heart, MessageCircle, Share2, BadgeCheck, Trash2 } from 'lucide-react';
import { createBrowserSupabaseClient } from '@/shared/db/client';
import type { PostType, PostWithAuthor } from '@/shared/db/types';
import { formatCount, formatYearLabel, relativeTime } from '@/shared/lib/format';
import { CommentDrawer } from './CommentDrawer';
import { RoleBadge } from './RoleBadge';

const TYPE_STYLES: Record<
  PostType,
  { label: string; className: string; icon: string }
> = {
  update: {
    label: 'Update',
    className:
      'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border-slate-200/70 dark:border-slate-700/70',
    icon: '📢',
  },
  project: {
    label: 'Project',
    className:
      'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300 border-blue-200/70 dark:border-blue-800/50',
    icon: '🚀',
  },
  doubt: {
    label: 'Doubt',
    className:
      'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300 border-indigo-200/70 dark:border-indigo-800/50',
    icon: '❓',
  },
  notice: {
    label: 'Notice',
    className:
      'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300 border-amber-200/70 dark:border-amber-800/50',
    icon: '📌',
  },
  resource: {
    label: 'Resource',
    className:
      'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border-emerald-200/70 dark:border-emerald-800/50',
    icon: '📚',
  },
};

interface PostCardProps {
  post: PostWithAuthor;
  currentUserId: string | null;
  initialLiked?: boolean;
  onTagClick?: (tag: string) => void;
  onDeleted?: (postId: string) => void;
}

export function PostCard({
  post,
  currentUserId,
  initialLiked = false,
  onTagClick,
  onDeleted,
}: PostCardProps) {
  const router = useRouter();
  const [liked, setLiked] = useState(initialLiked);
  const [likesCount, setLikesCount] = useState(post.likes_count);
  const [commentsCount, setCommentsCount] = useState(post.comments_count);
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const meta = TYPE_STYLES[post.post_type] ?? TYPE_STYLES.update;

  const handleToggleLike = async () => {
    const supabase = createBrowserSupabaseClient();
    const { data: sessionData } = await supabase.auth.getSession();
    const uid = sessionData.session?.user?.id ?? currentUserId;
    if (!uid) {
      router.push('/auth');
      return;
    }
    const prevLiked = liked;
    const prevCount = likesCount;
    setLiked(!prevLiked);
    setLikesCount(Math.max(0, prevCount + (prevLiked ? -1 : 1)));
    setError(null);

    try {
      if (prevLiked) {
        const { error: delErr } = await supabase
          .from('post_likes')
          .delete()
          .eq('post_id', post.id)
          .eq('user_id', uid);
        if (delErr) throw delErr;
      } else {
        const { error: insErr } = await supabase
          .from('post_likes')
          .insert({ post_id: post.id, user_id: uid });
        if (insErr) throw insErr;
      }
    } catch (err) {
      setLiked(prevLiked);
      setLikesCount(prevCount);
      setError(err instanceof Error ? err.message : 'Could not update like.');
    }
  };

  const handleDelete = async () => {
    if (!currentUserId || currentUserId !== post.author_id) return;
    try {
      const supabase = createBrowserSupabaseClient();
      const { error: delErr } = await supabase
        .from('posts')
        .delete()
        .eq('id', post.id)
        .eq('author_id', currentUserId);
      if (delErr) throw delErr;
      onDeleted?.(post.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not delete post.');
    }
  };

  const handleShare = async () => {
    const url = `${window.location.origin}/u/${post.author.username}`;
    await navigator.clipboard?.writeText(url);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <article className="bg-white/80 dark:bg-slate-900/70 backdrop-blur-xl rounded-2xl border border-slate-200/70 dark:border-slate-800/70 overflow-hidden shadow-sm hover:shadow-lg hover:shadow-blue-500/5 dark:hover:shadow-blue-500/10 transition-all duration-300 animate-fade-in">
      <div className="p-4 sm:p-5 pb-3 flex items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <Link href={`/u/${post.author.username}`} className="shrink-0">
            {post.author.avatar_url ? (
              <img
                src={post.author.avatar_url}
                alt={post.author.full_name}
                referrerPolicy="no-referrer"
                className="h-11 w-11 rounded-full object-cover bg-slate-200 dark:bg-slate-800 ring-2 ring-white dark:ring-slate-900 shadow-sm"
              />
            ) : (
              <span className="h-11 w-11 rounded-full bg-gradient-to-br from-blue-500 to-violet-500 text-white font-bold text-sm flex items-center justify-center shadow-sm ring-2 ring-white dark:ring-slate-900">
                {post.author.full_name.slice(0, 1).toUpperCase()}
              </span>
            )}
          </Link>

          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <Link
                href={`/u/${post.author.username}`}
                className="font-display font-bold text-[15px] text-slate-900 dark:text-white hover:text-blue-600 dark:hover:text-blue-400 transition-colors truncate"
              >
                {post.author.full_name}
              </Link>
              <RoleBadge role={post.author.role} />
              {post.author.role === 'student' && post.author.is_verified && (
                <BadgeCheck className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
              )}
            </div>
            <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              <span className="font-medium">
                {post.author.branch} · {formatYearLabel(post.author.year_of_study)}
              </span>
              <span>·</span>
              <span className="tabular-nums">{relativeTime(post.created_at)}</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <span
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold border ${meta.className}`}
          >
            <span>{meta.icon}</span>
            <span>{meta.label}</span>
          </span>
          {currentUserId === post.author_id && (
            <button
              type="button"
              onClick={() => void handleDelete()}
              aria-label="Delete post"
              className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      <div className="px-4 sm:px-5 pb-3">
        <p className="text-[15px] leading-[1.7] text-slate-800 dark:text-slate-200 whitespace-pre-wrap break-words">
          {post.content}
        </p>

        {post.tags.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {post.tags.map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => onTagClick?.(tag)}
                className="px-2.5 py-1 rounded-lg text-xs font-semibold text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/50 hover:bg-blue-100 dark:hover:bg-blue-900/50 transition-colors"
              >
                #{tag}
              </button>
            ))}
          </div>
        )}

        {error && <p className="mt-2 text-xs text-rose-600 dark:text-rose-400">{error}</p>}
      </div>

      {post.media_urls.length > 0 && (
        <div
          className={`grid gap-1 bg-slate-100 dark:bg-slate-800/50 border-y border-slate-100 dark:border-slate-800/80 ${
            post.media_urls.length === 1 ? 'grid-cols-1' : 'grid-cols-2'
          }`}
        >
          {post.media_urls.map((url, idx) => (
            <div key={`${post.id}-${idx}`} className="overflow-hidden">
              <img
                src={url}
                alt={`${post.author.full_name} attachment ${idx + 1}`}
                referrerPolicy="no-referrer"
                className={`w-full object-cover hover:scale-[1.02] transition-transform duration-500 ${
                  post.media_urls.length === 1 ? 'max-h-[460px] aspect-[16/10]' : 'aspect-square'
                }`}
              />
            </div>
          ))}
        </div>
      )}

      <div className="px-3 sm:px-4 py-2 flex items-center justify-between">
        <div className="flex items-center gap-0.5">
          <button
            type="button"
            onClick={() => void handleToggleLike()}
            className={`inline-flex items-center gap-2 px-3 py-2 min-h-[40px] rounded-xl text-sm font-medium transition-all ${
              liked
                ? 'text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/70'
            }`}
          >
            <Heart
              className={`w-[18px] h-[18px] transition-transform ${
                liked ? 'fill-current scale-110' : ''
              }`}
            />
            <span className="font-mono text-xs tabular-nums">{formatCount(likesCount)}</span>
          </button>

          <button
            type="button"
            onClick={() => setCommentsOpen((prev) => !prev)}
            className="inline-flex items-center gap-2 px-3 py-2 min-h-[40px] rounded-xl text-sm font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/70 transition-all"
          >
            <MessageCircle className="w-[18px] h-[18px]" />
            <span className="font-mono text-xs tabular-nums">{formatCount(commentsCount)}</span>
          </button>
        </div>

        <button
          type="button"
          onClick={() => void handleShare()}
          className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-xl text-xs font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/70 transition-all"
        >
          <Share2 className="w-4 h-4" />
          <span>{copied ? 'Copied!' : 'Share'}</span>
        </button>
      </div>

      {commentsOpen && (
        <CommentDrawer
          postId={post.id}
          currentUserId={currentUserId}
          onCommentAdded={() => setCommentsCount((c) => c + 1)}
        />
      )}
    </article>
  );
}