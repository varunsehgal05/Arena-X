# ARENA X — Full System Specification & Inventory

This document provides a detailed specification of all database models, backend controllers, frontend pages, security controls, and verification suites within the ARENA X ecosystem.

---

## 1. System Architecture

ARENA X is built as a split monorepo with an Express.js API backend and a Next.js (App Router) frontend.

```mermaid
graph LR
    subgraph Frontend [Next.js App Router]
        UI[Pages & Components] -->|apiFetch client| API[lib/api.ts]
    end
    subgraph Backend [Express.js Server]
        API -->|HTTP REST| SRV[server.js]
        SRV -->|Middleware| AUTH[auth.js protect]
        AUTH -->|Controllers| CTRL[Auth / Tournament Controllers]
        CTRL -->|Mongoose Schemas| DB[(MongoDB / Mock DB)]
    end
```

---

## 2. Database Models & Schemas

### User (`models/User.js`)
Stores authentication, gaming profiles, conduct status, wallet records, and system role.
*   **Fields**: `name`, `username`, `email`, `phone`, `password` (hashed), `role` (`player`, `clan_leader`, `sub_admin`, `admin`), `avatar`, `verified`, `banned`, `banReason`, `walletBalance`.
*   **CODM Profile**: `rank`, `uid`, `ign`, `verified`.
*   **Conduct**: `points` (conduct score), `history` (log of warnings, bans, or good conduct).
*   **Security**: Auto-hashes password before saving, exposes verification methods, hashes reset codes.

### Tournament (`models/Tournament.js`)
Stores tournament parameters, registrations, and match lobby data.
*   **Fields**: `title`, `description`, `game` (CODM, etc.), `mode` (Solo, Squad), `region`, `startsAt`, `entryFee`, `prizePool`, `maxTeams`, `status` (`open`, `live`, `completed`), `host` (Ref User), `subAdmins` (Ref Users), `teams` (Array of players and paid status), `roomId`, `roomPassword`, `roomSentAt`.

### Clan (`models/Clan.js`)
Manages competitive team organizations.
*   **Fields**: `name`, `tag`, `logo`, `leader` (Ref User), `members` (Ref Users), `maxMembers`, `stats` (`wins`, `losses`, `points`).

### Community & CommunityPost (`models/Community.js`)
Board platform for clan and tournament social interaction.
*   **Community**: `name`, `description`, `game`, `members`, `logo`.
*   **CommunityPost**: `text`, `author`, `reactions` (counters for `win` / `loss` upvotes).

### Message (`models/index.js`)
Manages both personal direct messaging (DM) and clan chat rooms.
*   **Fields**: `sender`, `recipient`, `clanId` (conditional), `channel` (`dm`, `clan`), `content`, `image` (attachment sharing), `read` (status), `isRequest` (true for first contacts), `isAccepted` (request accept status), `isIgnored` (request hidden status).

### WalletTransaction (`models/index.js`)
Audit trail for all financial operations (deposits, entries, refunds).
*   **Fields**: `user`, `type` (`credit`, `debit`), `amount`, `description`, `reference` (Tournament/Withdrawal reference ID), `timestamp`.

### Notification (`models/Notification.js`)
*   **Fields**: `recipient`, `title`, `message`, `type` (system alert), `read`, `createdAt` (expires in 30 days via MongoDB TTL index).

---

## 3. API & Endpoints Specification

Below is the complete list of REST endpoints exposed by the backend and their corresponding functions in the frontend API client (`frontend/lib/api.ts`):

### Auth Module (`api.auth`)
| Client Method | HTTP Method | Endpoint | Payload / Query |
|---|---|---|---|
| `getProfile()` | `GET` | `/auth/me` | *None (uses Auth Bearer token)* |
| `login(credentials)` | `POST` | `/auth/login` | `{ identifier, password }` |
| `register(userData)` | `POST` | `/auth/register` | `{ name, username, email, phone, password }` |
| `forgotPassword(email)` | `POST` | `/auth/forgot-password` | `{ email }` |
| `resetPassword(data)` | `POST` | `/auth/reset-password` | `{ email, code, newPassword }` |

### User Profile & Leaderboard (`api.users` / `api.leaderboard`)
| Client Method | HTTP Method | Endpoint | Payload / Query |
|---|---|---|---|
| `getMe()` | `GET` | `/users/me` | *None* |
| `updateMe(updates)` | `PATCH` | `/users/me` | `{ description, avatar, ... }` |
| `getMatchHistory()` | `GET` | `/users/me/matches` | *None* |
| `getById(id)` | `GET` | `/users/:id` | *None* |
| `search(q, limit)` | `GET` | `/users?q=:q&limit=:limit` | *URL Params* |
| `leaderboard.getGlobal()` | `GET` | `/users/leaderboard` | *None* |
| `leaderboard.getMonthly()` | `GET` | `/users/leaderboard/monthly` | *None* |

### Tournaments Module (`api.tournaments`)
| Client Method | HTTP Method | Endpoint | Payload / Query |
|---|---|---|---|
| `getAll()` | `GET` | `/tournaments` | *None* |
| `getById(id)` | `GET` | `/tournaments/:id` | *None* |
| `create(data)` | `POST` | `/tournaments` | `{ title, description, entryFee, maxTeams, startsAt, mode, region, tags }` |
| `join(id, teamId)` | `POST` | `/tournaments/:id/join` | `{ teamId }` |
| `leave(id)` | `POST` | `/tournaments/:id/leave` | *None* |

### Clan Management (`api.clans`)
| Client Method | HTTP Method | Endpoint | Payload / Query |
|---|---|---|---|
| `getAll()` | `GET` | `/clans` | *None* |
| `getDetails(id)` | `GET` | `/clans/:id` | *None* |
| `create(data)` | `POST` | `/clans` | `{ name, tag, logo }` |
| `join(clanId)` | `POST` | `/clans/:clanId/join` | *None* |
| `leave(clanId)` | `POST` | `/clans/:clanId/leave` | *None* |
| `transferLeadership(clanId, newLeaderId)` | `POST` | `/clans/:clanId/transfer-leadership` | `{ newLeaderId }` |
| `kickMember(clanId, userId)` | `POST` | `/clans/:clanId/kick/:userId` | *None* |
| `disband(clanId)` | `DELETE` | `/clans/:clanId` | *None* |

### Wallet Management (`api.wallet`)
| Client Method | HTTP Method | Endpoint | Payload / Query |
|---|---|---|---|
| `getBalance()` | `GET` | `/users/wallet` | *None* |
| `deposit(amount)` | `POST` | `/users/wallet/deposit` | `{ amount }` |
| `withdraw(amount, description)` | `POST` | `/users/wallet/withdraw` | `{ amount, description }` |

### Scrim Lobbies (`api.scrims`)
| Client Method | HTTP Method | Endpoint | Payload / Query |
|---|---|---|---|
| `getAll()` | `GET` | `/scrims` | *None* |
| `create(data)` | `POST` | `/scrims` | `{ game, mode, region, scheduledAt, maxTeams }` |
| `accept(id, teamBId)` | `POST` | `/scrims/:id/accept` | `{ teamBId }` |

### Reports Module (`api.reports`)
| Client Method | HTTP Method | Endpoint | Payload / Query |
|---|---|---|---|
| `submit(data)` | `POST` | `/reports` | `{ reportedUser, reason, details }` |

### Communities Module (`api.communities`)
| Client Method | HTTP Method | Endpoint | Payload / Query |
|---|---|---|---|
| `getAll()` | `GET` | `/communities` | *None* |
| `getById(id)` | `GET` | `/communities/:id` | *None* |
| `create(data)` | `POST` | `/communities` | `{ name, description, game }` |
| `join(id)` | `POST` | `/communities/:id/join` | *None* |
| `getPosts(id)` | `GET` | `/communities/:id/posts` | *None* |
| `createPost(id, text)` | `POST` | `/communities/:id/posts` | `{ text }` |
| `reactToPost(communityId, postId, type)` | `POST` | `/communities/:communityId/posts/:postId/react` | `{ type }` |

### Notifications Module (`api.notifications`)
| Client Method | HTTP Method | Endpoint | Payload / Query |
|---|---|---|---|
| `getAll()` | `GET` | `/notifications` | *None* |
| `markAllRead()` | `PATCH` | `/notifications/read-all` | *None* |
| `markRead(id)` | `PATCH` | `/notifications/:id/read` | *None* |
| `delete(id)` | `DELETE` | `/notifications/:id` | *None* |
| `deleteBulk(ids)` | `DELETE` | `/notifications/bulk` | `{ ids }` |

### Direct & Clan Messaging (`api.messages`)
| Client Method | HTTP Method | Endpoint | Payload / Query |
|---|---|---|---|
| `getChannels()` | `GET` | `/messages/channels` | *None* |
| `getDm(partnerId)` | `GET` | `/messages/dm/:partnerId` | *None* |
| `send(data)` | `POST` | `/messages` | `{ recipientId, clanId, channel, content, image }` |
| `accept(userId)` | `POST` | `/messages/accept/:userId` | *None* |
| `hide(userId)` | `POST` | `/messages/hide/:userId` | *None* |
| `block(userId)` | `POST` | `/messages/block/:userId` | *None* |
| `deleteConversation(userId)` | `POST` | `/messages/conversation/delete/:userId` | *None* |
| `getClanMessages(clanId)` | `GET` | `/messages/clan/:clanId` | *None* |

### Search Module (`api.search`)
| Client Method | HTTP Method | Endpoint | Payload / Query |
|---|---|---|---|
| `query(q, type)` | `GET` | `/search?q=:q&type=:type` | *URL Params* |

### Recruitment Module (`api.recruitment`)
| Client Method | HTTP Method | Endpoint | Payload / Query |
|---|---|---|---|
| `getAll(game)` | `GET` | `/recruitment?game=:game` | *URL Params* |
| `create(data)` | `POST` | `/recruitment` | `{ title, description, game, roleRequired }` |
| `remove(id)` | `DELETE` | `/recruitment/:id` | *None* |

### Administrative Modules (`api.admin`)
| Client Method | HTTP Method | Endpoint | Payload / Query |
|---|---|---|---|
| `getStats()` | `GET` | `/admin/stats` | *None* |
| `getReports()` | `GET` | `/admin/reports` | *None* |
| `resolveReport(id, action, resolution)` | `POST` | `/admin/reports/:id/resolve` | `{ action, resolution }` |
| `getPendingClans()` | `GET` | `/admin/clans/pending` | *None* |
| `verifyClan(id, action)` | `POST` | `/admin/clans/:id/verify` | `{ action }` |
| `banPlayer(userId, banned, reason)` | `POST` | `/admin/users/:userId/ban` | `{ banned, reason }` |
| `deleteClan(clanId)` | `DELETE` | `/admin/clans/:clanId` | *None* |
| `deleteTournament(tournamentId)` | `DELETE` | `/admin/tournaments/:tournamentId` | *None* |

---

## 4. Security & Hardening Controls

*   **Bypassed Rate-Limiters**: General API and auth-endpoint rate limiters block spam, and automatically bypass checks during test runs (`process.env.NODE_ENV === 'test'`).
*   **Bind Configuration**: Explicitly bound to network host interface `0.0.0.0` for container compatibility.
*   **Transaction Cap**: Prevented overflow and balance manipulation by imposing a transaction limit of `₹100,000,000` (100 million).
*   **Sanitization Filters**: Automatically strip HTML tags (preventing stored XSS in chat rooms or transaction description fields).
*   **Secure Headers**: Configured `Permissions-Policy`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, and hid backend footprint by disabling `x-powered-by`.
*   **Token Expiry & Verification**: Split handler logs to catch and report `TokenExpiredError` versus `JsonWebTokenError`.
*   **Graceful Shuts**: Catches termination signals (`SIGINT`, `SIGTERM`), closing network listeners and DB queries cleanly.

---

## 5. Complete Test Matrix

The codebase is validated by **138 test cases** across three suites:

### Integration Test Suite (104/104 Passing)
Runs against mock JSON database executing end-to-end user transactions:
*   *Wallet Deposits* (TC001-TC012)
*   *Wallet Withdrawals* (TC013-TC024)
*   *Transaction Logging* (TC025-TC035)
*   *Tournament Registration* (TC036-TC047)
*   *Tournament Refunds* (TC048-TC058)
*   *Tournament Deletions* (TC059-TC069)
*   *Clan Management* (TC070-TC080)
*   *Clan Leadership Transfer* (TC081-TC091)
*   *Chat & Messaging* (TC092-TC104)

### Stress/Adversarial Test Suite (25/25 Passing)
Pumps bad data shapes, NaN injections, Infinity triggers, empty arrays, booleans, and double-refund requests to ensure schema stability.

### DOM UI Test Suite (9/9 Passing)
Verifies components render and layout correctly, checking:
*   *Tournament listing wrap styling*
*   *Search input filter components*
*   *Clan multi-tab layouts*
*   *Profile image upload file inputs*
*   *Tournament withdrawal options*
*   *Community game selection drop-downs*

---

## 6. Active Environment Configuration (`.env`)

The active environment credentials for local development are configured as follows:

```ini
PORT=5000
MONGO_URI=mongodb+srv://arenax_user:Varun2Sehgal05@arena-x.zne7hfh.mongodb.net/arenax?retryWrites=true&w=majority&appName=Arena-X
JWT_SECRET=arenax_super_secret_jwt_key_change_in_production
JWT_EXPIRE=7d
NODE_ENV=development
CLIENT_URL=http://localhost:3000
RIOT_API_KEY=RGAPI-9a6cf749-5ec3-4d52-85c3-0a7d1537422b
MOCK_DB=true
```
