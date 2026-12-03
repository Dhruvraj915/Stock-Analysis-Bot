import type { NavigatorScreenParams } from '@react-navigation/native';
import type { CapCategory } from '@/lib/types';

export type CalculatorStackParamList = {
  StockSelect: undefined;
  PositionSizer:
    | {
        ticker?: string;
        name?: string;
        entryPrice?: number;
        stopLoss?: number;
        target?: number;
        category?: CapCategory;
        compositeScore?: number;
        suggestedHoldingDays?: number;
      }
    | undefined;
};

export type TabParamList = {
  Overview: undefined;
  Calculator: undefined;
  Watchlist: undefined;
  History: undefined;
};

export type RootStackParamList = {
  Tabs: NavigatorScreenParams<TabParamList>;
  StockDetail: { ticker: string };
  PositionSizer: CalculatorStackParamList['PositionSizer'];
};

declare global {
  namespace ReactNavigation {
    interface RootParamList extends RootStackParamList {}
  }
}
