from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import func as sql_func

from app.database import get_db
from app.models.trade import Trade
from app.schemas.trade import TradeCreate, TradeResponse, TradeStats
from app.services.trade_service import execute_trade

router = APIRouter()


@router.get("/trades", response_model=List[TradeResponse])
async def list_trades(
    account_id: Optional[int] = Query(None),
    stock_symbol: Optional[str] = Query(None),
    trade_type: Optional[str] = Query(None),
    trade_source: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    limit: int = Query(50, le=200),
    offset: int = Query(0),
    db: Session = Depends(get_db)
):
    query = db.query(Trade)
    if account_id:
        query = query.filter(Trade.account_id == account_id)
    if stock_symbol:
        query = query.filter(Trade.stock_symbol == stock_symbol)
    if trade_type:
        query = query.filter(Trade.trade_type == trade_type)
    if trade_source:
        query = query.filter(Trade.trade_source == trade_source)
    if status:
        query = query.filter(Trade.status == status)

    return query.order_by(Trade.created_at.desc()).offset(offset).limit(limit).all()


@router.get("/trades/stats", response_model=TradeStats)
async def get_trade_stats(
    account_id: Optional[int] = Query(None),
    db: Session = Depends(get_db)
):
    query = db.query(Trade).filter(Trade.status == "completed")
    if account_id:
        query = query.filter(Trade.account_id == account_id)

    trades = query.all()
    buy_trades = [t for t in trades if t.trade_type == "buy"]
    sell_trades = [t for t in trades if t.trade_type == "sell"]

    # Calculate win/loss from sell trades
    win_count = 0
    loss_count = 0
    for sell in sell_trades:
        # Find matching buy trades for this symbol
        buys = [t for t in buy_trades if t.stock_symbol == sell.stock_symbol]
        if buys:
            avg_buy_price = sum(b.price * b.quantity for b in buys) / max(sum(b.quantity for b in buys), 1)
            if sell.price > avg_buy_price:
                win_count += 1
            else:
                loss_count += 1

    total_sell = win_count + loss_count

    return TradeStats(
        total_trades=len(trades),
        buy_count=len(buy_trades),
        sell_count=len(sell_trades),
        total_buy_amount=sum(t.total_amount for t in buy_trades),
        total_sell_amount=sum(t.total_amount for t in sell_trades),
        total_fee=sum(t.fee for t in trades),
        win_count=win_count,
        loss_count=loss_count,
        win_rate=round(win_count / total_sell * 100, 2) if total_sell > 0 else 0.0
    )


@router.get("/trades/{trade_id}", response_model=TradeResponse)
async def get_trade(trade_id: int, db: Session = Depends(get_db)):
    trade = db.query(Trade).filter(Trade.id == trade_id).first()
    if not trade:
        raise HTTPException(status_code=404, detail="Trade not found")
    return trade


@router.post("/trades", response_model=TradeResponse)
async def create_trade(trade: TradeCreate, db: Session = Depends(get_db)):
    try:
        result = execute_trade(db, trade.model_dump())
        return result
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
