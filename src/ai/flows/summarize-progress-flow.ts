'use server';
/**
 * @fileOverview An AI agent for summarizing project progress based on a list of tasks.
 *
 * - summarizeProgress - A function that handles the progress summarization.
 * - SummarizeProgressInput - The input type for the summarizeProgress function.
 * - SummarizeProgressOutput - The return type for the summarizeProgress function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'zod';
import type { Task } from '@/lib/types';

const SummarizeProgressInputSchema = z.object({
  tasks: z.array(
    z.object({
      text: z.string(),
      status: z.enum(['Not Started', 'In Progress', 'Completed']),
      assigneeEmail: z.string(),
      summary: z.string().nullable(),
      progress: z.number(),
    })
  ),
});
export type SummarizeProgressInput = z.infer<
  typeof SummarizeProgressInputSchema
>;

const SummarizeProgressOutputSchema = z.object({
  report: z
    .string()
    .describe(
      'A concise, well-formatted report in markdown that summarizes the provided tasks. Include sections for overall progress, achievements, and potential blockers.'
    ),
});
export type SummarizeProgressOutput = z.infer<
  typeof SummarizeProgressOutputSchema
>;

export async function summarizeProgress(
  input: SummarizeProgressInput
): Promise<SummarizeProgressOutput> {
  return summarizeProgressFlow(input);
}

const prompt = ai.definePrompt({
  name: 'summarizeProgressPrompt',
  input: { schema: SummarizeProgressInputSchema },
  output: { schema: SummarizeProgressOutputSchema },
  prompt: `You are an expert project manager tasked with creating a progress report. Analyze the following list of tasks and generate a concise summary.

The report should be in markdown format and include:
1.  A brief "Overall Summary" of the project status.
2.  A bulleted list of "Key Achievements" (completed tasks).
3.  A bulleted list of "Potential Blockers or Risks" (tasks that are "In Progress" but have low completion percentage or tasks that are "Not Started").

Here is the list of tasks:
{{#each tasks}}
- Task: "{{text}}"
  - Assigned to: {{assigneeEmail}}
  - Status: {{status}}
  - Progress: {{progress}}%
  - Employee's Summary: {{#if summary}}{{summary}}{{else}}N/A{{/if}}
{{/each}}

Generate the report now.`,
});

const summarizeProgressFlow = ai.defineFlow(
  {
    name: 'summarizeProgressFlow',
    inputSchema: SummarizeProgressInputSchema,
    outputSchema: SummarizeProgressOutputSchema,
  },
  async (input) => {
    // Filter out tasks that are not relevant to the report to save tokens
    const relevantTasks = input.tasks.filter(
      (task) => task.status !== 'Completed' || task.summary
    );

    if (relevantTasks.length === 0) {
      return { report: "There are no active or recently completed tasks to report on." };
    }

    const { output } = await prompt({ tasks: relevantTasks });
    return output!;
  }
);
