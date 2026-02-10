from sqlalchemy import Column, Integer, String, Float, DateTime, ForeignKey, Enum
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
from app.database import Base
import enum


class TradeType(str, enum.Enum):
    buy = "buy"
    sell = "sell"


class TradeSource(str, enum.Enum):
    manual = "manual"
    auto = "auto"


class TradeStatus(str, enum.Enum):
    pending = "pending"
    completed = "completed"
    cancelled = "cancelled"
    failed = "failed"


class Trade(Base):
    __tablename__ = "trades"

    id = Column(Integer, primary_key=True, index=True)
    account_id = Column(Integer, ForeignKey("accounts.id"), nullable=False)
    stock_symbol = Column(String, nullable=False, index=True)
    stock_name = Column(String, nullable=False)
    trade_type = Column(String, nullable=False)  # buy / sell
    quantity = Column(Integer, nullable=False)
    price = Column(Float, nullable=False)
    total_amount = Column(Float, nullable=False)
    fee = Column(Float, default=0.0)
    trade_source = Column(String, default="manual")  # manual / auto
    strategy_name = Column(String, nullable=True)
    status = Column(String, default="completed")  # pending/completed/cancelled/failed
    executed_at = Column(DateTime(timezone=True), default=func.now())
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    account = relationship("Account", backref="trades")

    def __repr__(self):
        return f"<Trade(id={self.id}, {self.trade_type} {self.stock_symbol} x{self.quantity})>"
