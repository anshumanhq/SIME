'use client';

import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  Megaphone,
  ImagePlus,
  FileText,
  BarChart3,
  Pin,
  Trash2,
  X,
  Plus,
  Loader2,
  Send,
  Download,
} from 'lucide-react';
import { createBrowserSupabaseClient } from '@/shared/db/client';
import type {
  CampusProfile,
  CommunityDocument,
  CommunityPoll,
  CommunityPollVote,
  CommunityPostWithAuthor,
} from '@/shared/db/types';
import { RoleBadge } from '../components/RoleBadge';

function isPowerRole(role?: CampusProfile['role'] | null): boolean {
  return role === 'super_admin' || role === 'faculty' || role === 'lead' || role === 'team';
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function getErrorMessage(err: unknown, fallback: string): string {
  if (err instanceof Error && err.message) return err.message;
  if (err && typeof err === 'object' && 'message' in err) {
    return String((err as { message: unknown }).message);
  }
  return fallback;
}

export default function CommunityPage() {
  const [me, setMe] = useState<CampusProfile | null>(null);
  const [posts, setPosts] = useState<CommunityPostWithAuthor[]>([]);
  const [votesByPoll, setVotesByPoll] = useState<Record<string, CommunityPollVote[]>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Composer state
  const imgRef = useRef<HTMLInputElement | null>(null);
  const docRef = useRef<HTMLInputElement | null>(null);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [isPinned, setIsPinned] = useState(false);
  const [images, setImages] = useState<File[]>([]);
  const [docs, setDocs] = useState<File[]>([]);
  const [enablePoll, setEnablePoll] = useState(false);
  const [pollQuestion, setPollQuestion] = useState('');
  const [pollOptions, setPollOptions] = useState<string[]>(['', '']);
  const [submitting, setSubmitting] = useState(false);
  const [votingPollId, setVotingPollId] = useState<string | null>(null);

  const canPost = useMemo(
    () => Boolean(me && me.verification_status === 'verified' && isPowerRole(me.role)),
    [me]
  );

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const supabase = createBrowserSupabaseClient();
      const { data: sessionData } = await supabase.auth.getSession();
      const uid = sessionData.session?.user?.id ?? null;

      if (uid) {
        const { data: myProfile } = await supabase
          .from('campus_profiles')
          .select('*')
          .eq('id', uid)
          .maybeSingle();
        setMe((myProfile as CampusProfile | null) ?? null);
      } else {
        setMe(null);
      }

      const [postsRes, pollsRes, votesRes] = await Promise.all([
        supabase
          .from('community_posts')
          .select('*, author:campus_profiles!community_posts_author_id_fkey(*)')
          .order('is_pinned', { ascending: false })
          .order('created_at', { ascending: false })
          .limit(50),
        supabase.from('community_polls').select('*'),
        supabase.from('community_poll_votes').select('*'),
      ]);

      if (postsRes.error) throw postsRes.error;

      const pollsByPost: Record<string, CommunityPoll[]> = {};
      for (const poll of (pollsRes.data ?? []) as CommunityPoll[]) {
        if (!pollsByPost[poll.post_id]) pollsByPost[poll.post_id] = [];
        pollsByPost[poll.post_id].push(poll);
      }

      const groupedVotes: Record<string, CommunityPollVote[]> = {};
      for (const v of (votesRes.data ?? []) as CommunityPollVote[]) {
        if (!groupedVotes[v.poll_id]) groupedVotes[v.poll_id] = [];
        groupedVotes[v.poll_id].push(v);
      }

      const merged = ((postsRes.data ?? []) as CommunityPostWithAuthor[]).map((p) => ({
        ...p,
        polls: pollsByPost[p.id] ?? [],
      }));

      setPosts(merged);
      setVotesByPoll(groupedVotes);
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to load community feed.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const handleImagePick = (e: ChangeEvent<HTMLInputElement>) => {
    const picked = Array.from(e.target.files ?? []).filter((f) => f.type.startsWith('image/'));
    if (picked.length) setImages((prev) => [...prev, ...picked].slice(0, 4));
    if (imgRef.current) imgRef.current.value = '';
  };

  const handleDocPick = (e: ChangeEvent<HTMLInputElement>) => {
    const picked = Array.from(e.target.files ?? []);
    if (picked.length) setDocs((prev) => [...prev, ...picked].slice(0, 4));
    if (docRef.current) docRef.current.value = '';
  };

  const handlePublish = async (e: FormEvent) => {
    e.preventDefault();
    if (!me || !canPost || submitting) return;
    if (!title.trim() || !body.trim()) return;

    setSubmitting(true);
    setError(null);
    try {
      const supabase = createBrowserSupabaseClient();
      const mediaUrls: string[] = [];
      const documentUrls: CommunityDocument[] = [];

      for (const file of images) {
        const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
        const path = `${me.id}/img-${Date.now()}-${safeName}`;
        const { error: upErr } = await supabase.storage
          .from('community-docs')
          .upload(path, file, { upsert: false });
        if (upErr) throw upErr;
        const { data: pub } = supabase.storage.from('community-docs').getPublicUrl(path);
        mediaUrls.push(pub.publicUrl);
      }

      for (const file of docs) {
        const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
        const path = `${me.id}/doc-${Date.now()}-${safeName}`;
        const { error: upErr } = await supabase.storage
          .from('community-docs')
          .upload(path, file, { upsert: false });
        if (upErr) throw upErr;
        const { data: pub } = supabase.storage.from('community-docs').getPublicUrl(path);
        documentUrls.push({
          name: file.name,
          url: pub.publicUrl,
          size: file.size,
          mime: file.type || 'application/octet-stream',
        });
      }

      const { data: insertedPost, error: postErr } = await supabase
        .from('community_posts')
        .insert({
          author_id: me.id,
          title: title.trim(),
          body: body.trim(),
          media_urls: mediaUrls,
          document_urls: documentUrls,
          is_pinned: isPinned,
        })
        .select('*, author:campus_profiles!community_posts_author_id_fkey(*)')
        .single();

      if (postErr) throw postErr;

      // ============================================================
      // Fire-and-forget email broadcast to all verified users.
      // Post is already persisted — email failure must NOT roll it back.
      // ============================================================
      void fetch('/api/notifications/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kind: 'community_post',
          subject: `[SIME Community] ${title.trim()}`,
          message: `${me.full_name} posted in Community:\n\n${body.trim()}`,
          linkPath: `/community#${insertedPost.id}`,
          authorId: me.id,
          refId: insertedPost.id,
          senderId: me.id,
        }),
      }).catch((err) => {
        console.warn('[community] notification trigger failed:', err);
      });

      const cleanOptions = pollOptions
        .map((o) => o.trim())
        .filter(Boolean)
        .map((label, idx) => ({ id: `opt_${idx + 1}`, label }));

      if (enablePoll && pollQuestion.trim() && cleanOptions.length >= 2) {
        const { error: pollErr } = await supabase.from('community_polls').insert({
          post_id: insertedPost.id,
          question: pollQuestion.trim(),
          options: cleanOptions,
        });
        if (pollErr) throw pollErr;
      }

      setTitle('');
      setBody('');
      setIsPinned(false);
      setImages([]);
      setDocs([]);
      setEnablePoll(false);
      setPollQuestion('');
      setPollOptions(['', '']);
      await loadAll();
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to publish community update.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleVote = async (pollId: string, optionId: string) => {
    if (!me || votingPollId) return;
    setVotingPollId(pollId);
    setError(null);
    try {
      const supabase = createBrowserSupabaseClient();
      const { error: voteErr } = await supabase.from('community_poll_votes').insert({
        poll_id: pollId,
        user_id: me.id,
        option_id: optionId,
      });
      if (voteErr) throw voteErr;
      setVotesByPoll((prev) => ({
        ...prev,
        [pollId]: [
          ...(prev[pollId] ?? []),
          { poll_id: pollId, user_id: me.id, option_id: optionId, created_at: new Date().toISOString() },
        ],
      }));
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to submit vote.'));
    } finally {
      setVotingPollId(null);
    }
  };

  const handleDelete = async (postId: string) => {
    if (!me || !canPost) return;
    try {
      const supabase = createBrowserSupabaseClient();
      const { error: delErr } = await supabase.from('community_posts').delete().eq('id', postId);
      if (delErr) throw delErr;
      setPosts((prev) => prev.filter((p) => p.id !== postId));
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to delete community post.'));
    }
  };

  return (
    <div className="space-y-5">
      <header className="space-y-1">
        <div className="flex items-center gap-2 text-blue-700 dark:text-blue-400 text-xs font-semibold uppercase tracking-wide">
          <Megaphone className="w-4 h-4" />
          <span>Official Channel</span>
        </div>
        <h1 className="font-display text-2xl sm:text-[26px] font-bold tracking-tight">
          Community Feed
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Verified notices, documents, and polls from Faculty, Leads, and Team members.
        </p>
      </header>

      {canPost && (
        <section className="bg-white dark:bg-[#141922] rounded-2xl border border-slate-200/80 dark:border-slate-800/80 p-4 sm:p-5">
          <form onSubmit={handlePublish} className="space-y-3.5">
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Announcement title..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm font-semibold focus:outline-none"
            />
            <textarea
              required
              rows={3}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Write official details, instructions, or links..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm resize-none focus:outline-none"
            />

            {(images.length > 0 || docs.length > 0) && (
              <div className="flex flex-wrap gap-2">
                {images.map((f, i) => (
                  <span key={`${f.name}-${i}`} className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-blue-50 dark:bg-blue-950/50 text-xs">
                    <ImagePlus className="w-3.5 h-3.5" />
                    <span className="max-w-[140px] truncate">{f.name}</span>
                    <button type="button" onClick={() => setImages((prev) => prev.filter((_, idx) => idx !== i))}>
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
                {docs.map((f, i) => (
                  <span key={`${f.name}-${i}`} className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 text-xs">
                    <FileText className="w-3.5 h-3.5" />
                    <span className="max-w-[140px] truncate">{f.name}</span>
                    <button type="button" onClick={() => setDocs((prev) => prev.filter((_, idx) => idx !== i))}>
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}

            {enablePoll && (
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 space-y-2.5">
                <input
                  type="text"
                  value={pollQuestion}
                  onChange={(e) => setPollQuestion(e.target.value)}
                  placeholder="Poll question..."
                  className="w-full px-3 py-1.5 rounded-lg bg-white dark:bg-[#141922] border border-slate-200 dark:border-slate-700 text-xs"
                />
                {pollOptions.map((opt, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <input
                      type="text"
                      value={opt}
                      onChange={(e) =>
                        setPollOptions((prev) => prev.map((v, i) => (i === idx ? e.target.value : v)))
                      }
                      placeholder={`Option ${idx + 1}`}
                      className="flex-1 px-3 py-1.5 rounded-lg bg-white dark:bg-[#141922] border border-slate-200 dark:border-slate-700 text-xs"
                    />
                    {pollOptions.length > 2 && (
                      <button
                        type="button"
                        onClick={() => setPollOptions((prev) => prev.filter((_, i) => i !== idx))}
                        className="p-1 text-slate-400 hover:text-rose-500"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                ))}
                {pollOptions.length < 5 && (
                  <button
                    type="button"
                    onClick={() => setPollOptions((prev) => [...prev, ''])}
                    className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 dark:text-blue-400"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add option</span>
                  </button>
                )}
              </div>
            )}

            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <input ref={imgRef} type="file" accept="image/*" multiple onChange={handleImagePick} className="hidden" />
                <input
                  ref={docRef}
                  type="file"
                  accept=".pdf,.doc,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                  multiple
                  onChange={handleDocPick}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => imgRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <ImagePlus className="w-4 h-4" />
                  <span>Image</span>
                </button>
                <button
                  type="button"
                  onClick={() => docRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <FileText className="w-4 h-4" />
                  <span>Document</span>
                </button>
                <button
                  type="button"
                  onClick={() => setEnablePoll((p) => !p)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium ${
                    enablePoll
                      ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  <BarChart3 className="w-4 h-4" />
                  <span>Poll</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsPinned((p) => !p)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium ${
                    isPinned
                      ? 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  <Pin className="w-4 h-4" />
                  <span>Pin</span>
                </button>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white text-sm font-medium"
              >
                {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                <span>Publish</span>
              </button>
            </div>
          </form>
        </section>
      )}

      {error && (
        <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-xs text-rose-700 dark:text-rose-300">
          {error}
        </div>
      )}

      {loading ? (
        <div className="space-y-4">
          {[0, 1].map((i) => (
            <div key={i} className="bg-white dark:bg-[#141922] rounded-2xl border border-slate-200/80 dark:border-slate-800/80 h-44 animate-pulse" />
          ))}
        </div>
      ) : posts.length === 0 ? (
        <div className="bg-white dark:bg-[#141922] rounded-2xl border border-slate-200/80 dark:border-slate-800/80 py-14 text-center space-y-2">
          <Megaphone className="w-8 h-8 mx-auto text-slate-300 dark:text-slate-600" />
          <p className="font-display font-bold text-base">No community announcements yet</p>
          <p className="text-sm text-slate-500">Official notices, documents, and polls will appear here.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {posts.map((post) => {
            const canDelete = Boolean(me && (me.role === 'super_admin' || me.id === post.author_id));
            return (
              <article
                key={post.id}
                id={post.id}
                className="bg-white dark:bg-[#141922] rounded-2xl border border-slate-200/80 dark:border-slate-800/80 p-5 space-y-3.5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    {post.is_pinned && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-600 dark:text-amber-400">
                        <Pin className="w-3 h-3" />
                        <span>Pinned Announcement</span>
                      </span>
                    )}
                    <h2 className="font-display text-lg font-bold tracking-tight">{post.title}</h2>
                    <div className="flex items-center gap-1.5 text-xs text-slate-500">
                      <span className="font-medium text-slate-700 dark:text-slate-300">
                        {post.author?.full_name ?? 'SAREC Official'}
                      </span>
                      <RoleBadge role={post.author?.role} />
                      <span>· {new Date(post.created_at).toLocaleDateString()}</span>
                    </div>
                  </div>
                  {canDelete && (
                    <button
                      type="button"
                      onClick={() => void handleDelete(post.id)}
                      className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30"
                      aria-label="Delete announcement"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>

                <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-200 whitespace-pre-wrap">
                  {post.body}
                </p>

                {post.media_urls?.length > 0 && (
                  <div className={`grid gap-2 ${post.media_urls.length === 1 ? 'grid-cols-1' : 'grid-cols-2'}`}>
                    {post.media_urls.map((url) => (
                      <img key={url} src={url} alt="" className="w-full rounded-xl object-cover max-h-96 bg-slate-100 dark:bg-slate-800" />
                    ))}
                  </div>
                )}

                {post.document_urls?.length > 0 && (
                  <div className="space-y-2">
                    {post.document_urls.map((doc) => (
                      <a
                        key={doc.url}
                        href={doc.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:border-blue-500 transition-colors"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <FileText className="w-4 h-4 text-blue-600 shrink-0" />
                          <div className="min-w-0">
                            <p className="text-xs font-semibold truncate">{doc.name}</p>
                            <p className="text-[11px] text-slate-500">{formatFileSize(doc.size)}</p>
                          </div>
                        </div>
                        <Download className="w-4 h-4 text-slate-400 shrink-0" />
                      </a>
                    ))}
                  </div>
                )}

                {post.polls?.map((poll) => {
                  const pollVotes = votesByPoll[poll.id] ?? [];
                  const totalVotes = pollVotes.length;
                  const myVote = pollVotes.find((v) => v.user_id === me?.id);

                  return (
                    <div key={poll.id} className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 space-y-2.5">
                      <p className="text-sm font-semibold">{poll.question}</p>
                      <div className="space-y-2">
                        {poll.options.map((opt) => {
                          const count = pollVotes.filter((v) => v.option_id === opt.id).length;
                          const pct = totalVotes ? Math.round((count / totalVotes) * 100) : 0;
                          const picked = myVote?.option_id === opt.id;

                          return (
                            <button
                              key={opt.id}
                              type="button"
                              disabled={Boolean(myVote) || votingPollId === poll.id}
                              onClick={() => void handleVote(poll.id, opt.id)}
                              className={`relative w-full text-left px-3 py-2 rounded-lg border text-xs overflow-hidden transition-colors ${
                                picked
                                  ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-950/40 font-semibold'
                                  : 'border-slate-200 dark:border-slate-700 hover:border-blue-400'
                              }`}
                            >
                              {myVote && (
                                <span
                                  className="absolute inset-y-0 left-0 bg-blue-500/15 dark:bg-blue-400/20"
                                  style={{ width: `${pct}%` }}
                                />
                              )}
                              <span className="relative flex items-center justify-between gap-2">
                                <span>{opt.label}</span>
                                {myVote && <span className="font-mono text-[11px]">{pct}% ({count})</span>}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                      <p className="text-[11px] text-slate-500">{totalVotes} vote{totalVotes === 1 ? '' : 's'}</p>
                    </div>
                  );
                })}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}