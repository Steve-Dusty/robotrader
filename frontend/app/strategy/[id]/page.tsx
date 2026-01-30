"use client";

import { use } from "react";
import { useStore } from "@/store/useStore";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { generateAIExplanation } from "@/lib/ai";
import { generateStrategyResponse } from "@/lib/chat";
import { ChatModal } from "@/components/chat/chat-modal";
import { Message } from "@/components/chat/chat-window";
import { AdvancedChart } from "@/components/charts/advanced-chart";
import { BacktestPanel } from "@/components/backtest/backtest-panel";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { MessageCircle, Check, Lock, Unlock, User } from "lucide-react";

export default function StrategyDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const strategies = useStore((state) => state.strategies);
  const ownedStrategies = useStore((state) => state.ownedStrategies);
  const deck = useStore((state) => state.deck);
  const addToDeck = useStore((state) => state.addToDeck);
  const purchaseStrategy = useStore((state) => state.purchaseStrategy);

  const strategy = strategies.find((s) => s.id === id);
  const isOwned = ownedStrategies.includes(id) || strategy?.access === "free";
  const isInDeck = deck.some((s) => s.id === id);

  // Debug: Log strategy price
  if (strategy) {
    console.log("🔍 Strategy loaded:", strategy.name);
    console.log("💰 Price:", strategy.price);
    console.log("📊 Stats:", strategy.stats);
    console.log("📦 Full strategy object:", strategy);
  }
  const [isPurchasing, setIsPurchasing] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [showErrorModal, setShowErrorModal] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [aiExplanation, setAiExplanation] = useState<string | null>(null);
  const [loadingAI, setLoadingAI] = useState(false);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [chatMessages, setChatMessages] = useState<Message[]>([]);
  const [isChatLoading, setIsChatLoading] = useState(false);

  useEffect(() => {
    if (strategy) {
      setLoadingAI(true);
      generateAIExplanation(strategy.id, {
        name: strategy.name,
        summary: strategy.summary,
        blocks: strategy.blocks,
        stats: strategy.stats,
      }).then((explanation) => {
        setAiExplanation(explanation);
        setLoadingAI(false);
      });
    }
  }, [strategy]);

  if (!strategy) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-xl font-semibold text-red-400 mb-2">
            Strategy not found
          </h1>
          <Button onClick={() => router.push("/marketplace")}>
            Back to Marketplace
          </Button>
        </div>
      </div>
    );
  }

  const handlePurchase = async () => {
    if (strategy.access === "paid" && strategy.price) {
      setIsPurchasing(true);
      try {
        await purchaseStrategy(strategy.id);
        addToDeck(strategy);
        setShowSuccessModal(true);
      } catch (error) {
        console.error("Purchase failed:", error);
        setErrorMessage(error instanceof Error ? error.message : "Unknown error");
        setShowErrorModal(true);
      } finally {
        setIsPurchasing(false);
      }
    }
  };

  const handleAddToDeck = () => {
    addToDeck(strategy);
    router.push("/deck");
  };

  const handleChatSend = async (message: string) => {
    if (!strategy) return;

    const userMessage: Message = { role: "user", content: message };
    setChatMessages((prev) => [...prev, userMessage]);
    setIsChatLoading(true);

    try {
      // Get backtest results from store if available
      const getBacktestResults = useStore.getState().getBacktestResults;
      const backtestResults = getBacktestResults(strategy.id);

      // Include backtest results in context
      const contextData = {
        ...strategy,
        backtest_results: backtestResults,
      };

      const response = await generateStrategyResponse(message, contextData);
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

  // Map strategy blocks to indicator names for the chart
  const getIndicatorsForStrategy = () => {
    if (!strategy.blocks) return [];
    const indicatorMap: Record<string, string> = {
      RSI: "RSI",
      MACD: "MACD",
      EMA: "EMA",
      SMA: "SMA",
      Bollinger: "BB",
    };
    return strategy.blocks
      .map((block) => indicatorMap[block])
      .filter((indicator) => indicator !== undefined);
  };

  return (
    <div className="min-h-screen bg-black">
      <div className="max-w-7xl mx-auto px-6 py-8">
        {/* Header */}
        <div className="flex items-start justify-between mb-8">
          <div className="flex-1">
            <h1 className="text-3xl font-semibold text-white mb-2">
              {strategy.name}
            </h1>
            <p className="text-sm text-slate-400 mb-3">{strategy.summary}</p>

            {/* Author */}
            {strategy.author && (
              <div className="flex items-center gap-2 mb-3">
                <User className="h-4 w-4 text-slate-500" />
                <span className="text-sm text-slate-400">by {strategy.author}</span>
              </div>
            )}
          </div>

          <div className="flex flex-col items-end gap-3">
            {strategy.access === "free" ? (
              <div className="flex items-center gap-2 text-green-400">
                <Unlock className="h-4 w-4" />
                <span className="text-sm font-medium">Free</span>
              </div>
            ) : (
              <div className="flex items-center gap-2 text-white">
                <Lock className="h-4 w-4" />
                <span className="text-xl font-semibold">${strategy.price}</span>
              </div>
            )}

            {!isOwned && strategy.access === "paid" ? (
              <Button
                onClick={handlePurchase}
                disabled={isPurchasing}
                className="px-6 py-3 bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-500 hover:to-blue-500 shadow-lg shadow-purple-500/25 text-white"
              >
                {isPurchasing ? "Processing..." : `Buy - $${strategy.price}`}
              </Button>
            ) : isOwned ? (
              <div className="flex flex-col items-end gap-2">
                <div className="flex items-center gap-2 text-green-400 text-sm">
                  <Check className="h-4 w-4" />
                  <span>Owned</span>
                </div>
                {!isInDeck && (
                  <Button
                    onClick={handleAddToDeck}
                    size="sm"
                    className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-500 hover:to-blue-500 shadow-lg shadow-purple-500/25 text-white"
                  >
                    Add to Deck
                  </Button>
                )}
              </div>
            ) : (
              <Button
                onClick={handleAddToDeck}
                className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-500 hover:to-blue-500 shadow-lg shadow-purple-500/25 text-white"
              >
                Add to Deck
              </Button>
            )}

            <Button
              onClick={() => setIsChatOpen(true)}
              variant="outline"
              size="sm"
              className="flex items-center gap-2"
            >
              <MessageCircle className="h-4 w-4" />
              Chat
            </Button>
          </div>
        </div>

        {/* Stats */}
        <div className="bg-slate-900 border border-slate-800 rounded-lg p-6 mb-6">
          <div className="grid grid-cols-4 gap-6">
            <div>
              <div className="text-xs text-slate-500 mb-1">CAGR</div>
              <div className="text-xl font-semibold text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-blue-400">
                {(strategy.stats.cagr * 100).toFixed(2)}%
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500 mb-1">Max Drawdown</div>
              <div className="text-xl font-semibold text-red-400">
                {(strategy.stats.dd * 100).toFixed(2)}%
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500 mb-1">Sharpe Ratio</div>
              <div className="text-xl font-semibold text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-blue-400">
                {strategy.stats.sharpe.toFixed(2)}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500 mb-1">Ticker</div>
              <div className="text-xl font-semibold text-white font-mono">
                {strategy.ticker || "SPY"}
              </div>
            </div>
          </div>
        </div>

        {/* Real Market Data Chart with Strategy Indicators */}
        <div className="mb-6">
          <AdvancedChart
            ticker={strategy.ticker || "SPY"}
            showControls={false}
            fixedIndicators={getIndicatorsForStrategy()}
          />
        </div>

        {/* Tabs */}
        <Tabs defaultValue="ai">
          <TabsList className="mb-4">
            <TabsTrigger value="ai">AI Analysis</TabsTrigger>
            <TabsTrigger value="backtest">Backtest</TabsTrigger>
            <TabsTrigger value="research">Research</TabsTrigger>
            <TabsTrigger value="details">Details</TabsTrigger>
          </TabsList>
          <TabsContent value="ai">
            <Card>
              <CardHeader>
                <CardTitle>AI Analysis</CardTitle>
              </CardHeader>
              <CardContent>
                {loadingAI ? (
                  <p className="text-slate-400">Generating...</p>
                ) : (
                  <p className="text-slate-300 text-sm leading-relaxed whitespace-pre-wrap">
                    {aiExplanation}
                  </p>
                )}
              </CardContent>
            </Card>
          </TabsContent>
          <TabsContent value="backtest">
            <BacktestPanel strategy={strategy} />
          </TabsContent>
          <TabsContent value="research">
            <Card>
              <CardHeader>
                <CardTitle>Research</CardTitle>
              </CardHeader>
              <CardContent>
                {strategy.file ? (
                  <div className="space-y-3">
                    <div>
                      <p className="text-xs text-slate-500 mb-1">File</p>
                      <p className="text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-blue-400 text-sm font-semibold">
                        {strategy.file}
                      </p>
                    </div>
                    {strategy.notes && (
                      <div>
                        <p className="text-xs text-slate-500 mb-1">Notes</p>
                        <p className="text-slate-300 text-sm">{strategy.notes}</p>
                      </div>
                    )}
                  </div>
                ) : (
                  <p className="text-slate-400 text-sm">
                    No research materials available.
                  </p>
                )}
              </CardContent>
            </Card>
          </TabsContent>
          <TabsContent value="details">
            <Card>
              <CardHeader>
                <CardTitle>Details</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-slate-400">Access</span>
                  <span className="text-white">
                    {strategy.access === "free" ? "Free" : `$${strategy.price}`}
                  </span>
                </div>
                {strategy.ticker && (
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-400">Ticker</span>
                    <span className="text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-blue-400 font-semibold font-mono">
                      {strategy.ticker}
                    </span>
                  </div>
                )}
                {strategy.author && (
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-400">Author</span>
                    <span className="text-white">{strategy.author}</span>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>

      <ChatModal
        isOpen={isChatOpen}
        onClose={() => setIsChatOpen(false)}
        messages={chatMessages}
        onSend={handleChatSend}
        disabled={isChatLoading}
        title={`Chat about ${strategy.name}`}
      />

      {/* Purchase Success Modal */}
      {showSuccessModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="relative w-full max-w-md bg-gradient-to-br from-[#1a1a1a] to-[#0f0f0f] border border-emerald-500/30 rounded-3xl p-8 shadow-2xl">
            <div className="flex flex-col items-center text-center">
              <div className="w-16 h-16 mb-6 rounded-full bg-emerald-500/20 border-2 border-emerald-500/50 flex items-center justify-center">
                <Check className="h-8 w-8 text-emerald-400" />
              </div>
              <h3 className="text-2xl font-bold text-white mb-3">Purchase Successful!</h3>
              <p className="text-slate-300 mb-2">
                Strategy unlocked for <span className="font-bold text-emerald-400">${strategy.price}</span>
              </p>
              <p className="text-sm text-slate-400 mb-6">
                {strategy.name} has been added to your deck
              </p>
              <div className="flex gap-3 w-full">
                <Button
                  onClick={() => {
                    setShowSuccessModal(false);
                    router.push("/deck");
                  }}
                  className="flex-1 h-12 bg-gradient-to-r from-emerald-600 to-green-600 hover:from-emerald-500 hover:to-green-500 text-white font-semibold rounded-xl"
                >
                  View Deck
                </Button>
                <Button
                  onClick={() => setShowSuccessModal(false)}
                  variant="outline"
                  className="flex-1 h-12 border-white/10 hover:bg-white/5 text-white font-semibold rounded-xl"
                >
                  Close
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Purchase Error Modal */}
      {showErrorModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="relative w-full max-w-md bg-gradient-to-br from-[#1a1a1a] to-[#0f0f0f] border border-red-500/30 rounded-3xl p-8 shadow-2xl">
            <div className="flex flex-col items-center text-center">
              <div className="w-16 h-16 mb-6 rounded-full bg-red-500/20 border-2 border-red-500/50 flex items-center justify-center">
                <span className="text-3xl text-red-400">✕</span>
              </div>
              <h3 className="text-2xl font-bold text-white mb-3">Purchase Failed</h3>
              <p className="text-slate-300 mb-6">
                {errorMessage}
              </p>
              <Button
                onClick={() => setShowErrorModal(false)}
                className="w-full h-12 bg-gradient-to-r from-red-600 to-red-700 hover:from-red-500 hover:to-red-600 text-white font-semibold rounded-xl"
              >
                Close
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Purchase Loading Overlay */}
      {isPurchasing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="relative w-full max-w-md bg-gradient-to-br from-[#1a1a1a] to-[#0f0f0f] border border-purple-500/30 rounded-3xl p-8 shadow-2xl">
            <div className="flex flex-col items-center text-center">
              <div className="relative mb-6">
                <div className="w-20 h-20 rounded-full border-4 border-purple-500/20 border-t-purple-500 animate-spin"></div>
                <div className="absolute inset-0 flex items-center justify-center">
                  <Lock className="h-8 w-8 text-purple-400 animate-pulse" />
                </div>
              </div>
              <h3 className="text-2xl font-bold text-white mb-3">Processing Payment</h3>
              <p className="text-slate-300 mb-2">
                Sending <span className="font-bold text-purple-400">${strategy.price} USDC</span> on Base
              </p>
              <p className="text-sm text-slate-400">
                This will only take a few seconds...
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
