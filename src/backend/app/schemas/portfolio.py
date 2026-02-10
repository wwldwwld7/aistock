from datetime import datetime
from typing import Optional, List
from pydantic import BaseModel, Field


class PortfolioBase(BaseModel):
    account_id: int = Field(..., description="Account ID")
    stock_symbol: str = Field(..., description="Stock symbol code")
    stock_name: str = Field(..., description="Stock name")
    quantity: int = Field(0, description="Holding quantity")
    avg_buy_price: float = Field(0.0, description="Average buy price")


class PortfolioCreate(PortfolioBase):
    current_price: Optional[float] = None


class PortfolioUpdate(BaseModel):
    quantity: Optional[int] = None
    avg_buy_price: Optional[float] = None
    current_price: Optional[float] = None
    stop_loss_rate: Optional[float] = None
    take_profit_rate: Optional[float] = None


class PortfolioResponse(PortfolioBase):
    id: int
    current_price: Optional[float] = None
    total_value: float = 0.0
    profit_rate: float = 0.0
    stop_loss_rate: Optional[float] = None
    take_profit_rate: Optional[float] = None
    created_at: datetime
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class PortfolioSummary(BaseModel):
    total_asset: float = Field(0.0, description="Total asset value")
    total_invested: float = Field(0.0, description="Total invested amount")
    total_profit: float = Field(0.0, description="Total profit/loss")
    total_profit_rate: float = Field(0.0, description="Total profit rate (%)")
    stock_count: int = Field(0, description="Number of holding stocks")
    items: List[PortfolioResponse] = []
