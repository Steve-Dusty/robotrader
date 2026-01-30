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
import { MessageCircle, Check, Lock, Sparkles, User, TrendingUp, TrendingDown, Activity, ArrowLeft } from "lucide-react";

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
      <div className="min-h-screen bg-[#09090b] flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-xl font-semibold text-[#ef4444] mb-4">Strategy not found</h1>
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
      const getBacktestResults = useStore.getState().getBacktestResults;
      const backtestResults = getBacktestResults(strategy.id);

      const contextData = {
        ...strategy,
        backtest_results: backtestResults,
      };

      const response = await generateStrategyResponse(message, contextData);
      const assistantMessage: Message = { role: "assistant", content: response };
      setChatMessages((prev) => [...prev, assistantMessage]);
    } catch (error) {
      const errorMsg: Message = {
        role: "assistant",
        content: "Sorry, I encountered an error. Please try again.",
      };
      setChatMessages((prev) => [...prev, errorMsg]);
    } finally {
      setIsChatLoading(false);
    }
  };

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
    <div className="min-h-screen bg-[#09090b]">
      <div className="max-w-7xl mx-auto px-6 py-8">
        {/* Back button */}
        <button
          onClick={() => router.back()}
          className="flex items-center gap-2 text-[#71717a] hover:text-[#fafafa] transition-colors mb-6 text-sm"
        >
          <ArrowLeft className="w-4 h-4" />
          Back
        </button>

        {/* Header */}
        <div className="flex items-start justify-between mb-8">
          <div className="flex-1">
            <div className="flex items-center gap-3 mb-2">
              <h1 className="text-2xl font-display text-[#fafafa]">{strategy.name}</h1>
              {strategy.access === "free" ? (
                <span className="flex items-center gap-1.5 px-2 py-1 text-[11px] font-medium bg-[rgba(245,158,11,0.1)] border border-[rgba(245,158,11,0.2)] text-[#f59e0b] rounded">
                  <Sparkles className="w-3 h-3" />
                  Free
                </span>
              ) : (
                <span className="flex items-center gap-1.5 px-2 py-1 text-[11px] font-medium bg-[rgba(255,255,255,0.05)] border border-[rgba(255,255,255,0.1)] text-[#fafafa] rounded">
                  <Lock className="w-3 h-3" />
                  ${strategy.price}
                </span>
              )}
            </div>
            <p className="text-sm text-[#71717a] mb-3">{strategy.summary}</p>

            {strategy.author && (
              <div className="flex items-center gap-2">
                <div className="w-5 h-5 rounded-full bg-[rgba(255,255,255,0.1)] flex items-center justify-center">
                  <User className="w-3 h-3 text-[#71717a]" />
                </div>
                <span className="text-xs text-[#71717a]">by {strategy.author}</span>
              </div>
            )}
          </div>

          <div className="flex items-center gap-3">
            <Button
              onClick={() => setIsChatOpen(true)}
              variant="outline"
              className="h-10 px-4 text-[13px]"
            >
              <MessageCircle className="h-4 w-4 mr-2" />
              Chat
            </Button>

            {!isOwned && strategy.access === "paid" ? (
              <Button
                onClick={handlePurchase}
                disabled={isPurchasing}
                className="h-10 px-5 text-[13px]"
              >
                {isPurchasing ? "Processing..." : `Buy - $${strategy.price}`}
              </Button>
            ) : isOwned && !isInDeck ? (
              <Button onClick={handleAddToDeck} className="h-10 px-5 text-[13px]">
                Add to Deck
              </Button>
            ) : isOwned && isInDeck ? (
              <div className="flex items-center gap-2 px-4 py-2 bg-[rgba(34,197,94,0.1)] border border-[rgba(34,197,94,0.2)] rounded-lg">
                <Check className="w-4 h-4 text-[#22c55e]" />
                <span className="text-[13px] font-medium text-[#22c55e]">In Deck</span>
              </div>
            ) : (
              <Button onClick={handleAddToDeck} className="h-10 px-5 text-[13px]">
                Add to Deck
              </Button>
            )}
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-4 gap-4 mb-6">
          <div className="bg-[#111113] border border-[rgba(255,255,255,0.08)] rounded-xl p-5">
            <div className="flex items-center gap-2 mb-2">
              <TrendingUp className="w-4 h-4 text-[#22c55e]" />
              <span className="text-[10px] text-[#71717a] uppercase tracking-wide">CAGR</span>
            </div>
            <p className="text-2xl font-mono font-semibold text-[#22c55e]">
              {(strategy.stats.cagr * 100).toFixed(1)}%
            </p>
          </div>
          <div className="bg-[#111113] border border-[rgba(255,255,255,0.08)] rounded-xl p-5">
            <div className="flex items-center gap-2 mb-2">
              <TrendingDown className="w-4 h-4 text-[#ef4444]" />
              <span className="text-[10px] text-[#71717a] uppercase tracking-wide">Max DD</span>
            </div>
            <p className="text-2xl font-mono font-semibold text-[#ef4444]">
              {(strategy.stats.dd * 100).toFixed(1)}%
            </p>
          </div>
          <div className="bg-[#111113] border border-[rgba(255,255,255,0.08)] rounded-xl p-5">
            <div className="flex items-center gap-2 mb-2">
              <Activity className="w-4 h-4 text-[#f59e0b]" />
              <span className="text-[10px] text-[#71717a] uppercase tracking-wide">Sharpe</span>
            </div>
            <p className="text-2xl font-mono font-semibold text-[#f59e0b]">
              {strategy.stats.sharpe.toFixed(2)}
            </p>
          </div>
          <div className="bg-[#111113] border border-[rgba(255,255,255,0.08)] rounded-xl p-5">
            <div className="flex items-center gap-2 mb-2">
              <span className="text-[10px] text-[#71717a] uppercase tracking-wide">Ticker</span>
            </div>
            <p className="text-2xl font-mono font-semibold text-[#fafafa]">
              {strategy.ticker || "SPY"}
            </p>
          </div>
        </div>

        {/* Chart */}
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
                <CardTitle className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-[#f59e0b]" />
                  AI Analysis
                </CardTitle>
              </CardHeader>
              <CardContent>
                {loadingAI ? (
                  <div className="flex items-center gap-2 text-[#71717a]">
                    <div className="w-4 h-4 rounded-full border-2 border-[rgba(245,158,11,0.2)] border-t-[#f59e0b] animate-spin" />
                    <span className="text-sm">Generating analysis...</span>
                  </div>
                ) : (
                  <p className="text-[#a1a1aa] text-sm leading-relaxed whitespace-pre-wrap">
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
                  <div className="space-y-4">
                    <div>
                      <p className="text-[10px] text-[#71717a] uppercase tracking-wide mb-1">File</p>
                      <p className="text-[#f59e0b] text-sm font-medium">{strategy.file}</p>
                    </div>
                    {strategy.notes && (
                      <div>
                        <p className="text-[10px] text-[#71717a] uppercase tracking-wide mb-1">Notes</p>
                        <p className="text-[#a1a1aa] text-sm">{strategy.notes}</p>
                      </div>
                    )}
                  </div>
                ) : (
                  <p className="text-[#71717a] text-sm">No research materials available.</p>
                )}
              </CardContent>
            </Card>
          </TabsContent>
          <TabsContent value="details">
            <Card>
              <CardHeader>
                <CardTitle>Details</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex justify-between text-sm">
                  <span className="text-[#71717a]">Access</span>
                  <span className="text-[#fafafa]">
                    {strategy.access === "free" ? "Free" : `$${strategy.price}`}
                  </span>
                </div>
                {strategy.ticker && (
                  <div className="flex justify-between text-sm">
                    <span className="text-[#71717a]">Ticker</span>
                    <span className="font-mono text-[#f59e0b]">{strategy.ticker}</span>
                  </div>
                )}
                {strategy.author && (
                  <div className="flex justify-between text-sm">
                    <span className="text-[#71717a]">Author</span>
                    <span className="text-[#fafafa]">{strategy.author}</span>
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
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#09090b]/80 backdrop-blur-sm">
          <div className="relative w-full max-w-md bg-[#111113] border border-[rgba(34,197,94,0.2)] rounded-xl p-8 shadow-2xl">
            <div className="flex flex-col items-center text-center">
              <div className="w-14 h-14 mb-5 rounded-xl bg-[rgba(34,197,94,0.1)] border border-[rgba(34,197,94,0.2)] flex items-center justify-center">
                <Check className="h-6 w-6 text-[#22c55e]" />
              </div>
              <h3 className="text-xl font-semibold text-[#fafafa] mb-2">Purchase Successful!</h3>
              <p className="text-[#a1a1aa] mb-1">
                Strategy unlocked for <span className="font-mono font-semibold text-[#22c55e]">${strategy.price}</span>
              </p>
              <p className="text-sm text-[#71717a] mb-6">{strategy.name} has been added to your deck</p>
              <div className="flex gap-3 w-full">
                <Button
                  onClick={() => {
                    setShowSuccessModal(false);
                    router.push("/deck");
                  }}
                  className="flex-1 h-10 bg-[#22c55e] hover:bg-[#16a34a]"
                >
                  View Deck
                </Button>
                <Button
                  onClick={() => setShowSuccessModal(false)}
                  variant="outline"
                  className="flex-1 h-10"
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
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#09090b]/80 backdrop-blur-sm">
          <div className="relative w-full max-w-md bg-[#111113] border border-[rgba(239,68,68,0.2)] rounded-xl p-8 shadow-2xl">
            <div className="flex flex-col items-center text-center">
              <div className="w-14 h-14 mb-5 rounded-xl bg-[rgba(239,68,68,0.1)] border border-[rgba(239,68,68,0.2)] flex items-center justify-center">
                <span className="text-2xl text-[#ef4444]">✕</span>
              </div>
              <h3 className="text-xl font-semibold text-[#fafafa] mb-2">Purchase Failed</h3>
              <p className="text-[#a1a1aa] mb-6">{errorMessage}</p>
              <Button
                onClick={() => setShowErrorModal(false)}
                className="w-full h-10 bg-[#ef4444] hover:bg-[#dc2626]"
              >
                Close
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Purchase Loading Overlay */}
      {isPurchasing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#09090b]/80 backdrop-blur-sm">
          <div className="relative w-full max-w-md bg-[#111113] border border-[rgba(245,158,11,0.2)] rounded-xl p-8 shadow-2xl">
            <div className="flex flex-col items-center text-center">
              <div className="relative mb-5">
                <div className="w-14 h-14 rounded-full border-2 border-[rgba(245,158,11,0.2)] border-t-[#f59e0b] animate-spin"></div>
                <div className="absolute inset-0 flex items-center justify-center">
                  <Lock className="h-5 w-5 text-[#f59e0b]" />
                </div>
              </div>
              <h3 className="text-xl font-semibold text-[#fafafa] mb-2">Processing Payment</h3>
              <p className="text-[#a1a1aa] mb-1">
                Sending <span className="font-mono font-semibold text-[#f59e0b]">${strategy.price} USDC</span> on Base
              </p>
              <p className="text-sm text-[#71717a]">This will only take a few seconds...</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
