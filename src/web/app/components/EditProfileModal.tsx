'use client';

import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { X, Camera, Loader2 } from 'lucide-react';
import { createBrowserSupabaseClient } from '@/shared/db/client';
import { BRANCH_OPTIONS, YEAR_OPTIONS, type CampusProfile } from '@/shared/db/types';
import { slugifyUsername } from '@/shared/lib/format';

interface EditProfileModalProps {
  profile: CampusProfile;
  onClose: () => void;
  onSaved: (updated: CampusProfile) => void;
}

export function EditProfileModal({ profile, onClose, onSaved }: EditProfileModalProps) {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [fullName, setFullName] = useState(profile.full_name);
  const [username, setUsername] = useState(profile.username);
  const [bio, setBio] = useState(profile.bio);
  const [branch, setBranch] = useState(profile.branch || 'CSE');
  const [year, setYear] = useState<string>(profile.year_of_study ? String(profile.year_of_study) : '1');
  const [skillsText, setSkillsText] = useState(profile.skills.join(', '));
  const [githubUrl, setGithubUrl] = useState(profile.github_url ?? '');
  const [linkedinUrl, setLinkedinUrl] = useState(profile.linkedin_url ?? '');
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(profile.avatar_url);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleAvatar = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAvatarFile(file);
    setAvatarPreview(URL.createObjectURL(file));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    setError(null);

    try {
      const supabase = createBrowserSupabaseClient();
      let avatarUrl = profile.avatar_url;

      if (avatarFile) {
        const safeName = avatarFile.name.replace(/[^a-zA-Z0-9._-]/g, '_');
        const path = `${profile.id}/${Date.now()}-${safeName}`;
        const { error: uploadErr } = await supabase.storage
          .from('avatars')
          .upload(path, avatarFile, { upsert: true });
        if (uploadErr) throw uploadErr;
        const { data: pub } = supabase.storage.from('avatars').getPublicUrl(path);
        avatarUrl = pub.publicUrl;
      }

      const skills = Array.from(
        new Set(
          skillsText
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean)
            .slice(0, 12)
        )
      );

      const { data, error: updateErr } = await supabase
        .from('campus_profiles')
        .update({
          full_name: fullName.trim(),
          username: slugifyUsername(username) || profile.username,
          bio: bio.trim(),
          branch,
          year_of_study: year ? Number(year) : null,
          skills,
          github_url: githubUrl.trim() || null,
          linkedin_url: linkedinUrl.trim() || null,
          avatar_url: avatarUrl,
        })
        .eq('id', profile.id)
        .select('*')
        .single();

      if (updateErr) throw updateErr;
      onSaved(data as CampusProfile);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      onClick={onClose}
      className="fixed inset-0 z-50 bg-slate-950/55 backdrop-blur-[2px] flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg max-h-[90vh] bg-white dark:bg-[#141922] rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col overflow-hidden"
      >
        <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <h2 className="font-display text-lg font-bold">Edit profile</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto px-6 py-5 space-y-4">
          <div className="flex items-center gap-4">
            <div className="relative">
              {avatarPreview ? (
                <img src={avatarPreview} alt={fullName} className="h-12 w-12 rounded-full object-cover" />
              ) : (
                <span className="h-12 w-12 rounded-full bg-blue-100 text-blue-800 font-bold flex items-center justify-center">
                  {fullName.slice(0, 1).toUpperCase()}
                </span>
              )}
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="absolute -bottom-1 -right-1 h-7 w-7 rounded-full bg-blue-700 text-white flex items-center justify-center"
              >
                <Camera className="w-3.5 h-3.5" />
              </button>
            </div>
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline"
            >
              Upload avatar
            </button>
            <input ref={fileRef} type="file" accept="image/*" onChange={handleAvatar} className="hidden" />
          </div>

          {error && (
            <p className="text-xs text-rose-700 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 px-3 py-2 rounded-lg">
              {error}
            </p>
          )}

          <div className="grid sm:grid-cols-2 gap-4">
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
              Full name
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="mt-1.5 w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100"
              />
            </label>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
              Username
              <input
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="mt-1.5 w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100"
              />
            </label>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
              Branch
              <select
                value={branch}
                onChange={(e) => setBranch(e.target.value)}
                className="mt-1.5 w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100"
              >
                {BRANCH_OPTIONS.map((b) => (
                  <option key={b} value={b}>{b}</option>
                ))}
              </select>
            </label>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
              Year of study
              <select
                value={year}
                onChange={(e) => setYear(e.target.value)}
                className="mt-1.5 w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100"
              >
                {YEAR_OPTIONS.map((y) => (
                  <option key={y} value={String(y)}>Year {y}</option>
                ))}
              </select>
            </label>
          </div>

          <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
            Bio
            <textarea
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              className="mt-1.5 w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100 resize-none"
            />
          </label>

          <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
            Skills (comma-separated)
            <input
              type="text"
              value={skillsText}
              onChange={(e) => setSkillsText(e.target.value)}
              className="mt-1.5 w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100"
            />
          </label>

          <div className="grid sm:grid-cols-2 gap-4">
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
              GitHub URL
              <input
                type="url"
                value={githubUrl}
                onChange={(e) => setGithubUrl(e.target.value)}
                className="mt-1.5 w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100"
              />
            </label>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
              LinkedIn URL
              <input
                type="url"
                value={linkedinUrl}
                onChange={(e) => setLinkedinUrl(e.target.value)}
                className="mt-1.5 w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100"
              />
            </label>
          </div>

          <div className="pt-3 flex justify-end gap-2.5 border-t border-slate-100 dark:border-slate-800">
            <button type="button" onClick={onClose} className="px-4 py-2 rounded-lg text-sm font-medium hover:bg-slate-100 dark:hover:bg-slate-800">
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-5 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-medium"
            >
              {saving && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>Save changes</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
