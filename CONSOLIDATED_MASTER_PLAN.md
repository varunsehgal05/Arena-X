# Arena X - Consolidated Master Plan & System Reference

This document serves as the single source of truth for the **Arena X** competitive esports platform. It consolidates all system specifications, database models, API endpoint structures, security controls, testing suites, setup guides, and project checklists.

---

## 1. Project Overview & Quick Start

**Arena X** is a competitive gaming platform for esports tournaments, scrimmages, recruitment, and content creator partnerships.

### Tech Stack
*   **Backend**: Node.js + Express (MongoDB for primary data, PostgreSQL/Docker fallback, Redis for caching/OTP/rate-limiting).
*   **Frontend**: Next.js (App Router) + React + Tailwind CSS + Lucide Icons + Motion/React.

### Quick Start (5 Minutes Local Setup)

1.  **Clone the Repository**
    ```bash
    git clone https://github.com/varunsehgal05/Arena-X.git
    cd Arena-X
    ```

2.  **Install Dependencies**
    ```bash
    cd backend && npm install && cd ..
    cd frontend && npm install && cd ..
    ```

3.  **Configure Environments**
    *   Create `backend/.env`:
        ```env
        PORT=5000
        NODE_ENV=development
        MONGO_URI=mongodb://localhost:27017/arena-x
        JWT_SECRET=your-super-secret-jwt-key
        MOCK_DB=true
        ```
    *   Create `frontend/.env.local`:
        ```env
        NEXT_PUBLIC_API_URL=http://localhost:5000/api
        ```

4.  **Start Services (Docker & Dev Servers)**
    ```bash
    docker-compose up -d
    
    # Terminal 1: Backend
    cd backend && npm start
    
    # Terminal 2: Frontend
    cd frontend && npm run dev
    ```
    Visit http://localhost:3000.

---

## 2. Database Models & Schema Specification

### User Schema (`models/User.js`)
*   **Primary Fields**: `name`, `username`, `email`, `phone`, `password` (hashed), `role` (`player`, `clan_leader`, `sub_admin`, `admin`), `avatar`, `verified`, `banned`, `banReason`, `walletBalance`.
*   **CODM Profile**: `rank`, `uid`, `ign`, `verified`.
*   **Conduct Records**: `conductRecord: { warnings: Number }`.

### Tournament Schema (`models/Tournament.js`)
*   **Primary Fields**: `title`, `description`, `game`, `mode`, `region`, `startsAt`, `entryFee`, `prizePool`, `maxTeams`, `status` (`open`, `live`, `completed`), `host` (Ref User), `subAdmins` (Ref Users), `teams` (Array of objects containing team name, paid status, and player IDs), `roomId`, `roomPassword`.

### Clan Schema (`models/Clan.js`)
*   **Primary Fields**: `name`, `tag`, `logo`, `leader` (Ref User), `members` (Ref Users), `maxMembers`, `stats: { wins, losses, points }`.

### Message Schema (`models/index.js`)
*   **Primary Fields**: `sender` (Ref User), `recipient` (Ref User), `clanId` (Ref Clan, optional), `channel` (`dm`, `clan`), `content`, `image`, `read` (Boolean), `isRequest` (Boolean), `isAccepted` (Boolean), `isIgnored` (Boolean).

### WalletTransaction Schema (`models/index.js`)
*   **Primary Fields**: `user` (Ref User), `type` (`credit`, `debit`), `amount`, `description`, `reference` (ID reference to Tournament or external deposit/withdrawal), `timestamp`.

### Notification Schema (`models/Notification.js`)
*   **Primary Fields**: `user` (Ref User), `type` (`tournament`, `clan`, `scrim`, `reward`, `follow`, `system`, `report`), `title`, `body`, `read` (Boolean), `link` (String). Contains a 30-day MongoDB TTL expiration index.

---

## 3. Core REST API Reference

All requests must supply `Authorization: Bearer <JWT_TOKEN>` headers for private endpoints.

### Authentication (`/api/auth`)
*   `POST /register` - Register a new account.
*   `POST /login` - Log in and obtain JWT. Supplying 2FA details prompts a partial 2FA challenge response.
*   `POST /register/send-otp` - Dispatch email verification code.
*   `POST /register/send-mobile-otp` - Dispatch SMS/WhatsApp verification code.
*   `POST /verify-2fa` - Verify second-factor OTP and retrieve full session token.
*   `GET /me` - Fetch own profile.
*   `POST /logout` - Revoke current JWT and add it to the Redis/in-memory blacklist.
*   `POST /forgot-password` - Request password reset code via email.
*   `POST /reset-password` - Update password using verification code.
*   `POST /appeal` - File a ban appeal if the account is suspended.

### User Profiles & Leaderboards (`/api/users`)
*   `GET /` - Search users with query parameters `q` and `limit`.
*   `GET /me` - Retrieve complete detailed own profile.
*   `GET /me/matches` - Retrieve own match/tournament history list.
*   `GET /:id` - Get public profile statistics (returns filtered properties for non-owners).
*   `PATCH /:id` - Update profile data (restricted to owners and administrators).
*   `POST /creator/apply` - Submit content creator application status.
*   `GET /creators/approved` - List approved platform content creators.
*   `GET /leaderboard` - Fetch global player ranking.
*   `GET /leaderboard/monthly` - Fetch monthly player ranking.

### Tournament Management (`/api/tournaments`)
*   `GET /` - Retrieve active tournament listing (Requires Authentication).
*   `GET /:id` - Retrieve detailed tournament profile (Requires Authentication). Excludes sensitive server attributes like room credentials.
*   `POST /` - Register/create a new tournament.
*   `PATCH /:id` - Modify tournament (host/admin only). Requiring a valid 2FA token if setting status to `completed`.
*   `POST /:id/join` - Join tournament and pay entry fee synchronously.
*   `POST /:id/leave` - Withdraw/leave tournament and receive fee refund synchronously.
*   `POST /:id/lobby` - Set game room credentials.
*   `POST /:id/book-commentary` - Book an approved creator for casting.
*   `GET /:id/commentary-bookings` - Fetch bookings for a tournament.
*   `POST /commentary-bookings/:id/accept` - Accept casting booking (creator only).
*   `POST /commentary-bookings/:id/reject` - Reject casting booking (creator only).

### Clan System (`/api/clans`)
*   `GET /` - List all clans.
*   `GET /:id` - Fetch details for a clan.
*   `POST /` - Create a clan.
*   `POST /:id/join` - Join a clan.
*   `POST /:id/leave` - Leave/resign from a clan.
*   `POST /:id/kick/:userId` - Expel member from a clan (leader only).
*   `POST /:id/transfer-leadership` - Elevate member to leader (leader only).
*   `DELETE /:id` - Disband/destroy clan (leader/admin only).

### Direct & Clan Messaging (`/api/messages`)
*   `GET /channels` - Fetch active channel partners and DM request statuses (`isRequest`, `isAccepted`, `isIgnored`).
*   `GET /dm/:partnerId` - Fetch private chat logs with a specific user.
*   `GET /clan/:clanId` - Fetch clan discussion board.
*   `POST /` - Dispatch a message with content safety check filters.
*   `POST /accept/:userId` - Approve first-time message request.
*   `POST /hide/:userId` - Ignore first-time message request.
*   `POST /block/:userId` - Block messaging channels with user.
*   `POST /conversation/delete/:userId` - Permanently delete local chat logs.

### Communities System (`/api/communities`)
*   `GET /` - List all communities.
*   `GET /:id` - Fetch details for a community.
*   `POST /` - Create a community.
*   `POST /:id/join` - Join/leave community atomically (avoids double joins).
*   `GET /:id/posts` - Fetch community posts with offset pagination.
*   `POST /:id/posts` - Publish community post with HTML sanitization filter.
*   `POST /:id/posts/:postId/react` - Toggle reaction (`win` or `loss`) on a post.

---

## 4. Implemented Security & Quality Hardening

### 1. Redis Caching & Brute-Force Rate Limiting
*   **OTP & Rate Limit Storage**: Utilizes Redis with automatic memory fallback.
*   **Limits**:
    *   Auth endpoints: 5 requests per 15 minutes window.
    *   OTP dispatches: 3 requests per 15 minutes window.
    *   *Note*: Bypasses rate-limiting automatically when `process.env.NODE_ENV === 'test'`.

### 2. OTP Reuse Vulnerability Fix
*   OTP keys are immediately deleted from the datastore upon verification, preventing token replay attacks.

### 3. Client & Server Data Sanitization
*   Applies a global HTML-encoding text filter via `sanitizeInput` on community posts and message contents to protect against stored cross-site scripting (XSS).

### 4. Detail Leaks & Authorization Checks
*   **Tournament Credentials**: Secure attributes (`roomId`, `roomPassword`) are stripped from public responses via `.select('-roomId -roomPassword')` query masks.
*   **User Profiles**: Private attributes are hidden on `GET /users/:id` calls if the request does not come from the account owner or an admin.
*   **IDOR Guards**: Profiles, clans, and tournament controls enforce strict resource owner verification before allowing mutation operations.

### 5. Secure HTTP Headers
*   Configured Helmet.js headers including Strict Content Security Policy (CSP), HSTS, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, and disabled `X-Powered-By`.

### 6. Token Blacklisting on Logout
*   Decodes Bearer tokens upon `POST /api/auth/logout` and records them into a Redis/in-memory blacklist set for their remaining TTL. The `protect` middleware blocks all subsequent requests containing blacklisted tokens.

### 7. Planned Security & Architecture Hardening
*   **Webhook Signature Verification**: Incoming payment/UPI/gateway webhooks will require cryptographic signature verification to prevent spoofed "payment succeeded" payloads.
*   **Refresh Token Rotation (RTR) & Reuse Detection**: Refresh tokens will rotate on each use. If an old/used token is presented, all sessions for the user will be instantly revoked.
*   **Magic-Byte File Validation**: File upload routes will validate files by examining magic bytes / signatures server-side rather than trusting user-provided mime-types and extensions.
*   **Audit Logging Backend**: Implement immutable logging for admin actions (bans, refunds, role updates) showing actor ID, target user ID, and timestamp.

---

## 5. Verification Suite & Test Matrix

The Arena-X codebase features a comprehensive validation setup divided into three primary categories:

### 1. Integration Tests (112/112 Passing)
Verifies the end-to-end user flows, state integrity, and API schemas:
*   **Wallet Operations**: Deposit, withdraw, and transaction auditing.
*   **Tournaments**: Synchronous fees deduction/refund, lobby settings, and cancellations.
*   **Clans**: Creation, member joins/leaves, leadership transfers, and disbandment.
*   **Messaging**: Requests accept/hide, read indicators, and message channels.
*   **Security/Logout**: JWT blacklisting logic.

To execute the backend integration tests:
```bash
cd backend && npm test
```

### 2. Stress & Adversarial Tests (25/25 Passing)
Injects malformed structures (NaN, Infinity, overflows, arrays, booleans, SQL/NoSQL payload tricks) to ensure server resilience.

### 3. DOM UI Tests (9/9 Passing)
Verifies client components layout, tabs, input behaviors, and selectors using JSDOM:
*   Tournament listings flow, recruitment drop-downs, clan dashboard tabs, profile image input, and community posts filters.

To execute DOM tests:
```bash
cd frontend && npm run test:dom
```

---

## 6. Unified Checklist & Remaining Backlog

- [x] **B1** OTP reuse vulnerability patch
- [x] **B2** Community join race condition atomic lock
- [x] **B3** HTML input sanitization for community posts
- [x] **B4** Auth protection and credential leak filters on Tournaments
- [x] **B5** IDOR guard and profile data filter on Users
- [x] **B6** SQL injection search param type parsing (Zod schema validation)
- [x] **B7** Host/admin authorization & 2FA requirement on completing tournaments
- [x] **B8** Brute-force rate limiting on OTP verification
- [x] **B9** Token blacklist on logout
- [x] **B10** Limit-offset pagination on community posts
- [ ] **B11** Login form error message displays verification (`frontend/app/auth/page.tsx`)
- [ ] **B12** OTP input paste autocompletes focus (`frontend/components/OTPInput.tsx` - *NEW component needed*)
- [ ] **B13** Community posts loading state skeleton (`frontend/app/communities/[id]/page.tsx`)
- [ ] **B14** Profile avatar upload progress indicators (`frontend/app/profile/page.tsx`)
- [ ] **B15** Tournament bracket layout responsiveness on mobile devices (`frontend/app/tournaments/[id]/page.tsx`)
- [ ] **B16** Verify Pusher/socket channels send private notification objects properly
- [ ] **B17** Cascade delete implementation for user accounts and orphaned collections (`backend/routes/admin.js`)
- [ ] **B18** Permission locks preventing regular members from deleting clans (`backend/routes/clans.js`)
- [ ] **B19** Setup database indexes on primary query columns (`email`, `username`, `phone`)
- [ ] **B20** Lock wallet balance checks on backend to prevent negative values (`backend/routes/wallet.js`)
- [ ] **B21** Validate recipient existence on message dispatch (`backend/routes/messages.js`)
- [ ] **B23** Filter out deleted users from scrim posts list queries (`backend/routes/scrims.js`)
- [ ] **B24** Webhook signature verification for UPI/payment gateways (`backend/routes/payments.js`)
- [ ] **B25** Refresh token rotation & token reuse session-wipe detection (`backend/routes/auth.js`)
- [ ] **B26** Magic-byte / file signature validation on file uploads (`backend/utils/fileValidator.js`)
- [ ] **B27** Admin action audit logging backend (`backend/utils/auditLogger.js`)
- [ ] **B28** Add Firebase rules lockdown SDK violation test (`backend/tests/firebaseRules.test.js`)
- [ ] **B29** Add concurrent wallet withdrawal underflow test (`backend/tests/walletIsolation.test.js`)
- [ ] **B30** Add tournament cancellation refund idempotency test (`backend/tests/tournamentRefunds.test.js`)
- [ ] **B31** Add last remaining member clan disbandment test (`backend/tests/clanOrphans.test.js`)
- [ ] **B32** Add multi-device banned user session revocation test (`backend/tests/sessionRevocation.test.js`)
