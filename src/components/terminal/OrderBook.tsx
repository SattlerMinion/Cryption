import { useState } from 'react';
import type { OrderBookLevel, RecentTrade } from './types';

interface OrderBookProps {
  asks: OrderBookLevel[];
  bids: OrderBookLevel[];
  recentTrades: RecentTrade[];
  livePrice: number;
  is24hUp: boolean;
  onSelectPrice: (price: number) => void;
}

export function OrderBook({
  asks,
  bids,
  recentTrades,
  livePrice,
  is24hUp,
  onSelectPrice,
}: OrderBookProps) {
  const [bookTab, setBookTab] = useState<'book' | 'trades'>('book');

  const maxAskTotal = asks.length > 0 ? asks[0].total : 1;
  const maxBidTotal = bids.length > 0 ? bids[bids.length - 1].total : 1;
  const totalBookVol = maxAskTotal + maxBidTotal;
  const bidRatio = totalBookVol > 0 ? (maxBidTotal / totalBookVol) * 100 : 50;
  const askRatio = 100 - bidRatio;

  return (
    <div className="lg:col-span-2 border-r border-[#1e2329] flex flex-col min-h-[380px] lg:min-h-0 bg-[#0b0e11]">
      <div className="px-3 border-b border-[#1e2329] flex items-center gap-4 text-xs font-semibold shrink-0">
        <button
          onClick={() => setBookTab('book')}
          className={`py-2.5 border-b-2 transition-colors ${
            bookTab === 'book'
              ? 'border-[#f0b90b] text-white'
              : 'border-transparent text-[#848e9c] hover:text-white'
          }`}
        >
          Order book
        </button>
        <button
          onClick={() => setBookTab('trades')}
          className={`py-2.5 border-b-2 transition-colors ${
            bookTab === 'trades'
              ? 'border-[#f0b90b] text-white'
              : 'border-transparent text-[#848e9c] hover:text-white'
          }`}
        >
          Last trades
        </button>
      </div>

      {bookTab === 'book' ? (
        <div className="flex-1 flex flex-col justify-between p-2 text-[11px] font-mono overflow-hidden">
          <div className="grid grid-cols-3 text-[#848e9c] text-[10px] pb-1 px-1">
            <span>Price(USDT)</span>
            <span className="text-right">Amount</span>
            <span className="text-right">Total</span>
          </div>

          <div className="flex flex-col justify-end space-y-[2px]">
            {asks.map((ask, i) => {
              const depthPct = Math.min(100, (ask.total / maxAskTotal) * 100);
              return (
                <div
                  key={i}
                  onClick={() => onSelectPrice(ask.price)}
                  className="relative grid grid-cols-3 items-center px-1 py-[2px] cursor-pointer hover:bg-[#1e2329]"
                >
                  <div
                    className="absolute right-0 top-0 bottom-0 bg-[#f6465d]/15 pointer-events-none"
                    style={{ width: `${depthPct}%` }}
                  />
                  <span className="text-[#f6465d] relative z-10">{ask.price.toFixed(2)}</span>
                  <span className="text-right text-[#eaecef] relative z-10">{ask.amount.toFixed(4)}</span>
                  <span className="text-right text-[#848e9c] relative z-10">{ask.total.toFixed(2)}</span>
                </div>
              );
            })}
          </div>

          <div className="py-2 px-1 my-1 border-y border-[#1e2329] flex items-center justify-between">
            <span className={`text-base font-bold ${is24hUp ? 'text-[#2ebd85]' : 'text-[#f6465d]'}`}>
              {livePrice > 0 ? livePrice.toFixed(2) : '---'} {is24hUp ? '↑' : '↓'}
            </span>
            <span className="text-[10px] text-[#848e9c]">Spot</span>
          </div>

          <div className="flex flex-col justify-start space-y-[2px]">
            {bids.map((bid, i) => {
              const depthPct = Math.min(100, (bid.total / maxBidTotal) * 100);
              return (
                <div
                  key={i}
                  onClick={() => onSelectPrice(bid.price)}
                  className="relative grid grid-cols-3 items-center px-1 py-[2px] cursor-pointer hover:bg-[#1e2329]"
                >
                  <div
                    className="absolute right-0 top-0 bottom-0 bg-[#2ebd85]/15 pointer-events-none"
                    style={{ width: `${depthPct}%` }}
                  />
                  <span className="text-[#2ebd85] relative z-10">{bid.price.toFixed(2)}</span>
                  <span className="text-right text-[#eaecef] relative z-10">{bid.amount.toFixed(4)}</span>
                  <span className="text-right text-[#848e9c] relative z-10">{bid.total.toFixed(2)}</span>
                </div>
              );
            })}
          </div>

          <div className="pt-2 px-1">
            <div className="flex justify-between text-[10px] mb-1">
              <span className="text-[#2ebd85]">B {bidRatio.toFixed(1)}%</span>
              <span className="text-[#f6465d]">{askRatio.toFixed(1)}% S</span>
            </div>
            <div className="h-1.5 w-full bg-[#f6465d]/40 rounded-full overflow-hidden flex">
              <div className="bg-[#2ebd85] h-full transition-all duration-300" style={{ width: `${bidRatio}%` }} />
            </div>
          </div>
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto p-2 text-[11px] font-mono">
          <div className="grid grid-cols-3 text-[#848e9c] text-[10px] pb-1 px-1">
            <span>Price</span>
            <span className="text-right">Amount</span>
            <span className="text-right">Time</span>
          </div>
          <div className="space-y-[3px]">
            {recentTrades.map((tr, idx) => (
              <div key={`${tr.id}-${idx}`} className="grid grid-cols-3 px-1 py-[2px]">
                <span className={tr.isBuyerMaker ? 'text-[#f6465d]' : 'text-[#2ebd85]'}>
                  {tr.price.toFixed(2)}
                </span>
                <span className="text-right text-[#eaecef]">{tr.amount.toFixed(4)}</span>
                <span className="text-right text-[#848e9c]">{tr.time}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}