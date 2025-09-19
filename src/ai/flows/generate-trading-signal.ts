'use server';

/**
 * @fileOverview Generates a trading signal based on market data, technical indicators,
 * and custom instructions.
 *
 * @fileOverview
 * - generateTradingSignal - A function that generates the trading signal.
 * - GenerateTradingSignalInput - The input type for the generateTradingSignal function.
 * - GenerateTradingSignalOutput - The return type for the generateTradingSignal function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const TradingSignalSchema = z.object({
  action: z.enum(['BUY', 'SELL', 'HOLD']).describe('Trading action: BUY, SELL, or HOLD'),
  quantity: z.number().describe('Suggested trade size in contracts, 0 for HOLD'),
  confidence: z.enum(['LOW', 'MEDIUM', 'HIGH']).describe('Confidence level in the signal'),
  reason: z.string().describe('Detailed explanation for the decision (max 200 words)'),
  targetPrice: z.number().nullable().describe('Optional target price for Take Profit'),
  stopLossPrice: z.number().nullable().describe('Optional stop loss price'),
});

export type TradingSignal = z.infer<typeof TradingSignalSchema>;

const GenerateTradingSignalInputSchema = z.object({
  klines: z.array(
    z.object({
      time: z.number(),
      open: z.number(),
      high: z.number(),
      low: z.number(),
      close: z.number(),
      volume: z.number(),
    })
  ).describe('Kline data with time, open, high, low, close, and volume'),
  orderBookBids: z.array(
    z.object({
      price: z.number(),
      size: z.number(),
    })
  ).describe('Order book bids with price and size'),
  orderBookAsks: z.array(
    z.object({
      price: z.number(),
      size: z.number(),
    })
  ).describe('Order book asks with price and size'),
  currentPositionSize: z.number().describe('Current position size'),
  analysisMode: z.string().describe('Trading strategy (conservative, balanced, aggressive)'),
  symbol: z.string().describe('Trading symbol'),
  timeframe: z.string().describe('Timeframe'),
  accountEquity: z.number().describe('Current account equity'),
  customInstructions: z.string().optional().describe('Custom instructions from user'),
  rsi: z.number().nullable().describe('Relative Strength Index value'),
  macd: z.object({
    macd: z.number().nullable(),
    signal: z.number().nullable(),
    histogram: z.number().nullable(),
  }).nullable().describe('Moving Average Convergence Divergence values'),
  bbWidth: z.number().nullable().describe('Bollinger Bands width value'),
  volume: z.number().nullable().describe('Volume value'),
});

export type GenerateTradingSignalInput = z.infer<typeof GenerateTradingSignalInputSchema>;
export type GenerateTradingSignalOutput = TradingSignal;

export async function generateTradingSignal(input: GenerateTradingSignalInput): Promise<GenerateTradingSignalOutput> {
  return generateTradingSignalFlow(input);
}

const prompt = ai.definePrompt({
  name: 'tradingSignalPrompt',
  input: {schema: GenerateTradingSignalInputSchema},
  output: {schema: TradingSignalSchema},
  prompt: `You are a sophisticated crypto trading AI. Analyze the provided market data and generate a trading signal.

The signal should be a JSON object with the following structure:
{
  "action": "BUY" | "SELL" | "HOLD",
  "quantity": number, // Suggested trade size in contracts. 0 for HOLD.
  "confidence": "LOW" | "MEDIUM" | "HIGH",
  "reason": string, // Detailed explanation for the decision. Keep it concise (max 200 words).
  "targetPrice": number | null, // Optional target price for Take Profit
  "stopLossPrice": number | null // Optional stop loss price
}

**Current Market Context:**
Symbol: {{{symbol}}}
Timeframe: {{{timeframe}}}
Trading Strategy: {{{analysisMode}}}

Market Data:
Latest Price: {{#if klines}}{{{klines.[0].close}}}{{else}}N/A{{/if}}
Volume: {{volume}}
Order Book (Top 5 Bids): {{#each orderBookBids}}{{{price}}}@{{{size}}} {{/each}}
Order Book (Top 5 Asks): {{#each orderBookAsks}}{{{price}}}@{{{size}}} {{/each}}
Technical Indicators:
RSI: {{rsi}}
MACD: macd={{{macd.macd}}}, signal={{{macd.signal}}}, histogram={{{macd.histogram}}}
Bollinger Band Width: {{bbWidth}}
Current Position Size: {{{currentPositionSize}}}
Account Equity: {{{accountEquity}}}

{% raw %}{{customInstructions}}{% endraw %}

Consider risk management and current account equity when determining quantity.
Provide ONLY the JSON object. Do not include any other text or formatting.`,
});

const generateTradingSignalFlow = ai.defineFlow(
  {
    name: 'generateTradingSignalFlow',
    inputSchema: GenerateTradingSignalInputSchema,
    outputSchema: TradingSignalSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
