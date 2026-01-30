"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useStore } from "@/store/useStore";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { StrategyBlock } from "@/types/strategy";
import { Key, TrendingUp, Activity, MessageCircle, Send, BarChart3, Sparkles } from "lucide-react";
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

    // Validate that backtest has been run
    if (!backtestResults) {
      setValidationError("Please run a backtest before publishing your strategy");
      return;
    }

    // Save public key
    setPublisherPublicKey(publicKey);

    // Use real backtest results instead of mock data
    const curve: [string, number][] = backtestResults.data.map((point: any) => [
      point.date,
      point.value
    ]);

    const stats = {
      cagr: backtestResults.stats.return, // Use total return as CAGR approximation
      dd: Math.abs(backtestResults.stats.maxDD),
      sharpe: backtestResults.stats.sharpe,
    };

    const priceValue = formData.access === "paid" ? Number(formData.price) : undefined;

    console.log("📝 Creating strategy with price input:", formData.price);
    console.log("💰 Converted price:", priceValue);
    console.log("📊 Using real backtest stats:", stats);

    const strategy = {
      id: `str_${Date.now()}`,
      name: formData.name,
      author: formData.author || "Anonymous",
      ticker: formData.ticker || "SPY",
      owner: publicKey, // Wallet address to receive payments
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

    console.log("✅ Final strategy object:", strategy);
    console.log("✅ Final price in strategy:", strategy.price);

    addStrategy(strategy);

    // If paid strategy, register payment endpoint with backend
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

        if (response.ok) {
          console.log("✅ Payment endpoint registered for strategy");
        } else {
          console.warn("⚠️ Failed to register payment endpoint");
        }
      } catch (error) {
        console.error("❌ Error registering payment endpoint:", error);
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

    // Validate based on mode
    if (strategyInputType === "research") {
      // Research paper mode - only require PDF
      if (!researchFile) {
        setValidationError("Please upload a research paper PDF");
        return;
      }
      // Use defaults if not provided
      const ticker = formData.ticker.trim() || "SPY";
      const name = formData.name.trim() || researchFile.name.replace(".pdf", "");
      const author = formData.author.trim() || "Anonymous";

      // Update form data with defaults BEFORE validation
      if (!formData.ticker || !formData.name || !formData.author) {
        setFormData(prev => ({
          ...prev,
          ticker: ticker,
          name: name,
          author: author
        }));
      }
    } else {
      // Indicators mode - require name and ticker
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
        // Research paper mode - upload PDF and analyze
        console.log("📄 Analyzing research paper:", researchFile?.name);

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
        // Technical indicators mode
        console.log("🤖 Starting AI-powered backtest with SpoonOS:", {
          name: formData.name,
          ticker: formData.ticker,
          summary: formData.summary,
          indicators: selectedBlocks,
          custom_block: formData.customBlock,
          notes: formData.notes,
        });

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
      console.log("✅ AI Backtest complete:", data);
      console.log("🎯 SpoonOS generated rules:", data.strategy_config);

      // Format data for chart - sample every 5th point to reduce X-axis clutter
      const allPoints = data.results.equity_curve.map((point: any) => ({
        date: point.date, // Keep full date string for proper display
        value: point.value,
      }));

      // Sample points to show cleaner X-axis (every 10th point)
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
        aiConfig: data.strategy_config  // Store AI-generated config
      });

    } catch (error) {
      console.error("❌ AI Backtest failed:", error);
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
      // Send to AI with current form context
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
        content: `❌ Error: ${error instanceof Error ? error.message : "Failed to connect to AI. Make sure backend is running on port 8000."}`
      };
      setChatMessages((prev) => [...prev, errorResponse]);
    }
  };

  return (
    <div className="min-h-screen bg-black relative overflow-hidden">
      {/* Purple Gradient Bottom Left */}
      <div className="fixed bottom-0 left-0 w-[800px] h-[800px] bg-gradient-to-tr from-purple-600/30 via-blue-600/20 to-transparent blur-3xl pointer-events-none" />

      {/* Blue Gradient Top Right */}
      <div className="fixed top-0 right-0 w-[600px] h-[600px] bg-gradient-to-bl from-blue-600/20 via-purple-600/15 to-transparent blur-3xl pointer-events-none" />

      <div className="relative z-10 max-w-[1800px] mx-auto px-8 py-12">
        <div className="mb-12">
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-purple-500/10 border border-purple-500/20 rounded-full mb-6">
            <Sparkles className="h-4 w-4 text-purple-400" />
            <span className="text-sm font-semibold text-purple-400">AI-Powered Strategy Builder</span>
          </div>

          <h1 className="text-6xl font-bold text-white mb-6 leading-tight tracking-tight">
            Build your
            <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-blue-400">
              trading strategy
            </span>
          </h1>

          <p className="text-xl text-slate-400 leading-relaxed max-w-2xl">
            Create and monetize your strategies with real-time backtesting and AI assistance.
          </p>
        </div>

        {/* Validation Error Banner */}
        {validationError && (
          <div className="mb-6 p-4 bg-red-500/10 border border-red-500/30 rounded-xl">
            <div className="flex items-start gap-3">
              <div className="w-5 h-5 rounded-full bg-red-500/20 flex items-center justify-center flex-shrink-0 mt-0.5">
                <span className="text-red-400 text-xs font-bold">!</span>
              </div>
              <div className="flex-1">
                <p className="text-sm font-medium text-red-400 mb-1">Validation Error</p>
                <p className="text-sm text-red-300">{validationError}</p>
              </div>
              <button
                onClick={() => setValidationError(null)}
                className="text-red-400 hover:text-red-300 transition-colors"
              >
                <span className="text-lg leading-none">×</span>
              </button>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left Column: Form */}
          <div className="lg:col-span-2 space-y-6">
            {/* Payment Key Card */}
            <div className="mb-8 bg-white/5 backdrop-blur-xl border border-white/10 rounded-3xl p-8">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-purple-600/20 to-blue-600/20 border border-purple-500/30 flex items-center justify-center">
                  <Key className="h-6 w-6 text-purple-400" />
                </div>
                <div>
                  <h3 className="text-xl font-bold text-white">Payment Wallet Address</h3>
                  <p className="text-sm text-slate-400">
                    Receive USDC payments on Base when your strategies are purchased
                  </p>
                </div>
              </div>
              <Input
                required
                value={publicKey}
                onChange={(e) => setPublicKey(e.target.value)}
                placeholder="Enter your Base/ETH wallet address (0x...)"
                className="font-mono text-base bg-black/30 border-white/10 text-white placeholder:text-slate-500 focus:border-purple-500/50 h-14 px-6"
              />
            </div>

            {/* Strategy Form Card */}
            <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-3xl p-8">
              <h2 className="text-3xl font-bold text-white mb-8">Strategy Details</h2>

              <form onSubmit={handleSubmit} className="space-y-8">
                {/* Basic Info Section */}
                <div className="space-y-6">
                  <h3 className="text-xl font-bold text-white border-b border-white/10 pb-4 mb-6">
                    Basic Information
                  </h3>

                  <div>
                    <label className="block text-base font-semibold text-white mb-3">
                      Strategy Name {strategyInputType === "indicators" && <span className="text-red-400">*</span>}
                      {strategyInputType === "research" && <span className="text-slate-500 text-sm ml-2">(auto-filled from PDF)</span>}
                    </label>
                    <Input
                      required={strategyInputType === "indicators"}
                      value={formData.name}
                      onChange={(e) =>
                        setFormData({ ...formData, name: e.target.value })
                      }
                      placeholder={strategyInputType === "research" ? "Optional - will use PDF filename" : "e.g., MACD Crossover Pro"}
                      className="bg-black/30 border-white/10 text-white placeholder:text-slate-500 focus:border-purple-500/50 h-14 px-6 text-base"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-6">
                    <div>
                      <label className="block text-base font-semibold text-white mb-3">
                        Author Name {strategyInputType === "indicators" && <span className="text-red-400">*</span>}
                      </label>
                      <Input
                        required={strategyInputType === "indicators"}
                        value={formData.author}
                        onChange={(e) =>
                          setFormData({ ...formData, author: e.target.value })
                        }
                        placeholder={strategyInputType === "research" ? "Optional - defaults to Anonymous" : "Your name or pseudonym"}
                        className="bg-black/30 border-white/10 text-white placeholder:text-slate-500 focus:border-purple-500/50 h-14 px-6 text-base"
                      />
                    </div>

                    <div>
                      <label className="block text-base font-semibold text-white mb-3">
                        Backtest Ticker {strategyInputType === "indicators" && <span className="text-red-400">*</span>}
                      </label>
                      <Input
                        required={strategyInputType === "indicators"}
                        value={formData.ticker}
                        onChange={(e) =>
                          setFormData({ ...formData, ticker: e.target.value.toUpperCase() })
                        }
                        placeholder={strategyInputType === "research" ? "Optional - defaults to SPY" : "SPY, AAPL, BTC-USD"}
                        className="bg-black/30 border-white/10 text-white placeholder:text-slate-500 focus:border-purple-500/50 h-14 px-6 text-base font-mono"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-base font-semibold text-white mb-3">
                      Summary {strategyInputType === "indicators" && <span className="text-red-400">*</span>}
                    </label>
                    <Input
                      required={strategyInputType === "indicators"}
                      value={formData.summary}
                      onChange={(e) =>
                        setFormData({ ...formData, summary: e.target.value })
                      }
                      placeholder="Brief description of your strategy"
                      className="bg-black/30 border-white/10 text-white placeholder:text-slate-500 focus:border-purple-500/50 h-14 px-6 text-base"
                    />
                  </div>
                </div>

                {/* Pricing Section */}
                <div className="space-y-6">
                  <h3 className="text-xl font-bold text-white border-b border-white/10 pb-4 mb-6">
                    Pricing
                  </h3>

                  <div className="grid grid-cols-2 gap-6">
                    <div>
                      <label className="block text-base font-semibold text-white mb-3">
                        Access Type <span className="text-red-400">*</span>
                      </label>
                      <Select
                        value={formData.access}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            access: e.target.value as "free" | "paid",
                          })
                        }
                        className="bg-black/30 border-white/10 text-white focus:border-purple-500/50 h-14 px-6 text-base"
                      >
                        <option value="free">Free</option>
                        <option value="paid">Paid</option>
                      </Select>
                    </div>

                    {formData.access === "paid" && (
                      <div>
                        <label className="block text-base font-semibold text-white mb-3">
                          Price (USD) <span className="text-red-400">*</span>
                        </label>
                        <Input
                          required={formData.access === "paid"}
                          type="number"
                          min="0"
                          step="0.01"
                          value={formData.price}
                          onChange={(e) =>
                            setFormData({ ...formData, price: e.target.value })
                          }
                          placeholder="10.00"
                          className="bg-black/30 border-white/10 text-white placeholder:text-slate-500 focus:border-purple-500/50 h-14 px-6 text-base"
                        />
                      </div>
                    )}
                  </div>
                </div>

                {/* Strategy Input Type Selection */}
                <div className="space-y-6">
                  <h3 className="text-xl font-bold text-white border-b border-white/10 pb-4 mb-6">
                    Strategy Configuration
                  </h3>

                  {/* Tabs for Input Type */}
                  <div className="grid grid-cols-2 gap-4 p-1 bg-black/30 rounded-xl border border-white/10">
                    <button
                      type="button"
                      onClick={() => setStrategyInputType("indicators")}
                      className={`h-12 px-4 rounded-lg font-semibold transition-all text-sm ${
                        strategyInputType === "indicators"
                          ? "bg-gradient-to-r from-purple-600 to-blue-600 text-white"
                          : "bg-transparent text-slate-400 hover:text-white"
                      }`}
                    >
                      📊 Technical Indicators
                    </button>
                    <button
                      type="button"
                      onClick={() => setStrategyInputType("research")}
                      className={`h-12 px-4 rounded-lg font-semibold transition-all text-sm ${
                        strategyInputType === "research"
                          ? "bg-gradient-to-r from-purple-600 to-blue-600 text-white"
                          : "bg-transparent text-slate-400 hover:text-white"
                      }`}
                    >
                      📄 Research Paper
                    </button>
                  </div>
                </div>

                {/* Technical Indicators Section - ONLY SHOW IN INDICATORS MODE */}
                {strategyInputType === "indicators" && (
                  <div className="space-y-6">
                    <h3 className="text-xl font-bold text-white border-b border-white/10 pb-4 mb-6">
                      Technical Indicators
                      <span className="ml-2 text-base font-normal text-slate-400">(Optional)</span>
                    </h3>

                  <div className="grid grid-cols-3 gap-4">
                    {ALLOWED_BLOCKS.map((block) => (
                      <div
                        key={block}
                        className={`flex items-center justify-between p-4 rounded-xl border transition-all cursor-pointer ${
                          selectedBlocks.includes(block)
                            ? "bg-purple-500/10 border-purple-500/30"
                            : "bg-black/20 border-white/10 hover:border-white/20 hover:bg-white/5"
                        }`}
                        onClick={() => toggleBlock(block)}
                      >
                        <label
                          htmlFor={`block-${block}`}
                          className="text-sm font-semibold text-white cursor-pointer flex-1"
                        >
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
                    <label className="block text-base font-semibold text-white mb-3">
                      Custom Indicator
                    </label>
                    <Input
                      value={formData.customBlock}
                      onChange={(e) =>
                        setFormData({ ...formData, customBlock: e.target.value })
                      }
                      placeholder="Describe your custom indicator (e.g., Fibonacci Retracement, Ichimoku Cloud)"
                      className="bg-black/30 border-white/10 text-white placeholder:text-slate-500 focus:border-purple-500/50 h-14 px-6 text-base"
                    />
                  </div>
                  </div>
                )}

                {/* Research Paper Upload Section */}
                {strategyInputType === "research" && (
                  <div className="space-y-6">
                    <h3 className="text-xl font-bold text-white border-b border-white/10 pb-4 mb-6">
                      Upload Research Paper
                    </h3>

                    <div className="bg-gradient-to-br from-purple-500/10 to-blue-500/10 border-2 border-dashed border-purple-500/30 rounded-2xl p-8">
                      <div className="text-center">
                        <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-gradient-to-br from-purple-600/20 to-blue-600/20 border border-purple-500/30 flex items-center justify-center">
                          <Sparkles className="h-8 w-8 text-purple-400" />
                        </div>
                        <h4 className="text-lg font-bold text-white mb-2">AI-Powered Strategy Analysis</h4>
                        <p className="text-sm text-slate-400 mb-6 max-w-md mx-auto">
                          Upload your research paper (PDF) and our AI will analyze it to automatically generate trading rules and backtest configuration.
                        </p>

                        <input
                          type="file"
                          id="research-upload"
                          accept=".pdf"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                              setResearchFile(file);
                            }
                          }}
                          className="hidden"
                        />
                        <label
                          htmlFor="research-upload"
                          className="inline-flex items-center gap-2 h-12 px-6 rounded-xl font-semibold bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-500 hover:to-blue-500 text-white shadow-lg shadow-purple-500/25 transition-all cursor-pointer"
                        >
                          {researchFile ? "Change File" : "Upload PDF"}
                        </label>

                        {researchFile && (
                          <div className="mt-4 p-4 bg-black/30 rounded-xl border border-white/10">
                            <p className="text-sm text-white font-medium">
                              ✅ {researchFile.name}
                            </p>
                            <p className="text-xs text-slate-400 mt-1">
                              {(researchFile.size / 1024 / 1024).toFixed(2)} MB
                            </p>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="bg-blue-500/10 border border-blue-500/20 rounded-xl p-4">
                      <p className="text-sm text-blue-300">
                        <strong>💡 How it works:</strong> Our AI will read your research paper, extract the trading strategy, identify entry/exit conditions, risk parameters, and automatically configure the backtest.
                      </p>
                    </div>
                  </div>
                )}

                {/* Additional Details Section */}
                <div className="space-y-6">
                  <h3 className="text-xl font-bold text-white border-b border-white/10 pb-4 mb-6">
                    Additional Details
                    <span className="ml-2 text-base font-normal text-slate-400">(Optional)</span>
                  </h3>

                  <div>
                    <label className="block text-base font-semibold text-white mb-3">
                      Strategy Notes
                    </label>
                    <textarea
                      className="flex min-h-[150px] w-full rounded-xl border border-white/10 bg-black/30 px-6 py-4 text-base text-white placeholder:text-slate-500 focus:outline-none focus:border-purple-500/50 transition-all resize-none leading-relaxed"
                      value={formData.notes}
                      onChange={(e) =>
                        setFormData({ ...formData, notes: e.target.value })
                      }
                      placeholder="Explain how your strategy works, market conditions, risk management approach, etc."
                    />
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex gap-4 pt-8 border-t border-white/10">
                  <Button
                    type="submit"
                    className="h-14 px-10 text-lg font-semibold bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-500 hover:to-blue-500 shadow-lg shadow-purple-500/25 rounded-xl"
                  >
                    Publish Strategy
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => router.push("/marketplace")}
                    className="h-14 px-8 text-lg font-semibold border-white/10 hover:border-white/20 hover:bg-white/5 text-white transition-all duration-200 rounded-xl bg-transparent"
                  >
                    Cancel
                  </Button>
                </div>
              </form>
            </div>

          </div>

          {/* Right Column: Backtester & Chat */}
          <div className="lg:col-span-1 space-y-6">
            {/* Tabs */}
            <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-3xl p-2">
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => setActiveTab("backtest")}
                  className={`h-12 px-4 rounded-xl font-semibold transition-all text-sm ${
                    activeTab === "backtest"
                      ? "bg-gradient-to-r from-purple-600 to-blue-600 text-white"
                      : "bg-transparent text-slate-400 hover:text-white hover:bg-white/5"
                  }`}
                >
                  <BarChart3 className="h-4 w-4 inline mr-2" />
                  Backtest
                </button>
                <button
                  onClick={() => setActiveTab("chat")}
                  className={`h-12 px-4 rounded-xl font-semibold transition-all text-sm ${
                    activeTab === "chat"
                      ? "bg-gradient-to-r from-purple-600 to-blue-600 text-white"
                      : "bg-transparent text-slate-400 hover:text-white hover:bg-white/5"
                  }`}
                >
                  <MessageCircle className="h-4 w-4 inline mr-2" />
                  AI Consultant
                </button>
              </div>
            </div>

            {/* Backtester Panel */}
            {activeTab === "backtest" && (
              <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-3xl p-6 h-[800px] flex flex-col">
                <div className="mb-6">
                  <div className="flex items-center gap-2 mb-2">
                    <BarChart3 className="h-5 w-5 text-purple-400" />
                    <h3 className="text-xl font-bold text-white">Backtest</h3>
                  </div>
                  <p className="text-sm text-slate-400">
                    Run backtest to see performance preview
                  </p>
                </div>

                {!backtestResults && !isBacktesting && (
                  <div className="flex-1 flex flex-col items-center justify-center">
                    <div className="w-20 h-20 rounded-full bg-gradient-to-br from-purple-600/20 to-blue-600/20 border border-purple-500/30 flex items-center justify-center mb-6">
                      <BarChart3 className="h-10 w-10 text-purple-400" />
                    </div>
                    <h4 className="text-lg font-semibold text-white mb-2">Ready to backtest</h4>
                    <p className="text-sm text-slate-400 mb-6 text-center max-w-xs">
                      Run a backtest to evaluate your strategy's historical performance
                    </p>
                    <button
                      onClick={handleBacktest}
                      className="h-12 px-8 rounded-xl font-semibold bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-500 hover:to-blue-500 text-white shadow-lg shadow-purple-500/25 transition-all"
                    >
                      Run Backtest
                    </button>
                  </div>
                )}

                {isBacktesting && (
                  <div className="flex-1 flex flex-col items-center justify-center">
                    <div className="relative mb-6">
                      <div className="w-20 h-20 rounded-full border-4 border-purple-500/20 border-t-purple-500 animate-spin"></div>
                      <div className="absolute inset-0 flex items-center justify-center">
                        <Activity className="h-8 w-8 text-purple-400 animate-pulse" />
                      </div>
                    </div>
                    <h4 className="text-lg font-semibold text-white mb-2">Running backtest...</h4>
                    <p className="text-sm text-slate-400">Analyzing strategy performance</p>
                  </div>
                )}

                {backtestResults && !isBacktesting && (
                  <>
                    <div className="flex-1 bg-black/20 rounded-2xl border border-white/5 p-4 mb-6">
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={backtestResults.data}>
                          <XAxis
                            dataKey="date"
                            stroke="#64748b"
                            tick={{ fontSize: 11 }}
                            interval="preserveStartEnd"
                          />
                          <YAxis
                            stroke="#64748b"
                            tick={{ fontSize: 11 }}
                            domain={['auto', 'auto']}
                          />
                          <Tooltip
                            contentStyle={{
                              backgroundColor: '#1e293b',
                              border: '1px solid rgba(255,255,255,0.1)',
                              borderRadius: '12px'
                            }}
                          />
                          <Line
                            type="monotone"
                            dataKey="value"
                            stroke="url(#gradient)"
                            strokeWidth={3}
                            dot={false}
                          />
                          <defs>
                            <linearGradient id="gradient" x1="0" y1="0" x2="1" y2="0">
                              <stop offset="0%" stopColor="#a855f7" />
                              <stop offset="100%" stopColor="#3b82f6" />
                            </linearGradient>
                          </defs>
                        </LineChart>
                      </ResponsiveContainer>
                    </div>

                    {/* Stats */}
                    <div className="grid grid-cols-3 gap-4 mb-4">
                      <div className="bg-black/20 rounded-xl p-4 border border-white/5">
                        <div className="text-xs text-slate-500 mb-1">Return</div>
                        <div className="text-xl font-bold text-emerald-400">+{backtestResults.stats.return.toFixed(1)}%</div>
                      </div>
                      <div className="bg-black/20 rounded-xl p-4 border border-white/5">
                        <div className="text-xs text-slate-500 mb-1">Sharpe</div>
                        <div className="text-xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-blue-400">{backtestResults.stats.sharpe.toFixed(2)}</div>
                      </div>
                      <div className="bg-black/20 rounded-xl p-4 border border-white/5">
                        <div className="text-xs text-slate-500 mb-1">Max DD</div>
                        <div className="text-xl font-bold text-red-400">{backtestResults.stats.maxDD.toFixed(1)}%</div>
                      </div>
                    </div>

                    <button
                      onClick={handleBacktest}
                      className="w-full h-10 rounded-xl font-medium border border-purple-500/30 text-purple-400 hover:bg-purple-500/10 transition-all text-sm"
                    >
                      Run Again
                    </button>
                  </>
                )}
              </div>
            )}

            {/* Chat Panel */}
            {activeTab === "chat" && (
              <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-3xl p-6 h-[800px] flex flex-col">
                <div className="mb-6">
                  <div className="flex items-center gap-2 mb-2">
                    <MessageCircle className="h-5 w-5 text-purple-400" />
                    <h3 className="text-xl font-bold text-white">AI Strategy Consultant</h3>
                  </div>
                  <p className="text-sm text-slate-400">
                    Get expert advice on your strategy
                  </p>
                </div>

                {/* Messages */}
                <div className="flex-1 overflow-y-auto space-y-4 mb-4">
                  {chatMessages.length === 0 ? (
                    <div className="text-center py-12">
                      <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-gradient-to-br from-purple-600/20 to-blue-600/20 border border-purple-500/30 flex items-center justify-center">
                        <Sparkles className="h-8 w-8 text-purple-400" />
                      </div>
                      <p className="text-slate-400 text-sm">
                        Ask me anything about your strategy!
                      </p>
                    </div>
                  ) : (
                    chatMessages.map((msg, idx) => (
                      <div
                        key={idx}
                        className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
                      >
                        <div
                          className={`max-w-[85%] p-4 rounded-2xl ${
                            msg.role === "user"
                              ? "bg-gradient-to-r from-purple-600 to-blue-600 text-white"
                              : "bg-black/30 border border-white/10 text-white"
                          }`}
                        >
                          <p className="text-sm leading-relaxed">{msg.content}</p>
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
                    className="flex-1 h-12 px-4 bg-black/30 border border-white/10 rounded-xl text-white placeholder:text-slate-500 focus:outline-none focus:border-purple-500/50 transition-all text-sm"
                  />
                  <button
                    onClick={handleChatSend}
                    className="w-12 h-12 rounded-xl bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-500 hover:to-blue-500 flex items-center justify-center transition-all"
                  >
                    <Send className="h-5 w-5 text-white" />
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

