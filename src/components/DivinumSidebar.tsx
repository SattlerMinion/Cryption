import { useState, useEffect } from 'react';
import { Clock, BookOpen, Activity } from 'lucide-react';

export function DivinumSidebar() {
  const [time, setTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const hour = time.getHours();

  let canonicalName = '';
  let marketPhase = '';
  let description = '';

  if (hour >= 0 && hour < 6) {
    canonicalName = 'Matutinum';
    marketPhase = 'Asian Session / Night Watch';
    description = 'Midnight to dawn. Market liquidity drops drastically. Dominated by HFT algorithms and the Asian session.';
  } else if (hour >= 6 && hour < 9) {
    canonicalName = 'Laudes';
    marketPhase = 'EU Peak / US Pre-market';
    description = 'Morning prayer. European markets are in full swing. Aggressive positioning before the Wall Street opening bell.';
  } else if (hour >= 9 && hour < 12) {
    canonicalName = 'Tertia';
    marketPhase = 'US Open / High Volatility';
    description = 'Third hour. Wall Street opens (9:30 AM). Peak liquidity and fierce battle between bulls and bears.';
  } else if (hour >= 12 && hour < 15) {
    canonicalName = 'Sexta';
    marketPhase = 'US Midday / EU Close';
    description = 'Sixth hour. European markets close. Midday consolidation in the US with institutional algorithmic trading.';
  } else if (hour >= 15 && hour < 17) {
    canonicalName = 'Nona';
    marketPhase = 'US Close / Settlement';
    description = 'Ninth hour. The final push before the US market closes at 4:00 PM. High volume clearing and settlement phase.';
  } else if (hour >= 17 && hour < 21) {
    canonicalName = 'Vesperae';
    marketPhase = 'US After-hours';
    description = 'Vespers. Traditional exchanges are closed. Temporary volatility drop in crypto before the Asian markets awaken.';
  } else {
    canonicalName = 'Completorium';
    marketPhase = 'Asian Open / Consolidating';
    description = 'Compline. End of the day. Tokyo opens. Crypto enters a nocturnal consolidation zone for Western traders.';
  }

  const timeString = time.toLocaleTimeString('en-US', {
    hour12: false,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });

  return (
    <div className="fixed right-0 top-0 h-screen z-50 flex translate-x-[20rem] hover:translate-x-0 transition-transform duration-500 ease-out drop-shadow-2xl">
      <div className="h-full flex items-center">
        <div className="w-10 bg-[#12151a] border-y border-l border-[#2b3139] rounded-l-xl flex flex-col items-center py-6 gap-5 cursor-help shadow-[-10px_0_15px_-3px_rgba(0,0,0,0.5)]">
          <Clock className="w-4 h-4 text-[#f0b90b]" />
          <span className="[writing-mode:vertical-lr] rotate-180 font-bold text-[#848e9c] tracking-[0.3em] text-xs uppercase">
            {canonicalName}
          </span>
        </div>
      </div>

      <div className="w-[20rem] h-full bg-[#0b0e11]/95 backdrop-blur-xl border-l border-[#2b3139] p-6 flex flex-col">
        <div className="flex items-center gap-3 mb-6 border-b border-[#1e2329] pb-5">
          <BookOpen className="w-6 h-6 text-[#f0b90b]" />
          <div>
            <h2 className="text-white font-bold text-lg leading-tight">Divinum Officium</h2>
            <p className="text-[#848e9c] text-xs font-mono">Temporal Market Engine</p>
          </div>
        </div>

        <div className="mb-6 bg-[#12151a] border border-[#1e2329] p-4 rounded-xl text-center shadow-inner">
          <p className="text-xs text-[#848e9c] mb-1 uppercase tracking-wider font-semibold">Local Time</p>
          <p className="text-3xl font-mono font-bold text-white tracking-widest">{timeString}</p>
        </div>

        <div className="mb-6">
          <p className="text-xs text-[#848e9c] mb-1 uppercase tracking-wider font-semibold">Hora Canonica</p>
          <p className="text-2xl font-serif font-bold text-[#f0b90b] tracking-wide">{canonicalName}</p>
        </div>

        <div className="mb-6">
          <p className="text-xs text-[#848e9c] mb-1 uppercase tracking-wider flex items-center gap-1 font-semibold">
            <Activity className="w-3 h-3 text-[#f0b90b]" /> Market Phase
          </p>
          <p className="text-[#2ebd85] font-bold text-sm">{marketPhase}</p>
        </div>

        <div className="bg-[#12151a] p-4 rounded-lg border border-[#1e2329]">
          <p className="text-sm text-[#eaecef] leading-relaxed">{description}</p>
        </div>

        <div className="mt-auto pt-5 border-t border-[#1e2329] text-xs text-[#848e9c] text-center italic font-serif">
          "Sicut in caelo, et in terra mercado"
        </div>
      </div>
    </div>
  );
}