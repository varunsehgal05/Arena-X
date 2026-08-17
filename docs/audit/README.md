# Arena-X Full Codebase Audit

**Generated:** 2026-07-29
**Analysis type:** Static code analysis only — not live-tested
**Auditor:** Antigravity AI

> [!NOTE]
> All analysis is based on reading source code. No live browser testing was performed.
> Every status is labeled with confidence markers: ✅ Confirmed | ⚠️ Untested | ❌ Broken

---

## Architecture Overview

- **Frontend:** Next.js 15 (App Router) with all `"use client"` pages
- **Backend:** Express.js server on port 5000
- **Database:** MongoDB via Mongoose
- **Real-time:** Pusher (WebSocket events), Socket.io
- **Auth:** JWT (cookie-based `access_token` + `refresh_token`)
- **Hosting:** Vercel (frontend), Render (backend)

---

## Middleware Route Protection (`frontend/middleware.ts`)

Protected routes (require valid `access_token` cookie → redirect to `/auth` if missing/expired):

| Protected Prefix | Covers |
|---|---|
| `/dashboard` | Dashboard only |
| `/profile` | Profile, conduct-history, teams-left |
| `/wallet` | Wallet |
| `/tournaments` | List, detail, create |
| `/scrims` | List, post |
| `/clans` | List, detail, create |
| `/communities` | List, detail, create |
| `/messages` | Messages/Chat |
| `/settings` | Settings |
| `/admin` | Admin (+ client-side role check) |

**Unprotected pages** (accessible without login): `/`, `/auth`, `/about`, `/achievements`, `/brand-kit`, `/clips`, `/leaderboard`, `/legal/*`, `/notifications`, `/recruitment`, `/reports`, `/rules`, `/search`, `/support`, `/updates`, `/firestore-test`

---

## Frontend Page Routes — Summary Table

| # | Route | Auth | Audit File | Overall Status |
|---|-------|------|------------|----------------|
| 1 | `/` | None (redirect logic) | [root.md](pages/root.md) | ⚠️ Static analysis |
| 2 | `/about` | None | [about.md](pages/about.md) | ⚠️ Static analysis |
| 3 | `/achievements` | None | [achievements.md](pages/achievements.md) | ⚠️ Static analysis |
| 4 | `/admin` | Logged-in + role: admin | [admin.md](pages/admin.md) | ⚠️ Static analysis |
| 5 | `/auth` | None (public) | [auth.md](pages/auth.md) | ⚠️ Static analysis |
| 6 | `/auth/forgot-password` | None (public) | [auth-forgot-password.md](pages/auth-forgot-password.md) | ⚠️ Static analysis |
| 7 | `/brand-kit` | None | [brand-kit.md](pages/brand-kit.md) | ⚠️ Static analysis |
| 8 | `/clans` | Logged-in | [clans.md](pages/clans.md) | ⚠️ Static analysis |
| 9 | `/clans/[id]` | Logged-in | [clans-id.md](pages/clans-id.md) | ⚠️ Static analysis |
| 10 | `/clans/create` | Logged-in | [clans-create.md](pages/clans-create.md) | ⚠️ Static analysis |
| 11 | `/clips` | None | [clips.md](pages/clips.md) | ⚠️ Static analysis |
| 12 | `/communities` | Logged-in | [communities.md](pages/communities.md) | ⚠️ Static analysis |
| 13 | `/communities/[id]` | Logged-in | [communities-id.md](pages/communities-id.md) | ⚠️ Static analysis |
| 14 | `/communities/create` | Logged-in | [communities-create.md](pages/communities-create.md) | ⚠️ Static analysis |
| 15 | `/dashboard` | Logged-in | [dashboard.md](pages/dashboard.md) | ⚠️ Static analysis |
| 16 | `/firestore-test` | None (dev page) | [firestore-test.md](pages/firestore-test.md) | ⚠️ Static analysis |
| 17 | `/leaderboard` | None | [leaderboard.md](pages/leaderboard.md) | ⚠️ Static analysis |
| 18 | `/legal/privacy` | None | [legal-privacy.md](pages/legal-privacy.md) | ⚠️ Static analysis |
| 19 | `/legal/terms` | None | [legal-terms.md](pages/legal-terms.md) | ⚠️ Static analysis |
| 20 | `/messages` | Logged-in | [messages.md](pages/messages.md) | ⚠️ Static analysis |
| 21 | `/notifications` | None | [notifications.md](pages/notifications.md) | ⚠️ Static analysis |
| 22 | `/profile` | Logged-in | [profile.md](pages/profile.md) | ⚠️ Static analysis |
| 23 | `/profile/conduct-history` | Logged-in | [profile-conduct-history.md](pages/profile-conduct-history.md) | ⚠️ Static analysis |
| 24 | `/profile/teams-left` | Logged-in | [profile-teams-left.md](pages/profile-teams-left.md) | ⚠️ Static analysis |
| 25 | `/recruitment` | None | [recruitment.md](pages/recruitment.md) | ⚠️ Static analysis |
| 26 | `/reports` | None | [reports.md](pages/reports.md) | ⚠️ Static analysis |
| 27 | `/rules` | None | [rules.md](pages/rules.md) | ⚠️ Static analysis |
| 28 | `/scrims` | Logged-in | [scrims.md](pages/scrims.md) | ⚠️ Static analysis |
| 29 | `/scrims/post` | Logged-in | [scrims-post.md](pages/scrims-post.md) | ⚠️ Static analysis |
| 30 | `/search` | None | [search.md](pages/search.md) | ⚠️ Static analysis |
| 31 | `/settings` | Logged-in | [settings.md](pages/settings.md) | ⚠️ Static analysis |
| 32 | `/support` | None | [support.md](pages/support.md) | ⚠️ Static analysis |
| 33 | `/tournaments` | Logged-in | [tournaments.md](pages/tournaments.md) | ⚠️ Static analysis |
| 34 | `/tournaments/[id]` | Logged-in | [tournaments-id.md](pages/tournaments-id.md) | ⚠️ Static analysis |
| 35 | `/tournaments/create` | Logged-in | [tournaments-create.md](pages/tournaments-create.md) | ⚠️ Static analysis |
| 36 | `/updates` | None | [updates.md](pages/updates.md) | ⚠️ Static analysis |
| 37 | `/wallet` | Logged-in | [wallet.md](pages/wallet.md) | ⚠️ Static analysis |

---

## Backend API Routes

Full backend API documentation: [api-routes.md](api-routes.md)

### Express Backend Route Files (18 total)

| # | Base Path | Route File | Description |
|---|-----------|-----------|-------------|
| 1 | `/api/auth` | `routes/auth.js` | Registration, login, logout, profile, 2FA, password reset |
| 2 | `/api/auth` | `routes/firebaseAuth.js` | Firebase/Google SSO authentication |
| 3 | `/api/tournaments` | `routes/tournaments.js` | Tournament CRUD, join, leave, matches, brackets |
| 4 | `/api/clans` | `routes/clans.js` | Clan CRUD, join, leave, lineups |
| 5 | `/api/users` | `routes/users.js` | Profiles, search, leaderboard, wallet |
| 6 | `/api/scrims` | `routes/scrims.js` | Scrim postings, accept, decline |
| 7 | `/api/reports` | `routes/reports.js` | User/content reporting |
| 8 | `/api/messages` | `routes/messages.js` | Direct messages, channels |
| 9 | `/api/admin` | `routes/admin.js` | Admin dashboard, user management, appeals |
| 10 | `/api/notifications` | `routes/notifications.js` | User notifications CRUD |
| 11 | `/api/communities` | `routes/communities.js` | Community CRUD, posts, chat |
| 12 | `/api/search` | `routes/search.js` | Global search across users/clans/tournaments |
| 13 | `/api/creator-offers` | `routes/creatorOffers.js` | Paid creator recruitment offers (escrow) |
| 14 | `/api/recruitment` | `routes/recruitment.js` | Team recruitment posts |
| 15 | `/api/groups` | `routes/groups.js` | Group chats |
| 16 | `/api/clips` | `routes/clips.js` | Video clips, likes, reports |
| 17 | `/api/pusher` | `routes/pusherAuth.js` | Pusher real-time auth |
| 18 | `/api/payments` | `routes/payments.js` | Payment processing, admin approval |

### Next.js API Routes (50+ endpoints)

The frontend also hosts proxy API routes under `frontend/app/api/v1/` that forward requests to the Express backend via Next.js rewrites configured in `next.config.js`:
- `/api/v1/:path*` → `http://localhost:5000/api/v1/:path*` (or `process.env.NEXT_PUBLIC_API_URL`)

---

## Key Findings Summary

> [!WARNING]
> The following are notable issues found during static analysis. See individual page files for details.

### Security
- `/firestore-test` page is accessible without authentication — should be removed or protected in production
- Several pages that should be protected (e.g., `/notifications`, `/achievements`, `/reports`) are NOT in the middleware's `PROTECTED_ROUTES` array

### UI/UX Issues
- Multiple pages use hardcoded game lists (CODM, Free Fire, BGMI, etc.) — "Coming Soon" labels are static
- Brand-kit page has hardcoded download links that may not resolve to actual files
- Several empty `catch {}` blocks silently swallow errors

### Data Issues
- Some pages read from `localStorage` user data that may be stale if the profile was updated elsewhere
- Wallet balance history is reconstructed in-memory from transactions — accuracy depends on complete transaction history

---

## How to Use This Audit

1. **Start with this README** for the full route map
2. **Click any page link** in the summary table to see the detailed audit
3. **Check `api-routes.md`** for backend endpoint documentation
4. **Filter by status** to find pages needing attention
5. **Look at "Known issues"** sections in each page file for actionable bugs
