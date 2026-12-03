import React from 'react';
import { Pressable, ScrollView, StyleSheet } from 'react-native';

import { Text } from '@/components/Themed';
import { useColorScheme } from '@/components/useColorScheme';
import { SortOption } from '@/lib/data';
import { useThemeColors } from '@/hooks/useThemeColors';

interface SortChipsProps {
  currentSort: SortOption;
  onSelectSort: (sort: SortOption) => void;
}

const SORT_LABELS: Record<SortOption, string> = {
  newest: 'Recent',
  highest_return: 'Top Gainers',
  lowest_return: 'Pullbacks',
  highest_score: 'Score',
  risk_reward: 'Best R:R',
};

export function SortChips({
  currentSort,
  onSelectSort,
}: SortChipsProps) {
  const colors = useThemeColors();
  const scheme = useColorScheme();
  const isDark = scheme === 'dark';

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={styles.scroll}
      contentContainerStyle={styles.content}
    >
      {/* Sort options */}
      {(Object.keys(SORT_LABELS) as SortOption[]).map(key => {
        const active = currentSort === key;
        return (
          <Pressable
            key={key}
            onPress={() => onSelectSort(key)}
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
              {SORT_LABELS[key]}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: {
    marginVertical: 4,
  },
  content: {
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
});
