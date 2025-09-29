'use server';
/**
 * @fileOverview An AI agent for validating the quality of a work summary.
 *
 * - validateWorkSummary - A function that validates an employee's work summary.
 * - ValidateWorkSummaryInput - The input type for the validateWorkSummary function.
 * - ValidateWorkSummaryOutput - The return type for the validateWorkSummary function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'zod';

const ValidateWorkSummaryInputSchema = z.object({
  taskText: z.string().describe('The original description of the task.'),
  workSummary: z
    .string()
    .describe("The employee's summary of the work they performed."),
});
export type ValidateWorkSummaryInput = z.infer<
  typeof ValidateWorkSummaryInputSchema
>;

const ValidateWorkSummaryOutputSchema = z.object({
  isValid: z
    .boolean()
    .describe(
      'Whether the work summary is sufficiently detailed and descriptive.'
    ),
  feedback: z
    .string()
    .describe(
      'Constructive feedback for the employee if the summary is not valid. Provide specific examples of what a good summary would look like.'
    ),
});
export type ValidateWorkSummaryOutput = z.infer<
  typeof ValidateWorkSummaryOutputSchema
>;

export async function validateWorkSummary(
  input: ValidateWorkSummaryInput
): Promise<ValidateWorkSummaryOutput> {
  return validateWorkSummaryFlow(input);
}

const prompt = ai.definePrompt({
  name: 'validateWorkSummaryPrompt',
  input: { schema: ValidateWorkSummaryInputSchema },
  output: { schema: ValidateWorkSummaryOutputSchema },
  prompt: `You are a helpful project manager reviewing a work summary from an employee.

The original task was: "{{taskText}}"

The employee submitted the following work summary: "{{workSummary}}"

Your job is to determine if the summary is detailed and useful. A good summary explains WHAT was done and is more than just a few words. A bad summary is vague, like "done," "finished," or "worked on it."

If the summary is good, set isValid to true and provide brief positive feedback.

If the summary is bad, set isValid to false and provide constructive feedback to the employee, explaining why it's not detailed enough and suggesting they describe the specific actions they took.`,
});

const validateWorkSummaryFlow = ai.defineFlow(
  {
    name: 'validateWorkSummaryFlow',
    inputSchema: ValidateWorkSummaryInputSchema,
    outputSchema: ValidateWorkSummaryOutputSchema,
  },
  async (input) => {
    // Basic check to avoid unnecessary API calls for clearly invalid summaries.
    if (input.workSummary.trim().split(' ').length < 3) {
      return {
        isValid: false,
        feedback:
          'Please provide a more detailed summary. A few words are not enough to understand the progress made.',
      };
    }
    const { output } = await prompt(input);
    return output!;
  }
);
