import type { TradingSignal } from "@/ai/flows/generate-trading-signal";

export interface Kline {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface OrderBookLevel {
  price: number;
  size: number;
}

export interface OrderBook {
  bids: OrderBookLevel[];
  asks: OrderBookLevel[];
}

export interface Position {
  symbol: string;
  side: 'Buy' | 'Sell' | 'None';
  size: string;
  avgPrice: string;
  liqPrice: string;
  unrealizedPnl: string;
  positionIM: string;
  takeProfit: string;
  stopLoss: string;
}

export interface OpenOrder {
  orderId: string;
  symbol: string;
  side: 'Buy' | 'Sell';
  orderType: 'Market' | 'Limit';
  price: string;
  qty: string;
  orderStatus: string;
}

export interface TradeHistory {
  execTime: string;
  symbol: string;
  side: 'Buy' | 'Sell';
  execQty: string;
  execPrice: string;
  execFee: string;
  execPnl: string;
}

export interface AccountBalance {
  equity: string;
}

export interface Indicators {
  sma: number | null;
  ema: number | null;
  rsi: number | null;
  macd: {
    macd: number | null;
    signal: number | null;
    histogram: number | null;
  } | null;
  bb: {
    upper: number | null;
    middle: number | null;
    lower: number | null;
    width: number | null;
  } | null;
  stoch: {
    k: number | null;
    d: number | null;
  } | null;
  atr: number | null;
  obv: number | null;
  ichimoku: {
    conversion: number | null;
    base: number | null;
    spanA: number | null;
    spanB: number | null;
  } | null;
  vwap: number | null;
}

export interface PerformanceMetrics {
  totalPnL: number;
  winRate: number;
  sharpeRatio: number;
  maxDrawdown: number;
  activeTrades: number;
  accountEquity: number;
}

export interface RiskMetrics {
  portfolioRisk: string;
  var95: number;
  kellyPercent: number;
  riskScore: number;
}

export interface LogEntry {
  id: number;
  timestamp: string;
  message: string;
  type: 'info' | 'success' | 'warning' | 'error';
}

export type ConnectionStatus = 'disconnected' | 'connecting' | 'connected' | 'error';

export interface AppState {
  status: ConnectionStatus;
  klines: Kline[];
  orderBook: OrderBook;
  indicators: Indicators;
  currentSymbol: string;
  currentTimeframe: string;
  accountBalance: AccountBalance | null;
  positions: Position[];
  openOrders: OpenOrder[];
  tradeHistory: TradeHistory[];
  performanceMetrics: PerformanceMetrics;
  riskMetrics: RiskMetrics;
  aiSignal: TradingSignal | null;
  isAnalyzing: boolean;
  logs: LogEntry[];
  symbols: string[];
}
