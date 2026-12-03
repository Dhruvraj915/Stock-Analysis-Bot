import React, { useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View as RNView,
} from 'react-native';
import { MaterialDesignIcons } from '@react-native-vector-icons/material-design-icons';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import { Text, View } from '@/components/Themed';
import { useColorScheme } from '@/components/useColorScheme';
import { useThemeColors } from '@/hooks/useThemeColors';
import { formatPrice } from '@/lib/format';
import type { CalculatorStackParamList } from '@/navigation/types';
import { AiRiskCard } from '@/components/AiRiskCard';

const AMOUNT_PRESETS = [10000, 25000, 50000, 100000, 200000];
const QUANTITY_PRESETS = [10, 25, 50, 100, 200];

type CalcMode = 'AMOUNT' | 'QUANTITY';

type Props = NativeStackScreenProps<CalculatorStackParamList, 'PositionSizer'>;

export default function CalculatorScreen({ route, navigation }: Props) {
  const colors = useThemeColors();
  const scheme = useColorScheme();
  const isDark = scheme === 'dark';

  const params = route?.params;
  const ticker = params?.ticker || 'CUSTOM';
  const stockName = params?.name || 'Custom Trade';
  const category = params?.category;
  const compositeScore = params?.compositeScore;
  const suggestedHoldingDays = params?.suggestedHoldingDays;

  // Calculation Mode: By Amount (₹) or By Number of Shares
  const [mode, setMode] = useState<CalcMode>('AMOUNT');

  // Input States
  const [investmentStr, setInvestmentStr] = useState<string>('25000');
  const [sharesStr, setSharesStr] = useState<string>('25');

  // Trade Prices initialized from selected stock
  const [entryPriceStr, setEntryPriceStr] = useState<string>(
    params?.entryPrice ? params.entryPrice.toString() : '1000',
  );
  const [stopLossStr, setStopLossStr] = useState<string>(
    params?.stopLoss ? params.stopLoss.toString() : '960',
  );
  const [targetStr, setTargetStr] = useState<string>(
    params?.target ? params.target.toString() : '1080',
  );

  // Parsed numerical values
  const entryPrice = parseFloat(entryPriceStr) || 0;
  const stopLoss = parseFloat(stopLossStr) || 0;
  const target = parseFloat(targetStr) || 0;

  // Quick helper: set Stop Loss by %
  const setStopByPct = (pct: number) => {
    if (entryPrice <= 0) return;
    const sl = Math.round(entryPrice * (1 - pct / 100) * 10) / 10;
    setStopLossStr(sl.toString());
  };

  // Quick helper: set Target by R:R multiplier
  const setTargetByRR = (ratio: number) => {
    if (entryPrice <= 0 || stopLoss <= 0 || stopLoss >= entryPrice) return;
    const risk = entryPrice - stopLoss;
    const tgt = Math.round((entryPrice + risk * ratio) * 10) / 10;
    setTargetStr(tgt.toString());
  };

  // Core calculation
  const result = useMemo(() => {
    if (entryPrice <= 0) {
      return { isValid: false, hint: 'Enter your Entry / Buy Price' };
    }
    if (stopLoss <= 0) {
      return { isValid: false, hint: 'Enter your Stop Loss Price' };
    }
    if (stopLoss >= entryPrice) {
      return {
        isValid: false,
        hint: 'Stop Loss must be lower than Entry Price',
      };
    }

    let shares = 0;
    let plannedInvestment = 0;

    if (mode === 'AMOUNT') {
      plannedInvestment = parseFloat(investmentStr) || 0;
      shares = entryPrice > 0 ? Math.floor(plannedInvestment / entryPrice) : 0;
    } else {
      shares = parseInt(sharesStr) || 0;
      plannedInvestment = shares * entryPrice;
    }

    if (shares <= 0) {
      return {
        isValid: false,
        hint:
          mode === 'AMOUNT'
            ? `Investment must be at least ₹${formatPrice(
                entryPrice,
              )} (1 share)`
            : 'Enter quantity of at least 1 share',
      };
    }

    const actualInvestment = shares * entryPrice;
    const lossPerShare = entryPrice - stopLoss;
    const totalLoss = shares * lossPerShare;
    const lossPct = (lossPerShare / entryPrice) * 100;

    const hasTarget = target > entryPrice;
    const gainPerShare = hasTarget ? target - entryPrice : 0;
    const totalGain = shares * gainPerShare;
    const gainPct = hasTarget ? (gainPerShare / entryPrice) * 100 : 0;

    const rrRatio =
      hasTarget && lossPerShare > 0
        ? (gainPerShare / lossPerShare).toFixed(1)
        : null;

    return {
      isValid: true,
      shares,
      actualInvestment,
      lossPerShare,
      totalLoss,
      lossPct: lossPct.toFixed(1),
      hasTarget,
      gainPerShare,
      totalGain,
      gainPct: gainPct.toFixed(1),
      rrRatio,
    };
  }, [mode, investmentStr, sharesStr, entryPrice, stopLoss, target]);

  return (
    <ScrollView
      style={[styles.screen, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.container}
      keyboardShouldPersistTaps="handled"
    >
      {/* 1. Selected Stock Banner */}
      <View
        style={[
          styles.stockBanner,
          {
            backgroundColor: colors.surface,
            borderColor: colors.border,
          },
        ]}
      >
        <View style={styles.stockBannerLeft}>
          <View style={styles.tickerRow}>
            <Text style={styles.stockBannerSymbol}>
              {ticker.replace('.NS', '')}
            </Text>
            {category && (
              <View
                style={[
                  styles.catBadge,
                  {
                    backgroundColor: isDark
                      ? 'rgba(16, 185, 129, 0.18)'
                      : 'rgba(16, 185, 129, 0.12)',
                  },
                ]}
              >
                <Text
                  style={[
                    styles.catBadgeText,
                    { color: isDark ? '#34D399' : '#059669' },
                  ]}
                >
                  {category === 'largecap'
                    ? 'Large Cap'
                    : category === 'midcap'
                    ? 'Mid Cap'
                    : 'Small Cap'}
                </Text>
              </View>
            )}
          </View>
          <Text
            style={[styles.stockBannerName, { color: colors.textMuted }]}
            numberOfLines={1}
          >
            {stockName}
          </Text>
        </View>

        <Pressable
          onPress={() => navigation.goBack()}
          style={[
            styles.changeBtn,
            {
              backgroundColor: isDark ? '#1E293B' : '#F1F5F9',
              borderColor: colors.border,
            },
          ]}
        >
          <MaterialDesignIcons
            name="swap-horizontal"
            size={14}
            color={colors.tint}
          />
          <Text style={[styles.changeBtnText, { color: colors.tint }]}>
            Change Stock
          </Text>
        </Pressable>
      </View>

      {/* 2. Choose Mode: By Investment Amount vs By Number of Shares */}
      <View
        style={[
          styles.card,
          {
            backgroundColor: colors.surface,
            borderColor: colors.border,
          },
        ]}
      >
        <Text style={styles.cardHeader}>
          1. How Much Do You Want To Invest?
        </Text>

        {/* Mode Toggle Tabs */}
        <View
          style={[
            styles.modeToggle,
            {
              backgroundColor: isDark ? '#14141A' : '#F1F5F9',
              borderColor: colors.border,
            },
          ]}
        >
          <Pressable
            onPress={() => setMode('AMOUNT')}
            style={[
              styles.modeTab,
              mode === 'AMOUNT' && {
                backgroundColor: colors.tint,
              },
            ]}
          >
            <Text
              style={[
                styles.modeTabText,
                { color: mode === 'AMOUNT' ? '#FFFFFF' : colors.textSecondary },
              ]}
            >
              By Amount (₹)
            </Text>
          </Pressable>

          <Pressable
            onPress={() => setMode('QUANTITY')}
            style={[
              styles.modeTab,
              mode === 'QUANTITY' && {
                backgroundColor: colors.tint,
              },
            ]}
          >
            <Text
              style={[
                styles.modeTabText,
                {
                  color: mode === 'QUANTITY' ? '#FFFFFF' : colors.textSecondary,
                },
              ]}
            >
              By Shares (Qty)
            </Text>
          </Pressable>
        </View>

        {/* Input depending on mode */}
        {mode === 'AMOUNT' ? (
          <View style={styles.inputGroup}>
            <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>
              Investment Amount (₹)
            </Text>
            <TextInput
              value={investmentStr}
              onChangeText={setInvestmentStr}
              keyboardType="decimal-pad"
              placeholder="25000"
              placeholderTextColor={colors.textMuted}
              style={[
                styles.input,
                {
                  color: colors.text,
                  backgroundColor: isDark ? '#16161C' : '#F8FAFC',
                  borderColor: colors.border,
                },
              ]}
            />
            {/* Quick Amount Presets */}
            <View style={styles.presetsRow}>
              {AMOUNT_PRESETS.map(amt => (
                <Pressable
                  key={amt}
                  onPress={() => setInvestmentStr(amt.toString())}
                  style={[
                    styles.presetChip,
                    {
                      backgroundColor:
                        investmentStr === amt.toString()
                          ? colors.tint
                          : isDark
                          ? '#16161C'
                          : '#F1F5F9',
                      borderColor:
                        investmentStr === amt.toString()
                          ? isDark
                            ? '#34D399'
                            : '#059669'
                          : colors.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.presetChipText,
                      {
                        color:
                          investmentStr === amt.toString()
                            ? '#FFFFFF'
                            : colors.textSecondary,
                      },
                    ]}
                  >
                    ₹{amt >= 100000 ? `${amt / 100000}L` : `${amt / 1000}k`}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>
        ) : (
          <View style={styles.inputGroup}>
            <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>
              Number of Shares
            </Text>
            <TextInput
              value={sharesStr}
              onChangeText={setSharesStr}
              keyboardType="number-pad"
              placeholder="25"
              placeholderTextColor={colors.textMuted}
              style={[
                styles.input,
                {
                  color: colors.text,
                  backgroundColor: isDark ? '#16161C' : '#F8FAFC',
                  borderColor: colors.border,
                },
              ]}
            />
            {/* Quick Quantity Presets */}
            <View style={styles.presetsRow}>
              {QUANTITY_PRESETS.map(qty => (
                <Pressable
                  key={qty}
                  onPress={() => setSharesStr(qty.toString())}
                  style={[
                    styles.presetChip,
                    {
                      backgroundColor:
                        sharesStr === qty.toString()
                          ? colors.tint
                          : isDark
                          ? '#16161C'
                          : '#F1F5F9',
                      borderColor:
                        sharesStr === qty.toString()
                          ? isDark
                            ? '#34D399'
                            : '#059669'
                          : colors.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.presetChipText,
                      {
                        color:
                          sharesStr === qty.toString()
                            ? '#FFFFFF'
                            : colors.textSecondary,
                      },
                    ]}
                  >
                    {qty} sh
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>
        )}
      </View>

      {/* 3. Trade Prices (Entry, Stop Loss, Target) */}
      <View
        style={[
          styles.card,
          {
            backgroundColor: colors.surface,
            borderColor: colors.border,
          },
        ]}
      >
        <Text style={styles.cardHeader}>2. Trade Prices</Text>

        <View style={styles.inputsRow}>
          {/* Entry Price */}
          <View style={styles.inputCol}>
            <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>
              Buy / Entry Price (₹)
            </Text>
            <TextInput
              value={entryPriceStr}
              onChangeText={setEntryPriceStr}
              keyboardType="decimal-pad"
              placeholder="1000"
              placeholderTextColor={colors.textMuted}
              style={[
                styles.input,
                {
                  color: colors.text,
                  backgroundColor: isDark ? '#16161C' : '#F8FAFC',
                  borderColor: colors.border,
                },
              ]}
            />
          </View>

          {/* Stop Loss Price */}
          <View style={styles.inputCol}>
            <View style={styles.labelWithBadge}>
              <Text
                style={[styles.inputLabel, { color: colors.textSecondary }]}
              >
                Stop Loss (₹)
              </Text>
              {result.isValid && (
                <Text style={[styles.badge, { color: colors.critical }]}>
                  -{result.lossPct}%
                </Text>
              )}
            </View>
            <TextInput
              value={stopLossStr}
              onChangeText={setStopLossStr}
              keyboardType="decimal-pad"
              placeholder="960"
              placeholderTextColor={colors.textMuted}
              style={[
                styles.input,
                {
                  color: colors.text,
                  backgroundColor: isDark ? '#16161C' : '#F8FAFC',
                  borderColor: colors.border,
                },
              ]}
            />
          </View>
        </View>

        {/* Quick Stop Loss helper buttons */}
        <View style={styles.helperRow}>
          <Text style={[styles.helperLabel, { color: colors.textMuted }]}>
            Quick SL:
          </Text>
          {[2, 3, 4, 5, 7].map(pct => (
            <Pressable
              key={pct}
              onPress={() => setStopByPct(pct)}
              style={[
                styles.helperChip,
                {
                  backgroundColor: isDark ? '#1E293B' : '#F1F5F9',
                  borderColor: isDark
                    ? 'rgba(255, 255, 255, 0.08)'
                    : 'rgba(0, 0, 0, 0.06)',
                },
              ]}
            >
              <Text style={[styles.helperChipText, { color: colors.critical }]}>
                -{pct}%
              </Text>
            </Pressable>
          ))}
        </View>

        {/* Target Price (Optional) */}
        <View style={styles.targetBlock}>
          <View style={styles.labelWithBadge}>
            <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>
              Target Price (₹){' '}
              <Text style={styles.optionalText}>(optional)</Text>
            </Text>
            {result.isValid && result.hasTarget && (
              <Text style={[styles.badge, { color: '#16A34A' }]}>
                +{result.gainPct}%
              </Text>
            )}
          </View>
          <TextInput
            value={targetStr}
            onChangeText={setTargetStr}
            keyboardType="decimal-pad"
            placeholder="1080"
            placeholderTextColor={colors.textMuted}
            style={[
              styles.input,
              {
                color: colors.text,
                backgroundColor: isDark ? '#16161C' : '#F8FAFC',
                borderColor: colors.border,
              },
            ]}
          />
          {/* Quick Target by R:R */}
          <View style={styles.helperRow}>
            <Text style={[styles.helperLabel, { color: colors.textMuted }]}>
              Quick Target:
            </Text>
            {[1.5, 2.0, 2.5, 3.0].map(rr => (
              <Pressable
                key={rr}
                onPress={() => setTargetByRR(rr)}
                style={[
                  styles.helperChip,
                  {
                    backgroundColor: isDark ? '#1E293B' : '#F1F5F9',
                    borderColor: isDark
                      ? 'rgba(255, 255, 255, 0.08)'
                      : 'rgba(0, 0, 0, 0.06)',
                  },
                ]}
              >
                <Text style={[styles.helperChipText, { color: '#16A34A' }]}>
                  1:{rr}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>
      </View>

      {/* 4. RESULT CARD - COMPLETELY SIMPLE & EFFECTIVE */}
      <View
        style={[
          styles.resultCard,
          {
            backgroundColor: isDark ? '#141824' : '#F0F6FF',
            borderColor: isDark ? '#2B426E' : '#93C5FD',
          },
        ]}
      >
        {result.isValid ? (
          <>
            <View style={styles.resultTopRow}>
              <View>
                <Text
                  style={[
                    styles.resultTitle,
                    { color: isDark ? '#34D399' : '#059669' },
                  ]}
                >
                  RECOMMENDED ORDER
                </Text>
                <Text style={styles.resultQuantity}>
                  Buy {result.shares} Shares
                </Text>
                <Text
                  style={[styles.resultSubCost, { color: colors.textMuted }]}
                >
                  Total Investment: ₹{formatPrice(result.actualInvestment)}
                </Text>
              </View>

              {result.hasTarget && result.rrRatio && (
                <View
                  style={[
                    styles.rrPill,
                    {
                      backgroundColor:
                        parseFloat(result.rrRatio) >= 1.5
                          ? 'rgba(22, 163, 74, 0.15)'
                          : 'rgba(217, 119, 6, 0.15)',
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.rrPillText,
                      {
                        color:
                          parseFloat(result.rrRatio) >= 1.5
                            ? '#16A34A'
                            : '#D97706',
                      },
                    ]}
                  >
                    1 : {result.rrRatio} R:R
                  </Text>
                </View>
              )}
            </View>

            {/* Profit & Loss Comparison Boxes */}
            <View style={styles.comparisonRow}>
              {/* If Stop Loss Hits */}
              <View
                style={[
                  styles.outcomeBox,
                  {
                    backgroundColor: isDark
                      ? 'rgba(239, 68, 68, 0.10)'
                      : 'rgba(254, 242, 242, 1)',
                    borderColor: isDark ? 'rgba(239, 68, 68, 0.3)' : '#FCA5A5',
                  },
                ]}
              >
                <View style={styles.outcomeHeader}>
                  <MaterialDesignIcons
                    name="arrow-down-bold"
                    size={14}
                    color={colors.critical}
                  />
                  <Text
                    style={[styles.outcomeLabel, { color: colors.critical }]}
                  >
                    IF STOP LOSS HITS
                  </Text>
                </View>
                <Text style={[styles.outcomeValue, { color: colors.critical }]}>
                  -{formatPrice(result.totalLoss)}
                </Text>
                <Text style={[styles.outcomeSub, { color: colors.textMuted }]}>
                  -{result.lossPct}% (Exit at ₹{stopLoss})
                </Text>
              </View>

              {/* If Target Hits */}
              {result.hasTarget && (
                <View
                  style={[
                    styles.outcomeBox,
                    {
                      backgroundColor: isDark
                        ? 'rgba(34, 197, 94, 0.10)'
                        : 'rgba(240, 253, 244, 1)',
                      borderColor: isDark
                        ? 'rgba(34, 197, 94, 0.3)'
                        : '#86EFAC',
                    },
                  ]}
                >
                  <View style={styles.outcomeHeader}>
                    <MaterialDesignIcons
                      name="arrow-up-bold"
                      size={14}
                      color="#16A34A"
                    />
                    <Text style={[styles.outcomeLabel, { color: '#16A34A' }]}>
                      IF TARGET HITS
                    </Text>
                  </View>
                  <Text style={[styles.outcomeValue, { color: '#16A34A' }]}>
                    +{formatPrice(result.totalGain)}
                  </Text>
                  <Text
                    style={[styles.outcomeSub, { color: colors.textMuted }]}
                  >
                    +{result.gainPct}% (Exit at ₹{target})
                  </Text>
                </View>
              )}
            </View>
          </>
        ) : (
          <View style={styles.emptyState}>
            <MaterialDesignIcons
              name="calculator-variant-outline"
              size={32}
              color={colors.textMuted}
            />
            <Text style={[styles.emptyHint, { color: colors.textMuted }]}>
              {result.hint}
            </Text>
          </View>
        )}
      </View>

      {/* 5. ON-DEVICE QUANT AI SIMULATION CARD */}
      {result.isValid && (
        <AiRiskCard
          entryPrice={entryPrice}
          targetPrice={target > 0 ? target : entryPrice * 1.08}
          stopLossPrice={stopLoss}
          totalCapital={
            mode === 'AMOUNT'
              ? Math.max(50000, (parseFloat(investmentStr) || 25000) * 4)
              : Math.max(50000, (result.actualInvestment ?? 25000) * 4)
          }
          category={category}
          compositeScore={compositeScore}
          holdingDaysMax={suggestedHoldingDays}
        />
      )}

      <RNView style={styles.spacer} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  container: {
    padding: 14,
    gap: 12,
  },
  stockBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  stockBannerLeft: {
    flex: 1,
    gap: 3,
  },
  tickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  stockBannerSymbol: {
    fontSize: 16,
    fontWeight: '800',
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
  stockBannerName: {
    fontSize: 12,
  },
  changeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
  },
  changeBtnText: {
    fontSize: 12,
    fontWeight: '700',
  },
  card: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 14,
    gap: 12,
  },
  cardHeader: {
    fontSize: 14,
    fontWeight: '700',
  },
  modeToggle: {
    flexDirection: 'row',
    borderRadius: 8,
    borderWidth: 1,
    padding: 3,
    gap: 4,
  },
  modeTab: {
    flex: 1,
    paddingVertical: 7,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modeTabText: {
    fontSize: 12,
    fontWeight: '700',
  },
  inputGroup: {
    gap: 6,
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: '600',
  },
  input: {
    borderRadius: 8,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 16,
    fontWeight: '700',
  },
  presetsRow: {
    flexDirection: 'row',
    gap: 6,
  },
  presetChip: {
    flex: 1,
    paddingVertical: 7,
    borderRadius: 6,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  presetChipText: {
    fontSize: 11,
    fontWeight: '700',
  },
  inputsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  inputCol: {
    flex: 1,
    gap: 5,
  },
  labelWithBadge: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  optionalText: {
    fontSize: 10,
    fontWeight: '400',
  },
  badge: {
    fontSize: 11,
    fontWeight: '700',
  },
  helperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
  },
  helperLabel: {
    fontSize: 11,
    fontWeight: '500',
  },
  helperChip: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
    borderWidth: 1,
  },
  helperChipText: {
    fontSize: 11,
    fontWeight: '700',
  },
  targetBlock: {
    gap: 5,
    marginTop: 2,
  },
  resultCard: {
    borderRadius: 14,
    borderWidth: 1.5,
    padding: 14,
    gap: 12,
  },
  resultTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  resultTitle: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  resultQuantity: {
    fontSize: 26,
    fontWeight: '800',
    marginTop: 2,
  },
  resultSubCost: {
    fontSize: 12,
    fontWeight: '500',
    marginTop: 2,
  },
  rrPill: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  rrPillText: {
    fontSize: 11,
    fontWeight: '700',
  },
  comparisonRow: {
    flexDirection: 'row',
    gap: 10,
  },
  outcomeBox: {
    flex: 1,
    padding: 10,
    borderRadius: 8,
    borderWidth: 1,
    gap: 3,
  },
  outcomeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  outcomeLabel: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  outcomeValue: {
    fontSize: 17,
    fontWeight: '800',
    marginTop: 2,
  },
  outcomeSub: {
    fontSize: 10,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 18,
    gap: 6,
  },
  emptyHint: {
    fontSize: 13,
    fontWeight: '500',
  },
  spacer: {
    height: 30,
  },
});
