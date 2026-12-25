export interface GroundingPayload {
  event_date?: string;
  venue?: string;
  budget_estimated?: number;
  signatory?: string;
}

export interface GroundingReference {
  allowed_venues: string[];
  max_budget_inr: number;
  allowed_signatories: string[];
  min_lead_days?: number;
  reference_date?: Date;
}

export interface GroundingFlag {
  field: 'event_date' | 'venue' | 'budget_estimated' | 'signatory';
  code: 'INVALID_DATE' | 'LEAD_TIME_VIOLATION' | 'UNKNOWN_VENUE' | 'BUDGET_EXCEEDED' | 'INVALID_SIGNATORY';
  message: string;
}

export interface GroundingResult {
  valid: boolean;
  flags: GroundingFlag[];
}

export function validateDocGrounding(
  payload: GroundingPayload,
  ref: GroundingReference
): GroundingResult {
  const flags: GroundingFlag[] = [];
  const now = ref.reference_date ?? new Date();

  if (payload.event_date !== undefined) {
    const parsed = new Date(payload.event_date);
    if (Number.isNaN(parsed.getTime())) {
      flags.push({
        field: 'event_date',
        code: 'INVALID_DATE',
        message: 'Event date is not a valid ISO date string.',
      });
    } else if (ref.min_lead_days !== undefined) {
      const diffDays = (parsed.getTime() - now.getTime()) / (1000 * 60 * 60 * 24);
      if (diffDays < ref.min_lead_days) {
        flags.push({
          field: 'event_date',
          code: 'LEAD_TIME_VIOLATION',
          message: `Event date must be at least ${ref.min_lead_days} days in advance.`,
        });
      }
    }
  }

  if (payload.venue !== undefined) {
    const normalizedVenue = payload.venue.trim().toLowerCase();
    const allowed = ref.allowed_venues.map((v) => v.trim().toLowerCase());
    if (!allowed.includes(normalizedVenue)) {
      flags.push({
        field: 'venue',
        code: 'UNKNOWN_VENUE',
        message: `Venue "${payload.venue}" is not in approved campus venues.`,
      });
    }
  }

  if (payload.budget_estimated !== undefined) {
    if (payload.budget_estimated < 0 || payload.budget_estimated > ref.max_budget_inr) {
      flags.push({
        field: 'budget_estimated',
        code: 'BUDGET_EXCEEDED',
        message: `Budget ${payload.budget_estimated} exceeds allowed cap of ${ref.max_budget_inr} INR.`,
      });
    }
  }

  if (payload.signatory !== undefined) {
    const normalizedSig = payload.signatory.trim().toLowerCase();
    const allowed = ref.allowed_signatories.map((s) => s.trim().toLowerCase());
    if (!allowed.includes(normalizedSig)) {
      flags.push({
        field: 'signatory',
        code: 'INVALID_SIGNATORY',
        message: `Signatory "${payload.signatory}" is not authorized for this club.`,
      });
    }
  }

  return {
    valid: flags.length === 0,
    flags,
  };
}