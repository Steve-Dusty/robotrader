"use client";

import { useState } from "react";
import { useStore } from "@/store/useStore";
import { Button } from "@/components/ui/button";
import { StrategyRow } from "@/components/deck/strategy-row";
import { ChatSidebar } from "@/components/chat/chat-sidebar";
import { Message } from "@/components/chat/chat-window";
import { generateDeckResponse } from "@/lib/chat";
import { useRouter } from "next/navigation";
import { Rocket, MessageCircle } from "lucide-react";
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
      // Wait 2.5 seconds before redirecting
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
      <div className="min-h-screen bg-[#0a0a0a]">
        <div className="max-w-7xl mx-auto px-8 py-6">
          <div className="mb-8">
            <h1 className="text-2xl font-semibold text-white mb-1">My Deck</h1>
            <p className="text-sm text-slate-500">Manage and deploy your trading strategies</p>
          </div>
          <div className="bg-[#151515] border border-white/[0.08] rounded-lg p-16 text-center">
            <div className="max-w-md mx-auto">
              <div className="w-16 h-16 mx-auto mb-4 rounded-xl bg-white/5 flex items-center justify-center border border-white/10">
                <Rocket className="h-8 w-8 text-purple-400" />
              </div>
              <h3 className="text-lg font-semibold text-white mb-2">Your deck is empty</h3>
              <p className="text-sm text-slate-400 mb-6">Add strategies from the marketplace to get started</p>
              <Button
                onClick={() => router.push("/marketplace")}
                className="h-9 px-6 text-sm font-medium bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-500 hover:to-blue-500 shadow-lg shadow-purple-500/25 text-white rounded-lg"
              >
                Browse Strategies
              </Button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0a0a0a]">

      <div className={cn("transition-all duration-300", isChatOpen ? "pr-96" : "")}>
        <div className="max-w-7xl mx-auto px-8 py-6">
          {/* Header */}
          <div className="flex items-center justify-between mb-8">
            <div>
              <h1 className="text-2xl font-semibold text-white mb-1">My Deck</h1>
              <p className="text-sm text-slate-500">{deck.length} strategies • {activeCount} active</p>
            </div>

            <div className="flex items-center gap-3">
              <Button
                onClick={() => setIsChatOpen(!isChatOpen)}
                variant="outline"
                className="h-9 px-4 text-sm font-medium border-white/10 hover:border-white/20 hover:bg-white/5 text-slate-300 transition-all duration-200 rounded-lg bg-transparent"
              >
                <MessageCircle className="h-4 w-4 mr-1.5" />
                {isChatOpen ? "Close Chat" : "Chat"}
              </Button>
              <Button
                onClick={handleDeploy}
                disabled={isDeploying || activeCount === 0}
                className="h-9 px-4 text-sm font-medium bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-500 hover:to-blue-500 shadow-lg shadow-purple-500/25 text-white disabled:opacity-50 disabled:cursor-not-allowed rounded-lg"
              >
                <Rocket className="h-4 w-4 mr-1.5" />
                {isDeploying ? "Deploying..." : `Deploy ${activeCount}`}
              </Button>
            </div>
          </div>

          {/* Strategy List */}
          <div className="space-y-4">
            {deck.map((strategy) => (
              <StrategyRow
                key={strategy.id}
                strategy={strategy}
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
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="relative w-full max-w-md bg-gradient-to-br from-[#1a1a1a] to-[#0f0f0f] border border-purple-500/30 rounded-3xl p-8 shadow-2xl">
            <div className="flex flex-col items-center text-center">
              <div className="relative mb-6">
                <div className="w-20 h-20 rounded-full border-4 border-purple-500/20 border-t-purple-500 animate-spin"></div>
                <div className="absolute inset-0 flex items-center justify-center">
                  <Rocket className="h-8 w-8 text-purple-400 animate-pulse" />
                </div>
              </div>
              <h3 className="text-2xl font-bold text-white mb-3">Deploying Strategies</h3>
              <p className="text-slate-300 mb-2">
                Launching <span className="font-bold text-purple-400">{activeCount} active {activeCount === 1 ? 'strategy' : 'strategies'}</span>
              </p>
              <p className="text-sm text-slate-400">
                Taking you to the live dashboard...
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
