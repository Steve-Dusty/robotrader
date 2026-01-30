"""
Test script for Desearch tool integration with SpoonOS
"""
import asyncio
import os
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

async def test_desearch_tool():
    """Test the Desearch tool directly"""
    print("=" * 60)
    print("Testing Desearch Tool")
    print("=" * 60)

    from tools.desearch_tool import DesearchTool

    # Initialize the tool
    tool = DesearchTool()
    print("\n✓ Desearch tool initialized\n")

    # Test 1: AI Search for current crypto news
    print("Test 1: AI Search for Bitcoin news")
    print("-" * 60)
    result = await tool.execute(
        query="latest Bitcoin news and price updates",
        search_type="ai_search",
        date_filter="PAST_24_HOURS",
        max_results=10
    )
    print(result)
    print()

    # Test 2: Web search for general query
    print("\nTest 2: Web search for trading strategies")
    print("-" * 60)
    result = await tool.execute(
        query="best algorithmic trading strategies 2025",
        search_type="web_search",
        max_results=10
    )
    print(result)
    print()


async def test_agent_with_desearch():
    """Test the SpoonOS agent with Desearch tool integrated"""
    print("\n" + "=" * 60)
    print("Testing SpoonOS Agent with Desearch Tool")
    print("=" * 60 + "\n")

    from agent import agent

    # Test query that should trigger Desearch
    test_queries = [
        "What's the latest news on Ethereum?",
        "What are current market trends in crypto?",
        "Give me recent updates on AI developments"
    ]

    for query in test_queries:
        print(f"\nQuery: {query}")
        print("-" * 60)
        try:
            response = await agent.chat(query)
            print(f"Response: {response}\n")
        except Exception as e:
            print(f"Error: {e}\n")


async def main():
    """Run all tests"""
    # Test 1: Direct tool test
    await test_desearch_tool()

    # Test 2: Agent integration test
    await test_agent_with_desearch()


if __name__ == "__main__":
    asyncio.run(main())
