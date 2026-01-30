"use client";

import { DeckStrategy } from "@/types/strategy";
import { Checkbox } from "@/components/ui/checkbox";
import { Slider } from "@/components/ui/slider";
import { Button } from "@/components/ui/button";
import { Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";

interface StrategyRowProps {
  strategy: DeckStrategy;
  onToggleActive: (id: string, active: boolean) => void;
  onUpdatePriority: (id: string, priority: number) => void;
  onRemove: (id: string) => void;
}

export function StrategyRow({
  strategy,
  onToggleActive,
  onUpdatePriority,
  onRemove,
}: StrategyRowProps) {
  const router = useRouter();

  return (
    <div
      onClick={() => router.push(`/strategy/${strategy.id}`)}
      className="group relative bg-white/5 backdrop-blur-xl border border-white/10 rounded-3xl overflow-hidden hover:bg-white/[0.07] hover:border-white/20 transition-all duration-300 cursor-pointer"
    >
      <div className="p-8 flex items-center justify-between">
        {/* Left Section: Info */}
        <div className="flex-1 min-w-0 pr-8">
          <div className="flex items-center gap-3 mb-3">
            <h3 className="text-2xl font-bold text-white group-hover:text-purple-400 transition-colors">
              {strategy.name}
            </h3>
            {strategy.active && (
              <span className="px-3 py-1 text-xs font-bold bg-emerald-500/20 text-emerald-400 rounded-full border border-emerald-500/30">
                ACTIVE
              </span>
            )}
          </div>

          <p className="text-base text-slate-400 mb-6 line-clamp-1">
            {strategy.summary}
          </p>

          {/* Stats */}
          <div className="flex items-center gap-10">
            <div>
              <div className="text-xs text-slate-500 mb-2 uppercase tracking-wider">Annual Return</div>
              <div className="text-2xl font-bold text-emerald-400">
                +{(strategy.stats.cagr * 100).toFixed(1)}%
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500 mb-2 uppercase tracking-wider">Sharpe Ratio</div>
              <div className="text-2xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-blue-400">
                {strategy.stats.sharpe.toFixed(2)}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500 mb-2 uppercase tracking-wider">Max Drawdown</div>
              <div className="text-2xl font-bold text-red-400">
                -{(strategy.stats.dd * 100).toFixed(1)}%
              </div>
            </div>
          </div>
        </div>

        {/* Right Section: Actions */}
        <div className="flex items-center gap-6" onClick={(e) => e.stopPropagation()}>
          {/* Toggle */}
          <div className="flex flex-col items-center gap-3">
            <div className="text-xs font-medium text-slate-500 uppercase tracking-wider">Status</div>
            <Checkbox
              id={`active-${strategy.id}`}
              checked={strategy.active}
              onChange={(e) => onToggleActive(strategy.id, e.target.checked)}
            />
          </div>

          {/* Delete Button */}
          <button
            onClick={(e) => {
              e.stopPropagation();
              onRemove(strategy.id);
            }}
            className="w-12 h-12 rounded-xl flex items-center justify-center hover:bg-red-500/10 text-slate-400 hover:text-red-400 transition-all border border-white/5 hover:border-red-500/20"
          >
            <Trash2 className="h-5 w-5" />
          </button>
        </div>
      </div>
    </div>
  );
}

