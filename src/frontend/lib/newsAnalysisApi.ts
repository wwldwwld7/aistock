// News Analysis API Client

// Types
export interface NewsAnalysis {
  id: number;
  news_id: number;
  sentiment: 'positive' | 'neutral' | 'negative';
  sentiment_score: number;
  impact_level: 'high' | 'medium' | 'low';
  key_points: string | null; // JSON string
  related_stocks: string | null; // CSV
  analysis_text: string;
  model_version: string | null;
  confidence_score: number | null;
  analysis_duration_ms: number | null;
  created_at: string;
}

export interface AnalyzeNewsRequest {
  news_ids: number[];
  force_reanalyze?: boolean;
}

export interface AnalyzeNewsResponse {
  status: string;
  analyzed: number;
  skipped: number;
  failed: number;
  results: NewsAnalysis[];
}

export interface NewsAnalysisListParams {
  skip?: number;
  limit?: number;
  sentiment?: string;
  impact_level?: string;
}

export interface NewsAnalysisListResponse {
  items: NewsAnalysis[];
  total: number;
  skip: number;
  limit: number;
}

// Helper function to parse key points
export function parseKeyPoints(keyPointsJson: string | null): string[] {
  if (!keyPointsJson) return [];
  try {
    return JSON.parse(keyPointsJson);
  } catch {
    return [];
  }
}

// Helper function to parse related stocks
export function parseRelatedStocks(stocksCsv: string | null): string[] {
  if (!stocksCsv) return [];
  return stocksCsv.split(',').map(s => s.trim()).filter(s => s);
}

// API Functions

export async function analyzeNews(
  request: AnalyzeNewsRequest
): Promise<AnalyzeNewsResponse> {
  const response = await fetch('/api/news/analyze', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(request),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.detail || '뉴스 분석에 실패했습니다.');
  }

  return response.json();
}

export async function analyzeSingleNews(
  newsId: number,
  forceReanalyze: boolean = false
): Promise<NewsAnalysis> {
  const query = forceReanalyze ? '?force_reanalyze=true' : '';
  const response = await fetch(`/api/news/${newsId}/analyze${query}`, {
    method: 'POST',
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.detail || '뉴스 분석에 실패했습니다.');
  }

  return response.json();
}

export async function getNewsAnalysis(newsId: number): Promise<NewsAnalysis> {
  const response = await fetch(`/api/news/${newsId}/analysis`);

  if (!response.ok) {
    if (response.status === 404) {
      throw new Error('분석 결과를 찾을 수 없습니다.');
    }
    const error = await response.json();
    throw new Error(error.detail || '분석 결과를 가져오는데 실패했습니다.');
  }

  return response.json();
}

export async function getNewsAnalyses(
  params: NewsAnalysisListParams = {}
): Promise<NewsAnalysisListResponse> {
  const searchParams = new URLSearchParams();
  if (params.skip !== undefined) searchParams.set('skip', String(params.skip));
  if (params.limit !== undefined) searchParams.set('limit', String(params.limit));
  if (params.sentiment) searchParams.set('sentiment', params.sentiment);
  if (params.impact_level) searchParams.set('impact_level', params.impact_level);

  const query = searchParams.toString();
  const response = await fetch(`/api/news/analyses${query ? `?${query}` : ''}`);

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.detail || '분석 목록을 가져오는데 실패했습니다.');
  }

  return response.json();
}
