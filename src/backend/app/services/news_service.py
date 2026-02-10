import logging
from datetime import datetime
from email.utils import parsedate_to_datetime
from typing import Optional, List

import feedparser
from bs4 import BeautifulSoup
from sqlalchemy.orm import Session

from app.models.news import News
from app.models.stock import Stock

logger = logging.getLogger(__name__)

RSS_FEEDS = [
    {
        "name": "네이버 경제",
        "url": "https://rss.news.naver.com/body/news/section/101.xml",
        "category": "경제",
    },
    {
        "name": "네이버 증권",
        "url": "https://rss.news.naver.com/body/news/section/258.xml",
        "category": "증권",
    },
    {
        "name": "Google 경제",
        "url": "https://news.google.com/rss/search?q=한국+주식+경제&hl=ko&gl=KR&ceid=KR:ko",
        "category": "경제",
    },
    {
        "name": "Google 증권",
        "url": "https://news.google.com/rss/search?q=코스피+코스닥&hl=ko&gl=KR&ceid=KR:ko",
        "category": "증권",
    },
]


def _clean_html(html_content: str) -> str:
    """Strip HTML tags from content using BeautifulSoup."""
    if not html_content:
        return ""
    soup = BeautifulSoup(html_content, "html.parser")
    return soup.get_text(separator=" ", strip=True)


def _parse_published_date(date_string: str) -> Optional[datetime]:
    """Parse published date from various formats."""
    if not date_string:
        return None

    # Try RFC 2822 format first (common in RSS feeds)
    try:
        return parsedate_to_datetime(date_string)
    except (ValueError, TypeError):
        pass

    # Try common date formats
    date_formats = [
        "%Y-%m-%dT%H:%M:%S%z",
        "%Y-%m-%dT%H:%M:%SZ",
        "%Y-%m-%d %H:%M:%S",
        "%Y-%m-%d",
        "%a, %d %b %Y %H:%M:%S %z",
        "%a, %d %b %Y %H:%M:%S %Z",
    ]

    for fmt in date_formats:
        try:
            return datetime.strptime(date_string, fmt)
        except (ValueError, TypeError):
            continue

    logger.warning(f"Could not parse date: {date_string}")
    return None


def _detect_stock_symbols(title: str, content: str, db: Session) -> str:
    """Detect stock symbols mentioned in article title or content."""
    try:
        stocks = db.query(Stock).all()
    except Exception as e:
        logger.warning(f"Could not query stocks for symbol detection: {e}")
        return ""

    if not stocks:
        return ""

    matched_symbols = []
    combined_text = f"{title} {content}" if content else title

    for stock in stocks:
        if stock.name and stock.name in combined_text:
            matched_symbols.append(stock.symbol)

    return ",".join(matched_symbols)


def _parse_feed(feed_config: dict) -> List[dict]:
    """Parse a single RSS feed and return list of article dicts."""
    articles = []
    feed = feedparser.parse(feed_config["url"])

    for entry in feed.entries:
        title = entry.get("title", "").strip()
        if not title:
            continue

        # Get content - try different fields
        content = ""
        if hasattr(entry, "summary"):
            content = _clean_html(entry.summary)
        elif hasattr(entry, "description"):
            content = _clean_html(entry.description)
        elif hasattr(entry, "content") and entry.content:
            content = _clean_html(entry.content[0].get("value", ""))

        url = entry.get("link", "").strip()
        if not url:
            continue

        published_at = _parse_published_date(
            entry.get("published", entry.get("updated", ""))
        )

        articles.append(
            {
                "title": title,
                "content": content,
                "source": feed_config["name"],
                "url": url,
                "category": feed_config["category"],
                "published_at": published_at,
            }
        )

    return articles


def collect_news_from_rss(db: Session) -> dict:
    """Collect news from all configured RSS feeds."""
    collected = 0
    duplicates_skipped = 0
    sources_collected = []

    for feed_config in RSS_FEEDS:
        try:
            articles = _parse_feed(feed_config)
            feed_collected = 0

            for article_data in articles:
                # Check URL uniqueness
                existing = (
                    db.query(News).filter(News.url == article_data["url"]).first()
                )
                if existing:
                    duplicates_skipped += 1
                    continue

                # Detect related stock symbols
                stock_symbols = _detect_stock_symbols(
                    article_data["title"],
                    article_data.get("content", ""),
                    db,
                )

                news = News(
                    title=article_data["title"],
                    content=article_data.get("content"),
                    source=article_data["source"],
                    url=article_data["url"],
                    category=article_data.get("category"),
                    stock_symbols=stock_symbols if stock_symbols else None,
                    published_at=article_data.get("published_at"),
                )

                db.add(news)
                feed_collected += 1

            if feed_collected > 0:
                db.commit()
                collected += feed_collected
                sources_collected.append(feed_config["name"])

            logger.info(
                f"Feed '{feed_config['name']}': collected {feed_collected} articles"
            )

        except Exception as e:
            logger.error(f"Error parsing feed '{feed_config['name']}': {e}")
            db.rollback()
            continue

    return {
        "status": "success",
        "collected": collected,
        "duplicates_skipped": duplicates_skipped,
        "sources": sources_collected,
    }


def get_news_list(
    db: Session,
    skip: int = 0,
    limit: int = 20,
    category: Optional[str] = None,
    source: Optional[str] = None,
    stock_symbol: Optional[str] = None,
    search_query: Optional[str] = None,
) -> dict:
    """Get news list with filtering and pagination."""
    query = db.query(News)

    if category:
        query = query.filter(News.category == category)
    if source:
        query = query.filter(News.source == source)
    if stock_symbol:
        query = query.filter(News.stock_symbols.contains(stock_symbol))
    if search_query:
        query = query.filter(News.title.contains(search_query))

    total = query.count()

    items = (
        query.order_by(News.published_at.desc().nullslast(), News.collected_at.desc())
        .offset(skip)
        .limit(limit)
        .all()
    )

    return {
        "items": items,
        "total": total,
        "skip": skip,
        "limit": limit,
    }


def get_news_by_id(db: Session, news_id: int) -> Optional[News]:
    """Get a single news article by ID."""
    return db.query(News).filter(News.id == news_id).first()


def get_news_categories(db: Session) -> List[str]:
    """Get all distinct news categories."""
    results = db.query(News.category).distinct().filter(News.category.isnot(None)).all()
    return [row[0] for row in results]


def get_news_sources(db: Session) -> List[str]:
    """Get all distinct news sources."""
    results = db.query(News.source).distinct().filter(News.source.isnot(None)).all()
    return [row[0] for row in results]
