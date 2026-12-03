import React from 'react';
import { StyleSheet, View, ViewStyle } from 'react-native';
import Svg, { Circle, Path, Polygon } from 'react-native-svg';
import { Text } from '@/components/Themed';
import { useColorScheme } from '@/components/useColorScheme';

interface BrandLogoMarkProps {
  size?: number;
  style?: ViewStyle;
}

/**
 * Geometric Bullvesta Emblem
 * Pure vector geometric mark with upward horns, chiseled shield brow, and breakout diamond.
 */
export function BrandLogoMark({ size = 26, style }: BrandLogoMarkProps) {
  const scheme = useColorScheme();
  const isDark = scheme === 'dark';

  const hornLeft = isDark ? '#34D399' : '#059669';
  const hornRight = isDark ? '#059669' : '#047857';
  const faceLeft = '#10B981';
  const faceRight = isDark ? '#047857' : '#059669';
  const earLeft = isDark ? '#059669' : '#047857';
  const earRight = isDark ? '#047857' : '#03543F';
  const crownDiamond = isDark ? '#FFFFFF' : '#0F172A';
  const crownCore = '#10B981';

  return (
    <View style={[{ width: size, height: size }, style]}>
      <Svg width={size} height={size} viewBox="0 0 100 100" fill="none">
        {/* Left sweeping horn */}
        <Path
          d="M12 20 C 14 34, 28 44, 46 48 L 46 36 C 32 32, 22 26, 18 18 Q 15 16 12 20 Z"
          fill={hornLeft}
        />
        {/* Right sweeping horn */}
        <Path
          d="M88 20 C 86 34, 72 44, 54 48 L 54 36 C 68 32, 78 26, 82 18 Q 85 16 88 20 Z"
          fill={hornRight}
        />

        {/* Strong Bull Face & Brow (Faceted Shield) */}
        {/* Left Brow & Face */}
        <Polygon points="50,28 32,44 50,82 50,48" fill={faceLeft} />
        {/* Right Brow & Face */}
        <Polygon points="50,28 68,44 50,82 50,48" fill={faceRight} />

        {/* Left & Right Ears */}
        <Polygon points="20,44 32,44 26,52" fill={earLeft} />
        <Polygon points="80,44 68,44 74,52" fill={earRight} />

        {/* Crown Breakout Diamond / Candlestick Peak */}
        <Polygon points="50,16 58,28 50,38 42,28" fill={crownDiamond} />
        <Circle cx="50" cy="27" r="2.5" fill={crownCore} />
      </Svg>
    </View>
  );
}

interface BrandLogoProps {
  size?: number;
  showWordmark?: boolean;
  textSize?: number;
  style?: ViewStyle;
}

export function BrandLogo({
  size = 26,
  showWordmark = true,
  textSize = 20,
  style,
}: BrandLogoProps) {
  const scheme = useColorScheme();
  const isDark = scheme === 'dark';

  return (
    <View style={[styles.logoRow, style]}>
      <BrandLogoMark size={size} />
      {showWordmark && (
        <View style={styles.textContainer}>
          <Text
            style={[
              styles.bullText,
              {
                fontSize: textSize,
                color: isDark ? '#FFFFFF' : '#0F172A',
              },
            ]}
          >
            Bull
          </Text>
          <Text
            style={[
              styles.vestaText,
              {
                fontSize: textSize,
                color: '#10B981',
              },
            ]}
          >
            vesta
          </Text>
        </View>
      )}
    </View>
  );
}

interface BrandHeaderProps {
  style?: ViewStyle;
}

/**
 * Premium header component with Brand Logo + Live Indicator
 */
export function BrandHeader({ style }: BrandHeaderProps) {
  const scheme = useColorScheme();
  const isDark = scheme === 'dark';

  return (
    <View style={[styles.headerContainer, style]}>
      <BrandLogo size={28} textSize={21} />
      <View
        style={[
          styles.livePill,
          {
            backgroundColor: isDark
              ? 'rgba(16, 185, 129, 0.12)'
              : 'rgba(16, 185, 129, 0.10)',
            borderColor: isDark
              ? 'rgba(16, 185, 129, 0.28)'
              : 'rgba(16, 185, 129, 0.22)',
          },
        ]}
      >
        <View style={styles.liveDotPulse} />
        <View style={styles.liveDot} />
        <Text
          style={[styles.liveText, { color: isDark ? '#34D399' : '#059669' }]}
        >
          LIVE
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  logoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'transparent',
  },
  textContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'transparent',
  },
  bullText: {
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  vestaText: {
    fontWeight: '700',
    letterSpacing: -0.5,
  },
  headerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    paddingRight: 14,
    backgroundColor: 'transparent',
  },
  livePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 3.5,
    borderRadius: 12,
    borderWidth: 1,
  },
  liveDotPulse: {
    position: 'absolute',
    left: 8,
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: 'rgba(16, 185, 129, 0.4)',
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#10B981',
  },
  liveText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
});
