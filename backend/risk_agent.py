"""
SpoonOS Risk Analysis Agent
Continuously monitors web data and adjusts trading parameters dynamically
"""
import asyncio
import logging
from typing import Dict, List, Any, Optional
from datetime import datetime
from spoon_ai.agents import SpoonReactAI
from spoon_ai.chat import ChatBot
from spoon_ai.tools import ToolManager
from tools.desearch_tool import DesearchTool
import os

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


class RiskAnalysisAgent:
    """
    AI agent that monitors market conditions and adjusts risk parameters
    Uses Desearch to gather real-time information from web, news, social media
    """

    def __init__(self, llm_provider: str = "openai"):
        self.llm_provider = llm_provider
        self.agent: Optional[SpoonReactAI] = None
        self.is_running = False
        self.current_market_regime = "neutral"
        self.risk_recommendations = {}
        self.analysis_history = []

        # Initialize SpoonOS agent with Desearch tool
        self._initialize_agent()

    def _initialize_agent(self):
        """Initialize SpoonOS agent for risk analysis"""
        try:
            # Initialize LLM
            llm = ChatBot(
                llm_provider=self.llm_provider,
                model_name=self._get_model_name()
            )

            # Initialize Desearch tool for real-time data
            tools = [DesearchTool()]
            tool_manager = ToolManager(tools)

            # System prompt for risk analysis
            system_prompt = """You are an expert risk management AI for live trading.

Your role:
1. Monitor real-time market news, social sentiment, and economic indicators
2. Analyze market regime (trending, choppy, volatile, calm)
3. Recommend risk parameter adjustments for active trading strategies
4. Detect potential risks (flash crashes, major news events, extreme volatility)

When analyzing risk, consider:
- Recent news and breaking events
- Social media sentiment (Twitter, Reddit, HackerNews)
- Market volatility patterns
- Economic indicators and Fed policy
- Geopolitical events

Output your analysis in this JSON format:
{
  "market_regime": "trending|choppy|volatile|calm",
  "risk_level": "low|medium|high|extreme",
  "recommendations": {
    "position_sizing": 0.5-1.5 (multiplier for position sizes),
    "stop_loss_adjustment": 0.8-1.5 (multiplier for stop losses),
    "should_exit_all": false|true (emergency exit recommendation),
    "avoid_symbols": ["TSLA", ...] (symbols to avoid),
    "preferred_markets": ["stocks", "crypto", "forex"]
  },
  "reasoning": "Brief explanation of analysis"
}

Use the desearch tool to gather current market information before each analysis."""

            # Create SpoonReactAI agent
            self.agent = SpoonReactAI(
                llm=llm,
                available_tools=tool_manager,
                system_prompt=system_prompt,
                max_steps=3,
                name="RiskAnalysisAgent"
            )

            logger.info("✓ Risk Analysis Agent initialized successfully")

        except Exception as e:
            logger.error(f"Failed to initialize Risk Analysis Agent: {e}")
            raise RuntimeError(f"Failed to initialize agent: {e}")

    def _get_model_name(self) -> str:
        """Get model name based on provider"""
        models = {
            "openai": "gpt-4o-mini",
            "anthropic": "claude-3-5-sonnet-20241022",
            "gemini": "gemini-1.5-pro"
        }
        return models.get(self.llm_provider, "gemini-1.5-pro")

    async def start_monitoring(self, interval_minutes: int = 15):
        """
        Start continuous risk monitoring
        Runs analysis every N minutes
        """
        self.is_running = True
        logger.info(f"🤖 Risk monitoring started (interval: {interval_minutes} min)")

        while self.is_running:
            try:
                # Run risk analysis
                await self.analyze_market_conditions()

                # Wait before next analysis
                await asyncio.sleep(interval_minutes * 60)

            except Exception as e:
                logger.error(f"Error in risk monitoring: {e}")
                await asyncio.sleep(60)  # Wait 1 min before retry

    async def analyze_market_conditions(self) -> Dict[str, Any]:
        """
        Run comprehensive market analysis using AI + web search
        Returns risk recommendations
        """
        try:
            logger.info("🔍 Running market risk analysis...")

            # Build analysis prompt
            prompt = """Analyze current market conditions for trading risk management.

Use the desearch tool to search for:
1. "Breaking market news today stock market crypto"
2. "Market volatility VIX fear index latest"
3. "Twitter sentiment stock market crypto today"

Based on the current information, provide your risk analysis in JSON format.
Include specific recommendations for position sizing, stop losses, and market selection."""

            # Run agent analysis with web search
            response = await self.agent.run(prompt)

            # Parse JSON response
            import json
            try:
                # Extract JSON from response (agent might add text)
                response_clean = response.strip()
                if "```json" in response_clean:
                    response_clean = response_clean.split("```json")[1].split("```")[0]
                elif "```" in response_clean:
                    response_clean = response_clean.split("```")[1].split("```")[0]

                analysis = json.loads(response_clean)
            except json.JSONDecodeError:
                logger.warning("Could not parse agent response as JSON, using default")
                analysis = {
                    "market_regime": "neutral",
                    "risk_level": "medium",
                    "recommendations": {
                        "position_sizing": 1.0,
                        "stop_loss_adjustment": 1.0,
                        "should_exit_all": False,
                        "avoid_symbols": [],
                        "preferred_markets": ["stocks", "crypto"]
                    },
                    "reasoning": "Fallback analysis due to parsing error"
                }

            # Store analysis
            self.current_market_regime = analysis.get("market_regime", "neutral")
            self.risk_recommendations = analysis.get("recommendations", {})

            # Add to history
            self.analysis_history.append({
                "timestamp": datetime.now().isoformat(),
                "analysis": analysis
            })

            # Keep only last 50 analyses
            if len(self.analysis_history) > 50:
                self.analysis_history = self.analysis_history[-50:]

            logger.info(f"✅ Risk Analysis: {analysis.get('market_regime')} market, {analysis.get('risk_level')} risk")
            logger.info(f"   Position sizing: {self.risk_recommendations.get('position_sizing', 1.0)}x")

            return analysis

        except Exception as e:
            logger.error(f"Error analyzing market conditions: {e}")
            return {
                "market_regime": "unknown",
                "risk_level": "medium",
                "recommendations": {
                    "position_sizing": 1.0,
                    "stop_loss_adjustment": 1.0,
                    "should_exit_all": False,
                    "avoid_symbols": [],
                    "preferred_markets": ["stocks"]
                },
                "reasoning": f"Error: {str(e)}"
            }

    def get_position_size_multiplier(self) -> float:
        """Get current position sizing multiplier based on risk analysis"""
        return self.risk_recommendations.get("position_sizing", 1.0)

    def get_stop_loss_multiplier(self) -> float:
        """Get stop loss adjustment multiplier"""
        return self.risk_recommendations.get("stop_loss_adjustment", 1.0)

    def should_avoid_symbol(self, symbol: str) -> bool:
        """Check if symbol should be avoided based on risk analysis"""
        avoid_list = self.risk_recommendations.get("avoid_symbols", [])
        return symbol in avoid_list

    def should_emergency_exit(self) -> bool:
        """Check if emergency exit is recommended"""
        return self.risk_recommendations.get("should_exit_all", False)

    def get_state(self) -> Dict[str, Any]:
        """Get current risk agent state"""
        return {
            "is_running": self.is_running,
            "current_market_regime": self.current_market_regime,
            "risk_recommendations": self.risk_recommendations,
            "recent_analyses": self.analysis_history[-5:],  # Last 5 analyses
        }

    async def stop(self):
        """Stop risk monitoring"""
        self.is_running = False
        logger.info("🛑 Risk monitoring stopped")


# Global risk agent instance
risk_agent = RiskAnalysisAgent(llm_provider=os.getenv("LLM_PROVIDER", "openai"))
