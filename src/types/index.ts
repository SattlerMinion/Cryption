// src/types/index.ts
export interface Asset {
  id: string;
  symbol: string;
  name: string;
  price: number;
  previousPrice: number;
  volatility: number;
}

export interface PortfolioItem {
  assetId: string;
  amount: number;
  averageBuyPrice: number;
}

export interface UserState {
  balance: number;
  portfolio: PortfolioItem[];
}