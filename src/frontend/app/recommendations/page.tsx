'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  getRecommendations,
  refreshRecommendations,
  StockRecommendation,
  RefreshResponse
} from '@/lib/recommendationApi';

const PAGE_SIZE = 20;

export default function RecommendationsPage() {
  const [recommendations, setRecommendations] = useState<StockRecommendation[]>([]);
  const [total, setTotal] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [refreshResult, setRefreshResult] = useState<RefreshResponse | null>(null);

  const [selectedRecommendation, setSelectedRecommendation] = useState<string>('ALL');
  const [selectedConfidence, setSelectedConfidence] = useState<string>('ALL');
  const [sortBy, setSortBy] = useState<string>('composite_score');
  const [currentPage, setCurrentPage] = useState(1);

  // 추천 로드
  useEffect(() => {
    loadRecommendations();
  }, [selectedRecommendation, selectedConfidence, sortBy, currentPage]);

  const loadRecommendations = async () => {
    setIsLoading(true);
    setError(null);

    try {
      const params: any = {
        skip: (currentPage - 1) * PAGE_SIZE,
        limit: PAGE_SIZE,
        sort_by: sortBy,
      };

      if (selectedRecommendation !== 'ALL') {
        params.recommendation = selectedRecommendation.toLowerCase();
      }
      if (selectedConfidence !== 'ALL') {
        params.confidence_level = selectedConfidence.toLowerCase();
      }

      const response = await getRecommendations(params);
      setRecommendations(response.items);
      setTotal(response.total);
    } catch (err) {
      setError(err instanceof Error ? err.message : '추천 데이터를 불러오는데 실패했습니다.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleRefresh = async () => {
    setIsRefreshing(true);
    setRefreshResult(null);

    try {
      const result = await refreshRecommendations({
        analysis_window_days: 7,
        force_refresh: false
      });
      setRefreshResult(result);
      await loadRecommendations();
    } catch (err) {
      setError(err instanceof Error ? err.message : '추천 갱신에 실패했습니다.');
    } finally {
      setIsRefreshing(false);
    }
  };

  const getRecommendationBadge = (rec: string) => {
    if (rec === 'buy') {
      return 'bg-green-100 text-green-800 font-bold';
    } else if (rec === 'sell') {
      return 'bg-red-100 text-red-800 font-bold';
    } else {
      return 'bg-gray-100 text-gray-800 font-bold';
    }
  };

  const getConfidenceBadge = (level: string) => {
    if (level === 'high') {
      return 'bg-blue-100 text-blue-800';
    } else if (level === 'medium') {
      return 'bg-yellow-100 text-yellow-800';
    } else {
      return 'bg-gray-100 text-gray-600';
    }
  };

  const formatTimeAgo = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);

    if (diffMins < 60) return `${diffMins}분 전`;
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours}시간 전`;
    const diffDays = Math.floor(diffHours / 24);
    return `${diffDays}일 전`;
  };

  const totalPages = Math.ceil(total / PAGE_SIZE);

  return (
    <div className="container mx-auto px-4 py-8">
      {/* 헤더 */}
      <div className="mb-8">
        <div className="flex justify-between items-center mb-4">
          <div>
            <h1 className="text-4xl font-bold text-gray-900 mb-2">추천 종목</h1>
            <p className="text-gray-600">AI 뉴스 분석 기반 매매 추천</p>
          </div>
          <button
            onClick={handleRefresh}
            disabled={isRefreshing}
            className={`px-6 py-3 rounded-lg font-semibold transition-colors ${
              isRefreshing
                ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                : 'bg-blue-600 text-white hover:bg-blue-700'
            }`}
          >
            {isRefreshing ? (
              <span className="flex items-center">
                <div className="animate-spin h-5 w-5 border-2 border-white border-t-transparent rounded-full mr-2"></div>
                갱신 중...
              </span>
            ) : (
              '추천 갱신'
            )}
          </button>
        </div>

        {/* 갱신 결과 배너 */}
        {refreshResult && (
          <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded mb-4">
            추천 갱신 완료: {refreshResult.created}개 생성, {refreshResult.refreshed}개 갱신, {refreshResult.skipped}개 건너뜀
          </div>
        )}
      </div>

      {/* 필터 */}
      <div className="mb-6 space-y-4">
        {/* 추천 유형 필터 */}
        <div>
          <h3 className="text-sm font-semibold text-gray-700 mb-2">추천 유형</h3>
          <div className="flex flex-wrap gap-2">
            {['ALL', 'BUY', 'HOLD', 'SELL'].map((type) => (
              <button
                key={type}
                onClick={() => {
                  setSelectedRecommendation(type);
                  setCurrentPage(1);
                }}
                className={`px-4 py-2 rounded-lg font-semibold transition-colors ${
                  selectedRecommendation === type
                    ? 'bg-blue-600 text-white'
                    : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'
                }`}
              >
                {type === 'ALL' ? '전체' : type === 'BUY' ? '매수' : type === 'HOLD' ? '보유' : '매도'}
              </button>
            ))}
          </div>
        </div>

        {/* 신뢰도 필터 */}
        <div>
          <h3 className="text-sm font-semibold text-gray-700 mb-2">신뢰도</h3>
          <div className="flex flex-wrap gap-2">
            {['ALL', 'HIGH', 'MEDIUM', 'LOW'].map((level) => (
              <button
                key={level}
                onClick={() => {
                  setSelectedConfidence(level);
                  setCurrentPage(1);
                }}
                className={`px-4 py-2 rounded-lg font-semibold transition-colors ${
                  selectedConfidence === level
                    ? 'bg-blue-600 text-white'
                    : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'
                }`}
              >
                {level === 'ALL' ? '전체' : level === 'HIGH' ? '높음' : level === 'MEDIUM' ? '중간' : '낮음'}
              </button>
            ))}
          </div>
        </div>

        {/* 정렬 드롭다운 */}
        <div>
          <h3 className="text-sm font-semibold text-gray-700 mb-2">정렬</h3>
          <select
            value={sortBy}
            onChange={(e) => {
              setSortBy(e.target.value);
              setCurrentPage(1);
            }}
            className="px-4 py-2 border border-gray-300 rounded-lg bg-white"
          >
            <option value="composite_score">종합 점수순</option>
            <option value="total_analyses">분석 건수순</option>
            <option value="updated">최근 업데이트순</option>
          </select>
        </div>
      </div>

      {/* 에러 메시지 */}
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded mb-8">
          {error}
        </div>
      )}

      {/* 로딩 */}
      {isLoading && (
        <div className="flex justify-center items-center py-20">
          <div className="animate-spin h-12 w-12 border-4 border-blue-600 border-t-transparent rounded-full"></div>
        </div>
      )}

      {/* 추천 카드 */}
      {!isLoading && recommendations.length > 0 && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 mb-8">
            {recommendations.map((rec) => (
              <div
                key={rec.id}
                className="bg-white rounded-lg shadow hover:shadow-lg transition-shadow p-6 border border-gray-200"
              >
                {/* 배지 */}
                <div className="flex justify-between items-start mb-4">
                  <span className={`text-sm px-3 py-1 rounded ${getRecommendationBadge(rec.recommendation)}`}>
                    {rec.recommendation === 'buy' ? '매수' : rec.recommendation === 'sell' ? '매도' : '보유'}
                  </span>
                  <span className={`text-xs px-2 py-1 rounded ${getConfidenceBadge(rec.confidence_level)}`}>
                    {rec.confidence_level === 'high' ? '높음' : rec.confidence_level === 'medium' ? '중간' : '낮음'}
                  </span>
                </div>

                {/* 종목 정보 */}
                <div className="mb-3">
                  <h3 className="text-xl font-bold text-gray-900">{rec.stock_symbol}</h3>
                </div>

                {/* 점수 */}
                <div className="mb-3">
                  <div className="text-2xl font-bold" style={{
                    color: rec.composite_score > 0 ? '#16a34a' : rec.composite_score < 0 ? '#dc2626' : '#6b7280'
                  }}>
                    {rec.composite_score > 0 ? '+' : ''}{rec.composite_score.toFixed(2)}
                  </div>
                  <div className="text-xs text-gray-500">종합 점수</div>
                </div>

                {/* 분석 건수 */}
                <div className="mb-3 text-sm text-gray-600">
                  분석 건수: <strong>{rec.total_analyses}개</strong>
                  <div className="text-xs mt-1">
                    (긍정 {rec.positive_count} / 부정 {rec.negative_count} / 중립 {rec.neutral_count})
                  </div>
                </div>

                {/* 이유 */}
                {rec.reason && (
                  <div className="mb-3 text-sm text-gray-700 line-clamp-3">
                    {rec.reason}
                  </div>
                )}

                {/* 마지막 업데이트 */}
                <div className="text-xs text-gray-400 mb-4">
                  업데이트: {formatTimeAgo(rec.last_refresh_at)}
                </div>

                {/* 상세보기 버튼 */}
                <Link href={`/stocks/${rec.stock_symbol}`}>
                  <button className="w-full px-3 py-2 bg-gray-100 hover:bg-gray-200 text-gray-800 rounded transition-colors text-sm font-semibold">
                    상세보기
                  </button>
                </Link>
              </div>
            ))}
          </div>

          {/* 페이지네이션 */}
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

      {/* 빈 상태 */}
      {!isLoading && recommendations.length === 0 && (
        <div className="text-center py-20">
          <div className="text-6xl mb-4">📊</div>
          <p className="text-gray-500 text-lg mb-2">추천 종목이 없습니다.</p>
          <p className="text-gray-400 text-sm">&apos;추천 갱신&apos; 버튼을 클릭하여 추천을 생성하세요.</p>
        </div>
      )}
    </div>
  );
}
