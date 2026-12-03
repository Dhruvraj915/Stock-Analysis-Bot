import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { WatchlistProvider, useWatchlist } from '../src/context/WatchlistContext';
import { LedgerEntry } from '../src/lib/types';
import { isActive } from '../src/lib/data';

describe('Watchlist Persistence and Deduplication', () => {
  beforeEach(async () => {
    jest.clearAllMocks();
    await AsyncStorage.clear();
  });

  it('toggles bookmarks and persists to AsyncStorage', async () => {
    let contextValue: ReturnType<typeof useWatchlist> | undefined;

    function TestConsumer() {
      contextValue = useWatchlist();
      return null;
    }

    await act(async () => {
      ReactTestRenderer.create(
        <WatchlistProvider>
          <TestConsumer />
        </WatchlistProvider>,
      );
    });

    expect(contextValue?.count).toBe(0);
    expect(contextValue?.isBookmarked('RADICO.NS')).toBe(false);

    // Add bookmark
    await act(async () => {
      contextValue?.toggleBookmark('RADICO.NS');
    });

    expect(contextValue?.isBookmarked('RADICO.NS')).toBe(true);
    expect(contextValue?.count).toBe(1);
    expect(AsyncStorage.setItem).toHaveBeenCalledWith(
      '@app_stock_watchlist',
      JSON.stringify(['RADICO.NS']),
    );

    // Remove bookmark
    await act(async () => {
      contextValue?.toggleBookmark('RADICO.NS');
    });

    expect(contextValue?.isBookmarked('RADICO.NS')).toBe(false);
    expect(contextValue?.count).toBe(0);
    expect(AsyncStorage.setItem).toHaveBeenCalledWith(
      '@app_stock_watchlist',
      JSON.stringify([]),
    );
  });

  it('loads saved bookmarks from AsyncStorage on startup', async () => {
    await AsyncStorage.setItem(
      '@app_stock_watchlist',
      JSON.stringify(['RADICO.NS', 'TCS.NS']),
    );

    let contextValue: ReturnType<typeof useWatchlist> | undefined;

    function TestConsumer() {
      contextValue = useWatchlist();
      return null;
    }

    await act(async () => {
      ReactTestRenderer.create(
        <WatchlistProvider>
          <TestConsumer />
        </WatchlistProvider>,
      );
    });

    expect(contextValue?.count).toBe(2);
    expect(contextValue?.isBookmarked('RADICO.NS')).toBe(true);
    expect(contextValue?.isBookmarked('TCS.NS')).toBe(true);
    expect(contextValue?.isBookmarked('INFY.NS')).toBe(false);
  });

  it('deduplicates multiple ledger entries for the same ticker and prefers active entry', () => {
    const mockLedger: LedgerEntry[] = [
      {
        id: '1',
        ticker: 'RADICO.NS',
        name: 'Radico Khaitan',
        category: 'midcap',
        date: '2026-07-18',
        entryReference: 1000,
        stopLoss: 950,
        target: 1100,
        status: 'HIT_TARGET',
      } as LedgerEntry,
      {
        id: '2',
        ticker: 'RADICO.NS',
        name: 'Radico Khaitan',
        category: 'midcap',
        date: '2026-08-03',
        entryReference: 1050,
        stopLoss: 990,
        target: 1200,
        status: 'STILL_OPEN',
      } as LedgerEntry,
      {
        id: '3',
        ticker: 'INFY.NS',
        name: 'Infosys',
        category: 'largecap',
        date: '2026-08-01',
        entryReference: 1800,
        stopLoss: 1700,
        target: 2000,
        status: 'STILL_OPEN',
      } as LedgerEntry,
    ];

    const watchlist = new Set(['RADICO.NS', 'INFY.NS']);

    // Deduplication logic identical to WatchlistScreen
    const map = new Map<string, LedgerEntry>();
    const sorted = [...mockLedger].sort((a, b) => (a.date < b.date ? 1 : -1));

    for (const entry of sorted) {
      if (!watchlist.has(entry.ticker)) continue;

      const existing = map.get(entry.ticker);
      if (!existing) {
        map.set(entry.ticker, entry);
      } else if (isActive(entry.status) && !isActive(existing.status)) {
        map.set(entry.ticker, entry);
      }
    }

    const deduplicated = Array.from(map.values());

    expect(deduplicated).toHaveLength(2);
    const radico = deduplicated.find(e => e.ticker === 'RADICO.NS');
    expect(radico).toBeDefined();
    expect(radico?.status).toBe('STILL_OPEN');
    expect(radico?.id).toBe('2');
  });
});
