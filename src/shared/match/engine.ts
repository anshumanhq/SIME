export interface MentorCandidate {
  userId: string;
  fullName: string;
  role: string;
  skills: string[];
  interests: string[];
  embedding: number[] | null;
}

export interface MatchResult {
  mentorId: string;
  fullName: string;
  score: number;
  reasons: string[];
}

function cosineSimilarity(a: number[], b: number[]): number {
  if (a.length === 0 || a.length !== b.length) return 0;
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i++) {
    const x = a[i] ?? 0;
    const y = b[i] ?? 0;
    dot += x * y;
    normA += x * x;
    normB += y * y;
  }
  if (normA === 0 || normB === 0) return 0;
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

export function rankMentorMatches(
  mentee: {
    userId: string;
    skills: string[];
    interests: string[];
    embedding: number[] | null;
  },
  candidates: MentorCandidate[],
  limit = 5
): MatchResult[] {
  const menteeSkills = new Set(mentee.skills.map((s) => s.trim().toLowerCase()));
  const menteeInterests = new Set(mentee.interests.map((s) => s.trim().toLowerCase()));

  const scored: MatchResult[] = candidates
    .filter((c) => c.userId !== mentee.userId)
    .map((c) => {
      const reasons: string[] = [];
      let score = 0;

      const sharedSkills = c.skills.filter((s) => menteeSkills.has(s.trim().toLowerCase()));
      if (sharedSkills.length > 0) {
        score += Math.min(0.45, sharedSkills.length * 0.15);
        reasons.push(`Shared skills: ${sharedSkills.join(', ')}`);
      }

      const sharedInterests = c.interests.filter((s) => menteeInterests.has(s.trim().toLowerCase()));
      if (sharedInterests.length > 0) {
        score += Math.min(0.25, sharedInterests.length * 0.125);
        reasons.push(`Shared interests: ${sharedInterests.join(', ')}`);
      }

      if (mentee.embedding && c.embedding) {
        const sim = Math.max(0, cosineSimilarity(mentee.embedding, c.embedding));
        score += sim * 0.3;
        reasons.push(`Profile similarity: ${Math.round(sim * 100)}%`);
      }

      if (c.role === 'lead' || c.role === 'core' || c.role === 'faculty') {
        reasons.push(`Role: ${c.role}`);
      }

      return {
        mentorId: c.userId,
        fullName: c.fullName,
        score: Math.min(1, Math.round(score * 1000) / 1000),
        reasons,
      };
    });

  return scored.sort((a, b) => b.score - a.score).slice(0, limit);
}