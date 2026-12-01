import { useState, useEffect } from 'react';

export interface Asset {
  id: string;
  symbol: string;         // Używane w UI (np. BTC)
  binanceSymbol: string;  // Używane do API (np. BTCUSDT)
  name: string;
  price: number;
  priceChangePercent: number;
}

const SUPPORTED_ASSETS = [
  { id: 'bitcoin', symbol: 'BTC', binanceSymbol: 'BTCUSDT', name: 'Bitcoin' },
  { id: 'ethereum', symbol: 'ETH', binanceSymbol: 'ETHUSDT', name: 'Ethereum' },
  { id: 'solana', symbol: 'SOL', binanceSymbol: 'SOLUSDT', name: 'Solana' },
  { id: 'binancecoin', symbol: 'BNB', binanceSymbol: 'BNBUSDT', name: 'BNB' },
  { id: 'ripple', symbol: 'XRP', binanceSymbol: 'XRPUSDT', name: 'Ripple' },
  { id: 'cardano', symbol: 'ADA', binanceSymbol: 'ADAUSDT', name: 'Cardano' },
  { id: 'dogecoin', symbol: 'DOGE', binanceSymbol: 'DOGEUSDT', name: 'Dogecoin' },
  { id: 'polkadot', symbol: 'DOT', binanceSymbol: 'DOTUSDT', name: 'Polkadot' },
  { id: 'chainlink', symbol: 'LINK', binanceSymbol: 'LINKUSDT', name: 'Chainlink' },
  { id: 'avalanche', symbol: 'AVAX', binanceSymbol: 'AVAXUSDT', name: 'Avalanche' },
];

export function useMarketEngine() {
  const [assets, setAssets] = useState<Asset[]>(
    SUPPORTED_ASSETS.map(a => ({ ...a, price: 0, priceChangePercent: 0 }))
  );

  useEffect(() => {
    const fetchRealData = async () => {
      try {
        // Zbieramy symbole do zapytania (np. ["BTCUSDT","ETHUSDT","SOLUSDT"])
        const symbolsArray = SUPPORTED_ASSETS.map(a => a.binanceSymbol);
        const query = encodeURIComponent(JSON.stringify(symbolsArray));
        
        // Strzelamy do darmowego API Binance
        const response = await fetch(`/api/binance/api/v3/ticker/24hr?symbols=${query}`);
        const data = await response.json();

        const updatedAssets = SUPPORTED_ASSETS.map(baseAsset => {
          const liveData = data.find((d: any) => d.symbol === baseAsset.binanceSymbol);
          return {
            ...baseAsset,
            // Jeśli mamy dane z API, parsujemy je na liczby
            price: liveData ? parseFloat(liveData.lastPrice) : 0,
            priceChangePercent: liveData ? parseFloat(liveData.priceChangePercent) : 0,
          };
        });

        setAssets(updatedAssets);
      } catch (error) {
        console.error("Binance API error:", error);
      }
    };

    fetchRealData(); // Pobierz natychmiast przy wejściu

    // Aktualizuj dokładnie co 3 sekundy
    const interval = setInterval(fetchRealData, 3000);
    return () => clearInterval(interval);
  }, []);

  return { assets };
}