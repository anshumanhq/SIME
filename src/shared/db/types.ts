export type Branch = 'CSE' | 'ECE' | 'ME' | 'CE' | 'EE';

export type YearOfStudy = 1 | 2 | 3 | 4;

export type PostType = 'update' | 'project' | 'doubt' | 'notice' | 'resource';

export type UserRole = 'super_admin' | 'faculty' | 'lead' | 'team' | 'student';

export type VerificationStatus = 'pending' | 'verified' | 'rejected' | 'suspended';

export interface CampusProfile {
  id: string;
  username: string;
  full_name: string;
  avatar_url: string | null;
  bio: string;
  branch: Branch | string;
  year_of_study: YearOfStudy | number | null;
  skills: string[];
  github_url: string | null;
  linkedin_url: string | null;
  is_verified: boolean;
  role: UserRole;
  verification_status: VerificationStatus;
  roll_number: string | null;
  verified_by: string | null;
  verified_at: string | null;
  created_at: string;
}

export interface Post {
  id: string;
  author_id: string;
  post_type: PostType;
  content: string;
  media_urls: string[];
  tags: string[];
  likes_count: number;
  comments_count: number;
  created_at: string;
}

export interface PostWithAuthor extends Post {
  author: CampusProfile;
}

export interface PostLike {
  post_id: string;
  user_id: string;
  created_at: string;
}

export interface PostComment {
  id: string;
  post_id: string;
  author_id: string;
  body: string;
  created_at: string;
}

export interface PostCommentWithAuthor extends PostComment {
  author: CampusProfile;
}

export interface Follow {
  follower_id: string;
  following_id: string;
  created_at: string;
}

/* ============================================================
 * Phase 3 — Community Feed
 * ============================================================ */

export interface CommunityDocument {
  name: string;
  url: string;
  size: number;
  mime: string;
}

export interface CommunityPollOption {
  id: string;
  label: string;
}

export interface CommunityPoll {
  id: string;
  post_id: string;
  question: string;
  options: CommunityPollOption[];
  closes_at: string | null;
}

export interface CommunityPollVote {
  poll_id: string;
  user_id: string;
  option_id: string;
  created_at: string;
}

export interface CommunityPostWithAuthor {
  id: string;
  author_id: string;
  title: string;
  body: string;
  media_urls: string[];
  document_urls: CommunityDocument[];
  is_pinned: boolean;
  created_at: string;
  author?: CampusProfile | null;
  polls?: CommunityPoll[];
}

export interface Database {
  public: {
    Tables: {
      campus_profiles: {
        Row: CampusProfile;
        Insert: Partial<CampusProfile> & Pick<CampusProfile, 'id' | 'username' | 'full_name'>;
        Update: Partial<Omit<CampusProfile, 'id' | 'created_at'>>;
      };
      posts: {
        Row: Post;
        Insert: Omit<Post, 'id' | 'likes_count' | 'comments_count' | 'created_at'> & {
          id?: string;
          likes_count?: number;
          comments_count?: number;
          created_at?: string;
        };
        Update: Partial<Omit<Post, 'id' | 'author_id' | 'created_at'>>;
      };
      post_likes: {
        Row: PostLike;
        Insert: Omit<PostLike, 'created_at'> & { created_at?: string };
        Update: Partial<PostLike>;
      };
      post_comments: {
        Row: PostComment;
        Insert: Omit<PostComment, 'id' | 'created_at'> & { id?: string; created_at?: string };
        Update: Partial<Pick<PostComment, 'body'>>;
      };
      follows: {
        Row: Follow;
        Insert: Omit<Follow, 'created_at'> & { created_at?: string };
        Update: Partial<Follow>;
      };
    };
  };
}

export const BRANCH_OPTIONS: readonly Branch[] = ['CSE', 'ECE', 'ME', 'CE', 'EE'] as const;

export const YEAR_OPTIONS: readonly YearOfStudy[] = [1, 2, 3, 4] as const;

export const POST_TYPE_OPTIONS: readonly PostType[] = [
  'update',
  'project',
  'doubt',
  'notice',
  'resource',
] as const;