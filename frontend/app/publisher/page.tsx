"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useStore } from "@/store/useStore";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { StrategyBlock } from "@/types/strategy";
import { Key, TrendingUp, Activity, MessageCircle, Send, BarChart3, Zap, FileText, Upload, AlertCircle, X } from "lucide-react";
import { LineChart, Line, ResponsiveContainer, XAxis, YAxis, Tooltip } from "recharts";
import { generatePublisherResponse } from "@/lib/chat";

const ALLOWED_BLOCKS: StrategyBlock[] = [
  "RSI",
  "MACD",
  "EMA",
  "SMA",
  "Bollinger",
  "Custom",
];

export default function PublisherPage() {
  const router = useRouter();
  const addStrategy = useStore((state) => state.addStrategy);
  const publisherPublicKey = useStore((state) => state.publisherPublicKey);
  const setPublisherPublicKey = useStore((state) => state.setPublisherPublicKey);
  const [formData, setFormData] = useState({
    name: "",
    author: "",
    ticker: "",
    summary: "",
    access: "free" as "free" | "paid",
    price: "",
    notes: "",
    file: "",
    customBlock: "",
  });
  const [selectedBlocks, setSelectedBlocks] = useState<StrategyBlock[]>([]);
  const [publicKey, setPublicKey] = useState(publisherPublicKey || "");
  const [chatMessages, setChatMessages] = useState<Array<{ role: "user" | "assistant"; content: string }>>([]);
  const [chatInput, setChatInput] = useState("");
  const [activeTab, setActiveTab] = useState<"backtest" | "chat">("backtest");
  const [backtestResults, setBacktestResults] = useState<any>(null);
  const [isBacktesting, setIsBacktesting] = useState(false);
  const [strategyInputType, setStrategyInputType] = useState<"indicators" | "research">("indicators");
  const [researchFile, setResearchFile] = useState<File | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError(null);

    if (!publicKey.trim()) {
      setValidationError("Please enter your public key to receive payments");
      return;
    }

    if (!backtestResults) {
      setValidationError("Please run a backtest before publishing your strategy");
      return;
    }

    setPublisherPublicKey(publicKey);

    const curve: [string, number][] = backtestResults.data.map((point: any) => [
      point.date,
      point.value
    ]);

    const stats = {
      cagr: backtestResults.stats.return,
      dd: Math.abs(backtestResults.stats.maxDD),
      sharpe: backtestResults.stats.sharpe,
    };

    const priceValue = formData.access === "paid" ? Number(formData.price) : undefined;

    const strategy = {
      id: `str_${Date.now()}`,
      name: formData.name,
      author: formData.author || "Anonymous",
      ticker: formData.ticker || "SPY",
      owner: publicKey,
      access: formData.access,
      price: priceValue,
      summary: formData.summary,
      blocks: selectedBlocks.length > 0 ? selectedBlocks : undefined,
      customBlock:
        selectedBlocks.includes("Custom") && formData.customBlock
          ? formData.customBlock
          : undefined,
      notes: formData.notes || undefined,
      file: formData.file || undefined,
      curve,
      stats,
    };

    addStrategy(strategy);

    if (strategy.access === "paid" && strategy.price) {
      try {
        const response = await fetch("http://localhost:8000/strategy/register", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            strategy_id: strategy.id,
            price_usd: strategy.price,
            pay_to_address: publicKey,
          }),
        });

        if (!response.ok) {
          console.warn("Failed to register payment endpoint");
        }
      } catch (error) {
        console.error("Error registering payment endpoint:", error);
      }
    }

    router.push(`/strategy/${strategy.id}`);
  };

  const toggleBlock = (block: StrategyBlock) => {
    setSelectedBlocks((prev) =>
      prev.includes(block)
        ? prev.filter((b) => b !== block)
        : [...prev, block]
    );
  };

  const handleBacktest = async () => {
    setValidationError(null);

    if (strategyInputType === "research") {
      if (!researchFile) {
        setValidationError("Please upload a research paper PDF");
        return;
      }
      const ticker = formData.ticker.trim() || "SPY";
      const name = formData.name.trim() || researchFile.name.replace(".pdf", "");
      const author = formData.author.trim() || "Anonymous";

      if (!formData.ticker || !formData.name || !formData.author) {
        setFormData(prev => ({
          ...prev,
          ticker: ticker,
          name: name,
          author: author
        }));
      }
    } else {
      if (!formData.ticker) {
        setValidationError("Please enter a ticker symbol to backtest");
        return;
      }
      if (!formData.name) {
        setValidationError("Please enter a strategy name");
        return;
      }
    }

    setIsBacktesting(true);
    setBacktestResults(null);

    try {
      let response;

      if (strategyInputType === "research") {
        const formDataUpload = new FormData();
        formDataUpload.append("file", researchFile!);
        formDataUpload.append("name", formData.name);
        formDataUpload.append("ticker", formData.ticker);
        formDataUpload.append("period", "1y");
        formDataUpload.append("initial_capital", "10000");

        response = await fetch("http://localhost:8000/backtest/run-from-research", {
          method: "POST",
          body: formDataUpload,
        });
      } else {
        response = await fetch("http://localhost:8000/backtest/run-ai", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: formData.name,
            ticker: formData.ticker,
            summary: formData.summary,
            indicators: selectedBlocks.length > 0 ? selectedBlocks : [],
            custom_block: formData.customBlock,
            notes: formData.notes,
            period: "1y",
            initial_capital: 10000,
          }),
        });
      }

      if (!response.ok) {
        throw new Error(`API error: ${response.status}`);
      }

      const data = await response.json();

      const allPoints = data.results.equity_curve.map((point: any) => ({
        date: point.date,
        value: point.value,
      }));

      const chartData = allPoints.filter((_: any, i: number) => i % 10 === 0 || i === allPoints.length - 1);

      const stats = {
        return: data.results.total_return_pct,
        sharpe: data.results.sharpe_ratio,
        maxDD: -data.results.max_drawdown
      };

      setBacktestResults({
        data: chartData,
        stats,
        fullResults: data.results,
        aiConfig: data.strategy_config
      });

    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : "Unknown error";
      if (strategyInputType === "research") {
        setValidationError(`Research paper analysis failed: ${errorMsg}. Make sure you've uploaded a valid PDF research paper.`);
      } else {
        setValidationError(`AI Backtest failed: ${errorMsg}. Make sure you've filled in the strategy details.`);
      }
    } finally {
      setIsBacktesting(false);
    }
  };

  const handleChatSend = async () => {
    if (!chatInput.trim()) return;

    const userMessage = { role: "user" as const, content: chatInput };
    setChatMessages((prev) => [...prev, userMessage]);
    setChatInput("");

    try {
      const response = await generatePublisherResponse(chatInput, {
        name: formData.name,
        summary: formData.summary,
        access: formData.access,
        blocks: selectedBlocks,
      });

      const aiResponse = {
        role: "assistant" as const,
        content: response
      };
      setChatMessages((prev) => [...prev, aiResponse]);
    } catch (error) {
      const errorResponse = {
        role: "assistant" as const,
        content: `Error: ${error instanceof Error ? error.message : "Failed to connect to AI. Make sure backend is running on port 8000."}`
      };
      setChatMessages((prev) => [...prev, errorResponse]);
    }
  };

  return (
    <div className="min-h-screen bg-[#09090b] relative">
      {/* Subtle gradient accent */}
      <div className="absolute top-0 left-1/4 w-[600px] h-[400px] bg-[radial-gradient(ellipse_at_center,_rgba(245,158,11,0.06)_0%,_transparent_70%)] pointer-events-none" />

      <div className="relative z-10 max-w-[1600px] mx-auto px-6 py-10">
        {/* Header */}
        <div className="mb-10">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-[rgba(245,158,11,0.1)] border border-[rgba(245,158,11,0.2)] rounded-full mb-5">
            <Zap className="h-3.5 w-3.5 text-[#f59e0b]" />
            <span className="text-xs font-medium text-[#f59e0b]">AI-Powered Strategy Builder</span>
          </div>

          <h1 className="font-display text-4xl text-[#fafafa] mb-3">
            Build your <span className="text-[#f59e0b] italic">trading strategy</span>
          </h1>
          <p className="text-[#71717a] max-w-xl">
            Create and monetize your strategies with real-time backtesting and AI assistance.
          </p>
        </div>

        {/* Validation Error Banner */}
        {validationError && (
          <div className="mb-6 p-4 bg-[rgba(239,68,68,0.1)] border border-[rgba(239,68,68,0.2)] rounded-xl">
            <div className="flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-[#ef4444] flex-shrink-0 mt-0.5" />
              <div className="flex-1">
                <p className="text-sm font-medium text-[#ef4444] mb-0.5">Validation Error</p>
                <p className="text-sm text-[#fca5a5]">{validationError}</p>
              </div>
              <button
                onClick={() => setValidationError(null)}
                className="text-[#ef4444] hover:text-[#fca5a5] transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column: Form */}
          <div className="lg:col-span-2 space-y-6">
            {/* Payment Key Card */}
            <div className="bg-[#111113] border border-[rgba(255,255,255,0.08)] rounded-xl p-6">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 rounded-lg bg-[rgba(245,158,11,0.1)] border border-[rgba(245,158,11,0.2)] flex items-center justify-center">
                  <Key className="h-5 w-5 text-[#f59e0b]" />
                </div>
                <div>
                  <h3 className="text-[15px] font-semibold text-[#fafafa]">Payment Wallet Address</h3>
                  <p className="text-xs text-[#71717a]">Receive USDC payments on Base when strategies are purchased</p>
                </div>
              </div>
              <Input
                required
                value={publicKey}
                onChange={(e) => setPublicKey(e.target.value)}
                placeholder="Enter your Base/ETH wallet address (0x...)"
                className="h-11"
              />
            </div>

            {/* Strategy Form Card */}
            <div className="bg-[#111113] border border-[rgba(255,255,255,0.08)] rounded-xl p-6">
              <h2 className="text-lg font-semibold text-[#fafafa] mb-6">Strategy Details</h2>

              <form onSubmit={handleSubmit} className="space-y-6">
                {/* Basic Info Section */}
                <div className="space-y-4">
                  <h3 className="text-sm font-medium text-[#a1a1aa] uppercase tracking-wide pb-2 border-b border-[rgba(255,255,255,0.06)]">
                    Basic Information
                  </h3>

                  <div>
                    <label className="block text-sm font-medium text-[#fafafa] mb-2">
                      Strategy Name {strategyInputType === "indicators" && <span className="text-[#ef4444]">*</span>}
                    </label>
                    <Input
                      required={strategyInputType === "indicators"}
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      placeholder={strategyInputType === "research" ? "Optional - will use PDF filename" : "e.g., MACD Crossover Pro"}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-[#fafafa] mb-2">
                        Author Name {strategyInputType === "indicators" && <span className="text-[#ef4444]">*</span>}
                      </label>
                      <Input
                        required={strategyInputType === "indicators"}
                        value={formData.author}
                        onChange={(e) => setFormData({ ...formData, author: e.target.value })}
                        placeholder={strategyInputType === "research" ? "Optional" : "Your name"}
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-[#fafafa] mb-2">
                        Backtest Ticker {strategyInputType === "indicators" && <span className="text-[#ef4444]">*</span>}
                      </label>
                      <Input
                        required={strategyInputType === "indicators"}
                        value={formData.ticker}
                        onChange={(e) => setFormData({ ...formData, ticker: e.target.value.toUpperCase() })}
                        placeholder={strategyInputType === "research" ? "Optional - defaults to SPY" : "SPY, AAPL, BTC-USD"}
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-[#fafafa] mb-2">
                      Summary {strategyInputType === "indicators" && <span className="text-[#ef4444]">*</span>}
                    </label>
                    <Input
                      required={strategyInputType === "indicators"}
                      value={formData.summary}
                      onChange={(e) => setFormData({ ...formData, summary: e.target.value })}
                      placeholder="Brief description of your strategy"
                    />
                  </div>
                </div>

                {/* Pricing Section */}
                <div className="space-y-4">
                  <h3 className="text-sm font-medium text-[#a1a1aa] uppercase tracking-wide pb-2 border-b border-[rgba(255,255,255,0.06)]">
                    Pricing
                  </h3>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-[#fafafa] mb-2">
                        Access Type <span className="text-[#ef4444]">*</span>
                      </label>
                      <Select
                        value={formData.access}
                        onChange={(e) => setFormData({ ...formData, access: e.target.value as "free" | "paid" })}
                      >
                        <option value="free">Free</option>
                        <option value="paid">Paid</option>
                      </Select>
                    </div>

                    {formData.access === "paid" && (
                      <div>
                        <label className="block text-sm font-medium text-[#fafafa] mb-2">
                          Price (USD) <span className="text-[#ef4444]">*</span>
                        </label>
                        <Input
                          required={formData.access === "paid"}
                          type="number"
                          min="0"
                          step="0.01"
                          value={formData.price}
                          onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                          placeholder="10.00"
                        />
                      </div>
                    )}
                  </div>
                </div>

                {/* Strategy Input Type Selection */}
                <div className="space-y-4">
                  <h3 className="text-sm font-medium text-[#a1a1aa] uppercase tracking-wide pb-2 border-b border-[rgba(255,255,255,0.06)]">
                    Strategy Configuration
                  </h3>

                  <div className="grid grid-cols-2 gap-2 p-1 bg-[#0c0c0e] rounded-lg border border-[rgba(255,255,255,0.06)]">
                    <button
                      type="button"
                      onClick={() => setStrategyInputType("indicators")}
                      className={`h-10 px-4 rounded-md font-medium transition-all text-[13px] flex items-center justify-center gap-2 ${
                        strategyInputType === "indicators"
                          ? "bg-[#f59e0b] text-[#09090b] shadow-[0_0_12px_rgba(245,158,11,0.3)]"
                          : "text-[#a1a1aa] hover:text-[#fafafa] hover:bg-[rgba(255,255,255,0.05)]"
                      }`}
                    >
                      <BarChart3 className="w-4 h-4" />
                      Technical Indicators
                    </button>
                    <button
                      type="button"
                      onClick={() => setStrategyInputType("research")}
                      className={`h-10 px-4 rounded-md font-medium transition-all text-[13px] flex items-center justify-center gap-2 ${
                        strategyInputType === "research"
                          ? "bg-[#f59e0b] text-[#09090b] shadow-[0_0_12px_rgba(245,158,11,0.3)]"
                          : "text-[#a1a1aa] hover:text-[#fafafa] hover:bg-[rgba(255,255,255,0.05)]"
                      }`}
                    >
                      <FileText className="w-4 h-4" />
                      Research Paper
                    </button>
                  </div>
                </div>

                {/* Technical Indicators Section */}
                {strategyInputType === "indicators" && (
                  <div className="space-y-4">
                    <h3 className="text-sm font-medium text-[#a1a1aa] uppercase tracking-wide pb-2 border-b border-[rgba(255,255,255,0.06)]">
                      Technical Indicators <span className="text-[#71717a] font-normal normal-case">(Optional)</span>
                    </h3>

                    <div className="grid grid-cols-3 gap-3">
                      {ALLOWED_BLOCKS.map((block) => (
                        <div
                          key={block}
                          className={`flex items-center justify-between p-3 rounded-lg border transition-all cursor-pointer ${
                            selectedBlocks.includes(block)
                              ? "bg-[rgba(245,158,11,0.1)] border-[rgba(245,158,11,0.3)]"
                              : "bg-[#0c0c0e] border-[rgba(255,255,255,0.06)] hover:border-[rgba(255,255,255,0.15)]"
                          }`}
                          onClick={() => toggleBlock(block)}
                        >
                          <label className="text-[13px] font-medium text-[#fafafa] cursor-pointer flex-1">
                            {block}
                          </label>
                          <Checkbox
                            id={`block-${block}`}
                            checked={selectedBlocks.includes(block)}
                            onChange={() => toggleBlock(block)}
                          />
                        </div>
                      ))}
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-[#fafafa] mb-2">
                        Custom Indicator
                      </label>
                      <Input
                        value={formData.customBlock}
                        onChange={(e) => setFormData({ ...formData, customBlock: e.target.value })}
                        placeholder="Describe your custom indicator (e.g., Fibonacci Retracement)"
                      />
                    </div>
                  </div>
                )}

                {/* Research Paper Upload Section */}
                {strategyInputType === "research" && (
                  <div className="space-y-4">
                    <h3 className="text-sm font-medium text-[#a1a1aa] uppercase tracking-wide pb-2 border-b border-[rgba(255,255,255,0.06)]">
                      Upload Research Paper
                    </h3>

                    <div className="bg-[#0c0c0e] border border-dashed border-[rgba(255,255,255,0.15)] rounded-xl p-8">
                      <div className="text-center">
                        <div className="w-12 h-12 mx-auto mb-4 rounded-lg bg-[rgba(245,158,11,0.1)] border border-[rgba(245,158,11,0.2)] flex items-center justify-center">
                          <Upload className="h-5 w-5 text-[#f59e0b]" />
                        </div>
                        <h4 className="text-sm font-semibold text-[#fafafa] mb-1">AI-Powered Analysis</h4>
                        <p className="text-xs text-[#71717a] mb-5 max-w-sm mx-auto">
                          Upload your research paper and our AI will analyze it to generate trading rules.
                        </p>

                        <input
                          type="file"
                          id="research-upload"
                          accept=".pdf"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) setResearchFile(file);
                          }}
                          className="hidden"
                        />
                        <label
                          htmlFor="research-upload"
                          className="inline-flex items-center gap-2 h-9 px-4 rounded-lg text-[13px] font-medium bg-[#f59e0b] text-[#09090b] hover:bg-[#fbbf24] transition-colors cursor-pointer"
                        >
                          {researchFile ? "Change File" : "Upload PDF"}
                        </label>

                        {researchFile && (
                          <div className="mt-4 p-3 bg-[rgba(34,197,94,0.1)] border border-[rgba(34,197,94,0.2)] rounded-lg inline-block">
                            <p className="text-xs text-[#22c55e] font-medium">{researchFile.name}</p>
                            <p className="text-[10px] text-[#71717a] mt-0.5">{(researchFile.size / 1024 / 1024).toFixed(2)} MB</p>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {/* Additional Details Section */}
                <div className="space-y-4">
                  <h3 className="text-sm font-medium text-[#a1a1aa] uppercase tracking-wide pb-2 border-b border-[rgba(255,255,255,0.06)]">
                    Additional Details <span className="text-[#71717a] font-normal normal-case">(Optional)</span>
                  </h3>

                  <div>
                    <label className="block text-sm font-medium text-[#fafafa] mb-2">
                      Strategy Notes
                    </label>
                    <textarea
                      className="flex min-h-[120px] w-full rounded-lg border border-[rgba(255,255,255,0.1)] bg-[#111113] px-3 py-3 text-sm text-[#fafafa] placeholder:text-[#71717a] focus:outline-none focus:border-[rgba(245,158,11,0.5)] focus:ring-1 focus:ring-[rgba(245,158,11,0.2)] transition-all resize-none"
                      value={formData.notes}
                      onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                      placeholder="Explain how your strategy works, market conditions, risk management..."
                    />
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex gap-3 pt-4 border-t border-[rgba(255,255,255,0.06)]">
                  <Button type="submit" className="h-11 px-6 text-[13px]">
                    Publish Strategy
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => router.push("/marketplace")}
                    className="h-11 px-6 text-[13px]"
                  >
                    Cancel
                  </Button>
                </div>
              </form>
            </div>
          </div>

          {/* Right Column: Backtester & Chat */}
          <div className="lg:col-span-1 space-y-4">
            {/* Tabs */}
            <div className="bg-[#111113] border border-[rgba(255,255,255,0.08)] rounded-xl p-1">
              <div className="grid grid-cols-2 gap-1">
                <button
                  onClick={() => setActiveTab("backtest")}
                  className={`h-9 px-4 rounded-lg font-medium transition-all text-[13px] flex items-center justify-center gap-2 ${
                    activeTab === "backtest"
                      ? "bg-[#f59e0b] text-[#09090b]"
                      : "text-[#a1a1aa] hover:text-[#fafafa] hover:bg-[rgba(255,255,255,0.05)]"
                  }`}
                >
                  <BarChart3 className="h-4 w-4" />
                  Backtest
                </button>
                <button
                  onClick={() => setActiveTab("chat")}
                  className={`h-9 px-4 rounded-lg font-medium transition-all text-[13px] flex items-center justify-center gap-2 ${
                    activeTab === "chat"
                      ? "bg-[#f59e0b] text-[#09090b]"
                      : "text-[#a1a1aa] hover:text-[#fafafa] hover:bg-[rgba(255,255,255,0.05)]"
                  }`}
                >
                  <MessageCircle className="h-4 w-4" />
                  AI Consultant
                </button>
              </div>
            </div>

            {/* Backtester Panel */}
            {activeTab === "backtest" && (
              <div className="bg-[#111113] border border-[rgba(255,255,255,0.08)] rounded-xl p-5 h-[700px] flex flex-col">
                <div className="mb-5">
                  <div className="flex items-center gap-2 mb-1">
                    <BarChart3 className="h-4 w-4 text-[#f59e0b]" />
                    <h3 className="text-[15px] font-semibold text-[#fafafa]">Backtest</h3>
                  </div>
                  <p className="text-xs text-[#71717a]">Run backtest to see performance preview</p>
                </div>

                {!backtestResults && !isBacktesting && (
                  <div className="flex-1 flex flex-col items-center justify-center">
                    <div className="w-14 h-14 rounded-xl bg-[rgba(245,158,11,0.1)] border border-[rgba(245,158,11,0.2)] flex items-center justify-center mb-4">
                      <BarChart3 className="h-6 w-6 text-[#f59e0b]" />
                    </div>
                    <h4 className="text-sm font-semibold text-[#fafafa] mb-1">Ready to backtest</h4>
                    <p className="text-xs text-[#71717a] mb-5 text-center max-w-[200px]">
                      Run a backtest to evaluate historical performance
                    </p>
                    <Button onClick={handleBacktest} className="h-10 px-6 text-[13px]">
                      Run Backtest
                    </Button>
                  </div>
                )}

                {isBacktesting && (
                  <div className="flex-1 flex flex-col items-center justify-center">
                    <div className="relative mb-4">
                      <div className="w-14 h-14 rounded-full border-2 border-[rgba(245,158,11,0.2)] border-t-[#f59e0b] animate-spin"></div>
                      <div className="absolute inset-0 flex items-center justify-center">
                        <Activity className="h-5 w-5 text-[#f59e0b]" />
                      </div>
                    </div>
                    <h4 className="text-sm font-semibold text-[#fafafa] mb-1">Running backtest...</h4>
                    <p className="text-xs text-[#71717a]">Analyzing strategy performance</p>
                  </div>
                )}

                {backtestResults && !isBacktesting && (
                  <>
                    <div className="flex-1 bg-[#0c0c0e] rounded-lg border border-[rgba(255,255,255,0.04)] p-3 mb-4">
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={backtestResults.data}>
                          <XAxis
                            dataKey="date"
                            stroke="#71717a"
                            tick={{ fontSize: 10 }}
                            interval="preserveStartEnd"
                          />
                          <YAxis
                            stroke="#71717a"
                            tick={{ fontSize: 10 }}
                            domain={['auto', 'auto']}
                          />
                          <Tooltip
                            contentStyle={{
                              backgroundColor: '#18181b',
                              border: '1px solid rgba(255,255,255,0.1)',
                              borderRadius: '8px',
                              fontSize: '12px'
                            }}
                          />
                          <Line
                            type="monotone"
                            dataKey="value"
                            stroke="#f59e0b"
                            strokeWidth={2}
                            dot={false}
                          />
                        </LineChart>
                      </ResponsiveContainer>
                    </div>

                    {/* Stats */}
                    <div className="grid grid-cols-3 gap-3 mb-3">
                      <div className="bg-[#0c0c0e] rounded-lg p-3 border border-[rgba(255,255,255,0.04)]">
                        <div className="text-[10px] text-[#71717a] uppercase tracking-wide mb-0.5">Return</div>
                        <div className="text-lg font-mono font-semibold text-[#22c55e]">+{backtestResults.stats.return.toFixed(1)}%</div>
                      </div>
                      <div className="bg-[#0c0c0e] rounded-lg p-3 border border-[rgba(255,255,255,0.04)]">
                        <div className="text-[10px] text-[#71717a] uppercase tracking-wide mb-0.5">Sharpe</div>
                        <div className="text-lg font-mono font-semibold text-[#f59e0b]">{backtestResults.stats.sharpe.toFixed(2)}</div>
                      </div>
                      <div className="bg-[#0c0c0e] rounded-lg p-3 border border-[rgba(255,255,255,0.04)]">
                        <div className="text-[10px] text-[#71717a] uppercase tracking-wide mb-0.5">Max DD</div>
                        <div className="text-lg font-mono font-semibold text-[#ef4444]">{backtestResults.stats.maxDD.toFixed(1)}%</div>
                      </div>
                    </div>

                    <button
                      onClick={handleBacktest}
                      className="w-full h-9 rounded-lg text-[13px] font-medium border border-[rgba(245,158,11,0.3)] text-[#f59e0b] hover:bg-[rgba(245,158,11,0.1)] transition-all"
                    >
                      Run Again
                    </button>
                  </>
                )}
              </div>
            )}

            {/* Chat Panel */}
            {activeTab === "chat" && (
              <div className="bg-[#111113] border border-[rgba(255,255,255,0.08)] rounded-xl p-5 h-[700px] flex flex-col">
                <div className="mb-5">
                  <div className="flex items-center gap-2 mb-1">
                    <MessageCircle className="h-4 w-4 text-[#f59e0b]" />
                    <h3 className="text-[15px] font-semibold text-[#fafafa]">AI Consultant</h3>
                  </div>
                  <p className="text-xs text-[#71717a]">Get expert advice on your strategy</p>
                </div>

                {/* Messages */}
                <div className="flex-1 overflow-y-auto space-y-3 mb-4">
                  {chatMessages.length === 0 ? (
                    <div className="text-center py-10">
                      <div className="w-12 h-12 mx-auto mb-3 rounded-lg bg-[rgba(245,158,11,0.1)] border border-[rgba(245,158,11,0.2)] flex items-center justify-center">
                        <Zap className="h-5 w-5 text-[#f59e0b]" />
                      </div>
                      <p className="text-[#71717a] text-xs">Ask me anything about your strategy!</p>
                    </div>
                  ) : (
                    chatMessages.map((msg, idx) => (
                      <div
                        key={idx}
                        className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
                      >
                        <div
                          className={`max-w-[85%] p-3 rounded-xl text-[13px] ${
                            msg.role === "user"
                              ? "bg-[#f59e0b] text-[#09090b]"
                              : "bg-[#0c0c0e] border border-[rgba(255,255,255,0.06)] text-[#fafafa]"
                          }`}
                        >
                          <p className="leading-relaxed">{msg.content}</p>
                        </div>
                      </div>
                    ))
                  )}
                </div>

                {/* Input */}
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && handleChatSend()}
                    placeholder="Ask about risk management, indicators..."
                    className="flex-1 h-10 px-3 bg-[#0c0c0e] border border-[rgba(255,255,255,0.08)] rounded-lg text-[#fafafa] placeholder:text-[#71717a] focus:outline-none focus:border-[rgba(245,158,11,0.5)] transition-all text-[13px]"
                  />
                  <button
                    onClick={handleChatSend}
                    className="w-10 h-10 rounded-lg bg-[#f59e0b] hover:bg-[#fbbf24] flex items-center justify-center transition-colors"
                  >
                    <Send className="h-4 w-4 text-[#09090b]" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
