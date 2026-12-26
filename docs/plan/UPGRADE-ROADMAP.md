# SIME (SAREC Campus Social) — Production-Safe Upgrade Roadmap

**Repo:** `anshumanhq/SIME`  
**Live URL:** `https://sime-zeta.vercel.app`  
**Stack:** Next.js (App Router) + Supabase (Auth, Postgres, RLS, Storage, Realtime) + Vercel  
**Principle:** Additive migrations first → Backfill data → Deploy UI behind safe checks → Enforce strict RLS last. Zero breaking downtime on production.

---

## Phase 0 — Immediate Bug Fixes (Do First, Same Day)

### 0.1 Likes & Comments Count Refresh Pe `0` Dikhna
- **Root Cause:** `posts.likes_count` aur `posts.comments_count` DB triggers se update nahi ho rahe (sirf optimistic UI state update hoti hai).
- **Fix (Supabase SQL Editor):**
  ```sql
  -- 1. Likes count trigger
  CREATE OR REPLACE FUNCTION public.sync_post_likes_count()
  RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$ BEGIN IF TG_OP = 'INSERT' THEN UPDATE public.posts SET likes_count = likes_count + 1 WHERE id = NEW.post_id; ELSIF TG_OP = 'DELETE' THEN UPDATE public.posts SET likes_count = GREATEST(0, likes_count - 1) WHERE id = OLD.post_id; END IF; RETURN NULL; END; $$;

  DROP TRIGGER IF EXISTS trg_sync_post_likes_count ON public.post_likes;
  CREATE TRIGGER trg_sync_post_likes_count
  AFTER INSERT OR DELETE ON public.post_likes
  FOR EACH ROW EXECUTE FUNCTION public.sync_post_likes_count();

  -- 2. Comments count trigger
  CREATE OR REPLACE FUNCTION public.sync_post_comments_count()
  RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$ BEGIN IF TG_OP = 'INSERT' THEN UPDATE public.posts SET comments_count = comments_count + 1 WHERE id = NEW.post_id; ELSIF TG_OP = 'DELETE' THEN UPDATE public.posts SET comments_count = GREATEST(0, comments_count - 1) WHERE id = OLD.post_id; END IF; RETURN NULL; END; $$;

  DROP TRIGGER IF EXISTS trg_sync_post_comments_count ON public.post_comments;
  CREATE TRIGGER trg_sync_post_comments_count
  AFTER INSERT OR DELETE ON public.post_comments
  FOR EACH ROW EXECUTE FUNCTION public.sync_post_comments_count();

  -- 3. Existing rows backfill
  UPDATE public.posts p
  SET
    likes_count = (SELECT COUNT(*) FROM public.post_likes l WHERE l.post_id = p.id),
    comments_count = (SELECT COUNT(*) FROM public.post_comments c WHERE c.post_id = p.id);

```

### 0.2 Profile Page (`/u/[username]`) Pe `0 posts` Dikhna

* **Root Cause:** `src/web/app/u/[username]/page.tsx` mein `posts` query abhi bhi old embed `.select('*, author:campus_profiles(*)')` use kar raha hai, jo `Could not embed...` error throw karke silently fail ho raha hai (`if (!postsRes.error) setPosts(...)`).
* **Fix:** `src/web/app/u/[username]/page.tsx` mein explicit FK hint lagao:
```ts
supabase
  .from('posts')
  .select('*, author:campus_profiles!posts_author_id_fkey(*)')
  .eq('author_id', loadedProfile.id)
  .order('created_at', { ascending: false })

```


* Same FK hint `CommentDrawer.tsx` mein bhi verify karo: `author:campus_profiles!post_comments_author_id_fkey(*)`.

### 0.3 Comment Delete/Edit RLS + Post Save/Bookmark (Optional Quick Win)

* `post_comments` table pe `DELETE` policy add karo (`auth.uid() = author_id`).
* Agar "Save Post" feature chahiye, to naya `saved_posts (user_id, post_id, created_at)` table + RLS add karo.

---

## Phase 1 — College Information Page (`/college`)

**Goal:** Static, fast, manually editable college info page — DB changes ki zaroorat nahi.

### Implementation Steps

1. Create `src/web/app/college/page.tsx` with clean sections:
* Hero / Banner (SAREC Mirzapur campus photo slot)
* About College & Affiliation (AKTU Lucknow)
* Rules & Regulations
* Dress Code
* Faculty Directory (Name, Department, Designation, Email — array in file so manually edit easy rahe)
* Important Contacts & Links


2. Add **College** link in `AppShell.tsx` (Desktop top nav, Left sidebar, aur Mobile bottom nav).
3. Test locally (`npm run build`) and deploy.

---

## Phase 2 — Role-Based Access Control (RBAC) & Verification System

**Goal:** 5 roles + strict verification gate taaki koi random outsider feed access na kar sake.

### Roles & Badge Hierarchy

| Role (`app_role`) | Badge / Tick | Permissions |
| --- | --- | --- |
| `super_admin` | Crown / Admin Shield | Full analytics dashboard, assign/revoke roles, verify/remove users, moderate everything |
| `faculty` | **Golden Tick** (`#f59e0b`) | Verified access + Community Feed posting (images, polls, docs) + Notices |
| `lead` | **Blue Tick** (`#2563eb`) | Verified access + Community Feed posting (images, polls, docs) |
| `team` | **Green Tick** (`#16a34a`) | Verified access + Community Feed posting |
| `student` | No Tick (or basic verified check) | Verified access, Campus Feed post/like/comment, Community Feed **read-only** |

### 2.1 Additive Database Schema (Production Safe)

```sql
-- 1. Create enums
CREATE TYPE public.user_role AS ENUM ('super_admin', 'faculty', 'lead', 'team', 'student');
CREATE TYPE public.verification_status AS ENUM ('pending', 'verified', 'rejected', 'suspended');

-- 2. Add columns to campus_profiles (defaults safe for existing users)
ALTER TABLE public.campus_profiles
  ADD COLUMN IF NOT EXISTS role public.user_role NOT NULL DEFAULT 'student',
  ADD COLUMN IF NOT EXISTS verification_status public.verification_status NOT NULL DEFAULT 'pending',
  ADD COLUMN IF NOT EXISTS roll_number text,
  ADD COLUMN IF NOT EXISTS verified_by uuid REFERENCES public.campus_profiles(id),
  ADD COLUMN IF NOT EXISTS verified_at timestamptz;

-- 3. Make YOUR account super_admin + verified immediately (replace with your user id/email)
UPDATE public.campus_profiles
SET role = 'super_admin', verification_status = 'verified', is_verified = true
WHERE id = 'a7a91f44-f1c2-42ba-be49-cc66810f1f80';

```

### 2.2 Verification Gate (Frontend First, Then RLS)

1. **Frontend Gate (`AppShell.tsx` / `VerificationGate.tsx`):**
* Agar user signed in hai par `verification_status !== 'verified'`, to `/feed`, `/community`, `/network`, `/u/[username]` par ek clean **"Account Pending Verification"** screen dikhao (roll number / branch / ID details submit karne ka form + sign out button).
* Unauthenticated users ko `/auth` ya `/college` par redirect/show karo.


2. **Hard Security (RLS Enforcement — deploy hone ke baad enable karo):**
* Helper SQL function:
```sql
CREATE OR REPLACE FUNCTION public.is_verified_user()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$SELECT EXISTS ( SELECT 1 FROM public.campus_profiles WHERE id = auth.uid() AND verification_status = 'verified' );$$;

CREATE OR REPLACE FUNCTION public.is_power_user()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$SELECT EXISTS ( SELECT 1 FROM public.campus_profiles WHERE id = auth.uid() AND verification_status = 'verified' AND role IN ('super_admin', 'faculty', 'lead', 'team') );$$;

```


* `posts`, `post_likes`, `post_comments`, `follows` ki `SELECT`/`INSERT` policies mein `AND public.is_verified_user()` add karo.



### 2.3 Super Admin Dashboard (`/admin`)

* Access: **only `role = 'super_admin'`** (server-side API routes using `createServiceSupabaseClient()` + role check).
* Tabs:
1. **Analytics Overview:** Total users, Pending verifications, Verified by role, Posts/Comments count, Active today.
2. **Verification Queue:** Pending students/faculty list → Approve / Reject / Suspend with 1 click.
3. **Role Manager:** Assign `faculty` (Golden), `lead` (Blue), `team` (Green), `student`, or remove/ban user.


* **Reusable Component:** `RoleBadge.tsx` (render Golden / Blue / Green tick next to name in `PostCard`, `CommentDrawer`, `NetworkPage`, `StudentProfilePage`).

---

## Phase 3 — Community Feed (`/community`)

**Goal:** Dedicated official announcement channel jismein **sirf tick users (`faculty`, `lead`, `team`, `super_admin`)** post kar sakte hain; `student` sirf padh aur poll vote kar sakte hain.

### 3.1 Database Schema

```sql
CREATE TABLE public.community_posts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  author_id uuid NOT NULL REFERENCES public.campus_profiles(id) ON DELETE CASCADE,
  title text NOT NULL,
  body text NOT NULL,
  media_urls text[] NOT NULL DEFAULT '{}',
  document_urls jsonb NOT NULL DEFAULT '[]'::jsonb, -- [{ name, url, size, mime }]
  is_pinned boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.community_polls (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id uuid NOT NULL REFERENCES public.community_posts(id) ON DELETE CASCADE,
  question text NOT NULL,
  options jsonb NOT NULL, -- [{ id: "opt1", label: "Yes" }, ...]
  closes_at timestamptz
);

CREATE TABLE public.community_poll_votes (
  poll_id uuid NOT NULL REFERENCES public.community_polls(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.campus_profiles(id) ON DELETE CASCADE,
  option_id text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (poll_id, user_id)
);

ALTER TABLE public.community_posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.community_polls ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.community_poll_votes ENABLE ROW LEVEL SECURITY;

-- Verified users can read
CREATE POLICY "Verified read community posts" ON public.community_posts
  FOR SELECT TO authenticated USING (public.is_verified_user());

-- Only tick/power users can publish
CREATE POLICY "Power users insert community posts" ON public.community_posts
  FOR INSERT TO authenticated WITH CHECK (public.is_power_user() AND auth.uid() = author_id);

```

### 3.2 Storage Bucket for Documents

* Create new public bucket in Supabase Storage: **`community-docs`**
* Allowed MIME types: `application/pdf`, `image/jpeg`, `image/png`, `image/webp`, `application/vnd.openxmlformats-officedocument.wordprocessingml.document`
* Upload policy: only `public.is_power_user()`.



### 3.3 UI

* Route: `src/web/app/community/page.tsx`
* Nav link: `Community` in `AppShell.tsx`
* Composer visible **only** when `isPowerUser` is true.

---

## Phase 4 — Email Notification System (Community Broadcasts)

**Goal:** Jab bhi Community Feed pe koi naya message post ho, uska short summary + direct link sabhi verified users ko email pe jaye.

### Recommended Stack (Free-tier friendly)

* **Resend** (best DX with Next.js) ya **Brevo / Nodemailer**.
* Env vars needed:
* `RESEND_API_KEY`
* `NOTIFICATION_FROM_EMAIL` (e.g., `SIME SAREC <noreply@yourdomain.com>`)
* `SUPABASE_SERVICE_ROLE_KEY` (already used in `createServiceSupabaseClient()`)



### Safe Async Architecture

1. **Trigger:** Community post insert success hone ke baad API route `POST /api/notifications/community` call ho (server verifies caller is `power_user`).
2. **Fetch Recipients:** Service client pulls emails of all `verification_status = 'verified'` users (batch of 50–100 via BCC or Resend Batch API so rate limits hit na hon).
3. **Email Template:**
* Subject: `[SIME Community] <Post Title>`
* Body: Author name + Role badge label + first 200 chars excerpt + `"Read full post"` button (`https://sime-zeta.vercel.app/community#<post_id>`).


4. **Delivery Log Table (`notification_logs`):** Track `post_id`, `recipients_count`, `status`, `sent_at` so duplicate emails kabhi na jayein.
5. **User Opt-Out (Good Practice):** Add `email_notifications_enabled boolean DEFAULT true` on `campus_profiles`.

---

## Safe Deployment Checklist (Har Phase Ke Liye)

1. **Backup / Rollback Ready:** SQL changes additive rakho (`ADD COLUMN IF NOT EXISTS`, `CREATE TABLE IF NOT EXISTS`). Existing columns ko drop/rename mat karo.
2. **Local Build Check:** `npm run build` / `tsc --noEmit` green hona chahiye before `git push`.
3. **Verify in Prod:** Deployment ke baad ek non-admin test account + apna `super_admin` account dono se test karo.
4. **Git Hygiene:** Har phase ka alag commit (`fix: ...`, `feat(college): ...`, `feat(rbac): ...`, `feat(community): ...`, `feat(email): ...`).

