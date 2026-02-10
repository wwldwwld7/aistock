from datetime import datetime
from typing import Optional, List
from pydantic import BaseModel, Field


class NewsAnalysisBase(BaseModel):
    """Base schema for news analysis"""
    sentiment: str = Field(..., description="Sentiment: positive/neutral/negative")
    sentiment_score: float = Field(..., ge=-1.0, le=1.0,
                                   description="Sentiment score from -1.0 to 1.0")
    impact_level: str = Field(..., description="Impact level: high/medium/low")
    key_points: Optional[str] = Field(None, description="JSON array of key insights")
    related_stocks: Optional[str] = Field(None, description="CSV of related stock symbols")
    analysis_text: str = Field(..., description="Full analysis text")


class NewsAnalysisCreate(NewsAnalysisBase):
    """Schema for creating news analysis"""
    news_id: int
    model_version: Optional[str] = None
    confidence_score: Optional[float] = Field(None, ge=0.0, le=1.0)
    analysis_duration_ms: Optional[int] = None


class NewsAnalysisResponse(NewsAnalysisBase):
    """Schema for news analysis responses"""
    id: int
    news_id: int
    model_version: Optional[str] = None
    confidence_score: Optional[float] = None
    analysis_duration_ms: Optional[int] = None
    created_at: datetime

    class Config:
        from_attributes = True


class NewsAnalysisListResponse(BaseModel):
    """Schema for list of analyses"""
    items: List[NewsAnalysisResponse]
    total: int
    skip: int
    limit: int


class AnalyzeNewsRequest(BaseModel):
    """Request schema for analyzing news"""
    news_ids: List[int] = Field(..., description="List of news IDs to analyze")
    force_reanalyze: bool = Field(False, description="Force re-analysis even if exists")


class AnalyzeNewsResponse(BaseModel):
    """Response schema for batch analysis"""
    status: str
    analyzed: int
    skipped: int  # Already analyzed and not forced
    failed: int
    results: List[NewsAnalysisResponse]
