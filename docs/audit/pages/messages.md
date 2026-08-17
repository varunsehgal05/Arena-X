# Page: Messages (Communications Hub)
**Analysis type:** Static code analysis only — not live-tested
**Route:** `/messages`
**Auth required:** Yes - All authenticated users (requires email/mobile verification)

## 1. Overview
A massive, fully-featured real-time communications hub (2657 lines). It supports 1-on-1 direct messaging, group chats (with invite codes), global game-specific lobbies, and WebRTC-based Voice/Video calling for both DMs and Groups. It uses Pusher for real-time events.

## 2. Interactive Elements & Actions
### Direct Messages (DMs)
- **New Message Search**: Searches users via `api.users.search`. Clicking a user sets them as the active partner.
- **Send Message**: Sends text via `api.messages.send`. Implements optimistic UI updates.
- **Voice/Video Call Buttons**: Initiates WebRTC signaling via `api.messages.initiateDmCall(partnerId, type)`.
- **Call Controls**: Accept, Decline, End call trigger `api.messages.acceptDmCall`, `declineDmCall`, `endDmCall`.
- **Chat Options (MoreVertical)**: Block User, Hide Chat, Delete Chat trigger `api.messages.block`, `hide`, `deleteConversation`.
- **Accept/Hide Requests**: Resolves pending DM requests via `api.messages.accept` or `hide`.

### Groups
- **Create Group**: Modal takes a name, calls `api.groups.create(name)`.
- **Join Group**: Modal takes an invite code, calls `api.groups.join(code)`.
- **Invite to Group**: Searches users and adds them to the active group via `api.groups.addMember(groupId, userId)`.
- **Send Group Message**: Sends text via `api.groups.sendMessage`.
- **Start/Join Group Call**: Triggers `api.groups.initiateGroupCall` or `joinGroupCall`.
- **Leave Group Call**: Triggers `api.groups.leaveGroupCall`.
- **Leave Group**: Removes self from group via `api.groups.leave(groupId)`.

### Global Chat
- **Select Lobby**: Toggles between "All Games", "CODM", etc.
- **Send Global Message**: Sends message via `api.messages.sendGlobal(content, slot)`.

### Offers Tab (Creators only)
- **Accept/Reject Offer**: Calls `api.creatorOffers.accept(id)` or `reject(id)`.

## 3. Data Fetching & WebSockets
- **Initial Load**: Fetches Profile (`api.auth.getProfile`), DM Channels (`api.messages.getChannels`), Groups (`api.groups.getAll`), and Offers (`api.creatorOffers.getAll`).
- **Pusher Integration**: Subscribes to multiple channels:
  - `private-user-[myId]`: For incoming DMs, DM calls, group invites, and DM read receipts.
  - `private-group-[groupId]`: For incoming group messages and group call events.
  - `global-[slot]`: For incoming global messages.
  - `presence-arena`: For global online presence tracking.

## 4. Notable Findings / Issues
- ❌/⚠️ **Complexity Risk**: The file is 2650+ lines long. State management for calls, WebRTC, groups, and DMs are tightly coupled in one giant React component. It is highly prone to re-render performance issues.
- ✅ **Optimistic UI**: Implemented beautifully for sending messages, reducing perceived latency.
- ✅ **Safety Mechanism**: If sending a message fails with a `violation`, a detailed Safety Warning Modal pops up showing strikes, reasons, and potential account bans.
- ⚠️ **Verification Wall**: Users cannot interact with messages unless they are "Verified" (Email & Mobile). This is checked aggressively.
- ✅ **WebRTC Call Handling**: Complex state machine managing `idle`, `calling`, `incoming`, and `active` states, mapping directly to `pusher` signaling events.
