"use client";

import { useState } from "react";
import { AdvancedChart } from "@/components/charts/advanced-chart";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { runBacktest, type BacktestResult } from "@/lib/api";
import { BarChart3, TrendingUp, Activity, LineChart } from "lucide-react";

export default function ChartsPage() {
  const [customTicker, setCustomTicker] = useState("");
  const [selectedTicker, setSelectedTicker] = useState("SPY");
  const [backtestResult, setBacktestResult] = useState<BacktestResult | null>(null);
  const [loadingBacktest, setLoadingBacktest] = useState(false);

  const popularTickers = ["SPY", "AAPL", "MSFT", "GOOGL", "TSLA", "NVDA", "AMD", "META"];

  const handleCustomTicker = () => {
    if (customTicker.trim()) {
      setSelectedTicker(customTicker.toUpperCase().trim());
    }
  };

  const runSimpleBacktest = async () => {
    setLoadingBacktest(true);
    try {
      const result = await runBacktest(selectedTicker, "buy_hold", "1y", 10000);
      setBacktestResult(result);
    } catch (error) {
      console.error("Backtest error:", error);
    } finally {
      setLoadingBacktest(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#09090b]">
      <div className="max-w-7xl mx-auto px-6 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-2xl font-display text-[#fafafa] mb-2">Market Charts</h1>
          <p className="text-sm text-[#71717a]">
            Real-time market data with technical indicators powered by yfinance
          </p>
        </div>

        {/* Ticker Selection */}
        <div className="bg-[#111113] border border-[rgba(255,255,255,0.08)] rounded-xl p-5 mb-6">
          <h3 className="text-[15px] font-semibold text-[#fafafa] mb-4">Select Stock</h3>
          <div className="flex flex-wrap gap-2 mb-4">
            {popularTickers.map((ticker) => (
              <button
                key={ticker}
                onClick={() => setSelectedTicker(ticker)}
                className={`h-8 px-4 text-[13px] font-medium rounded-md transition-all ${
                  selectedTicker === ticker
                    ? "bg-[#f59e0b] text-[#09090b] shadow-[0_0_12px_rgba(245,158,11,0.3)]"
                    : "bg-[#0c0c0e] border border-[rgba(255,255,255,0.08)] text-[#a1a1aa] hover:text-[#fafafa] hover:border-[rgba(255,255,255,0.15)]"
                }`}
              >
                {ticker}
              </button>
            ))}
          </div>

          <div className="flex gap-2">
            <Input
              placeholder="Enter custom ticker (e.g., BTC-USD, GLD)"
              value={customTicker}
              onChange={(e) => setCustomTicker(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleCustomTicker()}
              className="flex-1"
            />
            <Button onClick={handleCustomTicker} variant="outline" className="h-10">
              Load
            </Button>
            <Button
              onClick={runSimpleBacktest}
              disabled={loadingBacktest}
              className="h-10"
            >
              {loadingBacktest ? "Running..." : "Backtest"}
            </Button>
          </div>
        </div>

        {/* Main Chart */}
        <div className="mb-6">
          <AdvancedChart ticker={selectedTicker} showControls={true} />
        </div>

        {/* Backtest Results */}
        {backtestResult && (
          <>
            <div className="bg-[#111113] border border-[rgba(255,255,255,0.08)] rounded-xl p-5 mb-6">
              <h3 className="text-[15px] font-semibold text-[#fafafa] mb-4">
                Backtest Results - <span className="font-mono text-[#f59e0b]">{backtestResult.ticker}</span>
              </h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="bg-[#0c0c0e] rounded-lg p-4 border border-[rgba(255,255,255,0.04)]">
                  <div className="text-[10px] text-[#71717a] uppercase tracking-wide mb-1">Initial Capital</div>
                  <div className="text-lg font-mono font-semibold text-[#fafafa]">
                    ${backtestResult.initial_capital.toLocaleString()}
                  </div>
                </div>
                <div className="bg-[#0c0c0e] rounded-lg p-4 border border-[rgba(255,255,255,0.04)]">
                  <div className="text-[10px] text-[#71717a] uppercase tracking-wide mb-1">Final Value</div>
                  <div className="text-lg font-mono font-semibold text-[#f59e0b]">
                    ${backtestResult.final_value.toLocaleString(undefined, {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}
                  </div>
                </div>
                <div className="bg-[#0c0c0e] rounded-lg p-4 border border-[rgba(255,255,255,0.04)]">
                  <div className="text-[10px] text-[#71717a] uppercase tracking-wide mb-1">Total Return</div>
                  <div className={`text-lg font-mono font-semibold ${
                    backtestResult.total_return >= 0 ? "text-[#22c55e]" : "text-[#ef4444]"
                  }`}>
                    {backtestResult.total_return >= 0 ? "+" : ""}{(backtestResult.total_return * 100).toFixed(2)}%
                  </div>
                </div>
                <div className="bg-[#0c0c0e] rounded-lg p-4 border border-[rgba(255,255,255,0.04)]">
                  <div className="text-[10px] text-[#71717a] uppercase tracking-wide mb-1">CAGR</div>
                  <div className="text-lg font-mono font-semibold text-[#f59e0b]">
                    {(backtestResult.cagr * 100).toFixed(2)}%
                  </div>
                </div>
                <div className="bg-[#0c0c0e] rounded-lg p-4 border border-[rgba(255,255,255,0.04)]">
                  <div className="text-[10px] text-[#71717a] uppercase tracking-wide mb-1">Max Drawdown</div>
                  <div className="text-lg font-mono font-semibold text-[#ef4444]">
                    {(backtestResult.max_drawdown * 100).toFixed(2)}%
                  </div>
                </div>
                <div className="bg-[#0c0c0e] rounded-lg p-4 border border-[rgba(255,255,255,0.04)]">
                  <div className="text-[10px] text-[#71717a] uppercase tracking-wide mb-1">Sharpe Ratio</div>
                  <div className="text-lg font-mono font-semibold text-[#f59e0b]">
                    {backtestResult.sharpe.toFixed(2)}
                  </div>
                </div>
                <div className="bg-[#0c0c0e] rounded-lg p-4 border border-[rgba(255,255,255,0.04)]">
                  <div className="text-[10px] text-[#71717a] uppercase tracking-wide mb-1">Strategy</div>
                  <div className="text-lg font-semibold text-[#fafafa] capitalize">
                    {backtestResult.strategy.replace("_", " ")}
                  </div>
                </div>
                <div className="bg-[#0c0c0e] rounded-lg p-4 border border-[rgba(255,255,255,0.04)]">
                  <div className="text-[10px] text-[#71717a] uppercase tracking-wide mb-1">Period</div>
                  <div className="text-lg font-semibold text-[#fafafa]">
                    {backtestResult.period.toUpperCase()}
                  </div>
                </div>
              </div>
            </div>

            {/* Equity Curve */}
            <AdvancedChart
              equityCurve={backtestResult.equity_curve}
              showControls={false}
            />
          </>
        )}

        {/* Info Section */}
        <div className="bg-[#111113] border border-[rgba(255,255,255,0.08)] rounded-xl p-5 mt-6">
          <h3 className="text-[15px] font-semibold text-[#fafafa] mb-5">Features</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 text-sm">
            <div>
              <div className="flex items-center gap-2 mb-3">
                <div className="w-8 h-8 rounded-lg bg-[rgba(245,158,11,0.1)] flex items-center justify-center">
                  <LineChart className="w-4 h-4 text-[#f59e0b]" />
                </div>
                <h4 className="font-medium text-[#fafafa]">Chart Types</h4>
              </div>
              <ul className="space-y-1 text-[#71717a] text-xs">
                <li>Line Chart - Simple price visualization</li>
                <li>Area Chart - Filled price chart</li>
                <li>OHLC Chart - Open, High, Low, Close</li>
              </ul>
            </div>
            <div>
              <div className="flex items-center gap-2 mb-3">
                <div className="w-8 h-8 rounded-lg bg-[rgba(99,102,241,0.1)] flex items-center justify-center">
                  <Activity className="w-4 h-4 text-[#6366f1]" />
                </div>
                <h4 className="font-medium text-[#fafafa]">Indicators</h4>
              </div>
              <ul className="space-y-1 text-[#71717a] text-xs">
                <li>EMA/SMA Moving Averages</li>
                <li>RSI - Relative Strength Index</li>
                <li>MACD & Bollinger Bands</li>
              </ul>
            </div>
            <div>
              <div className="flex items-center gap-2 mb-3">
                <div className="w-8 h-8 rounded-lg bg-[rgba(34,197,94,0.1)] flex items-center justify-center">
                  <TrendingUp className="w-4 h-4 text-[#22c55e]" />
                </div>
                <h4 className="font-medium text-[#fafafa]">Time Frames</h4>
              </div>
              <ul className="space-y-1 text-[#71717a] text-xs">
                <li>1 Month to 5 Years</li>
                <li>Daily intervals</li>
                <li>Real-time data via yfinance</li>
              </ul>
            </div>
            <div>
              <div className="flex items-center gap-2 mb-3">
                <div className="w-8 h-8 rounded-lg bg-[rgba(239,68,68,0.1)] flex items-center justify-center">
                  <BarChart3 className="w-4 h-4 text-[#ef4444]" />
                </div>
                <h4 className="font-medium text-[#fafafa]">Backtesting</h4>
              </div>
              <ul className="space-y-1 text-[#71717a] text-xs">
                <li>Buy & Hold strategy</li>
                <li>Performance metrics</li>
                <li>Equity curve visualization</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
