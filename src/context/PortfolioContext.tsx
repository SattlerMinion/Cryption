import {
  createContext,
  useContext,
  useState,
  useEffect,
  useRef,
  useMemo,
  useCallback,
} from 'react';
import type { ReactNode } from 'react';
import { CheckCircle2, AlertCircle } from 'lucide-react';
import { processTrade } from '../core/tradingEngine';
import type { Position, Trade } from '../core/tradingEngine';
export type { Position, Trade };

export interface PendingOrder {
  id: string;
  groupId?: string; // Wspólne ID dla par OCO (Take Profit + Stop Loss)
  symbol: string;
  side: 'BUY' | 'SELL';
  orderType: 'LIMIT' | 'TAKE_PROFIT' | 'STOP_LOSS';
  triggerPrice: number;
  usdAmount?: number;    // Używane przy zleceniach LIMIT
  cryptoAmount?: number; // Używane przy TP/SL (zamyka dokładną ilość krypto)
  createdAt: number;
}

interface ToastMessage {
  type: 'success' | 'error';
  message: string;
}

interface PortfolioContextType {
  balance: number;
  positions: Position[];
  history: Trade[];
  pendingOrders: PendingOrder[];
  executeTrade: (
    symbol: string,
    type: 'BUY' | 'SELL',
    price: number,
    usdAmount: number,
    orderTag?: 'MARKET' | 'LIMIT' | 'TP' | 'SL'
  ) => boolean;
  placePendingOrder: (order: Omit<PendingOrder, 'id' | 'createdAt'>) => void;
  placeTpslPair: (params: {
    symbol: string;
    cryptoAmount: number;
    tpPrice?: number;
    slPrice?: number;
  }) => void;
  cancelPendingOrder: (orderId: string) => void;
  notify: (type: 'success' | 'error', message: string) => void;
}

const PortfolioContext = createContext<PortfolioContextType | undefined>(undefined);

const INITIAL_BALANCE = 10000;

export function PortfolioProvider({ children }: { children: ReactNode }) {
  const [balance, setBalance] = useState<number>(() => {
    const saved = localStorage.getItem('paper_balance');
    return saved !== null ? JSON.parse(saved) : INITIAL_BALANCE;
  });

  const [positions, setPositions] = useState<Position[]>(() => {
    const saved = localStorage.getItem('paper_positions');
    return saved ? JSON.parse(saved) : [];
  });

  const [history, setHistory] = useState<Trade[]>(() => {
    const saved = localStorage.getItem('paper_history');
    return saved ? JSON.parse(saved) : [];
  });

  const [pendingOrders, setPendingOrders] = useState<PendingOrder[]>(() => {
    const saved = localStorage.getItem('paper_pending_orders');
    return saved ? JSON.parse(saved) : [];
  });

  const [toast, setToast] = useState<ToastMessage | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  // Refy chroniące przed stale closures w WebSockecie oraz przed podwójnym odpaleniem OCO
  const balanceRef = useRef(balance);
  const positionsRef = useRef(positions);
  const pendingOrdersRef = useRef(pendingOrders);
  const processingLockRef = useRef<Set<string>>(new Set());

  balanceRef.current = balance;
  positionsRef.current = positions;
  pendingOrdersRef.current = pendingOrders;

  // Synchronizacja z localStorage
  useEffect(() => {
    localStorage.setItem('paper_balance', JSON.stringify(balance));
  }, [balance]);

  useEffect(() => {
    localStorage.setItem('paper_positions', JSON.stringify(positions));
  }, [positions]);

  useEffect(() => {
    localStorage.setItem('paper_history', JSON.stringify(history));
  }, [history]);

  useEffect(() => {
    localStorage.setItem('paper_pending_orders', JSON.stringify(pendingOrders));
  }, [pendingOrders]);

  const notify = useCallback((type: 'success' | 'error', message: string) => {
    setToast({ type, message });
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 4000);
  }, []);

  // Główna egzekucja transakcji z bezpiecznym zaokrąglaniem dla 100% sprzedaży
const executeTrade = useCallback(
    (
      symbol: string,
      type: 'BUY' | 'SELL',
      price: number,
      usdAmount: number,
      orderTag: 'MARKET' | 'LIMIT' | 'TP' | 'SL' = 'MARKET'
    ): boolean => {
      const result = processTrade({
        balance: balanceRef.current,
        positions: positionsRef.current,
        symbol,
        type,
        price,
        usdAmount,
        orderTag,
      });

      if (!result.ok) {
        notify('error', result.error);
        return false;
      }

      balanceRef.current = result.nextBalance;
      positionsRef.current = result.nextPositions;
      setBalance(result.nextBalance);
      setPositions(result.nextPositions);
      setHistory((prev) => [result.trade, ...prev]);
      return true;
    },
    [notify]
  );

  const placePendingOrder = useCallback(
    (order: Omit<PendingOrder, 'id' | 'createdAt'>) => {
      const newOrder: PendingOrder = {
        ...order,
        id: crypto.randomUUID(),
        createdAt: Date.now(),
      };
      setPendingOrders((prev) => [newOrder, ...prev]);
    },
    []
  );

  // Tworzenie powiązanej pary OCO (Take Profit + Stop Loss)
  const placeTpslPair = useCallback(
    ({
      symbol,
      cryptoAmount,
      tpPrice,
      slPrice,
    }: {
      symbol: string;
      cryptoAmount: number;
      tpPrice?: number;
      slPrice?: number;
    }) => {
      const groupId = tpPrice && slPrice ? crypto.randomUUID() : undefined;
      const created: PendingOrder[] = [];

      if (tpPrice && tpPrice > 0) {
        created.push({
          id: crypto.randomUUID(),
          groupId,
          symbol,
          side: 'SELL',
          orderType: 'TAKE_PROFIT',
          triggerPrice: tpPrice,
          cryptoAmount,
          createdAt: Date.now(),
        });
      }

      if (slPrice && slPrice > 0) {
        created.push({
          id: crypto.randomUUID(),
          groupId,
          symbol,
          side: 'SELL',
          orderType: 'STOP_LOSS',
          triggerPrice: slPrice,
          cryptoAmount,
          createdAt: Date.now(),
        });
      }

      if (created.length > 0) {
        setPendingOrders((prev) => [...created, ...prev]);
      }
    },
    []
  );

  const cancelPendingOrder = useCallback(
    (orderId: string) => {
      setPendingOrders((prev) => prev.filter((o) => o.id !== orderId));
      notify('success', 'Order canceled.');
    },
    [notify]
  );

  // Ewaluator zleceń wywoływany przy każdym ticku cenowym w tle
  const evaluateTick = useCallback(
    (symbol: string, livePrice: number) => {
      const orders = pendingOrdersRef.current;
      if (orders.length === 0 || livePrice <= 0) return;

      const toRemoveIds = new Set<string>();
      const toRemoveGroups = new Set<string>();

      for (const order of orders) {
        if (order.symbol !== symbol) continue;

        const lockKey = order.groupId || order.id;
        if (processingLockRef.current.has(lockKey)) continue;
        if (toRemoveIds.has(order.id) || (order.groupId && toRemoveGroups.has(order.groupId))) {
          continue;
        }

        let isTriggered = false;
        if (order.orderType === 'LIMIT') {
          isTriggered =
            order.side === 'BUY'
              ? livePrice <= order.triggerPrice
              : livePrice >= order.triggerPrice;
        } else if (order.orderType === 'TAKE_PROFIT') {
          isTriggered = livePrice >= order.triggerPrice;
        } else if (order.orderType === 'STOP_LOSS') {
          isTriggered = livePrice <= order.triggerPrice;
        }

        if (!isTriggered) continue;

        processingLockRef.current.add(lockKey);

        // Wyliczamy kwotę USD w momencie realizacji
        let usdToTrade = order.usdAmount || 0;
        if (order.orderType === 'TAKE_PROFIT' || order.orderType === 'STOP_LOSS') {
          const pos = positionsRef.current.find((p) => p.symbol === symbol);
          const actualCrypto = pos
            ? Math.min(order.cryptoAmount || pos.cryptoAmount, pos.cryptoAmount)
            : 0;
          usdToTrade = actualCrypto * livePrice;
        }

        const tag =
          order.orderType === 'TAKE_PROFIT'
            ? 'TP'
            : order.orderType === 'STOP_LOSS'
            ? 'SL'
            : 'LIMIT';

        if (usdToTrade > 0.01) {
          const ok = executeTrade(order.symbol, order.side, livePrice, usdToTrade, tag);
          if (ok) {
            const label =
              order.orderType === 'TAKE_PROFIT'
                ? 'Take Profit hit'
                : order.orderType === 'STOP_LOSS'
                ? 'Stop Loss triggered'
                : `Limit ${order.side} filled`;
            notify(
              order.orderType === 'STOP_LOSS' ? 'error' : 'success',
              `${label}: ${order.symbol} @ $${livePrice.toFixed(2)} ($${usdToTrade.toFixed(2)})`
            );
          }
        }

        toRemoveIds.add(order.id);
        if (order.groupId) toRemoveGroups.add(order.groupId);
      }

      if (toRemoveIds.size > 0 || toRemoveGroups.size > 0) {
        setPendingOrders((prev) =>
          prev.filter(
            (o) => !toRemoveIds.has(o.id) && !(o.groupId && toRemoveGroups.has(o.groupId))
          )
        );
        // Czyścimy locka po zaktualizowaniu stanu
        setTimeout(() => {
          toRemoveIds.forEach((id) => processingLockRef.current.delete(id));
          toRemoveGroups.forEach((gid) => processingLockRef.current.delete(gid));
        }, 500);
      }
    },
    [executeTrade, notify]
  );

  const evaluateTickRef = useRef(evaluateTick);
  evaluateTickRef.current = evaluateTick;

  // Klucz unikalnych symboli z aktywnymi zleceniami (WebSocket otwiera się TYLKO gdy są zlecenia)
  const watchedSymbolsKey = useMemo(() => {
    return Array.from(new Set(pendingOrders.map((o) => o.symbol)))
      .sort()
      .join(',');
  }, [pendingOrders]);

  // Globalny WebSocket w tle monitorujący TP / SL / LIMIT na całej aplikacji
  useEffect(() => {
    if (!watchedSymbolsKey) return;

    const symbols = watchedSymbolsKey.split(',');
    const streams = symbols.map((s) => `${s.toLowerCase()}usdt@miniTicker`).join('/');
    const ws = new WebSocket(`wss://data-stream.binance.vision/stream?streams=${streams}`);

    ws.onmessage = (event) => {
      try {
        const parsed = JSON.parse(event.data);
        const data = parsed.data;
        if (!data || !data.s || !data.c) return;

        const cleanSymbol = data.s.replace('USDT', '');
        const currentPrice = parseFloat(data.c);
        evaluateTickRef.current(cleanSymbol, currentPrice);
      } catch {
        // Ignoruj niekompletne ramki
      }
    };

    return () => {
      ws.close();
    };
  }, [watchedSymbolsKey]);

  return (
    <PortfolioContext.Provider
      value={{
        balance,
        positions,
        history,
        pendingOrders,
        executeTrade,
        placePendingOrder,
        placeTpslPair,
        cancelPendingOrder,
        notify,
      }}
    >
      {/* GLOBALNY TOAST WIDOCZNY NA KAŻDEJ ZAKŁADCE */}
      {toast && (
        <div
          className={`fixed top-4 right-14 z-[100] flex items-center gap-2.5 px-4 py-3 rounded-lg border shadow-2xl text-sm font-medium backdrop-blur-md transition-all ${
            toast.type === 'success'
              ? 'bg-[#122620]/95 border-[#2ebd85]/50 text-[#2ebd85]'
              : 'bg-[#2b1419]/95 border-[#f6465d]/50 text-[#f6465d]'
          }`}
        >
          {toast.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" />
          )}
          <span>{toast.message}</span>
        </div>
      )}

      {children}
    </PortfolioContext.Provider>
  );
}

export function usePortfolio() {
  const context = useContext(PortfolioContext);
  if (!context) {
    throw new Error('usePortfolio must be used within a PortfolioProvider');
  }
  return context;
}