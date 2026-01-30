"""Test market data integration"""
import asyncio
from market_data import market_data_service

async def test_market_data():
    print("=" * 60)
    print("Testing Market Data Service")
    print("=" * 60)

    # Test 1: Fetch stock data
    print("\n1. Fetching SPY data...")
    try:
        spy_data = market_data_service.get_stock_data("SPY", "1mo", "1d")
        print(f"✓ Fetched {len(spy_data['data'])} data points for SPY")
        print(f"  Latest close: ${spy_data['data'][-1]['close']:.2f}")
        print(f"  Stock info: {spy_data['info']['name']}")
    except Exception as e:
        print(f"✗ Error fetching SPY: {e}")

    # Test 2: Calculate indicators
    print("\n2. Calculating RSI and MACD...")
    try:
        aapl_data = market_data_service.get_stock_data("AAPL", "3mo", "1d")
        indicators = market_data_service.calculate_indicators(
            aapl_data['data'],
            ["RSI", "MACD"]
        )
        print(f"✓ Calculated indicators:")
        print(f"  Latest RSI: {indicators['rsi'][-1]:.2f}")
        print(f"  Latest MACD: {indicators['macd'][-1]:.4f}")
    except Exception as e:
        print(f"✗ Error calculating indicators: {e}")

    # Test 3: Run backtest
    print("\n3. Running buy & hold backtest on TSLA...")
    try:
        backtest = market_data_service.simulate_strategy_backtest(
            "TSLA", "buy_hold", "1y", 10000
        )
        print(f"✓ Backtest complete:")
        print(f"  Initial: ${backtest['initial_capital']:,.2f}")
        print(f"  Final: ${backtest['final_value']:,.2f}")
        print(f"  Return: {backtest['total_return']*100:.2f}%")
        print(f"  CAGR: {backtest['cagr']*100:.2f}%")
        print(f"  Sharpe: {backtest['sharpe']:.2f}")
        print(f"  Max DD: {backtest['max_drawdown']*100:.2f}%")
    except Exception as e:
        print(f"✗ Error running backtest: {e}")

    # Test 4: Multiple tickers
    print("\n4. Fetching multiple tickers...")
    try:
        multi_data = market_data_service.get_multiple_tickers(
            ["AAPL", "MSFT", "GOOGL"],
            "1mo",
            "1d"
        )
        print(f"✓ Fetched data for {len(multi_data)} tickers:")
        for ticker, data in multi_data.items():
            if 'error' in data:
                print(f"  {ticker}: Error - {data['error']}")
            else:
                print(f"  {ticker}: {len(data['data'])} data points")
    except Exception as e:
        print(f"✗ Error fetching multiple tickers: {e}")

    print("\n" + "=" * 60)
    print("Test complete!")
    print("=" * 60)

if __name__ == "__main__":
    asyncio.run(test_market_data())
