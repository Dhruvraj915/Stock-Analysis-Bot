import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Image,
  StyleSheet,
  View,
} from 'react-native';

interface SplashScreenProps {
  isReady: boolean;
  onFinish?: () => void;
}

export function SplashScreen({ isReady, onFinish }: SplashScreenProps) {
  const fadeAnim = useRef(new Animated.Value(1)).current;
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if (isReady) {
      // Hold splash briefly for smooth visual continuity before fading out
      const timer = setTimeout(() => {
        Animated.timing(fadeAnim, {
          toValue: 0,
          duration: 250,
          useNativeDriver: true,
        }).start(() => {
          setDismissed(true);
          onFinish?.();
        });
      }, 500);

      return () => clearTimeout(timer);
    }
  }, [isReady, fadeAnim, onFinish]);

  if (dismissed) {
    return null;
  }

  return (
    <Animated.View
      style={[
        styles.container,
        {
          opacity: fadeAnim,
        },
      ]}
      pointerEvents={isReady ? 'none' : 'auto'}
    >
      <View style={styles.centerContent}>
        <Image
          source={require('@/assets/splash_center.png')}
          style={styles.splashCenterImage}
          resizeMode="contain"
        />
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: '#0B0F19',
    zIndex: 99999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerContent: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
  },
  splashCenterImage: {
    width: 288,
    height: 288,
  },
});
