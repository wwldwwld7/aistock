from datetime import datetime
from typing import Optional
from pydantic import BaseModel, Field


class AccountBase(BaseModel):
    name: str = Field(..., description="Account name")
    total_balance: float = Field(0.0, description="Total balance")
    available_balance: float = Field(0.0, description="Available balance for trading")


class AccountCreate(AccountBase):
    pass


class AccountUpdate(BaseModel):
    name: Optional[str] = None
    total_balance: Optional[float] = None
    available_balance: Optional[float] = None
    invested_amount: Optional[float] = None
    total_profit: Optional[float] = None


class AccountResponse(AccountBase):
    id: int
    invested_amount: float = 0.0
    total_profit: float = 0.0
    created_at: datetime
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True
