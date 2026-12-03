import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { MaterialDesignIcons } from '@react-native-vector-icons/material-design-icons';

import { Text } from '@/components/Themed';
import { useColorScheme } from '@/components/useColorScheme';
import { formatPct, formatPrice } from '@/lib/format';
import { LedgerEntry } from '@/lib/types';
import { isActive, isBreakevenActive, isTrailingActive } from '@/lib/data';
import { useWatchlist } from '@/context/WatchlistContext';
import { useThemeColors } from '@/hooks/useThemeColors';
import type { RootStackParamList } from '@/navigation/types';

interface PickCardProps {
  entry: LedgerEntry;
  isFeatured?: boolean;
}

export function PickCard({ entry, isFeatured = false }: PickCardProps) {
  const colors = useThemeColors();
  const scheme = useColorScheme();
  const isDark = scheme === 'dark';

  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { isBookmarked, toggleBookmark } = useWatchlist();
  const bookmarked = isBookmarked(entry.ticker);

  const active = isActive(entry.status);
  const currentPrice =
    entry.resolvedPrice ?? entry.lastCheckedPrice ?? entry.entryReference;
  const returnPct = entry.returnPct;

  const targetPct =
    entry.entryReference > 0
      ? ((entry.target - entry.entryReference) / entry.entryReference) * 100
      : null;
  const stopPct =
    entry.entryReference > 0
      ? ((entry.stopLoss - entry.entryReference) / entry.entryReference) * 100
      : null;

  const isGain = (returnPct ?? 0) >= 0;
  const beActive = isBreakevenActive(entry);
  const trailActive = isTrailingActive(entry);

  // Category visual themes
  const categoryConfig = {
    largecap: {
      label: 'Large',
      bg: isDark ? 'rgba(59, 130, 246, 0.15)' : 'rgba(37, 99, 235, 0.10)',
      border: isDark ? 'rgba(59, 130, 246, 0.35)' : 'rgba(37, 99, 235, 0.25)',
      text: isDark ? '#60A5FA' : '#2563EB',
    },
    midcap: {
      label: 'Mid',
      bg: isDark ? 'rgba(168, 85, 247, 0.15)' : 'rgba(147, 51, 234, 0.10)',
      border: isDark ? 'rgba(168, 85, 247, 0.35)' : 'rgba(147, 51, 234, 0.25)',
      text: isDark ? '#C084FC' : '#9333EA',
    },
    smallcap: {
      label: 'Small',
      bg: isDark ? 'rgba(16, 185, 129, 0.15)' : 'rgba(5, 150, 105, 0.10)',
      border: isDark ? 'rgba(16, 185, 129, 0.35)' : 'rgba(5, 150, 105, 0.25)',
      text: isDark ? '#34D399' : '#059669',
    },
  }[entry.category];

  return (
    <Pressable
      onPress={() =>
        navigation.navigate('StockDetail', { ticker: entry.ticker })
      }
      style={({ pressed }) => [
        styles.card,
        {
          backgroundColor: isFeatured
            ? isDark
              ? '#111C24'
              : '#F0FDF4'
            : isDark
            ? '#131926'
            : '#FFFFFF',
          borderColor: isFeatured
            ? isDark
              ? 'rgba(16, 185, 129, 0.40)'
              : 'rgba(5, 150, 105, 0.35)'
            : isDark
            ? 'rgba(255, 255, 255, 0.08)'
            : 'rgba(0, 0, 0, 0.08)',
          opacity: pressed ? 0.75 : 1,
        },
        isFeatured && styles.featuredGlow,
      ]}
    >
      {/* Featured Header Pill (Only on featured cards) */}
      {isFeatured && (
        <View style={styles.featuredBadgeRow}>
          <View
            style={[
              styles.featuredBadge,
              {
                backgroundColor: isDark
                  ? 'rgba(16, 185, 129, 0.18)'
                  : 'rgba(16, 185, 129, 0.12)',
                borderColor: isDark
                  ? 'rgba(16, 185, 129, 0.35)'
                  : 'rgba(16, 185, 129, 0.25)',
              },
            ]}
          >
            <MaterialDesignIcons
              name="star"
              size={12}
              color={isDark ? '#34D399' : '#059669'}
            />
            <Text
              style={[
                styles.featuredBadgeText,
                { color: isDark ? '#34D399' : '#059669' },
              ]}
            >
              TOP SETUP OF THE DAY
            </Text>
          </View>
        </View>
      )}

      {/* Top Row: Symbol + Cap Pill + Name on left, Price + Return pill on right */}
      <View style={styles.topRow}>
        <View style={styles.leftCol}>
          <View style={styles.tickerRow}>
            <Text style={styles.ticker}>{entry.ticker.replace('.NS', '')}</Text>

            {/* Cap Category Colored Pill */}
            <View
              style={[
                styles.capPill,
                {
                  backgroundColor: categoryConfig.bg,
                  borderColor: categoryConfig.border,
                },
              ]}
            >
              <Text style={[styles.capPillText, { color: categoryConfig.text }]}>
                {categoryConfig.label}
              </Text>
            </View>

            <Pressable
              onPress={() => toggleBookmark(entry.ticker)}
              hitSlop={8}
              style={styles.starTouch}
            >
              <MaterialDesignIcons
                name={bookmarked ? 'star' : 'star-outline'}
                size={16}
                color={bookmarked ? '#E5A50A' : colors.textMuted}
              />
            </Pressable>
          </View>

          <Text
            style={[styles.companyName, { color: colors.textMuted }]}
            numberOfLines={1}
          >
            {entry.name}
          </Text>
        </View>

        <View style={styles.rightCol}>
          <Text style={[styles.priceText, { color: colors.text }]}>
            {formatPrice(currentPrice)}
          </Text>
          {returnPct != null && (
            <View
              style={[
                styles.returnPill,
                {
                  backgroundColor: isGain
                    ? isDark
                      ? 'rgba(46, 175, 107, 0.20)'
                      : 'rgba(34, 197, 94, 0.15)'
                    : isDark
                    ? 'rgba(239, 68, 68, 0.20)'
                    : 'rgba(239, 68, 68, 0.14)',
                },
              ]}
            >
              <Text
                style={[
                  styles.returnText,
                  {
                    color: isGain
                      ? isDark
                        ? '#34D399'
                        : '#16A34A'
                      : isDark
                      ? '#F87171'
                      : '#DC2626',
                  },
                ]}
              >
                {formatPct(returnPct)}
              </Text>
            </View>
          )}
        </View>
      </View>

      {/* Bottom Row: Key Trade Levels with Clear Color Coding */}
      <View
        style={[
          styles.bottomRow,
          {
            borderTopColor: isDark
              ? 'rgba(255, 255, 255, 0.06)'
              : 'rgba(0, 0, 0, 0.06)',
          },
        ]}
      >
        <View style={styles.levelsWrap}>
          <Text style={[styles.levelLabel, { color: colors.textMuted }]}>
            Target{' '}
            <Text
              style={{
                color: isDark ? '#34D399' : '#16A34A',
                fontWeight: '600',
              }}
            >
              {formatPrice(entry.target)}
              {targetPct != null ? ` (+${targetPct.toFixed(0)}%)` : ''}
            </Text>
          </Text>

          <Text style={[styles.dotSep, { color: colors.textMuted }]}>·</Text>

          <Text style={[styles.levelLabel, { color: colors.textMuted }]}>
            Stop{' '}
            <Text
              style={{
                color: isDark ? '#F87171' : '#DC2626',
                fontWeight: '600',
              }}
            >
              {formatPrice(entry.stopLoss)}
              {stopPct != null ? ` (${stopPct.toFixed(0)}%)` : ''}
            </Text>
          </Text>
        </View>

        {/* Protection / Status Tag */}
        {trailActive ? (
          <View
            style={[
              styles.statusPill,
              {
                backgroundColor: isDark
                  ? 'rgba(16, 185, 129, 0.15)'
                  : 'rgba(16, 185, 129, 0.12)',
                borderColor: isDark
                  ? 'rgba(16, 185, 129, 0.35)'
                  : 'rgba(16, 185, 129, 0.25)',
              },
            ]}
          >
            <Text
              style={[
                styles.statusPillText,
                { color: isDark ? '#34D399' : '#059669' },
              ]}
            >
              Trailing Stop
            </Text>
          </View>
        ) : beActive ? (
          <View
            style={[
              styles.statusPill,
              {
                backgroundColor: isDark
                  ? 'rgba(16, 185, 129, 0.15)'
                  : 'rgba(5, 150, 105, 0.12)',
                borderColor: isDark
                  ? 'rgba(16, 185, 129, 0.35)'
                  : 'rgba(5, 150, 105, 0.25)',
              },
            ]}
          >
            <Text
              style={[
                styles.statusPillText,
                { color: isDark ? '#34D399' : '#059669' },
              ]}
            >
              Risk-Free
            </Text>
          </View>
        ) : !active ? (
          <View
            style={[
              styles.statusPill,
              {
                backgroundColor:
                  entry.status === 'HIT_TARGET'
                    ? isDark
                      ? 'rgba(16, 185, 129, 0.15)'
                      : 'rgba(16, 185, 129, 0.12)'
                    : entry.status === 'HIT_STOPLOSS'
                    ? isDark
                      ? 'rgba(239, 68, 68, 0.15)'
                      : 'rgba(239, 68, 68, 0.12)'
                    : isDark
                    ? 'rgba(255, 255, 255, 0.08)'
                    : 'rgba(0, 0, 0, 0.06)',
                borderColor:
                  entry.status === 'HIT_TARGET'
                    ? isDark
                      ? 'rgba(16, 185, 129, 0.35)'
                      : 'rgba(16, 185, 129, 0.25)'
                    : entry.status === 'HIT_STOPLOSS'
                    ? isDark
                      ? 'rgba(239, 68, 68, 0.35)'
                      : 'rgba(239, 68, 68, 0.25)'
                    : 'transparent',
              },
            ]}
          >
            <Text
              style={[
                styles.statusPillText,
                {
                  color:
                    entry.status === 'HIT_TARGET'
                      ? isDark
                        ? '#34D399'
                        : '#059669'
                      : entry.status === 'HIT_STOPLOSS'
                      ? isDark
                        ? '#F87171'
                        : '#DC2626'
                      : colors.textMuted,
                },
              ]}
            >
              {entry.status === 'HIT_TARGET'
                ? 'Target Hit'
                : entry.status === 'HIT_STOPLOSS'
                ? 'Stop Hit'
                : 'Closed'}
            </Text>
          </View>
        ) : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 13,
    gap: 9,
  },
  featuredGlow: {
    borderWidth: 1.2,
  },
  featuredBadgeRow: {
    flexDirection: 'row',
    marginBottom: 2,
    backgroundColor: 'transparent',
  },
  featuredBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
  },
  featuredBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: 'transparent',
  },
  leftCol: {
    flex: 1,
    marginRight: 12,
    backgroundColor: 'transparent',
    gap: 3,
  },
  tickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'transparent',
  },
  ticker: {
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  capPill: {
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    borderRadius: 4,
    borderWidth: 1,
  },
  capPillText: {
    fontSize: 10,
    fontWeight: '700',
  },
  starTouch: {
    padding: 2,
  },
  companyName: {
    fontSize: 13,
    fontWeight: '400',
  },
  rightCol: {
    alignItems: 'flex-end',
    backgroundColor: 'transparent',
    gap: 4,
  },
  priceText: {
    fontSize: 16,
    fontWeight: '700',
  },
  returnPill: {
    paddingHorizontal: 8,
    paddingVertical: 2.5,
    borderRadius: 6,
  },
  returnText: {
    fontSize: 12,
    fontWeight: '700',
  },
  bottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: 'transparent',
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 8,
  },
  levelsWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'transparent',
  },
  dotSep: {
    fontSize: 12,
  },
  levelLabel: {
    fontSize: 12,
  },
  statusPill: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 4,
    borderWidth: 1,
  },
  statusPillText: {
    fontSize: 11,
    fontWeight: '600',
  },
});
