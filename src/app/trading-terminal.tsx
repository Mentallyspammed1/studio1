
"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import { Header } from "@/components/gemini-trade/header";
import { PerformanceMetrics } from "@/components/gemini-trade/performance-metrics";
import { PriceChart } from "@/components/gemini-trade/price-chart";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Bot, Check, Info, Loader2, Search, Settings, X, Cpu, BookUser, History, ListOrdered, FileText } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import useLocalStorage from "@/hooks/use-local-storage";
import { generateTradingSignal } from "@/ai/flows/generate-trading-signal";
import { useToast } from "@/hooks/use-toast";
import type { AppState, Kline } from "@/lib/definitions";
import { getValidSymbols, getKlines, getAccountData } from "./actions";
import { calculateIndicators } from "@/lib/indicators";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";

const initialAppState: AppState = {
  status: 'disconnected',
  klines: [],
  orderBook: { bids: [], asks: [] },
  indicators: {
    sma: null,
    ema: null,
    rsi: null,
    macd: null,
    bb: null,
    stoch: null,
    atr: null,
    obv: null,
    ichimoku: null,
    vwap: null,
  },
  currentSymbol: 'BTCUSDT',
  currentTimeframe: '5',
  accountBalance: null,
  positions: [],
  openOrders: [],
  tradeHistory: [],
  performanceMetrics: { totalPnL: 0, winRate: 0, sharpeRatio: 0, maxDrawdown: 0, activeTrades: 0, accountEquity: 0 },
  riskMetrics: { portfolioRisk: 'Low', var95: 0, kellyPercent: 0, riskScore: 0 },
  aiSignal: null,
  isAnalyzing: false,
  logs: [],
  symbols: ['BTCUSDT'],
};

const timeframes = [
  { value: '1', label: '1m' },
  { value: '5', label: '5m' },
  { value: '15', label: '15m' },
  { value: '30', label: '30m' },
  { value: '60', label: '1h' },
  { value: '240', label: '4h' },
  { value: 'D', label: '1d' },
  { value: 'W', label: '1w' },
];


export function TradingTerminal() {
  const [state, setState] = useState<AppState>(initialAppState);
  const [config, setConfig] = useLocalStorage('geminiTradeConfig', {
    geminiApiKey: '',
    bybitApiKey: '',
    bybitApiSecret: '',
    tradingMode: 'testnet',
    maxPosition: 0.01,
    riskPerTrade: 1,
    leverage: 10,
    orderType: 'Market',
    tpPercent: 2,
    slPercent: 1,
    trailingStop: 0.5,
    enableTpSl: true,
    enableTrailing: false,
    enableKelly: false,
  });
  const [isAdvancedSettingsOpen, setAdvancedSettingsOpen] = useState(false);
  const [apiStatus, setApiStatus] = useState({ gemini: false, bybit: false });
  
  const { toast } = useToast();

  const addLog = useCallback((message: string, type: AppState['logs'][0]['type']) => {
    setState(prev => ({
      ...prev,
      logs: [{ id: Date.now(), timestamp: new Date().toLocaleTimeString(), message, type }, ...prev.logs.slice(0, 99)]
    }));
  }, []);
  
  const fetchKlines = useCallback(async (symbol: string, timeframe: string) => {
    try {
      addLog(`Fetching klines for ${symbol} (${timeframe})...`, 'info');
      const klineData = await getKlines(config.tradingMode as 'testnet' | 'mainnet', symbol, timeframe, config.bybitApiKey, config.bybitApiSecret);
      setState(prev => ({ ...prev, klines: klineData }));
      addLog(`Successfully fetched ${klineData.length} klines.`, 'success');
    } catch (e) {
      const error = e instanceof Error ? e.message : 'Unknown error fetching klines';
      addLog(`Failed to fetch klines: ${error}`, 'error');
      toast({ variant: 'destructive', title: 'Kline Fetch Failed', description: error });
    }
  }, [config.tradingMode, config.bybitApiKey, config.bybitApiSecret, addLog, toast]);

  const handleConnect = useCallback(async () => {
    const isPrivate = !!(config.bybitApiKey && config.bybitApiSecret);

    setState(prev => ({ ...prev, status: 'connecting' }));
    addLog('Connecting to Bybit...', 'info');

    try {
      const symbols = await getValidSymbols(config.tradingMode as 'testnet' | 'mainnet', config.bybitApiKey, config.bybitApiSecret);
      setState(prev => ({ ...prev, symbols, status: 'connected' }));
      setApiStatus({ gemini: !!config.geminiApiKey, bybit: true });
      toast({ title: 'Connection Successful', description: `Connected to Bybit API (${isPrivate ? 'Private' : 'Public'}).` });
      addLog(`Successfully connected to Bybit (${isPrivate ? 'Private' : 'Public'}).`, 'success');
      
      fetchKlines(state.currentSymbol, state.currentTimeframe);
      
      if (isPrivate) {
        const accountData = await getAccountData(config.bybitApiKey, config.bybitApiSecret, config.tradingMode as 'testnet' | 'mainnet', state.currentSymbol);
        setState(prev => ({
          ...prev,
          accountBalance: accountData.balance,
          positions: accountData.positions,
          openOrders: accountData.openOrders,
          tradeHistory: accountData.tradeHistory,
        }));
      }

    } catch (e) {
      const error = e instanceof Error ? e.message : 'Unknown error';
      setState(prev => ({...prev, status: 'error'}));
      setApiStatus(prev => ({ ...prev, bybit: false }));
      toast({ variant: 'destructive', title: 'Connection Failed', description: error });
      addLog(`Connection failed: ${error}`, 'error');
    }
  }, [config, state.currentSymbol, state.currentTimeframe, addLog, toast, fetchKlines]);
  
  const handleAnalyze = async () => {
    if (!config.geminiApiKey) {
      toast({ variant: 'destructive', title: 'Missing API Key', description: 'Gemini API Key is required for AI features.' });
      return;
    }

    setState(prev => ({ ...prev, isAnalyzing: true, aiSignal: null }));
    addLog('Running AI market analysis...', 'info');
    try {
      const analysisMode = (document.getElementById('analysisMode') as HTMLSelectElement)?.value || 'balanced';
      const customInstructions = (document.getElementById('customPrompt') as HTMLTextAreaElement)?.value || '';

      const signal = await generateTradingSignal({
        klines: state.klines.slice(-100), // Send last 100 klines
        orderBookBids: state.orderBook.bids,
        orderBookAsks: state.orderBook.asks,
        currentPositionSize: parseFloat(state.positions[0]?.size || '0'),
        analysisMode,
        symbol: state.currentSymbol,
        timeframe: state.currentTimeframe,
        accountEquity: parseFloat(state.accountBalance?.equity || '0'),
        customInstructions,
        ...state.indicators,
      });
      
      setState(prev => ({...prev, aiSignal: signal}));
      addLog(`AI Signal Generated: ${signal.action} with ${signal.confidence} confidence.`, 'success');
      toast({ title: 'AI Analysis Complete', description: `Signal: ${signal.action} (${signal.confidence})` });

    } catch (e) {
       const error = e instanceof Error ? e.message : 'Unknown AI error';
       addLog(`AI analysis failed: ${error}`, 'error');
       toast({ variant: 'destructive', title: 'AI Analysis Failed', description: error });
    } finally {
      setState(prev => ({ ...prev, isAnalyzing: false }));
    }
  };

  useEffect(() => {
    if (state.klines.length > 0) {
      const newIndicators = calculateIndicators(state.klines);
      setState(prev => ({ ...prev, indicators: newIndicators }));
    }
  }, [state.klines]);
  
  useEffect(() => {
    const ws = new WebSocket(config.tradingMode === 'testnet' ? 'wss://stream-testnet.bybit.com/v5/public/linear' : 'wss://stream.bybit.com/v5/public/linear');
    
    ws.onopen = () => {
      addLog('WebSocket connection established.', 'info');
      ws.send(JSON.stringify({ op: 'subscribe', args: [
        `kline.${state.currentTimeframe}.${state.currentSymbol}`,
        `orderbook.50.${state.currentSymbol}`
      ]}));
    };

    ws.onmessage = (event) => {
      const data = JSON.parse(event.data);
      if (data.topic?.startsWith('kline')) {
        const kline = data.data[0];
        const newKline: Kline = {
          time: parseInt(kline.start),
          open: parseFloat(kline.open),
          high: parseFloat(kline.high),
          low: parseFloat(kline.low),
          close: parseFloat(kline.close),
          volume: parseFloat(kline.volume),
        };
        setState(prev => {
          const klines = [...prev.klines];
          if (klines.length > 0 && klines[klines.length - 1].time === newKline.time) {
            klines[klines.length - 1] = newKline;
          } else {
            klines.push(newKline);
          }
          return { ...prev, klines: klines.slice(-200) };
        });
      }
      if (data.topic?.startsWith('orderbook')) {
        setState(prev => ({...prev, orderBook: {
          bids: data.data.b.map((d: string[]) => ({ price: parseFloat(d[0]), size: parseFloat(d[1]) })),
          asks: data.data.a.map((d: string[]) => ({ price: parseFloat(d[0]), size: parseFloat(d[1]) }))
        }}));
      }
    };
    
    ws.onclose = () => {
      addLog('WebSocket connection closed.', 'warning');
    };
    
    ws.onerror = (err) => {
      addLog(`WebSocket error: ${err}`, 'error');
    }

    const pingInterval = setInterval(() => {
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({ op: 'ping' }));
      }
    }, 20000);

    return () => {
      clearInterval(pingInterval);
      if(ws.readyState === WebSocket.OPEN) {
        ws.close();
      }
    };

  }, [state.currentSymbol, state.currentTimeframe, config.tradingMode, addLog]);

  const formattedKlines = useMemo(() => state.klines.map(k => ({
    time: k.time / 1000,
    open: k.open,
    high: k.high,
    low: k.low,
    close: k.close
  })), [state.klines]);
  
  const handleSymbolChange = (symbol: string) => {
    setState(prev => ({...prev, currentSymbol: symbol, klines: [] }));
    fetchKlines(symbol, state.currentTimeframe);
  }
  
  const handleTimeframeChange = (timeframe: string) => {
    setState(prev => ({...prev, currentTimeframe: timeframe, klines: [] }));
    fetchKlines(state.currentSymbol, timeframe);
  }

  return (
    <>
      <Header />
      <PerformanceMetrics metrics={state.performanceMetrics} />

      <Card className="glowing-card mb-8 p-4 md:p-6">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-semibold flex items-center gap-2">
            <Settings className="w-6 h-6" /> Configuration & API Settings
          </h2>
          <Button variant="ghost" size="sm" onClick={() => setAdvancedSettingsOpen(!isAdvancedSettingsOpen)}>
            {isAdvancedSettingsOpen ? 'Hide' : 'Show'} Advanced
          </Button>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
          {/* API Key Inputs */}
        </div>
        {isAdvancedSettingsOpen && (
          <div className="space-y-4">
            {/* Advanced Settings */}
          </div>
        )}
        <div className="flex flex-wrap gap-2 mt-4">
          <Button className="btn-gradient-success" onClick={handleConnect} disabled={state.status === 'connecting'}>
            {state.status === 'connecting' ? <Loader2 className="mr-2 h-4 w-4 animate-spin"/> : null}
            {state.status === 'connected' ? 'Reconnect' : 'Connect'}
          </Button>
          <Button variant="outline">Load Config</Button>
          <Button variant="destructive">Clear All</Button>
        </div>
      </Card>

       <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-8">
        <div className="lg:col-span-2 space-y-8">
          <Card className="glowing-card h-[400px] md:h-[500px] p-2 md:p-4">
            <div className="flex flex-col sm:flex-row gap-2 mb-2 px-2">
              <Select onValueChange={handleSymbolChange} defaultValue={state.currentSymbol} value={state.currentSymbol}>
                  <SelectTrigger className="w-full sm:w-[180px]">
                      <SelectValue placeholder="Select Symbol" />
                  </SelectTrigger>
                  <SelectContent>
                      <ScrollArea className="h-72">
                          {state.symbols.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                      </ScrollArea>
                  </SelectContent>
              </Select>
              <Select onValueChange={handleTimeframeChange} defaultValue={state.currentTimeframe} value={state.currentTimeframe}>
                  <SelectTrigger className="w-full sm:w-[120px]">
                      <SelectValue placeholder="Timeframe" />
                  </SelectTrigger>
                  <SelectContent>
                      {timeframes.map(tf => <SelectItem key={tf.value} value={tf.value}>{tf.label}</SelectItem>)}
                  </SelectContent>
              </Select>
            </div>
            <PriceChart data={formattedKlines} />
          </Card>
          <Card className="glowing-card p-4 md:p-6">
             <h2 className="text-xl font-semibold flex items-center gap-2 mb-4">
              <Bot className="w-6 h-6" /> AI Analysis & Trading Signals
            </h2>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
              <div>
                <Label htmlFor="analysisMode">Analysis Mode</Label>
                <Select defaultValue="balanced" id="analysisMode">
                  <SelectTrigger><SelectValue/></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="conservative">Conservative</SelectItem>
                    <SelectItem value="balanced">Balanced</SelectItem>
                    <SelectItem value="aggressive">Aggressive</SelectItem>
                    <SelectItem value="scalping">Scalping</SelectItem>
                    <SelectItem value="swing">Swing Trading</SelectItem>
                  </SelectContent>
                </Select>
              </div>
               <div className="flex items-end">
                <Button className="w-full btn-gradient-primary" onClick={handleAnalyze} disabled={state.isAnalyzing || !apiStatus.gemini}>
                  {state.isAnalyzing ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Search className="mr-2 h-4 w-4" />}
                   Analyze Market
                </Button>
              </div>
            </div>
            
            {state.aiSignal && (
              <div className="mt-4 p-4 rounded-lg bg-secondary">
                  <h3 className="font-semibold mb-2">AI Signal Received:</h3>
                  <div className="font-code bg-background/50 p-3 rounded-md text-sm whitespace-pre-wrap">
                      <p><span className="font-bold text-primary">Action:</span> {state.aiSignal.action}</p>
                      <p><span className="font-bold text-primary">Quantity:</span> {state.aiSignal.quantity}</p>
                      <p><span className="font-bold text-primary">Confidence:</span> {state.aiSignal.confidence}</p>
                      <p><span className="font-bold text-primary">Reason:</span> {state.aiSignal.reason}</p>
                  </div>
              </div>
            )}
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
                <Button className="btn-gradient-success" disabled={!state.aiSignal || state.aiSignal.action !== 'BUY'}>Execute Buy</Button>
                <Button className="btn-gradient-danger" disabled={!state.aiSignal || state.aiSignal.action !== 'SELL'}>Execute Sell</Button>
                <Button variant="secondary" disabled={!state.aiSignal || state.aiSignal.action !== 'HOLD'}>Acknowledge Hold</Button>
            </div>
          </Card>
        </div>

        <Card className="glowing-card p-0 md:p-0">
          <Tabs defaultValue="indicators" className="h-full flex flex-col">
            <TabsList className="m-4">
              <TabsTrigger value="indicators"><Cpu className="w-4 h-4 mr-2" />Indicators</TabsTrigger>
              <TabsTrigger value="account"><BookUser className="w-4 h-4 mr-2" />Account</TabsTrigger>
              <TabsTrigger value="logs"><FileText className="w-4 h-4 mr-2" />Logs</TabsTrigger>
            </TabsList>
            <TabsContent value="indicators" className="flex-grow p-4 pt-0">
              <ScrollArea className="h-[calc(100vh-20rem)]">
                <div className="space-y-2 text-sm font-code pr-4">
                  {Object.entries(state.indicators).map(([key, value]) => (
                    <div key={key} className="flex justify-between items-center">
                      <span className="text-muted-foreground uppercase">{key}</span>
                      <span className="font-semibold text-right">
                        {
                          value === null ? 'N/A' :
                          typeof value === 'number' ? value.toFixed(4) :
                          'macd' in value && value.macd ? `M: ${value.macd?.toFixed(2)}, S: ${value.signal?.toFixed(2)}` :
                          'upper' in value && value.upper ? `U: ${value.upper?.toFixed(2)}, L: ${value.lower?.toFixed(2)}` :
                          'k' in value && value.k ? `K: ${value.k?.toFixed(2)}, D: ${value.d?.toFixed(2)}` :
                          'conversion' in value && value.conversion ? `C: ${value.conversion?.toFixed(2)}, B: ${value.base?.toFixed(2)}` :
                          '...'
                        }
                      </span>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            </TabsContent>
             <TabsContent value="account" className="flex-grow p-4 pt-0">
                <ScrollArea className="h-[calc(100vh-20rem)]">
                  <h3 className="font-semibold mb-2 flex items-center gap-2"><BookUser className="w-4 h-4" /> Positions</h3>
                  {/* Positions Table */}
                  <h3 className="font-semibold my-2 flex items-center gap-2"><ListOrdered className="w-4 h-4" /> Open Orders</h3>
                  {/* Open Orders Table */}
                  <h3 className="font-semibold my-2 flex items-center gap-2"><History className="w-4 h-4" /> Trade History</h3>
                  {/* Trade History Table */}
                </ScrollArea>
             </TabsContent>
            <TabsContent value="logs" className="flex-grow p-4 pt-0">
              <ScrollArea className="h-[calc(100vh-20rem)] font-code text-xs">
                {state.logs.map(log => (
                  <div key={log.id} className="flex gap-2 items-start">
                    <span className="text-muted-foreground">{log.timestamp}</span>
                    <Badge variant={
                      log.type === 'error' ? 'destructive' :
                      log.type === 'success' ? 'default' :
                      'secondary'
                    } className="capitalize text-xs">{log.type}</Badge>
                    <p className="flex-1">{log.message}</p>
                  </div>
                ))}
              </ScrollArea>
            </TabsContent>
          </Tabs>
        </Card>
      </div>
    </>
  );
}

    