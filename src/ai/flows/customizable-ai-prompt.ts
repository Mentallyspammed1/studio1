'use server';
/**
 * @fileOverview A customizable AI prompt flow that allows users to influence the AI's analysis and signal generation with a custom prompt.
 *
 * - customizableAIPrompt - A function that handles the customizable AI prompting process.
 * - CustomizableAIPromptInput - The input type for the customizableAIPrompt function.
 * - CustomizableAIPromptOutput - The return type for the customizableAIPrompt function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const CustomizableAIPromptInputSchema = z.object({
  marketData: z.string().describe('The current market data.'),
  customPrompt: z.string().describe('A custom prompt to influence the AI analysis.'),
  analysisMode: z.string().describe('The selected analysis mode (e.g., conservative, aggressive).'),
  symbol: z.string().describe('The trading symbol (e.g., BTCUSDT).'),
  timeframe: z.string().describe('The analysis timeframe (e.g., 5m, 1h).'),
});
export type CustomizableAIPromptInput = z.infer<typeof CustomizableAIPromptInputSchema>;

const CustomizableAIPromptOutputSchema = z.object({
  signal: z.string().describe('The AI-generated trading signal (e.g., BUY, SELL, HOLD).'),
  reason: z.string().describe('The AI reasoning behind the signal.'),
});
export type CustomizableAIPromptOutput = z.infer<typeof CustomizableAIPromptOutputSchema>;

export async function customizableAIPrompt(input: CustomizableAIPromptInput): Promise<CustomizableAIPromptOutput> {
  return customizableAIPromptFlow(input);
}

const prompt = ai.definePrompt({
  name: 'customizableAIPromptPrompt',
  input: {schema: CustomizableAIPromptInputSchema},
  output: {schema: CustomizableAIPromptOutputSchema},
  prompt: `You are a sophisticated crypto trading AI. Analyze the provided market data and generate a trading signal based on the user's custom prompt.

Market Data: {{{marketData}}}

Custom Prompt: {{{customPrompt}}}

Analysis Mode: {{{analysisMode}}}

Symbol: {{{symbol}}}

Timeframe: {{{timeframe}}}

Provide a trading signal (BUY, SELL, or HOLD) and a brief explanation of your reasoning.

Ensure your output is concise and actionable, following the format:
{
  "signal": "BUY" | "SELL" | "HOLD",
  "reason": "Explanation of the signal"
}
`,
});

const customizableAIPromptFlow = ai.defineFlow(
  {
    name: 'customizableAIPromptFlow',
    inputSchema: CustomizableAIPromptInputSchema,
    outputSchema: CustomizableAIPromptOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
