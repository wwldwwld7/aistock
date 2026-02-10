# Frontend Setup Guide

## Quick Start

Follow these steps to get the frontend running:

### 1. Install Dependencies

```bash
cd /c/Users/student/Desktop/vibecoding/aistock/src/frontend
npm install
```

This will install:
- Next.js 14.2.18
- React 18.3.1
- TypeScript 5
- Tailwind CSS 3.4.17
- And all related dependencies

### 2. Start Development Server

```bash
npm run dev
```

The server will start at: http://localhost:3000

### 3. Verify Backend is Running

Make sure the backend server is running on http://localhost:8000

```bash
# In a separate terminal
cd /c/Users/student/Desktop/vibecoding/aistock/src/backend
# Activate virtual environment and run uvicorn
.venv\Scripts\activate
uvicorn app.main:app --reload
```

## Testing the Frontend

### 1. Homepage (http://localhost:3000)
- Should see "AI Stock" title
- Three feature cards:
  - Stock Information (clickable)
  - News Analysis (disabled/placeholder)
  - Stock Recommendations (disabled/placeholder)
- "종목 정보 보기" button

### 2. Stock List Page (http://localhost:3000/stocks)
- Search bar at the top
- Market filter buttons (전체, KOSPI, KOSDAQ, KONEX)
- Grid of stock cards showing:
  - Stock name and symbol
  - Market badge
  - Current price (if available)
  - Change rate with color coding

### 3. Stock Search
- Type in the search bar
- Wait 300ms (debouncing)
- Dropdown appears with results
- Click a result to navigate to detail page

### 4. Stock Detail Page (http://localhost:3000/stocks/[SYMBOL])
- Stock basic information
- Real-time OHLCV data:
  - Open price
  - High price (red)
  - Low price (blue)
  - Close price
  - Volume
- Auto-refresh every 30 seconds
- "목록으로 돌아가기" button

## Troubleshooting

### Port 3000 is already in use
```bash
# Kill the process using port 3000
npx kill-port 3000
# Or use a different port
npm run dev -- -p 3001
```

### Cannot connect to backend
- Verify backend is running on http://localhost:8000
- Check backend health: http://localhost:8000/health
- Check API docs: http://localhost:8000/docs

### TypeScript errors
```bash
# Clear Next.js cache
rm -rf .next
npm run dev
```

### Module not found errors
```bash
# Reinstall dependencies
rm -rf node_modules package-lock.json
npm install
```

## File Structure

```
src/frontend/
├── app/                          # App Router pages
│   ├── layout.tsx               # Root layout (nav + footer)
│   ├── page.tsx                 # Homepage
│   ├── globals.css              # Global styles
│   └── stocks/
│       ├── page.tsx             # Stock list
│       └── [symbol]/
│           └── page.tsx         # Stock detail (dynamic route)
├── components/
│   └── StockSearch.tsx          # Search component (autocomplete)
├── lib/
│   ├── api.ts                   # API utilities (fetchApi, postApi, etc.)
│   └── stockApi.ts              # Stock-specific API functions
├── next.config.js               # Next.js config (API proxy setup)
├── tailwind.config.ts           # Tailwind CSS config
├── tsconfig.json                # TypeScript config
├── package.json                 # Dependencies
└── README.md                    # Documentation
```

## Key Features Implemented

### Phase 3: Frontend Foundation
- ✅ Next.js 14 with TypeScript and App Router
- ✅ Tailwind CSS styling
- ✅ API proxy configuration (`/api/*` → `http://localhost:8000/api/*`)
- ✅ Common API utilities with error handling
- ✅ Root layout with navigation and footer

### Phase 4: Stock Feature
- ✅ Stock API type definitions and functions
- ✅ Autocomplete search with 300ms debouncing
- ✅ Stock list page with market filtering
- ✅ Stock detail page with OHLCV data
- ✅ Auto-refresh every 30 seconds
- ✅ Color-coded price changes (red: up, blue: down)
- ✅ Responsive design (mobile-friendly)

## Next Steps

The frontend is ready for:
1. News analysis feature integration
2. Stock recommendation system
3. Portfolio management
4. Trading history
5. Backtesting tools

## Notes

- All components use TypeScript
- Styling is done exclusively with Tailwind CSS
- Interactive components use `'use client'` directive
- Server Components are used where possible for better performance
- API calls are proxied through Next.js to avoid CORS issues
