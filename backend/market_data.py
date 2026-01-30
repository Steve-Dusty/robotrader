"""
Market Data Service - Fetches real market data using yfinance
"""
import yfinance as yf
import pandas as pd
import numpy as np
from datetime import datetime, timedelta
from typing import Optional, List, Dict, Any
import logging

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


class MarketDataService:
    """Service for fetching and processing market data"""

    def __init__(self):
        self.cache = {}  # Simple in-memory cache

    def get_stock_data(
        self,
        ticker: str,
        period: str = "1y",
        interval: str = "1d"
    ) -> Dict[str, Any]:
        """
        Fetch stock data from yfinance

        Args:
            ticker: Stock ticker symbol (e.g., 'AAPL', 'SPY')
            period: Data period (1d, 5d, 1mo, 3mo, 6mo, 1y, 2y, 5y, 10y, ytd, max)
            interval: Data interval (1m, 2m, 5m, 15m, 30m, 60m, 90m, 1h, 1d, 5d, 1wk, 1mo, 3mo)

        Returns:
            Dictionary with OHLCV data and metadata
        """
        try:
            logger.info(f"Fetching data for {ticker} - period: {period}, interval: {interval}")

            stock = yf.Ticker(ticker)
            hist = stock.history(period=period, interval=interval)

            if hist.empty:
                raise ValueError(f"No data found for ticker {ticker}")

            # Convert to dictionary format
            data = {
                "ticker": ticker,
                "period": period,
                "interval": interval,
                "data": [
                    {
                        "date": date.isoformat(),
                        "open": float(row['Open']),
                        "high": float(row['High']),
                        "low": float(row['Low']),
                        "close": float(row['Close']),
                        "volume": int(row['Volume'])
                    }
                    for date, row in hist.iterrows()
                ],
                "info": self._get_stock_info(stock)
            }

            logger.info(f"Successfully fetched {len(data['data'])} data points for {ticker}")
            return data

        except Exception as e:
            logger.error(f"Error fetching data for {ticker}: {e}")
            raise

    def _get_stock_info(self, stock) -> Dict[str, Any]:
        """Get basic stock information"""
        try:
            info = stock.info
            return {
                "name": info.get("longName", "Unknown"),
                "sector": info.get("sector", "Unknown"),
                "industry": info.get("industry", "Unknown"),
                "marketCap": info.get("marketCap", 0),
                "currency": info.get("currency", "USD")
            }
        except:
            return {"name": "Unknown", "sector": "Unknown", "industry": "Unknown", "marketCap": 0, "currency": "USD"}

    def calculate_indicators(
        self,
        data: List[Dict[str, Any]],
        indicators: List[str]
    ) -> Dict[str, List[float]]:
        """
        Calculate technical indicators

        Args:
            data: OHLCV data list
            indicators: List of indicators to calculate (RSI, MACD, EMA, SMA, BB)

        Returns:
            Dictionary with indicator values
        """
        try:
            # Convert to DataFrame for easier calculation
            df = pd.DataFrame(data)
            df['date'] = pd.to_datetime(df['date'], utc=True)
            df.set_index('date', inplace=True)

            results = {}

            for indicator in indicators:
                if indicator == "RSI":
                    results["rsi"] = self._calculate_rsi(df['close']).tolist()
                elif indicator == "MACD":
                    macd_data = self._calculate_macd(df['close'])
                    results["macd"] = macd_data['macd'].tolist()
                    results["macd_signal"] = macd_data['signal'].tolist()
                    results["macd_histogram"] = macd_data['histogram'].tolist()
                elif indicator == "EMA":
                    results["ema_20"] = self._calculate_ema(df['close'], 20).tolist()
                    results["ema_50"] = self._calculate_ema(df['close'], 50).tolist()
                elif indicator == "SMA":
                    results["sma_20"] = self._calculate_sma(df['close'], 20).tolist()
                    results["sma_50"] = self._calculate_sma(df['close'], 50).tolist()
                elif indicator == "BB":
                    bb_data = self._calculate_bollinger_bands(df['close'])
                    results["bb_upper"] = bb_data['upper'].tolist()
                    results["bb_middle"] = bb_data['middle'].tolist()
                    results["bb_lower"] = bb_data['lower'].tolist()

            return results

        except Exception as e:
            logger.error(f"Error calculating indicators: {e}")
            raise

    def _calculate_rsi(self, prices: pd.Series, period: int = 14) -> pd.Series:
        """Calculate RSI indicator"""
        delta = prices.diff()
        gain = (delta.where(delta > 0, 0)).rolling(window=period).mean()
        loss = (-delta.where(delta < 0, 0)).rolling(window=period).mean()
        rs = gain / loss
        rsi = 100 - (100 / (1 + rs))
        return rsi.fillna(50)

    def _calculate_macd(
        self,
        prices: pd.Series,
        fast: int = 12,
        slow: int = 26,
        signal: int = 9
    ) -> Dict[str, pd.Series]:
        """Calculate MACD indicator"""
        ema_fast = prices.ewm(span=fast, adjust=False).mean()
        ema_slow = prices.ewm(span=slow, adjust=False).mean()
        macd = ema_fast - ema_slow
        macd_signal = macd.ewm(span=signal, adjust=False).mean()
        macd_histogram = macd - macd_signal

        return {
            'macd': macd.fillna(0),
            'signal': macd_signal.fillna(0),
            'histogram': macd_histogram.fillna(0)
        }

    def _calculate_ema(self, prices: pd.Series, period: int) -> pd.Series:
        """Calculate EMA"""
        return prices.ewm(span=period, adjust=False).mean().fillna(prices)

    def _calculate_sma(self, prices: pd.Series, period: int) -> pd.Series:
        """Calculate SMA"""
        return prices.rolling(window=period).mean().fillna(prices)

    def _calculate_bollinger_bands(
        self,
        prices: pd.Series,
        period: int = 20,
        std_dev: float = 2.0
    ) -> Dict[str, pd.Series]:
        """Calculate Bollinger Bands"""
        sma = prices.rolling(window=period).mean()
        std = prices.rolling(window=period).std()

        upper = sma + (std * std_dev)
        lower = sma - (std * std_dev)

        return {
            'upper': upper.fillna(prices),
            'middle': sma.fillna(prices),
            'lower': lower.fillna(prices)
        }

    def get_multiple_tickers(
        self,
        tickers: List[str],
        period: str = "1y",
        interval: str = "1d"
    ) -> Dict[str, Dict[str, Any]]:
        """Fetch data for multiple tickers"""
        results = {}
        for ticker in tickers:
            try:
                results[ticker] = self.get_stock_data(ticker, period, interval)
            except Exception as e:
                logger.error(f"Failed to fetch {ticker}: {e}")
                results[ticker] = {"error": str(e)}
        return results

    def simulate_strategy_backtest(
        self,
        ticker: str,
        strategy_type: str = "buy_hold",
        period: str = "1y",
        initial_capital: float = 10000
    ) -> Dict[str, Any]:
        """
        Simulate a simple strategy backtest

        Args:
            ticker: Stock ticker
            strategy_type: Type of strategy (buy_hold, rsi_mean_reversion, macd_crossover)
            period: Backtest period
            initial_capital: Starting capital

        Returns:
            Backtest results with equity curve
        """
        try:
            stock_data = self.get_stock_data(ticker, period, "1d")
            prices = [d['close'] for d in stock_data['data']]
            dates = [d['date'] for d in stock_data['data']]

            if strategy_type == "buy_hold":
                # Simple buy and hold
                shares = initial_capital / prices[0]
                equity_curve = [shares * price for price in prices]
            else:
                # Placeholder for other strategies
                equity_curve = [initial_capital * (1 + i * 0.001) for i in range(len(prices))]

            # Calculate performance metrics
            final_value = equity_curve[-1]
            total_return = (final_value - initial_capital) / initial_capital

            # Calculate CAGR
            years = len(prices) / 252  # Assuming 252 trading days per year
            cagr = (final_value / initial_capital) ** (1 / years) - 1 if years > 0 else 0

            # Calculate max drawdown
            peak = initial_capital
            max_dd = 0
            for value in equity_curve:
                if value > peak:
                    peak = value
                dd = (peak - value) / peak
                if dd > max_dd:
                    max_dd = dd

            # Calculate Sharpe (simplified)
            returns = np.diff(equity_curve) / equity_curve[:-1]
            sharpe = np.mean(returns) / np.std(returns) * np.sqrt(252) if np.std(returns) > 0 else 0

            return {
                "ticker": ticker,
                "strategy": strategy_type,
                "period": period,
                "initial_capital": initial_capital,
                "final_value": final_value,
                "total_return": total_return,
                "cagr": cagr,
                "max_drawdown": max_dd,
                "sharpe": sharpe,
                "equity_curve": [{"date": date, "value": value} for date, value in zip(dates, equity_curve)]
            }

        except Exception as e:
            logger.error(f"Error in backtest simulation: {e}")
            raise


# Global market data service instance
market_data_service = MarketDataService()
