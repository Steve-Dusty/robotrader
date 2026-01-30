"""
Desearch Tool - SpoonOS Tool for real-time web search and current events
Uses Desearch AI API for news, current events, and web searches
"""
from spoon_ai.tools.base import BaseTool
from typing import Dict, Any, Optional, List
import os
from pydantic import Field


class DesearchTool(BaseTool):
    """
    Real-time search tool using Desearch AI for news, current events, and web queries.

    This tool provides access to multiple search sources including web, social media,
    news, and academic sources through the Desearch AI API.
    """

    name: str = "desearch"
    description: str = """
    Search the web for real-time information, current events, and breaking news.

    ONLY use this tool when the user explicitly asks about:
    - "Latest news" or "recent updates" about a topic (e.g., "latest Bitcoin news")
    - "Current events" or "what's happening" (e.g., "current market trends")
    - Breaking news or today's developments
    - Real-time market data or price movements
    - Social media trends or discussions (Twitter, Reddit, HackerNews)
    - Recent research or academic papers published recently

    DO NOT use this tool for:
    - Explaining trading concepts or technical indicators (RSI, MACD, EMA, Bollinger Bands)
    - Questions about strategies in the conversation context
    - Platform features or general knowledge questions
    - Educational content about trading or finance

    The tool searches multiple sources (web, social media, news) and returns summaries with links.
    """

    # Declare desearch_client as a class field
    desearch_client: Optional[Any] = Field(default=None, exclude=True)

    def __init__(self, **data):
        super().__init__(**data)

        # Import and initialize Desearch client
        try:
            from desearch_py import Desearch
            api_key = os.getenv("DESEARCH_API_KEY")
            if not api_key:
                raise ValueError("DESEARCH_API_KEY environment variable not set")

            object.__setattr__(self, 'desearch_client', Desearch(api_key=api_key))
            print("✓ Desearch tool initialized successfully")
        except ImportError:
            raise ImportError("desearch-py not installed. Run: pip install desearch-py")
        except Exception as e:
            raise RuntimeError(f"Failed to initialize Desearch client: {e}")

    parameters: dict = {
        "type": "object",
        "properties": {
            "query": {
                "type": "string",
                "description": "The search query or question to find information about"
            },
            "search_type": {
                "type": "string",
                "enum": ["ai_search", "web_search", "twitter_search", "news_focus"],
                "description": "Type of search: 'ai_search' for comprehensive AI-powered search (default), 'web_search' for basic web links, 'twitter_search' for social media, 'news_focus' for recent news"
            },
            "date_filter": {
                "type": "string",
                "enum": ["PAST_24_HOURS", "PAST_WEEK", "PAST_MONTH", "PAST_YEAR", "ALL_TIME"],
                "description": "Filter results by date range (default: PAST_WEEK)"
            },
            "max_results": {
                "type": "integer",
                "description": "Maximum number of results to return (default: 10, min: 10, max: 20)"
            }
        },
        "required": ["query"]
    }

    async def execute(
        self,
        query: str,
        search_type: str = "ai_search",
        date_filter: str = "PAST_WEEK",
        max_results: int = 10
    ) -> str:
        """
        Execute search using Desearch AI API.

        Args:
            query: The search query
            search_type: Type of search to perform
            date_filter: Date range filter for results
            max_results: Maximum number of results

        Returns:
            Formatted search results with summaries and links
        """

        if not self.desearch_client:
            return "Error: Desearch client not initialized. Please check DESEARCH_API_KEY."

        # Ensure count is within valid range (min 10, max 20)
        max_results = max(10, min(max_results, 20))

        try:
            print(f"🔍 Searching Desearch for: {query} (type: {search_type})")

            if search_type == "ai_search":
                # AI-powered search with summaries from multiple sources
                result = self.desearch_client.ai_search(
                    prompt=query,
                    tools=["web", "hackernews", "reddit", "wikipedia", "youtube", "twitter", "arxiv"],
                    date_filter=date_filter,
                    streaming=False,
                    result_type="LINKS_WITH_FINAL_SUMMARY",
                    count=max_results
                )
                return self._format_ai_search_results(result, query)

            elif search_type == "web_search":
                # Basic web search
                result = self.desearch_client.basic_web_search(
                    query=query,
                    num=max_results,
                    start=0
                )
                return self._format_web_search_results(result, query)

            elif search_type == "twitter_search":
                # Twitter/social media search
                result = self.desearch_client.twitter_links_search(
                    prompt=query,
                    count=max_results
                )
                return self._format_twitter_results(result, query)

            elif search_type == "news_focus":
                # AI search with focus on recent news
                result = self.desearch_client.ai_search(
                    prompt=query,
                    tools=["web", "hackernews", "reddit"],
                    date_filter=date_filter,
                    streaming=False,
                    result_type="LINKS_WITH_FINAL_SUMMARY",
                    system_message="Focus on recent news and breaking developments.",
                    count=max_results
                )
                return self._format_ai_search_results(result, query)

            else:
                return f"Error: Unknown search type '{search_type}'"

        except Exception as e:
            error_msg = f"Error performing Desearch query: {str(e)}"
            print(f"❌ {error_msg}")
            return error_msg

    def _format_ai_search_results(self, result: Any, query: str) -> str:
        """Format AI search results with summaries"""
        if not result:
            return f"No results found for: {query}"

        output = [f"🔍 Search Results for: {query}\n"]

        # Handle dict response format
        if isinstance(result, dict):
            # Check for summary
            if 'summary' in result and result['summary']:
                output.append(f"Summary: {result['summary']}\n")

            # Check for links/data
            links = result.get('links') or result.get('data') or []
            if links:
                output.append("Top Results:")
                for i, link in enumerate(links[:10], 1):
                    title = link.get('title', 'No title')
                    url = link.get('url') or link.get('link', '')
                    summary = link.get('summary') or link.get('snippet', '')

                    output.append(f"\n{i}. {title}")
                    if url:
                        output.append(f"   URL: {url}")
                    if summary:
                        output.append(f"   {summary}")

        return "\n".join(output)

    def _format_web_search_results(self, result: Any, query: str) -> str:
        """Format basic web search results"""
        if not result:
            return f"No results found for: {query}"

        output = [f"🌐 Web Search Results for: {query}\n"]

        # Handle dict response format
        if isinstance(result, dict):
            data = result.get('data', [])
            for i, item in enumerate(data[:10], 1):
                title = item.get('title', 'No title')
                link = item.get('link', '')
                snippet = item.get('snippet', '')

                output.append(f"{i}. {title}")
                if link:
                    output.append(f"   {link}")
                if snippet:
                    output.append(f"   {snippet}\n")

        return "\n".join(output)

    def _format_twitter_results(self, result: Any, query: str) -> str:
        """Format Twitter search results"""
        if not result:
            return f"No Twitter results found for: {query}"

        output = [f"🐦 Twitter Search Results for: {query}\n"]

        # Handle dict response format
        if isinstance(result, dict):
            links = result.get('links') or result.get('data') or []
            for i, link in enumerate(links[:10], 1):
                text = link.get('text', '')
                url = link.get('url', '')
                author = link.get('author', '')

                if author:
                    output.append(f"{i}. @{author}: {text}")
                else:
                    output.append(f"{i}. {text}")
                if url:
                    output.append(f"   {url}\n")

        return "\n".join(output)
