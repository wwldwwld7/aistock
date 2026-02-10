'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import StockSearch from '@/components/StockSearch';
import { getStocks, Stock, StockPrice, getStockPrice } from '@/lib/stockApi';

export default function StocksPage() {
  const [stocks, setStocks] = useState<Stock[]>([]);
  const [stockPrices, setStockPrices] = useState<Record<string, StockPrice>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedMarket, setSelectedMarket] = useState<string>('ALL');

  const markets = [
    { value: 'ALL', label: '전체' },
    { value: 'KOSPI', label: 'KOSPI' },
    { value: 'KOSDAQ', label: 'KOSDAQ' },
    { value: 'KONEX', label: 'KONEX' },
  ];

  useEffect(() => {
    loadStocks();
  }, [selectedMarket]);

  const loadStocks = async () => {
    setIsLoading(true);
    setError(null);

    try {
      const params = selectedMarket === 'ALL' ? {} : { market: selectedMarket };
      const response = await getStocks({ ...params, limit: 100 });
      setStocks(response.items);

      // Load prices for all stocks
      const pricePromises = response.items.map(async (stock) => {
        try {
          const price = await getStockPrice(stock.symbol);
          return { symbol: stock.symbol, price };
        } catch {
          return { symbol: stock.symbol, price: null };
        }
      });

      const priceResults = await Promise.all(pricePromises);
      const pricesMap = priceResults.reduce((acc, { symbol, price }) => {
        if (price) acc[symbol] = price;
        return acc;
      }, {} as Record<string, StockPrice>);

      setStockPrices(pricesMap);
    } catch (err) {
      setError(err instanceof Error ? err.message : '데이터를 불러오는데 실패했습니다.');
    } finally {
      setIsLoading(false);
    }
  };

  const getPriceChangeColor = (changeRate?: number) => {
    if (!changeRate) return 'text-gray-600';
    if (changeRate > 0) return 'text-red-600';
    if (changeRate < 0) return 'text-blue-600';
    return 'text-gray-600';
  };

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('ko-KR').format(price);
  };

  const formatChangeRate = (changeRate?: number) => {
    if (!changeRate) return '0.00%';
    const sign = changeRate > 0 ? '+' : '';
    return `${sign}${changeRate.toFixed(2)}%`;
  };

  return (
    <div className="container mx-auto px-4 py-8">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-4xl font-bold text-gray-900 mb-4">종목 정보</h1>
        <p className="text-gray-600">실시간 주가 정보를 확인하세요</p>
      </div>

      {/* Search Bar */}
      <div className="mb-8">
        <StockSearch />
      </div>

      {/* Market Filter */}
      <div className="mb-8">
        <div className="flex space-x-4">
          {markets.map((market) => (
            <button
              key={market.value}
              onClick={() => setSelectedMarket(market.value)}
              className={`px-6 py-2 rounded-lg font-semibold transition-colors ${
                selectedMarket === market.value
                  ? 'bg-blue-600 text-white'
                  : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'
              }`}
            >
              {market.label}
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

      {/* Stock Grid */}
      {!isLoading && stocks.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {stocks.map((stock) => {
            const price = stockPrices[stock.symbol];
            return (
              <Link key={stock.id} href={`/stocks/${stock.symbol}`}>
                <div className="bg-white rounded-lg shadow hover:shadow-lg transition-shadow p-6 cursor-pointer border border-gray-200">
                  {/* Stock Header */}
                  <div className="mb-4">
                    <h3 className="text-lg font-bold text-gray-900 mb-1">
                      {stock.name}
                    </h3>
                    <div className="flex justify-between items-center">
                      <p className="text-sm text-gray-600">{stock.symbol}</p>
                      <span className="text-xs bg-gray-100 text-gray-700 px-2 py-1 rounded">
                        {stock.market}
                      </span>
                    </div>
                  </div>

                  {/* Price Information */}
                  {price ? (
                    <div>
                      <div className="text-2xl font-bold text-gray-900 mb-2">
                        {formatPrice(price.close_price)}원
                      </div>
                      <div className={`text-sm font-semibold ${getPriceChangeColor(price.change_rate)}`}>
                        {formatChangeRate(price.change_rate)}
                      </div>
                    </div>
                  ) : (
                    <div className="text-sm text-gray-400">가격 정보 없음</div>
                  )}
                </div>
              </Link>
            );
          })}
        </div>
      )}

      {/* No Results */}
      {!isLoading && stocks.length === 0 && (
        <div className="text-center py-20">
          <p className="text-gray-500 text-lg">해당 시장에 종목이 없습니다.</p>
        </div>
      )}
    </div>
  );
}
