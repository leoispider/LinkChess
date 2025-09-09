'use server';

import { assignProfileFlair } from '@/ai/flows/profile-flair-assignment';

export async function getProfileFlairAction(description: string): Promise<{ flair?: 'Beginner' | 'Intermediate' | 'Advanced'; error?: string }> {
  if (!description || description.length < 10) {
    return { error: 'Please describe your experience in a bit more detail (at least 10 characters).' };
  }
  
  try {
    const result = await assignProfileFlair({ description });
    return { flair: result.flair };
  } catch (error) {
    console.error(error);
    return { error: 'An AI error occurred. Please try again.' };
  }
}
