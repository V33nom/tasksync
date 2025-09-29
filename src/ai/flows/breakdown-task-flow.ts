'use server';
/**
 * @fileOverview An AI agent for breaking down a complex task into smaller sub-tasks.
 *
 * - breakdownTask - A function that handles the task breakdown process.
 * - BreakdownTaskInput - The input type for the breakdownTask function.
 * - BreakdownTaskOutput - The return type for the breakdownTask function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'zod';

const BreakdownTaskInputSchema = z.object({
  task: z.string().describe('The high-level task to be broken down.'),
});
export type BreakdownTaskInput = z.infer<typeof BreakdownTaskInputSchema>;

const BreakdownTaskOutputSchema = z.object({
  subTasks: z
    .array(z.string())
    .describe('A list of smaller, actionable sub-tasks.'),
});
export type BreakdownTaskOutput = z.infer<typeof BreakdownTaskOutputSchema>;

export async function breakdownTask(
  input: BreakdownTaskInput
): Promise<BreakdownTaskOutput> {
  return breakdownTaskFlow(input);
}

const prompt = ai.definePrompt({
  name: 'breakdownTaskPrompt',
  input: { schema: BreakdownTaskInputSchema },
  output: { schema: BreakdownTaskOutputSchema },
  prompt: `You are an expert project manager. A user will provide a high-level task. Your job is to break it down into a list of 3-5 smaller, actionable sub-tasks.

Task: {{{task}}}

Please provide the sub-tasks in a clear list.`,
});

const breakdownTaskFlow = ai.defineFlow(
  {
    name: 'breakdownTaskFlow',
    inputSchema: BreakdownTaskInputSchema,
    outputSchema: BreakdownTaskOutputSchema,
  },
  async (input) => {
    const { output } = await prompt(input);
    return output!;
  }
);
