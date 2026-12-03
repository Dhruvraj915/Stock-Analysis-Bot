import React from 'react';
import { Animated, Pressable, StyleSheet } from 'react-native';
import { MaterialDesignIcons } from '@react-native-vector-icons/material-design-icons';
import {
  BottomTabBar,
  createBottomTabNavigator,
  type BottomTabBarProps,
  type BottomTabHeaderProps,
} from '@react-navigation/bottom-tabs';
import { Header, getHeaderTitle } from '@react-navigation/elements';
import { BrandHeader } from '@/components/BrandLogo';
import HistoryScreen from '@/screens/HistoryScreen';
import OverviewScreen from '@/screens/OverviewScreen';
import StockSelectScreen from '@/screens/StockSelectScreen';
import WatchlistScreen from '@/screens/WatchlistScreen';
import {
  ScrollVisibilityProvider,
  useScrollVisibility,
} from '@/context/ScrollVisibilityContext';
import { useThemeColors } from '@/hooks/useThemeColors';
import type { TabParamList } from '@/navigation/types';

const Tab = createBottomTabNavigator<TabParamList>();

function CollapsibleHeader(props: BottomTabHeaderProps) {
  const colors = useThemeColors();
  const { headerTranslateY, headerOpacity } = useScrollVisibility();

  return (
    <Animated.View
      style={[
        styles.headerContainer,
        {
          transform: [{ translateY: headerTranslateY }],
          opacity: headerOpacity,
          backgroundColor: colors.surface,
          borderBottomColor: colors.border,
        },
      ]}
      pointerEvents="box-none"
    >
      <Header
        {...props.options}
        layout={props.layout}
        title={getHeaderTitle(props.options, props.route.name)}
      />
    </Animated.View>
  );
}

function CollapsibleTabBar(props: BottomTabBarProps) {
  const { tabBarTranslateY, tabBarOpacity } = useScrollVisibility();

  return (
    <Animated.View
      style={[
        styles.tabBarContainer,
        {
          transform: [{ translateY: tabBarTranslateY }],
          opacity: tabBarOpacity,
        },
      ]}
      pointerEvents="box-none"
    >
      <BottomTabBar {...props} />
    </Animated.View>
  );
}

function TabNavigatorContent() {
  const colors = useThemeColors();
  const { showBars } = useScrollVisibility();

  return (
    <Tab.Navigator
      tabBar={props => <CollapsibleTabBar {...props} />}
      screenListeners={{
        state: () => {
          showBars();
        },
      }}
      screenOptions={{
        headerShown: true,
        headerTransparent: true,
        header: props => <CollapsibleHeader {...props} />,
        tabBarActiveTintColor: colors.tint,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
        },
        headerStyle: {
          backgroundColor: 'transparent',
        },
        headerTintColor: colors.text,
        animation: 'none',
        tabBarButton: props => (
          <Pressable {...props} android_ripple={undefined} />
        ),
      }}
    >
      <Tab.Screen
        name="Overview"
        component={OverviewScreen}
        options={{
          title: 'Discover',
          headerTitle: () => <BrandHeader />,
          tabBarLabel: 'Discover',
          tabBarIcon: ({ color, focused }) => (
            <MaterialDesignIcons
              name={focused ? 'compass' : 'compass-outline'}
              size={25}
              color={color}
            />
          ),
        }}
      />
      <Tab.Screen
        name="Calculator"
        component={StockSelectScreen}
        options={{
          title: 'Select Stock',
          tabBarLabel: 'Calculator',
          tabBarIcon: ({ color, focused }) => (
            <MaterialDesignIcons
              name={
                focused ? 'calculator-variant' : 'calculator-variant-outline'
              }
              size={25}
              color={color}
            />
          ),
        }}
      />
      <Tab.Screen
        name="Watchlist"
        component={WatchlistScreen}
        options={{
          title: 'Watchlist',
          tabBarLabel: 'Watchlist',
          tabBarIcon: ({ color, focused }) => (
            <MaterialDesignIcons
              name={focused ? 'star' : 'star-outline'}
              size={25}
              color={color}
            />
          ),
        }}
      />
      <Tab.Screen
        name="History"
        component={HistoryScreen}
        options={{
          title: 'Trade History',
          tabBarLabel: 'History',
          tabBarIcon: ({ color }) => (
            <MaterialDesignIcons name="history" size={25} color={color} />
          ),
        }}
      />
    </Tab.Navigator>
  );
}

export default function TabNavigator() {
  return (
    <ScrollVisibilityProvider>
      <TabNavigatorContent />
    </ScrollVisibilityProvider>
  );
}

const styles = StyleSheet.create({
  headerContainer: {
    width: '100%',
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  tabBarContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    zIndex: 100,
  },
});
