from typing import Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.database import get_db
from app.schemas.news import NewsResponse, NewsListResponse, NewsCollectResponse
from app.services.news_service import (
    collect_news_from_rss,
    get_news_list,
    get_news_by_id,
    get_news_categories,
    get_news_sources
)

router = APIRouter()


@router.get("/news", response_model=NewsListResponse)
async def list_news(
    skip: int = Query(0, ge=0, description="Number of records to skip"),
    limit: int = Query(20, ge=1, le=100, description="Maximum number of records to return"),
    category: Optional[str] = Query(None, description="Filter by category"),
    source: Optional[str] = Query(None, description="Filter by source"),
    stock_symbol: Optional[str] = Query(None, description="Filter by related stock symbol"),
    search: Optional[str] = Query(None, description="Search in title"),
    db: Session = Depends(get_db)
):
    """Get news list with filtering and pagination."""
    result = get_news_list(
        db, skip=skip, limit=limit,
        category=category, source=source,
        stock_symbol=stock_symbol, search_query=search
    )
    return result


@router.get("/news/categories", response_model=List[str])
async def list_categories(db: Session = Depends(get_db)):
    """Get all available news categories."""
    return get_news_categories(db)


@router.get("/news/sources", response_model=List[str])
async def list_sources(db: Session = Depends(get_db)):
    """Get all available news sources."""
    return get_news_sources(db)


@router.get("/news/{news_id}", response_model=NewsResponse)
async def get_news_detail(news_id: int, db: Session = Depends(get_db)):
    """Get a specific news article by ID."""
    news = get_news_by_id(db, news_id)
    if not news:
        raise HTTPException(status_code=404, detail=f"News with id {news_id} not found")
    return news


@router.post("/news/collect", response_model=NewsCollectResponse)
async def collect_news(db: Session = Depends(get_db)):
    """Trigger news collection from RSS feeds."""
    try:
        result = collect_news_from_rss(db)
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error collecting news: {str(e)}")
