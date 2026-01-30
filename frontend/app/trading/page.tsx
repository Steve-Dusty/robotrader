"use client";

import { useState, useEffect, useRef } from "react";
import { useStore } from "@/store/useStore";
import { Button } from "@/components/ui/button";
import { Play, Square, TrendingUp, DollarSign, Activity, BarChart3, ArrowUpRight, ArrowDownRight } from "lucide-react";
import { LineChart, Line, ResponsiveContainer, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts";

interface TradingState {
  is_running: boolean;
  cash: number;
  positions_value: number;
  total_equity: number;
  total_pnl: number;
  pnl_percentage: number;
  total_trades: number;
  winning_trades: number;
  win_rate: number;
  positions: Position[];
  recent_orders: Order[];
  equity_curve: EquityPoint[];
  ai_decisions: AIDecision[];
}

interface Position {
  symbol: string;
  quantity: number;
  avg_entry_price: number;
  current_price: number;
  unrealized_pnl: number;
  strategy_id: string;
}

interface Order {
  id: string;
  symbol: string;
  side: "buy" | "sell";
  type: string;
  quantity: number;
  price: number;
  status: string;
  strategy_id: string;
  timestamp: string;
  filled_price: number;
  reason: string;
}

interface EquityPoint {
  timestamp: string;
  equity: number;
  cash: number;
  positions_value: number;
}

interface AIDecision {
  timestamp: string;
  action: "entry" | "exit" | "rotate_in" | "rotate_out";
  strategy: string;
  symbol: string;
  reasoning: string;
  confidence: "high" | "medium" | "low";
  pnl?: number;
}

export default function TradingDashboard() {
  const deck = useStore((state) => state.deck);
  const [tradingState, setTradingState] = useState<TradingState | null>(null);
  const [isStarting, setIsStarting] = useState(false);
  const [isStopping, setIsStopping] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const pollInterval = useRef<NodeJS.Timeout | null>(null);

  // Fetch trading state from API
  const fetchTradingState = async () => {
    try {
      const response = await fetch("http://localhost:8000/trading/state");

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const data = await response.json();

      if (data.success && data.state) {
        setTradingState(data.state);
        setError(null); // Clear any previous errors
      } else {
        throw new Error("Invalid response format from backend");
      }
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : "Unknown error";
      console.error("Failed to fetch trading state:", errorMsg);
      setError(errorMsg);
    }
  };

  // Poll every 2 seconds when trading is active
  useEffect(() => {
    fetchTradingState(); // Initial fetch

    const interval = setInterval(() => {
      fetchTradingState();
    }, 2000);

    pollInterval.current = interval;

    return () => {
      if (pollInterval.current) {
        clearInterval(pollInterval.current);
      }
    };
  }, []);

  const handleStart = async () => {
    setIsStarting(true);
    setError(null);

    try {
      // Send ALL strategies from deck (active + inactive) for intelligent rotation
      const allStrategies = deck.map((s) => ({
        id: s.id,
        name: s.name,
        ticker: s.ticker,
        active: s.active,
        priority: s.priority,
        strategy_config: (s as any).strategy_config || {}, // From backtest results
      }));

      const activeCount = allStrategies.filter((s) => s.active).length;

      if (activeCount === 0) {
        setError("No active strategies in deck. Please activate at least one strategy.");
        return;
      }

      console.log(`🚀 Starting with ${activeCount} active, ${allStrategies.length - activeCount} available for rotation`);

      const response = await fetch("http://localhost:8000/trading/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ strategies: allStrategies }),
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const data = await response.json();

      if (data.success) {
        console.log(`✅ Trading started with ${activeCount} active strategies`);
        setError(null);
      } else {
        throw new Error("Failed to start trading");
      }
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : "Unknown error";
      console.error("Failed to start trading:", errorMsg);
      setError(`Failed to start trading: ${errorMsg}`);
    } finally {
      setIsStarting(false);
    }
  };

  const handleStop = async () => {
    setIsStopping(true);
    setError(null);

    try {
      const response = await fetch("http://localhost:8000/trading/stop", {
        method: "POST",
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const data = await response.json();

      if (data.success) {
        console.log("✅ Trading stopped");
        setError(null);
      } else {
        throw new Error("Failed to stop trading");
      }
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : "Unknown error";
      console.error("Failed to stop trading:", errorMsg);
      setError(`Failed to stop trading: ${errorMsg}`);
    } finally {
      setIsStopping(false);
    }
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(value);
  };

  const formatPercentage = (value: number) => {
    return `${value >= 0 ? "+" : ""}${value.toFixed(2)}%`;
  };

  const formatTime = (timestamp: string) => {
    return new Date(timestamp).toLocaleTimeString();
  };

  // Transform equity curve for chart
  let chartData = tradingState?.equity_curve.map((point) => ({
    time: formatTime(point.timestamp),
    value: point.equity,
  })) || [];

  // Ensure at least 2 points for line chart (duplicate first point if needed)
  if (chartData.length === 1) {
    chartData = [chartData[0], { ...chartData[0] }];
  }

  return (
    <div className="min-h-screen bg-[#0a0a0a]">
      <div className="max-w-[1800px] mx-auto px-8 py-6">
        {/* Error Banner */}
        {error && (
          <div className="mb-6 p-4 bg-red-500/10 border border-red-500/30 rounded-xl">
            <div className="flex items-start gap-3">
              <div className="w-5 h-5 rounded-full bg-red-500/20 flex items-center justify-center flex-shrink-0 mt-0.5">
                <span className="text-red-400 text-xs font-bold">!</span>
              </div>
              <div className="flex-1">
                <p className="text-sm font-medium text-red-400 mb-1">Error</p>
                <p className="text-sm text-red-300">{error}</p>
              </div>
              <button
                onClick={() => setError(null)}
                className="text-red-400 hover:text-red-300 transition-colors"
              >
                <span className="text-lg leading-none">×</span>
              </button>
            </div>
          </div>
        )}

        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-semibold text-white mb-1">Live Trading Dashboard</h1>
            <p className="text-sm text-slate-500">
              Paper trading • {deck.filter((s) => s.active).length} active strategies
            </p>
          </div>

          <div className="flex items-center gap-3">
            {!tradingState?.is_running ? (
              <Button
                onClick={handleStart}
                disabled={isStarting || deck.filter((s) => s.active).length === 0}
                className="h-9 px-4 text-sm font-medium bg-gradient-to-r from-emerald-600 to-green-600 hover:from-emerald-500 hover:to-green-500 shadow-lg shadow-emerald-500/25 text-white disabled:opacity-50 disabled:cursor-not-allowed rounded-lg"
              >
                <Play className="h-4 w-4 mr-1.5" />
                {isStarting ? "Starting..." : "Start Trading"}
              </Button>
            ) : (
              <Button
                onClick={handleStop}
                disabled={isStopping}
                className="h-9 px-4 text-sm font-medium bg-gradient-to-r from-red-600 to-red-700 hover:from-red-500 hover:to-red-600 shadow-lg shadow-red-500/25 text-white disabled:opacity-50 disabled:cursor-not-allowed rounded-lg"
              >
                <Square className="h-4 w-4 mr-1.5" />
                {isStopping ? "Stopping..." : "Stop Trading"}
              </Button>
            )}

            {tradingState?.is_running && (
              <div className="flex items-center gap-2 px-4 py-2 bg-emerald-500/10 border border-emerald-500/20 rounded-lg">
                <div className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse" />
                <span className="text-sm font-medium text-emerald-400">Live</span>
              </div>
            )}
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-4 gap-6 mb-8">
          <StatCard
            icon={<DollarSign className="h-5 w-5 text-purple-400" />}
            label="Total Equity"
            value={formatCurrency(tradingState?.total_equity || 100000)}
            change={formatPercentage(tradingState?.pnl_percentage || 0)}
            positive={(tradingState?.pnl_percentage || 0) >= 0}
          />
          <StatCard
            icon={<TrendingUp className="h-5 w-5 text-blue-400" />}
            label="Total P&L"
            value={formatCurrency(tradingState?.total_pnl || 0)}
            change={`${tradingState?.total_trades || 0} trades`}
            positive={(tradingState?.total_pnl || 0) >= 0}
          />
          <StatCard
            icon={<Activity className="h-5 w-5 text-emerald-400" />}
            label="Win Rate"
            value={`${tradingState?.win_rate.toFixed(1) || 0}%`}
            change={`${tradingState?.winning_trades || 0}/${tradingState?.total_trades || 0}`}
            positive={(tradingState?.win_rate || 0) >= 50}
          />
          <StatCard
            icon={<BarChart3 className="h-5 w-5 text-orange-400" />}
            label="Cash Available"
            value={formatCurrency(tradingState?.cash || 100000)}
            change={formatCurrency(tradingState?.positions_value || 0) + " in positions"}
            positive={true}
          />
        </div>

        {/* Main Chart */}
        <div className="bg-gradient-to-br from-[#1a1a1a] to-[#0f0f0f] border border-white/10 rounded-3xl p-8 mb-8">
          <h2 className="text-xl font-bold text-white mb-6">Portfolio Value</h2>
          <div className="h-[400px]">
            {chartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" />
                  <XAxis
                    dataKey="time"
                    stroke="#64748b"
                    style={{ fontSize: "12px" }}
                  />
                  <YAxis
                    stroke="#64748b"
                    style={{ fontSize: "12px" }}
                    domain={["dataMin - 1000", "dataMax + 1000"]}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#1a1a1a",
                      border: "1px solid #ffffff20",
                      borderRadius: "8px",
                    }}
                    labelStyle={{ color: "#ffffff" }}
                  />
                  <Line
                    type="monotone"
                    dataKey="value"
                    stroke="#8b5cf6"
                    strokeWidth={2}
                    dot={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-slate-500">
                <BarChart3 className="h-12 w-12 mb-3 opacity-20" />
                <p className="text-sm">Start trading to see portfolio performance</p>
                {deck.filter((s) => s.active).length === 0 && (
                  <p className="text-xs mt-2 text-slate-600">Add strategies to your deck first</p>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="grid grid-cols-3 gap-6">
          {/* Positions */}
          <div className="bg-gradient-to-br from-[#1a1a1a] to-[#0f0f0f] border border-white/10 rounded-3xl p-8">
            <h2 className="text-xl font-bold text-white mb-6">Open Positions</h2>
            <div className="space-y-4">
              {tradingState?.positions && tradingState.positions.length > 0 ? (
                tradingState.positions.map((position) => (
                  <div
                    key={position.symbol}
                    className="flex items-center justify-between p-4 bg-white/[0.02] rounded-xl border border-white/5"
                  >
                    <div>
                      <p className="font-semibold text-white">{position.symbol}</p>
                      <p className="text-sm text-slate-400">
                        {position.quantity.toFixed(2)} shares @ {formatCurrency(position.avg_entry_price)}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-white">{formatCurrency(position.current_price)}</p>
                      <p className={`text-sm ${position.unrealized_pnl >= 0 ? "text-emerald-400" : "text-red-400"}`}>
                        {formatCurrency(position.unrealized_pnl)}
                      </p>
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center py-12">
                  <div className="w-12 h-12 mx-auto mb-3 rounded-xl bg-white/5 flex items-center justify-center">
                    <TrendingUp className="h-6 w-6 text-slate-600" />
                  </div>
                  <p className="text-sm text-slate-500">No open positions</p>
                  <p className="text-xs text-slate-600 mt-1">Positions will appear here when trades execute</p>
                </div>
              )}
            </div>
          </div>

          {/* Recent Orders */}
          <div className="bg-gradient-to-br from-[#1a1a1a] to-[#0f0f0f] border border-white/10 rounded-3xl p-8">
            <h2 className="text-xl font-bold text-white mb-6">Order Feed</h2>
            <div className="space-y-3 max-h-[400px] overflow-y-auto">
              {tradingState?.recent_orders && tradingState.recent_orders.length > 0 ? (
                tradingState.recent_orders.reverse().map((order) => (
                  <div
                    key={order.id}
                    className="flex items-start gap-3 p-4 bg-white/[0.02] rounded-xl border border-white/5"
                  >
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                      order.side === "buy" ? "bg-emerald-500/10" : "bg-red-500/10"
                    }`}>
                      {order.side === "buy" ? (
                        <ArrowDownRight className="h-4 w-4 text-emerald-400" />
                      ) : (
                        <ArrowUpRight className="h-4 w-4 text-red-400" />
                      )}
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <span className={`text-sm font-semibold uppercase ${
                          order.side === "buy" ? "text-emerald-400" : "text-red-400"
                        }`}>
                          {order.side}
                        </span>
                        <span className="text-sm font-semibold text-white">{order.symbol}</span>
                      </div>
                      <p className="text-xs text-slate-400 mb-1">
                        {order.quantity.toFixed(2)} @ {formatCurrency(order.filled_price || order.price)}
                      </p>
                      <p className="text-xs text-slate-500">{order.reason}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-slate-500">{formatTime(order.timestamp)}</p>
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center py-12">
                  <div className="w-12 h-12 mx-auto mb-3 rounded-xl bg-white/5 flex items-center justify-center">
                    <Activity className="h-6 w-6 text-slate-600" />
                  </div>
                  <p className="text-sm text-slate-500">No orders yet</p>
                  <p className="text-xs text-slate-600 mt-1">Order history will appear here once trading starts</p>
                </div>
              )}
            </div>
          </div>

          {/* AI Decision Log */}
          <div className="bg-gradient-to-br from-[#1a1a1a] to-[#0f0f0f] border border-white/10 rounded-3xl p-8">
            <h2 className="text-xl font-bold text-white mb-6">AI Decision Log</h2>
            <div className="space-y-3 max-h-[400px] overflow-y-auto">
              {tradingState?.ai_decisions && tradingState.ai_decisions.length > 0 ? (
                tradingState.ai_decisions.reverse().map((decision, idx) => (
                  <div
                    key={idx}
                    className="flex items-start gap-3 p-4 bg-white/[0.02] rounded-xl border border-white/5"
                  >
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                      decision.action === "entry" ? "bg-blue-500/10" :
                      decision.action === "exit" ? "bg-purple-500/10" :
                      decision.action === "rotate_in" ? "bg-emerald-500/10" : "bg-orange-500/10"
                    }`}>
                      {decision.action === "entry" ? "→" :
                       decision.action === "exit" ? "←" :
                       decision.action === "rotate_in" ? "↻" : "⊗"}
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <span className={`text-xs font-semibold uppercase px-2 py-0.5 rounded ${
                          decision.action === "entry" ? "bg-blue-500/20 text-blue-400" :
                          decision.action === "exit" ? "bg-purple-500/20 text-purple-400" :
                          decision.action === "rotate_in" ? "bg-emerald-500/20 text-emerald-400" :
                          "bg-orange-500/20 text-orange-400"
                        }`}>
                          {decision.action.replace("_", " ")}
                        </span>
                        <span className="text-xs font-semibold text-white">{decision.strategy}</span>
                      </div>
                      <p className="text-xs text-slate-300 mb-1.5 leading-relaxed">
                        {decision.reasoning}
                      </p>
                      <div className="flex items-center justify-between">
                        <span className={`text-xs ${
                          decision.confidence === "high" ? "text-emerald-400" :
                          decision.confidence === "medium" ? "text-yellow-400" : "text-red-400"
                        }`}>
                          {decision.confidence} confidence
                        </span>
                        <span className="text-xs text-slate-500">{formatTime(decision.timestamp)}</span>
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center py-12">
                  <div className="w-12 h-12 mx-auto mb-3 rounded-xl bg-white/5 flex items-center justify-center">
                    <Activity className="h-6 w-6 text-slate-600" />
                  </div>
                  <p className="text-sm text-slate-500">No AI decisions yet</p>
                  <p className="text-xs text-slate-600 mt-1">AI reasoning will appear here once trading starts</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

interface StatCardProps {
  icon: React.ReactNode;
  label: string;
  value: string;
  change: string;
  positive: boolean;
}

function StatCard({ icon, label, value, change, positive }: StatCardProps) {
  return (
    <div className="bg-gradient-to-br from-[#1a1a1a] to-[#0f0f0f] border border-white/10 rounded-2xl p-6">
      <div className="flex items-center gap-3 mb-4">
        <div className="w-10 h-10 rounded-xl bg-white/5 flex items-center justify-center">
          {icon}
        </div>
        <p className="text-sm text-slate-400">{label}</p>
      </div>
      <p className="text-2xl font-bold text-white mb-1">{value}</p>
      <p className={`text-sm ${positive ? "text-emerald-400" : "text-red-400"}`}>
        {change}
      </p>
    </div>
  );
}
