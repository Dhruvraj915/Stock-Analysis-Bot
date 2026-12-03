import { useCallback, useEffect, useState } from 'react';

export type AsyncState<T> =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; data: T };

/**
 * Fetch-on-mount with pull-to-refresh and optional instant initial data (Stale-While-Revalidate).
 */
export function useAsyncData<T>(loader: () => Promise<T>, initialData?: T) {
  const [state, setState] = useState<AsyncState<T>>(
    initialData !== undefined
      ? { status: 'ready', data: initialData }
      : { status: 'loading' },
  );
  const [refreshing, setRefreshing] = useState(false);

  const run = useCallback(
    async (isRefresh: boolean) => {
      if (isRefresh) setRefreshing(true);
      else if (initialData === undefined) setState({ status: 'loading' });

      try {
        const data = await loader();
        setState({ status: 'ready', data });
      } catch (err) {
        if (initialData === undefined) {
          setState({ status: 'error', message: (err as Error).message });
        }
      } finally {
        if (isRefresh) setRefreshing(false);
      }
    },
    [loader, initialData],
  );

  useEffect(() => {
    run(false);
  }, [run]);

  return { state, refreshing, refresh: () => run(true) };
}
