"use client";

import { useState, useEffect } from "react";
import {
  ComposedChart,
  Line,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  getStockData,
  calculateIndicators,
  type OHLCVData,
  type StockData,
} from "@/lib/api";

interface AdvancedChartProps {
  ticker?: string;
  equityCurve?: Array<{ date: string; value: number }>;
  showControls?: boolean;
  fixedIndicators?: string[];
}

type TimeFrame = "1mo" | "3mo" | "6mo" | "1y" | "2y" | "5y";

interface ChartData {
  date: string;
  value?: number;
  open?: number;
  high?: number;
  low?: number;
  close?: number;
  volume?: number;
  rsi?: number;
  ema_20?: number;
  ema_50?: number;
  sma_20?: number;
  sma_50?: number;
  bb_upper?: number;
  bb_middle?: number;
  bb_lower?: number;
  macd?: number;
  macd_signal?: number;
}

export function AdvancedChart({
  ticker,
  equityCurve,
  showControls = true,
  fixedIndicators,
}: AdvancedChartProps) {
  const [timeFrame, setTimeFrame] = useState<TimeFrame>("1y");
  const [loading, setLoading] = useState(false);
  const [chartData, setChartData] = useState<ChartData[]>([]);
  const [stockInfo, setStockInfo] = useState<StockData["info"] | null>(null);
  const [indicators, setIndicators] = useState<string[]>(fixedIndicators || []);
  const [showVolume, setShowVolume] = useState(true);
  const hasFixedIndicators = fixedIndicators !== undefined;

  useEffect(() => {
    if (fixedIndicators) {
      setIndicators(fixedIndicators);
    }
  }, [fixedIndicators]);

  useEffect(() => {
    if (ticker) {
      loadStockData();
    } else if (equityCurve) {
      setChartData(
        equityCurve.map((point) => ({
          date: new Date(point.date).toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
          }),
          value: point.value,
        }))
      );
    }
  }, [ticker, timeFrame, equityCurve]);

  const loadStockData = async () => {
    if (!ticker) return;

    setLoading(true);
    try {
      const data = await getStockData(ticker, timeFrame, "1d");
      setStockInfo(data.info);

      // Transform OHLCV data
      const transformed: ChartData[] = data.data.map((d) => ({
        date: new Date(d.date).toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
        }),
        open: d.open,
        high: d.high,
        low: d.low,
        close: d.close,
        value: d.close,
        volume: d.volume,
      }));

      // Load indicators if selected
      if (indicators.length > 0) {
        const indicatorData = await calculateIndicators(data.data, indicators);
        transformed.forEach((point, idx) => {
          if (indicatorData.rsi) point.rsi = indicatorData.rsi[idx];
          if (indicatorData.ema_20) point.ema_20 = indicatorData.ema_20[idx];
          if (indicatorData.ema_50) point.ema_50 = indicatorData.ema_50[idx];
          if (indicatorData.sma_20) point.sma_20 = indicatorData.sma_20[idx];
          if (indicatorData.sma_50) point.sma_50 = indicatorData.sma_50[idx];
          if (indicatorData.bb_upper) point.bb_upper = indicatorData.bb_upper[idx];
          if (indicatorData.bb_middle)
            point.bb_middle = indicatorData.bb_middle[idx];
          if (indicatorData.bb_lower) point.bb_lower = indicatorData.bb_lower[idx];
          if (indicatorData.macd) point.macd = indicatorData.macd[idx];
          if (indicatorData.macd_signal)
            point.macd_signal = indicatorData.macd_signal[idx];
        });
      }

      setChartData(transformed);
    } catch (error) {
      console.error("Error loading stock data:", error);
    } finally {
      setLoading(false);
    }
  };

  const toggleIndicator = (indicator: string) => {
    setIndicators((prev) =>
      prev.includes(indicator)
        ? prev.filter((i) => i !== indicator)
        : [...prev, indicator]
    );
  };

  useEffect(() => {
    if (ticker && indicators.length > 0) {
      loadStockData();
    }
  }, [indicators]);


  const CustomTooltip = ({ active, payload }: any) => {
    if (!active || !payload || !payload.length) return null;

    const data = payload[0].payload;

    return (
      <div className="bg-slate-900 border border-slate-700 rounded-lg p-3 shadow-lg">
        <p className="text-xs text-slate-400 mb-2">{data.date}</p>
        {data.open && (
          <div className="space-y-1">
            <div className="flex justify-between gap-4 text-xs">
              <span className="text-slate-400">Open:</span>
              <span className="text-white font-medium">${data.open.toFixed(2)}</span>
            </div>
            <div className="flex justify-between gap-4 text-xs">
              <span className="text-slate-400">High:</span>
              <span className="text-green-400 font-medium">${data.high.toFixed(2)}</span>
            </div>
            <div className="flex justify-between gap-4 text-xs">
              <span className="text-slate-400">Low:</span>
              <span className="text-red-400 font-medium">${data.low.toFixed(2)}</span>
            </div>
            <div className="flex justify-between gap-4 text-xs">
              <span className="text-slate-400">Close:</span>
              <span className="text-white font-medium">${data.close.toFixed(2)}</span>
            </div>
            {data.volume && (
              <div className="flex justify-between gap-4 text-xs">
                <span className="text-slate-400">Volume:</span>
                <span className="text-slate-300 font-medium">
                  {(data.volume / 1000000).toFixed(2)}M
                </span>
              </div>
            )}
          </div>
        )}
        {data.value && !data.open && (
          <div className="flex justify-between gap-4 text-xs">
            <span className="text-slate-400">Value:</span>
            <span className="text-white font-medium">${data.value.toFixed(2)}</span>
          </div>
        )}
        {data.rsi && (
          <div className="flex justify-between gap-4 text-xs mt-2 pt-2 border-t border-slate-700">
            <span className="text-purple-400">RSI:</span>
            <span className="text-purple-300 font-medium">{data.rsi.toFixed(2)}</span>
          </div>
        )}
        {data.ema_20 && (
          <div className="flex justify-between gap-4 text-xs">
            <span className="text-blue-400">EMA 20:</span>
            <span className="text-blue-300 font-medium">${data.ema_20.toFixed(2)}</span>
          </div>
        )}
        {data.macd && (
          <div className="flex justify-between gap-4 text-xs">
            <span className="text-orange-400">MACD:</span>
            <span className="text-orange-300 font-medium">{data.macd.toFixed(2)}</span>
          </div>
        )}
      </div>
    );
  };

  const renderChart = () => {
    if (loading) {
      return (
        <div className="h-[400px] flex items-center justify-center">
          <p className="text-slate-400">Loading chart data...</p>
        </div>
      );
    }

    if (chartData.length === 0) {
      return (
        <div className="h-[400px] flex items-center justify-center">
          <p className="text-slate-400">No data available</p>
        </div>
      );
    }

    return (
      <ResponsiveContainer width="100%" height={400}>
        <ComposedChart data={chartData}>
          <defs>
            <linearGradient id="colorGradient" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#a855f7" />
              <stop offset="100%" stopColor="#3b82f6" />
            </linearGradient>
            <linearGradient id="areaGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#a855f7" stopOpacity={0.3} />
              <stop offset="100%" stopColor="#3b82f6" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
          <XAxis
            dataKey="date"
            stroke="#64748b"
            style={{ fontSize: "12px" }}
            interval="preserveStartEnd"
          />
          <YAxis
            stroke="#64748b"
            style={{ fontSize: "12px" }}
            domain={[(dataMin: number) => dataMin * 0.98, (dataMax: number) => dataMax * 1.02]}
          />
          <Tooltip content={<CustomTooltip />} />
          <Legend />

          {/* Price Lines */}
          {chartData[0]?.close && (
            <Line
              type="monotone"
              dataKey="close"
              stroke="url(#colorGradient)"
              strokeWidth={3}
              dot={false}
              name="Price"
            />
          )}

          {/* Technical Indicators */}
          {indicators.includes("EMA") && (
            <>
              <Line
                type="monotone"
                dataKey="ema_20"
                stroke="#3b82f6"
                strokeWidth={1.5}
                dot={false}
                strokeDasharray="5 5"
                name="EMA 20"
              />
              <Line
                type="monotone"
                dataKey="ema_50"
                stroke="#8b5cf6"
                strokeWidth={1.5}
                dot={false}
                strokeDasharray="5 5"
                name="EMA 50"
              />
            </>
          )}
          {indicators.includes("SMA") && (
            <>
              <Line
                type="monotone"
                dataKey="sma_20"
                stroke="#10b981"
                strokeWidth={1.5}
                dot={false}
                name="SMA 20"
              />
              <Line
                type="monotone"
                dataKey="sma_50"
                stroke="#14b8a6"
                strokeWidth={1.5}
                dot={false}
                name="SMA 50"
              />
            </>
          )}
          {indicators.includes("BB") && (
            <>
              <Line
                type="monotone"
                dataKey="bb_upper"
                stroke="#f59e0b"
                strokeWidth={1}
                dot={false}
                strokeDasharray="3 3"
                name="BB Upper"
              />
              <Line
                type="monotone"
                dataKey="bb_middle"
                stroke="#fbbf24"
                strokeWidth={1}
                dot={false}
                name="BB Middle"
              />
              <Line
                type="monotone"
                dataKey="bb_lower"
                stroke="#f59e0b"
                strokeWidth={1}
                dot={false}
                strokeDasharray="3 3"
                name="BB Lower"
              />
            </>
          )}

          {/* Volume bars */}
          {showVolume && chartData[0]?.volume && (
            <Bar
              dataKey="volume"
              fill="#475569"
              opacity={0.3}
              yAxisId="volume"
              name="Volume"
            />
          )}
        </ComposedChart>
      </ResponsiveContainer>
    );
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>
              {ticker ? `${ticker}${stockInfo ? ` - ${stockInfo.name}` : ""}` : "Performance"}
            </CardTitle>
            {stockInfo && (
              <p className="text-xs text-slate-400 mt-1">
                {stockInfo.sector} · {stockInfo.industry}
              </p>
            )}
          </div>

          {showControls && !hasFixedIndicators && ticker && (
            <select
              value={timeFrame}
              onChange={(e) => setTimeFrame(e.target.value as TimeFrame)}
              className="h-8 px-2 text-xs bg-slate-900 border border-slate-700 rounded-md text-white"
            >
              <option value="1mo">1M</option>
              <option value="3mo">3M</option>
              <option value="6mo">6M</option>
              <option value="1y">1Y</option>
              <option value="2y">2Y</option>
              <option value="5y">5Y</option>
            </select>
          )}

          {hasFixedIndicators && ticker && (
            <div className="flex gap-2">
              <select
                value={timeFrame}
                onChange={(e) => setTimeFrame(e.target.value as TimeFrame)}
                className="h-8 px-2 text-xs bg-slate-900 border border-slate-700 rounded-md text-white"
              >
                <option value="1mo">1M</option>
                <option value="3mo">3M</option>
                <option value="6mo">6M</option>
                <option value="1y">1Y</option>
                <option value="2y">2Y</option>
                <option value="5y">5Y</option>
              </select>
            </div>
          )}
        </div>

        {ticker && showControls && !hasFixedIndicators && (
          <div className="flex flex-wrap gap-2 mt-3">
            <Button
              size="sm"
              variant="outline"
              onClick={() => toggleIndicator("EMA")}
              className={`text-xs h-7 ${
                indicators.includes("EMA")
                  ? "bg-blue-500/20 border-blue-500"
                  : ""
              }`}
            >
              EMA
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => toggleIndicator("SMA")}
              className={`text-xs h-7 ${
                indicators.includes("SMA")
                  ? "bg-green-500/20 border-green-500"
                  : ""
              }`}
            >
              SMA
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => toggleIndicator("RSI")}
              className={`text-xs h-7 ${
                indicators.includes("RSI")
                  ? "bg-purple-500/20 border-purple-500"
                  : ""
              }`}
            >
              RSI
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => toggleIndicator("MACD")}
              className={`text-xs h-7 ${
                indicators.includes("MACD")
                  ? "bg-orange-500/20 border-orange-500"
                  : ""
              }`}
            >
              MACD
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => toggleIndicator("BB")}
              className={`text-xs h-7 ${
                indicators.includes("BB")
                  ? "bg-yellow-500/20 border-yellow-500"
                  : ""
              }`}
            >
              Bollinger
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => setShowVolume(!showVolume)}
              className={`text-xs h-7 ${
                showVolume ? "bg-slate-500/20 border-slate-500" : ""
              }`}
            >
              Volume
            </Button>
          </div>
        )}

      </CardHeader>
      <CardContent>{renderChart()}</CardContent>
    </Card>
  );
}
