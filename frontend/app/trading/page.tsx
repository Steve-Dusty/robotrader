"use client";

import { useState, useEffect, useRef } from "react";
import { useStore } from "@/store/useStore";
import { Button } from "@/components/ui/button";
import { Play, Square, TrendingUp, DollarSign, Activity, BarChart3, ArrowUpRight, ArrowDownRight, Zap, X } from "lucide-react";
import { LineChart, Line, ResponsiveContainer, XAxis, YAxis, Tooltip, CartesianGrid, ComposedChart, Area } from "recharts";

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
  trade?: {
    action: "buy" | "sell";
    symbol: string;
    pnl?: number;
  };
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

  const fetchTradingState = async () => {
    try {
      const response = await fetch("http://localhost:8000/trading/state");

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const data = await response.json();

      if (data.success && data.state) {
        setTradingState(data.state);
        setError(null);
      } else {
        throw new Error("Invalid response format from backend");
      }
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : "Unknown error";
      console.error("Failed to fetch trading state:", errorMsg);
      setError(errorMsg);
    }
  };

  useEffect(() => {
    fetchTradingState();

    const interval = setInterval(() => {
      fetchTradingState();
    }, 1000);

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
      const allStrategies = deck.map((s) => ({
        id: s.id,
        name: s.name,
        ticker: s.ticker,
        active: s.active,
        priority: s.priority,
        strategy_config: (s as any).strategy_config || {},
      }));

      const activeCount = allStrategies.filter((s) => s.active).length;

      if (activeCount === 0) {
        setError("No active strategies in deck. Please activate at least one strategy.");
        return;
      }

      const response = await fetch("http://localhost:8000/trading/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ strategies: allStrategies }),
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const data = await response.json();

      if (!data.success) {
        throw new Error("Failed to start trading");
      }
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : "Unknown error";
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

      if (!data.success) {
        throw new Error("Failed to stop trading");
      }
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : "Unknown error";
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

  let chartData = tradingState?.equity_curve.map((point, index) => ({
    time: formatTime(point.timestamp),
    value: point.equity,
    index,
    trade: point.trade,
    isBuy: point.trade?.action === "buy",
    isSell: point.trade?.action === "sell",
  })) || [];

  if (chartData.length === 1) {
    chartData = [chartData[0], { ...chartData[0] }];
  }

  return (
    <div className="min-h-screen bg-[#09090b]">
      <div className="max-w-[1800px] mx-auto px-6 py-8">
        {/* Error Banner */}
        {error && (
          <div className="mb-6 p-4 bg-[rgba(239,68,68,0.1)] border border-[rgba(239,68,68,0.2)] rounded-xl">
            <div className="flex items-start gap-3">
              <div className="w-5 h-5 rounded-full bg-[rgba(239,68,68,0.2)] flex items-center justify-center flex-shrink-0 mt-0.5">
                <span className="text-[#ef4444] text-xs font-bold">!</span>
              </div>
              <div className="flex-1">
                <p className="text-sm font-medium text-[#ef4444] mb-0.5">Error</p>
                <p className="text-sm text-[#fca5a5]">{error}</p>
              </div>
              <button
                onClick={() => setError(null)}
                className="text-[#ef4444] hover:text-[#fca5a5] transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-display text-[#fafafa] mb-1">Live Trading</h1>
            <p className="text-sm text-[#71717a]">
              Paper trading · <span className="font-mono text-[#f59e0b]">{deck.filter((s) => s.active).length}</span> active strategies
            </p>
          </div>

          <div className="flex items-center gap-3">
            {!tradingState?.is_running ? (
              <Button
                onClick={handleStart}
                disabled={isStarting || deck.filter((s) => s.active).length === 0}
                className="h-10 px-5 text-[13px] bg-[#22c55e] hover:bg-[#16a34a] shadow-[0_0_20px_rgba(34,197,94,0.3)]"
              >
                <Play className="h-4 w-4 mr-2" />
                {isStarting ? "Starting..." : "Start Trading"}
              </Button>
            ) : (
              <Button
                onClick={handleStop}
                disabled={isStopping}
                className="h-10 px-5 text-[13px] bg-[#ef4444] hover:bg-[#dc2626] shadow-[0_0_20px_rgba(239,68,68,0.3)]"
              >
                <Square className="h-4 w-4 mr-2" />
                {isStopping ? "Stopping..." : "Stop Trading"}
              </Button>
            )}

            {tradingState?.is_running && (
              <div className="flex items-center gap-2 px-4 py-2 bg-[rgba(34,197,94,0.1)] border border-[rgba(34,197,94,0.2)] rounded-lg">
                <div className="w-2 h-2 bg-[#22c55e] rounded-full status-live" />
                <span className="text-[13px] font-medium text-[#22c55e]">Live</span>
              </div>
            )}
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-4 gap-4 mb-6">
          <StatCard
            icon={<DollarSign className="h-4 w-4 text-[#f59e0b]" />}
            label="Total Equity"
            value={formatCurrency(tradingState?.total_equity || 100000)}
            change={formatPercentage(tradingState?.pnl_percentage || 0)}
            positive={(tradingState?.pnl_percentage || 0) >= 0}
          />
          <StatCard
            icon={<TrendingUp className="h-4 w-4 text-[#6366f1]" />}
            label="Total P&L"
            value={formatCurrency(tradingState?.total_pnl || 0)}
            change={`${tradingState?.total_trades || 0} trades`}
            positive={(tradingState?.total_pnl || 0) >= 0}
          />
          <StatCard
            icon={<Activity className="h-4 w-4 text-[#22c55e]" />}
            label="Win Rate"
            value={`${tradingState?.win_rate.toFixed(1) || 0}%`}
            change={`${tradingState?.winning_trades || 0}/${tradingState?.total_trades || 0}`}
            positive={(tradingState?.win_rate || 0) >= 50}
          />
          <StatCard
            icon={<BarChart3 className="h-4 w-4 text-[#ef4444]" />}
            label="Cash Available"
            value={formatCurrency(tradingState?.cash || 100000)}
            change={formatCurrency(tradingState?.positions_value || 0) + " in positions"}
            positive={true}
          />
        </div>

        {/* Main Chart */}
        <div className="bg-[#111113] border border-[rgba(255,255,255,0.08)] rounded-xl p-6 mb-6">
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-[15px] font-semibold text-[#fafafa]">Portfolio Value</h2>
            <div className="flex items-center gap-4 text-xs">
              <div className="flex items-center gap-1.5">
                <div className="w-2.5 h-2.5 rounded-full bg-[#22c55e]" />
                <span className="text-[#71717a]">Buy</span>
              </div>
              <div className="flex items-center gap-1.5">
                <div className="w-2.5 h-2.5 rounded-full bg-[#ef4444]" />
                <span className="text-[#71717a]">Sell</span>
              </div>
            </div>
          </div>
          <div className="h-[350px]">
            {chartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={chartData}>
                  <defs>
                    <linearGradient id="colorValue" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.2}/>
                      <stop offset="95%" stopColor="#f59e0b" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
                  <XAxis
                    dataKey="time"
                    stroke="#71717a"
                    style={{ fontSize: "11px" }}
                    tickLine={false}
                  />
                  <YAxis
                    stroke="#71717a"
                    style={{ fontSize: "11px" }}
                    domain={["dataMin - 500", "dataMax + 500"]}
                    tickLine={false}
                    tickFormatter={(v) => `$${(v/1000).toFixed(0)}k`}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#18181b",
                      border: "1px solid rgba(255,255,255,0.1)",
                      borderRadius: "8px",
                      padding: "10px",
                      fontSize: "12px",
                    }}
                    labelStyle={{ color: "#fafafa", marginBottom: "6px" }}
                    formatter={(value: number, name: string, props: any) => {
                      const trade = props.payload?.trade;
                      if (trade) {
                        return [
                          <span key="v">
                            ${value.toLocaleString()}
                            <span className={`ml-2 text-xs ${trade.action === 'buy' ? 'text-[#22c55e]' : 'text-[#ef4444]'}`}>
                              {trade.action.toUpperCase()} {trade.symbol}
                              {trade.pnl && ` (${trade.pnl >= 0 ? '+' : ''}$${trade.pnl.toFixed(0)})`}
                            </span>
                          </span>,
                          "Value"
                        ];
                      }
                      return [`$${value.toLocaleString()}`, "Value"];
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="value"
                    stroke="#f59e0b"
                    strokeWidth={2}
                    fill="url(#colorValue)"
                    dot={(props: any) => {
                      const { cx, cy, payload } = props;
                      if (payload.isBuy) {
                        return (
                          <circle
                            key={`buy-${payload.index}`}
                            cx={cx}
                            cy={cy}
                            r={5}
                            fill="#22c55e"
                            stroke="#0c0c0e"
                            strokeWidth={2}
                          />
                        );
                      }
                      if (payload.isSell) {
                        return (
                          <circle
                            key={`sell-${payload.index}`}
                            cx={cx}
                            cy={cy}
                            r={5}
                            fill="#ef4444"
                            stroke="#0c0c0e"
                            strokeWidth={2}
                          />
                        );
                      }
                      return null;
                    }}
                    activeDot={{ r: 4, fill: "#f59e0b" }}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-[#71717a]">
                <BarChart3 className="h-10 w-10 mb-3 opacity-20" />
                <p className="text-sm">Start trading to see portfolio performance</p>
                {deck.filter((s) => s.active).length === 0 && (
                  <p className="text-xs mt-2 text-[#52525b]">Add strategies to your deck first</p>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="grid grid-cols-3 gap-4">
          {/* Positions */}
          <div className="bg-[#111113] border border-[rgba(255,255,255,0.08)] rounded-xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-[rgba(255,255,255,0.06)]">
              <h2 className="text-[15px] font-semibold text-[#fafafa]">Open Positions</h2>
              {tradingState?.positions && tradingState.positions.length > 0 && (
                <span className="text-[10px] px-2 py-0.5 bg-[rgba(245,158,11,0.1)] text-[#f59e0b] rounded font-mono">
                  {tradingState.positions.length}
                </span>
              )}
            </div>
            <div className="p-4 space-y-2 max-h-[350px] overflow-y-auto">
              {tradingState?.positions && tradingState.positions.length > 0 ? (
                tradingState.positions.map((position) => (
                  <div
                    key={position.symbol}
                    className="flex items-center justify-between p-3 bg-[#0c0c0e] rounded-lg border border-[rgba(255,255,255,0.04)]"
                  >
                    <div>
                      <p className="text-[13px] font-semibold text-[#fafafa]">{position.symbol}</p>
                      <p className="text-xs text-[#71717a]">
                        {position.quantity.toFixed(2)} @ {formatCurrency(position.avg_entry_price)}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-[13px] font-mono font-semibold text-[#fafafa]">{formatCurrency(position.current_price)}</p>
                      <p className={`text-xs font-mono ${position.unrealized_pnl >= 0 ? "text-[#22c55e]" : "text-[#ef4444]"}`}>
                        {position.unrealized_pnl >= 0 ? "+" : ""}{formatCurrency(position.unrealized_pnl)}
                      </p>
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center py-10">
                  <div className="w-10 h-10 mx-auto mb-3 rounded-lg bg-[rgba(255,255,255,0.05)] flex items-center justify-center">
                    <TrendingUp className="h-5 w-5 text-[#52525b]" />
                  </div>
                  <p className="text-xs text-[#71717a]">No open positions</p>
                </div>
              )}
            </div>
          </div>

          {/* Recent Orders */}
          <div className="bg-[#111113] border border-[rgba(255,255,255,0.08)] rounded-xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-[rgba(255,255,255,0.06)]">
              <h2 className="text-[15px] font-semibold text-[#fafafa]">Order Feed</h2>
              {tradingState?.recent_orders && tradingState.recent_orders.length > 0 && (
                <div className="flex items-center gap-1.5">
                  <div className="w-1.5 h-1.5 bg-[#22c55e] rounded-full status-live" />
                  <span className="text-[10px] text-[#71717a]">Live</span>
                </div>
              )}
            </div>
            <div className="p-4 space-y-2 max-h-[350px] overflow-y-auto">
              {tradingState?.recent_orders && tradingState.recent_orders.length > 0 ? (
                [...tradingState.recent_orders].reverse().slice(0, 20).map((order, idx) => (
                  <div
                    key={order.id}
                    className={`flex items-start gap-3 p-3 rounded-lg border ${
                      order.side === "buy"
                        ? "bg-[rgba(34,197,94,0.05)] border-[rgba(34,197,94,0.15)]"
                        : "bg-[rgba(239,68,68,0.05)] border-[rgba(239,68,68,0.15)]"
                    }`}
                  >
                    <div className={`w-7 h-7 rounded-md flex items-center justify-center flex-shrink-0 ${
                      order.side === "buy" ? "bg-[rgba(34,197,94,0.2)]" : "bg-[rgba(239,68,68,0.2)]"
                    }`}>
                      {order.side === "buy" ? (
                        <ArrowDownRight className="h-3.5 w-3.5 text-[#22c55e]" />
                      ) : (
                        <ArrowUpRight className="h-3.5 w-3.5 text-[#ef4444]" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-0.5">
                        <span className={`text-[10px] font-semibold uppercase ${
                          order.side === "buy" ? "text-[#22c55e]" : "text-[#ef4444]"
                        }`}>
                          {order.side}
                        </span>
                        <span className="text-xs font-semibold text-[#fafafa]">{order.symbol}</span>
                        <span className="text-[10px] text-[#52525b]">{formatTime(order.timestamp)}</span>
                      </div>
                      <p className="text-[11px] text-[#a1a1aa]">
                        {order.quantity.toFixed(2)} @ {formatCurrency(order.filled_price || order.price)}
                      </p>
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center py-10">
                  <div className="w-10 h-10 mx-auto mb-3 rounded-lg bg-[rgba(255,255,255,0.05)] flex items-center justify-center">
                    <Activity className="h-5 w-5 text-[#52525b]" />
                  </div>
                  <p className="text-xs text-[#71717a]">No orders yet</p>
                </div>
              )}
            </div>
          </div>

          {/* AI Decision Log */}
          <div className="bg-[#111113] border border-[rgba(255,255,255,0.08)] rounded-xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-[rgba(255,255,255,0.06)]">
              <div className="flex items-center gap-2">
                <Zap className="h-4 w-4 text-[#f59e0b]" />
                <h2 className="text-[15px] font-semibold text-[#fafafa]">AI Decisions</h2>
              </div>
              {tradingState?.ai_decisions && tradingState.ai_decisions.length > 0 && (
                <span className="text-[10px] px-2 py-0.5 bg-[rgba(245,158,11,0.1)] text-[#f59e0b] rounded font-mono">
                  {tradingState.ai_decisions.length}
                </span>
              )}
            </div>
            <div className="p-4 space-y-2 max-h-[350px] overflow-y-auto">
              {tradingState?.ai_decisions && tradingState.ai_decisions.length > 0 ? (
                [...tradingState.ai_decisions].reverse().slice(0, 15).map((decision, idx) => (
                  <div
                    key={idx}
                    className={`flex items-start gap-3 p-3 rounded-lg border ${
                      decision.action === "entry" ? "bg-[rgba(99,102,241,0.05)] border-[rgba(99,102,241,0.15)]" :
                      decision.action === "exit" ? "bg-[rgba(168,85,247,0.05)] border-[rgba(168,85,247,0.15)]" :
                      decision.action === "rotate_in" ? "bg-[rgba(34,197,94,0.05)] border-[rgba(34,197,94,0.15)]" :
                      "bg-[rgba(249,115,22,0.05)] border-[rgba(249,115,22,0.15)]"
                    }`}
                  >
                    <div className={`w-7 h-7 rounded-md flex items-center justify-center flex-shrink-0 text-xs font-bold ${
                      decision.action === "entry" ? "bg-[rgba(99,102,241,0.2)] text-[#6366f1]" :
                      decision.action === "exit" ? "bg-[rgba(168,85,247,0.2)] text-[#a855f7]" :
                      decision.action === "rotate_in" ? "bg-[rgba(34,197,94,0.2)] text-[#22c55e]" :
                      "bg-[rgba(249,115,22,0.2)] text-[#f97316]"
                    }`}>
                      {decision.action === "entry" ? "→" :
                       decision.action === "exit" ? "←" :
                       decision.action === "rotate_in" ? "↻" : "⊗"}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-0.5 flex-wrap">
                        <span className={`text-[10px] font-semibold uppercase ${
                          decision.action === "entry" ? "text-[#6366f1]" :
                          decision.action === "exit" ? "text-[#a855f7]" :
                          decision.action === "rotate_in" ? "text-[#22c55e]" :
                          "text-[#f97316]"
                        }`}>
                          {decision.action.replace("_", " ")}
                        </span>
                        <span className="text-xs font-semibold text-[#fafafa]">{decision.symbol}</span>
                        {decision.pnl !== undefined && (
                          <span className={`text-xs font-mono ${decision.pnl >= 0 ? "text-[#22c55e]" : "text-[#ef4444]"}`}>
                            {decision.pnl >= 0 ? "+" : ""}${decision.pnl.toFixed(0)}
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-[#71717a] truncate">{decision.strategy}</p>
                      <div className="flex items-center gap-2 mt-1">
                        <span className={`text-[9px] px-1.5 py-0.5 rounded ${
                          decision.confidence === "high" ? "bg-[rgba(34,197,94,0.15)] text-[#22c55e]" :
                          decision.confidence === "medium" ? "bg-[rgba(234,179,8,0.15)] text-[#eab308]" :
                          "bg-[rgba(239,68,68,0.15)] text-[#ef4444]"
                        }`}>
                          {decision.confidence}
                        </span>
                        <span className="text-[9px] text-[#52525b]">{formatTime(decision.timestamp)}</span>
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center py-10">
                  <div className="w-10 h-10 mx-auto mb-3 rounded-lg bg-[rgba(255,255,255,0.05)] flex items-center justify-center">
                    <Zap className="h-5 w-5 text-[#52525b]" />
                  </div>
                  <p className="text-xs text-[#71717a]">No AI decisions yet</p>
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
    <div className="bg-[#111113] border border-[rgba(255,255,255,0.08)] rounded-xl p-5">
      <div className="flex items-center gap-2.5 mb-3">
        <div className="w-8 h-8 rounded-lg bg-[rgba(255,255,255,0.05)] flex items-center justify-center">
          {icon}
        </div>
        <p className="text-xs text-[#71717a]">{label}</p>
      </div>
      <p className="text-xl font-mono font-semibold text-[#fafafa] mb-1">{value}</p>
      <p className={`text-xs font-mono ${positive ? "text-[#22c55e]" : "text-[#ef4444]"}`}>
        {change}
      </p>
    </div>
  );
}
