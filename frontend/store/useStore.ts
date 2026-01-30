import { create } from "zustand";
import { Strategy, DeckStrategy } from "@/types/strategy";
import { loadMarketplaceData, addOwnedStrategy, saveMarketplaceData, addStrategy as addStrategyToStorage } from "@/lib/storage";
import { loadDeckData, saveDeckData, addToDeckStorage, updateDeckStrategy as updateDeckStrategyInStorage, removeFromDeckStorage } from "@/lib/deck-storage";
import { AdvancedBacktestResult } from "@/lib/api";

interface Store {
  strategies: Strategy[];
  ownedStrategies: string[];
  deck: DeckStrategy[];
  publisherPublicKey: string | null;
  backtestResults: Record<string, AdvancedBacktestResult>; // strategyId -> results

  addStrategy: (strategy: Strategy) => void;
  purchaseStrategy: (strategyId: string) => Promise<void>;
  addToDeck: (strategy: Strategy) => void;
  updateDeckStrategy: (strategyId: string, updates: Partial<DeckStrategy>) => void;
  removeFromDeck: (strategyId: string) => void;
  setPublisherPublicKey: (key: string) => void;
  deployActiveStrategies: () => Promise<void>;
  setBacktestResults: (strategyId: string, results: AdvancedBacktestResult) => void;
  getBacktestResults: (strategyId: string) => AdvancedBacktestResult | null;
}

// Initial dummy data
const initialStrategies: Strategy[] = [
  {
    id: "str_001",
    name: "Momentum Surge Hunter",
    author: "Alex Chen",
    ticker: "SPY",
    owner: "user_123",
    access: "paid",
    price: 45,
    summary: "Captures explosive momentum breakouts with adaptive volatility filters.",
    blocks: ["RSI", "MACD"],
    notes: "Optimized for trending markets with strong directional bias.",
    curve: [
      ["2024-01-01", 1000],
      ["2024-02-01", 1150],
      ["2024-03-01", 1080],
      ["2024-04-01", 1320],
      ["2024-05-01", 1250],
      ["2024-06-01", 1500],
    ],
    stats: { cagr: 0.18, dd: 0.05, sharpe: 2.1 },
    strategy_config: {
      entry_rules: {
        conditions: [
          { indicator: "RSI", condition: "less_than", threshold: 40, description: "RSI oversold" }
        ],
        logic: "OR"
      },
      exit_rules: {
        conditions: [
          { indicator: "RSI", condition: "greater_than", threshold: 60, description: "RSI neutral" }
        ],
        logic: "OR"
      },
      risk_management: {
        stop_loss_percentage: 0.03,
        take_profit_percentage: 0.06
      }
    }
  },
  {
    id: "str_002",
    name: "Volatility Compression Play",
    author: "Sarah Martinez",
    ticker: "QQQ",
    owner: "user_456",
    access: "free",
    summary: "Exploits low volatility squeeze patterns followed by directional expansion.",
    blocks: ["Bollinger"],
    curve: [
      ["2024-01-01", 1000],
      ["2024-02-01", 920],
      ["2024-03-01", 1050],
      ["2024-04-01", 1180],
      ["2024-05-01", 1100],
      ["2024-06-01", 1250],
    ],
    stats: { cagr: 0.11, dd: 0.06, sharpe: 1.5 },
    strategy_config: {
      entry_rules: {
        conditions: [
          { indicator: "RSI", condition: "less_than", threshold: 35, description: "RSI oversold" }
        ],
        logic: "OR"
      },
      exit_rules: {
        conditions: [
          { indicator: "RSI", condition: "greater_than", threshold: 65, description: "RSI overbought" }
        ],
        logic: "OR"
      },
      risk_management: {
        stop_loss_percentage: 0.025,
        take_profit_percentage: 0.05
      }
    }
  },
  {
    id: "str_003",
    name: "Mean Reversion Alpha",
    author: "Michael Zhang",
    ticker: "AAPL",
    owner: "user_789",
    access: "paid",
    price: 75,
    summary: "Statistical arbitrage on short-term price deviations from equilibrium.",
    blocks: ["RSI", "SMA"],
    curve: [
      ["2024-01-01", 1000],
      ["2024-02-01", 1120],
      ["2024-03-01", 1280],
      ["2024-04-01", 1180],
      ["2024-05-01", 1400],
      ["2024-06-01", 1550],
    ],
    stats: { cagr: 0.22, dd: 0.03, sharpe: 2.4 },
    strategy_config: {
      entry_rules: {
        conditions: [
          { indicator: "RSI", condition: "less_than", threshold: 30, description: "RSI deeply oversold" }
        ],
        logic: "OR"
      },
      exit_rules: {
        conditions: [
          { indicator: "RSI", condition: "greater_than", threshold: 70, description: "RSI overbought" }
        ],
        logic: "OR"
      },
      risk_management: {
        stop_loss_percentage: 0.02,
        take_profit_percentage: 0.05
      }
    }
  },
  {
    id: "str_004",
    name: "Trend Following Beast",
    author: "David Park",
    ticker: "TSLA",
    owner: "user_234",
    access: "paid",
    price: 60,
    summary: "Multi-timeframe trend confirmation with momentum acceleration filters.",
    blocks: ["EMA", "MACD"],
    curve: [
      ["2024-01-01", 1000],
      ["2024-02-01", 1200],
      ["2024-03-01", 1050],
      ["2024-04-01", 1450],
      ["2024-05-01", 1320],
      ["2024-06-01", 1650],
    ],
    stats: { cagr: 0.25, dd: 0.08, sharpe: 1.9 },
    strategy_config: {
      entry_rules: {
        conditions: [
          { indicator: "MACD", condition: "crossover_above", threshold: 0, description: "MACD bullish crossover" }
        ],
        logic: "OR"
      },
      exit_rules: {
        conditions: [
          { indicator: "MACD", condition: "crossover_below", threshold: 0, description: "MACD bearish crossover" }
        ],
        logic: "OR"
      },
      risk_management: {
        stop_loss_percentage: 0.04,
        take_profit_percentage: 0.08
      }
    }
  },
  {
    id: "str_005",
    name: "Swing Scalper Pro",
    author: "Emma Rodriguez",
    ticker: "NVDA",
    owner: "user_567",
    access: "free",
    summary: "High-frequency swing trades on intraday momentum reversals.",
    blocks: ["RSI"],
    curve: [
      ["2024-01-01", 1000],
      ["2024-02-01", 1080],
      ["2024-03-01", 1180],
      ["2024-04-01", 1120],
      ["2024-05-01", 1300],
      ["2024-06-01", 1420],
    ],
    stats: { cagr: 0.16, dd: 0.04, sharpe: 1.8 },
    strategy_config: {
      entry_rules: {
        conditions: [
          { indicator: "RSI", condition: "less_than", threshold: 35, description: "RSI oversold" }
        ],
        logic: "OR"
      },
      exit_rules: {
        conditions: [
          { indicator: "RSI", condition: "greater_than", threshold: 65, description: "RSI neutral" }
        ],
        logic: "OR"
      },
      risk_management: {
        stop_loss_percentage: 0.025,
        take_profit_percentage: 0.05
      }
    }
  },
  {
    id: "str_006",
    name: "Breakout Sniper",
    author: "James Liu",
    ticker: "META",
    owner: "user_890",
    access: "paid",
    price: 55,
    summary: "Precision entries on confirmed volatility breakouts with volume validation.",
    blocks: ["Bollinger", "EMA"],
    curve: [
      ["2024-01-01", 1000],
      ["2024-02-01", 1140],
      ["2024-03-01", 1320],
      ["2024-04-01", 1250],
      ["2024-05-01", 1480],
      ["2024-06-01", 1600],
    ],
    stats: { cagr: 0.20, dd: 0.05, sharpe: 2.0 },
    strategy_config: {
      entry_rules: {
        conditions: [
          { indicator: "RSI", condition: "less_than", threshold: 40, description: "RSI oversold" }
        ],
        logic: "OR"
      },
      exit_rules: {
        conditions: [
          { indicator: "RSI", condition: "greater_than", threshold: 60, description: "RSI neutral" }
        ],
        logic: "OR"
      },
      risk_management: {
        stop_loss_percentage: 0.03,
        take_profit_percentage: 0.06
      }
    }
  },
];

export const useStore = create<Store>((set, get) => {
  // Load persisted data or use initial strategies
  const loaded = typeof window !== 'undefined' ? loadMarketplaceData() : { strategies: [], ownedStrategies: [] };
  const hasStoredStrategies = loaded.strategies.length > 0;

  // Load persisted deck data
  const loadedDeck = typeof window !== 'undefined' ? loadDeckData() : [];

  return {
    strategies: hasStoredStrategies ? loaded.strategies : initialStrategies,
    ownedStrategies: loaded.ownedStrategies,
    deck: loadedDeck,
    publisherPublicKey: null,
    backtestResults: {},

  addStrategy: (strategy) => {
    console.log("🏪 Store: Adding strategy with price:", strategy.price);
    addStrategyToStorage(strategy);
    set((state) => {
      console.log("🏪 Store: Before adding, strategies count:", state.strategies.length);
      const newStrategies = [...state.strategies, strategy];
      console.log("🏪 Store: After adding, strategies count:", newStrategies.length);
      console.log("🏪 Store: New strategy in array has price:", newStrategies[newStrategies.length - 1].price);
      saveMarketplaceData(newStrategies, state.ownedStrategies);
      return { strategies: newStrategies };
    });
  },

  purchaseStrategy: async (strategyId) => {
    try {
      console.log("🔄 Starting purchase for strategy:", strategyId);

      const strategy = useStore.getState().strategies.find(s => s.id === strategyId);
      if (!strategy) {
        throw new Error("Strategy not found");
      }

      if (strategy.access === "free") {
        // Free strategy - just add to owned
        set((state) => {
          const newOwned = [...state.ownedStrategies, strategyId];
          saveMarketplaceData(state.strategies, newOwned);
          return { ownedStrategies: newOwned };
        });
        console.log("✅ Free strategy added");
        return;
      }

      // Paid strategy - simulate x402 payment with delay
      if (!strategy.price || !strategy.owner) {
        throw new Error("Strategy missing price or payment address");
      }

      console.log("💰 Simulating x402 payment for strategy:", strategyId);
      console.log("💵 Price:", strategy.price, "USDC on Base");
      console.log("📫 Pay to:", strategy.owner);

      // Simulate payment processing delay (2-3 seconds)
      await new Promise(resolve => setTimeout(resolve, 2000 + Math.random() * 1000));

      // Payment successful - add to owned
      set((state) => {
        const newOwned = [...state.ownedStrategies, strategyId];
        saveMarketplaceData(state.strategies, newOwned);
        return { ownedStrategies: newOwned };
      });

      console.log("✅ Strategy purchased and unlocked");
    } catch (error) {
      console.error("❌ Purchase failed:", error);
      throw error;
    }
  },

  addToDeck: (strategy) =>
    set((state) => {
      if (state.deck.some((s) => s.id === strategy.id)) {
        return state;
      }
      const deckStrategy: DeckStrategy = {
        ...strategy,
        active: true,
        priority: 3,
      };
      const newDeck = [...state.deck, deckStrategy];
      saveDeckData(newDeck);
      return {
        deck: newDeck,
      };
    }),

  updateDeckStrategy: (strategyId, updates) =>
    set((state) => {
      const newDeck = state.deck.map((s) =>
        s.id === strategyId ? { ...s, ...updates } : s
      );
      saveDeckData(newDeck);
      return { deck: newDeck };
    }),

  removeFromDeck: (strategyId) =>
    set((state) => {
      const newDeck = state.deck.filter((s) => s.id !== strategyId);
      saveDeckData(newDeck);
      return { deck: newDeck };
    }),

  setPublisherPublicKey: (key) =>
    set({ publisherPublicKey: key }),

  deployActiveStrategies: async () => {
    const { deck } = get();
    const activeStrategies = deck.filter((s) => s.active);

    // Simulate deployment delay
    await new Promise((resolve) => setTimeout(resolve, 1500));

    // In a real app, this would send strategies to a deployment service
    console.log("Deploying active strategies:", activeStrategies.map((s) => s.name));

    return Promise.resolve();
  },

  setBacktestResults: (strategyId, results) =>
    set((state) => ({
      backtestResults: {
        ...state.backtestResults,
        [strategyId]: results,
      },
    })),

  getBacktestResults: (strategyId) => {
    const state = get();
    return state.backtestResults[strategyId] || null;
  },
  };
});

