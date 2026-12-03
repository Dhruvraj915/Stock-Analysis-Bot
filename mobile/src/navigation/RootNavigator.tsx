import {
  DarkTheme,
  DefaultTheme,
  NavigationContainer,
  ThemeProvider,
} from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import CalculatorScreen from '@/screens/CalculatorScreen';
import StockDetailScreen from '@/screens/StockDetailScreen';
import TabNavigator from '@/navigation/TabNavigator';
import { useColorScheme } from '@/components/useColorScheme';
import type { RootStackParamList } from '@/navigation/types';

const Stack = createNativeStackNavigator<RootStackParamList>();

const BullvestaDarkTheme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    primary: '#10B981',
    background: '#0B0F19',
    card: '#131926',
    border: 'rgba(255, 255, 255, 0.08)',
    text: '#FFFFFF',
  },
};

const BullvestaLightTheme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    primary: '#059669',
    background: '#F8FAFC',
    card: '#FFFFFF',
    border: 'rgba(15, 23, 42, 0.08)',
    text: '#0F172A',
  },
};

export default function RootNavigator() {
  const colorScheme = useColorScheme();
  const theme = colorScheme === 'dark' ? BullvestaDarkTheme : BullvestaLightTheme;

  return (
    <ThemeProvider value={theme}>
      <NavigationContainer theme={theme}>
        <Stack.Navigator
          screenOptions={{
            headerTintColor: theme.colors.primary,
            headerStyle: {
              backgroundColor: theme.colors.card,
            },
            headerTitleStyle: {
              color: theme.colors.text,
            },
          }}
        >
          <Stack.Screen
            name="Tabs"
            component={TabNavigator}
            options={{ headerShown: false }}
          />
          <Stack.Screen
            name="StockDetail"
            component={StockDetailScreen}
            options={{ title: '' }}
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
      </NavigationContainer>
    </ThemeProvider>
  );
}
