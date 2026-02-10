from datetime import datetime
from typing import Optional, List
from pydantic import BaseModel, Field


class StockRecommendationBase(BaseModel):
    """Base schema for stock recommendation"""
    stock_symbol: str = Field(..., description="Stock symbol code")
    recommendation: str = Field(..., description="buy/sell/hold")
    composite_score: float = Field(..., ge=-1.0, le=1.0, description="Composite sentiment score")
    confidence_level: str = Field(..., description="high/medium/low confidence")


class StockRecommendationResponse(StockRecommendationBase):
    """Full response schema"""
    id: int
    total_analyses: int
    positive_count: int
    negative_count: int
    neutral_count: int
    avg_sentiment_score: Optional[float]
    avg_confidence: Optional[float]
    reason: Optional[str]
    key_factors: Optional[str]  # JSON string
    analysis_window_days: int
    last_refresh_at: datetime
    created_at: datetime

    class Config:
        from_attributes = True


class StockRecommendationListResponse(BaseModel):
    """List response with pagination"""
    items: List[StockRecommendationResponse]
    total: int
    skip: int
    limit: int


class RefreshRecommendationsRequest(BaseModel):
    """Request to refresh recommendations"""
    stock_symbols: Optional[List[str]] = Field(None, description="Specific symbols to refresh (empty = all)")
    analysis_window_days: int = Field(7, ge=1, le=90, description="Days to look back")
    force_refresh: bool = Field(False, description="Force refresh even if recent")


class RefreshRecommendationsResponse(BaseModel):
    """Response from refresh operation"""
    status: str
    refreshed: int
    created: int
    skipped: int
    failed: int
    analysis_window_days: int
