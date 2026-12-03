import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import StockSelectScreen from '@/screens/StockSelectScreen';
import CalculatorScreen from '@/screens/CalculatorScreen';
import { useThemeColors } from '@/hooks/useThemeColors';
import type { CalculatorStackParamList } from '@/navigation/types';

const Stack = createNativeStackNavigator<CalculatorStackParamList>();

export default function CalculatorNavigator() {
  const colors = useThemeColors();

  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: {
          backgroundColor: colors.surface,
        },
        headerTintColor: colors.text,
      }}
    >
      <Stack.Screen
        name="StockSelect"
        component={StockSelectScreen}
        options={{
          title: 'Select Stock',
        }}
      />
      <Stack.Screen
        name="PositionSizer"
        component={CalculatorScreen}
        options={({ route }) => ({
          title: route.params?.ticker
            ? `${route.params.ticker.replace('.NS', '')} Sizer`
            : 'Position Sizer',
        })}
      />
    </Stack.Navigator>
  );
}

