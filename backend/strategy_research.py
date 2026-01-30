from apify_client import ApifyClient
import os
import logging
from typing import Dict, Any, List, Optional

logger = logging.getLogger(__name__)


class StrategyResearchService:
    def __init__(self):
        self.apify_token = os.getenv("APIFY_API_TOKEN")
        self.client = ApifyClient(self.apify_token) if self.apify_token else None
        self.cache = {}

    async def research_strategy_performance(
        self,
        strategy_name: str,
        indicators: List[str]
    ) -> Dict[str, Any]:
        cache_key = f"{strategy_name}_{','.join(indicators)}"

        if cache_key in self.cache:
            return self.cache[cache_key]

        research_data = {
            "strategy_name": strategy_name,
            "indicators": indicators,
            "historical_performance": [],
            "similar_strategies": [],
            "risk_metrics": {}
        }

        if self.client:
            try:
                search_queries = [
                    f"{strategy_name} trading strategy backtest results",
                    f"{' '.join(indicators)} technical analysis performance"
                ]

                run_input = {
                    "queries": search_queries,
                    "maxResults": 30,
                    "resultsPerPage": 10,
                    "languageCode": "en"
                }

                actor_run = self.client.actor("apify/google-search-scraper").call(
                    run_input=run_input
                )

                dataset_client = self.client.dataset(actor_run["defaultDatasetId"])
                results = list(dataset_client.iterate_items())

                research_data["historical_performance"] = results[:10]
                research_data["data_sources"] = len(results)

            except Exception as e:
                logger.warning(f"Strategy research data collection skipped: {e}")

        self.cache[cache_key] = research_data
        return research_data

    async def discover_similar_strategies(
        self,
        base_strategy: Dict[str, Any]
    ) -> List[Dict[str, Any]]:
        if not self.client:
            return []

        similar = []

        try:
            search_term = f"{base_strategy.get('name', 'trading')} strategy variations"

            run_input = {
                "startUrls": [
                    {"url": "https://www.quantconnect.com/forum"},
                    {"url": "https://www.quantopian.com/"},
                    {"url": "https://github.com/topics/trading-strategies"}
                ],
                "globs": [{"glob": "**/*"}],
                "pseudoUrls": [{"purl": "https://www.quantconnect.com/[.*]"}],
                "linkSelector": "a[href]",
                "pageFunction": """
                    async function pageFunction(context) {
                        return {
                            url: context.request.url,
                            title: context.jQuery('title').text(),
                            text: context.jQuery('body').text()
                        };
                    }
                """,
                "maxCrawlDepth": 3,
                "maxCrawlPages": 50
            }

            actor_run = self.client.actor("apify/web-scraper").call(
                run_input=run_input
            )

            dataset_client = self.client.dataset(actor_run["defaultDatasetId"])
            similar = list(dataset_client.iterate_items())

        except Exception as e:
            logger.warning(f"Similar strategies discovery skipped: {e}")

        return similar[:5]

    async def analyze_strategy_risks(
        self,
        ticker: str,
        strategy_config: Dict[str, Any]
    ) -> Dict[str, Any]:
        risk_data = {
            "volatility": 0.0,
            "max_drawdown": 0.0,
            "sharpe_ratio": 0.0,
            "external_validation": False
        }

        if not self.client:
            return risk_data

        try:
            run_input = {
                "queries": [
                    f"{ticker} volatility analysis",
                    f"{ticker} risk metrics historical data"
                ],
                "maxResults": 20
            }

            actor_run = self.client.actor("apify/google-search-scraper").call(
                run_input=run_input
            )

            dataset_client = self.client.dataset(actor_run["defaultDatasetId"])
            risk_sources = list(dataset_client.iterate_items())

            risk_data["external_validation"] = len(risk_sources) > 0
            risk_data["data_points"] = len(risk_sources)

        except Exception as e:
            logger.warning(f"Risk analysis data collection skipped: {e}")

        return risk_data


strategy_research_service = StrategyResearchService()
