import type { Kline, Indicators } from './definitions';

// Helper function to get an array of closing prices
const getCloses = (klines: Kline[]): number[] => klines.map(k => k.close);

// 1. Simple Moving Average (SMA)
const calculateSMA = (data: number[], period: number): number | null => {
  if (data.length < period) return null;
  const sum = data.slice(-period).reduce((acc, val) => acc + val, 0);
  return sum / period;
};

// 2. Exponential Moving Average (EMA)
const calculateEMA = (data: number[], period: number): number | null => {
  if (data.length < period) return null;
  const k = 2 / (period + 1);
  let ema = data[0];
  for (let i = 1; i < data.length; i++) {
    ema = data[i] * k + ema * (1 - k);
  }
  return ema;
};

// 3. Relative Strength Index (RSI)
const calculateRSI = (data: number[], period = 14): number | null => {
  if (data.length <= period) return null;
  let gains = 0;
  let losses = 0;

  for (let i = 1; i <= period; i++) {
    const diff = data[i] - data[i - 1];
    if (diff > 0) gains += diff;
    else losses -= diff;
  }

  let avgGain = gains / period;
  let avgLoss = losses / period;

  for (let i = period + 1; i < data.length; i++) {
    const diff = data[i] - data[i - 1];
    if (diff > 0) {
      avgGain = (avgGain * (period - 1) + diff) / period;
      avgLoss = (avgLoss * (period - 1)) / period;
    } else {
      avgLoss = (avgLoss * (period - 1) - diff) / period;
      avgGain = (avgGain * (period - 1)) / period;
    }
  }

  if (avgLoss === 0) return 100;
  const rs = avgGain / avgLoss;
  return 100 - (100 / (1 + rs));
};

// 4. Moving Average Convergence Divergence (MACD)
const calculateMACD = (data: number[], shortPeriod = 12, longPeriod = 26, signalPeriod = 9) => {
  if (data.length < longPeriod) return null;
  const shortEMA = calculateEMA(data, shortPeriod);
  const longEMA = calculateEMA(data, longPeriod);
  if (shortEMA === null || longEMA === null) return null;
  const macdLine = shortEMA - longEMA;

  // This is a simplified signal line calculation. A proper one would use an array of MACD values.
  const signalLine = calculateEMA(Array(signalPeriod).fill(macdLine), signalPeriod);
  if (signalLine === null) return null;

  const histogram = macdLine - signalLine;

  return { macd: macdLine, signal: signalLine, histogram };
};

// 5. Bollinger Bands (BB)
const calculateBB = (data: number[], period = 20, stdDev = 2) => {
  if (data.length < period) return null;
  const slice = data.slice(-period);
  const sma = calculateSMA(slice, period);
  if (sma === null) return null;

  const variance = slice.reduce((acc, val) => acc + Math.pow(val - sma, 2), 0) / period;
  const sd = Math.sqrt(variance);

  const upper = sma + (sd * stdDev);
  const lower = sma - (sd * stdDev);
  const width = ((upper - lower) / sma) * 100;

  return { upper, middle: sma, lower, width };
};

// 6. Stochastic Oscillator
const calculateStochastic = (klines: Kline[], period = 14, smoothK = 3) => {
    if (klines.length < period) return null;
    const relevantKlines = klines.slice(-period);
    const lowestLow = Math.min(...relevantKlines.map(k => k.low));
    const highestHigh = Math.max(...relevantKlines.map(k => k.high));
    const currentClose = klines[klines.length - 1].close;

    const k = ((currentClose - lowestLow) / (highestHigh - lowestLow)) * 100;

    // Simplified D line, requires a series of %K values for proper calculation
    const d = calculateSMA(Array(smoothK).fill(k), smoothK);
    
    return { k, d };
}

// 7. Average True Range (ATR)
const calculateATR = (klines: Kline[], period = 14): number | null => {
    if (klines.length < period) return null;
    let trs = [];
    for (let i = 1; i < klines.length; i++) {
        const high = klines[i].high;
        const low = klines[i].low;
        const prevClose = klines[i - 1].close;
        const tr = Math.max(high - low, Math.abs(high - prevClose), Math.abs(low - prevClose));
        trs.push(tr);
    }
    return calculateSMA(trs, period);
}

// 8. On-Balance Volume (OBV)
const calculateOBV = (klines: Kline[]): number | null => {
    if (klines.length === 0) return null;
    let obv = 0;
    for (let i = 1; i < klines.length; i++) {
        if (klines[i].close > klines[i - 1].close) {
            obv += klines[i].volume;
        } else if (klines[i].close < klines[i - 1].close) {
            obv -= klines[i].volume;
        }
    }
    return obv;
}

// 9. Ichimoku Cloud
const calculateIchimoku = (klines: Kline[], conversionPeriod = 9, basePeriod = 26, spanBPeriod = 52) => {
    if (klines.length < spanBPeriod) return null;
    
    const getHighLow = (period: number) => {
        const slice = klines.slice(-period);
        const high = Math.max(...slice.map(k => k.high));
        const low = Math.min(...slice.map(k => k.low));
        return { high, low };
    };

    const conversionLine = (getHighLow(conversionPeriod).high + getHighLow(conversionPeriod).low) / 2;
    const baseLine = (getHighLow(basePeriod).high + getHighLow(basePeriod).low) / 2;
    
    // Projections
    const spanA = (conversionLine + baseLine) / 2;
    const spanB = (getHighLow(spanBPeriod).high + getHighLow(spanBPeriod).low) / 2;

    return { conversion: conversionLine, base: baseLine, spanA, spanB };
}


// 10. Volume Weighted Average Price (VWAP)
const calculateVWAP = (klines: Kline[]): number | null => {
    if (klines.length === 0) return null;
    // VWAP is typically calculated for a single day. This is a rolling VWAP over the kline period.
    const cumulativeTPV = klines.reduce((acc, k) => acc + ((k.high + k.low + k.close) / 3) * k.volume, 0);
    const cumulativeVolume = klines.reduce((acc, k) => acc + k.volume, 0);
    return cumulativeVolume > 0 ? cumulativeTPV / cumulativeVolume : null;
}

// Main function to calculate all indicators
export const calculateIndicators = (klines: Kline[]): Indicators => {
  const closes = getCloses(klines);

  return {
    sma: calculateSMA(closes, 20),
    ema: calculateEMA(closes, 20),
    rsi: calculateRSI(closes, 14),
    macd: calculateMACD(closes, 12, 26, 9),
    bb: calculateBB(closes, 20, 2),
    stoch: calculateStochastic(klines, 14, 3),
    atr: calculateATR(klines, 14),
    obv: calculateOBV(klines),
    ichimoku: calculateIchimoku(klines, 9, 26, 52),
    vwap: calculateVWAP(klines),
  };
};
