"use client";

import { useState } from "react";
import { AdvancedChart } from "@/components/charts/advanced-chart";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { runBacktest, type BacktestResult } from "@/lib/api";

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
    <div className="min-h-screen bg-black">
      <div className="max-w-7xl mx-auto px-6 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-semibold text-white mb-2">
            Advanced Market Charts
          </h1>
          <p className="text-slate-400">
            Real-time market data with technical indicators powered by yfinance
          </p>
        </div>

        {/* Ticker Selection */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Select Stock</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2 mb-4">
              {popularTickers.map((ticker) => (
                <Button
                  key={ticker}
                  onClick={() => setSelectedTicker(ticker)}
                  variant={selectedTicker === ticker ? "default" : "outline"}
                  size="sm"
                  className={
                    selectedTicker === ticker
                      ? "bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-500 hover:to-blue-500"
                      : ""
                  }
                >
                  {ticker}
                </Button>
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
              <Button onClick={handleCustomTicker} variant="outline">
                Load
              </Button>
              <Button
                onClick={runSimpleBacktest}
                disabled={loadingBacktest}
                className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-500 hover:to-blue-500"
              >
                {loadingBacktest ? "Running..." : "Backtest"}
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Main Chart */}
        <div className="mb-6">
          <AdvancedChart ticker={selectedTicker} showControls={true} />
        </div>

        {/* Backtest Results */}
        {backtestResult && (
          <>
            <Card className="mb-6">
              <CardHeader>
                <CardTitle>Backtest Results - {backtestResult.ticker}</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div>
                    <div className="text-xs text-slate-500 mb-1">Initial Capital</div>
                    <div className="text-lg font-semibold text-white">
                      ${backtestResult.initial_capital.toLocaleString()}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-500 mb-1">Final Value</div>
                    <div className="text-lg font-semibold text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-blue-400">
                      ${backtestResult.final_value.toLocaleString(undefined, {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-500 mb-1">Total Return</div>
                    <div
                      className={`text-lg font-semibold ${
                        backtestResult.total_return >= 0
                          ? "text-green-400"
                          : "text-red-400"
                      }`}
                    >
                      {(backtestResult.total_return * 100).toFixed(2)}%
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-500 mb-1">CAGR</div>
                    <div className="text-lg font-semibold text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-blue-400">
                      {(backtestResult.cagr * 100).toFixed(2)}%
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-500 mb-1">Max Drawdown</div>
                    <div className="text-lg font-semibold text-red-400">
                      {(backtestResult.max_drawdown * 100).toFixed(2)}%
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-500 mb-1">Sharpe Ratio</div>
                    <div className="text-lg font-semibold text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-blue-400">
                      {backtestResult.sharpe.toFixed(2)}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-500 mb-1">Strategy</div>
                    <div className="text-lg font-semibold text-white capitalize">
                      {backtestResult.strategy.replace("_", " ")}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-500 mb-1">Period</div>
                    <div className="text-lg font-semibold text-white">
                      {backtestResult.period.toUpperCase()}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Equity Curve */}
            <AdvancedChart
              equityCurve={backtestResult.equity_curve}
              showControls={false}
            />
          </>
        )}

        {/* Info Section */}
        <Card className="mt-6">
          <CardHeader>
            <CardTitle>Features</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
              <div>
                <h3 className="font-semibold text-white mb-2">Chart Types</h3>
                <ul className="space-y-1 text-slate-400">
                  <li>• Line Chart - Simple price visualization</li>
                  <li>• Area Chart - Filled price chart</li>
                  <li>• OHLC Chart - Open, High, Low, Close bars</li>
                </ul>
              </div>
              <div>
                <h3 className="font-semibold text-white mb-2">
                  Technical Indicators
                </h3>
                <ul className="space-y-1 text-slate-400">
                  <li>• EMA (20, 50) - Exponential Moving Average</li>
                  <li>• SMA (20, 50) - Simple Moving Average</li>
                  <li>• RSI - Relative Strength Index</li>
                  <li>• MACD - Moving Average Convergence Divergence</li>
                  <li>• Bollinger Bands - Volatility indicator</li>
                </ul>
              </div>
              <div>
                <h3 className="font-semibold text-white mb-2">Time Frames</h3>
                <ul className="space-y-1 text-slate-400">
                  <li>• 1 Month to 5 Years</li>
                  <li>• Daily intervals</li>
                  <li>• Real-time data via yfinance</li>
                </ul>
              </div>
              <div>
                <h3 className="font-semibold text-white mb-2">
                  Backtesting
                </h3>
                <ul className="space-y-1 text-slate-400">
                  <li>• Buy & Hold strategy simulation</li>
                  <li>• Performance metrics (CAGR, Sharpe, Drawdown)</li>
                  <li>• Equity curve visualization</li>
                </ul>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
