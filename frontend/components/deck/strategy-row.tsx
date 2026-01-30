"use client";

import { DeckStrategy } from "@/types/strategy";
import { Checkbox } from "@/components/ui/checkbox";
import { Trash2, TrendingUp, TrendingDown, Activity } from "lucide-react";
import { useRouter } from "next/navigation";

interface StrategyRowProps {
  strategy: DeckStrategy;
  index: number;
  onToggleActive: (id: string, active: boolean) => void;
  onUpdatePriority: (id: string, priority: number) => void;
  onRemove: (id: string) => void;
}

export function StrategyRow({
  strategy,
  index,
  onToggleActive,
  onUpdatePriority,
  onRemove,
}: StrategyRowProps) {
  const router = useRouter();

  return (
    <div
      onClick={() => router.push(`/strategy/${strategy.id}`)}
      className="group bg-[#111113] border border-[rgba(255,255,255,0.08)] rounded-xl overflow-hidden hover:border-[rgba(245,158,11,0.3)] transition-all duration-300 cursor-pointer"
    >
      <div className="p-5 flex items-center gap-6">
        {/* Index */}
        <div className="w-8 h-8 rounded-lg bg-[#0c0c0e] border border-[rgba(255,255,255,0.06)] flex items-center justify-center flex-shrink-0">
          <span className="text-xs font-mono text-[#71717a]">{String(index).padStart(2, '0')}</span>
        </div>

        {/* Info */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-3 mb-1">
            <h3 className="text-[15px] font-semibold text-[#fafafa] group-hover:text-[#f59e0b] transition-colors truncate">
              {strategy.name}
            </h3>
            {strategy.active && (
              <span className="px-2 py-0.5 text-[10px] font-semibold bg-[rgba(34,197,94,0.1)] text-[#22c55e] rounded border border-[rgba(34,197,94,0.2)] uppercase tracking-wide">
                Active
              </span>
            )}
          </div>
          <p className="text-sm text-[#71717a] truncate">
            {strategy.summary}
          </p>
        </div>

        {/* Stats */}
        <div className="hidden md:flex items-center gap-8">
          <div className="text-right">
            <div className="text-[10px] text-[#71717a] uppercase tracking-wide mb-0.5">CAGR</div>
            <div className="flex items-center gap-1 justify-end">
              <TrendingUp className="w-3 h-3 text-[#22c55e]" />
              <span className="text-sm font-mono font-semibold text-[#22c55e]">
                +{(strategy.stats.cagr * 100).toFixed(1)}%
              </span>
            </div>
          </div>
          <div className="text-right">
            <div className="text-[10px] text-[#71717a] uppercase tracking-wide mb-0.5">Sharpe</div>
            <div className="flex items-center gap-1 justify-end">
              <Activity className="w-3 h-3 text-[#f59e0b]" />
              <span className="text-sm font-mono font-semibold text-[#f59e0b]">
                {strategy.stats.sharpe.toFixed(2)}
              </span>
            </div>
          </div>
          <div className="text-right">
            <div className="text-[10px] text-[#71717a] uppercase tracking-wide mb-0.5">Max DD</div>
            <div className="flex items-center gap-1 justify-end">
              <TrendingDown className="w-3 h-3 text-[#ef4444]" />
              <span className="text-sm font-mono font-semibold text-[#ef4444]">
                -{(strategy.stats.dd * 100).toFixed(1)}%
              </span>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-4" onClick={(e) => e.stopPropagation()}>
          <div className="flex flex-col items-center gap-1.5">
            <span className="text-[10px] text-[#71717a] uppercase tracking-wide">Status</span>
            <Checkbox
              id={`active-${strategy.id}`}
              checked={strategy.active}
              onChange={(e) => onToggleActive(strategy.id, e.target.checked)}
            />
          </div>

          <button
            onClick={(e) => {
              e.stopPropagation();
              onRemove(strategy.id);
            }}
            className="w-9 h-9 rounded-lg flex items-center justify-center bg-[#0c0c0e] border border-[rgba(255,255,255,0.06)] hover:bg-[rgba(239,68,68,0.1)] hover:border-[rgba(239,68,68,0.2)] text-[#71717a] hover:text-[#ef4444] transition-all"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
