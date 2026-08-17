# Page: Settings
**Analysis type:** Static code analysis only — not live-tested
**Route:** `/settings`
**Auth required:** Yes - All authenticated users

## 1. Overview
The Settings page provides account management options, specifically focusing on updating account credentials (Email), toggling security features (Two-Factor Authentication), applying for the "Creator" program, and viewing the status of a Creator application.

## 2. Interactive Elements & Actions
- **Update Email Address Form**:
  - **"Request OTP" Button**: Calls `api.users.requestEmailOtp(newEmail.trim())` to send an OTP to the new email address.
  - **"Verify & Update Email" Button**: Calls `api.users.verifyEmailOtp(newEmail.trim(), emailOtp.trim())` to finalize the email change.
- **Apply for Creator Program Form**:
  - **Inputs**: Primary Content Platform, Channel Link, Follower/Subscriber Count, Short Pitch.
  - **"Submit Application" Button**: Submits the creator application via `api.users.applyCreator(...)`.
- **Two-Factor Authentication (2FA) Toggle**: A simple checkbox toggle that immediately triggers `api.users.updateMe({ twoFactorEnabled: e.target.checked })` to enable or disable 2FA.
- **General Preferences Form**: Contains a "Save Preferences" button which updates the user's basic data via `api.users.updateMe({ name: formData.name })`.

## 3. Data Fetching
- **User Profile**: Loaded on mount using `api.auth.getProfile()` to populate initial form values (name, current email, 2FA status, and creator application status).

## 4. Notable Findings / Issues
- ✅ Clean step-by-step OTP process for updating the email address.
- ⚠️ The 2FA toggle updates the backend directly on change without an explicit "Save" button, which is good for UX, but it assumes the backend doesn't require a password verification step to toggle 2FA on/off.
- ✅ Creator application status is checked via `user.creatorStatus` to prevent multiple submissions. If `creatorStatus === "pending"`, the form is hidden and a "Under Review" banner is shown.
- ⚠️ General Preferences only updates the `name` field. It implies there might have been other preferences planned (like notifications, dark mode, etc.) that aren't fully implemented in this form yet.
