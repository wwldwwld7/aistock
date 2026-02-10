from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.stock import Stock
from app.schemas.stock import StockResponse, StockPriceResponse, StockSearchResult
from app.services.stock_service import (
    get_all_tickers,
    get_stock_info,
    get_stock_price,
    search_stocks
)

router = APIRouter()


@router.get("/stocks", response_model=List[StockResponse])
async def list_stocks(
    skip: int = Query(0, ge=0, description="Number of records to skip"),
    limit: int = Query(100, ge=1, le=1000, description="Maximum number of records to return"),
    market: Optional[str] = Query(None, description="Filter by market: KOSPI, KOSDAQ, or KONEX"),
    db: Session = Depends(get_db)
):
    """
    List stocks with pagination and optional market filtering.

    Caching strategy:
    - Returns stocks from database
    - Use POST /api/stocks/sync to update database with latest PyKRX data
    """
    query = db.query(Stock)

    # Apply market filter if provided
    if market:
        query = query.filter(Stock.market == market.upper())

    # Apply pagination
    stocks = query.offset(skip).limit(limit).all()

    return stocks


@router.get("/stocks/search", response_model=List[StockSearchResult])
async def search_stocks_endpoint(
    q: str = Query(..., min_length=1, description="Search query (stock name or code)"),
    limit: int = Query(20, ge=1, le=100, description="Maximum number of results"),
    db: Session = Depends(get_db)
):
    """
    Search stocks by name or code.

    Returns stocks from database that match the query.
    """
    results = search_stocks(q, db, limit)

    return [
        StockSearchResult(
            symbol=stock.symbol,
            name=stock.name,
            market=stock.market,
            current_price=stock.current_price,
            change_rate=stock.change_rate
        )
        for stock in results
    ]


@router.get("/stocks/{symbol}", response_model=StockResponse)
async def get_stock_detail(
    symbol: str,
    db: Session = Depends(get_db)
):
    """
    Get stock detail information.

    Caching strategy:
    - Checks database first
    - If not found, queries PyKRX and saves to database
    """
    stock = get_stock_info(symbol, db)

    if not stock:
        raise HTTPException(
            status_code=404,
            detail=f"Stock with symbol '{symbol}' not found"
        )

    return stock


@router.get("/stocks/{symbol}/price", response_model=StockPriceResponse)
async def get_stock_price_endpoint(symbol: str):
    """
    Get real-time stock price.

    Caching strategy:
    - Always queries PyKRX for latest data
    - Queries last 5 days and uses the most recent available data
    - Calculates change_rate from previous close
    """
    price_data = get_stock_price(symbol)

    if not price_data:
        raise HTTPException(
            status_code=404,
            detail=f"Price data for stock '{symbol}' not found or unavailable"
        )

    return price_data


@router.post("/stocks/sync")
async def sync_stocks(
    market: str = Query("ALL", description="Market to sync: KOSPI, KOSDAQ, KONEX, or ALL"),
    db: Session = Depends(get_db)
):
    """
    Sync database with PyKRX stock data (Admin endpoint).

    Fetches all tickers from PyKRX and updates the database.
    This operation may take some time depending on the market size.
    """
    try:
        # Get all tickers from PyKRX
        tickers = get_all_tickers(market)

        added_count = 0
        updated_count = 0

        for ticker_data in tickers:
            # Check if stock exists in database
            existing_stock = db.query(Stock).filter(
                Stock.symbol == ticker_data["symbol"]
            ).first()

            if existing_stock:
                # Update existing stock
                existing_stock.name = ticker_data["name"]
                existing_stock.market = ticker_data["market"]
                updated_count += 1
            else:
                # Add new stock
                new_stock = Stock(
                    symbol=ticker_data["symbol"],
                    name=ticker_data["name"],
                    market=ticker_data["market"]
                )
                db.add(new_stock)
                added_count += 1

        db.commit()

        return {
            "status": "success",
            "message": f"Database synced successfully",
            "market": market,
            "added": added_count,
            "updated": updated_count,
            "total": added_count + updated_count
        }

    except Exception as e:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail=f"Error syncing stocks: {str(e)}"
        )
