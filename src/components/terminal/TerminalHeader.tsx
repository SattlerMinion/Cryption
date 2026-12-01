import { Link } from 'react-router-dom';
import { ArrowLeft, Star } from 'lucide-react';
import type { TickerStats } from './types';

interface TerminalHeaderProps {
  symbol: string;
  livePrice: number;
  ticker: TickerStats;
  isFav: boolean;
  onToggleFavorite: () => void;
}

export function TerminalHeader({
  symbol,
  livePrice,
  ticker,
  isFav,
  onToggleFavorite,
}: TerminalHeaderProps) {
  const is24hUp = ticker.priceChangePercent >= 0;
  const formatCompact = (num: number) =>
    new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 2 }).format(num);

  return (
    <div className="border-b border-[#1e2329] bg-[#0b0e11] px-4 py-2.5 flex flex-wrap items-center justify-between gap-4 shrink-0">
      <div className="flex items-center gap-4">
        <Link
          to="/"
          className="p-2 rounded-lg bg-[#161a1e] hover:bg-[#1e2329] text-[#848e9c] hover:text-[#f0b90b] transition-colors"
          title="Back to Markets"
        >
          <ArrowLeft className="w-4 h-4" />
        </Link>

        <div className="flex items-center gap-2">
          <span className="text-lg font-bold text-white tracking-tight">{symbol}/USDT</span>
          <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-[#f0b90b]/15 text-[#f0b90b]">
            Spot
          </span>
          <button onClick={onToggleFavorite} className="ml-1 text-[#848e9c] hover:text-[#f0b90b]">
            <Star className={`w-4 h-4 ${isFav ? 'text-[#f0b90b] fill-[#f0b90b]' : ''}`} />
          </button>
        </div>

        <div className="h-6 w-[1px] bg-[#1e2329] hidden sm:block" />

        <div>
          <div className={`text-xl font-mono font-bold leading-none ${is24hUp ? 'text-[#2ebd85]' : 'text-[#f6465d]'}`}>
            {livePrice > 0
              ? `$${livePrice.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 4 })}`
              : '---'}
          </div>
          <div className={`text-[11px] font-mono mt-0.5 ${is24hUp ? 'text-[#2ebd85]' : 'text-[#f6465d]'}`}>
            {is24hUp ? '+' : ''}
            {ticker.priceChange.toFixed(2)} ({is24hUp ? '+' : ''}
            {ticker.priceChangePercent.toFixed(2)}%)
          </div>
        </div>
      </div>

      <div className="flex items-center gap-6 text-xs overflow-x-auto">
        <div>
          <div className="text-[#848e9c] text-[11px]">24h low</div>
          <div className="font-mono text-white mt-0.5">
            {ticker.low24h > 0 ? ticker.low24h.toLocaleString('en-US', { maximumFractionDigits: 2 }) : '---'}
          </div>
        </div>
        <div>
          <div className="text-[#848e9c] text-[11px]">24h high</div>
          <div className="font-mono text-white mt-0.5">
            {ticker.high24h > 0 ? ticker.high24h.toLocaleString('en-US', { maximumFractionDigits: 2 }) : '---'}
          </div>
        </div>
        <div>
          <div className="text-[#848e9c] text-[11px]">24h volume ({symbol})</div>
          <div className="font-mono text-white mt-0.5">
            {ticker.volume24h > 0 ? formatCompact(ticker.volume24h) : '---'}
          </div>
        </div>
        <div className="hidden md:block">
          <div className="text-[#848e9c] text-[11px]">24h turnover (USDT)</div>
          <div className="font-mono text-white mt-0.5">
            {ticker.quoteVolume24h > 0 ? formatCompact(ticker.quoteVolume24h) : '---'}
          </div>
        </div>
      </div>
    </div>
  );
}