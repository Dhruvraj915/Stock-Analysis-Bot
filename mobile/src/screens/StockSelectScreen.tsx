import React, { useCallback, useMemo, useState } from 'react';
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
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

import { SearchBar } from '@/components/SearchBar';
import { Text, View } from '@/components/Themed';
import { useColorScheme } from '@/components/useColorScheme';
import { useThemeColors } from '@/hooks/useThemeColors';
import { fetchLedger, isActive } from '@/lib/data';
import { formatPrice } from '@/lib/format';
import { CapCategory, CAP_CATEGORIES, LedgerEntry } from '@/lib/types';
import { INDIAN_STOCKS_UNIVERSE, UniverseStock } from '@/lib/stocksUniverse';
import { useAsyncData } from '@/hooks/useAsyncData';
import { useHeaderHeight } from '@react-navigation/elements';
import { useBottomTabBarHeight } from '@react-navigation/bottom-tabs';
import { useScrollVisibility } from '@/context/ScrollVisibilityContext';
import type { CalculatorStackParamList } from '@/navigation/types';

type CategoryFilter = 'ALL' | 'SETUPS' | CapCategory;

interface DisplayStock {
  ticker: string;
  name: string;
  category: CapCategory;
  entryPrice?: number;
  stopLoss?: number;
  target?: number;
  isPick?: boolean;
  score?: number;
}

export default function StockSelectScreen() {
  const colors = useThemeColors();
  const scheme = useColorScheme();
  const isDark = scheme === 'dark';
  const navigation = useNavigation<any>();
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
  const [selectedFilter, setSelectedFilter] = useState<CategoryFilter>('ALL');

  // Merge Universe stocks with today's live ledger entries
  const allStocks = useMemo<DisplayStock[]>(() => {
    const ledgerMap = new Map<string, LedgerEntry>();
    if (state.status === 'ready') {
      state.data.forEach(entry => {
        // Keep the latest or active entry
        if (!ledgerMap.has(entry.ticker) || isActive(entry.status)) {
          ledgerMap.set(entry.ticker, entry);
        }
      });
    }

    const list: DisplayStock[] = [];
    const addedTickers = new Set<string>();

    // 1. Add Universe stocks (enriched with ledger data if available)
    INDIAN_STOCKS_UNIVERSE.forEach(u => {
      const match = ledgerMap.get(u.ticker);
      const isPick = match ? isActive(match.status) : false;

      list.push({
        ticker: u.ticker,
        name: u.name,
        category: u.category,
        entryPrice: match ? (match.entryReference || match.lastCheckedPrice) : undefined,
        stopLoss: match?.stopLoss,
        target: match?.target,
        isPick,
        score: match?.compositeScore,
      });
      addedTickers.add(u.ticker);
    });

    // 2. Add any ledger picks not in the universe list
    if (state.status === 'ready') {
      state.data.forEach(entry => {
        if (!addedTickers.has(entry.ticker)) {
          list.push({
            ticker: entry.ticker,
            name: entry.name,
            category: entry.category,
            entryPrice: entry.entryReference || entry.lastCheckedPrice,
            stopLoss: entry.stopLoss,
            target: entry.target,
            isPick: isActive(entry.status),
            score: entry.compositeScore,
          });
          addedTickers.add(entry.ticker);
        }
      });
    }

    // Sort: Active setups first, then alphabetically by ticker
    return list.sort((a, b) => {
      if (a.isPick && !b.isPick) return -1;
      if (!a.isPick && b.isPick) return 1;
      return a.ticker.localeCompare(b.ticker);
    });
  }, [state]);

  // Filtered stocks based on category & search text
  const filteredStocks = useMemo(() => {
    let list = allStocks;

    if (selectedFilter === 'SETUPS') {
      list = list.filter(s => s.isPick);
    } else if (selectedFilter !== 'ALL') {
      list = list.filter(s => s.category === selectedFilter);
    }

    if (search.trim()) {
      const query = search.trim().toLowerCase();
      list = list.filter(
        s =>
          s.ticker.toLowerCase().includes(query) ||
          s.name.toLowerCase().includes(query),
      );
    }

    return list;
  }, [allStocks, selectedFilter, search]);

  const handleSelectStock = (item: DisplayStock) => {
    const entry = item.entryPrice || 1000;
    const sl = item.stopLoss || Math.round(entry * 0.96 * 10) / 10;
    const tgt = item.target || Math.round(entry * 1.08 * 10) / 10;

    navigation.navigate('PositionSizer', {
      ticker: item.ticker,
      name: item.name,
      entryPrice: entry,
      stopLoss: sl,
      target: tgt,
      category: item.category,
    });
  };

  const handleCustomStock = () => {
    navigation.navigate('PositionSizer', {
      ticker: search.trim() ? search.trim().toUpperCase() : 'CUSTOM',
      name: search.trim() ? `${search.trim().toUpperCase()} Trade` : 'Custom Trade',
      entryPrice: 1000,
      stopLoss: 960,
      target: 1080,
    });
  };

  const categoryConfig = {
    largecap: {
      label: 'Large',
      color: isDark ? '#38BDF8' : '#0284C7',
      bg: isDark ? 'rgba(56, 189, 248, 0.15)' : 'rgba(2, 132, 199, 0.1)',
    },
    midcap: {
      label: 'Mid',
      color: isDark ? '#C084FC' : '#9333EA',
      bg: isDark ? 'rgba(168, 85, 247, 0.15)' : 'rgba(147, 51, 234, 0.1)',
    },
    smallcap: {
      label: 'Small',
      color: isDark ? '#F472B6' : '#DB2777',
      bg: isDark ? 'rgba(236, 72, 153, 0.15)' : 'rgba(219, 39, 119, 0.1)',
    },
  };

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <FlatList
        data={filteredStocks}
        keyExtractor={item => item.ticker}
        contentContainerStyle={[
          styles.listContent,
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
            {/* Search Header */}
            <View style={styles.headerArea}>
              <SearchBar
                value={search}
                onChangeText={setSearch}
                placeholder="Search Indian stock (e.g. Tata, Reliance, INFY)..."
              />

              {/* Filter Chips */}
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={styles.filtersScroll}
                contentContainerStyle={styles.filtersContent}
              >
                <Pressable
                  onPress={() => setSelectedFilter('ALL')}
                  style={[
                    styles.filterChip,
                    {
                      backgroundColor:
                        selectedFilter === 'ALL'
                          ? colors.tint
                          : isDark
                          ? '#141824'
                          : '#F1F5F9',
                      borderColor:
                        selectedFilter === 'ALL'
                          ? isDark
                            ? '#34D399'
                            : '#059669'
                          : colors.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.filterChipText,
                      { color: selectedFilter === 'ALL' ? '#FFFFFF' : colors.textSecondary },
                    ]}
                  >
                    All Stocks ({allStocks.length})
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() => setSelectedFilter('SETUPS')}
                  style={[
                    styles.filterChip,
                    {
                      backgroundColor:
                        selectedFilter === 'SETUPS'
                          ? colors.tint
                          : isDark
                          ? '#141824'
                          : '#F1F5F9',
                      borderColor:
                        selectedFilter === 'SETUPS'
                          ? isDark
                            ? '#34D399'
                            : '#059669'
                          : colors.border,
                    },
                  ]}
                >
                  <MaterialDesignIcons
                    name="star"
                    size={13}
                    color={selectedFilter === 'SETUPS' ? '#FFFFFF' : '#E5A50A'}
                  />
                  <Text
                    style={[
                      styles.filterChipText,
                      { color: selectedFilter === 'SETUPS' ? '#FFFFFF' : colors.textSecondary },
                    ]}
                  >
                    Today's Setups
                  </Text>
                </Pressable>

                {CAP_CATEGORIES.map(cat => {
                  const active = selectedFilter === cat;
                  const label =
                    cat === 'largecap'
                      ? 'Large'
                      : cat === 'midcap'
                      ? 'Mid'
                      : 'Small';
                  return (
                    <Pressable
                      key={cat}
                      onPress={() => setSelectedFilter(cat)}
                      style={[
                        styles.filterChip,
                        {
                          backgroundColor: active
                            ? colors.tint
                            : isDark
                            ? '#141824'
                            : '#F1F5F9',
                          borderColor: active
                            ? isDark
                              ? '#34D399'
                              : '#059669'
                            : colors.border,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.filterChipText,
                          { color: active ? '#FFFFFF' : colors.textSecondary },
                        ]}
                      >
                        {label}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            </View>

            {/* + Calculate Custom Stock Banner */}
            <Pressable
              onPress={handleCustomStock}
              style={({ pressed }) => [
                styles.customCard,
                {
                  backgroundColor: isDark ? '#111C24' : '#F0FDF4',
                  borderColor: isDark
                    ? 'rgba(16, 185, 129, 0.35)'
                    : 'rgba(5, 150, 105, 0.25)',
                  opacity: pressed ? 0.75 : 1,
                },
              ]}
            >
              <View style={styles.customLeft}>
                <View style={[styles.customIconCircle, { backgroundColor: isDark ? 'rgba(16, 185, 129, 0.22)' : 'rgba(16, 185, 129, 0.15)' }]}>
                  <MaterialDesignIcons name="plus" size={22} color={isDark ? '#34D399' : '#059669'} />
                </View>
                <View style={styles.customTextWrap}>
                  <Text style={styles.customTitle}>
                    {search.trim() ? `Calculate for "${search.trim().toUpperCase()}"` : 'Calculate Any Custom Stock'}
                  </Text>
                  <Text style={[styles.customSub, { color: colors.textMuted }]}>
                    Enter custom entry, stop loss, and target prices
                  </Text>
                </View>
              </View>
              <MaterialDesignIcons name="chevron-right" size={22} color={isDark ? '#34D399' : '#059669'} />
            </Pressable>
          </>
        }
        renderItem={({ item }) => {
          const catInfo = categoryConfig[item.category];
          const cleanTicker = item.ticker.replace('.NS', '');

          return (
            <Pressable
              onPress={() => handleSelectStock(item)}
              style={({ pressed }) => [
                styles.stockRow,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                  opacity: pressed ? 0.7 : 1,
                },
              ]}
            >
              <View style={styles.stockLeft}>
                <View style={styles.symbolRow}>
                  <Text style={styles.stockSymbol}>{cleanTicker}</Text>
                  <View
                    style={[
                      styles.catBadge,
                      { backgroundColor: catInfo.bg },
                    ]}
                  >
                    <Text style={[styles.catBadgeText, { color: catInfo.color }]}>
                      {catInfo.label}
                    </Text>
                  </View>
                  {item.isPick && (
                    <View style={styles.setupBadge}>
                      <MaterialDesignIcons name="star" size={10} color="#E5A50A" />
                      <Text style={styles.setupBadgeText}>ACTIVE SETUP</Text>
                    </View>
                  )}
                </View>
                <Text style={[styles.stockName, { color: colors.textMuted }]} numberOfLines={1}>
                  {item.name}
                </Text>
              </View>

              <View style={styles.stockRight}>
                {item.entryPrice ? (
                  <View style={styles.priceWrap}>
                    <Text style={styles.stockPrice}>
                      {formatPrice(item.entryPrice)}
                    </Text>
                    <Text style={[styles.refLabel, { color: colors.textMuted }]}>
                      reference
                    </Text>
                  </View>
                ) : (
                  <View style={styles.calculateWrap}>
                    <Text style={[styles.calculateText, { color: colors.tint }]}>
                      Calculate
                    </Text>
                  </View>
                )}
                <MaterialDesignIcons name="chevron-right" size={18} color={colors.textMuted} />
              </View>
            </Pressable>
          );
        }}
        ItemSeparatorComponent={() => <RNView style={styles.separator} />}
        ListEmptyComponent={
          <View style={styles.emptyWrap}>
            <MaterialDesignIcons name="magnify-close" size={40} color={colors.textMuted} />
            <Text style={[styles.emptyTitle, { color: colors.text }]}>
              No stocks matching "{search}"
            </Text>
            <Text style={[styles.emptySub, { color: colors.textMuted }]}>
              You can still calculate position size for this stock by tapping the custom button above.
            </Text>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  headerArea: {
    paddingHorizontal: 14,
    paddingTop: 10,
    paddingBottom: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: 8,
  },
  filtersScroll: {
    marginHorizontal: -14,
  },
  filtersContent: {
    paddingHorizontal: 14,
    gap: 6,
  },
  filterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
  },
  filterChipText: {
    fontSize: 12,
    fontWeight: '700',
  },
  listContent: {
    padding: 14,
    gap: 8,
  },
  customCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1.5,
    marginBottom: 6,
  },
  customLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  customIconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  customTextWrap: {
    flex: 1,
    gap: 2,
  },
  customTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  customSub: {
    fontSize: 11,
  },
  stockRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 10,
    borderWidth: 1,
  },
  stockLeft: {
    flex: 1,
    gap: 3,
  },
  symbolRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  stockSymbol: {
    fontSize: 15,
    fontWeight: '700',
  },
  catBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  catBadgeText: {
    fontSize: 10,
    fontWeight: '700',
  },
  setupBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    backgroundColor: 'rgba(229, 165, 10, 0.12)',
    paddingHorizontal: 5,
    paddingVertical: 2,
    borderRadius: 4,
  },
  setupBadgeText: {
    fontSize: 9,
    fontWeight: '700',
    color: '#E5A50A',
  },
  stockName: {
    fontSize: 12,
  },
  stockRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  priceWrap: {
    alignItems: 'flex-end',
    gap: 1,
  },
  stockPrice: {
    fontSize: 14,
    fontWeight: '700',
  },
  refLabel: {
    fontSize: 9,
    textTransform: 'uppercase',
  },
  calculateWrap: {
    alignItems: 'flex-end',
  },
  calculateText: {
    fontSize: 12,
    fontWeight: '700',
  },
  separator: {
    height: 4,
  },
  emptyWrap: {
    alignItems: 'center',
    paddingVertical: 32,
    gap: 8,
    paddingHorizontal: 20,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '700',
    textAlign: 'center',
  },
  emptySub: {
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 18,
  },
});

