"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getStockData, calculateIndicators, type OHLCVData } from "@/lib/api";

interface CandlestickChartProps {
  ticker: string;
  fixedIndicators?: string[];
  showControls?: boolean;
}

type TimeFrame = "1mo" | "3mo" | "6mo" | "1y" | "2y" | "5y";

export function CandlestickChart({
  ticker,
  fixedIndicators = [],
  showControls = true,
}: CandlestickChartProps) {
  const [timeFrame, setTimeFrame] = useState<TimeFrame>("1y");
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<any[]>([]);
  const [indicators, setIndicators] = useState<any>(null);
  const [stockInfo, setStockInfo] = useState<any>(null);

  useEffect(() => {
    loadData();
  }, [ticker, timeFrame]);

  const loadData = async () => {
    setLoading(true);
    try {
      const stockData = await getStockData(ticker, timeFrame, "1d");
      setData(stockData.data);
      setStockInfo(stockData.info);

      if (fixedIndicators.length > 0) {
        const indicatorData = await calculateIndicators(stockData.data, fixedIndicators);
        setIndicators(indicatorData);
      }
    } catch (error) {
      console.error("Error loading chart data:", error);
    } finally {
      setLoading(false);
    }
  };

  const renderCandlestick = (candle: any, index: number, allData: any[]) => {
    if (!candle.open || !candle.close || !candle.high || !candle.low) return null;

    const isGreen = candle.close >= candle.open;
    const color = isGreen ? "#10b981" : "#ef4444";

    // Calculate price range for scaling
    const prices = allData.flatMap((d) => [d.high, d.low]);
    const minPrice = Math.min(...prices);
    const maxPrice = Math.max(...prices);
    const priceRange = maxPrice - minPrice;

    const chartHeight = 400;
    const chartWidth = 100;
    const candleWidth = Math.max(chartWidth / allData.length - 2, 3);

    // Calculate Y positions (inverted because SVG y goes down)
    const yScale = (price: number) => {
      return chartHeight - ((price - minPrice) / priceRange) * chartHeight;
    };

    const highY = yScale(candle.high);
    const lowY = yScale(candle.low);
    const openY = yScale(candle.open);
    const closeY = yScale(candle.close);
    const bodyTop = Math.min(openY, closeY);
    const bodyBottom = Math.max(openY, closeY);
    const bodyHeight = Math.abs(closeY - openY);

    const x = (index / allData.length) * 100;

    return (
      <g key={index}>
        {/* Upper wick */}
        <line
          x1={`${x}%`}
          y1={highY}
          x2={`${x}%`}
          y2={bodyTop}
          stroke={color}
          strokeWidth="1"
        />
        {/* Candle body */}
        <rect
          x={`calc(${x}% - ${candleWidth / 2}px)`}
          y={bodyTop}
          width={candleWidth}
          height={Math.max(bodyHeight, 1)}
          fill={color}
          stroke={color}
        />
        {/* Lower wick */}
        <line
          x1={`${x}%`}
          y1={bodyBottom}
          x2={`${x}%`}
          y2={lowY}
          stroke={color}
          strokeWidth="1"
        />
      </g>
    );
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="h-[400px] flex items-center justify-center">
          <p className="text-slate-400">Loading chart...</p>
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

          {showControls && (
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
        </div>
      </CardHeader>
      <CardContent>
        <div className="w-full h-[400px] bg-slate-950 rounded-lg border border-slate-800 p-4">
          <svg width="100%" height="100%" viewBox="0 0 100 400" preserveAspectRatio="none">
            {data.map((candle, index) => renderCandlestick(candle, index, data))}
          </svg>
        </div>
      </CardContent>
    </Card>
  );
}
