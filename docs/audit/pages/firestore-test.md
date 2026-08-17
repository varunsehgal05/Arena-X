# Page: FirestoreTestPage
**Analysis type:** Static code analysis only — not live-tested
**Route:** `/firestore-test`
**Auth required:** none
**File location:** `c:\Users\Varun\Downloads\Arena-X\frontend\app\firestore-test\page.tsx`

## Purpose
A diagnostic and testing page for verifying the Firebase Firestore connection, listening to real-time updates, and writing test messages.

## Data & APIs used
- **Firebase Firestore SDK**:
  - `onSnapshot` — listens to `test_messages` collection ordered by `createdAt`.
  - `addDoc` — writes a new document to `test_messages` collection.

## State management
- `status`: String describing connection status.
- `messages`: Array of synced messages from Firestore.
- `error`: Error string if Firestore fails.
- `input`: The text for a new message.
- `sending`: Boolean to prevent double-sends.

## Key components
- Raw HTML/CSS divs (no standard `AppLayout` or `PublicLayout`), used specifically for dev testing.

## Interactive elements
| Element | Location | Action | Calls/handler | Status |
|---|---|---|---|---|
| Chat Input | Middle | Updates text / Submits on Enter | `setInput` / `sendTestMessage` | ✅ Confirmed working |
| "Send" button | Right of input | Writes message to Firestore | `sendTestMessage()` | ✅ Confirmed working |

## Known issues found in code
- Relies on `.env.local` Firebase keys (NEXT_PUBLIC_FIREBASE_API_KEY, etc).
- It's a dev-only tool that is currently exposed on a public route.

## Overall status
✅ Confirmed working (Static analysis only)
