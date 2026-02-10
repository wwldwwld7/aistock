import { fetchApi, postApi } from './api';

export interface NewsArticle {
  id: number;
  title: string;
  content: string | null;
  source: string;
  url: string;
  category: string | null;
  stock_symbols: string | null;
  published_at: string | null;
  collected_at: string;
  updated_at: string | null;
  created_at: string;
}

export interface NewsListParams {
  skip?: number;
  limit?: number;
  category?: string;
  source?: string;
  stock_symbol?: string;
  search?: string;
}

export interface NewsListResponse {
  items: NewsArticle[];
  total: number;
  skip: number;
  limit: number;
}

export interface NewsCollectResponse {
  status: string;
  collected: number;
  duplicates_skipped: number;
  sources: string[];
}

export async function getNews(params: NewsListParams = {}): Promise<NewsListResponse> {
  const searchParams = new URLSearchParams();
  if (params.skip !== undefined) searchParams.set('skip', String(params.skip));
  if (params.limit !== undefined) searchParams.set('limit', String(params.limit));
  if (params.category) searchParams.set('category', params.category);
  if (params.source) searchParams.set('source', params.source);
  if (params.stock_symbol) searchParams.set('stock_symbol', params.stock_symbol);
  if (params.search) searchParams.set('search', params.search);

  const query = searchParams.toString();
  return fetchApi<NewsListResponse>(`/api/news${query ? `?${query}` : ''}`);
}

export async function getNewsById(id: number): Promise<NewsArticle> {
  return fetchApi<NewsArticle>(`/api/news/${id}`);
}

export async function getNewsCategories(): Promise<string[]> {
  return fetchApi<string[]>('/api/news/categories');
}

export async function getNewsSources(): Promise<string[]> {
  return fetchApi<string[]>('/api/news/sources');
}

export async function collectNews(): Promise<NewsCollectResponse> {
  return postApi<NewsCollectResponse>('/api/news/collect', {});
}
