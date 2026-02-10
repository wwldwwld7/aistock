from datetime import datetime
from typing import Optional, List
from pydantic import BaseModel, Field


class NewsBase(BaseModel):
    title: str = Field(..., description="News article title")
    content: Optional[str] = Field(None, description="News article content")
    source: str = Field(..., description="News source name")
    url: str = Field(..., description="Original article URL")
    category: Optional[str] = Field(None, description="News category")
    stock_symbols: Optional[str] = Field(None, description="Related stock symbols (CSV)")
    published_at: Optional[datetime] = Field(None, description="Article publication date")


class NewsCreate(NewsBase):
    pass


class NewsResponse(NewsBase):
    id: int
    collected_at: datetime
    updated_at: Optional[datetime] = None
    created_at: datetime

    class Config:
        from_attributes = True


class NewsListResponse(BaseModel):
    items: List[NewsResponse]
    total: int
    skip: int
    limit: int


class NewsCollectResponse(BaseModel):
    status: str
    collected: int
    duplicates_skipped: int
    sources: List[str]
