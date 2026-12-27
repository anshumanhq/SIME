'use client';

import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { ImagePlus, X, Send, Loader2 } from 'lucide-react';
import { createBrowserSupabaseClient } from '@/shared/db/client';
import { POST_TYPE_OPTIONS, type CampusProfile, type PostType, type PostWithAuthor } from '@/shared/db/types';

const LABELS: Record<PostType, string> = {
  update: 'Update',
  project: 'Project',
  doubt: 'Doubt',
  notice: 'Notice',
  resource: 'Resource',
};

function getErrorMessage(err: unknown, fallback: string): string {
  if (err instanceof Error && err.message) return err.message;
  if (err && typeof err === 'object' && 'message' in err) {
    return String((err as { message: unknown }).message);
  }
  return fallback;
}

interface PostComposerProps {
  currentUser: CampusProfile | null;
  onUserResolved?: (profile: CampusProfile | null) => void;
  onPostCreated?: (post: PostWithAuthor) => void;
}

export function PostComposer({
  currentUser,
  onUserResolved,
  onPostCreated,
}: PostComposerProps) {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [resolvedUser, setResolvedUser] = useState<CampusProfile | null>(currentUser);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [postType, setPostType] = useState<PostType>('update');
  const [content, setContent] = useState('');
  const [tagInput, setTagInput] = useState('');
  const [files, setFiles] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onUserResolvedRef = useRef(onUserResolved);
  useEffect(() => {
    onUserResolvedRef.current = onUserResolved;
  }, [onUserResolved]);

  useEffect(() => {
    if (currentUser) {
      setResolvedUser(currentUser);
    }
  }, [currentUser]);

  useEffect(() => {
    const supabase = createBrowserSupabaseClient();
    let active = true;

    async function resolveSessionUser(uid: string | null) {
      if (!uid) {
        if (active) {
          setResolvedUser(null);
          setCheckingAuth(false);
          onUserResolvedRef.current?.(null);
        }
        return;
      }

      const { data } = await supabase
        .from('campus_profiles')
        .select('*')
        .eq('id', uid)
        .maybeSingle();

      if (!active) return;
      const profile = (data as CampusProfile | null) ?? null;
      setResolvedUser(profile);
      setCheckingAuth(false);
      onUserResolvedRef.current?.(profile);
    }

    supabase.auth.getSession().then(({ data }) => {
      void resolveSessionUser(data.session?.user?.id ?? null);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'INITIAL_SESSION' || event === 'TOKEN_REFRESHED') return;
      void resolveSessionUser(session?.user?.id ?? null);
    });

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  async function ensureAuthenticatedUser(): Promise<CampusProfile | null> {
    const supabase = createBrowserSupabaseClient();
    const { data } = await supabase.auth.getSession();
    const sessionUser = data.session?.user;
    if (!sessionUser) {
      router.push('/auth');
      return null;
    }

    if (resolvedUser?.id === sessionUser.id) return resolvedUser;

    const { data: profileRow } = await supabase
      .from('campus_profiles')
      .select('*')
      .eq('id', sessionUser.id)
      .maybeSingle();

    const profile = (profileRow as CampusProfile | null) ?? null;
    setResolvedUser(profile);
    onUserResolvedRef.current?.(profile);
    return profile;
  }

  const handleFiles = (e: ChangeEvent<HTMLInputElement>) => {
    const picked = Array.from(e.target.files ?? []).filter((f) => f.type.startsWith('image/'));
    if (!picked.length) return;
    const merged = [...files, ...picked].slice(0, 4);
    previews.forEach((u) => URL.revokeObjectURL(u));
    setFiles(merged);
    setPreviews(merged.map((f) => URL.createObjectURL(f)));
    if (fileRef.current) fileRef.current.value = '';
  };

  const removeFile = (idx: number) => {
    URL.revokeObjectURL(previews[idx]);
    setFiles((prev) => prev.filter((_, i) => i !== idx));
    setPreviews((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const activeUser = await ensureAuthenticatedUser();
    if (!activeUser) return;

    const trimmed = content.trim();
    if (!trimmed || submitting) return;

    setSubmitting(true);
    setError(null);

    try {
      const supabase = createBrowserSupabaseClient();
      const mediaUrls: string[] = [];

      for (const file of files) {
        const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
        const path = `${activeUser.id}/${Date.now()}-${safeName}`;
        const { error: uploadErr } = await supabase.storage
          .from('post-media')
          .upload(path, file, { upsert: false });
        if (uploadErr) throw uploadErr;
        const { data: pub } = supabase.storage.from('post-media').getPublicUrl(path);
        mediaUrls.push(pub.publicUrl);
      }

      const tags = Array.from(
        new Set(
          tagInput
            .split(/[,\s]+/)
            .map((t) => t.replace(/^#/, '').toLowerCase().trim())
            .filter(Boolean)
            .slice(0, 6)
        )
      );

      const { data, error: insertErr } = await supabase
        .from('posts')
        .insert({
          author_id: activeUser.id,
          post_type: postType,
          content: trimmed,
          media_urls: mediaUrls,
          tags,
        })
        .select('*, author:campus_profiles!posts_author_id_fkey(*)')
        .single();

      if (insertErr) throw insertErr;

      // ============================================================
      // Fire-and-forget email to followers of activeUser.
      // Post is already persisted — email failure must NOT roll it back.
      // ============================================================
      const newPostId = (data as { id?: string } | null)?.id;
      if (newPostId) {
        void fetch('/api/notifications/send', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            kind: 'follower_post',
            subject: `[SIME] ${activeUser.full_name} shared a new ${postType}`,
            message: trimmed,
            linkPath: '/feed',
            authorId: activeUser.id,
            refId: newPostId,
            senderId: activeUser.id,
          }),
        }).catch((err) => {
          console.warn('[composer] notification trigger failed:', err);
        });
      }

      previews.forEach((u) => URL.revokeObjectURL(u));
      setContent('');
      setTagInput('');
      setFiles([]);
      setPreviews([]);
      if (data && onPostCreated) onPostCreated(data as PostWithAuthor);
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to publish post.'));
    } finally {
      setSubmitting(false);
    }
  };

  const isSignedIn = Boolean(resolvedUser);

  return (
    <section
      id="composer"
      className="bg-white dark:bg-[#141922] rounded-2xl border border-slate-200/80 dark:border-slate-800/80 p-4 sm:p-5"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <textarea
          value={content}
          onChange={(e) => setContent(e.target.value)}
          onFocus={() => {
            if (!checkingAuth && !isSignedIn) {
              void ensureAuthenticatedUser();
            }
          }}
          rows={3}
          placeholder="Share an update, project, doubt, notice, or study resource..."
          className="w-full resize-none bg-transparent text-[15px] leading-relaxed text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none"
        />

        {previews.length > 0 && (
          <div className={`grid gap-2 ${previews.length === 1 ? 'grid-cols-1' : 'grid-cols-2'}`}>
            {previews.map((src, idx) => (
              <div key={src} className="relative rounded-xl overflow-hidden aspect-[4/3] bg-slate-100 dark:bg-slate-800">
                <img src={src} alt={`Attachment ${idx + 1}`} className="w-full h-full object-cover" />
                <button
                  type="button"
                  onClick={() => removeFile(idx)}
                  aria-label="Remove image"
                  className="absolute top-2 right-2 h-7 w-7 rounded-full bg-slate-900/75 text-white flex items-center justify-center"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}

        <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
          {POST_TYPE_OPTIONS.map((opt) => (
            <button
              key={opt}
              type="button"
              onClick={() => setPostType(opt)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                postType === opt
                  ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              {LABELS[opt]}
            </button>
          ))}
        </div>

        {error && (
          <p className="text-xs text-rose-700 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 px-3 py-2 rounded-lg">
            {error}
          </p>
        )}

        <div className="pt-3 border-t border-slate-100 dark:border-slate-800/80 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 flex-1 min-w-[180px]">
            <input ref={fileRef} type="file" accept="image/*" multiple onChange={handleFiles} className="hidden" />
            <button
              type="button"
              onClick={async () => {
                const activeUser = await ensureAuthenticatedUser();
                if (activeUser) fileRef.current?.click();
              }}
              className="inline-flex items-center gap-1.5 px-2.5 py-2 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
            >
              <ImagePlus className="w-4 h-4" />
              <span>Photo</span>
            </button>
            <input
              type="text"
              value={tagInput}
              onChange={(e) => setTagInput(e.target.value)}
              placeholder="Tags (e.g. robotics, aktu)"
              className="flex-1 min-w-0 bg-transparent text-xs text-slate-700 dark:text-slate-300 placeholder:text-slate-400 focus:outline-none py-2 px-1"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 disabled:opacity-50 text-white text-sm font-medium whitespace-nowrap"
          >
            {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
            <span>{checkingAuth ? 'Checking...' : isSignedIn ? 'Post' : 'Sign in to post'}</span>
          </button>
        </div>
      </form>
    </section>
  );
}