from datetime import datetime
from typing import Optional
from pydantic import BaseModel, Field


class StockBase(BaseModel):
    """Base schema for stock information"""
    symbol: str = Field(..., description="Stock code (e.g., '005930')")
    name: str = Field(..., description="Stock name (e.g., '삼성전자')")
    market: str = Field(..., description="Market type: KOSPI/KOSDAQ/KONEX")
    sector: Optional[str] = Field(None, description="Industry sector")


class StockResponse(StockBase):
    """Schema for stock database responses"""
    id: int
    current_price: Optional[float] = Field(None, description="Current stock price")
    change_rate: Optional[float] = Field(None, description="Price change rate (%)")
    updated_at: datetime
    created_at: datetime

    class Config:
        from_attributes = True


class StockPriceResponse(BaseModel):
    """Schema for real-time stock price"""
    symbol: str = Field(..., description="Stock code")
    name: str = Field(..., description="Stock name")
    current_price: float = Field(..., description="Current price")
    open_price: float = Field(..., description="Opening price")
    high_price: float = Field(..., description="High price")
    low_price: float = Field(..., description="Low price")
    volume: int = Field(..., description="Trading volume")
    change_rate: float = Field(..., description="Change rate from previous close (%)")
    previous_close: float = Field(..., description="Previous closing price")
    date: str = Field(..., description="Price date (YYYY-MM-DD)")


class StockSearchResult(BaseModel):
    """Schema for stock search results"""
    symbol: str
    name: str
    market: str
    current_price: Optional[float] = None
    change_rate: Optional[float] = None

    class Config:
        from_attributes = True
