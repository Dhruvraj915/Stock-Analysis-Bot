export interface IndexItem {
  name: string;
  symbol: string;
  price: number;
  change: number;
  changePct: number;
}

export interface MarketIndicesData {
  nifty: IndexItem;
  bankNifty: IndexItem;
}

export const FALLBACK_INDICES: MarketIndicesData = {
  nifty: {
    name: 'NIFTY 50',
    symbol: '^NSEI',
    price: 23010.35,
    change: 73.6,
    changePct: 0.32,
  },
  bankNifty: {
    name: 'BANK NIFTY',
    symbol: '^NSEBANK',
    price: 54613.35,
    change: -296.3,
    changePct: -0.54,
  },
};

export async function fetchMarketIndices(): Promise<MarketIndicesData> {
  const fetchSingle = async (
    symbol: string,
    fallback: IndexItem,
  ): Promise<IndexItem> => {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 4000);
      const res = await fetch(
        `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(
          symbol,
        )}?range=2d&interval=1d`,
        { signal: controller.signal },
      );
      clearTimeout(timeoutId);

      if (res.ok) {
        const json = await res.json();
        const meta = json?.chart?.result?.[0]?.meta;
        if (meta && meta.regularMarketPrice != null) {
          const price = Number(meta.regularMarketPrice);
          const prevClose = Number(
            meta.chartPreviousClose || meta.previousClose || price,
          );
          const change = price - prevClose;
          const changePct = prevClose > 0 ? (change / prevClose) * 100 : 0;
          return {
            name: fallback.name,
            symbol,
            price: Math.round(price * 100) / 100,
            change: Math.round(change * 100) / 100,
            changePct: Math.round(changePct * 100) / 100,
          };
        }
      }
    } catch {
      // Return fallback gracefully on network timeout or failure
    }
    return fallback;
  };

  const [nifty, bankNifty] = await Promise.all([
    fetchSingle('^NSEI', FALLBACK_INDICES.nifty),
    fetchSingle('^NSEBANK', FALLBACK_INDICES.bankNifty),
  ]);

  return { nifty, bankNifty };
}
