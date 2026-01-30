"use client";

import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { TrendingUp, Sparkles, Shield, Brain, Activity, ArrowUpRight, Settings } from "lucide-react";

export default function Home() {
  const router = useRouter();

  return (
    <div className="min-h-screen bg-[#0a0a0a] relative overflow-hidden">
      {/* Background gradient effects */}
      <div className="absolute inset-0 bg-gradient-to-br from-purple-900/10 via-transparent to-blue-900/10 pointer-events-none" />
      <div className="absolute top-0 left-1/4 w-96 h-96 bg-purple-500/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl pointer-events-none" />

      {/* Hero Section */}
      <div className="max-w-7xl mx-auto px-8 pt-32 pb-20 relative z-10">
        <div className="grid lg:grid-cols-2 gap-12 items-start">
          {/* Left column - Hero content */}
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-white/5 border border-white/10 rounded-full mb-6">
              <div className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse" />
              <span className="text-xs font-medium text-slate-300">Advanced Strategy Platform</span>
            </div>

            <h1 className="text-7xl font-bold mb-6 leading-[1.1]">
              <span className="text-white">Trade </span>
              <br />
              <span className="text-white">strategies </span>
              <br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-purple-400 via-purple-300 to-blue-400">
                like a pro
              </span>
            </h1>

            <p className="text-lg text-slate-400 mb-10 leading-relaxed">
              Access professional trading strategies, real-time performance analytics, and AI-powered insights for Bitcoin, Ethereum, and 200+ cryptocurrencies.
            </p>

            <div className="flex items-center gap-4">
              <Button
                onClick={() => router.push("/marketplace")}
                className="h-14 px-8 text-base font-semibold bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-500 hover:to-blue-500 shadow-xl shadow-purple-500/30 text-white rounded-xl transition-all"
              >
                Start Trading
              </Button>
              <Button
                onClick={() => router.push("/marketplace")}
                variant="outline"
                className="h-14 px-8 text-base font-semibold border border-white/10 hover:border-white/20 hover:bg-white/5 text-white transition-all duration-200 rounded-xl bg-transparent"
              >
                View Demo
              </Button>
            </div>
          </div>

          {/* Right column - Featured Strategy Card */}
          <div className="lg:mt-0 mt-12">
            <div className="bg-gradient-to-br from-[#1a1a1a] to-[#0f0f0f] border border-white/10 rounded-3xl p-8 backdrop-blur-xl shadow-2xl">
              {/* Strategy Header */}
              <div className="flex items-center justify-between mb-8">
                <div>
                  <h3 className="text-xl font-bold text-white mb-1">Featured Strategy</h3>
                  <p className="text-sm text-slate-400">AI-powered selection</p>
                </div>
                <div className="flex items-center gap-2">
                  <button className="w-10 h-10 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center hover:bg-white/10 transition-colors">
                    <Activity className="w-4 h-4 text-slate-400" />
                  </button>
                  <button className="w-10 h-10 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center hover:bg-white/10 transition-colors">
                    <Settings className="w-4 h-4 text-slate-400" />
                  </button>
                </div>
              </div>

              {/* Strategy Info */}
              <div className="space-y-6">
                <div className="bg-gradient-to-br from-orange-500/10 to-orange-600/5 border border-orange-500/20 rounded-2xl p-6">
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-orange-500 to-orange-600 flex items-center justify-center shadow-lg shadow-orange-500/30">
                        <span className="text-lg font-bold text-white">Ƀ</span>
                      </div>
                      <div>
                        <p className="text-sm text-slate-400">Strategy</p>
                        <p className="text-base font-semibold text-white">Momentum Pro</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-sm text-slate-400">Win Rate</p>
                      <p className="text-lg font-bold text-emerald-400">+68.5%</p>
                    </div>
                  </div>
                  <div className="text-right text-sm text-slate-500">
                    ≈ $2,450.00 avg return
                  </div>
                </div>

                {/* Swap icon */}
                <div className="flex justify-center -my-2">
                  <div className="w-10 h-10 rounded-xl bg-[#0a0a0a] border border-white/10 flex items-center justify-center">
                    <ArrowUpRight className="w-4 h-4 text-purple-400" />
                  </div>
                </div>

                {/* Performance metrics */}
                <div className="bg-gradient-to-br from-blue-500/10 to-blue-600/5 border border-blue-500/20 rounded-2xl p-6">
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center shadow-lg shadow-blue-500/30">
                        <span className="text-lg font-bold text-white">Ξ</span>
                      </div>
                      <div>
                        <p className="text-sm text-slate-400">Performance</p>
                        <p className="text-base font-semibold text-white">Annual Return</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-sm text-slate-400">Last 12mo</p>
                      <p className="text-lg font-bold text-emerald-400">+142.8%</p>
                    </div>
                  </div>
                  <div className="text-right text-sm text-slate-500">
                    ≈ $84,250 total profit
                  </div>
                </div>

                {/* Additional info */}
                <div className="bg-[#0f0f0f] border border-white/5 rounded-2xl p-5">
                  <div className="flex items-center justify-between mb-3">
                    <p className="text-sm text-slate-400">Backtest Period</p>
                    <p className="text-sm font-semibold text-white">2 years</p>
                  </div>
                  <div className="flex items-center justify-between mb-3">
                    <p className="text-sm text-slate-400">Max Drawdown</p>
                    <p className="text-sm font-semibold text-red-400">~-18.2%</p>
                  </div>
                  <div className="flex items-center justify-between">
                    <p className="text-sm text-slate-400">Sharpe Ratio</p>
                    <p className="text-sm font-semibold text-emerald-400">~2.4</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Live Strategies Section */}
      <div className="max-w-7xl mx-auto px-8 pb-20 relative z-10">
        <div className="grid lg:grid-cols-3 gap-8">
          {/* Popular Strategies */}
          <div className="lg:col-span-2">
            <div className="bg-gradient-to-br from-[#1a1a1a] to-[#0f0f0f] border border-white/10 rounded-3xl p-8 backdrop-blur-xl">
              <div className="flex items-center justify-between mb-8">
                <h2 className="text-2xl font-bold text-white">Popular Strategies</h2>
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse" />
                  <span className="text-sm text-slate-400">Live</span>
                </div>
              </div>

              <div className="space-y-4">
                <div className="flex items-center justify-between p-4 rounded-2xl bg-white/[0.02] hover:bg-white/[0.05] transition-colors cursor-pointer border border-white/5">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-orange-500 to-orange-600 flex items-center justify-center shadow-lg">
                      <span className="text-lg font-bold text-white">Ƀ</span>
                    </div>
                    <div>
                      <p className="font-semibold text-white">BTC Trend Following</p>
                      <p className="text-sm text-slate-400">Bitcoin</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-white">+142.8%</p>
                    <p className="text-sm text-emerald-400">↗ +3.2% today</p>
                  </div>
                </div>

                <div className="flex items-center justify-between p-4 rounded-2xl bg-white/[0.02] hover:bg-white/[0.05] transition-colors cursor-pointer border border-white/5">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center shadow-lg">
                      <span className="text-lg font-bold text-white">Ξ</span>
                    </div>
                    <div>
                      <p className="font-semibold text-white">ETH Mean Reversion</p>
                      <p className="text-sm text-slate-400">Ethereum</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-white">+89.4%</p>
                    <p className="text-sm text-red-400">↘ -1.8% today</p>
                  </div>
                </div>

                <div className="flex items-center justify-between p-4 rounded-2xl bg-white/[0.02] hover:bg-white/[0.05] transition-colors cursor-pointer border border-white/5">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-purple-500 to-purple-600 flex items-center justify-center shadow-lg">
                      <span className="text-lg font-bold text-white">◎</span>
                    </div>
                    <div>
                      <p className="font-semibold text-white">Multi-Asset Momentum</p>
                      <p className="text-sm text-slate-400">Diversified</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-white">+67.2%</p>
                    <p className="text-sm text-emerald-400">↗ +5.1% today</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Platform Features */}
          <div className="bg-gradient-to-br from-[#1a1a1a] to-[#0f0f0f] border border-white/10 rounded-3xl p-8 backdrop-blur-xl">
            <h2 className="text-2xl font-bold text-white mb-8">Platform Features</h2>

            <div className="space-y-6">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-purple-600/20 to-purple-600/5 border border-purple-500/20 flex items-center justify-center flex-shrink-0">
                  <Brain className="w-5 h-5 text-purple-400" />
                </div>
                <div>
                  <p className="font-semibold text-white mb-1">AI-Powered Analysis</p>
                  <p className="text-sm text-slate-400 leading-relaxed">Ask questions and get instant insights about any strategy</p>
                </div>
              </div>

              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-600/20 to-blue-600/5 border border-blue-500/20 flex items-center justify-center flex-shrink-0">
                  <Shield className="w-5 h-5 text-blue-400" />
                </div>
                <div>
                  <p className="font-semibold text-white mb-1">Verified Backtests</p>
                  <p className="text-sm text-slate-400 leading-relaxed">All strategies include platform-generated performance data</p>
                </div>
              </div>

              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-emerald-600/20 to-emerald-600/5 border border-emerald-500/20 flex items-center justify-center flex-shrink-0">
                  <Sparkles className="w-5 h-5 text-emerald-400" />
                </div>
                <div>
                  <p className="font-semibold text-white mb-1">Strategy Deck</p>
                  <p className="text-sm text-slate-400 leading-relaxed">Manage and prioritize your portfolio of trading strategies</p>
                </div>
              </div>

              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-orange-600/20 to-orange-600/5 border border-orange-500/20 flex items-center justify-center flex-shrink-0">
                  <TrendingUp className="w-5 h-5 text-orange-400" />
                </div>
                <div>
                  <p className="font-semibold text-white mb-1">Real-Time Metrics</p>
                  <p className="text-sm text-slate-400 leading-relaxed">Live performance tracking and comprehensive analytics</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
