'use server';

/**
 * @fileOverview Assigns a flair (Beginner, Intermediate, Advanced) to a new user based on their self-described chess experience.
 *
 * - assignProfileFlair - A function that handles the flair assignment process.
 * - AssignProfileFlairInput - The input type for the assignProfileFlair function.
 * - AssignProfileFlairOutput - The return type for the assignProfileFlair function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const AssignProfileFlairInputSchema = z.object({
  description: z
    .string()
    .describe('A description of the users chess experience.'),
});
export type AssignProfileFlairInput = z.infer<typeof AssignProfileFlairInputSchema>;

const AssignProfileFlairOutputSchema = z.object({
  flair: z
    .enum(['Beginner', 'Intermediate', 'Advanced'])
    .describe('The flair assigned to the user.'),
});
export type AssignProfileFlairOutput = z.infer<typeof AssignProfileFlairOutputSchema>;

export async function assignProfileFlair(input: AssignProfileFlairInput): Promise<AssignProfileFlairOutput> {
  return assignProfileFlairFlow(input);
}

const prompt = ai.definePrompt({
  name: 'assignProfileFlairPrompt',
  input: {schema: AssignProfileFlairInputSchema},
  output: {schema: AssignProfileFlairOutputSchema},
  prompt: `You are an expert chess coach. You will use the following information about a player to assign them a flair of Beginner, Intermediate, or Advanced.\n\nDescription: {{{description}}}\n\nWhat flair should they be assigned?`,  
});

const assignProfileFlairFlow = ai.defineFlow(
  {
    name: 'assignProfileFlairFlow',
    inputSchema: AssignProfileFlairInputSchema,
    outputSchema: AssignProfileFlairOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
