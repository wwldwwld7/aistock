from datetime import datetime
from typing import Optional, List
from pydantic import BaseModel, Field


class TradeBase(BaseModel):
    account_id: int = Field(..., description="Account ID")
    stock_symbol: str = Field(..., description="Stock symbol code")
    stock_name: str = Field(..., description="Stock name")
    trade_type: str = Field(..., description="Trade type: buy or sell")
    quantity: int = Field(..., description="Trade quantity")
    price: float = Field(..., description="Trade price per unit")


class TradeCreate(TradeBase):
    fee: Optional[float] = 0.0
    trade_source: str = Field("manual", description="Trade source: manual or auto")
    strategy_name: Optional[str] = None


class TradeResponse(TradeBase):
    id: int
    total_amount: float = 0.0
    fee: float = 0.0
    trade_source: str = "manual"
    strategy_name: Optional[str] = None
    status: str = "completed"
    executed_at: Optional[datetime] = None
    created_at: datetime

    class Config:
        from_attributes = True


class TradeFilter(BaseModel):
    account_id: Optional[int] = None
    stock_symbol: Optional[str] = None
    trade_type: Optional[str] = None
    trade_source: Optional[str] = None
    status: Optional[str] = None
    start_date: Optional[datetime] = None
    end_date: Optional[datetime] = None


class TradeStats(BaseModel):
    total_trades: int = 0
    buy_count: int = 0
    sell_count: int = 0
    total_buy_amount: float = 0.0
    total_sell_amount: float = 0.0
    total_fee: float = 0.0
    win_count: int = 0
    loss_count: int = 0
    win_rate: float = 0.0
