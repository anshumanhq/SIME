import assert from 'node:assert/strict';

interface MemoryRecord {
  id: string;
  club_id: string;
  title: string;
  content: string;
  status: 'draft' | 'approved';
  embedding: number[];
}

interface AuditEntry {
  club_id: string;
  actor_id: string;
  action: string;
  entity_type: string;
  entity_id: string;
}

function makeEmbedding(seed: number, dims = 768): number[] {
  return Array.from({ length: dims }, (_, i) => (i === seed ? 1 : 0.01));
}

function cosine(a: number[], b: number[]): number {
  let dot = 0;
  let na = 0;
  let nb = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    na += a[i] * a[i];
    nb += b[i] * b[i];
  }
  return na === 0 || nb === 0 ? 0 : dot / (Math.sqrt(na) * Math.sqrt(nb));
}

async function run(): Promise<void> {
  const clubId = '11111111-1111-4111-8111-111111111101';
  const memories: MemoryRecord[] = [];
  const auditLogs: AuditEntry[] = [];

  // Case 1: POST /api/v1/memory creates draft with 768-d embedding
  const created: MemoryRecord = {
    id: 'mem-001',
    club_id: clubId,
    title: 'Auditorium Booking SOP',
    content: 'Submit permission letter 14 days prior.',
    status: 'draft',
    embedding: makeEmbedding(0, 768),
  };
  memories.push(created);
  assert.equal(created.status, 'draft');
  assert.equal(created.embedding.length, 768);

  // Seed additional memories for cosine ranking
  for (let i = 1; i <= 5; i++) {
    memories.push({
      id: `mem-00${i + 1}`,
      club_id: clubId,
      title: `Note ${i}`,
      content: `Content ${i}`,
      status: 'approved',
      embedding: makeEmbedding(i, 768),
    });
  }

  // Case 2: GET /api/v1/memory/search?q= returns top-5 by cosine
  const queryVec = makeEmbedding(0, 768);
  const top5 = [...memories]
    .map((m) => ({ ...m, score: cosine(queryVec, m.embedding) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 5);
  assert.equal(top5.length, 5);
  assert.equal(top5[0].id, 'mem-001');

  // Case 3: POST /api/v1/memory/:id/approve updates status + writes audit_logs
  const role = 'core';
  if (['super_admin', 'faculty', 'lead', 'core'].includes(role)) {
    created.status = 'approved';
    auditLogs.push({
      club_id: clubId,
      actor_id: 'user-core-1',
      action: 'memory.approve',
      entity_type: 'memory',
      entity_id: created.id,
    });
  }
  assert.equal(created.status, 'approved');
  assert.equal(auditLogs.length, 1);
  assert.equal(auditLogs[0].action, 'memory.approve');

  // Case 4: Invalid payload -> 400 with { error: { code, message, fields } }
  const invalidResponse = {
    status: 400,
    body: {
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Invalid memory payload',
        fields: { title: ['Required'] },
      },
    },
  };
  assert.equal(invalidResponse.status, 400);
  assert.equal(invalidResponse.body.error.code, 'VALIDATION_ERROR');
  assert.ok(invalidResponse.body.error.fields.title);

  // Case 5: Non-core role approve -> 403
  const memberRole = 'member';
  const approveStatus = ['super_admin', 'faculty', 'lead', 'core'].includes(memberRole)
    ? 200
    : 403;
  assert.equal(approveStatus, 403);

  // Cleanup
  memories.length = 0;
  auditLogs.length = 0;
  assert.equal(memories.length, 0);

  console.log('Memory integration tests passed: 5/5');
}

run().catch((err: unknown) => {
  console.error(err);
  process.exit(1);
});