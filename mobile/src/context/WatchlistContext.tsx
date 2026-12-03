import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useMemo,
} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

interface WatchlistContextType {
  watchlist: Set<string>;
  isBookmarked: (ticker: string) => boolean;
  toggleBookmark: (ticker: string) => void;
  count: number;
}

const STORAGE_KEY = '@app_stock_watchlist';

const WatchlistContext = createContext<WatchlistContextType>({
  watchlist: new Set(),
  isBookmarked: () => false,
  toggleBookmark: () => {},
  count: 0,
});

export function WatchlistProvider({ children }: { children: React.ReactNode }) {
  const [watchlist, setWatchlist] = useState<Set<string>>(new Set());
  const [isInitialized, setIsInitialized] = useState(false);

  // Load saved watchlist from local device storage on app startup
  useEffect(() => {
    let isMounted = true;
    async function loadWatchlist() {
      try {
        const stored = await AsyncStorage.getItem(STORAGE_KEY);
        if (stored && isMounted) {
          const parsed = JSON.parse(stored);
          if (Array.isArray(parsed)) {
            setWatchlist(new Set(parsed));
          }
        }
      } catch (err) {
        console.warn('Failed to load watchlist from storage:', err);
      } finally {
        if (isMounted) {
          setIsInitialized(true);
        }
      }
    }
    loadWatchlist();
    return () => {
      isMounted = false;
    };
  }, []);

  // Persist to storage whenever watchlist changes after initial load
  useEffect(() => {
    if (!isInitialized) return;
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(Array.from(watchlist))).catch(
      err => console.warn('Failed to save watchlist to storage:', err),
    );
  }, [watchlist, isInitialized]);

  const isBookmarked = useCallback(
    (ticker: string) => watchlist.has(ticker),
    [watchlist],
  );

  const toggleBookmark = useCallback((ticker: string) => {
    setWatchlist(prev => {
      const next = new Set(prev);
      if (next.has(ticker)) {
        next.delete(ticker);
      } else {
        next.add(ticker);
      }
      return next;
    });
  }, []);

  const value = useMemo(
    () => ({
      watchlist,
      isBookmarked,
      toggleBookmark,
      count: watchlist.size,
    }),
    [watchlist, isBookmarked, toggleBookmark],
  );

  return (
    <WatchlistContext.Provider value={value}>
      {children}
    </WatchlistContext.Provider>
  );
}

export function useWatchlist() {
  return useContext(WatchlistContext);
}
