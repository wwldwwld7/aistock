from datetime import datetime, timedelta
from typing import List, Optional, Dict, Any
from pykrx import stock as pykrx_stock
from sqlalchemy.orm import Session
from app.models.stock import Stock
from app.schemas.stock import StockPriceResponse


def get_all_tickers(market: str = "ALL") -> List[Dict[str, str]]:
    """
    Get all stock tickers from PyKRX.

    Args:
        market: Market type - "KOSPI", "KOSDAQ", "KONEX", or "ALL"

    Returns:
        List of dictionaries containing symbol, name, and market
    """
    today = datetime.now().strftime("%Y%m%d")
    all_stocks = []

    markets = ["KOSPI", "KOSDAQ", "KONEX"] if market == "ALL" else [market]

    for mkt in markets:
        try:
            tickers = pykrx_stock.get_market_ticker_list(today, market=mkt)
            for ticker in tickers:
                name = pykrx_stock.get_market_ticker_name(ticker)
                all_stocks.append({
                    "symbol": ticker,
                    "name": name,
                    "market": mkt
                })
        except Exception as e:
            print(f"Error fetching tickers for {mkt}: {str(e)}")
            continue

    return all_stocks


def get_stock_info(symbol: str, db: Session) -> Optional[Stock]:
    """
    Get stock basic information from database.
    If not found, fetch from PyKRX and save to database.

    Args:
        symbol: Stock code
        db: Database session

    Returns:
        Stock object or None
    """
    # Check database first
    stock = db.query(Stock).filter(Stock.symbol == symbol).first()

    if stock:
        return stock

    # If not in database, fetch from PyKRX
    try:
        today = datetime.now().strftime("%Y%m%d")
        name = pykrx_stock.get_market_ticker_name(symbol)

        if not name:
            return None

        # Determine market type
        market = None
        for mkt in ["KOSPI", "KOSDAQ", "KONEX"]:
            tickers = pykrx_stock.get_market_ticker_list(today, market=mkt)
            if symbol in tickers:
                market = mkt
                break

        if not market:
            return None

        # Create new stock entry
        stock = Stock(
            symbol=symbol,
            name=name,
            market=market
        )
        db.add(stock)
        db.commit()
        db.refresh(stock)

        return stock

    except Exception as e:
        print(f"Error fetching stock info for {symbol}: {str(e)}")
        return None


def get_stock_price(symbol: str) -> Optional[StockPriceResponse]:
    """
    Get real-time stock price from PyKRX.
    Query last 5 days and use the latest available data.

    Args:
        symbol: Stock code

    Returns:
        StockPriceResponse or None
    """
    try:
        # Get last 5 days of data
        end_date = datetime.now()
        start_date = end_date - timedelta(days=5)

        df = pykrx_stock.get_market_ohlcv_by_date(
            start_date.strftime("%Y%m%d"),
            end_date.strftime("%Y%m%d"),
            symbol
        )

        if df.empty:
            return None

        # Get the latest available data
        latest = df.iloc[-1]
        latest_date = df.index[-1].strftime("%Y-%m-%d")

        # Get previous close for change rate calculation
        previous_close = df.iloc[-2]["종가"] if len(df) > 1 else latest["시가"]

        # Calculate change rate
        current_price = latest["종가"]
        change_rate = ((current_price - previous_close) / previous_close) * 100 if previous_close > 0 else 0.0

        # Get stock name
        name = pykrx_stock.get_market_ticker_name(symbol)

        return StockPriceResponse(
            symbol=symbol,
            name=name,
            current_price=float(current_price),
            open_price=float(latest["시가"]),
            high_price=float(latest["고가"]),
            low_price=float(latest["저가"]),
            volume=int(latest["거래량"]),
            change_rate=round(change_rate, 2),
            previous_close=float(previous_close),
            date=latest_date
        )

    except Exception as e:
        print(f"Error fetching stock price for {symbol}: {str(e)}")
        return None


def search_stocks(query: str, db: Session, limit: int = 20) -> List[Stock]:
    """
    Search stocks by name or code.

    Args:
        query: Search query (stock name or code)
        db: Database session
        limit: Maximum number of results

    Returns:
        List of Stock objects matching the query
    """
    # Search in database by symbol or name
    results = db.query(Stock).filter(
        (Stock.symbol.like(f"%{query}%")) | (Stock.name.like(f"%{query}%"))
    ).limit(limit).all()

    return results
