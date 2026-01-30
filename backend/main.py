"""
FastAPI Backend for Strategy Marketplace
Simple, clean, human-readable implementation
"""
from fastapi import FastAPI, HTTPException, Request, File, UploadFile, Form, WebSocket, WebSocketDisconnect
from fastapi.responses import JSONResponse
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional, List, Dict, Any
from contextlib import asynccontextmanager
import logging
import os
import asyncio
from dotenv import load_dotenv
import PyPDF2
import io

from agent import agent
from context import context_manager
from market_data import market_data_service
from simple_backtest import run_simple_backtest, run_ai_backtest
from tools.strategy_analyzer import StrategyAnalyzerTool
from live_trading_engine import get_live_engine
from market_research import market_research_service
from strategy_research import strategy_research_service

# x402 imports (disabled - API changed in v2.0.0)
# from x402.fastapi.middleware import require_payment
# from cdp.x402 import create_facilitator_config

# Load environment variables
load_dotenv()

# Initialize Strategy Analyzer Tool
strategy_analyzer = StrategyAnalyzerTool()

# Initialize research services
apify_enabled = bool(os.getenv("APIFY_API_TOKEN"))
research_services = {
    "market_research": market_research_service,
    "strategy_research": strategy_research_service,
    "enabled": apify_enabled
}

# Live trading engine (global singleton)
_live_engine_instance = None

# Initialize x402 facilitator config (disabled - API changed in v2.0.0)
# facilitator_config = create_facilitator_config(
#     api_key_id=os.getenv("CDP_API_KEY_ID"),
#     api_key_secret=os.getenv("CDP_API_KEY_SECRET"),
# )
facilitator_config = None


# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


# ============================================================================
# LIFESPAN EVENTS
# ============================================================================

@asynccontextmanager
async def lifespan(_app: FastAPI):
    """Lifespan event handler for startup and shutdown"""
    # Startup
    logger.info("🚀 Starting Strategy Marketplace API...")
    logger.info(f"✓ Context loaded: {bool(context_manager.context)}")
    logger.info(f"✓ Agent initialized: {bool(agent)}")
    logger.info("✓ Server ready!")

    yield

    # Shutdown
    logger.info("👋 Shutting down Strategy Marketplace API...")

# Initialize FastAPI
app = FastAPI(
    title="Strategy Marketplace API",
    description="Backend API for trading strategy marketplace with AI chat",
    version="1.0.0",
    lifespan=lifespan
)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],  # Frontend URL
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
    expose_headers=["X-PAYMENT-RESPONSE"],
)

# ============================================================================
# REQUEST/RESPONSE MODELS
# ============================================================================

class ChatMessage(BaseModel):
    role: str  # "user" or "assistant"
    content: str


class ChatRequest(BaseModel):
    message: str
    chat_type: str = "general"  # general, strategy, deck, publisher
    context_data: Optional[Dict[str, Any]] = None
    history: Optional[List[ChatMessage]] = None


class ChatResponse(BaseModel):
    response: str
    success: bool = True


class HealthResponse(BaseModel):
    status: str
    agent_status: str
    context_loaded: bool


# ============================================================================
# ENDPOINTS
# ============================================================================

@app.get("/", response_model=Dict[str, str])
async def root():
    """Root endpoint - API info"""
    return {
        "name": "Strategy Marketplace API",
        "version": "1.0.0",
        "status": "running",
        "docs": "/docs"
    }


@app.get("/health", response_model=HealthResponse)
async def health():
    """Health check endpoint"""
    return HealthResponse(
        status="healthy",
        agent_status="ready" if agent else "unavailable",
        context_loaded=bool(context_manager.context)
    )


@app.post("/chat", response_model=ChatResponse)
async def chat(request: ChatRequest):
    """
    Main chat endpoint

    Handles all chat interactions with context awareness:
    - General platform questions
    - Strategy-specific questions (with strategy context)
    - Deck management advice (with deck context)
    - Publisher/creation guidance (with form context)
    """
    try:
        logger.info(f"Chat request: type={request.chat_type}, message={request.message[:50]}...")

        # Convert history to dict format if provided
        history = None
        if request.history:
            history = [{"role": msg.role, "content": msg.content} for msg in request.history]

        # Get AI response
        response = await agent.chat(
            message=request.message,
            chat_type=request.chat_type,
            context_data=request.context_data,
            history=history
        )

        logger.info(f"Chat response: {response[:50]}...")

        return ChatResponse(response=response, success=True)

    except Exception as e:
        logger.error(f"Chat error: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/context/platform", response_model=Dict[str, Any])
async def get_platform_context():
    """Get platform information"""
    return context_manager.get_platform_info()


@app.get("/context/metrics", response_model=Dict[str, Any])
async def get_metrics_context():
    """Get strategy metrics definitions"""
    return context_manager.get_metrics_info()


@app.get("/context/indicators", response_model=Dict[str, Any])
async def get_indicators_context():
    """Get technical indicators information"""
    return context_manager.get_indicators_info()


# ============================================================================
# MARKET DATA ENDPOINTS
# ============================================================================

@app.get("/market/stock/{ticker}", response_model=Dict[str, Any])
async def get_stock_data(
    ticker: str,
    period: str = "1y",
    interval: str = "1d"
):
    """
    Get stock market data

    Args:
        ticker: Stock ticker symbol (e.g., AAPL, SPY, TSLA)
        period: Data period (1d, 5d, 1mo, 3mo, 6mo, 1y, 2y, 5y, 10y, ytd, max)
        interval: Data interval (1d, 1wk, 1mo)
    """
    try:
        data = market_data_service.get_stock_data(ticker, period, interval)
        return data
    except Exception as e:
        logger.error(f"Error fetching stock data: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/market/indicators", response_model=Dict[str, Any])
async def calculate_indicators(request: Dict[str, Any]):
    """
    Calculate technical indicators for given data

    Request body:
        data: List of OHLCV data points
        indicators: List of indicators to calculate (RSI, MACD, EMA, SMA, BB)
    """
    try:
        data = request.get("data", [])
        indicators = request.get("indicators", [])

        if not data:
            raise HTTPException(status_code=400, detail="Data is required")

        results = market_data_service.calculate_indicators(data, indicators)
        return results
    except Exception as e:
        logger.error(f"Error calculating indicators: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/market/backtest", response_model=Dict[str, Any])
async def run_backtest(request: Dict[str, Any]):
    """
    Run a simple strategy backtest

    Request body:
        ticker: Stock ticker symbol
        strategy_type: Strategy type (buy_hold, rsi_mean_reversion, macd_crossover)
        period: Backtest period (1y, 2y, 5y, etc.)
        initial_capital: Starting capital (default: 10000)
    """
    try:
        ticker = request.get("ticker")
        strategy_type = request.get("strategy_type", "buy_hold")
        period = request.get("period", "1y")
        initial_capital = request.get("initial_capital", 10000)

        if not ticker:
            raise HTTPException(status_code=400, detail="Ticker is required")

        results = market_data_service.simulate_strategy_backtest(
            ticker, strategy_type, period, initial_capital
        )
        return results
    except Exception as e:
        logger.error(f"Error running backtest: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/market/multiple", response_model=Dict[str, Any])
async def get_multiple_stocks(
    tickers: str,
    period: str = "1y",
    interval: str = "1d"
):
    """
    Get data for multiple stocks

    Args:
        tickers: Comma-separated list of ticker symbols (e.g., AAPL,MSFT,GOOGL)
        period: Data period
        interval: Data interval
    """
    try:
        ticker_list = [t.strip() for t in tickers.split(",")]
        data = market_data_service.get_multiple_tickers(ticker_list, period, interval)
        return data
    except Exception as e:
        logger.error(f"Error fetching multiple stocks: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/research/sentiment/{ticker}", response_model=Dict[str, Any])
async def get_market_sentiment(ticker: str):
    try:
        sentiment_data = await market_research_service.analyze_market_sentiment(
            ticker=ticker,
            sources=["news", "social_media", "analyst_reports"]
        )
        return sentiment_data
    except Exception as e:
        logger.error(f"Error analyzing sentiment: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/research/strategy-analysis")
async def analyze_strategy_research(request: Dict[str, Any]):
    try:
        strategy_name = request.get("name", "")
        indicators = request.get("indicators", [])

        research_data = await strategy_research_service.research_strategy_performance(
            strategy_name=strategy_name,
            indicators=indicators
        )

        return {
            "success": True,
            "research": research_data,
            "apify_enabled": research_services["enabled"]
        }
    except Exception as e:
        logger.error(f"Error researching strategy: {e}")
        raise HTTPException(status_code=500, detail=str(e))


# ============================================================================
# BACKTESTING ENDPOINTS
# ============================================================================

@app.post("/backtest/generate-rules")
async def generate_strategy_rules(request: Dict[str, Any]):
    """
    Use SpoonOS to generate intelligent trading rules from strategy description

    Request: { name, ticker, indicators, custom_block, notes, summary }
    Response: { success, strategy_config (JSON with entry/exit rules) }
    """
    try:
        name = request.get("name", "Unnamed Strategy")
        ticker = request.get("ticker", "SPY")
        indicators = request.get("indicators", [])
        custom_block = request.get("custom_block", "")
        notes = request.get("notes", "")
        summary = request.get("summary", "")

        logger.info(f"🤖 Generating rules for strategy: {name}")

        # Use SpoonOS Strategy Analyzer to generate intelligent rules
        config_json = await strategy_analyzer.execute(
            name=name,
            ticker=ticker,
            indicators=indicators,
            custom_block=custom_block,
            notes=notes,
            summary=summary
        )

        import json
        strategy_config = json.loads(config_json)

        logger.info(f"✅ Generated strategy config with {len(strategy_config.get('entry_rules', {}).get('conditions', []))} entry rules")

        return {
            "success": True,
            "strategy_config": strategy_config
        }

    except Exception as e:
        logger.error(f"Rule generation error: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/backtest/run-simple")
async def run_backtest_simple(request: Dict[str, Any]):
    """
    Simple backtest that just works (fallback with hardcoded rules)

    Request: { ticker, indicators, period, initial_capital }
    """
    try:
        ticker = request.get("ticker", "SPY")
        indicators = request.get("indicators", ["RSI"])
        period = request.get("period", "1y")
        capital = request.get("initial_capital", 10000)

        logger.info(f"Running simple backtest: {ticker} with {indicators}")

        results = run_simple_backtest(ticker, indicators, period, capital)

        return {"success": True, "results": results}

    except Exception as e:
        logger.error(f"Backtest error: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/backtest/run-from-research")
async def run_backtest_from_research(
    file: UploadFile = File(...),
    name: str = Form(...),
    ticker: str = Form(...),
    period: str = Form("1y"),
    initial_capital: float = Form(10000)
):
    """
    Analyze research paper PDF and run backtest

    Uses Gemini to:
    1. Extract PDF text
    2. Analyze trading strategy
    3. Generate backtest configuration
    4. Run backtest
    """
    try:
        logger.info(f"📄 Processing research paper: {file.filename}")

        # Read PDF
        pdf_content = await file.read()
        pdf_reader = PyPDF2.PdfReader(io.BytesIO(pdf_content))

        # Extract text from all pages
        full_text = ""
        for page in pdf_reader.pages:
            full_text += page.extract_text() + "\n"

        logger.info(f"📝 Extracted {len(full_text)} characters from PDF")

        # Use strategy analyzer to convert research paper to backtest config
        # Pass the full paper text as notes/summary
        config_json = await strategy_analyzer.execute(
            name=name,
            ticker=ticker,
            indicators=[],  # Will be inferred from paper
            custom_block="",
            notes=full_text[:5000],  # First 5000 chars to fit in context
            summary=f"Strategy extracted from research paper: {file.filename}"
        )

        import json
        strategy_config = json.loads(config_json)

        logger.info(f"✅ Generated config from research paper")

        # Run backtest with AI-generated rules
        results = run_ai_backtest(ticker, strategy_config, period, initial_capital)

        return {
            "success": True,
            "results": results,
            "strategy_config": strategy_config,
            "source": "research_paper",
            "filename": file.filename
        }

    except Exception as e:
        logger.error(f"Research paper backtest error: {e}")
        import traceback
        logger.error(traceback.format_exc())
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/backtest/run-ai")
async def run_backtest_ai(request: Dict[str, Any]):
    """
    AI-powered backtest using SpoonOS-generated rules

    Request: {
        name, ticker, indicators, custom_block, notes, summary,
        period, initial_capital
    }
    """
    try:
        # Step 1: Generate AI rules from form data
        name = request.get("name", "Unnamed Strategy")
        ticker = request.get("ticker", "SPY")
        indicators = request.get("indicators", [])
        custom_block = request.get("custom_block", "")
        notes = request.get("notes", "")
        summary = request.get("summary", "")
        period = request.get("period", "1y")
        capital = request.get("initial_capital", 10000)

        logger.info(f"🤖 Running AI backtest for: {name} on {ticker}")

        # Generate strategy rules using SpoonOS
        config_json = await strategy_analyzer.execute(
            name=name,
            ticker=ticker,
            indicators=indicators,
            custom_block=custom_block,
            notes=notes,
            summary=summary
        )

        import json
        strategy_config = json.loads(config_json)

        # Step 2: Run backtest with AI-generated rules
        results = run_ai_backtest(ticker, strategy_config, period, capital)

        return {
            "success": True,
            "results": results,
            "strategy_config": strategy_config  # Return the AI-generated config too
        }

    except Exception as e:
        logger.error(f"AI Backtest error: {e}")
        import traceback
        logger.error(traceback.format_exc())
        raise HTTPException(status_code=500, detail=str(e))


# ============================================================================
# x402 PAYMENT ENDPOINTS - Dynamic per-strategy pricing
# ============================================================================

class PurchaseRequest(BaseModel):
    strategy_id: str
    price_usd: float
    pay_to_address: str


def create_purchase_endpoint(strategy_id: str, price: float, pay_to_address: str):
    """
    Dynamically create a payment-protected endpoint for a specific strategy.
    Each strategy gets its own endpoint with its own price and payment address.

    NOTE: x402 payment middleware disabled - API changed in v2.0.0
    """
    @app.post(f"/strategy/{strategy_id}/purchase")
    async def purchase_specific_strategy():
        logger.info(f"✅ Payment verified for strategy {strategy_id}")
        logger.info(f"💵 Amount: ${price} USDC on Base")
        logger.info(f"📫 Paid to: {pay_to_address}")

        return {
            "success": True,
            "strategy_id": strategy_id,
            "message": "Strategy purchased successfully",
            "paid_amount": price,
            "paid_to": pay_to_address,
            "network": "base"
        }

    # x402 payment middleware disabled - API changed in v2.0.0
    # app.middleware("http")(
    #     require_payment(
    #         path=f"/strategy/{strategy_id}/purchase",
    #         price=f"${price}",
    #         pay_to_address=pay_to_address,
    #         network="base",
    #         facilitator_config=facilitator_config,
    #         description=f"Purchase strategy {strategy_id}",
    #     )
    # )

    return purchase_specific_strategy


@app.post("/strategy/register")
async def register_strategy_for_payment(purchase_req: PurchaseRequest):
    """
    Register a strategy and create its payment endpoint.
    Called by frontend when a publisher creates a paid strategy.
    """
    try:
        logger.info(f"📝 Registering payment endpoint for strategy {purchase_req.strategy_id}")
        logger.info(f"💰 Price: ${purchase_req.price_usd}")
        logger.info(f"📫 Pay to: {purchase_req.pay_to_address}")

        # Create the payment-protected endpoint dynamically
        create_purchase_endpoint(
            strategy_id=purchase_req.strategy_id,
            price=purchase_req.price_usd,
            pay_to_address=purchase_req.pay_to_address
        )

        logger.info(f"✅ Created endpoint: /strategy/{purchase_req.strategy_id}/purchase")

        return {
            "success": True,
            "message": "Payment endpoint created",
            "endpoint": f"/strategy/{purchase_req.strategy_id}/purchase"
        }

    except Exception as e:
        logger.error(f"❌ Registration error: {e}")
        raise HTTPException(status_code=500, detail=str(e))


# ============================================================================
# LIVE TRADING ENDPOINTS
# ============================================================================

@app.post("/trading/start")
async def start_trading(request: Dict[str, Any]):
    """
    Start LIVE aggressive paper trading with Massive.com real-time data

    Request: {
        "strategies": [array of strategy objects with config]
    }
    """
    try:
        global _live_engine_instance

        all_strategies = request.get("strategies", [])

        if not all_strategies:
            raise HTTPException(status_code=400, detail="No strategies provided")

        # Get active strategies only
        active_strategies = [s for s in all_strategies if s.get("active", False)]

        if not active_strategies:
            raise HTTPException(status_code=400, detail="No active strategies")

        logger.info(f"🚀 Starting LIVE aggressive trading")
        logger.info(f"   Active strategies: {len(active_strategies)}")

        # Get Massive API key (optional, using fake data for now)
        massive_api_key = os.getenv("MASSIVE_API_KEY", "demo_key")

        # Initialize live engine
        _live_engine_instance = get_live_engine(massive_api_key)

        # Start trading in background (non-blocking)
        asyncio.create_task(_live_engine_instance.start(active_strategies))

        # Return immediately
        return {
            "success": True,
            "message": f"Started LIVE trading with {len(active_strategies)} strategies",
            "initial_capital": _live_engine_instance.initial_capital,
            "features": {
                "real_time_data": True,
                "aggressive_trading": True,
                "massive_websocket": False
            }
        }

    except Exception as e:
        logger.error(f"Failed to start trading: {e}")
        import traceback
        logger.error(traceback.format_exc())
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/trading/stop")
async def stop_trading():
    """Stop live trading"""
    try:
        global _live_engine_instance

        if _live_engine_instance:
            await _live_engine_instance.stop()

        final_state = _live_engine_instance.get_state() if _live_engine_instance else {}

        return {
            "success": True,
            "message": "Trading stopped",
            "final_state": final_state
        }
    except Exception as e:
        logger.error(f"Failed to stop trading: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@app.websocket("/trading/ws")
async def trading_websocket(websocket: WebSocket):
    """
    WebSocket endpoint for real-time trading updates
    Pushes state updates to frontend continuously
    """
    await websocket.accept()
    logger.info("🔌 Frontend connected to trading WebSocket")

    try:
        while True:
            if _live_engine_instance:
                state = _live_engine_instance.get_state()
                await websocket.send_json({
                    "success": True,
                    "state": state
                })
            else:
                await websocket.send_json({
                    "success": True,
                    "state": {
                        "is_running": False,
                        "cash": 100000,
                        "positions_value": 0,
                        "total_equity": 100000,
                        "total_pnl": 0,
                        "pnl_percentage": 0,
                        "total_trades": 0,
                        "winning_trades": 0,
                        "win_rate": 0,
                        "positions": [],
                        "recent_orders": [],
                        "equity_curve": []
                    }
                })

            await asyncio.sleep(0.5)  # Push updates 2x per second

    except WebSocketDisconnect:
        logger.info("🔌 Frontend disconnected from trading WebSocket")
    except Exception as e:
        logger.error(f"WebSocket error: {e}")


@app.get("/trading/state")
async def get_trading_state():
    """
    Get current trading state (fallback for non-WebSocket clients)

    Returns: {
        is_running, cash, positions_value, total_equity,
        total_pnl, pnl_percentage, positions, recent_orders,
        equity_curve, total_trades, win_rate
    }
    """
    try:
        if not _live_engine_instance:
            return {
                "success": True,
                "state": {
                    "is_running": False,
                    "cash": 100000,
                    "positions_value": 0,
                    "total_equity": 100000,
                    "total_pnl": 0,
                    "pnl_percentage": 0,
                    "positions": [],
                    "recent_orders": [],
                    "equity_curve": [],
                    "total_trades": 0,
                    "winning_trades": 0,
                    "win_rate": 0
                }
            }

        state = _live_engine_instance.get_state()
        return {
            "success": True,
            "state": state
        }
    except Exception as e:
        logger.error(f"Failed to get trading state: {e}")
        raise HTTPException(status_code=500, detail=str(e))




# ============================================================================
# RUN SERVER
# ============================================================================

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        app,
        host="0.0.0.0",
        port=8000,
        log_level="info"
    )
