"""Fresh test with module reload"""
import asyncio
import sys
import os

# Clear any cached modules
for mod in list(sys.modules.keys()):
    if 'agent' in mod or 'context' in mod:
        del sys.modules[mod]

# Now import fresh
from agent import agent

async def test():
    print(f"✓ Provider: {agent.llm_provider}")
    print(f"✓ Model: {agent._get_model_name()}")
    print(f"✓ API Key set: {'GEMINI_API_KEY' in os.environ}")
    print("\n📞 Sending message to SpoonOS + Gemini...")

    response = await agent.chat("What is CAGR in 10 words?", chat_type="general")

    print(f"\n✅ Real AI Response:\n{response}\n")
    return response

if __name__ == "__main__":
    try:
        asyncio.run(test())
    except Exception as e:
        print(f"❌ Error: {e}")
        import traceback
        traceback.print_exc()
