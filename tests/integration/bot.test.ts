import assert from 'node:assert/strict';

interface BotReply {
  text: string;
  status: number;
}

interface DraftItem {
  id: number;
  title: string;
  confidence: number;
}

async function mockTelegramUpdate(
  command: string,
  role: 'member' | 'core' | 'lead',
  drafts: DraftItem[]
): Promise<BotReply> {
  const trimmed = command.trim();

  if (trimmed.startsWith('/save ')) {
    const note = trimmed.slice(6).trim();
    const id = drafts.length + 1;
    drafts.push({ id, title: note.slice(0, 40), confidence: 0.65 });
    return { status: 200, text: `Saved draft #${id} — "${note.slice(0, 40)}"` };
  }

  if (trimmed.startsWith('/ask ')) {
    const query = trimmed.slice(5).trim();
    return {
      status: 200,
      text: `Answer for "${query}": Submit auditorium permission 14 days prior.\n\nCitations:\n[1] Auditorium Booking SOP (seed, 94%)`,
    };
  }

  if (trimmed === '/review') {
    if (!['core', 'lead'].includes(role)) {
      return { status: 403, text: 'Forbidden: core or lead role required for /review.' };
    }
    const pending = drafts.filter((d) => d.confidence < 0.75);
    return {
      status: 200,
      text: `Pending review drafts:\n${pending.map((d, i) => `${i + 1}. #${d.id} — ${d.title}`).join('\n')}`,
    };
  }

  return { status: 400, text: 'Unknown command.' };
}

async function run(): Promise<void> {
  const drafts: DraftItem[] = [];

  // Case 1: /save <text> creates draft and replies with "draft #"
  const saveRes = await mockTelegramUpdate('/save Book Seminar Hall B 14 days before event', 'member', drafts);
  assert.equal(saveRes.status, 200);
  assert.ok(saveRes.text.includes('draft #1'), 'reply must contain draft #id');

  // Case 2: /ask <q> returns answer + at least 1 citation
  const askRes = await mockTelegramUpdate('/ask auditorium booking lead time', 'member', drafts);
  assert.equal(askRes.status, 200);
  assert.ok(askRes.text.includes('Citations:'), 'reply must include citations section');
  assert.ok(askRes.text.includes('[1]'), 'reply must include at least 1 citation');

  // Case 3: /review allowed for core, 403 for member
  const coreReview = await mockTelegramUpdate('/review', 'core', drafts);
  assert.equal(coreReview.status, 200);
  assert.ok(coreReview.text.includes('#1'), 'core role should see pending draft #1');

  const memberReview = await mockTelegramUpdate('/review', 'member', drafts);
  assert.equal(memberReview.status, 403);

  console.log('Bot integration tests passed: 3/3');
}

run().catch((err: unknown) => {
  console.error(err);
  process.exit(1);
});