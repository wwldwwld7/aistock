// 종목 추천 API 클라이언트

// 타입 정의
export interface StockRecommendation {
  id: number;
  stock_symbol: string;
  recommendation: 'buy' | 'sell' | 'hold';
  composite_score: number;
  confidence_level: 'high' | 'medium' | 'low';
  total_analyses: number;
  positive_count: number;
  negative_count: number;
  neutral_count: number;
  avg_sentiment_score: number | null;
  avg_confidence: number | null;
  reason: string | null;
  key_factors: string | null; // JSON 문자열
  analysis_window_days: number;
  last_refresh_at: string;
  created_at: string;
}

export interface RecommendationListParams {
  skip?: number;
  limit?: number;
  recommendation?: 'buy' | 'sell' | 'hold';
  confidence_level?: 'high' | 'medium' | 'low';
  sort_by?: 'composite_score' | 'total_analyses' | 'updated';
}

export interface RecommendationListResponse {
  items: StockRecommendation[];
  total: number;
  skip: number;
  limit: number;
}

export interface RefreshRequest {
  stock_symbols?: string[];
  analysis_window_days?: number;
  force_refresh?: boolean;
}

export interface RefreshResponse {
  status: string;
  refreshed: number;
  created: number;
  skipped: number;
  failed: number;
  analysis_window_days: number;
}

// 헬퍼 함수 - 주요 요인 파싱
export function parseKeyFactors(keyFactorsJson: string | null): any[] {
  if (!keyFactorsJson) return [];
  try {
    return JSON.parse(keyFactorsJson);
  } catch {
    return [];
  }
}

// API 함수들

export async function getRecommendations(
  params?: RecommendationListParams
): Promise<RecommendationListResponse> {
  const queryParams = new URLSearchParams();

  if (params?.skip !== undefined) queryParams.append('skip', params.skip.toString());
  if (params?.limit !== undefined) queryParams.append('limit', params.limit.toString());
  if (params?.recommendation) queryParams.append('recommendation', params.recommendation);
  if (params?.confidence_level) queryParams.append('confidence_level', params.confidence_level);
  if (params?.sort_by) queryParams.append('sort_by', params.sort_by);

  const url = `/api/recommendations${queryParams.toString() ? `?${queryParams}` : ''}`;

  const response = await fetch(url);

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.detail || '추천 목록을 가져오는데 실패했습니다.');
  }

  return response.json();
}

export async function getRecommendation(symbol: string): Promise<StockRecommendation> {
  const response = await fetch(`/api/recommendations/${symbol}`);

  if (!response.ok) {
    if (response.status === 404) {
      throw new Error('추천을 찾을 수 없습니다.');
    }
    const error = await response.json();
    throw new Error(error.detail || '추천을 가져오는데 실패했습니다.');
  }

  return response.json();
}

export async function refreshRecommendations(
  request?: RefreshRequest
): Promise<RefreshResponse> {
  const response = await fetch('/api/recommendations/refresh', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(request || {}),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.detail || '추천 갱신에 실패했습니다.');
  }

  return response.json();
}

export async function refreshSingleRecommendation(
  symbol: string,
  windowDays: number = 7,
  forceRefresh: boolean = false
): Promise<StockRecommendation> {
  const params = new URLSearchParams({
    window_days: windowDays.toString(),
    force_refresh: forceRefresh.toString(),
  });

  const response = await fetch(
    `/api/recommendations/${symbol}/refresh?${params}`,
    { method: 'POST' }
  );

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.detail || '추천 갱신에 실패했습니다.');
  }

  return response.json();
}
