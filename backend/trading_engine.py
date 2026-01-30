"""
Live Paper Trading Engine with Massive.com WebSocket Integration
Executes trades based on deployed strategies in real-time
"""
import asyncio
import json
import os
import logging
from typing import Dict, List, Any, Optional
from datetime import datetime
from enum import Enum
import websockets
from dataclasses import dataclass, asdict

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


class OrderType(Enum):
    MARKET = "market"
    LIMIT = "limit"


class OrderSide(Enum):
    BUY = "buy"
    SELL = "sell"


class OrderStatus(Enum):
    PENDING = "pending"
    FILLED = "filled"
    CANCELLED = "cancelled"


@dataclass
class Position:
    """Current position in a symbol"""
    symbol: str
    quantity: float
    avg_entry_price: float
    current_price: float
    unrealized_pnl: float
    strategy_id: str

    def to_dict(self):
        return asdict(self)


@dataclass
class Order:
    """Trading order"""
    id: str
    symbol: str
    side: OrderSide
    type: OrderType
    quantity: float
    price: Optional[float]
    status: OrderStatus
    strategy_id: str
    timestamp: str
    filled_price: Optional[float] = None
    reason: str = ""

    def to_dict(self):
        data = asdict(self)
        data['side'] = self.side.value
        data['type'] = self.type.value
        data['status'] = self.status.value
        return data


class MassiveWebSocket:
    """Massive.com WebSocket client for real-time market data"""

    def __init__(self, api_key: str):
        self.api_key = api_key
        self.ws = None
        self.subscribed_symbols = set()
        self.latest_prices = {}  # symbol -> latest price
        self.callbacks = []  # List of callback functions for price updates

    async def connect(self):
        """Connect to Massive.com WebSocket"""
        try:
            # Use real-time feed
            self.ws = await websockets.connect("wss://socket.massive.com/stocks")
            logger.info("✓ Connected to Massive.com WebSocket")

            # Authenticate
            auth_msg = {
                "action": "auth",
                "params": self.api_key
            }
            await self.ws.send(json.dumps(auth_msg))

            # Wait for auth response
            response = await self.ws.recv()
            auth_response = json.loads(response)

            if auth_response[0].get("status") == "auth_success":
                logger.info("✓ Authenticated with Massive.com")
                return True
            else:
                logger.error(f"❌ Authentication failed: {auth_response}")
                return False

        except Exception as e:
            logger.error(f"❌ Failed to connect to Massive.com: {e}")
            return False

    async def subscribe(self, symbols: List[str]):
        """Subscribe to symbols (e.g., ['AAPL', 'MSFT', 'TSLA'])"""
        if not self.ws:
            logger.error("WebSocket not connected")
            return

        # Subscribe to aggregate minute bars (AM)
        params = ",".join([f"AM.{sym}" for sym in symbols])

        subscribe_msg = {
            "action": "subscribe",
            "params": params
        }

        await self.ws.send(json.dumps(subscribe_msg))
        self.subscribed_symbols.update(symbols)
        logger.info(f"✓ Subscribed to: {symbols}")

    async def listen(self):
        """Listen for market data updates"""
        if not self.ws:
            logger.error("WebSocket not connected")
            return

        try:
            async for message in self.ws:
                data = json.loads(message)

                for event in data:
                    if event.get("ev") == "AM":  # Aggregate minute bar
                        symbol = event["sym"]
                        close_price = event["c"]  # Close price

                        # Update latest price
                        self.latest_prices[symbol] = {
                            "price": close_price,
                            "timestamp": event["e"],  # End timestamp
                            "volume": event["v"],
                            "open": event["o"],
                            "high": event["h"],
                            "low": event["l"],
                        }

                        # Trigger callbacks
                        for callback in self.callbacks:
                            await callback(symbol, self.latest_prices[symbol])

        except websockets.exceptions.ConnectionClosed:
            logger.warning("⚠️ WebSocket connection closed")
        except Exception as e:
            logger.error(f"❌ Error listening to WebSocket: {e}")

    def add_price_callback(self, callback):
        """Add callback function for price updates"""
        self.callbacks.append(callback)

    def get_latest_price(self, symbol: str) -> Optional[float]:
        """Get latest price for symbol"""
        data = self.latest_prices.get(symbol)
        return data["price"] if data else None


class PaperTradingEngine:
    """Paper trading engine that executes strategies in real-time"""

    def __init__(self, initial_capital: float = 100000):
        self.initial_capital = initial_capital
        self.cash = initial_capital
        self.positions: Dict[str, Position] = {}  # symbol -> Position
        self.orders: List[Order] = []
        self.deployed_strategies: List[Dict] = []
        self.market_data = None  # MassiveWebSocket instance
        self.is_running = False

        # Performance tracking
        self.equity_curve = []
        self.total_trades = 0
        self.winning_trades = 0

    def deploy_strategies(self, strategies: List[Dict]):
        """Deploy strategies with their rules"""
        self.deployed_strategies = strategies
        logger.info(f"✓ Deployed {len(strategies)} strategies")

        # Extract all symbols to track
        symbols = set()
        for strategy in strategies:
            if strategy.get("active"):
                ticker = strategy.get("ticker", "SPY")
                symbols.add(ticker)

        return list(symbols)

    async def start(self, massive_api_key: str):
        """Start the paper trading engine"""
        self.is_running = True

        # Initialize Massive.com WebSocket
        self.market_data = MassiveWebSocket(massive_api_key)

        # Connect
        connected = await self.market_data.connect()
        if not connected:
            logger.error("Failed to connect to market data")
            return

        # Get symbols from deployed strategies
        symbols = self.deploy_strategies(self.deployed_strategies)

        if not symbols:
            logger.warning("No active strategies to trade")
            return

        # Subscribe to market data
        await self.market_data.subscribe(symbols)

        # Add price update callback
        self.market_data.add_price_callback(self.on_price_update)

        logger.info("🚀 Paper trading engine started")

        # Start listening for market data
        await self.market_data.listen()

    async def on_price_update(self, symbol: str, price_data: Dict):
        """Called when new price data arrives"""
        current_price = price_data["price"]

        # Update positions with current price
        if symbol in self.positions:
            position = self.positions[symbol]
            position.current_price = current_price
            position.unrealized_pnl = (current_price - position.avg_entry_price) * position.quantity

        # Check strategy signals
        for strategy in self.deployed_strategies:
            if not strategy.get("active"):
                continue

            if strategy.get("ticker") == symbol:
                await self.evaluate_strategy(strategy, symbol, price_data)

        # Update equity curve
        self.update_equity()

    async def evaluate_strategy(self, strategy: Dict, symbol: str, price_data: Dict):
        """Evaluate strategy rules and generate signals"""
        strategy_id = strategy.get("id")
        strategy_config = strategy.get("strategy_config", {})

        # Get entry/exit rules
        entry_rules = strategy_config.get("entry_rules", {})
        exit_rules = strategy_config.get("exit_rules", {})

        # Check if we have a position
        has_position = symbol in self.positions

        if not has_position:
            # Check entry conditions
            if await self.check_conditions(entry_rules, symbol, price_data):
                await self.execute_buy(symbol, strategy_id, price_data["price"],
                                      reason="Entry signal triggered")
        else:
            # Check exit conditions
            if await self.check_conditions(exit_rules, symbol, price_data):
                await self.execute_sell(symbol, strategy_id, price_data["price"],
                                       reason="Exit signal triggered")

    async def check_conditions(self, rules: Dict, symbol: str, price_data: Dict) -> bool:
        """Check if trading conditions are met"""
        conditions = rules.get("conditions", [])
        logic = rules.get("logic", "AND")

        if not conditions:
            return False

        results = []

        for condition in conditions:
            indicator = condition.get("indicator")
            cond_type = condition.get("condition")
            threshold = condition.get("threshold")

            # Simplified condition checking (would need full indicator calculations)
            # For now, this is a placeholder
            result = False

            # TODO: Calculate indicators and check conditions
            # This would need RSI, MACD, EMA, etc. calculations

            results.append(result)

        # Apply logic
        if logic == "AND":
            return all(results)
        else:  # OR
            return any(results)

    async def execute_buy(self, symbol: str, strategy_id: str, price: float, reason: str = ""):
        """Execute a buy order"""
        # Calculate position size (simple: use 10% of cash per trade)
        allocation = 0.1
        position_value = self.cash * allocation
        quantity = position_value / price

        if quantity <= 0 or self.cash < position_value:
            logger.warning(f"Insufficient cash to buy {symbol}")
            return

        # Create order
        order = Order(
            id=f"ORD_{len(self.orders) + 1}",
            symbol=symbol,
            side=OrderSide.BUY,
            type=OrderType.MARKET,
            quantity=quantity,
            price=price,
            status=OrderStatus.FILLED,
            strategy_id=strategy_id,
            timestamp=datetime.now().isoformat(),
            filled_price=price,
            reason=reason
        )

        self.orders.append(order)

        # Update cash
        self.cash -= position_value

        # Create or update position
        if symbol in self.positions:
            # Average in
            pos = self.positions[symbol]
            total_quantity = pos.quantity + quantity
            total_cost = (pos.avg_entry_price * pos.quantity) + (price * quantity)
            pos.avg_entry_price = total_cost / total_quantity
            pos.quantity = total_quantity
        else:
            self.positions[symbol] = Position(
                symbol=symbol,
                quantity=quantity,
                avg_entry_price=price,
                current_price=price,
                unrealized_pnl=0,
                strategy_id=strategy_id
            )

        self.total_trades += 1

        logger.info(f"✅ BUY {quantity:.2f} {symbol} @ ${price:.2f} | {reason}")

    async def execute_sell(self, symbol: str, strategy_id: str, price: float, reason: str = ""):
        """Execute a sell order"""
        if symbol not in self.positions:
            logger.warning(f"No position to sell for {symbol}")
            return

        position = self.positions[symbol]
        quantity = position.quantity

        # Create order
        order = Order(
            id=f"ORD_{len(self.orders) + 1}",
            symbol=symbol,
            side=OrderSide.SELL,
            type=OrderType.MARKET,
            quantity=quantity,
            price=price,
            status=OrderStatus.FILLED,
            strategy_id=strategy_id,
            timestamp=datetime.now().isoformat(),
            filled_price=price,
            reason=reason
        )

        self.orders.append(order)

        # Calculate P&L
        pnl = (price - position.avg_entry_price) * quantity
        self.cash += price * quantity

        # Track win/loss
        if pnl > 0:
            self.winning_trades += 1

        # Remove position
        del self.positions[symbol]

        self.total_trades += 1

        logger.info(f"✅ SELL {quantity:.2f} {symbol} @ ${price:.2f} | P&L: ${pnl:.2f} | {reason}")

    def update_equity(self):
        """Update equity curve"""
        # Calculate total equity
        positions_value = sum(
            pos.quantity * pos.current_price
            for pos in self.positions.values()
        )

        total_equity = self.cash + positions_value

        self.equity_curve.append({
            "timestamp": datetime.now().isoformat(),
            "equity": total_equity,
            "cash": self.cash,
            "positions_value": positions_value
        })

    def get_state(self) -> Dict:
        """Get current trading state"""
        positions_value = sum(
            pos.quantity * pos.current_price
            for pos in self.positions.values()
        )

        total_equity = self.cash + positions_value
        total_pnl = total_equity - self.initial_capital
        win_rate = (self.winning_trades / self.total_trades * 100) if self.total_trades > 0 else 0

        return {
            "is_running": self.is_running,
            "cash": self.cash,
            "positions_value": positions_value,
            "total_equity": total_equity,
            "total_pnl": total_pnl,
            "pnl_percentage": (total_pnl / self.initial_capital) * 100,
            "total_trades": self.total_trades,
            "winning_trades": self.winning_trades,
            "win_rate": win_rate,
            "positions": [pos.to_dict() for pos in self.positions.values()],
            "recent_orders": [order.to_dict() for order in self.orders[-10:]],
            "equity_curve": self.equity_curve[-100:]  # Last 100 points
        }

    async def stop(self):
        """Stop the trading engine"""
        self.is_running = False
        if self.market_data and self.market_data.ws:
            await self.market_data.ws.close()
        logger.info("🛑 Paper trading engine stopped")


# Global trading engine instance
trading_engine = PaperTradingEngine()
