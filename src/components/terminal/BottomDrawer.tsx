import { X } from 'lucide-react';
import type { PendingOrder, Position, Trade } from '../../context/PortfolioContext';

interface BottomDrawerProps {
  symbol: string;
  livePrice: number;
  positions: Position[];
  pendingOrders: PendingOrder[];
  history: Trade[];
  activeTab: 'orders' | 'positions' | 'history';
  onTabChange: (tab: 'orders' | 'positions' | 'history') => void;
  onCancelOrder: (id: string) => void;
}

export function BottomDrawer({
  symbol,
  livePrice,
  positions,
  pendingOrders,
  history,
  activeTab,
  onTabChange,
  onCancelOrder,
}: BottomDrawerProps) {
  const symbolHistory = history.filter((h) => h.symbol === symbol);

  return (
    <div className="h-44 border-t border-[#1e2329] flex flex-col shrink-0 bg-[#0b0e11]">
      <div className="px-4 border-b border-[#1e2329] flex items-center gap-6 text-xs font-semibold">
        <button
          onClick={() => onTabChange('orders')}
          className={`py-2.5 border-b-2 transition-colors ${
            activeTab === 'orders'
              ? 'border-[#f0b90b] text-white'
              : 'border-transparent text-[#848e9c] hover:text-white'
          }`}
        >
          Open orders ({pendingOrders.length})
        </button>
        <button
          onClick={() => onTabChange('positions')}
          className={`py-2.5 border-b-2 transition-colors ${
            activeTab === 'positions'
              ? 'border-[#f0b90b] text-white'
              : 'border-transparent text-[#848e9c] hover:text-white'
          }`}
        >
          Open positions ({positions.length})
        </button>
        <button
          onClick={() => onTabChange('history')}
          className={`py-2.5 border-b-2 transition-colors ${
            activeTab === 'history'
              ? 'border-[#f0b90b] text-white'
              : 'border-transparent text-[#848e9c] hover:text-white'
          }`}
        >
          Order history ({symbolHistory.length})
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-4 py-2 text-xs">
        {activeTab === 'orders' &&
          (pendingOrders.length === 0 ? (
            <div className="h-full flex items-center justify-center text-[#848e9c]">
              No active Limit or TP/SL orders
            </div>
          ) : (
            <table className="w-full text-left">
              <thead>
                <tr className="text-[#848e9c] border-b border-[#1e2329]/60">
                  <th className="py-1.5 font-normal">Pair</th>
                  <th className="py-1.5 font-normal">Type</th>
                  <th className="py-1.5 font-normal text-right">Trigger Price</th>
                  <th className="py-1.5 font-normal text-right">Size</th>
                  <th className="py-1.5 font-normal text-right">Cancel</th>
                </tr>
              </thead>
              <tbody>
                {pendingOrders.map((ord) => {
                  const badgeClass =
                    ord.orderType === 'TAKE_PROFIT'
                      ? 'bg-[#2ebd85]/15 text-[#2ebd85]'
                      : ord.orderType === 'STOP_LOSS'
                      ? 'bg-[#f6465d]/15 text-[#f6465d]'
                      : 'bg-[#f0b90b]/15 text-[#f0b90b]';

                  const label =
                    ord.orderType === 'TAKE_PROFIT'
                      ? 'TP'
                      : ord.orderType === 'STOP_LOSS'
                      ? 'SL'
                      : `LIMIT ${ord.side}`;

                  return (
                    <tr key={ord.id} className="border-b border-[#1e2329]/30">
                      <td className="py-2 font-bold text-white">{ord.symbol}/USDT</td>
                      <td className="py-2">
                        <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${badgeClass}`}>
                          {label}
                        </span>
                        {ord.groupId && (
                          <span className="ml-1.5 text-[10px] text-[#848e9c] border border-[#2b3139] px-1 rounded">
                            OCO
                          </span>
                        )}
                      </td>
                      <td className="py-2 font-mono text-right text-white">
                        ${ord.triggerPrice.toFixed(2)}
                      </td>
                      <td className="py-2 font-mono text-right text-[#eaecef]">
                        {ord.cryptoAmount
                          ? `${ord.cryptoAmount.toFixed(5)} ${ord.symbol}`
                          : `$${(ord.usdAmount || 0).toFixed(2)}`}
                      </td>
                      <td className="py-2 text-right">
                        <button
                          onClick={() => onCancelOrder(ord.id)}
                          className="text-[#848e9c] hover:text-[#f6465d]"
                          title="Cancel order"
                        >
                          <X className="w-3.5 h-3.5 inline" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          ))}

        {activeTab === 'positions' &&
          (positions.length === 0 ? (
            <div className="h-full flex items-center justify-center text-[#848e9c]">No open positions</div>
          ) : (
            <table className="w-full text-left">
              <thead>
                <tr className="text-[#848e9c] border-b border-[#1e2329]/60">
                  <th className="py-1.5 font-normal">Asset</th>
                  <th className="py-1.5 font-normal text-right">Size</th>
                  <th className="py-1.5 font-normal text-right">Entry Price</th>
                  <th className="py-1.5 font-normal text-right">Est. Value</th>
                </tr>
              </thead>
              <tbody>
                {positions.map((pos) => (
                  <tr key={pos.symbol} className="border-b border-[#1e2329]/30">
                    <td className="py-2 font-bold text-white">{pos.symbol}</td>
                    <td className="py-2 font-mono text-right">{pos.cryptoAmount.toFixed(6)}</td>
                    <td className="py-2 font-mono text-right">${pos.averageEntryPrice.toFixed(2)}</td>
                    <td className="py-2 font-mono text-right text-[#2ebd85]">
                      $
                      {(
                        pos.cryptoAmount *
                        (pos.symbol === symbol && livePrice > 0 ? livePrice : pos.averageEntryPrice)
                      ).toFixed(2)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ))}

        {activeTab === 'history' &&
          (symbolHistory.length === 0 ? (
            <div className="h-full flex items-center justify-center text-[#848e9c]">
              No trades for {symbol} yet
            </div>
          ) : (
            <table className="w-full text-left">
              <thead>
                <tr className="text-[#848e9c] border-b border-[#1e2329]/60">
                  <th className="py-1.5 font-normal">Side</th>
                  <th className="py-1.5 font-normal text-right">Amount</th>
                  <th className="py-1.5 font-normal text-right">Fill Price</th>
                  <th className="py-1.5 font-normal text-right">Total</th>
                </tr>
              </thead>
              <tbody>
                {symbolHistory.slice(0, 10).map((t) => (
                  <tr key={t.id} className="border-b border-[#1e2329]/30">
                    <td className={`py-1.5 font-semibold ${t.type === 'BUY' ? 'text-[#2ebd85]' : 'text-[#f6465d]'}`}>
                      {t.type}{' '}
                      {t.orderTag && t.orderTag !== 'MARKET' && (
                        <span className="text-[10px] text-[#848e9c] font-normal">({t.orderTag})</span>
                      )}
                    </td>
                    <td className="py-1.5 font-mono text-right">{t.cryptoAmount.toFixed(6)}</td>
                    <td className="py-1.5 font-mono text-right">${t.price.toFixed(2)}</td>
                    <td className="py-1.5 font-mono text-right text-white">${t.usdTotal.toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ))}
      </div>
    </div>
  );
}