import { z } from 'zod';
import { generateText } from './llm';

export const ClassificationSchema = z.object({
  durability: z.enum(['durable', 'ephemeral']),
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
  reason: z.string().min(1),
});

export type MemoryClassification = z.infer<typeof ClassificationSchema>;

const SYSTEM_INSTRUCTION = `You classify college club messages for SAREC Institutional Memory Engine (SIME).
Return strict JSON matching:
{
  "durability": "durable" | "ephemeral",
  "memory_type": "decision" | "sop" | "lesson_learned" | "contact" | "budget" | "template" | "faq" | "general",
  "reason": "short 1-sentence reason"
}
Rules:
- "durable": rules, SOPs, budgets, decisions, contacts, templates, lessons learned useful for future batches.
- "ephemeral": temporary coordination, today's shifts, "meeting in 10 mins", greetings, reminders.`;

export async function classifyMemory(text: string): Promise<MemoryClassification> {
  const raw = await generateText(`Classify this club message:\n\n${text}`, {
    systemInstruction: SYSTEM_INSTRUCTION,
    temperature: 0.1,
    jsonMode: true,
  });

  const parsed: unknown = JSON.parse(raw);
  return ClassificationSchema.parse(parsed);
}