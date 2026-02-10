import json
import logging
import math
from datetime import datetime, timedelta, timezone as tz
from typing import List, Dict, Optional
from sqlalchemy.orm import Session

from app.models.news_analysis import NewsAnalysis
from app.models.stock_recommendation import StockRecommendation
from app.models.stock import Stock

logger = logging.getLogger(__name__)

# Thresholds for recommendation
BUY_THRESHOLD = 0.3
SELL_THRESHOLD = -0.3

# Impact level weights
IMPACT_WEIGHTS = {
    "high": 3.0,
    "medium": 2.0,
    "low": 1.0
}


def calculate_recency_weight(analysis_date: datetime, window_days: int) -> float:
    """
    Calculate time decay weight for analysis (exponential decay).
    More recent = higher weight.

    Args:
        analysis_date: When the analysis was created
        window_days: Time window in days

    Returns:
        Weight from 0.0 to 1.0 (0.0 if beyond window)
    """
    age_days = (datetime.now() - analysis_date.replace(tzinfo=None)).days

    if age_days > window_days:
        return 0.0

    # Exponential decay: weight = e^(-decay_rate * age)
    # Decays to ~5% at window edge
    decay_rate = 3.0 / window_days
    return math.exp(-decay_rate * age_days)


def calculate_composite_score(analyses: List[NewsAnalysis], window_days: int) -> Dict:
    """
    Calculate composite sentiment score from multiple analyses.

    Formula:
    Composite Score = Σ(sentiment_score × impact_weight × confidence × recency_weight) / Σ(weights)

    Args:
        analyses: List of NewsAnalysis objects
        window_days: Time window for recency calculation

    Returns:
        Dict with score, counts, averages, and key factors
    """
    if not analyses:
        return {
            "composite_score": 0.0,
            "total_analyses": 0,
            "positive_count": 0,
            "negative_count": 0,
            "neutral_count": 0,
            "avg_sentiment_score": 0.0,
            "avg_confidence": 0.0,
            "confidence_level": "low",
            "key_factors": []
        }

    weighted_sum = 0.0
    weight_total = 0.0

    positive_count = 0
    negative_count = 0
    neutral_count = 0
    sentiment_sum = 0.0
    confidence_sum = 0.0

    key_factors = []

    for analysis in analyses:
        # Count sentiment types
        if analysis.sentiment == "positive":
            positive_count += 1
        elif analysis.sentiment == "negative":
            negative_count += 1
        else:
            neutral_count += 1

        sentiment_sum += analysis.sentiment_score
        confidence_sum += (analysis.confidence_score or 0.5)

        # Calculate weights
        impact_weight = IMPACT_WEIGHTS.get(analysis.impact_level, 1.0)
        confidence_weight = analysis.confidence_score or 0.5
        recency_weight = calculate_recency_weight(analysis.created_at, window_days)

        total_weight = impact_weight * confidence_weight * recency_weight
        weighted_sum += analysis.sentiment_score * total_weight
        weight_total += total_weight

        # Collect key factors (high impact analyses)
        if analysis.impact_level == "high" and recency_weight > 0.5:
            key_factors.append({
                "sentiment": analysis.sentiment,
                "impact": analysis.impact_level,
                "score": analysis.sentiment_score,
                "date": analysis.created_at.isoformat()
            })

    composite_score = weighted_sum / weight_total if weight_total > 0 else 0.0
    avg_sentiment = sentiment_sum / len(analyses)
    avg_confidence = confidence_sum / len(analyses)

    # Determine confidence level based on data quality
    confidence_level = "low"
    if len(analyses) >= 10 and avg_confidence > 0.7:
        confidence_level = "high"
    elif len(analyses) >= 5 and avg_confidence > 0.5:
        confidence_level = "medium"

    return {
        "composite_score": round(composite_score, 4),
        "total_analyses": len(analyses),
        "positive_count": positive_count,
        "negative_count": negative_count,
        "neutral_count": neutral_count,
        "avg_sentiment_score": round(avg_sentiment, 4),
        "avg_confidence": round(avg_confidence, 4),
        "confidence_level": confidence_level,
        "key_factors": key_factors[:5]  # Top 5 factors
    }


def generate_recommendation(composite_score: float, stats: Dict) -> tuple:
    """
    Generate buy/sell/hold recommendation and reasoning.

    Args:
        composite_score: Calculated composite score
        stats: Statistics dict from calculate_composite_score

    Returns:
        Tuple of (recommendation, reason)
    """
    total = stats["total_analyses"]
    pos = stats["positive_count"]
    neg = stats["negative_count"]
    conf_level = stats["confidence_level"]

    if composite_score >= BUY_THRESHOLD:
        recommendation = "buy"
        reason = f"긍정적 시그널 ({pos}/{total}개 긍정 분석, 종합 점수: {composite_score:.2f}). "
        if conf_level == "high":
            reason += "높은 신뢰도."
        elif conf_level == "medium":
            reason += "중간 신뢰도."
        else:
            reason += "낮은 신뢰도 - 추가 분석 권장."

    elif composite_score <= SELL_THRESHOLD:
        recommendation = "sell"
        reason = f"부정적 시그널 ({neg}/{total}개 부정 분석, 종합 점수: {composite_score:.2f}). "
        if conf_level == "high":
            reason += "높은 신뢰도."
        elif conf_level == "medium":
            reason += "중간 신뢰도."
        else:
            reason += "낮은 신뢰도 - 추가 분석 권장."

    else:
        recommendation = "hold"
        reason = f"중립적 시그널 (종합 점수: {composite_score:.2f}, {pos}개 긍정/{neg}개 부정). "
        reason += "관망 추천."

    return recommendation, reason


def refresh_single_stock_recommendation(
    db: Session,
    stock_symbol: str,
    window_days: int = 7,
    force_refresh: bool = False
) -> Optional[StockRecommendation]:
    """
    Refresh recommendation for a single stock.

    Args:
        db: Database session
        stock_symbol: Stock symbol code
        window_days: Time window for analysis (default 7 days)
        force_refresh: Force refresh even if recently updated

    Returns:
        Updated StockRecommendation or None if no analyses found
    """
    # Log if stock doesn't exist in Stock table (optional warning only)
    stock = db.query(Stock).filter(Stock.symbol == stock_symbol).first()
    if not stock:
        logger.info(f"Stock {stock_symbol} not in Stock table, but will create recommendation based on news analysis")

    # Get existing recommendation
    existing = db.query(StockRecommendation).filter(
        StockRecommendation.stock_symbol == stock_symbol
    ).first()

    # Skip if recently updated (unless forced)
    if existing and not force_refresh:
        time_since_refresh = datetime.now() - existing.last_refresh_at.replace(tzinfo=None)
        if time_since_refresh < timedelta(hours=1):
            logger.info(f"Skipping {stock_symbol} - recently refreshed")
            return existing

    # Fetch analyses within time window
    # Use timezone-aware datetime for comparison with DB timestamps
    cutoff_date = datetime.now(tz.utc) - timedelta(days=window_days)

    # Get all analyses that mention this stock symbol in related_stocks CSV
    all_analyses = db.query(NewsAnalysis).filter(
        NewsAnalysis.created_at >= cutoff_date,
        NewsAnalysis.related_stocks.isnot(None)
    ).all()

    # Filter by CSV parsing
    relevant_analyses = []
    for analysis in all_analyses:
        if analysis.related_stocks:
            symbols = [s.strip() for s in analysis.related_stocks.split(',')]
            if stock_symbol in symbols:
                relevant_analyses.append(analysis)

    # No analyses found
    if not relevant_analyses:
        logger.info(f"No analyses found for {stock_symbol} in last {window_days} days")
        # If existing recommendation exists, mark it as stale but don't delete
        if existing:
            existing.total_analyses = 0
            existing.recommendation = "hold"
            existing.composite_score = 0.0
            existing.confidence_level = "low"
            existing.reason = f"데이터 없음 (최근 {window_days}일)"
            existing.key_factors = None
            existing.last_refresh_at = datetime.now()
            db.commit()
            db.refresh(existing)
            return existing
        return None

    # Calculate composite score
    stats = calculate_composite_score(relevant_analyses, window_days)
    recommendation, reason = generate_recommendation(stats["composite_score"], stats)

    # Create or update recommendation
    if existing:
        existing.recommendation = recommendation
        existing.composite_score = stats["composite_score"]
        existing.confidence_level = stats["confidence_level"]
        existing.total_analyses = stats["total_analyses"]
        existing.positive_count = stats["positive_count"]
        existing.negative_count = stats["negative_count"]
        existing.neutral_count = stats["neutral_count"]
        existing.avg_sentiment_score = stats["avg_sentiment_score"]
        existing.avg_confidence = stats["avg_confidence"]
        existing.reason = reason
        existing.key_factors = json.dumps(stats["key_factors"], ensure_ascii=False)
        existing.analysis_window_days = window_days
        existing.last_refresh_at = datetime.now()

        db.commit()
        db.refresh(existing)
        logger.info(f"Updated recommendation for {stock_symbol}: {recommendation}")
        return existing

    else:
        new_rec = StockRecommendation(
            stock_symbol=stock_symbol,
            recommendation=recommendation,
            composite_score=stats["composite_score"],
            confidence_level=stats["confidence_level"],
            total_analyses=stats["total_analyses"],
            positive_count=stats["positive_count"],
            negative_count=stats["negative_count"],
            neutral_count=stats["neutral_count"],
            avg_sentiment_score=stats["avg_sentiment_score"],
            avg_confidence=stats["avg_confidence"],
            reason=reason,
            key_factors=json.dumps(stats["key_factors"], ensure_ascii=False),
            analysis_window_days=window_days
        )

        db.add(new_rec)
        db.commit()
        db.refresh(new_rec)
        logger.info(f"Created recommendation for {stock_symbol}: {recommendation}")
        return new_rec


def refresh_all_recommendations(
    db: Session,
    stock_symbols: Optional[List[str]] = None,
    window_days: int = 7,
    force_refresh: bool = False
) -> Dict:
    """
    Refresh recommendations for multiple stocks.

    Args:
        db: Database session
        stock_symbols: List of symbols to refresh, or None for all stocks mentioned in analyses
        window_days: Time window for analysis aggregation
        force_refresh: Force refresh even if recently updated

    Returns:
        Dict with refresh statistics
    """
    refreshed = 0
    created = 0
    skipped = 0
    failed = 0

    # Determine which stocks to process
    if stock_symbols:
        symbols_to_process = stock_symbols
    else:
        # Find all stocks mentioned in recent analyses
        cutoff_date = datetime.now(tz.utc) - timedelta(days=window_days)
        analyses = db.query(NewsAnalysis).filter(
            NewsAnalysis.created_at >= cutoff_date,
            NewsAnalysis.related_stocks.isnot(None)
        ).all()

        # Extract unique symbols from CSV fields
        symbols_set = set()
        for analysis in analyses:
            if analysis.related_stocks:
                symbols = [s.strip() for s in analysis.related_stocks.split(',')]
                symbols_set.update(symbols)

        symbols_to_process = list(symbols_set)

    logger.info(f"Processing {len(symbols_to_process)} stocks for recommendations")

    # Process each stock
    for symbol in symbols_to_process:
        try:
            existing_before = db.query(StockRecommendation).filter(
                StockRecommendation.stock_symbol == symbol
            ).first()

            result = refresh_single_stock_recommendation(
                db, symbol, window_days, force_refresh
            )

            if result:
                if existing_before:
                    refreshed += 1
                else:
                    created += 1
            else:
                skipped += 1

        except Exception as e:
            logger.error(f"Failed to refresh {symbol}: {e}")
            failed += 1

    return {
        "status": "completed",
        "refreshed": refreshed,
        "created": created,
        "skipped": skipped,
        "failed": failed,
        "analysis_window_days": window_days
    }


def get_recommendation_by_symbol(db: Session, stock_symbol: str) -> Optional[StockRecommendation]:
    """Get cached recommendation for a stock."""
    return db.query(StockRecommendation).filter(
        StockRecommendation.stock_symbol == stock_symbol
    ).first()


def get_recommendations_list(
    db: Session,
    skip: int = 0,
    limit: int = 20,
    recommendation: Optional[str] = None,
    confidence_level: Optional[str] = None,
    sort_by: str = "composite_score"
) -> Dict:
    """
    Get list of recommendations with filtering and sorting.

    Args:
        db: Database session
        skip: Offset for pagination
        limit: Limit for pagination
        recommendation: Filter by buy/sell/hold
        confidence_level: Filter by high/medium/low
        sort_by: "composite_score" (desc), "total_analyses" (desc), "updated" (desc)

    Returns:
        Dict with items, total, skip, limit
    """
    query = db.query(StockRecommendation)

    # Apply filters
    if recommendation:
        query = query.filter(StockRecommendation.recommendation == recommendation)
    if confidence_level:
        query = query.filter(StockRecommendation.confidence_level == confidence_level)

    # Apply sorting
    if sort_by == "composite_score":
        query = query.order_by(StockRecommendation.composite_score.desc())
    elif sort_by == "total_analyses":
        query = query.order_by(StockRecommendation.total_analyses.desc())
    elif sort_by == "updated":
        query = query.order_by(StockRecommendation.last_refresh_at.desc())

    total = query.count()
    items = query.offset(skip).limit(limit).all()

    return {
        "items": items,
        "total": total,
        "skip": skip,
        "limit": limit
    }
