import assert from 'node:assert/strict';
import path from 'node:path';
import { renderDocxTemplate, renderPdfSummary } from '../../src/doc-engine/render';

async function run(): Promise<void> {
  const templatesDir = path.resolve(process.cwd(), 'src/doc-engine/templates');

  const permDoc = await renderDocxTemplate({
    template: 'permission_letter',
    templatesDir,
    data: {
      event: 'Coding Sprint',
      date: '2026-12-30',
      venue: 'Seminar Hall B',
      headcount: 120,
      signatory: 'Dr. R. K. Mishra',
    },
  });
  assert.ok(permDoc.length > 500, 'permission.docx buffer should be non-empty');

  const budgetDoc = await renderDocxTemplate({
    template: 'budget_sheet',
    templatesDir,
    data: {
      event: 'Coding Sprint',
      budget_estimated: 5000,
      notes: 'Flex + refreshments',
      signatory: 'Dr. R. K. Mishra',
    },
  });
  assert.ok(budgetDoc.length > 500, 'budget.docx buffer should be non-empty');

  const reportPdf = await renderPdfSummary('Post-Event Report', {
    event: 'Coding Sprint',
    venue: 'Seminar Hall B',
    status: 'approved',
  });
  assert.equal(reportPdf.subarray(0, 4).toString('utf8'), '%PDF', 'output must be valid PDF');

  console.log('Docs integration smoke passed: 3/3');
}

run().catch((err: unknown) => {
  console.error(err);
  process.exit(1);
});