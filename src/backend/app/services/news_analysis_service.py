import json
import logging
from typing import List, Optional, Dict
from sqlalchemy.orm import Session

from app.models.news import News
from app.models.news_analysis import NewsAnalysis
from app.services.claude_service import analyze_news_with_claude, ClaudeAnalysisError

logger = logging.getLogger(__name__)


def analyze_single_news(
    db: Session,
    news_id: int,
    force_reanalyze: bool = False
) -> Optional[NewsAnalysis]:
    """
    Analyze a single news article with Claude.

    Args:
        db: Database session
        news_id: ID of news to analyze
        force_reanalyze: If True, create new analysis even if one exists

    Returns:
        NewsAnalysis object or None if analysis fails
    """
    # Fetch news article
    news = db.query(News).filter(News.id == news_id).first()
    if not news:
        logger.warning(f"News with id {news_id} not found")
        return None

    # Check if already analyzed
    if not force_reanalyze:
        existing = (
            db.query(NewsAnalysis)
            .filter(NewsAnalysis.news_id == news_id)
            .order_by(NewsAnalysis.created_at.desc())
            .first()
        )
        if existing:
            logger.info(f"News {news_id} already analyzed, skipping")
            return existing

    try:
        # Call Claude API
        analysis_result = analyze_news_with_claude(
            title=news.title,
            content=news.content,
            source=news.source
        )

        # Convert lists to strings for storage
        key_points_json = json.dumps(analysis_result["key_points"], ensure_ascii=False)
        related_stocks_csv = ",".join(analysis_result["related_stocks"])

        # Create NewsAnalysis record
        news_analysis = NewsAnalysis(
            news_id=news_id,
            sentiment=analysis_result["sentiment"],
            sentiment_score=analysis_result["sentiment_score"],
            impact_level=analysis_result["impact_level"],
            key_points=key_points_json,
            related_stocks=related_stocks_csv if related_stocks_csv else None,
            analysis_text=analysis_result["analysis_text"],
            model_version=analysis_result["model_version"],
            confidence_score=analysis_result["confidence_score"],
            analysis_duration_ms=analysis_result["analysis_duration_ms"]
        )

        db.add(news_analysis)
        db.commit()
        db.refresh(news_analysis)

        logger.info(f"Successfully analyzed news {news_id}")
        return news_analysis

    except ClaudeAnalysisError as e:
        logger.error(f"Failed to analyze news {news_id}: {e}")
        db.rollback()
        return None

    except Exception as e:
        logger.error(f"Unexpected error analyzing news {news_id}: {e}")
        db.rollback()
        return None


def analyze_multiple_news(
    db: Session,
    news_ids: List[int],
    force_reanalyze: bool = False
) -> Dict:
    """
    Analyze multiple news articles with Claude.

    Args:
        db: Database session
        news_ids: List of news IDs to analyze
        force_reanalyze: If True, re-analyze even if analysis exists

    Returns:
        Dictionary with:
        - analyzed: int (number successfully analyzed)
        - skipped: int (already analyzed, not forced)
        - failed: int (analysis failed)
        - results: List[NewsAnalysis]
    """
    analyzed = 0
    skipped = 0
    failed = 0
    results = []

    for news_id in news_ids:
        try:
            # Check if already analyzed
            existing = (
                db.query(NewsAnalysis)
                .filter(NewsAnalysis.news_id == news_id)
                .order_by(NewsAnalysis.created_at.desc())
                .first()
            )

            if existing and not force_reanalyze:
                skipped += 1
                results.append(existing)
                continue

            # Analyze the news
            result = analyze_single_news(db, news_id, force_reanalyze)

            if result:
                analyzed += 1
                results.append(result)
            else:
                failed += 1

        except Exception as e:
            logger.error(f"Error processing news {news_id}: {e}")
            failed += 1

    return {
        "status": "completed",
        "analyzed": analyzed,
        "skipped": skipped,
        "failed": failed,
        "results": results
    }


def get_analysis_by_news_id(
    db: Session,
    news_id: int,
    latest_only: bool = True
) -> Optional[NewsAnalysis]:
    """
    Get analysis for a specific news article.

    Args:
        db: Database session
        news_id: News article ID
        latest_only: If True, return only the latest analysis

    Returns:
        NewsAnalysis object or None
    """
    query = db.query(NewsAnalysis).filter(NewsAnalysis.news_id == news_id)

    if latest_only:
        return query.order_by(NewsAnalysis.created_at.desc()).first()
    else:
        return query.all()


def get_analyses_list(
    db: Session,
    skip: int = 0,
    limit: int = 20,
    sentiment: Optional[str] = None,
    impact_level: Optional[str] = None
) -> Dict:
    """
    Get list of news analyses with filtering.

    Args:
        db: Database session
        skip: Number of records to skip
        limit: Maximum number of records to return
        sentiment: Filter by sentiment (positive/neutral/negative)
        impact_level: Filter by impact level (high/medium/low)

    Returns:
        Dictionary with items, total, skip, limit
    """
    query = db.query(NewsAnalysis)

    if sentiment:
        query = query.filter(NewsAnalysis.sentiment == sentiment)
    if impact_level:
        query = query.filter(NewsAnalysis.impact_level == impact_level)

    total = query.count()

    items = (
        query.order_by(NewsAnalysis.created_at.desc())
        .offset(skip)
        .limit(limit)
        .all()
    )

    return {
        "items": items,
        "total": total,
        "skip": skip,
        "limit": limit
    }
