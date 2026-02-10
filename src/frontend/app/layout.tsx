import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: "AI Stock - 주식 자동매매 시스템",
  description: "AI 기반 주식 분석 및 자동매매 플랫폼",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko">
      <body>
        <div className="min-h-screen flex flex-col">
          {/* Navigation Bar */}
          <nav className="bg-blue-600 text-white shadow-lg">
            <div className="container mx-auto px-4">
              <div className="flex items-center justify-between h-16">
                <Link href="/" className="text-xl font-bold">
                  AI Stock
                </Link>
                <div className="flex space-x-6">
                  <Link
                    href="/"
                    className="hover:bg-blue-700 px-3 py-2 rounded transition-colors"
                  >
                    홈
                  </Link>
                  <Link
                    href="/stocks"
                    className="hover:bg-blue-700 px-3 py-2 rounded transition-colors"
                  >
                    종목 정보
                  </Link>
                  <Link
                    href="/news"
                    className="hover:bg-blue-700 px-3 py-2 rounded transition-colors"
                  >
                    뉴스 분석
                  </Link>
                  <Link
                    href="/recommendations"
                    className="hover:bg-blue-700 px-3 py-2 rounded transition-colors"
                  >
                    추천 종목
                  </Link>
                  <Link
                    href="/portfolio"
                    className="hover:bg-blue-700 px-3 py-2 rounded transition-colors"
                  >
                    포트폴리오
                  </Link>
                </div>
              </div>
            </div>
          </nav>

          {/* Main Content */}
          <main className="flex-1 bg-gray-50">
            {children}
          </main>

          {/* Footer */}
          <footer className="bg-gray-800 text-white py-6">
            <div className="container mx-auto px-4 text-center">
              <p className="text-sm">© 2026 AI Stock. All rights reserved.</p>
            </div>
          </footer>
        </div>
      </body>
    </html>
  );
}
