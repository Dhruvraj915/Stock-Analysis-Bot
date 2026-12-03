import React, { useMemo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { MaterialDesignIcons } from '@react-native-vector-icons/material-design-icons';

import { Text } from '@/components/Themed';
import { useColorScheme } from '@/components/useColorScheme';
import { useThemeColors } from '@/hooks/useThemeColors';
import { formatPrice } from '@/lib/format';
import {
  runMonteCarloSimulation,
  SimulationParams,
} from '@/lib/quantAiEngine';

interface AiRiskCardProps extends SimulationParams {}

export function AiRiskCard({
  entryPrice,
  targetPrice,
  stopLossPrice,
  totalCapital,
  category,
  compositeScore,
  holdingDaysMax,
}: AiRiskCardProps) {
  const colors = useThemeColors();
  const scheme = useColorScheme();
  const isDark = scheme === 'dark';

  const simResult = useMemo(
    () =>
      runMonteCarloSimulation({
        entryPrice,
        targetPrice,
        stopLossPrice,
        totalCapital,
        category,
        compositeScore,
        holdingDaysMax,
      }),
    [
      entryPrice,
      targetPrice,
      stopLossPrice,
      totalCapital,
      category,
      compositeScore,
      holdingDaysMax,
    ],
  );

  const {
    simulationsRun,
    targetHitProbPct,
    stopLossHitProbPct,
    medianDaysToTarget,
    recommendedKellyStake,
    riskTone,
    riskTitle,
    riskAdvice,
  } = simResult;

  if (simulationsRun === 0) {
    return null;
  }

  const isPositive = riskTone === 'POSITIVE';
  const isNegative = riskTone === 'NEGATIVE';

  // Primary tone colors
  const primaryColor = isPositive ? '#10B981' : isNegative ? '#EF4444' : '#F59E0B';

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: isDark ? '#111726' : '#FFFFFF',
          borderColor: isDark ? '#1F293D' : '#E2E8F0',
        },
      ]}
    >
      {/* 1. Header with Brain Icon and Target Odds Pill */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <View
            style={[
              styles.iconCircle,
              {
                backgroundColor: isDark
                  ? 'rgba(99, 102, 241, 0.16)'
                  : 'rgba(99, 102, 241, 0.10)',
              },
            ]}
          >
            <MaterialDesignIcons name="brain" size={18} color="#6366F1" />
          </View>
          <View>
            <Text style={styles.title}>Quant AI Analysis</Text>
            <Text style={[styles.subtitle, { color: colors.textMuted }]}>
              {simulationsRun.toLocaleString()} on-device price simulations
            </Text>
          </View>
        </View>

        <View
          style={[
            styles.badge,
            {
              backgroundColor: isDark
                ? `${primaryColor}22`
                : `${primaryColor}15`,
            },
          ]}
        >
          <Text style={[styles.badgeText, { color: primaryColor }]}>
            {isPositive ? '🟢 Good Setup' : isNegative ? '🔴 High Risk' : '🟡 Balanced Setup'}
          </Text>
        </View>
      </View>

      {/* 2. Visual Outcome Probability Bar */}
      <View style={styles.probBarSection}>
        <View style={styles.probBarLabels}>
          <Text style={[styles.probLabel, { color: '#10B981' }]}>
            Target Chance: {targetHitProbPct}%
          </Text>
          <Text style={[styles.probLabel, { color: '#EF4444' }]}>
            Stop-Loss Risk: {stopLossHitProbPct}%
          </Text>
        </View>
        <View
          style={[
            styles.probBarTrack,
            {
              backgroundColor: isDark ? '#1A2234' : '#E2E8F0',
              flexDirection: 'row',
            },
          ]}
        >
          <View
            style={{
              width: `${Math.min(100, Math.max(0, targetHitProbPct))}%`,
              backgroundColor: '#10B981',
              height: '100%',
            }}
          />
          <View
            style={{
              width: `${Math.min(
                Math.max(0, 100 - targetHitProbPct),
                Math.max(0, stopLossHitProbPct),
              )}%`,
              backgroundColor: '#EF4444',
              height: '100%',
            }}
          />
        </View>
      </View>

      {/* 3. Three Metrics Columns */}
      <View
        style={[
          styles.statsRow,
          {
            backgroundColor: isDark ? '#0D121F' : '#F8FAFC',
            borderColor: isDark ? '#1A2234' : '#E2E8F0',
          },
        ]}
      >
        <View style={styles.statCol}>
          <Text style={[styles.statLabel, { color: colors.textMuted }]}>
            Win Chance
          </Text>
          <Text
            style={[
              styles.statValue,
              { color: isPositive ? '#10B981' : isNegative ? '#EF4444' : '#F59E0B' },
            ]}
          >
            {targetHitProbPct}%
          </Text>
          <Text style={[styles.statSub, { color: colors.textMuted }]}>
            Monte Carlo
          </Text>
        </View>

        <View
          style={[
            styles.statDivider,
            { backgroundColor: isDark ? '#1A2234' : '#E2E8F0' },
          ]}
        />

        <View style={styles.statCol}>
          <Text style={[styles.statLabel, { color: colors.textMuted }]}>
            Est. Time
          </Text>
          <Text style={[styles.statValue, { color: colors.text }]}>
            ~{medianDaysToTarget}d
          </Text>
          <Text style={[styles.statSub, { color: colors.textMuted }]}>
            Trading days
          </Text>
        </View>

        <View
          style={[
            styles.statDivider,
            { backgroundColor: isDark ? '#1A2234' : '#E2E8F0' },
          ]}
        />

        <View style={styles.statCol}>
          <Text style={[styles.statLabel, { color: colors.textMuted }]}>
            Safe Stake
          </Text>
          <Text style={[styles.statValue, { color: '#6366F1' }]}>
            ₹{formatPrice(recommendedKellyStake)}
          </Text>
          <Text style={[styles.statSub, { color: colors.textMuted }]}>
            Safe limit
          </Text>
        </View>
      </View>

      {/* 4. Actionable AI Advice Banner with Clear Colors & Titles */}
      <View
        style={[
          styles.adviceBox,
          {
            backgroundColor: isPositive
              ? isDark
                ? 'rgba(16, 185, 129, 0.12)'
                : '#ECFDF5'
              : isNegative
              ? isDark
                ? 'rgba(239, 68, 68, 0.12)'
                : '#FEF2F2'
              : isDark
              ? 'rgba(245, 158, 11, 0.12)'
              : '#FFFBEB',
            borderColor: isPositive
              ? isDark
                ? 'rgba(16, 185, 129, 0.35)'
                : '#A7F3D0'
              : isNegative
              ? isDark
                ? 'rgba(239, 68, 68, 0.35)'
                : '#FECACA'
              : isDark
              ? 'rgba(245, 158, 11, 0.35)'
              : '#FDE68A',
          },
        ]}
      >
        <MaterialDesignIcons
          name={
            isPositive
              ? 'check-circle'
              : isNegative
              ? 'alert-circle'
              : 'information'
          }
          size={18}
          color={
            isPositive
              ? isDark ? '#34D399' : '#059669'
              : isNegative
              ? isDark ? '#F87171' : '#DC2626'
              : '#F59E0B'
          }
          style={styles.adviceIcon}
        />
        <View style={styles.adviceContent}>
          <Text
            style={[
              styles.adviceTitle,
              {
                color: isPositive
                  ? isDark ? '#6EE7B7' : '#065F46'
                  : isNegative
                  ? isDark ? '#FCA5A5' : '#991B1B'
                  : isDark ? '#FDE68A' : '#92400E',
              },
            ]}
          >
            {riskTitle}
          </Text>
          <Text
            style={[
              styles.adviceText,
              {
                color: isPositive
                  ? isDark ? '#D1FAE5' : '#047857'
                  : isNegative
                  ? isDark ? '#FECACA' : '#B91C1C'
                  : isDark ? '#FEF3C7' : '#B45309',
              },
            ]}
          >
            {riskAdvice}
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    gap: 12,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  iconCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 14,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  subtitle: {
    fontSize: 11,
    marginTop: 1,
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  probBarSection: {
    gap: 6,
  },
  probBarLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  probLabel: {
    fontSize: 11,
    fontWeight: '600',
  },
  probBarTrack: {
    height: 6,
    borderRadius: 3,
    overflow: 'hidden',
  },
  probBarFill: {
    height: '100%',
    borderRadius: 3,
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 10,
    borderWidth: 1,
    paddingVertical: 10,
  },
  statCol: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
  },
  statLabel: {
    fontSize: 10,
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  statValue: {
    fontSize: 15,
    fontWeight: '800',
    marginTop: 1,
  },
  statSub: {
    fontSize: 9,
  },
  statDivider: {
    width: 1,
    height: 28,
  },
  adviceBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    gap: 10,
  },
  adviceIcon: {
    marginTop: 1,
  },
  adviceContent: {
    flex: 1,
    gap: 3,
  },
  adviceTitle: {
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: -0.1,
  },
  adviceText: {
    fontSize: 12,
    lineHeight: 17,
    fontWeight: '500',
  },
});
