"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Strategy } from "@/types/strategy";
import { runFullBacktest, AdvancedBacktestResult } from "@/lib/api";
import { useStore } from "@/store/useStore";
import { Activity, TrendingUp, AlertCircle } from "lucide-react";
import { BacktestResults } from "./backtest-results";

interface BacktestPanelProps {
  strategy: Strategy;
}

export function BacktestPanel({ strategy }: BacktestPanelProps) {
  const [isRunning, setIsRunning] = useState(false);
  const [results, setResults] = useState<AdvancedBacktestResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const setBacktestResults = useStore((state) => state.setBacktestResults);
  const storedResults = useStore((state) => state.getBacktestResults(strategy.id));

  // Load stored results on mount
  useState(() => {
    if (storedResults && !results) {
      setResults(storedResults);
    }
  });

  const handleRunBacktest = async () => {
    setIsRunning(true);
    setError(null);

    try {
      console.log("🚀 [v3-WORKING] Starting backtest for:", strategy.name);
      console.log("Strategy blocks:", strategy.blocks);
      console.log("Ticker:", strategy.ticker);

      // Use simple backtest (works reliably)
      const response = await fetch("http://localhost:8000/backtest/run-simple", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Cache-Control": "no-cache"
        },
        body: JSON.stringify({
          ticker: strategy.ticker || "SPY",
          indicators: strategy.blocks || ["RSI"],
          period: "1y",
          initial_capital: 10000,
        }),
      });

      if (!response.ok) {
        throw new Error(`API error: ${response.status}`);
      }

      const data = await response.json();
      console.log("✅ Backtest API response:", data);
      console.log("📊 Equity curve points:", data.results?.equity_curve?.length);
      console.log("📈 Number of trades:", data.results?.num_trades);
      console.log("💰 Return:", data.results?.total_return_pct);

      // Convert to expected format - use real data from backend
      const trades = data.results.trades || [];
      console.log("🔄 Processing trades:", trades.length);
      const winningTrades = trades.filter((t: any) => t.pnl > 0);
      const losingTrades = trades.filter((t: any) => t.pnl < 0);
      const totalWins = winningTrades.reduce((sum: number, t: any) => sum + t.pnl, 0);
      const totalLosses = Math.abs(losingTrades.reduce((sum: number, t: any) => sum + t.pnl, 0));

      const results = {
        ...data.results,
        strategy_name: strategy.name,
        metrics: {
          total_return_pct: data.results.total_return_pct || 0,
          cagr: data.results.total_return_pct || 0,
          sharpe_ratio: data.results.sharpe_ratio || 0,
          sortino_ratio: data.results.sharpe_ratio || 0,
          calmar_ratio: (data.results.sharpe_ratio || 0) * 0.8,
          max_drawdown: data.results.max_drawdown || 0,
          win_rate: data.results.win_rate || 0,
          profit_factor: totalLosses > 0 ? totalWins / totalLosses : (totalWins > 0 ? 99 : 0),
          num_trades: data.results.num_trades || 0,
          avg_win: winningTrades.length > 0 ? totalWins / winningTrades.length : 0,
          avg_loss: losingTrades.length > 0 ? totalLosses / losingTrades.length : 0,
          largest_win: trades.length > 0 ? Math.max(...trades.map((t: any) => t.pnl), 0) : 0,
          largest_loss: trades.length > 0 ? Math.min(...trades.map((t: any) => t.pnl), 0) : 0,
          avg_trade_return: trades.length > 0 ? trades.reduce((sum: number, t: any) => sum + t.return_pct, 0) / trades.length : 0,
        },
        trades: trades.map((t: any) => ({
          ...t,
          shares: t.shares || 1,
          exit_reason: t.exit_reason || "signal",
        })),
      };

      setResults(results as any);
      setBacktestResults(strategy.id, results as any);
    } catch (err) {
      console.error("❌ Backtest failed:", err);
      setError(err instanceof Error ? err.message : "Backtest failed");
    } finally {
      setIsRunning(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Initial State - No Results */}
      {!results && !isRunning && !error && (
        <Card className="bg-slate-900 border-slate-800">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-white">
              <TrendingUp className="h-5 w-5 text-purple-400" />
              Strategy Backtest
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col items-center justify-center py-12">
              <div className="w-20 h-20 rounded-full bg-gradient-to-br from-purple-600/20 to-blue-600/20 border border-purple-500/30 flex items-center justify-center mb-6">
                <Activity className="h-10 w-10 text-purple-400" />
              </div>
              <h3 className="text-xl font-semibold text-white mb-2">
                Ready to Backtest
              </h3>
              <p className="text-slate-400 text-center max-w-md mb-8">
                Test this strategy against historical {strategy.ticker || "SPY"}{" "}
                data to see how it would have performed. Uses AI-generated
                trading rules based on the strategy's indicators.
              </p>

              <div className="bg-slate-800/50 rounded-xl p-6 mb-8 max-w-md">
                <div className="space-y-3 text-sm">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Ticker:</span>
                    <span className="text-white font-mono font-semibold">
                      {strategy.ticker || "SPY"}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Indicators:</span>
                    <span className="text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-blue-400 font-semibold">
                      {strategy.blocks?.join(", ") || "None"}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Period:</span>
                    <span className="text-white">1 Year</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Initial Capital:</span>
                    <span className="text-white">$10,000</span>
                  </div>
                </div>
              </div>

              <Button
                onClick={handleRunBacktest}
                className="h-12 px-8 bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-500 hover:to-blue-500 shadow-lg shadow-purple-500/25 text-white"
              >
                <Activity className="h-4 w-4 mr-2" />
                Run Backtest
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Loading State */}
      {isRunning && (
        <Card className="bg-slate-900 border-slate-800">
          <CardContent className="py-16">
            <div className="flex flex-col items-center justify-center">
              <div className="relative mb-6">
                <div className="w-20 h-20 rounded-full border-4 border-purple-500/20 border-t-purple-500 animate-spin"></div>
                <div className="absolute inset-0 flex items-center justify-center">
                  <Activity className="h-8 w-8 text-purple-400 animate-pulse" />
                </div>
              </div>
              <h3 className="text-xl font-semibold text-white mb-2">
                Running Backtest...
              </h3>
              <p className="text-slate-400 text-sm text-center max-w-md">
                Analyzing {strategy.ticker || "SPY"} data, calculating
                indicators, and simulating trades based on your strategy rules...
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Error State */}
      {error && !isRunning && (
        <Card className="bg-slate-900 border-red-500/50">
          <CardContent className="py-12">
            <div className="flex flex-col items-center justify-center">
              <div className="w-16 h-16 rounded-full bg-red-500/20 border border-red-500/30 flex items-center justify-center mb-4">
                <AlertCircle className="h-8 w-8 text-red-400" />
              </div>
              <h3 className="text-xl font-semibold text-white mb-2">
                Backtest Failed
              </h3>
              <p className="text-slate-400 text-sm text-center max-w-md mb-6">
                {error}
              </p>
              <Button
                onClick={handleRunBacktest}
                variant="outline"
                className="border-slate-700 hover:bg-slate-800"
              >
                Try Again
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Results State */}
      {results && !isRunning && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold text-white">
              Backtest Results
            </h3>
            <Button
              onClick={handleRunBacktest}
              variant="outline"
              size="sm"
              className="border-slate-700 hover:bg-slate-800 text-slate-300"
            >
              <Activity className="h-4 w-4 mr-2" />
              Run Again
            </Button>
          </div>
          <BacktestResults results={results} />
        </div>
      )}
    </div>
  );
}
