from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.database import engine, Base
from app.routers import stocks, news, news_analysis, recommendations, portfolio

# Create database tables
Base.metadata.create_all(bind=engine)

# Initialize FastAPI app
app = FastAPI(
    title="AI Stock Trading API",
    description="Backend API for AI-powered stock trading system",
    version="1.0.0"
)

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/")
async def root():
    """Root endpoint - health check"""
    return {
        "status": "ok",
        "message": "AI Stock Trading API is running",
        "version": "1.0.0"
    }


@app.get("/health")
async def health_check():
    """Health check endpoint"""
    return {
        "status": "healthy",
        "database": "connected"
    }


# Register routers (order matters for route matching)
# news_analysis MUST come before news to avoid /news/analyses matching /news/{news_id}
app.include_router(stocks.router, prefix="/api", tags=["stocks"])
app.include_router(news_analysis.router, prefix="/api", tags=["news-analysis"])
app.include_router(news.router, prefix="/api", tags=["news"])
app.include_router(recommendations.router, prefix="/api", tags=["recommendations"])
app.include_router(portfolio.router, prefix="/api", tags=["portfolio"])
