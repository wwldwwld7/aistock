'use client';

import { useState, useEffect } from 'react';
import {
  getNews,
  getNewsCategories,
  getNewsSources,
  collectNews,
  NewsArticle,
  NewsCollectResponse
} from '@/lib/newsApi';
import {
  analyzeSingleNews,
  NewsAnalysis,
  parseKeyPoints,
  parseRelatedStocks
} from '@/lib/newsAnalysisApi';

const PAGE_SIZE = 20;

export default function NewsPage() {
  const [news, setNews] = useState<NewsArticle[]>([]);
  const [total, setTotal] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isCollecting, setIsCollecting] = useState(false);
  const [collectResult, setCollectResult] = useState<NewsCollectResponse | null>(null);

  const [selectedCategory, setSelectedCategory] = useState<string>('전체');
  const [selectedSource, setSelectedSource] = useState<string>('전체');
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');

  const [categories, setCategories] = useState<string[]>([]);
  const [sources, setSources] = useState<string[]>([]);
  const [currentPage, setCurrentPage] = useState(1);

  // AI Analysis state
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analyzingIds, setAnalyzingIds] = useState<Set<number>>(new Set());
  const [analysisResults, setAnalysisResults] = useState<Map<number, NewsAnalysis>>(new Map());

  // Debounce search query
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery);
      setCurrentPage(1); // Reset to first page on search
    }, 300);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Load filters on mount
  useEffect(() => {
    loadFilters();
  }, []);

  // Load news when filters change
  useEffect(() => {
    loadNews();
  }, [selectedCategory, selectedSource, debouncedSearch, currentPage]);

  const loadFilters = async () => {
    try {
      const [categoriesData, sourcesData] = await Promise.all([
        getNewsCategories(),
        getNewsSources(),
      ]);
      setCategories(categoriesData);
      setSources(sourcesData);
    } catch (err) {
      console.error('Failed to load filters:', err);
    }
  };

  const loadNews = async () => {
    setIsLoading(true);
    setError(null);

    try {
      const params: any = {
        skip: (currentPage - 1) * PAGE_SIZE,
        limit: PAGE_SIZE,
      };

      if (selectedCategory !== '전체') {
        params.category = selectedCategory;
      }
      if (selectedSource !== '전체') {
        params.source = selectedSource;
      }
      if (debouncedSearch) {
        params.search = debouncedSearch;
      }

      const response = await getNews(params);
      setNews(response.items);
      setTotal(response.total);
    } catch (err) {
      setError(err instanceof Error ? err.message : '뉴스를 불러오는데 실패했습니다.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCollectNews = async () => {
    setIsCollecting(true);
    setCollectResult(null);

    try {
      const result = await collectNews();
      setCollectResult(result);

      // Reload news and filters after collection
      await loadFilters();
      await loadNews();
    } catch (err) {
      setError(err instanceof Error ? err.message : '뉴스 수집에 실패했습니다.');
    } finally {
      setIsCollecting(false);
    }
  };

  const formatDate = (dateString: string | null) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    return date.toLocaleDateString('ko-KR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getSourceColor = (source: string) => {
    switch (source.toLowerCase()) {
      case 'naver':
      case '네이버':
        return 'bg-green-100 text-green-800';
      case 'google':
        return 'bg-blue-100 text-blue-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const handleAnalyzeSingle = async (newsId: number, event: React.MouseEvent) => {
    event.stopPropagation(); // Prevent card click

    setAnalyzingIds(prev => new Set(prev).add(newsId));

    try {
      const result = await analyzeSingleNews(newsId, false);
      setAnalysisResults(prev => new Map(prev).set(newsId, result));
    } catch (err) {
      console.error('Analysis failed:', err);
      alert(err instanceof Error ? err.message : 'AI 분석에 실패했습니다.');
    } finally {
      setAnalyzingIds(prev => {
        const newSet = new Set(prev);
        newSet.delete(newsId);
        return newSet;
      });
    }
  };

  const totalPages = Math.ceil(total / PAGE_SIZE);

  return (
    <div className="container mx-auto px-4 py-8">
      {/* Header */}
      <div className="mb-8">
        <div className="flex justify-between items-center mb-4">
          <div>
            <h1 className="text-4xl font-bold text-gray-900 mb-2">뉴스 분석</h1>
            <p className="text-gray-600">AI 기반 뉴스 수집 및 분석</p>
          </div>
          <button
            onClick={handleCollectNews}
            disabled={isCollecting}
            className={`px-6 py-3 rounded-lg font-semibold transition-colors ${
              isCollecting
                ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                : 'bg-blue-600 text-white hover:bg-blue-700'
            }`}
          >
            {isCollecting ? (
              <span className="flex items-center">
                <div className="animate-spin h-5 w-5 border-2 border-white border-t-transparent rounded-full mr-2"></div>
                수집 중...
              </span>
            ) : (
              '뉴스 수집'
            )}
          </button>
        </div>

        {/* Collection Result */}
        {collectResult && (
          <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded mb-4">
            뉴스 수집 완료: {collectResult.collected}개 수집, {collectResult.duplicates_skipped}개 중복 제외
            (출처: {collectResult.sources.join(', ')})
          </div>
        )}
      </div>

      {/* Search Bar */}
      <div className="mb-6">
        <input
          type="text"
          placeholder="뉴스 검색..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
      </div>

      {/* Category Filter */}
      <div className="mb-6">
        <h3 className="text-sm font-semibold text-gray-700 mb-2">카테고리</h3>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setSelectedCategory('전체')}
            className={`px-4 py-2 rounded-lg font-semibold transition-colors ${
              selectedCategory === '전체'
                ? 'bg-blue-600 text-white'
                : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'
            }`}
          >
            전체
          </button>
          {categories.map((category) => (
            <button
              key={category}
              onClick={() => setSelectedCategory(category)}
              className={`px-4 py-2 rounded-lg font-semibold transition-colors ${
                selectedCategory === category
                  ? 'bg-blue-600 text-white'
                  : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'
              }`}
            >
              {category}
            </button>
          ))}
        </div>
      </div>

      {/* Source Filter */}
      <div className="mb-8">
        <h3 className="text-sm font-semibold text-gray-700 mb-2">출처</h3>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setSelectedSource('전체')}
            className={`px-4 py-2 rounded-lg font-semibold transition-colors ${
              selectedSource === '전체'
                ? 'bg-blue-600 text-white'
                : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'
            }`}
          >
            전체
          </button>
          {sources.map((source) => (
            <button
              key={source}
              onClick={() => setSelectedSource(source)}
              className={`px-4 py-2 rounded-lg font-semibold transition-colors ${
                selectedSource === source
                  ? 'bg-blue-600 text-white'
                  : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'
              }`}
            >
              {source}
            </button>
          ))}
        </div>
      </div>

      {/* Error Message */}
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded mb-8">
          {error}
        </div>
      )}

      {/* Loading Spinner */}
      {isLoading && (
        <div className="flex justify-center items-center py-20">
          <div className="animate-spin h-12 w-12 border-4 border-blue-600 border-t-transparent rounded-full"></div>
        </div>
      )}

      {/* News Grid */}
      {!isLoading && news.length > 0 && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
            {news.map((article) => (
              <div
                key={article.id}
                onClick={() => window.open(article.url, '_blank')}
                className="bg-white rounded-lg shadow hover:shadow-lg transition-shadow p-6 cursor-pointer border border-gray-200 relative"
              >
                {/* Source Badge */}
                <div className="absolute top-4 right-4">
                  <span className={`text-xs px-2 py-1 rounded ${getSourceColor(article.source)}`}>
                    {article.source}
                  </span>
                </div>

                {/* Category Badge */}
                {article.category && (
                  <div className="mb-2">
                    <span className="text-xs bg-purple-100 text-purple-800 px-2 py-1 rounded">
                      {article.category}
                    </span>
                  </div>
                )}

                {/* Title */}
                <h3 className="text-lg font-bold text-gray-900 mb-3 pr-16 line-clamp-2">
                  {article.title}
                </h3>

                {/* Content Preview */}
                {article.content && (
                  <p className="text-sm text-gray-600 mb-3 line-clamp-3">
                    {article.content}
                  </p>
                )}

                {/* Published Date */}
                <div className="text-xs text-gray-500 mb-2">
                  {formatDate(article.published_at)}
                </div>

                {/* Stock Symbols */}
                {article.stock_symbols && (
                  <div className="flex flex-wrap gap-1 mt-2">
                    {article.stock_symbols.split(',').map((symbol, idx) => (
                      <span
                        key={idx}
                        className="text-xs bg-blue-50 text-blue-700 px-2 py-1 rounded"
                      >
                        {symbol.trim()}
                      </span>
                    ))}
                  </div>
                )}

                {/* AI Analysis Button */}
                <button
                  onClick={(e) => handleAnalyzeSingle(article.id, e)}
                  disabled={analyzingIds.has(article.id)}
                  className={`mt-3 w-full px-3 py-2 text-sm rounded transition-colors ${
                    analyzingIds.has(article.id)
                      ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                      : 'bg-purple-600 text-white hover:bg-purple-700'
                  }`}
                >
                  {analyzingIds.has(article.id) ? (
                    <span className="flex items-center justify-center">
                      <div className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full mr-2"></div>
                      분석 중...
                    </span>
                  ) : (
                    'AI 분석'
                  )}
                </button>

                {/* Analysis Results */}
                {analysisResults.has(article.id) && (() => {
                  const analysis = analysisResults.get(article.id)!;
                  const keyPoints = parseKeyPoints(analysis.key_points);
                  const relatedStocks = parseRelatedStocks(analysis.related_stocks);

                  return (
                    <div className="mt-3 p-3 bg-gray-50 rounded border border-gray-200">
                      {/* Sentiment and Impact Badges */}
                      <div className="flex items-center gap-2 mb-2">
                        <span className={`px-2 py-1 text-xs rounded font-semibold ${
                          analysis.sentiment === 'positive' ? 'bg-green-100 text-green-800' :
                          analysis.sentiment === 'negative' ? 'bg-red-100 text-red-800' :
                          'bg-gray-100 text-gray-800'
                        }`}>
                          {analysis.sentiment === 'positive' ? '긍정적' :
                           analysis.sentiment === 'negative' ? '부정적' : '중립'}
                        </span>
                        <span className={`px-2 py-1 text-xs rounded font-semibold ${
                          analysis.impact_level === 'high' ? 'bg-red-100 text-red-800' :
                          analysis.impact_level === 'medium' ? 'bg-yellow-100 text-yellow-800' :
                          'bg-green-100 text-green-800'
                        }`}>
                          영향도: {analysis.impact_level === 'high' ? '높음' :
                                   analysis.impact_level === 'medium' ? '중간' : '낮음'}
                        </span>
                      </div>

                      {/* Analysis Text */}
                      <p className="text-xs text-gray-700 mb-2">{analysis.analysis_text}</p>

                      {/* Key Points */}
                      {keyPoints.length > 0 && (
                        <div className="mb-2">
                          <p className="text-xs font-semibold text-gray-800 mb-1">핵심 포인트:</p>
                          <ul className="text-xs text-gray-600 list-disc list-inside space-y-0.5">
                            {keyPoints.map((point, idx) => (
                              <li key={idx}>{point}</li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {/* Related Stocks */}
                      {relatedStocks.length > 0 && (
                        <div className="flex flex-wrap gap-1">
                          <span className="text-xs text-gray-600 font-semibold">관련 종목:</span>
                          {relatedStocks.map((stock, idx) => (
                            <span key={idx} className="text-xs bg-blue-50 text-blue-700 px-2 py-0.5 rounded">
                              {stock}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })()}
              </div>
            ))}
          </div>

          {/* Pagination */}
          <div className="flex justify-center items-center space-x-4">
            <button
              onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
              disabled={currentPage === 1}
              className={`px-4 py-2 rounded-lg font-semibold transition-colors ${
                currentPage === 1
                  ? 'bg-gray-200 text-gray-400 cursor-not-allowed'
                  : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'
              }`}
            >
              이전
            </button>
            <span className="text-gray-700">
              페이지 {currentPage} / {totalPages || 1}
            </span>
            <button
              onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
              disabled={currentPage === totalPages || totalPages === 0}
              className={`px-4 py-2 rounded-lg font-semibold transition-colors ${
                currentPage === totalPages || totalPages === 0
                  ? 'bg-gray-200 text-gray-400 cursor-not-allowed'
                  : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'
              }`}
            >
              다음
            </button>
          </div>
        </>
      )}

      {/* Empty State */}
      {!isLoading && news.length === 0 && (
        <div className="text-center py-20">
          <div className="text-6xl mb-4">📰</div>
          <p className="text-gray-500 text-lg mb-2">수집된 뉴스가 없습니다.</p>
          <p className="text-gray-400 text-sm">'뉴스 수집' 버튼을 클릭하여 뉴스를 수집하세요.</p>
        </div>
      )}
    </div>
  );
}
