"""
Simple backtester with SpoonOS integration
- run_simple_backtest: Uses hardcoded indicator logic (fallback)
- run_ai_backtest: Uses AI-generated rules from SpoonOS
"""
import yfinance as yf
import pandas as pd
import numpy as np
from typing import Dict, Any


def run_simple_backtest(ticker: str, indicators: list[str], period: str = "1y", capital: float = 10000):
    """
    Simple backtest that uses the selected indicators dynamically
    Returns: dict with results
    """
    import time

    # Get data with retry
    df = None
    for attempt in range(3):
        try:
            stock = yf.Ticker(ticker)
            df = stock.history(period=period)
            if not df.empty:
                break
            # Try yf.download as fallback
            df = yf.download(ticker, period=period, progress=False)
            if not df.empty:
                break
        except Exception as e:
            print(f"Attempt {attempt + 1} failed: {e}")
            time.sleep(1)

    if df is None or df.empty:
        raise ValueError(f"No data for {ticker} after 3 attempts")

    # Calculate all possible indicators
    df['rsi'] = calculate_rsi(df['Close'])
    df['sma20'] = df['Close'].rolling(20).mean()
    df['sma50'] = df['Close'].rolling(50).mean()
    df['ema20'] = df['Close'].ewm(span=20, adjust=False).mean()
    df['ema50'] = df['Close'].ewm(span=50, adjust=False).mean()

    # MACD
    ema12 = df['Close'].ewm(span=12, adjust=False).mean()
    ema26 = df['Close'].ewm(span=26, adjust=False).mean()
    df['macd'] = ema12 - ema26
    df['macd_signal'] = df['macd'].ewm(span=9, adjust=False).mean()

    # Bollinger Bands
    df['bb_middle'] = df['Close'].rolling(20).mean()
    bb_std = df['Close'].rolling(20).std()
    df['bb_upper'] = df['bb_middle'] + (bb_std * 2)
    df['bb_lower'] = df['bb_middle'] - (bb_std * 2)

    # Determine strategy based on indicators
    print(f"🎯 Using indicators: {indicators}")

    position = None
    trades = []
    equity = []
    cash = capital

    # Pre-fill equity for warmup period
    for i in range(50):
        equity.append(capital)

    for i in range(50, len(df)):
        row = df.iloc[i]
        prev_row = df.iloc[i-1] if i > 0 else None

        # Generate buy/sell signals based on selected indicators
        buy_signal = False
        sell_signal = False

        # RSI strategy
        if 'RSI' in indicators:
            if row['rsi'] < 30:
                buy_signal = True
            if position is not None and row['rsi'] > 70:
                sell_signal = True

        # MACD strategy
        if 'MACD' in indicators and prev_row is not None:
            # Bullish crossover
            if prev_row['macd'] < prev_row['macd_signal'] and row['macd'] > row['macd_signal']:
                buy_signal = True
            # Bearish crossover
            if position is not None and prev_row['macd'] > prev_row['macd_signal'] and row['macd'] < row['macd_signal']:
                sell_signal = True

        # SMA crossover strategy
        if 'SMA' in indicators:
            if row['sma20'] > row['sma50'] and row['Close'] > row['sma20']:
                buy_signal = True
            if position is not None and row['sma20'] < row['sma50']:
                sell_signal = True

        # EMA crossover strategy
        if 'EMA' in indicators:
            if row['ema20'] > row['ema50'] and row['Close'] > row['ema20']:
                buy_signal = True
            if position is not None and row['ema20'] < row['ema50']:
                sell_signal = True

        # Bollinger Bands strategy
        if 'Bollinger' in indicators or 'BB' in indicators:
            if row['Close'] < row['bb_lower']:
                buy_signal = True
            if position is not None and row['Close'] > row['bb_upper']:
                sell_signal = True

        # Execute trades
        if position is None and buy_signal:
            shares = cash / row['Close']
            position = {'shares': shares, 'entry_price': row['Close'], 'entry_date': df.index[i]}
            cash = 0
            print(f"📈 BUY at ${row['Close']:.2f} on {df.index[i].date()}")

        elif position is not None and sell_signal:
            exit_price = row['Close']
            pnl = (exit_price - position['entry_price']) * position['shares']
            cash = position['shares'] * exit_price

            trades.append({
                'entry_date': str(position['entry_date'].date()),
                'entry_price': float(position['entry_price']),
                'exit_date': str(df.index[i].date()),
                'exit_price': float(exit_price),
                'pnl': float(pnl),
                'return_pct': float((exit_price - position['entry_price']) / position['entry_price'] * 100),
                'exit_reason': 'signal'
            })
            position = None
            print(f"📉 SELL at ${exit_price:.2f} on {df.index[i].date()} | P&L: ${pnl:.2f}")

        # Track equity
        current_value = cash if position is None else position['shares'] * row['Close']
        equity.append(current_value)

    # Close final position if open
    if position is not None:
        final_price = df.iloc[-1]['Close']
        cash = position['shares'] * final_price

    final_value = cash
    total_return = (final_value - capital) / capital * 100

    # Calculate metrics
    winning_trades = [t for t in trades if t['pnl'] > 0]
    win_rate = len(winning_trades) / len(trades) * 100 if trades else 0

    equity_array = np.array(equity)
    returns = np.diff(equity_array) / equity_array[:-1]
    sharpe = np.mean(returns) / np.std(returns) * np.sqrt(252) if np.std(returns) > 0 else 0

    peak = capital
    max_dd = 0
    for val in equity:
        if val > peak:
            peak = val
        dd = (peak - val) / peak * 100
        if dd > max_dd:
            max_dd = dd

    return {
        'ticker': ticker,
        'period': period,
        'initial_capital': capital,
        'final_capital': final_value,
        'total_return_pct': total_return,
        'num_trades': len(trades),
        'win_rate': win_rate,
        'sharpe_ratio': sharpe,
        'max_drawdown': max_dd,
        'trades': trades,  # All trades
        'equity_curve': [{'date': str(df.index[i].date()), 'value': equity[i]} for i in range(0, len(equity), max(1, len(equity)//100))]
    }


def calculate_rsi(prices, period=14):
    """Calculate RSI"""
    delta = prices.diff()
    gain = delta.where(delta > 0, 0).rolling(period).mean()
    loss = -delta.where(delta < 0, 0).rolling(period).mean()
    rs = gain / loss
    rsi = 100 - (100 / (1 + rs))
    return rsi.fillna(50)


def run_ai_backtest(ticker: str, strategy_config: Dict[str, Any], period: str = "1y", capital: float = 10000):
    """
    Run backtest using AI-generated strategy configuration from SpoonOS

    Args:
        ticker: Stock symbol
        strategy_config: JSON config with entry_rules, exit_rules, risk_management from SpoonOS
        period: Historical period
        capital: Initial capital

    Returns:
        dict with backtest results
    """
    import time

    # Get data with retry
    df = None
    for attempt in range(3):
        try:
            stock = yf.Ticker(ticker)
            df = stock.history(period=period)
            if not df.empty:
                break
            # Try yf.download as fallback
            df = yf.download(ticker, period=period, progress=False)
            if not df.empty:
                break
        except Exception as e:
            print(f"Attempt {attempt + 1} failed: {e}")
            time.sleep(1)

    if df is None or df.empty:
        raise ValueError(f"No data for {ticker} after 3 attempts")

    # Calculate all indicators
    df['rsi'] = calculate_rsi(df['Close'])
    df['sma20'] = df['Close'].rolling(20).mean()
    df['sma50'] = df['Close'].rolling(50).mean()
    df['ema20'] = df['Close'].ewm(span=20, adjust=False).mean()
    df['ema50'] = df['Close'].ewm(span=50, adjust=False).mean()

    # MACD
    ema12 = df['Close'].ewm(span=12, adjust=False).mean()
    ema26 = df['Close'].ewm(span=26, adjust=False).mean()
    df['macd'] = ema12 - ema26
    df['macd_signal'] = df['macd'].ewm(span=9, adjust=False).mean()

    # Bollinger Bands
    df['bb_middle'] = df['Close'].rolling(20).mean()
    bb_std = df['Close'].rolling(20).std()
    df['bb_upper'] = df['bb_middle'] + (bb_std * 2)
    df['bb_lower'] = df['bb_middle'] - (bb_std * 2)

    # Extract rules from AI config
    entry_rules = strategy_config.get('entry_rules', {})
    exit_rules = strategy_config.get('exit_rules', {})
    risk_mgmt = strategy_config.get('risk_management', {})

    stop_loss_pct = risk_mgmt.get('stop_loss_percentage') or 0.02
    take_profit_pct = risk_mgmt.get('take_profit_percentage') or 0.05

    print(f"🎯 Using AI-generated rules:")
    print(f"  Entry conditions: {len(entry_rules.get('conditions', []))}")
    print(f"  Exit conditions: {len(exit_rules.get('conditions', []))}")
    print(f"  Stop loss: {stop_loss_pct*100:.1f}%, Take profit: {take_profit_pct*100:.1f}%")
    print(f"  Entry rules: {entry_rules}")
    print(f"  Exit rules: {exit_rules}")

    position = None
    trades = []
    equity = []
    cash = capital

    # Pre-fill equity for warmup period (first 50 days for indicator calculation)
    for i in range(50):
        equity.append(capital)

    for i in range(50, len(df)):
        row = df.iloc[i]
        prev_row = df.iloc[i-1] if i > 0 else None

        # Check entry conditions using AI rules
        if position is None:
            debug = i == 50  # Debug first check
            if debug:
                print(f"🔍 First entry check (day {i}):")
                print(f"   RSI: {row.get('rsi', 'N/A')}")
            buy_signal = check_conditions(row, prev_row, entry_rules, debug=debug)
            if buy_signal:
                shares = cash / row['Close']
                position = {'shares': shares, 'entry_price': row['Close'], 'entry_date': df.index[i]}
                cash = 0
                print(f"📈 AI BUY at ${row['Close']:.2f} on {df.index[i].date()}")

        # Check exit conditions using AI rules + risk management
        elif position is not None:
            # Check stop loss / take profit
            current_return = (row['Close'] - position['entry_price']) / position['entry_price']
            if current_return <= -stop_loss_pct:
                exit_price = row['Close']
                pnl = (exit_price - position['entry_price']) * position['shares']
                cash = position['shares'] * exit_price
                trades.append({
                    'entry_date': str(position['entry_date'].date()),
                    'entry_price': float(position['entry_price']),
                    'exit_date': str(df.index[i].date()),
                    'exit_price': float(exit_price),
                    'pnl': float(pnl),
                    'return_pct': float(current_return * 100),
                    'exit_reason': 'stop_loss'
                })
                position = None
                print(f"🛑 STOP LOSS at ${exit_price:.2f} | P&L: ${pnl:.2f}")
            elif current_return >= take_profit_pct:
                exit_price = row['Close']
                pnl = (exit_price - position['entry_price']) * position['shares']
                cash = position['shares'] * exit_price
                trades.append({
                    'entry_date': str(position['entry_date'].date()),
                    'entry_price': float(position['entry_price']),
                    'exit_date': str(df.index[i].date()),
                    'exit_price': float(exit_price),
                    'pnl': float(pnl),
                    'return_pct': float(current_return * 100),
                    'exit_reason': 'take_profit'
                })
                position = None
                print(f"💰 TAKE PROFIT at ${exit_price:.2f} | P&L: ${pnl:.2f}")
            else:
                # Check AI exit rules
                sell_signal = check_conditions(row, prev_row, exit_rules)
                if sell_signal:
                    exit_price = row['Close']
                    pnl = (exit_price - position['entry_price']) * position['shares']
                    cash = position['shares'] * exit_price
                    trades.append({
                        'entry_date': str(position['entry_date'].date()),
                        'entry_price': float(position['entry_price']),
                        'exit_date': str(df.index[i].date()),
                        'exit_price': float(exit_price),
                        'pnl': float(pnl),
                        'return_pct': float(current_return * 100),
                        'exit_reason': 'signal'
                    })
                    position = None
                    print(f"📉 AI SELL at ${exit_price:.2f} | P&L: ${pnl:.2f}")

        # Track equity
        current_value = cash if position is None else position['shares'] * row['Close']
        equity.append(current_value)

    # Close final position
    if position is not None:
        final_price = df.iloc[-1]['Close']
        cash = position['shares'] * final_price

    final_value = cash
    total_return = (final_value - capital) / capital * 100

    # Calculate metrics (same as simple backtest)
    winning_trades = [t for t in trades if t['pnl'] > 0]
    win_rate = len(winning_trades) / len(trades) * 100 if trades else 0

    equity_array = np.array(equity)
    returns = np.diff(equity_array) / equity_array[:-1]
    sharpe = np.mean(returns) / np.std(returns) * np.sqrt(252) if np.std(returns) > 0 else 0

    peak = capital
    max_dd = 0
    for val in equity:
        if val > peak:
            peak = val
        dd = (peak - val) / peak * 100
        if dd > max_dd:
            max_dd = dd

    print(f"✅ AI Backtest complete: {len(trades)} trades, {total_return:.2f}% return")

    return {
        'ticker': ticker,
        'period': period,
        'initial_capital': capital,
        'final_capital': final_value,
        'total_return_pct': total_return,
        'num_trades': len(trades),
        'win_rate': win_rate,
        'sharpe_ratio': sharpe,
        'max_drawdown': max_dd,
        'trades': trades,
        'equity_curve': [{'date': str(df.index[i].date()), 'value': equity[i]} for i in range(0, len(equity), max(1, len(equity)//100))],
        'strategy_config': strategy_config  # Include the AI config used
    }


def check_conditions(row, prev_row, rules: Dict[str, Any], debug: bool = False) -> bool:
    """
    Check if conditions in rules are met

    Args:
        row: Current row data
        prev_row: Previous row data
        rules: Entry or exit rules with conditions and logic
        debug: Print debug info

    Returns:
        bool: Whether conditions are met
    """
    conditions = rules.get('conditions', [])
    logic = rules.get('logic', 'AND')

    if not conditions:
        if debug:
            print(f"   ⚠️ No conditions defined")
        return False

    results = []

    for cond in conditions:
        indicator = cond.get('indicator')
        condition = cond.get('condition')
        threshold = cond.get('threshold')

        result = False
        if debug:
            print(f"   Checking: {indicator} {condition} {threshold}")

        # RSI conditions
        if indicator == 'RSI' and 'rsi' in row:
            if condition == 'less_than' or condition == '<':
                result = row['rsi'] < threshold
            elif condition == 'greater_than' or condition == '>':
                result = row['rsi'] > threshold
            elif condition == '<=' or condition == 'less_than_or_equal':
                result = row['rsi'] <= threshold
            elif condition == '>=' or condition == 'greater_than_or_equal':
                result = row['rsi'] >= threshold

        # MACD conditions
        elif indicator == 'MACD' and 'macd' in row and prev_row is not None:
            if condition == 'bullish_crossover' or condition == 'crossover_above' or condition == 'crossover':
                result = prev_row['macd'] < prev_row['macd_signal'] and row['macd'] > row['macd_signal']
            elif condition == 'bearish_crossover' or condition == 'crossover_below':
                result = prev_row['macd'] > prev_row['macd_signal'] and row['macd'] < row['macd_signal']

        # EMA conditions
        elif indicator == 'EMA' and 'ema20' in row:
            if condition == 'golden_cross':
                result = row['ema20'] > row['ema50']
            elif condition == 'death_cross':
                result = row['ema20'] < row['ema50']
            elif condition == 'price_above':
                # Price above EMA (use the threshold as the period, default to 20)
                ema_col = f'ema{int(threshold)}' if threshold else 'ema20'
                if ema_col in row:
                    result = row['Close'] > row[ema_col]
            elif condition == 'price_below':
                ema_col = f'ema{int(threshold)}' if threshold else 'ema20'
                if ema_col in row:
                    result = row['Close'] < row[ema_col]

        # SMA conditions
        elif indicator == 'SMA' and 'sma20' in row:
            if condition == 'price_above':
                result = row['Close'] > row['sma20']
            elif condition == 'price_below':
                result = row['Close'] < row['sma20']

        # Bollinger Bands
        elif indicator == 'BB' and 'bb_lower' in row:
            if condition == 'price_below_lower':
                result = row['Close'] < row['bb_lower']
            elif condition == 'price_above_upper':
                result = row['Close'] > row['bb_upper']

        # Generic profit/loss conditions (for exit rules)
        # These are typically used with position tracking, so we skip them here
        # They should be handled by the backtest engine's stop loss / take profit logic
        elif indicator in ['Profit Target', 'Stop Loss', 'profit', 'loss']:
            # These are handled by the main backtest loop, not condition checks
            result = False

        results.append(result)
        if debug:
            print(f"     Result: {result}")

    # Apply logic
    final_result = all(results) if logic == 'AND' else any(results)
    if debug:
        print(f"   Logic: {logic}, Final: {final_result}")
    return final_result
