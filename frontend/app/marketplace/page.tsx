"use client";

import { useStore } from "@/store/useStore";
import { StrategyCard } from "@/components/marketplace/strategy-card";
import { Plus, Search, SlidersHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useRouter } from "next/navigation";
import { useState } from "react";

export default function MarketplacePage() {
  const strategies = useStore((state) => state.strategies);
  const router = useRouter();
  const [filter, setFilter] = useState<"all" | "free" | "paid">("all");
  const [searchQuery, setSearchQuery] = useState("");

  const filteredStrategies = strategies.filter((s) => {
    const matchesFilter = filter === "all" ? true : s.access === filter;
    const matchesSearch = searchQuery === "" ||
      s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.summary.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesFilter && matchesSearch;
  });

  return (
    <div className="min-h-screen bg-[#09090b]">
      <div className="max-w-7xl mx-auto px-6 py-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="text-2xl font-display text-[#fafafa] mb-1">Strategy Marketplace</h1>
            <p className="text-sm text-[#71717a]">
              <span className="font-mono text-[#f59e0b]">{strategies.length}</span> verified strategies available
            </p>
          </div>

          <Button
            onClick={() => router.push("/publisher")}
            className="h-10 px-5 text-[13px]"
          >
            <Plus className="h-4 w-4 mr-2" />
            Publish Strategy
          </Button>
        </div>

        {/* Filters Bar */}
        <div className="flex flex-col sm:flex-row gap-4 mb-8">
          {/* Search */}
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#71717a]" />
            <input
              type="text"
              placeholder="Search strategies..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full h-10 pl-10 pr-4 bg-[#111113] border border-[rgba(255,255,255,0.08)] rounded-lg text-[13px] text-[#fafafa] placeholder:text-[#71717a] focus:outline-none focus:border-[rgba(245,158,11,0.5)] focus:ring-1 focus:ring-[rgba(245,158,11,0.2)] transition-all"
            />
          </div>

          {/* Filter Tabs */}
          <div className="flex items-center gap-1 bg-[#111113] border border-[rgba(255,255,255,0.08)] rounded-lg p-1">
            {[
              { value: "all", label: "All" },
              { value: "free", label: "Free" },
              { value: "paid", label: "Paid" },
            ].map((tab) => (
              <button
                key={tab.value}
                onClick={() => setFilter(tab.value as "all" | "free" | "paid")}
                className={`px-4 py-1.5 text-[13px] font-medium rounded-md transition-all duration-200 ${
                  filter === tab.value
                    ? "bg-[#f59e0b] text-[#09090b] shadow-[0_0_12px_rgba(245,158,11,0.3)]"
                    : "text-[#a1a1aa] hover:text-[#fafafa] hover:bg-[rgba(255,255,255,0.05)]"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Results count */}
        {searchQuery && (
          <p className="text-xs text-[#71717a] mb-4">
            Found <span className="font-mono text-[#fafafa]">{filteredStrategies.length}</span> strategies
          </p>
        )}

        {/* Strategies Grid */}
        {filteredStrategies.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredStrategies.map((strategy) => (
              <StrategyCard key={strategy.id} strategy={strategy} />
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <div className="w-12 h-12 rounded-xl bg-[rgba(255,255,255,0.05)] flex items-center justify-center mb-4">
              <SlidersHorizontal className="w-5 h-5 text-[#71717a]" />
            </div>
            <p className="text-[#fafafa] font-medium mb-1">No strategies found</p>
            <p className="text-sm text-[#71717a]">Try adjusting your filters or search query</p>
          </div>
        )}
      </div>
    </div>
  );
}
