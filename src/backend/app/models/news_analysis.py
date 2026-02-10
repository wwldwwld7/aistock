from sqlalchemy import Column, Integer, String, Float, Text, DateTime, ForeignKey
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.database import Base


class NewsAnalysis(Base):
    """
    NewsAnalysis model representing AI analysis results for news articles.

    One News article can have multiple analyses (for re-analysis scenarios).
    """
    __tablename__ = "news_analyses"

    id = Column(Integer, primary_key=True, index=True)
    news_id = Column(Integer, ForeignKey("news.id", ondelete="CASCADE"),
                     nullable=False, index=True)

    # Core analysis fields
    sentiment = Column(String, nullable=False)  # "positive", "neutral", "negative"
    sentiment_score = Column(Float, nullable=False)  # -1.0 to 1.0
    impact_level = Column(String, nullable=False)  # "high", "medium", "low"
    key_points = Column(Text, nullable=True)  # JSON string of array
    related_stocks = Column(String, nullable=True)  # CSV of stock symbols
    analysis_text = Column(Text, nullable=False)  # Full explanation

    # Metadata
    model_version = Column(String, nullable=True)
    confidence_score = Column(Float, nullable=True)  # 0.0 to 1.0
    analysis_duration_ms = Column(Integer, nullable=True)

    # Timestamps
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    # Relationships
    news = relationship("News", backref="analyses")

    def __repr__(self):
        return f"<NewsAnalysis(news_id={self.news_id}, sentiment={self.sentiment})>"
