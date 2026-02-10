# AI Stock Frontend

Next.js 14 기반 주식 자동매매 시스템 프론트엔드

## 기술 스택

- **Framework**: Next.js 14 (App Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **Runtime**: Node.js

## 설치 및 실행

### 1. 의존성 설치

```bash
npm install
```

### 2. 개발 서버 실행

```bash
npm run dev
```

서버가 http://localhost:3000 에서 실행됩니다.

### 3. 프로덕션 빌드

```bash
npm run build
npm start
```

## 프로젝트 구조

```
src/frontend/
├── app/                      # Next.js App Router 페이지
│   ├── layout.tsx           # 공통 레이아웃 (네비게이션, 푸터)
│   ├── page.tsx             # 홈페이지
│   ├── globals.css          # 글로벌 스타일
│   └── stocks/              # 종목 정보 페이지
│       ├── page.tsx         # 종목 목록
│       └── [symbol]/        # 동적 라우트
│           └── page.tsx     # 종목 상세
├── components/               # 재사용 가능한 컴포넌트
│   └── StockSearch.tsx      # 종목 검색 컴포넌트
├── lib/                      # 유틸리티 및 API
│   ├── api.ts               # 공통 API 함수
│   └── stockApi.ts          # 종목 API 함수
├── next.config.js           # Next.js 설정 (API 프록시)
├── tailwind.config.ts       # Tailwind CSS 설정
└── tsconfig.json            # TypeScript 설정
```

## 주요 기능

### 1. 홈페이지 (`/`)
- 기능 소개 카드 (종목 정보, 뉴스 분석, 추천 종목)
- 빠른 시작 버튼

### 2. 종목 목록 (`/stocks`)
- 실시간 종목 검색 (자동완성, 300ms 디바운싱)
- 시장별 필터링 (전체, KOSPI, KOSDAQ, KONEX)
- 종목 카드 그리드 레이아웃
- 실시간 가격 및 등락률 표시

### 3. 종목 상세 (`/stocks/[symbol]`)
- 종목 기본 정보 (이름, 심볼, 시장, 섹터, 산업)
- 실시간 OHLCV 데이터
- 30초마다 자동 갱신
- 등락률 색상 코딩 (상승: 빨강, 하락: 파랑)

## API 프록시

프론트엔드의 `/api/*` 요청은 자동으로 백엔드 서버 (http://localhost:8000)로 프록시됩니다.

설정 위치: `next.config.js`

```javascript
async rewrites() {
  return [
    {
      source: '/api/:path*',
      destination: 'http://localhost:8000/api/:path*',
    },
  ];
}
```

## 스타일링 가이드

### 색상 코딩
- **빨강색**: 상승 (양수 등락률)
- **파랑색**: 하락 (음수 등락률)
- **회색**: 변동 없음 (0% 등락률)

### 반응형 디자인
- 모바일 우선 접근
- Tailwind CSS의 반응형 클래스 사용 (`sm:`, `md:`, `lg:`, `xl:`)

## 개발 노트

### TypeScript 사용
- 모든 파일은 TypeScript로 작성 (`.ts` / `.tsx`)
- API 응답에 대한 타입 정의 (`lib/stockApi.ts`)
- 적절한 React TypeScript 패턴 사용

### 클라이언트 컴포넌트
- 인터랙티브한 컴포넌트는 `'use client'` 지시어 사용
- 서버 컴포넌트를 기본으로 사용 (가능한 경우)

### 에러 처리
- 로딩 상태 표시 (스피너)
- 에러 상태 표시 (에러 메시지)
- API 에러 처리 (`ApiError` 클래스)

## 다음 기능 (준비 중)

- 뉴스 분석 기능
- AI 기반 종목 추천
- 포트폴리오 관리
- 백테스팅 도구
- 실시간 차트
