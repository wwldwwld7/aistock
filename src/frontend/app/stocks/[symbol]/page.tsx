'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { getStock, getStockPrice, Stock, StockPrice } from '@/lib/stockApi';

export default function StockDetailPage() {
  const params = useParams();
  const router = useRouter();
  const symbol = params.symbol as string;

  const [stock, setStock] = useState<Stock | null>(null);
  const [price, setPrice] = useState<StockPrice | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (symbol) {
      loadStockData();

      // Auto-refresh every 30 seconds
      const intervalId = setInterval(loadStockData, 30000);
      return () => clearInterval(intervalId);
    }
  }, [symbol]);

  const loadStockData = async () => {
    if (!symbol) return;

    try {
      setError(null);
      const [stockData, priceData] = await Promise.all([
        getStock(symbol),
        getStockPrice(symbol).catch(() => null),
      ]);

      setStock(stockData);
      setPrice(priceData);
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

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('ko-KR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  if (isLoading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="flex justify-center items-center py-20">
          <div className="animate-spin h-12 w-12 border-4 border-blue-600 border-t-transparent rounded-full"></div>
        </div>
      </div>
    );
  }

  if (error || !stock) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded mb-8">
          {error || '종목을 찾을 수 없습니다.'}
        </div>
        <button
          onClick={() => router.push('/stocks')}
          className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 transition-colors"
        >
          목록으로 돌아가기
        </button>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      {/* Back Button */}
      <button
        onClick={() => router.push('/stocks')}
        className="mb-6 text-blue-600 hover:text-blue-700 font-semibold"
      >
        ← 목록으로 돌아가기
      </button>

      {/* Stock Header */}
      <div className="bg-white rounded-lg shadow-lg p-8 mb-6">
        <div className="flex justify-between items-start mb-6">
          <div>
            <h1 className="text-4xl font-bold text-gray-900 mb-2">
              {stock.name}
            </h1>
            <div className="flex items-center space-x-4">
              <p className="text-lg text-gray-600">{stock.symbol}</p>
              <span className="bg-blue-100 text-blue-800 px-3 py-1 rounded-full text-sm font-semibold">
                {stock.market}
              </span>
            </div>
          </div>
        </div>

        {/* Basic Information */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
          {stock.sector && (
            <div>
              <p className="text-sm text-gray-600 mb-1">섹터</p>
              <p className="text-lg font-semibold text-gray-900">{stock.sector}</p>
            </div>
          )}
          {stock.industry && (
            <div>
              <p className="text-sm text-gray-600 mb-1">산업</p>
              <p className="text-lg font-semibold text-gray-900">{stock.industry}</p>
            </div>
          )}
          {stock.listing_date && (
            <div>
              <p className="text-sm text-gray-600 mb-1">상장일</p>
              <p className="text-lg font-semibold text-gray-900">
                {formatDate(stock.listing_date)}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Price Information */}
      {price ? (
        <div className="bg-white rounded-lg shadow-lg p-8 mb-6">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-bold text-gray-900">실시간 시세</h2>
            <p className="text-sm text-gray-500">
              자동 갱신: 30초마다
            </p>
          </div>

          {/* Current Price */}
          <div className="mb-8">
            <div className="text-5xl font-bold text-gray-900 mb-2">
              {formatPrice(price.close_price)}원
            </div>
            <div className={`text-2xl font-semibold ${getPriceChangeColor(price.change_rate)}`}>
              {formatChangeRate(price.change_rate)}
            </div>
          </div>

          {/* OHLCV Information */}
          <div className="grid grid-cols-2 md:grid-cols-5 gap-6">
            <div>
              <p className="text-sm text-gray-600 mb-2">시가</p>
              <p className="text-xl font-semibold text-gray-900">
                {formatPrice(price.open_price)}
              </p>
            </div>
            <div>
              <p className="text-sm text-gray-600 mb-2">고가</p>
              <p className="text-xl font-semibold text-red-600">
                {formatPrice(price.high_price)}
              </p>
            </div>
            <div>
              <p className="text-sm text-gray-600 mb-2">저가</p>
              <p className="text-xl font-semibold text-blue-600">
                {formatPrice(price.low_price)}
              </p>
            </div>
            <div>
              <p className="text-sm text-gray-600 mb-2">종가</p>
              <p className="text-xl font-semibold text-gray-900">
                {formatPrice(price.close_price)}
              </p>
            </div>
            <div>
              <p className="text-sm text-gray-600 mb-2">거래량</p>
              <p className="text-xl font-semibold text-gray-900">
                {formatPrice(price.volume)}
              </p>
            </div>
          </div>

          {/* Price Date */}
          <div className="mt-6 pt-6 border-t border-gray-200">
            <p className="text-sm text-gray-500">
              기준일: {formatDate(price.date)}
            </p>
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-lg shadow-lg p-8 mb-6">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">실시간 시세</h2>
          <p className="text-gray-500">가격 정보를 불러올 수 없습니다.</p>
        </div>
      )}
    </div>
  );
}
