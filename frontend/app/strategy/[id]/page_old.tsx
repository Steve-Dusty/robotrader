"use client";

import { use } from "react";
import { useStore } from "@/store/useStore";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { simulatePurchase } from "@/lib/payment-stub";
import { generateAIExplanation } from "@/lib/ai";
import { generateStrategyResponse } from "@/lib/chat";
import { ChatModal } from "@/components/chat/chat-modal";
import { Message } from "@/components/chat/chat-window";
import { AdvancedChart } from "@/components/charts/advanced-chart";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { MessageCircle, Check, Lock, Unlock } from "lucide-react";
import { Input } from "@/components/ui/input";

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
  const [aiExplanation, setAiExplanation] = useState<string | null>(null);
  const [loadingAI, setLoadingAI] = useState(false);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [chatMessages, setChatMessages] = useState<Message[]>([]);
  const [isChatLoading, setIsChatLoading] = useState(false);
  const [viewMode, setViewMode] = useState<"strategy" | "market">("market");
  const [marketTicker, setMarketTicker] = useState("SPY");
  const [customTicker, setCustomTicker] = useState("");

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

  const handleTickerChange = () => {
    if (customTicker.trim()) {
      setMarketTicker(customTicker.toUpperCase().trim());
      setViewMode("market");
    }
  };

  const handlePurchase = async () => {
    if (strategy.access === "paid" && strategy.price) {
      setIsPurchasing(true);
      try {
        await simulatePurchase(strategy.id, strategy.price, purchaseStrategy);
        addToDeck(strategy);
        alert("Strategy unlocked and added to your deck.");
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
      const response = await generateStrategyResponse(message, strategy);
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
            {strategy.blocks && strategy.blocks.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {strategy.blocks.map((block) => (
                  <span
                    key={block}
                    className="px-2 py-0.5 text-xs rounded bg-slate-800 text-slate-300"
                  >
                    {block}
                  </span>
                ))}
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
                  <Button onClick={handleAddToDeck} size="sm" className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-500 hover:to-blue-500 shadow-lg shadow-purple-500/25 text-white">
                    Add to Deck
                  </Button>
                )}
              </div>
            ) : (
              <Button onClick={handleAddToDeck} className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-500 hover:to-blue-500 shadow-lg shadow-purple-500/25 text-white">Add to Deck</Button>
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
              <div className="text-xs text-slate-500 mb-1">Win Rate</div>
              <div className="text-xl font-semibold text-white">
                {(0.55 + Math.random() * 0.1).toFixed(1)}%
              </div>
            </div>
          </div>
        </div>

        {/* Chart Controls */}
        <Card className="mb-4">
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant={viewMode === "market" ? "default" : "outline"}
                  onClick={() => setViewMode("market")}
                  className={viewMode === "market" ? "bg-gradient-to-r from-purple-600 to-blue-600" : ""}
                >
                  Market Data
                </Button>
                <Button
                  size="sm"
                  variant={viewMode === "strategy" ? "default" : "outline"}
                  onClick={() => setViewMode("strategy")}
                  className={viewMode === "strategy" ? "bg-gradient-to-r from-purple-600 to-blue-600" : ""}
                >
                  Strategy Backtest
                </Button>
              </div>

              {viewMode === "market" && (
                <>
                  <div className="flex gap-2">
                    {["SPY", "QQQ", "AAPL", "TSLA"].map((ticker) => (
                      <Button
                        key={ticker}
                        size="sm"
                        variant={marketTicker === ticker ? "default" : "outline"}
                        onClick={() => setMarketTicker(ticker)}
                        className={marketTicker === ticker ? "bg-slate-700" : ""}
                      >
                        {ticker}
                      </Button>
                    ))}
                  </div>
                  <div className="flex gap-2 flex-1">
                    <Input
                      placeholder="Custom ticker..."
                      value={customTicker}
                      onChange={(e) => setCustomTicker(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && handleTickerChange()}
                      className="max-w-[200px]"
                    />
                    <Button size="sm" variant="outline" onClick={handleTickerChange}>
                      Load
                    </Button>
                  </div>
                </>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Chart */}
        <div className="mb-6">
          {viewMode === "market" ? (
            <AdvancedChart ticker={marketTicker} showControls={true} />
          ) : (
            <AdvancedChart
              equityCurve={strategy.curve.map(([date, value]) => ({ date, value }))}
              showControls={true}
            />
          )}
        </div>

        {/* Tabs */}
        <Tabs defaultValue="ai">
          <TabsList className="mb-4">
            <TabsTrigger value="ai">AI Analysis</TabsTrigger>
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
                      <p className="text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-blue-400 text-sm font-semibold">{strategy.file}</p>
                    </div>
                    {strategy.notes && (
                      <div>
                        <p className="text-xs text-slate-500 mb-1">Notes</p>
                        <p className="text-slate-300 text-sm">{strategy.notes}</p>
                      </div>
                    )}
                  </div>
                ) : (
                  <p className="text-slate-400 text-sm">No research materials available.</p>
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
                {strategy.blocks && strategy.blocks.length > 0 && (
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-400">Blocks</span>
                    <span className="text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-blue-400 font-semibold">{strategy.blocks.join(", ")}</span>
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
    </div>
  );
}
