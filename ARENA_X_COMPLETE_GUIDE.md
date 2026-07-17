# ARENA X — Complete Platform Documentation

> **The ultimate competitive esports platform for mobile gamers.**
> Live at: [arena-x-frontend.vercel.app](https://arena-x-frontend.vercel.app) | Backend: Render.com | DB: MongoDB Atlas

---

## Table of Contents
1. [Tech Stack](#tech-stack)
2. [Project Structure](#project-structure)
3. [All Features (What We Have)](#all-features)
4. [All Pages](#all-pages)
5. [All API Endpoints](#all-api-endpoints)
6. [Database Models](#database-models)
7. [Real-Time Systems](#real-time-systems)
8. [Security & Safety](#security--safety)
9. [Admin Panel](#admin-panel)
10. [Testing](#testing)
11. [Deployment](#deployment)
12. [What We Can Build Next](#what-we-can-build-next)

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | Next.js 15, React 19, TypeScript, Motion (Framer) |
| Styling | Custom CSS design system (glassmorphism, neon, dark mode) |
| Backend | Express.js 5 (Node.js) |
| Database | MongoDB Atlas (Mongoose ODM) + PostgreSQL (Prisma) |
| Auth | JWT + bcrypt + 2FA OTP + Firebase Auth (Google SSO) |
| Real-Time | Pusher (events) + Socket.io (presence) |
| WebRTC | Voice/Video calls (ICE/TURN via Metered) |
| Email | Nodemailer (SMTP) + Resend API |
| SMS | Twilio (OTP via SMS/WhatsApp) |
| Payments | UPI-based wallet system (manual approval) |
| Hosting | Vercel (frontend) + Render (backend) |
| Repo | github.com/varunsehgal05/Arena-X |

---

## Project Structure

```
Arena-X/
├── frontend/                    # Next.js 15 app
│   ├── app/                     # 22 page directories
│   │   ├── page.tsx             # Landing page (public)
│   │   ├── auth/                # Login/Register/Forgot Password
│   │   ├── dashboard/           # Main dashboard (authenticated)
│   │   ├── tournaments/         # List, detail [id], create
│   │   ├── clans/               # List + detail [id]
│   │   ├── messages/            # DMs, Groups, Clan Chat, Global Chat, Calls
│   │   ├── profile/             # User profile, conduct history, teams left
│   │   ├── settings/            # Account settings
│   │   ├── wallet/              # Deposit, withdraw, transactions
│   │   ├── leaderboard/         # Global & monthly rankings
│   │   ├── communities/         # Forum-style communities
│   │   ├── clips/               # Short video clips (TikTok-style)
│   │   ├── scrims/              # Scrim challenges + post
│   │   ├── recruitment/         # LFG / LFT recruitment board
│   │   ├── search/              # Global search
│   │   ├── notifications/       # Notification center
│   │   ├── achievements/        # Achievement showcase
│   │   ├── admin/               # Full admin dashboard
│   │   ├── reports/             # Submit reports
│   │   ├── rules/               # Tournament rules
│   │   └── support/             # Support page
│   ├── lib/                     # Utilities (api.ts, auth, pusher, webrtc, etc.)
│   └── components/              # Shared UI components
│
├── backend/                     # Express.js API
│   ├── server.js                # Entry point, middleware, route mounting
│   ├── routes/                  # 17 route files
│   │   ├── auth.js              # Register, login, 2FA, password reset
│   │   ├── firebaseAuth.js      # Google SSO via Firebase
│   │   ├── users.js             # Profile, wallet, followers, ICE servers
│   │   ├── tournaments.js       # CRUD, join, leave, commentary booking
│   │   ├── clans.js             # CRUD, join, leave, lineups, leadership
│   │   ├── messages.js          # DM, clan chat, global chat, calls
│   │   ├── groups.js            # Group chats, group calls
│   │   ├── communities.js       # Community forums + posts
│   │   ├── clips.js             # Video posts CRUD
│   │   ├── scrims.js            # Scrim matchmaking
│   │   ├── recruitment.js       # LFG/LFT posts
│   │   ├── search.js            # Global search across users/clans/tournaments
│   │   ├── notifications.js     # CRUD notifications
│   │   ├── reports.js           # Submit reports
│   │   ├── admin.js             # Full admin panel (30+ endpoints)
│   │   ├── payments.js          # Razorpay integration
│   │   └── pusherAuth.js        # Pusher channel auth
│   ├── models/                  # 7 model files, 18+ schemas
│   ├── middleware/              # Auth (JWT + role-based), request ID
│   ├── utils/                   # 18 utility modules
│   └── tests/                   # Integration tests (126 test cases)
│
├── .env                         # Environment variables
├── render.yaml                  # Render.com IaC deployment
└── package.json                 # Workspace root
```

---

## All Features

### 1. Authentication & Security
- Email + password registration with OTP verification (email & SMS)
- Google SSO via Firebase Authentication
- JWT tokens with refresh token rotation
- Two-factor authentication (2FA) via email OTP
- Password reset via email/SMS OTP
- Account lockout after failed attempts
- Device fingerprinting (X-Device-ID header)
- Login location alerts via email
- Token blacklisting on logout
- Session revocation by admin

### 2. User Profiles
- Customizable avatar (with admin approval pipeline)
- Bio, region, playstyle, social links (YouTube, Insta, Twitch, Discord, Twitter)
- Game linking (CODM UID, rank, K/D, level)
- Multiple game profiles
- Follower/following system
- Auto-generated unique tag (e.g. #A52F8D)
- XP & leveling system
- Reputation score (0-100)
- Conduct record tracking (teams left, bans, warnings, forfeits)
- Achievement badges

### 3. Tournaments
- Create tournaments with title, game, mode, map, rules, entry fee, prize pool
- Multiple statuses: draft → open → live → completed / cancelled
- Join with wallet payment (entry fee auto-deducted)
- Leave with automatic refund
- Team registration with clan lineups
- Room ID / password distribution to registered teams
- Sub-admin delegation per tournament
- Featured tournament highlighting
- Tags and filtering (solo, 5v5, BR, etc.)
- Result submission with screenshots
- Commentary booking system (creators can be booked for live commentary)

### 4. Clans
- Create clans with name, tag, logo, description, region
- Admin approval pipeline (pending → approved / rejected)
- Join/leave mechanics with conduct tracking
- Leadership transfer between members
- Vice-leader delegation and revocation
- Member kicking
- Clan disbanding (auto-cleanup)
- Lineups system (named rosters of players)
- Clan stats (wins, losses, points)
- Recruitment toggle
- Requirements (minimum K/D, rank)
- Clan chat channel

### 5. Messaging System
- **DM (Direct Messages)**: 1-on-1 private messaging with read receipts
- **Clan Chat**: Clan-wide group messaging
- **Group Chats**: Create custom groups with invite codes, join/leave
- **Global Chat**: Game-specific public chat rooms (e.g. CODM global)
- Chat request system (first contact creates a "request" — accept/ignore/block)
- Message moderation with profanity filter + 18+ content detection
- Chat violations system (warnings → mute → ban escalation)
- Unread message counts & badges
- Real-time message delivery via Pusher
- Conversation deletion & user blocking

### 6. Voice & Video Calling
- **1:1 DM Calls**: Initiate, accept, decline, end voice/video calls
- **Group Calls**: Initiate, join, leave, end group voice/video calls
- **Call Escalation**: Add a user during a 1:1 call → auto-creates group chat + group call
- **Add User to Group Call**: Add more participants to an active group call
- WebRTC with ICE/TURN server support (Metered.ca)
- Mute/unmute, speaker toggle
- Call duration timer
- System messages logged for call events

### 7. Wallet & Payments
- In-app wallet with INR balance
- Deposit via UPI (screenshot + UPI ID submission)
- Withdraw to bank (account number, IFSC, UPI)
- Admin approval/rejection for all deposits & withdrawals
- Transaction history with credit/debit logs
- Transaction references (linked to tournament, reward, etc.)
- Admin can send money directly to any user
- Wallet balance clamping (can never go negative)
- Bank details save/retrieve

### 8. Leaderboard & Rankings
- Global all-time leaderboard (by Arena Points)
- Monthly leaderboard (resets each month)
- ELO rating system
- Win/loss/points tracking
- Anti-farming detection (games vs same opponent tracking)

### 9. Communities (Forums)
- Create communities with name, category, icon, color
- Categories: Playstyle, Recruitment, Competitive, Feedback, Creators, General
- Join communities
- Create text posts within communities
- React to posts (Win 🏆 / Loss 💀 voting)
- Member count tracking
- Admin can delete posts

### 10. Clips (Short Videos)
- Upload short video clips (data URL or hosted URL)
- Like / dislike system
- Report clips
- Delete own clips
- Admin can delete any clip

### 11. Scrims
- Post scrim challenges (team vs team)
- Specify mode, region, scheduled time
- Accept scrims with your clan
- ELO tracking per scrim
- Result submission with screenshots
- Statuses: pending → accepted → live → completed / cancelled

### 12. Recruitment Board (LFG/LFT)
- Post recruitment listings with game, role, rank, K/D, availability, bio
- Filter by game
- Delete own listings

### 13. Search
- Global search across users, clans, tournaments, communities
- Type-specific filtering
- Ranked relevance results

### 14. Notifications
- Real-time push notifications via Pusher
- Types: tournament, clan, scrim, reward, follow, system, report
- Mark as read (individual or all)
- Delete notifications (individual or bulk)
- Auto-expire after 30 days (TTL index)

### 15. Admin Dashboard
- **Stats Overview**: Active users, pending disputes, clans, payments
- **User Management**: View all users, ban/unban, revoke sessions, delete users (cascade)
- **Clan Management**: Approve/reject clan registrations, delete/disband clans
- **Tournament Management**: Delete tournaments with automatic refunds
- **Payment Management**: View deposits/withdrawals, approve/reject, send money
- **Report/Dispute Management**: View reports, resolve/dismiss with ban actions
- **Chat Violations**: View profanity/18+ violations log
- **Community Post Moderation**: View and delete community posts
- **Ban Appeals**: View and process ban appeal submissions
- **Audit Logs**: Full admin action audit trail
- **Creator Management**: View applications, approve/reject creator status
- **PFP Approval**: Approve/reject profile picture changes

---

## All Pages

| Route | Page | Auth Required |
|-------|------|:---:|
| `/` | Landing page (hero, features, tournaments, clans, leaderboard) | ❌ |
| `/auth` | Login / Register (tabbed) | ❌ |
| `/auth/forgot-password` | Password reset flow | ❌ |
| `/dashboard` | Main dashboard | ✅ |
| `/tournaments` | Tournament listing | ✅ |
| `/tournaments/[id]` | Tournament detail (join, leave, room info) | ✅ |
| `/tournaments/create` | Create new tournament | ✅ |
| `/clans` | Clan listing | ✅ |
| `/clans/[id]` | Clan detail (members, lineups, join) | ✅ |
| `/messages` | Full messaging hub (DMs, groups, clan, global, calls) | ✅ |
| `/profile` | User profile (stats, games, socials, edit) | ✅ |
| `/profile/conduct-history` | Conduct record details | ✅ |
| `/profile/teams-left` | Teams left history | ✅ |
| `/settings` | Account settings | ✅ |
| `/wallet` | Wallet (balance, deposit, withdraw, transactions) | ✅ |
| `/leaderboard` | Global & monthly rankings | ✅ |
| `/communities` | Community forums | ✅ |
| `/clips` | Short video clips feed | ✅ |
| `/scrims` | Scrim listings | ✅ |
| `/scrims/post` | Post a scrim challenge | ✅ |
| `/recruitment` | LFG/LFT recruitment board | ✅ |
| `/search` | Global search | ✅ |
| `/notifications` | Notification center | ✅ |
| `/achievements` | Achievement showcase | ✅ |
| `/admin` | Admin dashboard (7 tabs) | ✅ (admin) |
| `/reports` | Submit a report | ✅ |
| `/rules` | Tournament rules | ✅ |
| `/support` | Support / help | ✅ |

---

## All API Endpoints

### Auth (`/api/auth`)
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/register` | Register new user |
| POST | `/login` | Login |
| GET | `/me` | Get current user |
| POST | `/forgot-password` | Send reset OTP |
| POST | `/reset-password` | Reset password with OTP |
| POST | `/verify-2fa` | Verify 2FA code |
| POST | `/register/send-email-otp` | Send registration email OTP |
| POST | `/register/send-phone-otp` | Send registration phone OTP |
| POST | `/profile/send-email-otp` | Send profile edit email OTP |
| POST | `/profile/verify-email-otp` | Verify profile edit email OTP |
| POST | `/firebase/google` | Google SSO via Firebase |

### Users (`/api/users`)
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/` | Search/list users by name, username, or tag |
| GET | `/me` | Get currently logged-in user's full profile |
| GET | `/me/matches` | Get compiled tournament and scrim match history |
| PATCH | `/me` | Update own user profile fields (name, bio, region, etc.) |
| POST | `/unmute` | Unmute currently logged-in user and reset warnings |
| PATCH | `/:id` | Update profile with ownership or admin access check |
| POST | `/:id/follow` | Toggle following/unfollowing a user |
| GET | `/wallet` | Get wallet balance, transaction logs, and payment requests |
| POST | `/wallet/deposit` | Create a UPI wallet deposit request with QR link generation |
| POST | `/wallet/deposit/confirm` | Confirm deposit by submitting screenshot and UPI ID |
| POST | `/wallet/withdraw` | Create a bank withdrawal request (requires verified KYC) |
| GET | `/wallet/transactions` | Get transaction history for current user |
| GET | `/wallet/bank-details` | Get saved bank details for withdrawal |
| POST | `/wallet/bank-details` | Save bank details (bank name, account number, IFSC, UPI) |
| GET | `/leaderboard` | Get current monthly ELO ranking list |
| GET | `/leaderboard/monthly` | Get current monthly ELO ranking list |
| POST | `/leaderboard/seed` | Seed leaderboard with mock data (Dev Only) |
| POST | `/game-profile/verify-api` | Link and verify a game profile via API (Riot/CODM) |
| DELETE | `/game-profile/:gameName` | Unlink a linked game profile |
| POST | `/game-profile/verify-ocr` | Link and verify game profile by scanning screenshot via OCR |
| POST | `/me/phone/request-otp` | Request OTP code via Twilio SMS to update phone number |
| POST | `/me/phone/verify-otp` | Verify SMS OTP code to update phone number |
| POST | `/me/email/request-otp` | Request OTP code via Nodemailer/Resend to update email |
| POST | `/me/email/verify-otp` | Verify email OTP code to update email |
| POST | `/creator/apply` | Apply for content creator status and save platform stats |
| GET | `/admin/creators` | Get all pending content creator applications (Admin/Sub-Admin) |
| GET | `/creators/approved` | Get list of all approved content creators |
| POST | `/admin/creators/:userId/approve` | Approve content creator application (Admin/Sub-Admin) |
| POST | `/admin/creators/:userId/reject` | Reject content creator application (Admin/Sub-Admin) |
| POST | `/kyc` | Submit PAN card and full name details for instant verification |
| GET | `/kyc` | Get KYC verification status of currently logged-in user |
| GET | `/ice-servers` | Get coturn WebRTC ICE/TURN servers credentials dynamically |
| GET | `/:id` | Get user profile details by User ID |

### Tournaments (`/api/tournaments`)
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/` | Get all tournaments |
| GET | `/:id` | Get tournament detail |
| POST | `/` | Create tournament |
| POST | `/:id/join` | Join tournament |
| POST | `/:id/leave` | Leave tournament |
| POST | `/:id/book-commentary` | Book commentary creator |
| GET | `/:id/commentary-bookings` | Get commentary bookings |

### Clans (`/api/clans`)
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/` | Get all clans |
| GET | `/:id` | Get clan detail |
| POST | `/` | Create clan |
| POST | `/:id/join` | Join clan |
| POST | `/:id/leave` | Leave clan |
| POST | `/:id/transfer-leadership` | Transfer leadership |
| POST | `/:id/kick/:userId` | Kick member |
| DELETE | `/:id` | Disband clan |
| POST | `/:id/lineups` | Create/update lineup |
| DELETE | `/:id/lineups/:lineupId` | Delete lineup |
| POST | `/:id/delegate-vice` | Delegate vice leader |
| POST | `/:id/revoke-vice` | Revoke vice leader |

### Messages (`/api/messages`)
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/` | Send message (DM/clan) |
| GET | `/channels` | Get all conversation channels |
| GET | `/dm/:partnerId` | Get DM history |
| GET | `/clan/:clanId` | Get clan messages |
| GET | `/global` | Get global chat messages |
| POST | `/global` | Send global chat message |
| POST | `/read/:recipientId` | Mark messages as read |
| POST | `/accept/:userId` | Accept chat request |
| POST | `/hide/:userId` | Hide/ignore chat request |
| POST | `/block/:userId` | Block user |
| POST | `/conversation/delete/:userId` | Delete conversation |
| POST | `/dm/:recipientId/call/initiate` | Start 1:1 call |
| POST | `/dm/:recipientId/call/accept` | Accept 1:1 call |
| POST | `/dm/:recipientId/call/decline` | Decline 1:1 call |
| POST | `/dm/:recipientId/call/end` | End 1:1 call |
| POST | `/call/add-user` | Escalate 1:1 → group call |

### Groups (`/api/groups`)
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/` | Create group chat |
| GET | `/` | Get my groups |
| POST | `/join/:inviteCode` | Join group via invite |
| POST | `/leave/:groupId` | Leave group |
| GET | `/:groupId/messages` | Get group messages |
| POST | `/:groupId/messages` | Send group message |
| POST | `/:groupId/call/initiate` | Start group call |
| POST | `/:groupId/call/join` | Join group call |
| POST | `/:groupId/call/leave` | Leave group call |
| POST | `/:groupId/call/end` | End group call |
| POST | `/:groupId/call/add-user` | Add user to group call |

### Admin (`/api/admin`) — 20+ endpoints
Stats, reports, clan verification, ban/unban, payments, violations, users, posts, appeals, audit logs, tournament deletion, session revocation, user deletion, creator management, PFP approval.

### Other Routes
- `/api/scrims` — CRUD + accept scrims
- `/api/communities` — CRUD + posts + reactions
- `/api/clips` — CRUD + like/dislike/report
- `/api/recruitment` — CRUD recruitment posts
- `/api/search` — Global search
- `/api/notifications` — CRUD + bulk delete
- `/api/reports` — Submit reports
- `/api/payments` — Razorpay integration
- `/api/pusher` — Channel authentication

---

## Database Models

| Model | Collection | Key Fields |
|-------|-----------|------------|
| **User** | users | name, username, tag, email, phone, role, avatar, stats, wallet, codm, clan, followers, blocked |
| **Clan** | clans | name, tag, logo, leader, members, lineups, viceLeaders, stats, status, requirements |
| **Tournament** | tournaments | title, game, mode, entryFee, prizePool, teams, status, host, roomId/password |
| **GroupChat** | groupchats | name, inviteCode, creator, members, activeCall |
| **Notification** | notifications | user, type, title, body, read, link (auto-expire 30d) |
| **Community** | communities | name, slug, category, icon, members, creator |
| **CommunityPost** | communityposts | community, author, text, winVotes, lossVotes |
| **Message** | messages | sender, recipient, clan, group, channel, content, read |
| **Scrim** | scrims | teamA, teamB, mode, status, result, eloChange |
| **Report** | reports | reporter, reported, type, status, resolution |
| **WalletTransaction** | wallettransactions | user, type, amount, description, reference |
| **PaymentRequest** | paymentrequests | user, type, amount, status, reviewedBy |
| **Leaderboard** | leaderboards | user, month, points, wins, elo |
| **VideoPost** | videoposts | author, title, videoUrl, likes, dislikes, comments |
| **RecruitmentPost** | recruitmentposts | user, game, role, rank, kd, bio |
| **ChatViolation** | chatviolations | user, messageContent, type, warningNumber |
| **BanAppeal** | banappeals | user, reason, status, adminNotes |
| **CommentaryBooking** | commentarybookings | tournament, creator, host, status, fee |
| **AdminAuditLog** | adminauditlogs | admin, action, targetType, targetId, details |
| **RefreshToken** | refreshtokens | token, user, expiresAt, isRevoked |
| **TransactionAudit** | transactionaudits | idempotencyKey, user, amount, type, status |
| **KycRecord** | kycrecords | user, panNumber, fullName, verified |

---

## Real-Time Systems

### Pusher Events
| Event | Channel | Trigger |
|-------|---------|---------|
| `message-received` | `private-user-{id}` | New DM/message |
| `messages-read` | `private-user-{id}` | Messages marked read |
| `call-incoming` | `private-user-{id}` | Incoming 1:1 call |
| `call-accepted` | `private-user-{id}` | Call accepted |
| `call-declined` | `private-user-{id}` | Call declined |
| `call-ended` | `private-user-{id}` | Call ended |
| `call-escalated` | `private-user-{id}` | 1:1 → group call escalation |
| `group-call-initiated` | `private-user-{id}` | Group call started |
| `group-call-member-joined` | `private-user-{id}` | Member joined group call |
| `group-call-ended` | `private-user-{id}` | Group call ended |
| `notification` | `private-user-{id}` | New notification |
| `force-logout` | `private-user-{id}` | Admin forced logout |

### Socket.io
- User presence tracking (online/offline)
- Connection management

---

## Caching & UI Performance Enhancements

### 1. Redis Caching & Invalidation (Backend)
- **Centralized Redis Client**: Built a modular helper (`backend/utils/redis.js`) that automatically connects to Redis and falls back to an in-memory `Map` cache for offline/mock environments (no breaking dependencies).
- **Key-Value Caching & Invalidation**: Standardized cache keys (`chat:dm:userA:userB` sorted alphabetically, `chat:clan:clanId`, `chat:group:groupId`) and invalidations (`backend/utils/chatCache.js`).
- **Read-Through Caching**:
  - Direct Messages route (`GET /api/messages/dm/:recipientId`) performs fast cached reads and invalidates keys on message sent, hidden, accepted, or block toggles.
  - Clan Chat routes invalidates keys on clan join, leave, kick, or disband.
  - Group Chat messages fetch utilizes Redis caching and invalidates on message sent or member changes.

### 2. Client-Side Chat Caching & Background Reconciliation
- **Session Cache Utility** (`frontend/lib/chatCache.ts`): Employs a lightweight `sessionStorage` cache layer with a 5-minute TTL threshold for instant chat load times.
- **Background Reconciliation**: Opening a chat loads sessionStorage messages immediately (eliminating perceived "loading" delay) and asynchronously updates state and cache with fresh API results in the background.
- **Pusher Cache Synchronization** (`frontend/lib/chatCacheSync.ts`): Resolves channel metadata on active and inactive threads to patch sessionStorage chat history files in real-time when new messages arrive.
- **App Layout Background Sync** (`frontend/components/layout/AppLayout.tsx`): Subscribes globally to user-specific private channel events to reconcile cached message states in the background even when users are on non-messaging tabs.

### 3. Optimistic UI Dispatch
- Sends messages (DM, Group, and Global) instantly to user's local state and sessionStorage with a temporary ID and sending status indicator.
- Seamlessly merges database-confirmed replies into state upon completion, or automatically rolls back optimistic messages on error.

### 4. Interactive Framer Motion Animations
- Messages bubble slide-ins: Direct, Group, and Global message items animate seamlessly on entry using fade-in and scale properties (`initial={{ opacity: 0, y: 12, scale: 0.95 }} animate={{ opacity: m.sending ? 0.6 : 1, y: 0, scale: 1 }}`).

---

## Security & Safety

- **Helmet.js**: CSP, HSTS, X-Frame-Options, Referrer-Policy
- **CORS**: Whitelist-based origin control
- **Input Sanitization**: XSS prevention on all request bodies
- **Rate Limiting**: Redis-based per-endpoint rate limits
- **Profanity Filter**: Real-time message content moderation
- **18+ Content Detection**: Keyword-based detection in chat
- **Chat Violation Escalation**: Warning → Mute → Ban pipeline
- **Token Blacklist**: JWT invalidation on logout
- **Request ID Tracing**: Unique ID per request for debugging
- **File Validation**: Upload type/size validation
- **Password Hashing**: bcrypt with salt rounds
- **Wallet Clamping**: Balance can never go negative (defense-in-depth)
- **Admin Audit Trail**: Every admin action logged

---

## Testing

**126 integration test cases** covering:
- Wallet deposits/withdrawals (TC001-TC035)
- Tournament join/leave/refund (TC036-TC058)
- Admin tournament deletion with refunds (TC059-TC069)
- Clan join/leave/kick/disband (TC070-TC080)
- Leadership transfer (TC081-TC091)
- Messaging & chat requests (TC092-TC097)
- Unread counts & read receipts (TC098-TC105)
- Global chat (TC106-TC107)
- Ban appeals (TC108-TC110)
- Tournament lobbies (TC111)
- Token security (TC112)
- Admin audit logging (TC113)
- ICE server credentials (TC114)
- Transactional payments (TC115-TC116)
- 1:1 calling (TC117-TC120)
- Group calling (TC121-TC124)
- Call escalation (TC125-TC126)

Run: `cd backend && npm test`

---

## Deployment

| Service | Platform | URL |
|---------|----------|-----|
| Frontend | Vercel | arena-x-frontend.vercel.app |
| Backend | Render.com | render dashboard |
| Database | MongoDB Atlas | atlas cluster |
| Real-Time | Pusher | ap2 cluster |
| Firebase | Google Cloud | arenax-chat-prod |

---

## What We Can Build Next

### High Priority
1. **Push Notifications (Mobile)** — Firebase Cloud Messaging for mobile browser push
2. **Tournament Brackets** — Visual bracket generation, auto-advancement, best-of-N series
3. **Match Result Verification** — Both teams submit screenshots, auto-compare or admin verify
4. **Live Spectator Mode** — Stream room ID/password only to spectators at match time
5. **Mobile App (React Native)** — Wrap the platform in a native app shell

### Medium Priority
6. **Team/Party System** — Temporary teams for solo players to group up for tournaments
7. **In-App Chat Media** — Image/video/voice message support in DMs and groups
8. **Screen Share in Calls** — WebRTC screen sharing during voice/video calls
9. **Clan Wars** — Scheduled clan vs clan series with aggregate scoring
10. **Seasonal Battle Pass** — Weekly/monthly missions for XP and exclusive rewards
11. **Referral System** — Invite friends, earn wallet credits
12. **Achievement System Expansion** — More badges, milestone tracking, showcase on profile
13. **Tournament Templates** — Save and reuse tournament configurations
14. **Automated Matchmaking** — ELO-based auto-matching for scrims and 1v1s

### Lower Priority / Future Vision
15. **Marketplace** — Trade in-game items, skins, or account services
16. **Creator Dashboard** — Analytics for creators (views, engagement, earnings)
17. **Subscription Tiers** — Premium features (priority matchmaking, custom badges)
18. **Anti-Cheat Integration** — Device-level anti-cheat detection
19. **Multi-Game Support** — Expand beyond CODM (Valorant, BGMI, Free Fire, etc.)
20. **Tournament Streaming Integration** — YouTube/Twitch live embed in tournament pages
21. **Voice Chat Rooms** — Discord-style always-on voice channels per clan
22. **AI Match Analysis** — Post-match AI breakdown of gameplay stats
23. **Esports Organization Profiles** — Org-level accounts managing multiple teams
24. **API for Third Parties** — Public API for tournament organizers to integrate

---

## Seeded Test Accounts

| User | Email | Password | Role |
|------|-------|----------|------|
| Varun | varun@arenax.gg | password123 | Admin |
| ZeroX | zero@arenax.gg | password123 | Player |
| toxic_CODM | toxic@arenax.gg | password123 | Player |

---

## Environment Variables

```env
PORT=5000
MONGO_URI=mongodb+srv://...
JWT_SECRET=...
JWT_EXPIRE=7d
NODE_ENV=development
CLIENT_URL=http://localhost:3000
MOCK_DB=true
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=...
SMTP_PASS=...
PUSHER_APP_ID=...
NEXT_PUBLIC_PUSHER_KEY=...
PUSHER_SECRET=...
NEXT_PUBLIC_PUSHER_CLUSTER=ap2
RESEND_API_KEY=...
TWILIO_ACCOUNT_SID=...
TWILIO_AUTH_TOKEN=...
TWILIO_PHONE_NUMBER=...
METERED_API_KEY=...
```

---

*Last updated: July 17, 2026*
*Built by Varun Sehgal — Arena X Global*
