"use client";

import { useEffect, useRef, useState } from "react";
import { createChart, ColorType } from "lightweight-charts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getStockData } from "@/lib/api";

interface LightweightCandlestickProps {
  ticker: string;
  fixedIndicators?: string[];
}

type TimeFrame = "1mo" | "3mo" | "6mo" | "1y" | "2y" | "5y";

export function LightweightCandlestick({
  ticker,
  fixedIndicators = [],
}: LightweightCandlestickProps) {
  const chartContainerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<any>(null);
  const [timeFrame, setTimeFrame] = useState<TimeFrame>("1y");
  const [loading, setLoading] = useState(false);
  const [stockInfo, setStockInfo] = useState<any>(null);

  useEffect(() => {
    if (!chartContainerRef.current) return;

    const chart = createChart(chartContainerRef.current, {
      layout: {
        background: { type: ColorType.Solid, color: "#0a0a0a" },
        textColor: "#64748b",
      },
      grid: {
        vertLines: { color: "#1e293b" },
        horzLines: { color: "#1e293b" },
      },
      width: chartContainerRef.current.clientWidth,
      height: 400,
      timeScale: {
        timeVisible: true,
        secondsVisible: false,
        borderColor: "#1e293b",
      },
      rightPriceScale: {
        borderColor: "#1e293b",
      },
    });

    chartRef.current = chart;

    const handleResize = () => {
      if (chartContainerRef.current) {
        chart.applyOptions({ width: chartContainerRef.current.clientWidth });
      }
    };

    window.addEventListener("resize", handleResize);

    return () => {
      window.removeEventListener("resize", handleResize);
      chart.remove();
    };
  }, []);

  useEffect(() => {
    loadData();
  }, [ticker, timeFrame]);

  const loadData = async () => {
    if (!chartRef.current) return;

    setLoading(true);
    try {
      const stockData = await getStockData(ticker, timeFrame, "1d");
      setStockInfo(stockData.info);

      // Clear existing series
      const chart = chartRef.current;

      // Add candlestick series
      const candlestickSeries = chart.addCandlestickSeries({
        upColor: "#10b981",
        downColor: "#ef4444",
        borderUpColor: "#10b981",
        borderDownColor: "#ef4444",
        wickUpColor: "#64748b",
        wickDownColor: "#64748b",
      });

      // Transform data for lightweight-charts
      const chartData = stockData.data.map((d: any) => ({
        time: new Date(d.date).getTime() / 1000, // Convert to Unix timestamp in seconds
        open: d.open,
        high: d.high,
        low: d.low,
        close: d.close,
      }));

      candlestickSeries.setData(chartData);

      // Fit content to view
      chart.timeScale().fitContent();
    } catch (error) {
      console.error("Error loading chart data:", error);
    } finally {
      setLoading(false);
    }
  };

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
        {loading ? (
          <div className="h-[400px] flex items-center justify-center">
            <p className="text-slate-400">Loading chart...</p>
          </div>
        ) : (
          <div ref={chartContainerRef} className="w-full" />
        )}
      </CardContent>
    </Card>
  );
}
