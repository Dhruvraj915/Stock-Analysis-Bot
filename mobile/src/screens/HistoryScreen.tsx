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

import { PickCard } from '@/components/PickCard';
import { EmptyState, ErrorState, LoadingState } from '@/components/ScreenState';
import { SearchBar } from '@/components/SearchBar';
import { StatusStackedBar } from '@/components/StatusStackedBar';
import { Text, View } from '@/components/Themed';
import {
  computeLedgerStats,
  fetchLedger,
  filterBySearch,
  isActive,
  sortLedgerEntries,
  SortOption,
} from '@/lib/data';
import { CapCategory, CAP_CATEGORIES, LedgerEntry } from '@/lib/types';
import { useAsyncData } from '@/hooks/useAsyncData';
import { useThemeColors } from '@/hooks/useThemeColors';
import { useHeaderHeight } from '@react-navigation/elements';
import { useBottomTabBarHeight } from '@react-navigation/bottom-tabs';
import { useScrollVisibility } from '@/context/ScrollVisibilityContext';

type StatusFilterTab = 'ALL' | 'ACTIVE' | 'TARGET_HIT' | 'STOP_HIT';

const STATUS_TABS: { key: StatusFilterTab; label: string }[] = [
  { key: 'ALL', label: 'All' },
  { key: 'ACTIVE', label: 'Active' },
  { key: 'TARGET_HIT', label: 'Target Hit' },
  { key: 'STOP_HIT', label: 'Stop Loss' },
];

const SORT_LABELS: Record<SortOption, string> = {
  newest: 'Recent',
  highest_return: 'Top Gainers',
  lowest_return: 'Pullbacks',
  highest_score: 'Score',
  risk_reward: 'Best R:R',
};

const SORT_ORDER: SortOption[] = [
  'newest',
  'highest_return',
  'lowest_return',
  'highest_score',
  'risk_reward',
];

export default function HistoryScreen() {
  const colors = useThemeColors();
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

  const [activeTab, setActiveTab] = useState<StatusFilterTab>('ALL');
  const [selectedCategory, setSelectedCategory] = useState<CapCategory | 'ALL'>('ALL');
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState<SortOption>('newest');
  const [showChartBreakdown, setShowChartBreakdown] = useState(false);

  const entries = useMemo(() => {
    if (state.status !== 'ready') return [];
    return state.data;
  }, [state]);

  const stats = useMemo(() => computeLedgerStats(entries), [entries]);

  const filtered = useMemo(() => {
    if (state.status !== 'ready') return [];

    let list = state.data;

    // Status filter
    if (activeTab === 'ACTIVE') {
      list = list.filter(e => isActive(e.status));
    } else if (activeTab === 'TARGET_HIT') {
      list = list.filter(e => e.status === 'HIT_TARGET');
    } else if (activeTab === 'STOP_HIT') {
      list = list.filter(e => e.status === 'HIT_STOPLOSS');
    }

    // Category filter
    if (selectedCategory !== 'ALL') {
      list = list.filter(e => e.category === selectedCategory);
    }

    // Search query
    if (search.trim()) {
      list = filterBySearch(list, search);
    }

    return sortLedgerEntries(list, sort);
  }, [state, activeTab, selectedCategory, search, sort]);

  // Cycle to next sort mode
  const cycleSort = () => {
    const currentIndex = SORT_ORDER.indexOf(sort);
    const nextIndex = (currentIndex + 1) % SORT_ORDER.length;
    setSort(SORT_ORDER[nextIndex]);
  };

  if (state.status === 'loading') return <LoadingState />;
  if (state.status === 'error')
    return <ErrorState message={state.message} onRetry={refresh} />;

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
          {/* Minimal Outcome Summary Bar with optional breakdown toggle */}
          <View
            style={[
              styles.summaryContainer,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
              },
            ]}
          >
            <View style={styles.summaryStatsRow}>
              <View style={styles.outcomeStat}>
                <View style={[styles.statusDot, { backgroundColor: '#2EAF6B' }]} />
                <Text style={styles.statNumber}>{stats.hitTarget}</Text>
                <Text style={[styles.statLabel, { color: colors.textMuted }]}>
                  Targets
                </Text>
              </View>

              <View style={[styles.miniDivider, { backgroundColor: colors.border }]} />

              <View style={styles.outcomeStat}>
                <View style={[styles.statusDot, { backgroundColor: colors.critical }]} />
                <Text style={styles.statNumber}>{stats.hitStop}</Text>
                <Text style={[styles.statLabel, { color: colors.textMuted }]}>
                  Stops
                </Text>
              </View>

              <View style={[styles.miniDivider, { backgroundColor: colors.border }]} />

              <View style={styles.outcomeStat}>
                <View style={[styles.statusDot, { backgroundColor: colors.tint }]} />
                <Text style={styles.statNumber}>{stats.open}</Text>
                <Text style={[styles.statLabel, { color: colors.textMuted }]}>
                  Active
                </Text>
              </View>

              <Pressable
                onPress={() => setShowChartBreakdown(!showChartBreakdown)}
                hitSlop={8}
                style={[
                  styles.chartToggleBtn,
                  {
                    backgroundColor: showChartBreakdown
                      ? colors.tint
                      : colors.surface,
                    borderColor: colors.border,
                  },
                ]}
              >
                <MaterialDesignIcons
                  name="chart-bar"
                  size={14}
                  color={showChartBreakdown ? '#FFFFFF' : colors.textSecondary}
                />
                <Text
                  style={[
                    styles.chartToggleText,
                    {
                      color: showChartBreakdown ? '#FFFFFF' : colors.textSecondary,
                    },
                  ]}
                >
                  {showChartBreakdown ? 'Hide' : 'Chart'}
                </Text>
              </Pressable>
            </View>

            {/* Collapsible Chart Breakdown */}
            {showChartBreakdown && (
              <View style={styles.chartWrapper}>
                <Text style={[styles.chartTitle, { color: colors.textSecondary }]}>
                  Outcomes & Performance by Market Cap
                </Text>
                <StatusStackedBar
                  entries={state.data}
                  selectedCategory={selectedCategory}
                  onSelectCategory={setSelectedCategory}
                />
              </View>
            )}
          </View>

          {/* Search Input */}
          <View style={styles.searchWrap}>
            <SearchBar
              value={search}
              onChangeText={setSearch}
              placeholder="Search ticker or name (e.g. TCS)..."
            />
          </View>

          {/* Primary Status Segment Tabs */}
          <View
            style={[
              styles.segmentContainer,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
              },
            ]}
          >
            {STATUS_TABS.map(tab => {
              const active = activeTab === tab.key;
              return (
                <Pressable
                  key={tab.key}
                  onPress={() => setActiveTab(tab.key)}
                  style={[
                    styles.segmentTab,
                    active && [
                      styles.segmentTabActive,
                      { backgroundColor: colors.tint },
                    ],
                  ]}
                >
                  <Text
                    style={[
                      styles.segmentLabel,
                      {
                        color: active ? '#FFFFFF' : colors.textSecondary,
                        fontWeight: active ? '700' : '500',
                      },
                    ]}
                  >
                    {tab.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {/* Secondary Filter & Sort Pills (Single Row) */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.pillsScroll}
            contentContainerStyle={styles.pillsContent}
          >
            {/* Cap Category Pills */}
            <Pressable
              onPress={() => setSelectedCategory('ALL')}
              style={[
                styles.filterPill,
                {
                  backgroundColor:
                    selectedCategory === 'ALL' ? colors.tint : colors.surface,
                  borderColor:
                    selectedCategory === 'ALL' ? colors.tint : colors.border,
                },
              ]}
            >
              <Text
                style={[
                  styles.filterPillText,
                  {
                    color:
                      selectedCategory === 'ALL'
                        ? '#FFFFFF'
                        : colors.textSecondary,
                  },
                ]}
              >
                All Caps
              </Text>
            </Pressable>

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
                  onPress={() => setSelectedCategory(cat)}
                  style={[
                    styles.filterPill,
                    {
                      backgroundColor: active ? colors.tint : colors.surface,
                      borderColor: active ? colors.tint : colors.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.filterPillText,
                      { color: active ? '#FFFFFF' : colors.textSecondary },
                    ]}
                  >
                    {label}
                  </Text>
                </Pressable>
              );
            })}

            {/* Sort Pill */}
            <Pressable
              onPress={cycleSort}
              style={[
                styles.filterPill,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                },
              ]}
            >
              <MaterialDesignIcons
                name="sort-variant"
                size={13}
                color={colors.textSecondary}
              />
              <Text
                style={[
                  styles.filterPillText,
                  { color: colors.textSecondary },
                ]}
              >
                {SORT_LABELS[sort]}
              </Text>
            </Pressable>
          </ScrollView>

          {/* Results Count Line */}
          <RNView style={styles.resultCountRow}>
            <Text style={[styles.resultCountText, { color: colors.textMuted }]}>
              SHOWING {filtered.length} {filtered.length === 1 ? 'POSITION' : 'POSITIONS'}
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
              ? `No picks matching "${search}".`
              : 'No picks match these filters.'
          }
        />
      }
    />
  );
}

const styles = StyleSheet.create({
  list: {
    padding: 16,
    gap: 8,
  },
  headerBlock: {
    marginBottom: 10,
  },
  heading: {
    fontSize: 24,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  subheading: {
    fontSize: 13,
    marginTop: 2,
  },
  summaryContainer: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 12,
    marginBottom: 10,
  },
  summaryStatsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'transparent',
  },
  outcomeStat: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'transparent',
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  statNumber: {
    fontSize: 15,
    fontWeight: '700',
  },
  statLabel: {
    fontSize: 12,
  },
  miniDivider: {
    width: 1,
    height: 16,
  },
  chartToggleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
  },
  chartToggleText: {
    fontSize: 11,
    fontWeight: '600',
  },
  chartWrapper: {
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(128, 128, 128, 0.2)',
    backgroundColor: 'transparent',
  },
  chartTitle: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 8,
  },
  searchWrap: {
    marginBottom: 8,
  },
  segmentContainer: {
    flexDirection: 'row',
    borderRadius: 8,
    borderWidth: 1,
    padding: 3,
    marginBottom: 8,
  },
  segmentTab: {
    flex: 1,
    paddingVertical: 6,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 6,
  },
  segmentTabActive: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.15,
    shadowRadius: 1,
    elevation: 2,
  },
  segmentLabel: {
    fontSize: 12,
  },
  pillsScroll: {
    marginBottom: 10,
  },
  pillsContent: {
    gap: 6,
    paddingRight: 16,
  },
  filterPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
    borderWidth: 1,
  },
  filterPillText: {
    fontSize: 11,
    fontWeight: '600',
  },
  resultCountRow: {
    marginBottom: 6,
    paddingHorizontal: 2,
  },
  resultCountText: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  separator: {
    height: 8,
  },
});
