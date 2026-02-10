/**
 * Portfolio API utilities
 */

import { fetchApi, postApi, putApi, deleteApi } from './api';

// ===== Types =====

export interface Account {
  id: number;
  name: string;
  total_balance: number;
  available_balance: number;
  invested_amount: number;
  total_profit: number;
  created_at: string;
  updated_at: string;
}

export interface Portfolio {
  id: number;
  account_id: number;
  stock_symbol: string;
  stock_name: string;
  quantity: number;
  avg_buy_price: number;
  current_price: number;
  total_value: number;
  profit_rate: number;
  stop_loss_rate?: number;
  take_profit_rate?: number;
  created_at: string;
  updated_at: string;
}

export interface PortfolioSummary {
  total_asset: number;
  total_invested: number;
  total_profit: number;
  total_profit_rate: number;
  stock_count: number;
  items: Portfolio[];
}

export interface AccountCreate {
  name: string;
  total_balance: number;
  available_balance: number;
}

export interface PortfolioCreate {
  account_id: number;
  stock_symbol: string;
  stock_name: string;
  quantity: number;
  avg_buy_price: number;
  current_price?: number;
}

export interface PortfolioUpdate {
  quantity?: number;
  avg_buy_price?: number;
  current_price?: number;
  stop_loss_rate?: number;
  take_profit_rate?: number;
}

export interface AccountUpdate {
  name?: string;
  total_balance?: number;
  available_balance?: number;
  invested_amount?: number;
  total_profit?: number;
}

// ===== Account APIs =====

/**
 * Get all accounts
 */
export async function getAccounts(): Promise<Account[]> {
  return fetchApi<Account[]>('/api/accounts');
}

/**
 * Create a new account
 */
export async function createAccount(data: AccountCreate): Promise<Account> {
  return postApi<Account>('/api/accounts', data);
}

/**
 * Get account by ID
 */
export async function getAccount(id: number): Promise<Account> {
  return fetchApi<Account>(`/api/accounts/${id}`);
}

/**
 * Update account
 */
export async function updateAccount(id: number, data: AccountUpdate): Promise<Account> {
  return putApi<Account>(`/api/accounts/${id}`, data);
}

// ===== Portfolio APIs =====

/**
 * Get portfolio holdings
 */
export async function getPortfolio(accountId?: number): Promise<Portfolio[]> {
  const url = accountId
    ? `/api/portfolio?account_id=${accountId}`
    : '/api/portfolio';
  return fetchApi<Portfolio[]>(url);
}

/**
 * Get portfolio summary
 */
export async function getPortfolioSummary(accountId?: number): Promise<PortfolioSummary> {
  const url = accountId
    ? `/api/portfolio/summary?account_id=${accountId}`
    : '/api/portfolio/summary';
  return fetchApi<PortfolioSummary>(url);
}

/**
 * Create new portfolio entry
 */
export async function createPortfolio(data: PortfolioCreate): Promise<Portfolio> {
  return postApi<Portfolio>('/api/portfolio', data);
}

/**
 * Update portfolio entry
 */
export async function updatePortfolio(id: number, data: PortfolioUpdate): Promise<Portfolio> {
  return putApi<Portfolio>(`/api/portfolio/${id}`, data);
}

/**
 * Delete portfolio entry
 */
export async function deletePortfolio(id: number): Promise<void> {
  return deleteApi(`/api/portfolio/${id}`);
}
