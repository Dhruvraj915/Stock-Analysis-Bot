import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from '@/components/Themed';
import { useColorScheme } from '@/components/useColorScheme';
import { useThemeColors } from '@/hooks/useThemeColors';
import {
  FALLBACK_INDICES,
  fetchMarketIndices,
  IndexItem,
  MarketIndicesData,
} from '@/lib/marketIndices';

interface MarketRegimeCardProps {
  refreshTrigger?: number;
}

export function MarketRegimeCard({ refreshTrigger }: MarketRegimeCardProps) {
  const colors = useThemeColors();
  const scheme = useColorScheme();
  const isDark = scheme === 'dark';

  const [indices, setIndices] = useState<MarketIndicesData>(FALLBACK_INDICES);

  useEffect(() => {
    let isMounted = true;

    const loadIndices = async () => {
      try {
        const data = await fetchMarketIndices();
        if (isMounted) {
          setIndices(data);
        }
      } catch {
        // Fallback kept
      }
    };

    loadIndices();
    const intervalId = setInterval(loadIndices, 30000);

    return () => {
      isMounted = false;
      clearInterval(intervalId);
    };
  }, [refreshTrigger]);

  const renderIndexCard = (item: IndexItem) => {
    const isGain = item.change >= 0;
    const gainColor = isDark ? '#34D399' : '#059669';
    const lossColor = isDark ? '#F87171' : '#DC2626';
    const trendColor = isGain ? gainColor : lossColor;

    const pillBg = isDark
      ? isGain
        ? 'rgba(16, 185, 129, 0.16)'
        : 'rgba(239, 68, 68, 0.16)'
      : isGain
      ? 'rgba(16, 185, 129, 0.12)'
      : 'rgba(239, 68, 68, 0.12)';

    const formattedPrice = `₹${item.price.toLocaleString('en-IN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;

    const formattedChange = `${isGain ? '+' : ''}${item.change.toFixed(2)}`;
    const formattedPct = `${isGain ? '+' : ''}${item.changePct.toFixed(2)}%`;

    return (
      <View
        key={item.symbol}
        style={[
          styles.indexCard,
          {
            backgroundColor: isDark ? '#141824' : '#FFFFFF',
            borderColor: isDark
              ? 'rgba(255, 255, 255, 0.08)'
              : 'rgba(0, 0, 0, 0.08)',
          },
        ]}
      >
        <View style={styles.cardHeader}>
          <Text
            style={[styles.indexName, { color: colors.textSecondary }]}
            numberOfLines={1}
          >
            {item.name}
          </Text>
          <View style={[styles.pillBadge, { backgroundColor: pillBg }]}>
            <Text style={[styles.pillText, { color: trendColor }]}>
              {isGain ? '▲' : '▼'} {formattedPct}
            </Text>
          </View>
        </View>

        <Text
          style={[styles.priceText, { color: colors.text }]}
          numberOfLines={1}
        >
          {formattedPrice}
        </Text>

        <View style={styles.changeRow}>
          <Text
            style={[styles.changeText, { color: trendColor }]}
            numberOfLines={1}
          >
            {formattedChange}
          </Text>
          <Text style={[styles.marketTag, { color: colors.textMuted }]}>
            NSE
          </Text>
        </View>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      {renderIndexCard(indices.nifty)}
      {renderIndexCard(indices.bankNifty)}
    </View>
  );
}

// Named alias for semantic clarity
export const MarketIndicesStrip = MarketRegimeCard;

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 10,
  },
  indexCard: {
    flex: 1,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 3,
    elevation: 2,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
    backgroundColor: 'transparent',
  },
  indexName: {
    fontSize: 11.5,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  pillBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 5,
  },
  pillText: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  priceText: {
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: -0.3,
    marginBottom: 4,
  },
  changeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'transparent',
  },
  changeText: {
    fontSize: 11.5,
    fontWeight: '600',
  },
  marketTag: {
    fontSize: 10,
    fontWeight: '600',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
});
