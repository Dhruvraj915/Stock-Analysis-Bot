import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useCallback, useEffect, useMemo } from 'react';
import {
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  View as RNView,
} from 'react-native';
import { MaterialDesignIcons } from '@react-native-vector-icons/material-design-icons';

import { LevelsChart } from '@/components/LevelsChart';
import { PositionSizer } from '@/components/PositionSizer';
import { EmptyState, ErrorState, LoadingState } from '@/components/ScreenState';
import { StatusBadge } from '@/components/StatusBadge';
import { Text, View } from '@/components/Themed';
import {
  fetchLedger,
  isActive,
  isBreakevenActive,
  isTrailingActive,
} from '@/lib/data';
import {
  CATEGORY_LABEL,
  daysBetweenDates,
  formatDate,
  formatPct,
  formatPrice,
} from '@/lib/format';
import { LedgerEntry } from '@/lib/types';
import { useAsyncData } from '@/hooks/useAsyncData';
import { useThemeColors } from '@/hooks/useThemeColors';
import { useWatchlist } from '@/context/WatchlistContext';
import type { RootStackParamList } from '@/navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'StockDetail'>;

export default function StockDetailScreen({ route, navigation }: Props) {
  const { ticker } = route.params;
  const colors = useThemeColors();
  const { isBookmarked, toggleBookmark } = useWatchlist();
  const bookmarked = isBookmarked(ticker);

  const loader = useCallback(fetchLedger, []);
  const { state, refreshing, refresh } = useAsyncData<LedgerEntry[]>(loader);

  const entries = useMemo(() => {
    if (state.status !== 'ready') return [];
    return state.data
      .filter(e => e.ticker === ticker)
      .sort((a, b) => (a.date < b.date ? 1 : -1));
  }, [state, ticker]);
  const name = entries[0]?.name ?? ticker;

  useEffect(() => {
    const latest = entries[0];
    const price = latest?.entryReference ?? latest?.lastCheckedPrice ?? 1000;
    navigation.setOptions({
      title: ticker.replace('.NS', ''),
      headerRight: () => (
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 14,
            backgroundColor: 'transparent',
          }}
        >
          <Pressable
            onPress={() =>
              navigation.navigate('PositionSizer', {
                ticker,
                name,
                entryPrice: price,
                stopLoss: latest?.stopLoss,
                target: latest?.target,
                category: latest?.category,
                compositeScore: latest?.compositeScore,
                suggestedHoldingDays: latest?.suggestedHoldingDays,
              })
            }
            hitSlop={10}
          >
            <MaterialDesignIcons
              name="calculator-variant-outline"
              size={22}
              color={colors.tint}
            />
          </Pressable>
          <Pressable
            onPress={() => toggleBookmark(ticker)}
            hitSlop={10}
            style={styles.headerStar}
          >
            <MaterialDesignIcons
              name={bookmarked ? 'star' : 'star-outline'}
              size={22}
              color={bookmarked ? '#E5A50A' : colors.textMuted}
            />
          </Pressable>
        </View>
      ),
    });
  }, [navigation, name, bookmarked, toggleBookmark, ticker, colors, entries]);

  if (state.status === 'loading') return <LoadingState />;
  if (state.status === 'error')
    return <ErrorState message={state.message} onRetry={refresh} />;

  const latestEntry = entries[0];
  const currentPrice =
    latestEntry?.lastCheckedPrice ??
    latestEntry?.resolvedPrice ??
    latestEntry?.entryReference;
  const returnPct = latestEntry?.returnPct;
  const isGain = (returnPct ?? 0) >= 0;

  return (
    <FlatList
      data={entries}
      keyExtractor={item => item.id}
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={styles.list}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={refresh}
          tintColor={colors.tint}
        />
      }
      ListHeaderComponent={
        <>
          {/* Header Summary Row */}
          <View style={styles.headerBlock}>
            <View style={styles.nameBlock}>
              <Text style={styles.heading}>{name}</Text>
              <Text style={[styles.subSymbol, { color: colors.textMuted }]}>
                {ticker} ·{' '}
                {latestEntry ? CATEGORY_LABEL[latestEntry.category] : ''}
              </Text>
            </View>

            <View style={styles.priceBlock}>
              <Text style={styles.priceHeading}>
                {formatPrice(currentPrice)}
              </Text>
              {returnPct != null && (
                <View
                  style={[
                    styles.returnPill,
                    {
                      backgroundColor: isGain
                        ? 'rgba(46, 175, 107, 0.12)'
                        : 'rgba(230, 80, 80, 0.12)',
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.returnText,
                      { color: isGain ? '#2EAF6B' : colors.critical },
                    ]}
                  >
                    {formatPct(returnPct)}
                  </Text>
                </View>
              )}
            </View>
          </View>

          {/* Clean Trade Levels Card */}
          {latestEntry && (
            <TradeSetupCard entry={latestEntry} currentPrice={currentPrice} />
          )}

          {/* Clean Position Calculator */}
          {latestEntry && (
            <View style={styles.sectionWrap}>
              <PositionSizer
                entryPrice={latestEntry.entryReference}
                stopLoss={latestEntry.stopLoss}
                target={latestEntry.target}
                category={latestEntry.category}
                compositeScore={latestEntry.compositeScore}
                holdingDaysMax={latestEntry.suggestedHoldingDays}
              />
            </View>
          )}

          <Text
            style={[styles.sectionTitle, { marginTop: 14, marginBottom: 8 }]}
          >
            Signal History ({entries.length})
          </Text>
        </>
      }
      renderItem={({ item, index }) => (
        <SignalHistoryCard entry={item} isLatest={index === 0} />
      )}
      ItemSeparatorComponent={() => <RNView style={styles.separator} />}
      ListEmptyComponent={
        <EmptyState message="No recommendations found for this ticker." />
      }
    />
  );
}

function TradeSetupCard({
  entry,
  currentPrice,
}: {
  entry: LedgerEntry;
  currentPrice?: number | null;
}) {
  const colors = useThemeColors();
  const beActive = isBreakevenActive(entry);
  const trailActive = isTrailingActive(entry);

  const targetPct =
    entry.entryReference > 0
      ? ((entry.target - entry.entryReference) / entry.entryReference) * 100
      : 8.0;
  const stopPct =
    entry.entryReference > 0
      ? ((entry.stopLoss - entry.entryReference) / entry.entryReference) * 100
      : -6.0;

  return (
    <View
      style={[
        styles.setupCard,
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
        },
      ]}
    >
      <View style={styles.setupHeader}>
        <Text style={styles.setupTitle}>Trade Setup</Text>
        {trailActive ? (
          <Text style={[styles.badge, { color: '#2EAF6B' }]}>
            Trailing Stop Active
          </Text>
        ) : beActive ? (
          <Text style={[styles.badge, { color: colors.tint }]}>
            Risk-Free (Breakeven)
          </Text>
        ) : null}
      </View>

      <View style={styles.levelsRow}>
        <View style={styles.levelCol}>
          <Text style={[styles.levelLabel, { color: colors.textMuted }]}>
            Entry
          </Text>
          <Text style={styles.levelVal}>
            {formatPrice(entry.entryReference)}
          </Text>
          <Text style={[styles.levelSub, { color: colors.textMuted }]}>
            {formatPrice(entry.entryLow)}–{formatPrice(entry.entryHigh)}
          </Text>
        </View>

        <View style={styles.levelCol}>
          <Text style={[styles.levelLabel, { color: colors.textMuted }]}>
            Target
          </Text>
          <Text style={[styles.levelVal, { color: '#2EAF6B' }]}>
            {formatPrice(entry.target)}
          </Text>
          <Text style={[styles.levelSub, { color: '#2EAF6B' }]}>
            +{targetPct.toFixed(1)}%
          </Text>
        </View>

        <View style={styles.levelCol}>
          <Text style={[styles.levelLabel, { color: colors.textMuted }]}>
            Stop Loss
          </Text>
          <Text style={[styles.levelVal, { color: colors.critical }]}>
            {formatPrice(entry.stopLoss)}
          </Text>
          <Text style={[styles.levelSub, { color: colors.critical }]}>
            {stopPct.toFixed(1)}%
          </Text>
        </View>
      </View>

      <LevelsChart
        stopLoss={entry.stopLoss}
        target={entry.target}
        entry={entry.entryReference}
        currentPrice={currentPrice ?? entry.entryReference}
        isResolved={!isActive(entry.status)}
      />

      <Text style={[styles.ruleNotice, { color: colors.textMuted }]}>
        Stop loss automatically moves to cost once price reaches +4%.
      </Text>
    </View>
  );
}

function SignalHistoryCard({
  entry,
  isLatest,
}: {
  entry: LedgerEntry;
  isLatest: boolean;
}) {
  const colors = useThemeColors();
  const daysHeld = daysBetweenDates(entry.date, entry.resolvedDate);

  return (
    <View
      style={[
        styles.historyCard,
        {
          backgroundColor: colors.surface,
          borderColor: isLatest ? colors.tint : colors.border,
        },
      ]}
    >
      <View style={styles.historyTop}>
        <Text style={[styles.historyDate, { color: colors.textSecondary }]}>
          {formatDate(entry.date)} · Score {entry.compositeScore.toFixed(0)}
        </Text>
        <StatusBadge status={entry.status} />
      </View>

      <View style={styles.historyBottom}>
        <Text style={[styles.historySub, { color: colors.textMuted }]}>
          Held {daysHeld}d of {entry.suggestedHoldingDays}d
        </Text>
        <Text
          style={[
            styles.historyReturn,
            {
              color: (entry.returnPct ?? 0) >= 0 ? '#2EAF6B' : colors.critical,
            },
          ]}
        >
          {formatPct(entry.returnPct)}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  list: { padding: 16, gap: 12 },
  headerStar: { marginRight: 8 },
  headerBlock: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    backgroundColor: 'transparent',
    marginBottom: 10,
  },
  nameBlock: {
    flex: 1,
    marginRight: 12,
    backgroundColor: 'transparent',
    gap: 2,
  },
  heading: {
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  subSymbol: {
    fontSize: 13,
  },
  priceBlock: {
    alignItems: 'flex-end',
    backgroundColor: 'transparent',
    gap: 4,
  },
  priceHeading: {
    fontSize: 22,
    fontWeight: '800',
  },
  returnPill: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  returnText: {
    fontSize: 12,
    fontWeight: '700',
  },
  setupCard: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 14,
    gap: 12,
    marginBottom: 10,
  },
  setupHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: 'transparent',
  },
  setupTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  badge: {
    fontSize: 11,
    fontWeight: '600',
  },
  levelsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: 'transparent',
  },
  levelCol: {
    flex: 1,
    backgroundColor: 'transparent',
    gap: 2,
  },
  levelLabel: {
    fontSize: 10,
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  levelVal: {
    fontSize: 15,
    fontWeight: '700',
  },
  levelSub: {
    fontSize: 11,
    fontWeight: '500',
  },
  ruleNotice: {
    fontSize: 11,
    lineHeight: 15,
  },
  sectionWrap: {
    backgroundColor: 'transparent',
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
  historyCard: {
    borderRadius: 10,
    borderWidth: 1,
    padding: 12,
    gap: 6,
  },
  historyTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: 'transparent',
  },
  historyDate: {
    fontSize: 12,
    fontWeight: '600',
  },
  historyBottom: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: 'transparent',
  },
  historySub: {
    fontSize: 11,
  },
  historyReturn: {
    fontSize: 14,
    fontWeight: '700',
  },
  separator: {
    height: 8,
    backgroundColor: 'transparent',
  },
});
