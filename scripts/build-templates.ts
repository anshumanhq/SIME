import fs from 'node:fs/promises';
import path from 'node:path';
import { Document, Packer, Paragraph, TextRun } from 'docx';

const OUT_DIR = path.resolve(process.cwd(), 'src/doc-engine/templates');

type Segment = string | { token: string };

const SPECS: Array<{ file: string; heading: string; rows: Segment[][] }> = [
  {
    file: 'permission.docx',
    heading: 'SAREC Club — Venue & Event Permission Letter',
    rows: [
      ['Event: ', { token: 'event' }],
      ['Date: ', { token: 'date' }],
      ['Venue: ', { token: 'venue' }],
      ['Expected Headcount: ', { token: 'headcount' }],
      ['Signatory: ', { token: 'signatory' }],
    ],
  },
  {
    file: 'budget.docx',
    heading: 'SAREC Club — Estimated Budget Sheet',
    rows: [
      ['Event: ', { token: 'event' }],
      ['Estimated Budget (INR): ', { token: 'budget_estimated' }],
      ['Notes: ', { token: 'notes' }],
      ['Signatory: ', { token: 'signatory' }],
    ],
  },
  {
    file: 'report.docx',
    heading: 'SAREC Club — Post-Event Report',
    rows: [
      ['Event: ', { token: 'event' }],
      ['Date: ', { token: 'date' }],
      ['Venue: ', { token: 'venue' }],
      ['Summary: ', { token: 'notes' }],
    ],
  },
  {
    file: 'approval.docx',
    heading: 'SAREC Club — Administrative Approval Note',
    rows: [
      ['Subject: ', { token: 'event' }],
      ['Venue: ', { token: 'venue' }],
      ['Approved By: ', { token: 'signatory' }],
      ['Remarks: ', { token: 'notes' }],
    ],
  },
];

async function main(): Promise<void> {
  await fs.mkdir(OUT_DIR, { recursive: true });

  for (const spec of SPECS) {
    const doc = new Document({
      sections: [
        {
          children: [
            new Paragraph({ children: [new TextRun({ text: spec.heading, bold: true, size: 28 })] }),
            ...spec.rows.map(
              (segs) =>
                new Paragraph({
                  children: segs.map((seg) =>
                    typeof seg === 'string'
                      ? new TextRun(seg)
                      : new TextRun(`[[${seg.token}]]`)
                  ),
                })
            ),
          ],
        },
      ],
    });

    const buf = await Packer.toBuffer(doc);
    await fs.writeFile(path.join(OUT_DIR, spec.file), buf);
  }

  console.log(`Generated ${SPECS.length} DOCX templates in ${OUT_DIR}`);
}

main().catch((err: unknown) => {
  console.error(err);
  process.exit(1);
});