import { useCallback, useMemo, useState } from 'react';
import {
  FlatList,
  Platform,
  RefreshControl,
  StyleSheet,
  View as RNView,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { MarketRegimeCard } from '@/components/MarketRegimeCard';
import { PickCard } from '@/components/PickCard';
import { EmptyState, ErrorState, LoadingState } from '@/components/ScreenState';
import { SearchBar } from '@/components/SearchBar';
import { SortChips } from '@/components/SortChips';
import { Text, View } from '@/components/Themed';
import {
  computeLedgerStats,
  fetchLedger,
  filterBySearch,
  getInitialLedger,
  getTopRecommendedPicks,
  isActive,
  sortLedgerEntries,
  SortOption,
} from '@/lib/data';
import { formatPct } from '@/lib/format';
import { LedgerEntry } from '@/lib/types';
import { useAsyncData } from '@/hooks/useAsyncData';
import { useThemeColors } from '@/hooks/useThemeColors';
import { useColorScheme } from '@/components/useColorScheme';
import { useHeaderHeight } from '@react-navigation/elements';
import { useBottomTabBarHeight } from '@react-navigation/bottom-tabs';
import { useScrollVisibility } from '@/context/ScrollVisibilityContext';

export default function OverviewScreen() {
  const colors = useThemeColors();
  const scheme = useColorScheme();
  const isDark = scheme === 'dark';
  const insets = useSafeAreaInsets();
  const navHeaderHeight = useHeaderHeight();
  const headerHeight =
    navHeaderHeight > 0
      ? navHeaderHeight
      : insets.top + (Platform.OS === 'ios' ? 44 : 56);
  const navTabBarHeight = useBottomTabBarHeight();
  const tabBarHeight =
    navTabBarHeight > 0 ? navTabBarHeight : insets.bottom + 60;
  const { handleScroll } = useScrollVisibility();

  const loader = useCallback(fetchLedger, []);
  const { state, refreshing, refresh } = useAsyncData<LedgerEntry[]>(
    loader,
    getInitialLedger(),
  );
  const [refreshCount, setRefreshCount] = useState(0);

  const handleRefresh = useCallback(async () => {
    setRefreshCount(c => c + 1);
    await refresh();
  }, [refresh]);

  const [search, setSearch] = useState('');
  const [sort, setSort] = useState<SortOption>('newest');

  const entries = useMemo(() => {
    if (state.status !== 'ready') return [];
    return state.data;
  }, [state]);

  const stats = useMemo(() => computeLedgerStats(entries), [entries]);

  // Base open picks
  const baseOpenPicks = useMemo(() => {
    return entries.filter(e => isActive(e.status));
  }, [entries]);

  // Filtered & Sorted open picks
  const displayedOpenPicks = useMemo(() => {
    let list = [...baseOpenPicks];
    if (search.trim()) {
      list = filterBySearch(list, search);
    }
    return sortLedgerEntries(list, sort);
  }, [baseOpenPicks, search, sort]);

  // Featured top pick of the day
  const topPick = useMemo(() => {
    const picks = getTopRecommendedPicks(baseOpenPicks, 1);
    return picks.length > 0 ? picks[0] : null;
  }, [baseOpenPicks]);

  if (state.status === 'loading') return <LoadingState />;
  if (state.status === 'error')
    return <ErrorState message={state.message} onRetry={refresh} />;

  return (
    <FlatList
      data={displayedOpenPicks}
      keyExtractor={item => item.id}
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={[
        styles.list,
        {
          paddingTop: headerHeight + 10,
          paddingBottom: tabBarHeight + 24,
        },
      ]}
      onScroll={handleScroll}
      scrollEventThrottle={16}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={handleRefresh}
          tintColor={colors.tint}
          progressViewOffset={headerHeight}
        />
      }
      ListHeaderComponent={
        <>
          {/* Market Indices Strip */}
          <MarketRegimeCard refreshTrigger={refreshCount} />

          {/* Differentiated Performance Summary Bar */}
          <View
            style={[
              styles.summaryBar,
              {
                backgroundColor: isDark ? '#141824' : '#F1F5F9',
                borderColor: isDark
                  ? 'rgba(16, 185, 129, 0.22)'
                  : 'rgba(5, 150, 105, 0.18)',
              },
            ]}
          >
            <View style={styles.summaryItem}>
              <Text
                style={[
                  styles.summaryLabel,
                  { color: isDark ? '#94A3B8' : '#64748B' },
                ]}
              >
                Win Rate
              </Text>
              <Text
                style={[
                  styles.summaryValue,
                  { color: isDark ? '#FFFFFF' : '#0F172A' },
                ]}
              >
                {formatPct(stats.winRatePct, 0)}
              </Text>
            </View>

            <View
              style={[
                styles.summaryDivider,
                {
                  backgroundColor: isDark
                    ? 'rgba(255, 255, 255, 0.08)'
                    : 'rgba(0, 0, 0, 0.08)',
                },
              ]}
            />

            <View style={styles.summaryItem}>
              <Text
                style={[
                  styles.summaryLabel,
                  { color: isDark ? '#94A3B8' : '#64748B' },
                ]}
              >
                Avg Return
              </Text>
              <Text
                style={[
                  styles.summaryValue,
                  {
                    color:
                      (stats.avgReturnClosedPct ?? 0) >= 0
                        ? isDark
                          ? '#34D399'
                          : '#16A34A'
                        : isDark
                        ? '#F87171'
                        : '#DC2626',
                  },
                ]}
              >
                {formatPct(stats.avgReturnClosedPct)}
              </Text>
            </View>

            <View
              style={[
                styles.summaryDivider,
                {
                  backgroundColor: isDark
                    ? 'rgba(255, 255, 255, 0.08)'
                    : 'rgba(0, 0, 0, 0.08)',
                },
              ]}
            />

            <View style={styles.summaryItem}>
              <Text
                style={[
                  styles.summaryLabel,
                  { color: isDark ? '#94A3B8' : '#64748B' },
                ]}
              >
                Active Picks
              </Text>
              <Text
                style={[
                  styles.summaryValue,
                  { color: isDark ? '#34D399' : '#059669' },
                ]}
              >
                {stats.open}
              </Text>
            </View>
          </View>

          {/* Search Input */}
          <View style={styles.searchWrap}>
            <SearchBar
              value={search}
              onChangeText={setSearch}
              placeholder="Search stocks by name or ticker..."
            />
          </View>

          {/* Sorting filter chips */}
          <SortChips
            currentSort={sort}
            onSelectSort={setSort}
          />

          {/* Featured Idea (Top Pick) - Highlighted with distinctive card */}
          {!search && topPick && (
            <View style={styles.featuredSection}>
              <Text
                style={[
                  styles.sectionSubtitle,
                  { color: isDark ? '#34D399' : '#059669' },
                ]}
              >
                FEATURED SETUP OF THE DAY
              </Text>
              <PickCard entry={topPick} isFeatured={true} />
            </View>
          )}

          {/* List Title */}
          <View style={styles.listTitleRow}>
            <Text style={styles.listTitle}>
              Active Positions ({displayedOpenPicks.length})
            </Text>
          </View>
        </>
      }
      renderItem={({ item }) => <PickCard entry={item} />}
      ItemSeparatorComponent={() => <RNView style={styles.separator} />}
      ListEmptyComponent={
        <EmptyState
          message={
            search
              ? `No stocks found matching "${search}".`
              : 'No open positions right now.'
          }
        />
      }
    />
  );
}

const styles = StyleSheet.create({
  list: { padding: 16, gap: 10 },
  summaryBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderRadius: 10,
    borderWidth: 1,
    paddingVertical: 10,
    paddingHorizontal: 16,
    marginBottom: 10,
  },
  summaryItem: {
    alignItems: 'center',
    flex: 1,
    gap: 2,
    backgroundColor: 'transparent',
  },
  summaryLabel: {
    fontSize: 11,
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  summaryValue: {
    fontSize: 15,
    fontWeight: '700',
  },
  summaryDivider: {
    width: StyleSheet.hairlineWidth,
    height: 24,
  },
  searchWrap: {
    marginBottom: 6,
    backgroundColor: 'transparent',
  },
  featuredSection: {
    marginTop: 8,
    marginBottom: 6,
    backgroundColor: 'transparent',
    gap: 6,
  },
  sectionSubtitle: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  listTitleRow: {
    marginTop: 8,
    marginBottom: 2,
    backgroundColor: 'transparent',
  },
  listTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  separator: {
    height: 10,
    backgroundColor: 'transparent',
  },
});
