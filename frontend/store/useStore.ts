import { create } from "zustand";
import { Strategy, DeckStrategy } from "@/types/strategy";
import { loadMarketplaceData, addOwnedStrategy, saveMarketplaceData, addStrategy as addStrategyToStorage } from "@/lib/storage";
import { loadDeckData, saveDeckData, addToDeckStorage, updateDeckStrategy as updateDeckStrategyInStorage, removeFromDeckStorage } from "@/lib/deck-storage";
import { AdvancedBacktestResult } from "@/lib/api";
import { purchaseWithX402, registerStrategyForPayment } from "@/lib/x402";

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
    owner: "0x94EbCa00f94038c9217E022aE3cF149827cA8f59",
    access: "paid",
    price: 0.005,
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
    owner: "0x94EbCa00f94038c9217E022aE3cF149827cA8f59",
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
    owner: "0x94EbCa00f94038c9217E022aE3cF149827cA8f59",
    access: "paid",
    price: 0.005,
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

      // Paid strategy - use x402 payment protocol
      if (!strategy.price || !strategy.owner) {
        throw new Error("Strategy missing price or payment address");
      }

      console.log("💰 Starting x402 payment for strategy:", strategyId);
      console.log("💵 Price:", strategy.price, "USDC on Base");
      console.log("📫 Pay to:", strategy.owner);

      // Execute x402 payment flow
      const result = await purchaseWithX402(
        strategyId,
        strategy.price,
        strategy.owner
      );

      if (!result.success) {
        throw new Error(result.message || "Payment failed");
      }

      // Payment successful - add to owned
      set((state) => {
        const newOwned = [...state.ownedStrategies, strategyId];
        saveMarketplaceData(state.strategies, newOwned);
        return { ownedStrategies: newOwned };
      });

      console.log("✅ Strategy purchased via x402:", result);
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

    // Prepare strategies for deployment
    const strategies = deck.map((s) => ({
      id: s.id,
      name: s.name,
      ticker: s.ticker || "SPY",
      active: s.active,
      priority: s.priority,
      blocks: s.blocks,
      stats: s.stats,
      strategy_config: (s as any).strategy_config || {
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
          stop_loss_percentage: 0.03,
          take_profit_percentage: 0.06
        }
      }
    }));

    const activeStrategies = strategies.filter((s) => s.active);
    console.log("🚀 Deploying strategies to backend:", activeStrategies.map((s) => s.name));

    try {
      const response = await fetch("http://localhost:8000/trading/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ strategies }),
      });

      if (!response.ok) {
        const error = await response.text();
        throw new Error(`Deployment failed: ${error}`);
      }

      const result = await response.json();
      console.log("✅ Deployment successful:", result);
      return result;
    } catch (error) {
      console.error("❌ Deployment error:", error);
      throw error;
    }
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

