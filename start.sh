#!/bin/bash
# ============================================================
# ARENA X — Start Script
# Run both backend and frontend servers
# ============================================================

echo "🎮 ARENA X — Starting Platform..."
echo ""

# Navigate to project root
cd "$(dirname "$0")"

# Check for .env
if [ ! -f ".env" ]; then
  echo "❌ .env file not found! Creating default..."
  cat > .env << 'EOF'
PORT=5000
MONGO_URI=mongodb+srv://arenax_user:Varun2Sehgal05@arena-x.zne7hfh.mongodb.net/arenax?retryWrites=true&w=majority&appName=Arena-X
JWT_SECRET=arenax_super_secret_jwt_key_change_in_production
JWT_EXPIRE=7d
NODE_ENV=development
CLIENT_URL=http://localhost:3000
RIOT_API_KEY=RGAPI-9a6cf749-5ec3-4d52-85c3-0a7d1537422b
MOCK_DB=true
EOF
  echo "✅ .env created"
fi

# Install backend dependencies
echo "📦 Installing backend dependencies..."
cd backend
if [ ! -d "node_modules" ]; then
  npm install
fi
cd ..

# Install frontend dependencies  
echo "📦 Installing frontend dependencies..."
cd frontend
if [ ! -d "node_modules" ]; then
  npm install
fi
cd ..

# Start backend in background
echo ""
echo "🚀 Starting Backend (port 5000)..."
cd backend
DOTENV_CONFIG_PATH=../.env node -r dotenv/config server.js &
BACKEND_PID=$!
cd ..

# Wait for backend to start
sleep 3
echo "✅ Backend started (PID: $BACKEND_PID)"

# Start frontend
echo "🌐 Starting Frontend (port 3000)..."
cd frontend
npm run dev &
FRONTEND_PID=$!
cd ..

# Wait for frontend
sleep 5
echo ""
echo "============================================"
echo "  🎮 ARENA X is running!"
echo "  Frontend: http://localhost:3000"
echo "  Backend:  http://localhost:5000/api/health"
echo "============================================"
echo ""

# Open in Chrome
if command -v google-chrome &> /dev/null; then
  google-chrome http://localhost:3000 &
elif command -v chromium-browser &> /dev/null; then
  chromium-browser http://localhost:3000 &
fi

# Wait for processes
wait
