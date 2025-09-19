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
  sma: z.number().nullable().describe('Simple Moving Average'),
  ema: z.number().nullable().describe('Exponential Moving Average'),
  rsi: z.number().nullable().describe('Relative Strength Index'),
  macd: z.object({
    macd: z.number().nullable(),
    signal: z.number().nullable(),
    histogram: z.number().nullable(),
  }).nullable().describe('Moving Average Convergence Divergence'),
  bb: z.object({
      upper: z.number().nullable(),
      middle: z.number().nullable(),
      lower: z.number().nullable(),
      width: z.number().nullable()
  }).nullable().describe('Bollinger Bands'),
  stoch: z.object({
      k: z.number().nullable(),
      d: z.number().nullable()
  }).nullable().describe('Stochastic Oscillator'),
  atr: z.number().nullable().describe('Average True Range'),
  obv: z.number().nullable().describe('On-Balance Volume'),
  ichimoku: z.object({
      conversion: z.number().nullable(),
      base: z.number().nullable(),
      spanA: z.number().nullable(),
      spanB: z.number().nullable()
  }).nullable().describe('Ichimoku Cloud'),
  vwap: z.number().nullable().describe('Volume Weighted Average Price'),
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

**Market Data:**
Latest Price: {{#if klines}}{{{klines.[0].close}}}{{else}}N/A{{/if}}
Order Book (Top 5 Bids): {{#each orderBookBids}}{{{price}}}@{{{size}}} {{/each}}
Order Book (Top 5 Asks): {{#each orderBookAsks}}{{{price}}}@{{{size}}} {{/each}}
Current Position Size: {{{currentPositionSize}}}
Account Equity: {{{accountEquity}}}

**Technical Indicators:**
SMA (20): {{sma}}
EMA (20): {{ema}}
RSI (14): {{rsi}}
MACD (12, 26, 9): macd={{macd.macd}}, signal={{macd.signal}}, histogram={{macd.histogram}}
Bollinger Bands (20, 2): upper={{bb.upper}}, middle={{bb.middle}}, lower={{bb.lower}}, width={{bb.width}}
Stochastic (14, 3): k={{stoch.k}}, d={{stoch.d}}
ATR (14): {{atr}}
OBV: {{obv}}
Ichimoku (9, 26, 52): conversion={{ichimoku.conversion}}, base={{ichimoku.base}}, spanA={{ichimoku.spanA}}, spanB={{ichimoku.spanB}}
VWAP: {{vwap}}

{{#if customInstructions}}
**Custom Instructions:**
{{{customInstructions}}}
{{/if}}

Consider all available data, including price action, order book depth, and the full range of technical indicators to form your analysis. Pay special attention to confluence between indicators.
Base your reasoning on the provided data.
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
