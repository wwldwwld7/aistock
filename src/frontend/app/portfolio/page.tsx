'use client';

import { useState, useEffect } from 'react';
import {
  getAccounts,
  createAccount,
  getPortfolioSummary,
  createPortfolio,
  updatePortfolio,
  deletePortfolio,
  Account,
  Portfolio,
  PortfolioSummary,
  AccountCreate,
  PortfolioCreate,
  PortfolioUpdate,
} from '@/lib/portfolioApi';

export default function PortfolioPage() {
  // State
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [selectedAccountId, setSelectedAccountId] = useState<number | undefined>(undefined);
  const [summary, setSummary] = useState<PortfolioSummary | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Form states
  const [showAddStock, setShowAddStock] = useState(false);
  const [showCreateAccount, setShowCreateAccount] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);

  // Account form
  const [newAccount, setNewAccount] = useState<AccountCreate>({
    name: '',
    total_balance: 0,
    available_balance: 0,
  });

  // Portfolio form
  const [newPortfolio, setNewPortfolio] = useState<PortfolioCreate>({
    account_id: 0,
    stock_symbol: '',
    stock_name: '',
    quantity: 0,
    avg_buy_price: 0,
    current_price: 0,
  });

  // Portfolio update form
  const [updateData, setUpdateData] = useState<PortfolioUpdate>({});

  // Load data on mount and when account changes
  useEffect(() => {
    loadData();
  }, [selectedAccountId]);

  const loadData = async () => {
    setIsLoading(true);
    setError(null);

    try {
      const [accountsData, summaryData] = await Promise.all([
        getAccounts(),
        getPortfolioSummary(selectedAccountId),
      ]);
      setAccounts(accountsData);
      setSummary(summaryData);

      // Set default account if not selected
      if (!selectedAccountId && accountsData.length > 0) {
        setSelectedAccountId(accountsData[0].id);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : '데이터를 불러오는데 실패했습니다.');
    } finally {
      setIsLoading(false);
    }
  };

  // Handle create account
  const handleCreateAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await createAccount(newAccount);
      setNewAccount({ name: '', total_balance: 0, available_balance: 0 });
      setShowCreateAccount(false);
      await loadData();
    } catch (err) {
      alert(err instanceof Error ? err.message : '계좌 생성에 실패했습니다.');
    }
  };

  // Handle add portfolio
  const handleAddPortfolio = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await createPortfolio(newPortfolio);
      setNewPortfolio({
        account_id: 0,
        stock_symbol: '',
        stock_name: '',
        quantity: 0,
        avg_buy_price: 0,
        current_price: 0,
      });
      setShowAddStock(false);
      await loadData();
    } catch (err) {
      alert(err instanceof Error ? err.message : '종목 추가에 실패했습니다.');
    }
  };

  // Handle update portfolio
  const handleUpdatePortfolio = async (id: number) => {
    try {
      await updatePortfolio(id, updateData);
      setEditingId(null);
      setUpdateData({});
      await loadData();
    } catch (err) {
      alert(err instanceof Error ? err.message : '종목 수정에 실패했습니다.');
    }
  };

  // Handle delete portfolio
  const handleDeletePortfolio = async (id: number) => {
    if (!confirm('정말 삭제하시겠습니까?')) return;

    try {
      await deletePortfolio(id);
      await loadData();
    } catch (err) {
      alert(err instanceof Error ? err.message : '종목 삭제에 실패했습니다.');
    }
  };

  const formatNumber = (num: number) => {
    return num.toLocaleString('ko-KR');
  };

  const formatPercent = (rate: number) => {
    const sign = rate > 0 ? '+' : '';
    return `${sign}${rate.toFixed(2)}%`;
  };

  const getProfitColor = (rate: number) => {
    if (rate > 0) return 'text-green-600';
    if (rate < 0) return 'text-red-600';
    return 'text-gray-600';
  };

  return (
    <div className="container mx-auto px-4 py-8">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-4xl font-bold text-gray-900 mb-4">포트폴리오 관리</h1>
        <p className="text-gray-600">보유 종목과 계좌를 관리하세요</p>
      </div>

      {/* Account Selection */}
      <div className="mb-8">
        <div className="flex items-center space-x-4">
          <label className="text-sm font-semibold text-gray-700">계좌 선택:</label>
          <select
            value={selectedAccountId || ''}
            onChange={(e) => setSelectedAccountId(e.target.value ? Number(e.target.value) : undefined)}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="">전체</option>
            {accounts.map((account) => (
              <option key={account.id} value={account.id}>
                {account.name}
              </option>
            ))}
          </select>
          <button
            onClick={() => setShowCreateAccount(!showCreateAccount)}
            className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
          >
            {showCreateAccount ? '취소' : '계좌 추가'}
          </button>
        </div>
      </div>

      {/* Create Account Form */}
      {showCreateAccount && (
        <div className="bg-white rounded-lg shadow p-6 mb-8">
          <h3 className="text-lg font-bold text-gray-900 mb-4">새 계좌 생성</h3>
          <form onSubmit={handleCreateAccount} className="space-y-4">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">계좌명</label>
              <input
                type="text"
                value={newAccount.name}
                onChange={(e) => setNewAccount({ ...newAccount, name: e.target.value })}
                required
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1">총 잔액</label>
                <input
                  type="number"
                  value={newAccount.total_balance}
                  onChange={(e) => setNewAccount({ ...newAccount, total_balance: Number(e.target.value) })}
                  required
                  min="0"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1">사용 가능 잔액</label>
                <input
                  type="number"
                  value={newAccount.available_balance}
                  onChange={(e) => setNewAccount({ ...newAccount, available_balance: Number(e.target.value) })}
                  required
                  min="0"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>
            <button
              type="submit"
              className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              생성
            </button>
          </form>
        </div>
      )}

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

      {/* Summary Cards */}
      {!isLoading && summary && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-5 gap-6 mb-8">
            <div className="bg-white rounded-lg shadow p-6 border border-gray-200">
              <h3 className="text-sm font-semibold text-gray-600 mb-2">총 자산</h3>
              <p className="text-2xl font-bold text-gray-900">{formatNumber(summary.total_asset)}원</p>
            </div>
            <div className="bg-white rounded-lg shadow p-6 border border-gray-200">
              <h3 className="text-sm font-semibold text-gray-600 mb-2">투자 금액</h3>
              <p className="text-2xl font-bold text-gray-900">{formatNumber(summary.total_invested)}원</p>
            </div>
            <div className="bg-white rounded-lg shadow p-6 border border-gray-200">
              <h3 className="text-sm font-semibold text-gray-600 mb-2">평가 손익</h3>
              <p className={`text-2xl font-bold ${getProfitColor(summary.total_profit)}`}>
                {formatNumber(summary.total_profit)}원
              </p>
            </div>
            <div className="bg-white rounded-lg shadow p-6 border border-gray-200">
              <h3 className="text-sm font-semibold text-gray-600 mb-2">수익률</h3>
              <p className={`text-2xl font-bold ${getProfitColor(summary.total_profit_rate)}`}>
                {formatPercent(summary.total_profit_rate)}
              </p>
            </div>
            <div className="bg-white rounded-lg shadow p-6 border border-gray-200">
              <h3 className="text-sm font-semibold text-gray-600 mb-2">보유 종목</h3>
              <p className="text-2xl font-bold text-gray-900">{summary.stock_count}개</p>
            </div>
          </div>

          {/* Add Stock Button */}
          <div className="mb-6">
            <button
              onClick={() => setShowAddStock(!showAddStock)}
              className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-semibold"
            >
              {showAddStock ? '취소' : '종목 추가'}
            </button>
          </div>

          {/* Add Stock Form */}
          {showAddStock && (
            <div className="bg-white rounded-lg shadow p-6 mb-8">
              <h3 className="text-lg font-bold text-gray-900 mb-4">종목 추가</h3>
              <form onSubmit={handleAddPortfolio} className="space-y-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">계좌</label>
                  <select
                    value={newPortfolio.account_id}
                    onChange={(e) => setNewPortfolio({ ...newPortfolio, account_id: Number(e.target.value) })}
                    required
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">계좌 선택</option>
                    {accounts.map((account) => (
                      <option key={account.id} value={account.id}>
                        {account.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1">종목 코드</label>
                    <input
                      type="text"
                      value={newPortfolio.stock_symbol}
                      onChange={(e) => setNewPortfolio({ ...newPortfolio, stock_symbol: e.target.value })}
                      required
                      placeholder="005930"
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1">종목명</label>
                    <input
                      type="text"
                      value={newPortfolio.stock_name}
                      onChange={(e) => setNewPortfolio({ ...newPortfolio, stock_name: e.target.value })}
                      required
                      placeholder="삼성전자"
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1">수량</label>
                    <input
                      type="number"
                      value={newPortfolio.quantity}
                      onChange={(e) => setNewPortfolio({ ...newPortfolio, quantity: Number(e.target.value) })}
                      required
                      min="1"
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1">평균 매수가</label>
                    <input
                      type="number"
                      value={newPortfolio.avg_buy_price}
                      onChange={(e) => setNewPortfolio({ ...newPortfolio, avg_buy_price: Number(e.target.value) })}
                      required
                      min="0"
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1">현재가 (선택)</label>
                    <input
                      type="number"
                      value={newPortfolio.current_price}
                      onChange={(e) => setNewPortfolio({ ...newPortfolio, current_price: Number(e.target.value) })}
                      min="0"
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                >
                  추가
                </button>
              </form>
            </div>
          )}

          {/* Holdings Table */}
          {summary.items.length > 0 ? (
            <div className="bg-white rounded-lg shadow overflow-hidden">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      종목명
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      종목 코드
                    </th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                      수량
                    </th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                      평균 매수가
                    </th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                      현재가
                    </th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                      평가 금액
                    </th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                      수익률
                    </th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                      작업
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {summary.items.map((item) => (
                    <tr key={item.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                        {item.stock_name}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                        {item.stock_symbol}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 text-right">
                        {formatNumber(item.quantity)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 text-right">
                        {formatNumber(item.avg_buy_price)}원
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 text-right">
                        {formatNumber(item.current_price)}원
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 text-right">
                        {formatNumber(item.total_value)}원
                      </td>
                      <td className={`px-6 py-4 whitespace-nowrap text-sm font-semibold text-right ${getProfitColor(item.profit_rate)}`}>
                        {formatPercent(item.profit_rate)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right text-sm space-x-2">
                        <button
                          onClick={() => setEditingId(item.id)}
                          className="text-blue-600 hover:text-blue-800 font-medium"
                        >
                          수정
                        </button>
                        <button
                          onClick={() => handleDeletePortfolio(item.id)}
                          className="text-red-600 hover:text-red-800 font-medium"
                        >
                          삭제
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="text-center py-20 bg-white rounded-lg shadow">
              <div className="text-6xl mb-4">📊</div>
              <p className="text-gray-500 text-lg mb-2">보유 종목이 없습니다.</p>
              <p className="text-gray-400 text-sm">'종목 추가' 버튼을 클릭하여 종목을 추가하세요.</p>
            </div>
          )}
        </>
      )}

      {/* Account List Section */}
      {!isLoading && accounts.length > 0 && (
        <div className="mt-12">
          <h2 className="text-2xl font-bold text-gray-900 mb-6">계좌 목록</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {accounts.map((account) => (
              <div key={account.id} className="bg-white rounded-lg shadow p-6 border border-gray-200">
                <h3 className="text-lg font-bold text-gray-900 mb-4">{account.name}</h3>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-600">총 잔액:</span>
                    <span className="font-semibold text-gray-900">{formatNumber(account.total_balance)}원</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">사용 가능:</span>
                    <span className="font-semibold text-gray-900">{formatNumber(account.available_balance)}원</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">투자 금액:</span>
                    <span className="font-semibold text-gray-900">{formatNumber(account.invested_amount)}원</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">총 손익:</span>
                    <span className={`font-semibold ${getProfitColor(account.total_profit)}`}>
                      {formatNumber(account.total_profit)}원
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
