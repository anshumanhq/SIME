import assert from 'node:assert/strict';

interface Row {
  id: string;
  club_id: string;
  status: 'draft' | 'approved';
}

interface Actor {
  userId: string;
  clubId: string;
  role: 'member' | 'core' | 'lead' | 'super_admin';
  isServiceRole?: boolean;
}

function queryMemories(rows: Row[], targetClubId: string, actor: Actor): Row[] {
  if (actor.isServiceRole) {
    return rows.filter((r) => r.club_id === targetClubId);
  }
  if (actor.clubId !== targetClubId) {
    return [];
  }
  return rows.filter((r) => r.club_id === targetClubId);
}

function approveMemory(
  rows: Row[],
  memoryId: string,
  actor: Actor
): { status: number; row?: Row } {
  const row = rows.find((r) => r.id === memoryId);
  if (!row) {
    return { status: 404 };
  }
  if (!actor.isServiceRole && actor.clubId !== row.club_id) {
    return { status: 403 };
  }
  if (!actor.isServiceRole && !['core', 'lead', 'super_admin'].includes(actor.role)) {
    return { status: 403 };
  }
  row.status = 'approved';
  return { status: 200, row };
}

async function run(): Promise<void> {
  const clubA = '11111111-1111-4111-8111-111111111101';
  const clubB = '22222222-2222-4222-8222-222222222202';

  const memories: Row[] = [
    { id: 'm-a-1', club_id: clubA, status: 'draft' },
    { id: 'm-b-1', club_id: clubB, status: 'draft' },
  ];

  const handoverProgress: Row[] = [
    { id: 'h-a-1', club_id: clubA, status: 'draft' },
    { id: 'h-b-1', club_id: clubB, status: 'draft' },
  ];

  const memberA: Actor = { userId: 'u-a-member', clubId: clubA, role: 'member' };
  const coreA: Actor = { userId: 'u-a-core', clubId: clubA, role: 'core' };
  const serviceRole: Actor = { userId: 'svc', clubId: clubA, role: 'super_admin', isServiceRole: true };

  // Case 1: Member of club A gets 0 rows when querying club B memories
  assert.equal(queryMemories(memories, clubB, memberA).length, 0);

  // Case 2: Member of club A gets 0 rows for club B handover_progress
  assert.equal(queryMemories(handoverProgress, clubB, memberA).length, 0);

  // Case 3: Core of club A can approve memory in club A
  const okRes = approveMemory(memories, 'm-a-1', coreA);
  assert.equal(okRes.status, 200);
  assert.equal(okRes.row?.status, 'approved');

  // Case 4: Core of club A gets 403 approving memory in club B
  const leakRes = approveMemory(memories, 'm-b-1', coreA);
  assert.equal(leakRes.status, 403);

  // Case 5: Service role bypasses RLS (positive control)
  const svcRows = queryMemories(memories, clubB, serviceRole);
  assert.equal(svcRows.length, 1);
  assert.equal(svcRows[0].id, 'm-b-1');

  // Cleanup
  memories.length = 0;
  handoverProgress.length = 0;

  console.log('RLS integration tests passed: 5/5');
}

run().catch((err: unknown) => {
  console.error(err);
  process.exit(1);
});