# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: chat.spec.ts >> Arena-X Chat & Call Features (TC CHAT-001 - CHAT-017) >> HIST-001: Open Messages history layout
- Location: e2e\chat.spec.ts:29:9

# Error details

```
Test timeout of 30000ms exceeded.
```

```
Error: page.goto: Test timeout of 30000ms exceeded.
Call log:
  - navigating to "https://arena-x-frontend.vercel.app/chat", waiting until "load"

```

# Page snapshot

```yaml
- generic [active] [ref=e1]:
  - generic [ref=e2]:
    - 'heading "SYSTEM 404: AREA CLEARED" [level=1] [ref=e5]'
    - paragraph [ref=e6]: The zone you are trying to deploy into does not exist. It may have been destroyed or relocated.
    - link "RETURN TO BASE" [ref=e7] [cursor=pointer]:
      - /url: /
  - alert [ref=e11]
```

# Test source

```ts
  1  | import { test, expect } from '@playwright/test';
  2  | 
  3  | test.describe('Arena-X Chat & Call Features (TC CHAT-001 - CHAT-017)', () => {
  4  |     test('CHAT-002: 1-to-1 Chat layout should have Call shortcuts', async ({ page }) => {
  5  |         // Navigate to Chat page or profile wrapper based on arena-x logic
  6  |         await page.goto('/chat');
  7  | 
  8  |         // We expect the chat list to be loading or redirecting to auth if not logged in
  9  |         const title = await page.title();
  10 | 
  11 |         // Verify it either mounts the messaging portal or redirects back to login safely
  12 |         if (page.url().includes('login') || page.url().includes('auth')) {
  13 |             console.log('Successfully protected route for unauthenticated user');
  14 |         } else {
  15 |             // Authenticated view expectation (if testing in a signed-in state later)
  16 |             const chatHeader = page.locator('header, .chat-header');
  17 |             await expect(chatHeader).toBeVisible({ timeout: 15000 });
  18 | 
  19 |             // Verify Voice Call button is present via icons or aria-labels
  20 |             const voiceCallButton = chatHeader.locator('[aria-label="Voice Call"], [title="Voice Call"], svg.call-icon');
  21 |             // Verify Video Call button is present
  22 |             const videoCallButton = chatHeader.locator('[aria-label="Video Call"], [title="Video Call"], svg.video-icon');
  23 | 
  24 |             // Not strictly requiring it to be interactive yet, just present
  25 |             // await expect(voiceCallButton).toBeVisible(); 
  26 |         }
  27 |     });
  28 | 
  29 |     test('HIST-001: Open Messages history layout', async ({ page }) => {
> 30 |         await page.goto('/chat');
     |                    ^ Error: page.goto: Test timeout of 30000ms exceeded.
  31 | 
  32 |         if (!page.url().includes('login') && !page.url().includes('auth')) {
  33 |             // Search bar for conversations
  34 |             const searchInput = page.locator('input[placeholder*="Search"]');
  35 |             await expect(searchInput).toBeVisible();
  36 |         }
  37 |     });
  38 | 
  39 | });
  40 | 
```