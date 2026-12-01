export const TIMEFRAMES = [
  { label: '1m', value: '1m' },
  { label: '5m', value: '5m' },
  { label: '15m', value: '15m' },
  { label: '1h', value: '1h' },
  { label: '4h', value: '4h' },
  { label: '1d', value: '1d' },
];

export interface OrderBookLevel {
  price: number;
  amount: number;
  total: number;
}

export interface RecentTrade {
  id: number;
  price: number;
  amount: number;
  time: string;
  isBuyerMaker: boolean;
}

export interface TickerStats {
  priceChange: number;
  priceChangePercent: number;
  high24h: number;
  low24h: number;
  volume24h: number;
  quoteVolume24h: number;
}