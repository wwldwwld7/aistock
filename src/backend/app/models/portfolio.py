from sqlalchemy import Column, Integer, String, Float, DateTime, ForeignKey
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
from app.database import Base


class Portfolio(Base):
    __tablename__ = "portfolios"

    id = Column(Integer, primary_key=True, index=True)
    account_id = Column(Integer, ForeignKey("accounts.id"), nullable=False)
    stock_symbol = Column(String, nullable=False, index=True)
    stock_name = Column(String, nullable=False)
    quantity = Column(Integer, default=0)
    avg_buy_price = Column(Float, default=0.0)
    current_price = Column(Float, nullable=True)
    total_value = Column(Float, default=0.0)
    profit_rate = Column(Float, default=0.0)
    stop_loss_rate = Column(Float, nullable=True)
    take_profit_rate = Column(Float, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now(), default=func.now())

    account = relationship("Account", backref="portfolios")

    def __repr__(self):
        return f"<Portfolio(symbol={self.stock_symbol}, qty={self.quantity})>"
