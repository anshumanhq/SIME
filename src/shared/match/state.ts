export type MentorshipStatus =
  | 'requested'
  | 'accepted'
  | 'scheduled'
  | 'completed'
  | 'declined';

const ALLOWED_TRANSITIONS: Record<MentorshipStatus, ReadonlyArray<MentorshipStatus>> = {
  requested: ['accepted', 'declined'],
  accepted: ['scheduled', 'declined'],
  scheduled: ['completed', 'declined'],
  completed: [],
  declined: [],
};

export function canTransitionMentorship(
  current: MentorshipStatus,
  next: MentorshipStatus
): boolean {
  return ALLOWED_TRANSITIONS[current].includes(next);
}

export function assertMentorshipTransition(
  current: MentorshipStatus,
  next: MentorshipStatus
): void {
  if (!canTransitionMentorship(current, next)) {
    throw new Error(`Invalid mentorship state transition: ${current} -> ${next}`);
  }
}