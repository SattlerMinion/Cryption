export interface Position {
  symbol: string;
  cryptoAmount: number;
  averageEntryPrice: number;
}

export interface Trade {
  id: string;
  date: number;
  type: 'BUY' | 'SELL';
  symbol: string;
  cryptoAmount: number;
  price: number;
  usdTotal: number;
  orderTag?: 'MARKET' | 'LIMIT' | 'TP' | 'SL';
}

export type TradeResult =
  | {
      ok: true;
      nextBalance: number;
      nextPositions: Position[];
      trade: Trade;
    }
  | {
      ok: false;
      error: string;
    };

/**
 * Oblicza nową średnią cenę zakupu metodą DCA (Dollar-Cost Averaging).
 */
export function calculateDcaEntryPrice(
  existingQty: number,
  existingAvgPrice: number,
  addedQty: number,
  addedUsdCost: number
): number {
  const totalQty = existingQty + addedQty;
  if (totalQty <= 0) return 0;
  const totalCost = existingQty * existingAvgPrice + addedUsdCost;
  return totalCost / totalQty;
}

/**
 * Waliduje i wykonuje pojedynczą transakcję BUY lub SELL bez efektów ubocznych.
 */
export function processTrade(params: {
  balance: number;
  positions: Position[];
  symbol: string;
  type: 'BUY' | 'SELL';
  price: number;
  usdAmount: number;
  orderTag?: 'MARKET' | 'LIMIT' | 'TP' | 'SL';
}): TradeResult {
  const {
    balance,
    positions,
    symbol,
    type,
    price,
    usdAmount,
    orderTag = 'MARKET',
  } = params;

  if (!symbol.trim() || !Number.isFinite(price) || price <= 0 || !Number.isFinite(usdAmount) || usdAmount <= 0) {
    return { ok: false, error: 'Invalid order parameters.' };
  }

  if (type === 'BUY') {
    if (usdAmount > balance + 0.01) {
      return {
        ok: false,
        error: `Insufficient USDT ($${balance.toFixed(2)} available).`,
      };
    }

    const actualUsd = Math.min(usdAmount, balance);
    const boughtCrypto = actualUsd / price;
    const nextBalance = Math.max(0, balance - actualUsd);
    const existing = positions.find((p) => p.symbol === symbol);

    let nextPositions: Position[];
    if (existing) {
      const totalCrypto = existing.cryptoAmount + boughtCrypto;
      const nextAvgPrice = calculateDcaEntryPrice(
        existing.cryptoAmount,
        existing.averageEntryPrice,
        boughtCrypto,
        actualUsd
      );
      nextPositions = positions.map((p) =>
        p.symbol === symbol
          ? { ...p, cryptoAmount: totalCrypto, averageEntryPrice: nextAvgPrice }
          : p
      );
    } else {
      nextPositions = [
        ...positions,
        { symbol, cryptoAmount: boughtCrypto, averageEntryPrice: price },
      ];
    }

    return {
      ok: true,
      nextBalance,
      nextPositions,
      trade: {
        id: crypto.randomUUID(),
        date: Date.now(),
        type: 'BUY',
        symbol,
        cryptoAmount: boughtCrypto,
        price,
        usdTotal: actualUsd,
        orderTag,
      },
    };
  }

  // SELL
  const existing = positions.find((p) => p.symbol === symbol);
  if (!existing || existing.cryptoAmount <= 0) {
    return { ok: false, error: `You don't hold any ${symbol}.` };
  }

  const maxSellUsd = existing.cryptoAmount * price;
  if (usdAmount > maxSellUsd + 0.05) {
    return {
      ok: false,
      error: `Insufficient ${symbol} balance ($${maxSellUsd.toFixed(2)} available).`,
    };
  }

  let soldCrypto = usdAmount / price;
  let actualUsd = usdAmount;

  // Domknięcie pozycji do zera przy sprzedaży ~100% (ochrona przed błędem float)
  if (soldCrypto >= existing.cryptoAmount * 0.9999) {
    soldCrypto = existing.cryptoAmount;
    actualUsd = soldCrypto * price;
  }

  const remainingCrypto = existing.cryptoAmount - soldCrypto;
  const nextBalance = balance + actualUsd;

  const nextPositions =
    remainingCrypto <= 1e-8
      ? positions.filter((p) => p.symbol !== symbol)
      : positions.map((p) =>
          p.symbol === symbol ? { ...p, cryptoAmount: remainingCrypto } : p
        );

  return {
    ok: true,
    nextBalance,
    nextPositions,
    trade: {
      id: crypto.randomUUID(),
      date: Date.now(),
      type: 'SELL',
      symbol,
      cryptoAmount: soldCrypto,
      price,
      usdTotal: actualUsd,
      orderTag,
    },
  };
}