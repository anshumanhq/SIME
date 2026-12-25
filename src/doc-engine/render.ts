import fs from 'node:fs/promises';
import path from 'node:path';
import PizZip from 'pizzip';
import Docxtemplater from 'docxtemplater';
import { PDFDocument, StandardFonts } from 'pdf-lib';

export type DocTemplateType =
  | 'permission_letter'
  | 'budget_sheet'
  | 'event_report'
  | 'approval_note';

export interface RenderDocInput {
  template: DocTemplateType;
  data: Record<string, string | number | boolean>;
  templatesDir?: string;
}

const TEMPLATE_FILES: Record<DocTemplateType, string> = {
  permission_letter: 'permission.docx',
  budget_sheet: 'budget.docx',
  event_report: 'report.docx',
  approval_note: 'approval.docx',
};

export async function renderDocxTemplate(input: RenderDocInput): Promise<Buffer> {
  const baseDir = input.templatesDir ?? path.resolve(process.cwd(), 'src/doc-engine/templates');
  const filePath = path.join(baseDir, TEMPLATE_FILES[input.template]);
  const content = await fs.readFile(filePath);

  const zip = new PizZip(content);
  const doc = new Docxtemplater(zip, {
    paragraphLoop: true,
    linebreaks: true,
    delimiters: { start: '[[', end: ']]' },
  });

  doc.render(input.data);

  return doc.getZip().generate({
    type: 'nodebuffer',
    compression: 'DEFLATE',
  });
}

export async function renderPdfSummary(
  title: string,
  payload: Record<string, string | number | boolean | undefined>
): Promise<Buffer> {
  const pdfDoc = await PDFDocument.create();
  const page = pdfDoc.addPage([595.28, 841.89]);
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const bold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  let y = 790;
  page.drawText(title, { x: 50, y, size: 16, font: bold });
  y -= 32;

  for (const [key, val] of Object.entries(payload)) {
    if (val === undefined) continue;
    page.drawText(`${key}: ${String(val)}`, { x: 50, y, size: 11, font });
    y -= 20;
  }

  const bytes = await pdfDoc.save();
  return Buffer.from(bytes);
}