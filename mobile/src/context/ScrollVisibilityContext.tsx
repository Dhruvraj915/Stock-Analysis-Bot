import React, {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
} from 'react';
import {
  Animated,
  Easing,
  NativeScrollEvent,
  NativeSyntheticEvent,
} from 'react-native';

interface ScrollVisibilityContextType {
  headerTranslateY: Animated.AnimatedInterpolation<number>;
  headerOpacity: Animated.AnimatedInterpolation<number>;
  tabBarTranslateY: Animated.AnimatedInterpolation<number>;
  tabBarOpacity: Animated.AnimatedInterpolation<number>;
  handleScroll: (event: NativeSyntheticEvent<NativeScrollEvent>) => void;
  showBars: () => void;
  hideBars: () => void;
}

const ScrollVisibilityContext =
  createContext<ScrollVisibilityContextType | null>(null);

export function ScrollVisibilityProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const animValue = useRef(new Animated.Value(0)).current; // 0 = visible, 1 = hidden
  const isHiddenRef = useRef(false);
  const lastScrollY = useRef(0);
  const scrollThreshold = 10;

  const hideBars = useCallback(() => {
    if (isHiddenRef.current) return;
    isHiddenRef.current = true;
    Animated.timing(animValue, {
      toValue: 1,
      duration: 220,
      easing: Easing.out(Easing.ease),
      useNativeDriver: true,
    }).start();
  }, [animValue]);

  const showBars = useCallback(() => {
    if (!isHiddenRef.current) return;
    isHiddenRef.current = false;
    Animated.timing(animValue, {
      toValue: 0,
      duration: 200,
      easing: Easing.out(Easing.ease),
      useNativeDriver: true,
    }).start();
  }, [animValue]);

  const handleScroll = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      const currentY = event.nativeEvent.contentOffset.y;
      const diff = currentY - lastScrollY.current;

      // Always restore bars when near or at the top
      if (currentY <= 20) {
        showBars();
        lastScrollY.current = Math.max(0, currentY);
        return;
      }

      // Scrolling down past top margin -> smoothly hide
      if (diff > scrollThreshold && currentY > 60) {
        hideBars();
      }
      // Scrolling up -> smoothly restore
      else if (diff < -scrollThreshold) {
        showBars();
      }

      lastScrollY.current = currentY;
    },
    [hideBars, showBars],
  );

  const headerTranslateY = useMemo(
    () =>
      animValue.interpolate({
        inputRange: [0, 1],
        outputRange: [0, -140],
      }),
    [animValue],
  );

  const headerOpacity = useMemo(
    () =>
      animValue.interpolate({
        inputRange: [0, 0.7, 1],
        outputRange: [1, 0.5, 0],
      }),
    [animValue],
  );

  const tabBarTranslateY = useMemo(
    () =>
      animValue.interpolate({
        inputRange: [0, 1],
        outputRange: [0, 140],
      }),
    [animValue],
  );

  const tabBarOpacity = useMemo(
    () =>
      animValue.interpolate({
        inputRange: [0, 0.7, 1],
        outputRange: [1, 0.5, 0],
      }),
    [animValue],
  );

  const value = useMemo(
    () => ({
      headerTranslateY,
      headerOpacity,
      tabBarTranslateY,
      tabBarOpacity,
      handleScroll,
      showBars,
      hideBars,
    }),
    [
      headerTranslateY,
      headerOpacity,
      tabBarTranslateY,
      tabBarOpacity,
      handleScroll,
      showBars,
      hideBars,
    ],
  );

  return (
    <ScrollVisibilityContext.Provider value={value}>
      {children}
    </ScrollVisibilityContext.Provider>
  );
}

export function useScrollVisibility() {
  const context = useContext(ScrollVisibilityContext);
  if (!context) {
    throw new Error(
      'useScrollVisibility must be used within a ScrollVisibilityProvider',
    );
  }
  return context;
}

