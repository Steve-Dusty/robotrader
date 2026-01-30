"""
SpoonOS Agent Setup - AI agent for strategy marketplace chat
Uses direct LLM calls for knowledge-based questions, ReAct agent only for real-time search
"""
import os
import logging
import re
from typing import Optional, List, Dict, Any
from context import context_manager

# Note: SpoonOS installation required - see requirements.txt
try:
    from spoon_ai.agents import SpoonReactAI
    from spoon_ai.chat import ChatBot
    from spoon_ai.tools import ToolManager
    SPOON_AVAILABLE = True
except ImportError:
    SPOON_AVAILABLE = False
    print("⚠ SpoonOS not installed")


logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


class StrategyMarketplaceAgent:
    """AI Agent for strategy marketplace interactions"""

    # Keywords that indicate the user wants real-time/news information
    REALTIME_KEYWORDS = [
        "latest", "recent", "news", "today", "current price", "happening now",
        "breaking", "update", "this week", "this month", "right now"
    ]

    def __init__(self, llm_provider: str = "openai"):
        self.llm_provider = llm_provider
        self.fallback_mode = not SPOON_AVAILABLE
        self.chatbot = None  # Direct LLM chatbot

        if not SPOON_AVAILABLE:
            raise RuntimeError("SpoonOS not installed. Run: pip install spoon-ai")

        # Initialize direct chatbot for knowledge-based queries
        self._init_chatbot()

    def _init_chatbot(self):
        """Initialize direct ChatBot for knowledge-based queries"""
        try:
            system_prompt = context_manager.build_system_prompt()
            self.chatbot = ChatBot(
                llm_provider=self.llm_provider,
                model_name=self._get_model_name(),
                system_message=system_prompt
            )
            logger.info("✓ Direct ChatBot initialized for knowledge queries")
        except Exception as e:
            logger.error(f"Failed to initialize ChatBot: {e}")
            self.chatbot = None

    def _needs_realtime_search(self, message: str) -> bool:
        """Check if the query requires real-time search (news, current events)"""
        message_lower = message.lower()
        for keyword in self.REALTIME_KEYWORDS:
            if keyword in message_lower:
                return True
        return False

    def _create_agent_instance(self) -> Any:
        """Create a new SpoonOS agent instance for each request"""
        try:
            # Get system prompt from context
            base_prompt = context_manager.build_system_prompt()

            # Enhanced system prompt to use tools wisely
            system_prompt = f"""You are an expert AI trading consultant for the Strategy Marketplace platform.

{base_prompt}

CRITICAL INSTRUCTIONS - READ CAREFULLY:

1. ANSWER DIRECTLY for these topics - do NOT use any tools:
   - Trading concepts (RSI, MACD, EMA, SMA, Bollinger Bands, momentum, trend following, etc.)
   - Technical indicators and how they work
   - Strategy explanations and analysis
   - Risk management concepts
   - Platform features and how to use them
   - General finance and trading education
   - Questions about strategies in the current context

2. ONLY use the Desearch tool when the user EXPLICITLY asks for:
   - "Latest news" or "recent news" about something
   - "Current price" of an asset
   - "What happened today" in markets
   - Real-time or breaking information
   - Specific recent events

3. When answering:
   - Be helpful, informative, and educational
   - Provide practical insights
   - Use your knowledge - you know trading concepts thoroughly
   - Reference the strategy context when relevant
   - Keep responses clear and actionable

EXAMPLES:
User: "What is RSI?" -> Answer directly explaining RSI
User: "Explain this strategy's performance" -> Answer using the context provided
User: "How does MACD work?" -> Answer directly explaining MACD
User: "What's the latest Bitcoin news?" -> Use Desearch tool
User: "What happened in the market today?" -> Use Desearch tool

Remember: You are an EXPERT. You KNOW trading concepts. Answer confidently and helpfully.
"""

            # Initialize ChatBot (LLM)
            llm = ChatBot(
                llm_provider=self.llm_provider,
                model_name=self._get_model_name()
            )

            # Import and initialize tools
            from tools import DesearchTool

            # Initialize tool manager with Desearch for real-time information
            tools = [DesearchTool()]
            tool_manager = ToolManager(tools)

            # Create SpoonReactAI agent with limited steps
            agent = SpoonReactAI(
                llm=llm,
                available_tools=tool_manager,
                system_prompt=system_prompt,
                max_steps=2,  # Reduced from 5 to 2 - prevents multiple research layers
                name=f"StrategyMarketplaceAgent_{id(self)}"
            )

            return agent

        except Exception as e:
            logging.error(f"Failed to create SpoonOS agent: {e}")
            raise RuntimeError(f"Failed to create SpoonOS agent: {e}")

    def _get_model_name(self) -> str:
        """Get model name based on provider"""
        models = {
            "openai": "gpt-4o-mini",
            "anthropic": "claude-3-5-sonnet-20241022",
            "gemini": "gemini-1.5-pro"
        }
        return models.get(self.llm_provider, "gpt-4o-mini")

    async def chat(
        self,
        message: str,
        chat_type: str = "general",
        context_data: Optional[Dict] = None,
        history: Optional[List[Dict]] = None  # Reserved for future use
    ) -> str:
        """
        Process chat message with context

        Uses hybrid approach:
        - Direct LLM for knowledge-based questions (RSI, strategies, platform, etc.)
        - ReAct agent with tools only for real-time search (news, current events)

        Args:
            message: User's message
            chat_type: Type of chat (general, strategy, deck, publisher)
            context_data: Additional context data (strategy info, deck data, etc)
            history: Chat history

        Returns:
            AI response
        """
        # Build contextual prompt
        contextual_info = context_manager.get_context_for_chat(chat_type, context_data)

        # Combine context and message
        full_prompt = f"{contextual_info}\n\nUSER QUESTION: {message}" if contextual_info else message

        if self.fallback_mode:
            raise RuntimeError("SpoonOS agent not available. Please install spoon-ai and configure API keys.")

        # Decide: use direct LLM or ReAct agent with tools
        if self._needs_realtime_search(message):
            # Use ReAct agent for real-time queries that need search
            logger.info(f"🔍 Using ReAct agent for real-time query: {message[:50]}...")
            agent = self._create_agent_instance()
            response = await agent.run(full_prompt)
        else:
            # Use direct ChatBot for knowledge-based queries
            logger.info(f"💡 Using direct LLM for knowledge query: {message[:50]}...")
            if self.chatbot is None:
                self._init_chatbot()

            if self.chatbot:
                # Format message as required by ChatBot.ask
                messages = [{"role": "user", "content": full_prompt}]
                response = await self.chatbot.ask(messages)
            else:
                # Fallback to agent if chatbot failed
                agent = self._create_agent_instance()
                response = await agent.run(full_prompt)

        return response


# Global agent instance
agent = StrategyMarketplaceAgent(llm_provider=os.getenv("LLM_PROVIDER", "openai"))
