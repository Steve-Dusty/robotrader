"""Quick test to verify SpoonOS is working with real API"""
import asyncio
import os
from agent import agent

async def test_chat():
    try:
        print("🧪 Testing SpoonOS agent with real API...")
        print(f"Provider: {agent.llm_provider}")
        print(f"Model: {agent._get_model_name()}")
        print(f"Agent available: {agent.agent is not None}")
        print(f"Fallback mode: {agent.fallback_mode}")

        # Test a simple message
        response = await agent.chat("What is CAGR?", chat_type="general")

        print("\n✅ Response from SpoonOS + Gemini:")
        print(response)
        print("\n🎉 Success! API is working.")

    except Exception as e:
        print(f"\n❌ Error: {e}")
        import traceback
        traceback.print_exc()

if __name__ == "__main__":
    asyncio.run(test_chat())
