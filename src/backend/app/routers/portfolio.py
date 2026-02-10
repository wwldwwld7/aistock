from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.portfolio import Portfolio
from app.models.account import Account
from app.schemas.portfolio import (
    PortfolioCreate, PortfolioUpdate, PortfolioResponse, PortfolioSummary
)
from app.schemas.account import AccountCreate, AccountUpdate, AccountResponse

router = APIRouter()


# ==================== Account Endpoints ====================

@router.get("/account", response_model=List[AccountResponse])
async def list_accounts(db: Session = Depends(get_db)):
    return db.query(Account).all()


@router.post("/account", response_model=AccountResponse)
async def create_account(account: AccountCreate, db: Session = Depends(get_db)):
    db_account = Account(**account.model_dump())
    db.add(db_account)
    db.commit()
    db.refresh(db_account)
    return db_account


@router.get("/account/{account_id}", response_model=AccountResponse)
async def get_account(account_id: int, db: Session = Depends(get_db)):
    account = db.query(Account).filter(Account.id == account_id).first()
    if not account:
        raise HTTPException(status_code=404, detail="Account not found")
    return account


@router.put("/account/{account_id}", response_model=AccountResponse)
async def update_account(account_id: int, data: AccountUpdate, db: Session = Depends(get_db)):
    account = db.query(Account).filter(Account.id == account_id).first()
    if not account:
        raise HTTPException(status_code=404, detail="Account not found")

    update_data = data.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(account, key, value)

    db.commit()
    db.refresh(account)
    return account


# ==================== Portfolio Endpoints ====================

@router.get("/portfolio", response_model=List[PortfolioResponse])
async def list_portfolio(
    account_id: Optional[int] = Query(None, description="Filter by account ID"),
    db: Session = Depends(get_db)
):
    query = db.query(Portfolio)
    if account_id:
        query = query.filter(Portfolio.account_id == account_id)
    return query.all()


@router.get("/portfolio/summary", response_model=PortfolioSummary)
async def get_portfolio_summary(
    account_id: Optional[int] = Query(None, description="Filter by account ID"),
    db: Session = Depends(get_db)
):
    query = db.query(Portfolio)
    if account_id:
        query = query.filter(Portfolio.account_id == account_id)

    items = query.all()

    total_invested = sum(p.avg_buy_price * p.quantity for p in items)
    total_value = sum((p.current_price or p.avg_buy_price) * p.quantity for p in items)
    total_profit = total_value - total_invested
    total_profit_rate = (total_profit / total_invested * 100) if total_invested > 0 else 0.0

    return PortfolioSummary(
        total_asset=total_value,
        total_invested=total_invested,
        total_profit=total_profit,
        total_profit_rate=round(total_profit_rate, 2),
        stock_count=len(items),
        items=items
    )


@router.post("/portfolio", response_model=PortfolioResponse)
async def create_portfolio(portfolio: PortfolioCreate, db: Session = Depends(get_db)):
    account = db.query(Account).filter(Account.id == portfolio.account_id).first()
    if not account:
        raise HTTPException(status_code=404, detail="Account not found")

    data = portfolio.model_dump()
    price = data.get("current_price") or data["avg_buy_price"]
    data["total_value"] = price * data["quantity"]
    if data["avg_buy_price"] > 0:
        data["profit_rate"] = round((price - data["avg_buy_price"]) / data["avg_buy_price"] * 100, 2)

    db_portfolio = Portfolio(**data)
    db.add(db_portfolio)
    db.commit()
    db.refresh(db_portfolio)
    return db_portfolio


@router.put("/portfolio/{portfolio_id}", response_model=PortfolioResponse)
async def update_portfolio(portfolio_id: int, data: PortfolioUpdate, db: Session = Depends(get_db)):
    portfolio = db.query(Portfolio).filter(Portfolio.id == portfolio_id).first()
    if not portfolio:
        raise HTTPException(status_code=404, detail="Portfolio item not found")

    update_data = data.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(portfolio, key, value)

    price = portfolio.current_price or portfolio.avg_buy_price
    portfolio.total_value = price * portfolio.quantity
    if portfolio.avg_buy_price > 0:
        portfolio.profit_rate = round((price - portfolio.avg_buy_price) / portfolio.avg_buy_price * 100, 2)

    db.commit()
    db.refresh(portfolio)
    return portfolio


@router.delete("/portfolio/{portfolio_id}")
async def delete_portfolio(portfolio_id: int, db: Session = Depends(get_db)):
    portfolio = db.query(Portfolio).filter(Portfolio.id == portfolio_id).first()
    if not portfolio:
        raise HTTPException(status_code=404, detail="Portfolio item not found")

    db.delete(portfolio)
    db.commit()
    return {"status": "success", "message": "Portfolio item deleted"}
