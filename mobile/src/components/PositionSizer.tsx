import React, { useState, useMemo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { MaterialDesignIcons } from '@react-native-vector-icons/material-design-icons';
import { Text } from '@/components/Themed';
import { formatPrice } from '@/lib/format';
import { useThemeColors } from '@/hooks/useThemeColors';
import { CapCategory } from '@/lib/types';
import { runMonteCarloSimulation } from '@/lib/quantAiEngine';

interface PositionSizerProps {
  entryPrice: number;
  stopLoss: number;
  target: number;
  category?: CapCategory;
  compositeScore?: number;
  holdingDaysMax?: number;
}

const CAPITAL_PRESETS = [25000, 50000, 100000, 200000];
const RISK_PRESETS = [1.0, 1.5, 2.0];

export function PositionSizer({
  entryPrice,
  stopLoss,
  target,
  category = 'midcap',
  compositeScore,
  holdingDaysMax,
}: PositionSizerProps) {
  const colors = useThemeColors();
  const [capital, setCapital] = useState<number>(50000);
  const [riskPct, setRiskPct] = useState<number>(1.5);

  const aiSim = useMemo(() => {
    return runMonteCarloSimulation({
      entryPrice,
      targetPrice: target,
      stopLossPrice: stopLoss,
      totalCapital: capital,
      category,
      compositeScore,
      holdingDaysMax,
    });
  }, [entryPrice, target, stopLoss, capital, category, compositeScore, holdingDaysMax]);

  const calc = useMemo(() => {
    const riskPerShare = Math.max(0.1, entryPrice - stopLoss);
    const rewardPerShare = Math.max(0.1, target - entryPrice);
    const maxRiskAllowed = capital * (riskPct / 100);

    const sharesByRisk = Math.floor(maxRiskAllowed / riskPerShare);
    const sharesByCapital = Math.floor(capital / entryPrice);
    const shares = Math.max(1, Math.min(sharesByRisk, sharesByCapital));

    const totalInvestment = shares * entryPrice;
    const rupeeRisk = shares * riskPerShare;
    const rupeeReward = shares * rewardPerShare;
    const rr = (rewardPerShare / riskPerShare).toFixed(1);

    return {
      shares,
      totalInvestment,
      rupeeRisk,
      rupeeReward,
      rr,
      breakevenPrice: Math.round(entryPrice * 1.04 * 10) / 10,
    };
  }, [entryPrice, stopLoss, target, capital, riskPct]);

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
        },
      ]}
    >
      <View style={styles.header}>
        <View style={styles.headerRow}>
          <Text style={styles.title}>Position Calculator</Text>
          {aiSim.simulationsRun > 0 && (
            <View
              style={[
                styles.aiBadge,
                {
                  backgroundColor:
                    aiSim.riskTone === 'POSITIVE'
                      ? 'rgba(16, 185, 129, 0.15)'
                      : aiSim.riskTone === 'NEGATIVE'
                      ? 'rgba(239, 68, 68, 0.15)'
                      : 'rgba(245, 158, 11, 0.15)',
                },
              ]}
            >
              <MaterialDesignIcons
                name="brain"
                size={12}
                color={
                  aiSim.riskTone === 'POSITIVE'
                    ? '#10B981'
                    : aiSim.riskTone === 'NEGATIVE'
                    ? '#EF4444'
                    : '#F59E0B'
                }
              />
              <Text
                style={[
                  styles.aiBadgeText,
                  {
                    color:
                      aiSim.riskTone === 'POSITIVE'
                        ? '#10B981'
                        : aiSim.riskTone === 'NEGATIVE'
                        ? '#EF4444'
                        : '#F59E0B',
                  },
                ]}
              >
                {aiSim.targetHitProbPct}% Win Prob
              </Text>
            </View>
          )}
        </View>
        <Text style={[styles.subtitle, { color: colors.textMuted }]}>
          {riskPct}% risk tolerance · Est. ~{aiSim.medianDaysToTarget}d horizon
        </Text>
      </View>

      {/* Preset Selectors */}
      <View style={styles.presetSection}>
        <View style={styles.row}>
          {CAPITAL_PRESETS.map(cap => (
            <Pressable
              key={cap}
              onPress={() => setCapital(cap)}
              style={[
                styles.btn,
                {
                  backgroundColor:
                    capital === cap ? colors.tint : colors.background,
                  borderColor:
                    capital === cap ? colors.tint : colors.border,
                },
              ]}
            >
              <Text
                style={[
                  styles.btnText,
                  { color: capital === cap ? '#FFFFFF' : colors.textSecondary },
                ]}
              >
                ₹{cap >= 100000 ? `${cap / 100000}L` : `${cap / 1000}k`}
              </Text>
            </Pressable>
          ))}
        </View>

        <View style={styles.row}>
          {RISK_PRESETS.map(r => (
            <Pressable
              key={r}
              onPress={() => setRiskPct(r)}
              style={[
                styles.btn,
                {
                  backgroundColor:
                    riskPct === r ? colors.tint : colors.background,
                  borderColor:
                    riskPct === r ? colors.tint : colors.border,
                },
              ]}
            >
              <Text
                style={[
                  styles.btnText,
                  { color: riskPct === r ? '#FFFFFF' : colors.textSecondary },
                ]}
              >
                {r}% Risk
              </Text>
            </Pressable>
          ))}
        </View>
      </View>

      {/* Results grid */}
      <View
        style={[
          styles.resultsBox,
          {
            backgroundColor: colors.background,
            borderColor: colors.border,
          },
        ]}
      >
        <View style={styles.resultItem}>
          <Text style={[styles.resultLabel, { color: colors.textMuted }]}>
            Quantity
          </Text>
          <Text style={styles.resultVal}>{calc.shares} shares</Text>
        </View>

        <View style={styles.resultItem}>
          <Text style={[styles.resultLabel, { color: colors.textMuted }]}>
            Max Risk
          </Text>
          <Text style={[styles.resultVal, { color: colors.critical }]}>
            -{formatPrice(calc.rupeeRisk)}
          </Text>
        </View>

        <View style={styles.resultItem}>
          <Text style={[styles.resultLabel, { color: colors.textMuted }]}>
            Target Profit
          </Text>
          <Text style={[styles.resultVal, { color: '#2EAF6B' }]}>
            +{formatPrice(calc.rupeeReward)}
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 14,
    gap: 10,
  },
  header: {
    gap: 2,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  aiBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(99, 102, 241, 0.12)',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
  },
  aiBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#6366F1',
  },
  title: {
    fontSize: 14,
    fontWeight: '700',
  },
  subtitle: {
    fontSize: 12,
  },
  presetSection: {
    gap: 6,
  },
  row: {
    flexDirection: 'row',
    gap: 6,
  },
  btn: {
    flex: 1,
    paddingVertical: 6,
    borderRadius: 6,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnText: {
    fontSize: 11,
    fontWeight: '600',
  },
  resultsBox: {
    flexDirection: 'row',
    borderRadius: 8,
    borderWidth: StyleSheet.hairlineWidth,
    paddingVertical: 10,
    paddingHorizontal: 8,
    justifyContent: 'space-between',
  },
  resultItem: {
    alignItems: 'center',
    flex: 1,
    gap: 2,
  },
  resultLabel: {
    fontSize: 10,
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  resultVal: {
    fontSize: 13,
    fontWeight: '700',
  },
});
