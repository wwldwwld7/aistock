from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.database import get_db
from app.schemas.news_analysis import (
    NewsAnalysisResponse,
    NewsAnalysisListResponse,
    AnalyzeNewsRequest,
    AnalyzeNewsResponse
)
from app.services.news_analysis_service import (
    analyze_single_news,
    analyze_multiple_news,
    get_analysis_by_news_id,
    get_analyses_list
)

router = APIRouter()


# Static routes MUST come before dynamic routes to avoid path matching issues
@router.post("/news/analyze", response_model=AnalyzeNewsResponse)
async def analyze_news_batch(
    request: AnalyzeNewsRequest,
    db: Session = Depends(get_db)
):
    """
    Analyze one or more news articles with Claude AI.

    - **news_ids**: List of news IDs to analyze
    - **force_reanalyze**: If true, re-analyze even if analysis exists
    """
    if not request.news_ids:
        raise HTTPException(status_code=400, detail="news_ids cannot be empty")

    if len(request.news_ids) > 50:
        raise HTTPException(status_code=400, detail="Cannot analyze more than 50 articles at once")

    try:
        result = analyze_multiple_news(
            db,
            news_ids=request.news_ids,
            force_reanalyze=request.force_reanalyze
        )

        return AnalyzeNewsResponse(
            status=result["status"],
            analyzed=result["analyzed"],
            skipped=result["skipped"],
            failed=result["failed"],
            results=result["results"]
        )

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Analysis failed: {str(e)}")


@router.get("/news/analyses", response_model=NewsAnalysisListResponse)
async def list_news_analyses(
    skip: int = Query(0, ge=0, description="Number of records to skip"),
    limit: int = Query(20, ge=1, le=100, description="Maximum number of records"),
    sentiment: Optional[str] = Query(None, description="Filter by sentiment"),
    impact_level: Optional[str] = Query(None, description="Filter by impact level"),
    db: Session = Depends(get_db)
):
    """
    Get list of news analyses with filtering.

    - **sentiment**: Filter by sentiment (positive/neutral/negative)
    - **impact_level**: Filter by impact level (high/medium/low)
    """
    result = get_analyses_list(
        db,
        skip=skip,
        limit=limit,
        sentiment=sentiment,
        impact_level=impact_level
    )

    return result


@router.get("/news/{news_id}/analysis", response_model=NewsAnalysisResponse)
async def get_news_analysis(
    news_id: int,
    db: Session = Depends(get_db)
):
    """
    Get the latest analysis for a specific news article.
    """
    analysis = get_analysis_by_news_id(db, news_id, latest_only=True)

    if not analysis:
        raise HTTPException(
            status_code=404,
            detail=f"No analysis found for news {news_id}"
        )

    return analysis


@router.post("/news/{news_id}/analyze", response_model=NewsAnalysisResponse)
async def analyze_single_news_endpoint(
    news_id: int,
    force_reanalyze: bool = Query(False, description="Force re-analysis"),
    db: Session = Depends(get_db)
):
    """
    Analyze a single news article with Claude AI.

    - **news_id**: ID of the news article to analyze
    - **force_reanalyze**: If true, re-analyze even if analysis exists
    """
    result = analyze_single_news(db, news_id, force_reanalyze)

    if not result:
        raise HTTPException(
            status_code=500,
            detail=f"Failed to analyze news {news_id}"
        )

    return result
