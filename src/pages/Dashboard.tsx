import { useState, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useMarketEngine } from '../hooks/useMarketEngine';
import { usePortfolio } from '../context/PortfolioContext';
import { ChevronRight, Star, TrendingUp, TrendingDown } from 'lucide-react';

export function Dashboard() {
  const { assets } = useMarketEngine();
  const { balance, positions } = usePortfolio();
  const navigate = useNavigate();

  const [favorites, setFavorites] = useState<string[]>(() =>
    JSON.parse(localStorage.getItem('paper_favorites') || '[]')
  );
  const [activeTab, setActiveTab] = useState<'all' | 'favorites'>('all');

  const toggleFavorite = (symbol: string) => {
    setFavorites((prev) => {
      const newFavs = prev.includes(symbol) ? prev.filter((s) => s !== symbol) : [...prev, symbol];
      localStorage.setItem('paper_favorites', JSON.stringify(newFavs));
      return newFavs;
    });
  };

  let currentCryptoValue = 0;
  let cryptoValue24hAgo = 0;

  positions.forEach((p) => {
    const liveAsset = assets.find((a) => a.symbol === p.symbol);
    const currentPrice = liveAsset?.price || p.averageEntryPrice;
    const changePercent = liveAsset?.priceChangePercent || 0;
    const price24hAgo = currentPrice / (1 + changePercent / 100);

    currentCryptoValue += p.cryptoAmount * currentPrice;
    cryptoValue24hAgo += p.cryptoAmount * price24hAgo;
  });

  const totalNetWorth = balance + currentCryptoValue;
  const netWorth24hAgo = balance + cryptoValue24hAgo;
  const netWorthChangeValue = totalNetWorth - netWorth24hAgo;
  const netWorthChangePercent = netWorth24hAgo === 0 ? 0 : (netWorthChangeValue / netWorth24hAgo) * 100;
  const isNetWorthUp = netWorthChangePercent >= 0;

  const sparklineData = useMemo(() => {
    if (totalNetWorth === 0 || netWorth24hAgo === 0) {
      return { path: 'M0 15 L100 15', fill: 'M0 15 L100 15 L100 30 L0 30 Z' };
    }
    const min = Math.min(netWorth24hAgo, totalNetWorth) * 0.999;
    const max = Math.max(netWorth24hAgo, totalNetWorth) * 1.001;
    const range = max - min || 1;

    const points = Array.from({ length: 20 }).map((_, i) => {
      const progress = i / 19;
      const linearVal = netWorth24hAgo + netWorthChangeValue * progress;
      const noise = Math.sin(i * 13.5) * (range * 0.2);
      const finalVal = linearVal + (i === 0 || i === 19 ? 0 : noise);
      const y = 30 - ((finalVal - min) / range) * 30;
      return `${progress * 100},${y}`;
    });

    const pathString = `M${points[0]} L${points.slice(1).join(' L')}`;
    return { path: pathString, fill: `${pathString} L100 30 L0 30 Z` };
  }, [netWorth24hAgo, totalNetWorth, netWorthChangeValue]);

  const topPositions = [...positions]
    .map((p) => {
      const liveAsset = assets.find((a) => a.symbol === p.symbol);
      const currentPrice = liveAsset?.price || p.averageEntryPrice;
      return { ...p, currentPrice, totalValue: p.cryptoAmount * currentPrice };
    })
    .sort((a, b) => b.totalValue - a.totalValue)
    .slice(0, 3);

  const trendingAssets = [...assets]
    .sort((a, b) => b.priceChangePercent - a.priceChangePercent)
    .slice(0, 3);

  const displayedAssets =
    activeTab === 'favorites' ? assets.filter((a) => favorites.includes(a.symbol)) : assets;

  const formatMoney = (val: number) =>
    new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(val);

  const strokeColor = isNetWorthUp ? '#2ebd85' : '#f6465d';
  const gradientUrl = isNetWorthUp ? 'url(#gradient-up)' : 'url(#gradient-down)';

  return (
    <div className="p-6 lg:p-8 pr-14 max-w-7xl mx-auto text-[#eaecef]">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-10">
        {/* BOX 1: Cash & My Assets */}
        <div className="bg-[#12151a] border border-[#1e2329] rounded-xl p-5 flex flex-col h-full min-h-[280px]">
          <h2 className="text-[#848e9c] font-semibold text-xs uppercase tracking-wider mb-4">
            Cash & Assets
          </h2>

          <div className="mb-4">
            <p className="text-xs text-[#848e9c] mb-1">Available Cash</p>
            <p className="text-2xl font-bold text-white font-mono">{formatMoney(balance)}</p>
          </div>

          <div className="flex-1">
            <p className="text-xs text-[#848e9c] mb-2 border-b border-[#1e2329] pb-1">Top Assets</p>
            {topPositions.length === 0 ? (
              <p className="text-sm text-[#848e9c] italic">No crypto assets yet.</p>
            ) : (
              <div className="space-y-2">
                {topPositions.map((p) => (
                  <div key={p.symbol} className="flex justify-between items-center text-sm">
                    <span className="font-semibold text-white">{p.symbol}</span>
                    <span className="font-mono text-[#2ebd85]">{formatMoney(p.totalValue)}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <Link
            to="/portfolio"
            className="mt-4 flex items-center justify-center w-full py-2 bg-[#161a1e] hover:bg-[#f0b90b] hover:text-[#0b0e11] border border-[#2b3139] hover:border-[#f0b90b] rounded-lg text-xs text-[#eaecef] transition-colors font-bold"
          >
            Show more <ChevronRight className="w-4 h-4 ml-1" />
          </Link>
        </div>

        {/* BOX 2: Total Net Worth */}
        <div className="bg-[#12151a] border border-[#1e2329] rounded-xl p-5 flex flex-col h-full min-h-[280px]">
          <h2 className="text-[#848e9c] font-semibold text-xs uppercase tracking-wider mb-4">
            Total Net Worth
          </h2>

          <div className="mb-6">
            <p className="text-4xl font-bold text-white font-mono mb-2">{formatMoney(totalNetWorth)}</p>
            <div className={`flex items-center gap-2 text-sm font-semibold ${isNetWorthUp ? 'text-[#2ebd85]' : 'text-[#f6465d]'}`}>
              {isNetWorthUp ? <TrendingUp className="w-4 h-4" /> : <TrendingDown className="w-4 h-4" />}
              <span>
                {isNetWorthUp ? '+' : ''}
                {netWorthChangePercent.toFixed(2)}% Today
              </span>
            </div>
          </div>

          <div className="flex-1 w-full flex items-end">
            <svg viewBox="0 0 100 30" className="w-full h-full opacity-90" preserveAspectRatio="none">
              <defs>
                <linearGradient id="gradient-up" x1="0" x2="0" y1="0" y2="1">
                  <stop offset="0%" stopColor="#2ebd85" stopOpacity="0.25" />
                  <stop offset="100%" stopColor="#2ebd85" stopOpacity="0" />
                </linearGradient>
                <linearGradient id="gradient-down" x1="0" x2="0" y1="0" y2="1">
                  <stop offset="0%" stopColor="#f6465d" stopOpacity="0.25" />
                  <stop offset="100%" stopColor="#f6465d" stopOpacity="0" />
                </linearGradient>
              </defs>
              <path
                d={sparklineData.path}
                fill="none"
                stroke={strokeColor}
                strokeWidth="2"
                vectorEffect="non-scaling-stroke"
                strokeLinejoin="round"
                strokeLinecap="round"
              />
              <path d={sparklineData.fill} fill={gradientUrl} stroke="none" />
            </svg>
          </div>
        </div>

        {/* BOX 3: Hot Crypto */}
        <div className="bg-[#12151a] border border-[#1e2329] rounded-xl p-5 flex flex-col h-full min-h-[280px]">
          <h2 className="text-[#848e9c] font-semibold text-xs uppercase tracking-wider mb-4">
            Hot Crypto
          </h2>

          <div className="flex-1 flex flex-col justify-around">
            {trendingAssets.map((asset) => {
              const isUp = asset.priceChangePercent >= 0;
              return (
                <Link
                  key={asset.id}
                  to={`/trade/${asset.symbol}`}
                  className="flex justify-between items-center group hover:bg-[#161a1e] p-2 -mx-2 rounded-lg transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <div className="bg-[#161a1e] border border-[#2b3139] p-2 rounded-lg group-hover:border-[#f0b90b]/50 transition-colors">
                      <TrendingUp className="w-4 h-4 text-[#f0b90b]" />
                    </div>
                    <div>
                      <p className="font-bold text-white group-hover:text-[#f0b90b] transition-colors">
                        {asset.symbol}
                      </p>
                      <p className="text-xs text-[#848e9c]">{asset.name}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-mono text-white text-sm">{formatMoney(asset.price)}</p>
                    <p className={`text-xs font-semibold ${isUp ? 'text-[#2ebd85]' : 'text-[#f6465d]'}`}>
                      {isUp ? '+' : ''}
                      {asset.priceChangePercent.toFixed(2)}%
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </div>

      {/* ZAKŁADKI I TABELA RYNKOWA */}
      <div>
        <div className="border-b border-[#1e2329] pb-3 mb-4 flex gap-6 text-sm font-semibold">
          <span
            onClick={() => setActiveTab('all')}
            className={`cursor-pointer transition-colors pb-3 -mb-[14px] ${
              activeTab === 'all'
                ? 'text-[#f0b90b] border-b-2 border-[#f0b90b]'
                : 'text-[#848e9c] hover:text-white'
            }`}
          >
            Crypto
          </span>
          <span
            onClick={() => setActiveTab('favorites')}
            className={`cursor-pointer transition-colors pb-3 -mb-[14px] ${
              activeTab === 'favorites'
                ? 'text-[#f0b90b] border-b-2 border-[#f0b90b]'
                : 'text-[#848e9c] hover:text-white'
            }`}
          >
            Favorites{' '}
            {favorites.length > 0 && (
              <span className="ml-1 text-xs bg-[#161a1e] text-[#f0b90b] px-2 py-0.5 rounded-full">
                {favorites.length}
              </span>
            )}
          </span>
        </div>

        <div className="overflow-x-auto bg-[#12151a] border border-[#1e2329] rounded-xl">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="text-[#848e9c] text-xs border-b border-[#1e2329]">
                <th className="font-normal py-3.5 px-3 w-10"></th>
                <th className="font-normal py-3.5 px-4">Name</th>
                <th className="font-normal py-3.5 px-4 text-right">Price</th>
                <th className="font-normal py-3.5 px-4 text-right">24h Change</th>
              </tr>
            </thead>
            <tbody>
              {displayedAssets.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-10 text-center text-[#848e9c]">
                    {activeTab === 'favorites' ? 'No favorites added yet.' : 'Loading assets...'}
                  </td>
                </tr>
              ) : (
                displayedAssets.map((asset) => {
                  const isUp = asset.priceChangePercent >= 0;
                  const isFav = favorites.includes(asset.symbol);
                  return (
                    <tr
                      key={asset.id}
                      onClick={() => navigate(`/trade/${asset.symbol}`)}
                      className="border-b border-[#1e2329]/50 hover:bg-[#161a1e] transition-colors cursor-pointer group"
                    >
                      <td
                        className="py-4 px-3 text-center"
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleFavorite(asset.symbol);
                        }}
                      >
                        <Star
                          className={`w-4 h-4 inline-block transition-colors ${
                            isFav
                              ? 'text-[#f0b90b] fill-[#f0b90b]'
                              : 'text-[#474d57] hover:text-[#f0b90b]'
                          }`}
                        />
                      </td>
                      <td className="py-4 px-4">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-white text-base group-hover:text-[#f0b90b] transition-colors">
                            {asset.symbol}
                          </span>
                          <span className="text-xs text-[#848e9c]">{asset.name}</span>
                        </div>
                      </td>
                      <td className="py-4 px-4 text-right">
                        <span className="font-mono text-white text-sm">
                          {asset.price > 0 ? formatMoney(asset.price) : '...'}
                        </span>
                      </td>
                      <td className="py-4 px-4 text-right">
                        <span className={`text-sm font-semibold font-mono ${isUp ? 'text-[#2ebd85]' : 'text-[#f6465d]'}`}>
                          {isUp ? '+' : ''}
                          {asset.priceChangePercent.toFixed(2)}%
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}