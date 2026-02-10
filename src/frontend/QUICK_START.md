# Quick Start Guide

## 3 Simple Steps to Run the Frontend

### Step 1: Install Dependencies
```bash
cd /c/Users/student/Desktop/vibecoding/aistock/src/frontend
npm install
```

### Step 2: Start Backend (in separate terminal)
```bash
cd /c/Users/student/Desktop/vibecoding/aistock/src/backend
.venv\Scripts\activate
uvicorn app.main:app --reload
```

### Step 3: Start Frontend
```bash
cd /c/Users/student/Desktop/vibecoding/aistock/src/frontend
npm run dev
```

## Access the Application

- Frontend: http://localhost:3000
- Backend API: http://localhost:8000
- API Docs: http://localhost:8000/docs

## What to Test

1. **Homepage** - Click "종목 정보 보기"
2. **Stock List** - Try search, filters, click a stock
3. **Stock Detail** - View prices, wait 30s for auto-refresh

## Troubleshooting

### Cannot find module 'next'
```bash
npm install
```

### Port already in use
```bash
npx kill-port 3000
npm run dev
```

### Backend not responding
- Check if backend is running on port 8000
- Visit http://localhost:8000/health

## File Count
- **17 files** created (excluding node_modules and package-lock.json)
- **~1,500+ lines** of TypeScript/TSX code
- **100% TypeScript** (no JavaScript files)

## Next Documentation to Read

1. `SETUP.md` - Detailed setup instructions
2. `README.md` - Project documentation
3. `FRONTEND_IMPLEMENTATION_REPORT.md` - Complete implementation details
