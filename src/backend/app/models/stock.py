from sqlalchemy import Column, Integer, String, Float, DateTime
from sqlalchemy.sql import func
from app.database import Base


class Stock(Base):
    """
    Stock model representing stock information in the database.
    """
    __tablename__ = "stocks"

    id = Column(Integer, primary_key=True, index=True)
    symbol = Column(String, unique=True, index=True, nullable=False)  # Stock code (e.g., "005930")
    name = Column(String, nullable=False)  # Stock name (e.g., "삼성전자")
    market = Column(String, nullable=False)  # Market type: KOSPI/KOSDAQ/KONEX
    sector = Column(String, nullable=True)  # Industry sector
    current_price = Column(Float, nullable=True)  # Current price
    change_rate = Column(Float, nullable=True)  # Change rate (%)
    updated_at = Column(DateTime(timezone=True), onupdate=func.now(), default=func.now())
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    def __repr__(self):
        return f"<Stock(symbol={self.symbol}, name={self.name}, market={self.market})>"
