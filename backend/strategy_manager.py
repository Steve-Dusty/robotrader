"""
Intelligent Strategy Manager
- Evaluates strategy performance in real-time
- Rotates strategies based on market conditions
- Integrates risk analysis for dynamic switching
"""
import asyncio
import logging
from typing import Dict, List, Any
from datetime import datetime, timedelta
import json

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


class StrategyManager:
    """
    Manages strategy rotation based on performance and market conditions
    """

    def __init__(self, paper_trader, risk_agent):
        self.paper_trader = paper_trader
        self.risk_agent = risk_agent
        self.available_strategies = []  # All strategies from deck
        self.performance_history = {}  # strategy_id -> performance metrics
        self.rotation_log = []
        self.is_running = False

    def load_available_strategies(self, all_strategies: List[Dict]):
        """Load all strategies from user's deck (active + inactive)"""
        self.available_strategies = all_strategies
        logger.info(f"✓ Loaded {len(all_strategies)} available strategies")

    async def start_monitoring(self, evaluation_interval_minutes: int = 5):
        """
        Start continuous strategy evaluation and rotation
        Runs every N minutes
        """
        self.is_running = True
        logger.info(f"🔄 Strategy rotation started (interval: {evaluation_interval_minutes} min)")

        while self.is_running:
            try:
                # Run strategy evaluation
                await self.evaluate_and_rotate()

                # Wait before next evaluation
                await asyncio.sleep(evaluation_interval_minutes * 60)

            except Exception as e:
                logger.error(f"Error in strategy monitoring: {e}")
                await asyncio.sleep(60)

    async def evaluate_and_rotate(self):
        """
        Evaluate current strategies and rotate if needed
        """
        logger.info("📊 Evaluating strategies for rotation...")

        # Get current state
        state = self.paper_trader.get_state()
        active_strategies = self.paper_trader.strategies

        if not active_strategies:
            logger.info("No active strategies to evaluate")
            return

        # Get market conditions from risk agent
        market_analysis = await self.risk_agent.analyze_market_conditions()
        market_regime = market_analysis.get("market_regime", "neutral")
        risk_level = market_analysis.get("risk_level", "medium")

        logger.info(f"🌍 Market: {market_regime} | Risk: {risk_level}")

        # Evaluate each active strategy
        for strategy in active_strategies:
            strategy_id = strategy["id"]

            # Calculate strategy performance
            performance = self.calculate_strategy_performance(strategy_id, state)

            # Store performance history
            if strategy_id not in self.performance_history:
                self.performance_history[strategy_id] = []

            self.performance_history[strategy_id].append({
                "timestamp": datetime.now().isoformat(),
                "performance": performance
            })

            # Check if strategy should be rotated
            should_rotate = self.should_rotate_strategy(
                strategy,
                performance,
                market_regime,
                risk_level
            )

            if should_rotate:
                await self.rotate_strategy(strategy, market_regime, performance)

    def calculate_strategy_performance(self, strategy_id: str, state: Dict) -> Dict:
        """Calculate performance metrics for a strategy"""

        # Get orders for this strategy
        strategy_orders = [
            o for o in state["recent_orders"]
            if o.get("strategy_id") == strategy_id
        ]

        # Get positions for this strategy
        strategy_positions = [
            p for p in state["positions"]
            if p.get("strategy_id") == strategy_id
        ]

        # Calculate metrics
        buy_orders = [o for o in strategy_orders if o["side"] == "buy"]
        sell_orders = [o for o in strategy_orders if o["side"] == "sell"]

        # Calculate P&L for this strategy
        strategy_pnl = 0.0
        winning_trades = 0

        for sell in sell_orders:
            # Find matching buy
            matching_buys = [
                b for b in buy_orders
                if b["symbol"] == sell["symbol"] and b["timestamp"] < sell["timestamp"]
            ]
            if matching_buys:
                buy = matching_buys[-1]
                pnl = (sell["price"] - buy["price"]) * sell["quantity"]
                strategy_pnl += pnl
                if pnl > 0:
                    winning_trades += 1

        # Add unrealized P&L from open positions
        for pos in strategy_positions:
            strategy_pnl += pos.get("unrealized_pnl", 0)

        total_trades = len(sell_orders)
        win_rate = (winning_trades / total_trades * 100) if total_trades > 0 else 0

        return {
            "total_pnl": strategy_pnl,
            "total_trades": total_trades,
            "winning_trades": winning_trades,
            "win_rate": win_rate,
            "open_positions": len(strategy_positions)
        }

    def should_rotate_strategy(
        self,
        strategy: Dict,
        performance: Dict,
        market_regime: str,
        risk_level: str
    ) -> bool:
        """Determine if strategy should be rotated"""

        # Rotation criteria:

        # 1. Poor performance (win rate < 40% and had at least 5 trades)
        if performance["total_trades"] >= 5 and performance["win_rate"] < 40:
            logger.info(f"⚠️ Strategy {strategy['name']} has low win rate: {performance['win_rate']:.1f}%")
            return True

        # 2. Large losses (down more than 5%)
        if performance["total_pnl"] < -5000:  # $5k loss
            logger.info(f"⚠️ Strategy {strategy['name']} has large losses: ${performance['total_pnl']:.2f}")
            return True

        # 3. Market regime mismatch
        strategy_type = self.infer_strategy_type(strategy)

        # Trend-following strategies should be rotated out in choppy markets
        if strategy_type == "trend_following" and market_regime == "choppy":
            logger.info(f"⚠️ Trend strategy {strategy['name']} in choppy market")
            return True

        # Mean reversion strategies should be rotated out in trending markets
        if strategy_type == "mean_reversion" and market_regime == "trending":
            logger.info(f"⚠️ Mean reversion strategy {strategy['name']} in trending market")
            return True

        # 4. High risk environment and strategy has open positions
        if risk_level == "extreme" and performance["open_positions"] > 0:
            logger.info(f"⚠️ High risk environment, rotating {strategy['name']}")
            return True

        return False

    def infer_strategy_type(self, strategy: Dict) -> str:
        """Infer strategy type from its config"""
        config = strategy.get("strategy_config", {})
        entry_rules = config.get("entry_rules", {})
        conditions = entry_rules.get("conditions", [])

        # Look for MACD/EMA = trend following
        for condition in conditions:
            indicator = condition.get("indicator", "")
            if indicator in ["MACD", "EMA", "SMA"]:
                return "trend_following"

        # Look for RSI/Bollinger = mean reversion
        for condition in conditions:
            indicator = condition.get("indicator", "")
            if indicator in ["RSI", "BB", "Bollinger"]:
                return "mean_reversion"

        return "unknown"

    async def rotate_strategy(self, old_strategy: Dict, market_regime: str, performance: Dict):
        """
        Rotate out old strategy and activate a better one
        """
        logger.info(f"🔄 Rotating strategy: {old_strategy['name']}")

        # Close all positions for this strategy
        await self.close_strategy_positions(old_strategy)

        # Find best replacement strategy
        replacement = self.find_best_replacement(market_regime, old_strategy)

        if replacement:
            # Deactivate old strategy
            for i, strategy in enumerate(self.paper_trader.strategies):
                if strategy["id"] == old_strategy["id"]:
                    self.paper_trader.strategies.pop(i)
                    break

            # Activate new strategy
            replacement["active"] = True
            self.paper_trader.strategies.append(replacement)

            # Log rotation
            rotation_event = {
                "timestamp": datetime.now().isoformat(),
                "rotated_out": {
                    "id": old_strategy["id"],
                    "name": old_strategy["name"],
                    "performance": performance
                },
                "rotated_in": {
                    "id": replacement["id"],
                    "name": replacement["name"],
                    "reason": f"Better fit for {market_regime} market"
                },
                "market_regime": market_regime
            }

            self.rotation_log.append(rotation_event)

            logger.info(f"✅ Rotated to: {replacement['name']} (better for {market_regime} market)")

        else:
            logger.warning("No suitable replacement strategy found")

    async def close_strategy_positions(self, strategy: Dict):
        """Close all positions for a strategy"""
        state = self.paper_trader.get_state()

        for position in state["positions"]:
            if position.get("strategy_id") == strategy["id"]:
                symbol = position["symbol"]
                price = position["current_price"]

                # Execute sell
                self.paper_trader.execute_sell(
                    symbol,
                    strategy["id"],
                    price
                )

                logger.info(f"🔴 Closed position: {symbol} (strategy rotation)")

    def find_best_replacement(self, market_regime: str, old_strategy: Dict) -> Dict:
        """Find best replacement strategy based on market regime"""

        # Filter available strategies (not currently active)
        active_ids = [s["id"] for s in self.paper_trader.strategies]
        available = [
            s for s in self.available_strategies
            if s["id"] not in active_ids and s["id"] != old_strategy["id"]
        ]

        if not available:
            return None

        # Score each strategy based on market fit
        scored_strategies = []

        for strategy in available:
            strategy_type = self.infer_strategy_type(strategy)
            score = 0

            # Prefer trend-following in trending markets
            if market_regime == "trending" and strategy_type == "trend_following":
                score += 10

            # Prefer mean-reversion in choppy markets
            if market_regime == "choppy" and strategy_type == "mean_reversion":
                score += 10

            # Prefer balanced strategies in volatile markets
            if market_regime == "volatile" and strategy_type == "unknown":
                score += 5

            # Check historical performance
            if strategy["id"] in self.performance_history:
                history = self.performance_history[strategy["id"]]
                if history:
                    avg_win_rate = sum(h["performance"]["win_rate"] for h in history) / len(history)
                    score += avg_win_rate / 10  # Add 0-10 points based on win rate

            scored_strategies.append((strategy, score))

        # Sort by score
        scored_strategies.sort(key=lambda x: x[1], reverse=True)

        # Return best strategy
        if scored_strategies:
            best_strategy = scored_strategies[0][0]
            logger.info(f"📈 Best replacement: {best_strategy['name']} (score: {scored_strategies[0][1]:.1f})")
            return best_strategy

        return None

    def get_rotation_history(self) -> List[Dict]:
        """Get rotation event history"""
        return self.rotation_log[-20:]  # Last 20 rotations

    async def stop(self):
        """Stop strategy monitoring"""
        self.is_running = False
        logger.info("🛑 Strategy rotation stopped")


# Global instance
strategy_manager = None


def initialize_strategy_manager(paper_trader, risk_agent):
    """Initialize global strategy manager"""
    global strategy_manager
    strategy_manager = StrategyManager(paper_trader, risk_agent)
    return strategy_manager
