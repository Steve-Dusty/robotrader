export type StrategyAccess = "free" | "paid";

export type StrategyBlock = "RSI" | "MACD" | "EMA" | "SMA" | "Bollinger" | "Custom";

export interface Strategy {
  id: string;
  name: string;
  owner: string;
  author?: string;
  ticker?: string;
  access: StrategyAccess;
  price?: number;
  summary: string;
  blocks?: StrategyBlock[];
  customBlock?: string;
  notes?: string;
  file?: string;
  curve: [string, number][];
  stats: {
    cagr: number;
    dd: number;
    sharpe: number;
  };
  strategy_config?: {
    entry_rules: {
      conditions: Array<{
        indicator: string;
        condition: string;
        threshold?: number;
        description?: string;
      }>;
      logic: "AND" | "OR";
    };
    exit_rules: {
      conditions: Array<{
        indicator: string;
        condition: string;
        threshold?: number;
        description?: string;
      }>;
      logic: "AND" | "OR";
    };
    risk_management?: {
      stop_loss_percentage?: number;
      take_profit_percentage?: number;
    };
  };
}

export interface DeckStrategy extends Strategy {
  active: boolean;
  priority: number;
}
