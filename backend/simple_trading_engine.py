"""
Simple Paper Trading Engine - JSON-based with polling
No WebSockets, just simple Yahoo Finance data polling
"""
import asyncio
import json
from typing import Dict, List, Any
from datetime import datetime
import yfinance as yf
import pandas as pd
import logging

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


class SimplePaperTrader:
    """Simple paper trading engine using JSON strategy rules"""

    def __init__(self, initial_capital: float = 100000):
        self.initial_capital = initial_capital
        self.cash = initial_capital
        self.positions = {}  # symbol -> {quantity, avg_price, strategy_id}
        self.orders = []
        self.strategies = []
        self.is_running = False
        self.equity_history = []

        # Cached market data
        self.latest_prices = {}
        self.indicators_cache = {}

    def deploy_strategies(self, strategies: List[Dict]):
        """Load strategies with their JSON rules"""
        self.strategies = [s for s in strategies if s.get("active", True)]
        logger.info(f"✅ Loaded {len(self.strategies)} strategies")

    async def start(self):
        """Start paper trading loop"""
        self.is_running = True
        logger.info("🚀 Paper trading started")

        while self.is_running:
            try:
                # Update market data for all symbols
                await self.update_market_data()

                # Check each strategy
                for strategy in self.strategies:
                    await self.evaluate_strategy(strategy)

                # Update equity curve
                self.update_equity()

                # Wait 60 seconds before next check
                await asyncio.sleep(60)

            except Exception as e:
                logger.error(f"Error in trading loop: {e}")
                await asyncio.sleep(10)

    async def update_market_data(self):
        """Fetch latest prices and indicators"""
        symbols = list(set([s["ticker"] for s in self.strategies]))

        for symbol in symbols:
            try:
                # Get latest data from Yahoo Finance
                ticker = yf.Ticker(symbol)
                df = ticker.history(period="5d", interval="1m")  # Last 5 days, 1-min bars

                if df.empty:
                    continue

                # Store latest price
                self.latest_prices[symbol] = float(df['Close'].iloc[-1])

                # Calculate indicators
                self.indicators_cache[symbol] = self.calculate_indicators(df)

            except Exception as e:
                logger.error(f"Error fetching data for {symbol}: {e}")

    def calculate_indicators(self, df: pd.DataFrame) -> Dict:
        """Calculate technical indicators from price data"""
        try:
            close = df['Close']

            # RSI
            delta = close.diff()
            gain = (delta.where(delta > 0, 0)).rolling(14).mean()
            loss = (-delta.where(delta < 0, 0)).rolling(14).mean()
            rs = gain / loss
            rsi = 100 - (100 / (1 + rs))

            # MACD
            ema12 = close.ewm(span=12, adjust=False).mean()
            ema26 = close.ewm(span=26, adjust=False).mean()
            macd = ema12 - ema26
            macd_signal = macd.ewm(span=9, adjust=False).mean()

            # Moving averages
            sma20 = close.rolling(20).mean()
            sma50 = close.rolling(50).mean()

            return {
                "RSI": float(rsi.iloc[-1]) if not rsi.empty else 50,
                "MACD": float(macd.iloc[-1]) if not macd.empty else 0,
                "MACD_signal": float(macd_signal.iloc[-1]) if not macd_signal.empty else 0,
                "SMA20": float(sma20.iloc[-1]) if not sma20.empty else 0,
                "SMA50": float(sma50.iloc[-1]) if not sma50.empty else 0,
                "price": float(close.iloc[-1]),
            }
        except Exception as e:
            logger.error(f"Error calculating indicators: {e}")
            return {}

    async def evaluate_strategy(self, strategy: Dict):
        """Check strategy rules and execute trades"""
        symbol = strategy["ticker"]
        strategy_id = strategy["id"]

        if symbol not in self.latest_prices:
            return

        price = self.latest_prices[symbol]
        indicators = self.indicators_cache.get(symbol, {})

        # Get strategy config (JSON with entry/exit rules)
        config = strategy.get("strategy_config", {})
        entry_rules = config.get("entry_rules", {})
        exit_rules = config.get("exit_rules", {})

        # Check if we have a position
        has_position = symbol in self.positions

        if not has_position:
            # Check entry conditions
            if self.check_rules(entry_rules, indicators, price):
                self.execute_buy(symbol, strategy_id, price)
        else:
            # Check exit conditions
            if self.check_rules(exit_rules, indicators, price):
                self.execute_sell(symbol, strategy_id, price)

    def check_rules(self, rules: Dict, indicators: Dict, price: float) -> bool:
        """Check if trading rules are met"""
        conditions = rules.get("conditions", [])
        logic = rules.get("logic", "AND")

        if not conditions:
            return False

        results = []

        for condition in conditions:
            indicator_name = condition.get("indicator", "")
            cond_type = condition.get("condition", "")
            threshold = condition.get("threshold", 0)

            result = False

            # Get indicator value
            indicator_value = indicators.get(indicator_name)
            if indicator_value is None:
                continue

            # Check condition
            if cond_type == "less_than":
                result = indicator_value < threshold
            elif cond_type == "greater_than":
                result = indicator_value > threshold
            elif cond_type == "crossover_above":
                # MACD crossover (MACD > signal)
                if indicator_name == "MACD":
                    signal = indicators.get("MACD_signal", 0)
                    result = indicator_value > signal
            elif cond_type == "crossover_below":
                if indicator_name == "MACD":
                    signal = indicators.get("MACD_signal", 0)
                    result = indicator_value < signal

            results.append(result)

        # Apply logic
        if logic == "AND":
            return all(results) if results else False
        else:  # OR
            return any(results) if results else False

    def execute_buy(self, symbol: str, strategy_id: str, price: float):
        """Execute buy order"""
        # Use 10% of cash per trade
        position_value = self.cash * 0.1
        quantity = position_value / price

        if quantity <= 0 or self.cash < position_value:
            return

        # Create order
        order = {
            "id": f"ORD_{len(self.orders) + 1}",
            "symbol": symbol,
            "side": "buy",
            "quantity": quantity,
            "price": price,
            "status": "filled",
            "strategy_id": strategy_id,
            "timestamp": datetime.now().isoformat(),
            "reason": "Entry signal"
        }

        self.orders.append(order)
        self.cash -= position_value

        # Add position
        self.positions[symbol] = {
            "quantity": quantity,
            "avg_price": price,
            "strategy_id": strategy_id
        }

        logger.info(f"✅ BUY {quantity:.2f} {symbol} @ ${price:.2f}")

    def execute_sell(self, symbol: str, strategy_id: str, price: float):
        """Execute sell order"""
        if symbol not in self.positions:
            return

        position = self.positions[symbol]
        quantity = position["quantity"]

        # Create order
        order = {
            "id": f"ORD_{len(self.orders) + 1}",
            "symbol": symbol,
            "side": "sell",
            "quantity": quantity,
            "price": price,
            "status": "filled",
            "strategy_id": strategy_id,
            "timestamp": datetime.now().isoformat(),
            "reason": "Exit signal"
        }

        self.orders.append(order)

        # Calculate P&L
        pnl = (price - position["avg_price"]) * quantity
        self.cash += price * quantity

        # Remove position
        del self.positions[symbol]

        logger.info(f"✅ SELL {quantity:.2f} {symbol} @ ${price:.2f} | P&L: ${pnl:.2f}")

    def update_equity(self):
        """Update equity curve"""
        positions_value = sum(
            pos["quantity"] * self.latest_prices.get(symbol, pos["avg_price"])
            for symbol, pos in self.positions.items()
        )

        total_equity = self.cash + positions_value

        self.equity_history.append({
            "timestamp": datetime.now().isoformat(),
            "equity": total_equity,
            "cash": self.cash,
            "positions_value": positions_value
        })

        # Keep last 500 points
        if len(self.equity_history) > 500:
            self.equity_history = self.equity_history[-500:]

    def get_state(self) -> Dict:
        """Get current trading state"""
        positions_value = sum(
            pos["quantity"] * self.latest_prices.get(symbol, pos["avg_price"])
            for symbol, pos in self.positions.items()
        )

        total_equity = self.cash + positions_value
        total_pnl = total_equity - self.initial_capital

        # Calculate win rate
        buy_orders = [o for o in self.orders if o["side"] == "buy"]
        sell_orders = [o for o in self.orders if o["side"] == "sell"]

        winning_trades = 0
        for sell in sell_orders:
            # Find matching buy
            buys = [b for b in buy_orders if b["symbol"] == sell["symbol"]]
            if buys:
                buy = buys[-1]  # Get last buy for this symbol
                if sell["price"] > buy["price"]:
                    winning_trades += 1

        win_rate = (winning_trades / len(sell_orders) * 100) if sell_orders else 0

        # Format positions for output
        positions_list = []
        for symbol, pos in self.positions.items():
            current_price = self.latest_prices.get(symbol, pos["avg_price"])
            unrealized_pnl = (current_price - pos["avg_price"]) * pos["quantity"]

            positions_list.append({
                "symbol": symbol,
                "quantity": pos["quantity"],
                "avg_entry_price": pos["avg_price"],
                "current_price": current_price,
                "unrealized_pnl": unrealized_pnl,
                "strategy_id": pos["strategy_id"]
            })

        return {
            "is_running": self.is_running,
            "cash": self.cash,
            "positions_value": positions_value,
            "total_equity": total_equity,
            "total_pnl": total_pnl,
            "pnl_percentage": (total_pnl / self.initial_capital) * 100,
            "total_trades": len(self.orders),
            "winning_trades": winning_trades,
            "win_rate": win_rate,
            "positions": positions_list,
            "recent_orders": self.orders[-20:],  # Last 20 orders
            "equity_curve": self.equity_history[-100:]  # Last 100 points
        }

    async def stop(self):
        """Stop trading"""
        self.is_running = False
        logger.info("🛑 Paper trading stopped")


# Global instance
paper_trader = SimplePaperTrader()
