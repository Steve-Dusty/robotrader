"use client";

import Link from "next/link";
import { Strategy } from "@/types/strategy";
import { BarChart, Bar, ResponsiveContainer, YAxis, Cell } from "recharts";
import { Lock, Check, Sparkles } from "lucide-react";
import { useStore } from "@/store/useStore";
import { useState, useEffect } from "react";

interface StrategyCardProps {
  strategy: Strategy;
}

export function StrategyCard({ strategy }: StrategyCardProps) {
  const ownedStrategies = useStore((state) => state.ownedStrategies);
  const isOwned = ownedStrategies.includes(strategy.id) || strategy.access === "free";
  const [chartData, setChartData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const transformed = strategy.curve.map(([date, value], idx) => {
      const prevValue = idx > 0 ? strategy.curve[idx - 1][1] : value;
      const isGreen = value >= prevValue;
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
      <div className="group bg-[#111113] border border-[rgba(255,255,255,0.08)] rounded-xl overflow-hidden hover:border-[rgba(245,158,11,0.3)] transition-all duration-300 cursor-pointer">
        {/* Header */}
        <div className="px-4 py-4 border-b border-[rgba(255,255,255,0.04)]">
          <div className="flex items-start justify-between mb-2">
            <div className="flex-1 min-w-0">
              <h3 className="text-[14px] font-semibold text-[#fafafa] truncate group-hover:text-[#f59e0b] transition-colors">
                {strategy.name}
              </h3>
              <p className="text-xs text-[#71717a] truncate mt-0.5">
                {strategy.summary}
              </p>
            </div>

            {/* Badge */}
            {isOwned ? (
              <div className="flex items-center gap-1.5 px-2 py-1 rounded-md bg-[rgba(34,197,94,0.1)] border border-[rgba(34,197,94,0.2)] ml-3 flex-shrink-0">
                <Check className="h-3 w-3 text-[#22c55e]" />
                <span className="text-[11px] font-medium text-[#22c55e]">Owned</span>
              </div>
            ) : strategy.access === "paid" ? (
              <div className="flex items-center gap-1.5 px-2 py-1 rounded-md bg-[rgba(255,255,255,0.05)] border border-[rgba(255,255,255,0.1)] ml-3 flex-shrink-0">
                <Lock className="h-3 w-3 text-[#a1a1aa]" />
                <span className="text-[11px] font-mono font-medium text-[#fafafa]">${strategy.price}</span>
              </div>
            ) : (
              <div className="flex items-center gap-1.5 px-2 py-1 rounded-md bg-[rgba(245,158,11,0.1)] border border-[rgba(245,158,11,0.2)] ml-3 flex-shrink-0">
                <Sparkles className="h-3 w-3 text-[#f59e0b]" />
                <span className="text-[11px] font-medium text-[#f59e0b]">Free</span>
              </div>
            )}
          </div>

          {strategy.author && (
            <div className="flex items-center gap-1.5 mt-2">
              <div className="w-4 h-4 rounded-full bg-[rgba(255,255,255,0.1)] flex items-center justify-center">
                <span className="text-[9px] font-medium text-[#71717a]">
                  {strategy.author.charAt(0).toUpperCase()}
                </span>
              </div>
              <span className="text-[11px] text-[#71717a]">{strategy.author}</span>
            </div>
          )}
        </div>

        {/* Chart */}
        <div className="h-20 px-4 py-3 bg-[#0c0c0e]">
          {loading ? (
            <div className="h-full flex items-center justify-center">
              <div className="text-[11px] font-mono text-[#71717a]">Loading...</div>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <YAxis hide domain={[(dataMin: number) => dataMin * 0.90, (dataMax: number) => dataMax * 1.10]} />
                <Bar dataKey="high" isAnimationActive={false} radius={[1, 1, 0, 0]}>
                  {chartData.map((entry, index) => (
                    <Cell
                      key={`cell-${index}`}
                      fill={entry.isGreen ? "#22c55e" : "#ef4444"}
                      opacity={0.8}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Metrics */}
        <div className="px-4 py-3 border-t border-[rgba(255,255,255,0.04)] flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div>
              <span className="text-[10px] text-[#71717a] uppercase tracking-wide">CAGR</span>
              <p className="text-[13px] font-mono font-semibold text-[#22c55e]">
                {(strategy.stats.cagr * 100).toFixed(1)}%
              </p>
            </div>
            <div>
              <span className="text-[10px] text-[#71717a] uppercase tracking-wide">Sharpe</span>
              <p className="text-[13px] font-mono font-semibold text-[#f59e0b]">
                {strategy.stats.sharpe.toFixed(2)}
              </p>
            </div>
          </div>
          <div className="text-right">
            <span className="text-[10px] text-[#71717a] uppercase tracking-wide">Max DD</span>
            <p className="text-[13px] font-mono font-semibold text-[#ef4444]">
              {(strategy.stats.dd * 100).toFixed(1)}%
            </p>
          </div>
        </div>
      </div>
    </Link>
  );
}
