"use client";

import Link from "next/link";
import { Strategy } from "@/types/strategy";
import { BarChart, Bar, ResponsiveContainer, YAxis, Cell } from "recharts";
import { Lock, Unlock, Check, User } from "lucide-react";
import { useStore } from "@/store/useStore";
import { useState, useEffect } from "react";
import { getStockData } from "@/lib/api";

interface StrategyCardProps {
  strategy: Strategy;
}

export function StrategyCard({ strategy }: StrategyCardProps) {
  const ownedStrategies = useStore((state) => state.ownedStrategies);
  const isOwned = ownedStrategies.includes(strategy.id) || strategy.access === "free";
  const [chartData, setChartData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Transform equity curve into candlestick data
    const transformed = strategy.curve.map(([date, value], idx) => {
      const prevValue = idx > 0 ? strategy.curve[idx - 1][1] : value;
      const isGreen = value >= prevValue;

      // Create high/low with some variation for visual interest
      const variation = Math.abs(value - prevValue) * 0.5;
      const high = Math.max(value, prevValue) + variation;
      const low = Math.min(value, prevValue) - variation;

      return {
        date: new Date(date).toLocaleDateString("en-US", { month: "short", day: "numeric" }),
        open: prevValue,
        close: value,
        high: high,
        low: low,
        isGreen,
      };
    });

    setChartData(transformed);
    setLoading(false);
  }, [strategy.curve]);

  return (
    <Link href={`/strategy/${strategy.id}`}>
      <div className="bg-[#151515] border border-white/[0.08] rounded-lg p-4 hover:bg-[#1a1a1a] hover:border-white/[0.12] transition-all cursor-pointer">
        <div className="flex items-start justify-between mb-3">
          <div className="flex-1 min-w-0">
            <h3 className="text-base font-semibold text-white truncate">
              {strategy.name}
            </h3>
            <p className="text-xs text-slate-500 truncate mt-0.5">
              {strategy.summary}
            </p>
            {strategy.author && (
              <div className="flex items-center gap-1 mt-1">
                <User className="h-3 w-3 text-slate-600" />
                <span className="text-xs text-slate-500">{strategy.author}</span>
              </div>
            )}
          </div>
          {isOwned ? (
            <div className="flex items-center gap-1 px-2 py-1 rounded bg-emerald-500/10 text-emerald-400 text-xs font-medium ml-2 flex-shrink-0">
              <Check className="h-3 w-3" />
              <span>Owned</span>
            </div>
          ) : strategy.access === "paid" ? (
            <div className="flex items-center gap-1 px-2 py-1 rounded bg-white/5 text-white text-xs font-medium ml-2 flex-shrink-0">
              <Lock className="h-3 w-3" />
              <span>${strategy.price}</span>
            </div>
          ) : (
            <div className="flex items-center gap-1 px-2 py-1 rounded bg-gradient-to-r from-purple-500/10 to-blue-500/10 text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-blue-400 text-xs font-medium ml-2 flex-shrink-0 border border-purple-500/20">
              <Unlock className="h-3 w-3 text-purple-400" />
              <span className="text-purple-400">Free</span>
            </div>
          )}
        </div>

        <div className="h-16 mb-3 bg-[#0a0a0a] rounded-md border border-white/[0.06] p-2">
          {loading ? (
            <div className="h-full flex items-center justify-center">
              <div className="text-xs text-slate-600">Loading...</div>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <YAxis hide domain={[(dataMin: number) => dataMin * 0.90, (dataMax: number) => dataMax * 1.10]} />
                <Bar dataKey="high" isAnimationActive={false}>
                  {chartData.map((entry, index) => (
                    <Cell
                      key={`cell-${index}`}
                      fill={entry.isGreen ? "#10b981" : "#ef4444"}
                      opacity={0.8}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        <div className="flex items-center justify-between text-xs">
          <div className="flex items-center gap-3">
            <div>
              <span className="text-slate-500">CAGR </span>
              <span className="text-emerald-400 font-semibold">
                {(strategy.stats.cagr * 100).toFixed(1)}%
              </span>
            </div>
            <div>
              <span className="text-slate-500">Sharpe </span>
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-blue-400 font-semibold">
                {strategy.stats.sharpe.toFixed(2)}
              </span>
            </div>
          </div>
          <div>
            <span className="text-slate-500">DD </span>
            <span className="text-red-400 font-semibold">
              {(strategy.stats.dd * 100).toFixed(1)}%
            </span>
          </div>
        </div>
      </div>
    </Link>
  );
}
