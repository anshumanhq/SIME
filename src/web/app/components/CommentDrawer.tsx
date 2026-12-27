'use client';

import { useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Loader2, Send, MessageCircle } from 'lucide-react';
import { createBrowserSupabaseClient } from '@/shared/db/client';
import type { PostCommentWithAuthor } from '@/shared/db/types';
import { relativeTime } from '@/shared/lib/format';

interface CommentDrawerProps {
  postId: string;
  currentUserId: string | null;
  onCommentAdded?: () => void;
}

export function CommentDrawer({ postId, currentUserId, onCommentAdded }: CommentDrawerProps) {
  const router = useRouter();
  const [comments, setComments] = useState<PostCommentWithAuthor[]>([]);
  const [loading, setLoading] = useState(true);
  const [body, setBody] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const supabase = createBrowserSupabaseClient();
    setLoading(true);
    supabase
      .from('post_comments')
      .select('*, author:campus_profiles(*)')
      .eq('post_id', postId)
      .order('created_at', { ascending: true })
      .then(({ data, error: fetchErr }) => {
        if (fetchErr) setError(fetchErr.message);
        else setComments((data ?? []) as PostCommentWithAuthor[]);
        setLoading(false);
      });
  }, [postId]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const supabase = createBrowserSupabaseClient();
    const { data: sessionData } = await supabase.auth.getSession();
    const uid = sessionData.session?.user?.id ?? currentUserId;
    if (!uid) {
      router.push('/auth');
      return;
    }
    const trimmed = body.trim();
    if (!trimmed || submitting) return;

    setSubmitting(true);
    setError(null);
    try {
      const { data, error: insErr } = await supabase
        .from('post_comments')
        .insert({
          post_id: postId,
          author_id: uid,
          body: trimmed,
        })
        .select('*, author:campus_profiles(*)')
        .single();
      if (insErr) throw insErr;
      if (data) {
        setComments((prev) => [...prev, data as PostCommentWithAuthor]);
        onCommentAdded?.();
      }
      setBody('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to add comment.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="border-t border-slate-100 dark:border-slate-800 bg-gradient-to-b from-slate-50/80 to-slate-50/40 dark:from-slate-950/50 dark:to-slate-950/20 px-4 sm:px-5 py-4 space-y-4">
      {loading ? (
        <div className="flex items-center gap-2 text-xs text-slate-500">
          <Loader2 className="w-3.5 h-3.5 animate-spin" />
          <span>Loading comments...</span>
        </div>
      ) : comments.length === 0 ? (
        <div className="flex items-center gap-2 text-xs text-slate-500 py-2">
          <MessageCircle className="w-4 h-4" />
          <span>No comments yet. Start the discussion.</span>
        </div>
      ) : (
        <div className="space-y-3.5">
          {comments.map((c) => (
            <div key={c.id} className="flex gap-2.5 text-sm">
              {c.author.avatar_url ? (
                <img
                  src={c.author.avatar_url}
                  alt={c.author.full_name}
                  className="h-7 w-7 rounded-full object-cover shrink-0 ring-2 ring-white dark:ring-slate-900"
                />
              ) : (
                <span className="h-7 w-7 rounded-full bg-gradient-to-br from-blue-500 to-violet-500 text-white text-[10px] font-bold flex items-center justify-center shrink-0 ring-2 ring-white dark:ring-slate-900">
                  {c.author.full_name.slice(0, 1).toUpperCase()}
                </span>
              )}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5 text-xs">
                  <Link
                    href={`/u/${c.author.username}`}
                    className="font-semibold text-slate-900 dark:text-white hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                  >
                    {c.author.full_name}
                  </Link>
                  <span className="text-slate-400">·</span>
                  <span className="text-slate-500 tabular-nums">{relativeTime(c.created_at)}</span>
                </div>
                <p className="text-slate-700 dark:text-slate-300 mt-1 leading-relaxed break-words">
                  {c.body}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}

      {error && <p className="text-xs text-rose-600 dark:text-rose-400">{error}</p>}

      <form onSubmit={handleSubmit} className="flex items-center gap-2">
        <input
          type="text"
          value={body}
          onChange={(e) => setBody(e.target.value)}
          onFocus={() => {
            if (!currentUserId) router.push('/auth');
          }}
          placeholder={currentUserId ? 'Add a comment...' : 'Sign in to comment...'}
          className="flex-1 min-w-0 px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:border-blue-500 transition-all"
        />
        <button
          type="submit"
          disabled={submitting}
          className="h-10 px-4 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 hover:from-blue-700 hover:to-violet-700 disabled:opacity-50 text-white text-sm font-semibold inline-flex items-center gap-1.5 shadow-md shadow-blue-500/25 transition-all"
        >
          {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
          <span className="hidden sm:inline">Reply</span>
        </button>
      </form>
    </div>
  );
}