'use client';

import Link from "next/link";
import { useEffect, useState } from "react";
import { getRecommendations, StockRecommendation } from "@/lib/recommendationApi";
import { getNewsAnalyses, NewsAnalysis } from "@/lib/newsAnalysisApi";
import { getStocks } from "@/lib/stockApi";
import { getNews } from "@/lib/newsApi";

interface DashboardStats {
  totalRecommendations: number;
  totalNewsAnalyses: number;
  totalStocks: number;
}

export default function HomePage() {
  const [stats, setStats] = useState<DashboardStats>({
    totalRecommendations: 0,
    totalNewsAnalyses: 0,
    totalStocks: 0,
  });
  const [recentRecommendations, setRecentRecommendations] = useState<StockRecommendation[]>([]);
  const [recentAnalyses, setRecentAnalyses] = useState<NewsAnalysis[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Fetch dashboard data
  const fetchDashboardData = async () => {
    try {
      setError(null);

      // Fetch stats
      const [recommendationsRes, analysesRes, stocksRes] = await Promise.all([
        getRecommendations({ limit: 1 }),
        getNewsAnalyses({ limit: 1 }),
        getStocks({ limit: 1 }),
      ]);

      setStats({
        totalRecommendations: recommendationsRes.total,
        totalNewsAnalyses: analysesRes.total,
        totalStocks: stocksRes.total,
      });

      // Fetch recent data
      const [recentRecsRes, recentAnalysesRes] = await Promise.all([
        getRecommendations({ limit: 5, sort_by: 'updated' }),
        getNewsAnalyses({ limit: 5 }),
      ]);

      setRecentRecommendations(recentRecsRes.items);
      setRecentAnalyses(recentAnalysesRes.items);
    } catch (err) {
      console.error('Failed to fetch dashboard data:', err);
      setError('데이터를 불러오는데 실패했습니다.');
    } finally {
      setLoading(false);
    }
  };

  // Initial fetch
  useEffect(() => {
    fetchDashboardData();

    // Poll every 30 seconds
    const interval = setInterval(() => {
      fetchDashboardData();
    }, 30000);

    return () => clearInterval(interval);
  }, []);

  // Format date/time
  const formatDateTime = (dateStr: string) => {
    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);

    if (diffMins < 1) return '방금 전';
    if (diffMins < 60) return `${diffMins}분 전`;
    if (diffMins < 1440) return `${Math.floor(diffMins / 60)}시간 전`;
    return date.toLocaleDateString('ko-KR');
  };

  // Get recommendation badge color
  const getRecommendationBadge = (rec: 'buy' | 'sell' | 'hold') => {
    const colors = {
      buy: 'bg-green-100 text-green-800',
      sell: 'bg-red-100 text-red-800',
      hold: 'bg-gray-100 text-gray-800',
    };
    const labels = {
      buy: '매수',
      sell: '매도',
      hold: '보유',
    };
    return { color: colors[rec], label: labels[rec] };
  };

  // Get sentiment badge color
  const getSentimentBadge = (sentiment: 'positive' | 'neutral' | 'negative') => {
    const colors = {
      positive: 'bg-blue-100 text-blue-800',
      neutral: 'bg-gray-100 text-gray-800',
      negative: 'bg-orange-100 text-orange-800',
    };
    const labels = {
      positive: '긍정',
      neutral: '중립',
      negative: '부정',
    };
    return { color: colors[sentiment], label: labels[sentiment] };
  };

  return (
    <div className="container mx-auto px-4 py-12">
      {/* Hero Section */}
      <div className="text-center mb-16">
        <h1 className="text-5xl font-bold text-gray-900 mb-4">
          AI Stock
        </h1>
        <p className="text-xl text-gray-600">
          AI 기반 주식 분석 및 자동매매 플랫폼
        </p>
      </div>

      {/* Feature Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-6xl mx-auto mb-16">
        {/* Stock Information Card */}
        <Link href="/stocks">
          <div className="bg-white rounded-lg shadow-lg p-8 hover:shadow-xl transition-shadow cursor-pointer border-2 border-transparent hover:border-blue-500">
            <div className="text-4xl mb-4">📊</div>
            <h2 className="text-2xl font-bold text-gray-900 mb-3">
              종목 정보
            </h2>
            <p className="text-gray-600 mb-4">
              실시간 주가 정보 조회 및 종목 검색
            </p>
            <ul className="text-sm text-gray-500 space-y-2">
              <li>• 실시간 주가 데이터</li>
              <li>• 시장별 종목 필터링</li>
              <li>• 상세 종목 정보</li>
            </ul>
          </div>
        </Link>

        {/* News Analysis Card */}
        <Link href="/news">
          <div className="bg-white rounded-lg shadow-lg p-8 hover:shadow-xl transition-shadow cursor-pointer border-2 border-transparent hover:border-blue-500">
            <div className="text-4xl mb-4">📰</div>
            <h2 className="text-2xl font-bold text-gray-900 mb-3">
              뉴스 분석
            </h2>
            <p className="text-gray-600 mb-4">
              AI 기반 뉴스 분석 및 감성 분석
            </p>
            <ul className="text-sm text-gray-500 space-y-2">
              <li>• 실시간 뉴스 수집</li>
              <li>• AI 감성 분석</li>
              <li>• 종목별 뉴스 필터링</li>
            </ul>
          </div>
        </Link>

        {/* Stock Recommendations Card */}
        <Link href="/recommendations">
          <div className="bg-white rounded-lg shadow-lg p-8 hover:shadow-xl transition-shadow cursor-pointer border-2 border-transparent hover:border-blue-500">
            <div className="text-4xl mb-4">🎯</div>
            <h2 className="text-2xl font-bold text-gray-900 mb-3">
              추천 종목
            </h2>
            <p className="text-gray-600 mb-4">
              AI 분석 기반 종목 추천 및 예측
            </p>
            <ul className="text-sm text-gray-500 space-y-2">
              <li>• AI 기반 종목 추천</li>
              <li>• 예상 수익률 분석</li>
              <li>• 매매 타이밍 알림</li>
            </ul>
          </div>
        </Link>
      </div>

      {/* Error Message */}
      {error && (
        <div className="max-w-6xl mx-auto mb-8 p-4 bg-red-50 border border-red-200 rounded-lg text-red-700">
          {error}
        </div>
      )}

      {/* Dashboard Statistics */}
      <div className="max-w-6xl mx-auto mb-12">
        <h2 className="text-3xl font-bold text-gray-900 mb-6">대시보드</h2>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <div key={i} className="bg-white rounded-lg shadow-lg p-6 animate-pulse">
                <div className="h-4 bg-gray-200 rounded w-1/2 mb-4"></div>
                <div className="h-8 bg-gray-200 rounded w-1/3"></div>
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Total Recommendations */}
            <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-lg shadow-lg p-6 text-white">
              <div className="text-sm font-medium opacity-90 mb-2">총 추천 종목 수</div>
              <div className="text-4xl font-bold">{stats.totalRecommendations}</div>
            </div>

            {/* Total News Analyses */}
            <div className="bg-gradient-to-br from-green-500 to-green-600 rounded-lg shadow-lg p-6 text-white">
              <div className="text-sm font-medium opacity-90 mb-2">최근 분석 뉴스 수</div>
              <div className="text-4xl font-bold">{stats.totalNewsAnalyses}</div>
            </div>

            {/* Total Stocks */}
            <div className="bg-gradient-to-br from-purple-500 to-purple-600 rounded-lg shadow-lg p-6 text-white">
              <div className="text-sm font-medium opacity-90 mb-2">등록된 종목 수</div>
              <div className="text-4xl font-bold">{stats.totalStocks}</div>
            </div>
          </div>
        )}
      </div>

      {/* Recent Recommendations */}
      <div className="max-w-6xl mx-auto mb-12">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-3xl font-bold text-gray-900">최근 추천 종목</h2>
          <Link
            href="/recommendations"
            className="text-blue-600 hover:text-blue-700 font-medium text-sm"
          >
            전체 보기 →
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <div key={i} className="bg-white rounded-lg shadow-lg p-6 animate-pulse">
                <div className="h-6 bg-gray-200 rounded w-1/3 mb-3"></div>
                <div className="h-4 bg-gray-200 rounded w-1/2 mb-4"></div>
                <div className="h-16 bg-gray-200 rounded"></div>
              </div>
            ))}
          </div>
        ) : recentRecommendations.length === 0 ? (
          <div className="bg-white rounded-lg shadow-lg p-8 text-center text-gray-500">
            추천 종목이 없습니다.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {recentRecommendations.map((rec) => {
              const badge = getRecommendationBadge(rec.recommendation);
              return (
                <Link key={rec.id} href={`/recommendations`}>
                  <div className="bg-white rounded-lg shadow-lg p-6 hover:shadow-xl transition-shadow cursor-pointer border-2 border-transparent hover:border-blue-500">
                    <div className="flex items-start justify-between mb-3">
                      <h3 className="text-xl font-bold text-gray-900">{rec.stock_symbol}</h3>
                      <span className={`px-2 py-1 rounded-full text-xs font-semibold ${badge.color}`}>
                        {badge.label}
                      </span>
                    </div>
                    <div className="mb-3">
                      <div className="text-sm text-gray-600 mb-1">종합 점수</div>
                      <div className="text-2xl font-bold text-blue-600">{rec.composite_score.toFixed(1)}</div>
                    </div>
                    <p className="text-sm text-gray-700 line-clamp-2">
                      {rec.reason || '분석 중입니다.'}
                    </p>
                    <div className="mt-4 text-xs text-gray-400">
                      {formatDateTime(rec.last_refresh_at)}
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>

      {/* Recent News Analyses */}
      <div className="max-w-6xl mx-auto mb-12">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-3xl font-bold text-gray-900">최근 뉴스 분석</h2>
          <Link
            href="/news"
            className="text-blue-600 hover:text-blue-700 font-medium text-sm"
          >
            전체 보기 →
          </Link>
        </div>

        {loading ? (
          <div className="bg-white rounded-lg shadow-lg p-6">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="py-4 border-b border-gray-200 last:border-b-0 animate-pulse">
                <div className="h-4 bg-gray-200 rounded w-3/4 mb-2"></div>
                <div className="h-3 bg-gray-200 rounded w-1/2"></div>
              </div>
            ))}
          </div>
        ) : recentAnalyses.length === 0 ? (
          <div className="bg-white rounded-lg shadow-lg p-8 text-center text-gray-500">
            뉴스 분석 결과가 없습니다.
          </div>
        ) : (
          <div className="bg-white rounded-lg shadow-lg divide-y divide-gray-200">
            {recentAnalyses.map((analysis) => {
              const badge = getSentimentBadge(analysis.sentiment);
              return (
                <div key={analysis.id} className="p-6 hover:bg-gray-50 transition-colors">
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <span className={`px-2 py-1 rounded-full text-xs font-semibold ${badge.color}`}>
                          {badge.label}
                        </span>
                        <span className="text-sm font-medium text-gray-600">
                          점수: {analysis.sentiment_score.toFixed(2)}
                        </span>
                        <span className="text-sm text-gray-500">
                          영향도: {analysis.impact_level === 'high' ? '높음' : analysis.impact_level === 'medium' ? '중간' : '낮음'}
                        </span>
                      </div>
                      <p className="text-gray-900 line-clamp-2">{analysis.analysis_text}</p>
                    </div>
                  </div>
                  <div className="flex items-center justify-between mt-2">
                    <div className="text-sm text-gray-500">
                      {analysis.related_stocks && (
                        <span>관련 종목: {analysis.related_stocks}</span>
                      )}
                    </div>
                    <div className="text-xs text-gray-400">
                      {formatDateTime(analysis.created_at)}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Quick Start Section */}
      <div className="mt-16 text-center">
        <h2 className="text-3xl font-bold text-gray-900 mb-6">
          시작하기
        </h2>
        <p className="text-gray-600 mb-8">
          지금 바로 종목 정보를 확인하고 AI 분석을 시작하세요
        </p>
        <Link
          href="/stocks"
          className="inline-block bg-blue-600 text-white px-8 py-3 rounded-lg text-lg font-semibold hover:bg-blue-700 transition-colors"
        >
          종목 정보 보기
        </Link>
      </div>
    </div>
  );
}
