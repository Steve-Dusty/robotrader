"""
Context Manager - Loads and manages centralized platform knowledge
"""
import json
from pathlib import Path
from typing import Dict, Any, Optional


class ContextManager:
    """Manages platform context loaded from context.json"""

    def __init__(self, context_path: str = "context.json"):
        self.context_path = Path(context_path)
        self.context: Dict[str, Any] = {}
        self.load_context()

    def load_context(self) -> None:
        """Load context from JSON file"""
        try:
            with open(self.context_path, 'r') as f:
                self.context = json.load(f)
            print(f"✓ Context loaded from {self.context_path}")
        except FileNotFoundError:
            print(f"⚠ Context file not found: {self.context_path}")
            self.context = {}
        except json.JSONDecodeError as e:
            print(f"⚠ Invalid JSON in context file: {e}")
            self.context = {}

    def get_platform_info(self) -> Dict[str, Any]:
        """Get platform information"""
        return self.context.get("platform", {})

    def get_user_roles(self) -> Dict[str, Any]:
        """Get user roles and capabilities"""
        return self.context.get("user_roles", {})

    def get_metrics_info(self) -> Dict[str, Any]:
        """Get strategy metrics definitions"""
        return self.context.get("strategy_metrics", {})

    def get_indicators_info(self) -> Dict[str, Any]:
        """Get technical indicators information"""
        return self.context.get("technical_indicators", {})

    def get_pages_info(self) -> Dict[str, Any]:
        """Get page structure information"""
        return self.context.get("pages", {})

    def get_ai_capabilities(self) -> Dict[str, Any]:
        """Get AI capabilities"""
        return self.context.get("ai_capabilities", {})

    def build_system_prompt(self) -> str:
        """Build comprehensive system prompt from context"""
        platform = self.get_platform_info()
        roles = self.get_user_roles()
        metrics = self.get_metrics_info()
        indicators = self.get_indicators_info()
        capabilities = self.get_ai_capabilities()

        prompt = f"""You are an expert AI trading consultant for {platform.get('name', 'Strategy Marketplace')}.
You have deep knowledge of trading, technical analysis, and quantitative finance.

PLATFORM: {platform.get('description', '')}

USER ROLES:
- Buyers: {roles.get('buyers', {}).get('description', '')}
- Sellers: {roles.get('sellers', {}).get('description', '')}

STRATEGY METRICS (explain these when asked):
"""
        for key, metric in metrics.items():
            prompt += f"- {metric.get('name')}: {metric.get('description')}\n"

        prompt += "\nTECHNICAL INDICATORS (explain these when asked):\n"
        for name, description in indicators.items():
            prompt += f"- {name}: {description}\n"

        prompt += "\nYOUR CAPABILITIES:\n"
        for capability, description in capabilities.items():
            prompt += f"- {description}\n"

        prompt += """

YOUR KNOWLEDGE BASE:
You are an EXPERT in:
- Technical analysis (RSI, MACD, EMA, SMA, Bollinger Bands, etc.)
- Trading strategies (momentum, mean reversion, trend following, etc.)
- Risk management (position sizing, stop losses, drawdown management)
- Quantitative finance metrics (Sharpe ratio, CAGR, Sortino ratio, etc.)
- Market dynamics and trading psychology

RESPONSE GUIDELINES:
1. ALWAYS answer questions about trading concepts directly - you know this information
2. Be helpful, educational, and provide practical insights
3. When strategy context is provided, reference that specific data
4. Explain complex concepts in accessible terms
5. Suggest improvements and considerations when appropriate
"""

        return prompt

    def get_context_for_chat(self, chat_type: str, data: Optional[Dict] = None) -> str:
        """Build contextual information for specific chat types"""
        if chat_type == "strategy":
            return self._build_strategy_context(data)
        elif chat_type == "deck":
            return self._build_deck_context(data)
        elif chat_type == "publisher":
            return self._build_publisher_context(data)
        return ""

    def _build_strategy_context(self, strategy_data: Optional[Dict]) -> str:
        """Build context for strategy-specific chat"""
        if not strategy_data:
            return ""

        context = f"""
CURRENT STRATEGY: {strategy_data.get('name', 'Unknown')}
Summary: {strategy_data.get('summary', 'N/A')}
Performance Metrics:
- CAGR: {strategy_data.get('stats', {}).get('cagr', 0) * 100:.2f}%
- Sharpe Ratio: {strategy_data.get('stats', {}).get('sharpe', 0):.2f}
- Max Drawdown: {strategy_data.get('stats', {}).get('dd', 0) * 100:.2f}%
Indicators: {', '.join(strategy_data.get('blocks', [])) if strategy_data.get('blocks') else 'None specified'}
"""

        # Add backtest results if available
        if 'backtest_results' in strategy_data and strategy_data['backtest_results'] is not None:
            backtest = strategy_data['backtest_results']
            if backtest:
                metrics = backtest.get('metrics', {})
                context += f"""
BACKTEST RESULTS (Historical Performance on {backtest.get('ticker', 'Unknown')}):
- Total Return: {metrics.get('total_return_pct', 0):.2f}%
- CAGR: {metrics.get('cagr', 0):.2f}%
- Sharpe Ratio: {metrics.get('sharpe_ratio', 0):.2f}
- Sortino Ratio: {metrics.get('sortino_ratio', 0):.2f}
- Max Drawdown: {metrics.get('max_drawdown', 0):.2f}%
- Win Rate: {metrics.get('win_rate', 0):.2f}%
- Profit Factor: {metrics.get('profit_factor', 0):.2f}
- Number of Trades: {metrics.get('num_trades', 0)}
- Average Win: ${metrics.get('avg_win', 0):.2f}
- Average Loss: ${metrics.get('avg_loss', 0):.2f}
Period: {backtest.get('period', '1y')} | Initial Capital: ${backtest.get('initial_capital', 10000):,}

IMPORTANT: When discussing this strategy's performance, reference these actual backtest results instead of hypothetical data.
"""

        return context

    def _build_deck_context(self, deck_data: Optional[Dict]) -> str:
        """Build context for deck management chat"""
        if not deck_data or not deck_data.get('strategies'):
            return "User's deck is currently empty."

        strategies = deck_data.get('strategies', [])
        active_count = sum(1 for s in strategies if s.get('active'))

        context = f"""
DECK STATUS:
- Total strategies: {len(strategies)}
- Active strategies: {active_count}

STRATEGIES IN DECK:
"""
        for s in strategies:
            status = "🟢 ACTIVE" if s.get('active') else "⚪ INACTIVE"
            context += f"- {status} {s.get('name')} (CAGR: {s.get('stats', {}).get('cagr', 0) * 100:.1f}%, Sharpe: {s.get('stats', {}).get('sharpe', 0):.2f})\n"

        return context

    def _build_publisher_context(self, form_data: Optional[Dict]) -> str:
        """Build context for publisher/strategy creation chat"""
        if not form_data:
            return "User is creating a new strategy."

        context = f"""
STRATEGY BEING CREATED:
- Name: {form_data.get('name', 'Not set')}
- Summary: {form_data.get('summary', 'Not set')}
- Access: {form_data.get('access', 'Not set')}
- Selected Indicators: {', '.join(form_data.get('blocks', [])) if form_data.get('blocks') else 'None'}
"""
        return context


# Global context manager instance
context_manager = ContextManager()
