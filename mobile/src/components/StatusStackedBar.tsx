import { BarChart } from 'react-native-gifted-charts';
import {
  Pressable,
  StyleSheet,
  TextStyle,
  useWindowDimensions,
} from 'react-native';

import { Text, View } from '@/components/Themed';
import { categoryColor } from '@/components/CategoryDot';
import { useColorScheme } from '@/components/useColorScheme';
import { useThemeColors } from '@/hooks/useThemeColors';
import { groupByCategory, isActive } from '@/lib/data';
import { CapCategory, CAP_CATEGORIES, LedgerEntry } from '@/lib/types';

export interface StatusStackedBarProps {
  entries: LedgerEntry[];
  selectedCategory?: CapCategory | 'ALL';
  onSelectCategory?: (category: CapCategory | 'ALL') => void;
}

const SHORT_CATEGORY_LABEL: Record<CapCategory, string> = {
  largecap: 'Large',
  midcap: 'Mid',
  smallcap: 'Small',
};

export function StatusStackedBar({
  entries,
  selectedCategory = 'ALL',
  onSelectCategory,
}: StatusStackedBarProps) {
  const colors = useThemeColors();
  const scheme = useColorScheme();
  const isDark = scheme === 'dark';
  const { width } = useWindowDimensions();

  // Chart width fitting standard mobile screens safely
  const chartWidth = Math.min(width, 600) - 64;
  const grouped = groupByCategory(entries);

  // Overall totals for the legend
  const totalHitTarget = entries.filter((e) => e.status === 'HIT_TARGET').length;
  const totalHitStop = entries.filter((e) => e.status === 'HIT_STOPLOSS').length;
  const totalExpired = entries.filter((e) => e.status === 'EXPIRED_OPEN').length;
  const totalOpen = entries.filter((e) => isActive(e.status)).length;

  const LEGEND_ITEMS = [
    { label: 'Target hit', count: totalHitTarget, color: '#10B981' },
    { label: 'Stop hit', count: totalHitStop, color: '#EF4444' },
    { label: 'Expired', count: totalExpired, color: '#F59E0B' },
    { label: 'Open', count: totalOpen, color: isDark ? '#475569' : '#94A3B8' },
  ];

  // Calculate layout spacing for 3 centered bars
  const barWidth = 46;
  const numBars = CAP_CATEGORIES.length;
  const totalBarsWidth = barWidth * numBars;
  const innerChartWidth = Math.max(260, chartWidth);
  const spacing = Math.max(28, Math.floor((innerChartWidth - totalBarsWidth - 40) / (numBars - 1)));
  const initialSpacing = Math.max(16, Math.floor((innerChartWidth - totalBarsWidth - spacing * (numBars - 1)) / 2));

  // Determine dynamic max value with 35% headroom so top badges are never clipped
  const capTotals = CAP_CATEGORIES.map((cat) => grouped[cat]?.length ?? 0);
  const maxCapTotal = Math.max(...capTotals, 4);
  const chartMax = Math.ceil(maxCapTotal * 1.35);

  const stackData = CAP_CATEGORIES.map((cat: CapCategory) => {
    const items = grouped[cat] || [];
    const hitTarget = items.filter((e) => e.status === 'HIT_TARGET').length;
    const hitStop = items.filter((e) => e.status === 'HIT_STOPLOSS').length;
    const expired = items.filter((e) => e.status === 'EXPIRED_OPEN').length;
    const open = items.filter((e) => isActive(e.status)).length;
    const total = items.length;

    // Filter stacks so only non-zero values are drawn
    const stacks: Array<{ value: number; color: string }> = [];
    if (hitTarget > 0) stacks.push({ value: hitTarget, color: '#10B981' });
    if (hitStop > 0) stacks.push({ value: hitStop, color: '#EF4444' });
    if (expired > 0) stacks.push({ value: expired, color: '#F59E0B' });
    if (open > 0) stacks.push({ value: open, color: isDark ? '#3B4861' : '#CBD5E1' });

    if (stacks.length === 0) {
      stacks.push({ value: 0.0001, color: 'transparent' });
    }

    const isSelected = selectedCategory === cat;

    return {
      label: SHORT_CATEGORY_LABEL[cat],
      labelTextStyle: {
        color: isSelected ? colors.tint : isDark ? '#94A3B8' : '#64748B',
        fontSize: 12,
        fontWeight: (isSelected ? '700' : '600') as TextStyle['fontWeight'],
      },
      topLabelComponent: () => (
        <View
          style={[
            styles.topBadge,
            {
              backgroundColor: isDark ? '#1E293B' : '#F1F5F9',
              borderColor: isSelected
                ? colors.tint
                : isDark
                ? 'rgba(255, 255, 255, 0.12)'
                : 'rgba(0, 0, 0, 0.08)',
            },
          ]}
        >
          <Text
            style={[
              styles.topBadgeText,
              { color: isSelected ? colors.tint : isDark ? '#E2E8F0' : '#1E293B' },
            ]}
          >
            {total}
          </Text>
        </View>
      ),
      stacks,
    };
  });

  return (
    <View style={styles.container}>
      {/* Stacked Bar Chart with Counts */}
      <View style={styles.chartBox}>
        <BarChart
          stackData={stackData}
          width={chartWidth}
          height={130}
          barWidth={barWidth}
          spacing={spacing}
          initialSpacing={initialSpacing}
          endSpacing={initialSpacing}
          hideRules
          hideYAxisText
          yAxisColor="transparent"
          xAxisColor={colors.baseline}
          xAxisThickness={1}
          maxValue={chartMax}
          noOfSections={3}
          stackBorderRadius={6}
          isAnimated
          animationDuration={450}
        />
      </View>

      {/* Legend with Dynamic Counts */}
      <View style={styles.legend}>
        {LEGEND_ITEMS.map((item) => (
          <View key={item.label} style={styles.legendItem}>
            <View style={[styles.dot, { backgroundColor: item.color }]} />
            <Text style={[styles.legendLabel, { color: colors.textSecondary }]}>
              {item.label}{' '}
              <Text style={{ fontWeight: '700', color: colors.text }}>
                ({item.count})
              </Text>
            </Text>
          </View>
        ))}
      </View>

      {/* Active Performance & Category Breakdown Strip */}
      <View style={styles.metricsRow}>
        {CAP_CATEGORIES.map((cat) => {
          const items = grouped[cat] || [];
          const isSelected = selectedCategory === cat;
          const catCol = categoryColor(colors, cat);

          const openCount = items.filter((e) => isActive(e.status)).length;
          const closedCount = items.length - openCount;
          const wins = items.filter(
            (e) => !isActive(e.status) && (e.returnPct ?? 0) > 0,
          ).length;
          const winRate =
            closedCount > 0 ? Math.round((wins / closedCount) * 100) : null;

          // Average return calculation (realized or active marked-to-market)
          const returns = items.map((e) => {
            if (e.returnPct != null) return e.returnPct;
            const cur = e.resolvedPrice ?? e.lastCheckedPrice;
            if (cur != null && e.entryReference > 0) {
              return ((cur - e.entryReference) / e.entryReference) * 100;
            }
            return 0;
          });
          const avgReturn =
            returns.length > 0
              ? returns.reduce((a, b) => a + b, 0) / returns.length
              : null;

          return (
            <Pressable
              key={cat}
              onPress={() =>
                onSelectCategory?.(selectedCategory === cat ? 'ALL' : cat)
              }
              style={[
                styles.metricCard,
                {
                  backgroundColor: isSelected
                    ? isDark
                      ? 'rgba(16, 185, 129, 0.14)'
                      : 'rgba(5, 150, 105, 0.08)'
                    : isDark
                    ? '#141824'
                    : '#F8FAFC',
                  borderColor: isSelected
                    ? colors.tint
                    : isDark
                    ? 'rgba(255, 255, 255, 0.08)'
                    : 'rgba(15, 23, 42, 0.08)',
                },
              ]}
            >
              <View style={styles.metricHeader}>
                <View style={[styles.catDot, { backgroundColor: catCol }]} />
                <Text
                  style={[
                    styles.metricCatTitle,
                    { color: isDark ? '#FFFFFF' : '#0F172A' },
                  ]}
                >
                  {SHORT_CATEGORY_LABEL[cat]}
                </Text>
                <Text style={[styles.metricCount, { color: colors.textMuted }]}>
                  ({items.length})
                </Text>
              </View>

              <Text
                style={[
                  styles.metricReturn,
                  {
                    color:
                      (avgReturn ?? 0) > 0
                        ? isDark
                          ? '#34D399'
                          : '#059669'
                        : (avgReturn ?? 0) < 0
                        ? isDark
                          ? '#F87171'
                          : '#DC2626'
                        : isDark
                        ? '#94A3B8'
                        : '#64748B',
                  },
                ]}
              >
                {avgReturn != null
                  ? `${avgReturn > 0 ? '+' : ''}${avgReturn.toFixed(1)}%`
                  : '0.0%'}
              </Text>
              <Text
                style={[styles.metricReturnLabel, { color: colors.textMuted }]}
              >
                Avg Return
              </Text>

              <View
                style={[
                  styles.metricFooterDivider,
                  {
                    backgroundColor: isDark
                      ? 'rgba(255, 255, 255, 0.06)'
                      : 'rgba(0, 0, 0, 0.06)',
                  },
                ]}
              />

              <Text
                style={[
                  styles.metricSubtext,
                  { color: isDark ? '#94A3B8' : '#64748B' },
                ]}
              >
                {closedCount > 0 ? `Win: ${winRate}%` : `${openCount} Active`}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: 'transparent',
    paddingTop: 4,
  },
  chartBox: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
  },
  topBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
    borderWidth: 1,
    minWidth: 22,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  topBadgeText: {
    fontSize: 10,
    fontWeight: '700',
  },
  legend: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 12,
    marginTop: 10,
    marginBottom: 12,
    backgroundColor: 'transparent',
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'transparent',
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  legendLabel: {
    fontSize: 11,
  },
  metricsRow: {
    flexDirection: 'row',
    gap: 8,
    backgroundColor: 'transparent',
  },
  metricCard: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 8,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
  },
  metricHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 4,
    backgroundColor: 'transparent',
  },
  catDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  metricCatTitle: {
    fontSize: 11,
    fontWeight: '700',
  },
  metricCount: {
    fontSize: 10,
  },
  metricReturn: {
    fontSize: 14,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  metricReturnLabel: {
    fontSize: 9,
    fontWeight: '500',
    marginTop: 1,
  },
  metricFooterDivider: {
    width: '100%',
    height: StyleSheet.hairlineWidth,
    marginVertical: 5,
  },
  metricSubtext: {
    fontSize: 10,
    fontWeight: '600',
  },
});
