"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  ComposedChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from "recharts";
import { getStockData, calculateIndicators } from "@/lib/api";

interface ProperCandlestickProps {
  ticker: string;
  fixedIndicators?: string[];
}

type TimeFrame = "1mo" | "3mo" | "6mo" | "1y" | "2y" | "5y";

export function ProperCandlestick({
  ticker,
  fixedIndicators = [],
}: ProperCandlestickProps) {
  const [timeFrame, setTimeFrame] = useState<TimeFrame>("1y");
  const [loading, setLoading] = useState(false);
  const [chartData, setChartData] = useState<any[]>([]);
  const [stockInfo, setStockInfo] = useState<any>(null);

  useEffect(() => {
    loadData();
  }, [ticker, timeFrame]);

  const loadData = async () => {
    setLoading(true);
    try {
      const stockData = await getStockData(ticker, timeFrame, "1d");
      setStockInfo(stockData.info);

      const transformed = stockData.data.map((d: any) => {
        const isGreen = d.close >= d.open;
        return {
          date: new Date(d.date).toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
          }),
          high: d.high,
          low: d.low,
          open: d.open,
          close: d.close,
          volume: d.volume,
          bodyHigh: Math.max(d.open, d.close),
          bodyLow: Math.min(d.open, d.close),
          isGreen,
          wickHigh: d.high - Math.max(d.open, d.close),
          wickLow: Math.min(d.open, d.close) - d.low,
        };
      });

      // Load indicators
      if (fixedIndicators.length > 0) {
        const indicatorData = await calculateIndicators(stockData.data, fixedIndicators);
        transformed.forEach((point: any, idx: number) => {
          if (indicatorData.rsi) point.rsi = indicatorData.rsi[idx];
          if (indicatorData.ema_20) point.ema_20 = indicatorData.ema_20[idx];
          if (indicatorData.ema_50) point.ema_50 = indicatorData.ema_50[idx];
          if (indicatorData.sma_20) point.sma_20 = indicatorData.sma_20[idx];
          if (indicatorData.sma_50) point.sma_50 = indicatorData.sma_50[idx];
          if (indicatorData.bb_upper) point.bb_upper = indicatorData.bb_upper[idx];
          if (indicatorData.bb_middle) point.bb_middle = indicatorData.bb_middle[idx];
          if (indicatorData.bb_lower) point.bb_lower = indicatorData.bb_lower[idx];
          if (indicatorData.macd) point.macd = indicatorData.macd[idx];
          if (indicatorData.macd_signal) point.macd_signal = indicatorData.macd_signal[idx];
        });
      }

      setChartData(transformed);
    } catch (error) {
      console.error("Error loading data:", error);
    } finally {
      setLoading(false);
    }
  };

  const CustomTooltip = ({ active, payload }: any) => {
    if (!active || !payload || !payload.length) return null;
    const data = payload[0].payload;

    return (
      <div className="bg-slate-900 border border-slate-700 rounded-lg p-3 shadow-lg">
        <p className="text-xs text-slate-400 mb-2">{data.date}</p>
        <div className="space-y-1">
          <div className="flex justify-between gap-4 text-xs">
            <span className="text-slate-400">Open:</span>
            <span className="text-white font-medium">${data.open?.toFixed(2)}</span>
          </div>
          <div className="flex justify-between gap-4 text-xs">
            <span className="text-slate-400">High:</span>
            <span className="text-green-400 font-medium">${data.high?.toFixed(2)}</span>
          </div>
          <div className="flex justify-between gap-4 text-xs">
            <span className="text-slate-400">Low:</span>
            <span className="text-red-400 font-medium">${data.low?.toFixed(2)}</span>
          </div>
          <div className="flex justify-between gap-4 text-xs">
            <span className="text-slate-400">Close:</span>
            <span className="text-white font-medium">${data.close?.toFixed(2)}</span>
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
      </div>
    );
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="h-[500px] flex items-center justify-center">
          <p className="text-slate-400">Loading candlestick chart...</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>
              {ticker}
              {stockInfo && ` - ${stockInfo.name}`}
            </CardTitle>
            {stockInfo && (
              <p className="text-xs text-slate-400 mt-1">
                {stockInfo.sector} · {stockInfo.industry}
              </p>
            )}
          </div>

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
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={500}>
          <ComposedChart data={chartData}>
            <defs>
              <linearGradient id="colorGradient" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#a855f7" />
                <stop offset="100%" stopColor="#3b82f6" />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
            <XAxis
              dataKey="date"
              stroke="#64748b"
              style={{ fontSize: "12px" }}
              interval="preserveStartEnd"
            />
            <YAxis stroke="#64748b" style={{ fontSize: "12px" }} domain={["auto", "auto"]} />
            <Tooltip content={<CustomTooltip />} />

            {/* Candlestick bodies */}
            <Bar dataKey="bodyHigh" stackId="candle" fill="transparent">
              {chartData.map((entry, index) => (
                <Cell
                  key={`cell-${index}`}
                  fill={entry.isGreen ? "#10b981" : "#ef4444"}
                />
              ))}
            </Bar>
            <Bar dataKey="bodyLow" stackId="candle" fill="transparent" />

            {/* Wicks */}
            <Bar dataKey="wickHigh" stackId="wick" fill="#64748b" barSize={1} />
            <Bar dataKey="wickLow" stackId="wick" fill="#64748b" barSize={1} />

            {/* Indicators */}
            {fixedIndicators.includes("EMA") && (
              <>
                <Line
                  type="monotone"
                  dataKey="ema_20"
                  stroke="#3b82f6"
                  strokeWidth={1.5}
                  dot={false}
                  strokeDasharray="5 5"
                />
                <Line
                  type="monotone"
                  dataKey="ema_50"
                  stroke="#8b5cf6"
                  strokeWidth={1.5}
                  dot={false}
                  strokeDasharray="5 5"
                />
              </>
            )}
            {fixedIndicators.includes("SMA") && (
              <>
                <Line type="monotone" dataKey="sma_20" stroke="#10b981" strokeWidth={1.5} dot={false} />
                <Line type="monotone" dataKey="sma_50" stroke="#14b8a6" strokeWidth={1.5} dot={false} />
              </>
            )}
            {fixedIndicators.includes("BB") && (
              <>
                <Line
                  type="monotone"
                  dataKey="bb_upper"
                  stroke="#f59e0b"
                  strokeWidth={1}
                  dot={false}
                  strokeDasharray="3 3"
                />
                <Line type="monotone" dataKey="bb_middle" stroke="#fbbf24" strokeWidth={1} dot={false} />
                <Line
                  type="monotone"
                  dataKey="bb_lower"
                  stroke="#f59e0b"
                  strokeWidth={1}
                  dot={false}
                  strokeDasharray="3 3"
                />
              </>
            )}
          </ComposedChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}
