from sqlalchemy import Column, Integer, String, Float, Text, DateTime
from sqlalchemy.sql import func
from app.database import Base


class StockRecommendation(Base):
    """
    Stock recommendation based on aggregated news analysis.
    Cached results for performance, refreshed periodically.
    """
    __tablename__ = "stock_recommendations"

    id = Column(Integer, primary_key=True, index=True)
    stock_symbol = Column(String, index=True, nullable=False, unique=True)

    # Recommendation fields
    recommendation = Column(String, nullable=False)  # "buy", "sell", "hold"
    composite_score = Column(Float, nullable=False)  # -1.0 to 1.0
    confidence_level = Column(String, nullable=False)  # "high", "medium", "low"

    # Supporting data
    total_analyses = Column(Integer, nullable=False, default=0)
    positive_count = Column(Integer, nullable=False, default=0)
    negative_count = Column(Integer, nullable=False, default=0)
    neutral_count = Column(Integer, nullable=False, default=0)
    avg_sentiment_score = Column(Float, nullable=True)
    avg_confidence = Column(Float, nullable=True)

    # Reasoning
    reason = Column(Text, nullable=True)  # Human-readable explanation
    key_factors = Column(Text, nullable=True)  # JSON array of factors

    # Time window metadata
    analysis_window_days = Column(Integer, nullable=False, default=7)
    last_refresh_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    def __repr__(self):
        return f"<StockRecommendation(symbol={self.stock_symbol}, rec={self.recommendation}, score={self.composite_score})>"
