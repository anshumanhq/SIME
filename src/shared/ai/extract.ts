import { z } from 'zod';
import { generateText } from './llm';

export const ExtractionSchema = z.object({
  title: z.string().min(3).max(120),
  memory_type: z.enum([
    'decision',
    'sop',
    'lesson_learned',
    'contact',
    'budget',
    'template',
    'faq',
    'general',
  ]),
  entities: z.object({
    people: z.array(z.string()).default([]),
    venues: z.array(z.string()).default([]),
    dates: z.array(z.string()).default([]),
    amounts: z.array(z.string()).default([]),
    tags: z.array(z.string()).default([]),
  }),
  confidence: z.number().min(0).max(1),
});

export type MemoryExtraction = z.infer<typeof ExtractionSchema>;

const SYSTEM_INSTRUCTION = `You extract structured institutional memory metadata for SIME.
Return strict JSON matching:
{
  "title": "concise 3-8 word title",
  "memory_type": "decision" | "sop" | "lesson_learned" | "contact" | "budget" | "template" | "faq" | "general",
  "entities": {
    "people": [],
    "venues": [],
    "dates": [],
    "amounts": [],
    "tags": []
  },
  "confidence": 0.0 to 1.0
}
Do NOT invent facts. If a field is absent, return an empty array.`;

export async function extractMemory(text: string): Promise<MemoryExtraction> {
  const raw = await generateText(`Extract structured memory fields from:\n\n${text}`, {
    systemInstruction: SYSTEM_INSTRUCTION,
    temperature: 0.1,
    jsonMode: true,
  });

  const parsed: unknown = JSON.parse(raw);
  return ExtractionSchema.parse(parsed);
}