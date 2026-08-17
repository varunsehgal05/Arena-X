# Arena-X Platform - Implementation Plan

## Project Overview
Arena-X is a comprehensive esports platform with:
- **Frontend**: Next.js 15 (App Router) + React 19, TypeScript, Tailwind CSS v4
- **Backend**: Express.js + MongoDB/Mongoose, JWT auth (cookie-based)
- **Real-time**: Pusher + Socket.io
- **Hosting**: Vercel (frontend), Render (backend)

---

## Current State (from git status)

### Modified Files (uncommitted)
| File | Type | Description |
|------|------|-------------|
| `backend/controllers/tournamentController.js` | Backend | Added Pusher notification for room codes |
| `backend/routes/recruitment.js` | Backend | Fixed avatar URL encoding |
| `frontend/app/auth/page.tsx` | Frontend | Major UI redesign (tactical HUD theme) |
| `frontend/app/dashboard/page.tsx` | Frontend | Dashboard redesign |
| `frontend/app/globals.css` | Frontend | Global styles update |
| `frontend/app/page.tsx` | Frontend | Homepage updates |
| `frontend/components/layout/AppLayout.tsx` | Frontend | Layout wrapper changes |
| `frontend/components/layout/Sidebar.tsx` | Frontend | Sidebar updates |
| `frontend/components/layout/Topbar.tsx` | Frontend | Topbar updates |
| `frontend/lib/api.ts` | Frontend | API client changes |
| `frontend/lib/otp-service.ts` | Frontend | OTP service updates |
| `frontend/package.json` | Frontend | Dependencies update |
| `frontend/prisma/local-mock-db.json` | Frontend | Mock DB changes |

### Untracked Files (new additions)
- `backend/create_20_accounts.js`, `inject_accounts.js` - User seeding scripts
- `backend/routes/all_routes.txt`, `bat1.js`, `support.js` - Route files
- `backend/scraper.js`, `test-db.js`, `utils/cloudinary.js` - Utilities
- `docs/` - Audit documentation
- `frontend/components/3d/`, `tournaments/`, `wallet/`, `ui/Unauthorized.tsx` - New components
- `frontend/scripts/` - Multiple test/seed scripts
- `frontend/test-results/`, `tests/` - Test infrastructure

---

## Issues Identified (from Audit)

### Security Issues (High Priority)
1. **Unprotected routes that should require auth**: `/notifications`, `/achievements`, `/reports`
2. **`/firestore-test` page** accessible without authentication (dev page)
3. **Middleware auth redirect commented out** (lines 114, 142, 149 in middleware.ts)

### UI/UX Issues (Medium Priority)
1. Hardcoded game lists with "Coming Soon" static labels
2. Brand-kit page has hardcoded download links
3. Multiple empty `catch {}` blocks silently swallowing errors
4. Some pages read stale `localStorage` user data

### Data Issues (Medium Priority)
1. Wallet balance history reconstructed in-memory from transactions
2. Transaction history completeness affects accuracy

---

## Implementation Plan

### Phase 1: Security Hardening (Week 1)
**Priority: CRITICAL**

| Task | Description | Files |
|------|-------------|-------|
| 1.1 | Fix middleware auth redirects - enable the commented redirects | `frontend/middleware.ts` |
| 1.2 | Add missing protected routes to `PROTECTED_ROUTES` array | `frontend/middleware.ts` |
| 1.3 | Remove or protect `/firestore-test` page | `frontend/app/firestore-test/` (if exists) |
| 1.4 | Add proper error handling to replace empty catch blocks | Various frontend pages |
| 1.5 | Audit and fix CORS configuration | `backend/server.js`, `frontend/middleware.ts` |

### Phase 2: Backend API Completion (Week 1-2)
**Priority: HIGH**

| Task | Description | Files |
|------|-------------|-------|
| 2.1 | Complete `/api/support` route implementation | `backend/routes/support.js` |
| 2.2 | Add missing endpoints per `all_routes.txt` | `backend/routes/*.js` |
| 2.3 | Implement proper validation with express-validator | All route files |
| 2.4 | Add rate limiting to sensitive endpoints | `backend/server.js`, route files |
| 2.5 | Complete payment/withdrawal flow | `backend/routes/payments.js`, `backend/routes/admin.js` |

### Phase 3: Frontend Polish & Bug Fixes (Week 2)
**Priority: HIGH**

| Task | Description | Files |
|------|-------------|-------|
| 3.1 | Fix auth page - complete the tactical HUD redesign | `frontend/app/auth/page.tsx` |
| 3.2 | Fix dashboard - complete the redesign with proper data fetching | `frontend/app/dashboard/page.tsx` |
| 3.3 | Fix homepage responsiveness | `frontend/app/page.tsx` |
| 3.4 | Update Sidebar/Topbar for new navigation | `frontend/components/layout/*.tsx` |
| 3.5 | Fix global styles conflicts | `frontend/app/globals.css` |
| 3.6 | Remove hardcoded "Coming Soon" - make dynamic from backend | Various pages |

### Phase 4: Real-time Features (Week 2-3)
**Priority: MEDIUM**

| Task | Description | Files |
|------|-------------|-------|
| 4.1 | Complete Socket.io integration for tournaments | `backend/utils/socket.js`, `backend/controllers/tournamentController.js` |
| 4.2 | Implement Pusher for chat/messages | `backend/routes/messages.js`, `backend/routes/groups.js` |
| 4.3 | Add real-time notifications | `backend/routes/notifications.js` |
| 4.4 | Fix WebSocket memory leak (ref: commit 10e8cdd) | `backend/utils/socket.js` |

### Phase 5: Testing & Quality (Week 3)
**Priority: MEDIUM**

| Task | Description | Files |
|------|-------------|-------|
| 5.1 | Set up E2E tests with Playwright | `frontend/tests/`, `frontend/scripts/e2e-test.js` |
| 5.2 | Add integration tests for backend | `backend/tests/integration.js` |
| 5.3 | Add security tests | `backend/tests/securityHardening.test.js` |
| 5.4 | Fix TypeScript/ESLint errors | Run `npm run build` and fix |

### Phase 6: Deployment Preparation (Week 3-4)
**Priority: MEDIUM**

| Task | Description | Files |
|------|-------------|-------|
| 6.1 | Verify Vercel build passes | `frontend/next.config.js`, `frontend/package.json` |
| 6.2 | Verify Render deployment works | `backend/server.js`, `render.yaml` |
| 6.3 | Set up environment variables docs | `.env.example` files |
| 6.4 | Create production seed script | `backend/seed.js` |
| 6.5 | Add health checks and monitoring | `backend/server.js` |

---

## Technical Debt to Address

1. **Mock DB vs Real DB**: `mongoose-mock.js` used when `MOCK_DB=true` - ensure production doesn't use this
2. **Dual auth systems**: Both JWT (cookie) and Firebase Auth - consolidate or document clearly
3. **Route duplication**: Next.js API routes proxy to Express - verify no conflicts
4. **Type safety**: Many `any` types in frontend - add proper TypeScript interfaces
5. **Error boundaries**: Missing React error boundaries in frontend

---

## Recommended Next Steps (Immediate)

1. **Commit current changes** - Clean up the working tree
2. **Run security audit** - Execute `/security-review` skill
3. **Run code review** - Execute `/code-review` skill on current diff
4. **Fix middleware auth** - Enable the commented redirects
5. **Test build locally** - `cd frontend && npm run build`

---

## File Structure Reference

```
Arena-X/
├── backend/
│   ├── controllers/      # Route handlers
│   ├── middleware/       # Express middleware
│   ├── models/           # Mongoose models
│   ├── routes/           # API route definitions (18 files)
│   ├── utils/            # Helpers (socket, pusher, sanitizer, etc.)
│   ├── tests/            # Integration & security tests
│   ├── server.js         # Entry point
│   └── seed.js           # Database seeding
├── frontend/
│   ├── app/              # Next.js App Router pages
│   │   ├── api/          # Next.js API routes (proxies)
│   │   ├── auth/         # Login/register pages
│   │   ├── dashboard/    # User dashboard
│   │   ├── admin/        # Admin console
│   │   └── ...           # Other feature pages
│   ├── components/
│   │   ├── layout/       # AppLayout, Sidebar, Topbar
│   │   ├── ui/           # Shadcn/UI components
│   │   ├── 3d/           # Three.js components
│   │   ├── tournaments/  # Tournament-specific
│   │   └── wallet/       # Wallet components
│   ├── lib/              # API client, utilities
│   ├── scripts/          # Build/test/seed scripts
│   └── middleware.ts     # Edge middleware (auth, security)
├── docs/
│   └── audit/            # Codebase audit results
└── package.json          # Root workspace config
```

---

## Success Criteria

- [ ] All protected routes properly require authentication
- [ ] No console errors in production build
- [ ] Vercel build passes without errors
- [ ] Render deployment starts successfully
- [ ] Real-time features work (chat, notifications, tournament rooms)
- [ ] E2E tests cover critical user flows
- [ ] Security audit passes with no critical findings
- [ ] Mobile responsive on all pages

---

*Plan created: 2026-08-18*
*Based on: Git status, audit documentation, code review*