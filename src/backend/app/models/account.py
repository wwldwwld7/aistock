from sqlalchemy import Column, Integer, String, Float, DateTime
from sqlalchemy.sql import func
from app.database import Base


class Account(Base):
    __tablename__ = "accounts"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    total_balance = Column(Float, default=0.0)
    available_balance = Column(Float, default=0.0)
    invested_amount = Column(Float, default=0.0)
    total_profit = Column(Float, default=0.0)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now(), default=func.now())

    def __repr__(self):
        return f"<Account(id={self.id}, name={self.name}, balance={self.total_balance})>"
