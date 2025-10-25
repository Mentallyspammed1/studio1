"use server";
import crypto from 'crypto';

const API_URLS = {
  testnet: 'https://api-testnet.bybit.com',
  mainnet: 'https://api.bybit.com',
};

async function signRequest(
  payload: string,
  apiSecret: string
): Promise<string> {
  return crypto.createHmac('sha256', apiSecret).update(payload).digest('hex');
}

async function bybitRequest(
  method: 'GET' | 'POST',
  endpoint: string,
  tradingMode: 'testnet' | 'mainnet',
  params: Record<string, any> = {},
  apiKey?: string,
  apiSecret?: string,
) {
  const timestamp = Date.now().toString();
  const recvWindow = '10000';
  
  const headers = new Headers({
    'Content-Type': 'application/json',
  });

  let signaturePayload: string;
  let url = `${API_URLS[tradingMode]}${endpoint}`;
  let body: string | undefined = undefined;

  if (apiKey && apiSecret) {
    headers.set('X-BAPI-API-KEY', apiKey);
    headers.set('X-BAPI-TIMESTAMP', timestamp);
    headers.set('X-BAPI-RECV-WINDOW', recvWindow);

    if (method === 'GET') {
      const query = new URLSearchParams(params).toString();
      signaturePayload = timestamp + apiKey + recvWindow + query;
      if (query) {
        url += `?${query}`;
      }
    } else {
      body = JSON.stringify(params);
      signaturePayload = timestamp + apiKey + recvWindow + body;
    }
    
    const signature = await signRequest(signaturePayload, apiSecret);
    headers.set('X-BAPI-SIGN', signature);
  } else {
    // Public request
    const query = new URLSearchParams(params).toString();
    if (query) {
      url += `?${query}`;
    }
  }
  
  try {
    const response = await fetch(url, {
      method,
      headers,
      body,
      cache: 'no-store'
    });

    const data = await response.json();
    if (data.retCode !== 0) {
      throw new Error(`Bybit API Error: ${data.retMsg} (Code: ${data.retCode})`);
    }
    return data.result;
  } catch (error) {
    console.error(`Bybit API Request Failed: ${error instanceof Error ? error.message : String(error)}`);
    throw error;
  }
}

export async function getValidSymbols(
  tradingMode: 'testnet' | 'mainnet',
  apiKey?: string,
  apiSecret?: string
) {
  const result = await bybitRequest('GET', '/v5/market/instruments-info', tradingMode, { category: 'linear' }, apiKey, apiSecret);
  const symbols = result.list
    .filter((s: any) => s.status === 'Trading' && s.quoteCoin === 'USDT')
    .map((s: any) => s.symbol)
    .sort();
  return symbols;
}

export async function getKlines(
  tradingMode: 'testnet' | 'mainnet',
  symbol: string,
  interval: string,
  apiKey?: string,
  apiSecret?: string,
) {
  const result = await bybitRequest('GET', '/v5/market/kline', tradingMode, {
    category: 'linear',
    symbol,
    interval,
    limit: 200,
  }, apiKey, apiSecret);
  return result.list.map((k: any) => ({
      time: parseInt(k[0]),
      open: parseFloat(k[1]),
      high: parseFloat(k[2]),
      low: parseFloat(k[3]),
      close: parseFloat(k[4]),
      volume: parseFloat(k[5]),
    })).reverse();
}

export async function getAccountData(
  apiKey: string,
  apiSecret: string,
  tradingMode: 'testnet' | 'mainnet',
  symbol: string
) {
  const [balance, positions, openOrders, tradeHistory] = await Promise.all([
    bybitRequest('GET', '/v5/account/wallet-balance', tradingMode, { accountType: 'UNIFIED', coin: 'USDT' }, apiKey, apiSecret),
    bybitRequest('GET', '/v5/position/list', tradingMode, { category: 'linear', symbol }, apiKey, apiSecret),
    bybitRequest('GET', '/v5/order/realtime', tradingMode, { category: 'linear', symbol }, apiKey, apiSecret),
    bybitRequest('GET', '/v5/execution/list', tradingMode, { category: 'linear', symbol, limit: 50 }, apiKey, apiSecret)
  ]);

  return {
    balance: balance.list[0]?.coin[0] || null,
    positions: positions.list,
    openOrders: openOrders.list,
    tradeHistory: tradeHistory.list
  }
}

    