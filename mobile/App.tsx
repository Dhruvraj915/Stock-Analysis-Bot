import React, { useEffect, useState } from 'react';
import { StatusBar, useColorScheme } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import RootNavigator from '@/navigation/RootNavigator';
import { WatchlistProvider } from '@/context/WatchlistContext';
import { SplashScreen } from '@/components/SplashScreen';
import { preloadDiscoverData } from '@/lib/data';

export default function App() {
  const isDark = useColorScheme() === 'dark';
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    let mounted = true;

    preloadDiscoverData().finally(() => {
      if (mounted) {
        setIsReady(true);
      }
    });

    // Safeguard timeout: splash will never be stuck for more than 800ms
    const maxTimer = setTimeout(() => {
      if (mounted) {
        setIsReady(true);
      }
    }, 800);

    return () => {
      mounted = false;
      clearTimeout(maxTimer);
    };
  }, []);

  return (
    <SafeAreaProvider>
      <WatchlistProvider>
        <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />
        <RootNavigator />
        <SplashScreen isReady={isReady} />
      </WatchlistProvider>
    </SafeAreaProvider>
  );
}
