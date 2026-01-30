"use client";

import { useStore } from "@/store/useStore";
import { StrategyCard } from "@/components/marketplace/strategy-card";
import { Filter, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useRouter } from "next/navigation";
import { useState } from "react";

export default function MarketplacePage() {
  const strategies = useStore((state) => state.strategies);
  const router = useRouter();
  const [filter, setFilter] = useState<"all" | "free" | "paid">("all");

  const filteredStrategies = strategies.filter((s) => {
    if (filter === "all") return true;
    return s.access === filter;
  });

  return (
    <div className="min-h-screen bg-[#0a0a0a]">
      <div className="max-w-7xl mx-auto px-8 py-6">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-semibold text-white mb-1">Strategies</h1>
            <p className="text-sm text-slate-500">{strategies.length} strategies available</p>
          </div>

          <div className="flex items-center gap-3">
            {/* Filter Tabs */}
            <div className="flex items-center gap-1 bg-white/5 border border-white/10 rounded-lg p-1">
              <button
                onClick={() => setFilter("all")}
                className={`px-4 py-1.5 text-sm font-medium rounded transition-colors ${
                  filter === "all"
                    ? "bg-gradient-to-r from-purple-600 to-blue-600 text-white"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                All
              </button>
              <button
                onClick={() => setFilter("free")}
                className={`px-4 py-1.5 text-sm font-medium rounded transition-colors ${
                  filter === "free"
                    ? "bg-gradient-to-r from-purple-600 to-blue-600 text-white"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                Free
              </button>
              <button
                onClick={() => setFilter("paid")}
                className={`px-4 py-1.5 text-sm font-medium rounded transition-colors ${
                  filter === "paid"
                    ? "bg-gradient-to-r from-purple-600 to-blue-600 text-white"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                Paid
              </button>
            </div>

            <Button
              onClick={() => router.push("/publisher")}
              className="h-9 px-4 text-sm font-medium bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-500 hover:to-blue-500 shadow-lg shadow-purple-500/25 text-white rounded-lg"
            >
              <Plus className="h-4 w-4 mr-1.5" />
              Publish Strategy
            </Button>
          </div>
        </div>

        {/* Strategies Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredStrategies.map((strategy) => (
            <StrategyCard key={strategy.id} strategy={strategy} />
          ))}
        </div>
      </div>
    </div>
  );
}
