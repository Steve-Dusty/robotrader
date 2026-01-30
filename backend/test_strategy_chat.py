"""
Test script to verify agent doesn't use Desearch for strategy questions
"""
import asyncio
import os
from dotenv import load_dotenv

load_dotenv()

async def test_strategy_questions():
    """Test that agent answers strategy questions without using Desearch"""
    from agent import agent

    # Strategy data that would be in context
    strategy_context = {
        "name": "RSI Mean Reversion Pro",
        "ticker": "SPY",
        "summary": "Mean reversion strategy using RSI oversold/overbought levels",
        "blocks": ["RSI", "MACD", "EMA", "Bollinger"],
        "stats": {
            "cagr": 0.18,
            "sharpe": 2.1,
            "dd": 0.05
        }
    }

    print("=" * 70)
    print("Testing Strategy Context Questions (Should NOT use Desearch)")
    print("=" * 70)

    test_cases = [
        {
            "question": "Explain to me what my strategy detail entails",
            "chat_type": "strategy",
            "context": strategy_context
        },
        {
            "question": "What do the RSI and MACD indicators do in this strategy?",
            "chat_type": "strategy",
            "context": strategy_context
        },
        {
            "question": "How does Bollinger Bands work?",
            "chat_type": "general",
            "context": None
        }
    ]

    for i, test in enumerate(test_cases, 1):
        print(f"\n{'='*70}")
        print(f"Test {i}: {test['question']}")
        print(f"Chat Type: {test['chat_type']}")
        print(f"Has Context: {test['context'] is not None}")
        print("-" * 70)

        response = await agent.chat(
            message=test['question'],
            chat_type=test['chat_type'],
            context_data=test['context']
        )

        print(f"Response:\n{response}")
        print()

    print("\n" + "=" * 70)
    print("Testing News Questions (SHOULD use Desearch)")
    print("=" * 70)

    news_test = {
        "question": "What's the latest news on Bitcoin?",
        "chat_type": "general",
        "context": None
    }

    print(f"\nQuestion: {news_test['question']}")
    print("-" * 70)

    response = await agent.chat(
        message=news_test['question'],
        chat_type=news_test['chat_type'],
        context_data=news_test['context']
    )

    print(f"Response:\n{response}")
    print()


if __name__ == "__main__":
    asyncio.run(test_strategy_questions())
