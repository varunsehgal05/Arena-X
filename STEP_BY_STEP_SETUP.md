# Arena X - Step-by-Step Setup Guide

## Phase 1: Initial Setup (30 minutes)

### Step 1.1: Clone & Install
```bash
# Clone
git clone https://github.com/varunsehgal05/Arena-X.git
cd Arena-X

# Backend setup
cd backend
npm install
cd ..

# Frontend setup
cd frontend
npm install
cd ..
```

### Step 1.2: Create Environment Files
```bash
# Backend
cd backend
touch .env
cat > .env << 'EOF'
PORT=5000
NODE_ENV=development
MONGO_URI=mongodb://localhost:27017/arena-x
DATABASE_URL=postgresql://postgres:password@localhost:5432/arena_x
JWT_SECRET=dev-secret-key-change-in-production
ENCRYPTION_KEY=arenax_encryption_key_32_bytes_long_change_me!
CLIENT_URL=http://localhost:3000
MOCK_DB=false
EOF
cd ..

# Frontend
cd frontend
touch .env.local
cat > .env.local << 'EOF'
NEXT_PUBLIC_API_URL=http://localhost:5000/api
EOF
cd ..
```

---

## Phase 2: Free Services Setup (45 minutes)

### Service 1: Resend (Email)

**Steps:**
1. Go to https://resend.com/signup
2. Sign up with email
3. Verify email
4. Go to API Keys section
5. Copy the API key

**Add to .env:**
```bash
RESEND_API_KEY=re_xxxxxxxxxxxxxxxxxxxxx
EMAIL_FROM=noreply@arenax.gg
```

**Test:**
```bash
curl -X POST "https://api.resend.com/emails" \
  -H "Authorization: Bearer re_xxxxx" \
  -H "Content-Type: application/json" \
  -d '{
    "from": "noreply@arenax.gg",
    "to": "your-email@test.com",
    "subject": "Test",
    "html": "<h1>Test Email</h1>"
  }'
```

---

### Service 2: Twilio (SMS/WhatsApp)

**Steps:**
1. Go to https://twilio.com/try-twilio
2. Sign up (get $15.50 free credit)
3. Verify phone number (for testing)
4. Go to Console → Account SID & Auth Token
5. Buy a phone number (free for testing)

**Add to .env:**
```bash
TWILIO_ACCOUNT_SID=ACxxxxxxxxxxxxxxxxxxxxxxxxxx
TWILIO_AUTH_TOKEN=your_auth_token_here
TWILIO_PHONE_NUMBER=+1234567890
TWILIO_WHATSAPP_NUMBER=+1234567890
```

**Test:**
```javascript
// In backend/utils/twilio.js
const twilio = require('twilio');
const client = twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN);

client.messages.create({
  body: 'Test message from Arena X',
  from: process.env.TWILIO_PHONE_NUMBER,
  to: '+919876543210'  // Your verified number
});
```

---

### Service 3: Pusher (Real-time)

**Steps:**
1. Go to https://pusher.com/signup
2. Create free account
3. Create an app (select "Choose protocol" → Channels)
4. Get Keys from "Keys" section

**Add to .env:**
```bash
PUSHER_APP_ID=1234567
PUSHER_SECRET=your_pusher_secret_key
NEXT_PUBLIC_PUSHER_KEY=your_pusher_public_key
NEXT_PUBLIC_PUSHER_CLUSTER=mt1
```

---

### Service 4: Riot API (League of Legends)

**Steps:**
1. Go to https://developer.riotgames.com
2. Sign up (no credit card needed!)
3. Accept terms
4. Create an API key
5. Copy API key

**Add to .env:**
```bash
RIOT_API_KEY=RGAPI-xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx
```

---

## Phase 3: Database Setup (30 minutes)

### Option A: Using Docker (Recommended)

```bash
# Install Docker from https://docker.com

# Create docker-compose.yml in project root
cat > docker-compose.yml << 'EOF'
version: '3.8'

services:
  mongodb:
    image: mongo:latest
    ports:
      - "27017:27017"
    volumes:
      - mongodb_data:/data/db
    environment:
      MONGO_INITDB_ROOT_USERNAME: admin
      MONGO_INITDB_ROOT_PASSWORD: password

  postgres:
    image: postgres:15
    ports:
      - "5432:5432"
    environment:
      POSTGRES_USER: postgres
      POSTGRES_PASSWORD: password
      POSTGRES_DB: arena_x
    volumes:
      - postgres_data:/var/lib/postgresql/data

  redis:
    image: redis:latest
    ports:
      - "6379:6379"

volumes:
  mongodb_data:
  postgres_data:
EOF

# Start all services
docker-compose up -d

# Verify
docker-compose ps
```

### Option B: Local Installation

**macOS:**
```bash
# MongoDB
brew tap mongodb/brew
brew install mongodb-community
brew services start mongodb-community

# PostgreSQL
brew install postgresql
brew services start postgresql
createdb arena_x

# Redis
brew install redis
brew services start redis
```

**Linux (Ubuntu):**
```bash
# MongoDB
wget -qO - https://www.mongodb.org/static/pgp/server-5.0.asc | sudo apt-key add -
sudo apt-get install -y mongodb-org
sudo systemctl start mongod

# PostgreSQL
sudo apt-get install -y postgresql postgresql-contrib
sudo systemctl start postgresql

# Redis
sudo apt-get install -y redis-server
sudo systemctl start redis-server
```

**Windows:**
- MongoDB: Download from https://www.mongodb.com/try/download/community
- PostgreSQL: Download from https://www.postgresql.org/download/windows/
- Redis: Use WSL or Docker

---

## Phase 4: Database Schema (15 minutes)

### MongoDB Collections Setup

The backend auto-creates MongoDB collections on first run. Just start the server:

```bash
cd backend
npm start
```

Check in MongoDB shell:
```bash
mongosh
use arena-x
db.getCollectionNames()
```

### PostgreSQL Schema Setup

```bash
# Connect to PostgreSQL
psql -U postgres -d arena_x

# Run migration (if exists)
# \i backend/migrations/init.sql

# Or create tables manually:
CREATE TABLE users (
  id UUID PRIMARY KEY,
  username VARCHAR(50) UNIQUE NOT NULL,
  email VARCHAR(100) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role VARCHAR(20) DEFAULT 'player',
  created_at TIMESTAMP DEFAULT NOW()
);

-- Add other tables similarly
```

---

## Phase 5: Running the Application

### Terminal 1: Start Backend
```bash
cd backend
npm start

# Expected output:
# ✅ MongoDB connected
# 🚀 ARENA X API running on http://localhost:5000
```

### Terminal 2: Start Frontend
```bash
cd frontend
npm run dev

# Expected output:
# - Local:        http://localhost:3000
# - Environments: .env.local
```

### Terminal 3: Run Tests (Optional)
```bash
cd backend
npm test

# Expected output:
# ✅ TC_001 Setup test users
# ✅ TC_002 Apply as Content Creator
# ... all tests pass ...
```

---

## Phase 6: API Testing

### Quick Test with cURL

```bash
# 1. Register
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Test User",
    "username": "testuser",
    "email": "test@example.com",
    "phone": "+919876543210",
    "password": "TestPass123!"
  }'

# 2. Login
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "identifier": "testuser",
    "password": "TestPass123!"
  }'

# 3. Get Profile (replace TOKEN with response token)
curl -X GET http://localhost:5000/api/auth/me \
  -H "Authorization: Bearer TOKEN"
```

### Using Postman

1. Download from https://postman.com/downloads
2. Import collection from `backend/postman_collection.json`
3. Set base URL to `http://localhost:5000/api`
4. Test endpoints with pre-configured requests

### Using REST Client (VS Code)

Create `test.http` in backend folder:
```http
### Get health
GET http://localhost:5000/api/health

### Register
POST http://localhost:5000/api/auth/register
Content-Type: application/json

{
  "name": "Test User",
  "username": "testuser_{{$timestamp}}",
  "email": "test_{{$timestamp}}@example.com",
  "phone": "+919876543210",
  "password": "TestPass123!"
}

### Login
@token = YOUR_TOKEN_HERE

POST http://localhost:5000/api/auth/login
Content-Type: application/json

{
  "identifier": "testuser",
  "password": "TestPass123!"
}

### Get Me
GET http://localhost:5000/api/auth/me
Authorization: Bearer {{token}}
```

---

## Phase 7: Troubleshooting

### MongoDB Connection Failed
```bash
# Check if running
mongosh

# If not running:
brew services start mongodb-community  # macOS
sudo systemctl start mongod             # Linux

# Check logs
tail -f /var/log/mongodb/mongod.log
```

### PostgreSQL Connection Failed
```bash
# Check if running
psql -U postgres -d arena_x -c "SELECT 1"

# If not running:
brew services start postgresql       # macOS
sudo systemctl start postgresql       # Linux

# Check logs
tail -f /var/log/postgresql.log
```

### Email Not Sending
1. Check `RESEND_API_KEY` is set correctly
2. Check email is from verified domain
3. Check API response in backend logs
4. Test directly: https://resend.com/docs/testing

### SMS Not Sending
1. Verify phone number is in Twilio trial account
2. Check `TWILIO_ACCOUNT_SID` and `TWILIO_AUTH_TOKEN`
3. Check recipient phone number format
4. Use trial number as recipient for testing

### Redis Connection Issue
```bash
# Check if running
redis-cli ping

# If not running:
brew services start redis  # macOS
sudo systemctl start redis-server  # Linux
```

### Port Already in Use
```bash
# Find process using port 5000
lsof -i :5000

# Kill process
kill -9 <PID>

# Or use different port
PORT=5001 npm start
```

---

## Phase 8: Environment Checklist

- [ ] Resend API key added
- [ ] Twilio credentials added
- [ ] Pusher keys added
- [ ] Riot API key added
- [ ] MongoDB running on 27017
- [ ] PostgreSQL running on 5432
- [ ] Redis running on 6379
- [ ] Backend starts on http://localhost:5000
- [ ] Frontend starts on http://localhost:3000
- [ ] Test suite passes: `npm test`

---

## Production Deployment

### Backend Deployment (Railway/Render)

1. Push code to GitHub
2. Connect GitHub repo to Railway
3. Add environment variables in dashboard
4. Deploy!

### Frontend Deployment (Vercel)

1. Push code to GitHub
2. Go to https://vercel.com/new
3. Import GitHub repo
4. Add environment variables
5. Deploy!

---

## Quick Commands Reference

```bash
# Start everything with Docker
docker-compose up -d

# Start backend
npm start --prefix backend

# Start frontend
npm run dev --prefix frontend

# Run all tests
npm test --prefix backend

# Stop all services
docker-compose down

# View logs
docker-compose logs -f mongodb
docker-compose logs -f postgres
```

---

Congratulations! Your Arena X setup is complete! 🎉

Next: Read `COMPLETE_API_REFERENCE.md` for all API endpoints.
