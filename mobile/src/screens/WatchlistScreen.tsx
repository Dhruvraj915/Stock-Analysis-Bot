import { useCallback, useMemo, useState } from 'react';
import {
  FlatList,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  View as RNView,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialDesignIcons } from '@react-native-vector-icons/material-design-icons';
import { useNavigation } from '@react-navigation/native';
import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';

import { PickCard } from '@/components/PickCard';
import { EmptyState, ErrorState, LoadingState } from '@/components/ScreenState';
import { SearchBar } from '@/components/SearchBar';
import { Text, View } from '@/components/Themed';
import { useColorScheme } from '@/components/useColorScheme';
import {
  fetchLedger,
  filterBySearch,
  isActive,
  isBreakevenActive,
  isTrailingActive,
  sortLedgerEntries,
} from '@/lib/data';
import { formatPct } from '@/lib/format';
import { CapCategory, CAP_CATEGORIES, LedgerEntry } from '@/lib/types';
import { useAsyncData } from '@/hooks/useAsyncData';
import { useThemeColors } from '@/hooks/useThemeColors';
import { useWatchlist } from '@/context/WatchlistContext';
import { useHeaderHeight } from '@react-navigation/elements';
import { useBottomTabBarHeight } from '@react-navigation/bottom-tabs';
import { useScrollVisibility } from '@/context/ScrollVisibilityContext';
import type { TabParamList } from '@/navigation/types';

export default function WatchlistScreen() {
  const colors = useThemeColors();
  const scheme = useColorScheme();
  const isDark = scheme === 'dark';
  const navigation = useNavigation<BottomTabNavigationProp<TabParamList>>();

  const { watchlist, count } = useWatchlist();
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
  const { state, refreshing, refresh } = useAsyncData<LedgerEntry[]>(loader);

  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<CapCategory | null>(
    null,
  );

  const handleCategoryPress = (cat: CapCategory) => {
    setSelectedCategory(prev => (prev === cat ? null : cat));
  };

  // Filter to watched items & deduplicate by ticker (prioritizing active/latest entry)
  const watchedEntries = useMemo(() => {
    if (state.status !== 'ready') return [];

    const map = new Map<string, LedgerEntry>();
    // Sort by date descending (newest first)
    const sorted = [...state.data].sort((a, b) => (a.date < b.date ? 1 : -1));

    for (const entry of sorted) {
      if (!watchlist.has(entry.ticker)) continue;

      const existing = map.get(entry.ticker);
      if (!existing) {
        map.set(entry.ticker, entry);
      } else if (isActive(entry.status) && !isActive(existing.status)) {
        // Prefer active position over closed one
        map.set(entry.ticker, entry);
      }
    }

    return Array.from(map.values());
  }, [state, watchlist]);

  // Aggregate stats of watched items
  const stats = useMemo(() => {
    if (watchedEntries.length === 0) {
      return { count: 0, avgReturn: null, protectedCount: 0 };
    }
    const returns = watchedEntries
      .map(e => e.returnPct)
      .filter((r): r is number => r != null);
    const avgReturn =
      returns.length > 0
        ? returns.reduce((a, b) => a + b, 0) / returns.length
        : null;
    const protectedCount = watchedEntries.filter(
      e => isBreakevenActive(e) || isTrailingActive(e),
    ).length;
    return {
      count: watchedEntries.length,
      avgReturn,
      protectedCount,
    };
  }, [watchedEntries]);

  // Filtered & sorted list
  const filtered = useMemo(() => {
    let list = [...watchedEntries];

    if (selectedCategory) {
      list = list.filter(e => e.category === selectedCategory);
    }

    if (search.trim()) {
      list = filterBySearch(list, search);
    }

    return sortLedgerEntries(list, 'newest');
  }, [watchedEntries, selectedCategory, search]);

  if (state.status === 'loading') return <LoadingState />;
  if (state.status === 'error')
    return <ErrorState message={state.message} onRetry={refresh} />;

  // Empty state when user hasn't added any stocks yet
  if (count === 0) {
    return (
      <View
        style={[
          styles.emptyContainer,
          {
            backgroundColor: colors.background,
            paddingTop: headerHeight + 20,
            paddingBottom: tabBarHeight + 20,
          },
        ]}
      >
        <View
          style={[
            styles.emptyIconCircle,
            {
              backgroundColor: isDark
                ? 'rgba(229, 165, 10, 0.12)'
                : 'rgba(229, 165, 10, 0.15)',
              borderColor: isDark
                ? 'rgba(229, 165, 10, 0.3)'
                : 'rgba(229, 165, 10, 0.25)',
            },
          ]}
        >
          <MaterialDesignIcons name="star-outline" size={40} color="#E5A50A" />
        </View>

        <Text style={styles.emptyTitle}>Your Watchlist is Empty</Text>
        <Text
          style={[
            styles.emptyMessage,
            { color: isDark ? '#94A3B8' : '#64748B' },
          ]}
        >
          Tap the star icon on any stock card in Discover or History to track it
          here and monitor live returns & trailing stops.
        </Text>

        <Pressable
          onPress={() => navigation.navigate('Overview')}
          style={[
            styles.exploreBtn,
            { backgroundColor: colors.tint },
          ]}
        >
          <MaterialDesignIcons
            name="compass-outline"
            size={18}
            color="#FFFFFF"
          />
          <Text style={styles.exploreBtnText}>Explore Today's Setups</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <FlatList
      data={filtered}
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
          onRefresh={refresh}
          tintColor={colors.tint}
          progressViewOffset={headerHeight}
        />
      }
      ListHeaderComponent={
        <>
          {/* Summary Bar */}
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
                Tracked
              </Text>
              <Text
                style={[
                  styles.summaryValue,
                  { color: isDark ? '#FFFFFF' : '#0F172A' },
                ]}
              >
                {stats.count} {stats.count === 1 ? 'Stock' : 'Stocks'}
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
                      (stats.avgReturn ?? 0) >= 0
                        ? isDark
                          ? '#34D399'
                          : '#16A34A'
                        : isDark
                        ? '#F87171'
                        : '#DC2626',
                  },
                ]}
              >
                {formatPct(stats.avgReturn)}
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
                Risk-Free
              </Text>
              <Text
                style={[
                  styles.summaryValue,
                  { color: isDark ? '#34D399' : '#059669' },
                ]}
              >
                {stats.protectedCount} Active
              </Text>
            </View>
          </View>

          {/* Search Bar */}
          <View style={styles.searchWrap}>
            <SearchBar
              value={search}
              onChangeText={setSearch}
              placeholder="Search in watchlist..."
            />
          </View>

          {/* Category Filter Chips: Large, Mid, Small */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.chipsScroll}
            contentContainerStyle={styles.chipsContent}
          >
            {CAP_CATEGORIES.map(cat => {
              const active = selectedCategory === cat;
              const label =
                cat === 'largecap'
                  ? 'Large'
                  : cat === 'midcap'
                  ? 'Mid'
                  : 'Small';
              return (
                <Pressable
                  key={cat}
                  onPress={() => handleCategoryPress(cat)}
                  style={[
                    styles.chip,
                    {
                      backgroundColor: active
                        ? colors.tint
                        : isDark
                        ? '#141824'
                        : '#FFFFFF',
                      borderColor: active
                        ? isDark
                          ? '#34D399'
                          : '#059669'
                        : isDark
                        ? 'rgba(255, 255, 255, 0.08)'
                        : 'rgba(0, 0, 0, 0.08)',
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.chipText,
                      {
                        color: active
                          ? '#FFFFFF'
                          : isDark
                          ? '#94A3B8'
                          : colors.textSecondary,
                      },
                    ]}
                  >
                    {label}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          {/* Section Count Line */}
          <RNView style={styles.countRow}>
            <Text
              style={[
                styles.countText,
                { color: isDark ? '#94A3B8' : colors.textMuted },
              ]}
            >
              SHOWING {filtered.length}{' '}
              {filtered.length === 1 ? 'POSITION' : 'POSITIONS'}
            </Text>
          </RNView>
        </>
      }
      renderItem={({ item }) => <PickCard entry={item} />}
      ItemSeparatorComponent={() => <RNView style={styles.separator} />}
      ListEmptyComponent={
        <EmptyState
          message={
            search
              ? `No watchlist stocks found matching "${search}".`
              : selectedCategory
              ? `No ${
                  selectedCategory === 'largecap'
                    ? 'Large'
                    : selectedCategory === 'midcap'
                    ? 'Mid'
                    : 'Small'
                } cap stocks in your watchlist.`
              : 'No stocks in your watchlist.'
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
    marginBottom: 8,
    backgroundColor: 'transparent',
  },
  chipsScroll: {
    marginBottom: 10,
  },
  chipsContent: {
    gap: 6,
    paddingRight: 16,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
  },
  chipText: {
    fontSize: 12,
    fontWeight: '600',
  },
  countRow: {
    marginBottom: 4,
    paddingHorizontal: 2,
  },
  countText: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  separator: {
    height: 10,
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
    gap: 12,
  },
  emptyIconCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    marginBottom: 8,
  },
  emptyTitle: {
    fontSize: 19,
    fontWeight: '800',
    textAlign: 'center',
  },
  emptyMessage: {
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
    maxWidth: 280,
    marginBottom: 12,
  },
  exploreBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 10,
  },
  exploreBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
});
