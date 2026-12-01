import { useState, useEffect } from 'react';
import { usePortfolio } from '../../context/PortfolioContext';

interface OrderPanelProps {
  symbol: string;
  livePrice: number;
  cryptoBalance: number;
  cryptoValue: number;
  clickedBookPrice: { price: number; nonce: number } | null;
  onOrderCreated: () => void;
}

export function OrderPanel({
  symbol,
  livePrice,
  cryptoBalance,
  cryptoValue,
  clickedBookPrice,
  onOrderCreated,
}: OrderPanelProps) {
  const { balance, executeTrade, placePendingOrder, placeTpslPair, notify } = usePortfolio();

  const [orderSide, setOrderSide] = useState<'BUY' | 'SELL'>('BUY');
  const [orderType, setOrderType] = useState<'MARKET' | 'LIMIT' | 'TPSL'>('MARKET');
  const [limitPriceInput, setLimitPriceInput] = useState<string>('');
  const [usdAmountInput, setUsdAmountInput] = useState<string>('1000');
  const [selectedPct, setSelectedPct] = useState<number | null>(null);

  const [attachTpsl, setAttachTpsl] = useState<boolean>(false);
  const [tpPriceInput, setTpPriceInput] = useState<string>('');
  const [slPriceInput, setSlPriceInput] = useState<string>('');
  const [tpslCryptoInput, setTpslCryptoInput] = useState<string>('');

  // Gdy user kliknie cenę w OrderBooku -> przełączamy na Limit i wpisujemy cenę
  useEffect(() => {
    if (!clickedBookPrice) return;
    setOrderType('LIMIT');
    setLimitPriceInput(clickedBookPrice.price.toFixed(2));
  }, [clickedBookPrice]);

  useEffect(() => {
    if (orderType === 'LIMIT' && livePrice > 0 && !limitPriceInput) {
      setLimitPriceInput(livePrice.toFixed(2));
    }
  }, [orderType, livePrice, limitPriceInput]);

  useEffect(() => {
    setLimitPriceInput('');
    setTpPriceInput('');
    setSlPriceInput('');
    setTpslCryptoInput('');
  }, [symbol]);

  const handlePercentageSelect = (pct: number) => {
    setSelectedPct(pct);
    if (orderType === 'TPSL') {
      setTpslCryptoInput((cryptoBalance * (pct / 100)).toFixed(6));
      return;
    }
    const maxUsd = orderSide === 'BUY' ? balance : cryptoValue;
    setUsdAmountInput((maxUsd * (pct / 100)).toFixed(2));
  };

  const validateTpslPrices = (refPrice: number, tpVal?: number, slVal?: number): boolean => {
    if (tpVal !== undefined && tpVal <= refPrice) {
      notify('error', `Take Profit ($${tpVal}) must be higher than current price ($${refPrice.toFixed(2)}).`);
      return false;
    }
    if (slVal !== undefined && slVal >= refPrice) {
      notify('error', `Stop Loss ($${slVal}) must be lower than current price ($${refPrice.toFixed(2)}).`);
      return false;
    }
    return true;
  };

  const handlePlaceOrder = () => {
    if (livePrice <= 0) {
      notify('error', 'Waiting for live market price...');
      return;
    }

    if (orderType === 'TPSL') {
      const qty = parseFloat(tpslCryptoInput);
      const tpVal = tpPriceInput ? parseFloat(tpPriceInput) : undefined;
      const slVal = slPriceInput ? parseFloat(slPriceInput) : undefined;

      if (isNaN(qty) || qty <= 0) {
        notify('error', `Enter a valid ${symbol} amount to protect.`);
        return;
      }
      if (qty > cryptoBalance + 1e-6) {
        notify('error', `Insufficient ${symbol} balance (${cryptoBalance.toFixed(6)} available).`);
        return;
      }
      if (!tpVal && !slVal) {
        notify('error', 'Enter at least a Take Profit or Stop Loss price.');
        return;
      }
      if (!validateTpslPrices(livePrice, tpVal, slVal)) return;

      placeTpslPair({
        symbol,
        cryptoAmount: Math.min(qty, cryptoBalance),
        tpPrice: tpVal,
        slPrice: slVal,
      });

      onOrderCreated();
      notify('success', `${tpVal && slVal ? 'OCO TP/SL' : tpVal ? 'Take Profit' : 'Stop Loss'} placed for ${symbol}.`);
      setTpPriceInput('');
      setSlPriceInput('');
      setSelectedPct(null);
      return;
    }

    const usdAmount = parseFloat(usdAmountInput);
    if (isNaN(usdAmount) || usdAmount <= 0) {
      notify('error', 'Enter a valid USD amount.');
      return;
    }
    if (orderSide === 'BUY' && usdAmount > balance + 0.01) {
      notify('error', `Insufficient USDT balance ($${balance.toFixed(2)} available).`);
      return;
    }
    if (orderSide === 'SELL' && usdAmount > cryptoValue + 0.05) {
      notify('error', `Insufficient ${symbol} balance ($${cryptoValue.toFixed(2)} available).`);
      return;
    }

    if (orderType === 'MARKET') {
      let tpVal: number | undefined;
      let slVal: number | undefined;

      if (orderSide === 'BUY' && attachTpsl) {
        tpVal = tpPriceInput ? parseFloat(tpPriceInput) : undefined;
        slVal = slPriceInput ? parseFloat(slPriceInput) : undefined;
        if (!tpVal && !slVal) {
          notify('error', 'Enter TP or SL price, or uncheck TP/SL.');
          return;
        }
        if (!validateTpslPrices(livePrice, tpVal, slVal)) return;
      }

      const ok = executeTrade(symbol, orderSide, livePrice, usdAmount, 'MARKET');
      if (!ok) return;

      const boughtQty = usdAmount / livePrice;
      if (orderSide === 'BUY' && attachTpsl && (tpVal || slVal)) {
        placeTpslPair({ symbol, cryptoAmount: boughtQty, tpPrice: tpVal, slPrice: slVal });
        onOrderCreated();
        notify('success', `Bought ${boughtQty.toFixed(6)} ${symbol} @ $${livePrice.toFixed(2)} + TP/SL active`);
        setTpPriceInput('');
        setSlPriceInput('');
      } else {
        notify(
          'success',
          `${orderSide === 'BUY' ? 'Bought' : 'Sold'} ${boughtQty.toFixed(6)} ${symbol} @ $${livePrice.toFixed(2)}`
        );
      }
      setSelectedPct(null);
    } else {
      const targetPrice = parseFloat(limitPriceInput);
      if (isNaN(targetPrice) || targetPrice <= 0) {
        notify('error', 'Enter a valid Limit price.');
        return;
      }

      placePendingOrder({
        symbol,
        side: orderSide,
        orderType: 'LIMIT',
        triggerPrice: targetPrice,
        usdAmount,
      });

      onOrderCreated();
      notify('success', `Limit ${orderSide} placed @ $${targetPrice.toFixed(2)}`);
    }
  };

  const estCryptoAmount = livePrice > 0 ? (parseFloat(usdAmountInput) || 0) / livePrice : 0;

  return (
    <div className="lg:col-span-3 p-4 flex flex-col justify-between bg-[#0b0e11] overflow-y-auto">
      <div>
        {orderType !== 'TPSL' && (
          <div className="grid grid-cols-2 bg-[#161a1e] p-1 rounded-lg mb-4">
            <button
              onClick={() => {
                setOrderSide('BUY');
                setSelectedPct(null);
              }}
              className={`py-2 rounded-md text-sm font-bold transition-colors ${
                orderSide === 'BUY' ? 'bg-[#2ebd85] text-[#0b0e11]' : 'text-[#848e9c] hover:text-white'
              }`}
            >
              Buy
            </button>
            <button
              onClick={() => {
                setOrderSide('SELL');
                setSelectedPct(null);
              }}
              className={`py-2 rounded-md text-sm font-bold transition-colors ${
                orderSide === 'SELL' ? 'bg-[#f6465d] text-white' : 'text-[#848e9c] hover:text-white'
              }`}
            >
              Sell
            </button>
          </div>
        )}

        <div className="flex items-center gap-5 border-b border-[#1e2329] pb-2 mb-4 text-xs font-semibold">
          {(['MARKET', 'LIMIT', 'TPSL'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => {
                setOrderType(tab);
                setSelectedPct(null);
                if (tab === 'TPSL' && cryptoBalance > 0 && !tpslCryptoInput) {
                  setTpslCryptoInput(cryptoBalance.toFixed(6));
                }
              }}
              className={orderType === tab ? 'text-[#f0b90b]' : 'text-[#848e9c] hover:text-white'}
            >
              {tab === 'MARKET' ? 'Market' : tab === 'LIMIT' ? 'Limit' : 'TP/SL'}
            </button>
          ))}
        </div>

        {orderType === 'TPSL' ? (
          <div className="space-y-3 mb-4">
            <div>
              <label className="block text-[11px] text-[#2ebd85] mb-1">Take Profit Trigger (USDT)</label>
              <div className="bg-[#161a1e] border border-[#2b3139] focus-within:border-[#2ebd85] rounded-lg px-3 py-2 flex items-center">
                <input
                  type="number"
                  value={tpPriceInput}
                  onChange={(e) => setTpPriceInput(e.target.value)}
                  className="w-full bg-transparent text-white font-mono text-sm outline-none appearance-none [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                  placeholder={livePrice > 0 ? `> ${(livePrice * 1.05).toFixed(2)}` : 'Optional'}
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] text-[#f6465d] mb-1">Stop Loss Trigger (USDT)</label>
              <div className="bg-[#161a1e] border border-[#2b3139] focus-within:border-[#f6465d] rounded-lg px-3 py-2 flex items-center">
                <input
                  type="number"
                  value={slPriceInput}
                  onChange={(e) => setSlPriceInput(e.target.value)}
                  className="w-full bg-transparent text-white font-mono text-sm outline-none appearance-none [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                  placeholder={livePrice > 0 ? `< ${(livePrice * 0.95).toFixed(2)}` : 'Optional'}
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] text-[#848e9c] mb-1">Amount ({symbol})</label>
              <div className="bg-[#161a1e] border border-[#2b3139] focus-within:border-[#f0b90b] rounded-lg px-3 py-2 flex items-center justify-between">
                <input
                  type="number"
                  value={tpslCryptoInput}
                  onChange={(e) => {
                    setTpslCryptoInput(e.target.value);
                    setSelectedPct(null);
                  }}
                  className="w-full bg-transparent text-white font-mono text-sm outline-none appearance-none [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                  placeholder="0.000000"
                />
                <span className="text-xs font-semibold text-[#848e9c] ml-2">{symbol}</span>
              </div>
            </div>
          </div>
        ) : (
          <>
            <div className="mb-3">
              <label className="block text-[11px] text-[#848e9c] mb-1">Price (USDT)</label>
              {orderType === 'MARKET' ? (
                <div className="bg-[#161a1e] border border-[#1e2329] rounded-lg px-3 py-2.5 text-sm font-mono text-[#848e9c] flex justify-between items-center">
                  <span>Market Price</span>
                  <span className="text-xs">≈ ${livePrice > 0 ? livePrice.toFixed(2) : '---'}</span>
                </div>
              ) : (
                <div className="bg-[#161a1e] border border-[#2b3139] focus-within:border-[#f0b90b] rounded-lg px-3 py-2 flex items-center justify-between">
                  <input
                    type="number"
                    value={limitPriceInput}
                    onChange={(e) => setLimitPriceInput(e.target.value)}
                    className="w-full bg-transparent text-white font-mono text-sm outline-none appearance-none [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                    placeholder="Target price"
                  />
                  <button
                    onClick={() => livePrice > 0 && setLimitPriceInput(livePrice.toFixed(2))}
                    className="text-[11px] font-bold bg-[#2b3139] hover:bg-[#f0b90b] hover:text-[#0b0e11] text-white px-2 py-0.5 rounded ml-2 transition-colors"
                  >
                    BBO
                  </button>
                </div>
              )}
            </div>

            <div className="mb-3">
              <label className="block text-[11px] text-[#848e9c] mb-1">Total (USDT)</label>
              <div className="bg-[#161a1e] border border-[#2b3139] focus-within:border-[#f0b90b] rounded-lg px-3 py-2 flex items-center justify-between">
                <input
                  type="number"
                  value={usdAmountInput}
                  onChange={(e) => {
                    setUsdAmountInput(e.target.value);
                    setSelectedPct(null);
                  }}
                  className="w-full bg-transparent text-white font-mono text-sm outline-none appearance-none [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                  placeholder="Amount in USDT"
                />
                <span className="text-xs font-semibold text-[#848e9c] ml-2">USDT</span>
              </div>
            </div>
          </>
        )}

        <div className="mb-4 grid grid-cols-5 gap-1.5">
          {[0, 25, 50, 75, 100].map((pct) => (
            <button
              key={pct}
              onClick={() => handlePercentageSelect(pct)}
              className={`py-1 rounded text-[11px] font-mono border transition-colors ${
                selectedPct === pct
                  ? 'bg-[#f0b90b]/15 border-[#f0b90b] text-[#f0b90b] font-bold'
                  : 'bg-[#161a1e] border-[#1e2329] text-[#848e9c] hover:border-[#474d57] hover:text-white'
              }`}
            >
              {pct}%
            </button>
          ))}
        </div>

        {orderType === 'MARKET' && orderSide === 'BUY' && (
          <div className="mb-4">
            <label className="flex items-center gap-2 text-xs text-[#eaecef] cursor-pointer select-none">
              <input
                type="checkbox"
                checked={attachTpsl}
                onChange={(e) => setAttachTpsl(e.target.checked)}
                className="accent-[#f0b90b] w-3.5 h-3.5 rounded cursor-pointer"
              />
              <span>TP/SL (OCO Protection)</span>
            </label>

            {attachTpsl && (
              <div className="grid grid-cols-2 gap-2 mt-2.5">
                <div>
                  <span className="block text-[10px] text-[#2ebd85] mb-1">Take Profit</span>
                  <input
                    type="number"
                    value={tpPriceInput}
                    onChange={(e) => setTpPriceInput(e.target.value)}
                    placeholder={livePrice > 0 ? `> ${livePrice.toFixed(0)}` : 'TP'}
                    className="w-full bg-[#161a1e] border border-[#2b3139] focus:border-[#2ebd85] rounded-lg px-2.5 py-1.5 text-xs font-mono text-white outline-none appearance-none [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                  />
                </div>
                <div>
                  <span className="block text-[10px] text-[#f6465d] mb-1">Stop Loss</span>
                  <input
                    type="number"
                    value={slPriceInput}
                    onChange={(e) => setSlPriceInput(e.target.value)}
                    placeholder={livePrice > 0 ? `< ${livePrice.toFixed(0)}` : 'SL'}
                    className="w-full bg-[#161a1e] border border-[#2b3139] focus:border-[#f6465d] rounded-lg px-2.5 py-1.5 text-xs font-mono text-white outline-none appearance-none [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                  />
                </div>
              </div>
            )}
          </div>
        )}

        <div className="bg-[#12151a] border border-[#1e2329] rounded-lg p-3 mb-4 space-y-1.5 text-xs">
          {orderType !== 'TPSL' && (
            <div className="flex justify-between">
              <span className="text-[#848e9c]">Est. {symbol}</span>
              <span className="font-mono text-white font-semibold">
                {estCryptoAmount.toFixed(6)} {symbol}
              </span>
            </div>
          )}
          <div className="flex justify-between">
            <span className="text-[#848e9c]">Available</span>
            <span className="font-mono text-white">
              {orderType === 'TPSL' || orderSide === 'SELL'
                ? `${cryptoBalance.toFixed(6)} ${symbol}`
                : `$${balance.toFixed(2)} USDT`}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#848e9c]">Position Value</span>
            <span className="font-mono text-[#848e9c]">${cryptoValue.toFixed(2)}</span>
          </div>
        </div>
      </div>

      <button
        onClick={handlePlaceOrder}
        className={`w-full py-3.5 rounded-full font-bold text-sm tracking-wide transition-opacity hover:opacity-90 shadow-lg ${
          orderType === 'TPSL'
            ? 'bg-[#f0b90b] text-[#0b0e11]'
            : orderSide === 'BUY'
            ? 'bg-[#2ebd85] text-[#0b0e11]'
            : 'bg-[#f6465d] text-white'
        }`}
      >
        {orderType === 'TPSL'
          ? `Set TP/SL for ${symbol}`
          : orderSide === 'BUY'
          ? `Buy ${symbol}`
          : `Sell ${symbol}`}
      </button>
    </div>
  );
}