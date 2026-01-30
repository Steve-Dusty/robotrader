"use client";

import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { TrendingUp, Zap, Shield, BarChart3, ArrowRight, ChevronRight } from "lucide-react";

export default function Home() {
  const router = useRouter();

  return (
    <div className="min-h-screen bg-[#09090b] relative">
      {/* Subtle gradient accent */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[600px] bg-[radial-gradient(ellipse_at_center,_rgba(245,158,11,0.08)_0%,_transparent_70%)] pointer-events-none" />

      {/* Hero Section */}
      <div className="max-w-7xl mx-auto px-6 pt-24 pb-20 relative z-10">
        <div className="grid lg:grid-cols-2 gap-16 items-start">
          {/* Left column - Hero content */}
          <div className="max-w-xl">
            {/* Status badge */}
            <div className="inline-flex items-center gap-2.5 px-3 py-1.5 bg-[#111113] border border-[rgba(255,255,255,0.08)] rounded-full mb-8">
              <div className="w-1.5 h-1.5 bg-[#22c55e] rounded-full status-live" />
              <span className="text-xs font-medium text-[#a1a1aa] tracking-wide">Platform Active</span>
              <span className="text-xs text-[#71717a]">|</span>
              <span className="text-xs font-mono text-[#f59e0b]">v2.0</span>
            </div>

            <h1 className="font-display text-[3.5rem] leading-[1.1] mb-6 tracking-tight">
              <span className="text-[#fafafa]">Trade with </span>
              <span className="text-[#f59e0b] italic">precision</span>
              <span className="text-[#fafafa]">, </span>
              <br />
              <span className="text-[#fafafa]">not </span>
              <span className="text-[#71717a] italic">emotion</span>
            </h1>

            <p className="text-[17px] text-[#a1a1aa] mb-10 leading-relaxed max-w-md">
              Access institutional-grade trading strategies with verified backtests.
              Real-time analytics for Bitcoin, Ethereum, and 200+ assets.
            </p>

            <div className="flex items-center gap-4 mb-12">
              <Button
                onClick={() => router.push("/marketplace")}
                className="h-12 px-6 text-[14px] font-semibold"
              >
                Enter Platform
                <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
              <Button
                onClick={() => router.push("/marketplace")}
                variant="outline"
                className="h-12 px-6 text-[14px]"
              >
                View Strategies
              </Button>
            </div>

            {/* Quick stats */}
            <div className="grid grid-cols-3 gap-6">
              <div>
                <p className="text-2xl font-mono font-semibold text-[#fafafa] tracking-tight">$24.8M</p>
                <p className="text-xs text-[#71717a] mt-1">Trading Volume</p>
              </div>
              <div>
                <p className="text-2xl font-mono font-semibold text-[#22c55e] tracking-tight">+142%</p>
                <p className="text-xs text-[#71717a] mt-1">Avg. Returns</p>
              </div>
              <div>
                <p className="text-2xl font-mono font-semibold text-[#fafafa] tracking-tight">1,240</p>
                <p className="text-xs text-[#71717a] mt-1">Active Traders</p>
              </div>
            </div>
          </div>

          {/* Right column - Featured Strategy Terminal */}
          <div className="lg:mt-0 mt-8">
            <div className="bg-[#111113] border border-[rgba(255,255,255,0.08)] rounded-xl overflow-hidden">
              {/* Terminal header */}
              <div className="flex items-center justify-between px-4 py-3 border-b border-[rgba(255,255,255,0.06)] bg-[#0c0c0e]">
                <div className="flex items-center gap-2">
                  <div className="w-2.5 h-2.5 rounded-full bg-[#ef4444]" />
                  <div className="w-2.5 h-2.5 rounded-full bg-[#f59e0b]" />
                  <div className="w-2.5 h-2.5 rounded-full bg-[#22c55e]" />
                </div>
                <span className="text-[11px] font-mono text-[#71717a]">strategy_preview.tsx</span>
                <div className="w-16" />
              </div>

              <div className="p-5">
                {/* Strategy header */}
                <div className="flex items-start justify-between mb-6">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-xs font-mono text-[#f59e0b] bg-[rgba(245,158,11,0.1)] px-2 py-0.5 rounded">FEATURED</span>
                    </div>
                    <h3 className="text-lg font-semibold text-[#fafafa]">Momentum Pro</h3>
                    <p className="text-sm text-[#71717a]">BTC/USD Trend Following</p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-[#71717a] mb-0.5">Win Rate</p>
                    <p className="text-xl font-mono font-semibold text-[#22c55e]">68.5%</p>
                  </div>
                </div>

                {/* Performance metrics */}
                <div className="grid grid-cols-2 gap-3 mb-5">
                  <div className="bg-[#0c0c0e] border border-[rgba(255,255,255,0.04)] rounded-lg p-4">
                    <div className="flex items-center gap-2 mb-2">
                      <div className="w-7 h-7 rounded-md bg-[rgba(245,158,11,0.1)] flex items-center justify-center">
                        <span className="text-sm font-semibold text-[#f59e0b]">B</span>
                      </div>
                      <span className="text-xs text-[#71717a]">Annual Return</span>
                    </div>
                    <p className="text-2xl font-mono font-semibold text-[#fafafa]">+142.8%</p>
                    <p className="text-xs text-[#71717a] mt-1">$84,250 profit</p>
                  </div>

                  <div className="bg-[#0c0c0e] border border-[rgba(255,255,255,0.04)] rounded-lg p-4">
                    <div className="flex items-center gap-2 mb-2">
                      <div className="w-7 h-7 rounded-md bg-[rgba(34,197,94,0.1)] flex items-center justify-center">
                        <TrendingUp className="w-3.5 h-3.5 text-[#22c55e]" />
                      </div>
                      <span className="text-xs text-[#71717a]">Sharpe Ratio</span>
                    </div>
                    <p className="text-2xl font-mono font-semibold text-[#fafafa]">2.41</p>
                    <p className="text-xs text-[#22c55e] mt-1">Excellent</p>
                  </div>
                </div>

                {/* Data table */}
                <div className="bg-[#0c0c0e] border border-[rgba(255,255,255,0.04)] rounded-lg overflow-hidden">
                  <div className="grid grid-cols-3 text-xs font-mono text-[#71717a] px-4 py-2.5 border-b border-[rgba(255,255,255,0.04)]">
                    <span>METRIC</span>
                    <span className="text-right">VALUE</span>
                    <span className="text-right">BENCHMARK</span>
                  </div>
                  <div className="divide-y divide-[rgba(255,255,255,0.04)]">
                    <div className="grid grid-cols-3 text-sm px-4 py-2.5">
                      <span className="text-[#a1a1aa]">Max DD</span>
                      <span className="text-right font-mono text-[#ef4444]">-18.2%</span>
                      <span className="text-right font-mono text-[#71717a]">-25.0%</span>
                    </div>
                    <div className="grid grid-cols-3 text-sm px-4 py-2.5">
                      <span className="text-[#a1a1aa]">Backtest</span>
                      <span className="text-right font-mono text-[#fafafa]">24 mo</span>
                      <span className="text-right font-mono text-[#71717a]">12 mo</span>
                    </div>
                    <div className="grid grid-cols-3 text-sm px-4 py-2.5">
                      <span className="text-[#a1a1aa]">Trades</span>
                      <span className="text-right font-mono text-[#fafafa]">847</span>
                      <span className="text-right font-mono text-[#71717a]">500+</span>
                    </div>
                  </div>
                </div>

                {/* Action */}
                <button
                  onClick={() => router.push("/strategy/1")}
                  className="w-full mt-4 flex items-center justify-center gap-2 py-3 bg-[rgba(245,158,11,0.1)] hover:bg-[rgba(245,158,11,0.15)] border border-[rgba(245,158,11,0.2)] rounded-lg text-[#f59e0b] text-sm font-medium transition-colors"
                >
                  View Full Analysis
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Strategies & Features Section */}
      <div className="max-w-7xl mx-auto px-6 pb-24 relative z-10">
        <div className="grid lg:grid-cols-3 gap-6">
          {/* Top Performers */}
          <div className="lg:col-span-2 bg-[#111113] border border-[rgba(255,255,255,0.08)] rounded-xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-[rgba(255,255,255,0.06)]">
              <div className="flex items-center gap-3">
                <h2 className="text-[15px] font-semibold text-[#fafafa]">Top Performers</h2>
                <span className="text-xs font-mono text-[#71717a] bg-[#0c0c0e] px-2 py-0.5 rounded">24H</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-1.5 h-1.5 bg-[#22c55e] rounded-full status-live" />
                <span className="text-xs text-[#71717a]">Live</span>
              </div>
            </div>

            <div className="divide-y divide-[rgba(255,255,255,0.04)]">
              {[
                { name: "BTC Trend Following", ticker: "BTC", return: "+142.8%", change: "+3.2%", positive: true, color: "#f59e0b" },
                { name: "ETH Mean Reversion", ticker: "ETH", return: "+89.4%", change: "-1.8%", positive: false, color: "#6366f1" },
                { name: "Multi-Asset Momentum", ticker: "MULTI", return: "+67.2%", change: "+5.1%", positive: true, color: "#22c55e" },
              ].map((strategy, i) => (
                <div
                  key={i}
                  className="flex items-center justify-between px-5 py-4 hover:bg-[rgba(255,255,255,0.02)] transition-colors cursor-pointer group"
                  onClick={() => router.push("/marketplace")}
                >
                  <div className="flex items-center gap-4">
                    <div
                      className="w-10 h-10 rounded-lg flex items-center justify-center font-mono font-semibold text-sm"
                      style={{
                        backgroundColor: `${strategy.color}15`,
                        color: strategy.color
                      }}
                    >
                      {strategy.ticker.slice(0, 2)}
                    </div>
                    <div>
                      <p className="text-[14px] font-medium text-[#fafafa] group-hover:text-[#f59e0b] transition-colors">{strategy.name}</p>
                      <p className="text-xs text-[#71717a]">{strategy.ticker}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-[14px] font-mono font-semibold text-[#fafafa]">{strategy.return}</p>
                    <p className={`text-xs font-mono ${strategy.positive ? 'text-[#22c55e]' : 'text-[#ef4444]'}`}>
                      {strategy.positive ? '↑' : '↓'} {strategy.change}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            <div className="px-5 py-3 border-t border-[rgba(255,255,255,0.06)] bg-[#0c0c0e]">
              <button
                onClick={() => router.push("/marketplace")}
                className="text-xs text-[#a1a1aa] hover:text-[#f59e0b] transition-colors flex items-center gap-1"
              >
                View all strategies <ChevronRight className="w-3 h-3" />
              </button>
            </div>
          </div>

          {/* Features */}
          <div className="bg-[#111113] border border-[rgba(255,255,255,0.08)] rounded-xl p-5">
            <h2 className="text-[15px] font-semibold text-[#fafafa] mb-5">Why RoboTrader</h2>

            <div className="space-y-4">
              {[
                { icon: Zap, title: "AI Analysis", desc: "Instant insights on any strategy", color: "#f59e0b" },
                { icon: Shield, title: "Verified Backtests", desc: "Platform-generated performance", color: "#22c55e" },
                { icon: BarChart3, title: "Strategy Deck", desc: "Manage your portfolio", color: "#6366f1" },
                { icon: TrendingUp, title: "Live Metrics", desc: "Real-time tracking", color: "#ef4444" },
              ].map((feature, i) => (
                <div key={i} className="flex items-start gap-3 p-3 rounded-lg hover:bg-[rgba(255,255,255,0.02)] transition-colors">
                  <div
                    className="w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0"
                    style={{ backgroundColor: `${feature.color}15` }}
                  >
                    <feature.icon className="w-4 h-4" style={{ color: feature.color }} />
                  </div>
                  <div>
                    <p className="text-[13px] font-medium text-[#fafafa] mb-0.5">{feature.title}</p>
                    <p className="text-xs text-[#71717a]">{feature.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
