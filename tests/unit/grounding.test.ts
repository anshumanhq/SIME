import assert from 'node:assert/strict';
import { validateDocGrounding } from '../../src/doc-engine/grounding';

const REF = {
  allowed_venues: ['Seminar Hall B', 'CS Lab 1', 'Auditorium'],
  max_budget_inr: 15000,
  allowed_signatories: ['Dr. R. K. Mishra', 'Aarav Verma'],
  min_lead_days: 7,
  reference_date: new Date('2026-12-01T00:00:00.000Z'),
};

function runTests(): void {
  // 1. Valid payload passes
  const r1 = validateDocGrounding(
    { event_date: '2026-12-20', venue: 'Seminar Hall B', budget_estimated: 5000, signatory: 'Dr. R. K. Mishra' },
    REF
  );
  assert.equal(r1.valid, true);
  assert.equal(r1.flags.length, 0);

  // 2. Invalid date string
  const r2 = validateDocGrounding({ event_date: 'not-a-date' }, REF);
  assert.equal(r2.valid, false);
  assert.equal(r2.flags[0]?.code, 'INVALID_DATE');

  // 3. Lead time violation (< 7 days)
  const r3 = validateDocGrounding({ event_date: '2026-12-03' }, REF);
  assert.equal(r3.valid, false);
  assert.equal(r3.flags[0]?.code, 'LEAD_TIME_VIOLATION');

  // 4. Unknown venue
  const r4 = validateDocGrounding({ venue: 'Unknown Rooftop' }, REF);
  assert.equal(r4.valid, false);
  assert.equal(r4.flags[0]?.code, 'UNKNOWN_VENUE');

  // 5. Case-insensitive venue match passes
  const r5 = validateDocGrounding({ venue: 'cs lab 1' }, REF);
  assert.equal(r5.valid, true);

  // 6. Budget exceeded
  const r6 = validateDocGrounding({ budget_estimated: 25000 }, REF);
  assert.equal(r6.valid, false);
  assert.equal(r6.flags[0]?.code, 'BUDGET_EXCEEDED');

  // 7. Negative budget fails
  const r7 = validateDocGrounding({ budget_estimated: -100 }, REF);
  assert.equal(r7.valid, false);
  assert.equal(r7.flags[0]?.code, 'BUDGET_EXCEEDED');

  // 8. Zero budget passes
  const r8 = validateDocGrounding({ budget_estimated: 0 }, REF);
  assert.equal(r8.valid, true);

  // 9. Unauthorized signatory
  const r9 = validateDocGrounding({ signatory: 'Random Person' }, REF);
  assert.equal(r9.valid, false);
  assert.equal(r9.flags[0]?.code, 'INVALID_SIGNATORY');

  // 10. Multiple simultaneous errors reported
  const r10 = validateDocGrounding(
    { event_date: '2026-12-02', venue: 'Invalid Hall', budget_estimated: 99999, signatory: 'Nobody' },
    REF
  );
  assert.equal(r10.valid, false);
  assert.equal(r10.flags.length, 4);

  console.log('Grounding unit tests passed: 10/10');
}

runTests();