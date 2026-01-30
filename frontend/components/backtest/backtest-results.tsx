"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AdvancedBacktestResult } from "@/lib/api";
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";
import { TrendingUp, TrendingDown, Activity, Target, Award, BarChart3, DollarSign, Percent } from "lucide-react";

interface BacktestResultsProps {
  results: AdvancedBacktestResult;
}

export function BacktestResults({ results }: BacktestResultsProps) {
  const { metrics, equity_curve, trades, ticker, period, initial_capital, final_capital } = results;

  // Format equity curve for chart
  const chartData = equity_curve.map((point) => ({
    date: new Date(point.date).toLocaleDateString("en-US", { month: "short", day: "numeric" }),
    value: point.value,
  }));

  console.log("📊 BacktestResults rendering:", {
    equity_curve_length: equity_curve.length,
    chartData_length: chartData.length,
    first_point: chartData[0],
    last_point: chartData[chartData.length - 1],
    metrics,
  });

  // Calculate total return percentage
  const totalReturnPct = ((final_capital - initial_capital) / initial_capital) * 100;

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Return */}
        <Card className="bg-slate-900 border-slate-800">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs text-slate-500">Total Return</span>
              <TrendingUp className={`h-4 w-4 ${totalReturnPct >= 0 ? "text-emerald-400" : "text-red-400"}`} />
            </div>
            <div className={`text-2xl font-bold ${totalReturnPct >= 0 ? "text-emerald-400" : "text-red-400"}`}>
              {totalReturnPct >= 0 ? "+" : ""}{totalReturnPct.toFixed(2)}%
            </div>
            <div className="text-xs text-slate-500 mt-1">
              ${initial_capital.toLocaleString()} → ${final_capital.toLocaleString()}
            </div>
          </CardContent>
        </Card>

        {/* CAGR */}
        <Card className="bg-slate-900 border-slate-800">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs text-slate-500">CAGR</span>
              <Activity className="h-4 w-4 text-purple-400" />
            </div>
            <div className="text-2xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-blue-400">
              {metrics.cagr.toFixed(2)}%
            </div>
            <div className="text-xs text-slate-500 mt-1">Annualized</div>
          </CardContent>
        </Card>

        {/* Sharpe Ratio */}
        <Card className="bg-slate-900 border-slate-800">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs text-slate-500">Sharpe Ratio</span>
              <Award className="h-4 w-4 text-blue-400" />
            </div>
            <div className="text-2xl font-bold text-blue-400">
              {metrics.sharpe_ratio.toFixed(2)}
            </div>
            <div className="text-xs text-slate-500 mt-1">Risk-adjusted</div>
          </CardContent>
        </Card>

        {/* Max Drawdown */}
        <Card className="bg-slate-900 border-slate-800">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs text-slate-500">Max Drawdown</span>
              <TrendingDown className="h-4 w-4 text-red-400" />
            </div>
            <div className="text-2xl font-bold text-red-400">
              -{metrics.max_drawdown.toFixed(2)}%
            </div>
            <div className="text-xs text-slate-500 mt-1">Worst decline</div>
          </CardContent>
        </Card>
      </div>

      {/* Equity Curve Chart */}
      <Card className="bg-slate-900 border-slate-800">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-white">
            <BarChart3 className="h-5 w-5 text-purple-400" />
            Equity Curve ({chartData.length} points)
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData} key={chartData.length}>
                <defs>
                  <linearGradient id="equityGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#a855f7" stopOpacity={0.8} />
                    <stop offset="100%" stopColor="#3b82f6" stopOpacity={0.2} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                <XAxis
                  dataKey="date"
                  stroke="#64748b"
                  tick={{ fill: '#64748b', fontSize: 12 }}
                />
                <YAxis
                  stroke="#64748b"
                  tick={{ fill: '#64748b', fontSize: 12 }}
                  tickFormatter={(value) => `$${(value / 1000).toFixed(1)}k`}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#1e293b',
                    border: '1px solid rgba(255,255,255,0.1)',
                    borderRadius: '8px',
                    color: '#fff'
                  }}
                  formatter={(value: number) => [`$${value.toFixed(2)}`, 'Portfolio Value']}
                />
                <Line
                  type="monotone"
                  dataKey="value"
                  stroke="url(#equityGradient)"
                  strokeWidth={3}
                  dot={false}
                  fill="url(#equityGradient)"
                  fillOpacity={0.3}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      {/* Additional Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Win Rate */}
        <Card className="bg-slate-900 border-slate-800">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs text-slate-500">Win Rate</span>
              <Target className="h-4 w-4 text-emerald-400" />
            </div>
            <div className="text-2xl font-bold text-emerald-400">
              {metrics.win_rate.toFixed(1)}%
            </div>
            <div className="text-xs text-slate-500 mt-1">
              {Math.round((metrics.num_trades * metrics.win_rate) / 100)} / {metrics.num_trades} trades
            </div>
          </CardContent>
        </Card>

        {/* Profit Factor */}
        <Card className="bg-slate-900 border-slate-800">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs text-slate-500">Profit Factor</span>
              <DollarSign className="h-4 w-4 text-purple-400" />
            </div>
            <div className="text-2xl font-bold text-purple-400">
              {metrics.profit_factor.toFixed(2)}
            </div>
            <div className="text-xs text-slate-500 mt-1">Wins / Losses</div>
          </CardContent>
        </Card>

        {/* Sortino Ratio */}
        <Card className="bg-slate-900 border-slate-800">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs text-slate-500">Sortino Ratio</span>
              <Activity className="h-4 w-4 text-blue-400" />
            </div>
            <div className="text-2xl font-bold text-blue-400">
              {metrics.sortino_ratio.toFixed(2)}
            </div>
            <div className="text-xs text-slate-500 mt-1">Downside risk</div>
          </CardContent>
        </Card>

        {/* Calmar Ratio */}
        <Card className="bg-slate-900 border-slate-800">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs text-slate-500">Calmar Ratio</span>
              <Percent className="h-4 w-4 text-cyan-400" />
            </div>
            <div className="text-2xl font-bold text-cyan-400">
              {metrics.calmar_ratio.toFixed(2)}
            </div>
            <div className="text-xs text-slate-500 mt-1">Return / DD</div>
          </CardContent>
        </Card>
      </div>

      {/* Trade Statistics */}
      <Card className="bg-slate-900 border-slate-800">
        <CardHeader>
          <CardTitle className="text-white">Trade Statistics</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            <div>
              <div className="text-xs text-slate-500 mb-1">Total Trades</div>
              <div className="text-xl font-semibold text-white">{metrics.num_trades}</div>
            </div>
            <div>
              <div className="text-xs text-slate-500 mb-1">Avg Win</div>
              <div className="text-xl font-semibold text-emerald-400">
                ${metrics.avg_win.toFixed(2)}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500 mb-1">Avg Loss</div>
              <div className="text-xl font-semibold text-red-400">
                -${Math.abs(metrics.avg_loss).toFixed(2)}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500 mb-1">Avg Trade Return</div>
              <div className={`text-xl font-semibold ${metrics.avg_trade_return >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                {metrics.avg_trade_return >= 0 ? '+' : ''}{metrics.avg_trade_return.toFixed(2)}%
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500 mb-1">Largest Win</div>
              <div className="text-xl font-semibold text-emerald-400">
                ${metrics.largest_win.toFixed(2)}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500 mb-1">Largest Loss</div>
              <div className="text-xl font-semibold text-red-400">
                ${metrics.largest_loss.toFixed(2)}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Trade List */}
      <Card className="bg-slate-900 border-slate-800">
        <CardHeader>
          <CardTitle className="text-white">Recent Trades</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-800">
                  <th className="text-left text-xs font-medium text-slate-500 pb-3">Entry Date</th>
                  <th className="text-right text-xs font-medium text-slate-500 pb-3">Entry Price</th>
                  <th className="text-left text-xs font-medium text-slate-500 pb-3">Exit Date</th>
                  <th className="text-right text-xs font-medium text-slate-500 pb-3">Exit Price</th>
                  <th className="text-right text-xs font-medium text-slate-500 pb-3">P&L</th>
                  <th className="text-right text-xs font-medium text-slate-500 pb-3">Return %</th>
                  <th className="text-left text-xs font-medium text-slate-500 pb-3">Exit Reason</th>
                </tr>
              </thead>
              <tbody>
                {trades.slice(0, 10).map((trade, idx) => (
                  <tr key={idx} className="border-b border-slate-800/50">
                    <td className="py-3 text-sm text-slate-300">
                      {new Date(trade.entry_date).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                    </td>
                    <td className="text-right text-sm text-slate-300 font-mono">
                      ${trade.entry_price.toFixed(2)}
                    </td>
                    <td className="py-3 text-sm text-slate-300">
                      {new Date(trade.exit_date).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                    </td>
                    <td className="text-right text-sm text-slate-300 font-mono">
                      ${trade.exit_price.toFixed(2)}
                    </td>
                    <td className={`text-right text-sm font-semibold ${trade.pnl >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                      {trade.pnl >= 0 ? '+' : ''}${trade.pnl.toFixed(2)}
                    </td>
                    <td className={`text-right text-sm font-semibold ${trade.return_pct >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                      {trade.return_pct >= 0 ? '+' : ''}{trade.return_pct.toFixed(2)}%
                    </td>
                    <td className="text-sm text-slate-400 capitalize">
                      {trade.exit_reason.replace('_', ' ')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {trades.length > 10 && (
              <div className="text-center text-sm text-slate-500 mt-4">
                Showing 10 of {trades.length} trades
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
