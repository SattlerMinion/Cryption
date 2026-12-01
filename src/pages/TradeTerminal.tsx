import { useEffect, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import {
  createChart,
  ColorType,
  CandlestickSeries,
  HistogramSeries,
  LineStyle,
} from 'lightweight-charts';
import type { Time, ISeriesApi, IPriceLine } from 'lightweight-charts';
import { usePortfolio } from '../context/PortfolioContext';
import { TIMEFRAMES } from '../components/terminal/types';
import type { OrderBookLevel, RecentTrade, TickerStats } from '../components/terminal/types';
import { TerminalHeader } from '../components/terminal/TerminalHeader';
import { OrderBook } from '../components/terminal/OrderBook';
import { OrderPanel } from '../components/terminal/OrderPanel';
import { BottomDrawer } from '../components/terminal/BottomDrawer';

export function TradeTerminal() {
  const { symbol = 'BTC' } = useParams();
  const chartContainerRef = useRef<HTMLDivElement>(null);
  const candlestickSeriesRef = useRef<ISeriesApi<'Candlestick'> | null>(null);
  const priceLinesRef = useRef<IPriceLine[]>([]);

  const [timeframe, setTimeframe] = useState<string>('15m');
  const [livePrice, setLivePrice] = useState<number>(0);
  const [ohlc, setOhlc] = useState({ open: 0, high: 0, low: 0, close: 0 });
  const [ticker, setTicker] = useState<TickerStats>({
    priceChange: 0,
    priceChangePercent: 0,
    high24h: 0,
    low24h: 0,
    volume24h: 0,
    quoteVolume24h: 0,
  });

  const [asks, setAsks] = useState<OrderBookLevel[]>([]);
  const [bids, setBids] = useState<OrderBookLevel[]>([]);
  const [recentTrades, setRecentTrades] = useState<RecentTrade[]>([]);
  const [clickedBookPrice, setClickedBookPrice] = useState<{ price: number; nonce: number } | null>(null);
  const [bottomTab, setBottomTab] = useState<'orders' | 'positions' | 'history'>('orders');

  const [favorites, setFavorites] = useState<string[]>(() =>
    JSON.parse(localStorage.getItem('paper_favorites') || '[]')
  );
  const isFav = favorites.includes(symbol);

  const { positions, history, pendingOrders, cancelPendingOrder } = usePortfolio();
  const currentPosition = positions.find((p) => p.symbol === symbol);
  const cryptoBalance = currentPosition?.cryptoAmount || 0;
  const cryptoValue = cryptoBalance * livePrice;

  const toggleFavorite = () => {
    setFavorites((prev) => {
      const updated = prev.includes(symbol) ? prev.filter((s) => s !== symbol) : [...prev, symbol];
      localStorage.setItem('paper_favorites', JSON.stringify(updated));
      return updated;
    });
  };

  useEffect(() => {
    setAsks([]);
    setBids([]);
    setRecentTrades([]);
  }, [symbol]);

  // Chart + Binance Vision WebSocket
  useEffect(() => {
    if (!chartContainerRef.current || !symbol) return;

    const chart = createChart(chartContainerRef.current, {
      layout: { background: { type: ColorType.Solid, color: '#0b0e11' }, textColor: '#848e9c', fontSize: 11 },
      grid: { vertLines: { color: '#161a1e' }, horzLines: { color: '#161a1e' } },
      crosshair: {
        vertLine: { color: '#474d57', labelBackgroundColor: '#1e2329' },
        horzLine: { color: '#474d57', labelBackgroundColor: '#1e2329' },
      },
      rightPriceScale: { borderColor: '#1e2329' },
      timeScale: { borderColor: '#1e2329', timeVisible: true, secondsVisible: false },
      width: chartContainerRef.current.clientWidth,
      height: chartContainerRef.current.clientHeight,
    });

    const candlestickSeries = chart.addSeries(CandlestickSeries, {
      upColor: '#2ebd85',
      downColor: '#f6465d',
      borderVisible: false,
      wickUpColor: '#2ebd85',
      wickDownColor: '#f6465d',
    });
    candlestickSeriesRef.current = candlestickSeries;

    const volumeSeries = chart.addSeries(HistogramSeries, {
      priceFormat: { type: 'volume' },
      priceScaleId: '',
    });
    volumeSeries.priceScale().applyOptions({ scaleMargins: { top: 0.82, bottom: 0 } });

    const binanceSymbol = `${symbol}USDT`;
    const lowerSymbol = binanceSymbol.toLowerCase();
    let ws: WebSocket | null = null;
    let isMounted = true;

    const initMarketData = async () => {
      try {
        const [klinesRes, tickerRes] = await Promise.all([
          fetch(`/api/binance/api/v3/klines?symbol=${binanceSymbol}&interval=${timeframe}&limit=500`),
          fetch(`/api/binance/api/v3/ticker/24hr?symbol=${binanceSymbol}`),
        ]);
        const [klinesData, tickerData] = await Promise.all([klinesRes.json(), tickerRes.json()]);
        if (!isMounted) return;

        if (Array.isArray(klinesData) && klinesData.length > 0) {
          const candles = klinesData.map((d: any) => ({
            time: (d[0] / 1000) as Time,
            open: parseFloat(d[1]),
            high: parseFloat(d[2]),
            low: parseFloat(d[3]),
            close: parseFloat(d[4]),
          }));
          const volumes = klinesData.map((d: any) => ({
            time: (d[0] / 1000) as Time,
            value: parseFloat(d[5]),
            color: parseFloat(d[4]) >= parseFloat(d[1]) ? 'rgba(46, 189, 133, 0.35)' : 'rgba(246, 70, 93, 0.35)',
          }));

          candlestickSeries.setData(candles);
          volumeSeries.setData(volumes);
          const last = candles[candles.length - 1];
          setLivePrice(last.close);
          setOhlc({ open: last.open, high: last.high, low: last.low, close: last.close });
        }

        if (tickerData?.lastPrice) {
          setTicker({
            priceChange: parseFloat(tickerData.priceChange),
            priceChangePercent: parseFloat(tickerData.priceChangePercent),
            high24h: parseFloat(tickerData.highPrice),
            low24h: parseFloat(tickerData.lowPrice),
            volume24h: parseFloat(tickerData.volume),
            quoteVolume24h: parseFloat(tickerData.quoteVolume),
          });
        }
      } catch (err) {
        console.error('Error fetching initial market data:', err);
      }
    };

    const connectCombinedStream = () => {
      const streams = [
        `${lowerSymbol}@kline_${timeframe}`,
        `${lowerSymbol}@depth20@1000ms`,
        `${lowerSymbol}@ticker`,
        `${lowerSymbol}@trade`,
      ].join('/');

      ws = new WebSocket(`wss://data-stream.binance.vision/stream?streams=${streams}`);
      ws.onmessage = (event) => {
        if (!isMounted) return;
        const { stream, data } = JSON.parse(event.data);
        if (!stream || !data) return;

        if (stream.endsWith(`@kline_${timeframe}`)) {
          const k = data.k;
          const open = parseFloat(k.o), high = parseFloat(k.h), low = parseFloat(k.l), close = parseFloat(k.c);
          const time = (k.t / 1000) as Time;
          setLivePrice(close);
          setOhlc({ open, high, low, close });
          candlestickSeries.update({ time, open, high, low, close });
          volumeSeries.update({
            time,
            value: parseFloat(k.v),
            color: close >= open ? 'rgba(46, 189, 133, 0.35)' : 'rgba(246, 70, 93, 0.35)',
          });
        }

        if (stream.endsWith('@depth20@1000ms')) {
          let askTotal = 0;
          const nextAsks = (data.asks || []).slice(0, 9).map(([p, q]: [string, string]) => {
            const amount = parseFloat(q);
            askTotal += amount;
            return { price: parseFloat(p), amount, total: askTotal };
          }).reverse();

          let bidTotal = 0;
          const nextBids = (data.bids || []).slice(0, 9).map(([p, q]: [string, string]) => {
            const amount = parseFloat(q);
            bidTotal += amount;
            return { price: parseFloat(p), amount, total: bidTotal };
          });

          setAsks(nextAsks);
          setBids(nextBids);
        }

        if (stream.endsWith('@ticker')) {
          setTicker({
            priceChange: parseFloat(data.p),
            priceChangePercent: parseFloat(data.P),
            high24h: parseFloat(data.h),
            low24h: parseFloat(data.l),
            volume24h: parseFloat(data.v),
            quoteVolume24h: parseFloat(data.q),
          });
        }

        if (stream.endsWith('@trade')) {
          setRecentTrades((prev) => [
            {
              id: data.t,
              price: parseFloat(data.p),
              amount: parseFloat(data.q),
              time: new Date(data.T).toLocaleTimeString('en-US', { hour12: false }),
              isBuyerMaker: data.m,
            },
            ...prev.slice(0, 22),
          ]);
        }
      };
    };

    initMarketData().then(() => isMounted && connectCombinedStream());

    const resizeObserver = new ResizeObserver((entries) => {
      if (entries.length === 0 || !chartContainerRef.current) return;
      const { width, height } = entries[0].contentRect;
      chart.applyOptions({ width, height });
    });
    resizeObserver.observe(chartContainerRef.current);

    return () => {
      isMounted = false;
      ws?.close();
      resizeObserver.disconnect();
      priceLinesRef.current = [];
      candlestickSeriesRef.current = null;
      chart.remove();
    };
  }, [symbol, timeframe]);

  // Linie TP / SL / LIMIT na wykresie
  useEffect(() => {
    const series = candlestickSeriesRef.current;
    if (!series) return;

    priceLinesRef.current.forEach((line) => {
      try { series.removePriceLine(line); } catch {}
    });

    priceLinesRef.current = pendingOrders
      .filter((o) => o.symbol === symbol)
      .map((order) => {
        const color =
          order.orderType === 'TAKE_PROFIT'
            ? '#2ebd85'
            : order.orderType === 'STOP_LOSS'
            ? '#f6465d'
            : '#f0b90b';
        const title =
          order.orderType === 'TAKE_PROFIT'
            ? order.groupId ? 'TP (OCO)' : 'TP'
            : order.orderType === 'STOP_LOSS'
            ? order.groupId ? 'SL (OCO)' : 'SL'
            : `LIMIT ${order.side}`;

        return series.createPriceLine({
          price: order.triggerPrice,
          color,
          lineWidth: 1,
          lineStyle: LineStyle.Dashed,
          axisLabelVisible: true,
          title,
        });
      });
  }, [pendingOrders, symbol, timeframe]);

  return (
    <div className="min-h-full lg:h-full bg-[#0b0e11] text-[#eaecef] flex flex-col overflow-x-hidden lg:overflow-hidden pr-10">
      <TerminalHeader
        symbol={symbol}
        livePrice={livePrice}
        ticker={ticker}
        isFav={isFav}
        onToggleFavorite={toggleFavorite}
      />

      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 min-h-0">
        <div className="lg:col-span-7 border-r border-[#1e2329] flex flex-col min-h-[450px] lg:min-h-0">
          <div className="px-3 py-2 border-b border-[#1e2329] flex flex-wrap items-center justify-between gap-2 text-xs shrink-0">
            <div className="flex items-center gap-1">
              {TIMEFRAMES.map((tf) => (
                <button
                  key={tf.value}
                  onClick={() => setTimeframe(tf.value)}
                  className={`px-2 py-1 rounded text-xs font-medium transition-colors ${
                    timeframe === tf.value
                      ? 'bg-[#f0b90b]/15 text-[#f0b90b] font-semibold'
                      : 'text-[#848e9c] hover:text-white'
                  }`}
                >
                  {tf.label}
                </button>
              ))}
            </div>

            {ohlc.close > 0 && (
              <div className="hidden xl:flex items-center gap-3 font-mono text-[11px] text-[#848e9c]">
                <span>O <span className="text-white">{ohlc.open.toFixed(2)}</span></span>
                <span>H <span className="text-white">{ohlc.high.toFixed(2)}</span></span>
                <span>L <span className="text-white">{ohlc.low.toFixed(2)}</span></span>
                <span>C <span className={ohlc.close >= ohlc.open ? 'text-[#2ebd85]' : 'text-[#f6465d]'}>{ohlc.close.toFixed(2)}</span></span>
              </div>
            )}
          </div>

          <div ref={chartContainerRef} className="w-full flex-1 min-h-[260px]" />

          <BottomDrawer
            symbol={symbol}
            livePrice={livePrice}
            positions={positions}
            pendingOrders={pendingOrders}
            history={history}
            activeTab={bottomTab}
            onTabChange={setBottomTab}
            onCancelOrder={cancelPendingOrder}
          />
        </div>

        <OrderBook
          asks={asks}
          bids={bids}
          recentTrades={recentTrades}
          livePrice={livePrice}
          is24hUp={ticker.priceChangePercent >= 0}
          onSelectPrice={(price) => setClickedBookPrice({ price, nonce: Date.now() })}
        />

        <OrderPanel
          symbol={symbol}
          livePrice={livePrice}
          cryptoBalance={cryptoBalance}
          cryptoValue={cryptoValue}
          clickedBookPrice={clickedBookPrice}
          onOrderCreated={() => setBottomTab('orders')}
        />
      </div>
    </div>
  );
}