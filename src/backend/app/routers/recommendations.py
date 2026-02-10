from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.database import get_db
from app.schemas.stock_recommendation import (
    StockRecommendationResponse,
    StockRecommendationListResponse,
    RefreshRecommendationsRequest,
    RefreshRecommendationsResponse
)
from app.services.recommendation_service import (
    get_recommendation_by_symbol,
    get_recommendations_list,
    refresh_single_stock_recommendation,
    refresh_all_recommendations
)

router = APIRouter()


@router.get("/recommendations", response_model=StockRecommendationListResponse)
async def list_recommendations(
    skip: int = Query(0, ge=0, description="Number of records to skip"),
    limit: int = Query(20, ge=1, le=100, description="Maximum number of records"),
    recommendation: Optional[str] = Query(None, description="Filter by recommendation: buy/sell/hold"),
    confidence_level: Optional[str] = Query(None, description="Filter by confidence: high/medium/low"),
    sort_by: str = Query("composite_score", description="Sort by: composite_score/total_analyses/updated"),
    db: Session = Depends(get_db)
):
    """
    Get list of stock recommendations with filtering and sorting.

    - **recommendation**: Filter by buy/sell/hold
    - **confidence_level**: Filter by high/medium/low
    - **sort_by**: composite_score (default), total_analyses, updated
    """
    result = get_recommendations_list(
        db,
        skip=skip,
        limit=limit,
        recommendation=recommendation,
        confidence_level=confidence_level,
        sort_by=sort_by
    )

    return StockRecommendationListResponse(**result)


@router.get("/recommendations/{stock_symbol}", response_model=StockRecommendationResponse)
async def get_stock_recommendation(
    stock_symbol: str,
    db: Session = Depends(get_db)
):
    """
    Get recommendation for a specific stock.
    """
    recommendation = get_recommendation_by_symbol(db, stock_symbol)

    if not recommendation:
        raise HTTPException(
            status_code=404,
            detail=f"No recommendation found for stock {stock_symbol}"
        )

    return recommendation


@router.post("/recommendations/refresh", response_model=RefreshRecommendationsResponse)
async def refresh_recommendations(
    request: RefreshRecommendationsRequest = RefreshRecommendationsRequest(),
    db: Session = Depends(get_db)
):
    """
    Refresh stock recommendations (manual trigger).

    - **stock_symbols**: List of symbols to refresh (empty = all stocks)
    - **analysis_window_days**: Days to look back (default: 7)
    - **force_refresh**: Force refresh even if recently updated
    """
    try:
        result = refresh_all_recommendations(
            db,
            stock_symbols=request.stock_symbols,
            window_days=request.analysis_window_days,
            force_refresh=request.force_refresh
        )

        return RefreshRecommendationsResponse(**result)

    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Failed to refresh recommendations: {str(e)}"
        )


@router.post("/recommendations/{stock_symbol}/refresh", response_model=StockRecommendationResponse)
async def refresh_single_recommendation(
    stock_symbol: str,
    window_days: int = Query(7, ge=1, le=90, description="Days to look back"),
    force_refresh: bool = Query(False, description="Force refresh"),
    db: Session = Depends(get_db)
):
    """
    Refresh recommendation for a single stock.
    """
    try:
        result = refresh_single_stock_recommendation(
            db,
            stock_symbol=stock_symbol,
            window_days=window_days,
            force_refresh=force_refresh
        )

        if not result:
            raise HTTPException(
                status_code=404,
                detail=f"No analyses found for stock {stock_symbol} in last {window_days} days"
            )

        return result

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Failed to refresh recommendation: {str(e)}"
        )
