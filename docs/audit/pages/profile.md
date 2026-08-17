# Page: Profile
**Analysis type:** Static code analysis only — not live-tested
**Route:** `/profile`
**Auth required:** Yes - All authenticated users (can view own or others' profiles)

## 1. Overview
The Profile page serves as a public and private dashboard for users. It displays stats, a conduct record, linked game accounts, and social links. When viewing their own profile, users can edit their details (bio, avatar, etc.), verify email/mobile, link new game accounts, and manage social handles. When viewing someone else's profile, it functions as a public page, and creators can invite them to paid tournaments.

## 2. Interactive Elements & Actions
- **"Edit Profile" Button (Self only)**: Opens the edit profile modal to change Name, Bio, Region, Playstyle, Status, Email, and Avatar.
- **"Invite to Tournament (Paid)" Button (Viewing others)**: Opens the offer modal (if the current user is a Creator). Calls `api.creatorOffers.create(...)` on submission.
- **"Verify Email" Button (Self only)**: Appears if email is unverified. Opens a modal to request and verify OTP via `api.auth.sendProfileEmailOtp` and `api.auth.verifyProfileEmailOtp`.
- **"Link Game" Button (Self only)**: Opens a modal to link a new game account (e.g., Valorant, CODM). Calls `api.games.link(...)` with manual or auto-verification via Riot API.
- **"Remove Game" Trash Icon (Self only)**: Deletes a linked game via `api.games.unlink(id)`.
- **Social Link Delete Buttons (Self only)**: Removes social accounts (YouTube, Discord, etc.) via `api.users.updateMe`.
- **"Add Social Link" Button (Self only)**: Opens a modal to add a social platform handle, saving via `api.users.updateMe`.
- **Avatar Click (Self only)**: Opens the profile picture action modal, allowing users to crop current photo, take a camera snapshot, or upload a file.
- **Avatar Upload / Camera Capture / Cropping**: Integrates `cropperjs` and webcam APIs to capture and manipulate avatars before saving.
- **"Save Profile Changes" Button**: Saves all profile edits to `api.users.updateMe(editForm)`.
- **Conduct Record Stat Boxes**: Clicks route to specific pages (e.g. `/profile/teams-left`, `/profile/conduct-history?tab=bans`) to view detailed conduct logs.

## 3. Data Fetching
- **Current User Profile**: Fetched on mount using `api.auth.getProfile()`.
- **Target User Profile (if `?id=X`)**: Fetched on mount using `api.users.getById(searchId)`.
- After significant profile updates, the profile is refetched via `api.auth.getProfile()` to sync local state.

## 4. Notable Findings / Issues
- ✅ Comprehensive client-side image processing: Supports Cropper.js, file uploads, webcam capture, and filters before converting to base64 for the API.
- ⚠️ The mobile verification logic appears to have been partially removed or shifted; the UI mentions "Removed Mobile Number" in a comment, but the warning banner still tells users to verify their mobile if `!user.isMobileVerified`.
- ✅ Strong distinction between `isOtherUser` (public view) and `!isOtherUser` (private view) for permissions.
- ⚠️ Offers are sent with a hardcoded `amount` input, but the `api.creatorOffers.create` call relies heavily on the creator inputting correct values without robust client-side budget checks shown on this page (likely handled backend).
