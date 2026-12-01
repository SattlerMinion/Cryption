import { describe, it, expect } from 'vitest';
import { calculateDcaEntryPrice, processTrade } from './tradingEngine';
import type { Position } from './tradingEngine';

describe('Trading Engine — Validation', () => {
  it('rejects zero, negative, or NaN USD amounts', () => {
    const resZero = processTrade({
      balance: 10000,
      positions: [],
      symbol: 'BTC',
      type: 'BUY',
      price: 50000,
      usdAmount: 0,
    });
    const resNeg = processTrade({
      balance: 10000,
      positions: [],
      symbol: 'BTC',
      type: 'BUY',
      price: 50000,
      usdAmount: -500,
    });
    const resNaN = processTrade({
      balance: 10000,
      positions: [],
      symbol: 'BTC',
      type: 'BUY',
      price: 50000,
      usdAmount: Number.NaN,
    });

    expect(resZero.ok).toBe(false);
    expect(resNeg.ok).toBe(false);
    expect(resNaN.ok).toBe(false);
  });

  it('rejects BUY when USD amount exceeds available balance', () => {
    const res = processTrade({
      balance: 1000,
      positions: [],
      symbol: 'BTC',
      type: 'BUY',
      price: 50000,
      usdAmount: 1500,
    });

    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.error).toContain('Insufficient USDT');
    }
  });

  it('rejects SELL when user does not hold the asset', () => {
    const res = processTrade({
      balance: 10000,
      positions: [],
      symbol: 'ETH',
      type: 'SELL',
      price: 3000,
      usdAmount: 500,
    });

    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.error).toContain("don't hold any ETH");
    }
  });

  it('rejects SELL when USD amount exceeds held position value', () => {
    const positions: Position[] = [
      { symbol: 'SOL', cryptoAmount: 2, averageEntryPrice: 150 },
    ];

    const res = processTrade({
      balance: 5000,
      positions,
      symbol: 'SOL',
      type: 'SELL',
      price: 200, // Max value = $400
      usdAmount: 500,
    });

    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.error).toContain('Insufficient SOL balance');
    }
  });
});

describe('Trading Engine — DCA Calculations', () => {
  it('calculates exact weighted average entry price across two buys', () => {
    // 0.02 BTC @ $50,000 ($1,000) + 0.02 BTC @ $100,000 ($2,000) = 0.04 BTC @ $75,000 avg
    const avg = calculateDcaEntryPrice(0.02, 50000, 0.02, 2000);
    expect(avg).toBeCloseTo(75000, 6);
  });

  it('opens a new position and deducts balance on first BUY', () => {
    const res = processTrade({
      balance: 10000,
      positions: [],
      symbol: 'BTC',
      type: 'BUY',
      price: 50000,
      usdAmount: 1000,
    });

    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.nextBalance).toBeCloseTo(9000, 6);
      expect(res.nextPositions).toHaveLength(1);
      expect(res.nextPositions[0].cryptoAmount).toBeCloseTo(0.02, 8);
      expect(res.nextPositions[0].averageEntryPrice).toBeCloseTo(50000, 6);
    }
  });

  it('updates average entry price via DCA on subsequent BUY at a different price', () => {
    const firstBuy = processTrade({
      balance: 10000,
      positions: [],
      symbol: 'BTC',
      type: 'BUY',
      price: 50000,
      usdAmount: 1000, // 0.02 BTC
    });
    expect(firstBuy.ok).toBe(true);
    if (!firstBuy.ok) return;

    const secondBuy = processTrade({
      balance: firstBuy.nextBalance,
      positions: firstBuy.nextPositions,
      symbol: 'BTC',
      type: 'BUY',
      price: 100000,
      usdAmount: 1000, // 0.01 BTC -> total 0.03 BTC for $2,000 -> avg $66,666.67
    });

    expect(secondBuy.ok).toBe(true);
    if (secondBuy.ok) {
      expect(secondBuy.nextBalance).toBeCloseTo(8000, 6);
      expect(secondBuy.nextPositions[0].cryptoAmount).toBeCloseTo(0.03, 8);
      expect(secondBuy.nextPositions[0].averageEntryPrice).toBeCloseTo(66666.6667, 3);
    }
  });
});

describe('Trading Engine — SELL & Position Closing', () => {
  it('reduces holdings on partial SELL without altering DCA average entry price', () => {
    const positions: Position[] = [
      { symbol: 'ETH', cryptoAmount: 2, averageEntryPrice: 2500 },
    ];

    const res = processTrade({
      balance: 5000,
      positions,
      symbol: 'ETH',
      type: 'SELL',
      price: 3000,
      usdAmount: 3000, // Sprzedaż dokładnie 1 ETH
    });

    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.nextBalance).toBeCloseTo(8000, 6);
      expect(res.nextPositions).toHaveLength(1);
      expect(res.nextPositions[0].cryptoAmount).toBeCloseTo(1, 8);
      expect(res.nextPositions[0].averageEntryPrice).toBe(2500);
    }
  });

  it('closes and removes the position completely on 100% SELL (floating-point safe)', () => {
    const positions: Position[] = [
      { symbol: 'BTC', cryptoAmount: 0.03333333, averageEntryPrice: 60000 },
    ];

    const res = processTrade({
      balance: 2000,
      positions,
      symbol: 'BTC',
      type: 'SELL',
      price: 60000,
      usdAmount: 2000, // ~100% wartości pozycji
      orderTag: 'TP',
    });

    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.nextPositions).toHaveLength(0);
      expect(res.nextBalance).toBeCloseTo(4000, 2);
      expect(res.trade.orderTag).toBe('TP');
    }
  });
});