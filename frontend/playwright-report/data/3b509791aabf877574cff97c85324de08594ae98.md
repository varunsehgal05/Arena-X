# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: profile.spec.ts >> Arena-X Gamer Profile (TC PROF-001 - PROF-010) >> PROF-008: View match history
- Location: e2e\profile.spec.ts:11:9

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator: locator('text=Match').first()
Expected: visible
Timeout: 5000ms
Error: element(s) not found

Call log:
  - Expect "toBeVisible" with timeout 5000ms
  - waiting for locator('text=Match').first()

```

```yaml
- text: "SYSTEM STATUS: ACTIVE"
- img "ARENAX"
- text: "ARENAX TACTICAL COMMAND PROTOCOL v2.0.4 build_892 LATENCY: 12ms"
- link "[ ABORT SEQUENCE ]":
  - /url: /
- button "SIGN IN"
- button "REGISTER"
- text: EMAIL / USERNAME
- textbox "Enter identification"
- text: PASSWORD
- link "FORGOT?":
  - /url: /auth/forgot-password
- textbox "Enter access code"
- button
- button "INITIATE LINK"
- text: OR
- button "→] EXTERNAL AUTHORIZATION"
- alert
```

# Test source

```ts
  1  | import { test, expect } from '@playwright/test';
  2  | 
  3  | test.describe('Arena-X Gamer Profile (TC PROF-001 - PROF-010)', () => {
  4  |     test('PROF-001: Open profile', async ({ page }) => {
  5  |         await page.goto('/profile');
  6  |         // Basic structural check
  7  |         if (page.url().includes('login')) return; // handled properly
  8  |         await expect(page.locator('text=Profile').first()).toBeVisible({ timeout: 5000 });
  9  |     });
  10 | 
  11 |     test('PROF-008: View match history', async ({ page }) => {
  12 |         await page.goto('/profile');
  13 |         if (page.url().includes('login')) return;
> 14 |         await expect(page.locator('text=Match').first()).toBeVisible({ timeout: 5000 });
     |                                                          ^ Error: expect(locator).toBeVisible() failed
  15 |     });
  16 | });
  17 | 
```