'use server';
/**
 * @fileOverview An AI agent for suggesting the best assignee for a task.
 *
 * - suggestAssignee - A function that suggests an employee for a task.
 * - SuggestAssigneeInput - The input type for the suggestAssignee function.
 * - SuggestAssigneeOutput - The return type for the suggestAssignee function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'zod';

const SuggestAssigneeInputSchema = z.object({
  taskDescription: z.string().describe('The description of the new task.'),
  employees: z.array(
    z.object({
      uid: z.string(),
      email: z.string().nullable(),
      completedTasks: z
        .array(z.string())
        .describe('A list of tasks previously completed by the employee.'),
    })
  ).describe('A list of available employees and their completed tasks.'),
});
export type SuggestAssigneeInput = z.infer<typeof SuggestAssigneeInputSchema>;

const SuggestAssigneeOutputSchema = z.object({
  suggestedEmployeeUid: z
    .string()
    .nullable()
    .describe(
      'The UID of the most suitable employee for the task, or null if no suitable employee is found.'
    ),
  reasoning: z
    .string()
    .describe('A brief explanation for why the employee was suggested.'),
});
export type SuggestAssigneeOutput = z.infer<typeof SuggestAssigneeOutputSchema>;

export async function suggestAssignee(
  input: SuggestAssigneeInput
): Promise<SuggestAssigneeOutput> {
  return suggestAssigneeFlow(input);
}

const prompt = ai.definePrompt({
  name: 'suggestAssigneePrompt',
  input: { schema: SuggestAssigneeInputSchema },
  output: { schema: SuggestAssigneeOutputSchema },
  prompt: `You are an expert project manager responsible for assigning tasks. Based on the new task description and the list of employees with their completed work, suggest the best person for the new task.

Your decision should be based on the relevance of their past work to the new task.

New Task: {{{taskDescription}}}

Available Employees and Their Past Work:
{{#each employees}}
- Employee UID: {{uid}} ({{email}})
  - Completed Tasks:
    {{#if completedTasks}}
      {{#each completedTasks}}
      - {{{this}}}
      {{/each}}
    {{else}}
    No completed tasks on record.
    {{/if}}
{{/each}}

Provide the UID of the best employee and a brief reason for your choice. If no one seems like a good fit, you can return null.`,
});

const suggestAssigneeFlow = ai.defineFlow(
  {
    name: 'suggestAssigneeFlow',
    inputSchema: SuggestAssigneeInputSchema,
    outputSchema: SuggestAssigneeOutputSchema,
  },
  async (input) => {
    const { output } = await prompt(input);
    return output!;
  }
);
