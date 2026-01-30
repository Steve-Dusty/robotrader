"""
Trading Chat Agent - AI assistant for real-time trading control
User can chat with the agent to modify strategies, check status, adjust parameters
"""
import os
import logging
from typing import Optional, List, Dict, Any
from spoon_ai.agents import SpoonReactAI
from spoon_ai.chat import ChatBot
from spoon_ai.tools import ToolManager
from spoon_ai.tools.base import BaseTool
from pydantic import Field
import json

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


class TradingControlTool(BaseTool):
    """Tool for agent to control trading operations"""

    name: str = "trading_control"
    description: str = """
    Control the live paper trading system.

    Actions:
    - get_status: Get current trading state (equity, positions, P&L)
    - get_strategies: List active strategies
    - modify_strategy: Update strategy parameters (thresholds, indicators)
    - stop_trading: Stop all trading
    - get_performance: Get performance metrics
    """

    # Store reference to paper trader
    paper_trader: Any = Field(default=None, exclude=True)

    def __init__(self, paper_trader_instance, **data):
        super().__init__(**data)
        object.__setattr__(self, 'paper_trader', paper_trader_instance)

    parameters: dict = {
        "type": "object",
        "properties": {
            "action": {
                "type": "string",
                "enum": ["get_status", "get_strategies", "modify_strategy", "stop_trading", "get_performance"],
                "description": "Action to perform"
            },
            "strategy_id": {
                "type": "string",
                "description": "Strategy ID (required for modify_strategy)"
            },
            "modifications": {
                "type": "object",
                "description": "Strategy modifications as JSON (for modify_strategy)"
            }
        },
        "required": ["action"]
    }

    async def execute(
        self,
        action: str,
        strategy_id: Optional[str] = None,
        modifications: Optional[Dict] = None
    ) -> str:
        """Execute trading control action"""

        try:
            if action == "get_status":
                state = self.paper_trader.get_state()
                return json.dumps({
                    "equity": state["total_equity"],
                    "cash": state["cash"],
                    "pnl": state["total_pnl"],
                    "pnl_pct": state["pnl_percentage"],
                    "positions": len(state["positions"]),
                    "trades": state["total_trades"],
                    "win_rate": state["win_rate"],
                    "is_running": state["is_running"]
                }, indent=2)

            elif action == "get_strategies":
                strategies = []
                for strategy in self.paper_trader.strategies:
                    strategies.append({
                        "id": strategy["id"],
                        "name": strategy["name"],
                        "ticker": strategy["ticker"],
                        "active": strategy.get("active", True)
                    })
                return json.dumps(strategies, indent=2)

            elif action == "modify_strategy":
                if not strategy_id or not modifications:
                    return "Error: strategy_id and modifications required"

                # Find strategy
                for i, strategy in enumerate(self.paper_trader.strategies):
                    if strategy["id"] == strategy_id:
                        # Update strategy config
                        config = strategy.get("strategy_config", {})

                        # Apply modifications
                        if "entry_rules" in modifications:
                            config["entry_rules"] = modifications["entry_rules"]
                        if "exit_rules" in modifications:
                            config["exit_rules"] = modifications["exit_rules"]
                        if "risk_management" in modifications:
                            config["risk_management"] = modifications["risk_management"]

                        strategy["strategy_config"] = config
                        self.paper_trader.strategies[i] = strategy

                        logger.info(f"✅ Modified strategy {strategy_id}")
                        return f"Successfully modified strategy {strategy_id}"

                return f"Strategy {strategy_id} not found"

            elif action == "stop_trading":
                await self.paper_trader.stop()
                return "Trading stopped successfully"

            elif action == "get_performance":
                state = self.paper_trader.get_state()
                return json.dumps({
                    "total_return": state["pnl_percentage"],
                    "total_pnl": state["total_pnl"],
                    "total_trades": state["total_trades"],
                    "win_rate": state["win_rate"],
                    "winning_trades": state["winning_trades"],
                    "current_positions": [
                        {
                            "symbol": p["symbol"],
                            "pnl": p["unrealized_pnl"]
                        }
                        for p in state["positions"]
                    ]
                }, indent=2)

            else:
                return f"Unknown action: {action}"

        except Exception as e:
            logger.error(f"Error in trading control: {e}")
            return f"Error: {str(e)}"


class TradingChatAgent:
    """AI chat agent for real-time trading control"""

    def __init__(self, paper_trader_instance, llm_provider: str = "openai"):
        self.llm_provider = llm_provider
        self.paper_trader = paper_trader_instance
        self.agent: Optional[SpoonReactAI] = None
        self._initialize_agent()

    def _initialize_agent(self):
        """Initialize SpoonOS agent with trading control tool"""
        try:
            # Initialize LLM
            llm = ChatBot(
                llm_provider=self.llm_provider,
                model_name=self._get_model_name()
            )

            # Initialize trading control tool
            tools = [TradingControlTool(self.paper_trader)]
            tool_manager = ToolManager(tools)

            # System prompt
            system_prompt = """You are an expert trading assistant helping manage a live paper trading system.

Your role:
- Help users understand their trading performance
- Modify strategy parameters in real-time based on user requests
- Provide insights on positions and trades
- Answer questions about the trading system

Available capabilities:
- Check trading status (equity, P&L, positions)
- View active strategies
- Modify strategy parameters (entry/exit thresholds)
- Stop trading if requested
- Analyze performance metrics

When modifying strategies:
- Explain what you're changing and why
- Use the trading_control tool to make changes
- Confirm changes were successful

Be conversational, helpful, and proactive in suggesting improvements."""

            # Create agent
            self.agent = SpoonReactAI(
                llm=llm,
                available_tools=tool_manager,
                system_prompt=system_prompt,
                max_steps=5,
                name="TradingChatAgent"
            )

            logger.info("✓ Trading Chat Agent initialized")

        except Exception as e:
            logger.error(f"Failed to initialize Trading Chat Agent: {e}")
            raise RuntimeError(f"Failed to initialize agent: {e}")

    def _get_model_name(self) -> str:
        """Get model name based on provider"""
        models = {
            "openai": "gpt-4o-mini",
            "anthropic": "claude-3-5-sonnet-20241022",
            "gemini": "gemini-1.5-pro"
        }
        return models.get(self.llm_provider, "gemini-1.5-pro")

    async def chat(
        self,
        message: str,
        history: Optional[List[Dict]] = None
    ) -> str:
        """
        Chat with the trading agent

        Args:
            message: User's message
            history: Previous chat history (optional)

        Returns:
            Agent's response
        """
        try:
            logger.info(f"💬 User: {message}")

            # Build conversation context
            if history:
                # Include recent history for context
                conversation = "\n".join([
                    f"{'User' if msg['role'] == 'user' else 'Assistant'}: {msg['content']}"
                    for msg in history[-5:]  # Last 5 messages
                ])
                full_prompt = f"Previous conversation:\n{conversation}\n\nUser: {message}"
            else:
                full_prompt = message

            # Run agent
            response = await self.agent.run(full_prompt)

            logger.info(f"🤖 Agent: {response[:100]}...")

            return response

        except Exception as e:
            logger.error(f"Error in chat: {e}")
            return f"Sorry, I encountered an error: {str(e)}"


# Global instance (will be initialized with paper_trader in main.py)
trading_chat_agent = None


def initialize_trading_chat(paper_trader_instance):
    """Initialize the global trading chat agent"""
    global trading_chat_agent
    trading_chat_agent = TradingChatAgent(
        paper_trader_instance,
        llm_provider=os.getenv("LLM_PROVIDER", "openai")
    )
    return trading_chat_agent
