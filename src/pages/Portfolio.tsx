import { usePortfolio } from '../context/PortfolioContext';
import { useMarketEngine } from '../hooks/useMarketEngine';
import {
  Briefcase,
  History,
  Wallet,
  PieChart,
  TrendingUp,
  TrendingDown,
  ArrowUpRight,
  ArrowDownRight,
} from 'lucide-react';
import { Link } from 'react-router-dom';

export function Portfolio() {
  const { balance, positions, history } = usePortfolio();
  const { assets } = useMarketEngine();

  let totalInvested = 0;
  let currentCryptoValue = 0;

  const positionsWithLiveStats = positions.map((p) => {
    const liveAsset = assets.find((a) => a.symbol === p.symbol);
    const currentPrice = liveAsset?.price || p.averageEntryPrice;

    const invested = p.cryptoAmount * p.averageEntryPrice;
    const currentValue = p.cryptoAmount * currentPrice;
    const pnlValue = currentValue - invested;
    const pnlPercent = invested > 0 ? (pnlValue / invested) * 100 : 0;

    totalInvested += invested;
    currentCryptoValue += currentValue;

    return { ...p, currentPrice, currentValue, pnlValue, pnlPercent };
  });

  const totalNetWorth = balance + currentCryptoValue;
  const totalUnrealizedPnL = currentCryptoValue - totalInvested;
  const totalPnLPercent = totalInvested > 0 ? (totalUnrealizedPnL / totalInvested) * 100 : 0;
  const isTotalUp = totalUnrealizedPnL >= 0;

  const formatMoney = (val: number) =>
    new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(val);
  const formatDate = (timestamp: number) =>
    new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    }).format(new Date(timestamp));

  return (
    <div className="p-6 lg:p-8 pr-14 max-w-7xl mx-auto text-[#eaecef]">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-white tracking-tight flex items-center gap-3">
          <Briefcase className="w-7 h-7 text-[#f0b90b]" />
          My Portfolio
        </h1>
        <p className="text-[#848e9c] text-sm mt-1">Manage your assets and track your performance.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-10">
        <div className="bg-[#12151a] border border-[#1e2329] rounded-xl p-6 relative overflow-hidden">
          <div className="absolute -right-6 -top-6 w-32 h-32 bg-[#f0b90b]/10 blur-3xl rounded-full" />
          <div className="relative z-10">
            <h2 className="text-[#848e9c] font-semibold text-xs uppercase tracking-wider mb-2">
              Total Net Worth
            </h2>
            <p className="text-4xl font-bold text-white font-mono mb-2">{formatMoney(totalNetWorth)}</p>
            <div className="flex items-center gap-4 mt-4 text-sm font-medium border-t border-[#1e2329] pt-4">
              <div className="flex items-center gap-2">
                <Wallet className="w-4 h-4 text-[#f0b90b]" />
                <span className="text-[#848e9c]">
                  Cash: <span className="text-white font-mono">{formatMoney(balance)}</span>
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-[#12151a] border border-[#1e2329] rounded-xl p-6">
          <h2 className="text-[#848e9c] font-semibold text-xs uppercase tracking-wider mb-2">
            Total Invested (Crypto)
          </h2>
          <p className="text-3xl font-bold text-white font-mono mb-2">{formatMoney(totalInvested)}</p>
          <div className="flex items-center gap-2 mt-5 text-sm font-medium border-t border-[#1e2329] pt-4">
            <PieChart className="w-4 h-4 text-[#2ebd85]" />
            <span className="text-[#848e9c]">
              Live Value: <span className="text-[#2ebd85] font-mono">{formatMoney(currentCryptoValue)}</span>
            </span>
          </div>
        </div>

        <div
          className={`bg-[#12151a] border rounded-xl p-6 ${
            isTotalUp ? 'border-[#2ebd85]/30' : 'border-[#f6465d]/30'
          }`}
        >
          <h2 className="text-[#848e9c] font-semibold text-xs uppercase tracking-wider mb-2">
            Unrealized PnL
          </h2>
          <p className={`text-4xl font-bold font-mono mb-2 ${isTotalUp ? 'text-[#2ebd85]' : 'text-[#f6465d]'}`}>
            {isTotalUp ? '+' : ''}
            {formatMoney(totalUnrealizedPnL)}
          </p>
          <div
            className={`flex items-center gap-2 mt-4 text-sm font-bold border-t border-[#1e2329] pt-4 ${
              isTotalUp ? 'text-[#2ebd85]' : 'text-[#f6465d]'
            }`}
          >
            {isTotalUp ? <TrendingUp className="w-4 h-4" /> : <TrendingDown className="w-4 h-4" />}
            <span>
              {isTotalUp ? '+' : ''}
              {totalPnLPercent.toFixed(2)}% All-Time
            </span>
          </div>
        </div>
      </div>

      {/* OPEN POSITIONS */}
      <div className="mb-10">
        <h2 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
          <PieChart className="w-5 h-5 text-[#f0b90b]" />
          Open Positions
        </h2>

        <div className="bg-[#12151a] border border-[#1e2329] rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="text-[#848e9c] text-xs border-b border-[#1e2329] bg-[#161a1e]/60">
                  <th className="font-semibold py-3.5 px-6">Asset</th>
                  <th className="font-semibold py-3.5 px-6 text-right">Holdings</th>
                  <th className="font-semibold py-3.5 px-6 text-right">Avg. Entry Price</th>
                  <th className="font-semibold py-3.5 px-6 text-right">Current Price</th>
                  <th className="font-semibold py-3.5 px-6 text-right">Unrealized PnL</th>
                </tr>
              </thead>
              <tbody>
                {positionsWithLiveStats.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-12 text-center text-[#848e9c]">
                      You don't hold any crypto yet. Go to the dashboard and make a trade!
                    </td>
                  </tr>
                ) : (
                  positionsWithLiveStats.map((p) => {
                    const isUp = p.pnlValue >= 0;
                    return (
                      <tr key={p.symbol} className="border-b border-[#1e2329]/50 hover:bg-[#161a1e] transition-colors">
                        <td className="py-4 px-6">
                          <Link
                            to={`/trade/${p.symbol}`}
                            className="font-bold text-white text-base hover:text-[#f0b90b] transition-colors"
                          >
                            {p.symbol}
                          </Link>
                        </td>
                        <td className="py-4 px-6 text-right">
                          <div className="flex flex-col items-end">
                            <span className="font-mono text-white">{p.cryptoAmount.toFixed(6)}</span>
                            <span className="text-xs text-[#848e9c] font-mono">{formatMoney(p.currentValue)}</span>
                          </div>
                        </td>
                        <td className="py-4 px-6 text-right font-mono text-[#eaecef]">
                          {formatMoney(p.averageEntryPrice)}
                        </td>
                        <td className="py-4 px-6 text-right font-mono text-white">
                          {formatMoney(p.currentPrice)}
                        </td>
                        <td className="py-4 px-6 text-right">
                          <div className={`flex flex-col items-end ${isUp ? 'text-[#2ebd85]' : 'text-[#f6465d]'}`}>
                            <span className="font-bold font-mono">
                              {isUp ? '+' : ''}
                              {formatMoney(p.pnlValue)}
                            </span>
                            <span className="text-xs font-semibold">
                              {isUp ? '+' : ''}
                              {p.pnlPercent.toFixed(2)}%
                            </span>
                          </div>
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

      {/* TRADE HISTORY */}
      <div>
        <h2 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
          <History className="w-5 h-5 text-[#f0b90b]" />
          Trade History
        </h2>

        <div className="bg-[#12151a] border border-[#1e2329] rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="text-[#848e9c] text-xs border-b border-[#1e2329] bg-[#161a1e]/60">
                  <th className="font-semibold py-3.5 px-6">Date</th>
                  <th className="font-semibold py-3.5 px-6">Action</th>
                  <th className="font-semibold py-3.5 px-6">Asset</th>
                  <th className="font-semibold py-3.5 px-6 text-right">Amount (Crypto)</th>
                  <th className="font-semibold py-3.5 px-6 text-right">Fill Price</th>
                  <th className="font-semibold py-3.5 px-6 text-right">Total (USD)</th>
                </tr>
              </thead>
              <tbody>
                {history.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-[#848e9c]">
                      No trades executed yet.
                    </td>
                  </tr>
                ) : (
                  history.map((trade) => {
                    const isBuy = trade.type === 'BUY';
                    return (
                      <tr key={trade.id} className="border-b border-[#1e2329]/50 hover:bg-[#161a1e] transition-colors">
                        <td className="py-4 px-6 text-sm text-[#848e9c]">{formatDate(trade.date)}</td>
                        <td className="py-4 px-6">
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-bold ${
                              isBuy ? 'bg-[#2ebd85]/15 text-[#2ebd85]' : 'bg-[#f6465d]/15 text-[#f6465d]'
                            }`}
                          >
                            {isBuy ? <ArrowDownRight className="w-3 h-3" /> : <ArrowUpRight className="w-3 h-3" />}
                            {trade.type}
                            {trade.orderTag && trade.orderTag !== 'MARKET' && ` (${trade.orderTag})`}
                          </span>
                        </td>
                        <td className="py-4 px-6 font-bold text-white">{trade.symbol}</td>
                        <td className="py-4 px-6 text-right font-mono text-[#eaecef]">
                          {trade.cryptoAmount.toFixed(6)}
                        </td>
                        <td className="py-4 px-6 text-right font-mono text-[#eaecef]">
                          {formatMoney(trade.price)}
                        </td>
                        <td className="py-4 px-6 text-right font-mono font-bold text-white">
                          {formatMoney(trade.usdTotal)}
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
    </div>
  );
} 