/**
 * Stock API functions
 */

import { fetchApi } from './api';

// Type definitions
export interface Stock {
  id: number;
  symbol: string;
  name: string;
  market: string;
  sector?: string;
  industry?: string;
  listing_date?: string;
  created_at: string;
  updated_at: string;
}

export interface StockPrice {
  id: number;
  stock_id: number;
  date: string;
  open_price: number;
  high_price: number;
  low_price: number;
  close_price: number;
  volume: number;
  change_rate?: number;
  created_at: string;
}

export interface StockSearchResult {
  symbol: string;
  name: string;
  market: string;
}

export interface StockListParams {
  skip?: number;
  limit?: number;
  market?: string;
}

export interface StockListResponse {
  items: Stock[];
  total: number;
  skip: number;
  limit: number;
}

/**
 * Get list of stocks with pagination and filtering
 */
export async function getStocks(params?: StockListParams): Promise<StockListResponse> {
  const queryParams = new URLSearchParams();

  if (params?.skip !== undefined) {
    queryParams.append('skip', params.skip.toString());
  }
  if (params?.limit !== undefined) {
    queryParams.append('limit', params.limit.toString());
  }
  if (params?.market) {
    queryParams.append('market', params.market);
  }

  const url = `/api/stocks${queryParams.toString() ? `?${queryParams.toString()}` : ''}`;
  const data = await fetchApi<Stock[]>(url);

  // Backend returns a plain array, wrap it into StockListResponse
  return {
    items: data,
    total: data.length,
    skip: params?.skip ?? 0,
    limit: params?.limit ?? 100,
  };
}

/**
 * Search stocks by query string
 */
export async function searchStocks(query: string): Promise<StockSearchResult[]> {
  if (!query.trim()) {
    return [];
  }
  return fetchApi<StockSearchResult[]>(`/api/stocks/search?q=${encodeURIComponent(query)}`);
}

/**
 * Get stock detail by symbol
 */
export async function getStock(symbol: string): Promise<Stock> {
  return fetchApi<Stock>(`/api/stocks/${symbol}`);
}

/**
 * Get stock price (real-time or latest available)
 */
export async function getStockPrice(symbol: string): Promise<StockPrice> {
  return fetchApi<StockPrice>(`/api/stocks/${symbol}/price`);
}
