"use client";

import { useState } from "react";
import { useStore } from "@/store/useStore";
import { Button } from "@/components/ui/button";
import { StrategyRow } from "@/components/deck/strategy-row";
import { ChatSidebar } from "@/components/chat/chat-sidebar";
import { Message } from "@/components/chat/chat-window";
import { generateDeckResponse } from "@/lib/chat";
import { useRouter } from "next/navigation";
import { Rocket, MessageCircle, Layers, ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";

export default function DeckPage() {
  const deck = useStore((state) => state.deck);
  const updateDeckStrategy = useStore((state) => state.updateDeckStrategy);
  const removeFromDeck = useStore((state) => state.removeFromDeck);
  const deployActiveStrategies = useStore((state) => state.deployActiveStrategies);
  const router = useRouter();
  const [isDeploying, setIsDeploying] = useState(false);
  const [showDeployModal, setShowDeployModal] = useState(false);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [chatMessages, setChatMessages] = useState<Message[]>([]);
  const [isChatLoading, setIsChatLoading] = useState(false);

  const activeCount = deck.filter((s) => s.active).length;

  const handleDeploy = async () => {
    if (activeCount === 0) {
      return;
    }
    setIsDeploying(true);
    setShowDeployModal(true);

    try {
      await deployActiveStrategies();
      setTimeout(() => {
        router.push("/trading");
      }, 2500);
    } catch (error) {
      console.error("Deployment failed:", error);
      setIsDeploying(false);
      setShowDeployModal(false);
    }
  };

  const handleChatSend = async (message: string) => {
    const userMessage: Message = { role: "user", content: message };
    setChatMessages((prev) => [...prev, userMessage]);
    setIsChatLoading(true);

    try {
      const response = await generateDeckResponse(message, deck);
      const assistantMessage: Message = { role: "assistant", content: response };
      setChatMessages((prev) => [...prev, assistantMessage]);
    } catch (error) {
      const errorMessage: Message = {
        role: "assistant",
        content: "Sorry, I encountered an error. Please try again.",
      };
      setChatMessages((prev) => [...prev, errorMessage]);
    } finally {
      setIsChatLoading(false);
    }
  };

  if (deck.length === 0) {
    return (
      <div className="min-h-screen bg-[#09090b]">
        <div className="max-w-7xl mx-auto px-6 py-8">
          <div className="mb-8">
            <h1 className="text-2xl font-display text-[#fafafa] mb-1">My Deck</h1>
            <p className="text-sm text-[#71717a]">Manage and deploy your trading strategies</p>
          </div>

          <div className="bg-[#111113] border border-[rgba(255,255,255,0.08)] rounded-xl p-16 text-center">
            <div className="max-w-md mx-auto">
              <div className="w-14 h-14 mx-auto mb-5 rounded-xl bg-[rgba(245,158,11,0.1)] border border-[rgba(245,158,11,0.2)] flex items-center justify-center">
                <Layers className="h-6 w-6 text-[#f59e0b]" />
              </div>
              <h3 className="text-lg font-semibold text-[#fafafa] mb-2">Your deck is empty</h3>
              <p className="text-sm text-[#71717a] mb-6">Add strategies from the marketplace to start building your portfolio</p>
              <Button
                onClick={() => router.push("/marketplace")}
                className="h-10 px-6 text-[13px]"
              >
                Browse Strategies
                <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#09090b]">
      <div className={cn("transition-all duration-300", isChatOpen ? "pr-96" : "")}>
        <div className="max-w-7xl mx-auto px-6 py-8">
          {/* Header */}
          <div className="flex items-center justify-between mb-8">
            <div>
              <h1 className="text-2xl font-display text-[#fafafa] mb-1">My Deck</h1>
              <p className="text-sm text-[#71717a]">
                <span className="font-mono text-[#fafafa]">{deck.length}</span> strategies
                <span className="text-[#71717a] mx-2">·</span>
                <span className="font-mono text-[#22c55e]">{activeCount}</span> active
              </p>
            </div>

            <div className="flex items-center gap-3">
              <Button
                onClick={() => setIsChatOpen(!isChatOpen)}
                variant="outline"
                className="h-10 px-4 text-[13px]"
              >
                <MessageCircle className="h-4 w-4 mr-2" />
                {isChatOpen ? "Close Chat" : "AI Assistant"}
              </Button>
              <Button
                onClick={handleDeploy}
                disabled={isDeploying || activeCount === 0}
                className="h-10 px-5 text-[13px]"
              >
                <Rocket className="h-4 w-4 mr-2" />
                {isDeploying ? "Deploying..." : `Deploy ${activeCount > 0 ? activeCount : ''}`}
              </Button>
            </div>
          </div>

          {/* Strategy List */}
          <div className="space-y-4">
            {deck.map((strategy, index) => (
              <StrategyRow
                key={strategy.id}
                strategy={strategy}
                index={index + 1}
                onToggleActive={(id, active) =>
                  updateDeckStrategy(id, { active })
                }
                onUpdatePriority={(id, priority) =>
                  updateDeckStrategy(id, { priority })
                }
                onRemove={removeFromDeck}
              />
            ))}
          </div>
        </div>
      </div>

      <ChatSidebar
        isOpen={isChatOpen}
        onClose={() => setIsChatOpen(false)}
        messages={chatMessages}
        onSend={handleChatSend}
        disabled={isChatLoading}
        title="Deck Assistant"
      />

      {/* Deployment Modal */}
      {showDeployModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#09090b]/80 backdrop-blur-sm">
          <div className="relative w-full max-w-md bg-[#111113] border border-[rgba(255,255,255,0.1)] rounded-xl p-8 shadow-2xl">
            <div className="flex flex-col items-center text-center">
              <div className="relative mb-6">
                <div className="w-16 h-16 rounded-full border-2 border-[rgba(245,158,11,0.2)] border-t-[#f59e0b] animate-spin"></div>
                <div className="absolute inset-0 flex items-center justify-center">
                  <Rocket className="h-6 w-6 text-[#f59e0b]" />
                </div>
              </div>
              <h3 className="text-xl font-semibold text-[#fafafa] mb-2">Deploying Strategies</h3>
              <p className="text-[#a1a1aa] mb-1">
                Launching <span className="font-mono font-semibold text-[#f59e0b]">{activeCount}</span> active {activeCount === 1 ? 'strategy' : 'strategies'}
              </p>
              <p className="text-sm text-[#71717a]">
                Redirecting to live dashboard...
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
