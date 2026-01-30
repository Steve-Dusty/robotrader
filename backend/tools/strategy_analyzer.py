"""
Strategy Analyzer Tool - SpoonOS Tool for converting strategy inputs to backtest JSON
Uses OpenAI to intelligently generate trading rules
"""
from spoon_ai.tools.base import BaseTool
from typing import Dict, Any, List, Optional
import json
import os
from pydantic import Field
import openai


class StrategyAnalyzerTool(BaseTool):
    """
    Analyzes strategy configuration and generates comprehensive backtest JSON using SpoonOS LLM.

    This tool takes technical indicators, additional details, and ticker information,
    uses SpoonOS with Context7 to intelligently interpret the strategy description,
    and converts them into a structured JSON format that the backtesting engine can use.
    """

    name: str = "strategy_analyzer"
    description: str = """
    Analyzes trading strategy inputs and generates a comprehensive backtest configuration JSON using AI.
    Takes technical indicators, custom blocks, strategy notes, and ticker information,
    uses SpoonOS LLM to intelligently interpret the user's strategy intent,
    then produces entry/exit rules, position sizing, risk parameters, and timeframe recommendations.
    """

    # OpenAI client for direct API calls
    openai_client: Optional[Any] = Field(default=None, exclude=True)

    def __init__(self, **data):
        super().__init__(**data)
        # Initialize OpenAI client directly to avoid SpoonOS tool_choice issues
        openai.api_key = os.getenv("OPENAI_API_KEY")
        object.__setattr__(self, 'openai_client', openai.AsyncOpenAI(api_key=os.getenv("OPENAI_API_KEY")))

    parameters: dict = {
        "type": "object",
        "properties": {
            "name": {
                "type": "string",
                "description": "Strategy name"
            },
            "ticker": {
                "type": "string",
                "description": "Stock ticker symbol (e.g., SPY, AAPL, BTC-USD)"
            },
            "indicators": {
                "type": "array",
                "items": {"type": "string"},
                "description": "List of technical indicators (RSI, MACD, EMA, SMA, Bollinger, Custom)"
            },
            "custom_block": {
                "type": "string",
                "description": "Custom indicator or strategy description"
            },
            "notes": {
                "type": "string",
                "description": "Additional strategy notes and logic"
            },
            "summary": {
                "type": "string",
                "description": "Brief strategy summary"
            }
        },
        "required": ["name", "ticker", "indicators"]
    }

    async def execute(
        self,
        name: str,
        ticker: str,
        indicators: List[str],
        custom_block: str = "",
        notes: str = "",
        summary: str = ""
    ) -> str:
        """
        Generate backtest configuration JSON from strategy inputs using SpoonOS LLM.

        Uses AI to intelligently interpret the user's strategy description and generate
        appropriate entry/exit rules, risk parameters, and position sizing.

        Returns:
            JSON string with entry/exit rules, position sizing, and risk parameters
        """

        # Detect if this is a research paper (long notes field)
        is_research_paper = len(notes) > 1000

        # Build comprehensive prompt for SpoonOS
        if is_research_paper:
            prompt = f"""Extract trading strategy from research paper and convert to JSON.

RESEARCH PAPER:
{notes[:10000]}

TASK: Read the paper and extract the strategy (RSI, MACD, etc.) then output ONLY the JSON below with NO text before or after.

Use these condition formats:
- RSI: {{"indicator": "RSI", "condition": "less_than", "threshold": 40}}
- MACD: {{"indicator": "MACD", "condition": "crossover_above", "threshold": 0}}

OUTPUT ONLY THIS JSON STRUCTURE:
{{
  "strategy_name": "{name}",
  "ticker": "{ticker}",
  "indicators_used": ["RSI"],
  "entry_rules": {{
    "conditions": [
      {{"indicator": "RSI", "condition": "less_than", "threshold": 40, "description": "RSI oversold"}}
    ],
    "logic": "OR"
  }},
  "exit_rules": {{
    "conditions": [
      {{"indicator": "RSI", "condition": "greater_than", "threshold": 60, "description": "RSI neutral"}}
    ],
    "logic": "OR"
  }},
  "risk_management": {{
    "stop_loss_percentage": 0.03,
    "take_profit_percentage": 0.06,
    "trailing_stop": false
  }},
  "position_sizing": {{
    "type": "fixed_percentage",
    "allocation": 1.0,
    "max_positions": 1
  }}
}}

NO TEXT BEFORE OR AFTER THE JSON:"""
        else:
            prompt = f"""You are an expert quantitative trading strategy analyst. Generate a backtest configuration that will produce MULTIPLE TRADES (at least 5-10 trades) for demonstration purposes.

STRATEGY DETAILS:
- Name: {name}
- Ticker: {ticker}
- Summary: {summary if summary else 'Not provided'}
- Technical Indicators: {', '.join(indicators) if indicators else 'None specified'}
- Custom Indicator/Logic: {custom_block if custom_block else 'None'}
- Strategy Notes: {notes if notes else 'None'}

CRITICAL REQUIREMENTS FOR DEMO:
- Use LIBERAL/RELAXED thresholds to generate MORE trades (not strict thresholds)
- Use "OR" logic for entry rules (not "AND") to make entries easier to trigger
- For RSI: Use thresholds like RSI < 40 (not 30) for entries to get more signals
- For MACD: Use crossover signals alone without additional conditions
- The strategy should generate 5-15 trades in a 1-year backtest for a good demo

TASK:
Generate a JSON configuration optimized for ACTIVE TRADING to show interesting backtest results:

1. **entry_rules**: Make these LIBERAL to generate trades frequently
   - Use SINGLE conditions or "OR" logic (not "AND")
   - Use relaxed thresholds (RSI < 45 instead of < 30)
   - Use conditions like: "less_than", "greater_than", "crossover", "crossover_below"
   - Format: {{"conditions": [...], "logic": "OR"}}

2. **exit_rules**: ONLY use technical indicator signals for exits
   - DO NOT include "Profit Target" or "Stop Loss" as conditions (these are handled by risk_management)
   - Use indicator-based exits like RSI > 60, MACD bearish crossover, etc.
   - Format: {{"conditions": [...], "logic": "OR"}}

3. **risk_management**: Moderate risk for active trading
   - stop_loss_percentage: 0.03 (3%)
   - take_profit_percentage: 0.06 (6%)

4. **position_sizing**: Full allocation per trade

OUTPUT ONLY THE JSON. No explanations. The JSON structure must be:
{{
  "strategy_name": "{name}",
  "ticker": "{ticker}",
  "indicators_used": {json.dumps(indicators)},
  "entry_rules": {{
    "conditions": [
      {{"indicator": "RSI", "condition": "less_than", "threshold": 45, "description": "RSI below 45"}},
      {{"indicator": "MACD", "condition": "crossover", "threshold": null, "description": "MACD bullish crossover"}}
    ],
    "logic": "OR"
  }},
  "exit_rules": {{
    "conditions": [
      {{"indicator": "RSI", "condition": "greater_than", "threshold": 60, "description": "RSI above 60"}},
      {{"indicator": "MACD", "condition": "crossover_below", "threshold": null, "description": "MACD bearish crossover"}}
    ],
    "logic": "OR"
  }},
  "risk_management": {{
    "stop_loss_percentage": 0.02,
    "take_profit_percentage": 0.05,
    "trailing_stop": false
  }},
  "position_sizing": {{
    "type": "fixed_percentage",
    "allocation": 1.0,
    "max_positions": 1
  }}
}}
"""

        # Use OpenAI directly to generate intelligent rules
        print(f"🤖 Using OpenAI to analyze strategy: {name}")
        completion = await self.openai_client.chat.completions.create(
            model=os.getenv("MODEL_NAME", "gpt-4o-mini"),
            messages=[{"role": "user", "content": prompt}],
            temperature=0.7
        )
        response = completion.choices[0].message.content

        # Extract JSON from response (LLM might add markdown formatting)
        response = response.strip()
        if response.startswith("```json"):
            response = response[7:]
        if response.startswith("```"):
            response = response[3:]
        if response.endswith("```"):
            response = response[:-3]
        response = response.strip()

        print(f"✅ OpenAI generated strategy rules")

        # Validate it's valid JSON
        try:
            config = json.loads(response)
            return json.dumps(config, indent=2)
        except json.JSONDecodeError as e:
            print(f"❌ LLM response was not valid JSON: {e}")
            print(f"Response: {response}")
            # Fallback to hardcoded rules
            return self._generate_fallback_config(name, ticker, indicators, custom_block, notes, summary)

    def _generate_fallback_config(
        self, name: str, ticker: str, indicators: List[str],
        custom_block: str, notes: str, summary: str
    ) -> str:
        """Generate fallback configuration if LLM fails"""
        print("⚠️ Using fallback configuration generation")

        entry_rules = self._generate_entry_rules(indicators, notes)
        exit_rules = self._generate_exit_rules(indicators, notes)
        risk_params = self._generate_risk_parameters(indicators)

        backtest_config = {
            "strategy_name": name,
            "ticker": ticker,
            "indicators_used": indicators,
            "entry_rules": entry_rules,
            "exit_rules": exit_rules,
            "position_sizing": {
                "type": "fixed_percentage",
                "allocation": 1.0,
                "max_positions": 1
            },
            "risk_management": risk_params,
            "custom_logic": custom_block if custom_block else None,
            "notes": notes if notes else None
        }

        return json.dumps(backtest_config, indent=2)

    def _build_strategy_context(
        self, name: str, ticker: str, indicators: List[str],
        custom_block: str, notes: str, summary: str
    ) -> str:
        """Build contextual information for strategy"""
        return f"""
Strategy: {name}
Ticker: {ticker}
Summary: {summary}
Indicators: {', '.join(indicators)}
Custom Logic: {custom_block or 'None'}
Notes: {notes or 'None'}
"""

    def _generate_entry_rules(self, indicators: List[str], notes: str) -> Dict[str, Any]:
        """Generate entry rules based on indicators"""
        rules = {
            "conditions": [],
            "logic": "AND"  # All conditions must be true
        }

        # RSI-based entries
        if "RSI" in indicators:
            rules["conditions"].append({
                "indicator": "RSI",
                "period": 14,
                "condition": "less_than",
                "threshold": 30,
                "description": "RSI oversold signal"
            })

        # MACD-based entries
        if "MACD" in indicators:
            rules["conditions"].append({
                "indicator": "MACD",
                "condition": "bullish_crossover",
                "description": "MACD line crosses above signal line"
            })

        # EMA-based entries
        if "EMA" in indicators:
            rules["conditions"].append({
                "indicator": "EMA",
                "short_period": 20,
                "long_period": 50,
                "condition": "golden_cross",
                "description": "Short EMA crosses above long EMA"
            })

        # SMA-based entries
        if "SMA" in indicators:
            rules["conditions"].append({
                "indicator": "SMA",
                "period": 20,
                "condition": "price_above",
                "description": "Price closes above SMA"
            })

        # Bollinger Bands entries
        if "Bollinger" in indicators:
            rules["conditions"].append({
                "indicator": "BB",
                "condition": "price_below_lower",
                "description": "Price touches lower Bollinger Band"
            })

        # Parse notes for additional context
        if notes and "buy" in notes.lower():
            rules["additional_context"] = notes

        return rules

    def _generate_exit_rules(self, indicators: List[str], notes: str) -> Dict[str, Any]:
        """Generate exit rules based on indicators"""
        rules = {
            "conditions": [],
            "logic": "OR"  # Any condition triggers exit
        }

        # RSI-based exits
        if "RSI" in indicators:
            rules["conditions"].append({
                "indicator": "RSI",
                "period": 14,
                "condition": "greater_than",
                "threshold": 70,
                "description": "RSI overbought signal"
            })

        # MACD-based exits
        if "MACD" in indicators:
            rules["conditions"].append({
                "indicator": "MACD",
                "condition": "bearish_crossover",
                "description": "MACD line crosses below signal line"
            })

        # EMA-based exits
        if "EMA" in indicators:
            rules["conditions"].append({
                "indicator": "EMA",
                "short_period": 20,
                "long_period": 50,
                "condition": "death_cross",
                "description": "Short EMA crosses below long EMA"
            })

        # SMA-based exits
        if "SMA" in indicators:
            rules["conditions"].append({
                "indicator": "SMA",
                "period": 20,
                "condition": "price_below",
                "description": "Price closes below SMA"
            })

        # Bollinger Bands exits
        if "Bollinger" in indicators:
            rules["conditions"].append({
                "indicator": "BB",
                "condition": "price_above_upper",
                "description": "Price touches upper Bollinger Band"
            })

        # Parse notes for additional context
        if notes and "sell" in notes.lower():
            rules["additional_context"] = notes

        return rules

    def _generate_risk_parameters(self, indicators: List[str]) -> Dict[str, Any]:
        """Generate risk management parameters"""
        # More conservative with more indicators (diversified signal)
        num_indicators = len(indicators)

        if num_indicators >= 3:
            stop_loss = 0.03  # 3%
            take_profit = 0.08  # 8%
        elif num_indicators == 2:
            stop_loss = 0.025  # 2.5%
            take_profit = 0.06  # 6%
        else:
            stop_loss = 0.02  # 2%
            take_profit = 0.05  # 5%

        return {
            "stop_loss_percentage": stop_loss,
            "take_profit_percentage": take_profit,
            "trailing_stop": False,
            "max_position_size": 1.0,
            "risk_per_trade": 0.02  # Risk 2% of capital per trade
        }

    def _recommend_timeframe(self, indicators: List[str]) -> str:
        """Recommend optimal timeframe based on indicators"""
        # MACD and EMA are better for medium-term
        if "MACD" in indicators or "EMA" in indicators:
            return "1d"  # Daily
        # RSI can work on shorter timeframes
        elif "RSI" in indicators:
            return "1h"  # Hourly
        # Default to daily
        else:
            return "1d"

    def _analyze_market_conditions(self, indicators: List[str], notes: str) -> Dict[str, str]:
        """Analyze suitable market conditions for this strategy"""
        conditions = {
            "best_suited_for": "",
            "avoid_during": "",
            "market_regime": ""
        }

        # Trend-following indicators
        if "MACD" in indicators or "EMA" in indicators:
            conditions["best_suited_for"] = "Trending markets with clear directional bias"
            conditions["avoid_during"] = "Choppy, sideways markets"
            conditions["market_regime"] = "Trend-following"

        # Mean reversion indicators
        if "RSI" in indicators or "Bollinger" in indicators:
            conditions["best_suited_for"] = "Range-bound markets with defined support/resistance"
            conditions["avoid_during"] = "Strong trending markets"
            conditions["market_regime"] = "Mean-reversion"

        # Mixed strategy
        if len(indicators) >= 3:
            conditions["market_regime"] = "Adaptive - combines trend and mean reversion"

        # Parse notes for market conditions
        if notes:
            if "trend" in notes.lower():
                conditions["market_regime"] = "Trend-following"
            elif "reversi" in notes.lower() or "bounce" in notes.lower():
                conditions["market_regime"] = "Mean-reversion"

        return conditions
