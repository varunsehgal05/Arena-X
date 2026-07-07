# Arena X - Complete API Reference & Setup Guide

## 📋 Table of Contents
1. [Required Environment Variables](#required-environment-variables)
2. [Free APIs & Services](#free-apis--services)
3. [Complete API Endpoints](#complete-api-endpoints)
4. [Test Cases](#test-cases)
5. [Setup Instructions](#setup-instructions)
6. [Error Codes & Responses](#error-codes--responses)

---

## Required Environment Variables

### Backend (.env)
```env
# Server
PORT=5000
NODE_ENV=development

# Database
MONGO_URI=mongodb://localhost:27017/arena-x
DATABASE_URL=postgresql://user:password@localhost:5432/arena_x

# JWT & Security
JWT_SECRET=your-super-secret-jwt-key-change-in-production
ENCRYPTION_KEY=arenax_encryption_key_32_bytes_long_change_me!

# Email Service (Resend - FREE TIER)
RESEND_API_KEY=re_xxxxxxxxxxxxxxxxxxxx
EMAIL_FROM=noreply@arenax.gg

# SMS Service (Twilio - FREE TRIAL $15.50 credit)
TWILIO_ACCOUNT_SID=ACxxxxxxxxxxxxxxxxxxxxxxxxxx
TWILIO_AUTH_TOKEN=your_twilio_auth_token
TWILIO_PHONE_NUMBER=+1234567890
TWILIO_WHATSAPP_NUMBER=+1234567890

# Real-time (Pusher - FREE TIER)
PUSHER_APP_ID=1234567
PUSHER_SECRET=your_pusher_secret_key
NEXT_PUBLIC_PUSHER_KEY=your_pusher_public_key

# Gaming API (Riot API - FREE, requires registration)
RIOT_API_KEY=RGAPI-xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx

# Frontend
CLIENT_URL=http://localhost:3000
```

### Frontend (.env.local)
```env
NEXT_PUBLIC_API_URL=http://localhost:5000/api
NEXT_PUBLIC_PUSHER_KEY=your_pusher_public_key
NEXT_PUBLIC_PUSHER_CLUSTER=mt1
```

---

## Free APIs & Services

### 1. **Resend** (Email) - FREE TIER
- **Cost**: Free tier (100 emails/day), then $20/10K emails
- **Setup**: https://resend.com
- **Features**: Transactional emails, templates, delivery tracking
- **Use Cases**: OTP emails, password reset, notifications

### 2. **Twilio** (SMS/WhatsApp) - FREE TRIAL
- **Cost**: $15.50 free trial credit (lasts ~2-3 months)
- **Setup**: https://twilio.com
- **Features**: SMS, WhatsApp messaging, voice
- **Use Cases**: OTP via SMS, notifications, WhatsApp alerts

### 3. **Pusher** (Real-time) - FREE TIER
- **Cost**: Free tier (100 concurrent connections)
- **Setup**: https://pusher.com
- **Features**: Real-time messaging, presence, channels
- **Use Cases**: Live notifications, real-time tournament updates

### 4. **Riot API** (League of Legends) - FREE
- **Cost**: Completely free, no credit card needed
- **Setup**: https://developer.riotgames.com
- **Features**: Player stats, match history, ranked data
- **Use Cases**: LoL tournament integration

### 5. **CSGO/Dota 2 APIs**
- **OpenDota API**: Free public API for Dota 2
- **CS:GO Community API**: Steam API (free, rate-limited)

### 6. **PostgreSQL** (Database) - FREE
- **Docker**: Use Docker Compose for local dev
- **Production**: Neon, Supabase free tier (500MB)

### 7. **Redis** (Caching) - FREE
- **Docker**: Local Redis in Docker
- **Production**: Upstash (free tier, 10,000 commands/day)

---

## Complete API Endpoints

### Authentication Routes (`/api/auth`)

#### 1. Register
```
POST /api/auth/register
Content-Type: application/json

{
  "name": "John Doe",
  "username": "johndoe",
  "email": "john@example.com",
  "phone": "+919876543210",
  "password": "SecurePass123!",
  "mobileCode": "123456"  // If phone verification required
}

Response: 201 Created
{
  "success": true,
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "507f1f77bcf86cd799439011",
    "name": "John Doe",
    "username": "johndoe",
    "tag": "JOHNDOE#1234",
    "role": "player"
  }
}
```

#### 2. Send OTP (Email)
```
POST /api/auth/register/send-otp
Content-Type: application/json

{
  "email": "john@example.com",
  "username": "johndoe"
}

Response: 200 OK
{
  "success": true,
  "message": "Verification code sent to your email."
}
```

#### 3. Send OTP (Mobile)
```
POST /api/auth/register/send-mobile-otp
Content-Type: application/json

{
  "phone": "+919876543210",
  "username": "johndoe",
  "channel": "sms"  // or "whatsapp"
}

Response: 200 OK
{
  "success": true,
  "message": "Verification code sent via SMS."
}
```

#### 4. Login
```
POST /api/auth/login
Content-Type: application/json

{
  "identifier": "johndoe",  // username, email, or phone
  "password": "SecurePass123!"
}

Response: 200 OK
{
  "success": true,
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": { ... }
}

Error Cases:
- 429: Too many login attempts (rate limited)
- 401: Invalid credentials
- 400: Missing fields
```

#### 5. Verify 2FA
```
POST /api/auth/verify-2fa
Content-Type: application/json
Authorization: Bearer {token}

{
  "code": "123456"
}

Response: 200 OK
{
  "success": true,
  "token": "new_token_with_2fa_verified"
}
```

#### 6. Get Current User
```
GET /api/auth/me
Authorization: Bearer {token}

Response: 200 OK
{
  "success": true,
  "data": {
    "id": "507f1f77bcf86cd799439011",
    "name": "John Doe",
    "email": "john@example.com",
    "role": "player",
    "level": 15,
    "rank": 500,
    "clan": { ... }
  }
}
```

#### 7. Forgot Password
```
POST /api/auth/forgot-password
Content-Type: application/json

{
  "email": "john@example.com"
}

Response: 200 OK
{
  "success": true,
  "message": "Password reset link sent to email"
}
```

#### 8. Reset Password
```
POST /api/auth/reset-password
Content-Type: application/json

{
  "token": "reset_token_from_email",
  "password": "NewSecurePass123!"
}

Response: 200 OK
{
  "success": true,
  "message": "Password updated successfully"
}
```

#### 9. Submit Ban Appeal
```
POST /api/auth/appeal
Content-Type: application/json

{
  "username": "johndoe",
  "password": "SecurePass123!",
  "reason": "I believe this ban was issued in error..."
}

Response: 201 Created
{
  "success": true,
  "message": "Your ban appeal has been submitted",
  "appeal": { ... }
}

Error Cases:
- 400: User not banned
- 400: Existing pending appeal
- 401: Invalid credentials
```

### User Routes (`/api/users`)

#### 1. Search Users
```
GET /api/users?q=@johndoe&limit=20
Authorization: Bearer {token}

Response: 200 OK
{
  "success": true,
  "data": [
    {
      "id": "507f1f77bcf86cd799439011",
      "name": "John Doe",
      "username": "johndoe",
      "tag": "JOHNDOE#1234",
      "avatar": "https://...",
      "level": 15,
      "rank": 500,
      "role": "player"
    }
  ]
}
```

#### 2. Get Own Profile
```
GET /api/users/me
Authorization: Bearer {token}

Response: 200 OK
{
  "success": true,
  "data": { ... full user object ... }
}
```

#### 3. Get Match History
```
GET /api/users/me/matches
Authorization: Bearer {token}

Response: 200 OK
{
  "success": true,
  "data": [
    {
      "type": "tournament",
      "id": "507f1f77bcf86cd799439011",
      "title": "Grand Finalists Cup",
      "game": "CODM",
      "result": "win",
      "playedAt": "2024-01-15T10:30:00Z"
    }
  ]
}
```

#### 4. Get User by ID
```
GET /api/users/:userId
Authorization: Bearer {token}

Response: 200 OK
{
  "success": true,
  "data": { ... user object ... }
}
```

#### 5. Apply as Content Creator
```
POST /api/users/creator/apply
Authorization: Bearer {token}
Content-Type: application/json

{
  "platformName": "YouTube",
  "channelLink": "https://youtube.com/c/johndoe",
  "subscribers": 150000,
  "description": "Competitive CoD Mobile commentator"
}

Response: 200 OK
{
  "success": true,
  "user": {
    "creatorStatus": "applied",
    "creatorPlatformInfo": { ... }
  }
}
```

### Tournament Routes (`/api/tournaments`)

#### 1. Get All Tournaments
```
GET /api/tournaments?status=active&game=CODM&limit=20
Response: 200 OK
{
  "success": true,
  "data": [ { tournament objects } ]
}
```

#### 2. Create Tournament
```
POST /api/tournaments
Authorization: Bearer {token}
Content-Type: application/json

{
  "title": "Grand Finalists Cup",
  "game": "CODM",
  "mode": "5v5 MP",
  "entryFee": 100,
  "prizePool": 10000,
  "maxTeams": 16,
  "startsAt": "2024-01-20T10:00:00Z",
  "map": "Raid",
  "rules": "No hacking, standard CODM rules apply",
  "region": "IN",
  "tags": ["competitive", "5v5"]
}

Response: 201 Created
{
  "success": true,
  "data": { tournament object }
}
```

#### 3. Join Tournament
```
POST /api/tournaments/:tournamentId/join
Authorization: Bearer {token}
Content-Type: application/json

{
  "teamId": "507f1f77bcf86cd799439011",
  "teamName": "Alpha Squad"
}

Response: 200 OK
{
  "success": true,
  "data": { updated tournament }
}
```

#### 4. Book Commentary
```
POST /api/tournaments/:tournamentId/book-commentary
Authorization: Bearer {token}
Content-Type: application/json

{
  "creatorId": "507f1f77bcf86cd799439011",
  "bookingFee": 500,
  "notes": "Please cover the finals"
}

Response: 201 Created
{
  "success": true,
  "data": {
    "id": "booking_123",
    "status": "pending",
    "bookingFee": 500
  }
}
```

#### 5. Accept Commentary Booking
```
POST /api/tournaments/commentary-bookings/:bookingId/accept
Authorization: Bearer {token}

Response: 200 OK
{
  "success": true,
  "data": {
    "status": "accepted"
  }
}
```

#### 6. Set Lobby Details
```
POST /api/tournaments/:tournamentId/lobby
Authorization: Bearer {token}
Content-Type: application/json

{
  "roomId": "ROOM_123456",
  "roomPassword": "password123"
}

Response: 200 OK
{
  "success": true,
  "data": { updated tournament with encrypted room details }
}
```

### Notification Routes (`/api/notifications`)

#### 1. Get Notifications
```
GET /api/notifications
Authorization: Bearer {token}

Response: 200 OK
{
  "success": true,
  "count": 25,
  "unreadCount": 3,
  "data": [ { notification objects } ]
}
```

#### 2. Mark All as Read
```
PATCH /api/notifications/read-all
Authorization: Bearer {token}

Response: 200 OK
{
  "success": true,
  "message": "All notifications marked as read"
}
```

#### 3. Delete Notifications (Bulk)
```
DELETE /api/notifications/bulk
Authorization: Bearer {token}
Content-Type: application/json

{
  "ids": ["notif_1", "notif_2", "notif_3"]
}

Response: 200 OK
{
  "success": true,
  "deletedCount": 3
}
```

### Admin Routes (`/api/admin`)

#### 1. Get System Stats
```
GET /api/admin/stats
Authorization: Bearer {admin_token}

Response: 200 OK
{
  "success": true,
  "data": {
    "totalUsers": 5000,
    "totalTournaments": 150,
    "totalRevenue": 50000
  }
}
```

#### 2. Get Reports
```
GET /api/admin/reports
Authorization: Bearer {admin_token}

Response: 200 OK
{
  "success": true,
  "data": [ { report objects } ]
}
```

#### 3. Ban User
```
POST /api/admin/users/:userId/ban
Authorization: Bearer {admin_token}
Content-Type: application/json

{
  "reason": "Cheating detection",
  "duration": "permanent"
}

Response: 200 OK
{
  "success": true,
  "message": "User banned"
}
```

#### 4. Approve Creator Application
```
POST /api/admin/creators/:userId/approve
Authorization: Bearer {admin_token}

Response: 200 OK
{
  "success": true,
  "data": {
    "creatorStatus": "approved",
    "isCreator": true,
    "role": "creator"
  }
}
```

---

## Test Cases

### Authentication Tests

#### TC_001: Valid Registration
```javascript
POST /api/auth/register
{
  "name": "Test User",
  "username": "testuser_001",
  "email": "testuser@test.arenax.gg",
  "phone": "+919876543210",
  "password": "TestPass123!"
}
Expected: 201 Created with token
```

#### TC_002: Duplicate Email Registration
```javascript
POST /api/auth/register (same email as TC_001)
Expected: 400 Bad Request - "User already exists"
```

#### TC_003: Weak Password
```javascript
POST /api/auth/register
{
  "password": "123"
}
Expected: 400 Bad Request - "Password too weak"
```

#### TC_004: Invalid Email Format
```javascript
POST /api/auth/register
{
  "email": "invalid-email"
}
Expected: 400 Bad Request - "Invalid email"
```

#### TC_005: Rate Limited Registration
```javascript
// Make 10 registration requests from same IP in 1 minute
Expected: 429 Too Many Requests after limit exceeded
```

#### TC_006: Valid Login
```javascript
POST /api/auth/login
{
  "identifier": "testuser_001",
  "password": "TestPass123!"
}
Expected: 200 OK with token
```

#### TC_007: Invalid Password
```javascript
POST /api/auth/login
{
  "identifier": "testuser_001",
  "password": "WrongPassword"
}
Expected: 401 Unauthorized
```

#### TC_008: 2FA Verification
```javascript
1. Enable 2FA on account
2. Login - get temporary token
3. POST /api/auth/verify-2fa with OTP code
Expected: 200 OK with final token
```

#### TC_009: OTP Expiration
```javascript
1. Request OTP
2. Wait 11 minutes
3. Try to use expired OTP
Expected: 400 Bad Request - "Invalid or expired code"
```

#### TC_010: Ban Appeal Submission
```javascript
POST /api/auth/appeal
{
  "username": "banneduser",
  "password": "correct_password",
  "reason": "Appeal reason"
}
Expected: 201 Created with appeal submitted
```

### User Tests

#### TC_011: Search with @mention
```javascript
GET /api/users?q=@johndoe
Expected: 200 OK with matching users
```

#### TC_012: Get Own Profile
```javascript
GET /api/users/me
Authorization: Bearer valid_token
Expected: 200 OK with complete profile
```

#### TC_013: Match History Pagination
```javascript
GET /api/users/me/matches?limit=10&offset=0
Expected: 200 OK with paginated matches
```

#### TC_014: Apply as Creator - Valid
```javascript
POST /api/users/creator/apply
{
  "platformName": "YouTube",
  "channelLink": "https://youtube.com/...",
  "subscribers": 100000,
  "description": "Gaming content creator"
}
Expected: 200 OK with creatorStatus: "applied"
```

#### TC_015: Apply as Creator - Duplicate
```javascript
POST /api/users/creator/apply (same user, second time)
Expected: 400 Bad Request - "Already applied"
```

### Tournament Tests

#### TC_016: Create Tournament - Valid
```javascript
POST /api/tournaments
{
  "title": "Test Cup",
  "game": "CODM",
  "mode": "5v5 MP",
  "entryFee": 100,
  "prizePool": 2000,
  "maxTeams": 16,
  "startsAt": "2024-01-20T10:00:00Z",
  "region": "IN"
}
Expected: 201 Created
```

#### TC_017: Join Tournament - Closed
```javascript
// Tournament already full
POST /api/tournaments/:id/join
Expected: 400 Bad Request - "Tournament is full"
```

#### TC_018: Join Tournament - Duplicate
```javascript
// User already joined
POST /api/tournaments/:id/join
Expected: 400 Bad Request - "Already joined"
```

#### TC_019: Book Commentary
```javascript
POST /api/tournaments/:id/book-commentary
{
  "creatorId": "creator_123",
  "bookingFee": 500,
  "notes": "Please cover finals"
}
Expected: 201 Created with status: "pending"
```

#### TC_020: Accept Commentary Booking
```javascript
POST /api/tournaments/commentary-bookings/:bookingId/accept
Authorization: Bearer creator_token
Expected: 200 OK with status: "accepted"
```

### Notification Tests

#### TC_021: Get All Notifications
```javascript
GET /api/notifications
Expected: 200 OK with array of notifications and unreadCount
```

#### TC_022: Mark All as Read
```javascript
PATCH /api/notifications/read-all
Expected: 200 OK with success message
```

#### TC_023: Bulk Delete Notifications
```javascript
DELETE /api/notifications/bulk
{
  "ids": ["notif_1", "notif_2"]
}
Expected: 200 OK with deletedCount: 2
```

### Admin Tests

#### TC_024: Get Admin Stats
```javascript
GET /api/admin/stats
Authorization: Bearer admin_token
Expected: 200 OK with stats object
```

#### TC_025: Ban User
```javascript
POST /api/admin/users/:userId/ban
{
  "reason": "Cheating",
  "duration": "permanent"
}
Expected: 200 OK - user banned
```

#### TC_026: Verify Creator
```javascript
POST /api/admin/creators/:userId/approve
Expected: 200 OK with role: "creator"
```

---

## Setup Instructions

### Step 1: Clone & Install Dependencies

```bash
# Clone repository
git clone https://github.com/varunsehgal05/Arena-X.git
cd Arena-X

# Install backend dependencies
cd backend
npm install

# Install frontend dependencies
cd ../frontend
npm install
```

### Step 2: Setup Environment Variables

**Backend (`backend/.env`)**:
```bash
cp backend/.env.example backend/.env
# Edit and fill in API keys from services below
```

**Frontend (`frontend/.env.local`)**:
```bash
cp frontend/.env.example frontend/.env.local
# Update with your API endpoints
```

### Step 3: Setup Free Services

#### Resend (Email)
1. Go to https://resend.com
2. Sign up for free account
3. Copy API key and add to `RESEND_API_KEY`

#### Twilio (SMS)
1. Go to https://twilio.com
2. Sign up (get $15.50 free credit)
3. Verify phone number
4. Copy Account SID, Auth Token, and phone numbers

#### Pusher (Real-time)
1. Go to https://pusher.com
2. Create free account
3. Create an app and copy keys

#### Riot API (League)
1. Go to https://developer.riotgames.com
2. Register account (no credit card needed)
3. Generate API key

### Step 4: Setup Databases

#### MongoDB (Local)
```bash
# Using Docker
docker run -d -p 27017:27017 --name mongodb mongo:latest

# Or install locally
brew install mongodb-community
```

#### PostgreSQL (Local)
```bash
# Using Docker
docker run -d -p 5432:5432 -e POSTGRES_PASSWORD=password postgres:latest

# Or install locally
brew install postgresql
```

#### Redis (Local)
```bash
# Using Docker
docker run -d -p 6379:6379 redis:latest

# Or install locally
brew install redis
```

### Step 5: Start Development Servers

```bash
# Terminal 1: Backend
cd backend
npm start
# Server runs on http://localhost:5000

# Terminal 2: Frontend
cd frontend
npm run dev
# App runs on http://localhost:3000
```

### Step 6: Run Tests

```bash
cd backend
npm test
# or specific test file
npm test -- tests/creator-booking.test.js
```

---

## Error Codes & Responses

### Authentication Errors

| Code | Message | Cause | Solution |
|------|---------|-------|----------|
| 400 | Provide email and username | Missing fields | Include all required fields |
| 400 | User already exists | Duplicate email/username | Use unique email/username |
| 400 | Invalid email format | Email validation failed | Use valid email |
| 400 | Weak password | Password < 8 chars | Use stronger password (min 8 chars) |
| 401 | Invalid credentials | Wrong password | Check username and password |
| 404 | User not found | No user with email | Register first |
| 429 | Too many requests | Rate limit exceeded | Wait 15 minutes |

### Validation Errors

| Code | Message | Cause | Solution |
|------|---------|-------|----------|
| 400 | Invalid or expired code | OTP expired/wrong | Request new OTP |
| 400 | User not banned | Appeal on non-banned account | Only banned users can appeal |
| 400 | Already applied | Duplicate creator application | Wait for approval/rejection |

### Authorization Errors

| Code | Message | Cause | Solution |
|------|---------|-------|----------|
| 401 | Unauthorized | Missing/invalid token | Provide valid JWT token |
| 403 | Forbidden | Insufficient permissions | User doesn't have access |
| 403 | Only hosts can... | Non-host performing action | Host/admin action required |

### Server Errors

| Code | Message | Cause | Solution |
|------|---------|-------|----------|
| 500 | Server Error | Unexpected error | Check server logs |
| 503 | Service Unavailable | Database down | Check database connection |

---

## Next Steps

1. **Setup all environment variables** following Section 2
2. **Run test suite** to verify setup: `npm test`
3. **Review all API endpoints** in Section 3
4. **Implement error handling** using codes in Section 5
5. **Deploy to production** (Vercel for frontend, Railway/Render for backend)

For questions, check logs with: `tail -f backend/logs/error.log`
